import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({
  './question-search': { QuestionSearch: () => null },
  './questions.module.css': {}, '../questions.module.css': {},
});
const { directory, letterGroup, searchQuestions, sortedTerms } = load('lib/question-directory.ts');
const { featuredQuestions } = load('lib/question-highlights.ts');
const { getArticleTaxonomy, primaryArticleDomains } = load('lib/article-taxonomy.ts');
const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
const { platforms } = load('lib/platforms.ts');
const { questionTopics } = load('lib/question-topics.ts');
const { siteConfig } = load('lib/config.ts');
const page = load('app/questions/page.tsx');
const topicPage = load('app/questions/[slug]/page.tsx');
const props = (params = {}) => ({ searchParams: Promise.resolve(params) });
const render = async params => renderToStaticMarkup(await page.default(props(params)));
const ids = q => searchQuestions(q).items.map(item => item.id);

test('the directory indexes published tutorials in the five domains once, using their canonical links', () => {
  const published = getAllArticles().filter(a => primaryArticleDomains.some(d => d.id === getArticleTaxonomy(a.id)?.domainId));
  assert.deepEqual(directory.items.map(q => q.id).sort(), published.map(a => a.id).sort());
  for (const item of directory.items) {
    assert.equal(item.href, getArticleRoute({ id: item.id }));
    assert.ok(item.question && item.solution);
    assert.ok(!('content' in item));
    assert.ok(item.terms.every(key => directory.terms.get(key).items.includes(item)));
  }
  assert.deepEqual(sortedTerms.flatMap(t => t.product ? [t.product.slug] : []).sort(), platforms.map(p => p.slug).sort());
  for (const term of sortedTerms) {
    assert.ok(term.items.length && term.letters.length, term.id);
    assert.equal(new Set(term.items).size, term.items.length, term.id);
    assert.equal(searchQuestions(term.label).exact?.id, term.id);
  }
});

test('Chinese and English names, common questions and intent searches reach the right guides', () => {
  for (const name of ['ＢＩＮＡＮＣＥ', 'Binance', 'Biance']) assert.deepEqual(ids(name), ids('币安'));
  assert.equal(searchQuestions('什么是 Crypto？').exact.id, 'crypto-basics');
  assert.equal(searchQuestions('请问 CRS 到底值不值得关注？').exact.id, 'topic-crs');
  assert.deepEqual(ids('P2P'), ids('C2C'));
  assert.deepEqual(ids('什么是共同申报准则'), ids('CRS'));
  for (const { term, question } of featuredQuestions) assert.equal(searchQuestions(question).exact.id, term);
  for (const topic of questionTopics) {
    for (const [prompt] of topic.questions) assert.equal(searchQuestions(prompt).exact.id, topic.term);
  }
  assert.equal(ids('BIT 美股靠谱吗')[0], 'bit-comparison');
  assert.equal(ids('币安手续费')[0], 'binance-fee');
  assert.equal(ids('币安邀请码补填')[0], 'binance-referral');
  assert.equal(searchQuestions('BIT').exact.product.slug, 'bit');
  for (const key of ['Gate', 'Bybit']) {
    const card = key + ' Card';
    assert.equal(searchQuestions(card).exact.product.slug, key.toLowerCase() + '-card');
    assert.ok(ids(key).every(id => !ids(card).includes(id)));
  }
  assert.deepEqual(ids('？？'), []);
});

test('specific questions lead to their existing guides, including terminology and order support', async () => {
  assert.deepEqual(ids('C2C是什么意思？'), ids('P2P'));
  for (const [query, id] of [
    ['BIT 美股有哪些风险？', 'bit-comparison'], ['C2C买币', 'crypto-c2c-funding'],
    ['币安怎么注册', 'biance-guide'], ['C2C 已付款未放币', 'binance-p2p-payment-appeal'],
    ['ChatGPT 账单地址怎么填', 'chatgpt-how-to-subscribe'], ['ETF 净申购', 'etf-how-it-works'],
    ['CRS 会交换哪些信息', 'us-accounts-crs'],
  ]) {
    assert.equal(ids(query)[0], id, query);
    assert.ok((await render({ q: query })).includes(getArticleRoute({ id })));
  }
  const risk = await render({ q: 'BIT 美股有哪些风险' });
  assert.match(risk, /综合账户下谁负责清算和托管/);
  assert.doesNotMatch(risk, /为什么美股购买力没变/);
  assert.match(await render({ q: 'ChatGPT 账单地址怎么填' }), /发卡行给这张卡登记的账单地址/);
});

test('searching a follow-up question gives its specific answer and the original tutorial title', async () => {
  assert.equal(ids('ETF 怎么选')[0], 'etf-major-products');
  assert.match((await render({ q: 'C2C 买币安全吗' })), /银行转账仍由买卖双方核实/);
  assert.match((await render({ q: '税务编号' })), /当地签发的税务编号/);
  for (const topic of questionTopics) {
    for (const [q, answer] of topic.questions) {
      const html = await render({ q });
      assert.ok(html.includes(q) && html.includes(answer), q);
      assert.equal(ids(q)[0], topic.guideId);
      assert.ok(html.includes(directory.items.find(item => item.id === topic.guideId).title));
    }
  }
});

