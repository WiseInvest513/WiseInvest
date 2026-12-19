import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const quotePath = "/api/market/stock-quotes?symbols=";
const reportPath = "/api/market/earnings-results";
const calendarPath = "/api/market/earnings-calendar";
const marketPath = "/api/crypto/market";
const derivativesPath = "/api/crypto/derivatives?symbol=";
const stamp = "2025-03-05T21:00:00Z";
const quote = symbol => ({
  symbol, price: 100, changePct: 0, session: "regular", currency: "USD", changeBasis: "previous_close",
  status: "cached", asOf: stamp, extra: "discard",
});
const company = symbol => ({
  symbol, status: "available", source: "Nasdaq", basis: "provider-paired", lastSuccessAt: stamp,
  reports: [
    { released: "2024-11-23", periodEnd: "Oct 2024", eps: 1.5, consensus: 1.5, surprisePct: 0 },
    { released: "2025-02-23", periodEnd: "Jan 2025", eps: 2, consensus: 1.6, surprisePct: 25, extra: "discard" },
    { released: "2024-08-23", periodEnd: "Jul 2024", eps: 1.3, consensus: 1.25, surprisePct: 4 },
    { released: "2024-05-23", periodEnd: "Apr 2024", eps: 1.25, consensus: 1, surprisePct: 25 },
  ],
});

function setup(feeds = {}) {
  const requests = [];
  const load = createTsLoader({ "./ticks": { async ticks(path) {
    requests.push(path);
    if (!Object.hasOwn(feeds, path)) throw new Error("private network error");
    return { status: "fresh", data: feeds[path] };
  } } });
  const { marketTools } = load("lib/mcp/markets.ts");
  return { requests, ...Object.fromEntries(marketTools.map(tool => [tool.name, tool.run])) };
}

test("get_company preserves four provider pairs, calendar confirmation, zero and a canonical article URL", async () => {
  const event = { symbol: "NVDA", eventType: "release", session: "after", confirmation: "estimated" };
  const calendar = (date, entry) => ({ date, status: "available", lastSuccessAt: stamp, events: [{ ...entry, date }] });
  const tools = setup({
    [quotePath + "NVDA"]: { quotes: { NVDA: quote("NVDA") } },
    [reportPath]: { companies: [company("NVDA")] },
    [calendarPath]: { coverage: [
      calendar("2099-01-05", event),
      calendar("2099-01-02", { ...event, eventType: "call", confirmation: "confirmed" }),
      calendar("2025-02-23", event),
    ] },
  });
  const result = await tools.get_company({ symbol: " nvda " });
  const { data } = result;
  assert.equal(data.name, "英伟达");
  assert.equal(data.quote.changePct, 0);
  assert.equal(data.quote.tradingDate, "2025-03-05");
  assert.deepEqual(data.earnings.reports.map(r => r.eps), [2, 1.5, 1.3, 1.25]);
  assert.equal(data.earnings.reports[0].surprisePct, 25);
  assert.equal(data.earnings.epsChangeQoQPct, 33.33);
  assert.equal(data.nextRelease.date, "2099-01-05");
  assert.equal(data.nextRelease.confirmation, "estimated");
  assert.match(data.researchUrl, /\/articles\/us-stocks\/nvidia-earnings-analysis$/);
  assert.doesNotMatch(JSON.stringify(result), /discard/);
});

test("compare_companies batches symbols and flags different fiscal months, delayed quotes and invalid EPS bases", async () => {
  const symbols = ["NVDA", "AMD", "AVGO"];
  const reports = symbols.map(company);
  reports[1].reports[1].periodEnd = "Dec 2024";
  reports[2].reports[0].eps = -1;
  const tools = setup({
    [quotePath + symbols]: { quotes: {
      NVDA: quote("NVDA"), AMD: { ...quote("AMD"), asOf: "2025-03-04T21:00:00Z", status: "stale" }, AVGO: quote("AVGO"),
    } },
    [reportPath]: { companies: reports },
  });
  const result = await tools.compare_companies({ symbols });
  assert.deepEqual(tools.requests, [quotePath + symbols, reportPath, calendarPath]);
  assert.equal(result.asOf, null);
  assert.equal(result.data.sameQuoteDate, false);
  assert.equal(result.data.sameFiscalMonth, false);
  assert.deepEqual(result.data.companies.map(c => c.earnings.epsChangeQoQPct), [33.33, null, null]);
  for (const c of result.data.companies) {
    assert.equal(c.peRatio, null);
    assert.equal(c.revenueGrowthYoYPct, null);
    assert.ok(c.riskWatch.length);
    assert.ok(c.researchUrl);
  }
  assert.match(result.warnings.join(" "), /行情待更新/);
  assert.doesNotMatch(JSON.stringify(result), /private network error/);
});

