import { eventCatalog, eventIntent, queryEvent } from "./event-query";
import { z } from "zod";
import { publicArticles } from "./public-articles";
import { getArticleRoute } from "@/lib/articles";
import { getPlatformHref, platforms } from "@/lib/platforms";
import { matchSearchPlatforms } from "@/lib/site-search";
import { directory, searchQuestions } from "@/lib/question-directory";
import { questionTopics } from "@/lib/question-topics";
import { searchLearningLinks } from "@/lib/learning-links";
import { authors, normalize } from "@/lib/anthology/catalog";
import { defineTool, ToolError, WISE, TICKS } from "./core";
import { companyResearch } from "./markets";
import { findGuides, isBrokerTransferDelay } from "./discovery";
import { articleChapters, articleRevision, contentRevision, plainArticleText, readArticle } from "./reader";
import { fundingFor } from "./funding";
import { browseDirectory } from "./directory";
import { calendar } from "./sources";
import { library } from "./library";
import { dataTools, gather, readStory, relatedStories, resolveQuestion, historicalViews } from "./linked";
import { readingIntent } from "./navigation";
import { exactLesson, findLessons, readLesson } from "./learning";
import { briefingWindow, marketBrief } from "./briefing";
import { searchDescription } from "./guidance";
import { questionEvidence } from "./question-sources";

const pages = [
  ["见证开户", "香港银行 内地见证 witness", "/witness"],
  ["大师智慧库", "股东信 文集 巴菲特 段永平 芒格 李录", "/anthology"],
  ["市场日历", "经济数据 美股财报 宏观", "/market-calendar"],
  ["投资工具箱", "复利 定投 收益率 计算器", "/tools"],
  ["名人与机构持仓", "13F 共同持仓 巴菲特 段永平", TICKS + "/hold"],
  ["IPO 日历", "新股 打新 首日涨幅", TICKS + "/ipo"],
  ["WiseTicks 学习中心", "ETF 美股 期权 加密 学习路线", TICKS+"/learn"],
  ["ETF 百科", "指数历史 回撤 回本时间", TICKS+"/etf/encyclopedia"],
  ["美股研究", "美股快讯 公司 赛道 财报", TICKS+"/stocks"],
  ["美股快讯", "股票新闻", TICKS+"/stocks?view=news"],
  ["Web3 快讯", "加密快讯 比特币新闻 交易所公告", TICKS+"/crypto?view=news"],
  ["ETF 与基金查询", "基金比较 买入成本 溢价 限购", TICKS+"/tools"],
  ["机构持仓", "机构报告 13F", TICKS+"/hold/institutions"],
  ["七巨头", "科技巨头", TICKS+"/hold/mag7"],
  ["共同持仓", "持仓交集", TICKS+"/hold/common"],
  ["公司反查", "持有机构", TICKS+"/hold/companies"],
  ["Wise Invest MCP", "AI 接入教程 模型上下文协议", "/mcp"],
];
const c2c = questionTopics.find(t => t.slug === "c2c")!;
const mainland = {
  title: "中国人民银行等八部门 · 银发〔2026〕42号",
  url: "https://www.csrc.gov.cn/csrc/c100028/c7614318/content.shtml",
};
const kinds = ["all", "event", "article", "product", "question", "story", "page", "map", "catalog", "directory", "lesson"] as const;
type Kind = typeof kinds[number];
type Hit = { kind: Kind; title: string; summary: string; url: string; date?: string };
type Source = { title: string; url: string };
const uniqueSources = (sources: Source[]) => {
  const byUrl = new Map<string, Source>();
  for (const {title,url} of sources) if (!byUrl.has(url)) byUrl.set(url,{title,url});
  return [...byUrl.values()];
};

