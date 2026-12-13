"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Link2, Share2, X } from "lucide-react";
import type { WealthTier } from "@/lib/registration-benefits";
import { wealthShareText, wealthStatus, type WealthItem } from "@/lib/wealth";
import styles from "./detail.module.css";

export function Tiers({ tiers, initial }: { tiers: WealthTier[]; initial: number }) {
  const [selected, select] = useState(initial);
  const tier = tiers[selected] ?? tiers[0];
  if (!tier) return null;
  return <>
    {tiers.length > 1 && <div className={styles.options}>{tiers.map((t,n) =>
      <button key={t.label} type="button" aria-pressed={selected === n} onClick={() => select(n)}>{t.label}</button>)}</div>}
    <div className={styles.result} aria-live="polite"><div><small>{tier.label}</small><strong>{tier.value}</strong></div><p>{tier.detail}</p></div>
  </>;
}

export function CampaignActions({ item, url, now }: { item: WealthItem; url: string; now: number }) {
  const [clock, setClock] = useState(now);
  const [feedback, setFeedback] = useState("");
  const [native, setNative] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    setNative(Boolean(navigator.share));
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setClock(time);
      const next = item.start && item.start > time ? item.start : item.end !== undefined ? item.end + 1 : 0;
      if (next > time) timer = window.setTimeout(update, Math.min(next - time, 2147483647));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", update); };
  }, [item.start, item.end]);
  const status = wealthStatus(item, clock);
  const content = wealthShareText(item, clock);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(value === url ? "链接已复制" : "文案和链接已复制");
    } catch {
      const el = text.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(value === url ? el.value.lastIndexOf(url) : 0, el.value.length);
      setFeedback("已选中内容，请使用系统复制。");
    }
  }
  return <>
    <div className={styles.actions} data-status={status}>
      {status === "ended" ? <Link href="/wealth">本期已结束 · 看新活动</Link> :
        <span>{status === "active" ? "进行中" : status === "upcoming" ? "尚未开始" : "项目指南"}</span>}
      <button type="button" onClick={() => { setClock(Date.now()); setFeedback(""); dialog.current?.showModal(); }}><Share2 size={15} />分享</button>
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-label="分享详情" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><h2>{item.end ? "分享本期活动" : "分享项目指南"}</h2><button aria-label="关闭" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
        <textarea ref={text} readOnly rows={8} aria-label="分享文案" value={content + "\n" + url} />
        <div className={styles.copy}>
          <button onClick={() => void copy(url)}><Link2 size={15} />复制链接</button>
          <button onClick={() => void copy(content + "\n" + url)}><Copy size={15} />复制分享文案</button>
        </div>
        {native && <button className={styles.native} onClick={() => void navigator.share({ title:item.title, text:content, url })
          .catch(error => { if (error.name !== "AbortError") setFeedback("请复制文案分享。"); })}><Share2 size={15} />系统分享</button>}
        {feedback && <p role="status">{feedback.includes("已复制") && <Check size={15} />}{feedback}</p>}
      </div>
    </dialog>
  </>;
}
