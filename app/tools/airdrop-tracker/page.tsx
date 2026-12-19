import { ToolFrame, ToolHeading } from "../tool-frame";
import { AirdropTracker } from "@/components/tools/AirdropTracker";
import { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/airdrop" },
  openGraph: { url: "/airdrop" },
  title: "空投查询器 - Wise Invest",
  description: "追踪和查询加密空投项目机会",
};

export default function AirdropTrackerPage() {
  return (
    <ToolFrame>
      <ToolHeading title="空投查询器" description="浏览空投项目并查询钱包地址。" />
      <AirdropTracker />
    </ToolFrame>
  );
}
