import { shanghaiDay } from "./site-actions";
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
// Fixed names enable by-product reporting without reading private URLs or invite codes.
// Application hosts are separate from tutorial destinations, including video guides.
type FixedProduct = { alias: string; application?: RegExp; copy?: boolean; noTutorial?: boolean };
const cards = new Map<string, FixedProduct>([
  ["bitget-wallet-card", { alias: "bitget", application: /^web3\.bitget\.com\/invite\/card\/[a-z0-9_-]+$/i, copy: true }],
  ["safepal-card", { alias: "safepal", application: /^www\.safepal\.com\/bank\/register$/i, copy: true }],
  ["bybit-card", { alias: "bybit", application: /^www\.bybit\.com\/en\/card\/$/i, copy: true }],
  ["uu-wallet-card", { alias: "uu", copy: true }],
  ["benpay-delta-card", { alias: "benpay", application: /^benpay\.com\/card$/i, copy: true }],
  ["biyapay-card", { alias: "biyapay", application: /^www\.biyapay\.com\/en\/virtualcard\/apply$/i, copy: true }],
  ["plasma-one-card", { alias: "plasma", application: /^www\.plasma\.org\/personal$/i }],
  ["starryblu-card", { alias: "starryblu", copy: true }],
  ["gate-card", { alias: "gate", copy: true }],
  ["mexc-card", { alias: "mexc", application: /^www\.mexc\.com\/buy-crypto\/mexc-card$/i, noTutorial: true }],
  ["mp-chat-card", { alias: "mp", application: /^mp\.net\/i\/[a-z0-9_-]+$/i, copy: true }],
]);
const banks = new Map<string, FixedProduct>([
  ["hsbc-hk", { alias: "hsbc" }], ["bochk", { alias: "bochk" }], ["icbc-asia", { alias: "icbc" }],
  ["za-bank", { alias: "za", application: /^l\.za\.group\/[a-z0-9]+$/i, copy: true }],
  ["ant-bank-hk", { alias: "anthk" }], ["airstar-bank", { alias: "airstar" }],
  ["welab-bank", { alias: "welab" }], ["pao-bank", { alias: "pao" }], ["sgb", { alias: "sgb" }],
  ["wise", { alias: "wise", application: /^wise\.com\/invite\/ihpc\/[a-z0-9_-]+$/i, copy: true }],
  ["ifast", { alias: "ifast", application: /^www\.ifastgb\.com\/en\/tellafriend\/[a-z0-9_-]+$/i, copy: true }],
  ["starryblu", { alias: "starryblu", copy: true }], ["ant-bank-macau", { alias: "antmo" }],
  ["east-west-bank", { alias: "eastwest" }],
]);

function fixedProduct(path: string, id: string) {
  return path === "/card" ? cards.get(id) : path === "/perk/bank" ? banks.get(id) : undefined;
}

export function applicationTarget(path: string, id: string, url: URL) {
  return url.protocol === "https:" && !url.port && !url.username && !url.password &&
    fixedProduct(path, id)?.application?.test(url.hostname + url.pathname) === true;
}

export function directoryApplication(path: string, url: URL) {
  const products = path === "/card" ? cards : path === "/perk/bank" ? banks : undefined;
  return !!products && Array.from(products.keys()).some(id => applicationTarget(path, id, url));
}

function fixedName(path: string, product: FixedProduct, action: string) {
  return `perk_${path === "/card" ? "card" : "bank"}_${product.alias}_${action}`;
}

