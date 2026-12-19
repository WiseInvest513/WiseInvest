import { Radar } from "lucide-react";
import { AirdropTracker } from "@/components/tools/AirdropTracker";
import { MarketPageHeader } from "@/components/market-page-header";
import styles from "@/components/market-page-header.module.css";

export const metadata = {
  title: "空投雷达",
  alternates: { canonical: "/airdrop" },
  openGraph: { url: "/airdrop" },
};

export default function AirdropPage() {
  return (
    <div className={styles.page}>
      <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-5 md:px-6 md:py-7">
        <MarketPageHeader
          icon={<Radar />}
          title="空投雷达"
          description="追踪和管理你的空投机会，不错过任何潜在收益"
        />
        <AirdropTracker />
      </div>
    </div>
  );
}
