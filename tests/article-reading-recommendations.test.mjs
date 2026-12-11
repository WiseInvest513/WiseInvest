import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';
const { getAllArticles, toArticleListItem } = load('lib/articles.ts');
const { getArticleReadingRecommendations: recommend, getArticleReadingNextStep: nextStep } = load('lib/article-reading-recommendations.ts');
const { articleSeries } = load('lib/article-library.ts');
const { getSeriesAvailability } = load('lib/article-library-filters.ts');
const articles = getAllArticles().map(toArticleListItem);
const byId = id => articles.find(article => article.id === id);

test('BIT first article leads to its actual second article with an account-specific explanation', () => {
  const result = recommend(byId('bit-account-guide'), articles);
  assert.equal(result.articles[0].id, 'bit-comparison');
  assert.match(result.articles[0].label, /第二篇/);
  assert.match(result.introduction, /账户/);
  assert.doesNotMatch(result.introduction, /纳指/);
});
test('current series next article wins and preserves a validated series route', () => {
  const result = recommend(byId('indexStock'), articles, 'investment-foundations');
  assert.equal(result.articles[0].id, 'idifferentIndex');
  assert.match(result.articles[0].href, /series=investment-foundations/);
  assert.match(result.articles[0].label, /下一课 · /);
  assert.equal(result.articles[0].source, 'series-next');
  const unrelated = recommend(byId('bit-account-guide'), articles, 'investment-foundations');
  assert.equal(unrelated.articles[0].id, 'bit-comparison');
});
test('all recommendations are bounded, deduplicated and exclude self, missing entries and private bodies', () => {
  for (const current of articles) {
    const result = recommend(current, articles.map(article => ({ ...article, content: 'private body' })));
    assert.ok(result.articles.length <= 4);
    assert.equal(new Set(result.articles.map(article => article.id)).size, result.articles.length);
    for (const item of result.articles) {
      assert.notEqual(item.id, current.id);
      assert.ok(byId(item.id));
      assert.ok(!Object.hasOwn(item, 'content'));
      assert.ok(item.reason && item.label);
    }
  }
  assert.deepEqual(recommend(byId('bit-account-guide'), []).articles, []);
});

test('next-step task chain prefers series next and explains why', () => {
  const step = nextStep(byId('crypto-first-steps'), articles, 'crypto-basics');
  assert.match(step.completed, /第 1/);
  assert.equal(step.next.id, 'crypto-market-basics');
  assert.match(step.next.reason, /.+/);
  assert.ok(step.overviewHref.includes('/articles/series/crypto-basics'));
  assert.match(step.overviewLabel, /路线|系列/);
});

test('non-series next-step still returns a completed line and next candidate', () => {
  const step = nextStep(byId('bit-account-guide'), articles);
  assert.match(step.completed, /读完了/);
  assert.equal(step.next.id, 'bit-comparison');
  assert.equal(step.overviewHref, undefined);
});

test('KYC follows address evidence, regional eligibility and then account security', () => {
  const result = recommend(byId('kyc-failed'), articles);
  assert.deepEqual(result.articles.map(item => item.id), ['bitget-proof-of-address', 'okx-mainland-eligibility', 'crypto-account-security', 'binance-mainland-eligibility']);
  assert.match(result.articles[0].reason, /Bitget.*姓名、地址、日期/);
  assert.equal(result.articles[0].source, 'editorial');
  assert.match(result.articles[1].reason, /欧易.*服务资格/);
  assert.equal(result.articles[0].coverImage, '/images/articles/covers/bitget-proof-of-address.webp');
  assert.match(result.articles[0].iconSrc, /bitget/);
  assert.equal(result.articles[2].coverImage, byId('crypto-account-security').coverImage);
});

