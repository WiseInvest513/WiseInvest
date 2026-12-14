import { ToolFrame } from "../tool-frame";
import { ContractCalculator } from "@/components/tools/ContractCalculator";
import { getArticleRoute } from "@/lib/article-routes";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "合约交易计算器：保证金、盈亏、杠杆和强平价格 - Wise Invest",
  description: "Wise Invest 合约交易计算器，用于计算合约保证金、杠杆倍数、盈亏、收益率和强平价格，辅助交易前风险评估。",
  keywords: ["合约计算器", "强平价格计算", "保证金计算", "杠杆交易", "合约盈亏", "币圈合约", "风险控制"],
  alternates: {
    canonical: "https://www.wise-invest.org/tools/contract-calculator",
  },
  openGraph: {
    title: "合约交易计算器 - Wise Invest",
    description: "计算保证金、盈亏、杠杆和强平价格。",
    url: "https://www.wise-invest.org/tools/contract-calculator",
    type: "website",
  },
};

export default function ContractCalculatorPage() {
  return (
    <ToolFrame>
      <ContractCalculator lessonHref={getArticleRoute({ id: "crypto-spot-futures" })} />
      <section className="mx-auto mt-8 max-w-3xl space-y-3 px-4 pb-8 text-sm leading-6 text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">结果怎么看，逐仓和全仓差在哪？</h2>
        <p>
          页面算出的保证金，可以理解成这笔仓位先垫进去的本金；盈亏和收益率会跟着现价或你填的目标价变。强平价是风险参考线，不是下单保证。逐仓多半只用这一笔保证金扛波动；全仓会把更大范围的可用余额算进去，单笔不容易立刻打掉，但极端行情可能牵连更多资金。实际规则以交易所为准。
        </p>
        <p>
          还分不清现货和合约时，先读
          {" "}
          <a className="text-foreground underline underline-offset-2" href={getArticleRoute({ id: "crypto-spot-futures" })}>
            现货与合约区别
          </a>
          ，再回计算器估一笔自己亏得起的仓位。
        </p>
      </section>
    </ToolFrame>
  );
}
