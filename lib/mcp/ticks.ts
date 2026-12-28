import { TICKS, ToolError } from "./core";

// The public service is never a proxy for arbitrary URLs or authenticated requests.
const paths = [
  /^\/hold\/data\/[a-z0-9-]+\.json$/,
  /^\/ipo-data\/(?:us|hk|cn|identity|enrichment)\.json$/,
  /^\/api\/daily-board$/,
  /^\/api\/news$/,
  /^\/api\/index-history\/(?:NDX|SPX|DJI)$/,
  /^\/api\/crypto\/news\?channel=(?:main|all|cz|elon|earn|binance|korea|pricechange|major|oi)&limit=20(?:&coin=(?:BTC|ETH))?(?:&query=(?:[A-Za-z0-9.+_-]|%[0-9A-F]{2}){1,288})?$/,
  /^\/api\/(?:premium_history|subscription_history)\/\d{6}$/,
  /^\/api\/market\/(?:earnings-results|earnings-calendar|macro)$/,
  /^\/api\/market\/stock-quotes\?symbols=[A-Z][A-Z.\-]{0,9}(?:(?:,|%2C)[A-Z][A-Z.\-]{0,9}){0,4}$/,
  /^\/api\/crypto\/(?:market|derivatives\?symbol=(?:BTC|ETH))$/,
  /^\/api\/crypto\/analysis\?symbol=(?:BTC|ETH)&interval=15m$/,
];

const cache = new Map<string, { expires: number; value: Promise<unknown> }>();
const MAX_BYTES = 8 * 1024 * 1024;

async function readSnapshot(path: string) {
  const signal = AbortSignal.timeout(12000);
  const read = () => fetch(TICKS + path, {
    method: "GET", headers: { Accept: "application/json" }, credentials: "omit",
    redirect: "error", cache: "no-store", signal,
  });
  let response = await read();
  // Ticks shares the spot feed refresh slot with other requests. Honor one
  // short retry within the same timeout, never retry a long provider cooldown.
  if (path === "/api/crypto/market" && response.status === 503) {
    const wait = response.headers.get("Retry-After");
    if (wait && /^[123]$/.test(wait)) {
      await response.body?.cancel();
      await new Promise(resolve => setTimeout(resolve, Number(wait) * 1000));
      signal.throwIfAborted();
      response = await read();
    }
  }
  if (!response.ok || !response.body) throw new Error("Snapshot unavailable");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("Snapshot too large");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function ticks<T = any>(path: string): Promise<T> {
  if (path.length > 360 || !paths.some(re => re.test(path))) throw new ToolError("仅支持指定的 WiseTicks 公开数据。");
  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  cache.delete(path);
  if (cache.size >= 48) cache.delete(cache.keys().next().value!);
  // Ticks already manages the quote refresh interval. Share a pending GET
  // across BTC and ETH, but always recheck Ticks on the next question.
  const quote = path === "/api/crypto/market" || path.startsWith("/api/crypto/derivatives?")
    || path.startsWith("/api/crypto/analysis?");
  const expire = () => {
    if (cache.get(path)?.value === value) cache.delete(path);
  };
  const value = readSnapshot(path).then(result => {
    if (quote) expire();
    return result;
  }, () => {
    expire();
    throw new ToolError("暂时无法读取 WiseTicks 的公开数据，请稍后重试或到原站核对。");
  });
  cache.set(path, { expires: Date.now() + (path.startsWith("/api/") ? 60000 : 600000), value });
  return value;
}
