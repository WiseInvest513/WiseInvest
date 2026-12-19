// Offline builds and HTTP checks share a single definition of readable initial HTML.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageUrls, urlReport } from './lib/public-urls.mjs';
import { marketReview } from './lib/market-review.mjs';
import { accessPair } from './lib/public-access.mjs';
import { parseArgs } from 'node:util';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const site = 'https://www.wise-invest.org';

// Never treat the URLs of a remote XML document as a request queue. The
// application owns both its sitemap and the public entry points outside it.
export function publicCatalog(load = createArticleModuleLoader(root)) {
  const paths = new Map();
  const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
  const articles = new Set(getAllArticles().map(item => getArticleRoute(item)));
  for (const { url } of load('app/sitemap.ts').default()) {
    const { pathname, search, searchParams } = new URL(url.replaceAll('&amp;', '&'));
    if (/^\/(?:api|admin|account|dev|login|register|oauth|reset-password|test|preview-terms)(?:\/|$)/.test(pathname))
      throw Error('站点地图含非公开入口 ' + pathname);
    if (paths.has(pathname + search)) throw Error('目录地址重复 ' + pathname + search);
    paths.set(pathname + search, {
      listed: true, article: articles.has(pathname),
      document: pathname === '/anthology' && searchParams.has('file'),
    });
  }
  const { perkSections } = load('app/perk/data.ts');
  const { videoData, archivedVideos, genVideoUid } = load('lib/public-videos.ts');
  const libraries = ['/videos', '/practice/video-content'];
  const extra = [
    '/airdrop', '/airdrop/exchange', '/guide/exchange-referral', '/practice/airdrop-tutorials',
    '/practice/bitget-corner', '/vip', '/vip/apply', '/point', '/article513', '/url513',
    '/tools/values-corrector', '/tools/airdrop-tracker', '/tools/exchange-airdrop', '/tools/fomc-calendar',
    '/tools/portfolio-tracker', '/tools/token-scanner', '/tools/god-mode/index-yields',
    '/tools/god-mode/stock-ranker', ...libraries, ...perkSections.map(row => '/perk/' + row.slug),
  ];
  for (const path of extra) if (!paths.has(path)) paths.set(path, {});
  for (const library of libraries) for (const video of videoData) {
    paths.set(library + '/' + genVideoUid(video.id), { video: video.title, youtubeId: video.youtubeId });
  }
  for (const library of libraries) for (const video of archivedVideos) {
    paths.set(library + '/' + genVideoUid(video.id), { archivedVideo: video.title, noindex: true });
  }
  const aliases = new Map([['/tools/airdrop-tracker','/airdrop'], ['/tools/exchange-airdrop','/airdrop/exchange']]);
  for (const [path, item] of paths) {
    item.path = path;
    if (['/tools/values-corrector','/point','/vip/apply','/article513','/url513'].includes(path)) item.noindex = true;
    else if (!item.listed) item.canonical = aliases.get(path) ?? path.replace(/^\/practice\/video-content(?=\/|$)/, '/videos');
  }
  return paths;
}

const compact = node => node?.text.replace(/\s+/g, ' ').trim() ?? '';

export function pruneHidden(root) {
  // React may stream a complete second copy under <div hidden id="S:…">.
  // Ignore those nodes and script payloads even when the HTML contains the title.
  for (const node of root.querySelectorAll('script,style,template,noscript,svg,[hidden],[aria-hidden="true"]')) node.remove();
  for (const node of root.querySelectorAll('[style]')) {
    if (/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden)\b/i.test(node.getAttribute('style'))) node.remove();
  }
  for (const node of root.querySelectorAll('.hidden')) {
    // A responsive Tailwind element may be displayed at another breakpoint.
    if (!/\b(?:sm|md|lg|xl|2xl):(?:inline|block|flex|grid|table|contents)/.test(node.getAttribute('class'))) node.remove();
  }
  return root;
}

export function hasDocumentText(root) {
  return root.querySelectorAll('article [data-large] p,article [data-large] li').some(node => compact(node));
}

