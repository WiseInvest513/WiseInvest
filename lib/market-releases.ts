import { marketStories } from "@/lib/market-notes";
import { historyTopic, type HistoryTopic } from "@/lib/market-topic";

// Dates follow the Beijing day of the corresponding entry in calendar-events.json.
export interface MarketRelease {
  date: string;
  href?: string;
  topic: HistoryTopic;
  title: string;
  summary: string;
  detail: string;
  source: string;
  url: string;
  // Overall index, month-on-month (%), for the reference month, not the publication date.
  monthly?: { period: string; change: number };
}

export const archivedReleases: MarketRelease[] = [
  {
    date: "2026-12-10",
    topic: "CPI",
    monthly: { period: "2026-11", change: -0.1 },
    title: "美国 11 月 CPI 环比下降 0.1%",
    summary: "汽油价格环比下跌 8.6%，是整体物价回落的主要原因。剔除食品与能源后，核心 CPI 仍环比上涨 0.2%。",
    detail: "把时间拉长到一年，整体 CPI 同比上涨 3.7%，核心 CPI 上涨 2.9%。同月住房价格环比上涨 0.4%，与汽油价格走向相反。",
    source: "美国劳工统计局",
    url: "https://www.bls.gov/news.release/archives/cpi_12102026.htm",
  },
  {
    date: "2026-12-10",
    topic: "美联储",
    title: "美联储加息 25 个基点",
    summary: "联邦基金利率目标区间上调至 4.00%–4.25%。美联储在声明中指出，通胀仍处于高位。",
    detail: "按北京时间，议息声明在凌晨公布，11 月 CPI 在当晚公布。解读这次决议时要留意先后顺序，晚间的数据在决议发布时尚未公开。",
    source: "美联储议息声明",
    url: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
  },
  {
    date: "2026-11-25",
    topic: "PCE",
    monthly: { period: "2026-10", change: 0.3 },
    title: "美国 10 月核心 PCE 同比上涨 3.3%",
    summary: "整体 PCE 物价指数同比上涨 3.8%。按月看，整体和核心指数均上涨 0.3%。",
    detail: "同期名义消费支出增长 0.3%，扣除价格变化后的实际消费支出略有下降，降幅不到 0.1%。比较这两个数字，可以看出价格变化对消费金额的影响。",
    source: "美国经济分析局",
    url: "https://www.bea.gov/news/2026/personal-income-and-outlays-october-2026",
  },
  {
    date: "2026-11-18",
    topic: "美股财报",
    title: "英伟达 2027 财年第三季度营收同比增长 103%",
    summary: "当季营收 1,158 亿美元，其中数据中心收入 1,076 亿美元，同比增长 110%。",
    detail: "按公司披露的数字计算，数据中心贡献了约 93% 的营收。把这一占比与该业务的环比增速 21% 放在一起，能看清这一季的增长主要来自哪里。",
    source: "英伟达财报",
    url: "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027",
  },
  {
    date: "2026-11-13",
    topic: "PPI",
    monthly: { period: "2026-10", change: 0.3 },
    title: "美国 10 月最终需求 PPI 环比上涨 0.3%",
    summary: "最终需求商品价格环比上涨 0.5%，服务价格上涨 0.2%。整体指数同比上涨 6.5%。",
    detail: "9 月最终需求 PPI 环比涨幅为 1.4%。10 月涨幅收窄，但剔除食品、能源和贸易服务后的指数仍环比上涨 0.5%，与 9 月持平。",
    source: "美国劳工统计局",
    url: "https://www.bls.gov/news.release/archives/ppi_11132026.htm",
  },
];

// The history widgets only consume confirmed results, never previews or prices.
export const marketReleases: MarketRelease[] = [
  ...marketStories.flatMap(({ event, entries, href }) => entries.filter(n => n.stage === "result").map(note => ({
    date: event.date, href, topic: historyTopic(event), title: note.title, summary: note.summary,
    detail: note.sections[0].paragraphs[0], monthly: note.monthly, source: note.sources[0].name, url: note.sources[0].url,
  }))),
  ...archivedReleases,
].sort((a, b) => b.date.localeCompare(a.date));
