import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { wiseSites } from "@/lib/wise-sites";
import styles from "./wise-sites.module.css";

export function WiseSiteLinks() {
  return (
    <ul className={styles.siteList}>
      {wiseSites.map(site => {
        const internal = site.url.startsWith("/");
        const Arrow = internal ? ArrowRight : ArrowUpRight;
        const content = (
          <>
            <Image src={site.icon} alt="" width={64} height={64} className={styles.siteIcon} unoptimized />
            <span className={styles.siteCopy}><strong>{site.name}</strong><small>{site.desc}</small></span>
            <Arrow size={14} aria-hidden="true" className={styles.arrow} />
          </>
        );
        return (
          <li key={site.name}>
            {internal ? (
              <Link href={site.url} className={styles.siteLink} prefetch={false}>{content}</Link>
            ) : (
              <a href={site.url} target="_blank" rel="noopener noreferrer" className={styles.siteLink}>
                {content}<span className="sr-only">（新标签页打开）</span>
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
