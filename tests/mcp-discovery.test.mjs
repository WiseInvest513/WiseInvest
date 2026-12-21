import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { findGuides } = load("lib/mcp/discovery.ts");
const { articleChapters } = load("lib/mcp/reader.ts");
const { publicArticles } = load("lib/mcp/public-articles.ts");
const { getArticleRoute } = load("lib/article-routes.ts");
const { WISE } = load("lib/mcp/core.ts");
const ids = (query, limit) => findGuides(query, limit).map(hit => hit.id);
const funding = "2026 年还有什么方式可以进行资金出入金？";
const combined = funding + "这整套体系，以及资金出入金 C2C 安不安全？";

function verifyExcerpt(hit) {
  const chapter = articleChapters(hit.id).find(s => s.section === hit.section);
  assert.ok(chapter, hit.id);
  assert.equal(chapter.url, hit.url);
  assert.equal(chapter.title, hit.sectionTitle);
  assert.ok(hit.matchText.length > 0 && hit.matchText.length < 220);
  assert.ok(Number.isInteger(hit.matchOffset) && hit.matchOffset >= 0);
  assert.equal(chapter.text.slice(hit.matchOffset, hit.matchOffset + hit.matchText.length), hit.matchText);
}

test("long funding questions cover both directions and keep the separate C2C risk question", () => {
  const directions = ["crypto-selling-and-cashout", "bank-broker-funding-details"];
  for (const q of [funding, "现在入金和出金有哪些方式？"]) {
    assert.deepEqual(new Set(ids(q, 2)), new Set(directions));
  }
  assert.deepEqual(new Set(ids(combined, 3)), new Set([...directions, "crypto-c2c-freeze"]));
  const answers = new Map(findGuides(combined, 3).map(hit => [hit.id, hit.matchText]));
  assert.match(answers.get("crypto-c2c-freeze"), /冻卡.*\n.*受限/);
  assert.match(answers.get(directions[0]), /银行提现.*P2P 卖币/);
  assert.match(answers.get(directions[1]), /券商.*收款资料/);
  assert.equal(ids("卖币提现")[0], directions[0]);
  assert.equal(ids("券商入金")[0], directions[1]);
  assert.equal(ids("开户后怎么入金？")[0], directions[1]);
  assert.equal(ids("券商出金")[0], "us-stock-money-status");
  assert.ok(!ids("券商出金").includes(directions[1]));
});

test("Kraken product questions lead to the matching review, account or bank guide", () => {
  for (const q of ["海妖靠谱吗？", "Kraken 靠不靠谱", "Kraken 评价", "海妖交易所测评"]) {
    assert.equal(ids(q, 1)[0], "kraken-review", q);
  }
  assert.match(findGuides("海妖靠谱吗？", 1)[0].sectionTitle, /可靠/);
  assert.match(findGuides("海妖注册", 1)[0].sectionTitle, /注册与实名认证/);
  assert.match(findGuides("海妖怎么入金", 1)[0].sectionTitle, /银行入金/);
  assert.equal(ids("海妖邀请码", 1)[0], "kraken-referral-code");
  assert.equal(ids("Kraken 手续费", 1)[0], "kraken-fee");
  assert.equal(ids("海妖提现到银行卡", 1)[0], "kraken-bank-withdrawal");
  assert.match(findGuides("美股出金", 1)[0].sectionTitle, /卖出.*T\+1/);
});

test("exchange tasks lead to the same public article and chapter as site search", () => {
  const { guideIntent } = load("lib/guide-intent.ts");
  const { matchSearchPlatforms } = load("lib/site-search.ts");
  const tasks = ["评测", "靠谱吗", "注册认证", "大陆能注册吗", "邀请码在哪填", "老用户补绑邀请码", "手续费", "充值", "提现"];
  for (const prompt of [
    ...["币安", "OKX", "Bitget", "Gate", "Bybit", "Kraken"].flatMap(brand => tasks.map(task => brand + " " + task)),
    "Bitget Wallet Card 邀请码", "Gate 卡邀请码", "Bybit 卡邀请码", "Kraken Wallet 注册",
    "OKX 转 Bitget 没到账", "Bitget 与 Bybit UTA 对比", "Bybit 14 天没填邀请码",
    "海妖提现到众安", "Kraken 提现到 iFAST", "OKX 充值 BTC", "币安 老账户忘记密码",
  ]) {
    const target = guideIntent(prompt, matchSearchPlatforms(prompt));
    const hits = findGuides(prompt);
    assert.equal(hits[0]?.id, target.articleId, prompt);
    assert.equal(hits.filter(row => row.id === target.articleId).length, 1, prompt);
    if (target.chapter) {
      assert.equal(new URL(hits[0].url).hash, target.chapter, prompt);
      assert.equal(articleChapters(hits[0].id).find(s => s.section === hits[0].section)?.url, hits[0].url, prompt);
    }
    if (hits[0].matchText !== undefined) verifyExcerpt(hits[0]);
  }
  assert.ok(!ids("Bitget 转到 OKX").includes("okx-to-bitget-usdt"));
});

