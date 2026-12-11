import { Check, ClipboardList, Clock3, Link2, ReceiptText, Wallet } from "lucide-react";
import styles from "./crypto-learning.module.css";
import { LearningLesson, LearningLink, LearningPage, learningMetadata, type LearningPageContent } from "@/app/learning-page";
import { getArticleRoute } from "@/lib/article-routes";
import { getSeriesOverviewHref } from "@/lib/article-series";
import { getCategoryHref } from "@/lib/article-taxonomy";
import { cryptoLearningHref } from "@/lib/crypto-learning";

export const metadata = learningMetadata(
  cryptoLearningHref,
  "加密资产实操导读｜现货成交、USDT 转账与到账核对",
  "跟着一笔虚构的 100 USDT，看清交易所成交单、链上交易记录和接收平台的充值记录。按操作查阅现货下单和转账排查教程。",
);

const content = {
  href: cryptoLearningHref,
  breadcrumb: "加密资产实操",
  title: "加密实操从哪开始？",
  answer: <>在交易所买入或转出加密资产时，先分清<strong>成交、链上确认和平台入账</strong>。买入后，先在交易所看成交单。提币发到链上后，用交易哈希（TxID）去对应网络查转账。转给另一家交易所时，再查它的充值记录和可用余额。</>,
  roles: [
    { label: "成交单", explanation: "核对实际买到了多少、扣了多少费用" },
    { label: "TxID", explanation: "在对应网络核对转账记录" },
    { label: "充值记录", explanation: "确认收款平台何时记入余额" },
  ],
  diagram: {
    title: <><span>100 USDT</span> 到哪了？</>,
    caption: "假设在 A 交易所买入，再转到 B 交易所，暂不计手续费。",
    steps: [
      { title: "在 A 交易所买入", location: "A 交易所 · 成交记录", icon: ReceiptText, tone: "blue", field: "买入数量", value: "100 USDT", explanation: "这笔买入记在 A 的现货账户里。接下来向 B 提币，才会产生链上转账。" },
      { title: "查到链上确认", location: "区块浏览器 · 交易详情", icon: Link2, tone: "green", field: "交易状态", value: "已确认", statusIcon: Check, explanation: "用 TxID 查看这笔转账的网络、收款地址和金额。" },
      { title: "等 B 交易所记账", location: "B 交易所 · 充值记录", icon: Wallet, tone: "orange", field: "充值状态", value: "待入账", statusIcon: Clock3, explanation: "交易已在链上确认。B 还要按自己的充值要求处理这笔入账。" },
    ],
    note: "以 B 的充值明细和可用余额判断资金什么时候能用。",
  },
  actions: [
    { label: "按操作找教程", href: "#crypto-practice" },
    { label: "转账没到账怎么查", href: "#deposit-status" },
  ],
  next: {
    description: "主站有完整实操系列，WiseTicks 可以按学习路线继续练习看行情、算成本。",
    links: [
      { label: "加密从 0 到 1", href: getSeriesOverviewHref("crypto-basics") },
      { label: "全部加密文章", href: getCategoryHref("crypto") },
      { label: "到 WiseTicks 继续学加密", href: "https://www.wise-etf.com/learn/crypto" },
    ],
  },
} satisfies LearningPageContent;

const depositChecks = [
  { stage: "提币单", title: "只有订单号，先查发送端", explanation: "订单号用来在发送平台查提币进度。还没有 TxID 时，先看平台是否仍在处理，或者走的是平台内部划转。" },
  { stage: "链上", title: "有 TxID，去对应网络查交易", explanation: "在区块浏览器查代币转移明细，逐项核对币种、完整收款地址和金额。交易执行成功后，确认数还可能低于收款平台的要求。" },
  { stage: "充值单", title: "链上记录正确，再查收款平台", explanation: "在收款平台查币种与网络是否支持、净到账金额是否达到最低充值额，以及备注（Memo）是否填写正确。条件都符合、余额仍未更新时，把 TxID 和充值记录交给官方客服核查。" },
] as const;

export default function CryptoLearningPage() {
  return (
    <LearningPage content={content}>
      <LearningLesson id="crypto-practice" title="第一次买币或转币，先核对什么？" icon={ClipboardList} tone="blue">
        <div className={styles.custody}>
          <div>
            <h3><ReceiptText size={18} aria-hidden="true" />第一次下现货单</h3>
            <p>先确认交易对和可用余额。提交后查成交数量、均价和费用，看看订单是等待、部分成交还是已全部成交。</p>
            <LearningLink href={getArticleRoute({ id: "crypto-first-spot-trade" })}>看第一笔现货买卖教程</LearningLink>
          </div>
          <div>
            <h3><Link2 size={18} aria-hidden="true" />准备从交易所转出</h3>
            <p>先打开收款页面，再回提币页面选择同一币种和网络。核对完整地址、必填备注，以及扣费后的净到账金额。</p>
            <LearningLink href={getArticleRoute({ id: "crypto-transfer-basics" })}>看转币前的网络与地址核对</LearningLink>
          </div>
        </div>
      </LearningLesson>

      <LearningLesson id="deposit-status" title="USDT 链上显示成功，为什么还没到账？" icon={Link2} tone="green">
        <p className={styles.lead}>沿着发送记录、链上明细和充值记录查，先确定余额停在哪一步。即使看到了「成功」，也要看它来自哪个页面。</p>
        <ol className={styles.checks}>
          {depositChecks.map(({ stage, title, explanation }) => (
            <li key={stage}>
              <span className={styles.checkStage}>{stage}</span>
              <div><h3>{title}</h3><p>{explanation}</p></div>
            </li>
          ))}
        </ol>
        <LearningLink href={getArticleRoute({ id: "crypto-explorer-reading" })}>看 TxID 与到账排查的完整示例</LearningLink>
      </LearningLesson>
    </LearningPage>
  );
}
