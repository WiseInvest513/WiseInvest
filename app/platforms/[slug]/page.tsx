import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getAllArticles, toArticleListItem } from "@/lib/articles";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { articleSeries } from "@/lib/article-library";
import { getPlatform, getPlatformCategory, getPlatformArticleIds, getPlatformHref, platforms, type Platform } from "@/lib/platforms";
import { getPlatformCollection, platformCollections } from "@/lib/platform-collections";
import { getPlatformInvitation } from "@/lib/platform-invitation";
import { getBrandSiblings, getParentCollection } from "@/lib/platform-navigation";
import { platformProfiles } from "@/lib/platform-profiles";
import { getPlatformBrand } from "@/lib/platform-tags";
import { PlatformCollectionPage } from "../platform-collection";
import { PlatformDetail } from "../platform-detail";
import styles from "../platform-detail.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const revalidate = 300;
export function generateStaticParams() {
  return [...platforms, ...platformCollections].map(({ slug }) => ({ slug }));
}

function getTitle(platform: Platform) {
  if (platform.slug === "starryblu") return "StarryBlu 多币种支付账户介绍、邀请码与开卡教程";
  if (platform.slug === "binance") return "币安 Binance 交易所介绍、邀请码与注册教程";
  if (platform.slug === "kraken") return "Kraken 海妖交易所｜Kraken Pro 注册、银行入金与提现教程";
  if (platform.slug === "gate-card") return "Gate 卡（Gate Card）｜开卡资格、支付绑定与外币账单";
  const defaults: Partial<Record<Platform["categoryId"], string>> = {
    exchanges: "平台介绍、注册与交易教程", cards: "卡片介绍、申请条件与消费教程",
    banks: "银行账户介绍、开户与使用教程", transfers: "账户介绍、收款与转账教程",
    onchain: "产品介绍与使用教程",
  };
  const topic = platform.topicTitle ?? defaults[platform.categoryId] ?? "券商介绍、开户与入金教程";
  return `${platform.name}｜${topic}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = getPlatformCollection(slug);
  const platform = getPlatform(slug);
  const heading = collection?.title ?? (platform && getTitle(platform));
  if (!heading) return {};
  const title = `${heading} - Wise Invest`;
  const description = collection?.description ?? platformProfiles[slug].description;
  const url = siteConfig.url(getPlatformHref(slug));
  return { title, description, alternates: { canonical: url }, robots: { index: true, follow: true },
    openGraph: { title, description, url, type: "website" },
    twitter: { card: "summary_large_image", title, description } };
}

export default async function PlatformPage({ params }: Props) {
  const { slug } = await params;
  const collection = getPlatformCollection(slug);
  if (collection) return <PlatformCollectionPage collection={collection} />;
  const platform = getPlatform(slug);
  if (!platform) notFound();
  const category = getPlatformCategory(platform.categoryId);
  const profile = platformProfiles[slug];
  const parent = getParentCollection(platform);
  const series = platform.seriesId ? articleSeries.find(series => series.id === platform.seriesId) : undefined;
  const articleById = new Map(getAllArticles().map(article => [article.id, article]));
  const mainArticle = articleById.get(platform.mainArticleId);
  if (!mainArticle) notFound();
  const invitation = getPlatformInvitation(platform, mainArticle);
  const sections = platform.sections.map(section => ({ ...section,
    articles: section.articleIds.flatMap(id => { const article = articleById.get(id); return article ? [toArticleListItem(article)] : []; }),
  })).filter(section => section.articles.length);
  const articles = getPlatformArticleIds(platform).flatMap(id => { const article = articleById.get(id); return article ? [article] : []; });
  const siblings = getBrandSiblings(platform);
  const related = (platform.related ?? []).flatMap(id => {
    const item = getPlatform(id);
    return item && !siblings.includes(item) ? [item] : [];
  });
  const crumbs = [
    { name: "首页", href: "/" }, { name: "产品平台", href: "/platforms" },
    parent ? { name: parent.name, href: getPlatformHref(parent.slug) }
      : { name: category.name, href: `/platforms#${category.id}` },
    { name: platform.name, href: getPlatformHref(slug) },
  ];
  const schema = [
    { "@context": "https://schema.org", "@type": "CollectionPage", name: getTitle(platform), description: profile.description,
      url: siteConfig.url(getPlatformHref(slug)), inLanguage: "zh-CN",
      about: { "@type": "Thing", name: platform.name, alternateName: getPlatformBrand(platform), description: profile.description },
      mainEntity: { "@type": "ItemList", numberOfItems: articles.length, itemListElement: articles.map((article, index) => ({ "@type": "ListItem", position: index + 1, name: article.title, url: siteConfig.url(getArticleRoute(article)) })) } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(({ name, href }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: siteConfig.url(href),
    })) },
  ];
  return <div className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <nav className={styles.breadcrumb} aria-label="面包屑">
      {crumbs.slice(0,-1).map(({ name, href }) => <span key={href}><Link href={href}>{name}</Link><ChevronRight size={12} aria-hidden /></span>)}
      <span aria-current="page">{platform.name}</span>
    </nav>
    <PlatformDetail platform={platform} profile={profile} mainHref={getArticleRoute(mainArticle)} invitation={invitation}
      sections={sections} siblings={siblings} related={related} seriesHref={series ? `/articles/series/${series.id}` : undefined} />
  </div>;
}