test('filters, pagination and return links work for pinyin, platforms and scoped results', async () => {
  assert.deepEqual(['币','港','基','美','数','证','300'].map(letterGroup), ['A–D','E–H','I–L','M–P','Q–T','U–Z','0–9']);
  const index = await render({ view: 'terms', kind: 'platform', letter: 'A–D' });
  assert.match(index, /币安 Binance/);
  assert.doesNotMatch(index, /topic-crs/);
  const second = await render({ view: 'terms', kind: 'platform', page: '2' });
  const links = [...second.matchAll(/&amp;term=([\w-]+)&amp;fromPage=2/g)];
  assert.equal(links.length, 12);
  const detail = await render({ view: 'terms', kind: 'platform', term: links[0][1], fromPage: '2' });
  assert.match(detail, /href="\/questions\?view=terms&amp;kind=platform&amp;page=2"/);
  const result = await render({ q: 'binance' });
  assert.match(result, /href="\/platforms\/binance"/);
  assert.match(result, /账号注册/);
  assert.equal((result.match(/<details/g) ?? []).length, 6);
  assert.match(result, /href="\/questions\?q=binance&amp;page=2"/);
  assert.match(await render({ domain: 'etf', q: 'binance' }), /在所有领域查找/);
  assert.match(await render({ q: '无此关键词' }), /当前范围内没有匹配项/);
});

test('only the landing page and reviewed explanations get new sitemap URLs', async () => {
  const canonical = siteConfig.url('/questions');
  assert.equal((await page.generateMetadata(props())).robots.index, true);
  for (const query of [{ q: 'CRS' }, { view: 'terms' }, { domain: 'etf' }, { term: 'topic-binance' }, { page: '2' }]) {
    const metadata = await page.generateMetadata(props(query));
    assert.deepEqual(metadata.robots, { index: false, follow: true });
    assert.equal(metadata.alternates.canonical, canonical);
  }
  const home = await render();
  assert.match(home, /CollectionPage/);
  assert.equal(directory.terms.get('topic-usstocks').domain, 'us-stocks');
  assert.equal(topicPage.dynamicParams, false);
  assert.deepEqual(topicPage.generateStaticParams(), questionTopics.map(({ slug }) => ({ slug })));
  const urls = load('app/sitemap.ts').default().map(entry => entry.url);
  assert.ok(urls.includes(siteConfig.url('/platforms/questions')));
  assert.deepEqual(urls.filter(url => url.startsWith(canonical)).sort(), [canonical, ...questionTopics.map(t => canonical + '/' + t.slug)].sort());
  for (const t of questionTopics) {
    const input = { params: Promise.resolve({ slug: t.slug }) };
    assert.equal((await topicPage.generateMetadata(input)).alternates.canonical, canonical + '/' + t.slug);
    const article = renderToStaticMarkup(await topicPage.default(input));
    assert.ok(home.includes('href="/questions/' + t.slug + '"'));
    assert.ok(article.includes(t.title) && article.includes(t.answer));
    assert.ok(t.sources.every(([,url]) => article.includes(url)));
    assert.match(article, /BreadcrumbList/);
    assert.ok(article.includes(t.guideLabel) && article.includes(getArticleRoute({ id: t.guideId })));
    assert.ok(article.includes(directory.terms.get(t.term).items[0].href));
  }
});

test('each featured question has a visible answer and a crawlable destination matching the collection schema', async () => {
  const home = await render();
  const rows = [...home.matchAll(/<article data-domain="([^"]+)"[^>]*>(.*?)<\/article>/gs)];
  const schema = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(rows.length, featuredQuestions.length);
  const urls = new Set(load('app/sitemap.ts').default().map(row => row.url));
  const entries = schema.mainEntity.itemListElement;
  assert.equal(entries.length, rows.length);
  featuredQuestions.forEach(({ term, question, answer, link, href }, i) => {
    const [,domain, body] = rows[i];
    assert.equal(directory.terms.get(term).domain, domain);
    assert.ok(body.includes(question) && body.includes(answer) && body.includes(link));
    assert.ok(body.includes('href="' + href + '"'));
    assert.doesNotMatch(body, /href="[^"]*\?/);
    assert.equal(entries[i].name, question);
    assert.equal(entries[i].url, siteConfig.url(href));
    assert.ok(urls.has(entries[i].url), href);
  });
  assert.match(home, /关键词速查/);
  assert.match(home, /查找平台/);
});

test('开户准备、券商 CRS 和股息申报分别定位到对应教程', () => {
  assert.equal(ids('华美银行地址证明')[0], 'east-west-bank-guide');
  assert.equal(ids('华美银行开户材料')[0], 'east-west-bank-guide');
  assert.equal(ids('美国券商 CRS')[0], 'us-stock-bank-routes');
  assert.equal(ids('美股股息申报')[0], 'foreign-stock-income-records');
});
