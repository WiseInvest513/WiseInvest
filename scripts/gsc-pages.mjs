// Share the live article registry between private API and workbook reports.
import { fileURLToPath } from 'node:url';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const load = createArticleModuleLoader(fileURLToPath(new URL('../', import.meta.url)));
const { getArticleIdByPath, getArticleRoute } = load('lib/article-routes.ts');
const { platforms, getPlatformHref } = load('lib/platforms.ts');
const origin = 'https://www.wise-invest.org';

export function classify(url) {
  const u = new URL(url);
  const raw = { url, query: !!u.search, anchor: !!u.hash, key: url };
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.port) throw Error('网址非公开网页');
  if (u.pathname.startsWith('/_next/')) return { ...raw, type: '静态资源' };
  if (!['wise-invest.org', 'www.wise-invest.org'].includes(u.hostname)) return { ...raw, type: '其他主机' };
  const id = getArticleIdByPath(u.pathname);
  const path = id ? getArticleRoute({ id }) : u.pathname.replace(/\/$/, '') || '/';
  if (id) return { ...raw, key: origin + path, id, type: '文章', legacy: u.pathname.replace(/\/$/, '') !== path };
  if (platforms.some(p => getPlatformHref(p.slug) === path)) return { ...raw, key: origin + path, type: '产品专题' };
  return { ...raw, type: '主站其他页面' };
}

export function aggregate(rows) {
  let clicks = 0, impressions = 0, weighted = 0;
  for (const row of rows) {
    clicks += row.clicks;
    impressions += row.impressions;
    weighted += row.position * row.impressions;
  }
  return { clicks, impressions, ctr: impressions ? clicks / impressions : null, position: impressions ? weighted / impressions : null };
}
