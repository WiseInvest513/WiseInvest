import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { search } = load("lib/mcp/research.ts");
const { WISE } = load("lib/mcp/core.ts");
const { publicArticles } = load("lib/mcp/public-articles.ts");
const { getArticleIdByPath } = load("lib/article-routes.ts");
const question = "2026 年还有什么方式可以进行资金出入金？这整套体系，以及资金出入金 C2C 安不安全？";

test("已汇出未入账时，先查汇款跟踪章节，保留对应的资金地图与券商教程", async () => {
  const result = await search.run({ query: "用 Wise 给盈透入金，银行说转账成功，但账户里还没有钱，怎么查是哪一步卡住了？" });
  const { guides, lessons, funding } = result.data;
  assert.equal(guides[0].articleId, "us-stock-money-status");
  assert.match(guides[0].sectionTitle, /没有按预期到账/);
  assert.match(guides[0].excerpt.text, /银行已扣款.*交易编号/);
  assert.match(result.summary, /核对.*汇款/);
  assert.ok(guides.some(g=>g.articleId==="IBKR"));
  assert.ok(funding.some(f=>f.id==="broker"));
  assert.deepEqual(lessons.map(l=>l.id), ["stocks-funding"]);
  assert.ok(!guides.some(g=>g.articleId.startsWith("crypto-")));
  const chapter = await search.run(guides[0].readSection);
  assert.match(chapter.data.passages[0].text, /券商显示已收款但待处理/);
  const changed = await search.run({query:"给券商汇款后迟迟未到账，在哪查款？",limit:1});
  assert.equal(changed.data.guides[0].articleId, guides[0].articleId);
  assert.doesNotMatch((await search.run({query:"怎么给盈透入金？"})).summary,/重复汇款/);
});

test("one natural question joins multiple directions, real reading material and source-backed caveats", async () => {
  const res = await search.run({query:question});
  assert.match(res.summary,/券商入金/);
  assert.match(res.summary,/平台法币提现/);
  assert.match(res.summary,/托管.*数字资产.*银行转账/);
  assert.match(res.summary,/实际入账/);
  assert.match(res.warnings.join(" "),/中国内地/);
  assert.match(res.data.clarify,/地区.*账户.*币种/);
  for (const path of ["/questions/c2c", "/roadmap/fund-flow", "www.csrc.gov.cn/", "www.okx.com/"]) {
    assert.ok(res.sources.some(s=>s.url.includes(path)), path);
  }
  const ids = res.data.guides.map(g=>g.articleId);
  assert.deepEqual(new Set(ids.slice(0,3)),new Set(["bank-broker-funding-details","crypto-c2c-freeze","crypto-selling-and-cashout"]));
  for (const hit of res.data.guides.slice(0,3)) {
    const reading = await search.run(hit.read);
    assert.equal(reading.data.articleId, hit.articleId);
    assert.ok(hit.excerpt.text.length>30);
    assert.equal(reading.data.scope, "article");
    assert.equal(reading.data.passages.length, 7);
    assert.ok(hit.excerpt.text.length <= 220);
    const chapter = (await search.run(hit.readSection)).data;
    assert.equal(chapter.scope, "section");
    const text = chapter.passages[0]?.text ?? chapter.introduction;
    assert.equal(text.slice(hit.excerpt.offset, hit.excerpt.offset + hit.excerpt.text.length), hit.excerpt.text);
    assert.equal(chapter.passages[0]?.url ?? chapter.url, hit.excerpt.url);
    assert.ok(reading.data.related.length);
  }
  const full = await search.run(res.data.moreFunding);
  assert.equal(full.data.otherRoutes.length,0);
  assert.equal(full.data.guides.length,0);
  assert.deepEqual(full.data.funding.map(a=>a.url), [...res.data.funding,...res.data.otherRoutes].map(a=>a.url));
  for (const next of res.data.followUps) assert.ok((await search.run({query:next})).data.guides.length, next);
});

test("bank and exchange directions retain their own limits, not unrelated examples", async () => {
  const get = async query => (await search.run({query})).data;
  const risk = await get("C2C 安不安全？");
  assert.deepEqual(risk.funding, []);
  assert.equal(risk.guides[0].articleId, "crypto-c2c-freeze");
  assert.match((await search.run({query:"Wise 能不能转到海妖"})).summary, /不支持|禁止/);
  const wise = await get("从 Wise 到 IBKR，资金地图上有哪些核对项？");
  assert.ok(!wise.guides.some(g => g.articleId.startsWith("crypto-")));
  assert.ok(wise.funding.some(r=>r.url.includes("leg=wise-ibkr")));
  const broker = await get("券商出金");
  assert.ok(broker.funding[0].url.includes("direction=back"));
  assert.ok(!broker.guides.some(g=>g.articleId === "bank-broker-funding-details"));
  const exit = await get("卖币提现");
  assert.equal(exit.guides[0].articleId, "crypto-selling-and-cashout");
  assert.ok(!exit.funding.some(r=>r.id==="broker"));
  const transfer = await get("2026 年还有什么方式可以进行资金出入金？");
  assert.ok(transfer.guides.length && transfer.funding.length);
  const c2c = await get("怎么注册 OKX 并用 C2C 入金，安全吗？");
  assert.ok(c2c.guides.some(g=>g.articleId==="okx-guide"));
  assert.ok(c2c.guides.some(g=>g.articleId==="crypto-c2c-freeze"));
});

