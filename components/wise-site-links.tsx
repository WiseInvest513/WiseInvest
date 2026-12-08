import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { wiseSites } from "@/lib/wise-sites";
import styles from "./wise-sites.module.css";

export function WiseSiteLinks() {
  return (
    <ul className={styles.siteList}>
      {wiseSites.filter(site => site.url && !site.comingSoon).map(site => (
        <li key={site.name}>
          <a href={site.url} target="_blank" rel="noopener noreferrer" className={styles.siteLink} aria-label={`${site.name}：${site.desc}（新窗口）`}>
            <Image src={site.icon} alt="" width={64} height={64} className={styles.siteIcon} sizes="64px" />
            <span className={styles.siteCopy}><strong>{site.name}</strong><small>{site.desc}</small></span>
            <ArrowUpRight size={14} aria-hidden="true" className={styles.arrow} />
          </a>
        </li>
      ))}
    </ul>
  );
}
