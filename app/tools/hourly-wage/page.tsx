import { ToolFrame, ToolHeading } from "../tool-frame";
import { HourlyWageRevealer } from "@/components/tools/HourlyWageRevealer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "打工人时薪真相 - Wise Invest",
  description: "将月薪转换为时薪，揭示时间的真实价值（5个场景对比）",
};

export default function HourlyWagePage() {
  return (
    <ToolFrame>
      <ToolHeading title="时薪计算器" description="把月薪和工作时间换算成时薪。" />
      <HourlyWageRevealer />
    </ToolFrame>
  );
}
