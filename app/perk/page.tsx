import { DirectoryEvents } from "@/components/directory-events";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileText, Globe2, Wrench, Building2, Blocks, CandlestickChart, ChartNoAxesColumnIncreasing, Check, ShieldCheck, ChevronDown, Sparkles } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";
import vipEntry from "@/components/vip-entry.module.css";
import { siteConfig } from "@/lib/config";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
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

const categoryDetails: Record<string, { artwork: PerkArtworkName; caption: string; tone: string }> = {
  exchanges: { artwork: "exchanges", caption: "注册与手续费福利", tone: "blue" },
  brokers: { artwork: "brokers", caption: "港美股与 A 股开户", tone: "red" },
  banking: { artwork: "banking", caption: "香港与海外账户", tone: "green" },
  cards: { artwork: "cards", caption: "订阅支付与日常消费", tone: "orange" },
  ipo: { artwork: "ipo", caption: "申购流程与门槛", tone: "blue" },
  tools: { artwork: "tools", caption: "通信、保号与订阅", tone: "green" },
};

function EntryContent({ entry }: { entry: OverviewEntry }) {
  const Icon = entry.icon ? entryIcons[entry.icon] : null;
  const guide = entryGuides[entry.id];
  return <>
    <div className={styles.entryHeading}>
      {entry.kind === "card" && entry.image && <span className={styles.cardArt}>
        <Image src={entry.image} alt="" fill sizes="96px" />
      </span>}
      {entry.image && !entry.kind && <span className={styles.brandFrame}><Image src={entry.image} alt="" width={40} height={40} className={styles.brandMark} /></span>}
      {Icon && <span className={styles.entryIcon}><Icon size={23} strokeWidth={1.6} aria-hidden="true" /></span>}
      <div className={styles.entryCopy}>
        <h3>{entry.title}</h3>
        <p>{guide?.purpose ?? entry.description}</p>
        {entry.marks && <div className={styles.bankMarks} aria-hidden="true">
          {entry.marks.map((mark) => <span key={mark.name}>
            <Image src={mark.src} alt="" width={16} height={16} />{mark.name}
          </span>)}
        </div>}
      </div>
    </div>
    <span className={styles.entryAction}>{entry.action}<ArrowRight size={16} aria-hidden="true" /></span>
  </>;
}

function EntryCard({ entry }: { entry: OverviewEntry }) {
  const className = entry.highlighted ? `${styles.entry} ${styles.highlighted}` : styles.entry;
  const content = <EntryContent entry={entry} />;
  // Tutorials still use the existing access component; this page grants no access.
  if (entry.href.startsWith("/articles/")) {
    return <ProtectedContentLink href={entry.href} className={className}>{content}</ProtectedContentLink>;
  }
  return <Link href={entry.href} prefetch={false} className={className}>{content}</Link>;
}

