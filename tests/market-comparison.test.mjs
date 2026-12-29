import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "@/lib/market-releases": {},
  "./market-releases": { marketReleases: [
    { topic:"PCE", date:"2026-11-25", source:"BEA", url:"https://www.bea.gov/test", monthly:{ period:"2026-10", change:0 } },
    { topic:"PCE", date:"2026-12-23", source:"BEA", url:"https://www.bea.gov/test2", monthly:{ period:"2026-11", change:0.2 } },
  ] },
});
const { comparisonFor, compareRelease } = load("lib/market-comparison.ts");
const event = (title, date = "2026-12-23") => ({ title, date, time:"21:30", category:"经济数据" });
const early = "2026-12-23T13:00:00Z", after = "2026-12-23T13:31:00Z";
const at = "2026-12-23T13:30:00Z";
const gdp = { at, basis:"季调 · 年化环比；轮次以原文为准", metric:"gdp", name:"GDP", country:"US", referencePeriod:"3rd Quarter 2026",
  basis_status:"identified", consensus_timing:"pre_release", fetched_at:early,
  previous:{value:2,unit:"%"}, consensus:{value:0,unit:"%"}, actual:{value:3,unit:"%"} };
const official = { at, metric:"gdp", source:"BEA", confirmation:"confirmed", title:"GDP · 第三次估计", referencePeriod:gdp.referencePeriod };
const compare = (title, releases, now = after) => compareRelease(comparisonFor(event(title)), {data:{releases,events:[official]}}, Date.parse(now));

test("identifies the reference month across a year boundary, excluding productivity, earnings and wrong country", () => {
  assert.equal(comparisonFor(event("美国 12 月 CPI", "2027-01-12")).period, "2026-12");
  for (const title of ["美国第三季度非农生产率", "英国11月PPI", "美国10月CPI预期调查公司财报"]) {
    const item = event(title);
    if (title.includes("财报")) item.category = "美股财报";
    assert.equal(comparisonFor(item), null);
  }
  assert.equal(comparisonFor({...event("美国11月PCE"), time:"待定"}),null);
});

test("the same time can cover different metrics, using only known publications from before the cutoff", () => {
  const title = "美国11月PCE物价指数、个人收入与支出";
  const before = compare(title, [gdp], early);
  assert.equal(before.released, false);
  assert.equal(before.rows[0].actual, undefined);
  assert.equal(before.rows[0].previous, "0.0%");
  const afterReport = compare(title, [gdp,{...gdp, metric:"pce", name:"PCE Price Index", basis_status:"ambiguous"}]);
  assert.equal(afterReport.rows[0].actual,"0.2%");
  assert.equal(afterReport.rows[0].consensus,undefined);
  assert.equal(afterReport.rows[1].actual,undefined);
  assert.equal(afterReport.sources.length,2);
});

test("GDP requires matching round time, quarter, unit and genuinely pre-release consensus", () => {
  const title = "美国第三季度GDP第三次估计及企业利润修订";
  const row = compare(title,[{...gdp,actual:null}],early).rows[0];
  assert.equal(row.previous,"2.0%");
  assert.equal(row.consensus,"0.0%");
  assert.equal(row.actual,undefined);
  for(const patch of [{country:"CN"}, {at:early}, {basis_status:"ambiguous"}, {referencePeriod:"2nd Quarter 2026"},
    {consensus_timing:"post_release"}, {fetched_at:at}, {consensus:{value:2,unit:"K"}}]){
    assert.equal(compare(title,[{...gdp,actual:null,...patch}]).rows[0].consensus,undefined);
  }
  assert.equal(compare("美国第三季度GDP第二次估计",[{...gdp,fetched_at:after}]).rows[0].actual,"3.0%");
  assert.equal(compare(title,[{...gdp,fetched_at:after}]).rows[0].actual,"4.3%");
});

test("nonfarm K converts to 万人, with a separately identified unemployment rate", () => {
  const jobs = { ...gdp, metric:"jobs", name:"Nonfarm Payrolls", referencePeriod:"2026年11月", fetched_at:after,
    actual:{value:-6,unit:"K"}, previous:{value:144,unit:"K"} };
  const report = compare("美国11月非农就业报告",[jobs,{...jobs,name:"Unemployment Rate",actual:{value:4,unit:"%"}}]);
  assert.deepEqual(report.rows.map(row=>row.actual),["-0.6万人","4.0%"]);
  assert.equal(report.rows[0].previous,"14.4万人");
  assert.equal(report.rows[0].consensus,undefined);
});

test("FRED lookup uses exact observation periods and never substitutes the most recent month", () => {
  const schedule = comparisonFor(event("美国11月PPI与核心PPI"));
  const point = { id:"PPIFIS",unit:"%",period:"2026-12-01",value:6,fetched_at:after,
    history:[{period:"2026-10-01",value:0.08},{period:"2026-11-01",value:-0.12}] };
  const row = reading => compareRelease(schedule,{data:{metrics:{ppi:{readings:[reading]}}}},Date.parse(after)).rows[0];
  assert.equal(row(point).actual,"-0.1%");
  assert.equal(row(point).previous,"0.1%");
  assert.equal(row({...point, fetched_at:early}).actual,undefined);
  assert.equal(row({...point, unit:"K"}).previous,undefined);
  assert.equal(row({...point, history:[]}).actual,undefined);
  assert.equal(compareRelease(schedule).rows[0].actual,undefined);
});

