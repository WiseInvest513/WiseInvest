import { readFileSync, writeFileSync, renameSync, unlinkSync, openSync, closeSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { isQuestion } from "./lib/question-headings.mjs";

const hour = 3600000;
const stages = ["preview", "result", "reaction", "review"];
const nyHour = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", hour: "2-digit" });
const sameEvent = (a, b) => a.date === b.date && a.event === b.event;
const check = (ok, message) => { if (!ok) throw new Error(message); };
const validText = value => typeof value === "string" && value.trim().length > 0;

// Anchor at NY midday so the correct offset applies on both sides of a DST change.
function eastern(day, h) {
  const noon = day + 17 * hour;
  return noon + (h - Number(nyHour.format(noon))) * hour;
}

export function timing({ date, time }) {
  const day = Date.parse(date + "T00:00:00Z");
  // Calendar dates already refer to Beijing. A session label opens a search window only.
  const start = time === "盘后" ? eastern(day - 24 * hour, 16)
    : time === "盘前" ? eastern(day, 4)
    : Date.parse(date + "T" + (time === "全天" ? "00:00" : time) + ":00+08:00");
  let tradingDay = day - 24 * hour;
  while (eastern(tradingDay, 16) <= start || [0, 6].includes(new Date(tradingDay).getUTCDay())) {
    tradingDay += 24 * hour;
  }
  // A research reminder, never evidence that a trading session took place.
  return { start, review: eastern(tradingDay, 16) };
}

export function watch(calendar, notes, now = Date.now()) {
  const tasks = [];
  for (const item of calendar) {
    if (item.impact !== "high") continue;
    const { start, review } = timing(item);
    if (now < start - 24 * hour || now > review + 72 * hour) continue;
    const { date, title: event, time, category, description } = item;
    const done = notes.filter(n => sameEvent(n, { date, event })).map(n => n.stage);
    if (done.includes("review")) continue;
    let stage;
    if (now < start) {
      if (!done.length) stage = "preview";
    } else if (!done.includes("result")) stage = "result";
    else if (now >= review) stage = "review";
    else if (!done.includes("reaction")) stage = "reaction";
    if (stage) tasks.push({ date, event, time, category, stage, description, start });
  }
  return tasks.sort((a,b) => (a.stage === "preview") - (b.stage === "preview") || a.start - b.start)
    .map(({start, ...task}) => task);
}

// A weekly push from an isolated clone may reach main before the local checkout.
// Missing dates can be researched, never imported from this alternate input.
export function monitor(calendar, notes, now = Date.now(), upstream = []) {
  const dates = new Set(calendar.map(e => e.date));
  const through = [...dates].sort().at(-1);
  const tomorrow = new Date(now + 32 * hour).toISOString().slice(0,10);
  const monday = new Date(tomorrow + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const calendarExpired = !through || through < monday.toISOString().slice(0,10);
  const tasks = watch(calendar, notes, now);
  const pendingCalendar = watch(upstream.filter(e => !calendar.some(local => local.date === e.date
    && local.title === e.title && local.time === e.time && local.impact === e.impact)), notes, now);
  return { through, calendarExpired, tasks, pendingCalendar };
}

function only(obj, keys) {
  check(obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).every(k => keys.includes(k)), "字段格式错误或有多余字段");
}

export function bodyLength(note) {
  const body = [note.intro, ...note.sections.flatMap(s => s.paragraphs)].join("\n");
  return body.replace(/^\s*\|.*$/gm, "").replace(/!?\[.*?\]\(.*?\)/g, "").match(/\p{Script=Han}/gu)?.length ?? 0;
}

function validateStory(note, category) {
  const { author, tags, visual, secondVisual, event } = note;
  check(author === "WiseInvest", "Daily 作者须为 WiseInvest " + event);
  check(Array.isArray(tags) && tags.length >= 2 && tags.length <= 5 && new Set(tags).size === tags.length
    && tags.every(t => validText(t) && t.length <= 18 && t.trim() === t && t !== "Daily"), "需要分类与主题标签 " + event);
  const categoryTag = category === "经济数据" ? "宏观数据" : category;
  const topic = event.match(/CPI|PCE|PPI|零售销售|非农|美联储/i)?.[0];
  check(tags.includes(categoryTag) && (!topic || tags.some(t => t.includes(topic))), "缺少类别或指标标签 " + event);
  if (category === "美股财报") {
    const name = event.split(/[（(]/)[0].trim();
    const ticker = event.match(/[（(]([A-Z.]+)[）)]/)?.[1];
    check(tags.some(t => t.includes(name) || (ticker && t.includes(ticker))), "缺公司标签 " + event);
  }
  check(bodyLength(note) >= 900, "前瞻或结果正文不足 900 个汉字 " + event);
  check(note.sections.length >= 2, "手记至少要有两个问题 " + event);
  check(visual && secondVisual, "Daily 需要两张独立正文图，主图另计 " + event);
  validateVisual(note, visual);
  validateVisual(note, secondVisual);
  check(visual.afterSection !== secondVisual.afterSection, "两张正文图须放在不同章节 " + event);
  // Reordering rows or changing the caption doesn't make a second dataset.
  const values = v => v.rows.map(row => row.value).sort((a, b) => a - b);
  check(!isDeepStrictEqual(values(visual), values(secondVisual)), "两张正文图不能重复使用同一组数据 " + event);
}

function validateVisual(note, v) {
  const { event } = note;
  only(v, ["title","period","heading","unit","caption","source","afterSection","rows"]);
  for (const [k,max] of Object.entries({ title:9, period:20, heading:20, unit:5, caption:100 })) {
    check(validText(v[k]) && v[k].length <= max && !/[\r\n\[\]]/.test(v[k]), "图表字段无效 " + k);
  }
  check(Number.isInteger(v.source) && note.sources[v.source] && Number.isInteger(v.afterSection)
    && v.afterSection > 0 && v.afterSection <= note.sections.length, "图表来源或章节不存在 " + event);
  check(Array.isArray(v.rows) && v.rows.length >= 2 && v.rows.length <= 5
    && new Set(v.rows.map(r=>r.label)).size === v.rows.length, "图表须有 2 至 5 个比较项 " + event);
  for (const row of v.rows) {
    only(row, ["label","value"]);
    check(validText(row.label) && row.label.length <= 8 && Number.isFinite(row.value)
      && String(Math.abs(row.value)).length <= 7 && !String(row.value).includes("e"), "图表数值或标签无效 " + event);
  }
}

export function validate(calendar, notes, now = Date.now()) {
  check(Array.isArray(notes), "观察记录须为数组");
  const seen = new Map();
  const slugs = new Set();
  for (const note of notes) {
    only(note, ["date","event","stage","recordedAt","slug","title","summary","intro","sections","sources","window","monthly","author","tags","visual","secondVisual"]);
    const { date, event, stage, recordedAt, sources, monthly } = note;
    const matches = calendar.filter(e => e.date === date && e.title === event);
    check(matches.length === 1, "日历事件缺失或重名，请先核对改期或改名 " + date + " " + event);
    const key = date + "/" + event;
    const { start, review } = timing(matches[0]);
    const time = Date.parse(recordedAt);
    check(Number.isFinite(time) && new Date(time).toISOString() === recordedAt && time <= now, "记录时间无效或超前 " + key);
    check(stages.includes(stage) && validText(note.title) && validText(note.summary), "阶段或摘要不完整 " + key);
    const history = seen.get(key) ?? [];
    const last = history.at(-1);
    if (!last) {
      check(validText(note.slug) && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(note.slug)
        && note.slug.length <= 70 && !/-\d{4}-\d{2}-\d{2}$/.test(note.slug) && !slugs.has(note.slug),
        "Daily 短文需独立英文短名，不能与其他短文或日期页冲突 " + key);
      slugs.add(note.slug);
    } else check(note.slug === undefined, "后续阶段沿用首条记录的地址 " + key);
    const isLead = stage === "preview" || stage === "result";
    check(isLead ? validText(note.intro) : note.intro === undefined, "仅前瞻和结果需要开场 " + key);
    check(Array.isArray(note.sections) && note.sections.length > 0, "正文缺少章节 " + key);
    for (const section of note.sections) {
      only(section, ["heading","paragraphs"]);
      check(isQuestion(section.heading) && !/^[一二三四五六七八九十]+、/.test(section.heading)
        && Array.isArray(section.paragraphs) && section.paragraphs.length > 0 && section.paragraphs.every(validText),
        "请写自然问句标题和正文，序号由页面生成 " + key);
    }
    check(!last || (last.recordedAt <= recordedAt && stages.indexOf(last.stage) < stages.indexOf(stage)), "重复阶段或顺序错误 " + key);
    check(stage === "preview" ? time < start : time >= start, "记录阶段与日程不符 " + key);
    if (stage === "review" || stage === "reaction") {
      check(history.some(n => n.stage === "result") && validText(note.window), "市场反应需要已公布结果和行情窗口 " + key);
      if (stage === "review") check(time >= review, "尚未到收盘复查时间 " + key);
    } else check(note.window === undefined, "行情窗口仅用于市场反应或复盘");
    check(Array.isArray(sources) && sources.length > 0, "缺少来源 " + key);
    for (const source of sources) {
      only(source, ["name", "url"]);
      check(validText(source.name) && validText(source.url) && new URL(source.url).protocol === "https:", "来源须含名称与 HTTPS 链接 " + key);
    }
    if (isLead) validateStory(note, matches[0].category);
    else check(!["author","tags","visual","secondVisual"].some(k => Object.hasOwn(note,k)), "行情与复盘沿用主文署名、标签与图表");
    if (monthly !== undefined) {
      only(monthly, ["period","change"]);
      check(stage === "result" && matches[0].category === "经济数据" && /CPI|PCE|PPI/i.test(event)
        && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthly.period) && monthly.period <= date.slice(0,7)
        && Number.isFinite(monthly.change), "整体价格指数环比字段无效 " + key);
    }
    history.push(note);
    seen.set(key, history);
  }
}

export function append(calendar, existing, input, now = Date.now()) {
  check(Array.isArray(input) && input.length, "请输入非空数组");
  const next = [...existing];
  for (const entry of input) {
    check(!Object.hasOwn(entry, "recordedAt"), "记录时间由导入器生成");
    const prior = next.find(n => sameEvent(n, entry) && entry.stage === n.stage);
    if (prior) {
      const { recordedAt, ...original } = prior;
      check(isDeepStrictEqual(original, entry), "该阶段已存在，不覆盖原文 " + entry.event);
      continue;
    }
    if (entry.stage === "preview") {
      const item = calendar.find(e => e.date === entry.date && e.title === entry.event);
      check(item && now >= timing(item).start - 24 * hour, "尚未进入公布前 24 小时 " + entry.event);
    }
    next.push({ ...entry, recordedAt: new Date(now).toISOString() });
  }
  validate(calendar, next, now);
  return next;
}

async function run() {
  const [command, file, flag, ...rest] = process.argv.slice(2);
  const read = path => JSON.parse(readFileSync(path, "utf8"));
  const target = new URL("../lib/market-notes.json", import.meta.url);
  const writing = command === "import" && flag === "--write";
  const lock = new URL(target.href + ".lock");
  const fd = writing ? openSync(lock, "wx") : undefined;
  try {
    const calendar = read(new URL("../lib/calendar-events.json", import.meta.url));
    const notes = read(target);
    validate(calendar, notes);
    if (command === "check" || command === "render") {
      const { ensureArtwork } = await import("./daily-artwork.mjs");
      return { records: notes.length, images: await ensureArtwork(notes, command === "render") };
    }
    if (command === "watch") {
      check(!rest.length && ((!file && !flag) || (file === "--calendar" && flag)), "用法 watch [--calendar FILE]");
      return monitor(calendar, notes, Date.now(), flag ? read(flag) : []);
    }
    check(command === "import" && file && (!flag || writing) && !rest.length, "用法 node scripts/market-daily.mjs watch | check | import FILE [--write]");
    const next = append(calendar, notes, read(file));
    const added = next.length - notes.length;
    if (added && writing) {
      const { ensureArtwork } = await import("./daily-artwork.mjs");
      await ensureArtwork(next, true);
      const tmp = new URL(target.href + "." + process.pid + ".tmp");
      writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { flag: "wx" });
      renameSync(tmp, target);
    }
    return { added, records: next.length, written: writing && added > 0 };
  } finally {
    if (fd !== undefined) { closeSync(fd); unlinkSync(lock); }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify(await run(), null, 2)); }
  catch (err) { console.error(err.message); process.exitCode = 1; }
}
