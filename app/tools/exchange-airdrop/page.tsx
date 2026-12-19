import { ToolFrame, ToolHeading } from "../tool-frame";
import { ExchangeAirdrop } from "@/components/tools/ExchangeAirdrop";
import { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/airdrop/exchange" },
  openGraph: { url: "/airdrop/exchange" },
  title: "交易所空投追踪 - Wise Invest",
  description: "实时监控 Binance Launchpool/Megadrop 和 OKX Jumpstart 公告",
};

export default function ExchangeAirdropPage() {
  return (
    <ToolFrame>
      <ToolHeading title="交易所空投追踪" />
      <ExchangeAirdrop />
    </ToolFrame>
  );
}
