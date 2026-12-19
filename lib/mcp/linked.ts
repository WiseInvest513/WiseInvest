// Resolve public entities before calling data tools. Only normalized tickers,
// fixed topics and catalogue identifiers go upstream, never the full prompt.
import { authors, normalize } from "@/lib/anthology/catalog";
import { marketStories, getStoryBySlug, stages } from "@/lib/market-notes";
import { ToolError, WISE, type ToolResult } from "./core";
import { fundTools } from "./funds";
import { holdTools } from "./hold";
import { ipoTools } from "./ipo";
import { marketTools } from "./markets";
import { newsTool } from "./news";
import { indexTool } from "./indices";
import { calendar } from "./sources";
import { library } from "./library";
import names from "./holder-names.json";
import catalog from "./market-catalog.json";

export const dataTools = [...fundTools, ...holdTools, ...ipoTools, ...marketTools, newsTool, indexTool];
const byName = new Map([...dataTools, calendar, library].map(tool => [tool.name, tool]));
type Call = { name: string; arguments: Record<string, unknown> };
type Evidence = {
  title: string; request: Call; summary: string; asOf?: string | null; sources: ToolResult["sources"];
  warnings: string[]; unavailable: boolean; data?: unknown; summaryOnly?: boolean;
};

const products = [
  { test: /纳斯达克|纳指|nasdaq|\bndx\b/i, symbol: "NDX", keyword: "纳斯达克100" },
  { test: /标普|s&p\s*500|\bspx\b/i, symbol: "SPX", keyword: "标普500" },
  { test: /道琼斯|道指|\bdji\b/i, symbol: "DJI", keyword: "道琼斯" },
];
const groups = [
  ["ai_chip", /AI芯片|人工智能芯片|AI产业链/i], ["memory", /存储|HBM|DRAM/i],
  ["commercial_space", /商业航天/], ["nuclear_fuel", /核电|核燃料/], ["robotics", /机器人/],
] as const;
const aliases: Record<string, string[]> = {
  NVDA:["nvidia","英伟达","辉达"], GOOGL:["谷歌","google","alphabet"], AVGO:["broadcom"], AAPL:["apple"],
  TSLA:["tesla"], MSFT:["microsoft"], AMZN:["amazon"], META:["脸书"], MU:["micron"], ORCL:["oracle"],
  TSM:["tsmc","台积电"], COST:["costco"], AMD:["超微半导体"], ADBE:["adobe"],
};
const companies = new Map<string, string[]>();
for (const c of [...catalog.companies, ...catalog.industries.flatMap(i => i.members)]) {
  if (!c.symbol || !/^[A-Z][A-Z.-]{0,9}$/.test(c.symbol)) continue;
  const list = companies.get(c.symbol) ?? [c.symbol,...aliases[c.symbol] ?? []];
  if (c.name && c.name.length > 1 && !list.includes(c.name)) list.push(c.name);
  companies.set(c.symbol,list);
}

function mentioned(text:string, label:string) {
  if (/[一-鿿]/.test(label)) return normalize(text).includes(normalize(label));
  const t = text.toLowerCase();
  const name = label.toLowerCase();
  let at = t.indexOf(name);
  while (at >= 0) {
    if (!/[a-z0-9]/.test(t[at-1] ?? "") && !/[a-z0-9]/.test(t[at+name.length] ?? "")) return true;
    at = t.indexOf(name,at+1);
  }
  return false;
}

// Short tickers such as APP and NOW also occur in plain language.
const ambiguous = new Set(["APP","BE","SO","NOW","PL","TEAM","NET","SHOP","MU","ARM","BA"]);
const archiveTopics = ["达美航空","可口可乐","美国运通","美国银行","西方石油","雪佛龙","梅西百货","莱纳",
  "能力圈","护城河","航空公司","现金流","回购","分红","价值投资","安全边际"];
const venues = [
  {pattern:/欧易|\bokx\b/i,name:"OKX"}, {pattern:/\bbitget\b/i,name:"Bitget"},
  {pattern:/海妖|\bkraken\b/i,name:"Kraken"}, {pattern:/\bbybit\b/i,name:"Bybit"},
  {pattern:/\bgate\b/i,name:"Gate"},
];

