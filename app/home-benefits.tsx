import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Building2, CalendarDays, CreditCard, Gift, Percent } from "lucide-react";
import { canonicalArticleHref } from "@/lib/article-routes";
import {
  articleRegistrationBenefits, channelBenefitDate, channelBenefitPolicies, exchangeBenefits,
  type RegistrationBenefits,
} from "@/lib/registration-benefits";
import { getRegistrationChannelByBrand, registrationChannels } from "@/lib/registration-channels";
import { virtualCardProducts } from "./card/data";
import { overviewTopics } from "./perk/overview-content";
import styles from "./home-benefits.module.css";

function activeCampaigns(now: Date) {
  const today = channelBenefitDate(now);
  return Object.entries(channelBenefitPolicies).flatMap(([brand, policies]) => {
    // Follow the shared latest-started-policy rule. An expired/undated successor
    // must not reactivate an older campaign.
    const policy = policies.filter(item => item.startsOn <= today)
      .sort((a, b) => b.startsOn.localeCompare(a.startsOn) || b.updatedAt.localeCompare(a.updatedAt))[0];
    const channel = getRegistrationChannelByBrand(brand);
    if (!policy?.endsOn || policy.endsOn < today || !channel || !policy.benefits.detailsHref) return [];
    return [{ brand, channel, policy }];
  }).sort((a, b) => a.policy.endsOn!.localeCompare(b.policy.endsOn!)).slice(0, 4);
}

const exchanges = ["binance", "bitget", "okx", "gate"] as const;
const brokers = ["galaxy", "chief"] as const;
const walletCards = [
  { id: "safepal-card", brand: "SafePal", image: "/images/perks/overview/safepal-card-studio.webp", alt: "SafePal 卡面" },
  { id: "uu-wallet-card", brand: "UU Wallet", image: "/content/articles/vcard/UUWallet/5.webp", alt: "UU Wallet 应用内的 Visa 铂金虚拟卡与实体卡" },
] as const;

function BenefitTerms({ benefits, highlighted = false }: { benefits: RegistrationBenefits; highlighted?: boolean }) {
  return <>
    <ul className={styles.terms}>
      {benefits.items.map((item, index) => <li key={`${item.label}-${index}`}>
        <div className={styles.rewardLine}>
          {highlighted && <Gift className={styles.rewardGift} aria-hidden="true" />}
          <strong>{item.value}</strong><span>{item.label}</span>
        </div>
        <p>{item.condition}</p>
      </li>)}
    </ul>
    {benefits.note && <p className={styles.note}>{benefits.note}</p>}
  </>;
}

