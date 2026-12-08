import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { walkArticleFiles, parseArticleMarkdown } from './lib/article-validation.mjs';

const segmentPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reservedNamespaces = new Set(['categories', 'series', 'tags', 'api', 'feed', 'search', 'all']);
const registryFile = root => path.join(root, 'lib/article-url-registry.json');

function loadUid(root) {
  const source = fs.readFileSync(path.join(root, 'lib/article-uid.ts'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', compiled)(module, module.exports);
  return module.exports.genUid;
}

/** Validate the same prospective registry at draft review, publication and prebuild. */
export function buildArticleRouteRegistry(root, metadata, { draft } = {}) {
  const file = registryFile(root);
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const taxonomy = JSON.parse(fs.readFileSync(path.join(root, 'lib/article-taxonomy-data.json'), 'utf8'));
  const domains = new Map(taxonomy.domains.map(domain => [domain.id, domain.routeSegment]));
  const assignments = new Map(taxonomy.articleAssignments.map(entry => [entry.articleId, entry]));
  const domainSegments = new Set(domains.values());
  const legacyDirectories = new Set((taxonomy.legacyCategoryEntries ?? []).map(entry => entry.legacyPath.toLowerCase()));
  const reservedSlugs = new Set(['categories', 'series', 'tags', ...domainSegments, ...[...legacyDirectories].map(p => p.split('/').pop())]);
  const usedPaths = new Map(), slugs = new Map(), next = new Map();
  const genUid = loadUid(root);

  function claim(pathname, id, index = usedPaths) {
    const key = pathname.toLowerCase();
    const owner = index.get(key);
    if (owner !== undefined && owner !== id) throw new Error(`文章网址或 slug 重复：${pathname}（${owner} 与 ${id}）`);
    index.set(key, id);
  }

  for (const meta of metadata) {
    if (!meta.id) continue;
    if (next.has(meta.id)) throw new Error(`重复文章 ID：${meta.id}`);
    const old = Object.hasOwn(previous, meta.id) ? previous[meta.id] : undefined;
    if (!segmentPattern.test(meta.slug ?? '') || (old?.slug !== meta.slug && reservedSlugs.has(meta.slug))) {
      throw new Error(`请为 ${meta.id} 设置不与目录重名的小写英文 slug`);
    }
    claim(meta.slug, meta.id, slugs);
    const assignment = assignments.get(meta.id);
    const displaySegment = domains.get(assignment?.domainId);
    const plannedSegment = draft?.id === meta.id ? draft.routeCategory : undefined;
    // Only the first publication uses the current domain. Historical taxonomy
    // snapshots and later directory moves do not set or change published URLs.
    const routeCategory = old?.routeCategory ?? displaySegment ?? plannedSegment;
    if (!segmentPattern.test(routeCategory ?? '') || reservedNamespaces.has(routeCategory) ||
        (!old?.routeCategory && (!domainSegments.has(routeCategory) || (assignment && !displaySegment)))) {
      throw new Error(`请在文章分类表为 ${meta.id} 配置有效的首发主领域 routeCategory`);
    }
    if (plannedSegment !== undefined && plannedSegment !== routeCategory) {
      throw new Error(`${meta.id} 草稿的 routeCategory 与已确定的主领域不一致`);
    }
    const canonical = `/articles/${routeCategory}/${meta.slug}`;
    const legacy = new Set(old?.legacyPaths ?? []);
    const uid = genUid(meta.id);
    if (old) {
      legacy.add(old.routeCategory ? `/articles/${old.routeCategory}/${old.slug}` : `/articles/${old.slug}`);
      if (!old.routeCategory) legacy.add(`/articles/${meta.categoryId}/${uid}`);
    }
    legacy.delete(canonical);
    const legacyPaths = [...legacy].sort();
    claim(canonical, meta.id);
    claim(`/s/${uid}`, meta.id);
    for (const pathname of legacyPaths) {
      const match = /^\/articles\/([a-zA-Z0-9_-]+)(?:\/([a-zA-Z0-9_-]+))?$/.exec(pathname);
      if (!match || reservedNamespaces.has(match[1].toLowerCase()) || legacyDirectories.has(pathname.toLowerCase())) {
        throw new Error(`无效或被目录占用的历史地址：${pathname}`);
      }
      claim(pathname, meta.id);
      if (!match[2]) claim(match[1], meta.id, slugs);
    }
    next.set(meta.id, { slug: meta.slug, routeCategory, legacyPaths, storageKey: old?.storageKey ?? canonical });
  }
  for (const id of Object.keys(previous)) {
    if (!next.has(id)) throw new Error(`已登记文章 ${id} 缺少源文件，拒绝移除其已有地址记录`);
  }
  return Object.fromEntries([...next].sort(([a], [b]) => a.localeCompare(b)));
}

export function syncArticleRoutes(root, { check = false, publish } = {}) {
  const file = registryFile(root);
  // Serialize concurrent publications and npm route synchronizations. The
  // prospective article participates in validation before its file is visible.
  const lock = file + '.lock';
  if (!check) {
    try { fs.closeSync(fs.openSync(lock, 'wx')); }
    catch (error) {
      if (error.code === 'EEXIST') throw new Error(`文章网址正在同步，请稍后重试；进程异常中止后可检查 ${lock}`);
      throw error;
    }
  }
  const stage = file + '.' + randomUUID() + '.tmp';
  let installed = false;
  try {
    const metadata = walkArticleFiles(root).map(filename => parseArticleMarkdown(fs.readFileSync(filename, 'utf8')).meta);
    const candidate = publish && parseArticleMarkdown(publish.raw).meta;
    if (candidate) metadata.push(candidate);
    const next = buildArticleRouteRegistry(root, metadata);
    if (candidate && next[candidate.id]?.routeCategory !== publish.routeCategory) {
      throw new Error('首发主领域已变化，请重新核对草稿的 routeCategory');
    }
    const output = JSON.stringify(next, null, 2) + '\n';
    const changed = !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== output;
    if (check && changed) throw new Error('文章网址索引已过期，请运行 npm run article:routes 后复核历史跳转');
    if (!check && changed) fs.writeFileSync(stage, output, { flag: 'wx' });
    if (!check && publish) {
      fs.mkdirSync(path.dirname(publish.target), { recursive: true });
      fs.writeFileSync(publish.target, publish.raw, { flag: 'wx', mode: 0o644 });
      installed = true;
    }
    if (!check && changed) fs.renameSync(stage, file);
    return Object.keys(next).length;
  } catch (error) {
    if (installed && fs.readFileSync(publish.target, 'utf8') === publish.raw) fs.unlinkSync(publish.target);
    throw error;
  } finally {
    if (!check) {
      fs.rmSync(stage, { force: true });
      fs.unlinkSync(lock);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const count = syncArticleRoutes(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { check: process.argv.includes('--check') });
    console.log(`文章网址：${count} 篇，命名、唯一性与历史跳转索引正常。`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
