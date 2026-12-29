import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({
  './question-search': { QuestionSearch: () => null },
  './questions.module.css': {}, './topic.module.css': {}, './market-connections.module.css': {},
  './vip-benefits-card.module.css': {}, './vip-entry.module.css': {}, './overview.module.css': {},
});
const { directory, letterGroup, searchQuestions, sortedTerms } = load('lib/question-directory.ts');
const { featuredQuestions } = load('lib/question-highlights.ts');
const { getArticleTaxonomy, primaryArticleDomains } = load('lib/article-taxonomy.ts');
const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
const { platforms } = load('lib/platforms.ts');
const { questionTopics } = load('lib/question-topics.ts');
const { questionKeywords } = load('lib/question-keywords.ts');
const { questionMarketLinks } = load('lib/question-markets.ts');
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
    for (const [question, answer, aliases] of topic.questions) {
      for (const prompt of [question, ...(aliases ?? [])]) {
        const result = searchQuestions(prompt);
        assert.equal(result.exact?.id, topic.term, prompt);
        assert.equal(result.matched?.answer, answer, prompt);
      }
    }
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

test('reader keywords, natural questions and the subject index lead to the same full entries', async () => {
  const subjects = sortedTerms.filter(term => !term.product);
  const expectedGuides = {
    ppi: 'VIP002', cpi: 'VIP002', pce: 'VIP002', 'retail-sales': 'VIP002',
    'free-cash-flow': 'us-earnings-reading', capex: 'us-earnings-reading',
  };
  for (const [slug, guideId] of Object.entries(expectedGuides)) {
    const topic = questionTopics.find(t => t.slug === slug);
    assert.equal(topic?.term, 'concept-' + slug, slug);
    assert.equal(topic.guideId, guideId, slug);
    assert.ok(questionKeywords.some(entry => entry.slug === slug), slug);
  }
  for (const { slug, aliases } of questionKeywords) {
    const topic = questionTopics.find(t => t.slug === slug);
    const index = subjects.findIndex(term => term.id === topic.term);
    assert.ok(index >= 0, slug);
    const href = 'href="/questions/' + slug + '"';
    const html = await render({ view: 'terms', kind: 'subject', page: String(1 + Math.floor(index / 12)) });
    assert.ok(html.includes(href), slug);
    for (const q of [topic.title, ...aliases, ...aliases.map(alias => '请问' + alias + '是什么意思？')]) {
      const { exact, items } = searchQuestions(q);
      assert.equal(exact?.id, topic.term, q);
      assert.equal(items[0]?.id, topic.guideId, q);
    }
    const result = await render({ q: aliases[0] });
    assert.ok(result.includes(href) && result.includes(getArticleRoute({ id: topic.guideId })), slug);
  }
  for (const q of ['Ｃ２Ｃ安全吗？', 'C2C安全吗', 'P2P 安全吗', 'C2 C 安不安全', 'P2P 买币是否安全', 'C2C买币安不安全？']) {
    const result = await render({ q });
    assert.match(result, /银行转账仍由买卖双方核实/);
    assert.match(result, /href="\/questions\/c2c"/);
  }
  assert.equal(searchQuestions('如何理解 ＰＰＩ？').exact?.id, 'concept-ppi');
  assert.equal(searchQuestions('自由现金流怎么看').exact?.id, 'concept-free-cash-flow');
  for (const [q, slug] of [
    ['美国 PPI 是什么', 'ppi'], ['美国 CPI 怎么看', 'cpi'], ['核心 PCE 是什么意思', 'pce'],
    ['美国零售销售额', 'retail-sales'], ['自由现金流怎么算', 'free-cash-flow'], ['CapEx 对 FCF 的影响', 'capex'],
  ]) {
    assert.equal(searchQuestions(q).exact?.id, 'concept-' + slug, q);
    assert.ok((await render({ q })).includes('href="/questions/' + slug + '"'), q);
  }
  assert.equal(searchQuestions('消费者价格指数和 PPI 有什么区别').matched.answer,
    searchQuestions('PPI 和 CPI 有什么区别').matched.answer);
  assert.equal(searchQuestions('PPI 与 CPI 有何区别').matched.answer,
    searchQuestions('CPI 跟 PPI 有什么区别').matched.answer);
  for (const term of ['CTO', 'CPA', 'PPS', 'PC']) {
    assert.equal(searchQuestions(term + ' 是什么').exact, undefined);
  }
  assert.equal(searchQuestions('资本支出和折旧有什么区别').matched.answer,
    searchQuestions('资本开支和折旧的区别').matched.answer);
  assert.equal(searchQuestions('核心 PCE 怎么看').matched.answer, searchQuestions('核心 PCE').matched.answer);
  assert.equal(searchQuestions('FCFX').exact, undefined);
});

