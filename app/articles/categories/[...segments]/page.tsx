import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { withArticleQuery } from "@/lib/article-routes";
import { ArticlesContent } from "@/app/articles/articles-content";
import { getAllArticles, toArticleListItem, getArticleRoute } from "@/lib/articles";
import { articleDomains, articleTopics, getCategoryBySegments, getCategoryArticles, getDomainForNode } from "@/lib/article-taxonomy";
import { subcategories } from "@/lib/articles-data";
import { siteConfig } from "@/lib/config";

type Props = { params: Promise<{ segments: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export function generateStaticParams() {
  return [...articleDomains.filter(domain => domain.id !== "offers"), ...articleTopics.filter(topic => topic.standalonePage)]
    .map(node => ({ segments: node.entryPath.replace("/articles/categories/", "").split("/") }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const node = getCategoryBySegments((await params).segments);
  if (!node) return {};
  const title = `${node.title}文章与教程 - Wise Invest`;
  return { title, description: node.description, alternates: { canonical: siteConfig.url(node.entryPath) },
    openGraph: { title, description: node.description, type: "website", url: siteConfig.url(node.entryPath) } };
}
export default async function CategoryPage({ params, searchParams }: Props) {
  const segments = (await params).segments;
  const node = getCategoryBySegments(segments);
  if (!node) notFound();
  const query = await searchParams;
  if (`/articles/categories/${segments.join("/")}` !== node.entryPath) permanentRedirect(withArticleQuery(node.entryPath, query));
  const articles = getAllArticles();
  const listed = getCategoryArticles(articles, node.id);
  if (!listed.length) notFound();
  const legacy = typeof query.legacySubcategory === "string" ? query.legacySubcategory : typeof query.subcategory === "string" ? query.subcategory : undefined;
  const subcategory = subcategories.find(item => item.id === legacy &&
    listed.some(article => article.categoryId === item.categoryId && article.subcategoryId === item.id))?.id;
  const domain = getDomainForNode(node.id)!;
  const crumbs = [{ title: "文章中心", href: "/articles" }, ...(domain.id !== node.id ? [{ title: domain.title, href: domain.entryPath }] : []), { title: node.title, href: node.entryPath }];
  const schema = [{ "@context": "https://schema.org", "@type": "CollectionPage", name: node.title, description: node.description,
    url: siteConfig.url(node.entryPath), mainEntity: { "@type": "ItemList", itemListElement: listed.map((article, index) => ({ "@type": "ListItem", position: index + 1, name: article.title, url: siteConfig.url(getArticleRoute(article)) })) } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.title, item: siteConfig.url(crumb.href) })) }];
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /><ArticlesContent key={`${node.id}:${subcategory ?? ""}`} initialTaxonomyId={node.id} initialSubcategoryId={subcategory} initialArticles={articles.map(toArticleListItem)} /></>;
}
