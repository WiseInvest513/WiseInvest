import { getArticleIdByPath, getArticleRoute } from "./article-routes";
import { exchangeAction, exchangeEventName } from "./exchange-events";

// Restrict paths to known public content. Even a well-formed pathname can
// contain an invitation code, account identifier or auth token.
function publicPath(path: unknown) {
  if (typeof path !== "string") return;
  const id = getArticleIdByPath(path);
  if (id) return getArticleRoute({ id });
  if (["/", "/platforms", "/platforms/crypto-exchanges", "/platforms/questions", "/articles", "/articles/crypto", "/perk/crypto"].includes(path)) return path;
  const slug = path.match(/^\/platforms\/([a-z]+)$/)?.[1];
  if (slug && exchangeAction(slug, "platform")) return path;
}

function sourceLabel(referrer: unknown, campaign: unknown) {
  if (campaign === "yes") return "campaign";
  if (typeof referrer !== "string" || !URL.canParse(referrer)) return "unknown";
  const { hostname } = new URL(referrer);
  if (hostname === "wise-invest.org" || hostname === "www.wise-invest.org") return "internal";
  if (/^(?:www\.)?google\.(?:com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})$/.test(hostname)) return "google";
  return "external";
}

// The SDK normally includes a visitor ID, referrer and full document URL.
// Rebuild these events from an allowlist before forwarding them to A7s.
export function exchangePayload(event: Record<string, unknown>, page: URL) {
  const props = event.p as Record<string, unknown> | undefined;
  const placement = props?.placement;
  if (placement !== "article" && placement !== "platform" && placement !== "footer") return;
  if (typeof props?.exchange !== "string") return;
  const action = exchangeAction(props.exchange, placement);
  const path = publicPath(page.pathname);
  if (!action || !path || (event.n !== exchangeEventName(action, "copy")
    && event.n !== exchangeEventName(action, "register_click"))) return;
  if (placement === "platform" ? path !== `/platforms/${action.exchange}` : !getArticleIdByPath(path)) return;
  return {
    s: event.s,
    n: event.n,
    u: page.origin + path,
    a: event.a === 1 ? 1 : undefined,
    p: { ...action, landing: publicPath(props?.landing) ?? "unknown", source: sourceLabel(event.r, props?.campaign) },
  };
}
