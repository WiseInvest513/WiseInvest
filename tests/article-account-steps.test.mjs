import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const require = createRequire(import.meta.url);
const js = ts.transpileModule(read('components/article-account-steps.tsx'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},
}).outputText;
const out = {};
new Function('require','exports',js)(name=>name.endsWith('.css')?{}:name==='@/lib/article-routes'?loadTsModule('lib/article-routes.ts'):require(name),out);
const render = articleId=>renderToStaticMarkup(createElement(out.ArticleAccountSteps,{articleId}));

test('article helpers only attach to their three articles and never add a registration action',()=>{
  for (const id of ['other','constructor','__proto__']) assert.equal(render(id),'');
  for(const id of ['bit-comparison','claude-how-to-subscribe','kraken-guide']){
    const html=render(id);
    assert.equal((html.match(/target="_blank" rel="noopener noreferrer"/g)||[]).length,2);
    assert.doesNotMatch(html,/invite_code|<form|<h[1-6]|返佣/);
  }
});
test('BIT fractional order cap is per order, renewal actions distinguish purchase channel',()=>{
  const html=render('bit-comparison');
  const fee=amount=>Math.min(amount*0.0099,0.99);
  for(const n of [4*fee(100),fee(400),4*fee(100)-fee(400)]) assert.ok(html.includes(n.toFixed(2)+' 美元'));
  assert.match(html,/14296382/);
  assert.match(render('claude-how-to-subscribe'),/Invoices.*Apple.*Google.*24 小时.*8325617/);
});
test('Kraken navigation still leads to each specific chapter of the existing tutorial',()=>{
  const html=render('kraken-guide');
  const headings=read('content/articles/crypto/Kraken/kraken.md').split('\n').filter(line=>/^#{1,4}\s+/.test(line.trim()));
  const expected=['实名认证','加密入金','现金入金','怎么交易','提现到众安'];
  const anchors=Array.from(html.matchAll(/href="#h-(\d+)"/g),match=>Number(match[1]));
  assert.equal(anchors.length,expected.length);
  anchors.forEach((n,i)=>assert.ok(headings[n].includes(expected[i])));
});

test('BIT fractional illustration is scoped and links directly to the wallet transfer instructions',()=>{
  const html=render('bit-comparison');
  assert.match(html,/高于 400 美元.*不足一股/);
  assert.match(html,/交割单.*总成本/);
  assert.match(html,/证券账户累计入金.*未达标/);
  const [,target,id]=html.match(/href="([^"]+)#(h-\d+)">划转到证券账户/);
  assert.equal(loadTsModule('lib/article-routes.ts').getArticleIdByPath(target),'bit-account-guide');
  const headings=loadTsModule('lib/article-reading-location.ts').extractToc(read('content/articles/broker/BIT/bit-account-guide.md'));
  assert.equal(headings.find(h=>h.id===id)?.text,'第四步：BIT 钱包到账后，再划转到证券账户');
});
