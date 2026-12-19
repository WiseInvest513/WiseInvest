import Link from "next/link";
import {
  ArrowLeft, ArrowRight, ArrowLeftRight, Building2, Cable,
  ChartNoAxesColumnIncreasing, ChevronRight, Cpu, CreditCard, FileCheck2,
  Globe2, IdCard, Landmark, Network, Share2, ShieldCheck, Smartphone,
  TrendingUp, Wallet, type LucideIcon,
} from "lucide-react";
import vipEntry from "@/components/vip-entry.module.css";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import type { Perks2Section } from "../data";
import { PerkArtwork, type PerkArtworkName } from "../perk-artwork";
import styles from "./section-intro.module.css";

const introductions: Record<string, { heading: string; art: PerkArtworkName; accent: PerkArtworkName }> = {
  broker: { heading: "证券开户福利对比", art: "brokers", accent: "exchanges" },
  crypto: { heading: "交易所与钱包福利", art: "exchanges", accent: "gift" },
  bank: { heading: "银行卡与跨境账户", art: "banking", accent: "cards" },
  ipo: { heading: "打新渠道与福利", art: "ipo", accent: "exchanges" },
  "global-access": { heading: "境外手机卡与读卡器", art: "tools", accent: "cards" },
  "other-resources": { heading: "订阅与账号服务", art: "gift", accent: "tools" },
};

const directionIcons: Record<string, LucideIcon> = {
  "us-broker": ChartNoAxesColumnIncreasing, "hk-broker": Building2, "digital-broker": Smartphone,
  "onchain-stocks": Share2, "a-share-broker": TrendingUp,
  "uex-exchange": ArrowLeftRight, "onchain-wallet": Wallet, "cold-wallet": ShieldCheck,
  "overseas-bank": Globe2, "east-west-bank": Landmark, "singapore-bank": Building2, "hong-kong-bank": CreditCard, "witness-account": FileCheck2,
  "traditional-broker-ipo": Building2, "onchain-broker-ipo": Network, "a-share-ipo": TrendingUp,
  esim: Smartphone, "esim-reader": Cable, "subscription-service": CreditCard, "ai-relay": Cpu, "account-service": IdCard,
};

export function SectionIntro({ section }: { section: Perks2Section }) {
  const { slug, title, summary, subcategories } = section;
  const intro = introductions[slug];
  const slotCount = subcategories.reduce((sum, item) => sum + item.slots, 0);

  return (
    <>
      <nav aria-label="面包屑" className={styles.crumbs}>
        <Link href="/perk" className={styles.backLink}><ArrowLeft size={17} aria-hidden />福利中心</Link>
        <span aria-hidden>/</span><span aria-current="page">{title}</span>
      </nav>
      <section className={styles.hero} aria-labelledby="perk-title">
        <header className={styles.introduction}>
          <div className={styles.headline}>
            <h1 id="perk-title" className={styles.title}>{intro?.heading ?? title}</h1>
            <span className={styles.categoryCount}>{subcategories.length} 个方向 · {slotCount} 个产品入口</span>
          </div>
          <p>{summary}{slug === "broker" && <>{" "}<a className="inline-block font-semibold text-[var(--sample-link)] underline-offset-4 hover:underline" href="#broker-conditions">对比领取条件 ↓</a></>}</p>
          {intro && <div className={styles.illustration} aria-hidden="true">
            {(slug === "broker" || slug === "ipo") && (
              <svg viewBox="0 0 370 138" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                <path d="M5 128 C86 127 105 61 187 64 S314 69 359 14" />
                <path d="M348 15L361 11L359 25Z" fill="currentColor" strokeLinejoin="round" />
              </svg>
            )}
            <PerkArtwork name={intro.art} className={styles.mainArt} />
            <PerkArtwork name={intro.accent} className={styles.accentArt} />
          </div>}
        </header>

        <nav className={styles.directionList} data-section={slug} aria-label={title + "产品入口"}>
          {subcategories.map(item => {
            const Icon = directionIcons[item.slug] ?? Globe2;
            return (
              <a key={item.slug} href={item.service?.href ?? `#${item.slug}`} className={styles.direction} data-service={item.service ? "" : undefined} data-list-lift="tile">
                <span className={styles.directionIcon}><Icon size={23} aria-hidden /></span>
                <span className={styles.directionCopy}>
                  <strong>{item.title}</strong>
                  <span>{item.service?.action ?? `${item.slots} 个入口`}</span>
                </span>
                <ChevronRight size={16} aria-hidden />
              </a>
            );
          })}
        </nav>

        <Link href="/vip/apply" prefetch={false} className={`${styles.vip} ${vipEntry.motion}`}
          data-vip-discovery={slug === "broker" ? "broker" : "products"}>
          <PerkArtwork name="crown" className={styles.vipIcon} />
          <span className={styles.vipCopy}>
            <strong>{slug === "broker" ? "通过券商开户，申请成为 VIP" : "注册使用产品，申请成为 VIP"}</strong>
            <span>{VIP_FREE_MEMBERSHIP_NOTE}</span>
          </span>
          <span className={`${vipEntry.solid} ${vipEntry.motion} ${styles.vipAction}`}>
            {VIP_JOIN_LABEL}<ArrowRight size={16} aria-hidden />
          </span>
        </Link>
      </section>
    </>
  );
}
