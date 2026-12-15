import Link from "next/link";
import { ArrowRight, BookOpenText, CalendarClock, Copy, Megaphone, Sparkles } from "lucide-react";
import { getAccountSiteUpdates, type AccountSiteUpdate } from "@/lib/account-site-updates";
import styles from "./account-site-updates.module.css";

const labels: Record<AccountSiteUpdate["kind"], string> = {
  published: "新发布",
  updated: "已更新",
  planned: "准备中",
  benefit: "当期福利",
  vip: "VIP 动态",
};

function UpdateLink({ item }: { item: AccountSiteUpdate }) {
  const Icon = item.kind === "planned" ? CalendarClock : item.kind === "benefit" || item.kind === "vip" ? Sparkles : BookOpenText;
  return (
    <li>
      <Link className={styles.item} href={item.href} data-list-lift="row">
        <span className={styles.itemIcon} data-kind={item.kind}><Icon size={16} aria-hidden="true" /></span>
        <span className={styles.body}>
          <span className={styles.meta}>
            {item.kind === "vip" && !item.date ? "VIP 服务" : labels[item.kind]}
            {item.date && <time dateTime={item.date}>{item.date.slice(5).replace("-", "/")}</time>}
          </span>
          <strong>{item.title}</strong>
          {item.summary && <span className={styles.summary}>{item.summary}</span>}
          {item.audience && <span className={styles.audience}>适合{item.audience}</span>}
        </span>
        <ArrowRight size={15} className={styles.arrow} aria-hidden="true" />
      </Link>
    </li>
  );
}

export function AccountUpdatesPanel({ copyHref }: { copyHref: string }) {
  const { recent, upcoming, benefit, vip } = getAccountSiteUpdates();
  const published = recent.slice(0, 2);
  const highlights = [vip, benefit, ...upcoming].filter(item => item !== null).slice(0, 3);
  if (!published.length && !highlights.length) return null;

  return (
    <section className={styles.panel} aria-labelledby="site-updates-heading">
      <header className={styles.header}>
        <div className={styles.heading}><Megaphone size={18} aria-hidden="true" /><h2 id="site-updates-heading">网站动态</h2></div>
        <div className={styles.headingActions}>
          <Link href="/changelog" className={styles.headingLink} prefetch={false}>查看更新历史<ArrowRight size={14} aria-hidden="true" /></Link>
          <Link href={copyHref} className={styles.headingLink}><Copy size={14} aria-hidden="true" />复制更新文案</Link>
        </div>
      </header>
      <div className={styles.columns}>
        {published.length > 0 && <ul aria-label="最近发布与更新">{published.map(item => <UpdateLink key={item.href} item={item} />)}</ul>}
        {highlights.length > 0 && <ul aria-label="福利和后续内容">{highlights.map(item => <UpdateLink key={item.href} item={item} />)}</ul>}
      </div>
    </section>
  );
}
