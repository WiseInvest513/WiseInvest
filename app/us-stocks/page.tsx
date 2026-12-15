import {
  Check, ClipboardList, Clock3, ReceiptText, Wallet,
} from "lucide-react";
import { LearningLesson, LearningLink, LearningPage, learningMetadata, type LearningPageContent } from "@/app/learning-page";
import styles from "@/app/crypto/crypto-learning.module.css";
import { getArticleRoute } from "@/lib/article-routes";
import { getSeriesOverviewHref } from "@/lib/article-series";
import { getCategoryHref } from "@/lib/article-taxonomy";
import { usStocksLearningHref } from "@/lib/topic-learning";

const accountGuide = getArticleRoute({ id: "us-stock-start" });
const buyingPowerGuide = getArticleRoute({ id: "us-stock-account-basics" });
const firstOrderGuide = getArticleRoute({ id: "us-stock-first-order" });
const earningsGuide = getArticleRoute({ id: "us-earnings-reading" });

export const metadata = learningMetadata(
  usStocksLearningHref,
  "美股下单后怎么确认成交？第一笔订单导读",
  "第一次买美股，先核对交易权限和可用资金，再用一笔 2 股限价单看懂挂单、部分成交与撤单，确认实际买到了几股。",
);

const content = {
  href: usStocksLearningHref,
  breadcrumb: "美股入门",
  title: "美股下单后，怎么看成交？",
  answer: <>先通过支持美股交易的证券账户完成开户和入金，确认<strong>交易权限和可用资金</strong>，再核对证券代码、股数、订单类型和有效期。提交以后，去<strong>成交明细和持仓</strong>确认实际买到了几股、花了多少钱。</>,
  roles: [
    { label: "账户", explanation: "确认能交易什么、能用多少资金" },
    { label: "委托", explanation: "给券商的交易指令" },
    { label: "成交", explanation: "实际买入的股数、价格和费用" },
  ],
  diagram: {
    title: <>一笔 <span>2 股</span>的限价单</>,
    caption: "假设可用现金 250 美元，委托买入 2 股虚构股票，每股限价 100 美元。",
    steps: [
      {
        title: "提交委托", location: "订单详情 · 买入限价单", icon: ClipboardList, tone: "blue",
        field: "已成交", value: "0 / 2 股",
        explanation: "假设可成交的卖价为 100.10 美元，高于买入限价，委托继续等待。",
      },
      {
        title: "只成交一股", location: "成交明细 · 订单继续等待", icon: Clock3, tone: "orange",
        field: "已成交", value: "1 / 2 股",
        explanation: "后来以 99.95 美元买到 1 股，剩余 1 股仍在挂单。",
      },
      {
        title: "剩余委托撤销", location: "订单终态 · 持仓增加", icon: ReceiptText, tone: "green",
        field: "最终买入", value: "1 股", statusIcon: Check,
        explanation: "券商确认剩余 1 股取消，已成交的 1 股保留，本金 99.95 美元，费用另计。",
      },
    ],
    note: "撤单申请发出后，余单仍可能先成交。以最终订单状态和成交明细为准。",
  },
  actions: [
    { label: "下单前后核对什么", href: "#first-order" },
    { label: "继续学习", href: "#continue-learning" },
  ],
  next: {
    description: "按顺序读主站教程，也可以到 WiseTicks 结合行情与公司数据继续学习。",
    links: [
      { label: "美股从 0 到 1", href: getSeriesOverviewHref("us-stock-zero-to-one") },
      { label: "全部美股文章", href: getCategoryHref("us-stocks") },
      { label: "到 WiseTicks 继续学美股", href: "https://www.wise-etf.com/learn/stocks" },
    ],
  },
} satisfies LearningPageContent;

export default function UsStocksLearningPage() {
  return (
    <LearningPage content={content}>
      <LearningLesson id="first-order" title="下单前后，重点核对什么？" icon={ClipboardList} tone="blue">
        <p className={styles.lead}>确认美股交易权限已开通，再检查订单里的数量单位是股数还是金额，以及现金能否覆盖预计本金和费用。成交后，在成交明细核对股数、均价和实际费用，再去持仓确认数量变化。想重下订单时，先查看上一笔还有没有未成交的委托。</p>
        <div className={styles.readMore}>
          <LearningLink href={accountGuide}>看开户与资金流程</LearningLink>
          <LearningLink href={firstOrderGuide}>看第一笔美股订单教程</LearningLink>
          <LearningLink href={earningsGuide}>看美股财报阅读教程</LearningLink>
          <LearningLink href="/market-calendar">查看本周财报和经济数据日历</LearningLink>
        </div>
      </LearningLesson>
      <LearningLesson id="buying-power" title="账户有资金，为什么下不了美股买单？" icon={Wallet} tone="orange">
        <p className={styles.lead}>账户总资产可能包含持仓市值。遇到「购买力不足」或委托被拒，先看订单的具体提示，再查这三项。</p>
        <ol className={styles.checks}>
          <li>
            <span className={styles.checkStage}>币种</span>
            <div>
              <h3>展开现金明细</h3>
              <p>首页可能用美元显示总资产，现金实际仍是港币。核对订单的结算币种和券商的换汇规则。</p>
            </div>
          </li>
          <li>
            <span className={styles.checkStage}>可用金额</span>
            <div>
              <h3>查看资金状态和已有挂单</h3>
              <p>入金可能仍在处理，卖出款也可能尚未结算。已有挂单可能占用一部分额度，以当前账户标明的可交易金额为准。</p>
            </div>
          </li>
          <li>
            <span className={styles.checkStage}>订单</span>
            <div>
              <h3>核对预计费用和拒绝原因</h3>
              <p>把股数、报价和预计费用一起核对。金额够却仍被拒时，按提示查该证券的交易权限、订单参数或交易时段。</p>
            </div>
          </li>
        </ol>
        <div className={styles.readMore}>
          <LearningLink href={buyingPowerGuide}>用账户账本看懂现金和购买力</LearningLink>
        </div>
      </LearningLesson>
    </LearningPage>
  );
}
