// Read-only Search Analytics. The caller supplies the authorised query transport
// and an already validated, per-property private configuration directory.
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getSearchReport } from './gsc-analytics.mjs';
import { searchFollowup } from './gsc-followup.mjs';
import { exchangeReport } from './gsc-exchanges.mjs';

const limit = 5000;
const shift = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
const round = n => Number(n.toFixed(2));
const finite = Number.isFinite;

function period(report) {
  const { current, dates, pages, queries, queryPages, truncated } = report;
  const actual = new Set(dates.map(row => row.date).filter(d => d >= current.start && d <= current.end)).size;
  return { ...current, actual, dates, pages, queries, queryPages, truncated };
}

function summary(p) {
  const row = p.totals;
  return {
    起止: p.days === 1 ? p.end : p.start + ' 至 ' + p.end,
    有数据天数: p.actual,
    点击: row?.clicks ?? null, 展示: row?.impressions ?? null,
    点击率: finite(row?.ctr) ? round(row.ctr * 100) + '%' : null,
    平均排名: finite(row?.position) ? round(row.position) : null,
  };
}

function delta(a, b) {
  if (!a.totals || !b.totals || a.days !== a.actual || b.days !== b.actual) return null;
  const difference = (k, scale = 1) => finite(a.totals[k]) && finite(b.totals[k])
    ? round((a.totals[k] - b.totals[k]) * scale) : null;
  return { 点击: difference('clicks'), 展示: difference('impressions'), 点击率百分点: difference('ctr', 100), 排名数值: difference('position') };
}

function compare(a, b) {
  return { 本期: summary(a), 对照期: summary(b), 变化: delta(a, b) };
}

function opportunities(now, before, key) {
  const field = key === 'pages' ? 'page' : 'query';
  const previous = new Map((delta(now, before) ? before[key] : []).map(r => [r[field], r]));
  const list = [];
  for (const row of now[key]) {
    const prior = previous.get(row[field]);
    const change = finite(prior?.clicks) && finite(row.clicks) ? row.clicks - prior.clicks : null;
    const flags = [];
    if (change < 0) flags.push('点击下降');
    if (row.impressions >= 20 && finite(row.ctr) && row.ctr < 0.02) flags.push('展示多、点击率低');
    if (row.position >= 4 && row.position <= 15) flags.push('排名第4至15');
    if (!flags.length || !(row.impressions > 0)) continue;
    list.push({ [field === 'page' ? '网页' : '搜索词']: row[field], 原因: flags,
      展示: row.impressions, 点击: row.clicks, 点击变化: change,
      点击率: finite(row.ctr) ? round(row.ctr * 100) + '%' : null,
      平均排名: finite(row.position) ? round(row.position) : null });
  }
  // Guarantee space for the largest observed loss as well as high-exposure rows.
  const loss = list.filter(row => row.点击变化 < 0).sort((a,b) => a.点击变化 - b.点击变化 || b.展示 - a.展示)[0];
  list.sort((a,b) => b.展示 - a.展示 || b.原因.length - a.原因.length);
  return (loss ? [loss, ...list.filter(item => item !== loss)] : list).slice(0, 5);
}

async function save(config, snapshot) {
  const dir = join(config, 'daily');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const info = await lstat(dir);
  if (!info.isDirectory() || (info.mode & 0o077)) throw Error('daily 必须是私有目录');
  const file = snapshot.latest + '.json';
  const path = join(dir, file);
  const last = (await readdir(dir)).filter(n => /^\d{4}-\d\d-\d\d\.json$/.test(n)).sort().at(-1);
  const body = JSON.stringify(snapshot);
  let previous;
  if (last) {
    if (last > file) throw Error('接口最新日期早于本机快照，已保留原记录');
    const prior = join(dir, last);
    const stat = await lstat(prior);
    if (!stat.isFile() || (stat.mode & 0o077)) throw Error('历史快照必须是私有文件');
    const raw = await readFile(prior, 'utf8');
    previous = JSON.parse(raw);
    if (previous.latest + '.json' !== last || !previous.day) throw Error('历史快照格式不匹配');
    if (last === file && body === raw) return { 快照: path, 相比上次: { 状态: '无新数据', 截止日: previous.latest } };
  }
  const tmp = join(dir, '.' + randomUUID());
  try {
    await writeFile(tmp, body, { flag: 'wx', mode: 0o600 });
    await rename(tmp, path);
  } catch (error) {
    await unlink(tmp).catch(() => {});
    throw error;
  }
  return {
    快照: path,
    相比上次: previous ? { 状态: last === file ? '同日修订' : '新增数据', 截止日: previous.latest,
      单日变化: delta(snapshot.day, previous.day), 近7天变化: delta(snapshot.week, previous.week) } : { 状态: '首次记录' },
  };
}

export async function dailyReport(query, config) {
  // Reuse identical requests within this run. For example the prior week's
  // standalone total is already fetched by the current week's comparison.
  const pending = new Map();
  const cached = body => {
    const key = JSON.stringify(body);
    if (!pending.has(key)) pending.set(key, Promise.resolve(query(body)));
    return pending.get(key);
  };
  const first = await getSearchReport(cached, { days: 28, limit });
  const { latest, timeZone } = first;
  if (!latest) return { 数据截止日: null, 时区: timeZone, 快照: null, 相比上次: { 状态: '近期无定稿数据' }, 说明: first.notes };
  const fetchPeriod = (days, offset) => getSearchReport(cached, { days, end: shift(latest, -offset), limit }).then(period);
  const [day, lastDay, week, lastWeek, lastMonth] = await Promise.all([
    fetchPeriod(1, 0), fetchPeriod(1, 7), fetchPeriod(7, 0), fetchPeriod(7, 7), fetchPeriod(28, 28),
  ]);
  const month = period(first);
  if (!day.totals || !week.totals || !month.totals) throw Error('最新定稿日与本期汇总不一致，未写入快照');
  const periods = { day, lastDay, week, lastWeek, month, lastMonth };
  const truncated = Object.values(periods).flatMap(p =>
    Object.keys(p.truncated).filter(k => p.truncated[k]).map(k => summary(p).起止 + ' ' + k));
  const saved = await save(config, { latest, timeZone, dataState: 'final', limit, ...periods });
  return {
    数据截止日: latest, 时区: timeZone, ...saved,
    最新日对上周同日: compare(day, lastDay), 最近7天: compare(week, lastWeek), 最近28天: compare(month, lastMonth),
    主站复盘: searchFollowup(periods),
    主推交易所: exchangeReport(periods),
    候选: { 周期: summary(week).起止, 网页: opportunities(week, lastWeek, 'pages'), 搜索词: opportunities(week, lastWeek, 'queries') },
    截断明细: truncated,
    说明: [
      '只取已定稿的网页搜索。日期不全或缺少汇总时不计算变化。排名数值下降表示排名改善。',
      '候选按近7天展示排序，优先保留点击下降最多的一项。展示至少20次且点击率低于2%为筛选线。仅相同明细两期均出现时比较点击。',
      '网页、搜索词及组合每期分别最多取前 ' + limit + ' 行。Google 可能省略数据，明细不能相加代替站点汇总，词与页的对应关系只看组合数据。',
    ],
  };
}
