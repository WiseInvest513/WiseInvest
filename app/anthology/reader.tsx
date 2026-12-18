"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Check, Copy, List, Maximize2,
  Minimize2, Share2, Type,
} from "lucide-react";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { getTicksHref } from "@/lib/home-journeys";
import {
  directoryHref, documentHref, entries, normalize, readings, type Entry, type Filters,
} from "@/lib/anthology/catalog";
import styles from "./anthology.module.css";

const PdfViewer = dynamic(() => import("@/components/anthology/PdfViewer").then(mod => mod.PdfViewer), {
  ssr: false, loading: () => <p role="status">正在打开 PDF…</p>,
});

const institutions: Record<string, string> = {
  buffett: "伯克希尔", duan: "H&H International", lilu: "喜马拉雅资本",
};

// Prefer a line break between the subject and subtitle on narrow screens.
export function DocumentTitle({ text }: { text: string }) {
  const colon = text.indexOf("：");
  if (colon < 0) return text;
  return <><span className={styles.phrase}>{text.slice(0, colon + 1)}</span><span className={styles.phrase}>{text.slice(colon + 1)}</span></>;
}

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^\s)]+\))/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    const link = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (!link) return part;
    const href = link[2] === "/institutions/lilu" ? getTicksHref("/hold/institutions/lilu") : link[2];
    return /^https?:\/\//i.test(href)
      ? <a key={index} href={href} target="_blank" rel="noopener noreferrer">{link[1]} ↗</a> : link[1];
  });
}

function renderDocument(text: string, title: string, anchor?: string) {
  const headings: { id: string; text: string }[] = [];
  const nodes: ReactNode[] = [];
  let located = false;
  let list: { ordered: boolean; start: number; items: ReactNode[] } | undefined;
  function flush() {
    if (!list) return;
    nodes.push(list.ordered ? <ol key={"ol" + nodes.length} start={list.start}>{list.items}</ol>
      : <ul key={"ul" + nodes.length}>{list.items}</ul>);
    list = undefined;
  }

  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = line.match(/^(?:(\d+)\.|[-•*])\s+(.+)$/);
    if (bullet) {
      const ordered = !!bullet[1];
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, start: Number(bullet[1] || 1), items: [] };
      list.items.push(<li key={index}>{inline(bullet[2])}</li>);
      continue;
    }
    flush();
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const label = heading[2].replace(/\*\*/g, "").trim();
      if (!nodes.length && normalize(label) === normalize(title)) continue;
      const id = "header-" + headings.length;
      headings.push({ id, text: label });
      const Tag = heading[1].length <= 2 ? "h2" : "h3";
      nodes.push(<Tag key={index} id={id}>{label}</Tag>);
      continue;
    }
    const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image && /^(https?:\/\/|\/anthology\/figure\?|data:image\/(?:png|jpe?g|gif|webp);base64,)/i.test(image[2])) {
      // eslint-disable-next-line @next/next/no-img-element
      nodes.push(<img key={index} src={image[2]} loading="lazy" alt={image[1] || "原文插图"} referrerPolicy="no-referrer"
        onError={event => { event.currentTarget.hidden = true; }} />);
    } else if (line.startsWith(">")) {
      if (line.length > 1) nodes.push(<blockquote key={index}>{inline(line.slice(1).trim())}</blockquote>);
    } else if (anchor && !located && normalize(line).includes(normalize(anchor))) {
      located = true;
      nodes.push(<div className={styles.passage} key={index} id="holding-reading-passage" tabIndex={-1}>
        <strong>关联段落 · 中文译文</strong><p>{inline(line)}</p>
      </div>);
    } else {
      nodes.push(<p key={index}>{inline(line)}</p>);
    }
  }
  flush();
  return { headings, nodes, located };
}

type ReaderProps = {
  item: Entry;
  initialContent?: string;
  year?: number;
  reading?: typeof readings[number];
  back: Filters;
  preview: boolean;
  saved: boolean;
  onSave: () => void;
};

