import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadTsModule } from "./helpers/load-ts-module.mjs";
const { readArticleLibraryFilters, updateArticleLibrarySearch, filterArticleLibrary, getSeriesAvailability } = loadTsModule("lib/article-library-filters.ts");
const articles = [
  {id:"lesson-2",title:"第二课",summary:"开户步骤",categoryId:"broker",subcategoryId:"digital-broker",date:"2026-01-01",readTime:20},
  {id:"lesson-1",title:"第一课",summary:"开户比较",categoryId:"broker",subcategoryId:"us-broker",date:"2026-02-01",readTime:5},
  {id:"bank",title:"银行",summary:"开户准备",categoryId:"bank",date:"2026-03-01",readTime:10},
  {id:"unknown",title:"待整理",summary:"资料",categoryId:"broker"},
];
const ids = rows => rows.map(article=>article.id);
test("URL updates preserve navigation context and decode Chinese search terms",()=>{
 const search=updateArticleLibrarySearch("view=all&subcategory=digital-broker&series=abc&route=usd",{q:"开户 比较",topic:"broker",sort:"shortest"});
 const params=new URLSearchParams(search);
 assert.equal(params.get("view"),"all");assert.equal(params.get("subcategory"),"digital-broker");assert.equal(params.get("series"),"abc");assert.equal(params.get("route"),"usd");
 assert.deepEqual(readArticleLibraryFilters(search,["broker","bank"]),{q:"开户 比较",topic:"broker",sort:"shortest"});
 assert.deepEqual(readArticleLibraryFilters(updateArticleLibrarySearch(search,{q:"",topic:"",sort:""}),["broker"]),{q:"",topic:"",sort:""});
 assert.deepEqual(readArticleLibraryFilters("q=ok&topic=invalid&sort=random",["broker"]),{q:"ok",topic:"",sort:""});
});
test("search covers the library and topic filters narrow it without stale category scope",()=>{
 assert.deepEqual(ids(filterArticleLibrary(articles,{query:"开户",categoryId:"broker",subcategoryId:"us-broker"})),["lesson-2","lesson-1","bank"]);
 assert.deepEqual(ids(filterArticleLibrary(articles,{query:"开户",topic:"bank",categoryId:"broker"})),["bank"]);
 assert.deepEqual(ids(filterArticleLibrary(articles,{categoryId:"broker",subcategoryId:"digital-broker"})),["lesson-2"]);
 assert.deepEqual(filterArticleLibrary(articles,{query:"not-present",topic:"broker"}),[]);
});
test("legacy category scope stays distinct from explicit taxonomy and topic scopes with identical names",()=>{
 const rows = [
  {id:"crypto-first-steps",title:"开户准备",summary:"认识账户",categoryId:"crypto"},
  {id:"legacy-crypto-fixture",title:"开户旧资料",summary:"旧分类",categoryId:"crypto"},
  {id:"Gate-vcard",title:"开户与支付卡",summary:"支付工具",categoryId:"vcard"},
  {id:"legacy-offer-older",title:"活动",summary:"旧福利",categoryId:"offers",date:"2026-01-01"},
  {id:"legacy-offer-newer",title:"活动",summary:"新福利",categoryId:"offers",date:"2026-02-01"},
 ];
 assert.deepEqual(ids(filterArticleLibrary(rows,{categoryId:"crypto"})),["crypto-first-steps","legacy-crypto-fixture"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{taxonomyId:"crypto"})),["crypto-first-steps","Gate-vcard"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{taxonomyId:"crypto",categoryId:"offers"})),["crypto-first-steps","Gate-vcard"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{categoryId:"offers"})),["legacy-offer-newer","legacy-offer-older"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{taxonomyId:"offers"})),[]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{topic:"crypto"})),["crypto-first-steps","Gate-vcard"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{topic:"vcard"})),["Gate-vcard"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{query:"开户",topic:"crypto",categoryId:"offers",taxonomyId:"brokers"})),["crypto-first-steps","Gate-vcard"]);
 assert.deepEqual(ids(filterArticleLibrary(rows,{query:"开户",categoryId:"offers",taxonomyId:"brokers"})),["crypto-first-steps","legacy-crypto-fixture","Gate-vcard"]);
});
test("explicit sorting preserves source data and puts missing values last",()=>{
 const snapshot=structuredClone(articles);
 assert.deepEqual(ids(filterArticleLibrary(articles,{sort:"newest"})),["bank","lesson-1","lesson-2","unknown"]);
 assert.deepEqual(ids(filterArticleLibrary(articles,{sort:"shortest"})),["lesson-1","bank","lesson-2","unknown"]);
 assert.deepEqual(ids(filterArticleLibrary(articles,{sort:"longest"})),["lesson-2","bank","lesson-1","unknown"]);
 assert.deepEqual(articles,snapshot);
});
test("the default course order remains until readers explicitly choose a sort",()=>{
 const options={categoryId:"broker",defaultOrder:["lesson-1","lesson-2"]};
 assert.deepEqual(ids(filterArticleLibrary(articles,options)),["lesson-1","lesson-2","unknown"]);
 assert.deepEqual(ids(filterArticleLibrary(articles,{...options,sort:"longest"})),["lesson-2","lesson-1","unknown"]);
});
test("an existing comprehensive guide is readable without inventing planned chapters",()=>{
 assert.deepEqual(getSeriesAvailability({chapters:[{title:"plan"}],existingArticleId:"guide"},new Set(["guide"])),{readableCount:1,chapterCount:0,hasExisting:true});
 assert.deepEqual(getSeriesAvailability({chapters:[{articleId:"guide"},{articleId:"guide"}],existingArticleId:"guide"},new Set(["guide"])),{readableCount:1,chapterCount:1,hasExisting:true});
 assert.deepEqual(getSeriesAvailability({chapters:[{}],existingArticleId:"missing"},new Set()),{readableCount:0,chapterCount:0,hasExisting:false});
});

test("full search retains product aliases, task relevance and explicit filters beyond the preview",()=>{
 const rows = [
  {id:"biance-guide",title:"币安注册入金教程",summary:"第一笔买币",categoryId:"crypto",readTime:20},
  {id:"binance-referral",title:"币安补填邀请码",summary:"已有账户补绑",categoryId:"crypto",readTime:5},
  ...Array.from({length:70},(_,index)=>({id:`brand-${index}`,title:`币安操作 ${index}`,summary:"记录",categoryId:"crypto",readTime:10})),
  {id:"other",title:"银行入金",summary:"银行账户",categoryId:"bank",readTime:3},
 ];
 const result = filterArticleLibrary(rows,{query:"BINANCE"});
 assert.equal(result.length,72);
 assert.equal(result[0].id,"biance-guide");
 assert.equal(filterArticleLibrary(rows,{query:"Binance 补填邀请码"})[0].id,"binance-referral");
 assert.equal(filterArticleLibrary(rows,{query:"Binance",sort:"shortest"})[0].id,"binance-referral");
 assert.deepEqual(filterArticleLibrary(rows,{query:"Binance",topic:"bank"}),[]);
});
