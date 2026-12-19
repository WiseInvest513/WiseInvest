import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

function snapshot() {
  const complete = {
    peak: "2001-01-02", peak_close: 120, trough: "2001-01-03", trough_close: 90,
    drawdown_pct: -25, recovery: "2001-01-22", days: 20,
  };
  const open = {
    peak: "2024-12-10", peak_close: 200, trough: "2024-12-16", trough_close: 120,
    drawdown_pct: -40, recovery: null, days: 21,
  };
  return {
    status: "available",
    data: {
      key: "NDX", symbol: "^NDX", start: "1984-12-31", as_of: "2024-12-31", currency: "USD",
      basis: "daily_close_price_index", observations: 10011, chart: ["HIDDEN"],
      sources: [
        { name: "HIDDEN", url: "https://finance.yahoo.com/quote/%5ENDX/history/", download_url: "HIDDEN" },
        { url: "https://example.com/redirect/HIDDEN" },
      ],
      metrics: {
        cumulative_pct: 300, cagr_pct: 3.52649, max_growth: { pct: 500, start: "1991-06-03", end: "2024-12-10" },
        max_drawdown: open, longest_recovery: complete, ongoing: open, episodes: [open, complete],
      },
    },
  };
}

function reader(ticks) {
  return createTsLoader({ "./ticks": { ticks } })("lib/mcp/indices.ts").indexTool;
}

test("最大回撤的恢复天数和最长等待时间同时列明，联查保留时间范围", async () => {
  const record = snapshot();
  const m = record.data.metrics;
  m.max_drawdown = { ...m.longest_recovery, trough_close: 60, drawdown_pct: -50, recovery:"2001-01-12", days:10 };
  const { search } = createTsLoader({ "./ticks": { ticks: async () => record } })("lib/mcp/research.ts");
  const result = await search.run({query:"纳斯达克 100 历史上最大回撤是多少，多久能恢复？"});
  assert.match(result.summary, /最大回撤 -50%.*距前高 10 个日历日/);
  assert.match(result.summary, /最长已完成回本用时 20 个日历日/);
  assert.match(result.warnings.join(" "), /近 40 年/);
  assert.match(result.data.results[0].url, /index=NDX/);
});

test("index data keeps open and completed episodes separate and only cites known sources", async () => {
  const tool = reader(async path => {
    assert.equal(path, "/api/index-history/NDX");
    return snapshot();
  });
  const result = await tool.run(tool.example);
  const { data } = result;
  assert.equal(result.asOf, "2024-12-31");
  assert.equal(data.cagrPct, 3.5265);
  assert.equal(data.maxDrawdown.drawdownPct, -40);
  assert.equal(data.ongoing.recovery, null);
  assert.equal(data.longestRecovery.days, 20);
  assert.equal(data.longestRecovery.recovery, "2001-01-22");
  assert.equal(data.stale, true);
  assert.equal(data.episodes.length, 2);
  assert.match(result.summary, /不含股息/);
  assert.match(result.summary, /尚未恢复/);
  assert.deepEqual(result.sources.map(s => s.url), [
    "https://www.wise-etf.com/etf/encyclopedia?index=NDX#history",
    "https://finance.yahoo.com/quote/%5ENDX/history/",
  ]);
  assert.doesNotMatch(JSON.stringify(result), /HIDDEN/);
});

test("the only allowed index keys are the three price indices, never ETF tickers or URLs", async () => {
  const paths = [];
  const tool = reader(async path => {
    paths.push(path);
    const result = snapshot();
    const name = path.split("/").at(-1);
    result.data.key = name;
    result.data.symbol = name === "SPX" ? "^GSPC" : "^" + name;
    result.status = "stale";
    return result;
  });
  for (const symbol of ["QQQ", "VOO", "NDX?abc", "../DJI", "https://example.com", null]) {
    await assert.rejects(tool.run({ symbol }));
  }
  for (const symbol of ["NDX", "SPX", "DJI"]) {
    const { data } = await tool.run({ symbol });
    assert.equal(data.symbol, symbol);
    assert.equal(data.stale, true);
  }
  assert.deepEqual(paths, ["/api/index-history/NDX", "/api/index-history/SPX", "/api/index-history/DJI"]);
});

test("wrong symbol, basis, coverage, chronology and arithmetic cannot appear as valid history", async () => {
  for (const corrupt of [
    d => d.key = "SPX", d => d.symbol = "^DJI", d => d.basis = "total_return", d => d.currency = "EUR",
    d => d.start = "2004-12-31", d => d.observations = 499, d => d.metrics.cagr_pct = null,
    d => d.metrics.longest_recovery.recovery = null, d => d.metrics.max_drawdown.trough = "2021-03-33",
    d => d.metrics.ongoing.days = 9999, d => d.metrics.ongoing.drawdown_pct = -10,
  ]) {
    const tool = reader(async () => {
      const result = snapshot();
      corrupt(result.data);
      return result;
    });
    await assert.rejects(tool.run({ symbol: "NDX" }), /历史快照缺失或口径不符/);
  }
});
