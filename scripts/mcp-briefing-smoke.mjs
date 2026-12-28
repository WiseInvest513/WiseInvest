// Run against a local server. Do not assume that a particular week contains events.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = new URL(process.argv[2] ?? "http://127.0.0.1:3002/api/mcp");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
const client = new Client({name:"wise-briefing-check", version:"1.0.0"});
await client.connect(new StreamableHTTPClientTransport(url));
try {
  for (const label of ["今天", "本周", "下周"]) {
    const query = label+"有没有什么大事件，需要注意什么？";
    const response = await client.callTool({name:"search_wise", arguments:{query}});
    assert.ok(!response.isError, response.content[0].text.slice(0,300));
    const result = response.structuredContent;
    assert.deepEqual(result, JSON.parse(response.content[0].text));
    const {brief, stories, evidence} = result.data;
    assert.equal(brief.label,label);
    if (brief.leadTitle) {
      assert.ok(brief.overview.includes("30 秒看懂") && result.summary.includes(brief.overview));
      assert.ok(result.summary.includes("★"));
      assert.ok(result.data.followUps.length>0 && result.data.followUps.every(q=>result.summary.includes(q)));
      for (const [key,text] of [...(brief.scenarios??[]),...(brief.assets??[])]) {
        assert.ok(result.summary.includes(key) && result.summary.includes(text));
      }
    }
    assert.equal(brief.timeZone,"Asia/Shanghai");
    assert.equal(Date.parse(brief.to)-Date.parse(brief.from), label==="今天" ? 0 : 6*86400000);
    if (label!=="今天") assert.equal(new Date(brief.from).getUTCDay(),1);
    assert.equal(evidence[0].request.name,"get_market_calendar");
    assert.ok(result.summary.includes(brief.original.url));
    assert.ok(brief.original.url.startsWith("https://www.wise-invest.org/"));
    for (const link of result.summary.matchAll(/\]\((https:[^)]+)\)/g)) {
      assert.ok(result.sources.some(s=>s.url===link[1]),link[1]);
    }
    assert.ok(brief.focus.every(e=>e.why));
    assert.doesNotMatch(result.summary,/ageHours|RSS|暂缺可核实的近期快讯|此前手记/);
    assert.ok(brief.focus.every(e=>e.date>=brief.from && e.date<=brief.to && e.watch && e.url));
    assert.ok(result.sources.every(s=>s.url.startsWith("https://")));
    assert.equal(result.summary.includes("相关快讯（"), Boolean(evidence[1]?.data.items.length));
    for (const story of stories) {
      const res = await client.callTool({name:"search_wise",arguments:story.read});
      assert.ok(res.structuredContent.data.entries.some(e=>e.recordedAt===story.asOf));
    }
    console.log("### "+query+"\n\n"+result.summary+"\n");
  }
  const catalog=await client.callTool({name:"search_wise",arguments:{kind:"event"}});
  assert.ok(catalog.structuredContent.data.events.length>=30);
  for(const query of ["CPI 是什么？","下次非农什么时候公布？","2026-12-15 PPI公布后市场反应和收盘复盘"]){
    const res=await client.callTool({name:"search_wise",arguments:{query}});
    assert.ok(!res.isError,res.content[0].text.slice(0,200));
    const {summary,data,sources}=res.structuredContent;
    assert.ok(data.lesson.meaning && data.lesson.watch && data.lesson.impact);
    for(const link of summary.matchAll(/\]\((https:[^)]+)\)/g)) assert.ok(sources.some(s=>s.url===link[1]));
    if(data.id==="cpi") assert.ok(data.lesson.example && summary.includes(data.lesson.example));
    if(data.id==="jobs" || data.id==="ppi") assert.ok(data.overview && summary.startsWith(data.overview));
    if(data.id==="ppi") assert.deepEqual(data.events[0].track.timeline.map(e=>e.stage),["公布前瞻","公布结果","市场反应","收盘复盘"]);
    console.log("### "+query+"\n\n"+summary+"\n");
  }
} finally { await client.close(); }
