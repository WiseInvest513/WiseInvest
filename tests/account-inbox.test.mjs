import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { getInbox } = load("lib/account-inbox.ts");
const { getAllArticles } = load("lib/articles.ts");
const { getArticleTaxonomy } = load("lib/article-taxonomy.ts");
const { getArticleSeriesMemberships } = load("lib/article-series.ts");
const { getArticleStorageKey, getArticleRoute } = load("lib/article-routes.ts");
const now = new Date("2026-12-14T14:15:00+08:00");
const item = getAllArticles().find(a => getArticleTaxonomy(a.id)?.domainId === "crypto" && getArticleSeriesMemberships(a.id).length);
const article = { ...item, date: "2026-10-02", updated: "2026-12-13" };
const saves = [
  getArticleStorageKey(article),
  "/articles/series/" + getArticleSeriesMemberships(item.id)[0].id,
  getArticleTaxonomy(item.id).topicId,
  "crypto",
].map(contentKey => ({ contentKey, favoritedAt: new Date("2026-12-11T20:00:00Z") }));

test("each kind of favorite triggers the update once, even with a matching follow", () => {
  for (const favorite of saves) {
    const data = getInbox([article], [], [favorite], new Set(), false, now);
    assert.equal(data.messages[0]?.href, getArticleRoute(article), favorite.contentKey);
    assert.equal(data.unread, 1);
  }
  const data = getInbox([article], ["crypto"], saves, new Set(), false, now);
  assert.equal(data.messages.length, 1);
  const read = new Set([data.messages[0].key]);
  assert.equal(getInbox([article], ["crypto"], saves, read, false, now).unread, 0);
  assert.equal(getInbox([{ ...article, updated: "2026-12-14" }], [], saves, read, false, now).unread, 1);
  assert.equal(getInbox([article], [], saves.map(s => ({...s, favoritedAt: now})), new Set(), false, now).unread, 0);
});

test("only active campaigns in subscribed groups reach the inbox, mute preserves messages", () => {
  const inbox = (date, muted = false) => getInbox([], ["wealth-exchange"], [], new Set(), muted, date);
  const data = inbox(now);
  assert.ok(data.messages.some(m => m.href === "/wealth/kraken-apac-2026-12"));
  assert.ok(data.messages.every(m => m.kind === "新活动" && m.source === "交易所活动"));
  assert.equal(data.unread, data.messages.length);
  assert.equal(inbox(now, true).unread, 0);
  assert.deepEqual(inbox(now, true).messages, data.messages);
  assert.ok(!inbox(new Date("2026-12-18T08:00:00+08:00")).messages.some(m => m.href.includes("kraken-apac-2026-12")));
  assert.equal(getInbox([article], [], [], new Set(), false, now).unread, 0);
});

test("signed-out requests cannot touch stored data, reads are scoped to actual messages and the signed-in user", async () => {
  let session = null;
  const saved = [];
  const db = {
    userTopicFollow: { findMany: () => [{topicId:"crypto"}] },
    userContentItem: { findMany: () => [] },
    userInboxRead: { findMany: ({where}) => saved.filter(r => r.userId === where.userId),
      createMany: ({data}) => saved.push(...data) },
    userInboxPreference: { findUnique: () => null },
  };
  const api = createTsLoader({
    "@/auth": { auth: async () => session },
    "@/lib/prisma": { isDatabaseConfigured: () => true, getPrisma: () => db },
    "@/lib/articles": { getAllArticles: () => [article] },
    "@/lib/account-inbox": { getInbox: (articles, topics, favorites, read, muted) => getInbox(articles, topics, favorites, read, muted, now) },
  })("app/api/account/inbox/route.ts");
  const url = "https://example.org/api/account/inbox";
  const write = read => api.PATCH(new Request(url, { method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({read, userId: "bob"}) }));
  assert.equal((await api.GET(new Request(url))).status, 401);
  assert.equal((await write(["anything"])).status, 401);
  session = { user: { id: "alice", role: "USER" } };
  const res = await api.GET(new Request(url));
  assert.equal(res.headers.get("cache-control"), "private, no-store");
  const { messages } = await res.json();
  const key = messages[0].key;
  assert.equal((await write([key, "foreign"])).status, 400);
  assert.deepEqual(saved, []);
  assert.equal((await (await write([key])).json()).unread, 0);
  assert.deepEqual(saved, [{userId: "alice", messageKey: key}]);
  const summary = async () => (await api.GET(new Request(url + "?summary=1"))).json();
  assert.deepEqual(await summary(), { unread: 0, admin: false });
  session = { user: {id:"bob", role:"ADMIN"} };
  assert.deepEqual(await summary(), { unread: 1, admin: true });
});

test("a Web3 guide has a publication window, not a campaign deadline", () => {
  const get = day => getInbox([], ["wealth-participate", "wealth-build"], [], new Set(), false, new Date(day + "T02:00:00Z"));
  const guide = data => data.messages.find(m => m.href.endsWith("/ethereum-grants"));
  assert.equal(guide(get("2026-12-13")), undefined);
  assert.equal(guide(get("2026-12-14")).kind, "新指南");
  assert.equal(guide(get("2027-01-15")), undefined);
});

