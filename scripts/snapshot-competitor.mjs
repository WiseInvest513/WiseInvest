#!/usr/bin/env node
/**
 * 竞品页面快照 —— 在**你本机**运行（有网络的那一侧）。
 *
 * 用途：把 invest-nav.com 的加密教程页抓成本地文件，交给离线环境做结构分析
 * （篇幅、H2 骨架、内链密度、FAQ 问法、更新频率）。
 *
 * 刻意保守：
 *   - 先读 robots.txt，声明 Disallow 的路径直接跳过
 *   - 每次请求间隔 1.2s + 抖动，不并发，不给对方压力
 *   - 不跟重定向到站外
 *   - 只存原始 HTML 与去标签文本，供本地比对，不复用其内容
 *
 * 用法：
 *   node scripts/snapshot-competitor.mjs                # 全量
 *   node scripts/snapshot-competitor.mjs --limit 5      # 先试 5 页
 *   node scripts/snapshot-competitor.mjs --only binance # 只抓 URL 里含该串的
 *
 * 输出：
 *   docs/competitor-snapshot/<slug>.html   原始页面
 *   docs/competitor-snapshot/<slug>.txt    去标签正文（离线分析主要看这个）
 *   docs/competitor-snapshot/_report.json  每页的状态、字节数、标题
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs', 'competitor-snapshot');
const URL_FILE = path.join(ROOT, 'docs', 'competitor-urls.txt');
const HOST = 'https://invest-nav.com';
const DELAY_MS = 1200;
// 必须是纯 ASCII —— HTTP 头不允许非 ASCII 字符。
const UA = 'WiseInvest-ContentResearch/1.0 (internal topic research)';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : (args[i + 1] ?? true);
};
const limit = Number(flag('--limit') ?? 0) || 0;
const only = typeof flag('--only') === 'string' ? flag('--only') : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugOf(url) {
  const u = new URL(url);
  const parts = u.pathname.split('/').filter(Boolean);
  return parts.slice(-1)[0] === 'text' ? parts.slice(-2, -1)[0] || 'index' : parts.slice(-1)[0] || 'index';
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(h1|h2|h3|h4|p|li|tr|div|section)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n').map((l) => l.trim()).join('\n')
    .trim();
}

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]).replace(/\s+/g, ' ').trim() : '';
}

/** 只解析顶层 Disallow，够用且保守。 */
async function loadDisallow() {
  try {
    const res = await fetch(`${HOST}/robots.txt`, { headers: { 'User-Agent': UA } });
    if (!res.ok) return [];
    const text = await res.text();
    return text
      .split('\n')
      .map((l) => l.match(/^\s*Disallow:\s*(\S+)/i))
      .filter(Boolean)
      .map((m) => m[1])
      .filter((p) => p && p !== '/');
  } catch {
    return [];
  }
}

async function main() {
  if (!fs.existsSync(URL_FILE)) {
    console.error(`找不到 URL 清单：${path.relative(ROOT, URL_FILE)}`);
    process.exit(1);
  }

  let urls = fs.readFileSync(URL_FILE, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (only) urls = urls.filter((u) => u.includes(only));
  if (limit) urls = urls.slice(0, limit);

  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log(`robots.txt 检查中…`);
  const disallow = await loadDisallow();
  if (disallow.length) console.log(`  声明禁止的路径：${disallow.join(', ')}`);
  else console.log('  未读取到 Disallow（按可抓取处理，仍保持低频）');

  const report = [];
  const used = new Set();

  for (const [i, url] of urls.entries()) {
    const rel = new URL(url).pathname;
    const label = `[${i + 1}/${urls.length}] ${rel}`;

    if (disallow.some((p) => rel.startsWith(p))) {
      console.log(`${label} → 跳过（robots 禁止）`);
      report.push({ url, status: 'robots-disallow' });
      continue;
    }

    let slug = slugOf(url);
    if (used.has(slug)) slug = `${slug}-${i + 1}`;
    used.add(slug);

    let done = false;
    for (let attempt = 1; attempt <= 3 && !done; attempt += 1) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' },
          redirect: 'follow',
          signal: AbortSignal.timeout(25000),
        });
        const html = await res.text();
        const finalHost = new URL(res.url).host;
        if (finalHost !== new URL(HOST).host) {
          console.log(`${label} → 跳转到站外 ${finalHost}，丢弃`);
          report.push({ url, status: 'offsite-redirect', finalHost });
          done = true;
          break;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        fs.writeFileSync(path.join(OUT_DIR, `${slug}.html`), html);
        fs.writeFileSync(path.join(OUT_DIR, `${slug}.txt`), stripTags(html));
        const title = titleOf(html);
        console.log(`${label} → ${res.status}, ${(html.length / 1024).toFixed(0)} KB, ${title.slice(0, 40)}`);
        report.push({ url, slug, status: res.status, bytes: html.length, title });
        done = true;
      } catch (err) {
        if (attempt === 3) {
          console.log(`${label} → 失败：${err.message}`);
          report.push({ url, status: 'error', error: err.message });
        } else {
          await sleep(DELAY_MS * attempt * 2);
        }
      }
    }

    await sleep(DELAY_MS + Math.random() * 600);
  }

  fs.writeFileSync(
    path.join(OUT_DIR, '_report.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), total: urls.length, report }, null, 2),
  );

  const ok = report.filter((r) => typeof r.status === 'number').length;
  console.log(`\n完成：${ok}/${urls.length} 页已保存到 ${path.relative(ROOT, OUT_DIR)}/`);
  console.log('回到对话里告诉我一声，我直接读这个目录做结构分析。');
}

main().catch((err) => {
  console.error('中断：', err);
  process.exit(1);
});
