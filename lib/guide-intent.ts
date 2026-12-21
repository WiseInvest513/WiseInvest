import { normalizeProductTerm, platformMentions } from "./platform-identities";
import type { Platform } from "./platforms";

// Only link to a section when the same guide covers several distinct tasks.
// The heading assertions in site-search.test.mjs guard these stable links.
const chapters: Record<string, Record<string, string>> = {
  "kraken-bank-withdrawal": { "za-bank": "#h-1", ifast: "#h-2" },
  "ifas-fuxing": { "za-bank": "#h-2", ifast: "#h-3" },
  "okx-bybit-missing-referral-code": { okx: "#h-1", bybit: "#h-3" },
  "safepal-za-ibkr-funding": { safepal: "#h-4", "za-bank": "#h-13" },
};

export function guideChapter(articleId: string, slug: string) {
  return chapters[articleId]?.[slug] ?? "";
}

type Intent = {
  articleId?: string;
  chapter?: string;
  notice?: string;
  exclude?: string[];
  checks?: { label: string; chapter: string }[];
};

const transfers = [
  { from: "okx", to: "bitget", articleId: "okx-to-bitget-usdt" },
  { from: "kraken", to: "ifast", articleId: "kraken-bank-withdrawal" },
  { from: "kraken", to: "za-bank", articleId: "kraken-bank-withdrawal" },
  { from: "ifast", to: "fosun", articleId: "ifas-fuxing" },
  { from: "za-bank", to: "fosun", articleId: "ifas-fuxing" },
  { from: "safepal", to: "ibkr", articleId: "safepal-za-ibkr-funding" },
  { from: "za-bank", to: "ibkr", articleId: "safepal-za-ibkr-funding" },
];

function transferIntent(query: string, products: Platform[]): Intent | undefined {
  const text = normalizeProductTerm(query);
  const mentions = platformMentions(products, text).sort((a, b) => a.start - b.start);
  const first = mentions[0];
  if (!first) return;
  const second = mentions.find(m => m.platform !== first.platform);
  if (!second) return;
  const between = text.slice(first.end, second.start).trim();
  const backward = /(?:从|收自|来自|←|<-|\bfrom)$/.test(between);
  if (!backward && !/(?:转|到|向|至|汇入|汇款|提现|出金|提币|充值|入金|→|->|\bto\b)/.test(between)) return;
  const [from, to] = backward ? [second.platform, first.platform] : [first.platform, second.platform];
  const direct = transfers.find(t => t.from === from.slug && t.to === to.slug);
  if (direct) {
    const articleId = direct.articleId;
    const chapter = articleId === "okx-to-bitget-usdt" && /未到账|没到账|不到账/.test(text)
      ? "#h-4" : guideChapter(articleId, to.slug) || guideChapter(articleId, from.slug);
    return { articleId, chapter };
  }
  const reverse = transfers.find(t => t.from === to.slug && t.to === from.slug);
  const crypto = from.categoryId === "exchanges" && to.categoryId === "exchanges";
  if (!crypto && !reverse) return;
  const exclude = reverse ? [reverse.articleId] : [];
  const direction = from.name + " → " + to.name;
  if (!crypto) return { exclude, notice: direction + " 暂无该方向的专篇。请分别核对两端的转出和收款条件。" };
  return {
    articleId: "crypto-transfer-basics",
    exclude,
    notice: direction + " 暂无该方向的专篇，可按通用步骤核对。",
    checks: [
      { label: "收款端检查", chapter: "#h-1" },
      { label: "发送前核对", chapter: "#h-2" },
      { label: "未到账排查", chapter: "#h-4" },
    ],
  };
}

// The reader numbers every heading, including subsections. Keep these anchors
// checked against the actual heading text when a guide is edited.
const exchangeChapters: Record<string, {
  registration: string; security: string; invitation: string; eligibility?: string;
  deposit?: string; withdrawal?: string;
}> = {
  binance: { registration: "#h-1", security: "#h-3", invitation: "#h-1" },
  okx: { registration: "#h-1", security: "#h-3", invitation: "#h-1" },
  bitget: { registration: "#h-1", security: "#h-3", invitation: "#h-1", eligibility: "#h-8", deposit: "#h-4", withdrawal: "#h-8" },
  gate: { registration: "#h-1", security: "#h-3", invitation: "#h-2", eligibility: "#h-7", deposit: "#h-2", withdrawal: "#h-4" },
  bybit: { registration: "#h-2", security: "#h-4", invitation: "#h-1", eligibility: "#h-8", withdrawal: "#h-6" },
  kraken: { registration: "#h-1", security: "#h-2", invitation: "#h-2", eligibility: "#h-0", deposit: "#h-4" },
};
const cardChapters: Record<string, string> = { "bitget-wallet-card": "#h-1", "bybit-card": "#h-2", "gate-card": "#h-3" };

