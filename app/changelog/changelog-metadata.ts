import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

export function changelogMetadata(title: string, description: string, path: string): Metadata {
  const pageTitle = `${title} | ${siteConfig.name}`;
  const url = siteConfig.url(path);
  return {
    title: pageTitle,
    description,
    alternates: { canonical: url },
    openGraph: { title: pageTitle, description, url, type: "website", siteName: siteConfig.name, locale: "zh_CN", images: [siteConfig.defaultOgImage] },
    twitter: { card: "summary_large_image", title: pageTitle, description, images: [siteConfig.defaultOgImage] },
  };
}