function catalog(page = 1, limit = 20, expectedRevision?: string) {
  const articles = [...publicArticles().values()].sort((a, b) => a.id.localeCompare(b.id, "en"));
  const revision = contentRevision(articles.map(a => [a.id, articleRevision(a.id)]));
  if (expectedRevision && expectedRevision !== revision) {
    throw new ToolError("文章目录已更新，请用 kind=catalog 从第一页重新获取。");
  }
  const pageCount = Math.ceil(articles.length / limit);
  if (page > pageCount) throw new ToolError("目录页码不存在，请使用上次返回的 nextPage。");
  const guides = articles.slice((page - 1) * limit, page * limit).map(article => ({
    articleId: article.id, title: plainArticleText(article.title), url: WISE + getArticleRoute(article),
    date: article.updated || article.date, published: article.date, updated: article.updated,
    revision: articleRevision(article.id), read: { articleId: article.id },
  }));
  const nextPage = page < pageCount ? { kind: "catalog", limit, page: page + 1, revision } : undefined;
  return {
    summary: `共 ${articles.length} 篇已发表文章，第 ${page} / ${pageCount} 页。用 guides[].read 阅读所选文章。`,
    data: { total: articles.length, guides, page, pageCount, nextPage, revision },
    sources: uniqueSources(guides),
  };
}

