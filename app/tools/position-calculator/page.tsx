import { ToolFrame, ToolHeading } from "../tool-frame";
import { PositionCalculator } from "@/components/tools/PositionCalculator";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "仓位管理计算器 - Wise Invest",
  description: "根据风险承受能力计算合适的仓位大小和止损",
};

export default function PositionCalculatorPage() {
  return (
    <ToolFrame>
      <ToolHeading title="仓位管理计算器" description="按风险预算和止损水平估算仓位。" />
      <PositionCalculator />
    </ToolFrame>
  );
}
