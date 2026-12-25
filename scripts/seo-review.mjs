// Run the same ordered checks during editing and during the daily local review.
// --live adds the public deployment comparison and the existing private GSC reader.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketReview } from './lib/market-review.mjs';
import { syncVideos } from './youtube-sync.mjs';
import { accessPair } from './lib/public-access.mjs';
import { parseArgs } from 'node:util';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';
import { createArticleModuleLoader } from './lib/article-validation.mjs';
import { beijingDate, buildReport, readPlatforms } from './platform-review.mjs';
import { run } from './search-console.mjs';
import { urlReport } from './lib/public-urls.mjs';
import { browserReview, fetchPublic, hasDocumentText, inspectBody, localOrigin, pruneHidden, publicCatalog, summarize } from './geo-review.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const origin = 'https://www.wise-invest.org';

// Inspect the response before the browser moves streamed tags into the head.
export function inspectPage(html, headers, expected, document = false) {
  const root = htmlParser.parse(html);
  const links = root.querySelectorAll('link[rel="canonical"]');
  const head = root.querySelectorAll('head link[rel="canonical"]');
  const canonical = head.length === 1 ? head[0].getAttribute('href') ?? null : null;
  const noindex = root.querySelectorAll('meta').some(meta =>
    /^(robots|googlebot)$/i.test(meta.getAttribute('name') ?? '') &&
    /\bnoindex\b/i.test(meta.getAttribute('content') ?? ''))
    || /\bnoindex\b/i.test(headers.get('x-robots-tag') ?? '');
  const issues = { canonical, noindex };
  if (links.length !== 1 || head.length !== 1) issues.规范标签数 = { head: head.length, total: links.length };
  if (document && !hasDocumentText(pruneHidden(root))) issues.缺少初始正文 = true;
  if (canonical !== expected || noindex || issues.规范标签数 || issues.缺少初始正文) return issues;
}

export function readingProbes(load) {
  const { getArticleRoute, articleUrlRegistry } = load('lib/article-routes.ts');
  const { entries, documentHref } = load('lib/anthology/catalog.ts');
  const series = [
    ['nasdaq-investment-guide', 'series=nasdaq-investing'],
    ['huifeng-register', 'series=us-stock-zero-to-one'],
    ['kraken-guide', 'series=crypto-tools&route=crypto-u-card-consume'],
  ];
  const probes = series.flatMap(([id, query]) => {
    if (!Object.hasOwn(articleUrlRegistry, id)) throw Error('阅读抽检文章 ID 未登记：' + id);
    const canonical = getArticleRoute({ id });
    return [{ path: canonical, canonical }, { path: canonical + '?' + query, canonical }];
  });
  const samples = [entries.find(e => e.years?.includes(2022)), entries.find(e => e.id === 'lilu-columbia-2026-10-05'),
    entries.find(e => e.id === 'duan-business-2025段永平方略访谈')];
  for (const entry of samples) {
    if (!entry) throw Error('文集检查样本已变更，请核对资料登记');
    const path = documentHref(entry, entry.years ? 2022 : undefined);
    probes.push({ path, canonical: path, document: true });
  }
  return probes;
}