function reportPeriod(text:string) {
  const explicit = text.match(/(20\d{2})年?(?:Q|第?)([1234一二三四])(?:季(?:度)?)?/i);
  if (explicit) return explicit[1]+"Q"+("一二三四".indexOf(explicit[2])+1 || explicit[2]);
  if (/上一?季|上个季度|前一季|上期/.test(text)) return "previous";
}

function companyNames(q:string) {
  const focus = /财报|新闻|消息|风险|估值|业务|产业链|价格|持有|持仓|股价/;
  const clauses = q.split(/[，,。！？；;?!]/);
  const matches = [...companies].flatMap(([symbol,names])=>{
    const labels = names.filter(n=>{
      if (n===symbol && ambiguous.has(symbol) && !q.includes("$"+symbol)) {
        if (symbol==="APP" && /币安|交易所|下载|手机|开户|注册|安装|登录|钱包|欧易|OKX/i.test(q)) return false;
        if (!q.includes(symbol) && !focus.test(q)) return false;
      }
      return mentioned(q,n);
    });
    const mentions = clauses.filter(c=>labels.some(n=>mentioned(c,n)));
    if (!mentions.length) return [];
    return [{symbol,score:mentions.length + Number(mentions.some(c=>focus.test(c))),
      order:Math.min(...labels.map(n=>q.toLowerCase().indexOf(n.toLowerCase())).filter(i=>i>=0))}];
  });
  return matches.sort((a,b)=>b.score-a.score || a.order-b.order).map(m=>m.symbol).slice(0,5);
}

