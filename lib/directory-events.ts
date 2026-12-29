// Compact names let the existing weekly event report distinguish brands without more API calls.
const exchanges = new Set(["binance", "bitget", "okx", "bybit", "weex", "gate", "mexc", "kraken"]);
const otherProducts = new Set([
  "bit-account-guide", "hsbc-hk", "bochk", "icbc-asia", "za-bank", "ant-bank-hk", "airstar-bank",
  "welab-bank", "pao-bank", "sgb", "wise", "ifast", "starryblu", "ant-bank-macau",
  "binance-wallet", "okx-wallet", "bitget-wallet", "safepal-cold-wallet", "onekey-cold-wallet",
  "bbae", "charles-schwab", "diyi-securities", "interactive-brokers", "futu", "chief-securities",
  "tengda-securities", "usmart", "longbridge", "bit-comparison", "stablestock", "binance-onchain-stocks",
  "okx-onchain-stocks", "bitget-onchain-stocks", "china-galaxy", "huatai-securities", "futu-ipo",
  "chief-securities-ipo", "stablestock-ipo", "stockcoin-ipo", "china-galaxy-ipo", "wiseinvest-collective-ipo",
  "giffgaff-sim", "xesim-card", "beesim-reader", "gamsgo", "xueding-ai", "account-planet",
]);
const terms = new Set(["topic-etf","topic-usstocks","topic-binance","topic-crs","concept-c2c","topic-chatgpt","topic-bit"]);
const domains = new Set(["etf","us-stocks","crypto","cross-border","ai"]);
const sectionPattern = /^\/perk\/(bank|crypto|broker|ipo|global-access|other-resources)$/;
const questionsPattern = /^questions_(quick_(?:premium|limits|earnings|brokers|binance|chatgpt)|search_hit|search_empty|category|keyword|featured|question|tutorial|platform|tool|other)$/;
const productPattern = /^perk_([a-z]+)_(seen|tutorial|copy|register|vip|contact)$/;
type Props = Record<string, string>;
export function productName(id: string, action: string) {
  return `perk_${exchanges.has(id) ? id : "other"}_${action}`;
}

// Apply the same whitelist before the SDK and again before proxying. Never forward input text,
// target URLs, referrers, visitor identifiers or arbitrary props with these events.
export function directoryPayload(n: string, path: string, raw: unknown) {
  if (!raw || typeof raw !== "object") return;
  const props = raw as Record<string, unknown>;
  const placement = props.placement;
  if (typeof placement !== "string") return;
  const p: Props = { placement };
  if (questionsPattern.test(n)) {
    if (!/^\/questions(?:\/[a-z0-9-]+)?$/.test(path) ||
        !["directory","search","featured","results","detail","keywords"].includes(placement)) return;
    if (typeof props.term === "string" && terms.has(props.term)) p.term = props.term;
    if (typeof props.domain === "string" && domains.has(props.domain)) p.domain = props.domain;
    if (typeof props.destination === "string" &&
        ["category","keyword","question","tutorial","platform","tool","other"].includes(props.destination)) p.destination = props.destination;
    return { n, path: "/questions", p };
  }
  if (n === "perk_section" || n === "perk_search") {
    if (path !== "/perk" || !["directory","search","featured","category","vip"].includes(placement)) return;
    if (typeof props.section === "string" && sectionPattern.test("/perk/" + props.section)) p.section = props.section;
    return { n, path, p };
  }
  const match = productPattern.exec(n);
  const id = props.product;
  if (!match || !sectionPattern.test(path) || typeof id !== "string" ||
      (!exchanges.has(id) && !otherProducts.has(id)) || productName(id, match[2]) !== n ||
      !["card","comparison"].includes(placement)) return;
  if ((exchanges.has(id) && path !== "/perk/crypto") || (placement === "comparison" && !exchanges.has(id))) return;
  return { n, path, p: { ...p, product: id } };
}

export function sendDirectory(name: string, props: Props) {
  try {
    const fields = directoryPayload(name, location.pathname, props);
    if (fields) (window as Window & { a7s?: (name: string, props: Props) => void }).a7s?.(fields.n, fields.p);
  } catch { /* Actions always work with analytics disabled. */ }
}

export function sendProduct(element: Element, action: string) {
  const container = element.closest<HTMLElement>("[data-perk-product]");
  const product = container?.dataset.perkProduct;
  if (product) sendDirectory(productName(product, action),
    { product, placement: container.tagName === "TR" ? "comparison" : "card" });
}
