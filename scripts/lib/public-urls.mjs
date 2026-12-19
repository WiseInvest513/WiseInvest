// The catalog decides what to request. Never follow links found in either XML or HTML.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';

const mainSite = 'https://www.wise-invest.org';
const ticksSite = 'https://www.wise-etf.com';
const localTicks = fileURLToPath(new URL('../../../ewxtf/public/sitemap.xml', import.meta.url));

export function mapPaths(xml, origin = mainSite) {
  if (!/<urlset\b/.test(xml) || !/<\/urlset>\s*$/.test(xml) || /<!DOCTYPE/i.test(xml))
    throw Error('站点地图格式不正确');
  const paths = new Set();
  for (const [, entry] of xml.matchAll(/<url>\s*([\s\S]*?)<\/url>/g)) {
    const locations = [...entry.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)];
    if (locations.length !== 1 || /&(?!amp;|lt;|gt;|quot;|apos;)/.test(locations[0][1]))
      throw Error('地图条目缺少唯一地址或未转义');
    const raw = locations[0][1].replaceAll('&amp;', '&');
    const url = new URL(raw);
    const path = url.pathname + url.search;
    if (url.origin !== origin || url.username || url.password || url.hash ||
        (url.search && (url.pathname !== '/anthology' ||
          [...url.searchParams.keys()].some(k => !['person','file','year'].includes(k)))) ||
        /^\/(?:api|admin|account|login|dev|register|oauth|test|preview-terms)(?:\/|$)/.test(path))
      throw Error('地图出现非公开地址或筛选项 ' + url.pathname);
    const dates = [...entry.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)];
    if (dates.length > 1 || dates.some(([, date]) => !/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/.test(date) ||
        !Number.isFinite(Date.parse(date)))) throw Error('更新时间异常 ' + path);
    if (paths.has(path)) throw Error('地图网址重复 ' + path);
    paths.add(path);
  }
  if (!paths.size || paths.size !== (xml.match(/<url>/g) ?? []).length ||
      paths.size !== (xml.match(/<loc>/g) ?? []).length) throw Error('地图条目不完整');
  return paths;
}

