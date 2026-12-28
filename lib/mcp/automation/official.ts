// Fixed publisher URLs only. A provider never receives a user's question.
import { addDaysToDateKey } from "@/lib/calendar-dates";
import { validDate } from "../market-data";

export type Release = {
  title:string; metric:string; priority:number; date:string; at?:string; checkedOn:string;
  source:string; url:string; confirmation:"confirmed"; verified:true;
};
export type Snapshot = {version:1; refreshed:string; releases:Release[]};
const months = "January February March April May June July August September October November December".split(" ");
const ny = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" });
const plain = (s:string) => s.replace(/<[^>]+>|&nbsp;|&#160;/gi, " ").replace(/\s+/g, " ").trim();
const pad = (n:number) => String(n).padStart(2, "0");
const dayKey = (year:number, month:number, day:number) => year + "-" + pad(month) + "-" + pad(day);
export function eastern(day:string, hour:number, minute:number) {
  if (!validDate(day) || hour < 0 || hour > 23 || minute < 0 || minute > 59) return;
  // Try both offsets. Ambiguous or missing hours during DST transitions are not guessed.
  const matches = [4, 5].map(offset => new Date(Date.parse(day) + (hour + offset) * 3600000 + minute * 60000))
    .filter(d => Number(ny.format(d)) === hour);
  return matches.length === 1 ? matches[0].toISOString() : undefined;
}
const definitions = {
  cpi: ["美国消费者价格指数 CPI", 1], ppi: ["美国生产者价格指数 PPI", 2], jobs: ["美国非农就业报告", 1],
  jolts: ["JOLTS 职位空缺", 2], gdp: ["美国 GDP", 1], pce: ["美国个人收入与支出及 PCE 物价指数", 1],
  retail: ["美国零售销售", 2], durable: ["美国耐用品订单", 2], housing: ["美国新屋开工与营建许可", 2],
  fomc: ["美联储议息会议", 1], minutes: ["美联储议息会议纪要", 1], decision: ["美联储利率决议", 1],
  conference: ["美联储议息新闻发布会", 2], ismManufacturing: ["ISM 制造业 PMI", 2], ismServices: ["ISM 服务业 PMI", 2],
  trade: ["美国商品和服务贸易", 2], claims: ["美国初请失业金人数", 2], adp: ["ADP 私营部门就业", 2],
  production: ["美国工业产出与产能利用率", 2], empire: ["纽约联储制造业调查", 2],
  philly: ["费城联储制造业调查", 2], expectations: ["纽约联储消费者预期调查", 2],
  spending: ["纽约联储家庭支出调查", 2], leaders: ["纽约联储商业领袖调查", 3],
  weekly: ["每周经济指数", 3], nowcast: ["纽约联储 GDP 即时预测", 3],
} as const;
type Metric = keyof typeof definitions;
export type Provider = {key:string; source:string; url:string; month?:string};
export function providers(today:string):Provider[] {
  const start = addDaysToDateKey(today, -7);
  const year = Number(today.slice(0, 4));
  const end = addDaysToDateKey(today, 35);
  const out:Provider[] = [
    { key: "bls", source: "BLS", url: "https://www.bls.gov/schedule/news_release/bls.ics" },
    { key: "bea", source: "BEA", url: "https://www.bea.gov/news/schedule/full" },
    { key: "fed", source: "Federal Reserve", url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
    { key: "ism", source: "ISM", url: "https://www.ismworld.org/supply-management-news-and-reports/reports/rob-report-calendar/" },
  ];
  if (Number(end.slice(0, 4)) > year) out.push({ key: "bea-next", source: "BEA", url: "https://www.bea.gov/news/schedule/next-year" });
  for (let y = Number(start.slice(0, 4)); y <= Number(end.slice(0, 4)); y++) out.push({ key: "census-" + y, source: "Census Bureau",
    url: "https://www.census.gov/economic-indicators/calendar-listview-" + y + ".html" });
  for (let m = start.slice(0, 7); m <= end.slice(0, 7); m = addDaysToDateKey(m + "-01", 32).slice(0, 7)) {
    const name = months[Number(m.slice(5)) - 1].toLowerCase();
    out.push({ key: "ny-" + m, month: m, source: "纽约联储", url: "https://www.newyorkfed.org/research/calendars/i-" + name.slice(0, 3) + m.slice(2, 4) + ".html" });
    out.push({ key: "fed-" + m, month: m, source: "Federal Reserve", url: "https://www.federalreserve.gov/newsevents/" + m.slice(0, 4) + "-" + name + ".htm" });
  }
  return out;
}

export function parseOfficial(p:Provider, html:string, today:string) {
  const items:Release[] = [];
  function push(metric:Metric, date:string, at?:string) {
    if (!validDate(date) || (!at && metric !== "fomc")) return;
    const [title, priority] = definitions[metric];
    items.push({ metric, title, priority, date, at, source: p.source, url: p.url, checkedOn: today, confirmation: "confirmed", verified: true });
  }
  if (p.key === "bls") {
    for (const block of html.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) {
      const fields = block.split("END:VEVENT")[0];
      if (/^STATUS:CANCELLED/m.test(fields)) continue;
      const name = fields.match(/^SUMMARY:(.*)$/m)?.[1] ?? "";
      const metric = /^Consumer Price Index/i.test(name) ? "cpi" : /^Producer Price Index/i.test(name) ? "ppi" :
        /^Employment Situation/i.test(name) ? "jobs" : /^Job Openings and Labor Turnover/i.test(name) ? "jolts" : null;
      const start = fields.match(/^DTSTART(?:;TZID=([^:\r\n]+))?:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)00(Z?)\r?$/m);
      if (!metric || !start) continue;
      const [, zone, y, m, d, h, min, z] = start;
      const date = y + "-" + m + "-" + d;
      if (z && validDate(date) && +h >= 5 && +h < 24 && +min < 60) push(metric, date, date + "T" + h + ":" + min + ":00Z");
      else if (zone === "America/New_York" || zone === "US/Eastern") push(metric, date, eastern(date, +h, +min));
    }
  } else if (p.key === "fed") {
    const parts = html.split(/(\d{4}) FOMC Meetings/i);
    for (let i = 1; i < parts.length; i += 2) {
      for (const block of parts[i + 1].split(/class="[^"]*\bfomc-meeting(?:\s[^"]*)?"/i).slice(1)) {
        const month = block.match(/fomc-meeting__month[^>]*>\s*<strong>([^<]+)<\/strong>/i)?.[1];
        const day = block.match(/fomc-meeting__date[^>]*>\s*(\d{1,2})(?:-\d{1,2})?\*?\s*<\/div>/i)?.[1];
        if (month && day) push("fomc", dayKey(+parts[i], months.indexOf(month) + 1, +day));
      }
    }
  } else if (p.key.startsWith("ny-") && p.month) {
    const [year, month] = p.month.split("-").map(Number);
    if (!plain(html).includes(months[month - 1] + " " + year)) throw new Error("unexpected month");
    const ids:Record<string, Metric> = {
      "employment situation": "jobs", "consumer price index": "cpi", "producer price index (ppi)": "ppi",
      "initial claims": "claims", "jolts": "jolts", "ism manufacturing": "ismManufacturing", "ism non-manufacturing": "ismServices",
      "adp national employment report": "adp", "advance retail sales": "retail", "new residential construction": "housing",
      "industrial production and capacity utilization": "production", "empire state manufacturing survey": "empire",
      "philadelphia fed manufacturing survey": "philly", "survey of consumer expectations": "expectations",
      "sce household spending survey": "spending", "business leaders survey": "leaders", "weekly economic index": "weekly",
      "new york fed staff nowcast": "nowcast"
    };
    for (const cell of html.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) ?? []) {
      const number = plain(cell).match(/^(\d{1,2})\s/);
      if (!number) continue;
      const day = dayKey(year, month, +number[1]);
      for (const value of cell.matchAll(/<a\b[^>]*>([^<]*)<\/a>(?:\s*<img\b[^>]*>)?\s*<br\s*\/?>\s*\((\d{1,2}):(\d{2})\)/gi)) {
        const metric = ids[plain(value[1]).toLowerCase()];
        if (metric && Object.hasOwn(definitions, metric)) push(metric, day, eastern(day, +value[2], +value[3]));
      }
    }
  } else if (p.month) {
    const [y, m] = p.month.split("-").map(Number);
    if (!plain(html).includes(months[m - 1] + " " + y)) throw new Error("unexpected month");
    const section = html.split(/<h4[^>]*>\s*FOMC Meetings\s*<\/h4>/i)[1]?.split(/<h4/i)[0];
    if (!section && /Calendar:/i.test(html)) return [];
    for (const card of (section ?? "").split(/<div class="[^"]*panel-unstyled[^"]*">/i).slice(1)) {
      const stamp = plain(card).match(/(\d{1,2}):(\d\d)\s*([ap])\.m\.\s*FOMC (Minutes|Meeting|Press Conference)\b.*?\b(\d{1,2})$/i);
      if (!stamp) continue;
      const date = dayKey(y, m, +stamp[5]);
      push(stamp[4] === "Minutes" ? "minutes" : stamp[4] === "Meeting" ? "decision" : "conference", date,
        eastern(date, +stamp[1] % 12 + (stamp[3] === "p" ? 12 : 0), +stamp[2]));
    }
  } else {
    let year = 0;
    // Keep complete rows intact, including rows whose first cell is a th.
    for (const token of html.match(/<(tr|h[234]|th)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? []) {
      const s = plain(token);
      const heading = s.match(/^Year (\d{4})|^(\d{4}) ISM/i);
      if (heading) { year = Number(heading[1] ?? heading[2]); continue; }
      if (p.key === "ism") {
        const month = months.indexOf(s.split(" ")[0]) + 1;
        const days = [...s.matchAll(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})\b/gi)];
        if (year && month && days.length === 2) days.forEach((v, i) => {
          const date = dayKey(year, month, Number(v[1]));
          push(i ? "ismServices" : "ismManufacturing", date, eastern(date, 10, 0));
        });
      } else {
        const metric = /Personal Income and Outlays/i.test(s) ? "pce" : /Gross Domestic Product|\bGDP \(/i.test(s) ? "gdp" :
          /International Trade in Goods and Services/i.test(s) ? "trade" : /Advance Monthly Sales for Retail/i.test(s) ? "retail" :
          /Advance Report on Durable Goods/i.test(s) ? "durable" : /New Residential Construction/i.test(s) ? "housing" : null;
        const stamp = s.match(/([A-Z][a-z]+) (\d{1,2})(?:, (\d{4}))? (\d{1,2}):(\d\d) ([AP])M/);
        if (!metric || !stamp) continue;
        const date = dayKey(Number(stamp[3] ?? year), months.indexOf(stamp[1]) + 1, +stamp[2]);
        push(metric, date, eastern(date, +stamp[4] % 12 + (stamp[6] === "P" ? 12 : 0), +stamp[5]));
      }
    }
  }
  if (!items.length) throw new Error("calendar format");
  return items.filter(e => e.date >= addDaysToDateKey(today, -7) && e.date <= addDaysToDateKey(today, 35));
}

// Retry transport errors once. Leave refusals and unexpected formats alone.
export async function readProvider(p:Provider) {
  try { return await download(p); }
  catch (error) {
    if (!(error instanceof TypeError) && !(error instanceof Error && error.name === "TimeoutError")) throw error;
    return download(p);
  }
}
async function download(p:Provider) {
  const r = await fetch(p.url, { redirect: "manual", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(7500) });
  if (!r.ok || !r.body) throw new Error("provider " + r.status);
  const reader = r.body.getReader();
  const chunks:Uint8Array[] = [];
  let count = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    count += value.byteLength;
    if (count > 2 * 1024 * 1024) { await reader.cancel(); throw new Error("size"); }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function refreshOfficial(today:string, previous?:Snapshot, read = readProvider) {
  const sources = await Promise.all(providers(today).map(async p => {
    try {
      const entries = parseOfficial(p, await read(p), today);
      return { key: p.key, state: entries.length ? "ok" : "empty", entries, url: p.url };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const reason = /^provider [0-9]{3}$/.test(message) ? message :
        ["calendar format", "unexpected month", "size"].includes(message) ? message : "network";
      return { key: p.key, state: "error", entries: [] as Release[], url: p.url, reason };
    }
  }));
  const releases:Release[] = [];
  const retained = (previous?.releases ?? []).filter(e => e.date >= addDaysToDateKey(today, -7) && e.checkedOn >= addDaysToDateKey(today, -7));
  for (const s of sources) {
    const prior = retained.filter(e => e.url === s.url);
    if (s.state === "error" && prior.length) { s.entries = prior; s.state = "retained"; }
    for (const e of s.entries) {
      const duplicate = releases.find(x => x.metric === e.metric && Math.abs(Date.parse(x.date) - Date.parse(e.date)) <= 3 * 86400000);
      if (!duplicate) releases.push(e);
      else if (duplicate.checkedOn < e.checkedOn) releases[releases.indexOf(duplicate)] = e;
      else if (Date.parse(duplicate.at ?? duplicate.date) !== Date.parse(e.at ?? e.date) && duplicate.checkedOn === e.checkedOn) s.state = "conflict";
    }
  }
  const snapshot:Snapshot = { version: 1, refreshed: today, releases };
  return { snapshot, sources: sources.map(({ entries, ...rest }) => ({ ...rest, count: entries.length })) };
}
