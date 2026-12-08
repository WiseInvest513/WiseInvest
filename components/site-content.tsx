import type { ReactNode } from "react";
import styles from "./editorial-surface.module.css";

export function SiteContent({ children }: { children: ReactNode }) {
  return (
    <main className={`flex-1 ${styles.interior}`} data-wise-interior="">
      {children}
    </main>
  );
}
