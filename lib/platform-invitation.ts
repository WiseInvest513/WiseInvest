import { parseRegistrationCallout } from "./article-registration";
import { getArticleRoute } from "./article-routes";
import { getRegistrationChannel } from "./registration-channels";
import type { Platform } from "./platforms";

export type PlatformInvitation = { code?: string; registration?: string };

// For products outside registrationChannels, select only the reviewed primary
// tutorial callout. A brand match alone would also pick up wallets, associated
// cards, other account regions and expired campaigns. The code and URL remain
// in the tutorial; only a reviewed signup destination may become a button.
type TutorialSource = { title: string; destination?: RegExp; linkOnly?: true };
const tutorialSources: Partial<Record<string, TutorialSource>> = {
  ibkr: { title: "注册 盈透证券 账户", destination: /^https:\/\/ibkr\.com\/referral\/[\w-]+$/, linkOnly: true },
  // The Singapore guide's link points to our benefits directory, not signup.
  "usmart-sg": { title: "注册 盈立证券新加坡 账户" },
  biyapay: { title: "注册 BiyaPay 账户" },
  stockcoin: { title: "注册 StockCoin 账户", destination: /^https:\/\/stockcoin\.ai\/zh-cn\/register\?ref=([\w-]+)$/ },
  bybit: { title: "注册 Bybit 账户", destination: /^https:\/\/partner\.bybit\.com\/b\/([\w-]+)$/ },
  "za-bank": { title: "注册 众安银行 账户", destination: /^https:\/\/l\.za\.group\/[\w-]+$/ },
  "antbank-macau": { title: "注册 蚂蚁银行澳门 账户", destination: /^https:\/\/render\.alipay\.com\/p\/c\/\d+\/index\.html\?invite-code=([\w-]+)$/ },
  welab: { title: "注册 汇立银行 账户" },
  paob: { title: "注册 平安数字银行 账户" },
  sgb: { title: "注册 SGB 新加坡海湾银行 账户" },
  safepal: { title: "注册 SafePal Card 账户", destination: /^https:\/\/www\.safepal\.com\/bank\/register\?referral=([\w-]+)$/ },
  "gate-card": { title: "申请 Gate Card" },
  "bybit-card": { title: "注册 Bybit Card 账户" },
  "mp-card": { title: "注册 MPCard 账户", destination: /^https:\/\/mp\.net\/i\/[\w-]+$/ },
  "uu-wallet": { title: "注册 UU Wallet 账户" },
  wise: { title: "注册 Wise 账户", destination: /^https:\/\/wise\.com\/invite\/ihpc\/[\w-]+$/, linkOnly: true },
  ifast: { title: "注册 iFAST Global Bank 账户", destination: /^https:\/\/www\.ifastgb\.com\/en\/tellafriend\/[\w-]+$/, linkOnly: true },
  starryblu: { title: "注册 StarryBlu 账户" },
};

export function getPlatformInvitation(platform: Platform, article: { id: string; content: string }): PlatformInvitation | undefined {
  if (article.id !== platform.mainArticleId) return;
  if (platform.channelId) {
    const { code, registration, tutorial } = getRegistrationChannel(platform.channelId);
    if (tutorial !== getArticleRoute(article)) return;
    return code || registration ? { code, registration } : undefined;
  }
  const source = tutorialSources[platform.slug];
  if (!source) return;

  let invitation: PlatformInvitation | undefined;
  let fence = "";
  for (const line of article.content.split("\n")) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (marker && !fence) { fence = marker[1]; continue; }
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = "";
      continue;
    }
    if (!/^ {0,3}> /.test(line)) continue;
    const entry = parseRegistrationCallout(line);
    if (!entry || entry.title !== source.title || entry.codeLabel !== "邀请码" || entry.benefitPolicyId || entry.syncChannel) continue;
    if (source.linkOnly ? entry.code : !entry.code) continue;
    let registration: string | undefined;
    if (source.destination && entry.href) {
      const match = source.destination.exec(entry.href);
      // Only capture a URL token when the provider actually uses the typed
      // code there. Never infer a code from a referral link.
      if (!match || (match[1] && match[1] !== entry.code)) return;
      registration = entry.href;
    }
    if (!entry.code && !registration) continue;
    if (invitation && (invitation.code !== entry.code || invitation.registration !== registration)) return;
    invitation = { code: entry.code, registration };
  }
  return invitation;
}
