import Link from "next/link";
import { FileText } from "lucide-react";
import styles from "../../status-page.module.css";

export default function ArticlePage() {
  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <span className={styles.tile}><FileText size={21} aria-hidden /></span>
        <h1>文章系统重建中</h1>
        <div className={styles.actions}>
          <Link className={`${styles.action} ${styles.primary}`} href="/articles">前往文章中心</Link>
          <Link className={styles.action} href="/">返回首页</Link>
        </div>
      </section>
    </div>
  );
}