export function resolveQuestion(input:string) {
  const q = input.normalize("NFKC");
  const compact = q.replace(/\s/g,"");
  const calls:Call[] = [];
  const add = (name:string, args:Call["arguments"]) => calls.push({name,arguments:args});
  const warnings:string[] = [];
  const symbols = companyNames(q);
  for (const ticker of q.matchAll(/(?:^|[^A-Za-z0-9])\$([A-Za-z]{1,5})(?![A-Za-z0-9])/g)) {
    const s=ticker[1].toUpperCase();
    if (!symbols.includes(s) && symbols.length<5 && !["BTC","ETH"].includes(s)) symbols.push(s);
  }
  const stock = symbols[0];
  const people = names.filter(p=>p.names.some(n=>mentioned(q,n)));
  const author = authors.find(a=>people.some(p=>p.id===a.id) || mentioned(q,a.name));
  const indexes = products.filter(p=>p.test.test(q));
  const coins = [
    ...(/比特币|\bbtc\b|bitcoin/i.test(q) ? ["BTC"] : []),
    ...(/以太坊|以太币|\beth\b|ethereum/i.test(q) ? ["ETH"] : []),
  ];
  const coin = coins[0];
  const quote = /最近|当前|今日|今天|行情|价格|现价|清算|波动|涨|跌|资金费率|合约|市值|走势|未平仓/;
  const news = /快讯|新闻|公告|消息|资讯|动态|大事/;
  const report = /持仓|持有|重仓|加仓|减仓|增持|减持|买了|卖了|买入|卖出|调仓|披露|13f|建仓|清仓|反查/i;
  const change = /变化|变动|加仓|减仓|增持|减持|买了|卖了|买入|卖出|调仓|建仓|清仓/;
  const tags = stock ? [...new Set([stock, ...companies.get(stock) ?? []])] : [];
  const sensitive = /验证码|邀请码|推荐码|优惠码|激活码|安全码|手机号|证件号|身份证|密码|卡号|账号|订单号|邮编|取款码|提取码|OTP/i.test(q);
  const codes = sensitive ? [] : [...new Set([...q.matchAll(/(?:^|[^A-Za-z0-9])(\d{6})(?![A-Za-z0-9])/g)].map(m=>m[1]))];
  const code = codes[0];
  const quarter = reportPeriod(compact);
  const period = quarter ? {quarter} : {};
  const selling = /减持|减仓|卖了|卖出|清仓|退出/.test(q);
  const buying = /增持|加仓|买了|买入|新建|建仓/.test(q);
  const direction = selling && !buying ? "sell" : buying && !selling ? "buy" : "both";
  const ipo = /\bipo\b|新股|打新|上市首日/i.test(q);
  if (ipo) {
    const market = /港股/.test(q) ? "hk" : /美股/.test(q) ? "us" : /A股|沪深|北交/i.test(compact) ? "cn" : "all";
    const term = code || stock || q.match(/\b[A-Z]{2,5}\b/g)?.find(s=>s!=="IPO");
    const mode = term ? "search" : /首日|胜率|历史|破发/.test(q) ? "history" : "calendar";
    add("get_ipo_data",{market, mode, ...(term && {query:term}), limit:4});
  }
  if (people.length && (report.test(q) || !/股东信|演讲|访谈|语录|智慧库|文集/.test(q))) {
    const holders = people.filter(p=>p.fund).map(p=>p.id).slice(0,5);
    if (quarter==="previous") warnings.push("上季按最近已收录报告的前一期查询，请核对报告截止日。");
    if (holders.length>=2) add("compare_holdings",{mode:"common",holders,...period,limit:6});
    else if (holders.length && change.test(q) && !quarter) add("compare_holdings",{mode:"changes",holders,limit:40});
    else if (!stock) add("get_holdings",{holder:people[0].id,...period,limit:6});
    if (stock) for (const symbol of symbols) {
      add("get_holdings",{holder:people[0].id,symbol,...period,limit:6});
    }
    if (quarter && change.test(q)) warnings.push("指定季度只查当期披露。缺少可比较的前期股数时不判断买卖方向。");
  } else if (stock && /机构|谁|基金|反查/.test(q) && report.test(q)) {
    for (const symbol of symbols) add("compare_holdings",{mode:"company",symbol,...period,limit:40});
  } else if (!people.length && /机构持仓|名人持仓|谁的持仓/.test(q)) add("get_holdings",{limit:6});

  if (author && /如何看|怎么看|以前|历史|观点|信中|股东信|股东大会|访谈|智慧库|演讲|语录|文集|看法|投资理念/.test(q)) {
    const year = Number(q.match(/(?:19|20)\d{2}(?=年|\s|$)/)?.[0]);
    const keyword = stock ? tags.find(t=>/^[一-鿿]+$/.test(t)) ?? stock :
      q.includes("达美") ? "达美航空" : archiveTopics.find(t=>q.includes(t));
    add("search_wealth_library",{author:author.id,...(keyword && {query:keyword}),...(year && {year}),limit:4});
  }

  if (stock && !ipo && (!report.test(q) || /财报|业务|主营|行情|风险|产业链|估值|分析|股价|新闻/.test(q))) {
    add(symbols.length>1 ? "compare_companies" : "get_company", symbols.length>1 ? {symbols} : {symbol:stock});
  }
  const chain = groups.find(([,test])=>test.test(compact))?.[0] ?? catalog.industries.find(i=>i.members.some(m=>m.symbol===stock))?.id;
  if (chain && (/链|赛道|上下游|行业|业务|主营|风险|环节|瓶颈/.test(q) || !stock)) {
    const member = catalog.industries.find(i=>i.id===chain)?.members.find(m=>m.symbol===stock);
    add("get_industry_chain",{industry:chain,...(member && stock && {symbol:stock})});
  }
  if (stock && /风险|研究|哪些机构|谁持有/.test(q) && !people.length && !calls.some(c=>c.name==="compare_holdings")) {
    add("compare_holdings",{mode:"company",symbol:stock,limit:4});
  }

  if (!ipo && (code || indexes.length || /基金|ETF|QDII/i.test(q))) {
    const premium = /溢价|折价|净值|场内/.test(q);
    const quota = /申购|额度|限购|场外|代销|渠道/.test(q);
    const historical = /历史|过去|趋势/.test(q);
    const filters = code ? codes.map(code=>({code})) : indexes.length ? indexes.map(i=>({keyword:i.keyword})) : [{}];
    const histories:Call[] = [];
    for (const filter of filters) {
      if (premium || (code && !quota) || (!quota && /购买|买入|投资/.test(q))) add("get_etf_data",{view:code && historical ? "premium_history" : "premium",...filter,limit:6});
      if (code && premium && !historical) histories.push({name:"get_etf_data",arguments:{view:"premium_history",...filter,limit:5}});
      if (quota || (!premium && /购买|买入|投资/.test(q))) add("get_etf_data",{view:code && historical ? "subscription_history" : "quota",...filter,limit:8});
    }
    calls.push(...histories);
    if (/回撤|恢复|回本|重返|年化|跌幅|指数历史|复利|历史表现/.test(q)) {
      for (const i of indexes) add("get_index_history",{symbol:i.symbol});
    }
  }
  if (quote.test(q) || /多少钱|什么价|报价|现货价|币价|报多少|现在.{0,4}多少|多少美元|^((比特币|以太坊|BTC|ETH)[、和与/]?)+$/i.test(compact)) {
    for (const symbol of coins) add("get_crypto_market",{symbol});
  }
  const venue = venues.find(v=>v.pattern.test(q))?.name;
  const crypto = coin || venue || /币安|Binance|交易所|加密|web3|虚拟币|理财提醒|韩国交易所/i.test(q);
  // A quote does not need a headline lookup. The separate background search
  // is useful for an explicit request about causes, not the price itself.
  const explainMove = coin && /涨|跌|清算|爆仓|异动|波动/.test(q) && /为什么|为何|怎么回事|原因|影响因素|归因/.test(q);
  if (news.test(q) || (stock && quote.test(q)) || explainMove || /理财提醒/.test(q)) {
    const channel = venue ? "all" : /币安.*公告|Binance.*公告/i.test(q) ? "binance" : /韩国交易所/.test(q) ? "korea" : /马斯克/.test(q) ? "elon" :
      /何一|\bCZ\b/i.test(q) ? "cz" : /理财提醒/.test(q) ? "earn" : undefined;
    const market = crypto || channel ? "crypto" : stock || /美股/.test(q) ? "us" : "all";
    const symbol = coin || (!crypto && !channel && stock);
    if (venue && q.includes("公告")) warnings.push("暂未接入 "+venue+" 专属公告，以下仅按名称查询聚合快讯，请对照该平台原公告。");
    add("get_market_news",{market,...(channel && {channel}),...(symbol && {symbol}),...(venue && {query:venue}),limit:4});
    // OI alerts often mention BTCUSDT in the body without a coins tag.
    if (coin && /涨|跌|清算|爆仓|异动|持仓量/.test(q)) {
      add("get_market_news",{market:"crypto",channel:"oi",query:coin,limit:4});
    }
  }
  if (/日历|宏观数据|非农|通胀|\b(?:CPI|PPI|FOMC|PCE)\b|何时.*财报|财报.*时间/i.test(q) && !ipo) {
    const topic = q.match(/\b(?:CPI|PPI|FOMC|PCE)\b/i)?.[0] || stock;
    const date = q.match(/20\d{2}-\d{2}-\d{2}/)?.[0];
    add("get_market_calendar",{...(topic && {query:topic}),...(date && {from:date,to:date}),limit:4});
  }
  if (calls.length && !stock && indexes.length && !code && /风险|历史|回撤|年化/.test(q) && !calls.some(c=>c.name==="get_index_history")) {
    add("get_index_history",{symbol:indexes[0].symbol});
  }
  if (calls.length>6) warnings.push("本次只并行查询前六组数据，请拆分问题核对其他对象。");
  return {calls:calls.slice(0,6), tags, author:author?.id, stock, coin, indexes, code, warnings, direction};
}