test('generic exchange membership or cross-domain KYC alone cannot fill a recommendation slot', () => {
  const unrelated = articles.filter(article => ['bitget-vs-bybit-uta', 'aomenmayi-register', 'starryblu-passport-kyc'].includes(article.id));
  assert.deepEqual(recommend(byId('kyc-failed'), unrelated).articles, []);
  const partial = [...unrelated, byId('bitget-proof-of-address')];
  assert.deepEqual(recommend(byId('kyc-failed'), partial).articles.map(item => item.id), ['bitget-proof-of-address']);
});

test('KYC offers real related series including the homepage learning route and comprehensive guide', () => {
  const step = nextStep(byId('kyc-failed'), articles);
  assert.deepEqual(step.series.map(item => item.id), ['crypto-basics', 'crypto-tools']);
  const ids = new Set(articles.map(article => article.id));
  for (const item of step.series) {
    const series = articleSeries.find(series => series.id === item.id);
    assert.equal(item.publishedCount, getSeriesAvailability(series, ids).readableCount);
    assert.ok(item.publishedCount > 0);
    assert.match(item.href, new RegExp(`^/articles/series/${item.id}(?:\\?|$)`));
    assert.ok(item.reason && item.coverImage);
    assert.ok(!Object.hasOwn(item, 'chapters'));
  }
});

test('series suggestions exclude empty plans, count unique published entries and remain stable', () => {
  const current = byId('kyc-failed');
  assert.deepEqual(nextStep(current, []).series, []);
  const singleGuide = [byId('biance-guide'), byId('biance-guide')];
  assert.deepEqual(nextStep(current, singleGuide).series.map(item => [item.id, item.publishedCount]), [['crypto-tools', 1]]);
  assert.deepEqual(nextStep(current, articles), nextStep(current, [...articles].reverse()));
  for (const article of articles) {
    const step = nextStep(article, articles);
    assert.ok(step.series.length <= 2);
    assert.equal(new Set(step.series.map(item => item.id)).size, step.series.length);
  }
});

test('the first reviewed chain continues after verification or funding instead of automatically returning to another brand', () => {
  for (const [current, next] of [
    ['bitget-proof-of-address', 'crypto-account-security'],
    ['okx-mainland-eligibility', 'okx-guide'],
    ['okx-c2c-buy-usdt', 'crypto-first-spot-trade'],
  ]) {
    const step = nextStep(byId(current), articles);
    assert.equal(step.next.id, next);
    assert.equal(step.next.source, 'editorial');
    assert.ok(step.series.some(series => series.id === 'crypto-basics'));
  }
  const proof = nextStep(byId('bitget-proof-of-address'), articles);
  assert.match(proof.next.reason, /确认可用/);
  assert.equal(proof.supporting.find(item => item.id === 'kyc-failed').label, '仍被退回 · 对照失败原因');
});

test('reviewed registration and eligibility pages continue the readers task on direct visits', () => {
  const paths = [
    ['binance-review', 'binance-mainland-eligibility'],
    ['binance-mainland-eligibility', 'biance-guide'],
    ['biance-guide', 'binance-first-deposit'],
    ['binance-first-deposit', 'crypto-first-spot-trade'],
    ['okx-guide', 'okx-c2c-buy-usdt'],
    ['bitget-exchange', 'crypto-first-spot-trade'],
    ['bybit-guide', 'bybit-deposit-eligibility'],
    ['bybit-deposit-eligibility', 'crypto-explorer-reading'],
    ['kraken-guide', 'kraken-bank-withdrawal'],
    ['kraken-bank-withdrawal', 'bank-fx-transfer-cost'],
    ['gate-exchange-guide', 'crypto-cost-and-profit'],
  ];
  for (const [current, expected] of paths) {
    const step = nextStep(byId(current), articles);
    assert.equal(step.next.id, expected, current);
    assert.equal(step.next.source, 'editorial', current);
    assert.equal(new URL(step.next.href, 'https://www.wise-invest.org').search, '', current);
    assert.ok(step.series.some(series => series.id === 'crypto-basics'), current);
    assert.ok(step.supporting.every(item => item.source === 'editorial'), current);
  }
  const binancePath = paths.slice(0, 4).map(([id]) => id);
  binancePath.push(nextStep(byId(binancePath.at(-1)), articles).next.id);
  assert.equal(new Set(binancePath).size, binancePath.length, 'entry to first trade must not loop back');
  assert.match(nextStep(byId('binance-mainland-eligibility'), articles).next.reason, /资格.*确认.*仍受限/);
  assert.match(nextStep(byId('bybit-deposit-eligibility'), articles).next.reason, /已发出.*不追加/);
  const withdrawal = nextStep(byId('kraken-bank-withdrawal'), articles);
  assert.notEqual(withdrawal.next.id, 'kraken-guide', 'the main task must not loop straight back to the guide');
  assert.match(withdrawal.supporting.find(item => item.id === 'kraken-guide').label, /回查/);
  assert.deepEqual(withdrawal.series.map(series => series.id), ['crypto-basics', 'hk-stock-funding']);
});