export async function HomeBenefits() {
  // Evaluate admission windows on the current request, not at build time.
  await connection();
  const campaigns = activeCampaigns(new Date());
  const campaignMonths = new Set(campaigns.map(({ policy }) => policy.startsOn.slice(0, 7)));
  const campaignMonth = campaignMonths.size === 1 ? Number(campaigns[0].policy.startsOn.slice(5, 7)) : null;
  const exchangeEntries = overviewTopics.find(topic => topic.id === "exchanges")?.entries ?? [];

  return <section className={styles.section} aria-labelledby="home-benefits">
    <header className={styles.heading}>
      <h2 id="home-benefits"><span data-site-tile="" data-sample-tone="orange"><Gift aria-hidden="true" /></span>开户与消费福利</h2>
      <Link href="/perk" prefetch={false} className={styles.more}>全部福利 <ArrowRight size={15} aria-hidden="true" /></Link>
    </header>

    {campaigns.length > 0 && <section className={styles.limited} aria-labelledby="home-limited-benefits">
      <div className={styles.subheading}>
        <h3 id="home-limited-benefits"><CalendarDays size={17} aria-hidden="true" />{campaignMonth ? `${campaignMonth} 月限时福利` : "限时福利"}</h3>
        <Link href="/articles/offers" prefetch={false}>查看当期活动 <ArrowRight size={13} aria-hidden="true" /></Link>
      </div>
      <div className={styles.campaignGrid}>
        {campaigns.map(({ brand, channel, policy }) => <article key={policy.id} className={styles.campaign} data-list-lift="card">
          <div className={styles.campaignBrand}>
            <Image src={channel.iconSrc} width={32} height={32} alt="" fetchPriority="low" />
            <div><h4>{brand}</h4><span>{policy.benefits.title}</span></div>
          </div>
          <div className={styles.window} aria-label="报名窗口">
            <time dateTime={policy.startsOn}>{policy.startsOn.replaceAll("-", ".")}</time>
            <span>—</span><time dateTime={policy.endsOn}>{policy.endsOn!.replaceAll("-", ".")}</time>
          </div>
          <BenefitTerms benefits={policy.benefits} highlighted />
          <div className={styles.campaignActions}>
            <Link href={canonicalArticleHref(policy.benefits.detailsHref!)} prefetch={false}>领取条件 <ArrowRight size={13} aria-hidden="true" /></Link>
            <a href={canonicalArticleHref(policy.sourceHref)} title={policy.sourceLabel}>活动来源</a>
          </div>
        </article>)}
      </div>
      <p className={styles.windowNote}>日期为报名窗口；入金、留存和领取期限按各项规则分别计算。</p>
    </section>}

    <h3 className={styles.standingHeading}>常驻福利</h3>
    <div className={styles.gallery}>
      <section className={`${styles.group} ${styles.exchangeGroup}`} aria-labelledby="home-exchange-benefits" data-sample-tone="orange">
        <div className={styles.groupHeading}><h3 id="home-exchange-benefits"><Percent size={17} aria-hidden="true" />交易所返佣</h3><Link href="/perk/crypto" prefetch={false} aria-label="查看全部交易所福利"><ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className={styles.exchangeHighlight}>
          <strong>{exchangeBenefits.rebate}</strong>
          <div><b>{exchangeBenefits.items[0]?.label}</b><span>{exchangeBenefits.period} · Wise 专属渠道</span></div>
        </div>
        <ul className={styles.exchangeList}>
          {exchanges.map(id => {
            const channel = registrationChannels[id];
            const entry = exchangeEntries.find(item => item.id === id);
            return <li key={id}><Link href={entry?.href ?? channel.tutorial} prefetch={false} data-list-lift="row">
              <Image src={channel.iconSrc} width={35} height={35} alt="" fetchPriority="low" data-lift-icon="" />
              <span><b>{channel.name}</b><small>邀请码 {channel.code}</small></span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link></li>;
          })}
        </ul>
        <p className={styles.sharedCondition}>{exchangeBenefits.items[0]?.condition}</p>
        <p className={styles.note}>以上四家交易所账户适用，钱包与支付卡权益分别核对。</p>
      </section>

      <section className={styles.group} aria-labelledby="home-card-benefits" data-sample-tone="green">
        <div className={styles.groupHeading}><h3 id="home-card-benefits"><CreditCard size={17} aria-hidden="true" />钱包与 U 卡</h3><Link href="/card" prefetch={false} aria-label="查看全部钱包与 U 卡"><ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className={styles.productList}>
          {walletCards.map(({ id, brand, image, alt }) => {
            const card = virtualCardProducts.find(item => item.id === id);
            const benefits = articleRegistrationBenefits[brand];
            if (!card?.tutorialLink || !benefits) return null;
            return <article key={id} className={styles.product} data-list-lift="row">
              <Link href={canonicalArticleHref(card.tutorialLink)} prefetch={false} className={styles.productHeading}>
                <span className={styles.productPhoto}><Image src={image} width={120} height={67} alt={alt} sizes="120px" fetchPriority="low" /></span>
                <span><h4>{card.name}</h4><small>{benefits.title}</small></span><ArrowRight size={14} aria-hidden="true" />
              </Link>
              <BenefitTerms benefits={benefits} />
            </article>;
          })}
        </div>
      </section>

      <section className={styles.group} aria-labelledby="home-broker-benefits" data-sample-tone="blue">
        <div className={styles.groupHeading}><h3 id="home-broker-benefits"><Building2 size={17} aria-hidden="true" />券商开户权益</h3><Link href="/perk/broker" prefetch={false} aria-label="查看全部券商福利"><ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className={styles.productList}>
          {brokers.map(id => {
            const channel = registrationChannels[id];
            // Base benefits only; monthly bonuses remain in the dated section above.
            const benefits = articleRegistrationBenefits[channel.name];
            if (!benefits) return null;
            return <article key={id} className={styles.product} data-list-lift="row">
              <Link href={channel.tutorial} prefetch={false} className={styles.productHeading}>
                <Image src={channel.iconSrc} width={42} height={42} alt="" className={styles.brokerLogo} fetchPriority="low" />
                <span><h4>{channel.name}</h4><small>开户与费用说明</small></span><ArrowRight size={14} aria-hidden="true" />
              </Link>
              <BenefitTerms benefits={benefits} />
            </article>;
          })}
        </div>
        <Link className={styles.groupFooter} href="/perk/broker" prefetch={false}>比较账户与开户条件 <ArrowRight size={14} aria-hidden="true" /></Link>
      </section>
    </div>
  </section>;
}
