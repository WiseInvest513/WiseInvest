import assert from "node:assert/strict";
import test from "node:test";
import {createTsLoader,loadTsModule} from "./helpers/load-ts-module.mjs";
const {resolveQuestion} = loadTsModule("lib/mcp/linked.ts");
const {library} = loadTsModule("lib/mcp/library.ts");
const {entries} = loadTsModule("lib/anthology/catalog.ts");
const {marketStories} = loadTsModule("lib/market-notes.ts");
const queries=[
  "英伟达最近怎么样？公司的财报、业务、产业链以及主要投资风险是什么？",
  "我想投资纳斯达克，现在有哪些购买方式？哪些基金还可以申购？溢价高不高？",
  "最近比特币为什么下跌？现在想买比特币，需要怎么注册和入金？",
  "巴菲特最近买了什么？他以前是怎么看待这些公司的？",
  "513100 的折溢价是多少，为什么会有溢价？"
];

test("different phrasings resolve to ordinary read-only calls, not a UI preset",()=>{
  const requests = q=>resolveQuestion(q).calls;
  for(const company of ["台积电","英伟达","苹果","特斯拉","谷歌","微软","博通"]){
    const calls = requests("查查"+company+"的业务、每股收益和主要风险，再给我看相关的新闻");
    assert.equal(calls[0].name,"get_company",company);
    assert.ok(calls.some(c=>c.name==="get_market_news"));
  }
  const compare=requests("AMD 跟博通、英伟达的财报比较一下").find(c=>c.name==="compare_companies");
  assert.deepEqual(new Set(compare.arguments.symbols),new Set(["NVDA","AMD","AVGO"]));
  assert.deepEqual(requests("标普 500 和纳指谁的最大回撤更多？").filter(c=>c.name==="get_index_history").map(c=>c.arguments.symbol),["NDX","SPX"]);
  assert.deepEqual(requests("查一下 017091 代销额度")[0].arguments.code,"017091");
  assert.equal(requests("巴菲特和段永平共同持仓")[0].arguments.mode,"common");
  assert.equal(requests("哪些机构持有苹果")[0].arguments.mode,"company");
  assert.equal(requests("港股新股历史胜率")[0].arguments.market,"hk");
  assert.equal(requests("交易所公告里有哪些币安公告？")[0].arguments.channel,"binance");
  assert.deepEqual(requests("验证码 513100 是什么意思？"),[]);
  assert.deepEqual(requests("什么是摩天轮？"),[]);
});

test("unrelated codes stay local and requested filters survive cross-site discovery",()=>{
  for (const q of ["币安 App 怎么注册","下载 OKX APP","我的邀请码是123456","验证码 111111"]) {
    assert.deepEqual(resolveQuestion(q).calls,[],q);
  }
  const venue=resolveQuestion("如何查询 OKX 交易所公告");
  assert.deepEqual(venue.calls[0].arguments,{market:"crypto",channel:"all",query:"OKX",limit:4});
  assert.match(venue.warnings.join(),/未接入 OKX/);
  const apple=resolveQuestion("巴菲特上季度持有苹果多少股").calls[0];
  assert.deepEqual(apple.arguments,{holder:"buffett",quarter:"previous",symbol:"AAPL",limit:6});
  assert.equal(resolveQuestion("巴菲特 2026 年第二季度持有苹果多少股").calls[0].arguments.quarter,"2026Q2");
  assert.equal(resolveQuestion("巴菲特以前怎么看可口可乐").calls.find(c=>c.name==="search_wealth_library").arguments.query,"可口可乐");
  assert.equal(resolveQuestion("巴菲特以前怎么看达美航空").calls.find(c=>c.name==="search_wealth_library").arguments.query,"达美航空");
  assert.equal(resolveQuestion("巴菲特卖了什么，以前怎么看这些公司").direction,"sell");
  const stocks=resolveQuestion("英伟达和微软，英伟达最近有哪些风险和新闻");
  assert.equal(stocks.calls.find(c=>c.name==="get_market_news").arguments.symbol,"NVDA");
  const funds=resolveQuestion("513100 和 159941 的折溢价对比");
  for (const view of ["premium","premium_history"]) {
    assert.deepEqual(funds.calls.filter(c=>c.arguments.view===view).map(c=>c.arguments.code),["513100","159941"]);
  }
});

test("机构反查把原始持仓放在首位，完整返回超过六家的同季样本", async () => {
  const reportDate = "2026-09-30";
  const holders = Array.from({length:9}, (_,i)=>({
    reportDate, fundId:"f"+i, fundName:"机构"+i, cusip:"874039100", shareType:"SH", securityClass:"COM",
    name:"TSM", shares:100-i, value:(100-i)*5, weight:i+1,
  }));
  const index = {currentReportDate:reportDate,previousReportDate:"2026-06-30",people:[],
    funds:holders.map(h=>({id:h.fundId,name:h.fundName})),
    companies:[{symbol:"TSM",name:"台积电",holders}]};
  const {search}=createTsLoader({"./ticks":{ticks:async () => index}})("lib/mcp/research.ts");
  const result=await search.run({query:"最新一期披露中，哪些机构持有台积电？持股数量最多的机构，也一定是仓位最高的吗？"});
  assert.equal(result.data.evidence[0].data.holders.length,9);
  assert.equal(result.data.results[0].url,result.sources[0].url);
  assert.match(result.sources[0].url,/hold\/companies\/TSM/);
  assert.match(result.summary,/数量最多.*机构0/);
  assert.match(result.summary,/仓位最高.*机构8/);
  assert.deepEqual(result.data.lessons,[]);
});