test('explicit series reading retains its real next chapter and route while direct product visits follow the task', () => {
  const { getArticleSeries, getSeriesReadingState } = load('lib/article-series.ts');
  const series = getArticleSeries('crypto-tools');
  for (const id of ['biance-guide', 'okx-guide', 'bitget-exchange', 'bybit-guide', 'kraken-guide']) {
    const reading = getSeriesReadingState(series, articles, id, 'crypto-u-card-consume');
    assert.ok(reading.next, id);
    const explicit = nextStep(byId(id), articles, series.id, 'crypto-u-card-consume');
    assert.equal(explicit.next.id, reading.next.articleId, id);
    assert.equal(explicit.next.href, reading.next.href, id);
    assert.equal(explicit.next.source, 'series-next', id);
    assert.equal(explicit.series[0].id, series.id, id);
    assert.notEqual(nextStep(byId(id), articles).next.id, explicit.next.id, id);
  }
  // A normal course still continues its curriculum on a bare URL.
  assert.equal(nextStep(byId('crypto-first-steps'), articles).next.source, 'series-next');
  assert.equal(nextStep(byId('okx-guide'), articles, 'investment-foundations').next.id, 'okx-c2c-buy-usdt');
});

test('reviewed related series do not pad two relevant routes with an unrelated investment curriculum', () => {
  for (const id of ['okx-guide', 'bitget-exchange', 'bybit-guide', 'bybit-deposit-eligibility', 'gate-exchange-guide']) {
    assert.deepEqual(nextStep(byId(id), articles).series.map(series => series.id), ['crypto-basics', 'crypto-tools']);
  }
  assert.deepEqual(nextStep(byId('kraken-guide'), articles).series.map(series => series.id), ['crypto-basics', 'hk-stock-funding']);
  const partial = articles.filter(article => !['okx-c2c-buy-usdt', 'crypto-first-spot-trade', 'kyc-failed'].includes(article.id));
  const fallback = nextStep(byId('okx-guide'), partial);
  assert.ok(fallback.next && partial.some(article => article.id === fallback.next.id));
  assert.deepEqual(nextStep(byId('okx-guide'), []).series, []);
});

