// Anonymous SDK acceptance check. Start the local preview before running this script.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = new URL(process.argv.slice(2).find(arg => arg !== "--all") ?? "http://127.0.0.1:3002/api/mcp");
assert.ok(["127.0.0.1","localhost","[::1]"].includes(endpoint.hostname));
const client = new Client({name:"wise-reading-check",version:"1.0.0"});
async function lookup(args) {
  const reply = await client.callTool({ name: "search_wise", arguments: args });
  assert.ok(!reply.isError,reply.content[0].text);
  const result = reply.structuredContent;
  assert.deepEqual(JSON.parse(reply.content[0].text),result);
  assert.ok(result.sources.every(s=>s.url.startsWith("https://")));
  return result;
}

async function fullText(args) {
  const parts = new Map();
  let page = 0;
  let document;
  let cursor = args;
  while (cursor) {
    const {data} = await lookup(cursor);
    assert.equal(data.scope, "article");
    assert.equal(data.articleId, args.articleId);
    assert.equal(data.page, ++page);
    assert.equal(Boolean(data.nextPage), page < data.pageCount);
    document ??= data;
    assert.equal(data.revision, document.revision);
    if (data.introduction) parts.set(0, (parts.get(0) ?? "") + data.introduction);
    for (const part of data.passages) {
      const before = parts.get(part.section) ?? "";
      assert.equal(part.offset, before.length);
      parts.set(part.section, before + part.text);
    }
    cursor = data.nextPage;
  }
  assert.deepEqual([...parts.keys()], [...(document.hasIntroduction ? [0] : []), ...document.sections.map(s=>s.section)]);
  return { document, parts, page };
}

async function checkAll() {
  const { loadTsModule } = await import("../tests/helpers/load-ts-module.mjs");
  const { articleChapters } = loadTsModule("lib/mcp/reader.ts");
  const { publicArticles } = loadTsModule("lib/mcp/public-articles.ts");
  const ids = new Set();
  let cursor = { kind: "catalog" };
  let pages = 0, sections = 0, multi = 0;
  while (cursor) {
    const { data } = await lookup(cursor);
    for (const guide of data.guides) {
      assert.ok(!ids.has(guide.articleId));
      ids.add(guide.articleId);
      const { document, parts, page } = await fullText(guide.read);
      assert.match(guide.revision, /^[a-f0-9]{32}$/);
      assert.equal(document.revision, guide.revision);
      const original = articleChapters(guide.articleId).map(c => [c.section, c.text]);
      assert.deepEqual([...parts], original, guide.articleId);
      pages += page;
      sections += document.sections.length;
      if (page > 1) multi++;
    }
    cursor = data.nextPage;
  }
  assert.deepEqual(ids, new Set(publicArticles().keys()));
  console.log("逐页核对正文通过", { articles:ids.size, pages, sections, multi });
}

try {
  await client.connect(new StreamableHTTPClientTransport(endpoint));
  const tools=(await client.listTools()).tools;
  assert.equal(tools.length,14);
  assert.match(client.getInstructions(),/search_wise/);
  const entry = tools.find(t=>t.name==="search_wise");
  assert.ok(entry.inputSchema.properties.articleId && entry.inputSchema.properties.section && entry.inputSchema.properties.page);
  assert.ok(entry.annotations.readOnlyHint);
  const query="2026 年还有什么方式可以进行资金出入金？这整套体系，以及资金出入金 C2C 安不安全？";
  const result=await lookup({query});
  console.log(query, result.summary, result.data.clarify, ...result.warnings);
  assert.match(result.summary,/银行转账/);
  assert.match(result.summary,/截图/);
  assert.ok(result.sources.some(s=>s.url.includes("csrc.gov.cn")));
  for(const g of result.data.guides.slice(0,3)){
    const { document, parts }=await fullText(g.read);
    assert.equal(document.articleId,g.articleId);
    assert.equal(document.sections.length,7);
    assert.ok(parts.get(7));
    console.log("全文",document.title,document.sections.length,"节",document.url);
  }
  const late = await lookup({query:"银行明细里却只有上一次的同额入账"});
  const fourth = await lookup(late.data.guides[0].readSection);
  assert.equal(fourth.data.passages[0].section,4);
  assert.match(fourth.data.passages[0].text,/同额入账/);
  const fifth = await lookup({articleId:fourth.data.articleId,section:5});
  assert.match(fifth.data.passages[0].text,/194 USD/);
  const map=await lookup(result.data.moreFunding);
  console.log("资金地图",map.data.funding.map(p=>p.title).join("、"));
  assert.ok(map.data.funding.some(r=>r.legs?.some(leg=>leg.kind==="blocked")));
  const broker=map.data.funding.find(r=>r.id==="broker");
  const {articleId}=broker.legs.find(leg=>leg.url.includes("leg=wise-ibkr"));
  const {data: deposit}=await lookup({articleId});
  assert.match(deposit.title,/入金/);
  const next = deposit.related.find(r=>r.articleId==="us-stock-money-status");
  assert.ok((await lookup({articleId:next.articleId})).data.passages.length);
  for (const query of ["2026 年还有什么方式可以进行资金出入金？","C2C 安不安全？","银行入金","卖币提现","香港银行卡开户","开户后怎么入金？","币安注册","OKX 注册"]) {
    const {data}=await lookup({query});
    assert.ok(data.guides.length,query);
    const doc=await lookup(data.guides[0].read);
    assert.ok(doc.data.passages.length || doc.data.introduction,query);
    console.log(query,doc.data.title);
    if(query==="C2C 安不安全？"){
      assert.equal(data.funding.length,0);
      const risk=await lookup({ articleId:doc.data.articleId,query:"银行风控和司法冻结" });
      assert.match(risk.data.passages[0].text,/有权机关/);
      const related=risk.data.related.find(r=>r.articleId==="crypto-c2c-funding");
      const order=await lookup({articleId:related.articleId});
      assert.ok(order.data.references.some(s=>s.url.startsWith("https://www.binance.com/")));
    }
  }
  console.log("匿名连续检索、地图与原文读取通过");
  if (process.argv.includes("--all")) await checkAll();
} finally {
  await client.close();
}
