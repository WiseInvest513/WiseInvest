import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const { actions, handoff, classifyLink, shanghaiDay } = loadTsModule("lib/site-actions.ts");
const { directoryPayload, brandStep } = loadTsModule("lib/directory-events.ts");
const { articlePayload } = loadTsModule("lib/article-action-payload.ts");
const { perkTargets } = loadTsModule("lib/perk-targets.ts");
const registry = loadTsModule("lib/article-url-registry.json");
const origin = "https://www.wise-invest.org";

test("Gate and WEEX keep the real destination in either view", () => {
  assert.deepEqual(perkTargets({ id:"gate", registerLink:"/article", tutorialLink:"/article" }), { tutorial:true, register:false });
  assert.deepEqual(perkTargets({ id:"weex", registerLink:"/signup", tutorialLink:"/signup" }), { tutorial:false, register:true });
  for (const id of ["gate","weex","binance"])
    assert.deepEqual(perkTargets({id, registerLink:"/signup", tutorialLink:"/guide"}), {tutorial:true,register:true});
});

test("same-card funnel requires prior same-brand exposure within 30 minutes and a Shanghai calendar day", () => {
  const map = new Map(), storage = {getItem:key=>map.get(key), setItem:(k,v)=>map.set(k,v)};
  const open = Date.parse("2026-04-18T15:55:00Z");
  const step = (product, action, offset=0) => brandStep(product,action,storage,open+offset);
  assert.equal(step("okx","register"),false);
  step("okx","seen");
  assert.equal(step("gate","register"),false);
  assert.equal(step("bitget","register"),false);
  for(const action of ["copy","tutorial","vip"])assert.equal(step("okx",action,10),false);
  assert.equal(step("okx","register",11),true);
  assert.equal(step("okx","register",12),false);
  step("gate","seen");
  assert.equal(step("gate","register",100),false);
  step("bitget","seen");
  assert.equal(step("bitget","register",300000),false);
  step("weex","seen",400000);
  assert.equal(step("weex","register",2200000),false);
  for(const placement of ["comparison","card"])
    assert.equal(!!directoryPayload("perk_bitget_seen_register","/perk/crypto",{product:"bitget",placement}),placement==="card");
});

test("only public WiseTicks pages receive fixed attribution; no search, file, API, sign-in, or lookalike URLs", () => {
  const dest="https://www.wise-etf.com";
  for(const [article,source] of [["etf-premium-nav","premium_nav"],["qqq-buying-walkthrough","qqq_buying"],["anything","article"]]){
    const url=new URL(handoff(new URL(dest+"/etf?q=513300&direction=desc#chart"),"/articles/etf/page",article));
    assert.equal(url.searchParams.get("wi_from"),source);
    assert.equal(url.searchParams.get("q"),"513300");assert.equal(url.hash,"#chart");
  }
  for (const path of ["/api/premium_history/159941","/login","/tools/f.pdf","/admin","/account","/oauth"])
    assert.equal(handoff(new URL(dest+path),"/questions"),undefined);
  assert.equal(handoff(new URL(dest+".example.org/etf"),"/"),undefined);
  assert.equal(classifyLink(new URL(dest+"/api/a"), origin, "/", false,false),undefined);
  assert.equal(classifyLink(new URL("https://offer.invalid/pay"),origin,"/",false,false),undefined);
});

test("canonical article IDs and paths only, with a bounded action and placement set", () => {
  for(const [article,entry] of Object.entries(registry)){
    const path="/articles/"+entry.routeCategory+"/"+entry.slug;
    for (const action of actions){
      const n="article_"+action,p={article,placement:"footer"};
      assert.deepEqual(articlePayload(n,path,{...p,token:"hidden",url:"hidden"}),{n,path,p});
      assert.equal(articlePayload(n,"/articles/invalid",p),undefined);
    }
  }
  assert.equal(articlePayload("article_copy","/articles/x",{article:"__proto__",placement:"body"}),undefined);
});

test("private aggregate default-off, same-origin only; distinct actions, empty versus missing, bad-row isolation", async t => {
  const saved = {...process.env};
  t.after(()=>{process.env=saved});
  const data={};
  class Redis {
    multi(){return this;}
    hincrby(k,f,n){data[f]=(data[f]??0)+n;return this;}
    expire(k,ttl){assert.equal(ttl,35*86400);return this;}
    async exec(){}
    async hgetall(){return data;}
  }
  const {GET,POST}=createTsLoader({"@upstash/redis":{Redis}})("app/api/internal/article-actions/route.ts");
  const date=shanghaiDay(Date.now()-86400000),url=origin+"/api/internal/article-actions?date="+date;
  const token="a".repeat(32);
  const get=(auth=token)=>GET(new Request(url,{headers:{authorization:"Bearer "+auth}}));
  const post=(values,source=origin)=>{
    const body=JSON.stringify({article:"etf-premium-nav",date,read:true,engaged:false,actions:[],...values});
    return POST(new Request(url,{method:"POST",body,headers:{origin:source,"sec-fetch-site":"same-origin","content-length":String(body.length),"content-type":"application/json"}}));
  };
  delete process.env.ARTICLE_COUNTS_ENABLED;
  assert.equal((await post({})).status,404);assert.equal((await get()).status,404);
  Object.assign(process.env,{ARTICLE_COUNTS_ENABLED:"1",ARTICLE_COUNTS_REDIS_URL:"https://example.invalid",
    ARTICLE_COUNTS_REDIS_TOKEN:"mock",ARTICLE_COUNTS_READ_TOKEN:token,ARTICLE_COUNTS_FIRST_FULL_DAY:date});
  assert.equal((await get("wrong")).status,403);
  assert.equal((await (await get()).json()).complete,false);
  assert.equal((await post({},"https://example.invalid")).status,403);
  for(const values of [{article:"random"},{engaged:true},{actions:["tool","tool"],engaged:true},{actions:["raw"],engaged:true}])
    assert.equal((await post(values)).status,400);
  assert.equal((await post({})).status,204);
  assert.equal((await post({engaged:true,read:false,actions:["copy","tool"]})).status,204);
  assert.equal((await post({read:false,actions:["next"]})).status,204);
  assert.equal((await post({article:"qqq-buying-walkthrough"})).status,204);
  data["gate-exchange-guide:register"]=1;
  const response=await (await get()).json();
  assert.equal(response.complete,true);assert.equal(response.invalidRows,1);
  assert.deepEqual(response.missingArticles,["gate-exchange-guide"]);
  assert.equal(response.rows[1].engaged,0);
  assert.deepEqual(response.rows[0],{article:"etf-premium-nav",path:"/articles/etf/qdii-premiums",reads:1,engaged:1,
    copy:1,tool:1,next:1,tutorial:0,vip:0,perk:0,register:0});
});
