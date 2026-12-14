import Link from "next/link";
import { ArrowRight, Crown } from "lucide-react";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import styles from "./vip-discovery-card.module.css";
import vipEntry from "./vip-entry.module.css";

type VipDiscoveryCardProps = {
  context?: "learning" | "products" | "broker";
  compact?: boolean;
  variant?: "inline" | "panel" | "rail" | "orb";
  className?: string;
};

export function VipDiscoveryCard({ context = "learning", compact = false, variant = "inline", className }: VipDiscoveryCardProps) {
  const expanded = variant === "panel" || variant === "rail";
  const isOrb = variant === "orb";
  const title = context === "broker"
    ? "通过券商开户，申请成为 VIP"
    : context === "products"
      ? "注册使用产品，申请成为 VIP"
      : "Wise VIP 学习社群";
  const action = <span className={`${vipEntry.cta} ${styles.action}`} aria-hidden="true">{VIP_JOIN_LABEL}<ArrowRight size={13} strokeWidth={1.8} /></span>;

  return (
    <Link
      href="/vip/apply"
      prefetch={false}
      className={[styles.card, styles[variant], vipEntry.motion, compact ? styles.compact : "", className].filter(Boolean).join(" ")}
      data-vip-discovery={context}
      data-vip-variant={variant}
      aria-label={`${VIP_JOIN_LABEL}，${title}`}
    >
      <span className={styles.heading}>
        <span className={`${vipEntry.crown} ${styles.icon}`}><Crown size={20} strokeWidth={1.7} aria-hidden="true" /></span>
        <span className={styles.copy}>
          <strong className={styles.title}>{isOrb ? "Wise VIP" : title}</strong>
          {!expanded && <span className={styles.description}>{isOrb ? <>学习群聊 · 定期分享<br />专属内容与工具</> : compact ? "学习群聊 · 定期分享 · 专属工具" : "社群、投研与专属工具"}</span>}
        </span>
        {!expanded && action}
      </span>
      {expanded && <>
        <span className={styles.benefits}>
          <span><strong>一起交流</strong><span>学习群聊，每日 / 每周内容与点位分享</span></span>
          <span><strong>深入学习</strong><span>美股、加密、ETF 等主题内容与工具</span></span>
          {variant === "rail" && <span><strong>全站通用</strong><span>主站升级，同步解锁各分站 VIP 区域</span></span>}
        </span>
        {variant === "rail" && <span className={styles.requirements}>{VIP_FREE_MEMBERSHIP_NOTE}</span>}
        <span className={styles.footer}>{action}</span>
      </>}
    </Link>
  );
}
