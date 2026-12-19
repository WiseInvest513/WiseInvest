import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AboutSectionNav } from "@/components/about-section-nav";
import { DirectoryIntro } from "@/components/directory-intro";
import { WiseWordmark } from "@/components/wise-wordmark";
import vipEntry from "@/components/vip-entry.module.css";
import { articleCategoryIcons } from "@/lib/article-icons";
import { siteConfig } from "@/lib/config";
import { wiseSites, type WiseSite } from "@/lib/wise-sites";
import styles from "./website.module.css";

export const metadata: Metadata = {
  title: "Wise 网站与服务 | Wise Invest、WiseTicks、VIP 和 SIM",
  description: "直达 WiseTicks 新股日历、机构持仓、美股产业链和加密行情，或在 Wise Invest 阅读大师文集、了解见证开户与集合打新。",
  openGraph: { url: siteConfig.url("/website"), images: [siteConfig.defaultOgImage] },
  alternates: { canonical: siteConfig.url("/website") },
};

function DirectoryLink({ url, className, children }: { url: string; className: string; children: React.ReactNode }) {
  return url.startsWith("/") ? (
    <Link href={url} prefetch={false} className={className}>{children}<ArrowRight size={16} aria-hidden /></Link>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      {children}<ArrowUpRight size={16} aria-hidden /><span className="sr-only">（新标签页打开）</span>
    </a>
  );
}

function SiteCard({ site }: { site: WiseSite }) {
  const isVip = site.name === "Wise VIP";
  return (
    <section className={styles.panel} aria-label={site.name} data-site-panel>
      <DirectoryLink className={`${styles.brand} ${isVip ? vipEntry.motion : ""}`} url={site.url}>
        <Image src={site.icon} alt="" width={44} height={44} unoptimized />
        <div>
          <h2>{site.name === "Wise Invest" ? <WiseWordmark /> : site.name}</h2>
          <p>{site.desc}</p>
        </div>
      </DirectoryLink>
      {site.links.length > 0 && (
        <ul>
          {site.links.map(link => (
            <li key={link.url}>
              <DirectoryLink className={styles.row} url={link.url}>
                <Image src={link.icon} alt="" width={34} height={34} unoptimized />
                <div><strong>{link.name}</strong><p>{link.desc}</p></div>
              </DirectoryLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function WebsitePage() {
  return (
    <div className={styles.page}>
      <AboutSectionNav active="websites" />
      <DirectoryIntro title="网站与服务" icon={articleCategoryIcons.web}
        description="查数据、读研究、找开户服务。" />
      <div className={styles.grid}>
        {wiseSites.map(site => <SiteCard key={site.name} site={site} />)}
      </div>
    </div>
  );
}