export async function gather(calls:Call[]): Promise<Evidence[]> {
  // Ticks uses a shared one-second refresh slot for the spot feed and its
  // news channels. In a combined question reserve the first slot for prices.
  const quotes = calls.some(call=>call.name==="get_crypto_market");
  let later = 0;
  return Promise.all(calls.map(async request=>{
    const tool = byName.get(request.name)!;
    try {
      if (quotes && request.name==="get_market_news" && request.arguments.market==="crypto") {
        const delay = ++later * 1100;
        await new Promise(resolve=>setTimeout(resolve,delay));
      }
      const result = await tool.run(request.arguments);
      const {summary,sources,warnings=[],asOf,data} = result;
      // Large detailed tables stay accessible through the exact same request.
      const summaryOnly = JSON.stringify(data).length > 5500;
      return {title:tool.title,request,summary,sources:sources.slice(0,8),warnings,asOf,unavailable:false,
        ...(summaryOnly ? {summaryOnly:true} : {data})};
    } catch (e) {
      const summary = e instanceof ToolError ? e.message : "该来源暂时没有可核对的结果，请稍后重试。";
      return {title:tool.title,request,summary,unavailable:true,sources:[],warnings:[]};
    }
  }));
}

export function relatedStories(query:string, tags:string[], limit:number) {
  const words = [query,...tags,...(query.match(/甲骨文|美光|捷普|非农|通胀|美联储|\b(?:CPI|PPI|PCE|FOMC)\b/gi) ?? [])].filter(t=>t.length>1);
  return marketStories.filter(s=> /^(?:每日|市场|最新|最近)?手记$/.test(query) ||
    s.entries.some(e=>words.some(w=>mentioned([e.title,e.event,e.summary,e.tags?.join(" "),...e.sections.flatMap(p=>p.paragraphs)].join(" "),w))))
    .slice(0,limit).map(s=>({title:s.lead.title, summary:s.lead.summary, url:WISE+s.href, asOf:s.latest.recordedAt,read:{storyId:s.slug}}));
}

