import type { ReactNode } from "react";
import styles from "./editorial-surface.module.css";

export function EditorialSurface({
  section,
  children,
}: {
  section: "articles" | "perks" | "changelog";
  children: ReactNode;
}) {
  return (
    <div
      className={styles.surface}
      data-editorial-section={section}
      data-article-appearance={section === "articles" ? "silver" : undefined}
    >
      {children}
    </div>
  );
}
