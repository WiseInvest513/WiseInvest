import { aggregate, classify } from './gsc-pages.mjs';

// Observation dates are Pacific calendar days. Exclude the partial first day.
// A visible change and a crawl don't tell us which title a searcher saw.
const broker = 'https://www.wise-invest.org/perk/broker';
const observed = '2026-12-19';
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
const round = n => Number(n.toFixed(2));

export function collectPages(period) {
  const groups = new Map();
  let valid = true;
  for (const row of period.pages) {
    let page;
    try { page = classify(row.page); } catch { valid = false; continue; }
    if (page.type === '其他主机' || page.type === '静态资源') continue;
    if (![row.clicks, row.impressions, row.position].every(Number.isFinite)) {
      valid = false;
      continue;
    }
    if (!groups.has(page.key)) groups.set(page.key, []);
    groups.get(page.key).push({ ...row, ...page });
  }
  const complete = valid && !!period.totals && period.actual === period.days &&
    !period.truncated.pages && !period.truncated.dates;
  const pages = new Map();
  for (const [key, rows] of groups) {
    const { clicks, impressions, ctr, position } = aggregate(rows);
    if (!impressions) continue;
    const old = rows.filter(r => r.legacy);
    const path = new URL(key).pathname;
    const type = /^\/perk(?:\/|$)/.test(path) ? '福利' : /^\/questions(?:\/|$)/.test(path) ? '问答' : rows[0].type;
    pages.set(key, { 网页: key, 类型: type, 点击: clicks, 展示: impressions,
      点击率: round(ctr * 100) + '%', 平均排名: round(position),
      旧址展示: aggregate(old).impressions, 旧址点击: aggregate(old).clicks });
  }
  return { pages, complete };
}

function followPeriod(now, prior) {
  const current = collectPages(now);
  const previous = collectPages(prior);
  const comparable = current.complete && previous.complete && now.days === prior.days &&
    shift(prior.end, 1) === now.start;
  const ready = shift(observed, now.days);
  const entries = Array.from(current.pages.values(), row => {
    const old = previous.pages.get(row.网页);
    const canCompare = comparable && old && (row.网页 !== broker || prior.start > observed);
    return { ...row, 点击变化: canCompare ? row.点击 - old.点击 : null };
  }).sort((a, b) => b.展示 - a.展示);
  const focus = entries.find(row => row.网页 === broker);
  const candidates = current.complete ? entries.filter(row => row.展示 >= 20 &&
    row.点击 / row.展示 < 0.02 && (row.网页 !== broker || now.start > observed)) : [];
  const near = row => Number(row.平均排名 >= 4 && row.平均排名 <= 15);
  return {
    周期: now.start + ' 至 ' + now.end,
    可比: comparable,
    高展示低点击: candidates.sort((a,b) => near(b) - near(a) || b.展示 - a.展示).slice(0, 5),
    点击下降: entries.filter(row => row.点击变化 < 0).sort((a,b) => a.点击变化 - b.点击变化).slice(0, 5),
    仍有旧址展示: entries.filter(row => row.旧址展示 > 0).sort((a,b) => b.旧址展示 - a.旧址展示).slice(0, 5),
    券商福利: {
      开始观察: observed, 首个完整窗口截至: ready,
      状态: !current.complete ? '日期或明细不完整' : now.start <= observed ? '等待完整观察期'
        : !focus ? '本期无页面明细' : focus.点击变化 === null ? '仅看本期' : '可比较两个观察期',
      当前窗口: focus ?? null,
    },
  };
}

export function searchFollowup({ week, lastWeek, month, lastMonth }) {
  return {
    近7天: followPeriod(week, lastWeek), 近28天: followPeriod(month, lastMonth),
    口径: '主站网页明细按正式网址合并，旧址点击已计入。明细不代替域名汇总。优先看展示至少20次、点击率低于2%、平均排名4至15的页面。',
    观察: '两期日期完整、明细未截断且同页都有记录才比较。券商福利从核对线上版本的次日起算，两个完整窗口后再看变化。搜索点击无法证明站内转化。',
  };
}