// Check only paths from our own catalog. Never follow URLs supplied by XML.
export async function deployment(paths, request = fetch, probes = [], catalog) {
  const get = path => request(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
  const sitemap = await get('/sitemap.xml');
  if (!sitemap.ok) throw Error('官网站点地图 HTTP ' + sitemap.status);
  const xml = await sitemap.text();
  const listed = new Set([...xml.matchAll(/<loc>\s*(https:\/\/www\.wise-invest\.org\/(?:platforms|questions)(?:\/[a-z0-9-]+)?)\s*<\/loc>/g)].map(m => m[1].slice(origin.length)));
  if (!listed.has('/platforms')) throw Error('站点地图中未识别到产品目录，暂停对比');
  // A sitemap entry can still lead to an error page or a different canonical.
  const results = {};
  const warnings = {};
  const initial = new Map();
  const checks = [...paths.map(path => ({ path, canonical: path })), ...probes];
  for (let i = 0; i < checks.length; i += 3) {
    await Promise.all(checks.slice(i, i + 3).map(async ({ path, canonical, document }) => {
      try {
        const response = await get(path);
        results[path] = response.status;
        if (response.status !== 200) {
          await response.body?.cancel();
          return;
        }
        const html = await response.text();
        warnings[path] = inspectPage(html, response.headers, origin + canonical, document);
        if (catalog?.has(path)) initial.set(path, inspectBody(html, catalog.get(path), response.headers));
      } catch { results[path] = null; }
    }));
  }
  const locations = new Set([...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1].replaceAll('&amp;', '&')));
  const rows = catalog && await fetchPublic(catalog, get, initial);
  let urls;
  if (rows && [...catalog.values()].some(item => item.listed)) {
    try { urls = await urlReport(rows, catalog, xml, { live: true, request }); }
    catch (error) { urls = { 异常数: 1, 异常: error.message }; }
  }
  const access = urls && await accessPair({live:true,request});
  return {
    ...(access && { 公开访问: access }),
    ...(rows && { 公开正文: summarize(rows), 网址验收: urls }),
    官网地图产品相关网址数: [...listed].filter(path => path.startsWith('/platforms')).length,
    官网地图问答中心网址数: [...listed].filter(path => path.startsWith('/questions')).length,
    官网返回200数量: paths.filter(path => results[path] === 200).length,
    已上线但地图未列: paths.filter(path => !listed.has(path) && results[path] === 200),
    官网返回404: paths.filter(path => results[path] === 404),
    规范网址或索引标记异常: paths.filter(path => warnings[path]).map(path => [path, warnings[path]]),
    需复查: paths.filter(path => ![200, 404].includes(results[path])).map(path => [path, results[path]]),
    仅官网地图列出: [...listed].filter(path => !paths.includes(path)),
    阅读入口抽检数: probes.length,
    阅读入口异常: probes.flatMap(({ path, canonical }) => {
      const sitemap = locations.has(origin + canonical) && (path === canonical || !locations.has(origin + path));
      return results[path] === 200 && !warnings[path] && sitemap ? [] :
        [{ path, status: results[path], sitemap, ...warnings[path] }];
    }),
  };
}

