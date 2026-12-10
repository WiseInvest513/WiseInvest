import type { NextFetchEvent, NextRequest, NextResponse } from "next/server";

const crawler = /bot|crawl|spider|slurp|scrap|fetch|preview|headless|python|curl|wget|http-?client|okhttp|axios|undici|go-http|java\/|gpt|openai|claude|anthropic|perplexity|googleother|meta-external|mistral|cohere|deepseek/i;
const nonPage = /^\/(?:api|_next|\.well-known|dev|oauth|reset-password|js|images)(?:\/|$)|\.(?:avif|gif|ico|jpe?g|png|svg|webp|css|m?js|json|map|txt|xml|pdf|zip|ttf|otf|woff2?|mp[34]|webm)$/i;
const confidentialParam = /token|password|secret|^code$|^state$|^otp$|^email$|^callbackUrl$|^redirect_uri$|^api[_-]?key$|^authorization$/i;
const siteHost = /^(?:www\.)?wise-invest\.org$/i;

function analyticsUrl(url: URL) {
  url.username = "";
  url.password = "";
  url.hash = "";
  for (const key of Array.from(url.searchParams.keys())) {
    if (confidentialParam.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

function referrer(headers: Headers) {
  try {
    const url = new URL(headers.get("referer") ?? "");
    return /^https?:$/.test(url.protocol) ? analyticsUrl(url) : "";
  } catch {
    return "";
  }
}

export function reportA7sCrawler(request: NextRequest, response: NextResponse, event?: NextFetchEvent) {
  const key = process.env.A7S_SECRET_KEY;
  if (!event || !key || process.env.NODE_ENV !== "production" ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) return;

  const { headers, method, nextUrl } = request;
  const ua = headers.get("user-agent") ?? "";
  if ((method !== "GET" && method !== "HEAD") || !crawler.test(ua) || nonPage.test(nextUrl.pathname) ||
      headers.has("rsc") || headers.has("next-router-prefetch") || headers.has("next-router-segment-prefetch") ||
      /prefetch/i.test(headers.get("purpose") ?? headers.get("sec-purpose") ?? "")) return;

  const host = headers.get("host") ?? nextUrl.host;
  if (!siteHost.test(host)) return;
  const url = new URL(request.url);
  url.host = host;
  url.protocol = "https:";
  url.port = "";
  // A7s specifies zero when Next hands off to the renderer and the final status is unknown.
  const status = response.headers.has("x-middleware-next") ? 0 : response.status;
  const visit = {
    t: Math.floor(Date.now() / 1000),
    u: analyticsUrl(url),
    ua,
    ip: headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "",
    r: referrer(headers),
    st: status,
  };
  event.waitUntil(fetch("https://a7s.ai/api/collect", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ events: [visit] }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  }).then(res => res.body?.cancel()).catch(() => {}));
}
