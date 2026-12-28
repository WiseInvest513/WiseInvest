import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const paths = [];
let replies = {};
// Replay the actual December edition even after the site publishes later entries.
const edition = (name,until) => JSON.parse(readFileSync(new URL("../lib/"+name+".json",import.meta.url),"utf8"))
  .filter(e=>e.date<=until);
const load = createTsLoader({
  "./reviewed-releases.json":[],
  "@/lib/calendar-events.json":edition("calendar-events","2027-01-01"),
  "@/lib/market-notes.json":edition("market-notes","2026-12-23"),
  "./ticks": { async ticks(path) {
    paths.push(path);
    if (path in replies) return replies[path];
    throw new Error("private diagnostics");
  } },
  "./news-catalog.json": {fetchedAt:"2025-02-01T00:00:00Z",items:[]},
});
const { briefingWindow } = load("lib/mcp/briefing.ts");
const { search } = load("lib/mcp/research.ts");
const { newsTool } = load("lib/mcp/news.ts");
const at = (t,time) => {
  t.mock.timers.enable({apis:["Date"],now:Date.parse(time)});
  paths.length=0;
  replies={};
};
const macro = "/api/market/macro";
const earnings = "/api/market/earnings-calendar";
const crypto = "/api/crypto/news?channel=main&limit=20";
const news = "/api/news";
const headline = {title:"美联储会议纪要公布前，投资者关注利率",link:"https://finance.yahoo.com/a",age_hours:0.3};

test("自然周从北京周一到周日，支持跨年、周日和本地午夜", t=>{
  at(t,"2026-12-27T15:59:59Z");
  assert.equal(briefingWindow("今天有什么大事").from,"2026-12-27");
  assert.equal(briefingWindow("下个星期有什么值得关注的？").from,"2026-12-28");
  t.mock.timers.tick(1000);
  assert.equal(briefingWindow("今日要闻").from,"2026-12-28");
  for (const q of ["本周有没有什么大事件？","这周有哪些要事","这个星期需要留意什么","这一周美股有什么看点"]) {
    const {from,to} = briefingWindow(q,"2027-01-03");
    assert.deepEqual([from,to],["2026-12-28","2027-01-03"]);
  }
  assert.equal(briefingWindow("下周有什么大事","2027-01-03").to,"2027-01-10");
  for (const q of ["本周和下周的大事","下周一有什么大事","本周开户要注意什么","今天美股 IPO 有什么大事","今天的文章重点","今天怎么入金"]) {
    assert.equal(briefingWindow(q),undefined,q);
  }
});

test("按完整周选重点，日历和快讯请求不携带用户提问，近期手记与本周分开",async t=>{
  at(t,"2026-12-28T13:00:00Z");
  replies[news]={source:"cache",data:[headline,headline,{...headline,title:"旧",age_hours:50},
    {...headline,title:"无时间",age_hours:null},{...headline,link:"javascript:x",title:"危险"},
    {...headline,title:"未来",age_hours:-1}]};
  const r=await search.run({query:"本周有没有什么大事件，重点需要关注什么？",limit:1});
  assert.deepEqual(new Set(paths),new Set([news,crypto,macro,earnings]));
  assert.equal(r.data.brief.focus.length,1);
  assert.ok(r.data.brief.total>6);
  assert.match(r.data.brief.focus[0].title,/会议纪要/);
  assert.match(r.summary,/重点[\s\S]+通胀/);
  assert.equal(r.data.brief.background,undefined);
  assert.equal(r.data.stories.length,0);
  assert.match(r.summary,/美债收益率和美元/);
  const feed=r.data.evidence[1];
  assert.equal(feed.data.items.length,1);
  assert.equal(feed.data.items[0].ageHours,0.3);
  assert.equal(feed.data.items[0].publishedAt,undefined);
  assert.equal((await newsTool.run(feed.request.arguments)).data.items[0].url,feed.data.items[0].url);
  assert.doesNotMatch(JSON.stringify(r),/javascript:|private diagnostics/);
  assert.match(r.summary,/相关快讯/);
  assert.ok(r.warnings.length<=2);
});

test("真实手记按提问时刻取最新阶段，后续复盘可读且不冒充前瞻",async t=>{
  at(t,"2026-12-15T08:00:00Z");
  const find = async () => {
    const r=await search.run({query:"今天有什么大事？"});
    return r.data.stories.find(s=>s.eventDate==="2026-12-15" && /PPI/i.test(s.url));
  };
  assert.equal((await find()).stage,"公布前瞻");
  t.mock.timers.tick(6*3600000);
  const reaction=await find();
  assert.equal(reaction.stage,"市场反应");
  t.mock.timers.tick(13*3600000);
  // Yesterday's event must stay out of today's brief, even if the review was posted today.
  assert.equal(await find(),undefined);
  const r=await search.run(reaction.read);
  assert.equal(r.data.entries.at(-1).stage,"收盘复盘");
  assert.equal(r.data.url,reaction.url);
});

