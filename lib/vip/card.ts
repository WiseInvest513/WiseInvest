export const vipCardSources = [
  "daily", "daily-report", "daily-story", "questions", "question-topic",
  "platform", "platform-comparison", "articles", "category", "series", "series-index",
  "point", "point-detail",
] as const;
export type VipCardSource = typeof vipCardSources[number];

export const vipCardCookie = "wise_vip_card";
export const vipCardCookiePath = "/api/account/partner-accounts";
export function isVipCardSource(value: unknown): value is VipCardSource {
  return vipCardSources.some(source => source === value);
}

export const vipCardActions = {
  ACTIVE: "我的会员中心",
  NEEDS_REVIEW: "补充资料",
  PENDING: "查看审核进度",
  REJECTED: "查看申请结果",
} as const;
export type VipCardStatus = keyof typeof vipCardActions | "NEW";

export function getVipCardStatus(tier: string, statuses: string[]): VipCardStatus {
  if (tier === "VIP" || tier === "VIP_PLUS") return "ACTIVE";
  for (const status of ["NEEDS_REVIEW", "PENDING", "REJECTED"] as const) {
    if (statuses.includes(status)) return status;
  }
  return "NEW";
}
