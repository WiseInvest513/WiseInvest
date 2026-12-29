import { getRegistrationChannelByBrand } from "@/lib/registration-channels";
import { getRegistrationVipApplyHref } from "@/lib/article-vip-invitation";
import { ArrowUpRight, Crown } from "lucide-react";
import { ExchangeRegistrationLink } from "@/components/exchange-registration-link";
import { exchangeAction } from "@/lib/exchange-events";
import { CopyTextButton } from "@/components/copy-text-button";
import { getRegistrationBrand } from "@/lib/registration-brands";
import { resolveRegistrationBenefits, getRegistrationBenefitSnapshot } from "@/lib/registration-benefits";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import { cn } from "@/lib/utils";
import styles from "./article-registration-card.module.css";
import vipEntry from "./vip-entry.module.css";
import type { RegistrationCallout } from "@/lib/article-registration";

export function ArticleRegistrationCard({
  title,
  href: suppliedHref,
  code: suppliedCode,
  codeLabel = "邀请码",
  benefitText,
  benefitPolicyId,
  syncChannel,
  asOf,
}: Omit<RegistrationCallout, "codeLabel"> & { codeLabel?: RegistrationCallout["codeLabel"]; asOf?: Date }) {
  const brand = getRegistrationBrand(suppliedHref, title, asOf);
  const tracking = codeLabel === "邀请码" && !/wallet|card|钱包|卡/i.test(title)
    ? exchangeAction(brand?.name, "article") : undefined;
  const vipHref = getRegistrationVipApplyHref(brand?.name, title, codeLabel);
  const product = brand ? getRegistrationChannelByBrand(brand.name) : undefined;
  const channel = syncChannel ? product : undefined;
  const href = channel ? channel.registration : suppliedHref;
  const code = channel ? channel.code : suppliedCode;
  // An explicit Markdown benefit takes precedence when it differs from the
  // approved rich layout, so a later content correction is never hidden.
  const defaults = benefitPolicyId ? getRegistrationBenefitSnapshot(brand?.name ?? "", benefitPolicyId, asOf) : brand?.benefits;
  const benefits = resolveRegistrationBenefits(defaults, benefitText, codeLabel === "优惠码");
  const singleBenefit = benefits?.items.length === 1 ? benefits.items[0] : undefined;
  const compactPolicy = Boolean(singleBenefit && benefits?.detailsHref && benefits.updatedAt);
  const benefitTitle = benefits?.title ?? (codeLabel === "优惠码" ? "优惠说明" : "邀请福利");

  return (
    <aside
      aria-label={code ? `${title}，${codeLabel} ${code}` : `${title}，邀请链接`}
      data-brand-tone={brand?.tone ?? "neutral"}
      className={cn(styles.card, "my-6 rounded-2xl border p-4 shadow-sm first:mt-0")}
    >
      <div className={styles.layout} data-has-brand={Boolean(brand)}>
        <div className={styles.content}>
          <div className={styles.intro}>
            {brand ? <img src={brand.iconSrc} alt="" width={40} height={40} className={styles.brandMark} aria-hidden="true" /> : null}
            <div className="min-w-0">
              <p className={cn(styles.eyebrow, "text-[10px] font-bold tracking-wider")}>Wise Invest {codeLabel === "优惠码" ? "专属优惠" : "邀请注册"}</p>
              <p className="mt-1 text-base font-bold text-slate-950 dark:text-white">{title}</p>
              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                {href
                  ? code ? codeLabel === "优惠码" ? "通过下方链接购买，结算时填写优惠码。" : "通过邀请链接注册，确认邀请码已填入。" : "通过邀请链接进入，按页面提示完成注册。"
                  : code ? `在 App ${title.startsWith("申请") ? "申请" : "注册"}页面填写${codeLabel}，核对后提交。` : "按开户指引联系办理，先确认本人资格与渠道权益。"}
              </p>
            </div>
          </div>
          <div className={styles.actions}>
            {code ? <div className={cn(styles.codeBox, "rounded-lg border bg-white dark:bg-slate-950/50")}>
              <span className={cn(styles.codeLabel, "text-slate-500 dark:text-slate-400")}>{codeLabel}</span>
              <code className={cn(styles.code, "select-all font-mono font-bold text-slate-950 dark:text-slate-100")}>{code}</code>
              <CopyTextButton value={code} tracking={tracking} className={styles.copyButton}>
                <span className={styles.copyLabel}>复制</span><span className="sr-only">{codeLabel}</span>
              </CopyTextButton>
            </div> : null}
            {href ? <ExchangeRegistrationLink
              data-article-invite={codeLabel === "邀请码" && /^(注册|申请|开通)\s/.test(title) ? "register" : "offer"}
              tracking={tracking}
              href={href}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className={cn(styles.registerLink, "inline-flex shrink-0 items-center justify-center rounded-lg font-bold transition-colors")}
            >
              {code ? codeLabel === "优惠码" ? "使用优惠码" : "邀请码链接进行注册" : "通过邀请链接注册"}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </ExchangeRegistrationLink> : null}
          </div>
        </div>
        <section className={styles.benefits} aria-label={benefitTitle}>
          <div className={styles.benefitHeading}>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{benefitTitle}</span>
            {!compactPolicy && singleBenefit?.value ? <strong className={cn(styles.benefitValue, "text-lg font-bold tracking-tight")}>{singleBenefit.value}</strong> : null}
            {benefits?.period && (!singleBenefit || compactPolicy) ? <span className="text-[11px] text-slate-500 dark:text-slate-400">{benefits.period}</span> : null}
          </div>
          <ul className={styles.benefitList}>
            {benefits ? benefits.items.map((item) => (
              <li key={item.label}>
                <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                  {(!singleBenefit || compactPolicy) && item.value && <strong className={cn(styles.benefitValue, "text-sm")}>{item.value} </strong>}
                  {item.label && <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>}
                  {singleBenefit && !compactPolicy && benefits.period && <span className="text-[11px]"> · {benefits.period}</span>}
                  {(!singleBenefit || compactPolicy) && <>{item.label && " · "}{item.condition}</>}
                </p>
                {singleBenefit && !compactPolicy && <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.condition}</p>}
              </li>
            )) : benefitText ? <li className="text-sm leading-6 text-slate-700 dark:text-slate-200">{benefitText}</li> : (
              <li>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    福利待补充
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    {brand?.benefitGap ?? "正文未写明具体奖励金额、比例及领取条件，待补充。"}
                </p>
              </li>
            )}
          </ul>
          {benefits?.updatedAt && !compactPolicy ? <p className="mt-1.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">资料更新：{benefits.updatedAt}{benefits.sourceHref ? <> · <a href={benefits.sourceHref} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{benefits.sourceLabel ?? "规则来源"}</a></> : null}</p> : null}
          {benefits?.note ? <p className="mt-1.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">{benefits.note}</p> : null}
          {benefits?.detailsHref ? <a href={benefits.detailsHref} className={styles.benefitsLink}>
            活动详情
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a> : null}
        </section>
        {brand ? (
          <div className={styles.brandVisual} aria-hidden="true">
            <div className={styles.brandFloat}>
              <img
                src={brand.iconSrc}
                alt=""
                draggable={false}
                width={256}
                height={256}
                className={styles.watermark}
              />
            </div>
          </div>
        ) : null}
      </div>
      {vipHref && <div className={styles.vipRow} data-registration-vip data-reading-chrome>
        <p className={styles.vipTitle}><Crown size={16} aria-hidden="true" />账户达标并通过核验后，可免费加入 Wise VIP 群</p>
        <a href={vipHref} className={cn(styles.vipLink, vipEntry.solid, vipEntry.motion)} aria-label={`${VIP_JOIN_LABEL}（通过${brand?.name}账户）`}>
          {VIP_JOIN_LABEL} <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>}
    </aside>
  );
}
