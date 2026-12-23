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
const gdp = { at, metric:"gdp", name:"GDP", country:"US", referencePeriod:"3rd Quarter 2026",
  basis_status:"identified", consensus_timing:"pre_release", fetched_at:early,
  previous:{value:2,unit:"%"}, consensus:{value:0,unit:"%"}, actual:{value:3,unit:"%"} };
const compare = (title, releases, now = after) => compareRelease(comparisonFor(event(title)), {data:{releases}}, Date.parse(now));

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
  const row = compare(title,[gdp],early).rows[0];
  assert.equal(row.previous,"2.0%");
  assert.equal(row.consensus,"0.0%");
  assert.equal(row.actual,undefined);
  for(const patch of [{country:"CN"}, {at:early}, {basis_status:"ambiguous"}, {referencePeriod:"2nd Quarter 2026"},
    {consensus_timing:"post_release"}, {fetched_at:at}, {consensus:{value:2,unit:"K"}}]){
    assert.equal(compare(title,[{...gdp,...patch}]).rows[0].consensus,undefined);
  }
  assert.equal(compare(title,[{...gdp,fetched_at:after}]).rows[0].actual,"3.0%");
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
