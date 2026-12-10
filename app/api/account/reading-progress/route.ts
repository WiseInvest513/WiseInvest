import { canonicalArticleHref } from "@/lib/article-routes";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getAllArticles, getArticleRoute, type AnyArticle } from "@/lib/articles";
import { getArticleListCover } from "@/lib/article-covers";
import { latestReadingRecord } from "@/lib/account-reading";
import { resolveArticleReadingLocation } from "@/lib/article-reading-location";
import {
  resolveArticleSeries,
  getSeriesReadingState,
} from "@/lib/article-series";
import { getReadingHistoryVisits, mergeReadingHistory } from "@/lib/account-reading-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

function parseReadingUrl(href: string): URL | null {
  try {
    const url = new URL(href, "https://www.wise-invest.org");
    return url.origin === "https://www.wise-invest.org" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function getReadingContext(url: URL, article: AnyArticle, articles: AnyArticle[]) {
  const series = resolveArticleSeries(url.searchParams.get("series"), article.id);
  const reading = series ? getSeriesReadingState(series, articles, article.id, url.searchParams.get("route"), {
    fromSeries: url.searchParams.get("fromSeries"),
    fromStage: url.searchParams.get("fromStage"),
    fromRoute: url.searchParams.get("fromRoute"),
    stage: url.searchParams.get("stage"),
  }) : null;
  return {
    seriesId: series?.id ?? null,
    href: reading?.chapters.find(chapter => chapter.articleId === article.id)?.href
      ?? reading?.existingHref ?? getArticleRoute(article),
  };
}

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ ok: false }, 401);
  if (!isDatabaseConfigured())
    return json(
      { ok: false, message: "阅读进度暂时无法加载，请稍后重试。" },
      503,
    );
  try {
    const prisma = getPrisma();
    const [progress, history, visits] = await Promise.all([
      prisma.userArticleProgress.findMany({
        where: { userId: session.user.id },
        orderBy: { lastReadAt: "desc" },
        select: {
          articleId: true,
          seriesId: true,
          href: true,
          lastReadAt: true,
          completedAt: true,
        },
      }),
      prisma.userContentItem.findMany({
        where: {
          userId: session.user.id,
          contentType: "ARTICLE",
          lastViewedAt: { not: null },
        },
        select: { href: true, lastViewedAt: true },
      }),
      prisma.userSeriesProgress.findMany({
        where: { userId: session.user.id },
        select: {
          articleId: true,
          seriesId: true,
          href: true,
          lastReadAt: true,
        },
      }),
    ]);
    const articles = getAllArticles();
    const viewed = getReadingHistoryVisits(history, articles);
    const records = mergeReadingHistory(progress.map(p => ({
      ...p,
      lastReadAt: p.lastReadAt.toISOString(),
      completedAt: p.completedAt?.toISOString() ?? null,
    })), viewed);
    const seriesVisits = visits.map(visit => ({ ...visit, lastReadAt: visit.lastReadAt.toISOString() }));
    const data = { ok: true, records, visits: seriesVisits, viewed };
    if (!request || new URL(request.url).searchParams.get("view") !== "resume") return json(data);

    const byId = new Map(articles.map(article => [article.id, article]));
    const latest = latestReadingRecord([...records, ...seriesVisits], id => byId.has(id));
    if (!latest) return json({ ...data, resume: null });
    const article = byId.get(latest.articleId)!;
    const url = parseReadingUrl(canonicalArticleHref(latest.href));
    const href = url?.pathname === getArticleRoute(article)
      ? getReadingContext(url, article, articles).href + url.hash
      : getArticleRoute(article);
    const resume = {
      ...resolveArticleReadingLocation(article.content, href),
      articleId: article.id,
      cover: getArticleListCover(article.id),
    };
    return json({ ...data, resume });
  } catch {
    return json(
      { ok: false, message: "阅读进度暂时无法加载，收藏与账户设置仍可使用。" },
      503,
    );
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ ok: false }, 401);
  const body = await request.json().catch(() => null);
  if (
    !body ||
    !["visit", "complete", "uncomplete"].includes(body.action) ||
    typeof body.articleId !== "string" ||
    typeof body.href !== "string" ||
    body.href.length > 1800
  )
    return json({ ok: false }, 400);
  const articles = getAllArticles();
  const article = articles.find((a) => a.id === body.articleId);
  const url = parseReadingUrl(body.href);
  if (
    !article || !url ||
    canonicalArticleHref(url.pathname) !== getArticleRoute(article)
  )
    return json({ ok: false }, 400);
  const { href, seriesId } = getReadingContext(url, article, articles);
  const position = resolveArticleReadingLocation(article.content, href + url.hash);
  if (!isDatabaseConfigured())
    return json({ ok: false, message: "阅读进度暂时无法保存。" }, 503);
  try {
    const completed =
      body.action === "visit"
        ? {}
        : { completedAt: body.action === "complete" ? new Date() : null };
    const record = await getPrisma().$transaction(async (tx) => {
      const where = { userId_articleId: { userId: session.user.id, articleId: article.id } };
      const select = { articleId: true, seriesId: true, href: true, lastReadAt: true, completedAt: true } as const;
      const now = new Date();
      let record = await tx.userArticleProgress.upsert({
        where,
        create: {
          userId: session.user.id,
          articleId: article.id,
          seriesId,
          href: position.href,
          lastReadAt: now,
          ...completed,
        },
        update: {
          ...(position.heading ? { seriesId, href: position.href } : {}),
          lastReadAt: now,
          ...completed,
        },
        select,
      });
      if (!position.heading) {
        // Upsert acquired the row lock. An ordinary open or completion update can
        // change the reading context without losing a concurrent section save.
        const oldUrl = parseReadingUrl(canonicalArticleHref(record.href));
        const stored = oldUrl?.pathname === getArticleRoute(article) ? getReadingContext(oldUrl, article, articles) : null;
        const hash = stored && oldUrl && resolveArticleReadingLocation(article.content, stored.href + oldUrl.hash).heading ? oldUrl.hash : "";
        const nextHref = (!seriesId && hash && stored ? stored.href : href) + hash;
        const nextSeriesId = (!seriesId && hash && stored) ? stored.seriesId : seriesId;
        if (record.href !== nextHref || record.seriesId !== nextSeriesId)
          record = await tx.userArticleProgress.update({ where, select, data: { seriesId: nextSeriesId, href: nextHref } });
      }
      if (seriesId)
        await tx.userSeriesProgress.upsert({
          where: {
            userId_seriesId: { userId: session.user.id, seriesId },
          },
          create: {
            userId: session.user.id,
            seriesId,
            articleId: article.id,
            href: record.href,
            lastReadAt: now,
          },
          update: { articleId: article.id, href: record.href, lastReadAt: now },
        });
      return record;
    });
    return json({ ok: true, record });
  } catch {
    return json({ ok: false, message: "进度未保存成功，请重试。" }, 503);
  }
}
