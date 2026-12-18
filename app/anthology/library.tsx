"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight, ArrowUpRight, Bookmark, BookOpen, Building2, ChevronLeft, ChevronRight,
  LibraryBig, Search,
} from "lucide-react";
import { toast } from "sonner";
import { getTicksHref } from "@/lib/home-journeys";
import {
  authors, directoryHref, documentHref, entries, formats, legacyHashHref, pageSize, readings,
  type Filters, type resolveLocation,
} from "@/lib/anthology/catalog";
import type { Match } from "@/lib/anthology/search";
import { DocumentTitle, Reader } from "./reader";
import styles from "./anthology.module.css";

const wide = "(min-width: 941px)";
function watchWidth(update: () => void) {
  const media = window.matchMedia(wide);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
const isWide = () => window.matchMedia(wide).matches;
const serverWidth = () => false;

function FeaturedLetter() {
  const [index, choose] = useState(1);
  const feature = readings[index];
  const volume = entries.find(e => e.years?.includes(feature.year));
  if (!volume) return null;
  return <section className={styles.featured} aria-label="股东信选读">
    <Link href={documentHref(volume, feature.year, feature.id)} prefetch={false}>
      <small>巴菲特 · {feature.year} 年股东信</small>
      <strong aria-live="polite">“{feature.anchor}”</strong>
      <span>读原段 <ArrowRight size={16} aria-hidden /></span>
    </Link>
    <div>
      <button type="button" aria-label="上一则股东信" onClick={() => choose((index + readings.length - 1) % readings.length)}><ChevronLeft size={18} /></button>
      <button type="button" aria-label="下一则股东信" onClick={() => choose((index + 1) % readings.length)}><ChevronRight size={18} /></button>
    </div>
  </section>;
}

const bookmarkKey = "wise-reading-saved";
function loadBookmarks() {
  try {
    const current = localStorage.getItem(bookmarkKey);
    const saved = current ? JSON.parse(current) : Object.keys(JSON.parse(localStorage.getItem("wise-wisdom-bookmarks") || "{}"));
    return entries.filter(item => Array.isArray(saved) && saved.includes(item.path)).map(item => item.path);
  } catch { return []; }
}

export function Library({ location, matches, initialContent }: {
  location: ReturnType<typeof resolveLocation>;
  matches?: Match[] | null;
  initialContent?: string;
}) {
  const { filters, entry, year, reading, invalid } = location;
  const router = useRouter();
  const showPreview = useSyncExternalStore(watchWidth, isWide, serverWidth);
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setSaved(loadBookmarks());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (entry || invalid) return;
    const followHash = () => {
      const to = legacyHashHref(window.location.hash);
      if (to) router.replace(to);
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [entry, invalid, router]);

  useEffect(() => {
    if (!entry || !showPreview) return;
    const selected = document.getElementById("doc-" + entries.findIndex(item => item.id === entry.id));
    const list = selected?.parentElement;
    if (selected && list) {
      const row = selected.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (row.top < bounds.top || row.bottom > bounds.bottom) list.scrollTop += row.top - bounds.top;
    }
  }, [entry, showPreview, matches, saved]);

  if (invalid) return <section className={styles.empty}>
    <h1>未找到这份资料</h1>
    <p>请在文集中重新选择作者、文件或已收录的年份。</p>
    <Link href="/anthology">返回大师智慧库</Link>
  </section>;

  const person = authors.find(author => author.id === filters.person);
  const byId = new Map(matches?.map(match => [match.id, match]));
  const available = entries.filter(item =>
    (!filters.person || filters.person === item.person) &&
    (!filters.saved || saved.includes(item.path)) &&
    (!filters.category || filters.category === item.category) &&
    (!filters.q || byId.has(item.id))
  );
  const results = available.filter(item => !filters.kind || filters.kind === item.kind)
    .sort((a, b) => Number(!!byId.get(a.id)?.inText) - Number(!!byId.get(b.id)?.inText));
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const page = Math.min(Number(filters.page ?? 1), pageCount);
  const jump = (changes: Filters) => directoryHref({ ...filters, page: undefined, ...changes });
  const hasFilter = filters.person || filters.kind || filters.category || filters.saved || filters.q;
  const visible = results.slice((page - 1) * pageSize, page * pageSize);
  const current = entry ?? (showPreview ? visible[0] : undefined);
  const selectedYear = entry ? year : current && (byId.get(current.id)?.year ?? current.years?.at(-1));

  function toggleBookmark(path: string) {
    const pinned = saved.includes(path);
    const next = pinned ? saved.filter(file => file !== path) : [...saved, path];
    try {
      localStorage.setItem(bookmarkKey, JSON.stringify(next));
      setSaved(next);
      toast.success(pinned ? "已移除收藏" : "已收藏到本机文集");
    } catch { toast.error("此浏览器暂时无法保存收藏"); }
  }

  return <div className={styles.library} data-reading={!!entry}>
    {!entry && <>
      <header className={styles.masthead}>
        <div>
          <p>WISE WISDOM <span>大师智慧库 · {entries.length} 份资料</span></p>
          <h1>持仓之外，<br />读懂他们的<em>思考。</em></h1>
        </div>
        <div className={styles.book} aria-hidden="true">
          <span>WISE</span><i /><i /><i /><i /><i />
        </div>
      </header>
      <FeaturedLetter />
    </>}
      <nav aria-label="按作者浏览" className={styles.people}>
        {authors.map(author => {
          const active = filters.person === author.id;
          return <Link key={author.id} href={active ? "/anthology" : directoryHref({ person: author.id })}
            prefetch={false} aria-current={active ? "page" : undefined}>
            <Image src={"/images/anthology/" + author.id + ".png"} alt="" width={48} height={48} />
            <div><strong>{author.name}</strong><small>{entries.filter(e => e.person === author.id).length} 份</small>
              <span>{author.english}</span></div>
            <ChevronRight size={16} aria-hidden />
          </Link>;
        })}
      </nav>
    <div className={styles.desk}>
      <section className={styles.index} id="collection">
        <div className={styles.bar}>
          <h2><LibraryBig size={19} aria-hidden />{person ? person.name + "文集" : "全部文集"}</h2>
          <Link className={styles.bookmark} href={jump({ saved: filters.saved ? undefined : "1" })}
            aria-current={filters.saved ? "page" : undefined}>
            <Bookmark size={15} aria-hidden />本机收藏 {saved.length}
          </Link>
        </div>
        <form action="/anthology" method="get" role="search" className={styles.search} aria-label="检索文集">
          <Search size={18} aria-hidden />
          {Object.entries(filters).map(([name, value]) => value && !["q", "page"].includes(name)
            ? <input key={name} type="hidden" name={name} value={value} /> : null)}
          <input key={filters.q ?? ""} type="search" name="q" defaultValue={filters.q} maxLength={100}
            placeholder={person ? "搜" + person.name + "文集" : "搜作者、年份或正文"}
            aria-label="作者、年份、篇名或正文" />
          <button type="submit">搜索</button>
        </form>
        <nav className={styles.filters} aria-label="按资料类型筛选">
          <Link href={jump({ kind: undefined })} aria-current={!filters.kind ? "page" : undefined}>全部</Link>
          {formats.filter(kind => kind === filters.kind || available.some(item => item.kind === kind)).map(kind =>
            <Link href={jump({ kind })} key={kind} prefetch={false}
              aria-current={kind === filters.kind ? "page" : undefined}>{kind}</Link>)}
        </nav>
        {hasFilter && <div className={styles.status} role="status">
          <span>{filters.q && "“" + filters.q + "” · "}{filters.category && filters.category + " · "}
            {matches === null ? "正文检索暂不可用，请稍后重试" : results.length + " 份资料"}
          </span>
          {filters.q && <Link href={jump({ q: undefined })}>清除搜索</Link>}
          <Link href="/anthology">重置筛选</Link>
        </div>}
        {!results.length && matches !== null && <div className={styles.empty}>
          <h3>{filters.saved && !saved.length ? "还没有收藏" : "没有匹配的资料"}</h3>
          <p>{filters.saved && !saved.length ? "在阅读页点击收藏，资料就会保存在这个浏览器里。" : "试试作者英文名或简短的关键词，例如 Buffett、能力圈。PDF 可按篇名检索。"}</p>
        </div>}
        <div className={styles.list}>
          {visible.map((item, i) => {
            const match = byId.get(item.id);
            return <Link key={item.id} id={"doc-" + entries.indexOf(item)}
              href={documentHref(item, match?.year, undefined, filters)} prefetch={false}
              className={styles.row} aria-current={item.id === current?.id ? "page" : undefined}>
              <span className={styles.number}>{String((page - 1) * pageSize + i + 1).padStart(2, "0")}</span>
              <div>
                <h3><DocumentTitle text={match?.year ? match.year + " 年巴菲特致股东的信" : item.title} /></h3>
                <p>{item.author}<span>{item.kind}</span>{item.years && <span>{item.years.length} 封</span>}
                  {item.path.endsWith(".pdf") && <span>PDF</span>}
                  {match?.inText && <span>正文匹配</span>}
                  {saved.includes(item.path) && <Bookmark size={13} aria-label="已收藏" />}</p>
              </div>
              <ArrowRight size={16} aria-hidden />
            </Link>;
          })}
        </div>
        {pageCount > 1 && <nav className={styles.pages} aria-label="文集翻页">
          {page > 1 && <Link href={jump({ page: String(page - 1) }) + "#collection"}><ChevronLeft size={15} />上一页</Link>}
          <span>第 {page} / {pageCount} 页</span>
          {page < pageCount && <Link href={jump({ page: String(page + 1) }) + "#collection"}>下一页<ChevronRight size={15} /></Link>}
        </nav>}
      </section>
      {current ? <Reader key={[entry ? "full" : "preview", current.id, selectedYear, reading?.id].join("/")}
        initialContent={initialContent}
        item={current} year={selectedYear} reading={reading} back={filters} preview={!entry}
        saved={saved.includes(current.path)} onSave={() => toggleBookmark(current.path)} />
        : <aside className={styles.aside}>
        <section className={styles.panel}>
          <h2><BookOpen size={18} aria-hidden />从持仓读股东信</h2>
          {readings.map(reading => {
            const item = entries.find(e => e.years?.includes(reading.year));
            return item && <Link key={reading.id} prefetch={false} className={styles.related}
              href={documentHref(item, reading.year, reading.id, filters)}>
              <small>{reading.year} 年 · 巴菲特</small>
              <strong>{reading.title}<ArrowRight size={15} aria-hidden /></strong>
            </Link>;
          })}
        </section>
        <a href={getTicksHref("/hold/institutions")} target="_blank" rel="noopener noreferrer" className={styles.ticks}>
          <strong><Building2 size={18} aria-hidden />查看机构持仓<ArrowUpRight size={16} aria-hidden /></strong>
          <span>在 WiseTicks 对照两季公开披露，查看持股数量与仓位变化。</span>
        </a>
      </aside>}
    </div>
  </div>;
}
