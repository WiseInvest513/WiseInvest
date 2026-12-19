import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, examine, invest, publicTarget, review, rulesFor, ticks } from '../scripts/geo-evidence.mjs';
import { template, score, compare } from '../scripts/geo-citations.mjs';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const ppi = cases.find(q => q.id === 'ppi');
const etf = cases.find(q => q.id === '159941');

test('each public question has a unique prompt, evidence and scope', () => {
  for (const key of ['id','prompt','target']) assert.equal(new Set(cases.map(q => q[key])).size, 10);
  for (const q of cases) {
    publicTarget(q.target);
    assert.ok(q.rubric && q.origin && q.scope && q.checks.length);
    if (q.id !== 'limits') assert.ok(q.sources.length);
  }
  for (const value of ['/api/quotes','/account','/dev/preview','/questions/cpi?ref=test','/questions/../questions/cpi'])
    assert.throws(() => publicTarget(invest + value));
  assert.throws(() => publicTarget('https://www.wise-etf.com.example.org/etf/159941'));
});

test('robots permissions have separate purposes, account rules persist', () => {
  const rule = 'User-agent: *\nDisallow: /account$\nDisallow: /account/\nUser-agent: GPTBot\nDisallow: /';
  assert.equal(rulesFor(rule,'GPTBot','/questions/cpi'), 'disallow');
  for (const ua of ['OAI-SearchBot','ChatGPT-User']) {
    assert.equal(rulesFor(rule,ua,'/questions/cpi'), 'allow');
    assert.equal(rulesFor(rule,ua,'/account'), 'disallow');
  }
  assert.equal(rulesFor('<html>login</html>', 'Wise-GEO-Review','/'), 'review');
});

test('only visible body evidence counts, independently of canonical and the response headers', () => {
  const content = '<h1>核心 PPI</h1><p id="task">初值与修订需要不同版本的公报。10.3%</p>';
  const source = '<a href="' + ppi.sources[0] + '">初值原文</a>';
  const head = '<head><link rel="canonical" href="' + ppi.target.split('#')[0] + '"></head>';
  const result = examine(ppi, head + '<main>' + content + '<nav>' + source + '</nav><p data-nosnippet>0.3%</p></main>',
    new Headers({'X-Robots-Tag':'max-snippet:0'}));
  assert.ok(result.canonical && result.anchor && result.restricted);
  assert.ok(result.missing.includes('0.3%') && !result.missing.includes('修订'));
  assert.deepEqual(result.missingSources, ppi.sources);
  const hidden = examine(ppi, '<main>加载中<div hidden>' + content + source + '</div></main>');
  assert.ok(hidden.issue && !hidden.anchor && !hidden.canonical);
  const shown = examine(ppi, '<main>' + content + source + '</main>');
  assert.deepEqual(shown.missingSources, [ppi.sources[1]]);
});

test('the historical PPI example cites both vintages in the correct order of the two series', () => {
  const { marketQuestionTopics } = createTsLoader()('lib/market-question-topics.ts');
  const labels = new Map(marketQuestionTopics.find(topic => topic.slug === 'ppi').sources.map(([title, url]) => [url, title]));
  assert.match(labels.get(ppi.sources[0]), /2026-11-13.*10 月.*初值.*49104.*49116.*0\.3%.*0\.5%/);
  assert.match(labels.get(ppi.sources[1]), /2026-12-15.*10 月.*修订.*49104.*49116.*0\.0%.*0\.4%/);
});

test('the premium calculation needs the product detail, not only a board or API link', () => {
  const q = cases.find(item => item.id === 'premium');
  assert.equal(q.detail, etf.target);
  const check = href => examine(q, '<main><div data-reading-body><a href="' + href + '">最新数据</a></div></main>');
  assert.ok(check(ticks + '/etf').missing.includes('同一产品详情链接'));
  assert.ok(!check(etf.target).missing.includes('同一产品详情链接'));
});

test('different quote and NAV dates are recorded separately and absent fields flag a review', () => {
  const html = '<main><h1>159941</h1>场内价格 1.00 元（2026-12-18）基金净值 0.99（2026-12-17）</main>';
  assert.deepEqual(examine(etf,html).dates, { 场内价格:'2026-12-18', 基金净值:'2026-12-17' });
  assert.ok(examine(etf,html.replace('2026-12-17','未知')).missing.includes('基金净值日期'));
});

test('comparison links in visible text do not establish provenance for the current product', () => {
  const q = cases.find(item => item.id === '513100');
  const data = {
    '@type': 'WebPage', url:q.target,
    about:{ '@type':'InvestmentFund', name:'国泰', identifier:q.id },
    citation:[{ '@type':'CreativeWork', url:q.productSource }],
    isBasedOn:{ '@type':'DataFeed', url:ticks + '/api/daily-board' },
  };
  const check = (page, dates = true) => examine(q,
    '<head><script type="application/ld+json">' + JSON.stringify(page) + '</script></head>' +
    '<main><h1>国泰 513100</h1>纳斯达克100 159941' +
    (dates ? '场内价格 1.00 元（2026-12-18）基金净值 0.99（2026-12-17）' : '场内价格和基金净值待确认') +
    q.sources.map(s => '<a href="' + s + '">资料</a>').join('') + '</main>');
  assert.deepEqual(check(data).missing, []);
  assert.ok(check({ ...data, about:{...data.about, identifier:'159941'} }).missing.includes('本产品名称与代码标注'));
  assert.ok(check({ ...data, citation:[...data.citation, { '@type':'CreativeWork', url:etf.productSource }] })
    .missing.includes('本产品独立资料引用'));
  assert.ok(check({ ...data, isBasedOn:null }).missing.includes('行情看板来源'));
  assert.ok(check(data, false).missing.includes('无完整日期时仍声称有行情来源'));
});

