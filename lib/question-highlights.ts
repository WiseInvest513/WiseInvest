import { getArticleRoute } from "./article-routes";
import { getPlatformHref } from "./platforms";
import { platformProfiles } from "./platform-profiles";
import { questionTopics } from "./question-topics";

const tutorial = (id: string) => getArticleRoute({ id });
const explanation = (term: string) => "/questions/" + questionTopics.find(t => t.term === term)!.slug;

// An answer points to the resource that actually resolves the question.
// Category and keyword filters are navigation only, never search landing pages.
export const featuredQuestions = [
  {
    term: "topic-etf", label: "ETF", question: "同样跟踪一个指数，ETF 怎么选？",
    queries: ["ETF 怎么选", "怎么选 ETF", "如何选择 ETF"],
    answer: "先确认跟踪的是同一个指数，再看费用、跟踪表现和买卖价差。比如两只基金都跟踪标普 500，单价低只代表买一份需要的钱少，持有成本还得看费率。",
    href: tutorial("etf-major-products"), link: "对比美股 ETF",
  },
  {
    term: "topic-usstocks", label: "美股交易", question: "美股订单已提交，怎么知道成交了多少？",
    answer: "在券商的成交记录里查数量和成交价。比如限价买入 2 股，记录显示只成交了 1 股，就先看剩下 1 股还在挂单、已经撤销，还是已过期，再决定是否重新下单。",
    href: tutorial("us-stock-first-order"), link: "查看下单和成交示例",
  },
  {
    term: "topic-binance", label: "币安 Binance", question: platformProfiles.binance.question,
    answer: platformProfiles.binance.answer,
    href: getPlatformHref("binance"), link: "了解币安账户和钱包",
  },
  {
    term: "topic-crs", label: "CRS", question: "有境外账户，CRS 跟我有什么关系？",
    answer: "银行会根据你的税务居民身份和账户所在地，判断哪些资料需要申报。收到香港银行的自我证明表时，先核对现住址、税务居民地区和对应的税务编号。",
    href: explanation("topic-crs"), link: "核对 CRS 自我证明表",
  },
  {
    term: "concept-c2c", label: "C2C / P2P", question: "C2C 买币已经扣款，为什么还没收到币？",
    answer: "银行扣款和平台放币是两个步骤。先查订单是否还在等待卖家确认。若订单已经完成，再查收币账户的资产流水。钱已付出却迟迟没放币，保留凭证并从原订单申请协助。",
    href: explanation("concept-c2c"), link: "看懂 C2C 和 P2P 的订单状态",
  },
  {
    term: "topic-chatgpt", label: "ChatGPT", question: "订阅 ChatGPT 时，账单地址怎么填？",
    queries: ["ChatGPT 账单地址", "ChatGPT 账单地址怎么填"],
    answer: "按发卡行给这张卡登记的账单地址填写。先在卡片资料或账单里找到 Billing address，再逐项核对国家或地区、街道、城市和邮编。查不到时，向发卡行确认。",
    href: tutorial("chatgpt-how-to-subscribe"), link: "对照 ChatGPT 账单地址字段",
  },
  {
    term: "topic-bit", label: "BIT 美股账户", question: "BIT 美股有哪些风险？",
    answer: "除了股价波动，还要看综合账户下谁负责清算和托管、你的持仓如何记录。用稳定币入金时，兑换价差、网络费和交易费用也会影响总成本。",
    href: tutorial("bit-comparison"), link: "对比 BIT 与传统券商的账户安排",
  },
] as const;
