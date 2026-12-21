// Trading accounts and their namesake cards/wallets are separate products.
const brands = {
  binance: "Binance 币安",
  bitget: "Bitget",
  okx: "OKX 欧易",
  gate: "Gate",
  bybit: "Bybit",
  kraken: "Kraken 海妖",
} as const;

type Exchange = keyof typeof brands;
export type ExchangeAction = {
  exchange: Exchange;
  placement: "platform" | "article" | "footer";
};

export function exchangeAction(brand: string | undefined, placement: ExchangeAction["placement"]): ExchangeAction | undefined {
  const exchange = (Object.keys(brands) as Exchange[]).find(key => key === brand || brands[key] === brand);
  return exchange ? { exchange, placement } : undefined;
}

export function exchangeEventName({ exchange }: ExchangeAction, action: "copy" | "register_click") {
  return `exchange_${exchange}_${action}`;
}

// Navigation timing preserves the initial document URL across Next.js routes.
// No session storage, query string or fragment is needed for attribution.
export function exchangeLanding() {
  try {
    const entry = window.performance.getEntriesByType("navigation")[0];
    if (entry) {
      const url = new URL(entry.name);
      if (url.origin === window.location.origin) {
        const campaign = ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium"].some(key => url.searchParams.has(key));
        return { landing: url.pathname, campaign: campaign ? "yes" : "no" };
      }
    }
  } catch { /* Navigation timing may be unavailable in private browsing. */ }
  return { landing: "unknown", campaign: "unknown" };
}

export function trackExchangeCopy(action: ExchangeAction) {
  try {
    const analytics = (window as Window & { a7s?: (name: string, props: Record<string, string>) => void }).a7s;
    analytics?.(exchangeEventName(action, "copy"), { ...action, ...exchangeLanding() });
  } catch { /* A blocked analytics script must never break the copy action. */ }
}
