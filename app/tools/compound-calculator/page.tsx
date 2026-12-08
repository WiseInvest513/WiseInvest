import { ToolFrame, ToolHeading } from "../tool-frame";
import { CompoundInterestCalc } from "@/components/tools/CompoundInterestCalc";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "复利计算器 - Wise Invest",
  description: "计算复利投资收益，支持多种投资场景",
};

export default function CompoundCalculatorPage() {
  return (
    <ToolFrame wide>
      <ToolHeading
        title="复利计算器"
        description="调整本金、定投金额和年化收益率，查看每年的投入与复利收益。"
      />
      <CompoundInterestCalc editorial />
    </ToolFrame>
  );
}
