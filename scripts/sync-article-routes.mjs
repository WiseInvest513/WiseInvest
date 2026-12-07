import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { walkArticleFiles, parseArticleMarkdown } from './lib/article-validation.mjs';

export function syncArticleRoutes(root, { check = false } = {}) {
  const file = path.join(root, 'lib/article-url-registry.json');
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const source = ts.transpileModule(fs.readFileSync(path.join(root, 'lib/article-uid.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', source)(module, module.exports);
  const { genUid } = module.exports;
  const taxonomy = { exports: {} };
  const taxonomySource = ts.transpileModule(fs.readFileSync(path.join(root, 'lib/articles-data.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('module', 'exports', taxonomySource)(taxonomy, taxonomy.exports);
  const reserved = new Set(['series', 'tags', ...taxonomy.exports.categories.map(c => c.id.toLowerCase())]);
  const next = {}, usedPaths = new Map();
  const claim = (pathname, id) => {
    if (usedPaths.has(pathname) && usedPaths.get(pathname) !== id) throw new Error(`文章网址重复：${pathname}`);
    usedPaths.set(pathname, id);
  };
  for (const articleFile of walkArticleFiles(root)) {
    const { meta } = parseArticleMarkdown(fs.readFileSync(articleFile, 'utf8'));
    if (!meta.id) continue;
    if (Object.hasOwn(next, meta.id)) throw new Error(`重复文章 ID：${meta.id}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug ?? '') || reserved.has(meta.slug)) throw new Error(`请为 ${meta.id} 设置不与分类重名的小写英文 slug`);
    const old = previous[meta.id];
    const currentLegacy = `/articles/${meta.categoryId}/${genUid(meta.id)}`;
    const canonical = `/articles/${meta.slug}`;
    const legacyPaths = [...new Set([...(old?.legacyPaths ?? []), currentLegacy,
      ...(old?.slug && old.slug !== meta.slug ? [`/articles/${old.slug}`] : [])])].filter(p => p !== canonical).sort();
    for (const pathname of [canonical, ...legacyPaths]) claim(pathname, meta.id);
    next[meta.id] = { slug: meta.slug, legacyPaths, storageKey: old?.storageKey ?? canonical };
  }
  const output = JSON.stringify(Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n';
  if (check) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== output) throw new Error('文章网址索引已过期，请运行 npm run article:routes 后复核历史跳转');
  } else if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== output) fs.writeFileSync(file, output);
  return Object.keys(next).length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const count = syncArticleRoutes(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { check: process.argv.includes('--check') });
    console.log(`文章网址：${count} 篇，命名、唯一性与历史跳转索引正常。`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
