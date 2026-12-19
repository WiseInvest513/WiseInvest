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

export function guideIntent(query: string, products: Platform[]): Intent | undefined {
  if (!products.length || /比较|区别|对比|差别|\bvs\b/.test(query)) return;
  if (products.length === 2) return transferIntent(query, products);
  if (products.length !== 1) return;
  const { slug, categoryId, sections } = products[0];
  if (slug === "bitget" && /地址证明|住址证明|居住证明|\bpoa\b/.test(query)) return { articleId: "bitget-proof-of-address" };
  if (slug === "fosun" && /入金|汇款/.test(query)) return { articleId: "ifas-fuxing" };
  if (categoryId !== "exchanges") return;
  const articles = sections.filter(section => !section.shared).flatMap(section => section.articleIds);
  const member = (...ids: string[]) => {
    const articleId = ids.find(id => articles.includes(id));
    return articleId ? { articleId, chapter: guideChapter(articleId, slug) } : undefined;
  };
  if (/补填|补绑|补邀|漏填|忘.*(?:填|码)|老(?:用户|账户|账号).*码|rebind/.test(query))
    return member(slug + "-referral", "okx-bybit-missing-referral-code");
  if (/赚币/.test(query)) return member("exchange-yield-mechanics");
  if (slug === "binance" && /入金|充值|deposit/.test(query) && /手续费|费率|费用|\bfees?\b/.test(query))
    return member("binance-deposit-fee-breakdown");
  if (/手续费|费率|费用|\bfees?\b/.test(query)) return member(slug + "-fee");
  if (/邀请码|推荐码|邀请链接|referral/.test(query)) return member(slug + "-referral-code");
  if (/提现|出金|提到银行|提到银行卡|withdraw/.test(query)) return member("kraken-bank-withdrawal");
  if (/入金|充值|deposit/.test(query)) return member("binance-first-deposit", "bybit-deposit-eligibility");
  if (/大陆|地区限制|服务地区/.test(query)) return member(slug + "-mainland-eligibility");
}
