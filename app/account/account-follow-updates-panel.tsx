"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, BellOff, Check, CheckCheck, Mail, Plus, SlidersHorizontal, X } from "lucide-react";
import type { AccountFollowSnapshot, AccountFollowTopic } from "@/lib/account-follow-updates";
import type { InboxMessage, InboxSnapshot } from "@/lib/account-inbox";
import styles from "./account-follow-updates.module.css";

const endpoint = "/api/account/inbox";
async function snapshotRequest(options: RequestInit) {
  const response = await fetch(endpoint, { cache: "no-store", ...options });
  if (!response.ok) throw new Error("Inbox request failed");
  return await response.json() as InboxSnapshot;
}

export function AccountFollowUpdatesPanel({ topics, previewData }: {
  topics: readonly AccountFollowTopic[];
  previewData?: AccountFollowSnapshot;
}) {
  const headingId = useId();
  const params = useSearchParams();
  const requested = params?.get("panel");
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [snapshot, setSnapshot] = useState<InboxSnapshot | null>(() => {
    if (!previewData) return null;
    const messages: InboxMessage[] = previewData.updates.filter(u => previewData.followedTopicIds.includes(u.topicId))
      .map((u, index) => ({ ...u, key: u.href, read: index > 0, kind: u.kind === "updated" ? "有更新" : "新发布",
        source: topics.find(topic => topic.id === u.topicId)?.title ?? "" }));
    return { followedTopicIds: previewData.followedTopicIds, muted: false, unread: Math.min(messages.length, 1), messages };
  });

  function show(manage: boolean) {
    setEditing(manage);
    if (!dialog.current?.open) dialog.current?.showModal();
  }
  useEffect(() => {
    if (requested === "inbox" || requested === "following") show(requested === "following");
    else dialog.current?.close();
  }, [requested]);

  useEffect(() => {
    if (previewData) return;
    const controller = new AbortController();
    snapshotRequest({ signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setSnapshot(data); })
      .catch(() => { if (!controller.signal.aborted) setError("暂时无法读取消息，请稍后重试。"); });
    return () => controller.abort();
  }, [previewData, retry]);

  const selected = snapshot?.followedTopicIds ?? [];
  const followed = topics.filter(t => selected.includes(t.id));
  const messages = snapshot?.messages ?? [];
  const unread = messages.filter(m => !m.read);
  const count = snapshot?.unread ?? 0;

  async function change(command: { read: string[] } | { muted: boolean } | { topicId: string; followed: boolean }) {
    if (!snapshot || (pending && !("read" in command))) return;
    setError("");
    if (previewData) {
      const changed = messages.map(m => "read" in command && command.read.includes(m.key) ? { ...m, read: true } : m);
      const muted = "muted" in command ? command.muted : snapshot.muted;
      const ids = "followed" in command ? command.followed ? [...selected, command.topicId] : selected.filter(id => id !== command.topicId) : selected;
      setSnapshot({ muted, followedTopicIds: ids, messages: changed, unread: muted ? 0 : changed.filter(m => !m.read).length });
      return;
    }
    setPending(true);
    const options = { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command), keepalive: true };
    try {
      if ("topicId" in command) {
        const response = await fetch("/api/account/follow-updates", options);
        if (!response.ok) throw new Error("Follow update failed");
        setSnapshot(await snapshotRequest({}));
      } else {
        setSnapshot(await snapshotRequest(options));
      }
      window.dispatchEvent(new Event("wise-inbox-change"));
    } catch {
      setError("未能保存，请重试。");
    } finally {
      setPending(false);
    }
  }
  const choices = <div className={styles.topicList}>
    {topics.map(topic => {
      const on = selected.includes(topic.id);
      return <button type="button" className={styles.topicChoice} key={topic.id} aria-pressed={on} disabled={pending}
        onClick={() => void change({ topicId: topic.id, followed: !on })}>
        {topic.icon && <Image src={topic.icon} alt="" width={18} height={18} unoptimized />}
        {topic.title}{on ? <Check size={13} /> : <Plus size={13} />}
      </button>;
    })}
  </div>;
  const notice = error ? <div className={styles.error} role="alert">{error}
    <button type="button" onClick={() => { setError(""); setRetry(v => v + 1); }}>重试</button></div>
    : !snapshot ? <p className={styles.empty} role="status">正在读取关注的更新…</p> : null;
  const list = (items: InboxMessage[]) => items.length ? <ul className={styles.updates}>
    {items.map(m => <li key={m.key}>
      <Link href={m.href} prefetch={false} className={styles.item}
        onClick={() => { if (!m.read) void change({ read: [m.key] }); }} data-list-lift="row">
        <span className={styles.itemBody}>
          <span className={styles.itemMeta}>
            {!m.read && <span className={styles.dot} aria-label="未读" />}
            <span className={styles.kind} data-kind={m.kind === "有更新" ? "updated" : ""}>{m.kind}</span>
            {m.source}<time dateTime={m.date}>{m.date.slice(5).replace("-", "/")}</time>
          </span>
          <strong>{m.title}</strong>
        </span><ArrowRight size={15} className={styles.arrow} />
      </Link>
    </li>)}
  </ul> : <p className={styles.empty}>{followed.length ? "关注的主题近 30 天没有新发布或有更新的文章，也没有进行中的活动。" : "关注感兴趣的主题，或收藏文章、系列与分类，有更新时在这里查看。"}</p>;

  return <section className={styles.panel} aria-labelledby={headingId}>
    <header className={styles.header}>
      <h2 id={headingId}><button type="button" className={styles.inbox} onClick={() => show(false)}>
        <span className={styles.headingIcon}><Mail size={18} /></span>站内信
        {count > 0 && <span className={styles.count} aria-label={count + " 条未读"}>{count}</span>}
      </button></h2>
      <button type="button" className={styles.manage} onClick={() => show(true)}><SlidersHorizontal size={15} />管理关注</button>
    </header>
    {notice}
    {snapshot && <>
      {followed.length ? <div className={styles.topicList}>{followed.map(t =>
        <Link className={styles.topicLink} key={t.id} href={t.href} data-list-lift="tile">{t.title}</Link>)}</div> : choices}
      {list(messages.slice(0, 3))}
      {messages.length > 0 && <button className={styles.more} type="button" onClick={() => show(false)}>查看全部站内信 <ArrowRight size={14} /></button>}
    </>}
    <dialog ref={dialog} className={styles.dialog} aria-label={editing ? "关注管理" : "站内信"}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onClose={() => {
        const url = new URL(window.location.href);
        if (url.searchParams.has("panel")) {
          url.searchParams.delete("panel");
          window.history.replaceState(null, "", url);
        }
      }}>
      <div className={styles.dialogBody}>
        <header className={styles.header}>
          <h2>{editing ? "关注管理" : "站内信"}</h2>
          <button className={styles.manage} type="button" onClick={() => setEditing(!editing)}>
            {editing ? "返回站内信" : "管理关注"}</button>
          <button className={styles.close} type="button" aria-label="关闭" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </header>
        {notice}
        {snapshot && (editing ? <>
          <p className={styles.empty}>选择想跟进的主题。已收藏的分类、系列和文章也会自动提醒，重复内容只显示一次。</p>
          {choices}
          <button type="button" className={styles.more} disabled={pending} onClick={() => void change({ muted: !snapshot.muted })}>
            {snapshot.muted ? <><Bell size={15} />开启未读提醒</> : <><BellOff size={15} />关闭未读提醒</>}
          </button>
        </> : <>
          <div className={styles.actions}><span>{snapshot.muted ? "未读提醒已关闭" : unread.length + " 条未读"}</span>
            <button type="button" disabled={!unread.length || pending} onClick={() => void change({ read: unread.map(m => m.key) })}>
              <CheckCheck size={15} />全部已读</button>
          </div>
          {list(messages)}
        </>)}
      </div>
    </dialog>
  </section>;
}