test("下周缺主站数据时使用补充日历，按时间换算跨日，保留同刻不同指标并排除旧财报", async t=>{
  at(t,"2026-12-30T03:00:00Z");
  replies[macro]={status:"available",data:{events:[],releases:[
    {date:"2027-01-03",at:"2027-01-03T20:30:00Z",title:"就业报告",checkedOn:"2026-12-01"},
    {date:"2027-01-03",at:"2027-01-03T20:30:00Z",title:"服务业 PMI"},
    {date:"2027-01-10",at:"2027-01-10T22:30:00Z",title:"越界"},
    {date:"2027-01-05",title:"无时刻会议"},
  ]}};
  replies[earnings]={status:"stale",data:{coverage:[{date:"2027-01-05",status:"stale",events:[{name:"旧财报",symbol:"OLD"}]}]}};
  const r=await search.run({query:"下周美股有什么大事？"});
  assert.deepEqual(new Set(paths),new Set([macro,earnings,news]));
  assert.deepEqual(r.data.brief.macro.map(e=>e.title),["就业报告","服务业 PMI","无时刻会议"]);
  assert.equal(r.data.brief.macro[0].time,"04:30");
  assert.equal(r.data.brief.macro[2].zone,"美东日期");
  assert.deepEqual(r.data.brief.earningsUS,[]);
  assert.match(r.summary,/可能有遗漏[\s\S]*待复核/);
  assert.doesNotMatch(r.summary,/越界|旧财报|没有大事/);
  assert.ok(r.data.results.length>0);
});

test("合并同一调查的地区简称，同一时间的其他事件继续保留",async t=>{
  at(t,"2026-12-28T14:00:00Z");
  const base={date:"2026-12-28",at:"2026-12-28T15:30:00Z"};
  replies[macro]={data:{events:[{...base,title:"地区制造业调查"},{...base,title:"消费调查"}],releases:[]}};
  const r=await search.run({query:"今天有什么大事？"});
  assert.deepEqual(r.data.brief.macro.map(e=>e.title),["消费调查"]);
  assert.equal(r.data.brief.focus[0].passed,false);
  assert.ok(r.data.brief.focus.some(e=>e.passed));
});

test("源过期、无数据和查询失败均不冒充最新消息，保留明确的缺口",async t=>{
  at(t,"2026-12-28T10:00:00Z");
  replies[crypto]={status:"fresh",checked_at:new Date().toISOString(),fetched_at:new Date().toISOString(),
    data:{items:[{title:"过期消息",published_at:"2026-12-23T02:00:00Z",url:"https://example.org/old"}]}};
  const r=await search.run({query:"下周有什么大事？"});
  assert.equal(r.data.evidence.length,1);
  assert.doesNotMatch(JSON.stringify(r),/过期消息|private diagnostics/);
  assert.match(r.summary,/暂时没有可核实的日程/);
  assert.doesNotMatch(r.summary,/快讯|手记|RSS|ageHours/);
  assert.ok(!r.data.brief.focus.length);
  await assert.rejects(newsTool.run({view:"recent",symbol:"NVDA"}));
});

test("保留指定公司、文章及产品原有检索",async t=>{
  at(t,"2026-12-28T10:00:00Z");
  const company=await search.run({query:"今天英伟达有什么大事？"});
  assert.ok(company.data.evidence.some(e=>e.request.name==="get_company"));
  assert.ok(!(await search.run({query:"本周有什么大事",kind:"article"})).data.brief);
  assert.ok(!(await search.run({query:"今天币安开户需要注意什么"})).data.brief);
});

test("正文与结构化数据都只保留相同事件的快讯和手记，保留原文链接",async t=>{
  at(t,"2026-12-28T13:31:00Z");
  replies[news]={data:[{...headline,title:"英伟达、美光盘前下跌"}, {...headline,title:"美国PCE数据超预期",link:"https://example.org/pce"}]};
  const r=await search.run({query:"本周有什么大事？"});
  assert.doesNotMatch(JSON.stringify(r),/英伟达|PCE|ageHours|RSS|此前手记|example.org/);
  assert.doesNotMatch(r.summary,/快讯|手记/);
  assert.ok(r.summary.includes("其余日程"));
  assert.ok(r.summary.includes(r.data.brief.original.url));
  assert.ok(r.data.brief.original.url.endsWith("/market-calendar/2026-12-28"));
  for (const event of edition("calendar-events","2027-01-01").filter(e=>e.date>="2026-12-28")) {
    assert.ok(r.summary.includes(event.title),event.title);
  }
  const today=await search.run({query:"今天有什么大事？"});
  assert.match(today.summary,/已过计划时间/);
  assert.ok(today.data.brief.original.url.includes("/daily/"));
  assert.match(today.summary,/零售股/);
  assert.match(today.summary,/工业设备/);
});

