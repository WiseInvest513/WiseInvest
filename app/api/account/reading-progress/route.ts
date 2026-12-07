import { canonicalArticleHref } from "@/lib/article-routes";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import {
  resolveArticleSeries,
  getSeriesReadingState,
} from "@/lib/article-series";
import { mergeReadingHistory } from "@/lib/account-reading-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function GET() {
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
    return json({
      ok: true,
      records: mergeReadingHistory(
        progress.map((p) => ({
          ...p,
          lastReadAt: p.lastReadAt.toISOString(),
          completedAt: p.completedAt?.toISOString() ?? null,
        })),
        history,
      ),
      visits,
    });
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
  let url: URL;
  try {
    url = new URL(body.href, "https://www.wise-invest.org");
  } catch {
    return json({ ok: false }, 400);
  }
  if (
    !article ||
    url.origin !== "https://www.wise-invest.org" ||
    url.username ||
    url.password ||
    canonicalArticleHref(url.pathname) !== getArticleRoute(article)
  )
    return json({ ok: false }, 400);
  const series = resolveArticleSeries(
    url.searchParams.get("series"),
    article.id,
  );
  const reading = series
    ? getSeriesReadingState(
        series,
        articles,
        article.id,
        url.searchParams.get("route"),
        {
          fromSeries: url.searchParams.get("fromSeries"),
          fromStage: url.searchParams.get("fromStage"),
          fromRoute: url.searchParams.get("fromRoute"),
          stage: url.searchParams.get("stage"),
        },
      )
    : null;
  let href =
    reading?.chapters.find((c) => c.articleId === article.id)?.href ??
    reading?.existingHref ??
    getArticleRoute(article);
  // Store only real in-article heading anchors, never arbitrary URLs or query data.
  if (/^#h-\d+$/.test(url.hash)) href += url.hash;
  if (!isDatabaseConfigured())
    return json({ ok: false, message: "阅读进度暂时无法保存。" }, 503);
  try {
    const completed =
      body.action === "visit"
        ? {}
        : { completedAt: body.action === "complete" ? new Date() : null };
    const record = await getPrisma().$transaction(async (tx) => {
      const record = await tx.userArticleProgress.upsert({
        where: {
          userId_articleId: { userId: session.user.id, articleId: article.id },
        },
        create: {
          userId: session.user.id,
          articleId: article.id,
          seriesId: series?.id ?? null,
          href,
          ...completed,
        },
        update: {
          seriesId: series?.id ?? null,
          href,
          lastReadAt: new Date(),
          ...completed,
        },
        select: {
          articleId: true,
          seriesId: true,
          href: true,
          lastReadAt: true,
          completedAt: true,
        },
      });
      if (series)
        await tx.userSeriesProgress.upsert({
          where: {
            userId_seriesId: { userId: session.user.id, seriesId: series.id },
          },
          create: {
            userId: session.user.id,
            seriesId: series.id,
            articleId: article.id,
            href,
          },
          update: { articleId: article.id, href, lastReadAt: new Date() },
        });
      return record;
    });
    return json({ ok: true, record });
  } catch {
    return json({ ok: false, message: "进度未保存成功，请重试。" }, 503);
  }
}
