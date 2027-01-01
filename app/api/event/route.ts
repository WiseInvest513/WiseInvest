import { articlePayload } from "@/lib/article-action-payload";
import { directoryApplication, directoryPayload } from "@/lib/directory-events";
import { exchangePayload } from "@/lib/exchange-event-payload";

const liveHosts = new Set(["wise-invest.org", "www.wise-invest.org"]);
const siteId = "s_f2poxl46";
const maxEventBytes = 65536; // Fetch keepalive limit used by the browser SDK.
const privateParameter = /^(?:.*token|otp|session(?:[_-]?id)?|password|client[_-]?secret|api[_-]?key|email|login_hint)$/i;
const authParameter = /^(?:code|state|nonce|callbackUrl|redirect_uri)$/i;

function reply(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

// Read chunked requests within the same limit as requests with Content-Length.
async function readEvent(request: Request) {
  if (Number(request.headers.get("content-length")) > maxEventBytes) return 413;
  const reader = request.body?.getReader();
  if (!reader) return 400;
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxEventBytes) {
        void reader.cancel().catch(() => {});
        return 413;
      }
      text += decoder.decode(value, { stream: true });
    }
    const raw = text + decoder.decode();
    const event: unknown = JSON.parse(raw);
    if (!event || typeof event !== "object" || Array.isArray(event)) return 400;
    return { raw, event: event as Record<string, unknown> };
  } catch {
    return 400;
  } finally {
    reader.releaseLock();
  }
}

// The public SDK sends full addresses. Keep ordinary queries, fragments and props
// byte-for-byte while removing credentials from sign-in and reset callbacks.
function protectAddress(input: unknown): unknown {
  if (typeof input !== "string" || !URL.canParse(input)) return input;
  const url = new URL(input);
  const before = url.href;
  if (/^\/(questions|perk|card)(\/|$)/.test(url.pathname)) {
    url.search = "";
    url.hash = "";
  }
  url.username = "";
  url.password = "";
  if (/^\/(?:oauth|api\/auth)(?:\/|$)/i.test(url.pathname)) {
    url.search = "";
    url.hash = "";
    return before === url.href ? input : url.href;
  }
  url.pathname = url.pathname.replace(/^\/(admin\/users|i)\/[^/]+/i, "/$1");
  const authFlow = /\/(?:auth|oauth|login|reset-password|callback|register)(?:\/|$)/i.test(url.pathname)
    || (url.searchParams.has("state") && url.searchParams.has("code"));
  for (const key of Array.from(url.searchParams.keys())) {
    if (privateParameter.test(key) || (authFlow && authParameter.test(key))) url.searchParams.delete(key);
  }
  try {
    const fragment = decodeURIComponent(url.hash);
    const keys = fragment.split(/[?#&]/).filter(part => part.includes("=")).map(part => part.split("=")[0]);
    if (keys.some(key => privateParameter.test(key) || (authFlow && authParameter.test(key)))) url.hash = "";
  } catch {
    url.hash = "";
  }
  return before === url.href ? input : url.href;
}

export async function POST(request: Request) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (process.env.NODE_ENV !== "production" || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") || !liveHosts.has(host)) {
    return reply(204);
  }
  const origin = `https://${host}`;
  const browserOrigin = request.headers.get("origin");
  if ((browserOrigin && browserOrigin !== origin) || request.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  const mime = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (mime !== "text/plain" && mime !== "application/json") return reply(415);

  const parsed = await readEvent(request);
  if (typeof parsed === "number") return reply(parsed);
  const { raw, event } = parsed;
  if (event.s !== siteId || typeof event.n !== "string" || typeof event.u !== "string"
    || !URL.canParse(event.u) || new URL(event.u).origin !== origin) return reply(400);

  const page = protectAddress(event.u);
  const referrer = protectAddress(event.r);
  const props = event.p && typeof event.p === "object" ? event.p as Record<string, unknown> : undefined;
  const target = protectAddress(props?.url);
  let body = raw;
  if (event.n === "") {
    // The quality SDK pairs an unnamed interaction with the pageview via q.
    // Forward only the origin and SDK identifiers, never page details or form data.
    const id = /^[a-f0-9]{32}$/;
    if (event.i !== 1 || event.u !== origin || typeof event.q !== "string" || !id.test(event.q)) return reply(400);
    const v = typeof event.v === "string" && id.test(event.v) ? event.v : undefined;
    body = JSON.stringify({ s: siteId, n: "", u: origin, q: event.q, i: 1, v });
  } else if (event.n.startsWith("article_")) {
    const payload = articlePayload(event.n, new URL(event.u).pathname, props);
    if (!payload) return reply(400);
    body = JSON.stringify({ s: siteId, n: payload.n, u: origin + payload.path, p: payload.p });
  } else if (/^(questions|perk)_/.test(event.n)) {
    const payload = directoryPayload(event.n, new URL(event.u).pathname, event.p);
    if (!payload) return reply(400);
    body = JSON.stringify({ s: siteId, n: payload.n, u: origin + payload.path, p: payload.p });
  } else if (event.n.startsWith("exchange_")) {
    const payload = exchangePayload(event, new URL(event.u));
    if (!payload) return reply(400);
    body = JSON.stringify(payload);
  } else if (event.n === "outbound" && typeof props?.url === "string" && URL.canParse(props.url) &&
      directoryApplication(new URL(event.u).pathname, new URL(props.url))) {
    // Retain the SDK outbound count separately, without the invitation path or query.
    body = JSON.stringify({ s: siteId, n: "outbound", u: page });
  } else if (page !== event.u || referrer !== event.r || target !== props?.url) {
    event.u = page;
    event.r = referrer;
    if (props && target !== props.url) props.url = target;
    body = JSON.stringify(event);
  }
  const headers = new Headers({ "Content-Type": "text/plain;charset=UTF-8", Origin: origin });
  // A7s documents User-Agent and the proxy egress IP. Its browser endpoint
  // does not document any forwarded-client-IP override.
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers.set("User-Agent", userAgent);
  try {
    const result = await fetch("https://a7s.ai/api/event", {
      method: "POST",
      headers,
      body,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    await result.body?.cancel();
    return reply(result.status);
  } catch {
    return reply(502);
  }
}
