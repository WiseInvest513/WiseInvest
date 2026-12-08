import { getArticleIdByPath, getArticleStorageKey, canonicalArticleHref } from "./article-routes";
import {
  defaultArticleAccessRule,
  defaultRoadmapAccessRule,
  publicCapitalFlowRouteIds,
  publicRoadmapDetailIds,
  type ContentAccessLevel,
} from "@/lib/content-access-rules";

export type { ContentAccessLevel } from "@/lib/content-access-rules";

type ContentAccessRule = {
  access: ContentAccessLevel;
  reason: string;
};

const WISE_INVEST_HOSTS = new Set(["wise-invest.org", "www.wise-invest.org", "localhost", "127.0.0.1"]);
export type ContentItemType = "ARTICLE" | "ROADMAP_DETAIL" | "ROADMAP_ROUTE";

export type ContentItemRef = {
  contentType: ContentItemType;
  contentKey: string;
  href: string;
};

function ownedUrl(value: string): URL | undefined {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") && !/^https?:\/\//i.test(trimmed)) return;
  if (trimmed.startsWith("//")) return;
  try {
    const url = new URL(trimmed, "https://www.wise-invest.org");
    if (WISE_INVEST_HOSTS.has(url.hostname) && !url.username && !url.password) return url;
  } catch {
    // An invalid address has no matching content item.
  }
}

export function isWiseInvestHref(value: string) {
  return Boolean(ownedUrl(value));
}

export function toWiseInvestRelativeHref(value: string) {
  const url = ownedUrl(value);
  return url ? `${url.pathname}${url.search}${url.hash}` : value.trim();
}

export function normalizePath(value: string) {
  const url = ownedUrl(value);
  return url ? `${url.pathname.replace(/\/$/, "") || "/"}${url.search}` : value.trim() || "/";
}

/** Only registered articles and roadmap pages have a content access policy. */
export function resolveContentItem(value: string): ContentItemRef | undefined {
  const url = ownedUrl(value);
  if (!url) return;
  const pathname = url.pathname.replace(/\/$/, "") || "/";
  const normalized = pathname + url.search;
  const href = normalized + url.hash;
  const articleId = getArticleIdByPath(pathname);
  if (articleId) return {
    contentType: "ARTICLE",
    contentKey: getArticleStorageKey({ id: articleId }),
    href: canonicalArticleHref(href),
  };

  if (/^\/roadmap\/[^/]+$/.test(pathname)) {
    return { contentType: "ROADMAP_DETAIL", contentKey: pathname, href };
  }

  if (pathname === "/roadmap") {
    return { contentType: "ROADMAP_ROUTE", contentKey: normalized, href };
  }
}

/** Series favorites predate a dedicated series type in the saved-items table. */
export function resolveSavedContentItem(value: string): ContentItemRef | undefined {
  const item = resolveContentItem(value);
  if (item) return item;
  const url = ownedUrl(value);
  const pathname = url?.pathname.replace(/\/$/, "");
  if (url && pathname && /^\/articles\/series\/[^/]+$/.test(pathname)) {
    return { contentType: "ARTICLE", contentKey: pathname, href: pathname + url.search + url.hash };
  }
}

/** Base article policy ignores legacy VIP rules; server entry points apply the browser reading trial. */
export function isPublicArticleHref(href: string) {
  const url = ownedUrl(href);
  return Boolean(url && getArticleIdByPath(url.pathname));
}

export function getContentAccessRule(hrefOrPath: string): ContentAccessRule {
  const url = ownedUrl(hrefOrPath);
  const pathname = url?.pathname.replace(/\/$/, "");

  if (pathname && getArticleIdByPath(pathname)) {
    return { ...defaultArticleAccessRule };
  }

  const roadmapDetail = pathname?.match(/^\/roadmap\/([^/]+)$/);
  if (roadmapDetail) {
    const roadmapId = decodeURIComponent(roadmapDetail[1]);
    return publicRoadmapDetailIds.has(roadmapId)
      ? { access: "PUBLIC", reason: "公开学习路线" }
      : defaultRoadmapAccessRule;
  }

  if (pathname === "/roadmap") {
    const routeId = url?.searchParams.get("route") ?? "overview";
    return publicCapitalFlowRouteIds.has(routeId)
      ? { access: "PUBLIC", reason: "公开资金路径" }
      : defaultRoadmapAccessRule;
  }

  return { access: "PUBLIC", reason: "公开页面" };
}

export function requiresLoginForContent(hrefOrPath: string) {
  return getContentAccessRule(hrefOrPath).access !== "PUBLIC";
}

export function getLockedContentHint(hrefOrPath: string) {
  const rule = getContentAccessRule(hrefOrPath);
  return rule.access === "PUBLIC" ? null : rule.reason;
}

export function buildLoginHref(callbackUrl: string) {
  return `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

export function canReadContentAccess(access: ContentAccessLevel, membershipTier?: string | null) {
  if (access === "PUBLIC") return true;
  if (!membershipTier) return false;
  if (access === "MEMBER") return true;
  if (access === "VIP") return membershipTier === "VIP" || membershipTier === "VIP_PLUS";
  return membershipTier === "VIP_PLUS";
}

export function createContentPreview(content: string, maxChars = 1200) {
  const lines = content
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() && !line.trim().startsWith("!["));

  const selected: string[] = [];
  let total = 0;

  for (const line of lines) {
    selected.push(line);
    total += line.length;
    if (total >= maxChars && selected.some((item) => /^#{1,3}\s+/.test(item))) break;
    if (selected.length >= 16) break;
  }

  return selected.join("\n\n");
}
