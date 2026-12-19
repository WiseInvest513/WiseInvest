import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";
function knowledge(ticks = async () => { throw new Error("offline"); }) {
  const {knowledgeTools} = createTsLoader({ "./ticks": { ticks } })("lib/mcp/knowledge.ts");
  return Object.fromEntries(knowledgeTools.map(t => [t.name,t.run]));
}
const { search_wise, search_wealth_library, get_market_calendar } = knowledge();
test("search returns only public descriptions, links and article metadata", async () => {
  const res = await search_wise({query:"ETF 净申购"});
  assert.ok(res.data.results.some(h=>h.kind==="question"));
  assert.ok(res.data.results.some(h=>h.kind==="article" && h.url.includes("/articles/etf/")));
  for (const hit of res.data.results) {
    assert.ok(hit.summary.length <= 240);
    assert.ok(Object.keys(hit).every(k=>["kind","title","url","date","summary"].includes(k)));
  }
  assert.ok((await search_wise({query:"见证开户"})).sources.some(s=>s.url.endsWith("/witness")));
  assert.ok((await search_wise({query:"币安", kind:"product"})).sources.some(s=>s.url.includes("/platforms/")));
  assert.ok((await search_wise({ query:"NVDA" })).sources.some(s => s.title.includes("英伟达")));
  await assert.rejects(search_wise({query:" "}));
  await assert.rejects(search_wise({query:"ETF", limit:200}));
});
test("anthology narrows to a matching letter and returns the correct year and original link", async () => {
  const { data } = await search_wealth_library({ author:"buffett",kind:"股东信",year:2022 });
  assert.equal(data.total,1);
  assert.equal(new URL(data.results[0].url).searchParams.get("year"),"2022");
  assert.match(data.results[0].reading.original,/berkshirehathaway\.com/);
  const all = await search_wealth_library({ author:"buffett", kind:"股东信" });
  assert.doesNotMatch(all.summary, /null|undefined/);
  assert.ok(all.data.results.every(h => !h.reading && h.year === null));
  const hits=await search_wealth_library({query:"本分", author:"duan"});
  assert.ok(hits.data.total>0 && hits.data.results.every(h=>h.author==="段永平"));
  assert.equal((await search_wealth_library({author:"buffett", year:2099})).data.total,0);
});
test("calendar preserves published stages, handles missing feeds and rejects invalid windows", async () => {
  const args={from:"2026-12-15", to:"2026-12-16", query:"PPI"};
  const response=await get_market_calendar(args);
  assert.equal(response.data.beijing.events[0].notes[0].stage,"公布前瞻");
  assert.ok(response.warnings.some(s=>s.includes("不可用")));
  assert.ok(response.sources.some(s=>s.url.includes("/daily/")));
  await assert.rejects(get_market_calendar({...args, to:"2026-12-14"}));
  await assert.rejects(get_market_calendar({...args, from:"2026-02-29"}));
  await assert.rejects(get_market_calendar({...args, to:"2027-03-22"}));
});
test("calendar dates keep exchange time, stale flags and release estimates separate", async () => {
  const {get_market_calendar: run}=knowledge(async path=> {
    assert.equal(path,"/api/market/earnings-calendar");
    return {status:"stale", data:{coverage:[{date:"2026-12-17",status:"stale",events:[
      {name:"Micron", symbol:"MU",session:"after",confirmation:"estimated",fiscalPeriod:"Nov 2026"}
    ]}]}};
  });
  const { data, warnings }=await run({from:"2026-12-17",to:"2026-12-18",query:"MU",kind:"earnings"});
  assert.ok(data.beijing.events.some(e=>e.date==="2026-12-18"));
  assert.equal(data.newYork.earnings[0].date,"2026-12-17");
  assert.equal(data.newYork.earnings[0].confirmation,"estimated");
  assert.ok(warnings.some(s=>s.includes("过期")));
});
