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
  assert.equal((await init.json()).result.protocolVersion, version);
  assert.equal((await POST(request({ jsonrpc:"2.0", method:"notifications/initialized" }))).status, 202);
  const list = await POST(request(message("tools/list"), { origin, "mcp-protocol-version":version }));
  const actual = (await list.json()).result.tools;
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
