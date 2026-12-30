import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
const { POST } = loadTsModule('app/api/event/route.ts');
const { directoryPayload, productName } = loadTsModule('lib/directory-events.ts');
const origin = 'https://www.wise-invest.org';
test('directory analytics distinguish known products, positions and wallet/account identities',()=>{
 const brands=['binance','bitget','bybit','kraken','okx','gate','mexc','weex'];
 const ids=[...readFileSync('app/perk/data.ts','utf8').matchAll(/^\s*id: "([^"]+)",/gm)].map(m=>m[1]);
 assert.ok(ids.length>35);
 for(const id of ids){
   const n=productName(id,'copy');
   assert.equal(n,'perk_'+(brands.includes(id)?id:'other')+'_copy');
   assert.ok(directoryPayload(n,'/perk/crypto',{placement:'card',product:id}),id);
 }
 for(const id of brands)for(const placement of ['card','comparison'])for(const action of ['tutorial','copy','register']){
   const p={product:id,placement};
   const n=productName(id,action);
   assert.deepEqual(directoryPayload(n,'/perk/crypto',p),{path:'/perk/crypto',n,p});
 }
 assert.equal(directoryPayload('perk_bitget_copy','/perk/crypto',{placement:'card',product:'bitget-wallet'}),undefined);
 assert.equal(directoryPayload('perk_other_register','/perk/crypto',{placement:'card',product:'anonymous-id'}),undefined);
});
test('directory proxy removes search terms, IDs, URLs and arbitrary props',async t=>{
 const {NODE_ENV,VERCEL_ENV}=process.env;
 process.env.NODE_ENV=process.env.VERCEL_ENV='production';
 t.after(()=>{process.env.NODE_ENV=NODE_ENV;if(VERCEL_ENV===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=VERCEL_ENV});
 const sent=[];
 t.mock.method(globalThis,'fetch',async(_,options)=>{sent.push(JSON.parse(options.body));return new Response(null,{status:204})});
 async function send(n,path,p){
   const event={n,s:'s_f2poxl46',u:origin+path+'?q=private#token',r:origin+'/questions?q=private',v:'private',p:{...p,code:'private',term:'private',url:origin+'/invite/private'}};
   return (await POST(new Request(origin+'/api/event',{method:'POST',headers:{origin,'content-type':'text/plain'},body:JSON.stringify(event)}))).status;
 }
 for(const [name,path,p] of [
   ['questions_search_hit','/questions',{placement:'search'}],
   ['perk_bybit_register','/perk/crypto',{placement:'comparison',product:'bybit'}],
   ['perk_section','/perk',{placement:'featured',section:'crypto'}]
 ]){
   assert.equal(await send(name,path,p),204);
   assert.deepEqual(sent.at(-1),{n:name,s:'s_f2poxl46',u:origin+path,p});
 }
 assert.equal(await send('questions_bad','/questions',{placement:'search'}),400);
 assert.equal(await send('perk_bybit_register','/perk/bank',{placement:'card',product:'bybit'}),400);
 assert.equal(sent.length,3);
});
const { questionShortcuts } = loadTsModule('lib/question-shortcuts.ts');
test('six direct answers share normalized search, destinations, and safe event attributes',()=>{
 const all=questionShortcuts('');
 assert.equal(all.length,6);
 assert.equal(all.find(item => item.id === 'limits').href,
   'https://www.wise-etf.com/today/qdii-limits?history=changes&change=resume');
 const variants=['纳指 ＥＴＦ　溢价率？','QDII 申购限额','美股公司财报','美股券商对比','币安 补填邀请码','CHATGPT plus 订阅'];
 for(const [i,row] of all.entries()){
   for(const term of [row.question,variants[i]]) assert.deepEqual(questionShortcuts(term),[row]);
   const n='questions_quick_'+row.id;
   assert.equal(directoryPayload(n,'/questions',{placement:'search'}).n,n);
 }
 assert.deepEqual(questionShortcuts('币安'),[]);
 assert.deepEqual(questionShortcuts('纳指etf溢价率','crypto'),[]);
 assert.deepEqual(questionShortcuts('什么时候'),[]);
 const { extractToc }=loadTsModule('lib/article-reading-location.ts');
 const body=readFileSync('content/articles/broker/美股平台对比/us-stock-platform-comparison.md','utf8');
 assert.match(extractToc(body).find(item=>item.id===all[3].href.split('#')[1]).text,/五、想直接买美股/);
});
test('ETF shortcuts forward only canonical index names or known codes, never the raw search',()=>{
 for (const [q,expected] of [['','纳指100'],['纳斯达克ETF溢价','纳指100'],['标普500ETF溢价','标普500'],['ETF溢价率',null],['513300 纳指ETF溢价率 最新','513300'],['513500 标普500ETF溢价率','513500']]){
   const item=questionShortcuts(q)[0],url=new URL(item.href);
   assert.equal(url.searchParams.get('q'),expected);
   assert.equal(url.searchParams.get('sort'),'premium');
   if(expected!=='纳指100')assert.ok(!item.question.includes('纳指'));
 }
});
