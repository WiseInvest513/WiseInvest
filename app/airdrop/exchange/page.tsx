import { Gift } from "lucide-react";
import { ExchangeAirdrop } from "@/components/tools/ExchangeAirdrop";
import { MarketPageHeader } from "@/components/market-page-header";
import styles from "@/components/market-page-header.module.css";

export const metadata = {
  title: "交易所空投追踪",
  alternates: { canonical: "/airdrop/exchange" },
  openGraph: { url: "/airdrop/exchange" },
};

export default function ExchangeAirdropPage() {
  return (
    <div className={styles.page}>
      <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-5 md:px-6 md:py-7">
        <MarketPageHeader
          icon={<Gift />}
          tone="orange"
          title="交易所空投追踪"
          description="实时监控 Binance Launchpool/Megadrop 和 OKX Jumpstart 最新公告"
        />
        <ExchangeAirdrop />
      </div>
    </div>
  );
}
