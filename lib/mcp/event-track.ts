import { finite, row, timestamp, validDate } from "./market-data";
import { addDaysToDateKey } from "@/lib/calendar-dates";

export type Figure = { value:number; unit:string; text:string };
export type Observation = {
  title:string; at:string; capturedAt:string; referencePeriod?:string; actual?:Figure;
  forecast?:Figure; previous?:Figure; comparison?:"高于预期"|"低于预期"|"符合预期";
};

function figure(raw:unknown):Figure|undefined {
  const item = row(raw);
  const value = finite(item.value);
  if (value === null || typeof item.unit !== "string" || !/^(?:%|K|M|B|T|bp|bps|USD|index|points?)?$/i.test(item.unit)) return;
  if (item.unit === "K" && Number.isInteger(value)) return { value, unit: item.unit, text: String(value / 10) + "万" };
  const scale = ({ K: "千", M: "百万", B: "十亿", T: "万亿" } as Record<string, string>)[item.unit] ?? item.unit;
  return { value, unit: item.unit, text: String(value) + scale };
}

export function observation(raw:unknown):Observation|undefined {
  const r = row(raw);
  const at = timestamp(r.at, true);
  const capturedAt = timestamp(r.fetched_at);
  if (!at || !capturedAt || Date.parse(capturedAt) > Date.now() || !r.title || typeof r.title !== "string" ||
    r.basis_status !== "identified" || r.text_event || (Array.isArray(r.variants) && r.variants.length)) return;
  const released = Date.parse(at) <= Date.now() && Date.parse(capturedAt) >= Date.parse(at);
  const actual = released ? figure(r.actual) : undefined;
  const recorded = timestamp(r.consensus_recorded_at);
  const forecast = r.consensus_timing === "pre_release" && recorded && Date.parse(recorded) < Date.parse(at)
    && Date.parse(recorded) <= Date.parse(capturedAt) ? figure(r.consensus) : undefined;
  const previous = figure(r.previous);
  if (!actual && !forecast) return;
  return {
    title: r.title.slice(0, 120), at, capturedAt, actual, forecast, previous,
    referencePeriod: typeof r.referencePeriod === "string" ? r.referencePeriod.slice(0, 60) : undefined,
    comparison: actual && forecast && actual.unit === forecast.unit ?
      actual.value === forecast.value ? "符合预期" : actual.value > forecast.value ? "高于预期" : "低于预期" : undefined,
  };
}

// Broad topics used for education are deliberately narrower when linking actual releases.
const topics: [string, RegExp][] = [
  ["minutes", /会议纪要|FOMC minutes/i], ["conference", /美联储.*(?:发布会|记者会)/], ["decision", /利率决议|美联储利率决定/],
  ["fomc", /议息会议|FOMC/i], ["adp", /ADP|小非农/i], ["jobs", /非农|nonfarm payroll/i],
  ["cpi", /\bCPI\b|消费者价格指数/i], ["ppi", /\bPPI\b|生产者价格/i], ["pce", /\bPCE\b|个人消费支出物价/i],
  ["jolts", /JOLTS|职位空缺/i], ["claims", /初请|续请|申领失业|失业金人数|失业救济申领/],
  ["nowcast", /GDP 即时预测/], ["gdp", /GDP|国内生产总值/i], ["retail", /零售销售/], ["durable", /耐用品订单/], ["housing", /新屋开工|营建许可/],
  ["ismServices", /ISM.*服务业/i], ["ismManufacturing", /ISM.*制造业/i], ["pmi", /PMI|采购经理指数/i], ["trade", /商品和服务贸易/],
  ["regional", /(?:得州|德州|达拉斯联储).*制造业/], ["empire", /纽约联储制造业/], ["philly", /费城联储制造业/],
  ["expectations", /消费者预期调查/], ["spending", /家庭支出调查/], ["leaders", /商业领袖调查/],
  ["weekly", /每周经济指数/], ["earnings", /财报|业绩电话会/], ["inventory", /商品贸易和零售|贸易和库存初/],
  ["auction", /国债拍卖|拍卖.*国债/], ["oil", /原油库存/], ["production", /工业产出|工业生产/],
];
export const topicOf = (title:string) => topics.find(([, pattern]) => pattern.test(title))?.[0];
export function sameTopic(a:string, b:string) {
  const topic = topicOf(a);
  return a === b || (!!topic && !["earnings", "auction"].includes(topic) && topic === topicOf(b));
}
export const nearDate = (a:string, b:string) => validDate(a) && validDate(b) && Math.abs(Date.parse(a) - Date.parse(b)) <= 3 * 86400000;
export function beijingTime(at:string) {
  const t = new Date(Date.parse(at) + 8 * 3600000).toISOString();
  return { date: t.slice(0, 10), time: t.slice(11, 16) };
}
type Note={stage:string;recordedAt:string;title:string;summary:string;url:string;read?:{storyId:string}};
export function tracking(date:string, time:string|undefined, notes:Note[], observations:Observation[], now = Date.now()) {
  const at = time && /^\d\d:\d\d$/.test(time) ? Date.parse(date + "T" + time + ":00+08:00") : NaN;
  const past = Number.isFinite(at) ? now >= at : addDaysToDateKey(date, 1) <= beijingTime(new Date(now).toISOString()).date;
  const timeline = notes.filter(n => Date.parse(n.recordedAt) <= now && (n.stage === "公布前瞻" ||
    (past && (!Number.isFinite(at) || Date.parse(n.recordedAt) >= at))))
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  const latest = timeline.filter(n => !past || n.stage !== "公布前瞻").at(-1);
  const stage = latest && latest.stage !== "公布前瞻" ? latest.stage :
    observations.some(o => o.actual) ? "公布结果" : past ? "等待核实" : "公布前瞻";
  return { stage, timeline, latest, observations };
}
export function displayObservation(o:Observation) {
  return [o.title, o.actual && "公布值 " + o.actual.text, o.forecast && "公布前预期 " + o.forecast.text,
    o.previous && "前值 " + o.previous.text, o.comparison].filter(Boolean).join(" · ");
}
