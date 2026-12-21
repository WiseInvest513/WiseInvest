import { aggregate, classify, exchangeTargets } from './gsc-pages.mjs';
import { collectPages } from './gsc-followup.mjs';

const round = n => Number(n.toFixed(2));
const byImpressions = (a, b) => b.展示 - a.展示 || b.点击 - a.点击;

function differences(now, prior, comparable) {
  if (!comparable || !now || !prior) return null;
  return { 点击: now.点击 - prior.点击, 展示: now.展示 - prior.展示,
    点击率百分点: round(100 * (now.点击 / now.展示 - prior.点击 / prior.展示)),
    排名数值: round(now.平均排名 - prior.平均排名) };
}

// Keep the query and destination together. The query-only report cannot tell
// which page the reader opened, and Google omits some low-volume queries.
function landingQueries(period, targets) {
  const rows = new Map();
  let complete = !!period.queryPages && !period.truncated.queryPages;
  for (const row of period.queryPages ?? []) {
    let url;
    try { url = classify(row.page).key; } catch { complete = false; continue; }
    if (!targets.has(url)) continue;
    if (!row.query || ![row.impressions, row.clicks, row.position].every(Number.isFinite)) {
      complete = false;
      continue;
    }
    const key = JSON.stringify([url, row.query]);
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(row);
  }
  const pairs = new Map();
  for (const [key, group] of rows) {
    const [网页, 词] = JSON.parse(key);
    const { impressions, clicks, ctr, position } = aggregate(group);
    if (impressions) pairs.set(key, { 词, 网页, 展示: impressions, 点击: clicks, 点击率: round(100 * ctr) + '%', 平均排名: round(position) });
  }
  return { complete, pairs };
}

function windowReport(now, prior, targets, detail = false) {
  const current = collectPages(now);
  const previous = collectPages(prior);
  const gap = (Date.parse(now.end) - Date.parse(prior.end)) / 86400000;
  const comparable = current.complete && previous.complete && prior.days === now.days && gap === (now.days === 1 ? 7 : now.days);
  const groups = {};
  for (const [url, { brand, task }] of targets) {
    const group = groups[brand] ??= { 页面: [], 缺少明细: [] };
    const row = current.pages.get(url);
    if (!row) {
      if (task !== '实操') group.缺少明细.push(task);
      continue;
    }
    const change = differences(row, previous.pages.get(url), comparable);
    const signals = [];
    if (current.complete && row.展示 >= 20 && row.点击 / row.展示 < 0.02) signals.push('展示多、点击少');
    if (change?.点击 < 0) signals.push('点击下降');
    if (row.旧址展示) signals.push('旧址仍有展示');
    group.页面.push({ ...row, 类型: task, 变化: change, 关注: signals });
  }
  for (const group of Object.values(groups)) group.页面.sort(byImpressions);
  const result = { 起止: [now.start, now.end], 对照: [prior.start, prior.end], 页面可比: comparable, 分组: groups };
  if (!detail) return result;
  const queries = landingQueries(now, targets);
  const old = landingQueries(prior, targets);
  const compareQueries = comparable && queries.complete && old.complete;
  const terms = [...queries.pairs].map(([key, row]) => ({
    ...row, 变化: differences(row, old.pairs.get(key), compareQueries),
    本期新见组合: compareQueries ? !old.pairs.has(key) : null,
  })).sort(byImpressions);
  for (const [brand, group] of Object.entries(groups)) {
    const matching = terms.filter(row => targets.get(row.网页).brand === brand);
    group.主要搜索 = matching.slice(0, 5);
    group.新增组合 = matching.filter(row => row.本期新见组合).slice(0, 3);
  }
  return { ...result, 搜索组合可比: compareQueries,
    积分与活动: terms.filter(row => /积分|活动|空投|奖励|抽奖|\b(?:points?|ink|rewards?|airdrop)\b/i.test(row.词)).slice(0, 10) };
}

export function exchangeReport({ day, lastDay, week, lastWeek, month, lastMonth }) {
  const targets = exchangeTargets();
  return {
    跟踪页数: targets.size,
    最新日对上周同日: windowReport(day, lastDay, targets),
    最近7天: windowReport(week, lastWeek, targets, true),
    最近28天: windowReport(month, lastMonth, targets),
    口径: '按专题和长期教程的实际落地页分组。共同教程单列，钱包和卡片另查。缺少明细不能推算为零或判断收录。新见组合仅指上期明细未出现。搜索点击、复制、外跳和完成注册分开核验。',
  };
}
