"use client";

import { useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, ChevronRight, ClipboardCheck, FileText, Layers2, Lightbulb, Tag, X } from "lucide-react";
import type { ArticleListItem } from "@/lib/articles";
import { getArticleRoute } from "@/lib/article-routes";
import { getPlatformsForArticle, getPlatformHref } from "@/lib/platforms";
import { getCollectionsForGuide } from "@/lib/platform-collections";
import { articleHasTag, articleTagLevels, getArticleTag, getArticleTagHref, getArticleTags, getArticleLearningProfile, getArticleTagSimilarity } from "@/lib/article-learning-catalog";
import styles from "./article-discovery.module.css";

const tagIcons = { domain: Layers2, topic: Tag, task: ClipboardCheck, concept: Lightbulb };

export function ArticleTags({ articleId, articles, mapHref }: {
  articleId: string;
  articles: readonly ArticleListItem[];
  mapHref?: (href: string) => string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const dialogId = useId();
  const tags = getArticleTags(articleId);
  const platforms = getPlatformsForArticle(articleId);
  const comparisons = getCollectionsForGuide(articleId);
  const active = activeId ? getArticleTag(activeId) : undefined;
  const ActiveIcon = active ? tagIcons[active.level] : Layers2;
  const matching = useMemo(() => activeId ? articles.filter(article => articleHasTag(article.id, activeId)) : [], [articles, activeId]);
  const related = useMemo(() => matching.filter(article => article.id !== articleId)
    .sort((a,b) => getArticleTagSimilarity(articleId,b.id)-getArticleTagSimilarity(articleId,a.id) || a.id.localeCompare(b.id)).slice(0,3), [matching, articleId]);
  if (!tags.length && !platforms.length && !comparisons.length) return null;
  return (
    <Dialog.Root open={Boolean(active)} onOpenChange={open => { if (!open) setActiveId(null); }}>
      {(platforms.length > 0 || comparisons.length > 0) && <nav aria-label="相关产品专题" className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-amber-800 dark:text-amber-300">
        {comparisons.map(collection => <Link href={getPlatformHref(collection.slug)} key={collection.slug} prefetch={false} className="inline-flex items-center gap-1.5 rounded py-1 font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500">
          {collection.name}对比<ArrowRight size={12} aria-hidden="true" />
        </Link>)}
        {platforms.map(platform => <Link href={getPlatformHref(platform.slug)} key={platform.slug} prefetch={false} className="inline-flex items-center gap-1.5 rounded py-1 font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500">
          {platform.name}专题<ArrowRight size={12} aria-hidden="true" />
        </Link>)}
      </nav>}
      <div className={styles.tagList} aria-label="文章标签" data-article-tags={articleId}>
        {tags.map(tag => {
          const Icon = tagIcons[tag.level];
          return <button key={tag.id} type="button" className={`${styles.tag} ${styles.tone}`} data-tone={tag.color} data-sample-tone={tag.color}
            aria-label={`${articleTagLevels[tag.level].label}：${tag.name}`} aria-haspopup="dialog" aria-expanded={activeId === tag.id} aria-controls={activeId === tag.id ? dialogId : undefined}
            onClick={event => { trigger.current=event.currentTarget; setActiveId(tag.id); }}>
            <Icon size={13} strokeWidth={1.9} aria-hidden="true" />
            {tag.name}
          </button>;
        })}
      </div>
      {active && <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content id={dialogId} className={`${styles.tagDialog} ${styles.tone}`} data-tone={active.color} data-sample-tone={active.color}
          onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}>
          <div className={styles.dialogHeader}>
            <span className={styles.symbol}><ActiveIcon size={21} aria-hidden="true" /></span>
            <div className={styles.heading}><p className={styles.level}>{articleTagLevels[active.level].label} · 相关阅读</p><Dialog.Title className={styles.dialogTitle}>{active.name}</Dialog.Title></div>
            <Dialog.Close className={styles.close} aria-label="关闭标签文章"><X size={18} /></Dialog.Close>
          </div>
          <Dialog.Description className={styles.caption}>{related.length ? `继续了解「${active.name}」中的相关问题。` : "当前文章是这个标签下的第一篇内容。"}</Dialog.Description>
          <div className={styles.dialogList}>
            {related.map(article => <Link prefetch={false} key={article.id} href={mapHref ? mapHref(getArticleRoute(article)) : getArticleRoute(article)} className={styles.dialogArticle} onClick={() => setActiveId(null)} data-list-lift="row">
              <FileText size={17} aria-hidden="true" /><span className={styles.dialogCopy}><strong>{article.title}</strong><small>{getArticleLearningProfile(article.id)?.question}</small></span><ChevronRight size={15} aria-hidden="true" />
            </Link>)}
          </div>
          <div className={styles.dialogFooter}><span>{matching.length} 篇文章</span><Link href={getArticleTagHref(active.id)} className={styles.textLink} onClick={() => setActiveId(null)}>查看全部相关文章<ArrowRight size={14} aria-hidden="true" /></Link></div>
        </Dialog.Content>
      </Dialog.Portal>}
    </Dialog.Root>
  );
}