export function Reader({ item, year, reading, back, preview, saved, onSave, initialContent }: ReaderProps) {
  const [loaded, setContent] = useState("");
  const content = initialContent || loaded;
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [large, setLarge] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [active, setActive] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const returnScroll = useRef(0);
  const mobileMenu = useRef<HTMLDetailsElement>(null);
  const isPdf = item.path.endsWith(".pdf");
  const title = year ? year + " 年巴菲特致股东的信" : item.title;
  const body = useMemo(() => renderDocument(content, title, reading?.anchor), [content, title, reading]);
  const canonical = documentHref(item, year, reading?.id);
  const authorItems = entries.filter(e => e.person === item.person);
  const position = authorItems.findIndex(e => e.id === item.id);
  const related = authorItems.filter(e => e.kind === item.kind && e.id !== item.id);
  const institution = institutions[item.person];
  const holdings = getTicksHref(institution ? "/hold/institutions/" + item.person : "/hold/institutions");
  const currentReading = readings.find(r => r.year === year);

  useEffect(() => {
    if (isPdf || initialContent) return;
    const abort = new AbortController();
    const params = new URLSearchParams({ id: item.id });
    if (year) params.set("year", String(year));
    fetch("/api/anthology/article?" + params, { signal: abort.signal })
      .then(async response => {
        if (!response.ok) throw Error();
        const article = await response.json();
        if (article.id !== item.id || !article.content) throw Error();
        if (!abort.signal.aborted) setContent(article.content);
      })
      .catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [item.id, isPdf, year, attempt, initialContent]);

  useEffect(() => {
    if (!preview) window.scrollTo({ top: 0, behavior: "instant" });
  }, [canonical, preview]);

  useEffect(() => {
    if (!body.located) return;
    const passage = document.getElementById("holding-reading-passage");
    passage?.focus({ preventScroll: true });
    passage?.scrollIntoView({ block: "center" });
  }, [body.located]);

  useEffect(() => {
    if (!body.headings.length) return;
    const observer = new IntersectionObserver(changes => {
      const visible = changes.find(change => change.isIntersecting);
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-12% 0px -62%" });
    for (const heading of body.headings) {
      const node = document.getElementById(heading.id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, [body.headings]);

  const toggleFullscreen = useCallback(() => {
    const root = container.current;
    const scroll = root ? Math.max(0, -root.getBoundingClientRect().top + 64) : 0;
    if (!fullscreen) returnScroll.current = window.scrollY - scroll;
    const offset = returnScroll.current + (root?.scrollTop ?? 0);
    setFullscreen(!fullscreen);
    requestAnimationFrame(() => {
      if (fullscreen) window.scrollTo({ top: offset, behavior: "instant" });
      else if (root) root.scrollTop = scroll;
    });
  }, [fullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const exit = (event: KeyboardEvent) => { if (event.key === "Escape") toggleFullscreen(); };
    document.addEventListener("keydown", exit);
    return () => document.removeEventListener("keydown", exit);
  }, [fullscreen, toggleFullscreen]);

  async function share(native: boolean) {
    const target = new URL(canonical, window.location.origin);
    const page = new URLSearchParams(window.location.search).get("pdfPage");
    if (isPdf && page && /^[1-9]\d*$/.test(page)) target.searchParams.set("pdfPage", page);
    const url = target.href;
    try {
      if (native && navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("阅读链接已复制");
      }
    } catch (reason) {
      if ((reason as Error).name !== "AbortError") window.prompt("复制阅读链接", url);
    }
  }

  const navigation = <>
    {body.headings.length > 0 && <nav className={styles.toc} aria-label="本篇目录">
      {body.headings.map(h => <a key={h.id} href={"#" + h.id}
        aria-current={active === h.id ? "location" : undefined}
        onClick={() => { if (mobileMenu.current) mobileMenu.current.open = false; }}>{h.text}</a>)}
    </nav>}
  </>;

  return <div className={styles.reader} data-fullscreen={fullscreen} ref={container}>
    <div className={styles.toolbar}>
      {preview ? <Link href={documentHref(item, year, undefined, back)} prefetch={false}>
        打开全文 <ArrowRight size={16} aria-hidden />
      </Link> : <Link href={directoryHref(back) + (back.person && back.person !== item.person ? "#collection" : "#doc-" + entries.findIndex(e => e.id === item.id))} prefetch={false}>
        <ArrowLeft size={16} aria-hidden />返回文集
      </Link>}
      <div>
        {!isPdf && <button onClick={() => setLarge(!large)} aria-label="切换阅读字号" aria-pressed={large}>
          <Type size={16} /><span>字号</span></button>}
        <button onClick={onSave} aria-label={saved ? "取消本机收藏" : "收藏到本机"} aria-pressed={saved}>
          {saved ? <Check size={16} /> : <Bookmark size={16} />}<span>{saved ? "已收藏" : "收藏"}</span></button>
        <button onClick={() => share(false)} aria-label="复制链接"><Copy size={15} /><span>复制链接</span></button>
        <button onClick={() => share(true)} aria-label="分享"><Share2 size={15} /><span>分享</span></button>
        <button onClick={toggleFullscreen} aria-label={fullscreen ? "退出全屏" : "全屏阅读"}>
          {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}<span>{fullscreen ? "退出全屏" : "全屏阅读"}</span>
        </button>
      </div>
    </div>
    <div className={styles.grid}>
      <article className={styles.paper}>
        <header className={styles.title}>
          <p><Link href={directoryHref({ person: item.person })}>{item.author}</Link> · {item.kind}
            {year ? " · 中文译文" : isPdf ? " · PDF" : item.id === "lilu-columbia-2026-10-05" ? " · Wise 导读" : null}</p>
          {preview ? <h2><DocumentTitle text={title} /></h2> : <h1><DocumentTitle text={title} /></h1>}
          {item.id.startsWith("munger-speech-2022DailyJournal") && <p className={styles.source}>
            这组三份记录的文件名和首篇译者说明标为 2022 年，原文页首写作 2021 年。下文保留原貌。
          </p>}
          {currentReading && <div className={styles.source}>
            {reading && body.located ? <a href="#holding-reading-passage">定位关联段落</a>
              : <Link href={documentHref(item, year, currentReading.id, back)}>{currentReading.title}</Link>}
            <a href={currentReading.source} target="_blank" rel="noreferrer">核对英文原信 ↗</a>
          </div>}
        </header>
        {item.years && <nav className={styles.years} aria-label="本卷年份">
          {item.years.map(y => <Link key={y} href={documentHref(item, y, undefined, back)}
            aria-current={y === year ? "page" : undefined} prefetch={false}>{y}</Link>)}
        </nav>}
        {body.headings.length > 0 && <details className={styles.mobileMenu} ref={mobileMenu}>
            <summary><List size={16} aria-hidden />本篇目录</summary>{navigation}
          </details>}
        {error ? <div role="alert" className={styles.empty}>资料暂时无法打开。
          <button onClick={() => { setError(false); setAttempt(attempt + 1); }}>重新加载</button></div>
          : isPdf && preview ? <Link className={styles.openPdf} href={documentHref(item, year, undefined, back)}>打开 PDF 阅读 <ArrowRight size={16} /></Link>
          : isPdf ? <PdfViewer pdfPath={item.path} title={title} />
          : !content ? <p role="status">正在打开{item.kind}…</p>
          : <div className={styles.prose} data-large={large}>{body.nodes}</div>}
        <nav className={styles.neighbors} aria-label="同一作者的其他资料">
          {[position - 1, position + 1].map(i => {
            const other = authorItems[i];
            return other && <Link key={other.id} href={documentHref(other)} prefetch={false}>
              <small>{i < position ? "上一篇" : "下一篇"}</small>{other.title}
            </Link>;
          })}
        </nav>
      </article>
      <aside className={styles.aside}>
        <section className={styles.panel}>
          <h2>关联阅读</h2>
          {(item.years ? readings.filter(r => r.year !== year).map(r => {
            const other = entries.find(e => e.years?.includes(r.year));
            return other && <Link key={r.id} className={styles.related} href={documentHref(other, r.year, r.id)}>
              <small>{r.year} 年股东信</small><strong>{r.title}<ArrowRight size={14} /></strong></Link>;
          }) : (related.length ? related : authorItems.filter(e => e.id !== item.id)).slice(0, 3).map(other =>
            <Link key={other.id} href={documentHref(other)} prefetch={false} className={styles.related}>
              <small>{other.kind}</small><strong>{other.title}<ArrowRight size={14} /></strong>
            </Link>
          ))}
        </section>
        <a href={holdings} target="_blank" rel="noopener noreferrer" className={styles.ticks}>
          <strong>{institution ? institution + "持仓" : "机构持仓"}<ArrowUpRight size={16} /></strong>
          <span>前往 WiseTicks 比较季度披露。历史观点无法解释当季每一笔交易。</span>
        </a>
      </aside>
    </div>
  </div>;
}
