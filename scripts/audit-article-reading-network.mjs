#!/usr/bin/env node

// Inventory and triage only. Never rewrites articles, recommendations, or series.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const load = createArticleModuleLoader(root);
const { getAllArticles, toArticleListItem } = load('lib/articles.ts');
const { getArticleTaxonomy, articleDomains } = load('lib/article-taxonomy.ts');
const { articleUrlRegistry, getArticleRoute, getArticleIdByPath } = load('lib/article-routes.ts');
const { articleSeries } = load('lib/article-library.ts');
const { getArticleSeriesMemberships, getSeriesOverviewHref } = load('lib/article-series.ts');
const { getArticleTags, getArticleLearningProfile } = load('lib/article-learning-catalog.ts');
const { getArticleReadingNextStep } = load('lib/article-reading-recommendations.ts');
const { platforms, getPlatformHref, getPlatformArticleIds } = load('lib/platforms.ts');

const articles = getAllArticles();
const list = articles.map(toArticleListItem);
const byId = new Map(articles.map(article => [article.id, article]));
const articleRouteCategories = new Set(Object.values(articleUrlRegistry).map(entry => entry.routeCategory));
const ownedHosts = new Set(['www.wise-invest.org', 'wise-invest.org', '127.0.0.1', 'localhost']);
const batchOrder = ['crypto', 'etf', 'us-stocks', 'cross-border', 'ai', 'offers', 'site-guides', 'extended-reading'];
const sourceNames = { 'series-next': '系列下一篇', editorial: '明确编排', 'series-previous': '回看前置', 'related-series': '同系列延伸', 'tag-match': '自动标签匹配' };

