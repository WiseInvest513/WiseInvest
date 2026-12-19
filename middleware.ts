import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { reportA7sCrawler } from "@/lib/a7s-crawler";
import { applyFirstTouchAcquisitionCookie } from "@/lib/auth/acquisition-source";
import { WISE_DEV_PREVIEW_COOKIE, isDevPreviewCookieValue } from "@/lib/identity/dev-preview";
import { requiresLoginForContent } from "@/lib/content-access";
import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { getArticleRequestOrigin, isApexArticleRequest } from "@/lib/article-request-origin";
import { getArticleTag } from "@/lib/article-learning-catalog";
import { getCategoryBySegments, getLegacyCategoryEntry } from "@/lib/article-taxonomy";
import { getArticleSeries } from "@/lib/article-series";
import { roadmaps } from "@/lib/roadmaps-data";
import { genVideoUid, videoRoutes } from "@/lib/public-videos";

// These client-rendered detail pages otherwise return an empty library (or
// redirect to sign-in) even for identifiers which do not exist.
const videoIds = new Set(videoRoutes.map(video => genVideoUid(video.id)));
const roadmapIds = new Set(["fund-flow", "mindmap", ...roadmaps.map(route => route.id)]);

const authCookieNames = ["authjs.session-token", "__Secure-authjs.session-token"];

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

  const loginUrl = new URL("/login", getArticleRequestOrigin(request));
  loginUrl.searchParams.set("callbackUrl", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

function routeRequest(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const detail = /^\/(videos|practice\/video-content|roadmap)\/([^/]+)\/?$/.exec(pathname);
  if (detail) {
    const ids = detail[1] === "roadmap" ? roadmapIds : videoIds;
    let valid = false;
    try { valid = ids.has(decodeURIComponent(detail[2])); } catch { /* malformed path */ }
    if (!valid) return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
    // Existing routes continue through the original access policy below.
  }
  if (/^\/(articles|s)(?:\/|$)/.test(pathname)) {
    const path = pathname.replace(/\/$/, "");
    const [, section, first, ...rest] = path.split("/");
    const articleId = getArticleIdByPath(path);
    const directory = section === "articles" && first && !rest.length ? getLegacyCategoryEntry(first) : undefined;
    let destination = path;
    if (articleId) {
      destination = getArticleRoute({ id: articleId });
    } else if (directory?.destinationPath) {
      destination = directory.destinationPath;
    } else if (path === "/articles/categories/offers") {
      destination = "/articles/offers";
    } else if (section === "articles" && first === "categories") {
      destination = getCategoryBySegments(rest)?.entryPath ?? path;
    }
    // Fail before a loading boundary can turn a missing article into a streamed 200.
    if (section === "articles" && first && !articleId && !directory && destination === path) {
      const validDirectory = first === "categories" && (!rest.length || getCategoryBySegments(rest));
      const validTag = first === "tags" && rest.length === 1 && getArticleTag(rest[0]);
      const validSeries = first === "series" && rest.length === 1 && getArticleSeries(rest[0]);
      if (!validDirectory && !validTag && !validSeries) {
        return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
      }
    }

    // Custom /s tokens have a stored target. Let their handler resolve it
    // directly, including requests using the old host or a trailing slash.
    if ((section === "articles" || articleId) && (destination !== pathname || isApexArticleRequest(request))) {
      const url = new URL(getArticleRequestOrigin(request));
      url.pathname = destination;
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url, 308);
    }
  }
  const response = getAuthResponse(request);
  applyFirstTouchAcquisitionCookie(request, response);
  return response;
}

export function middleware(request: NextRequest, event?: NextFetchEvent) {
  const response = routeRequest(request);
  reportA7sCrawler(request, response, event);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