test("the user can ask for two registrations and follow articles across topics without credentials", async () => {
  const {data} = await search.run({query:"币安和 OKX 怎么注册？先核对哪些资格？"});
  assert.deepEqual(new Set(data.guides.slice(0,2).map(g=>g.articleId)), new Set(["biance-guide","okx-guide"]));
  for (const g of data.guides.slice(0,2)) {
    const doc = await search.run(g.read);
    assert.ok(doc.data.passages.length && doc.data.guide.prepare);
    const next = await search.run({articleId: doc.data.related[0].articleId});
    assert.ok(next.data.passages.length);
    assert.ok(next.data.url.startsWith(WISE + "/articles/"));
  }
  for (const q of ["币安注册","OKX 注册"]) {
    assert.ok(!(await search.run({query:q})).data.guides.some(g=>/邀请码|补绑/.test(g.title)));
  }
  const missing = await search.run({query:"外星探险队穿什么运动鞋"});
  assert.deepEqual(missing.data.results, []);
});

test("source links only accompany public passages and never provide affiliate redirect parameters", async () => {
  const result = await search.run({ articleId:"crypto-c2c-funding" });
  assert.ok(result.data.references.some(s=>s.title.includes("交易政策")&&s.url.startsWith("https://www.binance.com/")));
  for(const [articleId,article] of publicArticles()){
    let args = { articleId };
    while (args) {
      const doc=await search.run(args);
      for(const ref of doc.data.references){
        const {title,url} = ref;
        if (ref.articleId) {
          assert.equal(new URL(url).origin, WISE);
          assert.equal(getArticleIdByPath(new URL(url).pathname), ref.articleId);
          assert.ok(publicArticles().has(ref.articleId));
        } else assert.ok(article.content.includes(url) || article.content.includes(decodeURI(url)), title);
        assert.doesNotMatch(url,/\?|#|\/referral\/|partner\.|invite\./);
        assert.ok(doc.sources.some(s=>s.url===url));
      }
      args = doc.data.nextPage;
    }
  }
});

test("the combined reader fails closed on bad ids, invalid pages, arbitrary paths and empty queries", async () => {
  for (const args of [{},{query:"   "},{query:"?"},{query:"a".repeat(241)},{articleId:"../secret"},{articleId:"missing"},{kind:"catalog",page:0},{kind:"catalog",query:"注册"},{kind:"catalog",page:999},{page:1,query:"开户"},
    {articleId:"IBKR",kind:"product"},{articleId:"IBKR",section:-1},{articleId:"IBKR",page:999},{articleId:"IBKR",section:999},{section:2,query:"入金"}]) {
    await assert.rejects(search.run(args));
  }
  const {data} = await search.run({articleId:"crypto-selling-and-cashout",section:4});
  assert.equal(data.passages.length,1);
  assert.match(data.passages[0].text,/银行明细里却只有上一次的同额入账/);
  assert.ok(data.sections.some(s=>s.section===4 && s.url.endsWith("#h-3")));
  assert.match(data.guide.prepare,/所在地/);
});

test("the anonymous directory paginates metadata only and every listed article has a working full read", async () => {
  let args = { kind: "catalog", limit: 11 };
  const ids = new Set();
  while (args) {
    const { data } = await search.run(args);
    assert.equal(data.total, publicArticles().size);
    assert.ok(data.guides.length <= 11);
    for (const guide of data.guides) {
      assert.deepEqual(Object.keys(guide).sort(), ["articleId", "date", "published", "read", "revision", "title", "updated", "url"]);
      assert.equal(guide.date, guide.updated || guide.published);
      assert.ok(!ids.has(guide.articleId));
      ids.add(guide.articleId);
      const article = (await search.run(guide.read)).data;
      assert.match(guide.revision, /^[a-f0-9]{32}$/);
      assert.equal(guide.revision, article.revision);
      assert.equal(article.scope, "article");
      assert.equal(article.title, guide.title);
      assert.equal(article.url, guide.url);
      assert.ok(article.introduction || article.passages.length);
    }
    args = data.nextPage;
  }
  assert.deepEqual(ids, new Set(publicArticles().keys()));
});

test("catalogue continuation detects a deployment change without breaking older page requests", async () => {
  const { data } = await search.run({ kind: "catalog", limit: 1 });
  assert.match(data.revision, /^[a-f0-9]{32}$/);
  assert.equal(data.nextPage.revision, data.revision);
  await assert.rejects(search.run({ ...data.nextPage, revision: "0".repeat(32) }), /目录已更新/);
  await assert.rejects(search.run({ query: "开户", revision: data.revision }), /版本号仅用于/);
  assert.equal((await search.run({ kind: "catalog", page: 2 })).data.revision, data.revision);
});

test("exact article titles take precedence over a broader intent", async () => {
  for (const [id, article] of publicArticles()) {
    const result = await search.run({ query: article.title, kind: "article", limit: 1 });
    assert.equal(result.data.guides[0]?.articleId, id, article.title);
  }
});

test("a later chapter can be found directly and used to switch back to the full text", async () => {
  const articleId = "crypto-selling-and-cashout";
  const query = "银行明细里却只有上一次的同额入账";
  const hit = (await search.run({query})).data.guides[0];
  assert.equal(hit.articleId, articleId);
  assert.equal(hit.readSection.section, 4);
  assert.match(hit.excerpt.text, /同额入账/);
  const {data} = await search.run({articleId, query});
  assert.equal(data.scope, "matches");
  assert.equal(data.passages[0].section, 4);
  const full = (await search.run(data.fullRead)).data;
  assert.match(full.passages[4].text, /194 USD/);
  assert.equal((await search.run({articleId, section:0})).data.introduction, full.introduction);
});

test("specific registration text remains discoverable even in referral guides", async () => {
  const query = "复制只会更新手机剪贴板里的内容。打开本次注册表单";
  const hit = (await search.run({query})).data.guides[0];
  assert.equal(hit.articleId, "okx-referral-code");
  assert.equal(hit.readSection.section, 6);
  assert.ok(hit.excerpt.text.includes(query));
});
