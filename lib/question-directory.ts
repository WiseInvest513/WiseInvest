import { getArticleLearningProfile, getArticleTag } from "./article-learning-catalog";
import { getArticleTaxonomy, primaryArticleDomains } from "./article-taxonomy";
import { getAllArticles, getArticleRoute } from "./articles";
import { platforms, type Platform } from "./platforms";
import { matchPlatformNames, platformNames } from "./platform-identities";
import { questionTopics } from "./question-topics";
import { questionKeywords, splitQuestionText } from "./question-keywords";
import { featuredQuestions } from "./question-highlights";

// Keep specific tasks separate from broad glossary queries, even if they share a brand.
const tutorialQueries: Record<string, string[]> = {
  "biance-guide": ["币安注册", "币安怎么注册", "Binance 注册"],
  "binance-review": ["币安买了 BTC 钱包没有", "币安钱包找不到 BTC"],
  "bit-comparison": ["BIT 美股风险", "BIT 美股有哪些风险", "BIT 美股口碑", "BIT 美股靠谱吗"],
  "crypto-c2c-funding": ["C2C 买币", "P2P 买币", "USDT C2C", "C2C 买 U"],
  "binance-p2p-payment-appeal": ["C2C 已付款未放币", "C2C 付款后不放币", "币安 C2C 申诉"],
  "etf-how-it-works": ["ETF 净申购", "ETF 份额变化", "ETF 份额 净申购 净赎回 资金流"],
  "east-west-bank-guide": ["华美银行开户", "华美银行地址证明", "华美银行开户材料", "华美银行怎么开户"],
  "us-stock-bank-routes": ["美国券商 CRS", "美股 CRS", "香港银行卡和美国券商"],
  "foreign-stock-income-records": ["美股股息申报", "美股股息怎么申报", "美股分红申报", "1042-S"],
  "us-accounts-crs": ["CRS 会交换哪些信息", "CRS 是否要申报", "CRS 申报"],
};

const aliases: Record<string, string[]> = {
  "topic-crs": ["税务居民", "CRS 值不值得关注", "CRS 跟我有什么关系", "香港银行卡 CRS", "CRS 自我证明"],
  "concept-c2c": ["法币交易", "C2C 和 P2P 买币有什么区别", "C2C 和 P2P 有什么区别"],
  "concept-ppi": ["美国 PPI"],
  "concept-cpi": ["美国 CPI"],
  "concept-pce": ["美国 PCE", "PCE 价格指数", "PCE 通胀", "美国 PCE 价格指数"],
  "concept-retail-sales": ["零售销售额", "美国零售销售", "美国零售销售额", "美国零售数据"],
  "concept-free-cash-flow": ["自由现金流怎么计算", "自由现金流公式"],
  "concept-capex": ["资本开支和自由现金流的关系"],
  "crypto-basics": ["Crypto", "加密货币", "数字货币", "cryptocurrency"],
  "topic-bitcoin": ["BTC", "Bitcoin"],
  "topic-nasdaq": ["纳指", "Nasdaq"],
  "topic-sp500": ["S&P 500"],
  "concept-balance": ["Balance", "available balance", "账户余额"],
  "topic-hkbank": ["港卡"],
  "topic-etf": ["交易型开放式指数基金"],
};
const fold = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s/、，,？?。·！!：:「」()（）-]/g, "");
const normalizePrompt = (s: string) => fold(s).replace(/请问|到底|究竟/g, "");
// Use the reader's alias boundaries for paraphrases without redirecting unrelated searches.
function promptKey(prompt: string) {
  const words = splitQuestionText(prompt, new Set()).map(part => part.slug ?? part.text).join("");
  return normalizePrompt(words)
    .replace(/(?:是)?什么意思$/, "是什么")
    .replace(/(?:安不安全|是否安全)$/, "安全吗")
    .replace(/^(.+)[和与跟](.+?)(?:有什么|的|有何)?区别$/, (_, a, b) => [a, b].sort().join("和") + "区别");
}
const topicsByTerm = new Map<string, typeof questionTopics[number]>(questionTopics.map(topic => [topic.term, topic]));
const keywordAliases = new Map<string, readonly string[]>(questionKeywords.map(({ slug, aliases }) => [slug, aliases]));

