import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { resolveAccountSavedContentItem } from "@/lib/account-saved-content";
import { FAVORITES_PAGE_SIZE } from "@/lib/account-reading";

export const runtime = "nodejs";

const favoriteTypeFilters = {
  all: { contentType: { in: ["ARTICLE", "ARTICLE_CATEGORY"] } },
  article: { contentType: "ARTICLE", NOT: { contentKey: { startsWith: "/articles/series/" } } },
  series: { contentType: "ARTICLE", contentKey: { startsWith: "/articles/series/" } },
  category: { contentType: "ARTICLE_CATEGORY" },
} as const satisfies Record<string, Prisma.UserContentItemWhereInput>;

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const href = new URL(request.url).searchParams.get("href");
  if (href !== null) {
    const item = resolveAccountSavedContentItem(href);
    if (!item) {
      return NextResponse.json({ ok: false, message: "Invalid content link" }, { status: 400 });
    }
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ ok: true, href: item.href, favorited: false, preview: true });
    }
    // Query the saved item directly; the account's eight-item preview is not a complete favorite index.
    const saved = await getPrisma().userContentItem.findUnique({
      where: {
        userId_contentType_contentKey: {
          userId: session.user.id,
          contentType: item.contentType,
          contentKey: item.contentKey,
        },
      },
      select: { favoritedAt: true },
    });
    return NextResponse.json({ ok: true, href: item.href, favorited: Boolean(saved?.favoritedAt) });
  }

  const params = new URL(request.url).searchParams;
  if (params.get("view") === "favorites") {
    const type = params.get("type") ?? "all";
    if (!Object.hasOwn(favoriteTypeFilters, type)) {
      return NextResponse.json({ ok: false, message: "收藏类型无效。" }, { status: 400 });
    }
    if (!isDatabaseConfigured()) return NextResponse.json({ ok: false, message: "收藏暂时无法加载，请稍后重试。" }, { status: 503 });
    const page = Math.max(1, Math.min(10000, Math.floor(Number(params.get("page")) || 1)));
    const query = (params.get("q") ?? "").trim().slice(0, 100);
    const order = params.get("sort") === "oldest" ? "asc" as const : "desc" as const;
    try {
      const [{ savedContentMetadata, matchingContentKeys }, { getAllArticles }] = await Promise.all([
        import("@/lib/account-reading-server"), import("@/lib/articles"),
      ]);
      const articles = getAllArticles();
      const where: Prisma.UserContentItemWhereInput = {
        userId: session.user.id,
        favoritedAt: { not: null },
        ...favoriteTypeFilters[type as keyof typeof favoriteTypeFilters],
        ...(query ? { OR: [
        { title: { contains: query, mode: "insensitive" as const } }, { contentKey: { in: matchingContentKeys(query, articles) } },
        ] } : {}),
      };
      const prisma = getPrisma();
      const [items, total, count] = await Promise.all([
        prisma.userContentItem.findMany({ where, orderBy: [{ favoritedAt: order }, { id: "asc" }], skip: (page - 1) * FAVORITES_PAGE_SIZE, take: FAVORITES_PAGE_SIZE,
          select: { id: true, href: true, title: true, summary: true, contentType: true, contentKey: true, favoritedAt: true, lastViewedAt: true } }),
        prisma.userContentItem.count({ where }),
        prisma.userContentItem.count({ where: { userId: session.user.id, favoritedAt: { not: null }, ...favoriteTypeFilters.all } }),
      ]);
      const favorites = items.map(({ contentKey, ...item }) => {
        try {
          const url = new URL(item.href, "https://www.wise-invest.org");
          const safe = ["wise-invest.org", "www.wise-invest.org"].includes(url.hostname) && !url.username && !url.password && ["http:", "https:"].includes(url.protocol);
          const categoryId = item.contentType === "ARTICLE_CATEGORY" ? contentKey : undefined;
          return { ...item, href: safe ? `${url.pathname}${url.search}${url.hash}` : "/articles", category: "", ...savedContentMetadata(item.href, articles, categoryId) };
        } catch { return { ...item, href: "/articles", category: "" }; }
      });
      return NextResponse.json({ ok: true, favorites, total, count, page, pageSize: FAVORITES_PAGE_SIZE }, { headers: { "Cache-Control": "private, no-store" } });
    } catch {
      return NextResponse.json({ ok: false, message: "收藏暂时无法加载，请稍后重试。" }, { status: 503 });
    }
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, favorites: [], recent: [], preview: true });
  }

  const prisma = getPrisma();
  const [favorites, recent] = await Promise.all([
    prisma.userContentItem.findMany({
      where: {
        userId: session.user.id,
        favoritedAt: { not: null },
      },
      orderBy: { favoritedAt: "desc" },
      take: 8,
      select: {
        id: true,
        href: true,
        title: true,
        summary: true,
        contentType: true,
        favoritedAt: true,
        lastViewedAt: true,
        viewCount: true,
      },
    }),
    prisma.userContentItem.findMany({
      where: {
        userId: session.user.id,
        lastViewedAt: { not: null },
      },
      orderBy: { lastViewedAt: "desc" },
      take: 8,
      select: {
        id: true,
        href: true,
        title: true,
        summary: true,
        contentType: true,
        favoritedAt: true,
        lastViewedAt: true,
        viewCount: true,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, favorites, recent });
}
