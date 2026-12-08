import Link from "next/link";
import { FileSearch } from "lucide-react";
import styles from "./status-page.module.css";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <span className={styles.tile}><FileSearch size={21} aria-hidden /></span>
        <h1>页面未找到</h1>
        <p>您访问的页面不存在。</p>
        <div className={styles.actions}>
          <Link className={`${styles.action} ${styles.primary}`} href="/">返回首页</Link>
          <Link className={styles.action} href="/tools">查看工具</Link>
        </div>
      </section>
    </div>
  );
}