export function inspectBody(html, expected = {}, headers) {
  const root = htmlParser.parse(html);
  const urls = expected.path ? pageUrls(root, expected, headers) : {};
  return { ...urls, ...inspectMain(pruneHidden(root).querySelector('main'), expected) };
}

function inspectMain(main, expected) {
  if (!main) return { issue: '缺少可见主区', chars: 0, links: 0 };
  const heading = main.querySelectorAll('h1').some(h => compact(h) || h.querySelector('img[alt]')?.getAttribute('alt')?.trim());
  const stats = { chars: compact(main).length, links: main.querySelectorAll('a[href]').length };
  const fail = issue => ({ ...stats, issue });
  if (!heading) return fail('缺少可见主标题');
  if (expected.document && !hasDocumentText(main)) return fail('文集缺少可读段落');
  if (expected.article && !compact(main.querySelector('[data-reading-body]'))) return fail('文章缺少可读正文');
  if (expected.video && (!main.querySelector('iframe[title]') ||
    !compact(main).includes(expected.video.replace(/\s+/g, ' ').trim()))) return fail('未呈现指定视频');
  if (expected.youtubeId && (main.querySelector('iframe')?.getAttribute('src') !== 'https://www.youtube.com/embed/' + expected.youtubeId ||
    !main.querySelector('a[href="https://www.youtube.com/watch?v=' + expected.youtubeId + '"]'))) return fail('YouTube 编号不匹配');
  if (expected.archivedVideo && (main.querySelector('iframe') ||
    !compact(main.querySelector('[data-archived-video]')).includes(expected.archivedVideo))) return fail('失效视频仍在播放或缺少提示');
  for (const node of main.querySelectorAll('h1,nav,aside,footer')) node.remove();
  const body = compact(main).replace(/(?:正在)?加载(?:中|[\u4e00-\u9fff ]{1,8}中?)?[.…。 ]*|loading[ .…]*/gi, '').trim();
  if (body.length < 10) return fail('主区仅有标题、导航或加载提示');
  return stats;
}

export function summarize(rows) {
  const failures = rows.filter(row => row.issue);
  return {
    检查页数: rows.length, 可读页数: rows.length - failures.length,
    异常页数: failures.length, 异常示例: failures.slice(0, 12).map(({ path, issue }) => [path, issue]),
  };
}

export async function fetchPublic(paths, get, seen = new Map()) {
  const queue = [...paths].filter(([path]) => !seen.has(path));
  async function worker() {
    for (let item; (item = queue.shift());) {
      const [path, expected] = item;
      try {
        const response = await get(path);
        if (response.status !== 200) {
          await response.body?.cancel();
          seen.set(path, { issue: 'HTTP ' + response.status });
        } else seen.set(path, inspectBody(await response.text(), expected, response.headers));
      } catch (error) {
        seen.set(path, { issue: '无法读取 ' + error.name });
      }
    }
  }
  await Promise.all([worker(), worker()]);
  return [...paths.keys()].map(path => ({ path, ...seen.get(path) }));
}

// No network, cookies, production accounts or dependency on a running server.
// Server-rendered routes are tested by the HTTP review instead.
export function builtPages(paths) {
  const dir = resolve(root, process.env.NEXT_BUILD_DIR || '.next', 'server/app');
  const rows = [];
  for (const [path, expected] of paths) {
    if (path.includes('?')) continue;
    const file = join(dir, path === '/' ? 'index.html' : path + '.html');
    if (existsSync(file)) rows.push({ path, ...inspectBody(readFileSync(file, 'utf8'), expected) });
  }
  if (!rows.length) throw Error('未找到预渲染 HTML，请核对构建目录');
  return rows;
}

export function localOrigin(port) {
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) throw Error('请指定本机端口号');
  return 'http://127.0.0.1:' + port;
}

