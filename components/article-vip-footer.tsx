import { getProductVipApplyHref } from "@/lib/article-vip-invitation";
import { ExchangeRegistrationLink } from "@/components/exchange-registration-link";
import { exchangeAction } from "@/lib/exchange-events";
import Image from "next/image";
import { getChannelBenefits } from "@/lib/registration-benefits";
import { getRegistrationChannel, type ChannelId, type RegistrationChannel } from "@/lib/registration-channels";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import { ArrowRight, ArrowUpRight, BookOpen, Crown } from "lucide-react";
import styles from "./article-vip-footer.module.css";
import vipEntry from "./vip-entry.module.css";

// Shared article footer: ordinary articles, series reading, and future articles use the same compact directory.
const brokerIds: ChannelId[] = ["galaxy", "tengda", "chief", "fosun", "bbae"];
const rightColumnIds: ChannelId[] = ["binance", "bitget", "okx", "kraken", "gate", "bit"];

// Emphasize reward phrases in the current policy copy, leaving deposits,
// retention periods and invitation codes in the surrounding text unchanged.
function BenefitSummary({ text }: { text?: string }) {
  return text?.split(/(\d+(?:\.\d+)?%(?=\s*交易手续费返佣)|可申请永久免五|(?:可领取?|分领|三项券合计|对应|解锁)[^，。；;]+)/g).map((part, index) =>
    index % 2 ? <strong className={styles.reward} key={index}>{part}</strong> : part
  );
}

function PartnerRow({ partner }: { partner: RegistrationChannel }) {
  const exchange = partner.kind === "exchange";
  const benefits = getChannelBenefits(partner.name);
  const benefit = benefits?.summaryText ?? benefits?.items.map(item => `${item.value} ${item.label} · ${item.condition}`).join("；");
  const vipHref = getProductVipApplyHref(partner.name);
  return (
    <li className={styles.partner} data-vip-partner={partner.name}>
      <div className={styles.logo}>
        <Image src={partner.iconSrc} alt={`${partner.name} 标志`} width={30} height={30} sizes="30px" />
      </div>
      <div className={styles.partnerCopy}>
        <div className={styles.partnerHeading}>
          <h4 className={styles.partnerName}>{partner.name}</h4>
          {benefits?.rebate && <span className={styles.rebate}>{benefits?.rebate}<small>返佣</small></span>}
        </div>
        <p className={styles.partnerBenefit}><BenefitSummary text={benefit} /></p>
        {benefits?.period ? <p className={styles.partnerBenefit}>{benefits.period}</p> : null}
        {benefits?.note && !benefits.summaryText ? <p className={styles.partnerBenefit}>{benefits.note}</p> : null}
        {benefits?.detailsHref ? <a href={benefits.detailsHref} className={styles.policyLink}>查看福利条件<ArrowUpRight size={11} aria-hidden="true" /></a> : null}
        <div className={styles.partnerLinks}>
          <a href={partner.tutorial} target="_blank" rel="noopener noreferrer" aria-label={`${partner.name} ${exchange ? "注册" : "开户"}教程`}>
            <BookOpen size={13} aria-hidden="true" />{exchange ? "注册教程" : "开户教程"}
          </a>
          <ExchangeRegistrationLink tracking={partner.registration ? exchangeAction(partner.name, "footer") : undefined}
            className={styles.register} href={partner.registration ?? partner.tutorial} target="_blank"
            rel={partner.registration ? "sponsored noopener noreferrer" : "noopener noreferrer"}
            aria-label={`${partner.name} ${partner.registration ? "专属注册" : exchange ? "注册指引" : "开户指引"}`}>
            {partner.registration ? "专属注册" : exchange ? "注册指引" : "开户指引"}<ArrowUpRight size={13} aria-hidden="true" />
          </ExchangeRegistrationLink>
          {vipHref && <a className={`${styles.partnerApply} ${vipEntry.cta} ${vipEntry.motion}`} href={vipHref} aria-label={`${VIP_JOIN_LABEL}（通过${partner.name}账户）`}><Crown size={13} aria-hidden="true" />{VIP_JOIN_LABEL}</a>}
        </div>
      </div>
    </li>
  );
}

export function ArticleVipFooter() {
  return (
    <div id="article-vip-footer" className={styles.root} data-article-vip-footer data-reading-chrome>
      <section className={`${styles.panel} not-prose`} aria-labelledby="article-vip-footer-title">
        <header>
          <div className={styles.headingRow}>
            <h2 id="article-vip-footer-title" className={styles.title}><span className={vipEntry.crown}><Crown size={15} strokeWidth={1.6} aria-hidden="true" /></span>{VIP_JOIN_LABEL}</h2>
            <div className={styles.actions}>
              <a href="https://vip.wise-invest.org/join" target="_blank" rel="noopener noreferrer">了解权益<ArrowUpRight size={12} aria-hidden="true" /></a>
              <a className={`${styles.primary} ${vipEntry.solid} ${vipEntry.motion}`} href="/vip/apply">提交申请<ArrowRight size={13} aria-hidden="true" /></a>
            </div>
          </div>
          <p className={styles.intro}>社群交流 · 市场投研 · 专属工具。{VIP_FREE_MEMBERSHIP_NOTE} 申请时请提交合作账户的 UID 或账户 ID。</p>
        </header>
        <div className={styles.directory}>
          <section className={styles.column} aria-labelledby="article-vip-footer-brokers">
            <div className={styles.columnHeading}><h3 id="article-vip-footer-brokers">券商账户</h3><span>开户福利</span></div>
            <ul >{brokerIds.map(id => <PartnerRow key={id} partner={getRegistrationChannel(id)} />)}</ul>
          </section>
          <section className={styles.column} aria-labelledby="article-vip-footer-exchanges">
            <div className={styles.columnHeading}><h3 id="article-vip-footer-exchanges">交易所与其他账户</h3><span>返佣与开户福利</span></div>
            <ul >{rightColumnIds.map(id => <PartnerRow key={id} partner={getRegistrationChannel(id)} />)}</ul>
          </section>
        </div>
        <footer className={styles.note}>产品优惠与 VIP 资格分别核验。免佣不含平台费及其他交易费用；开户、入金与免五条件请查看对应教程。</footer>
      </section>
    </div>
  );
}
