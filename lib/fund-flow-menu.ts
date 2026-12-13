export const fundMapPath = "/roadmap/fund-flow";

export const fundRoutes = [
  { id: "kraken", label: "汇丰、海妖与加密资产", tab: "海妖出入金" },
  { id: "banks", label: "内地银行 → 港卡 → 日常支付", tab: "港卡与消费" },
  { id: "broker", label: "港卡与 Wise → 美资券商", tab: "美资券商" },
  { id: "hk", label: "众安与 iFAST → 港资券商", tab: "港资券商" },
  { id: "exchange", label: "交易所 → 链上平台 → 账户", tab: "交易所与平台" },
  { id: "wallet", label: "钱包 → Fiat24 → 银行与券商", tab: "钱包与银行" },
] as const;

export type FundRouteId = (typeof fundRoutes)[number]["id"];
export const fundMenu = [...fundRoutes, { id: "checklist", label: "汇款与回程核对", tab: "按用途核对" }] as const;

export function fundSelection(params: Pick<URLSearchParams, "get"> | null) {
  const path = params?.get("path") ?? (params?.get("route") ? "checklist" : null);
  return fundMenu.find(entry => entry.id === path) ?? fundMenu[0];
}

export function fundHref(id: (typeof fundMenu)[number]["id"], leg?: string) {
  const query = new URLSearchParams();
  if (id !== fundMenu[0].id) query.set("path", id);
  if (leg) query.set("leg", leg);
  return fundMapPath + (query.size ? "?" + query : "");
}