// Sample with CSS applied: HTML-only validation cannot resolve computed styles.
// Anonymous GETs only. Never reuse the operator's session, load frames or follow redirects.
export async function browserReview(target, catalog, all = false) {
  const { chromium } = await import('playwright-core');
  const executablePath = process.env.CHROME_PATH || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].find(path => existsSync(path));
  if (!executablePath) throw Error('找不到本机 Chrome，请设置 CHROME_PATH。无脚本浏览器检查未执行');
  const samples = new Set(['/', '/questions/cpi', '/witness', '/articles', '/platforms', '/perk/bank',
    '/roadmap', '/roadmap/fund-flow', '/tools', '/tools/gas-tracker', '/practice/dca-investment',
    '/tweets', '/resources', '/daily', '/market-calendar', '/wealth', '/mcp']);
  for (const type of ['article', 'document', 'video']) {
    const first = [...catalog].find(([, meta]) => meta[type]);
    if (first) samples.add(first[0]);
  }
  const paths = [...catalog].filter(([path]) => all || samples.has(path));
  const rows = [];
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block',
        viewport: { width, height: width === 390 ? 844 : 900 } });
      await context.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        const allowed = request.resourceType() === 'stylesheet' ||
          (request.isNavigationRequest() && !request.frame().parentFrame() && !request.redirectedFrom());
        return url.origin === target && allowed && request.method() === 'GET' ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      for (const [path, expected] of paths) {
        const row = { path: width + 'px ' + path };
        try {
          const response = await page.goto(target + path, { waitUntil: 'load', timeout: 20000 });
          if (response?.status() !== 200) row.issue = 'HTTP ' + response?.status();
          else row.issue = await page.evaluate(expected => {
            const main = document.querySelector('main');
            const visible = el => el?.getClientRects().length && getComputedStyle(el).visibility === 'visible';
            const text = el => el?.innerText.replace(/\s+/g, ' ').trim() || '';
            if (!visible(main)) return '主区不可见';
            const heading = [...main.querySelectorAll('h1')].find(el =>
              visible(el) && (text(el) || el.querySelector('img[alt]')?.alt.trim()));
            if (!heading) return '主标题不可见';
            const body = expected.document ? main.querySelector('article [data-large]') :
              expected.article ? main.querySelector('[data-reading-body]') : main;
            if (!visible(body) || text(body).replace(text(heading), '').length < 10) return '正文不可见';
            if (expected.video && main.querySelector('iframe')?.title !== expected.video) return '视频选择有误';
            return null;
          }, expected);
        } catch (error) { row.issue = '浏览器无法读取 ' + error.name; }
        rows.push(row);
      }
      await context.close();
    }
  } finally { await browser.close(); }
  return summarize(rows);
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const { values } = parseArgs({ options: {
    live: { type: 'boolean' }, port: { type: 'string' }, built: { type: 'boolean' }, all: { type: 'boolean' },
  } });
  if ([values.live, values.port, values.built].filter(Boolean).length > 1 || (values.built && values.all))
    throw Error('选择 --live、--port 或 --built 其中一个，--all 用于浏览器全量复核');
  const paths = publicCatalog();
  const target = values.live ? site : localOrigin(values.port ?? '3002');
  const rows = values.built ? builtPages(paths) : await fetchPublic(paths,
    path => fetch(target + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) }));
  const report = summarize(rows);
  const xml = values.built
    ? readFileSync(resolve(root, process.env.NEXT_BUILD_DIR || '.next', 'server/app/sitemap.xml.body'), 'utf8')
    : await fetch(target + '/sitemap.xml', { redirect: 'error', signal: AbortSignal.timeout(15000) }).then(r => r.text());
  const urls = await urlReport(rows, paths, xml, { live: values.live });
  const access = await accessPair({ live: values.live, base: target,
    builtDir: values.built ? resolve(root, process.env.NEXT_BUILD_DIR || '.next', 'server/app') : undefined });
  const market = await marketReview({live:values.live});
  const browser = values.built ? undefined : await browserReview(target, paths, values.all);
  console.log(JSON.stringify({ 范围: values.built ? '构建静态页' : target, ...report, 公开访问: access, 市场数据: market, 网址验收: urls, 无脚本浏览器: browser }, null, 2));
  if (market.异常数 || access.异常数 || urls.异常数 || report.异常页数 || browser?.异常页数) process.exitCode = 1;
}
