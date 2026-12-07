import { canonicalArticleHref } from "./article-routes";

export type ArticleVipInvitation = {
  platform: string;
  kind: "exchange" | "broker";
};

// Only tutorials for supported partner accounts, not entire article categories.
// This is a reading-page invitation, not a membership eligibility check.
const tutorialInvitations: Record<string, Record<string, ArticleVipInvitation>> = {
  crypto: {
    "gate-exchange-guide": { platform: "Gate", kind: "exchange" },
    "kraken-guide": { platform: "Kraken 海妖", kind: "exchange" },
    "biance-guide": { platform: "Binance 币安", kind: "exchange" },
    "okx-guide": { platform: "OKX 欧易", kind: "exchange" },
    "bitget-exchange": { platform: "Bitget", kind: "exchange" },
    "bybit-guide": { platform: "Bybit", kind: "exchange" },
    "binance-referral": { platform: "Binance 币安", kind: "exchange" },
    "bitget-referral": { platform: "Bitget", kind: "exchange" },
  },
  vcard: {
    "Gate-vcard": { platform: "Gate", kind: "exchange" },
  },
  broker: {
    "bit-account-guide": { platform: "BIT", kind: "broker" },
    BBAE: { platform: "BBAE 证券", kind: "broker" },
    zhifu: { platform: "致富证券", kind: "broker" },
    "futu-broker": { platform: "复星证券", kind: "broker" },
    "ifas-fuxing": { platform: "复星证券", kind: "broker" },
    "tengda-broker": { platform: "腾达证券", kind: "broker" },
  },
  domestic: {
    "galaxy-etf-guide": { platform: "银河证券", kind: "broker" },
  },
};

export function getArticleVipInvitation(
  article: { id: string; categoryId: string } | null | undefined,
): ArticleVipInvitation | null {
  if (!article || !Object.hasOwn(tutorialInvitations, article.categoryId)) return null;
  const category = tutorialInvitations[article.categoryId];
  return Object.hasOwn(category, article.id) ? category[article.id] : null;
}

const partnerSlugs: Record<string, string> = {
  "Binance 币安": "binance", "OKX 欧易": "okx", OKX: "okx", Bitget: "bitget",
  Bybit: "bybit", Gate: "gate", "致富证券": "chief-securities",
  "复星证券": "fosun-securities", "腾达证券": "tengda-securities",
  BBAE: "bbae", "BBAE 证券": "bbae", "银河证券": "galaxy-securities",
  BIT: "bit-securities", "Kraken 海妖": "kraken",
};

export function getProductVipApplyHref(platform: string) {
  return Object.hasOwn(partnerSlugs, platform) ? vipApplyPath(partnerSlugs[platform]) : undefined;
}

export function getRegistrationVipApplyHref(brand: string | undefined, title: string, codeLabel: string) {
  if (!brand || codeLabel === "优惠码" || /Card|Wallet|卡|钱包/i.test(title)) return undefined;
  return getProductVipApplyHref(brand);
}

export function vipApplyPath(partner?: string) {
  return partner ? `/vip/apply?partner=${encodeURIComponent(partner)}` : "/vip/apply";
}

export function getArticleVipApplyHref(invitation?: ArticleVipInvitation | null) {
  return (invitation && getProductVipApplyHref(invitation.platform)) || vipApplyPath();
}

export type ArticleVipReference = { href: string; invitation: ArticleVipInvitation };

// Audited canonical tutorials, also used to recognize explicit article references.
export const vipTutorialPaths = [
  { id: "gate-exchange-guide", categoryId: "crypto", path: "/articles/gate-registration-deposit-and-spot-trading" },
  { id: "kraken-guide", categoryId: "crypto", path: "/articles/kraken-registration-deposit-withdrawal-guide" },
  { id: "bit-account-guide", categoryId: "broker", path: "/articles/bit-stock-account-opening-and-funding" },
  { id: "biance-guide", categoryId: "crypto", path: "/articles/how-to-buy-crypto-on-binance" },
  { id: "okx-guide", categoryId: "crypto", path: "/articles/how-to-buy-crypto-on-okx" },
  { id: "bitget-exchange", categoryId: "crypto", path: "/articles/bitget-registration-and-funding" },
  { id: "bybit-guide", categoryId: "crypto", path: "/articles/bybit-registration-and-eligibility" },
  { id: "Gate-vcard", categoryId: "vcard", path: "/articles/gate-card-application-and-payments" },
  { id: "BBAE", categoryId: "broker", path: "/articles/bbae-account-opening-and-funding" },
  { id: "zhifu", categoryId: "broker", path: "/articles/chief-securities-account-opening" },
  { id: "futu-broker", categoryId: "broker", path: "/articles/fosun-securities-account-opening" },
  { id: "tengda-broker", categoryId: "broker", path: "/articles/gigamoney-account-opening-and-funding" },
  { id: "galaxy-etf-guide", categoryId: "domestic", path: "/articles/china-galaxy-etf-minimum-commission" },
];

// Only explicit, resolvable tutorial cards. Never infer eligibility from a
// brand mention, table link, card/wallet name, code example or generic ETF topic.
export function getArticleVipReferences(
  content: string,
  linkedArticles: readonly { id: string; categoryId: string }[],
): ArticleVipReference[] {
  const available = vipTutorialPaths.filter(tutorial => linkedArticles.some(article => article.id === tutorial.id && article.categoryId === tutorial.categoryId));
  const references: ArticleVipReference[] = [];
  const seen = new Set<string>();
  let fenced = false;
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) { fenced = !fenced; continue; }
    if (fenced) continue;
    const match = trimmed.match(/^\[[^\]]+\]\(([^)]+)\)\{card\}$/);
    if (!match) continue;
    try {
      const url = new URL(match[1], "https://www.wise-invest.org");
      const canonical = new URL(canonicalArticleHref(`${url.pathname}${url.search}${url.hash}`), "https://www.wise-invest.org");
      const tutorial = available.find(item => item.path === canonical.pathname);
      if (url.origin === "https://www.wise-invest.org" && !url.username && !url.password && tutorial && !seen.has(tutorial.id)) {
        references.push({ href: `${canonical.pathname}${canonical.search}${canonical.hash}`, invitation: tutorialInvitations[tutorial.categoryId][tutorial.id] });
        seen.add(tutorial.id);
      }
    } catch { /* Unresolvable links stay ordinary article references. */ }
  }
  return references;
}