function testGroup(files) {
  const args = files.map(name => 'tests/' + name + '.test.mjs');
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...args], {
    cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const failed = result.stdout?.split('\n').filter(line => line.startsWith('not ok '));
    throw Error((failed?.join('、') || '测试未正常结束') + '。复查 node --test ' + args.join(' '));
  }
  return { 通过: Number(result.stdout.match(/^# pass (\d+)/m)?.[1]) };
}

export async function review({live, port, test = testGroup, checkSite = deployment, google = run, browser = browserReview, market = marketReview, videos = syncVideos}) {
  const load = createArticleModuleLoader(root);
  const { platforms, getPlatformHref, getPlatformArticleIds, getPlatformsForArticle } = load('lib/platforms.ts');
  const { platformCollections } = load('lib/platform-collections.ts');
  const { questionGroups, questionsPath } = load('lib/platform-questions.ts');
  const { questionTopics } = load('lib/question-topics.ts');
  const guides = platformCollections.flatMap(c => c.guides);
  const articles = new Set(platforms.flatMap(getPlatformArticleIds));
  const backlinks = [...articles].map(id => getPlatformsForArticle(id).length).filter(Boolean);
  const paths = ['/platforms', ...[...platforms, ...platformCollections].map(p => getPlatformHref(p.slug)), questionsPath];
  const questionPaths = ['/questions', ...questionTopics.map(t => '/questions/' + t.slug)];
  const asOf = beijingDate();
  const steps = [];
  // Keep collecting independent evidence on failure. The first failure retains priority.
  async function step(name, check) {
    try { steps.push({ 项目: name, ...await check() }); }
    catch (error) { steps.push({ 项目: name, 异常: error.message }); }
  }
  await step('P0 产品与分类', () => ({
    ...test(['platforms', 'site-search', 'platform-invitation', 'perk-overview', 'article-taxonomy', 'public-html-pilot', 'geo-review', 'public-urls', 'public-access', 'youtube-sync']),
    品牌: platforms.length, 分类对比页: platformCollections.length, 含目录和问答: paths.length,
  }));
  if (live) await step('P0 官网与本地差异', () => checkSite([...paths, ...questionPaths], fetch, readingProbes(load), publicCatalog(load)));
  if (port) await step('P0 本机公开正文', async () => {
    const base = localOrigin(port);
    const catalog = publicCatalog(load);
    const rows = await fetchPublic(catalog, path =>
      fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) }));
    const map = await fetch(base + '/sitemap.xml', { redirect: 'error', signal: AbortSignal.timeout(15000) });
    return { 公开访问: await accessPair({ base }), 公开正文: summarize(rows), 网址验收: await urlReport(rows, catalog, await map.text()) };
  });
  if (live || port) await step('P0 无脚本浏览器', async () => ({
    无脚本浏览器: await browser(live ? origin : localOrigin(port), publicCatalog(load)),
  }));
  await step('P0 历史文章内链', () => ({
    ...test(['platform-reading-links', 'article-registration', 'article-learning-links', 'article-link-card', 'article-inline-links', 'article-access-short-links',
      'article-slug-routes', 'article-route-dispatch', 'content-upgrade-v2']),
    有品牌回链的文章: backlinks.length, 品牌回链: backlinks.reduce((a,b) => a+b, 0), 分类回链: guides.length,
  }));
  await step('P1 产品横向对比', () => test(['platform-compare']));
  await step('P1 产品资料', async () => {
    const { platformReviewBaseline } = load('lib/platform-review-baseline.ts');
    const report = buildReport(asOf, readPlatforms(asOf, load), platformReviewBaseline);
    return { ...test(['platform-review','mcp-funds','mcp-ipo','mcp-hold','mcp-holder-detail','market-review']), 市场数据: await market({ live }), 有官方核对记录: report.withEvidence, 状态: report.counts,
      需核对: report.items.filter(p => !['scheduled', 'unreviewed'].includes(p.status)).map(p => [p.slug, p.status, p.reasons]),
      待首次核对: report.items.filter(p => p.status === 'unreviewed').map(p => p.slug), 已移除: report.removed };
  });
  if (live) await step('P1 频道公开链接', async () => {
    const result = await videos();
    return result.未在公开列表.length || result.日期变化?.length
      ? { ...result, 异常: '在用视频的公开状态或日期变化，需核对' } : result;
  });
  await step('P1 Search Console', () => live ? google(['daily']) : { 状态: '离线模式，未读取 Google' });
  await step('P2 产品问答', () => ({
    ...test(['platform-questions', 'question-directory']), 问答数: questionGroups.reduce((n,g) => n + g.entries.length, 0),
    独立问答专题: questionTopics.length,
  }));
  return { 北京日期: asOf, 步骤: steps };
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const { values } = parseArgs({ options: { live: { type: 'boolean', default: false }, port: { type: 'string' } } });
  if (values.live && values.port) throw Error('请分别运行官网检查和本机端口检查');
  const result = await review(values);
  console.log(JSON.stringify(result, null, 2));
  if (result.步骤.some(row => row.异常 || row.市场数据?.异常数 || row.公开访问?.异常数 || row.网址验收?.异常数 || row.公开正文?.异常页数 || row.无脚本浏览器?.异常页数 ||
    row.需核对?.some(([,status]) => status !== 'soon') || row.已移除?.length)) process.exitCode = 1;
}
