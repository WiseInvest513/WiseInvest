import { getArticleTags } from "@/lib/article-learning-catalog";
import { getArticleRoute } from "@/lib/article-routes";
import { getArticleSeriesMemberships } from "@/lib/article-series";
import { authors } from "@/lib/anthology/catalog";
import { guideIntent } from "@/lib/guide-intent";
import { containsName, matchPlatformNames, normalizeProductTerm, platformNames } from "@/lib/platform-identities";
import { getPlatformSearchText, platforms } from "@/lib/platforms";
import { WISE } from "./core";
import marketCatalog from "./market-catalog.json";
import { companyResearch } from "./markets";
import { publicArticles } from "./public-articles";
import { articleChapters, plainArticleText } from "./reader";

type GuideHit = {
  id: string; title: string; summary: string; url: string; date?: string;
  section?: number; sectionTitle?: string;
  matchText?: string; matchOffset?: number;
};

// Use the same vocabulary on both sides of the match. Keep a bank withdrawal
// distinct from a blockchain transfer, and a new account distinct from a referral change.
function normalize(text: string) {
  return normalizeProductTerm(text)
    .replace(/\bp2p\b/g, "c2c").replace(/\bdca\b/g, "定投")
    .replace(/\b(?:sign\s*up|register)\b/g, "注册")
    .replace(/香港银行卡?|港银|港卡/g, "香港银行")
    .replace(/\bu\s*卡/g, "虚拟卡").replace(/净申购/g, "申购")
    .replace(/出入金|入出金/g, "入金 出金")
    .replace(/纳斯达克|\bnasdaq(?=\b|100\b)/g, "纳指")
    .replace(/\bs\s*&?\s*p\s*500\b/g, "标普 500")
    .replace(/提现|提款|取回来|\bwithdrawal\b/g, "出金")
    .replace(/充值|\bdeposit\b/g, "入金")
    .replace(/补绑|换绑|漏填|忘(?:记)?填(?:写)?/g, "补填")
    .replace(/推荐码|邀请代码/g, "邀请码")
    .replace(/手续费|费率/g, "费用")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/([a-z][a-z0-9]*|\d+-?[a-z]\b|\d+(?:\.\d+)?%?)/g, " $1 ").replace(/\s+/g, " ").trim();
}

type Chapter = ReturnType<typeof articleChapters>[number] & { heading: string; hit: GuideHit };
type Passage = { chapter: Chapter; matchText: string; matchOffset: number; normalized: string };
const tokenPattern = /[a-z][a-z0-9]+|\d+-?[a-z]\b|\d+(?:\.\d+)?%?|[一-鿿]{2,}/g;

// Chinese questions rarely repeat a whole sentence. Overlapping character pairs
// preserve short phrases, while identifiers and decimal amounts stay indivisible.
function tokens(text: string) {
  const terms = new Set<string>();
  for (const word of text.match(tokenPattern) ?? []) {
    if (/^[a-z0-9]/.test(word)) terms.add(word);
    else for (let i = 1; i < word.length; i++) terms.add(word.slice(i - 1, i + 1));
  }
  if (/实名认证|身份认证/.test(text)) terms.add("kyc");
  return terms;
}

// Keep original offsets in the reader's text. Long paragraphs overlap so a
// phrase on the boundary can still be returned in one short excerpt.
function* passages(chapter: Chapter) {
  for (const line of chapter.text.matchAll(/[^\n]+/g)) {
    for (let i = 0; i < line[0].length; i += 120) {
      const start = i && /[\uDC00-\uDFFF]/.test(line[0][i]) ? i - 1 : i;
      const end = i + 200 - Number(/[\uD800-\uDBFF]/.test(line[0][i + 199]));
      const matchText = line[0].slice(start, end);
      yield { chapter, matchText, matchOffset: line.index + start, normalized: normalize(matchText) };
      if (end >= line[0].length) break;
    }
  }
}

