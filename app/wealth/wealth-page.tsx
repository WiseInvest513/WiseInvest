import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { wealthGuides, wealthMindset } from "@/lib/wealth-catalog";
import { getWealthDirectoryItems } from "@/lib/wealth-methods";
import { wealthSections } from "@/lib/wealth-seo";
import { wealthHref, selectWealthItems, wealthStatus, type WealthSection } from "@/lib/wealth";
import { WealthBrowser } from "./wealth-browser";

export type WealthPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function isFiltered(params: Awaited<WealthPageProps["searchParams"]>) {
  return params.q !== undefined || params.topic !== undefined || params.sort !== undefined || params.term !== undefined;
}

export async function wealthMetadata(section: WealthSection, params: WealthPageProps["searchParams"]): Promise<Metadata> {
  const { path, title, description, keywords } = wealthSections[section];
  const url = siteConfig.url(path);
  return {
    title: title + " - " + siteConfig.name, description, keywords,
    alternates: { canonical: url },
    robots: { index: !isFiltered(await params), follow: true },
    openGraph: { title, description, url, locale: "zh_CN", siteName: siteConfig.name, type: "website", images: [siteConfig.defaultOgImage] },
    twitter: { card: "summary_large_image", title, description, images: [siteConfig.defaultOgImage] },
  };
}

export async function WealthPage({ section, searchParams }: WealthPageProps & { section: WealthSection }) {
  const { path, title, description } = wealthSections[section];
  const filtered = isFiltered(await searchParams);
  const now = Date.now();
  const methods = section === "methods";
  const items = methods ? getWealthDirectoryItems(now) : wealthMindset;
  const links = selectWealthItems(items, "", "", now).filter(item => wealthStatus(item, now) !== "ended");
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage",
    name: title, description, url: siteConfig.url(path), inLanguage: "zh-CN",
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [["首页", "/"], ["财富中心", wealthSections.methods.path], ...(!methods ? [["财富思维", path]] : [])]
        .map(([name, href], index) => ({ "@type": "ListItem", position: index + 1, name, item: siteConfig.url(href) })),
    },
    mainEntity: {
      "@type": "ItemList", numberOfItems: links.length,
      itemListElement: links.map((item, index) => ({
        "@type": "ListItem", position: index + 1, name: item.title,
        url: wealthHref(item).startsWith("/") ? siteConfig.url(wealthHref(item)) : wealthHref(item),
      })),
    },
  };
  return <>
    {!filtered && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />}
    <WealthBrowser key={section} section={section} items={items} now={now} guides={methods ? wealthGuides : undefined} />
  </>;
}
