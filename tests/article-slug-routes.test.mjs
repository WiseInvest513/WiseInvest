import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';
import { syncArticleRoutes } from '../scripts/sync-article-routes.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const {getAllArticles,getArticleBySlug,getArticleByRoute}=load('lib/articles.ts');
const {articleUrlRegistry,getArticleRoute,getArticlePaths,getArticleIdByPath,getArticleStorageKey,canonicalArticleHref,withArticleQuery}=load('lib/article-routes.ts');
const {resolveContentItem,isPublicArticleHref}=load('lib/content-access.ts');
const articles=getAllArticles();

test('every published article has a unique descriptive path independent of its category',()=>{
 assert.equal(syncArticleRoutes(root,{check:true}),articles.length);
 assert.equal(articles.length,Object.keys(articleUrlRegistry).length);
 const paths=new Set();
 for(const a of articles){
  assert.match(a.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(getArticleRoute(a),'/articles/'+a.slug);
  assert.equal(getArticleRoute({...a,categoryId:'another-category'}),getArticleRoute(a));
  assert.equal(getArticleBySlug(a.slug)?.id,a.id);
  assert(!paths.has(getArticleRoute(a)));paths.add(getArticleRoute(a));
 }
 assert.equal(getArticleRoute({id:'how-to-buy-bitcoin'}),'/articles/how-to-buy-bitcoin');
 assert.equal(getArticleRoute({id:'nvidia-business-earnings'}),'/articles/nvidia-earnings-analysis');
 assert.equal(getArticleRoute({id:'us-earnings-reading'}),'/articles/how-to-read-earnings-reports');
});
test('all historical article paths resolve directly to the final article without alias chains',()=>{
 for(const a of articles)for(const legacy of articleUrlRegistry[a.id].legacyPaths){
  assert.equal(getArticleIdByPath(legacy),a.id);
  assert.equal(canonicalArticleHref(legacy),getArticleRoute(a));
  assert(!Object.values(articleUrlRegistry).some(e=>e.legacyPaths.includes(getArticleRoute(a))));
  const match=legacy.match(/^\/articles\/([^/]+)\/([^/]+)$/);
  if(match)assert.equal(getArticleByRoute(match[1],match[2])?.id,a.id);
 }
 assert.equal(canonicalArticleHref('/articles/strategy/A8DSBTUH'),'/articles/nvidia-earnings-analysis');
 assert.equal(canonicalArticleHref('/articles/companies/A8DSBTUH'),'/articles/nvidia-earnings-analysis');
 assert.equal(getArticleIdByPath('/articles/not-a-published-article'),undefined);
});
test('canonicalization preserves reading context and anchors and never rewrites foreign links',()=>{
 const suffix='?series=us-stock-zero-to-one&fromStage=basics&tag=a&tag=b#h-2';
 assert.equal(canonicalArticleHref('/articles/crypto/GaM38JYk'+suffix),'/articles/how-to-buy-crypto-on-binance'+suffix);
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
 const page=pageLoad('app/articles/[categoryId]/page.tsx');
 const request={params:Promise.resolve({categoryId:'nvidia-earnings-analysis'}),searchParams:Promise.resolve({series:'example'})};
 const metadata=await page.generateMetadata(request);
 assert.match(metadata.alternates.canonical,/\/articles\/nvidia-earnings-analysis$/);
 assert.equal(metadata.openGraph.url,metadata.alternates.canonical);
 const tree=await page.default(request);const child=tree.props.children.find(n=>n.type===ArticlesContent);
 assert.equal(child.props.initialArticle.id,'nvidia-business-earnings');
 assert.equal(child.props.lockedContent,undefined);
 const full=child.props.initialArticle.content;
 locked=true;
 const preview=await page.default(request);const limited=preview.props.children.find(n=>n.type===ArticlesContent);
 assert(limited.props.initialArticle.content.length<full.length);
 assert(limited.props.lockedContent.loginHref.includes('nvidia-earnings-analysis'));
 assert(limited.props.lockedContent.loginHref.includes('series%3Dexample'));
 await assert.rejects(page.default({params:Promise.resolve({categoryId:'not-a-real-slug'}),searchParams:Promise.resolve({})}),/404/);
 const category=await page.generateMetadata({params:Promise.resolve({categoryId:'crypto'})});
 assert.match(category.alternates.canonical,/\/articles\/crypto$/);
});
test('route synchronization rejects collisions and preserves a retired slug on rename',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wise-slug-'));
 try{
  fs.mkdirSync(path.join(temp,'lib'),{recursive:true});fs.mkdirSync(path.join(temp,'content/articles'),{recursive:true});
  for(const f of ['article-uid.ts','articles-data.ts','article-covers.ts'])fs.copyFileSync(path.join(root,'lib',f),path.join(temp,'lib',f));
  const source=fs.readFileSync(path.join(root,'content/articles/crypto/how-to-buy-bitcoin/index.md'),'utf8');
  const file=path.join(temp,'content/articles/article.md');fs.writeFileSync(file,source);
  syncArticleRoutes(temp);const original=JSON.parse(fs.readFileSync(path.join(temp,'lib/article-url-registry.json')));
  fs.writeFileSync(file,source.replace('slug: how-to-buy-bitcoin','slug: bitcoin-purchase-guide'));syncArticleRoutes(temp);
  const changed=JSON.parse(fs.readFileSync(path.join(temp,'lib/article-url-registry.json')));
  assert(changed['how-to-buy-bitcoin'].legacyPaths.includes('/articles/how-to-buy-bitcoin'));
  assert.equal(changed['how-to-buy-bitcoin'].storageKey,original['how-to-buy-bitcoin'].storageKey);
  fs.writeFileSync(file,source.replace('slug: how-to-buy-bitcoin','slug: crypto'));
  assert.throws(()=>syncArticleRoutes(temp),/slug/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});

test('search titles describe the article without replacing its authored heading',async()=>{
 const pageLoad=createTsLoader({
  '@/lib/article-reading-meter-server':{requiresReadingRegistration:async()=>false},
  '@/app/articles/articles-content':{ArticlesContent:()=>null},
 });
 const {buildArticleMetadata}=pageLoad('app/articles/article-page.tsx');
 const kraken=getArticleBySlug('kraken-registration-deposit-withdrawal-guide');
 const metadata=buildArticleMetadata(kraken);
 assert.equal(metadata.openGraph.title,kraken.seoTitle);
 assert.equal(metadata.description,kraken.summary);
 assert.match(metadata.title,/注册与出入金/);
 assert.equal(kraken.title,'海妖 Kraken Pro 教程：注册认证、入金出金、理财与交易');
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
 const request=pathname=>({url:'https://www.wise-invest.org'+pathname,nextUrl:new URL('https://www.wise-invest.org'+pathname),cookies:{get:()=>undefined}});
 assert.equal(middleware(request('/articles/unknown/abcdefgh')).status,404);
 assert.equal(middleware(request('/articles/not-a-real-seo-slug')).status,404);
 assert.equal(middleware(request('/articles/not-a-real-seo-slug/?tag=a')).status,404);
 for(const category of pageLoad('lib/articles-data.ts').categories){
  assert.equal(middleware(request(`/articles/${category.id}`)).kind,'next',category.id);
 }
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
 assert.equal(middleware(request('/articles/how-to-buy-bitcoin')).kind,'next');
 assert.match(middleware(request('/account')).url,/\/login\?callbackUrl=/);
});
