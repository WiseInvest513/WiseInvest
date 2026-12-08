import { ToolFrame, ToolHeading } from "../tool-frame";
import { RoiCalculator } from "@/components/tools/RoiCalculator";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "财富时光机 - Wise Invest",
  description: "时光倒流：看看如果X年前投资现在会有多少钱",
};

export default function RoiCalculatorPage() {
  return (
    <ToolFrame>
      <ToolHeading title="历史投资收益计算器" description="比较资产在不同持有时间内的历史表现。" />
      <RoiCalculator />
    </ToolFrame>
  );
}
