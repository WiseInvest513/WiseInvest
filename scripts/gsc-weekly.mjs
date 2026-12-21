// Private, offline view. Reads one existing snapshot, never the OAuth files.
import { lstat, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectPages, searchFollowup } from './gsc-followup.mjs';
import { exchangeTargets } from './gsc-pages.mjs';
import { beijingDate, buildReport, readPlatforms } from './platform-review.mjs';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const host = 'https://www.wise-invest.org';
const number = value => Number.isFinite(value) ? value : '—';
const percent = ratio => Number.isFinite(ratio) ? (ratio * 100).toFixed(2) + '%' : '—';
const round = value => Number.isFinite(value) ? value.toFixed(2) : '—';
const label = value => value.replace(/[|\[\]\r\n]/g, ' ');
const link = (text, url) => '[' + label(text) + '](<' + url + '>)';

function totals({ start, end, actual, totals: row }) {
  return '| ' + [start + ' 至 ' + end, actual, number(row?.clicks), number(row?.impressions),
    percent(row?.ctr), round(row?.position)].join(' | ') + ' |';
}

function candidates(title, rows, action) {
  return ['### ' + title, '', action, '',
    ...(!rows.length ? ['本期没有符合条件或可比较的记录。'] : [
      '| 页面 | 展示 | 点击 | 点击变化 | 点击率 | 平均排名 | 其中旧址点击 |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...rows.map(r => '| ' + [link(new URL(r.网页).pathname, r.网页), r.展示, r.点击, number(r.点击变化),
        r.点击率, r.平均排名, r.旧址点击].join(' | ') + ' |'),
    ]), ''];
}

function exchangeTable(products, pages, complete) {
  const tasks = ['专题', '注册', '邀请码', '评测', '手续费'];
  const urls = new Map();
  for (const [url, { brand, task }] of exchangeTargets()) {
    if (!tasks.includes(task)) continue;
    if (!urls.has(brand)) urls.set(brand, new Map());
    urls.get(brand).set(task, url);
  }
  return [
    '## 主推交易所近 7 天', '',
    '各页按展示 / 点击列出，点击数字可打开对应页面。旧网址合并到正式页。— 表示缺少明细。注册列统计注册教程的搜索表现，实际注册人数请核对渠道后台。', '',
    '| 产品 | ' + tasks.join(' | ') + ' |', '|---|' + '---:|'.repeat(tasks.length),
    ...Array.from(urls, ([brand, targets]) => {
      const product = products.items.find(item => item.slug === brand);
      const cells = tasks.map(task => {
        const url = targets.get(task);
        const row = complete && pages.get(url);
        return row ? link(row.展示 + ' / ' + row.点击, url) : '—';
      });
      return '| ' + [label(product?.name ?? brand), ...cells].join(' | ') + ' |';
    }), '',
    ...(!complete ? ['本周页面明细不完整，暂不列出分项数字。', ''] : []),
  ];
}

