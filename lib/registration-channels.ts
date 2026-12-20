import { getArticleRoute } from "./article-routes";

const chiefPromoCode = "NG2595";

// Public registration identity. Rewards live in registration-benefits.ts;
// VIP approval requirements remain in the authenticated membership system.
export const registrationChannels = {
  galaxy: { name: "银河证券", kind: "broker", iconSrc: "/images/capital-flow/china-galaxy.jpeg", tutorial: getArticleRoute({ id: "galaxy-etf-guide" }) },
  tengda: { name: "腾达证券", kind: "broker", iconSrc: "/images/capital-flow/tengda.jpeg", tutorial: getArticleRoute({ id: "tengda-broker" }), code: "XDG74RHG", registration: "https://gigamoney.app.wbrks.com/session/login?app_id=winner&org_id=1&account_channel=hk_winner&channel=kol&invite-code=XDG74RHG" },
  chief: { name: "致富证券", kind: "broker", iconSrc: "/images/capital-flow/chief.jpeg", tutorial: getArticleRoute({ id: "zhifu" }), code: chiefPromoCode, registration: `https://service.chiefgroup.com.hk/account-open/login?PromoCode=${chiefPromoCode}` },
  fosun: { name: "复星证券", kind: "broker", iconSrc: "/images/capital-flow/fosun.jpeg", tutorial: getArticleRoute({ id: "futu-broker" }), code: "AGVPK3", registration: "https://h5.fotechwealth.com/pages/startAccount.html?channel=030005&aeCode=B2&invitationCode=AGVPK3&langType=zhCn" },
  bbae: { name: "BBAE", kind: "broker", iconSrc: "/images/registration/bbae.jpg", tutorial: getArticleRoute({ id: "BBAE" }), code: "stiibsmu3" },
  bit: { name: "BIT", kind: "broker", iconSrc: "/images/registration/bit.jpeg", tutorial: getArticleRoute({ id: "bit-account-guide" }), code: "WISE666", registration: "https://invest.matrixport.com/newRegister/cn?invite_code=WISE666" },
  binance: { name: "Binance 币安", kind: "exchange", iconSrc: "/images/perks/overview/binance.svg", tutorial: getArticleRoute({ id: "biance-guide" }), code: "WISEBNB1", registration: "https://www.bsmkweb.cc/register?ref=WISEBNB1" },
  bitget: { name: "Bitget", kind: "exchange", iconSrc: "/images/capital-flow/bitget.jpeg", tutorial: getArticleRoute({ id: "bitget-exchange" }), code: "wise5130", registration: "https://partner.bitget.cafe/bg/8ax9wf4r" },
  okx: { name: "OKX 欧易", kind: "exchange", iconSrc: "/images/capital-flow/okx.jpeg", tutorial: getArticleRoute({ id: "okx-guide" }), code: "WISE6666", registration: "https://www.vmutkhamuut.com/join/WISE6666" },
  kraken: { name: "Kraken 海妖", kind: "exchange", iconSrc: "/images/registration/kraken.webp", tutorial: getArticleRoute({ id: "kraken-guide" }), code: "htsqfhfq", registration: "https://proinvite.kraken.com/rrru/4qmk2mx6" },
  gate: { name: "Gate", kind: "exchange", iconSrc: "/images/registration/gate.jpg", tutorial: getArticleRoute({ id: "gate-exchange-guide" }), code: "WISEGGGG" },
} satisfies Record<string, RegistrationChannel>;

export type ChannelId = keyof typeof registrationChannels;
export type RegistrationChannel = {
  name: string;
  kind: "broker" | "exchange";
  iconSrc: string;
  tutorial: string;
  code?: string;
  registration?: string;
};

export function getRegistrationChannel(id: ChannelId): RegistrationChannel {
  return registrationChannels[id];
}

// Exact canonical brand names only: a same-brand wallet/card is a separate product.
export function getRegistrationChannelByBrand(name: string): RegistrationChannel | undefined {
  return Object.values(registrationChannels).find(channel => channel.name === name);
}
