import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileText, Globe2, Wrench, Building2, Blocks, CandlestickChart, ChartNoAxesColumnIncreasing, Check, ShieldCheck, ChevronDown } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { siteConfig } from "@/lib/config";
import { perkSections } from "./data";
import { featuredPerks, overviewTopics, perkSearchEntries, type OverviewEntry } from "./overview-content";
import { PerkSearch, PerkTopicNav } from "./overview-controls";
import { PerkArtwork, type PerkArtworkName } from "./perk-artwork";
import styles from "./overview.module.css";
import { entryGuides, topicGuides } from "./overview-guides";
import { PerkSearchAnswer, PerkSearchFaq } from "./perk-search-answer";

export const metadata: Metadata = {
  title: "开户福利、交易所返佣和 U 卡入口在哪看",
  description: "港美股和美股券商开户福利、交易所返佣、境外银行和 U 卡入口集中在这一页，活动和是否还能领，以页里当时的说明为准。",
  keywords: ["Wise Invest 福利", "交易所返佣", "币安邀请码", "OKX 邀请码", "美股券商开户", "BBAE 证券开户", "盈透证券开户", "嘉信证券开户", "境外银行开户", "虚拟 U 卡"],
  alternates: { canonical: siteConfig.url("/perk") },
  openGraph: {
    title: "开户福利、交易所返佣和 U 卡入口在哪看",
    description: "港美股和美股券商开户福利、交易所返佣、境外银行和 U 卡入口集中在这一页，活动和是否还能领，以页里当时的说明为准。",
    url: siteConfig.url("/perk"),
    siteName: siteConfig.name,
    type: "website",
    images: [{ url: siteConfig.defaultOgImage, alt: "Wise Invest 福利中心" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "开户福利、交易所返佣和 U 卡入口在哪看",
    description: "港美股和美股券商开户福利、交易所返佣、境外银行和 U 卡入口集中在这一页，活动和是否还能领，以页里当时的说明为准。",
    images: [siteConfig.defaultOgImage],
  },
};

const entryIcons = { document: FileText, sim: Globe2, tools: Wrench, broker: Building2, onchain: Blocks, market: CandlestickChart, ipo: ChartNoAxesColumnIncreasing };

const categoryDetails: Record<string, { artwork: PerkArtworkName; caption: string }> = {
  exchanges: { artwork: "exchanges", caption: "注册与手续费福利" },
  brokers: { artwork: "brokers", caption: "港美股与 A 股开户" },
  banking: { artwork: "banking", caption: "香港与海外账户" },
  cards: { artwork: "cards", caption: "订阅支付与日常消费" },
  ipo: { artwork: "ipo", caption: "申购流程与门槛" },
  tools: { artwork: "tools", caption: "通信、保号与订阅" },
};

function EntryContent({ entry }: { entry: OverviewEntry }) {
  const Icon = entry.icon ? entryIcons[entry.icon] : null;
  const guide = entryGuides[entry.id];
  return <>
    {entry.kind === "card" && entry.image && <div className={styles.cardArt}>
      <Image src={entry.image} alt={entry.title + " 卡面示意"} fill sizes="(max-width: 599px) calc(100vw - 40px), (max-width: 1099px) 30vw, 300px" />
    </div>}
    <div className={styles.entryHeading}>
      {entry.image && !entry.kind && <span className={styles.brandFrame}><Image src={entry.image} alt="" width={40} height={40} className={styles.brandMark} /></span>}
      {Icon && <Icon className={styles.entryIcon} strokeWidth={1.5} aria-hidden="true" />}
      <h3>{entry.title}</h3>
    </div>
    {entry.marks && <div className={styles.bankMarks} aria-hidden="true">
      {entry.marks.map((mark) => <span key={mark.name}>
        <Image src={mark.src} alt="" width={36} height={36} />
        <b>{mark.name}</b>
      </span>)}
    </div>}
    {guide && <span className={styles.entryPurpose}>{guide.purpose}</span>}
    <p>{guide?.description ?? entry.description}</p>
    {guide && <span className={styles.entryFocus}><Check size={15} aria-hidden="true" />{guide.focus}</span>}
    <span className={styles.entryAction}>{entry.action}<ArrowRight size={20} aria-hidden="true" /></span>
  </>;
}

function EntryCard({ entry }: { entry: OverviewEntry }) {
  const className = [styles.entry, entry.highlighted ? styles.highlighted : "", entry.kind === "card" ? styles.cardEntry : "", entry.kind === "resource" ? styles.resourceEntry : ""].filter(Boolean).join(" ");
  const content = <EntryContent entry={entry} />;
  // Tutorials still use the existing access component; this page grants no access.
  if (entry.href.startsWith("/articles/")) {
    return <ProtectedContentLink href={entry.href} className={className}>{content}</ProtectedContentLink>;
  }
  return <Link href={entry.href} prefetch={false} className={className}>{content}</Link>;
}

function FeaturedCard({ item, priority }: { item: (typeof featuredPerks)[number]; priority: boolean }) {
  const images = { binance: "binance-studio", bbae: "broker-studio", gate: "gate-card-studio" };
  const className = `${styles.feature} ${item.id === "binance" ? styles.featurePrimary : ""}`;
  const content = <>
    <div className={styles.featureArt} aria-hidden="true">
      <Image src={`/images/perks/overview/${images[item.id]}.webp`} alt="" fill sizes="(max-width: 599px) calc(100vw - 40px), (max-width: 999px) 45vw, 480px" priority={priority} />
    </div>
    <div className={styles.featureCopy}>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <span className={styles.featureAction}>{item.action}<ArrowRight size={19} aria-hidden="true" /></span>
    </div>
  </>;
  return item.href.startsWith("/articles/")
    ? <ProtectedContentLink href={item.href} className={className}>{content}</ProtectedContentLink>
    : <Link href={item.href} prefetch={false} className={className}>{content}</Link>;
}

export default function PerkPage() {
  const perkJsonLd = {
    "@context": "https://schema.org", "@type": "ItemList",
    name: "Wise Invest 福利中心", url: siteConfig.url("/perk"),
    itemListElement: [...perkSections.map((section) => ({ name: section.title, url: siteConfig.url("/perk/" + section.slug) })), { name: "虚拟 U 卡", url: siteConfig.url("/card") }]
      .map((entry, index) => ({ "@type": "ListItem", position: index + 1, ...entry })),
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(perkJsonLd) }} />
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.identity}>
            <PerkArtwork name="gift" className={styles.headerIcon} />
            <div><h1>Wise <span>福利中心</span></h1><p>开户、返佣、支付与出海资源。</p></div>
          </div>
          <PerkSearch entries={perkSearchEntries} />
        </header>

        <PerkSearchAnswer />

        <nav className={styles.categoryLaunchpad} aria-label="选择福利需求">
          {overviewTopics.map((topic) => <a href={`#${topic.id}`} key={topic.id} className={styles.categoryLink}>
            <PerkArtwork name={categoryDetails[topic.id].artwork} />
            <span className={styles.categoryName}>{topic.nav}<ArrowUpRight size={15} aria-hidden="true" /></span>
            <span className={styles.categoryCaption}>{categoryDetails[topic.id].caption}</span>
          </a>)}
        </nav>

        <section aria-labelledby="featured-perks" className={styles.featured}>
          <div className={styles.sectionHeading}><h2 id="featured-perks">精选福利</h2><p>开户与使用前，先看条件和费用。</p></div>
          <div className={styles.featureGrid}>{featuredPerks.map((item, index) => <FeaturedCard key={item.id} item={item} priority={index === 0} />)}</div>
        </section>

        <PerkTopicNav items={overviewTopics.map((topic) => ({ id: topic.id, label: topic.nav }))} />

        <div className={styles.topics}>
          {overviewTopics.map((topic, index) => <section key={topic.id} id={topic.id} data-tone={index % 3} className={styles.topic} aria-labelledby={topic.id + "-heading"}>
            <div className={styles.topicIntro}>
              <div className={styles.topicTitle}><PerkArtwork name={categoryDetails[topic.id].artwork} /><h2 id={topic.id + "-heading"}>{topic.title}</h2></div>
              <p>{topicGuides[topic.id].intro}</p>
              <span className={styles.selectionCount}>{String(topic.entries.length).padStart(2, "0")} 精选入口</span>
              {topic.allHref && <Link href={topic.allHref} prefetch={false} className={styles.allLink}>{topic.allLabel}<ArrowRight size={21} aria-hidden="true" /></Link>}
            </div>
            <div className={styles.topicBody}>
            <div className={styles.entries}>
              {topic.entries.map((entry) => <EntryCard key={entry.id} entry={entry} />)}
            </div>
            <details className={styles.checklist} open={index === 0}>
              <summary><ShieldCheck size={19} aria-hidden="true" /><span>申请前核对</span><small>资格、费用与使用限制</small><ChevronDown size={18} className={styles.disclosureArrow} aria-hidden="true" /></summary>
              <dl>{topicGuides[topic.id].checks.map(([title, detail]) => <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>
            </details>
            </div>
          </section>)}
        </div>

        <section className={styles.vip} aria-labelledby="perk-vip-title">
          <PerkArtwork name="crown" className={styles.vipIcon} />
          <div className={styles.vipCopy}><h2 id="perk-vip-title">已通过 Wise 合作渠道开户？</h2><p>查看 VIP 申请条件，核验通过后解锁更多服务。</p></div>
          <a href="https://vip.wise-invest.org/join" target="_blank" rel="noopener noreferrer" className={styles.vipAction}>了解 Wise VIP<ArrowUpRight size={19} aria-hidden="true" /></a>
        </section>
        <p className={styles.notice}>合作福利与申请条件以各平台页面为准。</p>
        <PerkSearchFaq />
      </div>
    </div>
  </>;
}