test('referral and reward pages distinguish new accounts, original-account support and existing fee records', () => {
  const paths = [
    ['binance-referral-code', ['biance-guide', 'binance-referral', 'binance-fee', 'crypto-account-security']],
    ['bitget-referral-code', ['bitget-exchange', 'bitget-referral', 'bitget-fee', 'bitget-signup-reward-status']],
    ['okx-referral-code', ['okx-guide', 'okx-bybit-missing-referral-code', 'okx-fee', 'crypto-account-security']],
    ['bybit-referral-code', ['bybit-guide', 'okx-bybit-missing-referral-code', 'bybit-fee', 'bybit-deposit-eligibility']],
    ['gate-referral-code', ['gate-exchange-guide', 'gate-fee', 'crypto-account-security', 'crypto-cost-and-profit']],
    ['kraken-referral-code', ['kraken-guide', 'kraken-fee', 'crypto-account-security', 'kraken-bank-withdrawal']],
    ['binance-referral', ['binance-fee', 'binance-first-deposit', 'crypto-account-security', 'crypto-cost-and-profit']],
    ['bitget-referral', ['bitget-fee', 'bitget-signup-reward-status', 'crypto-account-security', 'crypto-cost-and-profit']],
    ['okx-bybit-missing-referral-code', ['crypto-account-security', 'okx-fee', 'bybit-fee', 'crypto-cost-and-profit']],
    ['bitget-signup-reward-status', ['crypto-cost-and-profit', 'bitget-referral', 'bitget-fee', 'bitget-exchange']],
  ];
  for (const [id, expected] of paths) {
    const result = recommend(byId(id), articles);
    assert.deepEqual(result.articles.map(item => item.id), expected, id);
    assert.ok(result.articles.every(item => item.source === 'editorial'), id);
    assert.ok(result.articles.every(item => new URL(item.href, 'https://www.wise-invest.org').search === ''), id);
  }
  assert.match(nextStep(byId('okx-bybit-missing-referral-code'), articles).next.reason, /不需要转账或下单/);
  assert.equal(recommend(byId('binance-referral'), articles, 'exchange-referral').articles[0].id, 'bitget-referral');
  assert.equal(recommend(byId('binance-referral'), articles, 'exchange-referral').articles[0].source, 'series-next');
});

// The primary card is separate from the three smaller cards below the series.
test('reviewed footers keep the primary recommendation and provide three distinct supporting articles', () => {
  const paths = [
    ['binance-referral-code', 'biance-guide', 'crypto-account-security'],
    ['bitget-referral-code', 'bitget-exchange', 'bitget-signup-reward-status'],
    ['okx-referral-code', 'okx-guide', 'crypto-account-security'],
    ['bybit-referral-code', 'bybit-guide', 'bybit-deposit-eligibility'],
    ['gate-referral-code', 'gate-exchange-guide', 'crypto-cost-and-profit'],
    ['kraken-referral-code', 'kraken-guide', 'kraken-bank-withdrawal'],
    ['okx-bybit-missing-referral-code', 'crypto-account-security', 'crypto-cost-and-profit'],
    ['bitget-signup-reward-status', 'crypto-cost-and-profit', 'bitget-exchange'],
    ['binance-referral', 'binance-fee', 'crypto-cost-and-profit'],
    ['bitget-referral', 'bitget-fee', 'crypto-cost-and-profit'],
    ['binance-review', 'binance-mainland-eligibility', 'binance-fee'],
    ['binance-mainland-eligibility', 'biance-guide', 'binance-review'],
    ['biance-guide', 'binance-first-deposit', 'crypto-account-security'],
    ['binance-first-deposit', 'crypto-first-spot-trade', 'binance-fee'],
    ['okx-guide', 'okx-c2c-buy-usdt', 'okx-fee'],
    ['bitget-exchange', 'crypto-first-spot-trade', 'bitget-fee'],
    ['bybit-guide', 'bybit-deposit-eligibility', 'bybit-fee'],
    ['bybit-deposit-eligibility', 'crypto-explorer-reading', 'crypto-transfer-basics'],
    ['bitget-proof-of-address', 'crypto-account-security', 'crypto-transfer-basics'],
    ['okx-mainland-eligibility', 'okx-guide', 'okx-fee'],
    ['okx-c2c-buy-usdt', 'crypto-first-spot-trade', 'okx-fee'],
    ['kyc-failed', 'bitget-proof-of-address', 'binance-mainland-eligibility'],
    ['gate-exchange-guide', 'crypto-cost-and-profit', 'gate-fee'],
    ['kraken-guide', 'kraken-bank-withdrawal', 'kraken-fee'],
    ['kraken-bank-withdrawal', 'bank-fx-transfer-cost', 'kraken-fee'],
  ];
  for (const [id, primary, thirdSmall] of paths) {
    const step = nextStep(byId(id), articles);
    assert.equal(step.next.id, primary, id);
    assert.equal(step.supporting.length, 3, id);
    assert.equal(step.supporting[2].id, thirdSmall, id);
    assert.equal(new Set([step.next.id, ...step.supporting.map(item => item.id)]).size, 4, id);
    assert.ok(step.supporting.every(item => item.source === 'editorial' && item.reason), id);
  }
  const current = byId('kyc-failed');
  const sparse = [current, byId('bitget-proof-of-address'), byId('crypto-account-security')];
  const step = nextStep(current, sparse);
  assert.equal(step.next.id, 'bitget-proof-of-address');
  assert.deepEqual(step.supporting.map(item => item.id), ['crypto-account-security']);
});

