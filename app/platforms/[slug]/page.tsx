import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getAllArticles, toArticleListItem } from "@/lib/articles";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { articleSeries } from "@/lib/article-library";
import { getPlatform, getPlatformCategory, getPlatformArticleIds, getPlatformHref, platforms } from "@/lib/platforms";
import { PlatformDetail } from "../platform-detail";
import styles from "../platform-detail.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
// Referral offers follow the current policy period in the shared channel data.
export const revalidate = 300;
export function generateStaticParams() { return platforms.map(platform => ({ slug: platform.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const platform = getPlatform((await params).slug);
  if (!platform) return {};
  const title = `${platform.name} 教程：${platform.categoryId === "exchanges" ? "注册、入金与使用" : platform.categoryId === "cards" ? "申请、充值与使用" : "开户、资金与使用"} - Wise Invest`;
  const url = siteConfig.url(getPlatformHref(platform.slug));
  return { title, description: platform.description, alternates: { canonical: url }, robots: { index: true, follow: true },
    openGraph: { title, description: platform.description, url, type: "website" },
    twitter: { card: "summary_large_image", title, description: platform.description } };
}

export default async function PlatformPage({ params }: Props) {
  const platform = getPlatform((await params).slug);
  if (!platform) notFound();
  const category = getPlatformCategory(platform.categoryId);
  const series = platform.seriesId ? articleSeries.find(series => series.id === platform.seriesId) : undefined;
  const articleById = new Map(getAllArticles().map(article => [article.id, article]));
  const mainArticle = articleById.get(platform.mainArticleId);
  if (!mainArticle) notFound();
  const sections = platform.sections.map(section => ({ ...section,
    articles: section.articleIds.flatMap(id => { const article = articleById.get(id); return article ? [toArticleListItem(article)] : []; }),
  })).filter(section => section.articles.length);
  const articles = getPlatformArticleIds(platform).flatMap(id => { const article = articleById.get(id); return article ? [article] : []; });
  const related = (platform.related ?? []).flatMap(slug => { const item = getPlatform(slug); return item ? [item] : []; });
  const schema = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: `${platform.name}教程`, description: platform.description,
      url: siteConfig.url(getPlatformHref(platform.slug)), inLanguage: "zh-CN", about: { "@type": "Thing", name: platform.name },
      mainEntity: { "@type": "ItemList", numberOfItems: articles.length, itemListElement: articles.map((article, index) => ({ "@type": "ListItem", position: index + 1, name: article.title, url: siteConfig.url(getArticleRoute(article)) })) } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "首页", item: siteConfig.baseUrl },
      { "@type": "ListItem", position: 2, name: "产品平台", item: siteConfig.url("/platforms") },
      { "@type": "ListItem", position: 3, name: platform.name, item: siteConfig.url(getPlatformHref(platform.slug)) },
    ] },
  ];
  return <div className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <nav className={styles.breadcrumb} aria-label="面包屑"><Link href="/">首页</Link><ChevronRight size={12} aria-hidden="true" /><Link href="/platforms">产品平台</Link><ChevronRight size={12} aria-hidden="true" /><Link href={`/platforms#${category.id}`}>{category.name}</Link><ChevronRight size={12} aria-hidden="true" /><span aria-current="page">{platform.name}</span></nav>
    <PlatformDetail platform={platform} mainHref={getArticleRoute(mainArticle)} sections={sections} related={related} seriesHref={series ? `/articles/series/${series.id}` : undefined} />
  </div>;
}