test("C2C safety, payment disputes and buying USDT lead to distinct guides", () => {
  for (const q of ["C2C 安不安全？", "P2P 靠谱吗？", "币安 C2C 转账会不会冻卡"]) {
    const [first] = findGuides(q);
    assert.equal(first.id, "crypto-c2c-freeze");
    assert.equal(new URL(first.url).pathname, "/articles/crypto/p2p-bank-account-freeze");
    assert.match(first.sectionTitle, /冻卡|风控/);
  }
  assert.equal(ids("已付款，卖家还没放币怎么办？")[0], "binance-p2p-payment-appeal");
  assert.equal(ids("欧易 C2C 怎么买 USDT？")[0], "okx-c2c-buy-usdt");
});

test("new registrations prioritize the product tutorial and eligibility, not referral changes", () => {
  for (const q of ["币安注册", "BN 注册", "Binance 怎么注册？"]) {
    assert.deepEqual(ids(q, 2), ["biance-guide", "binance-mainland-eligibility"]);
  }
  assert.deepEqual(ids("OKX 注册", 2), ["okx-guide", "okx-mainland-eligibility"]);
  assert.deepEqual(new Set(ids("BN/OKX 注册", 2)), new Set(["biance-guide", "okx-guide"]));
  assert.equal(ids("币安老账户补绑邀请码")[0], "binance-referral");
  assert.equal(ids("Bitget Wallet 开卡")[0], "bitget-vcard");
  assert.equal(ids("Bitget 注册")[0], "bitget-exchange");
  assert.equal(ids("币安入金手续费")[0], "binance-deposit-fee-breakdown");
});

test("compound prompts keep separate actions and carry a single product into the follow-up", () => {
  assert.deepEqual(ids("币安怎么注册，开户后怎么入金？", 2), ["biance-guide", "binance-first-deposit"]);
  assert.deepEqual(ids("币安入金和 OKX 注册", 2), ["binance-first-deposit", "okx-guide"]);
  assert.deepEqual(new Set(ids("卖币提现，C2C 安不安全？", 2)), new Set(["crypto-c2c-freeze", "crypto-selling-and-cashout"]));
});

test("company names and symbols carry across questions about operations, earnings, supply chains and risk", () => {
  for (const q of [
    "英伟达最近怎么样？公司的财报、业务、产业链以及主要投资风险是什么？",
    "英伟达的主要业务有哪些？结合最近四季的财报和 AI 芯片产业链，讲讲它的风险。",
    "看看 NVIDIA 的主营、财报和风险，再找一下上下游资料。",
  ]) {
    const [company, industry, earnings] = findGuides(q, 3);
    assert.equal(company.id, "nvidia-business-earnings", q);
    assert.match(company.matchText, /收入.*利润.*风险/);
    assert.equal(industry.id, "ai-capex-chain-map", q);
    assert.match(industry.matchText, /产业链|GPU/);
    assert.equal(publicArticles().get(earnings.id).topicId, "us-stocks-earnings");
    [company, industry, earnings].forEach(verifyExcerpt);
  }
  assert.deepEqual(ids("微软最近四季的营收、业务和风险怎么样？它在产业链里做什么？", 2),
    ["microsoft-ai-earnings", "ai-capex-chain-map"]);
  assert.deepEqual(ids("NVDA 和博通的主要业务和竞争风险有什么区别？", 2),
    ["nvidia-business-earnings", "broadcom-business-earnings"]);
  const comparison = findGuides("比较英伟达、AMD 和博通的估值、增长率与投资风险", 3);
  assert.deepEqual(comparison.map(h => h.id), ["nvidia-business-earnings", "ai-capex-chain-map", "broadcom-business-earnings"]);
  assert.match(comparison[1].matchText, /\bAMD\b/);
  assert.match(findGuides("英伟达财报中的 333.91 亿美元指什么？")[0].matchText, /应收账款净额为 333\.91/);
});

