import Link from "next/link";
import { ArrowRight, BookOpen, Crown, MessagesSquare, ShieldCheck, Sparkles } from "lucide-react";
import { vipApplyPath } from "@/lib/article-vip-invitation";
import styles from "./account-membership-panel.module.css";

export type AccountMembershipDetails = {
  latestApplication?: { status: string; partner: { slug: string; name: string } } | null;
  entitlementKeys?: readonly string[];
};

export function getPreviewMembershipTier(tier?: string | string[]) {
  if (tier === "vip") return "VIP";
  if (tier === "svip") return "VIP_PLUS";
  return "MEMBER";
}

export function AccountMembershipPanel({
  tier, details, previewHref,
}: {
  tier: string;
  details?: AccountMembershipDetails;
  previewHref?: string;
}) {
  const svip = tier === "VIP_PLUS";
  const vip = tier === "VIP" || svip;
  const latest = details?.latestApplication;
  const pending = latest?.status === "PENDING";
  const needsReview = latest?.status === "NEEDS_REVIEW" || latest?.status === "REJECTED";
  const portal = previewHref ?? "/account/vip";
  const apply = previewHref ? `${previewHref}#application` : `${vipApplyPath(needsReview ? latest?.partner.slug : undefined)}#application`;
  const title = vip ? `你已经是 Wise ${svip ? "SVIP" : "VIP"} 用户` : pending ? "VIP 申请正在审核" : needsReview ? "VIP 申请需确认资料" : "申请 Wise VIP";
  const description = vip
    ? "在会员中心查看当前权益、入口和合作账户记录。"
    : pending
      ? `${latest?.partner.name} 的申请已提交，审核结果会同步到此账户。`
      : needsReview
        ? `查看${latest?.partner.name}的审核说明，再补充相应资料。`
        : "已有符合条件的 Wise 合作账户？提交账户标识、个人微信号和所在城市，审核通过后开通会员权益。";

  return (
    <section className={styles.panel} data-tier={tier} aria-labelledby="account-membership-heading">
      <div className={styles.identity}>
        <span className={styles.mark}><Crown size={24} strokeWidth={1.7} aria-hidden="true" /></span>
        <div>
          <h2 id="account-membership-heading">{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {vip ? (
        <ul aria-label="当前会员权益" className={styles.benefits}>
          <li><BookOpen size={15} aria-hidden="true" />VIP 内容中心</li>
          {details?.entitlementKeys?.includes("vip_group") && <li><MessagesSquare size={15} aria-hidden="true" />VIP 专属社群</li>}
          {svip && details?.entitlementKeys?.includes("vip_plus") && <li><Sparkles size={15} aria-hidden="true" />SVIP 服务沟通与资源对接</li>}
        </ul>
      ) : (
        <ul aria-label="审核通过后的权益" className={styles.benefits}>
          <li><MessagesSquare size={15} aria-hidden="true" />会员社群交流</li>
          <li><BookOpen size={15} aria-hidden="true" />观察清单与市场复盘</li>
        </ul>
      )}
      <div className={styles.actions}>
        <Link prefetch={false} href={vip ? (previewHref ? `${previewHref}#member-benefits` : "/account/vip/content") : pending ? portal : apply} className={styles.primary}>
          {vip ? "进入 VIP 内容" : pending ? "查看审核进度" : needsReview ? "补充申请资料" : "开始申请"}<ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link prefetch={false} href={previewHref ? (vip ? portal : "/vip#vip-services") : portal} className={styles.secondary}>
          <ShieldCheck size={15} aria-hidden="true" />{vip ? "我的会员中心" : "了解会员权益"}
        </Link>
      </div>
    </section>
  );
}
