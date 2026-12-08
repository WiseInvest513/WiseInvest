import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { getAllArticles, toArticleListItem } from "@/lib/articles";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { articleSeries } from "@/lib/article-library";
import { getPlatform, getPlatformCategory, getPlatformArticleIds, getPlatformHref, platforms } from "@/lib/platforms";
import styles from "../platforms.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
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
    <header className={styles.hero}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={platform.icon} alt="" width={88} height={88} className={styles.logo} />
      <div className={styles.heroCopy}><h1>{platform.name} 教程</h1><p>{platform.description}</p>
        <p className={styles.meta}>{category.name} · 产品专题 · {articles.length} 篇教程与配套阅读</p>
        <div className={styles.actions}><Link href={getArticleRoute(mainArticle)} className={styles.primary} prefetch={false}>从{platform.categoryId === "exchanges" ? "注册" : platform.categoryId === "cards" ? "开卡" : "开户"}教程开始<ArrowRight size={16} aria-hidden="true" /></Link><a href={`#${sections[0].id}`} className={styles.textLink}>查看相关教程<ChevronRight size={15} /></a>{series && <Link href={`/articles/series/${series.id}`} className={styles.textLink} prefetch={false}>查看系列教程<ChevronRight size={15} /></Link>}</div>
      </div>
    </header>
    <section className={styles.routeSection} aria-labelledby="reading-route"><h2 className={styles.sectionTitle} id="reading-route">从哪一步开始？</h2><div className={styles.steps}>
      {sections.map((section, index) => <a href={`#${section.id}`} className={styles.step} key={section.id}>
        <h3 className={styles.stepTitle}><span>{String(index + 1).padStart(2, "0")}</span>{section.title}</h3><p>{section.description}</p><span className={styles.stepAction}>{section.shared ? "查看配套阅读" : "查看相关教程"}<ArrowRight size={14} aria-hidden="true" /></span>
      </a>)}
    </div></section>
    <aside className={styles.note}><span aria-hidden="true">📚</span><p>{platform.note}</p></aside>
    {sections.map(section => <section id={section.id} key={section.id} className={styles.articleSection} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`} className={styles.sectionTitle}>{section.title}{section.shared && <span className={styles.sharedLabel}>配套阅读</span>}</h2>
      <p className={styles.sectionDescription}>{section.description}</p>
      <div className={styles.articleGrid}>{section.articles.map(article => <ArticleCard article={article} variant="compact" key={article.id} />)}</div>
    </section>)}
    {!!related.length && <section className={styles.related} aria-labelledby="related-platforms"><h2 id="related-platforms" className={styles.sectionTitle}>继续了解其他产品</h2><div className={styles.relatedGrid}>{related.map(item => <Link href={getPlatformHref(item.slug)} key={item.slug} className={styles.relatedLink} prefetch={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.icon} width={36} height={36} alt="" className={styles.logo} loading="lazy" /><span>{item.name}</span><ArrowRight size={15} aria-hidden="true" />
    </Link>)}</div></section>}
    <p className={styles.back}><Link href={`/platforms#${category.id}`} className={styles.textLink}><ArrowLeft size={15} aria-hidden="true" />返回{category.name}目录</Link></p>
  </div>;
}