// The article catalog used a shorter tag before the standalone FCF entry existed.
export const canonicalQuestionTerm = (id: string) => id === "concept-cash" ? "concept-free-cash-flow" : id;
const collator = new Intl.Collator("zh-Hans-u-co-pinyin");
export const alphabet = ["A–D", "E–H", "I–L", "M–P", "Q–T", "U–Z", "0–9"];
export function letterGroup(label: string) {
  const first = label.trim()[0].toUpperCase();
  if (/\d/.test(first)) return alphabet[6];
  if (/[A-Z]/.test(first)) return alphabet[Math.min(5, Math.floor((first.charCodeAt(0) - 65) / 4))];
  // First common Chinese characters in the next pinyin group (I and U have no initials).
  const boundary = ["阿", "妸", "丌", "妈", "七", "挖"];
  const next = boundary.findIndex((ch, i) => i > 0 && collator.compare(first, ch) < 0);
  return alphabet[next === -1 ? 5 : next - 1];
}

export type DirectoryQuestion = {
  id: string; title: string; href: string; domain: string; topic: string;
  subject: string; task: string; question: string; solution: string;
  terms: string[]; search: string;
};
export type DirectoryTerm = {
  id: string; label: string; domain: string; product?: Platform; aliases: string[];
  letters: string[]; items: DirectoryQuestion[];
};
const productByTopic = new Map<string, Platform>();
for (const product of platforms) {
  const tag = getArticleLearningProfile(product.mainArticleId)?.tagIds.find(id => id.startsWith("topic-"));
  if (!tag) continue;
  // Gate and Bybit each have separate exchange and card pages under one historical tag.
  const key = product.slug === "gate-card" || product.slug === "bybit-card" ? tag + "-card" : tag;
  productByTopic.set(key, product);
}

function createDirectory() {
  const terms = new Map<string, DirectoryTerm>();
  const items: DirectoryQuestion[] = [];
  const supplemental: DirectoryQuestion[] = [];
  function term(id: string, name: string, domainId: string) {
    const existing = terms.get(id);
    if (existing) return existing;
    const product = productByTopic.get(id);
    const topic = topicsByTerm.get(id);
    const label = topic?.name ?? featuredQuestions.find(t => t.term === id)?.label ?? product?.name ?? name;
    const words = [...new Set([label, name, ...(aliases[id] ?? []), ...(product ? platformNames(product) : []),
      ...(topic ? [topic.slug, ...(keywordAliases.get(topic.slug) ?? [])] : [])])];
    // Trading questions also cover cross-border funding, which has its own article category.
    const domain = id === "topic-usstocks" ? "us-stocks" : domainId;
    const entry = { id, label, domain, product, aliases: words, letters: [...new Set(words.map(letterGroup))], items: [] as DirectoryQuestion[] };
    terms.set(id, entry);
    return entry;
  }
  for (const article of getAllArticles()) {
    const profile = getArticleLearningProfile(article.id);
    const assignment = getArticleTaxonomy(article.id);
    if (!profile || !assignment) continue;
    const tags = profile.tagIds.map(getArticleTag);
    const subject = tags.find(t => t?.level === "topic");
    const task = tags.find(t => t?.level === "task");
    const concept = tags.find(t => t?.level === "concept");
    if (!subject || !concept || !task) continue;
    const { domainId, topicId } = assignment;
    const base = {
      id: article.id, title: article.title, href: getArticleRoute(article), domain: domainId, topic: topicId,
      task: task.name, question: profile.question, solution: profile.solution,
    };
    // Site guides, extended reading and dated offers have their own authored
    // questions. Keep them searchable without adding them to the five main tabs.
    if (!primaryArticleDomains.some(d => d.id === domainId)) {
      supplemental.push({
        ...base, subject: assignment.domain.title, terms: [],
        search: fold([article.title, article.seoTitle, profile.question, subject.name, assignment.domain.title].join(" ")),
      });
      continue;
    }
    const card = topicId === "crypto-payment-cards" && productByTopic.has(subject.id + "-card");
    const keys = [
      term(card ? subject.id + "-card" : subject.id, card ? subject.name + " 卡" : subject.name, domainId),
      term(canonicalQuestionTerm(concept.id), concept.name, domainId),
    ];
    // Multiple concepts can share a guide. Keep one article row and one link per term.
    for (const topic of questionTopics) {
      if (topic.guideId === article.id && !keys.some(key => key.id === topic.term)) {
        keys.push(term(topic.term, topic.name, domainId));
      }
    }
    if (topicId === "crypto-basics") keys.push(term("crypto-basics", "Crypto", domainId));
    const item = {
      ...base, subject: keys[0].product?.name ?? subject.name,
      terms: keys.map(t => t.id),
      search: fold([article.title, article.seoTitle, profile.question, profile.solution, assignment.topic.title, task.name,
        ...keys.flatMap(t => t.aliases), ...(tutorialQueries[article.id] ?? [])].join(" ")),
    };
    for (const t of keys) t.items.push(item);
    items.push(item);
  }
  return { items, terms, supplemental };
}

