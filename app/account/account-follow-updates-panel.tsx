"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, Check, Plus, SlidersHorizontal } from "lucide-react";
import type {
  AccountFollowSnapshot,
  AccountFollowTopic,
} from "@/lib/account-follow-updates";
import styles from "./account-follow-updates.module.css";

const endpoint = "/api/account/follow-updates";

async function readFollowSnapshot(response: Response): Promise<AccountFollowSnapshot> {
  const data = await response.json().catch(() => null) as AccountFollowSnapshot | null;
  if (!response.ok || !Array.isArray(data?.followedTopicIds) || !Array.isArray(data.updates)) {
    throw new Error("Invalid follow updates response");
  }
  return data;
}

export function AccountFollowUpdatesPanel({ topics, previewData }: {
  topics: readonly AccountFollowTopic[];
  previewData?: AccountFollowSnapshot;
}) {
  const headingId = useId();
  const optionsId = useId();
  const [snapshot, setSnapshot] = useState<AccountFollowSnapshot | null>(previewData ?? null);
  const [editing, setEditing] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pendingTopic, setPendingTopic] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (previewData) return;
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal })
      .then(readFollowSnapshot)
      .then(data => {
        if (!controller.signal.aborted) setSnapshot(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("暂时无法读取关注，请稍后重试。");
      });
    return () => controller.abort();
  }, [previewData, retry]);

  const selected = snapshot?.followedTopicIds ?? [];
  const followed = topics.filter(topic => selected.includes(topic.id));
  const updates = (snapshot?.updates ?? []).filter(update => selected.includes(update.topicId)).slice(0, 3);

  async function toggleTopic(topicId: string) {
    if (!snapshot || pendingTopic) return;
    const isFollowed = selected.includes(topicId);
    setEditing(true);
    setError("");
    if (previewData) {
      setSnapshot({
        ...snapshot,
        followedTopicIds: isFollowed ? selected.filter(id => id !== topicId) : [...selected, topicId],
      });
      return;
    }

    setPendingTopic(topicId);
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, followed: !isFollowed }),
      });
      setSnapshot(await readFollowSnapshot(response));
    } catch {
      setError("暂时无法更新关注，请稍后重试。");
    } finally {
      setPendingTopic(null);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby={headingId} aria-busy={(!snapshot && !error) || Boolean(pendingTopic)}>
      <header className={styles.header}>
        <span className={styles.headingIcon}><Bell size={18} aria-hidden="true" /></span>
        <h2 id={headingId}>我关注的更新</h2>
        {snapshot && followed.length > 0 && (
          <button className={styles.manage} type="button" aria-expanded={editing} aria-controls={optionsId}
            onClick={() => setEditing(value => !value)}>
            {editing ? <Check size={15} aria-hidden="true" /> : <SlidersHorizontal size={15} aria-hidden="true" />}
            {editing ? "完成" : "管理关注"}
          </button>
        )}
      </header>

      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          {!snapshot && <button type="button" onClick={() => { setError(""); setRetry(value => value + 1); }}>重试</button>}
        </div>
      )}
      {!snapshot && !error && <p className={styles.empty} role="status">正在读取关注的更新…</p>}

      {snapshot && (
        <>
          {followed.length === 0 && <p className={styles.empty}>选几个关注的主题，有新文章或文章更新时就能在这里看到。</p>}
          <fieldset id={optionsId} className={styles.options} hidden={!editing && followed.length > 0} disabled={Boolean(pendingTopic)}>
            <legend className="sr-only">选择关注主题</legend>
            <div className={styles.topicList}>
              {topics.map(topic => {
                const isFollowed = selected.includes(topic.id);
                return (
                  <button className={styles.topicChoice} type="button" key={topic.id} aria-pressed={isFollowed}
                    onClick={() => void toggleTopic(topic.id)}>
                    {topic.icon && <Image src={topic.icon} alt="" width={16} height={16} unoptimized />}
                    {topic.title}
                    {isFollowed ? <Check size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {!editing && followed.length > 0 && (
            <ul className={styles.topicList} aria-label="已关注的主题">
              {followed.map(topic => (
                <li key={topic.id}>
                  <Link href={topic.href} prefetch={false} className={styles.topicLink}>
                    {topic.icon && <Image src={topic.icon} alt="" width={16} height={16} unoptimized />}{topic.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {updates.length > 0 ? (
            <ul className={styles.updates}>
              {updates.map(update => (
                <li key={update.href}>
                  <Link href={update.href} prefetch={false} className={styles.item}>
                    <span className={styles.itemBody}>
                      <span className={styles.itemMeta}>
                        <span className={styles.kind} data-kind={update.kind}>
                          {update.kind === "updated" ? "有更新" : "新发布"}
                        </span>
                        <span>{topics.find(topic => topic.id === update.topicId)?.title}</span>
                        <time dateTime={update.date}>{update.date.slice(5).replace("-", "/")}</time>
                      </span>
                      <strong>{update.title}</strong>
                    </span>
                    <ArrowRight size={15} className={styles.arrow} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : followed.length > 0 ? <p className={styles.empty}>关注的主题近 30 天没有新发布或有更新的文章。</p> : null}
        </>
      )}
    </section>
  );
}
