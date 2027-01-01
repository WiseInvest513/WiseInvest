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
   ['perk_card_bitget_register','/card',{placement:'card',product:'bitget-wallet-card'}],
   ['perk_bank_za_seen_register','/perk/bank',{placement:'card',product:'za-bank'}],
   ['perk_section','/perk',{placement:'featured',section:'crypto'}]
 ]){
   assert.equal(await send(name,path,p),204);
   assert.deepEqual(sent.at(-1),{n:name,s:'s_f2poxl46',u:origin+path,p});
 }
 assert.equal(await send('questions_bad','/questions',{placement:'search'}),400);
 assert.equal(await send('perk_bybit_register','/perk/bank',{placement:'card',product:'bybit'}),400);
 assert.equal(await send('perk_card_gate_register','/card',{placement:'card',product:'gate-card'}),400);
 assert.equal(sent.length,5);
 for(const [path,url] of [['/card','https://mp.net/i/private'],['/perk/bank','https://wise.com/invite/ihpc/private']]){
   const post=target=>POST(new Request(origin+'/api/event',{method:'POST',headers:{origin,'content-type':'text/plain'},
     body:JSON.stringify({s:'s_f2poxl46',n:'outbound',u:origin+path+'?q=private#secret',p:{url:target}})}));
   await post(url+'?invite_code=private');
   assert.deepEqual(sent.at(-1),{s:'s_f2poxl46',n:'outbound',u:origin+path});
   await post('https://example.org/footer');
   assert.equal(sent.at(-1).p.url,'https://example.org/footer');
 }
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

test('card and bank names follow configured actions, never a matching guide as an application',()=>{
 const {applicationTarget}=loadTsModule('lib/directory-events.ts');
 const {guideOnly,perkTargets}=loadTsModule('lib/perk-targets.ts');
 const cards=loadTsModule('app/card/data.ts').virtualCardProducts;
 const bank=loadTsModule('app/perk/data.ts').getPerks2Section('bank');
 const banks=bank.subcategories.flatMap(s=>s.products??[]);
 const names=new Set();
 for(const [group,items,aliases] of [
   ['card',cards,'bitget safepal bybit uu benpay biyapay plasma starryblu gate mexc mp'],
   ['bank',[...banks,{id:'east-west-bank',tutorialLink:'/articles/cross-border/east-west-bank'}],
     'hsbc bochk icbc za anthk airstar welab pao sgb wise ifast starryblu antmo eastwest']
 ]){
   const path=group==='card'?'/card':'/perk/bank';
   assert.equal(items.length,aliases.split(' ').length);
   for(const [index,item] of items.entries()){
     const alias=aliases.split(' ')[index],product=item.id;
     const register=!!item.registerLink&&!guideOnly(item);
     const tutorial=!!item.tutorialLink;
     if(tutorial) assert.equal(applicationTarget(path,product,new URL(item.tutorialLink,origin)),false);
     if(register){
       const target=new URL(item.registerLink);
       assert.ok(applicationTarget(path,product,target),product);
       assert.equal(applicationTarget(path,product,new URL('/help/not-a-registration',target)),false);
     }
     for(const [action,valid] of Object.entries({seen:true,tutorial,copy:!!(item.code||item.inviteCode),register,seen_register:register})){
       const n='perk_'+group+'_'+alias+'_'+action,p={placement:'card',product};
       assert.equal(!!directoryPayload(n,path,p),valid,n);
       assert.equal(directoryPayload(n,path==='/card'?'/perk/bank':'/card',p),undefined);
       for(const placement of ['guide','comparison'])
         assert.equal(!!directoryPayload(n,path,{product,placement}),group==='card'&&action==='tutorial'&&valid);
       if(valid)names.add(n);
     }
   }
 }
 assert.equal(names.size,84);
 assert.deepEqual(cards.filter(guideOnly).map(x=>x.id),['uu-wallet-card','starryblu-card','gate-card']);
 assert.equal(banks.filter(guideOnly).length,9);
 const icbc=banks.find(x=>x.id==='icbc-asia');
 assert.deepEqual(perkTargets(icbc),{tutorial:true,register:false});
 assert.equal(icbc.tutorialLink,'https://www.icbcasia.com/hk/sc/cross-border/cross-border-account-opening/account-opening-witness-service/default.html');
 assert.match(icbc.description,/见证开户/);
});

test('seen and outbound clicks cannot join different directories, brands, tabs, or Shanghai days',()=>{
 const {brandStep}=loadTsModule('lib/directory-events.ts');
 const store=()=>{ const values=new Map();return {getItem:key=>values.get(key),setItem:(k,v)=>values.set(k,v)} };
 const tab=store(),start=Date.parse('2026-12-31T15:59:00Z');
 brandStep('bitget-wallet-card','seen',tab,start);
 for(const step of ['tutorial','copy'])assert.equal(brandStep('bitget-wallet-card',step,tab,start+1),false);
 assert.equal(brandStep('bitget-wallet-card','register',store(),start+2),false);
 for(const product of ['bitget','bybit-card','za-bank'])assert.equal(brandStep(product,'register',tab,start+2),false);
 assert.equal(brandStep('bitget-wallet-card','register',tab,start+3),true);
 assert.equal(brandStep('bitget-wallet-card','register',tab,start+4),false);
 brandStep('wise','seen',tab,start);
 assert.equal(brandStep('wise','register',tab,start+60000),false);
 brandStep('za-bank','seen',tab,start+60000);
 assert.equal(brandStep('za-bank','register',tab,start+60000+1800000),false);
});

test('fixed directories retain the first seen timestamp after navigation, application, or reload', t=>{
 const {brandStep,priorExposure}=loadTsModule('lib/directory-events.ts');
 const entries=new Map(), storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
 const previous=globalThis.window;
 t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous});
 globalThis.window={sessionStorage:storage};
 const start=Date.parse('2026-12-31T12:00:00Z');
 for(const [path,id] of [['/card','bitget-wallet-card'],['/perk/bank','za-bank'],['/perk/bank','icbc-asia']]){
   assert.equal(priorExposure(path,id,start),undefined);
   brandStep(id,'seen',storage,start);
   assert.equal(priorExposure(path,id,start+1),start);
   brandStep(id,'register',storage,start+2);
   assert.equal(priorExposure(path,id,start+1799999),start);
   assert.equal(priorExposure(path,id,start+1800000),undefined);
   assert.equal(priorExposure(path,id,start-1),undefined);
 }
 brandStep('wise','seen',storage,Date.parse('2026-12-31T15:59:59Z'));
 assert.equal(priorExposure('/perk/bank','wise',Date.parse('2026-12-31T16:00:00Z')),undefined);
 brandStep('kraken','seen',storage,start);
 assert.equal(priorExposure('/perk/crypto','kraken',start+1),undefined);
 globalThis.window={get sessionStorage(){throw Error('blocked')}};
 assert.equal(priorExposure('/perk/bank','za-bank',start+1),undefined);
});