test("published PCE figures use BEA vintages, including when the revised series differs", () => {
  const real = createTsLoader()("lib/market-comparison.ts");
  const events = [event("美国11月PCE与核心PCE物价指数"), event("美国第三季度GDP第三次估计")];
  const schedule = real.comparisonFor(events[0]);
  const before = real.compareRelease(schedule, undefined, Date.parse(early));
  assert.ok(before.rows.every(r => !r.actual && !r.consensus));
  assert.doesNotMatch(real.pceBrief(events,Date.parse(early)).description,/0.1%/);
  const snapshot = {data:{metrics:{pce:{readings:[{
    id:"PCEPI", unit:"%", method:"yoy", frequency:"Monthly", fetched_at:after, period:"2026-11-01", value:3.75,
    history:[{period:"2026-10-01",value:3.8994}]
  }]}}}};
  const result = real.compareRelease(schedule,snapshot,Date.parse(after));
  assert.deepEqual(result.rows.map(r=>[r.previous,r.actual]),[
    ["0.3%","0.1%"],["0.3%","0.2%"],["3.8%","3.8%"],["3.3%","3.4%"]
  ]);
  assert.equal(result.sources.length,2);
  const brief=real.pceBrief(events,Date.parse(after));
  assert.match(brief.headline,/核心 PCE 与 Q3 GDP/);
  assert.match(brief.description,/0.1%、0.2%/);
  assert.equal(real.pceBrief(events.slice(1)),undefined);
});

test("PCE curves only join adjacent, matching year-on-year months up to the release",()=>{
  const {pceHistory}=load("lib/market-comparison.ts");
  const schedule=comparisonFor(event("美国11月PCE"));
  const readings=["PCEPI","PCEPILFE"].map(id=>({
    id, unit:"%", method:"yoy", frequency:"Monthly", fetched_at:after,
    history:["07","09","10","11","12"].map((m,i)=>({period:"2026-"+m+"-01",value:i}))
  }));
  const points=()=>pceHistory(schedule,{data:{metrics:{pce:{readings}}}},Date.parse(after));
  assert.deepEqual(points().map(p=>p.month),["2026-09","2026-10","2026-11"]);
  readings[1].fetched_at=early;
  assert.deepEqual(points(),[]);
  readings[1].fetched_at=after;
  readings[1].method="mom";
  assert.deepEqual(points(),[]);
});

test("BEA 26–56 applies exactly at release, only to the Q3 third estimate",()=>{
  const title="美国第三季度GDP第三次估计及企业利润修订";
  const check=(patch={},now=Date.parse(at))=>compareRelease(comparisonFor({...event(title),...patch}),undefined,now);
  const exact=check();
  assert.equal(exact.rows[0].actual,"4.3%");
  assert.equal(exact.rows[0].previous,"4.3%");
  assert.equal(exact.rows[0].consensus,undefined);
  assert.match(exact.sources[0][0],/^https:\/\/www\.bea\.gov\/news\/2026\/gdp-third-/);
  for(const other of [check({},Date.parse(at)-1),check({time:"21:31"}),check({date:"2026-12-24"}),
    check({title:"美国第三季度GDP第二次估计"}),check({title:"美国第二季度GDP第三次估计"})]){
    assert.equal(other.rows[0].actual,undefined);
    assert.deepEqual(other.sources,[]);
  }
});

test("PCE MoM transform identifiers link to the original FRED series",()=>{
  const readings=["PCEPI_MOM","PCEPILFE_MOM"].map(id=>({
    id,unit:"%",frequency:"Monthly",method:"mom",period:"2026-09-01",value:0.2,fetched_at:after
  }));
  const result=compareRelease(comparisonFor(event("美国9月PCE")),{data:{metrics:{pce:{readings}}}},Date.parse(after));
  assert.deepEqual(result.sources.map(([url])=>url),["https://fred.stlouisfed.org/series/PCEPI","https://fred.stlouisfed.org/series/PCEPILFE"]);
});

test("only the last matching pre-release consensus survives after publication",()=>{
  const title = "美国第三季度GDP第三次估计及企业利润修订";
  const point = { at, basis:gdp.basis, referencePeriod:gdp.referencePeriod,
    recorded_at:early, consensus:{value:4.3,unit:"%"} };
  const forecast = (rows, patch={})=>compare(title,[{...gdp,consensus_timing:"post_release",
    fetched_at:after,pre_release_history:rows,...patch}]).rows[0];
  const prior = {...point,recorded_at:"2026-12-22T11:00:00Z",consensus:{value:4.1,unit:"%"}};
  const row=forecast([point,prior,{...point,recorded_at:at,consensus:{value:7,unit:"%"}}]);
  assert.equal(row.consensus,"4.3%");
  assert.match(row.consensusAt,/21:00/);
  for(const invalid of [{recorded_at:at},{recorded_at:after},{recorded_at:early.slice(0,-1)},{basis:"同比"},
    {at:early},{referencePeriod:"2nd Quarter 2026"},{consensus:{value:4,unit:"K"}}])
    assert.equal(forecast([{...point,...invalid}]).consensus,undefined);
  assert.equal(forecast([],{consensus_timing:"pre_release",actual:null,fetched_at:early}).consensus,undefined);
  assert.equal(compare(title,[gdp]).rows[0].consensus,undefined);
  assert.equal(compare("美国第三季度GDP第二次估计",[{...gdp,pre_release_history:[point]}]).rows[0].consensus,undefined);
  assert.equal(compare(title,[{...gdp,consensus_recorded_at:early,fetched_at:after}]).rows[0].consensus,"0.0%");
});

test("payroll forecasts in millions retain units and do not invent prior readings",()=>{
  const report={...gdp,name:"Nonfarm Payrolls",metric:"jobs",referencePeriod:"2026年11月",basis:"季调 · 月度新增人数",
    previous:null,actual:null,consensus:{value:0.12,unit:"M"}};
  const row=compare("美国11月非农就业报告",[report]).rows[0];
  assert.equal(row.previous,undefined);
  assert.equal(row.consensus,"12.0万人");
});
