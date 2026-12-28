import { eventLibrary } from "./event-library";
import { topicOf } from "./event-track";
import { getEventMarketImpact, type CalendarEvent } from "@/lib/calendar-events";

// Match the subject of an event, not generic words such as "市场" or "就业".
// Reuse the same specific subjects to decide which headlines may accompany it.
import type { GuideKey } from "./briefing-guides";
type Rule = { guide?: GuideKey; plain?: string; subject: RegExp; watch: string; why: string; priority?: number };
const rules: Rule[] = [
  {
    guide: "minutes", subject: /美联储.{0,14}纪要|议息会议纪要|(?:Fed|FOMC).{0,18}minutes/i, priority: 3,
    watch: "对照会后声明，看有多少官员担心通胀持续，以及就业走弱到什么程度才会改变他们的判断。",
    why: "如果纪要显示官员比市场原先理解的更担心通胀，降息预期可能降温。可先看两年期美债收益率和美元，再看利率敏感的科技股。",
  },
  {
    guide: "inventory", subject: /商品贸易|零售.{0,5}库存初值|批发库存|goods trade balance|wholesale inventories/i,
    watch: "先看出口和进口哪一项变化更大，再看剔除汽车后的零售库存。",
    why: "贸易逆差收窄可能来自进口走弱。若同时出现库存积压，零售商可能要靠打折清货，零售股的利润预期和货运需求都值得跟踪。",
  },
  {
    guide: "regional", subject: /(?:得州|德州|达拉斯联储).{0,10}制造业|Dallas Fed.{0,12}manufactur/i,
    watch: "先看新订单能否跟上产出，再比较原料和成品的价格变化。",
    why: "如果产出增加而新订单减少，工厂可能在赶交旧单。若原料价格涨得更快，工业设备和零部件企业的利润率可能承压。得州调查只反映当地情况。",
  },
  {
    guide: "claims",
    subject: /首次.{0,8}申领失业|初请失业|jobless claims/i, priority: 2,
    watch: "初请人数反映近期裁员压力，续请人数有助于判断再就业难度。假期前后最好对照四周均值。",
    why: "若两项连续上升，市场可能调低对就业和消费的预期。短期美债对利率预期敏感，可选消费股则更受家庭支出影响。",
  },
  {
    guide: "oil",
    subject: /原油库存|crude (?:oil )?(?:stocks|inventor)/i, priority: 1,
    watch: "把商业原油库存与净进口、炼厂开工率放在一起看。",
    why: "进口减少也会让库存下降。若炼厂开工率同时提高，才有更多依据判断炼厂对原油的需求在回升，可关注原油期货和炼油股。",
  },
  {
    plain: "北京时间当晚美股休市。当天凌晨仍是美国前一个交易日，跨年挂单要留意有效期。",
    subject: /美股.{0,6}休市|纽交所.{0,6}休市|NYSE.{0,10}closed/i, priority: 2,
    watch: "", why: "休市期间若有重要消息，美股和美国上市 ETF 可能在重新开盘时集中反映这些变化。",
  },
  {
    subject: /美国财政部拍卖|美债拍卖|Treasury auction/i,
    watch: "比较中标收益率与拍卖前的市场报价，再看交易商承接比例。",
    why: "若中标收益率明显偏高，说明买家要求更多利息。相应期限的美债价格可能承压，融资成本也可能上升。",
  },
  {
    plain: "企业有多少空缺岗位？再看实际招了多少人，就能判断招人意愿有没有变弱。",
    subject: /JOLTS|职位空缺|job openings/i,
    watch: "把职位空缺数和实际招聘人数放在一起看。",
    why: "如果空缺减少但招聘稳定，企业可能仍在正常招人。若两项同步下滑，用工需求走弱的信号更强，短期美债和美元可能先反应。",
  },
  {
    plain: "关注服务业订单和成本。如果生意变淡，价格却还在涨，美联储就更难决定何时降息。",
    subject: /ISM.{0,8}(?:服务业|services|non.manufacturing)/i,
    watch: "重点看服务价格和就业分项。",
    why: "如果服务需求放缓，价格却仍在上涨，美联储可能更难兼顾就业和通胀。可关注美债收益率和对利率敏感的成长股。",
  },
  {
    plain: "这项调查问工厂的订单、生产和用工情况。指数高于 50 通常表示制造业在扩张，低于 50 表示在收缩。",
    subject: /ISM.{0,8}(?:制造业|manufacturing)/i,
    watch: "比较新订单和库存，再看企业支付的原料价格。",
    why: "订单增加、库存下降，可能带来新一轮补库存需求，工业股和原材料股较敏感。若成本也在上升，还要看企业能否提价。",
  },
  {
    plain: "ADP 用企业发薪记录估算私营部门的岗位变化。它不统计政府岗位，和非农的结果可能不同。",
    subject: /ADP.{0,12}(?:就业|薪资|jobs|payroll|employment)|小非农/i,
    watch: "看私营部门新增岗位集中在哪些行业，尤其留意中小企业的招聘变化。",
    why: "招聘若只靠少数行业支撑，企业用工需求可能比总数显示的更弱。可关注小盘股和短期美债。ADP 与非农统计口径不同。",
  },
  {
    guide: "payrolls", subject: /(?<!小)非农(?:就业|报告|数据)|nonfarm payroll|employment situation/i, priority: 3,
    watch: "把新增岗位、失业率、平均时薪和前两个月的修订放在一起看。",
    why: "若就业和工资都强于预期，市场预期的降息时间可能推后，短期美债收益率和美元可能走高。若失业率明显上升，银行和消费股还要面对增长放缓的风险。",
  },
  {
    guide: "inflation", subject: /核心PCE|PCE物价|PCE price/i, watch: "比较核心与整体物价的月度变化。",
    why: "核心物价反映食品和能源以外的价格压力，意外上升可能影响降息预期和美债收益率。",
  },
  {
    guide: "inflation", subject: /PPI|生产者价格/i, watch: "看能源、商品和服务价格分别贡献了多少。",
    why: "若企业成本持续上升而售价难以跟上，制造业利润率可能承压。债市还会关注哪些分项将影响后续通胀数据。",
  },
  {
    guide: "inflation", subject: /CPI|消费者价格/i, watch: "留意住房和核心服务价格的环比变化。",
    why: "若通胀压力扩散，市场可能下调降息预期，美元、美债收益率和成长股估值都可能随之调整。",
  },
];

export function analysisFor(title: string, event?: CalendarEvent) {
  const rule = event?.category === "美股财报" ? undefined : rules.find(r => r.subject.test(title));
  const knowledge = eventLibrary[topicOf(title) ?? ""];
  const why = rule?.why ?? knowledge?.impact ?? (event ? getEventMarketImpact(event).replace(/；/g, "。") : "");
  return {
    watch: rule?.watch || knowledge?.watch || event?.description || "核对公布值与前值、预期之间的差异。",
    why, priority: rule?.priority ?? 0, plain: rule?.plain ?? (rule?.guide ? undefined : knowledge?.meaning),
    guide: event?.category === "美股财报" ? "earnings" as const : rule?.guide,
  };
}

export function relatedHeadline(event: string, headline: string) {
  const subject = rules.find(r => r.subject.test(event))?.subject;
  if (subject) return subject.test(headline);
  const ticker = event.match(/[（(]([A-Z.]{1,6})[）)]/)?.[1];
  return Boolean(ticker && /财报|业绩|earnings/i.test(headline) &&
    headline.toUpperCase().split(/[^A-Z.]+/).includes(ticker));
}
