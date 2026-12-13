import type { CalendarEvent } from "@/lib/calendar-events";
import { getMarketEventLabel } from "@/lib/market-calendar";
import { earlierPriceReport, historyTopic } from "@/lib/market-history";

export const macroHref = "https://www.wise-etf.com/stocks?view=macro";
export const earningsHref = "https://www.wise-etf.com/stocks/earnings";

const prices = [
  { code: "PPI", name: "生产者价格", note: "企业卖价怎么变？分开看商品和服务。", tone: "blue" },
  { code: "CPI", name: "消费者价格", note: "居民买东西花多少？留意住房和能源。", tone: "orange" },
  { code: "PCE", name: "个人消费支出价格", note: "消费价格涨多快？对照整体和核心涨幅。", tone: "green" },
] as const;

export type DailyReading = { id: string; section?: number; label: string };

function economicGuide(event: CalendarEvent) {
  const { title } = event;
  if (/休市|提前收市/.test(title)) return {
    heading: "美股交易时间", note: "先对照美东交易日，再换算成北京时间。遇上提前收市，还要核对订单的有效期和允许成交的时段。",
    reading: { id: "us-stock-first-order", section: 4, label: "交易时段和订单有效期有什么区别？" },
    tradingHours: true,
  };
  if (/非农就业|就业报告|失业金|职位空缺|JOLTS|ADP就业/.test(title)) return {
    heading: "就业数据怎么看", note: "新增非农就业看岗位增减，失业率看失业人数占劳动力的比重。把这两项和前月修订放在一起看，再判断就业有没有降温。",
    reading: { id: "VIP002", section: 16, label: "复盘 9 月议息前的就业与通胀数据" },
  };
  if (/国债|美债/.test(title)) return {
    heading: "美债收益率怎么看", note: "先认期限。看拍卖时，把中标收益率和同期限债券此前的市场收益率比较，再看投标需求。长期美债还反映市场对未来增长和通胀的判断。",
    reading: { id: "VIP002", section: 5, label: "10 年期美债收益率和政策利率差在哪？" },
  };
  if (historyTopic(event) === "美联储" || /央行年会/.test(title)) return {
    heading: "美联储动态怎么看", note: "先区分官员个人发言、会上通过的声明和会后发布的纪要。读到利率变化时，回到会前预期，找出哪些信息超出了市场判断。",
    reading: { id: "VIP002", section: 10, label: "从利率预期到决议，市场在交易什么？" },
  };
  if (/PMI|ISM|制造业/.test(title)) return {
    heading: "经济景气怎么看", note: "先看新订单有没有跟上产出，再看就业和投入价格。订单回升和原料涨价同时发生时，企业的利润空间未必扩大。",
    reading: { id: "VIP002", section: 15, label: "经济变化如何传到企业盈利？" },
  };
  if (/零售|消费者|家庭支出|消费信心|新屋|住房|住宅|房屋/.test(title)) return {
    heading: "居民需求怎么看", note: "问卷记录的是感受，零售额和房屋成交记录的是实际购买。先对齐统计月份，再看借贷成本变化后，家庭有没有推迟大额消费。",
    reading: { id: "VIP002", section: 4, label: "融资成本怎样影响消费和投资？" },
  };
  return {
    heading: "宏观数据怎么看", note: "先确认数据对应的月份或季度，再对照上期修订值和公布前的预期。同比看一年间的变化，环比看最近一期的变化。",
    reading: { id: "VIP002", section: 2, label: "从经济数据到利率和资产价格" },
  };
}

function macroContext(events: CalendarEvent[]) {
  const priceEvent = events.find(event => prices.some(item => item.code === historyTopic(event)));
  if (!priceEvent) return { ...economicGuide(events[0]), prices: [] };
  const focus = historyTopic(priceEvent);
  const ordered = [...prices].sort((a, b) => Number(b.code === focus) - Number(a.code === focus));
  return {
    heading: "通胀指标怎么看",
    note: focus === "PPI" ? "出厂价从 100 元涨到 103 元，涨幅是 3%。如果商家少赚 3 元、售价不变，消费者就不用多付钱。看 PPI 时也要留意这种差别。"
      : focus === "CPI" ? "先看食品、能源对整体涨幅的影响，再看剔除这两项后的核心 CPI。和 PCE 比较时，要留意两者的覆盖范围和权重。"
      : "先分清消费金额和消费价格。支出增加，可能只是价格上涨。再看扣除价格变化后，实际消费有没有增长。",
    prices: ordered.map(price => ({ ...price, report: earlierPriceReport(price.code, priceEvent.date) })),
    reading: { id: "VIP002", section: 0, label: "美联储为什么同时看 CPI 和 PCE？" },
    tradingHours: false,
  };
}

