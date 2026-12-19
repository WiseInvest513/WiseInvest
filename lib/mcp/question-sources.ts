import type { questionTopics } from "../question-topics";

type Topic = (typeof questionTopics)[number];
type Prompt = Topic["questions"][number][0];
type Reference = Topic["sources"][number][0];

// Name the supporting documents, not their positions. The topic remains the only URL catalog.
const references: Record<Prompt, readonly Reference[]> = {
  "香港银行开户，为什么要填税务居民身份？": ["香港税务局 · 自我证明说明", "香港税务局 · 个人自我证明样表（PDF）"],
  "有几个税务居民地区，税号怎么填？": ["香港税务局 · 个人自我证明样表（PDF）"],
  "没有税务编号，可以直接留空吗？": ["香港税务局 · 个人自我证明样表（PDF）"],
  "搬家后要在多久内更新？": ["香港税务局 · 个人自我证明样表（PDF）"],
  "账户信息是怎样交换的？": ["香港税务局 · 自动交换财务账户资料"],
  "会交换每一笔转账流水吗？": ["香港税务局 · 自动交换财务账户资料"],
  "账户资料被交换，意味着要补税吗？": ["香港税务局 · 自动交换财务账户资料"],
  "美国券商给我的 Form CRS 也是这份准则吗？": ["美国 SEC · Form CRS", "香港税务局 · 自动交换财务账户资料"],
  "平台有托管，C2C 买币就一定安全吗？": ["欧易 · C2C 交易常见问题", "欧易 · C2C 交易规则"],
  "C2C 和现货订单看哪条记录？": ["欧易 · C2C 交易常见问题"],
  "买家已付款，卖家还没放币怎么办？": ["欧易 · C2C 交易规则", "欧易 · C2C 交易常见问题"],
  "卖家收到转账截图，能确认到账吗？": ["欧易 · C2C 交易规则", "欧易 · C2C 交易常见问题"],
  "订单显示完成，为什么还不能下现货单？": ["欧易 · C2C 交易常见问题"],
  "两种核心 PPI 在哪里查？": ["美国劳工统计局 · PPI 表 1 与分类代码"],
  "最终需求和中间需求有什么区别？": ["美国劳工统计局 · PPI 的统计范围"],
  "PPI 上涨，CPI 也会跟着涨吗？": ["美国劳工统计局 · PPI 的统计范围"],
  "CPI 环比上涨，同比涨幅为什么还能回落？": ["美国劳工统计局 · CPI 的消费篮子和权重", "美国劳工统计局 · CPI 月报与分项"],
  "核心 CPI 剔除了什么？": ["美国劳工统计局 · CPI 月报与分项"],
  "美国房价涨了，CPI 的住房项会涨一样多吗？": ["美国劳工统计局 · 租金和业主等价租金"],
  "PCE 价格指数和 CPI 为什么不一样？": ["美国经济分析局 · PCE 与 CPI 的差异"],
  "核心 PCE 和整体 PCE 怎么看？": ["美国经济分析局 · 核心 PCE 价格指数", "美国经济分析局 · 个人消费支出"],
  "美联储的 2% 通胀目标看哪个指标？": ["美联储 · 长期通胀目标"],
  "怎样看出零售增长是不是主要靠汽车或加油站？": ["美国人口普查局 · 零售及餐饮销售月报（PDF）"],
  "为什么这次公布的上月零售额和上次不同？": ["美国人口普查局 · 抽样与修订方法"],
  "零售销售走弱，能说明美国人整体消费减少吗？": ["美国人口普查局 · 零售及餐饮销售月报（PDF）", "美国经济分析局 · 商品与服务消费"],
  "怎样从现金流量表复算现金余额的变化？": ["微软 · 2026 财年第一季度现金流量表"],
  "自由现金流是负数，说明公司在亏损吗？": ["美国证监会 · 自由现金流的口径（问题 102.07）"],
  "自由现金流怎么算，算出来的钱都能拿来分红吗？": ["美国证监会 · 自由现金流的口径（问题 102.07）"],
  "现金资本开支在财报的哪一行？": ["微软 · 2026 财年第一季度现金流量表"],
  "为什么电话会说的资本开支比现金流量表里的高？": ["微软 · 同季财报电话会中的融资租赁与付款时间", "微软 · 2026 财年第一季度现金流量表"],
  "算自由现金流时，资本开支和折旧都要扣吗？": ["美国证监会 · 财务报表与折旧入门", "微软 · 2026 财年第一季度现金流量表"],
};

export function questionEvidence(topic: Topic, matched?: { question: string; answer: string }) {
  const pair = topic.questions.find(([q, a]) => q === matched?.question && a === matched.answer);
  if (!pair) return;
  const [title, answer] = pair;
  const sources = references[title].flatMap(label => {
    const source = topic.sources.find(([name]) => name === label);
    return source ? [{ title: source[0], url: source[1] }] : [];
  });
  // Link to the existing section even when the client strips text directives.
  // Never put user input into a fragment. Use the published answer only.
  const sentence = answer.match(/^[^。]+。/)?.[0] ?? answer;
  const text = encodeURIComponent(sentence).replace(/-/g, "%2D");
  return { title, answer, href: "/questions/" + topic.slug + "#faq:~:text=" + text, sources };
}
