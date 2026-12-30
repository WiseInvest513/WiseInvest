import { getArticleRoute } from "./article-routes";

const article = (id: string) => getArticleRoute({ id });
const shortcuts = [
  {
    id: "premium", question: "纳指 ETF 溢价率是多少？", domain: "etf",
    href: "https://www.wise-etf.com/etf?sort=premium&direction=desc", action: "查纳指溢价率",
    answer: "打开行情表，按同一个指数比较各只 ETF 的折溢价。先看价格和净值的日期，跨日数据只能作参考。",
    aliases: ["纳指ETF溢价率", "纳斯达克ETF溢价率", "纳指100溢价率", "ETF溢价查询", "纳指溢价", "ETF溢价率"],
  },
  {
    id: "limits", question: "哪些 QDII 基金恢复申购？", domain: "etf",
    href: "https://www.wise-etf.com/today/qdii-limits?history=changes&change=resume", action: "查申购额度变化",
    answer: "在额度变化记录里找从暂停转为开放或限购的基金，再按基金代码核对份额和生效日期。恢复申购后，每天能买的金额仍可能有限。",
    aliases: ["QDII恢复申购", "QDII限额变化", "QDII基金限购", "哪些基金恢复申购", "纳指限额", "场外基金额度"],
  },
  {
    id: "earnings", question: "美股什么时候公布财报？", domain: "us-stocks",
    href: "https://www.wise-etf.com/stocks/earnings", action: "看美股财报日历",
    answer: "按股票代码找披露日期，再看是美股盘前还是盘后。日历里的预计日期可能调整，临近披露时可以到公司投资者关系页面核对。",
    aliases: ["美股财报", "美股公司财报", "美股财报日历", "财报日历", "美股财报时间"],
  },
  {
    id: "brokers", question: "哪家美股券商手续费低？", domain: "us-stocks",
    href: article("us-stock-platform-comparison") + "#h-6", action: "对比券商费率",
    answer: "把同一笔订单放到不同券商比较，算上每笔最低佣金和平台费。教程用一笔 500 美元的订单演示怎么算。",
    aliases: ["美股券商手续费", "美股券商对比", "美股佣金比较", "美股券商费率", "美股交易手续费"],
  },
  {
    id: "binance", question: "币安老账户怎么补绑？", domain: "crypto",
    href: article("binance-referral"), action: "老账户补绑教程",
    answer: "在原账户先查邀请关系，确认是否已经绑定，再按注册时间和近期使用记录查对应的补绑入口。",
    aliases: ["币安补绑", "币安补填邀请码", "币安老用户补绑", "币安忘填邀请码", "binance补绑"],
  },
  {
    id: "chatgpt", question: "ChatGPT 怎么订阅？", domain: "ai",
    href: article("chatgpt-how-to-subscribe"), action: "查看订阅与支付教程",
    answer: "登录要升级的账户，核对订阅方案、结账金额和续费周期。填写账单地址时，对照发卡行登记的资料。",
    aliases: ["ChatGPT订阅", "ChatGPT支付", "ChatGPT付款", "ChatGPT Plus订阅", "ChatGPT怎么付费"],
  },
] as const;

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "");
}

export function questionShortcuts(query: string, domain?: string) {
  const q = normalize(query);
  const has = (pattern: RegExp) => pattern.test(q);
  // Never send a user's free-text query across sites. Route only these public instrument keys.
  const code = q.match(/(?<!\d)(513300|513500)(?!\d)/)?.[1];
  const symbol = code || (!q || has(/纳指|纳斯达克/) ? "纳指100" : has(/标普|sp500/) ? "标普500" : "");
  const label = code || (symbol === "纳指100" ? "纳指" : symbol === "标普500" ? "标普" : "");
  const intent = {
    premium: has(/纳指|纳斯达克|etf|标普|sp500|513300|513500/) && has(/溢价/),
    limits: has(/qdii|基金|纳指|标普/) && has(/恢复申购|额度变化|限额|限购|开放申购/),
    earnings: has(/美股|美国公司/) && has(/财报|业绩日历/),
    brokers: has(/美股|美资券商/) && has(/券商|交易/) && has(/费用|手续费|佣金|费率|对比/),
    binance: has(/币安|binance/) && has(/补绑|补填|漏填|忘记填|重绑|补邀请码/),
    chatgpt: has(/chatgpt/) && has(/订阅|支付|付款|付费|升级plus/),
  };
  return shortcuts.filter(item => (!domain || domain === item.domain) &&
    (!query || [item.question, ...item.aliases].some(a => q === normalize(a)) || intent[item.id])).map(item => {
      if (item.id !== "premium") return item;
      const url = new URL(item.href);
      if (symbol) url.searchParams.set("q", symbol);
      return { ...item, action: label === "纳指" ? item.action : "查看 ETF 溢价率", question: label ? `${label} ETF 溢价率是多少？` : "ETF 溢价率是多少？", href: url.href };
    });
}