export function readStory(storyId:string) {
  const story=getStoryBySlug(storyId);
  if (!story) throw new ToolError("未找到已发表的市场手记。");
  const sources = story.entries.flatMap(e=>e.sources.filter(s=>s.url.startsWith("https://")).map(s=>({title:s.name,url:s.url})));
  return {summary:story.lead.summary, asOf:story.latest.recordedAt, data:{storyId,title:story.lead.title,url:WISE+story.href,
    entries:story.entries.map(e=>({stage:stages[e.stage],title:e.title,recordedAt:e.recordedAt,summary:e.summary,intro:e.intro,sections:e.sections}))},
    sources:[{title:story.lead.title,url:WISE+story.href},...sources]};
}

// Search a speaker's own archive for the names that actually changed in the
// filing. Aliases are for finding passages, never for joining share counts.
const issuerTerms: Record<string,string> = {
  "DELTA AIR LINES":"达美航空", "MACYS":"梅西百货", "LENNAR":"莱纳", "APPLE":"苹果",
  "AMERICAN EXPRESS":"美国运通", "COCA COLA":"可口可乐", "BANK OF AMERICA":"美国银行",
  "OCCIDENTAL PETROLEUM":"西方石油", "AMAZON COM":"亚马逊", "CHEVRON":"雪佛龙", "ALPHABET":"谷歌",
};
export async function historicalViews(evidence:Evidence[], author:string, direction:string) {
  const archive = evidence.find(e=>e.request.name==="search_wealth_library");
  if (!archive || archive.request.arguments.query) return [];
  const data = evidence.find(e=>e.request.name==="compare_holdings" && e.request.arguments.mode==="changes")?.data as
    {changes?:{name:string;state:string}[]} | undefined;
  const states = direction==="sell" ? ["decrease"] : direction==="buy" ? ["new","increase"] : ["new","increase","decrease"];
  const names = new Set(data?.changes?.filter(c=>states.includes(c.state))
    .map(c=>c.name.replace(/ (INC|CORP|CO|LTD|PLC|SPA)$/i,"")));
  const calls = [...names].slice(0,5).map(name=>({name:"search_wealth_library",arguments:{
    author,query:issuerTerms[name] || name,limit:2,
  }}));
  const results = await gather(calls);
  const missing = results.filter(r=>!r.unavailable && !(r.data as {total?:number})?.total).map(r=>r.request.arguments.query);
  if (missing.length) {
    archive.warnings.push("按本季变动证券名称检索，未找到直接相关资料的关键词有 "+missing.join("、")+"。无匹配时不推断个人评价。");
  }
  return results.filter(r=>r.unavailable || (r.data as {total?:number})?.total);
}
