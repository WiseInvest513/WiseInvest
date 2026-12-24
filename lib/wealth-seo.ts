import type { WealthSection } from "./wealth";

// Keep canonical routes and sitemap entries together. Filters are views of these pages.
export const wealthSections = {
  methods: {
    path: "/wealth",
    title: "财富中心｜交易所活动、券商奖励、空投与积分及 Web3 项目",
    description: "按平台和截止时间查找交易所活动、券商入金奖励、空投与积分、Web3 悬赏和项目资助。对照资格、资金留存期和参与成本，算清奖励能剩多少。",
    keywords: ["财富中心", "空投与积分", "交易所活动", "券商开户奖励", "券商入金返现", "Web3 悬赏", "项目资助"],
    changeFrequency: "daily", priority: 0.8,
  },
  mindset: {
    path: "/wealth/mindset",
    title: "财富思维｜怎么赚钱、看懂复利与实际盈亏",
    description: "从自己的收入来源出发，阅读 Wise 的赚钱思考和实算案例，理解本金、时间、交易费用和风险怎样影响财富积累。",
    keywords: ["财富思维", "赚钱方式", "收入来源", "复利与时间", "交易成本", "实际盈亏"],
    changeFrequency: "weekly", priority: 0.7,
  },
} satisfies Record<WealthSection, {
  path: string; title: string; description: string; keywords: string[];
  changeFrequency: "daily" | "weekly"; priority: number;
}>;
