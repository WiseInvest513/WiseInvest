"use client";

import { useEffect } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./status-page.module.css";

export default function Error({ error, reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Error:", error);
  }, [error]);

  return (
    <div className={styles.page}>
      <section className={styles.card} role="alert">
        <span className={styles.tile}><CircleAlert size={21} aria-hidden /></span>
        <h1>页面暂时无法加载</h1>
        <p>{error.message || "发生了一个意外错误"}</p>
        {error.digest && <code>错误 ID {error.digest}</code>}
        <div className={styles.actions}>
          <button type="button" className={`${styles.action} ${styles.primary}`} onClick={reset}>重试</button>
        </div>
      </section>
    </div>
  );
}