const changelog = load('lib/changelog.ts');
const boundary = changelog.changelogEntries.find(r => r.slug === '2026-12-29-version-inbox');
const publishedAt = '2027-01-02T09:30:00+08:00';
const futureNow = new Date(publishedAt);
const example = site => ({
  ...boundary, slug: '2027-01-02-' + site, date: '2027-01-02', title: site + ' test',
  notice: { site, important: true, publishedAt }, changes: [{link:{href:'https://foreign.invalid/'}}],
});
const futureInbox = entries => createTsLoader({
  './changelog': { ...changelog, changelogEntries: entries },
})('lib/account-inbox.ts').getInbox;

test('only opted-in releases after the rollout are shown, without following, for 30 days', () => {
  assert.ok(boundary);
  const start = changelog.changelogEntries.indexOf(boundary);
  assert.ok(changelog.changelogEntries.slice(start).every(r=>!r.notice));
  assert.equal(getInbox([],[],[],new Set(),false,new Date('2026-12-29T23:59:59+08:00')).messages.length,0);
  const invest = example('invest'), ticks = example('ticks');
  const mock = futureInbox([invest, ticks, {...ticks}, {...invest,slug:'2027-01-02-ordinary',notice:undefined},
    {...invest,slug:'2027-01-02-../wrong'}, example('foreign'),
    {...invest,slug:'2027-01-02-false',notice:{...invest.notice,important:false}},
    {...invest,slug:'2027-01-02-old',notice:{...invest.notice,publishedAt:'2026-12-29T09:30:00+08:00'}},
    boundary,{...invest,slug:'2027-01-02-backfill'}]);
  const read = (when,muted=false)=>mock([],[],[],new Set(),muted,when);
  assert.equal(read(new Date(+futureNow-1)).unread,0);
  assert.equal(read(futureNow).unread,2);
  assert.deepEqual(read(futureNow).messages.map(m=>[m.key,m.href]),[
    ['release:invest:2027-01-02-invest','/changelog/2027-01-02-invest'],
    ['release:ticks:2027-01-02-ticks','/changelog/2027-01-02-ticks'],
  ]);
  assert.equal(read(futureNow,true).unread,0);
  assert.deepEqual(read(futureNow,true).messages,read(futureNow).messages);
  assert.equal(read(new Date(+futureNow+30*86400000-1)).unread,2);
  assert.equal(read(new Date(+futureNow+30*86400000)).unread,0);
  assert.equal(futureInbox([invest])([],[],[],new Set(),false,futureNow).messages.length,0);
});

test('release inbox is pull-only, authenticated and scoped to the current account for single and all read', async () => {
  const get = futureInbox([example('invest'),example('ticks'),boundary]);
  const receipts=[],muted=new Map();
  let active=null;
  const db={
    userTopicFollow:{findMany:()=>[]},userContentItem:{findMany:()=>[]},
    userInboxRead:{
      findMany:({where})=>receipts.filter(r=>r.userId===where.userId),
      createMany:({data,skipDuplicates})=>{assert.equal(skipDuplicates,true);receipts.push(...data)},
    },
    userInboxPreference:{
      findUnique:({where})=>({muted:muted.get(where.userId)??false}),
      upsert:({where,update})=>muted.set(where.userId,update.muted),
    },
  };
  const api=createTsLoader({
    '@/auth':{auth:async()=>active&&{user:{id:active,role:'USER'}}},
    '@/lib/prisma':{isDatabaseConfigured:()=>true,getPrisma:()=>db},
    '@/lib/articles':{getAllArticles:()=>assert.fail('no topic lookup required')},
    '@/lib/account-inbox':{getInbox:(a,t,f,r,m)=>get(a,t,f,r,m,futureNow)},
  })('app/api/account/inbox/route.ts');
  const url='https://site.invalid/api/account/inbox';
  const read=async()=>api.GET(new Request(url));
  const patch=async payload=>api.PATCH(new Request(url,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({...payload,userId:'bob'})}));
  assert.equal((await read()).status,401);
  active='alice';
  const {messages}=await (await read()).json(), keys=messages.map(m=>m.key);
  assert.equal(keys.length,2);
  assert.deepEqual(receipts,[]);
  assert.equal((await patch({read:['release:invest:old']})).status,400);
  assert.equal((await (await patch({read:[keys[0]]})).json()).unread,1);
  assert.equal((await (await patch({read:keys.slice(1)})).json()).unread,0);
  assert.deepEqual(receipts.map(r=>r.userId),['alice','alice']);
  active='bob';
  assert.equal((await (await read()).json()).unread,2);
  assert.equal((await (await patch({muted:true})).json()).unread,0);
  assert.equal((await (await api.GET(new Request(url+'?summary=1'))).json()).unread,0);
  assert.equal((await (await patch({muted:false})).json()).unread,2);
  assert.equal((await (await patch({read:keys})).json()).unread,0);
  assert.deepEqual(receipts.slice(2).map(r=>r.userId),['bob','bob']);
});