const terms = new Set(["topic-etf","topic-usstocks","topic-binance","topic-crs","concept-c2c","topic-chatgpt","topic-bit"]);
const domains = new Set(["etf","us-stocks","crypto","cross-border","ai"]);
const sectionPattern = /^\/perk\/(bank|crypto|broker|ipo|global-access|other-resources)$/;
const questionsPattern = /^questions_(quick_(?:premium|limits|earnings|brokers|binance|chatgpt)|search_hit|search_empty|category|keyword|featured|question|tutorial|platform|tool|other)$/;
const productPattern = /^perk_([a-z]+)_(seen_register|seen|tutorial|copy|register|vip|contact)$/;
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
  const id = props.product;
  if (typeof id !== "string") return;
  const fixed = fixedProduct(path, id);
  if (fixed) {
    const action = /^perk_(?:card|bank)_[a-z]+_(seen_register|seen|tutorial|copy|register)$/.exec(n)?.[1];
    if (action && fixedName(path, fixed, action) === n) {
      if (placement !== "card" && !(path === "/card" && action === "tutorial" && ["comparison","guide"].includes(placement))) return;
      if (action === "copy" && !fixed.copy || action === "tutorial" && fixed.noTutorial ||
          (action === "register" || action === "seen_register") && !fixed.application) return;
      return { n, path, p: { ...p, product: id } };
    }
    if (id === "east-west-bank" && n === "perk_other_contact" && placement === "card")
      return { n, path, p: { ...p, product: id } };
    if (!fixed.application && n === "perk_other_register") return;
  } else if (path === "/perk/bank" || path === "/card") return;
  const match = productPattern.exec(n);
  if (!match || !sectionPattern.test(path) ||
      (!exchanges.has(id) && !otherProducts.has(id)) || productName(id, match[2]) !== n ||
      !["card","comparison"].includes(placement)) return;
  if (match[2] === "seen_register" && (!exchanges.has(id) || id === "gate" || placement !== "card")) return;
  if ((exchanges.has(id) && path !== "/perk/crypto") || (placement === "comparison" && !exchanges.has(id))) return;
  return { n, path, p: { ...p, product: id } };
}

export function sendDirectory(name: string, props: Props) {
  try {
    const fields = directoryPayload(name, location.pathname, props);
    if (fields) (window as Window & { a7s?: (name: string, props: Props) => void }).a7s?.(fields.n, fields.p);
  } catch { /* Actions always work with analytics disabled. */ }
}

function observation(product: string, storage: Storage, now: number) {
  const key = "wise:seen:" + product;
  const [stamp, state] = (storage.getItem(key) || "").split(":");
  const start = Number(stamp);
  const active = start > 0 && start <= now && now - start < 1800000 && shanghaiDay(start) === shanghaiDay(now);
  return { key, state, start, active };
}

// A remounted directory inherits the original observation, even after its first application click.
export function priorExposure(path: string, product: string, now: number) {
  if (!fixedProduct(path, product)) return;
  try {
    const { active, start } = observation(product, window.sessionStorage, now);
    if (active) return start;
  } catch { /* The mounted directory still deduplicates when storage is disabled. */ }
}

// Only an observed card in this tab, never a comparison row, can start a funnel.
export function brandStep(product: string, action: string, storage: Storage, now: number) {
  if (!exchanges.has(product) && !cards.has(product) && !banks.has(product)) return false;
  const { key, state, start, active } = observation(product, storage, now);
  if (action === "seen") {
    if (!active) storage.setItem(key, now + ":open");
  } else if (active && state === "open" && action === "register" &&
      (exchanges.has(product) ? product !== "gate" : (cards.get(product) ?? banks.get(product))?.application)) {
    storage.setItem(key, start + ":done");
    return true;
  }
  return false;
}

export function sendProduct(element: Element, action: string) {
  const container = element.closest<HTMLElement>("[data-perk-product]");
  const product = container?.dataset.perkProduct;
  if (!product) return;
  const placement = container.tagName === "TR" ? "comparison" : container.tagName === "A" ? "guide" : "card";
  const path = location.pathname;
  const fixed = fixedProduct(path, product);
  if (fixed && action === "register" &&
      (!(element instanceof HTMLAnchorElement) || !applicationTarget(path, product, new URL(element.href)))) return;
  const name = (step: string) => fixed && step !== "contact" ? fixedName(path, fixed, step) : productName(product, step);
  sendDirectory(name(action), { product, placement });
  try {
    if (placement === "card" && brandStep(product, action, window.sessionStorage, Date.now())) {
      sendDirectory(name("seen_register"), { product, placement });
    }
  } catch { /* Disabled session storage only suppresses the optional funnel. */ }
}