async function research(query: string, kind: Kind, limit: number) {
  const compact = query.normalize("NFKC").replace(/\s/g, "");
  const all = kind === "all";
  const peer = /c2c|p2p|点对点交易|场外交易|放币/i.test(compact);
  const opening = /注册|开户|开卡/.test(compact) && !/补绑|邀请码|补填|返佣|奖励|换绑/.test(compact);
  const cashout = /卖币|卖U|法币提现|卖出.*(提现|回款)|(?:虚拟币|加密资产|加密货币|数字货币).*(?:提现|出金)/i.test(compact);
  const broad = /出入金|入出金|入金.{0,8}出金|出金.{0,8}入金|资金地图/.test(compact);
  const crypto = peer || cashout || /加密货币|加密资产|比特币|以太坊|BTC|ETH|虚拟币|虚拟货币|买币|提币|USDT|币安|OKX|欧易|Kraken|海妖|Binance|Bybit|Bitget/i.test(compact);
  const safety = peer && /安全|风险|靠谱|骗|冻|受限|代付|截图|放币|申诉/.test(compact);
  const resolved = all ? resolveQuestion(query) : undefined;
  const delayed = isBrokerTransferDelay(query);
  const direct = searchQuestions(query);
  const products = matchSearchPlatforms(query);
  const exact = (all || kind === "lesson") ? exactLesson(query) : undefined;
  const articles = publicArticles();
  const title = normalize(query);
  const exactArticle = (all || kind === "article") && [...articles.values()].find(a => normalize(a.title) === title);
  const intent = (all || kind === "article" || kind === "lesson") && !delayed && !peer && !broad && !cashout
    && !products.length && !direct.exact && !resolved?.calls.length && !exact && !exactArticle ? readingIntent(query, limit) : undefined;
  const path = intent?.guides ? intent : undefined;
  const lookup = intent?.withdrawal ? "券商出金" : query;
  const lessons = (all || kind === "lesson"
    ? path?.lessons ?? findLessons(lookup, all ? Math.min(limit, 3) : limit) : [])
    .map(l => ({ ...l, read: { lessonId: l.id } }));
  const stories = (all || kind === "story") && !intent ? relatedStories(query,resolved?.tags ?? [],Math.min(limit,4)) : [];
  const match = !direct.exact && peer && !direct.items.length ? searchQuestions(safety ? "C2C 安全吗" : "C2C") : direct;
  const links = intent ? [] : searchLearningLinks(query, match);
  const topic = questionTopics.find(t => t.term === match.exact?.id);
  const answerLink = topic && questionEvidence(topic, direct.matched);
  const mapped = (all || kind === "map") && !path ? fundingFor(lookup, 7) : [];
  const exchangeFunding = !mapped.length && resolved?.coin && /入金|充值/.test(query) && !peer;
  if (exchangeFunding) {
    const exchange = fundingFor("交易所入金").find(p=>p.id==="exchange");
    if (exchange) mapped.push({...exchange, legs:exchange.legs?.slice(0,2)});
  }
  const routes = mapped.slice(0, all ? Math.min(limit, 3) : limit);
  const otherRoutes = mapped.slice(routes.length).map(({ title, url }) => ({ title, url }));
  const moreFunding = otherRoutes.length ? { query: lookup, kind: "map", limit: mapped.length } : undefined;
  const focusedRoute = routes.find(r => (r.source && r.id === "checklist") || r.platformReviews);
  const cryptoOnly = routes.length > 0 && routes.every(r => ["kraken", "wallet", "exchange"].includes(r.id));
  const ranked = all || kind === "article" ? path?.guides ?? findGuides(lookup, 20) : [];
  const results = new Map<string, Hit>();
  const ids = new Map<string, string>();
  function add(type: Kind, title: string, href: string, summary = "", date?: string) {
    if (!all && kind !== type) return;
    const url = new URL(href, WISE).href;
    if (!results.has(url)) results.set(url, { kind: type, title, url, summary: summary.slice(0, 240), date });
  }
  const evidence = await gather(resolved?.calls ?? []);
  if (resolved?.author) evidence.push(...await historicalViews(evidence,resolved.author,resolved.direction));
  const available = evidence.filter(e=>!e.unavailable);
  const primary = available.filter(e=>e.request.name==="get_index_history" ||
    (e.request.name==="compare_holdings" && e.request.arguments.mode==="company"));
  for (const item of primary) {
    const page = item.sources[0];
    if (page) add("page", page.title, page.url, item.summary, item.asOf ?? undefined);
  }
  if (path?.start || exact) {
    for (const lesson of exact ? [exact] : lessons.slice(0, 1)) add("lesson", lesson.title, lesson.url, lesson.summary);
  }
  for (const [title, terms, url] of intent ? [] : pages) {
    const q = normalize(query);
    if (q && (normalize(title + terms).includes(q) || q.includes(normalize(title)))) add("page", title, url);
  }
  function addGuide(id?: string, exact = false) {
    const item = id && articles.get(id);
    if (!item || (!exact && opening && /补填|补绑|邀请码|返佣/.test(item.title))) return;
    const path = getArticleRoute(item);
    ids.set(WISE + path, item.id);
    add("article", plainArticleText(item.title), path, plainArticleText(item.summary), item.updated || item.date);
  }
  if (all || kind === "article") {
    if (exactArticle) addGuide(exactArticle.id, true);
    // A quoted sentence can mention registration even in a chapter about
    // referrals. Give the original sentence priority over a generic intent.
    const phrase = title.replace(/^[「“"](.+)[」”"]$/, "$1");
    if (phrase.length >= 8 || phrase !== title) {
      const literal = ranked.find(g => g.matchText && normalize(g.matchText).includes(phrase));
      if (literal) addGuide(literal.id, true);
    }
  }
  // Keep an exact, reviewed answer ahead of fuzzy guide matches, including at limit 1.
  if (answerLink) add("question", answerLink.title, answerLink.href, answerLink.answer);
  else if (peer && (safety || broad)) add("question", c2c.questions[0][0], "/questions/c2c", c2c.questions[0][1]);
  addGuide(companyResearch.get(query.toUpperCase().replace(/^\$/, "")));
  if (delayed) addGuide(ranked[0]?.id);
  // Leave room for multiple intents in a single short result list.
  if (focusedRoute && !opening && !cashout && !focusedRoute.url.includes("direction=back")) {
    for (const article of focusedRoute.articles.slice(0, 3)) addGuide(article.id);
  }
  if (delayed) for (const product of products) addGuide(product.mainArticleId);
  for (const guide of ranked.slice(0, opening && !peer ? 4 : 3)) addGuide(guide.id);
  if (exchangeFunding && opening) {
    const overview = articles.has("crypto-buying-platforms") ? readArticle({articleId:"crypto-buying-platforms"}).data : undefined;
    for (const link of overview?.references ?? []) {
      if (link.articleId && platforms.some(p=>p.mainArticleId===link.articleId)) addGuide(link.articleId);
    }
  }
  for (const link of links) {
    if (link.kind === "question" && !(answerLink && link.href === "/questions/" + topic?.slug))
      add("question", link.title, link.href, match.matched?.answer ?? topic?.answer ?? link.meta);
    if (link.kind === "story" || link.kind === "day") add("story", link.title, link.href, link.meta);
  }
  for (const product of products) add("product", product.name, getPlatformHref(product.slug), product.description);
  for (const route of mapped) add("map", route.title, route.url, route.summary);
  for (const guide of ranked) addGuide(guide.id);
  if (!cashout) for (const link of links) addGuide(link.articleId);
  if (!intent && (!peer || !safety || !ranked.length)) for (const row of match.items) addGuide(row.id);
  for (const route of routes) if (!route.url.includes("direction=back")) for (const article of route.articles) addGuide(article.id);

  for (const l of lessons) add("lesson",l.title,l.url,l.summary);
  for (const story of stories) add("story",story.title,story.url,story.summary,story.asOf);
  const hits = [...results.values()].slice(0, limit);
  // Keep discovery bounded. The follow-up reads the entire article, even if
  // the original query matched only a single paragraph.
  const guides = hits.filter(h => h.kind === "article").map(({ title, url, date, summary }, i) => {
    const articleId = ids.get(url)!;
    const found = ranked.find(r => r.id === articleId);
    const chapters = articleChapters(articleId);
    const chapter = chapters.find(c => c.section === found?.section) ?? chapters[0];
    const article = articles.get(articleId)!;
    const prepare = article.guideProfile?.prepare;
    const offset = found?.matchOffset ?? 0;
    const excerpt = i < 3 && chapter ? {
      title: chapter.title, url: chapter.url, offset, text: found?.matchText ?? chapter.text.slice(0, 220),
    } : undefined;
    return { articleId, title, url: found?.url || url, section: found?.section, sectionTitle: found?.sectionTitle,
      date, published: article.date, updated: article.updated, revision: articleRevision(articleId), summary,
      read: { articleId }, readSection: chapter && { articleId, section: chapter.section }, excerpt,
      preparation: opening && prepare ? plainArticleText(prepare) : undefined };
  });

  const followUps = new Set<string>();
  const notes: string[] = [];
  const warnings: string[] = [...resolved?.warnings ?? []];
  const references: Source[] = [];
  const answers = all || kind === "question";
  if (all && (path?.start || exact)) {
    for (const lesson of exact ? [exact] : lessons.slice(0, 1)) notes.push(lesson.summary);
    if (!exact && guides[0]) notes.push(directory.items.find(i => i.id === guides[0].articleId)?.solution || guides[0].summary);
  }
  if (all && delayed && guides.length) {
    notes.push("先核对同一笔汇款在银行、中转平台和券商的状态。银行已扣款时，保留币种、金额、附言和交易编号，查明收款方是否收到款项或要求补件，先别重复汇款。");
    if (guides[0].sectionTitle) references.push({ title: guides[0].sectionTitle, url: guides[0].url });
  }
  if (all && focusedRoute && !cashout && !opening) {
    const first = focusedRoute.legs?.[0];
    if (focusedRoute.url.includes("direction=back")) {
      notes.push("先查可提款余额、收款账户和两端费用，再核对银行实收。下方是资金地图里有记录的回程示例。");
    }
    notes.push(first ? first.from + " → " + first.to + "（" + first.evidence + "）" + first.detail : focusedRoute.summary);
    if (first?.source) references.push(first.source);
    if (focusedRoute.source) references.push(focusedRoute.source);
  } else if (all && broad && routes.length) {
    if (!cryptoOnly) notes.push("先看资金从哪里来、到哪里去。银行汇款要核对收款人和币种，券商入金要对照本人账户的收款指引。回款前还要单独确认出金规则。");
    if (crypto || !/银行|券商|证券|港卡/.test(compact)) {
      notes.push("卖币成交后可能拿到的是稳定币。平台法币提现看可提现余额和银行入账，C2C 则由交易对手付款。");
    }
    if (!cryptoOnly) followUps.add("第一次给券商入金，收款人和附言怎么填？");
    if (crypto || routes.some(r => r.id === "kraken")) followUps.add("卖币提现后，怎么确认银行实际到账？");
  }
  if (answers && peer && (safety || broad)) {
    notes.push("C2C 有风险。以欧易为例，平台托管的是订单中的数字资产，无法保证银行转账安全，也无法排除账户受限。");
    if (/受限|冻结|冻卡/.test(compact)) notes.push("银行卡受限先联系发卡行，核实限制范围与处理机构。订单有争议，保留订单号和付款回单，通过平台处理。");
    notes.push(/已付|不放币|未放币|申诉/.test(compact) ? c2c.questions[2][1] : c2c.questions[3][1]);
    if (!/已付|不放币|未放币/.test(compact)) notes.push("对方要求第三方代付、站外交易或重复付款时，先暂停，在原订单内申诉。");
    followUps.add("C2C 后银行卡受限，应该找谁核对？");
    followUps.add("买家已付款，卖家还没放币怎么办？");
    references.push(...c2c.sources.map(([title, url]) => ({ title, url })));
  } else if (!intent && answers && !notes.length && (!opening || answerLink) && (match.matched || topic)) {
    notes.push(match.matched?.answer || topic!.answer);
    if (topic && !answerLink) references.push(...topic.sources.slice(0, 2).map(([title, url]) => ({ title, url })));
  }
  if (all && !notes.length && /银行入金|开户后.*入金/.test(compact) && !focusedRoute) {
    notes.push("先确认收款方是券商、交易平台还是本人银行账户。各家的收款主体、接受的汇款方式和币种不同，先查收款方给你的指引。");
  }
  if (all && !notes.length && opening && guides[0]?.preparation) {
    const compare = /注册/.test(compact) && guides.filter(g => g.preparation && /注册/.test(g.title)).slice(0, 2);
    if (compare && compare.length > 1 && /和|与|及|、|\//.test(compact)) {
      for (const guide of compare) notes.push(guide.title.split(/[：？]/)[0] + " · " + guide.preparation);
    } else notes.push(guides[0].preparation);
  }
  if (all && !notes.length && guides.length) {
    const lead = directory.items.find(i => i.id === guides[0].articleId);
    notes.push(cashout ? guides[0].summary : lead?.solution || guides[0].summary);
  }
  if (path?.deposit) warnings.push("请分别核实资金用途与收款账户的要求。资料中的操作示例不能证明这笔转账获准或可用。");
  if (routes.length) warnings.push("资金地图用于核对两端要求。路线、文章更新日和历史案例都无法证明你的账户当前可用。");
  if ((crypto || routes.some(r => r.id === "kraken" || r.id === "exchange" || r.id === "wallet")) && hits.length && kind !== "story" && kind !== "page") {
    warnings.push("涉及中国内地时，境内开展法币与虚拟货币兑换等业务被严格禁止。境外平台的说明不构成在当地可用的依据。");
    references.push(mainland);
  }
  const clarify = intent?.needsTopic
    ? "你想先了解哪个主题？可以从目录中选一门课程或一个系列。"
    : all && path?.deposit
    ? "请先核实收款方、资金来源与用途是否符合银行和券商的要求。只需说明账户类型和币种，不要提供账号或凭证。"
    : all && (routes.length || peer) && (broad || /如何出金|怎么出金|能用|可用|方式|渠道|银行入金|开户后.*入金/.test(compact))
    ? "你在哪个地区，资金从哪类账户转到哪类账户，涉及什么币种？只需提供类型，无需账号或凭证。" : undefined;
  if (opening && /注册|开户/.test(compact)) {
    for (const guide of guides.slice(0, 2)) {
      const related = directory.items.find(i => i.id === guide.articleId);
      if (related?.question) followUps.add(related.question);
    }
  }
  const lead = ranked[0]?.id;
  if (all && lead && !followUps.size) {
    for (const q of directory.items.filter(i => i.id === lead || ranked.slice(1, 4).some(r => r.id === i.id))) {
      if (q.question && q.question !== query) followUps.add(q.question);
    }
  }
  const funding = routes.map(({ legs, ...route }) => ({
    ...route, ...(legs?.length && { legs, legCount: legs.length }),
  }));
  const extraSources = [...lessons,...stories];
  if (primary.some(e=>e.request.name==="get_index_history")) {
    warnings.push("指数数据仅覆盖近 40 年。回撤和恢复时间限于各自标注的区间，无法据此判断区间以外的历史纪录。");
  }
  if (resolved?.coin && evidence.some(e=>e.request.name==="get_crypto_market") && evidence.some(e=>e.request.name==="get_market_news")) {
    warnings.push("先核对价格区间和快讯发布时间。行情与消息同时出现不足以认定涨跌原因。");
  }
  if (resolved?.author && evidence.some(e=>e.request.name==="compare_holdings")) {
    warnings.push("机构披露反映两个报告日之间的持股差异。历史信件只说明当时观点，不能证明个人近期下单或本季调仓动机。");
  }
  if (available.length) {
    followUps.clear();
    if (resolved?.stock) {
      followUps.add(resolved.stock+" 最近四季的财报和预期差是多少？");
      followUps.add("哪些机构披露持有 "+resolved.stock+"？");
      followUps.add(resolved.stock+" 产业链有哪些风险？");
    }
    if (resolved?.coin) {
      followUps.add(resolved.coin+" 最新行情和资金费率怎么样？");
      followUps.add("买币前如何核对平台资格和入金风险？");
    }
    if (resolved?.indexes.length) followUps.add(resolved.indexes[0].keyword+"指数最大回撤多少，多久回本？");
    if (resolved?.code) followUps.add(resolved.code+(resolved.calls.some(c=>c.arguments.view==="quota") ? " 历史申购额度" : " 历史折溢价"));
    if (resolved?.author) {
      const person=authors.find(p=>p.id===resolved.author)?.name;
      followUps.add(person+" 历史观点和访谈");
      followUps.add(person+" 最近披露了哪些持仓？");
    }
  }
  if (intent) {
    // Offer only navigable, published titles. Don't inherit a question from
    // a product ranked by a stray word in the original prompt.
    followUps.clear();
    for (const row of [...lessons, ...guides]) if (row.title !== hits[0]?.title) followUps.add(row.title);
  }
  // Citation-only clients need the same deep link as the reader. Keep the
  // canonical article and never displace a leading data, map or Q&A result.
  const firstGuide = hits[0]?.kind === "article" ? guides[0] : undefined;
  const chapterSource = firstGuide?.sectionTitle && firstGuide.url !== hits[0].url
    ? [{ title: firstGuide.sectionTitle, url: firstGuide.url }] : [];
  const linkedHits = answerLink ? hits.flatMap(hit =>
    hit.url === WISE + answerLink.href ? [hit, ...answerLink.sources] : [hit]) : hits;
  const noMatch = !hits.length && !evidence.length;
  if (noMatch) followUps.clear();
  const sources = uniqueSources([...primary.flatMap(e=>e.sources), ...chapterSource, ...linkedHits, ...routes, ...references, ...extraSources, ...evidence.flatMap(e=>e.sources)]);
  const summary = available.length ? ["查到"+available.length+"组数据与资料。"+(guides.length ? "可对照下方 "+guides.length+" 篇相关文章。" : ""),
      ...primary.map(e=>e.summary), ...(broad || peer || delayed ? notes : [])].join("\n")
    : !hits.length && evidence.length ? "关联数据暂时缺失，见各来源的查询说明。"
    : intent?.needsTopic ? "还缺少你想学习的主题。"
    : !hits.length ? "站内暂未找到匹配资料。可以补充产品名、账户类型或具体操作再查。"
    : notes.join("\n") || hits.slice(0, 3).map(h => h.title).join("\n");
  return {
    summary,
    data: { total: results.size, results: hits, guides, evidence, lessons, stories, funding, otherRoutes, moreFunding, clarify,
      ...(path && { browse: path.browse }),
      ...(noMatch && { browse: [{ kind: "directory" }], noMatch: true }),
      followUps: [...followUps].filter(q => normalize(q) !== normalize(query)).slice(0, 4) },
    sources: noMatch ? [] : sources,
    warnings,
  };
}

