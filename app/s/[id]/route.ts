import { NextRequest, NextResponse } from "next/server";
import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { getArticleRequestOrigin } from "@/lib/article-request-origin";
import { isWiseInvestHref } from "@/lib/content-access";
import { getOriginalUrl, isRedisConfigured } from "@/lib/short-url";
import { getRedirectLimit, getClientIp } from "@/lib/ratelimit";

function articleDestination(articleId: string, source: URL, origin: string) {
  return new URL(getArticleRoute({ id: articleId }) + source.search + source.hash, origin);
}

/**
 * GET /s/[id]
 * 短链重定向：根据短 ID 跳转到原始 URL
 * 限流：同一 IP 每 1 秒最多 5 次访问
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const origin = getArticleRequestOrigin(request);

  if (!id) {
    return NextResponse.redirect(new URL("/", origin));
  }

  // Article IDs are already deterministic eight-character identifiers. Resolve
  // them before Redis so every published article has a shareable short link,
  // including local previews and deployments without the optional URL service.
  const incoming = new URL(request.url);
  const articleId = getArticleIdByPath(`/s/${id}`);
  if (articleId) {
    return NextResponse.redirect(articleDestination(articleId, incoming, origin), 308);
  }

  if (!isRedisConfigured()) {
    return NextResponse.json(
      { error: "短链服务未配置" },
      { status: 503 }
    );
  }

  try {
    const limiter = getRedirectLimit();
    const ip = getClientIp(request);
    const { success } = await limiter.limit(ip);
    if (!success) {
      return NextResponse.json(
        { error: "访问过于频繁，请稍后再试" },
        { status: 429, headers: { "Retry-After": "1" } }
      );
    }
  } catch (e) {
    console.warn("[short-url] 限流检查失败:", e);
    // 限流服务异常时放行，避免影响正常跳转
  }

  const originalUrl = await getOriginalUrl(id);

  if (!originalUrl) {
    return NextResponse.json(
      { error: "短链不存在或已失效" },
      { status: 404 }
    );
  }

  const stored = new URL(originalUrl, origin);
  if (isWiseInvestHref(stored.href)) {
    const storedArticleId = getArticleIdByPath(stored.pathname);
    if (storedArticleId) {
      const destination = articleDestination(storedArticleId, stored, origin);
      // A newly selected series/stage overrides the stored value. Keep all
      // values of repeated parameters and the original chapter fragment.
      if (incoming.search) {
        for (const key of new Set(incoming.searchParams.keys())) destination.searchParams.delete(key);
        for (const [key, value] of incoming.searchParams) destination.searchParams.append(key, value);
      }
      return NextResponse.redirect(destination, 308);
    }
  }

  // 非文章短链仍可调整目标。
  return NextResponse.redirect(stored, 302);
}