function bodyLinks(body) {
  // Match supported inline Markdown links and HTML anchors, excluding image sources/code.
  const text = (body ?? '').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]+`/g, '');
  const hrefs = [...text.matchAll(/(?<!!)\[[^\]\n]*\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map(match => match[1]);
  hrefs.push(...[...text.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)].map(match => match[1]));
  const internal = [], unresolved = [];
  for (const href of hrefs) {
    if (!href.startsWith('/') && !/^https?:\/\//i.test(href)) continue;
    let url;
    try { url = new URL(href.replaceAll('&amp;', '&'), 'https://www.wise-invest.org'); } catch { continue; }
    if (!ownedHosts.has(url.hostname)) continue;
    const id = getArticleIdByPath(url.pathname);
    if (id && byId.has(id)) internal.push({ id, href, canonicalHref: getArticleRoute({ id }) });
    else {
      const [, first, category, slug] = url.pathname.split('/');
      if ((first === 'articles' && articleRouteCategories.has(category) && slug) || first === 's') unresolved.push(href);
    }
  }
  return { internal, unresolved: [...new Set(unresolved)] };
}

const rows = articles.map(article => {
  const taxonomy = getArticleTaxonomy(article.id);
  const step = getArticleReadingNextStep(article, list);
  const tags = getArticleTags(article.id);
  const links = bodyLinks(article.content);
  const counts = new Map();
  for (const item of links.internal) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  const recommendations = [step.next, ...step.supporting].filter(Boolean);
  const membership = getArticleSeriesMemberships(article.id).map(series => ({ id: series.id, title: series.title, href: getSeriesOverviewHref(series.id) }));
  return {
    id: article.id, title: article.title, href: getArticleRoute(article),
    domainId: taxonomy?.domainId ?? 'unassigned', domain: taxonomy?.domain.title ?? '未分配', topic: taxonomy?.topic.title ?? '未分配',
    question: getArticleLearningProfile(article.id)?.question ?? '', task: tags.find(tag => tag.level === 'task')?.name ?? '',
    seriesMemberships: membership,
    platformEntries: platforms.filter(platform => getPlatformArticleIds(platform).includes(article.id)).map(platform => ({ name: platform.name, href: getPlatformHref(platform.slug) })),
    primaryRecommendation: step.next ? { id: step.next.id, title: step.next.title, href: step.next.href, source: step.next.source, reason: step.next.reason } : null,
    supportingRecommendations: step.supporting.map(item => ({ id: item.id, title: item.title, href: item.href, source: item.source, reason: item.reason })),
    recommendedSeries: step.series,
    bodyArticleLinks: links.internal,
    repeatedBodyTargets: [...counts].filter(([, count]) => count > 1).map(([id, count]) => ({ id, count })),
    recommendationBodyOverlap: recommendations.filter(item => counts.has(item.id)).map(item => item.id),
    unresolvedBodyArticleLinks: links.unresolved,
    inboundBodyIds: [], inboundRecommendationIds: [], findings: [],
    reviewStatus: '自动盘点；人工审阅与浏览器验收见同目录交付记录',
  };
});
const byRow = new Map(rows.map(row => [row.id, row]));
for (const row of rows) {
  for (const id of new Set(row.bodyArticleLinks.map(item => item.id))) if (id !== row.id) byRow.get(id)?.inboundBodyIds.push(row.id);
  for (const item of [row.primaryRecommendation, ...row.supportingRecommendations].filter(Boolean)) byRow.get(item.id)?.inboundRecommendationIds.push(row.id);
}
for (const row of rows) {
  if (!row.seriesMemberships.length) row.findings.push('无系列归属（不等于必须入系列）');
  if (!row.recommendedSeries.length) row.findings.push('文末无相关系列入口');
  if (row.primaryRecommendation?.source === 'tag-match') row.findings.push('主推荐依赖自动匹配');
  if (!row.primaryRecommendation) row.findings.push('无主推荐');
  if (!row.inboundBodyIds.length && !row.inboundRecommendationIds.length) row.findings.push('正文与推荐均无文章入链');
  if (row.repeatedBodyTargets.length) row.findings.push('正文多次指向同篇（待核用途）');
  if (row.recommendationBodyOverlap.length) row.findings.push('文末推荐与正文引用重叠（待核用途）');
  if (row.unresolvedBodyArticleLinks.length) row.findings.push('正文存在未解析文章地址');
}

const primaryCycles = [];
const seenCycles = new Set();
for (const row of rows) {
  const trail = [], positions = new Map();
  let cursor = row.id;
  while (cursor && byRow.has(cursor) && !positions.has(cursor)) {
    positions.set(cursor, trail.length); trail.push(cursor);
    cursor = byRow.get(cursor).primaryRecommendation?.id;
  }
  if (!cursor || !positions.has(cursor)) continue;
  const ids = trail.slice(positions.get(cursor));
  const key = [...ids].sort().join('|');
  if (!seenCycles.has(key)) { seenCycles.add(key); primaryCycles.push(ids); }
}
const summary = {
  articleCount: rows.length, seriesCount: articleSeries.length,
  withoutSeriesMembership: rows.filter(row => !row.seriesMemberships.length).length,
  withoutSeriesRecommendation: rows.filter(row => !row.recommendedSeries.length).length,
  automaticPrimary: rows.filter(row => row.primaryRecommendation?.source === 'tag-match').length,
  withoutPrimary: rows.filter(row => !row.primaryRecommendation).length,
  completeFooterCount: rows.filter(row => row.primaryRecommendation && row.supportingRecommendations.length === 3 && row.recommendedSeries.length === 2).length,
  withoutArticleInbound: rows.filter(row => !row.inboundBodyIds.length && !row.inboundRecommendationIds.length).length,
  repeatedBodyTargets: rows.filter(row => row.repeatedBodyTargets.length).length,
  recommendationBodyOverlap: rows.filter(row => row.recommendationBodyOverlap.length).length,
  unresolvedBodyArticleLinks: rows.filter(row => row.unresolvedBodyArticleLinks.length).length,
  primaryCycleCount: primaryCycles.length,
};
const batches = batchOrder.map(domainId => {
  const members = rows.filter(row => row.domainId === domainId);
  return { domainId, title: articleDomains.find(domain => domain.id === domainId)?.title ?? domainId, articleCount: members.length,
    automaticPrimary: members.filter(row => row.primaryRecommendation?.source === 'tag-match').length,
    noSeriesEntry: members.filter(row => !row.recommendedSeries.length).length,
    articleIds: members.map(row => row.id) };
}).filter(batch => batch.articleCount);
rows.sort((a, b) => batchOrder.indexOf(a.domainId) - batchOrder.indexOf(b.domainId) || a.id.localeCompare(b.id));
const output = { generatedAt: new Date().toISOString(), scope: '当前公开文章元信息、推荐配置、系列及正文内链语法盘点；不代表逐篇语义审阅或线上可达性验收。', summary, batches, primaryCycles, articles: rows };

const outAt = process.argv.indexOf('--out-dir');
if (outAt !== -1) {
  if (!process.argv[outAt + 1]) throw new Error('--out-dir 需要目录');
  const outDir = path.resolve(root, process.argv[outAt + 1]);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'inventory.json'), JSON.stringify(output, null, 2) + '\n');
  const csv = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const header = ['ID', '标题', '正式地址', '板块', '主题', '读者问题', '当前任务', '所属系列', '产品入口', '主推荐', '主推荐来源', '主推荐理由', '补充文章', '相关系列', '正文文章入链数', '推荐入链数', '正文重复目标', '正文与推荐重叠', '未解析文章地址', '待核项', '审阅状态'];
  fs.writeFileSync(path.join(outDir, 'article-matrix.csv'), '\uFEFF' + [header, ...rows.map(row => [row.id, row.title, row.href, row.domain, row.topic, row.question, row.task,
    row.seriesMemberships.map(item => item.title).join(' | '), row.platformEntries.map(item => item.name).join(' | '), row.primaryRecommendation?.title,
    sourceNames[row.primaryRecommendation?.source] ?? '', row.primaryRecommendation?.reason, row.supportingRecommendations.map(item => item.title).join(' | '),
    row.recommendedSeries.map(item => item.title).join(' | '), row.inboundBodyIds.length, row.inboundRecommendationIds.length,
    row.repeatedBodyTargets.map(item => `${item.id} × ${item.count}`).join(' | '), row.recommendationBodyOverlap.join(' | '), row.unresolvedBodyArticleLinks.join(' | '), row.findings.join(' | '), row.reviewStatus])].map(row => row.map(csv).join(',')).join('\n') + '\n');
  const link = id => { const row = byRow.get(id); return row ? `[${row.title}](http://127.0.0.1:3038${row.href})` : id; };
  const report = ['# 全站阅读链路盘点', '', output.scope, '',
    `范围：${summary.articleCount} 篇文章、${summary.seriesCount} 个既有系列。`, '',
    `- 一篇主推荐＋两个系列＋三篇小文章卡：${summary.completeFooterCount}/${summary.articleCount} 篇。`, '',
    '| 板块 | 文章 | 主推荐自动匹配 | 无相关系列入口 |', '| --- | ---: | ---: | ---: |',
    ...batches.map(batch => `| ${batch.title} | ${batch.articleCount} | ${batch.automaticPrimary} | ${batch.noSeriesEntry} |`), '',
    `- 无系列归属：${summary.withoutSeriesMembership} 篇。不是要求所有独立文章都加入系列。`,
    `- 无主推荐：${summary.withoutPrimary} 篇；正文与推荐均无文章入链：${summary.withoutArticleInbound} 篇（分类/搜索仍可能可达）。`,
    `- 正文多次引用同篇：${summary.repeatedBodyTargets} 篇；推荐与正文引用重叠：${summary.recommendationBodyOverlap} 篇。重复不自动等于无效，按不同章节用途判断。`,
    `- 未解析文章地址：${summary.unresolvedBodyArticleLinks} 篇。仅扫描行内 Markdown/HTML 链接，需核对路由别名和页面状态。`,
    `- 主推荐形成回路：${summary.primaryCycleCount} 组。回看/比较可合理互链，须区分于无意义循环。`, '',
    '## 优先人工核对', '', ...rows.filter(row => row.unresolvedBodyArticleLinks.length || (!row.inboundBodyIds.length && !row.inboundRecommendationIds.length)).map(row => `- ${link(row.id)}：${row.findings.filter(finding => /未解析|无文章入链/.test(finding)).join('；')}`), '',
    '## 主推荐回路', '', ...primaryCycles.map(ids => `- ${ids.map(link).join(' → ')} → 回到首篇`), '',
    '## 分批清单', '', ...batches.flatMap(batch => [`### ${batch.title}（${batch.articleCount} 篇）`, '', ...rows.filter(row => row.domainId === batch.domainId).map(row => `- ${link(row.id)} → ${row.primaryRecommendation ? link(row.primaryRecommendation.id) : '无主推荐'}；${sourceNames[row.primaryRecommendation?.source] ?? '无'}；相关系列 ${row.recommendedSeries.length} 个。${row.findings.length ? `待核：${row.findings.join('、')}。` : '结构检查无发现；人工验收见交付记录。'}`), '']),
    '## 更新', '', '`node scripts/audit-article-reading-network.mjs --out-dir docs/reviews/article-reading-network-2026-12-11`', '', '脚本只更新本目录的 inventory.json、article-matrix.csv、audit.md；不修改正文、线上入口或人工执行计划。', ''];
  fs.writeFileSync(path.join(outDir, 'audit.md'), report.join('\n'));
}
console.log(JSON.stringify(process.argv.includes('--json') ? output : { summary, batches: batches.map(({ articleIds, ...batch }) => batch) }, null, 2));
