import { Calculator, ChartNoAxesCombined, Landmark, Scale } from "lucide-react";
import styles from "@/app/crypto/crypto-learning.module.css";
import { LearningLesson, LearningLink, LearningPage, learningMetadata, type LearningPageContent } from "@/app/learning-page";
import { getArticleRoute } from "@/lib/article-routes";
import { getCategoryHref } from "@/lib/article-taxonomy";
import { etfLearningHref } from "@/lib/topic-learning";

export const metadata = learningMetadata(
  etfLearningHref,
  "买 ETF 前先核对什么？购买入口与溢价速查",
  "买 ETF 前先核对账户和产品。用同日收盘价与净值复算 8% 溢价，看懂为什么行情页面显示的溢价率不同，并找到购买教程。",
);

const content: LearningPageContent = {
  href: etfLearningHref,
  breadcrumb: "ETF 投资入门",
  title: "买 ETF 前，先核对什么？",
  answer: "先确认你的账户能买哪只基金，再看按什么价格成交。交易所上市的 ETF 按市价买卖，场外 ETF 联接基金按适用净值确认份额。看场内报价时，把市价和净值的日期一起核对。",
  roles: [
    { label: "渠道", explanation: "决定在哪下单、持有哪种基金份额" },
    { label: "市价", explanation: "这份 ETF 在交易所的成交价格" },
    { label: "净值", explanation: "基金净资产除以基金总份额" },
  ],
  diagram: {
    title: <>怎么复算这 <span>8%</span> 的溢价？</>,
    caption: "虚构的境内 ETF，取同一交易日的数据。",
    steps: [
      { title: "先看成交价格", location: "交易所行情 · 当日收盘", icon: ChartNoAxesCombined, tone: "blue", field: "收盘价", value: "¥1.080", explanation: "每份 ETF 的当日收盘价。" },
      { title: "再看份额净值", location: "基金管理人 · 同日净值", icon: Scale, tone: "green", field: "单位净值", value: "¥1.000", explanation: "基金披露的同日净值，可能晚于收盘公布。" },
      { title: "用净值当分母", location: "市价 ÷ 净值 − 1", icon: Calculator, tone: "orange", field: "收盘溢价率", value: "+8.00%", explanation: "（1.080 ÷ 1.000 − 1）× 100% = 8%。" },
    ],
    note: "复算时，确认市价和净值来自同一只基金、同一交易日，并使用相同币种。",
  },
  actions: [
    { label: "查看购买教程", href: "#channels" },
    { label: "为什么溢价率不同", href: "#premium" },
  ],
  next: {
    description: "按基础、进阶和实操往下学，顺手查基金产品、溢价和额度。",
    links: [
      { label: "全部 ETF 文章", href: getCategoryHref("etf") },
      { label: "到 WiseTicks 继续学 ETF", href: "https://www.wise-etf.com/learn/etf" },
    ],
  },
};

export default function EtfLearningPage() {
  return (
    <LearningPage content={content}>
      <LearningLesson id="premium" title="为什么两个页面的 ETF 溢价率不一样？" icon={Scale} tone="green">
        <p className={styles.lead}>两个页面可能取了不同时间的市价，也可能用了不同的净值。另设一个盘中例子，市价同样是 1.080 元。以已披露的前一交易日净值 1.000 元计算，溢价为 8%。若同一时刻的份额参考净值（IOPV）为 1.070 元，按（1.080 ÷ 1.070 − 1）× 100% 计算，盘中估算溢价约为 0.93%。</p>
        <p className={styles.note}>对比前先核对<strong>基金代码、币种、报价时点和净值日期</strong>。跨境 ETF 的底层市场休市时，参考净值可能沿用部分资产的上次收盘价。盘中参考净值是估算，正式结果以基金管理人披露的净值为准。</p>
        <div className={styles.readMore}>
          <LearningLink href={getArticleRoute({ id: "etf-premium-nav" })}>看真实数据怎样复算溢价</LearningLink>
        </div>
      </LearningLesson>

      <LearningLesson id="channels" title="按现有账户找购买教程" icon={Landmark} tone="blue">
        <p className={styles.lead}>已有券商账户，先核对市场权限、基金代码和下单费用。通过基金销售平台申购时，先看份额类别、申购限额和确认规则。</p>
        <div className={styles.readMore}>
          <LearningLink href={getArticleRoute({ id: "qqq-buying-walkthrough" })}>看纳指基金购买实操</LearningLink>
        </div>
      </LearningLesson>
    </LearningPage>
  );
}