export function formatWeekly(snapshot, products) {
  const report = searchFollowup(snapshot);
  const week = report.近7天;
  const month = report.近28天;
  const { pages, complete } = collectPages(snapshot.week);
  const priorities = [...new Set(products.items.map(p => p.status))];
  const queue = products.items.filter(p => p.status !== 'scheduled').map(p => ({
    ...p, data: complete && p.guide ? pages.get(host + p.guide) : undefined,
  })).sort((a, b) => priorities.indexOf(a.status) - priorities.indexOf(b.status) ||
    (b.data?.展示 ?? -1) - (a.data?.展示 ?? -1));
  const broker = week.券商福利;
  const line = p => {
    const row = p.券商福利.当前窗口;
    return '- ' + p.周期 + '，' + (row ? row.展示 + ' 次展示，' + row.点击 + ' 次点击，平均排名 ' + row.平均排名 : '没有该页明细')
      + '。' + p.券商福利.状态 + '，首个完整窗口截至 ' + p.券商福利.首个完整窗口截至 + '。';
  };
  return [
    '# Wise Invest 搜索周报 · ' + snapshot.latest, '',
    '## 域名搜索表现', '',
    'Google Search Console 定稿网页搜索，按太平洋时间统计。域名汇总包含子域，下面的页面候选仅含主站。缺失项用 — 表示。', '',
    '| 周期 | 有数据天数 | 点击 | 展示 | 点击率 | 平均排名 |', '|---|---:|---:|---:|---:|---:|',
    ...[snapshot.week, snapshot.lastWeek, snapshot.month, snapshot.lastMonth].map(totals), '',
    '7 天' + (week.可比 ? '可比较' : '暂停对比') + '，28 天' + (month.可比 ? '可比较' : '暂停对比') + '。' + report.观察, '',
    ...exchangeTable(products, pages, complete),
    '## 本周优先检查的页面', '', report.口径, '',
    ...candidates('展示多、点击少', week.高展示低点击, '对照当前落地页和真实查询，先核对标题承诺、首屏答案和下一步入口。'),
    ...candidates('合并新旧网址后点击仍下降', week.点击下降, '固定查询和设备，再核对排名、展示和标题有没有同时变化。'),
    ...candidates('旧地址仍获展示', week.仍有旧址展示, '检查旧址是否一次跳转到正式地址，抽查 Google 选定的规范页。'),
    '## 券商福利页', '',
    link('查看券商福利', host + '/perk/broker') + '。线上版本核对日为 ' + broker.开始观察 + '，观察从次日起算。', '',
    line(week), line(month), '',
    '## 产品与主教程核对清单', '',
    '本地检查日为 ' + products.asOf + '（北京时间），共 ' + products.total + ' 个专题，' + queue.length +
      ' 项需复核。同一状态按主教程本周展示排序。范围与来源沿用上次的核对记录，本次没有更新核对日期。', '',
    ...(queue.length ? ['| 产品 | 主教程 | 周展示 | 周点击 | 触发原因 | 原核对范围 |',
      '|---|---|---:|---:|---|---|',
      ...queue.map(p => '| ' + [
        link(p.name, host + p.href), p.guide ? link('查看教程', host + p.guide) : '缺少教程',
        number(p.data?.展示), number(p.data?.点击),
        label(p.reasons.join('、') || p.status), p.review?.sources?.length
          ? link(p.review.scope, p.review.sources[0].url) : '缺少原记录',
      ].join(' | ') + ' |')] : []),
    '', '站内未解决的搜索、工具使用和申请结果需单独验证。周报未采集账户行为或站内搜索原词。', '',
  ].join('\n');
}

export async function weeklyReport(config) {
  const dir = join(config, 'daily');
  async function check(path, directory) {
    const stat = await lstat(path);
    if (!(directory ? stat.isDirectory() : stat.isFile()) || stat.uid !== process.getuid() || (stat.mode & 0o077))
      throw Error('周报只读取本机私有目录中的普通快照文件');
  }
  await check(config, true);
  await check(dir, true);
  const file = (await readdir(dir)).filter(name => /^\d{4}-\d\d-\d\d\.json$/.test(name)).sort().at(-1);
  if (!file) throw Error('未找到定稿快照，请先运行 daily');
  const path = join(dir, file);
  await check(path, false);
  const data = JSON.parse(await readFile(path, 'utf8'));
  if (data.latest + '.json' !== file || data.week?.end !== data.latest || data.month?.end !== data.latest ||
    data.dataState !== 'final' || data.timeZone !== 'America/Los_Angeles') throw Error('本机快照格式或定稿日期不符');
  const load = createArticleModuleLoader(fileURLToPath(new URL('../', import.meta.url)));
  const date = beijingDate();
  const { platformReviewBaseline } = load('lib/platform-review-baseline.ts');
  return formatWeekly(data, buildReport(date, readPlatforms(date, load), platformReviewBaseline));
}
