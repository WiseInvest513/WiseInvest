import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadTsModule as load } from '../tests/helpers/load-ts-module.mjs';

// Read production data through the same read-only TS loader as the route tests.
// Never call route synchronization or write anything under content/ or lib/.
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const args = new Set(process.argv.slice(2));
if ([...args].some(arg => !['--check', '--refresh'].includes(arg)) || (args.has('--check') && args.has('--refresh'))) {
  throw new Error('Usage: node scripts/content-upgrade-inventory.mjs [--check | --refresh]');
}
const output = path.join(root, 'docs/content-upgrade/baseline.json');
const notesOutput = path.join(root, 'docs/content-upgrade/baseline-notes.md');
const prior = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output, 'utf8')) : null;
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const relative = file => path.relative(root, file).split(path.sep).join('/');
const sorted = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'en'));
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : entry.isFile() && /\.mdx?$/.test(entry.name) ? [full] : [];
}).sort();
const problems = [];
const report = (severity, code, detail) => problems.push({ severity, code, ...detail });

function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const end = raw.startsWith('---') ? raw.indexOf('\n---', 3) : -1;
  const meta = {};
  if (end !== -1) {
    for (const line of raw.slice(4, end).split('\n')) {
      const colon = line.indexOf(':');
      if (colon === -1) continue;
      const key = line.slice(0, colon).trim();
      if (key) meta[key] = line.slice(colon + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  return { filePath: relative(file), meta, body: end === -1 ? raw : raw.slice(end + 4).trimStart(), fileSha256: hash(raw) };
}

const rawFiles = walk(path.join(root, 'content/articles')).map(parseFile);
const filesById = new Map();
for (const file of rawFiles) {
  if (!file.meta.id || !file.meta.title) {
    report('warning', 'file-ignored-by-loader', { filePath: file.filePath, reason: 'Missing id or title' });
    continue;
  }
  const list = filesById.get(file.meta.id) ?? [];
  list.push(file);
  filesById.set(file.meta.id, list);
}
for (const [articleId, files] of filesById) {
  if (files.length > 1) report('error', 'duplicate-file-article-id', { articleId, filePaths: files.map(file => file.filePath) });
}

const { getAllArticles } = load('lib/articles.ts');
const { getArticleRoute, getArticleIdByPath, articleUrlRegistry } = load('lib/article-routes.ts');
const { categories, subcategories } = load('lib/articles-data.ts');
const { articleSeries } = load('lib/article-library.ts');
const { platforms, platformCategories, getPlatformsForArticle } = load('lib/platforms.ts');
const published = getAllArticles().sort((a, b) => a.id.localeCompare(b.id, 'en'));
const publishedIds = new Set(published.map(article => article.id));
const categoryIds = new Set(categories.map(category => category.id));
const canonicalOwners = new Map();
const plannedChapters = [];
const seriesResources = [];

for (const series of articleSeries) {
  for (const [index, chapter] of series.chapters.entries()) {
    if (!chapter.articleId) {
      plannedChapters.push({
        sourceKey: `${series.id}:chapter:${index + 1}`,
        seriesId: series.id,
        seriesTitle: series.title,
        stageId: chapter.stageId ?? null,
        chapterIndex: index + 1,
        title: chapter.title,
        summary: chapter.summary ?? null,
        status: 'planned-unlinked',
        existingComprehensiveArticleId: series.existingArticleId ?? null,
      });
    } else if (!publishedIds.has(chapter.articleId)) {
      report('error', 'series-missing-article', { seriesId: series.id, articleId: chapter.articleId, chapterIndex: index + 1 });
    }
  }
  if (series.existingArticleId && !publishedIds.has(series.existingArticleId)) {
    report('error', 'series-missing-comprehensive-article', { seriesId: series.id, articleId: series.existingArticleId });
  }
  for (const stage of series.stages ?? []) {
    for (const resource of stage.resources ?? []) {
      const url = new URL(resource.href, 'https://www.wise-invest.org');
      const owned = ['www.wise-invest.org', 'wise-invest.org'].includes(url.hostname);
      seriesResources.push({ seriesId: series.id, stageId: stage.id, title: resource.title, href: resource.href,
        articleId: owned ? getArticleIdByPath(url.pathname) ?? null : null });
    }
  }
}
for (const platform of platforms) {
  if (!publishedIds.has(platform.mainArticleId)) report('error', 'product-missing-main-article', { productSlug: platform.slug, articleId: platform.mainArticleId });
  for (const section of platform.sections) {
    for (const articleId of section.articleIds) {
      if (!publishedIds.has(articleId)) report('error', 'product-missing-article', { productSlug: platform.slug, sectionId: section.id, articleId });
    }
  }
}

const articles = published.map(article => {
  const files = filesById.get(article.id) ?? [];
  const file = files[0];
  const currentPath = getArticleRoute(article);
  const registry = articleUrlRegistry[article.id];
  if (!registry) report('error', 'missing-url-registry-entry', { articleId: article.id });
  if (registry && registry.slug !== article.slug) report('error', 'slug-registry-mismatch', { articleId: article.id, sourceSlug: article.slug, registrySlug: registry.slug });
  if (!categoryIds.has(article.categoryId)) report('error', 'unknown-category', { articleId: article.id, categoryId: article.categoryId });
  if (!article.slug) report('error', 'missing-slug', { articleId: article.id });
  if (canonicalOwners.has(currentPath)) report('error', 'duplicate-canonical-path', { articleId: article.id, otherArticleId: canonicalOwners.get(currentPath), path: currentPath });
  canonicalOwners.set(currentPath, article.id);
  const productMemberships = platforms.flatMap(platform => platform.sections.flatMap(section => section.articleIds.includes(article.id)
    ? [{ productSlug: platform.slug, sectionId: section.id, sectionTitle: section.title, shared: Boolean(section.shared), mainArticle: platform.mainArticleId === article.id }]
    : []));
  const seriesMemberships = articleSeries.flatMap(series => [
    ...(series.existingArticleId === article.id ? [{ seriesId: series.id, role: 'comprehensive-guide', stageId: null, chapterIndex: null }] : []),
    ...series.chapters.flatMap((chapter, index) => chapter.articleId === article.id
      ? [{ seriesId: series.id, role: 'chapter', stageId: chapter.stageId ?? null, chapterIndex: index + 1 }] : []),
  ]);
  return {
    articleId: article.id,
    filePath: file?.filePath ?? 'lib/articles-data.ts',
    sourceType: file ? 'markdown' : 'inline-data',
    title: article.title,
    seoTitle: article.seoTitle ?? null,
    summary: article.summary,
    currentCategoryId: article.categoryId,
    currentSubcategoryId: article.subcategoryId ?? null,
    currentSlug: article.slug ?? null,
    currentPath,
    storageKey: registry?.storageKey ?? null,
    historicalPaths: registry?.legacyPaths ?? [],
    productSlugs: sorted(getPlatformsForArticle(article.id).map(platform => platform.slug)),
    productHubSlugs: sorted(productMemberships.map(membership => membership.productSlug)),
    productMemberships,
    seriesIds: sorted(seriesMemberships.map(membership => membership.seriesId)),
    seriesMemberships,
    seriesResourceIds: sorted(seriesResources.filter(resource => resource.articleId === article.id).map(resource => resource.seriesId)),
    bodySha256: hash(file?.body ?? article.content),
    fileSha256: file?.fileSha256 ?? hash(fs.readFileSync(path.join(root, 'lib/articles-data.ts'))),
  };
});
for (const articleId of Object.keys(articleUrlRegistry)) {
  if (!publishedIds.has(articleId)) report('error', 'registry-without-published-article', { articleId });
}
if (publishedIds.size !== published.length) report('error', 'duplicate-runtime-article-id', {});

const sourcePaths = [
  'lib/articles.ts', 'lib/articles-data.ts', 'lib/articles-fs.ts', 'lib/article-routes.ts',
  'lib/article-url-registry.json', 'lib/article-library.ts', 'lib/platforms.ts',
  'lib/registration-channels.ts',
];
const sourceHashes = [...sourcePaths.map(filePath => ({ filePath, sha256: hash(fs.readFileSync(path.join(root, filePath))) })),
  ...rawFiles.map(file => ({ filePath: file.filePath, sha256: file.fileSha256 }))].sort((a, b) => a.filePath.localeCompare(b.filePath, 'en'));
const counts = {
  publishedArticles: articles.length,
  markdownFiles: rawFiles.length,
  articleCategories: categories.length,
  articleSubcategories: subcategories.length,
  productHubs: platforms.length,
  productCategories: platformCategories.length,
  series: articleSeries.length,
  existingUnlinkedPlannedChapters: plannedChapters.length,
  articlesWithDirectProductMembership: articles.filter(article => article.productSlugs.length).length,
  articlesWithAnyProductHubMembership: articles.filter(article => article.productHubSlugs.length).length,
  articlesWithSeriesMembership: articles.filter(article => article.seriesIds.length).length,
  errors: problems.filter(problem => problem.severity === 'error').length,
  warnings: problems.filter(problem => problem.severity === 'warning').length,
};
const baseline = {
  schemaVersion: 1,
  capturedOn: !args.has('--refresh') && prior?.capturedOn ? prior.capturedOn : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
  scope: 'Local published article data and configured relationships; not a production deployment or semantic audit.',
  sourceFingerprint: hash(JSON.stringify(sourceHashes)),
  counts,
  relationshipDefinitions: {
    productSlugs: 'Configured direct product membership: getPlatformsForArticle, excluding shared prerequisite sections. No inference from brand mentions.',
    productHubSlugs: 'All configured product hub inclusions, including shared prerequisite sections; not equivalent to product ownership.',
    seriesIds: 'Explicit chapter and existing comprehensive guide memberships; stage resource links are recorded separately.',
    bodySha256: 'SHA-256 of authored Markdown body after frontmatter and leading whitespace removal, before image path transformation.',
    plannedChapters: 'Existing series chapters without articleId. They are not published articles or newly created To Do records. sourceKey is a current config locator, not a durable todoId.',
  },
  categories: categories.map(category => ({ ...category, articleCount: articles.filter(article => article.currentCategoryId === category.id).length })),
  subcategories,
  productCategories: platformCategories,
  products: platforms.map(platform => ({ slug: platform.slug, name: platform.name, categoryId: platform.categoryId, mainArticleId: platform.mainArticleId, seriesId: platform.seriesId ?? null })),
  series: articleSeries.map(series => ({ id: series.id, title: series.title, kind: series.kind ?? null, status: series.status, existingArticleId: series.existingArticleId ?? null,
    linkedChapterCount: series.chapters.filter(chapter => chapter.articleId).length, plannedChapterCount: series.chapters.filter(chapter => !chapter.articleId).length })),
  articles,
  plannedChapters,
  seriesResources,
  identityProblems: problems,
  sourceHashes,
};
const json = JSON.stringify(baseline, null, 2) + '\n';
const notes = `# 内容升级基线\n\n记录日期：${baseline.capturedOn}。数据来自当前本地文件，未核对线上部署。\n\n## 数量与身份\n\n- 已发表文章：${counts.publishedArticles} 篇；Markdown/MDX：${counts.markdownFiles} 个。\n- 当前分类：${counts.articleCategories} 个；二级分类：${counts.articleSubcategories} 个。\n- 产品专题：${counts.productHubs} 个，分为 ${counts.productCategories} 类。\n- 系列：${counts.series} 个；现有无链接规划章节：${counts.existingUnlinkedPlannedChapters} 条。规划章节不计入文章数。\n- 有明确产品归属的文章：${counts.articlesWithDirectProductMembership} 篇；计入通用前置课后被产品专题收录的文章：${counts.articlesWithAnyProductHubMembership} 篇。\n- 明确作为系列章节或综合教程的文章：${counts.articlesWithSeriesMembership} 篇。\n- 身份／引用异常：${counts.errors} 项错误、${counts.warnings} 项警告。${problems.length ? '逐项见 baseline.json 的 identityProblems。' : '未发现重复文章 ID、重复规范地址、注册表缺失或产品／系列引用未发表文章。'}\n\n## 关联口径\n\n- productSlugs 复用 getPlatformsForArticle，仅计非 shared 分组；不根据正文中提到品牌自动归属。\n- productHubSlugs 和 productMemberships 保留全部专题收录及 shared 标记。通用转账课可被多家专题引用，但不因此成为每个品牌的专文。\n- seriesIds 包含明确章节与 existingArticleId；阶段资源链接另列 seriesResourceIds 和 seriesResources。\n- plannedChapters 原样保留已有系列占位、序号和说明，不新造 articleId。sourceKey 只是本次配置定位，后续统一 To Do 应分配稳定 todoId 并去重。\n- bodySha256 对作者正文计算，不含 frontmatter、不进行图片地址转换；fileSha256 包含 frontmatter，便于区分正文变化与路由元数据变化。\n- currentPath 调用现有 getArticleRoute；storageKey 与 historicalPaths 从现有注册表读取。不会运行 article:routes 或写回注册表。\n\n## 重复运行\n\n首次生成：\n\n\`\`\`sh\nnode scripts/content-upgrade-inventory.mjs\n\`\`\`\n\n核对当前文件是否仍与基线一致（不写文件）：\n\n\`\`\`sh\nnode scripts/content-upgrade-inventory.mjs --check\n\`\`\`\n\n后续实施会使该核对失败，这是预期的基线差异。只有决定重建基线时才运行 --refresh；先保留旧基线用于迁移验收。脚本仅能写本目录的 baseline.json 和 baseline-notes.md，未修改文章、路由、界面或 package.json。\n\n源文件集合指纹：\`${baseline.sourceFingerprint}\`。\n`;

if (args.has('--check')) {
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== json || !fs.existsSync(notesOutput) || fs.readFileSync(notesOutput, 'utf8') !== notes) {
    throw new Error('Current sources differ from the saved baseline. Preserve the original baseline during migration; use --refresh only for an intentional new snapshot.');
  }
} else {
  if (prior && !args.has('--refresh') && fs.readFileSync(output, 'utf8') !== json) {
    throw new Error('Refusing to overwrite an existing different baseline. Use --check for comparison or --refresh for an intentional new snapshot.');
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, json);
  fs.writeFileSync(notesOutput, notes);
}
console.log(JSON.stringify({ mode: args.has('--check') ? 'check' : 'snapshot', counts, sourceFingerprint: baseline.sourceFingerprint }, null, 2));
if (counts.errors) process.exitCode = 1;
