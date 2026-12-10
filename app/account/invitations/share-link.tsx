"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Ticket } from "lucide-react";
import { buildPersonalInvitationUrl } from "@/lib/invitations/links";
import styles from "./share-link.module.css";

const sampleCode = "ABCDEF";
const sampleUrl = "/register?ref=" + sampleCode;
const fieldNames = { link: "邀请链接", code: "邀请码" } as const;
type ShareField = keyof typeof fieldNames;

export function ShareLink({ invitationCode }: { invitationCode?: string }) {
  const [origin, setOrigin] = useState<string>();
  const url = invitationCode ? buildPersonalInvitationUrl(invitationCode, origin) : sampleUrl;
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState<ShareField | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (invitationCode) setOrigin(window.location.origin);
  }, [invitationCode]);

  async function copy(field: ShareField) {
    if (!invitationCode) return;
    const name = fieldNames[field];
    const origin = window.location.origin;
    const values = {
      code: invitationCode,
      link: buildPersonalInvitationUrl(invitationCode, origin),
    };
    try {
      await navigator.clipboard.writeText(values[field]);
      setCopied(field);
      setMessage(name + "已复制。");
    } catch {
      const input = { code: codeInput, link: urlInput }[field].current;
      if (input) {
        input.value = values[field];
        input.focus();
        input.select();
      }
      setCopied(null);
      setMessage("已选中" + name + "，可手动复制。");
    }
  }

  return (
    <div className={styles.share}>
      <div className={styles.linkRow}>
        <label htmlFor="invitation-share-link" className={styles.linkIcon}>
          <Link2 size={18} aria-hidden />
          <span className="sr-only">{invitationCode ? "邀请链接" : "示例邀请链接"}</span>
        </label>
        <input className={styles.url} id="invitation-share-link" ref={urlInput}
          readOnly disabled={!invitationCode} value={url} onFocus={event => event.currentTarget.select()} />
        <button className={styles.copyLink} type="button" onClick={() => copy("link")}
          disabled={!invitationCode} aria-label="复制邀请链接">
          {copied === "link" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          {copied === "link" ? "已复制" : <span>复制<span className={styles.linkWord}>链接</span></span>}
        </button>
      </div>
      <div className={styles.codeRow}>
        <label htmlFor="invitation-share-code"><Ticket size={15} aria-hidden />{invitationCode ? "邀请码" : "示例邀请码"}</label>
        <input className={styles.code} id="invitation-share-code" ref={codeInput}
          readOnly disabled={!invitationCode} value={invitationCode || sampleCode} onFocus={event => event.currentTarget.select()} />
        <button className={styles.copyCode} type="button" onClick={() => copy("code")}
          disabled={!invitationCode} aria-label="复制邀请码">
          {copied === "code" ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
          {copied === "code" ? "已复制" : "复制"}
        </button>
      </div>
      <p role="status" className={styles.feedback} hidden={!message}>{message}</p>
    </div>
  );
}
