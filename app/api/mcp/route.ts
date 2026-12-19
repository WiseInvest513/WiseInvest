import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { z } from "zod";
import { tools } from "@/lib/mcp/registry";
import { ToolError } from "@/lib/mcp/core";
import { serverInstructions } from "@/lib/mcp/guidance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const maxBody = 32768;
const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
function fail(status: number, code: number, message: string) {
  return Response.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers });
}

function allowed(request: Request) {
  const host = request.headers.get("host")?.toLowerCase() ?? "";
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host);
  if (!local && host !== "www.wise-invest.org" && host !== "wise-invest.org") return false;
  const origin = request.headers.get("origin");
  return origin === null || origin === "https://" + host || (local && origin === "http://" + host);
}

function createServer() {
  const server = new McpServer({ name: "wise-invest", title: "Wise Invest", version: "1.4.0" }, {
    instructions: serverInstructions,
  });
  for (const tool of tools) {
    server.registerTool(tool.name, {
      title: tool.title, description: tool.description,
      inputSchema: tool.schema as z.AnyZodObject,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: tool.name !== "calculate_investment" },
    }, async input => {
      try {
        const result = await tool.run(input);
        // Older clients only consume content. Both representations describe the same snapshot.
        return { content: [{ type: "text" as const, text: JSON.stringify(result) }], structuredContent: { ...result } };
      } catch (error) {
        const text = error instanceof ToolError ? error.message : "工具暂时不可用，请稍后再试。";
        return { isError: true, content: [{ type: "text" as const, text }] };
      }
    });
  }
  return server;
}

// One bounded request per call. A stateless transport needs no token, cookies or SSE session.
export async function POST(request: Request) {
  if (!allowed(request)) return fail(403, -32000, "不允许的请求来源。");
  if (!request.body || Number(request.headers.get("content-length")) > maxBody) return fail(413, -32000, "请求为空或过大。");
  const reader = request.body.getReader();
  const body: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBody) {
      await reader.cancel();
      return fail(413, -32000, "请求过大。");
    }
    body.push(value);
  }
  let message;
  try { message = JSON.parse(Buffer.concat(body).toString("utf8")); }
  catch { return fail(400, -32700, "JSON 格式错误。"); }
  if (!message || Array.isArray(message) || typeof message !== "object") return fail(400, -32600, "每次仅接受一条 JSON-RPC 消息。");

  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, { parsedBody: message });
    for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
    return response;
  } finally {
    await server.close();
  }
}

export function GET(request: Request) {
  if (!allowed(request)) return fail(403, -32000, "不允许的请求来源。");
  return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
}
export const DELETE = GET;