test("mixed prompts join both sites even when one upstream feed fails", async ()=>{
  const paths=[];
  const loader=createTsLoader({"./ticks":{ticks:async path=>{
    paths.push(path);
    if(path==="/api/daily-board")return {expected:{etf_close_date:"2026-12-18",fund_subscription_date:"2026-12-19"},
      etfs:{data:[{name:"纳斯达克100ETF",code:"513100",nav:1.8307,market_price:2.145,premium:17.17,
        premium_snapshot_status:"fresh",premium_alignment:"expected_lag",premium_nav_as_of:"2026-12-17",premium_quote_as_of:"2026-12-18"}]},
      funds:{data:[{name:"纳斯达克100指数",code:"017091",subscription_status:"limited",subscription_as_of:"2026-12-18",
        subscription_snapshot_status:"fresh",daily_limit_cny:200}]}};
    throw Error("SECRET_PRIVATE_ERROR");
  }}});
  const {search}=loader("lib/mcp/research.ts");
  const results=await Promise.all(queries.map(query=>search.run({query})));
  const [company,index,btc,investor,etf]=results.map(r=>r.data);
  for (const r of results) {
    assert.ok(r.data.guides.length);
    assert.ok(r.sources.some(s=>s.url.startsWith("https://www.wise-invest.org/")));
    assert.doesNotMatch(JSON.stringify(r),/SECRET_PRIVATE_ERROR/);
  }
  assert.equal(company.guides[0].articleId,"nvidia-business-earnings");
  assert.ok(company.evidence.some(e=>e.request.name==="get_company" && e.warnings.length));
  assert.ok(company.evidence.some(e=>e.request.name==="get_industry_chain"));
  assert.equal(index.evidence.find(e=>e.request.arguments.view==="quota").data.fresh,0);
  assert.ok(index.guides.some(g=>g.articleId==="nasdaq-investment-guide"));
  assert.ok(btc.evidence.some(e=>e.request.name==="get_crypto_market" && e.unavailable));
  assert.ok(btc.evidence.some(e=>e.request.arguments.channel==="oi"));
  assert.ok(btc.guides.some(g=>g.articleId==="biance-guide") && btc.guides.some(g=>g.articleId==="okx-guide"));
  assert.ok(btc.funding.some(r=>r.id==="exchange"));
  assert.ok(investor.evidence.some(e=>e.request.name==="search_wealth_library" && !e.unavailable));
  assert.ok(etf.guides.some(g=>g.articleId==="etf-premium-nav"));
  assert.equal(etf.evidence[0].data.rows[0].premiumPct,17.17);
  assert.equal(etf.evidence[1].request.arguments.view,"premium_history");
  const lesson=await search.run(etf.lessons[0].read);
  assert.ok(lesson.data.links.some(r=>r.articleId==="etf-premium-nav"));
  assert.ok(!paths.some(p=>/英伟达|下跌|股东|为什么|%E[0-9A-F]/.test(p)), "raw prompts stay local");
});

test("registered market notes and lessons have unambiguous reading parameters", async ()=>{
  const {search}=loadTsModule("lib/mcp/research.ts");
  for(const story of marketStories){
    const r=await search.run({query:story.lead.title,kind:"story"});
    const note=r.data.stories.find(s=>s.read.storyId===story.slug);
    const read=await search.run(note.read);
    assert.equal(read.data.entries.length,story.entries.length);
    assert.equal(read.data.url,note.url);
  }
  for(const args of [{lessonId:"../secret"},{lessonId:"etf-cost",storyId:"secret"},{lessonId:"etf-cost",page:2},{storyId:"private"},{storyId:"x",articleId:"IBKR"}]){
    await assert.rejects(search.run(args));
  }
});

test("each public anthology document and registered letter year opens, retaining speaker context and PDF pages",async()=>{
  for(const item of entries) for(const year of item.years??[undefined]){
    const {data}=await library.run({documentId:item.id,year});
    assert.ok(data.text.trim(),item.id);
    assert.equal(data.year,year);
    if (item.path.endsWith(".pdf")) assert.match(data.text,/PDF 第 1 页/);
    if (data.nextPage) assert.equal((await library.run(data.nextPage)).data.page,2);
  }
  const delta=await library.run({author:"buffett",query:"达美航空"});
  assert.ok(delta.data.results.some(r=>r.year===2020 && r.excerpt.includes("达美航空")));
  assert.ok(delta.data.results.some(r=>r.year===1990 && r.contextWarning));
  const pdf=await library.run({author:"lilu",query:"姜国华教授"});
  assert.ok(pdf.data.results.some(r=>r.matchedIn==="正文" && r.read.documentId.startsWith("lilu-")));
  for(const args of [{documentId:"../../package.json"},{documentId:entries[0].id,year:2001},{page:3}]) await assert.rejects(library.run(args));
});
