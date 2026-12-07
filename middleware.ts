import { NextResponse, type NextRequest } from "next/server";
import { applyFirstTouchAcquisitionCookie } from "@/lib/auth/acquisition-source";
import { WISE_DEV_PREVIEW_COOKIE, isDevPreviewCookieValue } from "@/lib/identity/dev-preview";
import { requiresLoginForContent } from "@/lib/content-access";
import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { getArticleTag } from "@/lib/article-learning-catalog";
import { categories } from "@/lib/articles-data";

const authCookieNames = ["authjs.session-token", "__Secure-authjs.session-token"];
const articleCategoryIds = new Set(categories.map((category) => category.id));

function hasAuthSessionCookie(request: NextRequest) {
  return authCookieNames.some((name) => Boolean(request.cookies.get(name)?.value));
}

function getAuthResponse(request: NextRequest) {
  const protectedByAuth = request.nextUrl.pathname.startsWith("/account")
    || request.nextUrl.pathname.startsWith("/admin")
    || requiresLoginForContent(`${request.nextUrl.pathname}${request.nextUrl.search}`);

  if (!protectedByAuth) return NextResponse.next();
  if (hasAuthSessionCookie(request)) return NextResponse.next();
  if (isDevPreviewCookieValue(request.cookies.get(WISE_DEV_PREVIEW_COOKIE)?.value)) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("callbackUrl", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

export function middleware(request: NextRequest) {
  // New aliases can be added while the dev server is running. Resolve them
  // before a loading boundary can turn a page-level redirect into a 200 stream.
  const articleId = getArticleIdByPath(request.nextUrl.pathname);
  if (articleId) {
    const canonicalPath = getArticleRoute({ id: articleId });
    if (request.nextUrl.pathname !== canonicalPath) {
      const destination = new URL(request.url);
      destination.pathname = canonicalPath;
      return NextResponse.redirect(destination, 308);
    }
  }
  // Reject unknown slugs and legacy paths before the root loading boundary
  // starts streaming a 200 response. Keep real categories and tag collections.
  const articleSegment = request.nextUrl.pathname.match(/^\/articles\/([^/]+)\/?$/)?.[1];
  const invalidSlug = articleSegment && !articleId && !articleCategoryIds.has(articleSegment);
  const articlePath = request.nextUrl.pathname.match(/^\/articles\/([^/]+)\/([^/]+)\/?$/);
  const invalidTag = articlePath?.[1] === "tags" && !getArticleTag(articlePath[2]);
  const invalidArticle = articlePath && !["series", "tags"].includes(articlePath[1]) && !getArticleIdByPath(request.nextUrl.pathname);
  if (invalidSlug || invalidTag || invalidArticle) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
  const response = getAuthResponse(request);
  applyFirstTouchAcquisitionCookie(request, response);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