test("官方核对日期纠正旧日程，补充非农，发布机构链接可追溯，更晚核对优先",async t=>{
  at(t,"2026-12-28T10:00:00Z");
  const item={date:"2027-01-06",title:"ISM 服务业 PMI",at:"2027-01-06T15:00:00Z",checkedOn:"2026-12-17"};
  const reader=createTsLoader({"./ticks":{async ticks(path) {
    if (path===macro) return {status:"available",data:{events:[],releases:[item]}};
    throw new Error("offline");
  }},"@/lib/calendar-events.json":edition("calendar-events","2027-01-01"),
     "@/lib/market-notes.json":edition("market-notes","2026-12-23")});
  const run=reader("lib/mcp/research.ts").search.run;
  const r=await run({query:"下周有什么大事？"});
  const group=r.data.brief.macro.filter(e=>e.title===item.title);
  assert.equal(group.length,1);
  assert.equal(group[0].date,"2027-01-07");
  assert.equal(group[0].time,"23:00");
  assert.match(r.summary,/美国非农就业报告/);
  assert.match(r.data.brief.overview,/周五 21:30 美国非农就业报告/);
  assert.ok(r.data.brief.assets.some(([name])=>name==="标普500"));
  assert.ok(r.data.followUps.some(q=>q.includes("ADP")));
  assert.match(r.summary,/先看工资涨幅/);
  assert.match(r.summary,/www.bls.gov/);
  assert.match(r.summary,/www.ismworld.org/);
  assert.ok(r.summary.includes("https://www.wise-invest.org/market-calendar)"));
  assert.doesNotMatch(r.summary,/market-calendar\/2027-01-04/);
  item.checkedOn="2026-12-29";
  t.mock.timers.tick(86400000);
  const newer=await run({query:"下周有什么大事？"});
  assert.equal(newer.data.brief.macro.find(e=>e.title===item.title).date,item.date);
});

test("通俗版用正在发生的日程选重点，情景、资产和追问跟随主题变化",async t=>{
  at(t,"2026-12-28T13:00:00Z");
  const early=await search.run({query:"今天有什么大事？"});
  assert.match(early.data.brief.leadTitle,/库存/);
  t.mock.timers.tick(31*60000);
  const today=await search.run({query:"今天有什么大事？"});
  const week=await search.run({query:"本周有什么大事？"});
  assert.match(today.data.brief.leadTitle,/制造业/);
  assert.match(today.summary,/已过计划时间/);
  assert.doesNotMatch(today.summary,/比特币|黄金|非农/);
  assert.match(week.summary,/周四 03:00/);
  assert.match(week.summary,/★★★/);
  assert.match(week.summary,/纳斯达克100/);
  assert.match(week.summary,/黄金/);
  assert.match(week.summary,/比特币/);
  assert.notDeepEqual(week.data.followUps,today.data.followUps);
  for (const r of [early,today,week]) {
    const {brief,followUps}=r.data;
    assert.ok(r.summary.includes(brief.overview));
    assert.match(brief.overview,/30 秒看懂/);
    assert.match(r.summary,/星级不预测涨跌/);
    assert.ok(brief.focus.every(e=>[1,2,3].includes(e.stars)));
    assert.ok(brief.scenarios.length>=2);
    assert.ok(brief.assets.length>=2);
    assert.ok(followUps.length===2 && followUps.every(q=>q.endsWith("？") && r.summary.includes(q)));
    for (const [key,value] of [...brief.scenarios,...brief.assets]) {
      assert.ok(r.summary.includes(key) && r.summary.includes(value));
    }
  }
});

test("只显示真实相关手记，简报不把旧结果当成新预告，缺数时不编造情景",async t=>{
  at(t,"2026-12-15T14:00:00Z");
  const r=await search.run({query:"今天有什么大事？"});
  for (const s of r.data.stories) assert.ok(r.summary.includes(s.url));
  t.mock.timers.tick(86400000*18);
  const empty=await search.run({query:"下周有什么大事？"});
  assert.equal(empty.data.brief.scenarios,undefined);
  assert.deepEqual(empty.data.followUps,[]);
  assert.doesNotMatch(empty.summary,/30 秒看懂|★|不同结果|和你的投资/);
});
