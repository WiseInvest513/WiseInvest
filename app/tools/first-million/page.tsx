import { ToolFrame, ToolHeading } from "../tool-frame";
import { FirstMillion } from "@/components/tools/FirstMillion";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "第一桶金倒计时 - Wise Invest",
  description: "计算需要多长时间才能存到100万（复利计算）",
};

export default function FirstMillionPage() {
  return (
    <ToolFrame>
      <ToolHeading title="第一桶金倒计时" description="估算达到目标金额所需的时间。" />
      <FirstMillion />
    </ToolFrame>
  );
}
