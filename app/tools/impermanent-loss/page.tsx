import { ToolFrame, ToolHeading } from "../tool-frame";
import { ImpermanentLoss } from "@/components/tools/ImpermanentLoss";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "无常损失计算器 - Wise Invest",
  description: "计算流动性挖矿中的无常损失",
};

export default function ImpermanentLossPage() {
  return (
    <ToolFrame wide>
      <ToolHeading title="无常损失计算器" description="对照持有与提供流动性的估算结果。" />
      <ImpermanentLoss />
    </ToolFrame>
  );
}