// Server-only metadata snapshot. No article bodies or guide fields enter the client.
export const directory = createDirectory();
export const questionPageSize = 6;
type Followup = { term: string; question: string; answer: string };
const followups = new Map<string, Followup>();
const alternatePrompts = new Map<string, Followup>();
for (const { term, questions } of questionTopics) {
  for (const [question, answer, queries] of questions) {
    const entry = { term, question, answer };
    for (const prompt of [question, ...(queries ?? [])]) {
      followups.set(normalizePrompt(prompt), entry);
      alternatePrompts.set(promptKey(prompt), entry);
    }
  }
}
export const sortedTerms = [...directory.terms.values()].sort((a,b) => collator.compare(a.label, b.label));
const termsByAlias = new Map<string, DirectoryTerm>();
for (const term of sortedTerms) {
  for (const alias of term.aliases) {
    const key = fold(alias);
    if (!termsByAlias.has(key)) termsByAlias.set(key, term);
  }
}
export function termPage(term: DirectoryTerm) {
  const topic = topicsByTerm.get(term.id);
  return topic ? "/questions/" + topic.slug : undefined;
}

export function searchQuestions(query: string) {
  if (!query.trim()) return { items: directory.items, exact: undefined };
  const text = normalizePrompt(query);
  const keyword = text.replace(/^(?:什么是|如何理解|怎么理解)|(?:是什么(?:意思)?|什么意思|指什么|是指什么|怎么看|怎么理解)$/g, "") || text;
  if (!text) return { items: [], exact: undefined };
  const featured = featuredQuestions.find(item => fold(item.question) === text ||
    ("queries" in item && item.queries.some(prompt => fold(prompt) === text)));
  const followup = followups.get(text);
  const topic = questionTopics.find(t => normalizePrompt(t.title) === text);
  const direct = directory.terms.get(featured?.term ?? followup?.term ?? topic?.term ?? "")
    ?? termsByAlias.get(text) ?? termsByAlias.get(keyword);
  const alternate = direct ? undefined : followups.get(keyword) ?? alternatePrompts.get(promptKey(query));
  const exact = direct ?? directory.terms.get(alternate?.term ?? "");
  if (exact) {
    const guideId = topicsByTerm.get(exact.id)?.guideId;
    const lead = exact.items.find(item => item.href === featured?.href || item.id === guideId);
    const matched = featured ?? followup ?? alternate;
    return { items: lead ? [lead, ...exact.items.filter(item => item !== lead)] : exact.items, exact, matched };
  }
  const brands = matchPlatformNames(platforms, query.replace(/([\u4e00-\u9fff])([a-z0-9])/gi, "$1 $2"));
  const words = query.trim().split(/\s+/).map(fold).filter(Boolean);
  const hits = new Set<DirectoryQuestion>();
  for (const item of directory.supplemental) {
    if (normalizePrompt(item.question) === text) hits.add(item);
  }
  for (const item of directory.items) {
    if (tutorialQueries[item.id]?.some(prompt => fold(prompt) === text)) hits.add(item);
  }
  for (const product of brands) {
    const term = sortedTerms.find(t => t.product === product);
    const name = platformNames(product).map(fold).sort((a,b) => b.length - a.length).find(n => text.includes(n));
    if (!term || !name) continue;
    const intent = text.replace(name, "").replace(/怎么|如何|的|吗|查|多少|算|了|办/g, "").replace("p2p", "c2c");
    const tokens = intent.match(/c2c|邀请码|补填|手续费|申诉|入金|买币|注册|到账|返佣|提现|转账/g);
    const matches = term.items.filter(i => i.search.includes(intent) || (tokens && tokens.join("") === intent && tokens.every(w => i.search.includes(w))));
    matches.sort((a,b) => Number(fold(b.question).includes(intent)) - Number(fold(a.question).includes(intent)));
    matches.forEach(i => hits.add(i));
  }
  if (text.includes("c2c") && text.includes("p2p") && /区别|不同|一样|差别/.test(text)) {
    directory.terms.get("concept-c2c")?.items.forEach(i => hits.add(i));
  }
  for (const item of directory.items) {
    if (item.search.includes(text) || (words.length > 1 && words.every(word => item.search.includes(word)))) hits.add(item);
  }
  for (const item of directory.supplemental) {
    if (text.length >= 2 && item.search.includes(text)) hits.add(item);
  }
  return { items: [...hits], exact: undefined };
}
