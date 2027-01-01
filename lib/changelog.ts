import { getArticleRoute } from "./article-routes";
import { getTicksHref } from "./home-journeys";

export const CHANGELOG_PATH = "/changelog";

// Through 536ad068. First-parent, non-merge commits since 2026-01-01 in Beijing time.
export const changelogCommitSnapshot = { count: 427, through: "2027-01-02" };

export const changelogLabels = {
  site: "主站改版",
  learning: "学习与工具",
  account: "账户与会员",
  launch: "首次上线",
};

export type ChangelogKind = keyof typeof changelogLabels;

export const changelogTypes = {
  release: "版本迭代",
  feature: "功能新增",
  improvement: "功能优化",
  polish: "细节优化",
  fix: "问题修复",
  removal: "功能移除",
};

export type ChangelogType = keyof typeof changelogTypes;

export const changelogTracks = {
  main: "主线版本",
  maintenance: "日常维护",
};

export type ChangelogTrack = keyof typeof changelogTracks;

type ChangelogEntry = {
  slug: string;
  date: string;
  kind: ChangelogKind;
  title: string;
  navigationTitle: string;
  version: string;
  track: ChangelogTrack;
  // Opt in at publication only. Maintenance, backfills and this rollout stay silent.
  notice?: { important: true; site: "invest" | "ticks"; publishedAt: string };
  summary: string;
  changes: { type: ChangelogType; title: string; description: string; link?: { href: string; label: string } }[];
};

export function getChangelogPath(slug: string) {
  return `${CHANGELOG_PATH}/${slug}`;
}

export function formatChangelogDate(date: string, includeYear = true) {
  const [year, month, day] = date.split("-");
  return `${includeYear ? `${year} 年 ` : ""}${Number(month)} 月${day ? ` ${Number(day)} 日` : ""}`;
}

