import type { ReactNode } from "react";
import styles from "./market-page-header.module.css";

type MarketPageHeaderProps = {
  icon: ReactNode;
  title: string;
  description: string;
  tone?: "blue" | "orange" | "green" | "red";
  context?: ReactNode;
};

export function MarketPageHeader({ icon, title, description, tone = "blue", context }: MarketPageHeaderProps) {
  return (
    <header className={styles.hero} data-sample-tone={tone}>
      <span className={styles.icon} aria-hidden>{icon}</span>
      <div className={styles.text}>
        {context && <div className={styles.context}>{context}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  );
}
