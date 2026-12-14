import { ArrowUpRight, Crown } from "lucide-react";
import { getArticleVipApplyHref, type ArticleVipReference } from "@/lib/article-vip-invitation";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import styles from "./article-vip-reference-prompt.module.css";
import vipEntry from "./vip-entry.module.css";

export function ArticleVipReferencePrompt({ references }: { references: readonly ArticleVipReference[] }) {
  const reference = references[0];
  if (!reference) return null;

  const single = references.length === 1;
  return <aside className={`${styles.root} ${vipEntry.motion}`} data-vip-reference-prompt aria-label="合作账户申请 Wise VIP">
    <div className={styles.trigger}>
      <span className={`${styles.emblem} ${vipEntry.crown}`}><Crown size={17} strokeWidth={1.6} aria-hidden="true" /></span>
      <div className={styles.copy}>
        <strong className={styles.triggerTitle}>{single ? `通过 ${reference.invitation.platform}，申请 Wise VIP` : "通过这些合作平台，申请 Wise VIP"}</strong>
        <p className={styles.summary}>Wise VIP 不收取会员费。可按上方教程通过 Wise 渠道{single && reference.invitation.kind === "broker" ? "开户" : "注册"}。已有合作账户且符合条件，可提交申请，核验通过后享会员社群、投研和工具。</p>
        <div className={styles.actions}>
          {references.map(({ invitation }) => <a key={invitation.platform} className={vipEntry.cta} href={getArticleVipApplyHref(invitation)}
            aria-label={single ? `${VIP_JOIN_LABEL}（通过${invitation.platform}账户）` : `用${invitation.platform}申请 Wise VIP`}>{single ? VIP_JOIN_LABEL : `用${invitation.platform}申请`} <ArrowUpRight size={14} aria-hidden="true" /></a>)}
        </div>
      </div>
    </div>
  </aside>;
}
