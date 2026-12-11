import Link from "next/link";
import { ArrowRight, ArrowUpRight, Crown, Gift } from "lucide-react";
import { CopyTextButton } from "@/components/copy-text-button";
import { getProductVipApplyHref } from "@/lib/article-vip-invitation";
import { exclusiveInvitationBenefits, getChannelBenefits } from "@/lib/registration-benefits";
import { getRegistrationChannel, type ChannelId } from "@/lib/registration-channels";
import styles from "./platform-referral.module.css";

const codeInstructions: Partial<Record<ChannelId, string>> = {
  binance: "注册时在「您是否有邀请人」选「有」，填入并核对邀请码。",
  bbae: "在 BBAE App 注册账户时填写邀请码，再按页面提示开户。",
  gate: "注册 Gate 交易所账户时，在「邀请码」或「邀请人 ID」栏填写。",
};

export function PlatformReferral({ channelId }: { channelId: ChannelId }) {
  const channel = getRegistrationChannel(channelId);
  const benefits = getChannelBenefits(channel.name) ?? exclusiveInvitationBenefits;
  const vipApplyHref = getProductVipApplyHref(channel.name);
  const broker = channel.kind === "broker";
  const action = broker ? "开户" : "注册";
  const standaloneRebate = benefits.rebate && !benefits.items.some(item => item.value === benefits.rebate);

  return (
    <section id="platform-referral" className={styles.referral} aria-labelledby="platform-referral-title">
      <h3 id="platform-referral-title"><Gift size={18} aria-hidden="true" />{channel.code ? "邀请码与福利" : "合作渠道与福利"}</h3>
      {channel.code && (
        <div className={styles.codeBox}>
          <label className={styles.codeField}>
            <span>Wise 邀请码</span>
            <input type="text" value={channel.code} readOnly spellCheck={false} />
          </label>
          <CopyTextButton value={channel.code} className={styles.copyButton}>
            复制<span className="sr-only">邀请码</span>
          </CopyTextButton>
        </div>
      )}
      <p className={styles.text}>
        {codeInstructions[channelId] ?? (channel.code
          ? `在平台的${action}页面核对邀请码，确认与上方一致。`
          : `按教程找到${action}入口，并核对合作渠道及办理要求。`)}
      </p>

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

      <div className={styles.actions}>
        {channel.registration && (
          <a className={styles.primary} href={channel.registration} target="_blank" rel="sponsored noopener noreferrer">
            通过邀请链接{action}<ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
        <Link className={channel.registration ? styles.link : styles.primary} href={channel.tutorial} prefetch={false}>
          {channel.registration ? `看${action}教程` : channel.code ? "查看邀请码填写步骤" : `查看${action}指引`}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {vipApplyHref && (
        <div className={styles.vip}>
          <Link href={`${vipApplyHref}#application`} prefetch={false} className={styles.vipLink}>
            <Crown size={16} aria-hidden="true" />申请 Wise VIP<ArrowRight size={14} aria-hidden="true" />
          </Link>
          <p className={styles.text}>{broker ? "已有 Wise 合作账户？提交证券账户资料，审核通过后开通。" : "已有 Wise 合作账户？提交账户 UID，核验邀请关系后开通。"}</p>
        </div>
      )}
    </section>
  );
}
