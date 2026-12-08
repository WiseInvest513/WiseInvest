import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, Tag } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { getAllArticles, toArticleListItem } from "@/lib/articles";
import { articleHasTag, articleTags, articleTagLevels, getArticleTag, getArticleTagHref } from "@/lib/article-learning-catalog";
import { siteConfig } from "@/lib/config";
import styles from "../../article-discovery.module.css";

type Props = { params: Promise<{ tagId: string }> };
const matchingArticles = (tagId: string) => getAllArticles().filter(article => articleHasTag(article.id, tagId));

export function generateStaticParams() {
  const articles = getAllArticles();
  return articleTags.filter(tag => articles.some(article => articleHasTag(article.id, tag.id))).map(tag => ({ tagId: tag.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tagId } = await params;
  const tag = getArticleTag(tagId);
  if (!tag) return {};
  const count = matchingArticles(tagId).length;
  const title = `${tag.name}相关文章 - Wise Invest`;
  const description = `浏览「${tag.name}」标签下的 ${count} 篇文章，按自己的问题选择教程，继续学习相关知识与操作方法。`;
  return { title, description, alternates: { canonical: siteConfig.url(getArticleTagHref(tagId)) },
    robots: { index: count >= 3, follow: true },
    openGraph: { title, description, url: siteConfig.url(getArticleTagHref(tagId)), type: "website" },
    twitter: { card: "summary", title, description } };
}

export default async function ArticleTagPage({ params }: Props) {
  const { tagId } = await params;
  const tag = getArticleTag(tagId);
  const articles = matchingArticles(tagId).map(toArticleListItem);
  if (!tag || !articles.length) notFound();
  const canonical = getArticleTagHref(tagId);
  if (canonical !== `/articles/tags/${encodeURIComponent(tagId)}`) permanentRedirect(canonical);
  return <div className={styles.topicPage}>
    <Link href="/articles" className={styles.textLink}><ArrowLeft size={14} aria-hidden="true" />返回文章中心</Link>
    <header className={styles.topicIntro} data-sample-tone={tag.color}>
      <div className={styles.topicHeading}>
        <span className={styles.topicSymbol} aria-hidden="true"><Tag size={22} strokeWidth={1.7} /></span>
        <div><h1>{tag.name}</h1><span className={`${styles.tag} ${styles.tone}`} data-tone={tag.color} data-sample-tone={tag.color}>{articleTagLevels[tag.level].label}</span></div>
      </div>
      <p><span aria-hidden="true">📚</span>共 {articles.length} 篇相关文章。从你关心的问题出发，选择接下来要学习的内容。</p>
    </header>
    <div className={styles.topicGrid}>{articles.map(article => <ArticleCard key={article.id} article={article} variant="compact" />)}</div>
  </div>;
}
