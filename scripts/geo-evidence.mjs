// Fixed public cases only. No credentials, links from responses, arbitrary hosts or crawler impersonation.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';
import { browserReview, inspectBody, localOrigin, pruneHidden } from './geo-review.mjs';
import { responseIssue, robotsPolicy } from './lib/public-access.mjs';
import { mapPaths } from './lib/public-urls.mjs';

export const invest = 'https://www.wise-invest.org';
export const ticks = 'https://www.wise-etf.com';
export const cases = JSON.parse(readFileSync(new URL('../docs/geo/questions.json', import.meta.url)));
const routes = new Map([
  [invest, /^\/(?:questions\/[a-z-]+|articles\/(?:etf|crypto)\/[a-z0-9-]+)$/],
  [ticks, /^\/(?:etf\/\d{6}|hold\/institutions\/buffett|today\/qdii-limits)$/],
]);
export function publicTarget(value) {
  const u = new URL(value);
  if (!routes.get(u.origin)?.test(u.pathname) || u.username || u.password || u.search ||
      u.href !== value || !/^([#][a-z0-9-]+)?$/.test(u.hash)) throw Error('目标不在双站公开样本范围');
  return u;
}

// Group names describe the stated purpose, not verified traffic. User-triggered agents
// can use different controls. Report the literal policy, never infer a successful fetch.
const agents = {
  search: ['Googlebot', 'bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'],
  training: ['GPTBot', 'ClaudeBot'],
  requested: ['ChatGPT-User', 'Claude-User', 'Perplexity-User'],
};

// Use the same matching rules as the existing public-access checks.
export function rulesFor(text, agent, path) {
  if (!/^\s*user-agent\s*:\s*[^\s#]/im.test(text) || /<html\b/i.test(text)) return 'review';
  return robotsPolicy(text).forAgent(agent)(path) ? 'allow' : 'disallow';
}

const compact = s => s.replace(/[\s,，]+/g, '');
function productPage(doc, url) {
  for (const node of doc.querySelectorAll('head script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(node.rawText);
      if (data?.['@type'] === 'WebPage' && data.url === url) return data;
    } catch { /* Other JSON-LD blocks may still be usable. */ }
  }
}

export function examine(item, html, headers = new Headers()) {
  const url = publicTarget(item.target);
  const { issue, chars } = inspectBody(html, { article: url.pathname.startsWith('/articles/') });
  const doc = htmlParser.parse(html);
  const canon = doc.querySelectorAll('link[rel=canonical]');
  const canonical = canon.length === 1 && !!doc.querySelector('head link[rel=canonical]') &&
    canon[0].getAttribute('href') === url.origin + url.pathname;
  const directives = [headers.get('x-robots-tag') ?? '', ...doc.querySelectorAll('meta')
    .filter(el => /^(robots|googlebot|bingbot)$/i.test(el.getAttribute('name') ?? ''))
    .map(el => el.getAttribute('content') ?? '')].join(' ');
  const restricted = /\b(?:noindex|none|nosnippet|max-snippet\s*:\s*0)\b/i.test(directives);
  const entity = item.productSource && productPage(doc, url.href);
  const main = pruneHidden(doc).querySelector('main');
  for (const el of main?.querySelectorAll('aside,nav,footer,[data-nosnippet]') ?? []) el.remove();
  const body = url.pathname.startsWith('/articles/') ? main?.querySelector('[data-reading-body]') : main;
  const anchor = !url.hash || !!body?.querySelector('[id="' + url.hash.slice(1) + '"]');
  const text = compact(body?.text ?? '');
  // Require whole percentages so an unrelated 10.3% cannot pass a 0.3% check.
  const percentages = new Set(text.match(/\d+(?:\.\d+)?%/g) ?? []);
  const missing = item.checks.filter(mark => mark.endsWith('%') ? !percentages.has(mark) : !text.includes(compact(mark)));
  const links = new Set(body?.querySelectorAll('a[href]').filter(el => el.text.trim())
    .map(el => el.getAttribute('href')) ?? []);
  const missingSources = item.sources.filter(link => !links.has(link));
  if (item.detail && !links.has(item.detail)) missing.push('同一产品详情链接');
  // Check the two fields separately. A weekend or disclosure lag can yield different dates.
  const dates = {};
  if (url.pathname.startsWith('/etf/')) {
    for (const field of ['场内价格','基金净值']) {
      dates[field] = text.match(new RegExp(field + '[0-9.]+元?[（(](\\d{4}-\\d{2}-\\d{2})[）)]'))?.[1] ?? null;
      if (!dates[field]) missing.push(field + '日期');
    }
    if (item.productSource) {
      const fund = entity?.about;
      if (fund?.['@type'] !== 'InvestmentFund' || fund.identifier !== url.pathname.split('/').pop() ||
        !fund.name || !text.includes(compact(String(fund.name)))) missing.push('本产品名称与代码标注');
      const docs = Array.isArray(entity?.citation) ? entity.citation : [];
      const sources = new Set(docs.map(d => d?.url));
      if (!sources.has(item.productSource) || docs.some(d => d?.['@type'] !== 'CreativeWork' || !links.has(d.url)) ||
        item.sources.some(s => s !== item.productSource && sources.has(s))) missing.push('本产品独立资料引用');
      const feed = entity?.isBasedOn;
      if (dates['场内价格'] && dates['基金净值']) {
        if (feed?.['@type'] !== 'DataFeed' || feed.url !== ticks + '/api/daily-board') missing.push('行情看板来源');
      } else if (feed) missing.push('无完整日期时仍声称有行情来源');
    }
  } else if (item.id === 'limits') {
    dates.snapshot = text.match(/DAILYDATA·(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
    if (!dates.snapshot) missing.push('快照日期');
  }
  return { canonical, restricted, anchor, chars, issue: issue ?? null, missing, missingSources, dates };
}

async function get(url, type) {
  const r = await fetch(url, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': 'Wise-GEO-Review/1.0 (own-site anonymous check)', Accept: type } });
  const text = await r.text();
  const problem = type === 'text/html' ? responseIssue(r, 200, text) : r.status !== 200 && 'HTTP ' + r.status;
  if (problem) throw Object.assign(Error(problem), { status: r.status });
  return { text, headers: r.headers };
}

export async function review({ port, ticksPort, read = get, browser = false } = {}) {
  const result = { checkedAt: new Date().toISOString(), sites: [] };
  for (const [origin, local] of [[invest, port], [ticks, ticksPort]]) {
    const base = local ? localOrigin(local) : origin;
    const site = { origin, base, rows: [] };
    result.sites.push(site);
    let robots, paths;
    try {
      robots = (await read(base + '/robots.txt', 'text/plain')).text;
      paths = mapPaths((await read(base + '/sitemap.xml', 'application/xml')).text, origin);
      site.mapCount = paths.size;
    } catch (e) {
      site.error = e.message;
      continue;
    }
    const probes = new Map();
    for (const item of cases) {
      const { origin: host, pathname } = publicTarget(item.target);
      if (origin !== host) continue;
      const policy = Object.fromEntries(Object.entries(agents).map(([name,list]) => [name,
        Object.fromEntries(list.map(agent => [agent,rulesFor(robots,agent,pathname)]))]));
      const row = { id: item.id, listed: paths.has(pathname), policy };
      site.rows.push(row);
      if (site.stopped) { row.issue = '已停止，未访问正文'; continue; }
      if (rulesFor(robots, 'Wise-GEO-Review', pathname) !== 'allow') {
        row.issue = 'robots 需要复核，未访问正文';
        continue;
      }
      try {
        const { text, headers } = await read(base + pathname, 'text/html');
        Object.assign(row, { status: 200 }, examine(item,text,headers));
        probes.set(pathname, { article: pathname.startsWith('/articles/') });
      } catch (e) {
        row.status = e.status ?? null;
        row.issue = e.message;
        if (e.status === 429 || e.status === 403 || e.status === 200) site.stopped = true;
      }
    }
    if (browser && !site.stopped) {
      if (origin === invest) {
        for (const path of ['/perk/broker', '/daily/us-ppi-2026-11']) {
          if (rulesFor(robots, 'Wise-GEO-Review', path) === 'allow') probes.set(path, {});
        }
      }
      site.browser = await browserReview(base, probes, true);
    }
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({ options: {
    live: { type:'boolean' }, browser: { type:'boolean' }, port:{ type:'string' }, 'ticks-port':{ type:'string' },
  } });
  if (v.live ? v.port || v['ticks-port'] : !v.port || !v['ticks-port'])
    throw Error('选用 --live 或同时指定本地 --port 与 --ticks-port');
  const result = await review({ port: v.port, ticksPort: v['ticks-port'], browser: v.browser });
  console.log(JSON.stringify(result, null, 2));
  if (result.sites.some(s => s.error || s.browser?.异常页数 || s.rows.some(r => r.issue || !r.listed || !r.canonical || r.restricted ||
      !r.anchor || r.missing.length || r.missingSources.length || Object.values(r.policy.search).some(x => x !== 'allow'))))
    process.exitCode = 1;
}