export function pageUrls(root, expected, headers) {
  const errors = [];
  const url = mainSite + expected.path;
  const canonical = root.querySelectorAll('link[rel=canonical]');
  const noindex = root.querySelectorAll('meta').some(el =>
    /^(robots|googlebot)$/i.test(el.getAttribute('name') ?? '') &&
    /\b(noindex|none)\b/i.test(el.getAttribute('content') ?? '')) ||
    /\b(noindex|none)\b/i.test(headers?.get('x-robots-tag') ?? '');
  if (expected.listed || expected.canonical) {
    const target = mainSite + (expected.canonical || expected.path);
    const head = root.querySelectorAll('head link[rel=canonical]');
    const matches = value => value === target || (target === mainSite + '/' && value === mainSite);
    if (canonical.length !== 1 || head.length !== 1 || !matches(head[0].getAttribute('href')))
      errors.push('首选网址缺失、重复或不匹配');
    if (expected.listed && noindex) errors.push('地图收录了 noindex');
    const og = root.querySelectorAll('meta[property="og:url"]');
    if (og.length > 1 || og.some(node => !matches(node.getAttribute('content')))) errors.push('分享网址不匹配');
  }
  if (expected.noindex && !noindex) errors.push('缺少 noindex');
  const destinations = new Set();
  for (const link of root.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    if (!/wise-(?:etf|hold|witness|ipo)\.com|:5555\//i.test(href)) continue;
    let dest;
    try { dest = new URL(href, url); } catch { errors.push('跨站地址无效'); continue; }
    if (/^(?:www\.)?wise-(?:hold|witness|ipo)\.com$/.test(dest.hostname)) errors.push('旧站入口 ' + dest.hostname);
    if (!['wise-etf.com','www.wise-etf.com'].includes(dest.hostname) &&
        !['http://127.0.0.1:5555','http://localhost:5555'].includes(dest.origin)) continue;
    if (dest.origin !== ticksSite && !dest.origin.endsWith(':5555')) errors.push('WiseTicks 域名错误');
    if ((dest.pathname === '/hold' && dest.searchParams.has('symbol')) ||
        (dest.pathname === '/stocks' && dest.searchParams.get('view') === 'macro') ||
        ['/today/etf-premium','/stocks/preview','/stocks-preview','/lazy','/export'].includes(dest.pathname))
      errors.push('未直达 WiseTicks 详情 ' + dest.pathname);
    // A citation to a data endpoint is not a public HTML page.
    if (!dest.pathname.startsWith('/api/')) destinations.add(dest.pathname + dest.search + dest.hash);
  }
  return { urlErrors: [...new Set(errors)], ticks: [...destinations] };
}

// Fixed representative entry points for live checks. The full WiseTicks output
// is validated by its own postbuild, without ever crawling arbitrary sitemap URLs.
const reverseSamples = [
  '/', '/learn/etf', '/learn/stocks', '/learn/crypto', '/onchain', '/ipo', '/hold',
  '/hold/celebrities/buffett', '/hold/celebrities/duan', '/hold/celebrities/lilu',
  '/hold/people/munger', '/ipo/us/377538-118108', '/ipo/us/1391441-118480',
];

export async function reverseLinks(get, mainMap, paths = reverseSamples) {
  const errors = [];
  const targets = new Set();
  for (const path of paths) {
    try {
      const doc = htmlParser.parse(await get(path));
      const canonical = doc.querySelectorAll('head link[rel=canonical]');
      if (canonical.length !== 1 || new URL(canonical[0].getAttribute('href')).href !== ticksSite + path ||
          doc.querySelectorAll('link[rel=canonical]').length !== 1)
        errors.push([path, 'WiseTicks 首选网址异常']);
      for (const link of doc.querySelectorAll('a[href]')) {
        const target = new URL(link.getAttribute('href'), ticksSite);
        if (!['wise-invest.org', 'www.wise-invest.org'].includes(target.hostname)) continue;
        const article = target.pathname === '/anthology' ? target.pathname + target.search : target.pathname;
        if (target.origin !== mainSite || !mainMap.has(article))
          errors.push([path, '主站未列入地图 ' + target.pathname]);
        targets.add(article);
      }
    } catch { errors.push([path, 'WiseTicks 页面读取失败']); }
  }
  if (!targets.size) errors.push(['WiseTicks','缺少返回主站的链接']);
  return { errors, count: targets.size };
}

export async function urlReport(rows, catalog, xml, { live = false, ticksMap, request = fetch,
  ticksDist = ticksMap || live ? undefined : process.env.WISE_TICKS_DIST } = {}) {
  const errors = [];
  const actual = mapPaths(xml);
  const expected = new Set([...catalog].filter(([, value]) => value.listed).map(([path]) => path));
  const missing = [...expected].filter(path => !actual.has(path));
  const extra = [...actual].filter(path => !expected.has(path));
  for (const row of rows) {
    for (const message of row.urlErrors ?? []) errors.push([row.path, message]);
  }
  const links = new Set(rows.flatMap(row => row.ticks ?? []));
  if (!ticksMap && live) {
    const response = await request(ticksSite + '/sitemap.xml', { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw Error('WiseTicks 地图 HTTP ' + response.status);
    ticksMap = await response.text();
  } else if (!ticksMap && ticksDist) ticksMap = readFileSync(join(ticksDist, 'sitemap.xml'), 'utf8');
  else if (!ticksMap && existsSync(localTicks)) ticksMap = readFileSync(localTicks, 'utf8');
  const ticks = ticksMap && mapPaths(ticksMap, ticksSite);
  for (const path of links) {
    const target = new URL(path, ticksSite);
    // The interactive tool workspace deliberately carries noindex.
    if (ticks && target.pathname !== '/tools' && !ticks.has(target.pathname))
      errors.push([target.pathname, 'WiseTicks 地图中无此目标']);
  }
  let reverse;
  if (live || ticksDist) {
    reverse = await reverseLinks(async path => {
      if (!live) return readFileSync(join(ticksDist, path, 'index.html'), 'utf8');
      const result = await request(ticksSite + path, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
      if (!result.ok) throw Error('HTTP ' + result.status);
      return result.text();
    }, actual);
    errors.push(...reverse.errors);
  }
  return { 地图网址: actual.size, 地图缺少: missing, 仅地图列出: extra, 已核对页面: rows.length,
    WiseTicks地图: ticks?.size ?? '独立构建，未提供对站地图', 跨站页面链接: links.size, 回链抽检目标: reverse?.count,
    异常数: errors.length + missing.length + extra.length, 异常示例: errors.slice(0, 12) };
}
