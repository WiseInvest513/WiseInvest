import type { Metadata } from "next";
import { withArticleQuery } from "@/lib/article-routes";
import { getArticleBreadcrumb } from "@/lib/article-taxonomy";
import { siteConfig } from "@/lib/config";
import {
  getAllArticles,
  type AnyArticle,
  getArticlePrimaryImage,
  getArticleRoute,
  getArticleFaqs,
  getArticleSeoKeywords,
  toArticleListItem,
} from "@/lib/articles";
import { ArticlesContent } from "@/app/articles/articles-content";
import { resolveArticleSeries } from "@/lib/article-series";
import { requiresReadingRegistration } from "@/lib/article-reading-meter-server";
import { createMeteredArticlePreview } from "@/lib/article-preview";
import { getArticleMarketLinks } from "@/lib/market-article-links";
import { articleQuestions } from "@/lib/learning-links";
import { getArticleVideo } from "@/lib/article-videos";
import { ArticleVideo } from "@/components/article-video";
import { quotaLink } from "./quota-link";

// Anonymous browsers get a metered trial; signed-in readers get the full article.


export function buildArticleMetadata(article: AnyArticle): Metadata {
  const title = article.seoTitle || article.title;
  const url = siteConfig.url(getArticleRoute(article));
  const image = getArticlePrimaryImage(article);
  const images = image
    ? [{ url: image.startsWith("http") ? image : siteConfig.url(image), alt: article.title }]
    : undefined;
  const keywords = getArticleSeoKeywords(article);

  return {
    title: `${title} - ${siteConfig.name}`,
    description: article.summary,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description: article.summary,
      url,
      siteName: siteConfig.name,
      publishedTime: article.date || undefined,
      modifiedTime: article.updated,
      authors: [siteConfig.name],
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description: article.summary,
      images: images?.map((item) => item.url),
    },
  };
}

export async function renderArticlePage(
  article: AnyArticle,
  query: Record<string, string | string[] | undefined> = {},
) {
  const readingLocked = await requiresReadingRegistration();
  const clip = readingLocked ? undefined : getArticleVideo(article.id);
  const callbackUrl = withArticleQuery(getArticleRoute(article), query);
  const series = resolveArticleSeries(query?.series, article.id);
  const mapRouteId = typeof query?.route === "string" ? query.route : undefined;

  const seriesContext = { fromSeries: query.fromSeries, fromStage: query.fromStage, fromRoute: query.fromRoute, stage: query.stage };
  const allArticles = getAllArticles();
  const url = siteConfig.url(getArticleRoute(article));
  const image = getArticlePrimaryImage(article);
  const absoluteImage = image
    ? image.startsWith("http")
      ? image
      : siteConfig.url(image)
    : undefined;
  const keywords = getArticleSeoKeywords(article);
  const questions = articleQuestions(article.id);
  const articleFaqs = readingLocked ? [] : getArticleFaqs(article, { includeGeneric: !questions.length });

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    datePublished: article.date || undefined,
    dateModified: article.updated || article.date || undefined,
    keywords,
    author: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.baseUrl,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.baseUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: absoluteImage ? [absoluteImage] : undefined,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { title: siteConfig.name, href: "/" },
      ...getArticleBreadcrumb(article.id),
      { title: article.title, href: getArticleRoute(article) },
    ].map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, item: siteConfig.url(item.href) })),
  };
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: articleFaqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {articleFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <ArticlesContent
        key={`${article.id}:${series?.id ?? "article"}`}
        initialSeriesId={series?.id}
        initialSeriesExplicit={Boolean(series && query?.series === series.id)}
        initialSeriesContext={seriesContext}
        initialMapRouteId={mapRouteId}
        initialArticle={readingLocked ? { ...article, content: createMeteredArticlePreview(article.content) } : article}
        lockedContent={readingLocked ? {
          reason: "最近 30 天已阅读 15 篇文章，免费注册 Wise ID 后可继续阅读全文",
          loginHref: `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`,
          readingTrial: true,
        } : undefined}
        initialArticleId={article.id}
        initialChapterExtra={clip ? {
          heading: clip.heading, after: clip.after,
          content: <ArticleVideo key={clip.youtubeId} clip={clip} />,
        } : !readingLocked ? quotaLink(article.id) : undefined}
        initialArticles={allArticles.map(toArticleListItem)}
        initialCategoryId={article.categoryId}
        initialFaqs={articleFaqs}
        initialLearningLinks={[...questions, ...(getArticleMarketLinks(article.id) ?? [])]}
      />
    </>
  );
}