// The January launch is v1.0.0. The other display versions organize the public changelog.
// Increment the minor number for a selected milestone and the patch number for a maintenance release.
// A fourth component inserts a historical maintenance patch between published versions without renumbering them.
// Keep records in reverse date order. Dates and commits describe the work, not deployment timestamps.
export const changelogEntries: readonly ChangelogEntry[] = [
  {
    slug: "2027-01-02-mcp-learning",
    date: "2027-01-02",
    kind: "learning",
    title: "在 AI 里查两站课程和教程，接着读下一节",
    navigationTitle: "MCP 两站学习目录",
    version: "1.18.0",
    track: "main",
    summary: "接入 Wise Invest MCP 后，可以让 AI 按主题找 WiseTicks 课程和主站教程，再从检索结果读到具体章节。",
    changes: [
      { type: "feature", title: "从目录选课", description: "想学美股、ETF、期权或加密资产时，可以先让 AI 列出课程，再从第一课往下读。相关主站教程会带上原文入口。", link: { href: "/mcp#setup", label: "查看接入方法" } },
      { type: "improvement", title: "从问题找到原文", description: "问美股入门时，可以先读股票基础。问券商入金时，可以找到收款要求和资金用途的核对章节。资料不足时，可补充主题再查。", link: { href: "/mcp#tools", label: "到官网试问" } },
    ],
  },
  {
    slug: "2027-01-01-guides",
    date: "2027-01-01",
    kind: "learning",
    title: "海妖钱包查账、纳指定投、美股第一单与历史财报",
    navigationTitle: "教程与查询入口",
    version: "1.17.2",
    track: "maintenance",
    summary: "纳指购买教程用基金公告解释不同渠道的限额，美股入门补上第一单操作入口。海妖评测增加查账示例，卡和银行页面合并重复入口，财报教程可查看其他季度。",
    changes: [
      { type: "improvement", title: "核对钱包余额", description: "用 100 USDC 说明连接账户后如何查转出记录、交易编号和收款地址。", link: { href: getArticleRoute({ id: "kraken-review" }) + "#h-1", label: "查看查账步骤" } },
      { type: "improvement", title: "算清纳指定投能买多少", description: "对照大成基金的历史公告，解释直销和代销的限额差别，算出定投扣款后当天还能买多少。教程可直达纳指 100 额度查询和基金费率对比。", link: { href: getArticleRoute({ id: "qqq-buying-walkthrough" }) + "#h-2", label: "查看限额算例" } },
      { type: "improvement", title: "开户后如何下第一单", description: "在美股入门的券商选择章节加入第一单教程，跟着限价单示例核对报价、订单状态和成交结果。", link: { href: getArticleRoute({ id: "us-stock-platform-comparison" }) + "#h-12", label: "查看第一单入口" } },
      { type: "fix", title: "合并同一开卡教程的入口", description: "卡片上指向同一篇教程的两个按钮合并为一个，独立的开卡入口继续保留。", link: { href: "/card", label: "查看 U 卡" } },
      { type: "fix", title: "核对银行开户入口", description: "合并重复的开户指引，修正工银亚洲的见证开户链接。", link: { href: "/perk/bank#product-icbc-asia", label: "查看工银亚洲" } },
      { type: "improvement", title: "对照历史财报", description: "从财报教程查看美光与微软其他季度的实际每股收益和市场预期。", link: { href: getArticleRoute({ id: "earnings-expectations-guide" }), label: "查看财报教程" } },
    ],
  },
  {
    slug: "2027-01-01-wiseticks",
    date: "2027-01-01",
    kind: "learning",
    title: "WiseTicks · 场外基金行情校验与申购额度查询",
    navigationTitle: "基金行情与申购额度",
    version: "1.17.1",
    track: "maintenance",
    summary: "修复多只场外基金显示相同行情的问题。纳指和标普基金可直接查代销额度，按份额核对日期、历史记录和公告。财报日历支持按美光简称查询。",
    changes: [
      { type: "improvement", title: "按份额查代销额度", description: "纳指和标普基金列表可直接打开对应指数的额度表。金额旁显示记录日期，历史数据可单独筛选。其他份额缺少独立记录时，可按代码查公告。", link: { href: getTicksHref("/today/qdii-limits?index=nasdaq"), label: "查纳指申购额度" } },
      { type: "fix", title: "逐只核对基金行情", description: "修复不同代码误用同一只基金数据的问题。申购额度和跟踪误差单独核对，保留有效记录。", link: { href: getTicksHref("/nasdaq"), label: "查看纳指基金" } },
      { type: "improvement", title: "核对近一年收益", description: "优先采用对应份额同日公布的收益。分红影响累计净值时，缺少公布值就不按累计净值之比推算。同步更新发布检查依赖。", link: { href: getTicksHref("/changelog#2027-01-01"), label: "查看 WiseTicks 更新日志" } },
      { type: "improvement", title: "按简称查财报", description: "在财报日历输入“美光”，当月没有排期也可以打开 MU 的历史财报。", link: { href: getTicksHref("/stocks/earnings"), label: "打开财报日历" } },
    ],
  },
  {
    slug: "2026-12-29-guides-and-market-history",
    date: "2026-12-29",
    kind: "learning",
    title: "从教程查申购额度、看历史回撤，对照经济数据",
    navigationTitle: "教程与市场数据",
    version: "1.17.0",
    track: "main",
    summary: "六篇教程补充了章节直达、费用试算和操作指引。市场日报可以核对经济数据，WiseTicks 可以比较多只 ETF 的折溢价，查看基金最近 30 天的代销记录。",
    changes: [
      { type: "improvement", title: "按问题读纳指和标普蓝皮书", description: "从导读直接跳到指数重叠、持有时间、历史回撤、定投和份额选择等章节。", link: { href: getArticleRoute({ id: "nasdaq-sp500-bluebook-guide" }), label: "按问题找章节" } },
      { type: "feature", title: "按已有账户查购买渠道", description: "选择账户后查看对应路径，填入预算和单次固定费用，算出费用占比。场内和场外入口分别连接 WiseTicks 溢价与额度查询。", link: { href: getArticleRoute({ id: "nasdaq-investment-guide" }), label: "选择购买渠道" } },
      { type: "feature", title: "一次回撤要等多久才能回本", description: "切换纳指 100 和标普 500 的历史阶段，查看美元总收益指数从前高到首次回本的变化。金额示例按前高一次投入计算。", link: { href: getArticleRoute({ id: "etf-historical-drawdowns" }) + "#h-3", label: "查看历史回撤" } },
      { type: "improvement", title: "BIT 钱包到账后怎么查购买力", description: "核对证券账户划转步骤，用碎股订单示例比较小额定投成本。", link: { href: getArticleRoute({ id: "bit-comparison" }) + "#h-11", label: "核对划转与费用" } },
      { type: "improvement", title: "Claude 续订遇到问题时去哪里查", description: "按订阅渠道核对账单、付款方式和取消续订的入口。", link: { href: getArticleRoute({ id: "claude-how-to-subscribe" }) + "#h-13", label: "查看订阅步骤" } },
      { type: "improvement", title: "Kraken 开户后找到下一步", description: "根据审核、准备入金或已到账的状态，定位到验证、入金、交易或提现步骤。", link: { href: getArticleRoute({ id: "kraken-guide" }) + "#h-4", label: "查看操作步骤" } },
      { type: "fix", title: "回看往期周历时显示所选周的日程", description: "首屏与所选周保持一致，从当日事件进入对应日报。", link: { href: "/market-calendar/2026-12-21", label: "查看 12 月 21 日当周" } },
      { type: "feature", title: "核对 PCE 和 GDP 公布结果", description: "对照整体与核心 PCE 的同比、环比和历史趋势。GDP 标明估计轮次，市场预期只采用公布前可核实的记录。", link: { href: "/daily/us-pce-gdp-2026-12-23", label: "阅读 12 月 23 日日报" } },
      { type: "feature", title: "WiseTicks 宏观指标按期查历史", description: "从指标页切换时间范围，展开分期数据，核对来源和公布时间。", link: { href: getTicksHref("/stocks/macro/pce"), label: "查看 PCE 历史" } },
      { type: "feature", title: "WiseTicks 多只 ETF 并排比较", description: "在折溢价排行中选取产品，比较收盘价、净值与历史折溢价。不同日期的参考值分开标注。", link: { href: getTicksHref("/etf?sort=premium&direction=desc"), label: "选择 ETF 对比" } },
      { type: "feature", title: "WiseTicks 申购记录与公告对照", description: "在基金详情的“申购与交易”中查看最近 30 天的代销记录，区分限额、暂停和缺档。代销观察到恢复的日期与公告生效日分开核对。", link: { href: getTicksHref("/fund/017730"), label: "查看基金申购历史" } },
      { type: "improvement", title: "区分查看教程和实际使用工具", description: "章节直达、费用试算、图表操作和工具入口按操作类型汇总。统计不记录输入的金额，点击不表示已开户、申购或付款。", link: { href: getTicksHref("/changelog#2026-12-29"), label: "查看 WiseTicks 更新历史" } },
    ],
  },
  {
    slug: "2026-12-29-version-inbox",
    date: "2026-12-29",
    kind: "account",
    title: "两站的重要版本提醒统一放进 Wise ID 站内信",
    navigationTitle: "双站重要版本提醒",
    version: "1.16.1",
    track: "maintenance",
    summary: "从下一次重要版本发布开始，所有 Wise ID 账号都能在站内信查看提醒，无需关注特定主题。普通维护继续记在更新历史，本次及更早的版本不补发。",
    changes: [
      { type: "feature", title: "两个网站共用一个收件箱", description: "登录后从个人中心打开站内信，查看 Wise Invest 和 WiseTicks 最近 30 天的重要版本。点开消息可以阅读对应版本的更新说明。", link: { href: "/account?panel=inbox", label: "打开站内信" } },
      { type: "improvement", title: "沿用已有的静音和已读设置", description: "如果已关闭未读提醒，站内信仍保留消息，但不显示未读数量。可以逐条阅读或选择“全部已读”。" },
      { type: "improvement", title: "日常维护按日期回查", description: "更新历史补充了 WiseTicks 的行情、财报、基金和新股工具变化。普通维护和补登的历史版本不会触发站内提醒。", link: { href: "/changelog/2026-12-29-wiseticks", label: "查看 WiseTicks 工具更新" } },
    ],
  },
  {
    slug: "2026-12-29-questions-and-perks",
    date: "2026-12-29",
    kind: "learning",
    title: "从问答直达查询工具和教程，福利入口更清楚",
    navigationTitle: "问答直达与福利入口",
    version: "1.16.0",
    track: "main",
    summary: "在问答中心查纳指 ETF 溢价率、QDII 恢复申购或美股财报日期，可以从简答直接打开对应工具。交易所福利页也分清了教程和注册入口。",
    changes: [
      { type: "feature", title: "查数据，直接从答案打开工具", description: "搜“纳指 ETF 溢价率是多少？”后，点开答案里的链接就能看纳指 100 相关产品。搜“哪些 QDII 基金恢复申购？”可以查额度变化，搜美股财报时间可以打开财报日历。", link: { href: "/questions", label: "打开问答中心" } },
      { type: "improvement", title: "找教程，直接读到需要的步骤", description: "想比较美股券商手续费，可以从问答跳到文章里的九家券商对比表。币安老账户补绑和 ChatGPT 订阅也有对应教程。", link: { href: getArticleRoute({ id: "us-stock-platform-comparison" }) + "#h-6", label: "查看券商费率对比" } },
      { type: "fix", title: "Gate 看教程，WEEX 去注册", description: "交易所卡片和对比表去掉了指向同一地址的重复按钮。Gate 保留站内注册教程，WEEX 保留前往注册页的入口。", link: { href: "/perk/crypto", label: "查看交易所福利" } },
      { type: "improvement", title: "了解哪些答案和教程能帮读者继续操作", description: "问答中心区分搜索有无结果，福利页分别统计查看教程、复制成功和点击注册链接。文章按天匿名汇总阅读及后续操作，同一次阅读里反复点同类入口只计一次。点击注册链接不代表注册或开户成功。" },
    ],
  },
  {
    slug: "2026-12-29-wiseticks",
    date: "2026-12-29",
    kind: "learning",
    title: "WiseTicks · ETF 折溢价可以查同组、估价差、看历史",
    navigationTitle: "WiseTicks · ETF 折溢价对照",
    version: "1.15.7",
    track: "maintenance",
    summary: "在场内 ETF 详情首屏看折溢价和参考日期，再比较同指数产品，或查看过去的收盘记录。",
    changes: [
      { type: "improvement", title: "先核对价格和参考值的日期", description: "电脑端详情页在首屏展示已有折溢价。价格与参考值来自不同日期时，会标明跨日参考。", link: { href: getTicksHref("/etf/513300"), label: "查看 513300" } },
      { type: "feature", title: "同一笔预算能差多少", description: "在同指数、同日期、同口径的产品中查看组内差距。以总支出 1 万元估算折价或溢价金额，未计手续费。", link: { href: getTicksHref("/etf?sort=premium&direction=desc"), label: "查看折溢价排行" } },
      { type: "feature", title: "把今天的数字放回历史里看", description: "打开“表现与历史”，用同日收盘价和净值查看近 30、90 个交易日的有效样本。样本不足时不计算均值和分位。", link: { href: getTicksHref("/etf/159941"), label: "查看 ETF 详情" } },
      { type: "improvement", title: "区分打开页面和主动查询", description: "从 Wise Invest 的教程或问答进入工具后，页面到达、有效查询、对比和查看历史分别统计。来源只使用预设分类，不带原站搜索词。" },
      { type: "improvement", title: "按月份和日期回看更新", description: "电脑端按月浏览时间线，选中日期查看当期更新。手机上可直接切换日期，以前保存的日期链接仍然有效。", link: { href: getTicksHref("/changelog#2026-12-29"), label: "查看 WiseTicks 更新历史" } },
    ],
  },
  {
    slug: "2026-12-28-mcp-market-briefing",
    date: "2026-12-28",
    kind: "learning",
    title: "用 MCP 联查财经日程、快讯和市场手记",
    navigationTitle: "MCP 市场联查",
    version: "1.15.6",
    track: "maintenance",
    summary: "在接入 Wise Invest MCP 的 AI 客户端里，可以按日期把财经日程、相关快讯和市场手记放在一起查。",
    changes: [
      { type: "feature", title: "按日期核对市场消息", description: "例如问“今天有哪些重要经济数据？有没有相关快讯和手记？”可以对照事件时间、消息发布时间和原文，分清哪些数据已经公布。", link: { href: "/mcp#setup", label: "查看 MCP 接入教程" } },
    ],
  },
  {
    slug: "2026-12-28-wiseticks",
    date: "2026-12-28",
    kind: "learning",
    title: "WiseTicks · 逐只核对代销额度，区分财报数据来源",
    navigationTitle: "WiseTicks · 额度与财报来源",
    version: "1.15.5.2",
    track: "maintenance",
    summary: "一批额度记录里有新有旧时，按基金代码逐只核对。财报日历保留不同来源各自的采集时间。",
    changes: [
      { type: "fix", title: "部分基金没有新记录时保留可核对的值", description: "保留已更新的基金额度。部分或整组数据过期时，按代码逐只比对同一代销渠道的存档，历史金额保留原日期。", link: { href: getTicksHref("/today/qdii-limits"), label: "查询代销额度" } },
      { type: "improvement", title: "财报备用记录保留原始时间", description: "核对备用记录的来源和日期，优先使用有效的主来源。使用备用记录时，仍按实际取得数据的时间判断新旧。", link: { href: getTicksHref("/stocks/earnings"), label: "查看财报日历" } },
    ],
  },
  {
    slug: "2026-12-27-wiseticks",
    date: "2026-12-27",
    kind: "learning",
    title: "WiseTicks · 财报日历区分暂无安排和数据待更新",
    navigationTitle: "WiseTicks · 财报缺项提示",
    version: "1.15.5.1",
    track: "maintenance",
    summary: "财报日程按日期保留有效记录，申购额度总览也更严格地区分不同渠道和工作日。",
    changes: [
      { type: "fix", title: "分清哪一天还在等数据", description: "日历分别提示未取得、待更新或使用存档的日期。保留各日已有的有效记录，预计公布时间和实际业绩分开核对。", link: { href: getTicksHref("/stocks/earnings"), label: "查看财报日程" } },
      { type: "fix", title: "回看额度时核对渠道和工作日", description: "仅当同渠道的前一工作日存档完整、时间较新时，才用它补充额度总览。", link: { href: getTicksHref("/today/qdii-limits"), label: "查看额度总览" } },
    ],
  },
  {
    slug: "2026-12-27-broker-table",
    date: "2026-12-27",
    kind: "learning",
    title: "美股券商对比表完整显示费率和入口",
    navigationTitle: "券商表格显示",
    version: "1.15.5",
    track: "maintenance",
    summary: "修正券商对比表中较长的费用说明和链接文字显示不全的问题。",
    changes: [
      { type: "fix", title: "看清每家券商的费用和教程入口", description: "在第五节横向查看表格时，可以完整阅读费率、最低收费和各家券商的教程及福利链接。", link: { href: getArticleRoute({ id: "us-stock-platform-comparison" }) + "#h-6", label: "查看第五节对比表" } },
    ],
  },
  {
    slug: "2026-12-26-broker-fees-and-faq",
    date: "2026-12-26",
    kind: "learning",
    title: "九家美股券商费用对比和开户常见问题",
    navigationTitle: "九家券商与开户问答",
    version: "1.15.4",
    track: "maintenance",
    summary: "美股开户指南补充九家券商的开户条件、费用和下单算例。香港手机卡、币安注册和用银行卡买 USDT 的教程也补充了常见问题。",
    changes: [
      { type: "feature", title: "用同一笔订单比较费用", description: "对照九家券商的收费方式，再看一笔 500 美元网上订单的算例，了解最低收费对小额交易的影响。", link: { href: getArticleRoute({ id: "us-stock-platform-comparison" }) + "#h-6", label: "查看对比和算例" } },
      { type: "improvement", title: "香港手机卡到了内地怎么用", description: "补充在内地测试短信接收和确认保号条件的方法。", link: { href: getArticleRoute({ id: "hk-phone-number" }), label: "查看手机卡教程" } },
      { type: "improvement", title: "币安注册前要不要先转钱", description: "按下载、注册和实名的顺序，说明哪些步骤在入金前就能完成。", link: { href: getArticleRoute({ id: "biance-guide" }), label: "查看币安注册教程" } },
      { type: "improvement", title: "用银行卡怎么买 USDT", description: "补充 C2C 订单的付款步骤和核对事项。", link: { href: getArticleRoute({ id: "crypto-c2c-funding" }), label: "阅读 C2C 教程" } },
    ],
  },
  {
    slug: "2026-12-25-wiseticks",
    date: "2026-12-25",
    kind: "learning",
    title: "WiseTicks · 用指数简称找 ETF，按变化类型查申购额度",
    navigationTitle: "WiseTicks · 指数筛选与额度变化",
    version: "1.15.3.1",
    track: "maintenance",
    summary: "场内 ETF 支持用常见指数简称搜索，场外额度记录可以按时间和调整方向筛选。",
    changes: [
      { type: "feature", title: "搜“纳指”或“标普”找同类产品", description: "可以用指数简称和快捷选项筛选 ETF。查看折溢价排行时，按相同指数与报价、参考值日期分组。", link: { href: getTicksHref("/etf"), label: "筛选场内 ETF" } },
      { type: "feature", title: "只看恢复申购或调整限额的产品", description: "可以筛选恢复、暂停、提高或降低额度的记录。遇到代销信息不全时，保留已核实的工作日记录和对应日期。", link: { href: getTicksHref("/today/qdii-limits?history=changes"), label: "筛选额度变化" } },
      { type: "improvement", title: "查到有效结果才计入统计", description: "主动搜索或筛选后查到有效的新数据，才计为查询成功。仅打开页面或没有匹配结果时不计入。", link: { href: getTicksHref("/tools?view=query&kind=etfs"), label: "打开查询工具" } },
    ],
  },
  {
    slug: "2026-12-25-qdii-changes",
    date: "2026-12-25",
    kind: "learning",
    title: "从 QDII 教程开头查申购额度和变化记录",
    navigationTitle: "QDII 额度变化",
    version: "1.15.3",
    track: "maintenance",
    summary: "场外基金现在能买多少、最近有没有恢复或暂停申购，在教程开头就能分别查询。",
    changes: [
      { type: "improvement", title: "当前额度和变化记录分开查", description: "打开教程，在导读前选择“查申购额度”或“查恢复、暂停与限额变化”，再按代销渠道和记录日期核对。", link: { href: getArticleRoute({ id: "etf-premium-nav" }), label: "打开 QDII 教程" } },
      { type: "fix", title: "海妖 Ink 教程计入文章分类", description: "加密和交易所分类的文章数量已补上这篇教程。", link: { href: getArticleRoute({ id: "kraken-ink-points" }), label: "阅读海妖 Ink 教程" } },
    ],
  },
  {
    slug: "2026-12-24-wealth-projects",
    date: "2026-12-24",
    kind: "learning",
    title: "财富中心把项目步骤、配图和条件放在一起",
    navigationTitle: "财富中心项目详情",
    version: "1.15.2",
    track: "maintenance",
    summary: "项目详情统一展示参与周期、推荐等级和 Wise 寄语，操作步骤配上对应图片和教程入口。",
    changes: [
      { type: "improvement", title: "边看步骤边对照操作图", description: "以海妖 Ink 为例，电脑上可以左右对照步骤和插图，手机上图片紧跟对应步骤。需要开户说明时，可从项目页继续看教程。", link: { href: "/wealth/kraken-ink-points", label: "查看海妖 Ink 项目" } },
    ],
  },
  {
    slug: "2026-12-23-wiseticks",
    date: "2026-12-23",
    kind: "learning",
    title: "WiseTicks · 查 QDII 额度变更和基金公告，回看历史新股",
    navigationTitle: "WiseTicks · 额度公告与新股存档",
    version: "1.15.1.1",
    track: "maintenance",
    summary: "在额度查询页核对变化日期和基金公告，过去发行的新股也能从原入口回查。",
    changes: [
      { type: "feature", title: "从变化记录查到公告", description: "核对基金代码、变化前后的额度和记录日期。提供公告入口的产品可以继续查生效时间和适用渠道。", link: { href: getTicksHref("/today/qdii-limits"), label: "查询 QDII 额度" } },
      { type: "fix", title: "保留历史发行页", description: "从新股历史回到已收录的发行资料。上市日期还未核实的记录会与已确认的上市安排区分。", link: { href: getTicksHref("/ipo/history"), label: "回看新股历史" } },
    ],
  },
  {
    slug: "2026-12-23-etf-and-market-data",
    date: "2026-12-23",
    kind: "learning",
    title: "ETF 教程新增额度查询，市场手记增加数据对照",
    navigationTitle: "ETF 额度与宏观数据",
    version: "1.15.1",
    track: "maintenance",
    summary: "两篇 ETF 教程在讲到申购限制时可以直接查额度。涉及宏观数据发布的市场手记增加了前值、市场预期和公布值对照。",
    changes: [
      { type: "feature", title: "读到限购时直接查额度", description: "纳指投资和 QDII 溢价教程在相关段落加入 WiseTicks 查询入口，方便一边看说明一边核对产品。", link: { href: getArticleRoute({ id: "nasdaq-investment-guide" }), label: "打开纳指投资教程" } },
      { type: "feature", title: "公布值和预期相差多少", description: "相关手记把前值、市场预期和公布值按指标并排列出，尚未公布或有待核实的数字单独标明。", link: { href: "/daily", label: "查看市场手记" } },
    ],
  },
  {
    slug: "2026-12-22-wiseticks",
    date: "2026-12-22",
    kind: "learning",
    title: "WiseTicks · 区分工具页直接访问和实际互动",
    navigationTitle: "WiseTicks · 访问与互动统计",
    version: "1.15.0.1",
    track: "maintenance",
    summary: "直接打开公共工具页和进入页面后实际操作可以分开统计。",
    changes: [
      { type: "improvement", title: "补齐从外部打开工具的访问统计", description: "改进直接访问和站内切换的统计，排除账户、登录和授权回调等页面。", link: { href: getTicksHref("/tools"), label: "查看投资工具" } },
    ],
  },
  {
    slug: "2026-12-21-exchange-guides",
    date: "2026-12-21",
    kind: "learning",
    title: "六家交易所教程可以直达注册、入金和手续费说明",
    navigationTitle: "交易所专题与快捷阅读",
    version: "1.15.0",
    track: "main",
    summary: "币安、Bitget、OKX、Gate、Bybit 和海妖的专题新增常见问题和实操入口。42 篇教程加入快速阅读，老用户可以直接查邀请关系、到账记录和费用。",
    changes: [
      { type: "improvement", title: "按自己遇到的问题找教程", description: "在站内搜索或 AI 助手里问“欧易怎么买 USDT”“Bitget 地址证明怎么交”，可以找到对应教程。进入品牌专题后，还能查看评测、比较同类产品。", link: { href: "/platforms/crypto-exchanges", label: "对比六家交易所" } },
      { type: "feature", title: "从文章开头跳到要看的步骤", description: "42 篇教程各有 4 个快捷入口。比如读海妖教程时，可以直接看身份认证、充值入金、银行提现或邀请码，读完再接着查同一平台的相关操作。", link: { href: getArticleRoute({ id: "kraken-guide" }), label: "查看海妖教程" } },
      { type: "fix", title: "邀请码可以直接复制", description: "修复部分教程只显示文字、没有复制按钮的问题。Gate 保留邀请码和站内注册指引。Bybit 教程补充了老账户的补填条件，Gate 教程说明了交易所与卡片如何分别记录邀请关系。", link: { href: "/platforms/questions", label: "按品牌查问答" } },
      { type: "improvement", title: "区分当期福利和已结束的活动", description: "财富中心集中展示致富证券与海妖的合作条件。致富证券可按入金档位核对迎新券，海妖的注册任务与 VIP 申请分开说明。已结束的 12 月抽奖和交易赛保留规则供参与者回查。", link: { href: "/wealth", label: "查看财富中心" } },
      { type: "improvement", title: "分开统计复制和注册点击", description: "复制邀请码成功、点击外部注册链接分别计数。两种操作都不计作注册成功。首次互动和原来的页面浏览关联，减少重复统计。" },
    ],
  },
  {
    slug: "2026-12-20-wiseticks",
    date: "2026-12-20",
    kind: "learning",
    title: "WiseTicks · 公司和加密资产有了独立网址，财报海报支持复制",
    navigationTitle: "WiseTicks · 独立详情与财报海报",
    version: "1.14.1",
    track: "maintenance",
    summary: "可以分享具体公司和加密资产的详情页，查看财报日历时也能复制海报、核对缺失日程。",
    changes: [
      { type: "feature", title: "给美股公司资料一个独立网址", description: "从行情进入详情后，可以直接保存或发送该页网址。重新打开时直接查看对应公司。", link: { href: getTicksHref("/stocks/companies/NVDA"), label: "查看英伟达" } },
      { type: "feature", title: "直接打开比特币详情", description: "比特币和以太坊分别有独立页面，可以按资产回查资料。", link: { href: getTicksHref("/crypto/btc"), label: "查看比特币" } },
      { type: "fix", title: "日历标出资料来源和缺失日期", description: "公开日历可以直接打开。财报日程有缺项时优先检查缺失日期，并在使用临时存档时说明来源。", link: { href: getTicksHref("/stocks/earnings"), label: "核对日程" } },
      { type: "feature", title: "把财报海报粘贴到聊天里", description: "生成海报后点“复制图片”。浏览器不支持剪贴板操作时，仍可下载 PNG。", link: { href: getTicksHref("/stocks/earnings"), label: "打开财报海报工具" } },
      { type: "improvement", title: "分开统计工具操作", description: "打开查询、对比或成本工具，与切换查询方式、请求导出表格分别统计。" },
    ],
  },
  {
    slug: "2026-12-19-search-and-video",
    date: "2026-12-19",
    kind: "learning",
    title: "按资金转入方向查教程，读到关键步骤看视频",
    navigationTitle: "主站搜索与视频",
    version: "1.14.0",
    track: "main",
    summary: "搜索能区分转出方和收款方。8 篇教程加入对应步骤的视频片段，ETF 溢价示例支持切换参考值和自行试算。",
    changes: [
      { type: "improvement", title: "从收款方的角度也能找到教程", description: "搜“OKX 转到 Bitget”或“Bitget 怎么从 OKX 收款”，都能找到同一条路线。再加上“没到账”，可以直接定位到排查步骤。", link: { href: "/articles/crypto/okx-to-bitget-usdt", label: "查看转账教程" } },
      { type: "feature", title: "看视频时跳过无关段落", description: "在众安银行开户、Kraken 使用等 8 篇教程里，相关步骤旁可以播放对应片段，也可以打开完整原片。视频目录补充了发布日期和原片入口。", link: { href: "/videos", label: "浏览视频" } },
      { type: "feature", title: "同一个价格，为什么算出两个溢价率", description: "在文章里的历史算例中切换基金净值和盘中参考净值，也可以自己输入价格试算。点击基金代码对应的入口，能到 WiseTicks 核对数据日期。", link: { href: "/articles/etf/qdii-premiums", label: "在文章中试算" } },
      { type: "improvement", title: "从 AI 回答追溯到原始资料", description: "MCP 补充了宏观问答的原始出处，也会区分基金数据日期、机构申报期和新股样本缺项。可从主站页脚的“MCP 接入”或投资工具页进入。", link: { href: "/mcp#tools", label: "在线试问" } },
      { type: "feature", title: "WiseTicks 数据更新", description: "查看本期和上期的机构申报文件，核对 ETF 报价、净值日期与新股统计样本。", link: { href: "/changelog/2026-12-19-wiseticks-sources", label: "查看 WiseTicks 更新" } },
    ],
  },
  {
    slug: "2026-12-19-wiseticks-sources",
    date: "2026-12-19",
    kind: "learning",
    title: "WiseTicks 持仓、基金和新股数据可以追溯到哪一天",
    navigationTitle: "WiseTicks 数据核对",
    version: "1.13.1",
    track: "maintenance",
    summary: "在公司持仓页对照两季 13F 原件，在基金页核对价格和净值的日期，在新股统计中分清已上市数量与有效样本。",
    changes: [
      { type: "feature", title: "按公司查两季申报文件", description: "在台积电等公司的持仓表中，分别查看各机构本期和上期的报告期、提交日及原始文件。修订申报保留标识，缺报时显示待对比。", link: { href: getTicksHref("/hold/companies/TSM"), label: "查看台积电持仓" } },
      { type: "improvement", title: "对照场内报价日和基金净值日", description: "ETF 详情页给出对应产品的资料来源。查看收录的溢价率时，可以同时核对价格与净值的日期，过往记录会标出历史快照。", link: { href: getTicksHref("/etf/159941"), label: "查看 159941" } },
      { type: "improvement", title: "区分已上市新股和有首日表现的新股", description: "新股统计列出有效样本和缺失数量，首日表现缺失的公司不计作涨跌幅为零。", link: { href: getTicksHref("/ipo/history"), label: "查看新股历史" } },
      { type: "fix", title: "学习与工具页直达对应教程", description: "更新券商开户、美股交易和交易所使用等阅读入口，减少访问旧地址时的跳转。", link: { href: getTicksHref("/learn"), label: "打开学习中心" } },
    ],
  },
  {
    slug: "2026-12-19-wise-invest-mcp",
    date: "2026-12-19",
    kind: "learning",
    title: "用自己的 AI 查 Wise Invest 教程和 WiseTicks 数据",
    navigationTitle: "Wise Invest MCP",
    version: "1.13.0",
    track: "main",
    summary: "把 Wise Invest MCP 接入常用的 AI 客户端，直接提问就能查两个网站。服务免费、免登录，只读公开资料，无法查看个人账户或发起交易。",
    changes: [
      { type: "release", title: "一个地址接入两个网站", description: "在介绍页试问，或按接入教程复制服务地址。连好后，直接用自己的话提问，AI 会根据问题选择资料和工具。", link: { href: "/mcp#setup", label: "查看接入教程" } },
      { type: "feature", title: "从资金地图查到教程里的具体步骤", description: "例如问“银行显示已汇出，为什么盈透还没到账？”AI 可以沿着资金地图找到对应教程，阅读查款章节，继续查阅已发表文章的全文和相关课程。", link: { href: "/mcp#tools", label: "试问一个问题" } },
      { type: "feature", title: "把数据、日期和原文放在一起看", description: "可以查 ETF、IPO、机构持仓、美股和加密行情。问“谁持有的台积电最多，谁的仓位最高？”时，AI 可以对照同一报告期的持有数量和组合占比，并附上来源供你核对。", link: { href: getTicksHref("/hold/companies/TSM"), label: "查看台积电持仓" } },
    ],
  },
  {
    slug: "2026-12-19-image-checks",
    date: "2026-12-19",
    kind: "site",
    title: "发布前自动检查教程配图和工具图标",
    navigationTitle: "图片发布检查",
    version: "1.12.2",
    track: "maintenance",
    summary: "主站和 WiseTicks 在发布前检查图片大小、存放位置和引用地址，减少教程缺图和重复下载。",
    changes: [
      { type: "improvement", title: "核对封面和步骤截图", description: "主站逐篇核对正文配图路径，检查列表封面的格式、尺寸和文件大小。发现缺图或超限时会暂停构建。", link: { href: "/articles", label: "打开文章中心" } },
      { type: "improvement", title: "检查 WiseTicks 发布文件", description: "构建前后核对工具图标、公司标识和持仓头像，拦截放错目录的原稿和批量生成的 IPO 分享图。", link: { href: getTicksHref("/ipo"), label: "查看新股日历" } },
    ],
  },
  {
    slug: "2026-12-19-image-loading",
    date: "2026-12-19",
    kind: "site",
    title: "减小教程截图和工具图标的下载量",
    navigationTitle: "图片加载与品牌标识",
    version: "1.12.1",
    track: "maintenance",
    summary: "开户教程保留可放大的步骤截图，WiseTicks 学习页和购买路径改用小尺寸图标。资金地图与购买路径也统一了币安标识。",
    changes: [
      { type: "improvement", title: "保留教程截图的原始尺寸", description: "压缩部分银行、券商和支付卡教程的操作截图。点开图片，仍然可以放大核对表单和按钮上的文字。", link: { href: "/articles", label: "打开文章中心" } },
      { type: "improvement", title: "减小学习页和购买路径的图片", description: "WiseTicks 的分类图标按显示尺寸加载。页脚先显示公众号缩略图，点开后再加载高清二维码。", link: { href: getTicksHref("/tools?view=paths&category=stocks"), label: "查看购买路径" } },
      { type: "fix", title: "更正币安标识", description: "资金地图和 WiseTicks 的相关入口统一使用币安国际站标识，去掉误用的美国站图标。", link: { href: "/roadmap/fund-flow", label: "打开资金地图" } },
    ],
  },
  {
    slug: "2026-12-18-ipo-hold-and-witness",
    date: "2026-12-18",
    kind: "learning",
    title: "查新股日历、看名人持仓，读股东信",
    navigationTitle: "新股、持仓与见证开户",
    version: "1.12.0",
    track: "main",
    summary: "WiseTicks 集中了新股日历、历史表现和季度持仓。看完巴菲特的持仓变化，可以回到 Wise Invest 读股东信。主站也新增了内地见证开户网点查询。",
    changes: [
      { type: "release", title: "先看这周有哪些新股截止申购", description: "在 WiseTicks 打开新股日历，顶部就能看到今日申购、本周截止和即将上市的公司。输入公司名或股票代码，可以查发行条款，也可以选几只新股并排比较。", link: { href: getTicksHref("/ipo"), label: "打开新股日历" } },
      { type: "feature", title: "把首日涨幅和上涨家数放在一起看", description: "按市场和时间段切换月均涨幅、月度胜率和逐只新股三种视图。图表列出有首日表现记录的样本数，方便判断平均值受个别新股影响有多大。支持全屏查看和导出图片。", link: { href: getTicksHref("/ipo/history"), label: "查看新股历史表现" } },
      { type: "feature", title: "看巴菲特和段永平的组合，上季与本季有什么变化", description: "名人和机构分开浏览。进入个人页，先用圆环图看重仓股占比，再对照两季的仓位和股数变化。想分享某一季的持仓，可以复制链接或导出长图。", link: { href: getTicksHref("/hold"), label: "查看名人持仓" } },
      { type: "feature", title: "从季度持仓读到历年股东信", description: "大师智慧库收录了巴菲特、芒格、段永平和李录的股东信、演讲、访谈和问答。可以按作者和年份找资料，也可以搜索“能力圈”等关键词，读完再打开相关机构的持仓。", link: { href: "/anthology", label: "进入大师智慧库" } },
      { type: "feature", title: "不方便赴港，先查所在城市的见证开户网点", description: "对照汇丰、渣打、东亚、恒生和星展的申请条件与费用，按城市筛选网点。预约前可以照着材料清单，向银行确认能否办理和本人到场次数。", link: { href: "/witness", label: "查询见证开户网点" } },
      { type: "improvement", title: "查完申购日期，再核对打新流程", description: "主站打新页保留 A 股和港股的参与流程、资格和风险说明。需要核对具体公司的申购日程和发行资料时，可以直接打开 WiseTicks 的新股工具。", link: { href: "/ipo", label: "查看打新流程" } },
      { type: "improvement", title: "沿美股产业链找公司", description: "美股板块可以按产业环节查看相关公司，顺着上下游关系了解它们各自提供的产品和服务。", link: { href: getTicksHref("/stocks?view=sectors"), label: "浏览美股产业链" } },
      { type: "improvement", title: "在同一处切换比特币和以太坊", description: "在 WiseTicks 的加密分析页切换 BTC 和 ETH，查看对应的行情、历史图表和指标。", link: { href: getTicksHref("/crypto?view=analysis&asset=BTC"), label: "查看加密分析" } },
    ],
  },
  {
    slug: "2026-12-15-market-notes-and-questions",
    date: "2026-12-15",
    kind: "learning",
    title: "市场手记、问答和教程可以互相跳转了",
    navigationTitle: "市场手记与问答联动",
    version: "1.11.0",
    track: "main",
    summary: "在手记里遇到 PPI、资本开支等术语，点放大镜就能看解释。也可以从问答出发，找当期数据、对应的日历和完整教程。",
    changes: [
      { type: "release", title: "从市场日历追踪一件事", description: "首页和市场日历都能打开最新手记。看完前瞻后，可以收藏这篇手记的网址，后续公布结果、市场反应和收盘复盘会接着写在同一页。", link: { href: "/market-calendar", label: "查看市场日历" } },
      { type: "feature", title: "读到术语，点放大镜查解释", description: "文章和手记会在术语首次出现时标出入口。读手记时，电脑右侧或手机底部会展开简答。想知道两种核心 PPI 的区别，还可以继续看例子和原始资料。", link: { href: "/questions/ppi", label: "读懂 PPI" } },
      { type: "improvement", title: "一篇手记用两张图回答两个问题", description: "以甲骨文为例，第一张图对照经营现金流和资本开支，第二张拆开预付款、其他经营项目和新增支出，解释本季现金缺口为什么扩大。图下可查数据口径与出处。", link: { href: "/daily/oracle-fy2027-q2", label: "看甲骨文现金流拆解" } },
      { type: "feature", title: "按公司、指标或月份找手记", description: "可以输入股票代码、公司名或指标，也可以按类别、月份和标签筛选。打开手记后能看到作者、阅读时间和跟进阶段，读完可切换上一篇或下一篇。", link: { href: "/daily", label: "浏览市场手记" } },
      { type: "improvement", title: "搜一次，找到简答、实例和教程", description: "在文章中心或全站搜索里输入“自由现金流”，先看概念，再找讲到它的财报和教程。问答页也能回到相关手记和日程。", link: { href: "/questions/free-cash-flow", label: "从自由现金流开始" } },
      { type: "improvement", title: "申请 VIP 时能看清下一步", description: "从权益卡进入申请页，可按合作平台查看条件和教程。提交后可查看进度，需要补资料时也有对应入口。", link: { href: "/vip/apply", label: "查看申请步骤" } },
      { type: "polish", title: "让可点击的列表更容易辨认", description: "鼠标移到文章、问答和日历等列表项上时，当前项会轻微浮起。开启系统的减少动态效果设置后，列表保持静止。", link: { href: "/articles", label: "打开文章中心" } },
    ],
  },
  {
    slug: "2026-12-14-wiseticks",
    date: "2026-12-14",
    kind: "learning",
    title: "WiseTicks · 手机先看 ETF 折溢价和日期，财报页先看日程",
    navigationTitle: "WiseTicks · 手机行情与财报首屏",
    version: "1.10.1",
    track: "maintenance",
    summary: "手机打开基金列表时优先展示产品及关键数值。直达财报日历时可以先读日程摘要。",
    changes: [
      { type: "improvement", title: "在手机首屏核对参考日期", description: "额度页优先展示产品、额度和状态。场内 ETF 页面先显示参考折溢价，详情首屏同时标出价格与净值日期。", link: { href: getTicksHref("/etf"), label: "查看场内 ETF" } },
      { type: "improvement", title: "先显示财报日程", description: "打开财报日历时先显示已有的日程摘要，复盘和海报预览等内容按需加载。", link: { href: getTicksHref("/stocks/earnings"), label: "打开财报日历" } },
    ],
  },
  {
    slug: "2026-12-14-product-comparison-and-guides",
    date: "2026-12-14",
    kind: "learning",
    title: "产品页新增同类对比和问答，补充交易所 App 下载指南",
    navigationTitle: "产品对比、问答与下载指南",
    version: "1.10.0",
    track: "main",
    summary: "选券商、银行或交易所时，可以把两三款产品放在一起比较。遇到开户、转账或用卡问题，可以直接搜品牌和问题，从答案打开对应教程。",
    changes: [
      { type: "release", title: "38 个产品按品牌和用途查找", description: "产品页把品牌图标、用途和适用人群放在一起，列出核对过的事项、日期和官方出处。有邀请码的产品可直接复制，注册和学习入口也更容易找到。", link: { href: "/platforms", label: "浏览产品目录" } },
      { type: "feature", title: "7 类产品支持并排比较", description: "从海妖的产品页进入交易所对比，第一列会保留海妖。可以更换另外一两款产品，逐项对照使用场景和操作条件，再把选好的组合分享给朋友。", link: { href: "/platforms/crypto-exchanges#compare=kraken,binance", label: "对比海妖和币安" } },
      { type: "feature", title: "产品问答收录 62 个常见问题", description: "海妖和 Kraken Pro 需要分别注册吗？Gate 卡和 Gate U 卡是不是同一种产品？搜品牌或关键词即可查看答案，也可以按类别找教程。", link: { href: "/platforms/questions", label: "查看产品问答" } },
      { type: "improvement", title: "从资金地图和教程直接进入产品页", description: "在路线中心点击已收录的产品图标，即可打开对应专题。读完一篇教程，也能从文中的产品和分类入口继续对比其他选择。", link: { href: "/roadmap", label: "打开路线中心" } },
      { type: "feature", title: "交易所 App 从哪里下载？", description: "新教程整理了币安、OKX、Bitget、Bybit 和 Gate 的官方下载入口，说明如何核对开发者、识别仿冒应用，再接着看各家的注册步骤。", link: { href: getArticleRoute({ id: "crypto-exchange-app-download" }), label: "阅读下载与防假指南" } },
      { type: "improvement", title: "老教程补充实操答疑", description: "补充美股券商开户、纳指基金购买、银行转账、买币和钱包安全等常见问题。合约计算器也解释了保证金、盈亏和强平价，并比较逐仓与全仓的区别。", link: { href: "/tools/contract-calculator", label: "打开合约计算器" } },
      { type: "feature", title: "新增 Kobeissi 投资文章译文与总结", description: "为什么看对了行情，投资仍可能亏钱？从市场预期、不同情景的概率和盈亏比出发，读懂判断方向与管理仓位的区别。", link: { href: getArticleRoute({ id: "kobeissi-top-1-percent-thinking" }), label: "阅读《如何像顶尖 1% 的投资者那样思考》" } },
      { type: "fix", title: "更新基金教程网址与分类篇数", description: "两篇基金教程启用更清楚的英文网址，旧链接和阅读进度继续保留。文章分类按实际收录篇数显示，已上线的教程从待补清单中移除。", link: { href: "/articles/categories", label: "浏览文章分类" } },
      { type: "polish", title: "导航和更新历史更紧凑", description: "调整右上角 VIP、群聊和搜索入口的图标与间距，页脚增加热门教程。更新历史页把首次上线、当前版本和提交次数放到页首，方便切换版本。" },
    ],
  },
  // 91dfbb1 and the market, fund-flow and changelog additions in this release.
  {
    slug: "2026-12-14-wealth-and-inbox",
    date: "2026-12-14",
    kind: "site",
    title: "首页市场日历改版，新增市场日报、资金周转图和站内信",
    navigationTitle: "市场日历、资金周转图与站内信",
    version: "1.9.0",
    track: "main",
    summary: "从首页可快速查看本周市场安排，再按日期读日报。资金周转图集中展示银行、券商和交易所之间的常见路线，财富中心和个人中心也补齐了活动筛选与更新提醒。",
    changes: [
      { type: "release", title: "首页按周展示市场日程", description: "在首页查看本周经济数据和美股财报。打开完整日历可切换周或月，回看已记录的日程，也可下载周历海报或导入日历提醒。", link: { href: "/market-calendar", label: "查看市场日历" } },
      { type: "feature", title: "按日期读市场日报", description: "从日历点开具体日期，查看当天重点与已公布的数据，再沿相关教程读懂指标或财报。关联的文章也提供返回日报的入口。" },
      { type: "feature", title: "用资金周转图核对账户之间的路线", description: "在同一张图查看银行、券商和交易所之间的资金方向，逐段核对币种、适用条件和操作指引。路线会区分官方规则、历史案例与仍待核实的连接。", link: { href: "/roadmap/fund-flow", label: "打开资金周转图" } },
      { type: "improvement", title: "财富中心按周期筛选，活动有独立详情", description: "可以筛选短线、长线和项目制机会。在活动详情里核对参与条件、时间和规则，结束后仍可回查。长期文章和作者随笔可在「财富思维」阅读。", link: { href: "/wealth", label: "打开财富中心" } },
      { type: "feature", title: "个人中心加入站内信和头像快捷入口", description: "登录后，在站内信查看关注和收藏的近期更新。可标记已读或关闭提醒，也可从右上角头像直接前往站内信、收藏和学习进度。", link: { href: "/account?panel=inbox", label: "打开站内信" } },
      { type: "feature", title: "新增主站更新历史", description: "从首页「其他网站」下方、「关于我」或个人中心的「网站动态」进入更新历史，按版本回看主要改版和日常维护。" },
    ],
  },
  // 41ce996, ca1d83f, 2d62958, 6902228
  {
    slug: "2026-12-13-site-maintenance",
    date: "2026-12-13",
    kind: "learning",
    title: "更新市场日历，修正文章链接和分类计数",
    navigationTitle: "市场日历与阅读细节",
    version: "1.8.1",
    track: "maintenance",
    summary: "汇总 12 月 11 日至 13 日的维护记录，涵盖市场日历、文章链接和阅读界面。",
    changes: [
      { type: "improvement", title: "补充下一周的市场日历", description: "更新站内日历中 12 月 14 日至 20 日的安排。", link: { href: "/market-calendar", label: "打开市场日历" } },
      { type: "fix", title: "修正文章链接与分类计数", description: "修复部分文章链接及分类文章数量显示，并更新对应的测试。" },
      { type: "polish", title: "收紧导航、目录选中态和正文排版", description: "调整导航和正文的文字样式，缩小文章目录中当前分类的高亮范围。" },
    ],
  },
  // ae2a621, 7770ff9, 50bdae8
  {
    slug: "2026-12-11-account-and-reading",
    date: "2026-12-11",
    kind: "account",
    title: "新版个人中心，收藏和学习进度有了固定入口",
    navigationTitle: "个人中心、收藏与学习进度",
    version: "1.8.0",
    track: "main",
    summary: "登录后，可以找回收藏的文章、系列和分类，回到上次读到的小节，也能在同一处查看关注更新和会员待办。",
    changes: [
      { type: "release", title: "个人中心首页改版", description: "登录后从个人中心首页管理个人资料和账户安全，也能一眼看到最近读到哪里、关注了哪些内容，以及会员申请有没有待办。", link: { href: "/account", label: "打开个人中心" } },
      { type: "feature", title: "统一管理文章、系列和分类收藏", description: "有用的资料可以存入同一个收藏夹，再按文章、系列或分类筛选。个人中心会参考近期读完与收藏的内容推荐相关教程，也可以自己选学习主题。", link: { href: "/account?tab=favorites", label: "登录查看我的收藏" } },
      { type: "improvement", title: "继续读到上次的小节", description: "个人中心首页可直接跳回最近一次读到的小节。学习进度页会显示最近的阅读记录，以及系列和分类各学完了多少。", link: { href: "/account?tab=progress", label: "登录查看学习进度" } },
      { type: "feature", title: "关注更新和会员状态集中查看", description: "关注某个学习主题后，可以在个人中心看到对应的内容更新。会员待办会提示申请进度和待补资料，邀请记录和奖励也有专门入口。" },
      { type: "polish", title: "改进教程截图查看", description: "文中操作截图可以点开放大。遇到长截图时，可以在查看器里从上到下核对步骤，保留正文里的阅读位置。" },
    ],
  },
  // f506b55, 3f178e9, 98fb848
  {
    slug: "2026-12-09-site-redesign",
    date: "2026-12-09",
    kind: "site",
    title: "主站重构，首页、文章中心和平台专题重新设计",
    navigationTitle: "主站与平台专题重构",
    version: "1.7.0",
    track: "main",
    summary: "按学习任务组织主站入口，首页集中展示教程、市场信息与常用工具。文章中心和产品平台也有了各自清晰的查找路径。",
    changes: [
      { type: "release", title: "首页重新组织学习入口和市场信息", description: "首页把精选阅读、学习系列、本周市场大事与常用工具放在容易找到的位置。想先查经济数据或美股财报时，可以从日历入口继续。", link: { href: "/", label: "打开主站首页" } },
      { type: "improvement", title: "文章中心按领域和问题找内容", description: "ETF、美股、加密资产、跨境投资和 AI 工具各有分类入口。可以从问题出发查看专题文章，也可以沿系列顺序完成学习。", link: { href: "/articles/categories", label: "浏览文章分类" } },
      { type: "feature", title: "产品专题按使用阶段组织教程", description: "产品平台汇集常用券商、交易所、银行和支付工具。打开具体品牌，可以按当前的问题找到注册、入金、费用或转账相关的教程。", link: { href: "/platforms", label: "查看产品平台" } },
      { type: "polish", title: "减少手机打开首页时的等待", description: "这一阶段也调整了移动端首屏的加载顺序，让用户更早看到首页主要内容和入口。" },
      { type: "removal", title: "取消 U 卡页的自动推荐弹窗", description: "打开 U 卡页时可以直接浏览，首屏保留简短说明，卡片和教程按需点开。", link: { href: "/card", label: "查看 U 卡资料" } },
    ],
  },
  // cf51839, 8fe5efc
  {
    slug: "2026-12-09-wiseticks",
    date: "2026-12-09",
    kind: "learning",
    title: "WiseTicks · 行情栏更紧凑，常用资产有了识别图标",
    navigationTitle: "WiseTicks · 行情栏与资产资料",
    version: "1.6.1",
    track: "maintenance",
    summary: "页面顶部的行情栏减少占用空间，加密资产的行情与相关资料也能接着查阅。",
    changes: [
      { type: "improvement", title: "沿行情栏找常看的资产", description: "行情栏加入更易辨认的图标，点开指数或公司可以继续查看资料。", link: { href: getTicksHref("/indices"), label: "打开市场总览" } },
      { type: "feature", title: "从市场行情查看资产资料", description: "在加密行情中可以查看衍生品指标。合约学习页也增加了配合历史行情的图表练习。", link: { href: getTicksHref("/learn/futures"), label: "查看合约练习" } },
    ],
  },
  {
    slug: "2026-12-07-article-links-and-research",
    date: "2026-12-07",
    kind: "learning",
    title: "文章网址更新，研究内容更容易查找和分享",
    navigationTitle: "文章网址与研究分类",
    version: "1.6.0",
    track: "main",
    summary: "文章逐步改用易辨认的英文短网址，同时保留历史入口。主题分类和研究内容有了更清楚的查找方式。",
    changes: [
      { type: "improvement", title: "文章使用易读英文网址", description: "文章的地址包含领域和简短主题。旧网址及既有短链会跳到对应的新地址，已有收藏和分享链接仍能找到原文。", link: { href: "/articles/us-stocks/first-order", label: "查看美股首单教程示例" } },
      { type: "improvement", title: "按主题找到美股研究和体系化教程", description: "美股板块把入门交易、公司研究和财报阅读放入对应的内容入口。进入文章后，也可以从原话题继续找相关教程。", link: { href: "/articles/categories/us-stocks", label: "浏览美股投资文章" } },
      { type: "fix", title: "不存在的文章网址正确返回 404", description: "无效的文章网址会明确提示未找到，搜索引擎也能通过 404 状态识别该地址。" },
    ],
  },
  // 21f15dc
  {
    slug: "2026-12-07-wiseticks",
    date: "2026-12-07",
    kind: "learning",
    title: "WiseTicks · 取消自动群聊邀请",
    navigationTitle: "WiseTicks · 取消自动群聊弹窗",
    version: "1.5.3",
    track: "maintenance",
    summary: "进入、刷新或切换页面时不再自动弹出加入群聊的提示。",
    changes: [
      { type: "removal", title: "需要时再打开群聊二维码", description: "通过“加入群聊”手动打开面板，风险提示和账户登录入口照常保留。", link: { href: getTicksHref("/"), label: "打开 WiseTicks" } },
    ],
  },
  {
    slug: "2026-12-06-wiseticks",
    date: "2026-12-06",
    kind: "learning",
    title: "WiseTicks · 美国经济数据日历上线",
    navigationTitle: "WiseTicks · 美国经济数据日历",
    version: "1.5.2",
    track: "maintenance",
    summary: "按日期查看美国经济指标的发布安排，核对预期、公布结果和历史数据。",
    changes: [
      { type: "feature", title: "按北京时间查看数据发布安排", description: "在宏观日历中选择日期和指标，打开详情查看已收录的数值与历史记录。", link: { href: getTicksHref("/stocks/macro"), label: "查看美国经济日历" } },
    ],
  },
  {
    slug: "2026-12-04-wiseticks",
    date: "2026-12-04",
    kind: "learning",
    title: "WiseTicks · 基金、美股、加密行情和学习工具汇入同一站点",
    navigationTitle: "WiseTicks · 统一行情与工具",
    version: "1.5.1",
    track: "maintenance",
    summary: "原有基金入口继续可用，首页开始统一提供 ETF、美股、加密资产和学习工具导航。",
    changes: [
      { type: "release", title: "从同一个首页进入各类市场", description: "从首页进入基金、美股和加密行情，在不同市场之间切换。", link: { href: getTicksHref("/"), label: "打开 WiseTicks 首页" } },
      { type: "feature", title: "对照场内和场外两种买入方式", description: "在购买路径页比较场内 ETF 和场外基金，接着查额度、费率与成本。", link: { href: getTicksHref("/guide"), label: "查看购买路径" } },
    ],
  },
  {
    slug: "2026-11-05-article-library-redesign",
    date: "2026-11-05",
    kind: "learning",
    title: "文章中心改版，分类、系列和正文阅读更连贯",
    navigationTitle: "文章中心与系列阅读改版",
    version: "1.5.0",
    track: "main",
    summary: "重整文章目录和教程卡片，读者在打开正文前就能看出文章主题，读到一半也更容易找到章节和相关内容。",
    changes: [
      { type: "release", title: "重整分类目录与文章列表", description: "文章中心把按类别查找、系列学习和文章列表区分开来。卡片展示封面、摘要和阅读时间，方便在几个相近教程之间做选择。", link: { href: "/articles", label: "浏览文章中心" } },
      { type: "improvement", title: "按系列组织连续的阅读任务", description: "系列教程从单独的列表逐步形成连贯的学习入口。可以先看整套系列覆盖哪些内容，再打开当前要解决问题的文章。", link: { href: "/articles/series/nasdaq-investing", label: "查看纳指与标普系列" } },
      { type: "polish", title: "整理教程中的邀请与合作说明", description: "将合作入口、适用条件和相关教程放进清楚的说明卡片，读者可以在需要时再核对。" },
    ],
  },
  // 7ce5343
  {
    slug: "2026-10-11-site-and-navigation",
    date: "2026-10-11",
    kind: "site",
    title: "首页和全站导航改版，学习与服务入口重新布局",
    navigationTitle: "首页和全站导航改版",
    version: "1.4.0",
    track: "main",
    summary: "重新整理首页、网站导航、福利页和站点介绍。这次改版把学习内容和站点服务放入更容易识别的页面结构。",
    changes: [
      { type: "release", title: "重做首页与导航的页面结构", description: "首页用投资学习和站点服务两类内容来组织入口，顶部导航和页脚也同步调整，方便从不同页面回到主要栏目。", link: { href: "/start", label: "查看现在的新手入口" } },
      { type: "improvement", title: "更新福利页与站点介绍", description: "把平台福利集中到福利页，并重新梳理关于我和网站介绍，让首次到访者能了解每个入口对应的内容。", link: { href: "/perk", label: "打开福利中心" } },
      { type: "polish", title: "统一封面和主要页面的加载体验", description: "一些文章封面改为专用缩略图，首页和文章列表同时调整了资源加载，让读者先看到真正需要浏览的内容。" },
    ],
  },
  // 8f3c0b8
  {
    slug: "2026-08-29-wise-id-and-vip",
    date: "2026-08-29",
    kind: "account",
    title: "Wise ID 上线，个人账户和 VIP 申请有了固定入口",
    navigationTitle: "Wise ID 与 VIP 申请上线",
    version: "1.3.0",
    track: "main",
    summary: "主站加入注册、登录、密码找回和个人账户，并建立会员身份与合作账户核验流程。",
    changes: [
      { type: "feature", title: "引入统一的 Wise ID", description: "读者可以建立自己的账号，登录后从统一入口查看身份和账户信息。邮件注册、登录及密码找回有了各自的页面。", link: { href: "/register", label: "查看 Wise ID 注册入口" } },
      { type: "feature", title: "建立会员申请与审核记录", description: "需要申请 Wise VIP 的用户可以查看权益和申请条件，再提交合作账户信息供核验。申请和会员身份会关联到个人账户。", link: { href: "/vip", label: "了解当前的 Wise VIP" } },
    ],
  },
  // cdc71be
  {
    slug: "2026-08-16-dca-tools",
    date: "2026-08-16",
    kind: "learning",
    title: "新增定投工具，实践记录重新整理",
    navigationTitle: "定投工具与实践记录",
    version: "1.2.0",
    track: "main",
    summary: "定投有了独立的工具入口，站内的公开实践页也重新梳理了记录和展示。",
    changes: [
      { type: "feature", title: "从站内工具找到定投计算入口", description: "将定投相关的计算与数据放到工具页面，读者可以在查阅教程之后继续计算，了解投入条件和结果之间的关系。", link: { href: "/tools", label: "打开投资工具" } },
      { type: "improvement", title: "实践页重新展示实际投入记录", description: "重整定投实践的记录结构与页面布局，方便回看历史投入及收益变化。", link: { href: "/practice/dca-investment", label: "查看定投实践记录" } },
    ],
  },
  // 4fb9349, ee3aa3e, a0e2637
  {
    slug: "2026-04-05-article-system-and-discovery",
    date: "2026-04-05",
    kind: "learning",
    title: "文章系统第一次大改，陆续加入分类、图片放大和 RSS",
    navigationTitle: "文章系统改版与 RSS",
    version: "1.1.0",
    track: "main",
    summary: "4 月初重做文章系统，增加国内投资内容和正文图片查看。站点同时建立了公共页面索引和文章订阅入口。",
    changes: [
      { type: "release", title: "扩充投资内容与分类入口", description: "把国内投资内容纳入网站，整理文章的归类与页面链接，让读者能根据自己关注的领域浏览教程。", link: { href: "/articles/categories", label: "浏览现在的文章分类" } },
      { type: "feature", title: "正文图片可以放大核对", description: "教程图片支持灯箱查看，遇到字小的操作截图时，可以在当前页面展开阅读。" },
      { type: "feature", title: "提供 RSS 订阅和站点地图", description: "RSS 方便使用订阅阅读器追踪文章，站点地图则为搜索引擎提供公开页面的发现入口。", link: { href: "/feed.xml", label: "查看 RSS 订阅地址" } },
    ],
  },
  // First public launch month from the site's operating history. Early repository evidence: 4954347, 9457f49, e3df3a9.
  {
    slug: "2026-01-first-launch",
    date: "2026-01",
    kind: "launch",
    title: "Wise Invest 主站首次上线",
    navigationTitle: "Wise Invest 主站首次上线",
    version: "1.0.0",
    track: "main",
    summary: "第一版主站从投资内容、经典文集和常用工具起步。随后，站内陆续加入日历和全屏阅读功能。",
    changes: [
      { type: "release", title: "建立第一批阅读与工具入口", description: "早期主站集中展示投资学习资料、经典内容和常用工具，读者可以从一个网站进入这些资源。", link: { href: "/articles", label: "浏览现在的学习文章" } },
      { type: "feature", title: "加入事件日历与全屏阅读", description: "上线初期开始支持在站内查看重要事件，并可以切到全屏阅读文集。日历后来逐步发展为今天的市场日历。", link: { href: "/market-calendar", label: "查看现在的市场日历" } },
    ],
  },
];