export function guideIntent(query: string, products: Platform[]): Intent | undefined {
  if (!products.length) return;
  query = normalizeProductTerm(query);
  const compare = /比较|区别|对比|差别|\bvs\b/.test(query);
  if (products.length === 2 && products.every(p => p.slug === "bitget" || p.slug === "bybit") && /uta|统一交易账户/.test(query))
    return { articleId: compare ? "bitget-vs-bybit-uta" : "bitget-bybit-uta-balances" };
  if (compare) return;
  if (products.length === 2) return transferIntent(query, products);
  if (products.length !== 1) return;
  const { slug, categoryId, mainArticleId, sections } = products[0];
  const invitation = /邀请码|邀请代码|推荐码|邀请链接|邀请人|联盟码|referral/.test(query);
  if (categoryId === "cards" && cardChapters[slug]) {
    if (invitation) return { articleId: mainArticleId, chapter: cardChapters[slug] };
    if (/申请|开卡|注册/.test(query)) return { articleId: mainArticleId };
  }
  if (slug === "bitget" && /地址证明|住址证明|居住证明|\bpoa\b/.test(query)) return { articleId: "bitget-proof-of-address" };
  if (slug === "fosun" && /入金|汇款/.test(query)) return { articleId: "ifas-fuxing" };
  const tasks = exchangeChapters[slug];
  if (categoryId !== "exchanges" || !tasks) return;
  const articles = sections.filter(section => !section.shared).flatMap(section => section.articleIds);
  const member = (...ids: string[]) => {
    const articleId = ids.find(id => articles.includes(id));
    return articleId ? { articleId, chapter: guideChapter(articleId, slug) } : undefined;
  };
  const main = (chapter: string) => ({ articleId: mainArticleId, chapter });
  const review = slug + "-review";
  const code = slug + "-referral-code";
  const fee = /手续费|费率|费用|\bfees?\b/.test(query);
  const deposit = /入金|充值|转入|deposit/.test(query);
  const withdrawal = /提现|出金|提到银行|withdraw|卖币|提币|转出/.test(query);
  const wallet = /web3|wallet|钱包/.test(query);
  // Exchange accounts, self-custody wallets and payment cards have separate invitations.
  if (wallet && !deposit && !withdrawal) {
    if (slug === "okx" && fee) return { articleId: "okx-fee", chapter: "#h-8" };
    if (slug === "binance") return main("#h-0");
    if (slug === "okx" || slug === "gate" || slug === "kraken")
      return { articleId: review, chapter: slug === "kraken" ? "#h-1" : "#h-0" };
    return;
  }
  if (/实名|认证|kyc/.test(query) && /失败|被拒|不通过|过不去|没通过/.test(query)) return { articleId: "kyc-failed" };
  if (/密码|验证器|异常登录|账号被盗/.test(query) && !invitation) return { articleId: "crypto-account-security" };
  if (/补填|补绑|补邀|漏填|rebind/.test(query) || (invitation && /老用户|老账户|老账号|换绑|没填|填错|跳过|忘|补/.test(query))) {
    if (slug === "gate" || slug === "kraken") return { articleId: code, chapter: "#h-8" };
    return member(slug + "-referral", "okx-bybit-missing-referral-code");
  }
  if (slug === "bitget" && /注册奖励|新手任务|新人奖励/.test(query)) return member("bitget-signup-reward-status");
  if (/uta|统一交易账户|可转余额/.test(query) && !fee) return member("bitget-bybit-uta-balances");
  if (/赚币/.test(query)) return member("exchange-yield-mechanics");
  if (slug === "binance" && /入金|充值|deposit/.test(query) && fee)
    return member("binance-deposit-fee-breakdown");
  if (fee) return member(slug + "-fee");
  if (/查.*(?:邀请人|上级|邀请码|联盟码)|(?:邀请人|上级|联盟码).*查/.test(query)) {
    if (slug === "okx") return { articleId: code, chapter: "#h-3" };
    if (slug === "bybit") return { articleId: code, chapter: "#h-2" };
    if (slug === "binance" || slug === "bitget") return { articleId: slug + "-referral", chapter: "#h-0" };
  }
  if (invitation) {
    if (/填|输入|注册/.test(query)) return { articleId: code, chapter: tasks.invitation };
    return member(code);
  }
  if (/返佣|邀请佣金/.test(query)) return slug === "kraken" ? { articleId: code, chapter: "#h-0" } : member(code);
  if (slug === "binance" && /地址证明|地址认证|住址证明/.test(query))
    return { articleId: "binance-mainland-eligibility", chapter: "#h-2" };
  if (/大陆|内地|注册资格|地区限制|服务地区/.test(query) && !deposit && !withdrawal) {
    if (tasks.eligibility) return { articleId: review, chapter: tasks.eligibility };
    return member(slug + "-mainland-eligibility");
  }
  if (/c2c|p2p/.test(query) && /安全|风险|冻卡|冻结|风控|受限|靠谱|被骗/.test(query)) return { articleId: "crypto-c2c-freeze" };
  const onChain = wallet || /链上|网络|提币|转出|转入|充值地址|btc|eth|usdt|usdc/.test(query);
  if (withdrawal) {
    if (onChain && !/卖币|银行|法币|c2c|p2p/.test(query)) {
      if (tasks.withdrawal) return main(tasks.withdrawal);
      return { articleId: "crypto-transfer-basics" };
    }
    if (/银行|法币|c2c|p2p/.test(query) && slug !== "kraken") return { articleId: "crypto-selling-and-cashout" };
    if (tasks.withdrawal) return main(tasks.withdrawal);
    if (slug === "kraken") return member("kraken-bank-withdrawal");
    return { articleId: "crypto-selling-and-cashout" };
  }
  if (slug === "okx" && /c2c|p2p|买\s*usdt|买币/.test(query)) return member("okx-c2c-buy-usdt");
  if (deposit) {
    if (tasks.deposit) return main(tasks.deposit);
    if (slug === "okx") return onChain ? { articleId: "crypto-transfer-basics", chapter: "#h-1" } : member("okx-c2c-buy-usdt");
    return member("binance-first-deposit", "bybit-deposit-eligibility");
  }
  if (/注册|开户|实名认证|身份认证|kyc|\b(?:register|sign\s*up)\b/.test(query)
    && !/失败|被拒|不通过|过不去|奖励|补件|返佣|无法|注销|活动/.test(query)) {
    return main(tasks.registration);
  }
  if (/靠谱|安全性|安全吗|可靠/.test(query)) return { articleId: review, chapter: tasks.security };
  if (/评测|测评|评价|怎么样|优缺点|是什么/.test(query)) return member(review);
}