test("fund questions keep the purchase route, subscription status and premium calculation distinct", () => {
  for (const query of [
    "我想投资纳斯达克，现在有哪些购买方式？哪些基金还可以申购？溢价高不高？",
    "现在想买 NASDAQ100，可以通过什么渠道？哪些 QDII 基金还开放申购，折价多少？",
  ]) {
    const [buying, subscription, premium] = findGuides(query, 3);
    assert.equal(buying.id, "nasdaq-investment-guide");
    assert.match(buying.matchText, /支付宝|券商/);
    assert.match(subscription.matchText, /申购.*限额/);
    assert.match(premium.matchText, /市场价格.*参考净值/);
    [buying, subscription, premium].forEach(verifyExcerpt);
  }
  assert.match(findGuides("想买标普 500 指数基金，还能申购吗？")[0].title, /标普/);
  const [formula, explanation] = findGuides("513100 的折溢价是多少，为什么会有溢价？");
  assert.equal(formula.id, "etf-premium-nav");
  assert.match(formula.matchText, /市场价格÷参考净值/);
  assert.match(explanation.matchText, /供需|申赎|时差/);
  assert.match(findGuides("159941 的溢价率是多少？")[0].matchText, /159941/);
});

test("a market-move question does not crowd out crypto buying, registration or funding", () => {
  for (const query of [
    "最近比特币为什么下跌？现在想买比特币，需要怎么注册和入金？",
    "BTC 为什么涨了？我打算买 BTC，先注册哪个交易所，怎样充值？",
  ]) {
    const hits = findGuides(query, 3);
    assert.deepEqual(hits.map(h => h.id), ["how-to-buy-bitcoin", "crypto-buying-platforms", "crypto-c2c-funding"]);
    assert.match(hits[0].matchText, /直购.*现货/);
    assert.match(hits[1].matchText, /注册.*认证/);
    assert.match(hits[2].matchText, /付款账户.*收款账户/);
    hits.forEach(verifyExcerpt);
  }
  assert.deepEqual(ids("我想买比特币，币安注册和入金要怎么做？", 2), ["biance-guide", "binance-first-deposit"]);
  assert.ok(ids("在币安买比特币怎么注册和入金？C2C 安全吗？").includes("crypto-c2c-freeze"));
});

test("a request for past investment views can find the historical source", () => {
  const [speech] = findGuides("巴菲特最近买了什么？他以前是怎么看待这些公司的？");
  assert.equal(speech.id, "buffett-florida-1998-speech");
  assert.match(speech.matchText, /能看懂的生意/);
  verifyExcerpt(speech);
});

test("bank and brokerage questions use actual titles, topics and account types", () => {
  assert.equal(ids("香港银行卡开户")[0], "hk-bank-comparison");
  assert.equal(ids("香港银行卡开户要准备什么材料？")[0], "bank-account-preparation");
  assert.equal(ids("没有赴港计划，能在内地见证开户吗？")[0], "jianzheng");
  assert.equal(ids("IBKR 开户需要准备什么资料？")[0], "IBKR");
  assert.equal(ids("盈透开户后怎么入金？")[0], "IBKR");
  assert.equal(ids("香港银行卡怎么转回内地？")[0], "hk-bank-home-remittance");
  const namedMap = ids("从 Wise 到 IBKR，资金地图上有哪些核对项？");
  assert.ok(namedMap.includes("IBKR") && namedMap.includes("wise-register"));
  assert.ok(!namedMap.some(id => publicArticles().get(id).categoryId === "crypto"));
});

test("body-only phrases, late chapters and exact amounts lead to the matching reader passage", () => {
  for (const [query, id, section, phrase] of [
    ["原订单还有几分钟就到时", "crypto-selling-and-cashout", 4],
    ["「拼音连写、双姓、曾用名」", "kyc-failed", 4, "拼音连写、双姓、曾用名"],
    ["194 USD", "crypto-selling-and-cashout", 5],
    ["０.０００２ eth", "crypto-wallet-first-use", 6, "0.0002 ETH"],
    ["333.91", "nvidia-business-earnings", 6],
    ["HBM3E 消耗的硅约为 DDR5 的三倍", "memory-hbm-dram-nand", 2],
    ["我会比现在直接冲高更加兴奋", "VIP001", 15],
    ["复制只会更新手机剪贴板里的内容。打开本次注册表单", "okx-referral-code", 6],
  ]) {
    const [hit] = findGuides(query);
    assert.equal(hit?.id, id, query);
    assert.equal(hit.section, section, query);
    assert.ok(hit.matchText.includes(phrase ?? query), query);
    verifyExcerpt(hit);
  }
  assert.match(findGuides("10-K")[0].matchText, /10-K/);
  assert.match(findGuides("13F")[0].matchText, /13F/);
  for (const q of ["333.912345", "123456789 USD", "0.000212345 ETH"]) assert.deepEqual(ids(q), []);
});

