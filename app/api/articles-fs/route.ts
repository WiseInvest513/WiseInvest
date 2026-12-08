import { NextResponse, type NextRequest } from "next/server";
import { getArticleListCover } from "@/lib/article-covers";
import { filterArticleLibrary } from "@/lib/article-library-filters";
import { getArticleRoute } from "@/lib/article-routes";
import { getAllArticles, toArticleListItem } from "@/lib/articles";

export const dynamic = "force-dynamic";

const ticksOrigins = new Set([
  "https://www.wise-etf.com",
  "https://wise-etf.com",
  ...(process.env.NODE_ENV === "development" ? ["http://127.0.0.1:5555", "http://localhost:5555"] : []),
]);

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.get("view") === "recent") {
    const articles = filterArticleLibrary(getAllArticles(), { sort: "newest" })
      .filter(article => article.date && Number.isFinite(Date.parse(article.date)))
      .slice(0, 4)
      .map(article => ({
        id: article.id,
        title: article.title,
        date: article.date,
        href: getArticleRoute(article),
        coverImage: getArticleListCover(article.id),
      }));
    const origin = request.headers.get("origin");
    const headers = new Headers({ "Cache-Control": "public, max-age=60, s-maxage=300", Vary: "Origin" });
    if (origin && ticksOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
    return NextResponse.json({ articles }, { headers });
  }

  // Search/list consumers need metadata, never a downloadable copy of every body.
  return NextResponse.json(getAllArticles().map(toArticleListItem), {
    headers: { "Cache-Control": "no-store" },
  });
}
