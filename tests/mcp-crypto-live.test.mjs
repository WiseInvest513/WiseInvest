import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const now = Date.parse("2026-12-19T07:38:02.000Z");
const iso = (seconds = 0) => new Date(now + seconds * 1000).toISOString();
const market = "/api/crypto/market";
const btcChart = "/api/crypto/analysis?symbol=BTC&interval=15m";
const price = { id: "bitcoin", symbol: "BTC", as_of: iso(-1), price_usd: 100, change_24h_pct: 1.2 };
const candle = {
  state: "forming", symbol: "BTCUSDT", interval: "15m", quoteCurrency: "USDT",
  openedAt: "2026-12-19T07:30:00.000Z", closedAt: "2026-12-19T07:44:59.999Z",
  low: 100, high: 110, close: 102,
};
const source = { status: "fresh", checked_at: iso(-1), data: { assets: [price] } };
const chart = {
  status: "fresh", checked_at: iso(-20),
  data: { source: "Binance Spot", quote_currency: "USDT", candles: [candle] },
};
function setup(t, feeds) {
  t.mock.method(Date, "now", () => now);
  const paths = [];
  const load = createTsLoader({ "./ticks": { async ticks(path) {
    paths.push(path);
    if (!Object.hasOwn(feeds, path)) throw new Error("INTERNAL_ERROR");
    return feeds[path];
  } } });
  return { paths, get: load("lib/mcp/market-crypto.ts").cryptoMarket.run };
}

test("a delayed liquidation or missing venue never ages a current USD quote", async t => {
  const liquidation = {
    as_of: iso(-1900), periods: { "24h": { rows: [{ symbol: "BTC", long_usd: 3, short_usd: 4 }] } },
  };
  const okx = {
    exchange: "OKX", instrument: "BTC-USDT-SWAP", status: "fresh",
    funding_rate: 0.0004, funding_at: iso(1800), funding_as_of: iso(-42), funding_stale: false,
    oi_as_of: iso(-5), oi_stale: false, open_interest: 9021, oi_currency: "USD",
  };
  const { paths, get } = setup(t, {
    [market]: { ...source, data: { ...source.data, liquidation } },
    "/api/crypto/derivatives?symbol=BTC": {
      status: "stale", checked_at: iso(-3),
      data: { symbol: "BTC", contract_type: "USDT perpetual", rows: [okx, { exchange: "Bybit", status: "unavailable" }] },
    },
  });
  const { data, summary, asOf } = await get({});
  assert.equal(paths.length, 2);
  assert.equal(data.spot.stale, false);
  assert.equal(data.usdtReference, null);
  assert.equal(asOf, price.as_of);
  assert.deepEqual(data.checkedAt, { market: iso(-1), derivatives: iso(-3) });
  assert.equal(data.liquidation24h.stale, true);
  assert.deepEqual(data.derivatives.map(v => v.status), ["fresh", "unavailable"]);
  assert.doesNotMatch(summary.split("\n")[0], /延迟/);
  assert.match(summary, /15:38:01/);
  assert.match(summary, /清算.*延迟.*15:06:22/);
  assert.match(summary, /OKX.*15:37:20.*15:37:57/);
});

test("only a stale or failed USD feed triggers the separately labelled spot chart", async t => {
  const feeds = {
    [market]: { ...source, data: { assets: [{ ...price, as_of: iso(-301) }] } },
    [btcChart]: chart,
  };
  const { get, paths } = setup(t, feeds);
  const { data, summary, asOf } = await get({ symbol: "BTC" });
  assert.deepEqual(paths, [market, "/api/crypto/derivatives?symbol=BTC", btcChart]);
  assert.equal(data.spot.priceUsd, 100);
  assert.equal(data.spot.stale, true);
  assert.equal(data.spot.change24hPct, 1.2);
  assert.equal(asOf, iso(-301));
  assert.equal(data.usdtReference.priceUsdt, 102);
  assert.equal(data.usdtReference.checkedAt, chart.checked_at);
  assert.equal(data.usdtReference.state, "forming");
  assert.match(summary, /美元（延迟）/);
  assert.match(summary, /USDT 参考价 102/);
  assert.doesNotMatch(summary, /102 美元/);
  feeds[market] = { ...source, status: "stale" };
  assert.equal((await get({})).data.usdtReference.priceUsdt, 102);
  delete feeds[market];
  const backup = await get({});
  assert.equal(backup.data.spot, null);
  assert.equal(backup.asOf, null);
  assert.equal(backup.data.usdtReference.priceUsdt, 102);
  assert.doesNotMatch(JSON.stringify(backup), /INTERNAL_ERROR/);
});

