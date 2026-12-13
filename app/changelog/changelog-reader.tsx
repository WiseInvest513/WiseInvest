"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, GitCommitHorizontal, History } from "lucide-react";
import { changelogCommitSnapshot, changelogEntries, changelogLabels, changelogTracks, changelogTypes, formatChangelogDate, getChangelogPath, type ChangelogTrack, type ChangelogType } from "@/lib/changelog";
import styles from "./changelog.module.css";

type ChangeFilter = "all" | ChangelogType;
const filters: ChangeFilter[] = ["all", ...Object.keys(changelogTypes) as ChangelogType[]];
const availableTypes = new Set(changelogEntries.flatMap(entry => entry.changes.map(change => change.type)));
const mainReleases = changelogEntries.filter(entry => entry.track === "main");
const currentRelease = changelogEntries[0];
const firstRelease = mainReleases.at(-1);
const tracks = Object.keys(changelogTracks) as ChangelogTrack[];

export function ChangelogReader({ initialSlug }: { initialSlug?: string }) {
  const [selectedSlug, setSelectedSlug] = useState(initialSlug ?? (mainReleases[0] ?? currentRelease).slug);
  const [filter, setFilter] = useState<ChangeFilter>("all");
  const entries = filter === "all" ? changelogEntries : changelogEntries.filter(entry => entry.changes.some(change => change.type === filter));
  const selected = entries.find(entry => entry.slug === selectedSlug) ?? entries[0];
  const changes = filter === "all" ? selected.changes : selected.changes.filter(change => change.type === filter);
  const detailRef = useRef<HTMLElement>(null);
  const releaseGroups = tracks
    .map(track => ({ track, label: changelogTracks[track], entries: entries.filter(entry => entry.track === track) }))
    .filter(group => group.entries.length > 0);

  function resetDetailScroll() {
    if (detailRef.current) detailRef.current.scrollTop = 0;
  }

  function selectRelease(slug: string) {
    if (slug === selected.slug) return;
    resetDetailScroll();
    setSelectedSlug(slug);
  }

  function showVersion(slug: string) {
    resetDetailScroll();
    setFilter("all");
    setSelectedSlug(slug);
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <span className={styles.pageIcon}><History size={23} aria-hidden="true" /></span>
        <div>
          <h1>更新历史</h1>
          <p>从 2026 年 1 月首次上线至今，记录主站改版、新功能和日常维护。</p>
        </div>
      </header>

      {firstRelease && <div className={styles.overview} role="group" aria-label="版本沿革">
        <div className={styles.versionJourney}>
          <Link href={getChangelogPath(firstRelease.slug)} prefetch={false} className={styles.initialVersion} onNavigate={event => { event.preventDefault(); showVersion(firstRelease.slug); }}>
            <span>首次上线</span><strong>{`v${firstRelease.version}`}</strong>
          </Link>
          <ArrowRight size={16} aria-hidden="true" />
          <Link href={getChangelogPath(currentRelease.slug)} prefetch={false} className={styles.currentVersion} onNavigate={event => { event.preventDefault(); showVersion(currentRelease.slug); }}>
            <span>当前版本</span><strong>{`v${currentRelease.version}`}</strong>
          </Link>
        </div>
        <p className={styles.commitNote}>
          <span><GitCommitHorizontal size={16} aria-hidden="true" />2026 年主分支提交 <strong>{changelogCommitSnapshot.count} 次</strong></span>
          <small>截至 <time dateTime={changelogCommitSnapshot.through}>{formatChangelogDate(changelogCommitSnapshot.through, false)}</time></small>
        </p>
      </div>}

      <div className={styles.filters} role="group" aria-label="按更新类型筛选">
        {filters.map(type => (
          <button
            type="button"
            key={type}
            data-change-type={type}
            aria-pressed={filter === type}
            disabled={type !== "all" && !availableTypes.has(type)}
            onClick={() => { resetDetailScroll(); setFilter(type); }}
          >{type === "all" ? "全部更新" : changelogTypes[type]}</button>
        ))}
      </div>

      <div className={styles.reader}>
        <nav className={styles.directory} aria-label="更新记录">
          <div className={styles.directoryHeader}><CalendarDays size={16} aria-hidden="true" />更新记录</div>
          <div className={styles.directoryList}>
            {releaseGroups.map(({ track, label, entries }) => (
              <section key={track} data-track={track} aria-labelledby={`releases-${track}`}>
                <h2 id={`releases-${track}`} className={styles.groupTitle}>{label}</h2>
                <ol>
                  {entries.map(entry => (
                    <li key={entry.slug}>
                      <Link
                        className={styles.release}
                        href={getChangelogPath(entry.slug)}
                        prefetch={false}
                        aria-current={selected.slug === entry.slug ? "true" : undefined}
                        aria-controls="changelog-detail"
                        onNavigate={event => {
                          event.preventDefault();
                          selectRelease(entry.slug);
                        }}
                      >
                        <span>
                          <span className={styles.releaseMeta}>
                            <time dateTime={entry.date}>{formatChangelogDate(entry.date)}</time>
                            <span className={styles.releaseVersion}>{`v${entry.version}`}</span>
                          </span>
                          <span className={styles.releaseTitle}>{entry.navigationTitle}</span>
                        </span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </nav>

        <label className={styles.mobilePicker}>
          <span>选择更新</span>
          <span className={styles.selectField}>
            <select aria-controls="changelog-detail" value={selected.slug} onChange={event => selectRelease(event.target.value)}>
              {releaseGroups.map(({ track, label, entries }) => (
                <optgroup key={track} label={label}>
                  {entries.map(entry => (
                    <option key={entry.slug} value={entry.slug}>{`v${entry.version} · ${entry.navigationTitle}`}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>

        <article id="changelog-detail" ref={detailRef} className={styles.detail} data-kind={selected.kind} aria-labelledby="changelog-release-title" tabIndex={0}>
          <span className="sr-only" role="status">{formatChangelogDate(selected.date)}，{selected.title}</span>
          <header className={styles.detailHeader}>
            <div className={styles.detailMeta}>
              <time dateTime={selected.date}>{formatChangelogDate(selected.date)}</time>
              <span>{changelogLabels[selected.kind]}</span>
              <span className={styles.versionBadge}>{`v${selected.version}`}</span>
            </div>
            <h2 id="changelog-release-title">{selected.title}</h2>
            <p>{selected.summary}</p>
          </header>
          <ul className={styles.changeList}>
            {changes.map(change => (
              <li className={styles.change} key={change.title}>
                <div className={styles.changeHeading}>
                  <span className={styles.changeTag} data-change-type={change.type}>{changelogTypes[change.type]}</span>
                  <h3>{change.title}</h3>
                </div>
                <p>{change.description}</p>
                {change.link && <Link href={change.link.href} className={styles.textLink} prefetch={false}>{change.link.label}<ArrowUpRight size={14} aria-hidden="true" /></Link>}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </div>
  );
}