test("mismatched, future or undated data do not become usable prices, surprise or earnings dates", async () => {
  const bad = company("NVDA");
  bad.reports[0].eps = null;
  bad.reports[1].released = "2099-02-23";
  const tools = setup({
    [quotePath + "NVDA,AMD,AVGO"]: { quotes: {
      NVDA: quote("AMD"), AMD: { ...quote("AMD"), asOf: null }, AVGO: { ...quote("AVGO"), currency: "EUR" },
    } },
    [reportPath]: { companies: [bad, { ...company("AMD"), basis: "inconsistent" }] },
  });
  const { data } = await tools.compare_companies({ symbols: ["NVDA", "AMD", "AVGO"] });
  assert.ok(data.companies.every(c => c.quote === null && c.nextRelease === null));
  const [nvda, amd] = data.companies;
  assert.equal(nvda.earnings.reports[0].released, "2024-11-23");
  assert.equal(nvda.earnings.reports[0].surprisePct, null);
  assert.equal(amd.earnings.reports.length, 0);
  await assert.rejects(tools.get_company({ symbol: "UNKNOWN" }), /未查到/);
});

test("get_industry_chain covers all five industries locally, separating roles from disclosed relationships", async () => {
  const tools = setup();
  for (const industry of ["ai_chip", "memory", "robotics", "commercial_space", "nuclear_fuel"]) {
    const { data } = await tools.get_industry_chain({ industry });
    assert.ok(data.stages.length && data.stages.every(s => s.companies.length && s.bottleneck));
  }
  const { data } = await tools.get_industry_chain({ industry: "ai_chip", symbol: "amd" });
  assert.equal(data.focus.name, "超威半导体");
  assert.ok(data.stages.every(s => s.companies.some(c => c.symbol === "AMD")));
  assert.ok(data.relationships.length && data.relationships.every(r => r.date && r.url.startsWith("https://")));
  await assert.rejects(tools.get_industry_chain({ industry: "memory", symbol: "UNKNOWN" }), /未收录/);
  assert.deepEqual(tools.requests, []);
});

test("get_crypto_market isolates coins and venues, preserves separate OI currencies and converts rates once", async () => {
  const now = new Date().toISOString();
  const venue = (exchange, instrument, oi_currency) => ({
    exchange, instrument, status: "fresh", oi_currency, open_interest: 1000, oi_coin: 10,
    oi_as_of: now, funding_as_of: now, funding_at: "2099-01-05T00:00:00Z", funding_rate: -0.00005,
    interval_hours: 8, oi_stale: false, funding_stale: false,
  });
  const tools = setup({
    [marketPath]: {
      assets: [{ id: "ethereum", symbol: "ETH", price_usd: 50, as_of: now, change_24h_pct: 0 }],
      liquidation: { as_of: now, periods: { "24h": { rows: [
        { symbol: "BTC", long_usd: 10, short_usd: 11 }, { symbol: "ETH", long_usd: 0, short_usd: 5 },
      ] } } },
    },
    [derivativesPath + "ETH"]: { symbol: "ETH", contract_type: "USDT perpetual", rows: [
      venue("OKX", "ETH-USDT-SWAP", "USD"), venue("Bybit", "ETHUSDT", "USDT"),
    ] },
  });
  const { data } = await tools.get_crypto_market({ symbol: "ETH" });
  assert.equal(data.spot.change24hPct, 0);
  assert.equal(data.liquidation24h.totalUsd, 5);
  assert.equal(data.derivatives[0].funding.ratePct, -0.005);
  assert.deepEqual(data.derivatives.map(v => v.openInterest.currency), ["USD", "USDT"]);
  assert.deepEqual(data.derivatives.map(v => v.status), ["fresh", "fresh"]);
  const btc = await tools.get_crypto_market({ symbol: "BTC" });
  assert.equal(btc.data.spot, null);
  assert.equal(btc.data.liquidation24h.totalUsd, 21);
  assert.ok(btc.data.derivatives.every(v => v.status === "unavailable"));
  await assert.rejects(setup().get_crypto_market({ symbol: "BTC" }), /暂时没有/);
});

test("missing derivatives and stale crypto prices remain visible as such", async () => {
  const tools = setup({ [marketPath]: { assets: [{ id: "bitcoin", symbol: "BTC", as_of: stamp, price_usd: 1 }] } });
  const result = await tools.get_crypto_market({});
  assert.equal(result.data.spot.stale, true);
  assert.ok(result.data.derivatives.every(v => v.status === "unavailable"));
  assert.match(result.summary, /延迟/);
  assert.doesNotMatch(JSON.stringify(result), /private network error/);
});

test("unknown fields, invalid codes, duplicates, excess symbols and unsupported coins trigger no reads", async () => {
  const tools = setup();
  await assert.rejects(tools.get_company({ symbol: "NVDA", url: "http://localhost" }));
  await assert.rejects(tools.get_company({ symbol: "AMD&x" }));
  await assert.rejects(tools.compare_companies({ symbols: ["amd", "AMD"] }));
  await assert.rejects(tools.compare_companies({ symbols: ["A", "B", "C", "D", "E", "F"] }));
  await assert.rejects(tools.get_crypto_market({ symbol: "SOL" }));
  assert.deepEqual(tools.requests, []);
});
