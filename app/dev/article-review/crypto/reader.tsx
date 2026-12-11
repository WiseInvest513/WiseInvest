"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { extractToc, renderMarkdown } from "@/lib/article-renderer";
import { splitArticleLead } from "@/lib/article-lead";
import { getArticleIdByPath } from "@/lib/article-routes";
import type { ArticleLinkMetadata, ArticleSeriesLinkMetadata } from "@/components/article-link-card";
import { ArticleVipFooter } from "@/components/article-vip-footer";
import type { ReviewArticle } from "./batch";
import reading from "@/app/articles/article-reading.module.css";
import styles from "./review.module.css";

type ReaderProps = {
  article: ReviewArticle; date: string; isNew: boolean; showAll: boolean; path: string; ids: string[]; batchIds: string[];
  previous?: string; next?: string;
  linkedArticles: ArticleLinkMetadata[]; linkedSeries: ArticleSeriesLinkMetadata[];
};

export function ReviewReader({ article, date, isNew, showAll, path, ids, batchIds, previous, next, linkedArticles, linkedSeries }: ReaderProps) {
  const { lead, body } = splitArticleLead(article.content);
  const toc = extractToc(body);
  const listHref = showAll ? path + "?view=all" : path;
  const hrefFor = (id: string) => path + "?article=" + encodeURIComponent(id) + (showAll ? "&view=all" : "");
  const mapHref = (href: string) => {
    if (!href.startsWith("/articles/")) return href;
    const url = new URL(href, "https://www.wise-invest.org");
    const id = getArticleIdByPath(url.pathname);
    return id && batchIds.includes(id) ? hrefFor(id) + url.hash : href;
  };
  const guide = article.guideProfile;
  return <div className={styles.reader} key={article.id}>
    <div className={styles.bar}><Link href={listHref} prefetch={false}><ArrowLeft size={16} />{showAll ? "全部审稿文章" : "返回新增列表"}</Link>
      <div className={styles.readerStatus}>
        <span className={isNew ? styles.newBadge : styles.existingBadge}>{isNew ? "本轮新增" : "已有文章"}</span>
        <span>{ids.indexOf(article.id) + 1} / {ids.length}</span>
      </div></div>
    <div className={styles.layout}>
      <article className={reading.pane + " " + styles.paper}>
        <header className={reading.header}>
          <h1 className={styles.title}>{article.title}</h1>
          <p>{article.summary}</p><time dateTime={date}>预览日期 {date}</time>
        </header>
        {lead && <div className={reading.body}>{renderMarkdown(lead, [], article.imageLayout, linkedArticles, linkedSeries, mapHref)}</div>}
        {guide && <details className={styles.guide}>
          <summary>阅读导读</summary>
          <p><b>适合谁读</b>　{guide.audience.join("；")}</p>
          <p><b>你会学到</b>　{guide.outcomes.join("；")}</p>
          <p><b>阅读准备</b>　{guide.prepare}</p><p>{guide.status}</p>
        </details>}
        <div data-reading-body className={reading.body}>{renderMarkdown(body, toc, article.imageLayout, linkedArticles, linkedSeries, mapHref)}</div>
        {Boolean(article.editorialNotes?.length) && <details className={styles.guide}>
          <summary>编辑批注与待补截图</summary>
          <ul>{article.editorialNotes?.map((note, index) => <li key={index}>{note}</li>)}</ul>
        </details>}
        <ArticleVipFooter />
        <nav className={styles.pager} aria-label="切换文章">
          {previous && <Link href={hrefFor(previous)} prefetch={false}><ArrowLeft size={15} />上一篇</Link>}
          <Link href={listHref} prefetch={false}>返回列表</Link>
          {next && <Link href={hrefFor(next)} prefetch={false}>下一篇<ArrowRight size={15} /></Link>}
        </nav>
      </article>
      <aside className={styles.toc}><details open><summary>本篇目录</summary>
        <nav>{toc.filter(entry => entry.level === 2).map(entry => <a key={entry.id} href={"#" + entry.id}>{entry.text}</a>)}</nav>
      </details></aside>
    </div>
  </div>;
}
