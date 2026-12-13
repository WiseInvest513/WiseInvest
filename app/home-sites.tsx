import { ArrowRight, ArrowUpRight, Globe2, History } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { articleCategoryIcons } from "@/lib/article-icons";
import { getArticleRoute } from "@/lib/article-routes";
import { changelogEntries, getChangelogPath } from "@/lib/changelog";
import { wiseSites } from "@/lib/wise-sites";
import styles from "./home-links.module.css";

const featuredSites = [
  { name: "Wise IPO", description: "查港股、美股、A 股的新股日历", tone: "red" },
  { name: "Wise Hold", description: "查看机构与名人披露的持仓", tone: "green" },
  { name: "Wise Witness", description: "对比跨境银行与见证开户流程", tone: "orange" },
].flatMap((feature) => {
  const site = wiseSites.find(({ name }) => name === feature.name);
  if (!site?.url || site.comingSoon) return [];
  return [{ ...feature, href: site.url, icon: site.icon, external: true }];
});

const featuredLinks = [
  ...featuredSites,
  {
    name: "SIM 卡与 eSIM 教程",
    description: "境外手机号、实体卡与旅行流量",
    href: getArticleRoute({ id: "overseas-mobile-basics" }),
    icon: articleCategoryIcons.simcard,
    tone: "blue",
    external: false,
  },
];

export function HomeSites() {
  const latestUpdate = changelogEntries[0];
  return (
    <section className={styles.section} aria-labelledby="home-sites">
      <header className={styles.heading}>
        <h2 id="home-sites">
          <span data-site-tile="" data-sample-tone="blue"><Globe2 aria-hidden="true" /></span>
          其他网站
        </h2>
        <Link href="/website" prefetch={false} className={styles.sectionLink}>
          全部网站 <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>
      <ul className={styles.sitesGrid}>
        {featuredLinks.map(({ name, description, href, icon, tone, external }) => {
          const Arrow = external ? ArrowUpRight : ArrowRight;
          const linkProps = { href, className: styles.site, "data-sample-tone": tone };
          const content = (
            <>
              <span className={styles.siteArtwork}>
                <Image src={icon} alt="" width={44} height={44} className={styles.siteIcon} unoptimized />
              </span>
              <span className={styles.siteCopy}>
                <strong>{name}</strong>
                <span>{description}</span>
              </span>
              <Arrow className={styles.cardArrow} size={15} aria-hidden="true" />
            </>
          );
          return (
            <li key={name}>
              {external ? (
                <a {...linkProps} target="_blank" rel="noopener noreferrer">
                  {content}
                  <span className="sr-only">（在新标签页打开）</span>
                </a>
              ) : <Link {...linkProps} prefetch={false}>{content}</Link>}
            </li>
          );
        })}
      </ul>
      {latestUpdate && (
        <Link href={getChangelogPath(latestUpdate.slug)} prefetch={false} className={styles.siteUpdate}>
          <History size={14} aria-hidden="true" />
          <span>主站更新 · v{latestUpdate.version} {latestUpdate.navigationTitle}</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