test('never follow the sitemap or untrusted links, stop on rate limit and respect denied targets', async () => {
  const fetched = [];
  const result = await review({ read: async url => {
    const { origin, pathname } = new URL(url);
    if (pathname === '/robots.txt') return { text: 'User-agent: *\nDisallow: /etf/\nDisallow: /hold/\nDisallow: /today/' };
    if (pathname === '/sitemap.xml') return { text: '<urlset><url><loc>' + origin + '/other</loc></url></urlset>' };
    fetched.push(url);
    throw Object.assign(Error('rate limited'),{ status:429 });
  }});
  assert.deepEqual(fetched, [ppi.target.split('#')[0]]);
  assert.ok(result.sites[0].stopped);
  assert.equal(result.sites[1].rows[0].status, undefined);
});

function sample() {
  return { ...template(), provider: 'fixture', model: 'test', runAt: '2026-12-19T08:00:00Z' };
}
const reviewed = { url: etf.target, cited: true, note:'测试夹具，仅测打分逻辑', fact:true, date:true, source:true, scope:true };
test('paired comparison reports changes by prompt and site without inventing losses or traffic', () => {
  const a = sample();
  const b = { ...sample(), runAt: '2026-12-26T08:00:00Z' };
  const answer = (run, id, links) => Object.assign(run.answers.find(q => q.id === id), { status:'answered', links });
  answer(a, etf.id, [{ ...reviewed, date: false }]);
  answer(b, etf.id, [reviewed, reviewed]);
  answer(a, ppi.id, [{ ...reviewed, url: ppi.target, fact: null }]);
  answer(b, ppi.id, []);
  answer(a, 'limits', [reviewed]);
  b.answers.find(q => q.id === 'limits').status = 'failed';
  answer(b, 'pce', [reviewed]);
  b.answers.reverse();
  const result = compare(a, b);
  assert.equal(result.paired, 2);
  assert.equal(result.excluded.length, 8);
  assert.ok(result.excluded.includes('limits') && result.excluded.includes('pce'));
  assert.deepEqual(result.changes.ticks.correct, { before:0, after:1, gained:[etf.id], lost:[] });
  assert.deepEqual(result.changes.ticks.incorrect.lost, [etf.id]);
  assert.deepEqual(result.changes.invest.pending.lost, [ppi.id]);
  assert.deepEqual(result.changes.either.cited, { before:2, after:1, gained:[], lost:[ppi.id] });
  assert.equal(result.visits, undefined);
});

test('incompatible measurements are rejected and a missing denominator stays unknown', () => {
  const a = sample();
  const b = { ...sample(), runAt: '2026-12-26T08:00:00Z' };
  a.answers[0].status = b.answers[1].status = 'answered';
  assert.equal(compare(a, b).changes, null);
  for (const key of ['provider', 'locale', 'model', 'mode']) {
    assert.throws(() => compare(a, { ...b, [key]: 'assisted' }), /相同/);
  }
  assert.throws(() => compare(b, a), /时间/);
});

test('empty data, a failed attempt and a genuine zero have distinct representations', () => {
  assert.equal(score(template()).totals, null);
  const run = sample();
  run.answers[0].status = 'failed';
  run.answers[1].status = 'answered';
  const result = score(run);
  assert.equal(result.failed, 1);
  assert.equal(result.untested, 8);
  assert.equal(result.answered, 1);
  assert.equal(result.totals.either.cited, 0);
  assert.equal(result.visits, null);
});

test('mention, link, intended page and supported citation are independent and deduplicated by prompt', () => {
  const run = sample();
  const a = run.answers.find(q => q.id === etf.id);
  Object.assign(a, { status:'answered', mentions:['invest'], links:[
    { url:invest + '/articles/etf/qdii-premiums', cited:false },
    { ...reviewed, url:ticks + '.example.com/etf/159941', fact:false },
    { ...reviewed, url:etf.target + '?utm_source=test#prices' }, reviewed,
  ] });
  const { totals } = score(run);
  assert.equal(totals.invest.mentions, 1);
  assert.equal(totals.invest.linked, 1);
  assert.equal(totals.invest.targetLinked, 0);
  assert.equal(totals.invest.cited, 0);
  assert.equal(totals.ticks.mentions, 0);
  assert.equal(totals.ticks.targetLinked, 1);
  assert.equal(totals.either.linked, 1);
  assert.equal(totals.either.correct, 1);
  a.links.push({ ...reviewed, date:null });
  assert.equal(score(run).totals.ticks.pending, 1);
  a.links.push({ ...reviewed, scope:false });
  assert.equal(score(run).totals.ticks.incorrect, 1);
  assert.equal(score(run).totals.ticks.correct, 0);
});

test('no citation without a note, no rewording during a run, no unfiltered visit attribution', () => {
  const run = sample();
  const a = run.answers[0];
  Object.assign(a,{ status:'answered', links:[{...reviewed,note:''}] });
  assert.throws(() => score(run), /脱敏/);
  a.links = [];
  run.visits = { from:run.runAt, to:'2026-12-20T08:00:00Z', source:'fixture', invest:0, ticks:null };
  assert.throws(() => score(run), /排除/);
  run.visits.excludedBotsAndTests = true;
  assert.equal(score(run).visits.invest, 0);
  assert.equal(score(run).visits.ticks, null);
  a.prompt = '提示了品牌的新问题';
  assert.throws(() => score(run), /题目/);
});