// Only add company links for symbols with reports in the WiseTicks earnings workspace.
// Other tickers still have the general earnings calendar and reading guide.
const coveredSymbols = new Set((
  "AAPL ACN ADBE AMAT AMD AMZN ASML ASTS AVGO AZO BF.B BMO BNS CASY CCL CEG CIEN CM COO COST CRDO CRM CRWD CTAS " +
  "DELL DG DOCU DRI FDS FIVE FLNC GIS GOOGL GWRE HEI HPE HRL INTC INTU IOT JBL KR LEN LULU MDB META MRVL MSFT MU " +
  "NBIS NDSN NKE NRG NTAP NTSK NVDA OKTA ORCL PANW PAYX PL PLTR RKLB RY S SAIL SNOW SNPS SUNB TCOM TD TOL TSLA TSM TTC UEC ULTA VEEV WDAY"
).split(" "));

const research: Record<string, DailyReading> = {
  ORCL: { id: "ai-capex-chain-map", section: 3, label: "甲骨文的云订单，何时能变成收入？" },
  AAPL: { id: "apple-business-earnings", label: "苹果每股收益为何变化？" },
  ADBE: { id: "adobe-business-earnings", label: "Adobe 的 AI 功能如何收费？" },
  AMZN: { id: "amazon-business-earnings", label: "从 AWS 利润看到亚马逊现金流" },
  AVGO: { id: "broadcom-business-earnings", label: "拆开看博通的芯片与软件收入" },
  COST: { id: "costco-business-earnings", label: "Costco 的会员费和续费率怎么看？" },
  GOOGL: { id: "alphabet-business-earnings", label: "谷歌的广告收入与 AI 搜索" },
  META: { id: "meta-business-earnings", label: "Meta 的广告收入与支出" },
  MSFT: { id: "microsoft-ai-earnings", label: "微软的 AI 投入怎样变成收入？" },
  MU: { id: "micron-business-earnings", label: "读美光财报先看哪几类存储产品？" },
  NVDA: { id: "nvidia-business-earnings", label: "如何拆解英伟达的数据中心收入？" },
  TSLA: { id: "tesla-business-earnings", label: "对比特斯拉汽车与储能业务的毛利" },
};

function earningsContext(events: CalendarEvent[]) {
  const companies = new Map<string, { symbol: string; name: string; href: string }>();
  for (const event of events) {
    const symbol = event.title.match(/[（(]([A-Z.]+)[）)]/)?.[1];
    if (!symbol || !coveredSymbols.has(symbol) || companies.has(symbol)) continue;
    companies.set(symbol, {
      symbol, name: getMarketEventLabel(event),
      href: "https://www.wise-etf.com/stocks?view=companies&symbol=" + symbol + "&tab=earnings",
    });
  }
  const featured = [...companies.values()].slice(0, 3);
  const company = featured.find(item => research[item.symbol]);
  const reading = company ? research[company.symbol] :
    (events[0].title.includes("电话会")
      ? { id: "us-earnings-reading", section: 7, label: "电话会上的新指引怎么核对？" }
      : { id: "us-earnings-reading", section: 4, label: "读财报，如何把三张报表串起来？" });
  return { companies: featured, reading, subject: company?.name ?? "美股" };
}

export function getDailyContext(priorities: CalendarEvent[]) {
  const economic = priorities.filter(event => event.category !== "美股财报");
  const reports = priorities.filter(event => event.category === "美股财报");
  return {
    macro: economic.length ? macroContext(economic) : undefined,
    earnings: reports.length ? earningsContext(reports) : undefined,
    earningsFirst: priorities[0]?.category === "美股财报",
  };
}
