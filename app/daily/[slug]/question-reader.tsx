"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, MessagesSquare, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { findQuestionSlug } from "@/lib/question-keywords";
import type { DailyQuestionTopic } from "./daily-questions";
import post from "./post.module.css";
import styles from "./question-reader.module.css";

const narrow = "(max-width: 940px)";
const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s/g, "");
type Props = { topics: DailyQuestionTopic[]; children: ReactNode; rail: ReactNode };

export function QuestionReader({ topics, children, rail }: Props) {
  const [slug, setSlug] = useState(topics[0]?.slug);
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebar = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);

  // A full-height sticky rail would slide behind the navbar when the last
  // paragraph and the footer share the viewport. Shrink only the rail instead.
  useEffect(() => {
    const rail = sidebar.current;
    const columns = rail?.parentElement;
    if (!rail || !columns) return;
    const media = window.matchMedia(narrow);
    const fit = () => {
      const bottom = media.matches ? Infinity : columns.getBoundingClientRect().bottom;
      if (bottom < window.innerHeight) rail.style.setProperty("--story-bottom", bottom + "px");
      else rail.style.removeProperty("--story-bottom");
    };
    const observer = new ResizeObserver(fit);
    observer.observe(columns);
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const sheet = dialog.current;
    if (!sheet) return;
    const media = window.matchMedia(narrow);
    const resize = () => { if (!media.matches) sheet.close(); };
    sheet.showModal();
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, [mobileOpen]);

  const active = topics.find(t => t.slug === slug);
  if (!active) return <div className={post.columns}>{children}<div className={post.rail}>{rail}</div></div>;

  function select(topic: DailyQuestionTopic, question = 0) {
    setSlug(topic.slug);
    setIndex(question);
    setQuery("");
    if (sidebar.current) sidebar.current.scrollTop = 0;
    if (dialog.current) dialog.current.scrollTop = 0;
  }

  // Only ordinary clicks are local. Keep the real link for new tabs and no JS.
  function lookup(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-question-slug]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const topic = topics.find(t => t.slug === link.dataset.questionSlug);
    if (!topic) return;
    event.preventDefault();
    trigger.current = link;
    const term = normalize(link.textContent ?? "");
    const exact = topic.questions.findIndex(q => q.aliases?.some(a => normalize(a) === term));
    select(topic, Math.max(0, exact));
    if (window.matchMedia(narrow).matches) setMobileOpen(true);
    else heading.current?.focus({ preventScroll: true });
  }

  const keyword = normalize(query);
  const alias = findQuestionSlug(query);
  const matches = keyword ? topics.flatMap(topic => topic.questions.flatMap((q, i) => {
    const text = [topic.name, q.title, q.answer, ...(q.aliases ?? [])];
    return (alias === topic.slug && !i) || text.some(value => normalize(value).includes(keyword))
      ? [{ topic, i, title: q.title }] : [];
  })) : [];
  const choices = topics.filter(t => t.featured || t === active);
  const current = active.questions[index];

  const panel = <>
    <div className={styles.bar}>
      <h2 id="daily-questions-title" ref={heading} tabIndex={-1}>
        <MessagesSquare size={18} aria-hidden />本篇问答
      </h2>
      <Link href="/questions" prefetch={false}>问答中心<ChevronRight size={14} aria-hidden /></Link>
      {mobileOpen && <button type="button" aria-label="关闭问答" onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></button>}
    </div>
    <div className={styles.search}>
      <Search size={16} aria-hidden />
      <input ref={search} type="search" aria-label="搜索本篇问答" placeholder="搜索本篇问答" value={query}
        onChange={e => setQuery(e.target.value)} />
      {query && <button type="button" aria-label="清空搜索" onClick={() => {
        setQuery("");
        search.current?.focus();
      }}><X size={16} aria-hidden /></button>}
    </div>
    {keyword ? <div className={styles.results}>
      <p role="status">{matches.length ? "找到 " + matches.length + " 个问题" : "本篇没有匹配的问题"}</p>
      {matches.map(({ topic, i, title }) => <button key={topic.slug + "-" + i} type="button"
        onClick={() => {
          select(topic, i);
          heading.current?.focus({ preventScroll: true });
        }} data-list-lift="row">{title}<ChevronRight size={15} aria-hidden /></button>)}
      <Link href={"/questions?q=" + encodeURIComponent(query.trim())} prefetch={false} data-list-lift="row">
        去问答中心搜索<ArrowRight size={15} aria-hidden />
      </Link>
    </div> : <>
      {choices.length > 1 && <div className={styles.terms} role="group" aria-label="切换问答主题">
        {choices.map(t => <button key={t.slug} type="button" aria-pressed={active === t}
          onClick={() => select(t)}>{t.name}</button>)}
      </div>}
      <div className={styles.answer} aria-live="polite" aria-atomic="true">
        <h3>{current.title}</h3>
        <p>{current.answer}</p>
      </div>
      <div className={styles.actions}>
        {active.questions.length > 1 && <button type="button" onClick={() => select(active, (index + 1) % active.questions.length)}>
          换一问 <span>{index + 1}/{active.questions.length}</span>
        </button>}
        <Link href={"/questions/" + active.slug} prefetch={false}>完整问答<ArrowRight size={15} aria-hidden /></Link>
      </div>
    </>}
  </>;

  return (
    <div className={post.columns} onClick={lookup}>
      {children}
      <div className={post.rail + " " + styles.sticky} data-questions="" ref={sidebar}>
        {!mobileOpen && <section className={styles.panel} aria-labelledby="daily-questions-title">{panel}</section>}
        {rail}
      </div>
      {mobileOpen && <dialog ref={dialog} className={styles.drawer} aria-labelledby="daily-questions-title"
        onClose={() => {
          setMobileOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={e => {
          if (e.target === e.currentTarget && e.clientY < e.currentTarget.getBoundingClientRect().top)
            e.currentTarget.close();
        }}>
        {panel}
      </dialog>}
    </div>
  );
}
