"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { vipCardActions, type VipCardSource } from "@/lib/vip/card";
import { beginVipCardVisit, trackVipCard, watchVipCard } from "@/lib/vip/card-tracking";
import { useVipCardStatus } from "@/lib/vip/use-card-status";
import { ArrowRight, BookOpen, ChartNoAxesCombined, ChevronRight, MessagesSquare } from "lucide-react";
import { PerkArtwork } from "@/app/perk/perk-artwork";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import vipEntry from "./vip-entry.module.css";
import styles from "./vip-benefits-card.module.css";

const benefits = [
  { label: "专属群聊", icon: MessagesSquare, tone: "yellow", text: "和群友一起读财报，交流疑问，复盘市场大事。" },
  { label: "市场投研", icon: BookOpen, tone: "blue", text: "跟读公司研究，看看新数据如何改变原有判断。" },
  { label: "研究工具", icon: ChartNoAxesCombined, tone: "green", text: "用观察清单和点位工具跟踪关注的公司和价格。" },
] as const;

const estimatedValue = "999U";

const statusNotes = {
  ACTIVE: "会员权益已开通",
  NEEDS_REVIEW: "请在会员中心查看需补充的资料",
  PENDING: "申请已提交，正在核验账户",
  REJECTED: "请在会员中心查看审核说明",
};

type Props = {
  source: VipCardSource;
  className?: string;
  compact?: boolean;
  partner?: { href: string; broker: boolean };
};

function joiningNote(source: VipCardSource, partner: Props["partner"]) {
  if (partner) return partner.broker
    ? "提交合作渠道证券账户资料，核验通过后加入"
    : "提交合作账户 UID，核验邀请关系后加入";
  if (source === "platform" || source === "platform-comparison") {
    return "产品福利与会员资格分开，加入须通过合作账户核验";
  }
  return "符合合作渠道条件并通过账户核验后即可加入";
}

export function VipBenefitsCard({ source, compact = false, className, partner }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const status = useVipCardStatus();
  const existing = status && status !== "NEW" ? status : null;
  const point = source === "point" || source === "point-detail";
  const note = existing ? statusNotes[existing] : joiningNote(source, partner);

  useEffect(() => {
    if (status === "NEW" && card.current) return watchVipCard(card.current, source);
  }, [status, source]);

  function action(via: "card" | "dialog") {
    return <Link href={existing ? "/account/vip" : partner?.href ?? "/vip/apply"} prefetch={false}
      className={`${vipEntry.solid} ${vipEntry.motion} ${styles.join}`}
      onClick={event => {
        if (!existing && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          beginVipCardVisit(source, via);
        }
      }}>
      {existing ? vipCardActions[existing] : VIP_JOIN_LABEL}<ArrowRight size={16} aria-hidden />
    </Link>;
  }

  return (
    <div ref={card} className={[styles.card, compact && styles.compact, className].filter(Boolean).join(" ")}
      data-vip-benefits-card={source} role="region" aria-label="Wise VIP 专属权益">
      <div className={styles.body}>
        <div className={styles.heading}>
          <div>
            <h2>Wise VIP 专属权益</h2>
            <div className={styles.value}>参考价值 <strong>{estimatedValue}</strong></div>
          </div>
          <PerkArtwork name="crown" className={styles.crown} />
        </div>
        {point && <p className={styles.context}>VIP 可查看完整参考位、分析条件与历史版本。</p>}
        <ul className={styles.perks}>
          {benefits.map(({ label, icon: Icon }) => (
            <li key={label}><Icon size={15} aria-hidden />{label}</li>
          ))}
        </ul>
        <div className={styles.actions}>
          {action("card")}
          <Dialog onOpenChange={open => { if (open && !existing) trackVipCard("details", source); }}>
            <DialogTrigger className={styles.more}>查看权益<ChevronRight size={15} aria-hidden /></DialogTrigger>
            <DialogContent className={styles.dialog} overlayClassName={styles.overlay} closeLabel="关闭权益说明">
              <div className={styles.intro}>
                <PerkArtwork name="crown" className={styles.badge} />
                <div>
                  <DialogTitle className={styles.title}>Wise VIP 专属权益</DialogTitle>
                  <DialogDescription className={styles.estimate}>
                    WiseInvest 估算整套权益价值约 {estimatedValue}，不可折现。
                  </DialogDescription>
                </div>
              </div>
              <ul className={styles.list}>
                {benefits.map(({ label, icon: Icon, text, tone }) => (
                  <li key={label}>
                    <span data-sample-tone={tone}><Icon size={18} aria-hidden /></span>
                    <div><strong>{label}</strong><p>{text}</p></div>
                  </li>
                ))}
              </ul>
              <div className={styles.conditions}>
                <strong>{existing ? note : "如何免费加入？"}</strong>
                <p>{VIP_FREE_MEMBERSHIP_NOTE}开户、入金、交易要求和费用因平台而异。</p>
              </div>
              <div className={styles.actions}>
                {action("dialog")}
                <Link href={point ? "/vip#how-it-works" : "/vip"} prefetch={false} className={styles.more}>了解 Wise VIP<ChevronRight size={15} aria-hidden /></Link>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <div className={styles.note}>{note}</div>
      </div>
    </div>
  );
}
