import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Crown, Download, Gift } from "lucide-react";
import type { Platform } from "@/lib/platforms";
import type { PlatformInvitation } from "@/lib/platform-invitation";
import { CopyTextButton } from "@/components/copy-text-button";
import { getProductVipApplyHref } from "@/lib/article-vip-invitation";
import { exclusiveInvitationBenefits, getChannelBenefits } from "@/lib/registration-benefits";
import { getRegistrationChannel, type ChannelId } from "@/lib/registration-channels";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import styles from "./platform-referral.module.css";

const codeInstructions: Partial<Record<string, string>> = {
  starryblu: "验证手机号后，勾选「推荐码」并粘贴。手动填时，K 后面是两个数字 0。",
  binance: "新用户注册时，在「您是否有邀请人」选「有」，核对邀请码。",
  bbae: "在 BBAE App 注册时填写邀请码，再按提示申请证券账户。",
  gate: "在 Gate 交易所注册页的「邀请码」或「邀请人 ID」栏填写。",
  "gate-card": "申请 Gate Card 时核对卡片推荐码，卡片权益与交易手续费分开计算。",
  "bybit-card": "先确认所在地区支持申请，再在 Bybit Card 申请页填写卡片邀请码。",
  bybit: "先核对所在地区的服务资格。此码仅用于 Bybit 交易所账户。",
  "usmart-sg": "在新加坡版 App 申请账户时填写，香港版需另查渠道。",
  "antbank-macau": "申请澳门账户时核对邀请码，香港账户不适用。",
};

// The store is a download destination. It doesn't carry the invitation code.
const starryApp = "https://apps.apple.com/cn/app/starryblu-%E5%85%A8%E7%90%83%E6%94%AF%E4%BB%98%E9%A6%96%E9%80%89/id6736854716";

export function PlatformStart({ platform, invitation, tutorialHref, tutorialLabel, audience }: {
  platform: Platform;
  invitation?: PlatformInvitation;
  tutorialHref: string;
  tutorialLabel: string;
  audience: string;
}) {
  const { code, registration } = invitation ?? {};
  const isStarry = platform.slug === "starryblu";
  const action = platform.categoryId.endsWith("-brokers") || platform.categoryId === "banks" ? "去开户"
    : platform.categoryId === "cards" ? "去申请" : "去注册";
  const showExternal = registration || isStarry;
  return <div className={styles.start} id="platform-referral">
    {!invitation && <div className={styles.audience}><strong>适合谁</strong><p>{audience}</p></div>}
    {code && <div className={styles.codeBox}>
      <span>邀请码</span>
      <code>{code}</code>
      <CopyTextButton value={code} className={styles.copyButton}>复制<span className="sr-only">邀请码</span></CopyTextButton>
    </div>}
    {invitation && <p className={styles.hint}>
      {code ? codeInstructions[platform.slug] ?? "在申请页面核对邀请码，确认无误后再提交。"
        : "通过邀请链接办理，打开后先核对邀请信息。"}
    </p>}
    <div className={styles.actions}>
      {registration ? <a className={styles.primary} href={registration} target="_blank" rel="sponsored noopener noreferrer">
        {action}<ArrowUpRight size={16} aria-hidden="true" />
      </a> : isStarry && <a className={styles.primary} href={starryApp} target="_blank" rel="noopener noreferrer">
        <Download size={15} aria-hidden="true" />下载 iOS 版
      </a>}
      <Link className={showExternal ? styles.secondary : styles.primary} href={tutorialHref} prefetch={false}>
        <BookOpen size={16} aria-hidden="true" />{tutorialLabel}
      </Link>
    </div>
  </div>;
}

export function PlatformReferral({ source }: { source: ChannelId | "starryblu" }) {
  const channel = source === "starryblu" ? undefined : getRegistrationChannel(source);
  const benefits = getChannelBenefits(channel?.name ?? "StarryBlu") ?? exclusiveInvitationBenefits;
  const vipApplyHref = channel && getProductVipApplyHref(channel.name);
  const broker = channel?.kind === "broker";
  const standaloneRebate = benefits.rebate && !benefits.items.some(item => item.value === benefits.rebate);

  return (
    <section id="platform-benefits" className={styles.referral} aria-labelledby="platform-benefits-title">
      <h3 id="platform-benefits-title"><Gift size={18} aria-hidden="true" />{source === "starryblu" ? "邀请券使用示例" : "渠道福利与条件"}</h3>
      {source === "starryblu" && <p className={styles.text}>教程记录的是开户时的券面金额。实际领到哪张券、能抵扣多少，请看 App 券包和付款确认页。</p>}

      <div className={styles.benefits}>
        <div className={styles.benefitHeading}>
          <h4>{benefits.title}</h4>
          {benefits.period && <span className={styles.period}>{benefits.period}</span>}
        </div>
        {benefits.highlightValue && <strong className={styles.highlight}>{benefits.highlightValue}</strong>}
        {standaloneRebate && <p className={styles.benefitLabel}><strong>{benefits.rebate}</strong> 交易手续费返佣</p>}
        <ul className={styles.benefitList}>
          {benefits.items.map(item => (
            <li key={`${item.value}-${item.label}`}>
              {(item.value || item.label) && <div className={styles.benefitLabel}>
                {item.value && <strong>{item.value}</strong>}
                {item.label && <span>{item.label}</span>}
              </div>}
              <p className={styles.text}>{item.condition}</p>
            </li>
          ))}
        </ul>
        {benefits.note && <p className={styles.text}>{benefits.note}</p>}
        {(benefits.detailsHref || benefits.sourceHref) && (
          <div className={styles.sources}>
            {benefits.detailsHref && <Link href={benefits.detailsHref} prefetch={false}>活动详情</Link>}
            {benefits.sourceHref && benefits.sourceHref !== benefits.detailsHref && (
              <a href={benefits.sourceHref} target="_blank" rel="noopener noreferrer">规则来源<ArrowUpRight size={13} aria-hidden="true" /></a>
            )}
          </div>
        )}
      </div>

      {vipApplyHref && (
        <div className={styles.vip}>
          <Link href={`${vipApplyHref}#application`} prefetch={false} className={styles.vipLink}>
            <Crown size={16} aria-hidden="true" />{VIP_JOIN_LABEL}<ArrowRight size={14} aria-hidden="true" />
          </Link>
          <p className={styles.text}>{broker ? "已有 Wise 合作账户？提交证券账户资料，审核通过后开通。" : "已有 Wise 合作账户？提交账户 UID，核验邀请关系后开通。"}</p>
        </div>
      )}
    </section>
  );
}
