import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import { getReadingCatalog, savedContentMetadata } from "@/lib/account-reading-server";
import { getArticleTaxonomyFields, getDomainTopics, primaryArticleDomains } from "@/lib/article-taxonomy";
import { getArticleListCover } from "@/lib/article-covers";
import { buildInterestRecommendations, summarizeAccountInterests } from "@/lib/account-interest-recommendations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ ok: false, message: "登录已失效，请重新登录。" }, 401);
  if (!isDatabaseConfigured()) return json({ ok: false, message: "偏好记录暂时无法加载。" }, 503);
  try {
    const prisma = getPrisma();
    // The paginated list and its search results must never be the denominator of the distribution.
    const [saved, progress] = await Promise.all([
      prisma.userContentItem.findMany({ where: { userId: session.user.id, contentType: { in: ["ARTICLE", "ARTICLE_CATEGORY"] }, favoritedAt: { not: null } },
        select: { id: true, href: true, title: true, summary: true, contentType: true, contentKey: true, favoritedAt: true, lastViewedAt: true } }),
      prisma.userArticleProgress.findMany({ where: { userId: session.user.id },
        select: { articleId: true, completedAt: true, lastReadAt: true } }),
    ]);
    const published = getAllArticles();
    const articles = published.map(article => ({ id: article.id, title: article.title, href: getArticleRoute(article), cover: getArticleListCover(article.id), ...getArticleTaxonomyFields(article.id) }));
    const categories = primaryArticleDomains.map(domain => ({ id: domain.id, title: domain.title, href: domain.entryPath, description: domain.description,
      topics: getDomainTopics(domain.id).map(topic => ({ id: topic.id, title: topic.title, href: topic.entryPath, description: topic.description, entryArticleIds: topic.entryArticleIds })) }));
    const favorites = saved.map(({ contentKey, ...item }) => ({ ...item,
      category: "", ...savedContentMetadata(item.href, published, item.contentType === "ARTICLE_CATEGORY" ? contentKey : undefined),
      favoritedAt: item.favoritedAt?.toISOString() ?? null, lastViewedAt: item.lastViewedAt?.toISOString() ?? null,
    }));
    const catalog = { articles, categories, series: getReadingCatalog(published) };
    const summary = summarizeAccountInterests({ ...catalog, favorites, records: progress.map(record => ({ ...record, completedAt: record.completedAt?.toISOString() ?? null, lastReadAt: record.lastReadAt.toISOString() })) });
    return json({ ok: true, summary, recommendations: buildInterestRecommendations(summary, catalog) });
  } catch { return json({ ok: false, message: "偏好记录暂时无法加载，收藏列表仍可使用。" }, 503); }
}