test('every published article has two real series and three distinct supporting cards after its primary', () => {
  const curated = JSON.parse(readFileSync(new URL('../lib/article-footer-curation.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(curated).sort(), articles.map(article => article.id).sort(), 'new publications need an explicit footer review');
  for (const current of articles) {
    const plan = curated[current.id];
    assert.ok(['task', 'course'].includes(plan.mode), current.id);
    assert.equal(new Set(plan.articles.map(item => item.id)).size, 4, current.id);
    assert.equal(new Set(plan.series.map(item => item.id)).size, 2, current.id);
    for (const item of plan.articles) {
      assert.ok(byId(item.id), `${current.id}: missing ${item.id}`);
      assert.notEqual(item.id, current.id);
      assert.ok(item.reason.length >= 15 && item.label.length > 0, current.id);
    }
    for (const item of plan.series) {
      assert.ok(articleSeries.some(series => series.id === item.id), current.id);
      assert.ok(item.reason.length >= 15, current.id);
    }
    const step = nextStep(current, articles);
    assert.ok(step.next, current.id);
    assert.equal(step.supporting.length, 3, current.id);
    assert.equal(step.series.length, 2, current.id);
    assert.ok([step.next, ...step.supporting].every(item => ['editorial','series-next'].includes(item.source)), current.id);
  }
});

test('choosing a series preserves its next lesson without adding a third series card', () => {
  const { getSeriesReadingState } = load('lib/article-series.ts');
  for (const series of articleSeries) {
    const members = [...new Set([...series.chapters.flatMap(chapter => chapter.articleId ? [chapter.articleId] : []), ...(series.existingArticleId ? [series.existingArticleId] : [])])];
    for (const id of members) {
      const current = byId(id);
      if (!current) continue;
      const step = nextStep(current, articles, series.id);
      const reading = getSeriesReadingState(series, articles, id);
      assert.equal(step.series.length, 2, `${series.id}/${id}`);
      assert.equal(step.series[0].id, series.id);
      assert.equal(step.supporting.length, 3, `${series.id}/${id}`);
      if (reading.next) {
        assert.equal(step.next.id, reading.next.articleId);
        assert.equal(step.next.href, reading.next.href);
      }
    }
  }
});

test('direct bank and broker guides continue use and funding instead of opening another brand', () => {
  for (const [current, expected] of [
    ['IBKR','bank-broker-funding-details'], ['BBAE','bank-broker-funding-details'],
    ['futu-broker','ifas-fuxing'], ['zhongan-register','zhongan-intro'],
    ['huifeng-register','hsbc-fee'], ['ifas-fuxing','us-stock-account-basics'],
    ['MP-vcard','ucard-subscribe-chatgpt'], ['safepal-vcard','safepal-bank-remittance'],
  ]) assert.equal(nextStep(byId(current), articles).next.id, expected, current);
});
