import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { expectedArticlePath } from './helpers/current-article-paths.mjs';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';
import { syncArticleRoutes } from '../scripts/sync-article-routes.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const {getAllArticles,getArticleBySlug,getArticleByRoute}=load('lib/articles.ts');
const {articleUrlRegistry,getArticleRoute,getArticlePaths,getArticleIdByPath,getArticleStorageKey,canonicalArticleHref,withArticleQuery}=load('lib/article-routes.ts');
const {resolveContentItem,isPublicArticleHref}=load('lib/content-access.ts');
const articles=getAllArticles();

test('every published article has a unique descriptive path independent of later display-category edits',()=>{
 assert.equal(syncArticleRoutes(root,{check:true}),articles.length);
 assert.equal(articles.length,Object.keys(articleUrlRegistry).length);
 const paths=new Set();
 for(const a of articles){
  assert.match(a.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(getArticleRoute(a),`/articles/${articleUrlRegistry[a.id].routeCategory}/${a.slug}`);
  assert.equal(getArticleRoute({...a,categoryId:'another-category'}),getArticleRoute(a));
  assert.equal(getArticleBySlug(a.slug)?.id,a.id);
  assert(!paths.has(getArticleRoute(a)));paths.add(getArticleRoute(a));
 }
 assert.equal(getArticleRoute({id:'how-to-buy-bitcoin'}),'/articles/crypto/buy-bitcoin');
 assert.equal(getArticleRoute({id:'us-stock-first-order'}),'/articles/us-stocks/first-order');
 assert.equal(getArticleRoute({id:'nvidia-business-earnings'}),'/articles/us-stocks/nvidia-earnings-analysis');
 assert.equal(getArticleRoute({id:'us-earnings-reading'}),'/articles/us-stocks/read-earnings-reports');
});
test('all historical article paths resolve directly to the final article without alias chains',()=>{
 for(const a of articles)for(const legacy of articleUrlRegistry[a.id].legacyPaths){
  assert.equal(getArticleIdByPath(legacy),a.id);
  assert.equal(canonicalArticleHref(legacy),getArticleRoute(a));
  assert(!Object.values(articleUrlRegistry).some(e=>e.legacyPaths.includes(getArticleRoute(a))));
  const match=legacy.match(/^\/articles\/([^/]+)\/([^/]+)$/);
  if(match)assert.equal(getArticleByRoute(match[1],match[2])?.id,a.id);
 }
 assert.equal(canonicalArticleHref('/articles/strategy/A8DSBTUH'),'/articles/us-stocks/nvidia-earnings-analysis');
 assert.equal(canonicalArticleHref('/articles/companies/A8DSBTUH'),'/articles/us-stocks/nvidia-earnings-analysis');
 assert.equal(getArticleIdByPath('/articles/not-a-published-article'),undefined);
});
test('canonicalization preserves reading context and anchors and never rewrites foreign links',()=>{
 const suffix='?series=us-stock-zero-to-one&fromStage=basics&tag=a&tag=b#h-2';
 for (const [old, current] of [
   ['crypto/GaM38JYk', 'crypto/binance-register'],
   ['crypto/binance-beginners-guide', 'crypto/binance-register'],
   ['etf/on-vs-off-exchange-funds', 'etf/etf-vs-feeder-funds'],
   ['etf/buy-nasdaq-funds', 'etf/nasdaq-100-buying-guide'],
 ]) assert.equal(canonicalArticleHref('/articles/'+old+suffix), '/articles/'+current+suffix);
 for(const p of ['https://evil.example/articles/crypto/GaM38JYk','//evil.example/articles/crypto/GaM38JYk','https://user@www.wise-invest.org/articles/crypto/GaM38JYk','#h-2','/articles/series/crypto-zero-to-one'])assert.equal(canonicalArticleHref(p),p);
 assert.equal(withArticleQuery('/articles/how-to-buy-bitcoin',{series:'crypto-zero-to-one',tag:['a','b'],empty:undefined}),'/articles/how-to-buy-bitcoin?series=crypto-zero-to-one&tag=a&tag=b');
});
test('new and legacy URLs use the same persistent bookmark key and article access policy',()=>{
 for(const a of articles){
  const current=resolveContentItem(getArticleRoute(a)+'?series=example');
  assert.equal(current.contentKey,getArticleStorageKey(a));
  for(const legacy of articleUrlRegistry[a.id].legacyPaths){
   assert.equal(resolveContentItem(legacy).contentKey,current.contentKey);
   assert.equal(resolveContentItem(legacy).href,getArticleRoute(a));
   assert(isPublicArticleHref(legacy));
  }
  assert(isPublicArticleHref(getArticleRoute(a)));
 }
 assert.equal(resolveContentItem('/articles/how-to-buy-crypto-on-binance').contentKey,'/articles/crypto/GaM38JYk');
 assert(!isPublicArticleHref('https://evil.example/articles/how-to-buy-bitcoin'));
});
test('series resources retain article classification and validated return context',()=>{
 const {getArticleSeries,resolveSeriesResource,getSeriesReadingState}=load('lib/article-series.ts');
 const series=getArticleSeries('crypto-basics');
 assert.equal(resolveSeriesResource('/articles/how-to-buy-bitcoin',series).kind,'article');
 const reading=getSeriesReadingState(series,articles,'biance-guide');
 for(const chapter of reading.chapters.filter(c=>c.href)){
  const url=new URL(chapter.href,'https://www.wise-invest.org');
  assert.equal(getArticleIdByPath(url.pathname),chapter.articleId);
  assert.equal(url.searchParams.get('series'),series.id);
 }
});
test('slug dispatcher serves full or metered content, while categories and unknown URLs stay distinct',async()=>{
 let locked=false;
 const ArticlesContent=()=>null;const jsx=(type,props)=>({type,props});
 const pageLoad=createTsLoader({
  'next/navigation':{notFound:()=>{throw Error('404')},permanentRedirect:href=>{throw Error('308 '+href)}},
  'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},
  '@/app/articles/articles-content':{ArticlesContent},'../articles-content':{ArticlesContent},
  '@/lib/article-reading-meter-server':{requiresReadingRegistration:async()=>locked},
 });
 const page=pageLoad('app/articles/[categoryId]/[uid]/page.tsx');
 const request={params:Promise.resolve({categoryId:'us-stocks',uid:'nvidia-earnings-analysis'}),searchParams:Promise.resolve({series:'example'})};
 const metadata=await page.generateMetadata(request);
 assert.match(metadata.alternates.canonical,/\/articles\/us-stocks\/nvidia-earnings-analysis$/);
 assert.equal(metadata.openGraph.url,metadata.alternates.canonical);
 const tree=await page.default(request);const child=tree.props.children.find(n=>n?.type===ArticlesContent);
 const schemas=tree.props.children.filter(n=>n.type==='script').map(n=>JSON.parse(n.props.dangerouslySetInnerHTML.__html));
 assert.equal(schemas.find(item=>item['@type']==='Article').mainEntityOfPage['@id'],metadata.alternates.canonical);
 assert.equal(schemas.find(item=>item['@type']==='BreadcrumbList').itemListElement.at(-1).item,metadata.alternates.canonical);
 assert.equal(child.props.initialArticle.id,'nvidia-business-earnings');
 assert.equal(child.props.lockedContent,undefined);
 const full=child.props.initialArticle.content;
 locked=true;
 const preview=await page.default(request);const limited=preview.props.children.find(n=>n?.type===ArticlesContent);
 assert(limited.props.initialArticle.content.length<full.length);
 assert(limited.props.lockedContent.loginHref.includes('nvidia-earnings-analysis'));
 assert(limited.props.lockedContent.loginHref.includes('series%3Dexample'));
 await assert.rejects(page.default({params:Promise.resolve({categoryId:'crypto',uid:'nvidia-earnings-analysis'}),searchParams:Promise.resolve({})}),/404/);
 const oldPage=pageLoad('app/articles/[categoryId]/page.tsx');
 await assert.rejects(oldPage.default({params:Promise.resolve({categoryId:'nvidia-earnings-analysis'}),searchParams:Promise.resolve({series:'example'})}),/308 \/articles\/us-stocks\/nvidia-earnings-analysis\?series=example/);
});
test('route synchronization rejects collisions and preserves a retired slug on rename',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wise-slug-'));
 try{
  fs.mkdirSync(path.join(temp,'lib'),{recursive:true});fs.mkdirSync(path.join(temp,'content/articles'),{recursive:true});
  for(const f of ['article-uid.ts','articles-data.ts','article-covers.ts'])fs.copyFileSync(path.join(root,'lib',f),path.join(temp,'lib',f));
  const taxonomy={domains:[{id:'crypto',routeSegment:'crypto'},{id:'tools',routeSegment:'tools'}],topics:[],articleAssignments:[{articleId:'how-to-buy-bitcoin',domainId:'crypto',initialRouteCategory:'crypto'}]};
  const taxonomyFile=path.join(temp,'lib/article-taxonomy-data.json');
  fs.writeFileSync(taxonomyFile,JSON.stringify(taxonomy));
  const source=fs.readFileSync(path.join(root,'content/articles/crypto/how-to-buy-bitcoin/index.md'),'utf8');
  const file=path.join(temp,'content/articles/article.md');fs.writeFileSync(file,source);
  syncArticleRoutes(temp);const original=JSON.parse(fs.readFileSync(path.join(temp,'lib/article-url-registry.json')));
  fs.writeFileSync(file,source.replace('slug: buy-bitcoin','slug: bitcoin-purchase-guide'));syncArticleRoutes(temp);
  const changed=JSON.parse(fs.readFileSync(path.join(temp,'lib/article-url-registry.json')));
  assert(changed['how-to-buy-bitcoin'].legacyPaths.includes('/articles/crypto/buy-bitcoin'));
  taxonomy.articleAssignments[0].domainId='tools';
  fs.writeFileSync(taxonomyFile,JSON.stringify(taxonomy));
  syncArticleRoutes(temp,{check:true});
  assert.equal(changed['how-to-buy-bitcoin'].storageKey,original['how-to-buy-bitcoin'].storageKey);
  fs.writeFileSync(file,source.replace('slug: buy-bitcoin','slug: crypto'));
  assert.throws(()=>syncArticleRoutes(temp),/slug/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});

test('search titles describe the article without replacing its authored heading',async()=>{
 const pageLoad=createTsLoader({
  '@/lib/article-reading-meter-server':{requiresReadingRegistration:async()=>false},
  '@/app/articles/articles-content':{ArticlesContent:()=>null},
 });
 const {buildArticleMetadata,renderArticlePage}=pageLoad('app/articles/article-page.tsx');
 const kraken=getArticleBySlug('kraken-register');
 assert.equal(kraken?.id,'kraken-guide');
 const metadata=buildArticleMetadata(kraken);
 assert.equal(metadata.openGraph.title,kraken.seoTitle);
 assert.equal(metadata.description,kraken.summary);
 assert.match(metadata.title,/注册与出入金/);
 assert.notEqual(kraken.seoTitle,kraken.title);
 const page=await renderArticlePage(kraken);
 const article=page.props.children.find(child=>child?.props?.initialArticle)?.props.initialArticle;
 assert.equal(article.title,kraken.title);
 const plain=articles.find(a=>!a.seoTitle);
 assert.equal(buildArticleMetadata(plain).openGraph.title,plain.title);
});

test('unknown slugs and old article paths get a real 404 before streaming; real categories and account protection remain active',()=>{
 const pageLoad=createTsLoader({
  'next/server':{NextResponse:{
   next:()=>({kind:'next'}),
   rewrite:(url,options)=>({kind:'rewrite',url:url.toString(),...options}),
   redirect:(url,status)=>({kind:'redirect',url:url.toString(),status}),
  }},
  '@/lib/auth/acquisition-source':{applyFirstTouchAcquisitionCookie:()=>{}},
  '@/lib/identity/dev-preview':{WISE_DEV_PREVIEW_COOKIE:'preview',isDevPreviewCookieValue:()=>false},
 });
 const {middleware}=pageLoad('middleware.ts');
 const request=pathname=>({url:'https://www.wise-invest.org'+pathname,nextUrl:new URL('https://www.wise-invest.org'+pathname),headers:new Headers(),cookies:{get:()=>undefined}});
 assert.equal(middleware(request('/articles/unknown/abcdefgh')).status,404);
 assert.equal(middleware(request('/articles/not-a-real-seo-slug')).status,404);
 assert.equal(middleware(request('/articles/not-a-real-seo-slug/?tag=a')).status,404);
 assert.equal(middleware(request('/articles/offers')).kind,'next');
 assert.equal(middleware(request('/articles/categories/crypto')).kind,'next');
 assert.equal(middleware(request('/articles?q=bitcoin')).kind,'next');
 const legacy=middleware(request('/articles/crypto/GaM38JYk?series=crypto-basics&tag=a&tag=b'));
 assert.equal(legacy.status,308);
 const target=new URL(legacy.url);
 assert.equal(target.pathname,getArticleRoute({id:getArticleIdByPath('/articles/crypto/GaM38JYk')}));
 assert.equal(target.searchParams.get('series'),'crypto-basics');
 assert.deepEqual(target.searchParams.getAll('tag'),['a','b']);
 assert.equal(middleware(request('/articles/series/crypto-basics')).kind,'next');
 assert.equal(middleware(request('/articles/tags/concept-cardpay')).kind,'next');
 assert.equal(middleware(request('/articles/tags/unknown-topic')).status,404);
 assert.equal(middleware(request('/articles/crypto/buy-bitcoin')).kind,'next');
 assert.equal(middleware(request('/articles/crypto/how-to-buy-bitcoin')).status,308);
 assert.equal(middleware(request('/articles/how-to-buy-bitcoin')).status,308);
 assert.match(middleware(request('/account')).url,/\/login\?callbackUrl=/);
});

test('each historical migration source resolves to its original ID, storage key and live canonical', () => {
  const { articles: migrated } = JSON.parse(fs.readFileSync(path.join(root, 'docs/content-upgrade/url-plan.json'), 'utf8'));
  for (const { articleId, historicalPaths, storageKey } of migrated) {
    const canonical = getArticleRoute({ id: articleId });
    assert.equal(getArticleStorageKey({ id: articleId }), storageKey);
    const paths = new Set(getArticlePaths({ id: articleId }));
    for (const source of historicalPaths) {
      assert(paths.has(source), source);
      assert.equal(getArticleIdByPath(source), articleId, source);
      assert.equal(canonicalArticleHref(source + '?tag=a&tag=b#h-3'), canonical + '?tag=a&tag=b#h-3');
    }
  }
});

test('the current routes preserve every alias and storage identity from the approved V2 migration', () => {
  const plan = JSON.parse(fs.readFileSync(path.join(root, 'docs/content-upgrade/url-v2-plan.json'), 'utf8'));
  const previousPlan = JSON.parse(fs.readFileSync(path.join(root, 'docs/content-upgrade/url-plan.json'), 'utf8'));
  const historicalById = new Map(previousPlan.articles.map(article => [article.articleId, article.historicalPaths]));
  assert.equal(plan.articles.length, plan.counts.articles);
  assert.equal(plan.articles.length, historicalById.size);
  const paths = new Set();
  const visitedIds = new Set();
  for (const row of plan.articles) {
    const { articleId, before, after, storageKey, identity } = row;
    assert(!visitedIds.has(articleId), articleId);
    visitedIds.add(articleId);
    const current = { id: articleId };
    const reviewed = new Set(row.historicalPaths);
    assert.equal(reviewed.size, row.historicalPaths.length, articleId);
    assert(!reviewed.has(after), after);
    for (const source of historicalById.get(articleId)) assert(reviewed.has(source), source);
    if (before !== after) assert(reviewed.has(before), before);
    assert(reviewed.has(identity.shortPath), identity.shortPath);
    const canonical = expectedArticlePath(row);
    assert.equal(getArticleRoute(current), canonical);
    assert.equal(getArticleStorageKey(current), storageKey);
    assert.equal(getArticleIdByPath(canonical), articleId);
    const livePaths = new Set(getArticlePaths(current));
    for (const source of [after, ...reviewed]) {
      assert(livePaths.has(source), source);
      assert.equal(canonicalArticleHref(source), canonical, source);
    }
    for (const source of reviewed) {
      assert(!paths.has(source), source);
      paths.add(source);
      assert.equal(getArticleIdByPath(source), articleId, source);
      assert.equal(resolveContentItem(source).contentKey, storageKey, source);
    }
  }
  assert.equal(paths.size, plan.counts.historicalSourcesAfterMigration);
});

test('the sitemap lists each published article once at its metadata URL and only live category pages', () => {
  const { default: sitemap } = load('app/sitemap.ts');
  const { buildArticleMetadata } = createTsLoader({
    '@/app/articles/articles-content': { ArticlesContent: () => null },
    '@/lib/article-reading-meter-server': { requiresReadingRegistration: async () => false },
  })('app/articles/article-page.tsx');
  const entries = sitemap();
  const urls = entries.map(entry => entry.url);
  assert.equal(new Set(urls).size, urls.length, 'category-backed tags must not duplicate sitemap URLs');
  const paths = new Set(urls.map(url => new URL(url).pathname));
  for (const article of articles) {
    const metadata = buildArticleMetadata(article);
    assert.equal(metadata.alternates.canonical, metadata.openGraph.url);
    assert.equal(urls.filter(url => url === metadata.alternates.canonical).length, 1, article.id);
    for (const source of getArticlePaths(article).slice(1)) assert(!paths.has(source), source);
  }
  const taxonomy = load('lib/article-taxonomy-data.json');
  for (const node of [...taxonomy.domains, ...taxonomy.topics.filter(topic => topic.standalonePage)]) {
    assert(paths.has(node.entryPath), node.id);
    assert.equal(entries.find(entry => new URL(entry.url).pathname === node.entryPath)?.priority, 0.8, node.id);
  }
  for (const topic of taxonomy.topics.filter(node => node.publicationState === 'planning-only')) {
    const domain = taxonomy.domains.find(node => node.id === topic.domainId);
    assert(!paths.has('/articles/categories/' + domain.routeSegment + '/' + topic.slug));
  }
  assert(paths.has('/articles/offers'));
  assert(!paths.has('/articles/categories/offers'));
});
