import { ArrowRight, ArrowUpRight, CalendarDays, ChartPie, ChevronRight, Globe2, Landmark, MapPin, Megaphone, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { authors } from "@/lib/anthology/catalog";
import { getArticleRoute } from "@/lib/article-routes";
import { changelogEntries, formatChangelogDate, getChangelogPath } from "@/lib/changelog";
import { wiseDestinations } from "@/lib/wise-sites";
import { bankServices } from "./perk/data";
import styles from "./home-links.module.css";

const shortcuts = [
  { name: "名人持仓", href: wiseDestinations.holdings.url, detail: "对比季度持仓", Icon: ChartPie, tone: "green" },
  { name: wiseDestinations.ipo.name, href: wiseDestinations.ipo.url, detail: "美股、港股与 A 股", Icon: CalendarDays, tone: "orange" },
  { name: bankServices.hongKong.title, href: bankServices.hongKong.href, detail: "比较港卡开户条件", Icon: Landmark, tone: "blue" },
  { name: bankServices.witness.title, href: bankServices.witness.href, detail: "查询内地指定网点", Icon: MapPin, tone: "green" },
];

export function HomeSites() {
  return (
    <nav id="home-sites" className={styles.shortcuts} aria-label="常用入口">
      <Link href={wiseDestinations.anthology.url} prefetch={false} className={styles.library}>
        <span className={styles.portraits} aria-hidden="true">
          {authors.map(({ id }) => (
            <Image key={id} src={`/images/anthology/${id}.png`} width={36} height={36} alt="" />
          ))}
        </span>
        <span className={styles.copy}>
          <strong>{wiseDestinations.anthology.name}</strong>
          <span>{authors.map(author => author.id === "munger" ? "芒格" : author.name).join(" · ")}</span>
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
      {shortcuts.map(({ name, href, detail, Icon, tone }) => {
        const external = !href.startsWith("/");
        const Arrow = external ? ArrowUpRight : ChevronRight;
        const content = (
          <>
            <span className={styles.icon}><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
            <span className={styles.copy}><strong>{name}</strong><span>{detail}</span></span>
            <Arrow size={15} aria-hidden="true" />
          </>
        );
        return external ? (
          <a key={href} href={href} className={styles.shortcut} data-sample-tone={tone} target="_blank" rel="noopener noreferrer">
            {content}<span className="sr-only">（在新标签页打开）</span>
          </a>
        ) : (
          <Link key={href} href={href} className={styles.shortcut} data-sample-tone={tone} prefetch={false}>{content}</Link>
        );
      })}
    </nav>
  );
}

export function HomeUpdates() {
  const latestUpdate = changelogEntries[0];
  return (
    <section aria-label="更多服务与更新">
      <div className={styles.resources}>
        <Link href={getArticleRoute({ id: "overseas-mobile-basics" })} prefetch={false}>
          <Smartphone size={17} aria-hidden="true" />SIM 卡与 eSIM 教程
        </Link>
        <Link href="/website" prefetch={false}>
          <Globe2 size={17} aria-hidden="true" />网站与服务 <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {latestUpdate && (
        <Link href={getChangelogPath(latestUpdate.slug)} prefetch={false} className={styles.siteUpdate} data-list-lift="card">
          <span className={styles.updateLabel}>
            <span className={styles.updateIcon}><Megaphone size={20} aria-hidden="true" /></span>
            最近更新
            <span className={styles.version}>v{latestUpdate.version}</span>
          </span>
          <strong className={styles.updateTitle}>{latestUpdate.navigationTitle}</strong>
          <time dateTime={latestUpdate.date}>{formatChangelogDate(latestUpdate.date, false)}</time>
          <span className={styles.updateAction}>查看详情 <ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
      )}
    </section>
  );
}