export const search = defineTool("search_wise", "Wise Invest 与 WiseTicks 文章、教程和数据检索", searchDescription, {
  collection: z.string().regex(/^(?:series|tag|course):[a-z0-9-]{1,90}$/).optional().describe("仅配合 kind=directory 使用，从 collections[].browse 原样取集合 ID"),
  query: z.string().trim().min(1).max(240).optional().describe("首次传脱敏后的原始问题或关键词，无需加站名。与 articleId 同传时只读匹配章节，读全文请只传 articleId"),
  lessonId: z.string().regex(/^[a-z0-9-]{1,80}$/).optional().describe("WiseTicks 公开课程章节 ID"),
  storyId: z.string().regex(/^[a-z0-9-]{1,128}$/).optional().describe("市场手记 ID"),
  articleId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/).optional().describe("来自检索、地图或关联教程的公开文章 ID"),
  section: z.number().int().min(0).max(1024).optional().describe("与 articleId 同传，0 为开篇（如有），章节从 1 开始，优先于 query"),
  page: z.number().int().positive().max(10000).optional().describe("阅读或目录页码，默认 1。按 nextPage 继续"),
  revision: z.string().regex(/^[a-f0-9]{32}$/).optional().describe("续页时原样传入 nextPage 中的版本号。版本变化时从首页重读。"),
  kind: z.enum(kinds).default("all").describe("通常省略。仅查资金地图用 map，两站课程、系列、主题目录用 directory，可用简短 query 筛选。全部文章用 catalog 且省略 query。单项指标解释和公布前后追踪用 event，省略 query 可列主题"),
  limit: z.number().int().min(1).max(20).optional(),
}, { query: "2026 年还有什么方式可以进行资金出入金？C2C 安不安全？" }, ({ query, articleId, lessonId, storyId, section, page, kind, limit, revision, collection }) => {
  if (kind === "directory") {
    if (articleId || storyId || lessonId || section !== undefined) throw new ToolError("目录和正文请分开查询。");
    return browseDirectory({ collection, query, page, limit, revision },
      [calendar, library, ...dataTools].map(({ name, title }) => ({ name, title })));
  }
  if (collection) throw new ToolError("集合仅用于 kind=directory。");
  if (revision && !articleId && kind !== "catalog") throw new ToolError("版本号仅用于阅读文章或浏览目录。");
  if (lessonId || storyId) {
    if (articleId || (lessonId && storyId) || section !== undefined || query || page || kind !== "all" || limit) {
      throw new ToolError("请单独传入课程或手记的 read 参数。");
    }
    return lessonId ? readLesson(lessonId) : readStory(storyId!);
  }
  if (articleId) {
    if (kind !== "article" && kind !== "all") throw new ToolError("续读时只需文章 ID 和可选的章节编号。");
    return readArticle({ articleId, section, query, page, revision });
  }
  if (section !== undefined) throw new ToolError("请用检索结果里的文章 ID 指定章节。");
  if (kind === "catalog") {
    if (query) throw new ToolError("浏览目录请省略问题，检索正文请用 kind=article。");
    return catalog(page, limit, revision);
  }
  if (page !== undefined) throw new ToolError("页码仅用于阅读文章或浏览目录。");
  if (kind === "event" && !query) return eventCatalog();
  if (!query) throw new ToolError("请提供问题或文章 ID。");
  if (!/[\p{L}\p{N}]/u.test(query)) throw new ToolError("请提供有意义的关键词或问题。");
  const cleaned = query.replace(/^(?:请)?(?:用|使用|查|通过|在)?\s*wise\s*invest(?:\s*mcp)?(?:\s*的)?/i, "").trim();
  if (kind === "event" || (kind === "all" && eventIntent(cleaned))) return queryEvent(cleaned);
  const window = kind === "all" && briefingWindow(cleaned);
  if (window) {
    const intent = resolveQuestion(cleaned);
    if (!intent.stock && !intent.author && !intent.coin) return marketBrief(window, limit ?? 6);
  }
  return research(cleaned || query, kind, limit ?? (kind === "map" ? 7 : 6));
});

export type ResearchResult = Awaited<ReturnType<typeof research>>["data"];
export type ArticleReading = ReturnType<typeof readArticle>["data"];