function buildIndex() {
  const postings = new Map<string, Passage[]>();
  let count = 0;
  const articles = [...publicArticles().values()].map(article => {
    const { id, updated, date } = article;
    const title = plainArticleText(article.title);
    const summary = plainArticleText(article.summary);
    const memberships = getArticleSeriesMemberships(id);
    const labels = memberships.map(series =>
      series.chapters.find(chapter => chapter.articleId === id)?.title ?? series.existingArticleTitle);
    const platform = platforms.find(p => p.mainArticleId === id);
    const hit = { id, title, summary: summary.slice(0, 240), url: WISE + getArticleRoute(article), date: updated || date };
    const sections = articleChapters(id).map(s => ({ ...s, heading: normalize(s.title), hit }));
    for (const section of sections) {
      for (const passage of passages(section)) {
        count++;
        for (const token of tokens(passage.normalized)) {
          const list = postings.get(token);
          if (list) list.push(passage);
          else postings.set(token, [passage]);
        }
      }
    }
    return {
      hit,
      facets: getArticleTags(id),
      starts: memberships.flatMap(s => s.chapters.flatMap((c, i) =>
        c.articleId === id && c.stageId === "start" ? [i] : [])),
      topic: article.topicId,
      tags: platform ? normalize(getPlatformSearchText(platform)) : "",
      title: normalize(title),
      headline: normalize([title, article.seoTitle].join(" ")),
      chapters: normalize(labels.join(" ")),
      abstract: normalize(summary),
      sections,
    };
  });
  return { articles, postings, count };
}

// Cache only the reader's public catalogue. Query scores live for one call.
let index: ReturnType<typeof buildIndex> | undefined;

// Broad learning and task requests share the site's editorial facets. Never
// guess a product from an incidental word in an example or the footer.
export function facetGuides(subject: string, tasks: string[], limit: number): GuideHit[] {
  const { articles } = index ??= buildIndex();
  const label = subject.toLowerCase();
  const choices = articles.flatMap(a => {
    const has = (level: string) => a.facets.some(t => t.level === level && t.name.toLowerCase() === label);
    if (!has("topic") && !has("domain")) return [];
    if (!a.facets.some(t => tasks.includes(t.id))) return [];
    const section = a.sections.find(c => c.section > 0 && c.text);
    if (!section) return [];
    const score = (a.starts.length ? 4 + 1 / (1 + Math.min(...a.starts)) : 0)
      + Number(has("topic")) * 2 + Number(!a.tags);
    return [{ score, section }];
  });
  return choices.sort((a,b) => b.score - a.score).slice(0, limit)
    .map(({ section }) => {
      const first = passages(section).next();
      return sectionHit(section, first.done ? undefined : first.value);
    });
}

function keywords(prompt: string) {
  const words = normalize(prompt)
    .replace(/(?<![a-z\d.])20\d\d\s*年|请问|请教|想知道|还有|什么时候|为什么|什么|为何|应该|哪些|有没有|如何|怎么(?:处理|解决)?|怎样|是否|可以|进行|方式|教程|指南|现在|目前|最新|第一次|到底|能不能|需要|一下|帮我|查查|有关|关于|办理|已经|但是|我在|没有|里面|办法|能往|开户后(?=.*入金)|的|吗|呢/g, " ")
    .replace(/香港银行|银行卡|银行|券商|入金|出金|转账|转币|提币|汇款|开户|开卡|注册|认证|补填|邀请码|费用|到账|申诉|付款|放币|买币|卖币|卖出|冻卡|风控|风险|安全|交易所|美股|财报|定投|溢价|见证|材料|资料|准备|内地/g, " $& ")
    .match(tokenPattern) ?? [];
  return [...new Set(words)];
}

type BodyHit = { terms: Set<string>; passage: Passage; score: number; exact: boolean };

