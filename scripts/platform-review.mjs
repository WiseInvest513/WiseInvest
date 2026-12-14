#!/usr/bin/env node

// Read-only. The baseline records changes, never an official verification.
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const day = 86_400_000;
const changes = { channel: '邀请设置或当期福利变化', profile: '品牌资料或标签变化', guide: '主教程变化' };
const order = ['invalid', 'changed', 'overdue', 'soon', 'unreviewed', 'scheduled'];
const labels = { invalid: '资料异常', changed: '内容变化', overdue: '已到期', soon: '七天内到期', unreviewed: '待首次核对', scheduled: '未到期' };

export function beijingDate(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(now);
}

function validDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}

function hash(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 20);
}

export function readPlatforms(asOf, load = createArticleModuleLoader(root)) {
  if (!validDate(asOf)) throw new Error('请用 YYYY-MM-DD 指定有效的北京时间日期');
  const { platforms, getPlatformHref } = load('lib/platforms.ts');
  const { platformProfiles } = load('lib/platform-profiles.ts');
  const { platformReviews } = load('lib/platform-reviews.ts');
  const { getPlatformTags } = load('lib/platform-tags.ts');
  const { getPlatformInvitation } = load('lib/platform-invitation.ts');
  const { getRegistrationChannel } = load('lib/registration-channels.ts');
  const { getChannelBenefits } = load('lib/registration-benefits.ts');
  const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
  const articles = new Map(getAllArticles().map(article => [article.id, article]));
  const now = new Date(asOf + 'T12:00:00+08:00');
  const slugs = new Set(platforms.map(p => p.slug));
  if (slugs.size !== platforms.length) throw new Error('产品标识重复');
  for (const slug of Object.keys(platformReviews)) {
    if (!slugs.has(slug)) throw new Error('找不到核对记录对应的产品 ' + slug);
  }
  return platforms.map(platform => {
    const { slug, name, categoryId, mainArticleId, channelId, note, description } = platform;
    const profile = platformProfiles[slug];
    const article = articles.get(mainArticleId);
    const guide = article && getArticleRoute(article);
    const channel = channelId && getRegistrationChannel(channelId);
    const invitation = article && getPlatformInvitation(platform, article);
    const source = channel?.name ?? (slug === 'starryblu' && invitation?.code ? 'StarryBlu' : undefined);
    const benefits = source && getChannelBenefits(source, now);
    const errors = [];
    if (!profile) errors.push('缺少品牌资料');
    if (!article) errors.push('缺少主教程 ' + mainArticleId);
    if (channelId && (!channel || channel.tutorial !== guide)) errors.push('渠道与主教程不一致');
    const fingerprints = {
      profile: hash([name, categoryId, description, note, profile, getPlatformTags(platform)]),
      guide: hash([mainArticleId, guide, article?.title, article?.summary, article?.content]),
      channel: hash([channelId, channel?.name, channel?.code, channel?.registration, channel?.tutorial, invitation, benefits]),
    };
    return {
      slug, name, href: getPlatformHref(slug), guide, fingerprints, errors, review: platformReviews[slug],
      // Editorial reminder intervals. Neither product validity nor eligibility periods.
      intervalDays: ['cards', 'exchanges'].includes(categoryId) ? 30 : 90,
    };
  });
}

function validReview(review, asOf) {
  return validDate(review.checkedAt) && review.checkedAt <= asOf && typeof review.scope === 'string' && review.scope.trim()
    && Array.isArray(review.sources) && review.sources.length > 0
    && review.sources.every(s => typeof s?.label === 'string' && s.label.trim() && URL.canParse(s.url) && new URL(s.url).protocol === 'https:');
}

export function buildReport(asOf, products, baseline) {
  const items = products.map(({ review, errors, fingerprints, ...product }) => {
    const { slug, intervalDays } = product;
    const reasons = [...errors];
    const evidence = review && validReview(review, asOf) ? review : null;
    if (review && !evidence) reasons.push('核对日期、范围或出处异常');
    const checkpoint = baseline[slug];
    const changed = checkpoint
      ? Object.keys(changes).filter(key => checkpoint[key] !== fingerprints[key]).map(key => changes[key])
      : ['未建立变动基线'];
    const due = evidence ? Date.parse(evidence.checkedAt) + intervalDays * day : null;
    const status = reasons.length ? 'invalid' : changed.length ? 'changed' : !evidence ? 'unreviewed'
      : due <= Date.parse(asOf) ? 'overdue' : due <= Date.parse(asOf) + 7 * day ? 'soon' : 'scheduled';
    return {
      ...product, status, reasons: [...reasons, ...changed], review: evidence,
      dueOn: due === null ? null : new Date(due).toISOString().slice(0, 10),
    };
  });
  items.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)
    || (a.dueOn ?? '').localeCompare(b.dueOn ?? '') || a.intervalDays - b.intervalDays || a.slug.localeCompare(b.slug));
  const counts = Object.fromEntries(order.map(status => [status, items.filter(x => x.status === status).length]));
  const removed = Object.keys(baseline).filter(slug => !items.some(item => item.slug === slug));
  const withEvidence = items.filter(item => item.review).length;
  return { asOf, total: items.length, withEvidence, counts, removed, needsAttention: Boolean(counts.invalid + counts.changed + counts.overdue + removed.length), items };
}

function main() {
  const { values } = parseArgs({ options: {
    'as-of': { type: 'string', default: beijingDate() }, json: { type: 'boolean' },
    check: { type: 'boolean' }, snapshot: { type: 'boolean' },
  } });
  const asOf = values['as-of'];
  const load = createArticleModuleLoader(root);
  const products = readPlatforms(asOf, load);
  if (values.snapshot) {
    if (values.check || values.json) throw new Error('--snapshot 需单独运行');
    console.log(JSON.stringify(Object.fromEntries(products.map(p => [p.slug, p.fingerprints])), null, 2));
    return;
  }
  const { platformReviewBaseline } = load('lib/platform-review-baseline.ts');
  const report = buildReport(asOf, products, platformReviewBaseline);
  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('产品资料复核 · 北京时间', asOf, '· 共', report.total, '个专题 · 有核对记录', report.withEvidence, '个');
    console.log(order.map(key => labels[key] + ' ' + report.counts[key]).join(' · '));
    for (const slug of report.removed) console.log('已移除', slug, '请核对基线');
    for (const item of report.items) {
      console.log([labels[item.status], item.name, item.href, ...item.reasons, item.dueOn && '复核日 ' + item.dueOn,
        item.review?.scope ?? '补查官方资料', item.guide].filter(Boolean).join(' · '));
    }
  }
  if (values.check && report.needsAttention) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === script) main();
