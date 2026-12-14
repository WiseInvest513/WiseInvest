import test from 'node:test';
import assert from 'node:assert/strict';
import { beijingDate, buildReport, readPlatforms } from '../scripts/platform-review.mjs';
import { createArticleModuleLoader } from '../scripts/lib/article-validation.mjs';

const load = createArticleModuleLoader(process.cwd());
const { platformReviews, getPlatformReview } = load('lib/platform-reviews.ts');
const { platformReviewBaseline } = load('lib/platform-review-baseline.ts');
const { platforms } = load('lib/platforms.ts');
const asOf = beijingDate();
const products = readPlatforms(asOf, load);
const baseline = Object.fromEntries(products.map(item => [item.slug, item.fingerprints]));
const card = products.find(p => p.slug === 'benpay');

test('每个产品有可追踪的主教程，技术基线不能充当核对证据', () => {
  const report = buildReport(asOf, products, baseline);
  assert.equal(report.total, platforms.length);
  assert.equal(report.counts.invalid, 0);
  assert.equal(report.withEvidence, Object.keys(platformReviews).length);
  assert.deepEqual(Object.keys(platformReviewBaseline).sort(), Object.keys(baseline).sort());
  for (const item of report.items) {
    assert.ok(item.guide.startsWith('/articles/'), item.slug);
    assert.equal(item.review, getPlatformReview(item.slug) ?? null);
    if (!item.review) assert.equal(item.dueOn, null);
  }
  assert.equal(getPlatformReview('__proto__'), undefined);
  assert.equal(getPlatformReview('constructor'), undefined);
  assert.ok(getPlatformReview('starryblu').sources.some(s => new URL(s.url).hostname === 'www.starryblu.com'));
  assert.ok(getPlatformReview('binance').sources.some(s => new URL(s.url).hostname === 'www.binance.com'));
  assert.ok(!JSON.stringify(report).includes(load('lib/registration-channels.ts').getRegistrationChannel('binance').code));
});

test('按北京时间换日，提前七天提示，复核当天进入待办', () => {
  assert.equal(beijingDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.throws(() => readPlatforms('2026-02-29'), /有效/);
  const row = { ...card, review: { ...card.review, checkedAt: '2026-12-14' } };
  const check = date => buildReport(date, [row], { [row.slug]: row.fingerprints });
  assert.equal(check('2027-01-05').items[0].status, 'scheduled');
  assert.equal(check('2027-01-06').items[0].status, 'soon');
  assert.equal(check('2027-01-13').items[0].status, 'overdue');
  assert.equal(check('2027-01-13').needsAttention, true);
  assert.equal(check('2027-01-06').needsAttention, false);
});

test('来源缺失、链接无效和未来日期不产生有效记录', () => {
  for (const change of [{ sources: [] }, { scope: ' ' }, { checkedAt: '2100-01-01' },
    { sources: [{ label: '官方', url: 'not-a-url' }] }]) {
    const report = buildReport(asOf, [{ ...card, review: { ...card.review, ...change } }], baseline);
    assert.equal(report.items[0].status, 'invalid');
    assert.equal(report.withEvidence, 0);
  }
  const without = buildReport(asOf, [{ ...card, review: undefined }], { [card.slug]: card.fingerprints });
  assert.equal(without.items[0].status, 'unreviewed');
  assert.equal(without.needsAttention, false);
});

test('主教程、产品资料和邀请入口独立检测，核对日期不随变动自动刷新', () => {
  const articles = load('lib/articles.ts');
  const invite = load('lib/platform-invitation.ts');
  const { platformProfiles } = load('lib/platform-profiles.ts');
  const target = platforms.find(p => p.slug === 'starryblu');
  const overrides = {
    'lib/articles.ts': { ...articles, getAllArticles: () => articles.getAllArticles().map(article =>
      article.id === target.mainArticleId ? { ...article, content: article.content + '\n补充段落' } : article) },
    'lib/platform-invitation.ts': { getPlatformInvitation: (p, a) =>
      p.slug === 'binance' ? undefined : invite.getPlatformInvitation(p, a) },
    'lib/platform-profiles.ts': { platformProfiles: { ...platformProfiles, sgb: { ...platformProfiles.sgb, description: '修订资料' } } },
  };
  const report = buildReport(asOf, readPlatforms(asOf, path => overrides[path] ?? load(path)), baseline);
  assert.equal(report.needsAttention, true);
  assert.equal(report.counts.changed, 3);
  const reasons = Object.fromEntries(report.items.map(item => [item.slug, item.reasons]));
  assert.deepEqual(reasons.starryblu, ['主教程变化']);
  assert.deepEqual(reasons.binance, ['邀请设置或当期福利变化']);
  assert.deepEqual(reasons.sgb, ['品牌资料或标签变化']);
  assert.equal(report.items.find(p => p.slug === 'sgb').review.checkedAt, platformReviews.sgb.checkedAt);
  assert.deepEqual(buildReport(asOf, [], { benpay: card.fingerprints }).removed, ['benpay']);
});
