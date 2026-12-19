// Run manually against the local Next preview. No browser session or API key.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { loadTsModule } from "../tests/helpers/load-ts-module.mjs";

const endpoint = new URL(process.argv[2] ?? "http://127.0.0.1:3002/api/mcp");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname));
const client = new Client({ name: "wise-local-check", version: "1" });
const examples = loadTsModule("lib/mcp/registry.ts").tools;
try {
  await client.connect(new StreamableHTTPClientTransport(endpoint));
  await client.ping();
  const { tools } = await client.listTools();
  assert.equal(tools.length, 14);
  assert.deepEqual(tools.map(t => t.name).sort(), examples.map(t => t.name).sort());
  for (const t of tools) {
    assert.equal(t.annotations?.readOnlyHint, true);
    assert.equal(t.annotations?.destructiveHint, false);
    assert.equal(t.inputSchema.type, "object");
  }
  const results = await Promise.allSettled(examples.map(async ({ name, example }) => {
    const reply = await client.callTool({ name, arguments: example });
    assert.ok(!reply.isError, name + " " + reply.content[0]?.text);
    const data = reply.structuredContent;
    assert.equal(typeof data.summary, "string");
    assert.deepEqual(JSON.parse(reply.content[0].text), data);
    assert.ok(data.sources.length && data.sources.every(s => s.url.startsWith("https://")));
    console.log(name, data.summary.replaceAll("\n", " ").slice(0, 100), data.warnings?.length ?? 0, "条提示");
  }));
  const failures = results.filter(r => r.status === "rejected");
  for (const f of failures) console.error(f.reason);
  assert.equal(failures.length, 0);
  console.log("通过 14 个匿名只读示例");
} finally {
  await client.close();
}
