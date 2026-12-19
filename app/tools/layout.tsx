import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import styles from "./tool-appearance.module.css";

// Next resolves ./ against metadataBase and the current pathname, without filters.
// A fixed /tools URL here would also be inherited by every individual calculator.
export const metadata: Metadata = {
  title: `投资工具箱 - ${siteConfig.name}`,
  description: "用复利、补仓和仓位计算器测算投资成本与收益，查看定投区间和市场情绪。",
  openGraph: {
    title: `投资工具箱 - ${siteConfig.name}`,
    description: "复利计算、补仓成本、仓位管理、合约计算与市场数据。",
    url: "./",
  },
  alternates: {
    canonical: "./",
  },
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <div className={styles.workspace} data-wise-tool>{children}</div>;
}
