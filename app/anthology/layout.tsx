import type { ReactNode } from "react";
import styles from "./anthology.module.css";

export default function AnthologyLayout({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
