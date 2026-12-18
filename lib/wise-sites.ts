import { articleCategoryIcons as icons, articleLibraryIcons } from "./article-icons";
import { getTicksHref } from "./home-journeys";

// Shared by the directory and contextual links. Keep the service and the calendar distinct.
export const wiseDestinations = {
  ipo: { name: "IPO 新股日历", url: getTicksHref("/ipo"), icon: icons.earnings, desc: "美股、港股与 A 股发行日程" },
  holdings: { name: "机构与名人持仓", url: getTicksHref("/hold"), icon: icons.strategy, desc: "查披露与季度持仓变化" },
  industry: { name: "美股产业链", url: getTicksHref("/stocks?view=sectors"), icon: icons.industry, desc: "从产业环节找到相关公司" },
  crypto: { name: "加密市场", url: getTicksHref("/crypto?view=market"), icon: icons.crypto, desc: "查看行情、市场强弱与清算数据" },
  funds: { name: "ETF 与基金", url: getTicksHref("/indices"), icon: icons.index, desc: "查申购额度与场内溢价" },
  research: { name: "投资研究与教程", url: "/articles", icon: articleLibraryIcons.all, desc: "读公司研究、投资入门与实操指南" },
  anthology: { name: "大师智慧库", url: "/anthology", icon: articleLibraryIcons.series, desc: "按作者读股东信、演讲与访谈" },
  witness: { name: "见证开户", url: "/witness", icon: icons.bank, desc: "查内地网点与申请条件" },
  subscription: { name: "集合打新", url: "/ipo", icon: icons.domestic, desc: "了解参与流程、资格和风险" },
  banks: { name: "银行开户", url: "/perk/bank", icon: icons.transfers, desc: "比较银行账户与办理方式" },
} as const;

export const wiseSites = [
  {
    name: "WiseTicks", url: getTicksHref("/"), icon: "/images/footer/wiseticks-icon.svg",
    desc: "市场数据与投资工具",
    links: [wiseDestinations.ipo, wiseDestinations.holdings, wiseDestinations.industry, wiseDestinations.crypto, wiseDestinations.funds],
  },
  {
    name: "Wise Invest", url: "/", icon: "/images/brand/wise-orbit-icon-512.png",
    desc: "研究文章与开户服务",
    links: [wiseDestinations.research, wiseDestinations.anthology, wiseDestinations.witness, wiseDestinations.subscription, wiseDestinations.banks],
  },
  {
    name: "Wise VIP", url: "https://vip.wise-invest.org/join", icon: icons.VIP,
    desc: "会员权益、研究与社群讨论", links: [],
  },
  {
    name: "Wise SIM", url: "https://www.wise-sim.org/", icon: icons.simcard,
    desc: "海外手机卡选购与订单查询", links: [],
  },
] as const;

export type WiseSite = (typeof wiseSites)[number];
