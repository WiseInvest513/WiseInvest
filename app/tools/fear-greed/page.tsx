import { ToolFrame, ToolHeading } from "../tool-frame";
import { FearGreedIndex } from "@/components/tools/FearGreedIndex";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "贪婪恐慌指数 - Wise Invest",
  description: "实时查看加密货币市场的情绪指标",
};

export default function FearGreedPage() {
  return (
    <ToolFrame>
      <ToolHeading title="贪婪恐慌指数" description="查看加密资产市场情绪与历史读数。" />
      <FearGreedIndex />
    </ToolFrame>
  );
}