function FeaturedCard({ item, priority }: { item: (typeof featuredPerks)[number]; priority: boolean }) {
  const images = { binance: "binance-studio", bbae: "broker-studio", gate: "gate-card-studio" };
  const className = item.id === "binance" ? `${styles.feature} ${styles.featurePrimary}` : styles.feature;
  const tone = item.id === "gate" ? "orange" : "blue";
  const content = <>
    <div className={styles.featureArt} aria-hidden="true">
      <Image src={`/images/perks/overview/${images[item.id]}.webp`} alt="" fill sizes="(max-width: 639px) calc(100vw - 52px), (max-width: 959px) 30vw, 480px" priority={priority} />
    </div>
    <div className={styles.featureCopy}>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <span className={styles.featureAction}>{item.action}<ArrowRight size={17} aria-hidden="true" /></span>
    </div>
  </>;
  return item.href.startsWith("/articles/")
    ? <ProtectedContentLink href={item.href} className={className} data-sample-tone={tone}>{content}</ProtectedContentLink>
    : <Link href={item.href} prefetch={false} className={className} data-sample-tone={tone}>{content}</Link>;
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
    <div className={styles.page} data-directory="perk"><DirectoryEvents area="perk" />
      <div className={styles.container}>
        <h1 className={styles.srOnly}>Wise 福利中心</h1>

        <nav className={styles.categoryLaunchpad} aria-label="选择福利需求">
          {overviewTopics.map((topic) => <Link prefetch={false} href={`#${topic.id}`} key={topic.id} className={styles.categoryLink} data-category={topic.id} data-sample-tone={categoryDetails[topic.id].tone} data-list-lift="tile">
            <PerkArtwork name={categoryDetails[topic.id].artwork} />
            <span className={styles.categoryCopy}>
              <span className={styles.categoryName}>{topic.nav}</span>
              <span className={styles.categoryCaption}>{categoryDetails[topic.id].caption}</span>
            </span>
          </Link>)}
        </nav>

        <section aria-labelledby="featured-perks" className={styles.featured}>
          <div className={styles.sectionHeading}>
            <span className={styles.featureIcon} data-sample-tone="red"><Sparkles size={21} strokeWidth={1.7} aria-hidden="true" /></span>
            <h2 id="featured-perks">精选福利</h2>
            <PerkSearch entries={perkSearchEntries} />
          </div>
          <div className={styles.featureGrid}>{featuredPerks.map((item, index) => <FeaturedCard key={item.id} item={item} priority={index === 0} />)}</div>
        </section>

        <PerkTopicNav items={overviewTopics.map((topic) => ({ id: topic.id, label: topic.nav }))} />

        <div className={styles.topics}>
          {overviewTopics.map((topic, index) => <section key={topic.id} id={topic.id} data-category={topic.id} data-sample-tone={categoryDetails[topic.id].tone} className={styles.topic} aria-labelledby={topic.id + "-heading"}>
            <div className={styles.topicIntro}>
              <div className={styles.topicTitle}>
                <span className={styles.topicIcon}><PerkArtwork name={categoryDetails[topic.id].artwork} /></span>
                <h2 id={topic.id + "-heading"}>{topic.title}</h2>
              </div>
              {topic.allHref && <Link href={topic.allHref} prefetch={false} className={styles.allLink}>{topic.allLabel}<ArrowRight size={17} aria-hidden="true" /></Link>}
              <p>{topicGuides[topic.id].intro}</p>
            </div>
            <div className={styles.entries}>
              {topic.entries.map((entry) => <EntryCard key={entry.id} entry={entry} />)}
            </div>
            <details className={styles.checklist} open={index === 0}>
              <summary>
                <span className={styles.checkIcon}><ShieldCheck size={19} aria-hidden="true" /></span>
                <span>申请前核对</span><small>资格、费用与使用限制</small>
                <ChevronDown size={17} className={styles.disclosureArrow} aria-hidden="true" />
              </summary>
              <div className={styles.checkBody}>
                <dl>{topicGuides[topic.id].checks.map(([title, detail]) => <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>
                <dl className={styles.entryGuides}>{topic.entries.map((entry) => {
                  const guide = entryGuides[entry.id];
                  return guide && <div key={entry.id}>
                    <dt>{entry.title}</dt>
                    <dd>{guide.description}</dd>
                    <dd className={styles.entryFocus}><Check size={14} aria-hidden="true" />{guide.focus}</dd>
                  </div>;
                })}</dl>
              </div>
            </details>
          </section>)}
        </div>

        <section className={styles.vip} aria-labelledby="perk-vip-title">
          <PerkArtwork name="crown" className={styles.vipIcon} />
          <div className={styles.vipCopy}><h2 id="perk-vip-title">已通过 Wise 合作渠道开户？</h2><p>{VIP_FREE_MEMBERSHIP_NOTE}</p></div>
          <Link href="/vip/apply" prefetch={false} className={`${styles.vipAction} ${vipEntry.solid} ${vipEntry.motion}`}>{VIP_JOIN_LABEL}<ArrowRight size={17} aria-hidden="true" /></Link>
        </section>
        <p className={styles.notice}>合作福利与申请条件以各平台页面为准。</p>
        <PerkSearchAnswer />
        <PerkSearchFaq />
      </div>
    </div>
  </>;
}
