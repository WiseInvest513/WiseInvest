// Only fixed, anonymous GETs. The downloaded sitemap never supplies request URLs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapPaths } from './public-urls.mjs';

const agents = ['*', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Googlebot'];
const sites = {
  main: { origin: 'https://www.wise-invest.org', samples: ['/', '/questions', '/witness', '/mcp'],
    missing: ['', '/articles/crypto', '/questions', '/videos', '/practice/video-content', '/roadmap', '/platforms', '/perk'] },
  ticks: { origin: 'https://www.wise-etf.com', samples: ['/', '/hold', '/ipo/us', '/etf/159501'],
    missing: ['', '/fund', '/etf', '/ipo/us', '/ipo/hk', '/ipo/cn', '/hold/institutions', '/hold/celebrities', '/learn/etf/articles'] },
};

// Match the published path patterns (including * and end anchors). A dedicated
// agent group supersedes the fallback. Merge repeated groups and prefer the
// most specific rule, with Allow winning ties.
export function robotsPolicy(text) {
  const groups = [];
  const maps = [];
  let group;
  for (const line of text.split(/\r?\n/)) {
    const part = /^\s*([a-z-]+)\s*:\s*([^#]*)/i.exec(line);
    if (!part) continue;
    const key = part[1].toLowerCase(), value = part[2].trim();
    if (key === 'sitemap') maps.push(value);
    if (key === 'user-agent' && value) {
      if (!group || group.started) groups.push(group = { names: [], rules: [] });
      group.names.push(value.toLowerCase());
    }
    if (!group || !['allow','disallow'].includes(key)) continue;
    group.started = true;
    if (!value) continue;
    const end = value.endsWith('$');
    const pattern = end ? value.slice(0,-1) : value;
    // Match wildcard pieces in order without compiling a remote regular expression.
    const parts = pattern.split('*');
    function matches(path) {
      if (parts.length === 1) return end ? path === pattern : path.startsWith(pattern);
      if (!path.startsWith(parts[0])) return false;
      let at = parts[0].length;
      for (const piece of parts.slice(1,-1)) {
        const pos = path.indexOf(piece, at);
        if (pos < 0) return false;
        at = pos + piece.length;
      }
      const last = parts.at(-1);
      return end ? path.endsWith(last) && path.length >= at + last.length : path.includes(last, at);
    }
    group.rules.push({ allow: key === 'allow', length: value.length, matches });
  }
  return { maps, forAgent(agent) {
    const exact = groups.filter(g => g.names.includes(agent.toLowerCase()));
    const rules = (exact.length ? exact : groups.filter(g => g.names.includes('*')))
      .flatMap(g => g.rules).sort((a,b) => b.length - a.length || Number(b.allow) - Number(a.allow));
    return path => rules.find(rule => rule.matches(path))?.allow ?? true;
  }};
}

export function checkRobots(name, robots, xml) {
  const { origin } = sites[name];
  const policy = robotsPolicy(robots);
  const paths = mapPaths(xml, origin);
  const issues = [];
  if (!policy.maps.includes(origin + '/sitemap.xml')) issues.push('robots 缺少本站 sitemap');
  for (const agent of agents) {
    const allows = policy.forAgent(agent);
    const blocked = [...paths, '/sitemap.xml'].filter(path => !allows(path));
    if (blocked.length) issues.push(agent + ' 拦截 ' + blocked.length + ' 个入口，含 ' + blocked[0]);
    for (const path of ['/api/', '/admin/', '/login', ...(name === 'main' ? ['/admin', '/account', '/account/'] : ['/qdii'])])
      if (allows(path)) issues.push(agent + ' 缺少排除规则 ' + path);
  }
  return { 公开网址: paths.size, 规则组检查: agents.length, issues };
}

export function responseIssue(response, expected, body = '') {
  const { status, headers } = response;
  if (status === 429) {
    const after = headers.get('retry-after') || '';
    return /^\d+$/.test(after) || new Date(after).toUTCString() === after && after !== 'Invalid Date'
      ? 'HTTP 429 已限流，停止当前站点检查' : 'HTTP 429 缺少有效 Retry-After';
  }
  if (headers.get('cf-mitigated') === 'challenge' || /<title[^>]*>\s*(Just a moment|Vercel Security Checkpoint|Attention Required)|\/cdn-cgi\/challenge-platform\//i.test(body))
    return '遇到访问验证页';
  if (status !== expected) return 'HTTP ' + status + '，预期 ' + expected;
  if (expected === 200 && (!headers.get('content-type')?.includes('text/html') || !/<(?:main|h1|article)\b/i.test(body)))
    return '缺少 HTML 正文入口';
}

export async function accessReview(name, { base, dist, request = fetch } = {}) {
  const site = sites[name];
  const issues = [];
  const checks = [];
  const read = async path => {
    const response = await request(base + path, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(15000) });
    if (response.status !== 200) throw Error(path + ' HTTP ' + response.status);
    return response.text();
  };
  let policy;
  try {
    const file = path => dist ? readFileSync(join(dist, path + (name === 'main' ? '.body' : '')), 'utf8') : read('/' + path);
    policy = checkRobots(name, await file('robots.txt'), await file('sitemap.xml'));
    issues.push(...policy.issues);
  } catch (err) { issues.push('抓取规则 ' + err.message); }
  if (!dist) {
    const probes = site.samples.map(path => [path, 200]);
    for (const prefix of site.missing) probes.push([prefix + '/geo-missing-example', 404]);
    for (const [path, expected] of probes) {
      try {
        const response = await request(base + path, { headers: { accept: 'text/html' }, credentials: 'omit',
          signal: AbortSignal.timeout(15000), redirect: 'manual' });
        const issue = responseIssue(response, expected, await response.text());
        checks.push([path, response.status]);
        if (issue) issues.push(path + ' ' + issue);
        if (response.status === 429) break;
      } catch (err) { issues.push(path + ' ' + err.name); }
    }
  }
  return { 公开网址: policy?.公开网址, 规则组检查: policy?.规则组检查, HTTP: dist ? '构建模式未测' : checks,
    异常数: issues.length, 异常: issues, 真实爬虫: '需核验 CDN 或服务端已验证请求日志' };
}

export async function accessPair({ live, base, builtDir, ticksDist = process.env.WISE_TICKS_DIST, request = fetch }) {
  const main = await accessReview('main', { base: live ? sites.main.origin : base, dist: builtDir, request });
  const ticks = live ? await accessReview('ticks', { base: sites.ticks.origin, request }) :
    !builtDir && process.env.WISE_TICKS_PREVIEW === '1' ? await accessReview('ticks', { base: 'http://127.0.0.1:5555', request }) :
    ticksDist ? await accessReview('ticks', { dist: ticksDist }) : undefined;
  return { 主站: main, WiseTicks: ticks ?? '独立主站检查，未指定对站构建', 异常数: main.异常数 + (ticks?.异常数 ?? 0) };
}
