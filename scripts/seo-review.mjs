// Run the same ordered checks during editing and during the daily local review.
// --live adds the public deployment comparison and the existing private GSC reader.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createArticleModuleLoader } from './lib/article-validation.mjs';
import { beijingDate, buildReport, readPlatforms } from './platform-review.mjs';
import { run } from './search-console.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const origin = 'https://www.wise-invest.org';

// Check only paths from our own catalog. Never follow URLs supplied by XML.
export async function deployment(paths, request = fetch) {
  const get = path => request(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
  const sitemap = await get('/sitemap.xml');
  if (!sitemap.ok) throw Error('官网站点地图 HTTP ' + sitemap.status);
  const xml = await sitemap.text();
  const listed = new Set([...xml.matchAll(/<loc>\s*(https:\/\/www\.wise-invest\.org\/(?:platforms|questions)(?:\/[a-z0-9-]+)?)\s*<\/loc>/g)].map(m => m[1].slice(origin.length)));
  if (!listed.has('/platforms')) throw Error('站点地图中未识别到产品目录，暂停对比');
  // A sitemap entry can still lead to an error page or a different canonical.
  const results = {};
  const warnings = {};
  for (let i = 0; i < paths.length; i += 3) {
    await Promise.all(paths.slice(i, i + 3).map(async path => {
      try {
        const response = await get(path);
        results[path] = response.status;
        if (response.status !== 200) {
          await response.body?.cancel();
          return;
        }
        const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
        const canonical = html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["']/i)?.[1];
        const noindex = /<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])[^>]*\bcontent=["'][^"']*\bnoindex\b/i.test(html)
          || /\bnoindex\b/i.test(response.headers.get('x-robots-tag') ?? '');
        if (canonical !== origin + path || noindex) warnings[path] = { canonical: canonical ?? null, noindex };
      } catch { results[path] = null; }
    }));
  }
  return {
    官网地图产品相关网址数: [...listed].filter(path => path.startsWith('/platforms')).length,
    官网地图问答中心网址数: [...listed].filter(path => path.startsWith('/questions')).length,
    官网返回200数量: paths.filter(path => results[path] === 200).length,
    已上线但地图未列: paths.filter(path => !listed.has(path) && results[path] === 200),
    官网返回404: paths.filter(path => results[path] === 404),
    规范网址或索引标记异常: paths.filter(path => warnings[path]).map(path => [path, warnings[path]]),
    需复查: paths.filter(path => ![200, 404].includes(results[path])).map(path => [path, results[path]]),
    仅官网地图列出: [...listed].filter(path => !paths.includes(path)),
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

export async function review({live, test = testGroup, checkSite = deployment, google = run}) {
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
    ...test(['platforms', 'site-search', 'platform-invitation', 'perk-overview', 'article-taxonomy']),
    品牌: platforms.length, 分类对比页: platformCollections.length, 含目录和问答: paths.length,
  }));
  if (live) await step('P0 官网与本地差异', () => checkSite([...paths, ...questionPaths]));
  await step('P0 历史文章内链', () => ({
    ...test(['platform-reading-links', 'article-link-card', 'article-inline-links', 'article-access-short-links',
      'article-slug-routes', 'article-route-dispatch', 'content-upgrade-v2']),
    有品牌回链的文章: backlinks.length, 品牌回链: backlinks.reduce((a,b) => a+b, 0), 分类回链: guides.length,
  }));
  await step('P1 产品横向对比', () => test(['platform-compare']));
  await step('P1 产品资料', () => {
    const { platformReviewBaseline } = load('lib/platform-review-baseline.ts');
    const report = buildReport(asOf, readPlatforms(asOf, load), platformReviewBaseline);
    return { ...test(['platform-review']), 有官方核对记录: report.withEvidence, 状态: report.counts,
      需核对: report.items.filter(p => !['scheduled', 'unreviewed'].includes(p.status)).map(p => [p.slug, p.status, p.reasons]),
      待首次核对: report.items.filter(p => p.status === 'unreviewed').map(p => p.slug), 已移除: report.removed };
  });
  await step('P1 Search Console', () => live ? google(['daily']) : { 状态: '离线模式，未读取 Google' });
  await step('P2 产品问答', () => ({
    ...test(['platform-questions', 'question-directory']), 问答数: questionGroups.reduce((n,g) => n + g.entries.length, 0),
    独立问答专题: questionTopics.length,
  }));
  return { 北京日期: asOf, 步骤: steps };
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const { values } = parseArgs({ options: { live: { type: 'boolean', default: false } } });
  const result = await review(values);
  console.log(JSON.stringify(result, null, 2));
  if (result.步骤.some(row => row.异常 || row.需核对?.some(([,status]) => status !== 'soon') || row.已移除?.length)) process.exitCode = 1;
}
