"use client";

import { CircleAlert } from "lucide-react";
import { A7sScripts } from "@/components/a7s-scripts";
import styles from "./status-page.module.css";

export default function GlobalError({ error, reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-CN">
      <head><A7sScripts /></head>
      <body className={styles.rootError}>
        <div className={styles.page}>
          <section className={styles.card} role="alert">
            <span className={styles.tile}><CircleAlert size={21} aria-hidden /></span>
            <h1>应用程序暂时无法加载</h1>
            <p>{error.message || "应用程序发生了严重错误"}</p>
            {error.digest && <code>错误 ID {error.digest}</code>}
            <div className={styles.actions}>
              <button type="button" className={`${styles.action} ${styles.primary}`} onClick={reset}>重试</button>
            </div>
          </section>
        </div>
      </body>
    </html>
  );
}
