import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, NotebookPen } from "lucide-react";
import { MARKET_CALENDAR_PATH, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import styles from "./market-switch.module.css";

type MarketSwitchProps = {
  active: "calendar" | "daily";
  nested?: boolean;
  children?: ReactNode;
};

export function MarketSwitch({ active, nested, children }: MarketSwitchProps) {
  const current = nested ? "location" : "page";
  return (
    <div className={styles.bar}>
      <nav className={styles.switcher} aria-label="市场栏目切换">
        <Link href={MARKET_CALENDAR_PATH} aria-current={active === "calendar" ? current : undefined}>
          <CalendarDays aria-hidden size={20} />市场关注日历
        </Link>
        <Link href={MARKET_DAILY_PATH} aria-current={active === "daily" ? current : undefined}>
          <NotebookPen aria-hidden size={20} />学习市场手记
        </Link>
      </nav>
      {children}
    </div>
  );
}