test('old cash links and existing earnings articles survive the new concept pages', async () => {
  const old = await render({ view: 'terms', term: 'concept-cash' });
  assert.match(old, /href="\/questions\/free-cash-flow"/);
  assert.ok(old.includes(getArticleRoute({ id: 'amazon-business-earnings' })));
  assert.equal(sortedTerms.filter(t => t.aliases.includes('自由现金流')).length, 1);
  assert.ok(ids('CapEx').includes('microsoft-ai-earnings'));
  assert.ok(ids('资本开支').includes('ai-capex-chain-map'));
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
    assert.equal((article.match(/data-vip-benefits-card=/g) ?? []).length, ['crs', 'c2c'].includes(t.slug) ? 0 : 1, t.slug);
    if (!['crs', 'c2c'].includes(t.slug)) {
      const card = article.slice(article.indexOf('data-vip-benefits-card='));
      assert.ok(article.indexOf('data-vip-benefits-card=') > article.indexOf('market-connections-heading'));
      assert.match(card, /参考价值.*999U/s);
      for (const benefit of ['专属群聊', '市场投研', '研究工具']) assert.ok(card.includes(benefit));
      assert.match(card, /href="\/vip\/apply"/);
      assert.match(card, /合作渠道条件.*账户核验/);
      assert.match(card, /aria-expanded="false"/);
    }
    assert.equal((article.match(/<h1>/g) ?? []).length, 1);
    assert.match(article, /作者：WiseInvest/);
    assert.match(article, /href="\/questions\?view=terms"/);
    assert.match(article, /action="\/questions"/);
    assert.doesNotMatch(article, /preview-terms|样稿/);
    for (const [, id] of article.matchAll(/href="#([^"]+)"/g)) assert.ok(article.includes('id="' + id + '"'));
    for (const [q, a] of t.questions) assert.ok(article.includes(q) && article.includes(a));
    if (t.slug === 'c2c') {
      assert.equal((article.match(/aria-pressed=/g) ?? []).length, 3);
      assert.ok(article.includes(getArticleRoute({ id: 'okx-c2c-buy-usdt' }) + '#h-6'));
    }
    if (t.slug === 'ppi') {
      assert.equal((article.match(/aria-pressed=/g) ?? []).length, 2);
      assert.match(article, /历史示例/);
      const lead = questionMarketLinks(t.slug).records.find(record => record.kind.startsWith('手记'));
      const body = article.split('</article>')[0];
      if (lead) assert.ok(body.includes('href="' + lead.href + '"'));
      else assert.doesNotMatch(body, /阅读 PPI 市场手记/);
    }
    assert.ok(home.includes('href="/questions/' + t.slug + '"'));
    assert.ok(article.includes(t.title) && article.includes(t.answer));
    assert.ok(t.sources.every(([,url]) => article.includes(url)));
    assert.match(article, /BreadcrumbList/);
    assert.ok(article.includes(t.guideLabel) && article.includes(getArticleRoute({ id: t.guideId })));
    assert.ok(article.includes(directory.terms.get(t.term).items[0].href));
    if (['crs', 'c2c'].includes(t.slug)) {
      assert.doesNotMatch(article, /market-connections-heading/);
    } else {
      const { records, calendar, tool } = questionMarketLinks(t.slug);
      assert.ok(article.indexOf('market-connections-heading') > article.indexOf(t.guideLabel));
      for (const { href } of [...records, calendar, tool]) {
        assert.ok(article.includes('href="' + href.replaceAll('&', '&amp;') + '"'), href);
      }
    }
  }
});

test('each featured question has a visible answer and a crawlable destination matching the collection schema', async () => {
  const home = await render();
  assert.equal((home.match(/data-vip-benefits-card="questions"/g) ?? []).length, 1);
  assert.ok(home.indexOf('data-vip-benefits-card') > home.indexOf('查找平台'));
  for (const filters of [{ view: 'terms' }, { view: 'all' }, { q: 'ETF' }]) {
    assert.doesNotMatch(await render(filters), /data-vip-benefits-card/);
  }
  const rows = [...home.matchAll(/<article data-domain="([^"]+)"[^>]*>(.*?)<\/article>/gs)];
  const schema = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const actions = load('lib/question-shortcuts.ts').questionShortcuts('');
  assert.equal(rows.length, featuredQuestions.length + 2);
  assert.doesNotMatch(home, /aria-label="问题直达"/);
  assert.equal((home.match(/data-quick="/g) ?? []).length, actions.length);
  for (const action of actions) {
    assert.equal((home.match(new RegExp('data-quick="' + action.id + '"', 'g')) ?? []).length, 1);
    assert.equal(rows.map(row => row[2]).join('').split('href="' + action.href.replaceAll('&','&amp;') + '"').length, 2);
    const matches = await render({ q: action.question });
    assert.equal(matches.match(/data-quick="([^"]+)"/)?.[1], action.id);
    assert.match(matches, /aria-label="匹配的问答"/);
  }
  const urls = new Set(load('app/sitemap.ts').default().map(row => row.url));
  const entries = schema.mainEntity.itemListElement;
  assert.equal(entries.length, rows.length);
  let previous = -1;
  featuredQuestions.forEach(({ term, question, answer, link, href }) => {
    const i = rows.findIndex(row => row[2].includes(question));
    assert.ok(i > previous);
    previous = i;
    const [,domain, body] = rows[i];
    assert.equal(directory.terms.get(term).domain, domain);
    assert.ok(body.includes(question) && body.includes(answer) && body.includes(link));
    assert.ok(body.includes('href="' + href + '"'));
    assert.doesNotMatch(body, /href="\/[^"]*\?/);
    assert.equal(entries[i].name, question);
    assert.equal(entries[i].url, siteConfig.url(href));
    assert.ok(urls.has(entries[i].url), href);
  });
  for (const id of ['limits','earnings']) {
    const action = actions.find(a => a.id === id);
    const i = rows.findIndex(row => row[2].includes(action.question));
    assert.ok(i >= 0 && rows[i][2].includes(action.answer));
    assert.equal(entries[i].name, action.question);
    assert.equal(entries[i].url, action.href);
  }
  assert.match(home, /关键词速查/);
  assert.match(home, /查找平台/);
});