test("a passage near the end of every published article is discoverable without its title or ID", () => {
  for (const id of publicArticles().keys()) {
    const chapters = [...articleChapters(id)].reverse();
    const sample = chapters.flatMap(chapter => chapter.text.split("\n")
      .filter(line => line.length > 35 && !/^(?:〔图示|\||本文)|https?|〔已省略〕|免责声明|读者/.test(line))
      .map(line => ({ chapter, phrase: line.slice(0, 48).trimEnd() })))
      // A reminder repeated in two chapters cannot identify one specific location.
      .find(({ phrase }) => chapters.filter(c => c.text.includes(phrase)).length === 1);
    assert.ok(sample, id);
    const [hit] = findGuides(sample.phrase, 1);
    assert.equal(hit?.id, id, sample.phrase);
    assert.equal(hit.section, sample.chapter.section, id);
    assert.ok(hit.matchText.includes(sample.phrase), id);
    verifyExcerpt(hit);
  }
});

test("long natural questions select the relevant paragraph even outside named product directories", () => {
  for (const [query, id, section, expected] of [
    ["卖币 P2P 收款", "crypto-selling-and-cashout", 4, /实际入账.*确认放币/],
    ["卖币提现后，怎么确认银行实际到账？", "crypto-selling-and-cashout", 4, /银行.*实际入账/],
    ["P2P 卖币时买家发来成功截图，银行还没有实际入账，能确认放币吗？", "crypto-selling-and-cashout", 4, /成功截图.*付款人/],
    ["币安 KYC 失败怎么办？", "kyc-failed", 0, /实名认证失败/],
    ["KYC 姓名拼音不一致，应该怎么处理？", "kyc-failed", 1, /姓名拼写/],
    ["我在币安做实名认证，护照有反光条盖住机读区，该怎么拍？", "kyc-failed", 2, /反光条.*机读区/],
  ]) {
    const [hit] = findGuides(query);
    assert.equal(hit?.id, id, query);
    assert.equal(hit.section, section, query);
    assert.match(hit.matchText, expected, query);
    verifyExcerpt(hit);
  }
});

test("results expose public metadata and bounded excerpts at the reader's own section numbers and anchors", () => {
  for (const q of [combined, "币安注册", "OKX 注册", "ETF 净申购", "英伟达财报", "BeeSIM"]) {
    const hits = findGuides(q);
    assert.ok(hits.length > 0 && hits.length <= 6);
    assert.equal(new Set(hits.map(h => h.id)).size, hits.length);
    for (const hit of hits) {
      const article = publicArticles().get(hit.id);
      assert.ok(article);
      assert.ok(hit.summary.length <= 240);
      assert.ok(Object.keys(hit).every(key => ["id", "title", "summary", "url", "date", "section", "sectionTitle", "matchText", "matchOffset"].includes(key)));
      const url = new URL(hit.url);
      assert.equal(url.origin, WISE);
      assert.equal(url.pathname, getArticleRoute(article));
      if (hit.matchText !== undefined || hit.matchOffset !== undefined) verifyExcerpt(hit);
      if (hit.section !== undefined) {
        const chapter = articleChapters(hit.id).find(s => s.section === hit.section);
        assert.equal(chapter.title, hit.sectionTitle);
        assert.equal(chapter.url, hit.url);
      }
    }
  }
  assert.match(findGuides("币安注册")[0].sectionTitle, /注册/);
  assert.equal(ids("NVDA 财报")[0], "nvidia-business-earnings");
  assert.equal(ids("ETF 净申购")[0], "etf-how-it-works");
  for (const q of ["", "???", "2026 年", "请问有哪些教程", "unrelatedxyz123", "investigate"]) {
    assert.deepEqual(findGuides(q), []);
  }
  assert.deepEqual(findGuides("入金", 0), []);
  assert.ok(findGuides("银行", 100).length <= 20);
});
