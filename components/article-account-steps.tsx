import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { getArticleRoute } from "@/lib/article-routes";
import styles from "./article-account-steps.module.css";

type AccountGuide = {
  title: string;
  rows: [string, ReactNode][];
  sources: [string, string][];
};

const guides: Record<string, AccountGuide> = {
  "bit-comparison": {
    title: "买 400 美元碎股，拆成四单贵多少？",
    rows: [
      ["一笔买完", <>假设每次成交股价都高于 400 美元，每笔都不足一股。只算 BIT 碎股使用费，400 美元 × 0.99% = 3.96 美元，按单笔上限收 <b>0.99 美元</b>。</>],
      ["每周买一次", <>分四次各买 100 美元，每笔收 0.99 美元，合计 <b>3.96 美元</b>，多付 <b>2.97 美元</b>。已有券商账户，可以调出同样四笔碎股的交割单，把交易费、换汇和入金费用加起来，再和 BIT 的总成本比。</>],
      ["钱包有余额", <>USDT 到了 BIT 钱包，购买力却没增加？先<a style={{ whiteSpace: "nowrap" }} href={getArticleRoute({ id: "bit-account-guide" }) + "#h-30"}>划转到证券账户</a>，再查入账记录和可用购买力。原教程截图里的福利任务按证券账户累计入金计算，只到钱包时仍显示未达标。</>],
    ],
    sources: [
      ["BIT 碎股收费规则", "https://www.bit.com/zh/helpcenter/articles/14296382"],
      ["美股入金方式", "https://www.bit.com/zh/helpcenter/articles/15859756"],
    ],
  },
  "claude-how-to-subscribe": {
    title: "Claude 续费后又显示 Free，去哪里查？",
    rows: [
      ["网页订阅", <>打开 Settings → Billing，在 Invoices 里找到这次续费的账单，点 View。核对账单日期，别把上期收据当成这期的。若本期扣款失败，在 Billing 更新付款方式，再核对本期账单和账户套餐。</>],
      ["手机商店订阅", "看上次收据的开票方。Apple 或 Google 收的款，就回对应商店查订阅状态、付款方式和下次扣款日，先别在网页再买一份。"],
      ["只想用这期", <>从原购买渠道取消，至少在下次账单日前 <b>24 小时</b>办好。取消后，本期到期前仍可使用付费功能。</>],
    ],
    sources: [
      ["查账单和付款方式", "https://support.claude.com/en/articles/8325618-paid-plan-billing-faqs"],
      ["按购买渠道取消续订", "https://support.claude.com/en/articles/8325617-cancel-your-pro-max-or-ultra-subscription"],
    ],
  },
  "kraken-guide": {
    title: "海妖注册好了，下一步怎么走？",
    rows: [
      ["还在审核", <>回 <a href="#h-1">实名认证</a> 查看是否要补材料。通过后，先看自己账户开放了哪些入金方式和剩余额度。</>],
      ["准备入金", <>手里有币，去 <a href="#h-5">加密入金</a> 对照币种、网络和最低金额。用本人银行账户汇款，去 <a href="#h-6">现金入金</a> 核对同名要求和页面指定的汇款附言。</>],
      ["余额已到账", <>想 <a href="#h-14">买卖现货</a>，在 Kraken Pro 选好交易对，查看 Funds 的可用余额。数字比总余额少，先查未成交的挂单。准备 <a href="#h-7">提到银行</a>，就看提现页的可提金额和费用。</>],
    ],
    sources: [
      ["Kraken 出入金额度", "https://support.kraken.com/articles/deposit-and-withdrawal-limits"],
      ["核对下单可用余额", "https://support.kraken.com/articles/360000670903-how-to-see-balances-available-for-new-orders"],
    ],
  },
};

export function ArticleAccountSteps({ articleId }: { articleId: string }) {
  if (!Object.hasOwn(guides, articleId)) return null;
  const guide = guides[articleId];
  return (
    <aside className={styles.steps} aria-label={guide.title} data-account-steps={articleId} data-reading-chrome>
      <strong className={styles.title}>{guide.title}</strong>
      <dl>
        {guide.rows.map(([label, content]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{content}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.sources}>
        {guide.sources.map(([label, href]) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            {label}<ArrowUpRight size={14} aria-hidden />
          </a>
        ))}
      </div>
    </aside>
  );
}