function searchBody(catalogue: ReturnType<typeof buildIndex>, words: string[], prompt: string, mention?: string) {
  const terms = tokens(words.join(" "));
  // For a shared industry article, quote a paragraph about the named stock.
  const allowed = mention ? new Set(catalogue.postings.get(mention.toLowerCase())) : undefined;
  const scores = new Map<Passage, number>();
  const hits = new Map<Chapter, BodyHit>();
  let total = 0;
  // A rare phrase in one paragraph is stronger evidence than scattered hits
  // for common words such as 银行 or 账户 across many different chapters.
  for (const token of terms) {
    const list = catalogue.postings.get(token);
    if (!list) continue;
    const weight = Math.log(1 + catalogue.count / list.length);
    total += weight;
    for (const passage of list) {
      if (allowed && !allowed.has(passage)) continue;
      scores.set(passage, (scores.get(passage) ?? 0) + weight);
      if (!hits.has(passage.chapter)) hits.set(passage.chapter, { terms: new Set(), passage, score: 0, exact: false });
      hits.get(passage.chapter)!.terms.add(token);
    }
  }
  const phrase = normalize(prompt).replace(/^[「“"']+|[」”"'?。!]+$/g, "").trim();
  for (const [passage, score] of scores) {
    const hit = hits.get(passage.chapter)!;
    const exact = terms.size > 1 && passage.normalized.includes(phrase);
    const strength = score / total + Number(exact);
    if (strength > hit.score) Object.assign(hit, { passage, score: strength, exact });
  }
  return { terms: [...terms], hits, phrase };
}

function excerpt({ chapter, matchOffset, matchText }: Passage) {
  // Include the answer with a short FAQ question or subheading.
  if (matchText.length < 45 && /[？?]$/.test(matchText)) {
    const end = chapter.text.indexOf("\n", matchOffset + matchText.length + 1);
    const pair = chapter.text.slice(matchOffset, end < 0 ? undefined : end);
    if (pair.length < 220) return pair;
  }
  return matchText;
}

function sectionHit(chapter: Chapter, passage?: Passage): GuideHit {
  const { hit, section, title, url } = chapter;
  return { ...hit, section, sectionTitle: title, url,
    ...(passage && { matchText: excerpt(passage), matchOffset: passage.matchOffset }) };
}

// An original sentence can mention several products, registration and funding.
// Check it intact before intent expansion splits it into unrelated actions.
function literalHits(prompt: string) {
  const quote = prompt.match(/^[「“"](.+)[」”"]$/);
  const phrase = quote?.[1] ?? prompt;
  const terms = tokens(normalize(phrase));
  if (!quote && terms.size < 6) return [];
  const { postings, articles } = index ??= buildIndex();
  let rarest: Passage[] | undefined;
  for (const token of terms) {
    const list = postings.get(token);
    if (list && (!rarest || list.length < rarest.length)) rarest = list;
  }
  return (rarest ?? []).filter(p => {
    const text = normalizeProductTerm(p.matchText);
    if (!text.includes(phrase)) return false;
    // An inline link repeats another guide's title. A partial query like
    // "Bitget 邀请码在哪填" should find that guide before articles citing it.
    return quote || text === phrase || !articles.some(a => a.hit.title === p.matchText);
  })
    .map(p => sectionHit(p.chapter, p));
}

type Focus = { query: string; topic?: string; symbol?: string; subject?: string; mention?: string; overview?: boolean };

function rank(prompt: string, focus?: Focus) {
  const brands = matchPlatformNames(platforms, prompt);
  let rest = prompt;
  const names = brands.flatMap(platformNames).sort((a, b) => b.length - a.length);
  for (const name of names) {
    rest = rest.replaceAll(name, " ");
  }
  const namedMap = brands.length > 0 && /资金地图/.test(prompt);
  // Expand a stand-alone product question without rewriting quoted passages
  // or treating a specific risk (e.g. C2C 靠谱吗) as a platform review.
  if (brands.length === 1) {
    rest = rest.trim()
      .replace(/^(?:交易所)?\s*(?:靠不靠谱|靠谱吗?|可不可靠)[?？]?$/, "可靠")
      .replace(/^(?:交易所)?\s*(?:评价|测评|怎么样)[?？]?$/, "评测");
  }
  const words = namedMap ? [] : keywords(rest);
  if (!brands.length && !words.length) return [];
  const phrase = words.join("");
  const opening = words.some(w => /^(注册|开户|开卡)$/.test(w)) && !/补填|邀请码|返佣|奖励|福利|被拒|失败/.test(phrase);
  const required = words.filter(w => /^(香港银行|券商|交易所|美股|入金|出金)$|^\d/.test(w));
  const matches = (text: string) => words.filter(w =>
    /^[a-z0-9]/.test(w) ? (" " + text + " ").includes(" " + w + " ") : text.includes(w));
  const catalogue = index ??= buildIndex();
  const body = searchBody(catalogue, words, prompt, focus?.mention);
  // Short product tasks share the site's verified routes. Keep richer prompts,
  // literal amounts, cross-domain questions and funding maps on full-text search.
  const task = rest.trim().replace(/\d+\s*(天|年)/g, "");
  const direct = !focus && !namedMap && task.length <= 18 && !/\d{2}|失败|被骗|风控|冻结|申诉|护照|拒绝|不放币|没放币/.test(task)
    && brands.some(p => p.categoryId === "exchanges" || p.categoryId === "cards")
    ? guideIntent(prompt, brands) : undefined;
  const ranked = catalogue.articles.flatMap(({ hit, title, headline, abstract, chapters, sections, tags, topic }) => {
    if (direct?.exclude?.includes(hit.id)) return [];
    if (focus?.topic && !topic?.startsWith(focus.topic)) return [];
    if (focus?.symbol && companyResearch.get(focus.symbol) !== hit.id) return [];
    if (focus?.subject && !containsName(headline + " " + chapters, focus.subject)) return [];
    if (focus?.overview && tags) return [];
    const main = brands.some(p => p.mainArticleId === hit.id);
    const member = brands.some(p => p.sections.some(s => (namedMap || !s.shared || /入金|出金|转账/.test(phrase)) && s.articleIds.includes(hit.id)));
    const brandCount = brands.filter(p => platformNames(p).some(name => containsName(headline, name))).length;
    const shared = brands.some(p => p.sections.some(s => s.shared && s.articleIds.includes(hit.id)));
    const listed = !brands.length || main || (member && (namedMap || brandCount > 0 || (shared && /入金|出金|转账/.test(phrase))));
    if (namedMap && !main) {
      if (!member || !brands.every(p => platformNames(p).some(name => containsName(headline + " " + abstract, name)))) return [];
    } else if (!listed && (opening || !words.length || !sections.some(s => body.hits.has(s)))) return [];
    if (opening && /邀请码|补填|返佣|奖励/.test(title) && !main) return [];
    if (opening && words.includes("香港银行") && topic !== "cross-border-banks") return [];
    const titleMatches = matches(headline + " " + chapters);
    const summaryMatches = matches(abstract);
    const terms = new Set([...titleMatches, ...summaryMatches, ...matches(tags)]);
    if (topic === "cross-border-banks" && words.includes("香港银行") && headline.includes("香港")) terms.add("香港银行");
    let best: Chapter | undefined, strength = 0;
    let strongest: BodyHit | undefined, bodyScore = 0;
    const context = tokens(headline);
    for (const section of sections) {
      const found = matches(section.heading);
      const evidence = body.hits.get(section);
      if (evidence) {
        const covered = body.terms.filter(t => evidence.terms.has(t) || context.has(t) || found.includes(t));
        const coverage = covered.length / body.terms.length;
        const weight = coverage + evidence.score + 0.5 * found.length / words.length;
        const focused = covered.length >= 4 && coverage >= 0.35 && evidence.score >= 0.45;
        if (weight > bodyScore && (focus?.symbol || evidence.exact || coverage >= 0.6 || focused)) {
          strongest = evidence;
          bodyScore = weight;
        }
      }
      if (!found.length) continue;
      found.forEach(w => terms.add(w));
      if (words.includes("出金") && !found.includes("出金") && !found.includes("卖出")) continue;
      const weight = found.length + (opening && names.some(name => section.heading.includes(name)) ? 0.5 : 0)
        + (/怎么开户|怎么注册|如何开户|如何注册/.test(section.heading) && opening ? 0.5 : 0);
      if (weight > strength) {
        strength = weight;
        best = section;
      }
    }
    const ticker = !!focus?.symbol || words.some(w => companyResearch.get(w.toUpperCase()) === hit.id);
    const metadata = listed && (ticker || (main && opening) || terms.size === words.length
      || tokens([...terms].join(" ")).size >= Math.ceil(body.terms.length * 0.65));
    if (!metadata && !strongest) return [];
    // A general troubleshooting guide may discuss a product without belonging
    // to its directory. A mention in an unrelated chapter alone isn't enough.
    if (!listed && strongest) {
      const scope = titleMatches.length === words.length || strongest.terms.size >= 4 ? sections : [strongest.passage.chapter];
      if (!brands.every(p => platformNames(p).some(name => scope.some(s => containsName(s.text.toLowerCase(), name))))) return [];
    }
    if (required.some(w => !terms.has(w) && ![...tokens(w)].every(t => strongest?.terms.has(t)))) return [];
    if (strongest && (focus?.symbol || !best || !metadata || strongest.exact || !body.hits.has(best) || (!opening && body.terms.length > words.length))) {
      best = strongest.passage.chapter;
    }
    const exact = words.length > 1 && (headline + " " + chapters).replace(/\s/g, "").includes(phrase);
    // The first clause of a headline usually names the task. "入金" in a
    // general registration guide's subtitle is weaker than a dedicated guide.
    const score = (metadata ? 1 : 0.25) * (titleMatches.length * 8 + matches(title).length * 5 + matches(chapters).length * 4
      + matches(title.split(/[?:]/, 1)[0]).length * 3
      + brandCount * 10 + summaryMatches.length * 2 + strength * 3 + (exact ? 12 : 0)
      + (main && (opening || !words.length) ? 50 : main ? 2 : 0) + (ticker ? 30 : 0)
      + (opening && /大陆|资格|居住地/.test(title) ? 6 : 0))
      + bodyScore * 3 + (strongest?.exact && !opening ? 18 : 0)
      + (body.terms.length > 1 && headline.includes(body.phrase) ? 24 : 0);
    const item = best ? sectionHit(best, body.hits.get(best)?.passage) : { ...hit };
    return [{ item, score }];
  }).sort((a, b) => b.score - a.score).map(row => row.item);
  if (!direct?.articleId) return ranked;
  const route = catalogue.articles.find(article => article.hit.id === direct.articleId);
  if (!route) return ranked;
  const anchor = direct.chapter;
  const chapter = anchor && route.sections.find(s => s.url.endsWith(anchor));
  const match = ranked.find(row => row.id === direct.articleId);
  const first = chapter ? sectionHit(chapter, body.hits.get(chapter)?.passage) : match ?? route.hit;
  return [first, ...ranked.filter(row => row.id !== direct.articleId)];
}

// Reuse the same ticker, name and industry directory as the market tools.
// A company may be named only once before several questions about "它".
const industryMembers = marketCatalog.industries.flatMap(i => i.members);
const companies = [...companyResearch.keys()].map(symbol => {
  const company = marketCatalog.companies.find(c => c.symbol === symbol);
  const member = industryMembers.find(c => c.symbol === symbol);
  const names = [symbol, company?.name, company?.name?.replace(/科技$/, ""), member?.name, member?.id];
  return { symbol, aliases: [...new Set(names.filter((name): name is string => !!name).map(normalizeProductTerm))] };
});

// Turn distinct questions into bounded searches of the relevant collections.
// Keep prices, current fund availability and recent holdings out of the article
// query: the articles explain the methods, not the live values of a security.
function investmentQuestions(prompt: string) {
  const text = normalize(prompt);
  const focus: Focus[] = [];
  const business = /主营|业务|主要产品|靠什么赚钱|商业模式/.test(text);
  const earnings = /财报|季报|年报|业绩|营收|利润|盈利|增长率|估值/.test(text);
  const risk = /风险|竞争|隐患/.test(text);
  const industry = /产业链|供应链|上下游/.test(text);
  if (business || earnings || risk || industry) {
    const subjects = companies.flatMap(({ symbol, aliases }) => {
      const alias = aliases.find(name => containsName(prompt, name));
      return alias ? [{ symbol, position: prompt.indexOf(alias) }] : [];
    }).sort((a, b) => a.position - b.position).slice(0, 3);
    const amount = text.match(/\d+\.\d+%?/g)?.join(" ");
    for (const { symbol } of subjects) {
      const shared = publicArticles().get(companyResearch.get(symbol)!)?.topicId === "us-stocks-industries";
      const mention = shared ? symbol : undefined;
      const facets = [mention, business && "产品", earnings && "收入 利润", risk && "风险", risk && !earnings && "竞争"];
      focus.push({ symbol, mention, query: amount || facets.filter(Boolean).join(" ") || symbol });
    }
    if (industry && subjects.length) {
      const sector = marketCatalog.industries.find(i => containsName(text, normalize(i.label.replace("产业链", ""))));
      const products = text.match(/\b(?:gpu|cpu|asic|hbm|dram|nand)\b|芯片|内存|存储|光模块|服务器/g);
      focus.push({ topic: "us-stocks-industries", query: [sector?.label ?? "产业链", subjects[0].symbol, ...(products ?? [])].join(" ") });
    }
    if (subjects.length && earnings && (business || risk || /季度|四季|财季/.test(text))) {
      focus.push({ topic: "us-stocks-earnings", query: "财报 业绩 指引 现金流" });
    }
  }

  const benchmarks = new Set(text.replace(/\bndx\b/g, "纳指").replace(/\bspx\b/g, "标普")
    .match(/纳指|标普|\b(?:qqq|spy|voo)\b/g));
  const fundCode = text.match(/\b\d{6}\b/)?.[0];
  const premium = /溢价|折价|溢折/.test(text);
  const purchase = /买|购入|入手|渠道|途径|入口/.test(text);
  if (benchmarks.size || fundCode || /\b(?:etf|qdii)\b|基金/.test(text)) {
    if (purchase) for (const benchmark of [...benchmarks].slice(0, 2)) {
      focus.push({ topic: "etf-", subject: benchmark, query: benchmark + " 购买 支付宝 券商" });
    }
    if (/限购|限额|暂停申购|申购状态/.test(text) || (/申购/.test(text) && (benchmarks.size || premium || fundCode))) {
      focus.push({ topic: "etf-", query: "申购 限购 QDII" });
    }
    if (premium) {
      if (fundCode) focus.push({ topic: "etf-", query: fundCode + " 溢价" });
      focus.push({ topic: "etf-", query: "溢价 市场价格 参考净值" });
      if (/为什么|为何|原因|成因/.test(text)) focus.push({ topic: "etf-", query: "溢价 申赎 时差" });
    }
  }

  const coin = /比特币|\b(?:bitcoin|btc)\b/.test(text) ? "btc" : /以太坊|\beth\b/.test(text) ? "eth" : undefined;
  if (coin && purchase && !/卖币|提现|出金|提币|转币/.test(prompt)) {
    const exchanges = matchPlatformNames(platforms, prompt);
    const signup = /注册|开户/.test(text);
    const deposit = /入金/.test(text);
    for (const p of exchanges.slice(0, 2)) {
      if (signup) focus.push({ query: p.slug + " 注册" });
      if (deposit) focus.push({ query: p.slug + " 入金" });
    }
    focus.push({ topic: "crypto-trading", query: coin + (coin === "btc" ? " 银行卡 直购" : " 现货 买入") });
    if (!exchanges.length && signup) focus.push({ topic: "crypto-exchanges", query: "买币 交易所 注册 之前 准备", overview: true });
    if (!exchanges.length && deposit) focus.push({ topic: "crypto-trading", query: "C2C USDT 付款" });
  }

  if (/以前|过去|当年|看待|理念|演讲|观点/.test(text)) {
    const author = authors.find(a => text.includes(a.name) || containsName(text, a.english.toLowerCase()));
    if (author) focus.push({ subject: author.name, query: author.name + (/公司|企业/.test(text) ? " 公司" : " 演讲") });
  }
  return focus.slice(0, 6);
}

// Expand by subject, never by article ID. A named product or a specific
// direction should not silently become a list of unrelated funding methods.
function fundingIntents(part: string) {
  const both = /出入金|入出金|资金进出|资金地图|入金.{0,8}出金|出金.{0,8}入金/.test(part);
  if (!both && !/入金|出金|提现/.test(part)) return [];
  if (/券商|美股|港股/.test(part)) {
    const result = [];
    if (both || /出金|提现/.test(part)) result.push("美股 出金 结算");
    if (both || /入金/.test(part)) result.push("券商 入金");
    return result;
  }
  if (/银行/.test(part) && /入金/.test(part) && !/买币|卖币|交易所|虚拟币/.test(part)) return ["券商 入金", "银行 汇款 换汇"];
  if (/交易所|加密|虚拟币/.test(part) && both) return ["卖币 出金", "c2c 入金", "交易所 入金"];
  if (/c2c|p2p|usdt|银行|交易所|卖币|买币/.test(part)) return [];
  if (both) return ["卖币 出金", "券商 入金", "c2c 入金", "美股 出金 结算", "银行 汇款 换汇"];
  if (/开户后/.test(part) || keywords(part).join("") === "入金") return ["券商 入金", "银行 汇款 换汇", "c2c 入金"];
  return [];
}

function intentQueries(prompt: string) {
  const intents: string[] = [];
  if (/c2c|p2p|场外交易/.test(prompt) && /安全|风险|冻卡|冻结|风控|受限|靠谱|被骗/.test(prompt)) {
    intents.push("c2c 冻卡 风控");
  }
  if (/见证开户/.test(prompt)) intents.push("见证 开户");
  if (/港卡|香港银行/.test(prompt) && /转回|汇回|汇到|转到/.test(prompt) && /国内|大陆|内地/.test(prompt)) {
    intents.push("香港银行 转账 内地");
  }
  if (/没放币|未放币|不放币/.test(prompt)) intents.push("付款 放币 申诉");
  const brands = matchPlatformNames(platforms, prompt);
  if (brands.length && /注册|开户/.test(prompt) && /c2c|p2p|出入金/.test(prompt)) {
    for (const p of brands.slice(0, 3)) intents.push(p.slug + (/注册/.test(prompt) ? " 注册" : " 开户"));
    if (/c2c|p2p/.test(prompt)) intents.push(...brands.slice(0, 2).map(p => p.slug + " c2c 买币"));
  }
  if (/虚拟币|加密资产|加密货币|数字货币/.test(prompt) && /提现|出金/.test(prompt) && !brands.length) intents.push("卖币 出金");
  const action = /注册|开户|入金|出金|费用|手续费|提现|补填|资金地图|资金进出/;
  // A route can name both accounts before the comma and only mention the map after it.
  if (brands.length && /资金地图/.test(prompt)) return [prompt];
  const parts = prompt.split(/[,。?;]|以及|和(?=\s*(?:c2c|p2p))/).flatMap(part => {
    const pair = part.split("和");
    return brands.length > 1 && pair.every(p => action.test(p)) ? pair : [part];
  });
  const actions: string[] = [];
  for (const part of parts) {
    if (!action.test(part)) continue;
    const named = matchPlatformNames(platforms, part).length > 0;
    // "币安怎么注册，开户后怎么入金" shares one product across both actions.
    if (!named && brands.length === 1 && /开户后|注册后|然后/.test(part)) {
      actions.push(brands[0].slug + " " + part);
      continue;
    }
    const paths = named ? [] : fundingIntents(part);
    if (paths.length) intents.push(...paths);
    else if (!/c2c|p2p|见证开户/.test(part)) actions.push(part);
  }
  if (intents.length || actions.length > 1) intents.push(...actions);
  return intents.length ? [...new Set(intents)].slice(0, 6) : [prompt];
}

export function isBrokerTransferDelay(query: string) {
  const text = query.normalize("NFKC").replace(/\s/g, "");
  return /券商|证券|盈透|ibkr|美股|港股/i.test(text)
    && /入金|出金|转账|汇款|汇出|扣款|划款|存款|提款/.test(text)
    && /(?:没|未|不|迟迟).{0,5}(?:[到入][账帐]|收到|有钱|显示|到款)|待收款|查款|卡在|卡住|钱没到|还没到|还没来|待处理/.test(text)
    && !/交易所|加密|链上|提币|卖币|买币|c2c|usdt/i.test(text);
}

export function findGuides(query: string, limit = 6): GuideHit[] {
  const prompt = normalizeProductTerm(query.slice(0, 240)).replace(/\bbn\b/g, "binance");
  if (!prompt || limit < 1) return [];
  const literal = literalHits(prompt);
  // Give each part of a compound question one result before filling the rest.
  const focus = investmentQuestions(prompt);
  const groups = focus.map(part => rank(part.query, part));
  const actions = intentQueries(prompt);
  if (!groups.some(group => group.length) || actions[0] !== prompt) {
    for (const action of actions) {
      if (groups.length >= 6) break;
      if (!focus.some(part => part.query === action)) groups.push(rank(action));
    }
  }
  // A delayed transfer needs the tracking checklist as well as the product's setup guide.
  if (isBrokerTransferDelay(query)) groups.unshift(rank("汇出 到账 交易编号").slice(0, 1));
  const hits = new Map<string, GuideHit>();
  const leads = new Map<string, GuideHit>();
  for (const group of groups) {
    const lead = group.find(g => !leads.has(g.id));
    if (lead) leads.set(lead.id, lead);
  }
  for (const hit of [...literal, ...leads.values(), ...groups.flat()]) {
    if (hit && !hits.has(hit.id)) hits.set(hit.id, hit);
    if (hits.size >= Math.min(limit, 20)) break;
  }
  return [...hits.values()];
}
