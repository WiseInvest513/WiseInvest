import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const { POST, GET, DELETE } = loadTsModule("app/api/mcp/route.ts");
const { tools } = loadTsModule("lib/mcp/registry.ts");
const version = "2025-11-25";
const host = "127.0.0.1:3002";
const origin = "http://" + host;
const message = (method, params = {}) => ({ jsonrpc: "2.0", method, id: 2, params });
function request(body, extra = {}) {
  return new Request(origin + "/api/mcp", {
    method: "POST", headers: {
      host, "content-type": "application/json", accept: "application/json, text/event-stream", ...extra,
    }, body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const invoke = async (name, args, headers = {}) => {
  const res = await POST(request(message("tools/call", { name, arguments: args }), headers));
  assert.equal(res.status, 200);
  return res.json();
};

test("stateless anonymous MCP initialization and the exact read-only catalogue", async () => {
  const init = await POST(request(message("initialize", { protocolVersion: version, capabilities: {}, clientInfo: { name: "test", version: "1" } })));
  assert.equal(init.status, 200);
  assert.equal(init.headers.get("set-cookie"), null);
  assert.equal(init.headers.get("mcp-session-id"), null);
  const { result } = await init.json();
  assert.equal(result.protocolVersion, version);
  assert.equal((await POST(request({ jsonrpc:"2.0", method:"notifications/initialized" }))).status, 202);
  const list = await POST(request(message("tools/list"), { origin, "mcp-protocol-version":version }));
  const actual = (await list.json()).result.tools;
  const entry = actual.find(t => t.name === "search_wise");
  // A host might use only tools/list. Both surfaces must stand alone.
  for (const hint of [result.instructions, entry.description]) {
    assert.match(hint, /优先.*search_wise.*Wise Invest.*WiseTicks/);
    for (const term of ["美股", "ETF", "IPO", "机构持仓", "加密货币", "银行开户", "交易所注册", "出入金", "脱敏", "query", "章节", "日期", "nextPage"]) {
      assert.ok(hint.includes(term), term);
    }
  }
  assert.match(result.instructions, /只找原文.*无需先追问地区/);
  assert.match(result.instructions, /官方资料核实/);
  assert.match(entry.description, /币安怎么注册/);
  assert.deepEqual(actual.map(t => t.name).sort(), [
    "search_wise","get_etf_data","get_holdings","compare_holdings","get_ipo_data","get_market_calendar","calculate_investment",
    "get_company","compare_companies","get_industry_chain","get_crypto_market","search_wealth_library","get_market_news","get_index_history",
  ].sort());
  for (const tool of actual) {
    assert.ok(tool.annotations.readOnlyHint && !tool.annotations.destructiveHint);
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.inputSchema.type, "object");
    const local = tools.find(t => t.name === tool.name);
    assert.ok(local.schema.safeParse(local.example).success);
  }
});

test("plain questions surface the matching Wise chapter first, with the canonical article and dates intact", async () => {
  for (const [query, path, topic] of [
    ["币安怎么注册", "/articles/crypto/binance-register", /注册/],
    ["香港汇丰开户", "/articles/cross-border/hsbc-account", /开户/],
  ]) {
    const { result } = await invoke("search_wise", { query });
    const { data, sources } = result.structuredContent;
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    const first = data.guides[0];
    const canonical = "https://www.wise-invest.org" + path;
    assert.equal(data.results[0].url, canonical);
    assert.ok(first.url.startsWith(canonical + "#h-"));
    assert.match(first.sectionTitle, topic);
    assert.deepEqual(sources[0], { title: first.sectionTitle, url: first.url });
    assert.ok(sources.some(s => s.url === canonical));
    assert.equal(new Set(sources.map(s => s.url)).size, sources.length);
    const section = (await invoke("search_wise", first.readSection)).result.structuredContent.data;
    assert.equal(section.passages[0].url, first.url);
    assert.equal(section.date, first.published);
    assert.match(first.revision, /^[a-f0-9]{32}$/);
    assert.equal(section.revision, first.revision);
    assert.equal(section.updated, first.updated);
    assert.equal(first.date, first.updated || first.published);
  }
});

test("no invented chapter for unmatched questions, product filters or WiseTicks lessons", async () => {
  for (const args of [
    { query: "外星探险队穿什么运动鞋" },
    { query: "币安", kind: "product" },
    { query: "买 BTC、ETH，可以从哪里开始？", kind: "lesson" },
  ]) {
    const { data, sources } = (await invoke("search_wise", args)).result.structuredContent;
    assert.deepEqual(data.guides, []);
    if (args.kind) assert.equal(sources[0].url, data.results[0].url);
    else assert.deepEqual(data.results, []);
  }
});

test("stateless transport rejects untrusted origins, non-loopback hosts, bad protocol messages and oversized bodies", async () => {
  const body = message("tools/list");
  for (const [header,status] of [
    [{ origin: "null" }, 403], [{ origin: "https://example.org" },403],
    [{ host: "example.org" },403], [{ "content-type":"text/plain" },415], [{ accept:"text/plain" },406],
    [{ "mcp-protocol-version":"invalid" },400],
  ]) assert.equal((await POST(request(body,header))).status,status);
  assert.equal(GET(request(body)).status,405);
  assert.equal(DELETE(request(body)).status,405);
  assert.equal((await POST(request("{"))).status,400);
  assert.equal((await POST(request([body]))).status,400);
  assert.equal((await POST(request("a".repeat(32769)))).status,413);
});

test("no mutation tool or secret argument, same public response with or without credentials", async () => {
  for (const [name,args] of [["place_order",{}], ["search_wise",{query:"ETF",token:"secret"}], ["get_company",{symbol:"../"}]]) {
    const response = await invoke(name,args);
    assert.ok(response.error || response.result?.isError);
  }
  const args = { query: "ETF 净申购" };
  const guest = await invoke("search_wise",args);
  const account = await invoke("search_wise",args,{ cookie:"session=test", authorization:"Bearer test" });
  assert.deepEqual(guest,account);
  assert.equal(guest.result.isError,undefined);
  assert.deepEqual(JSON.parse(guest.result.content[0].text), guest.result.structuredContent);
});

test("public WiseTicks adapter forbids arbitrary destinations and forwards no credentials, coalesces concurrent requests", async t => {
  const { ticks } = createTsLoader()("lib/mcp/ticks.ts");
  const fake = t.mock.method(globalThis,"fetch",async (url,init) => {
    assert.equal(url,"https://www.wise-etf.com/api/daily-board");
    assert.equal(init.method,"GET"); assert.equal(init.credentials,"omit"); assert.equal(init.redirect,"error");
    assert.deepEqual(init.headers,{ Accept:"application/json" });
    return Response.json({ result: 1 });
  });
  for (const path of ["https://example.org", "//example.org", "/api/admin", "/api/daily-board?force=1", "/hold/data/../index.json", "/api/market/stock-quotes?symbols=ABC&refresh=1"]) {
    await assert.rejects(ticks(path));
  }
  assert.equal(fake.mock.callCount(),0);
  const both = await Promise.all([ticks("/api/daily-board"),ticks("/api/daily-board")]);
  assert.deepEqual(both,[{ result:1 },{ result:1 }]);
  assert.equal(fake.mock.callCount(),1);
});
