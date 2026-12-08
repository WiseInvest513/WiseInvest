import { ToolFrame, ToolHeading } from "../tool-frame";
import { ApyCalculator } from "@/components/tools/ApyCalculator";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "APY 计算器 - Wise Invest",
  description: "计算年化收益率和复利效果",
};

export default function ApyCalculatorPage() {
  return (
    <ToolFrame>
      <ToolHeading title="APY 计算器" description="计算年化收益率与复利效果。" />
      <ApyCalculator />
    </ToolFrame>
  );
}
