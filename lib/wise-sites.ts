// Shared destinations for the website directory, About page and quick switcher.
export type WiseSite = {
  name: string;
  url?: string;
  desc: string;
  eyebrow: string;
  image: string;
  icon: string;
  accent: string;
  accentText: string;
  accentBorder: string;
  comingSoon?: boolean;
};

export const wiseSites: WiseSite[] = [
  {
    name: "Wise VIP",
    url: "https://vip.wise-invest.org/join",
    desc: "VIP 社群、研究内容与专属工具，符合条件可免费加入",
    eyebrow: "会员中心",
    image: "/images/websites/wise-vip-silver.webp",
    icon: "/images/articles/category-icons/VIP-ivory.webp",
    accent: "#b78a35",
    accentText: "text-amber-700",
    accentBorder: "group-hover:border-amber-400/70",
  },
  {
    name: "WiseTicks",
    url: "https://www.wise-etf.com/",
    desc: "ETF 指数投资",
    eyebrow: "指数配置",
    image: "/images/websites/wise-etf-silver.webp",
    icon: "/images/footer/wiseticks-icon.svg",
    accent: "#0284c7",
    accentText: "text-sky-700",
    accentBorder: "group-hover:border-sky-400/70",
  },
  {
    name: "Wise IPO",
    url: "https://www.wise-ipo.com/",
    desc: "港美 A 股 IPO 信息",
    eyebrow: "新股情报",
    image: "/images/websites/wise-ipo-silver.webp",
    icon: "/images/articles/category-icons/earnings-ivory.webp",
    accent: "#be4b67",
    accentText: "text-rose-700",
    accentBorder: "group-hover:border-rose-400/70",
  },
  {
    name: "Wise Chain",
    url: "https://chain.wise-invest.org/",
    desc: "热门产业链数据",
    eyebrow: "产业链数据",
    image: "/images/websites/wise-chain-silver.webp",
    icon: "/images/articles/category-icons/industry-ivory.webp",
    accent: "#0e7490",
    accentText: "text-cyan-700",
    accentBorder: "group-hover:border-cyan-400/70",
  },
  {
    name: "Wise Crypto",
    url: "https://crypto.wise-invest.org/",
    desc: "BTC / ETH 行情与交易工具",
    eyebrow: "加密市场",
    image: "/images/websites/wise-crypto-silver.webp",
    icon: "/images/articles/category-icons/crypto-ivory.webp",
    accent: "#a97919",
    accentText: "text-amber-700",
    accentBorder: "group-hover:border-amber-400/70",
  },
  {
    name: "Wise Sim",
    url: "https://www.wise-sim.org/",
    desc: "手机卡购买平台",
    eyebrow: "全球通信",
    image: "/images/websites/wise-sim-silver.webp",
    icon: "/images/articles/category-icons/simcard-ivory.webp",
    accent: "#0f766e",
    accentText: "text-teal-700",
    accentBorder: "group-hover:border-teal-400/70",
  },
  {
    name: "Wise Witness",
    url: "https://www.wise-witness.com/",
    desc: "见证开户平台",
    eyebrow: "远程认证",
    image: "/images/websites/wise-witness-silver.webp",
    icon: "/images/articles/category-icons/bank-ivory.webp",
    accent: "#7c5eb0",
    accentText: "text-violet-700",
    accentBorder: "group-hover:border-violet-400/70",
  },
  {
    name: "Wise Hold",
    url: "https://www.wise-hold.com/",
    desc: "长期持有策略",
    eyebrow: "长期复利",
    image: "/images/websites/wise-hold-silver.webp",
    icon: "/images/articles/category-icons/strategy-ivory.webp",
    accent: "#047857",
    accentText: "text-emerald-700",
    accentBorder: "group-hover:border-emerald-400/70",
  },
];
