"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronRight, Copy, Crown, FileText, History, UserRoundPlus } from "lucide-react";
import {
  buildInvitationShareCopy,
  type InvitationShareCopyOptions,
  type InvitationShareUpdate,
} from "@/lib/invitations/share-copy";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import styles from "./invitation-copy-library.module.css";

const updateLabels = { published: "新发布", updated: "已更新", benefit: "当期活动", vip: "VIP 动态" };

function CopyCard({ options, title, audience }: {
  options: InvitationShareCopyOptions;
  title: string;
  audience?: string;
}) {
  const [feedback, setFeedback] = useState<"copied" | "manual">();
  const manualInput = useRef<HTMLTextAreaElement>(null);
  const text = buildInvitationShareCopy(options);
  const Icon = options.variant === "register" ? UserRoundPlus : options.variant === "vip" ? Crown : BookOpen;

  useEffect(() => {
    if (feedback === "manual") {
      manualInput.current?.focus();
      manualInput.current?.select();
    }
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(buildInvitationShareCopy({ ...options, origin: window.location.origin }));
      setFeedback("copied");
    } catch {
      if (feedback === "manual") {
        manualInput.current?.focus();
        manualInput.current?.select();
      }
      setFeedback("manual");
    }
  }

  // The preview notice is already displayed once, at the top of the library.
  const paragraphs = text.split("\n\n").slice(options.invitationCode ? 0 : 1);
  return (
    <article className={styles.card} data-tone={options.variant === "vip" ? "gold" : "blue"}>
      <header className={styles.cardHeading}>
        <div><span className={styles.cardIcon}><Icon size={18} aria-hidden /></span><h3>{title}</h3></div>
        <button className={styles.copy} type="button" aria-label={`复制${title}文案`} onClick={copy}>
          {feedback === "copied" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          {feedback === "copied" ? "已复制" : "复制文案"}
        </button>
      </header>
      {audience && <p className={styles.audience}>{audience}</p>}
      <div className={styles.preview}>
        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>
      <p role="status" className={styles.feedback} hidden={!feedback}>
        {feedback === "manual" ? "已选中文案，可手动复制。" : options.invitationCode ? "文案已复制。" : "示例文案已复制。"}
      </p>
      {feedback === "manual" && <textarea ref={manualInput} className={styles.manual} aria-label={`${title}完整文案`} value={text} rows={5} readOnly />}
    </article>
  );
}

export function InvitationCopyLibrary({ invitationCode, updates, vipServices }: {
  invitationCode?: string;
  updates: readonly InvitationShareUpdate[];
  vipServices?: InvitationShareUpdate | null;
}) {
  const [origin, setOrigin] = useState<string>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = updates[selectedIndex] ?? updates[0];
  const invitation = { invitationCode, origin };

  useEffect(() => {
    if (invitationCode) setOrigin(window.location.origin);
  }, [invitationCode]);

  return (
    <section className={styles.library} aria-labelledby="invitation-copy-heading" id="invitation-copy">
      <header className={styles.libraryHeading}>
        <div><FileText size={18} aria-hidden /><h2 id="invitation-copy-heading">邀请文案</h2></div>
        {!invitationCode && <small>演示 · 注册链接仅供示例</small>}
      </header>
      <div className={styles.grid}>
        <CopyCard title="邀请注册" audience="适合第一次接触 Wise Invest 的朋友" options={{ ...invitation, variant: "register" }} />
        <CopyCard title={VIP_JOIN_LABEL} audience="适合想持续参与市场投研交流的朋友" options={{ ...invitation, variant: "vip", services: vipServices }} />
      </div>
      {selected && (
        <section className={styles.updates} aria-labelledby="invitation-updates-heading">
          <header className={styles.libraryHeading}><div><History size={18} aria-hidden /><h2 id="invitation-updates-heading">分享近期更新</h2></div></header>
          <div className={styles.grid}>
            <ul className={styles.updateList} aria-label="选择要分享的更新">
              {updates.map((update, index) => (
                <li key={update.href ?? update.title}>
                  <button type="button" aria-pressed={update === selected} onClick={() => setSelectedIndex(index)}>
                    <span>
                      <small>{update.kind ? updateLabels[update.kind] : "已更新"} {update.date && <time dateTime={update.date}>{update.date}</time>}</small>
                      <strong>{update.title}</strong>
                      {update.audience && <span className={styles.updateAudience}>{update.audience.startsWith("适合") ? update.audience : "适合" + update.audience}</span>}
                    </span>
                    <ChevronRight size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <CopyCard key={selected.href ?? selected.title} title="分享这条更新" options={{ ...invitation, variant: "update", update: selected }} />
          </div>
        </section>
      )}
    </section>
  );
}