test("ignore late, closed, inconsistent or wrong-pair K lines", async t => {
  const feeds = { [market]: { ...source, status: "stale" } };
  const { get } = setup(t, feeds);
  for (const fixture of [
    { ...chart, status: "stale" }, { ...chart, checked_at: iso(-121) },
    { ...chart, checked_at: iso(1) }, { ...chart, checked_at: undefined },
    ...[{ state: "closed" }, { close: -1 }, { close: 200 }, { symbol: "ETHUSDT" }, { quoteCurrency: "USD" },
      { interval: "4h" }, { openedAt: "2026-12-19T07:15:00.000Z", closedAt: "2026-12-19T07:29:59.999Z" }]
      .map(fields => ({ ...chart, data: { ...chart.data, candles: [{ ...candle, ...fields }] } })),
  ]) {
    feeds[btcChart] = fixture;
    const result = await get({});
    assert.equal(result.data.usdtReference, null);
    assert.equal(result.data.spot.stale, true);
  }
});

test("ETH without a USD feed checks its own spot pair only", async t => {
  const path = "/api/crypto/analysis?symbol=ETH&interval=15m";
  const { get, paths } = setup(t, {
    [path]: { ...chart, data: { ...chart.data, candles: [{ ...candle, symbol: "ETHUSDT" }] } },
  });
  const result = await get({ symbol: "ETH" });
  assert.deepEqual(paths, [market, "/api/crypto/derivatives?symbol=ETH", path]);
  assert.equal(result.data.usdtReference.symbol, "ETHUSDT");
  assert.equal(result.data.spot, null);
});

test("independent questions check the Ticks quote again, concurrent calls share only a pending read", async t => {
  const { ticks } = createTsLoader()("lib/mcp/ticks.ts");
  const get = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(new URL(url).origin,"https://www.wise-etf.com");
    assert.equal(init.cache,"no-store");
    assert.equal(init.credentials,"omit");
    return Response.json({ generation:get.mock.callCount() });
  });
  for (const path of [market, "/api/crypto/derivatives?symbol=BTC", btcChart]) {
    const count = get.mock.callCount();
    const [a,b] = await Promise.all([ticks(path), ticks(path)]);
    assert.deepEqual(a,b);
    assert.equal(get.mock.callCount(),count+1);
    const second = await ticks(path);
    assert.equal(get.mock.callCount(),count+2);
    assert.notDeepEqual(a,second);
  }
  for (const path of [btcChart+"&force=1",btcChart.replace("BTC","SOL"),btcChart.replace("15m","1h")]) {
    await assert.rejects(ticks(path),/仅支持/);
  }
  assert.equal(get.mock.callCount(),6);
  get.mock.mockImplementationOnce(async () => { throw Error("PRIVATE"); });
  await assert.rejects(ticks(market), /暂时无法读取/);
  await ticks(market);
  assert.equal(get.mock.callCount(),8);
});

test("a busy spot feed retries once for a short Retry-After, sharing the original request deadline", async t => {
  const { ticks } = createTsLoader()("lib/mcp/ticks.ts");
  const busy = seconds => new Response(null, {status:503, headers:{"Retry-After":String(seconds)}});
  const get = t.mock.method(globalThis, "fetch", async () => Response.json(source));
  get.mock.mockImplementationOnce(async () => busy(1));
  const [a, b] = await Promise.all([ticks(market),ticks(market)]);
  assert.deepEqual(a,source);
  assert.deepEqual(b,source);
  assert.equal(get.mock.callCount(),2);
  assert.equal(get.mock.calls[0].arguments[1].signal, get.mock.calls[1].arguments[1].signal);
  get.mock.mockImplementation(async () => busy(60));
  await assert.rejects(ticks(market), /暂时无法读取/);
  assert.equal(get.mock.callCount(),3);
  get.mock.mockImplementation(async () => busy(1));
  await assert.rejects(ticks(market), /暂时无法读取/);
  assert.equal(get.mock.callCount(),5);
});

test("plain BTC and ETH price checks require no headline or alert reads", async () => {
  const paths=[];
  const load = createTsLoader({"./ticks":{async ticks(path){
    paths.push(path);
    if (path===market) return {status:"fresh",data:{assets:[
      {...price,as_of:new Date().toISOString()},
      {...price,id:"ethereum",symbol:"ETH",as_of:new Date().toISOString(),price_usd:40},
    ]}};
    throw new Error("other");
  }}});
  const {search}=load("lib/mcp/research.ts");
  for(const [query,symbols] of [
    ["BTC 现在多少钱？", ["BTC"]],
    ["以太坊的24小时涨跌和永续资金费率", ["ETH"]],
    ["比特币和 ETH 最新行情", ["BTC","ETH"]],
  ]) {
    const {data,warnings}=await search.run({query});
    assert.deepEqual(data.evidence.map(e=>e.request.name),symbols.map(()=>"get_crypto_market"));
    assert.deepEqual(data.evidence.map(e=>e.data.symbol),symbols);
    assert.doesNotMatch(warnings.join(" "), /快讯/);
  }
  assert.ok(paths.every(p => p===market || p.startsWith("/api/crypto/derivatives?")));
});
