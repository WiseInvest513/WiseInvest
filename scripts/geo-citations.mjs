// Offline only. One blank, unseeded model session per prompt. Never infer visits from citations.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cases, invest, ticks } from './geo-evidence.mjs';

const sites = { invest, ticks };
const labels = Object.keys(sites);
const dimensions = ['fact', 'date', 'source', 'scope'];
const present = s => typeof s === 'string' && !!s.trim();
const check = (ok, message) => { if (!ok) throw Error(message); };
const timestamp = s => present(s) && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(s) && Number.isFinite(Date.parse(s));

export function template() {
  return {
    version: 1, provider: null, model: null, runAt: null, locale: 'zh-CN', mode: 'web',
    answers: cases.map(({ id, prompt }) => ({ id, prompt, status: 'untested', mentions: [], links: [] })),
    visits: null,
  };
}

// URLs are compared locally, never requested. Ignore attribution parameters and fragment IDs.
function destination(value) {
  const u = new URL(value);
  check(/^https?:$/.test(u.protocol) && !u.username && !u.password && !u.port, '请只录入公开网页地址');
  const name = labels.find(key => u.hostname === new URL(sites[key]).hostname ||
    'www.' + u.hostname === new URL(sites[key]).hostname);
  return { name, path: u.pathname.replace(/\/$/, '') };
}

function traffic(visits) {
  if (visits === null) return null;
  check(timestamp(visits.from) && timestamp(visits.to) && Date.parse(visits.from) < Date.parse(visits.to) &&
    present(visits.source) && visits.excludedBotsAndTests === true, '需标明回流统计来源、起止时间并排除爬虫和测试');
  const { from, to, source, invest, ticks } = visits;
  for (const n of [invest, ticks]) check(n === null || (Number.isSafeInteger(n) && n >= 0), '回流会话数缺失填 null');
  return { from, to, source, invest, ticks };
}

export function score(run) {
  check(run.version === 1 && ['web','assisted'].includes(run.mode) && present(run.locale), '检查版本、语言和测量方式');
  check(Array.isArray(run.answers) && run.answers.length === cases.length, '题集不完整，未测题保留 untested');
  const lookup = new Map(cases.map(item => [item.id, item]));
  const counts = () => ({ mentions: 0, linked: 0, targetLinked: 0, cited: 0, correct: 0, incorrect: 0, pending: 0 });
  const totals = { either: counts(), invest: counts(), ticks: counts() };
  const rows = [];
  let failed = 0;
  for (const a of run.answers) {
    const question = lookup.get(a.id);
    check(question && question.prompt === a.prompt, '出现重复、未知或被改写的题目');
    lookup.delete(a.id);
    check(['answered','untested','failed'].includes(a.status) && Array.isArray(a.mentions) &&
      a.mentions.every(k => labels.includes(k)) && Array.isArray(a.links), a.id + ' 记录格式错误');
    if (a.status !== 'answered') {
      check(!a.mentions.length && !a.links.length, a.id + ' 无有效回答却填写了结果');
      if (a.status === 'failed') failed++;
      continue;
    }
    const expected = destination(question.target);
    const links = [];
    for (const link of a.links) {
      const { name, path } = destination(link.url);
      if (!name) continue; // Other publishers cannot count for either site.
      check(typeof link.cited === 'boolean', a.id + ' 请区分链接和支持具体结论的引用');
      const target = expected.name === name && expected.path === path;
      let verdict = null;
      if (link.cited) {
        const values = dimensions.map(key => link[key] ?? null);
        check(values.every(v => v === null || typeof v === 'boolean'), a.id + ' 核对项应为布尔值或 null');
        check(present(link.note), a.id + ' 引用需记录脱敏的论点和核验依据');
        verdict = values.includes(false) ? 'incorrect' : values.includes(null) ? 'pending' : 'correct';
      }
      links.push({ name, target, verdict });
    }
    const row = { id: a.id };
    for (const [key, total] of Object.entries(totals)) {
      const relevant = links.filter(l => key === 'either' || l.name === key);
      const verdicts = relevant.map(l => l.verdict).filter(Boolean);
      const verdict = ['incorrect','pending','correct'].find(v => verdicts.includes(v));
      const hits = {
        mentions: key === 'either' ? a.mentions.length > 0 : a.mentions.includes(key),
        linked: relevant.length > 0, targetLinked: relevant.some(l => l.target), cited: !!verdict,
      };
      for (const k of Object.keys(hits)) if (hits[k]) total[k]++;
      if (verdict) total[verdict]++;
      row[key] = { ...hits, verdict: verdict ?? null };
    }
    rows.push(row);
  }
  if (rows.length || failed) check(timestamp(run.runAt) && present(run.provider) && present(run.model),
    '补充平台、模型和带时区的时间');
  return {
    provider: run.provider, model: run.model, runAt: run.runAt, locale: run.locale, mode: run.mode,
    answered: rows.length, failed, untested: cases.length - rows.length - failed,
    totals: rows.length ? totals : null, rows, visits: traffic(run.visits),
  };
}

// Pair by question ID. A failed or untested answer in either run cannot be a gain or loss.
export function compare(previous, current) {
  const before = score(previous);
  const after = score(current);
  const { provider, model, locale, mode } = before;
  check(['provider', 'model', 'locale', 'mode'].every(key => before[key] === after[key]),
    '请使用相同平台、模型、语言和测量方式');
  check(Date.parse(before.runAt) < Date.parse(after.runAt), '请按时间先后提供两轮记录');
  const old = new Map(before.rows.map(row => [row.id, row]));
  const paired = after.rows.filter(row => old.has(row.id));
  const matched = new Set(paired.map(row => row.id));
  const result = {
    provider, model, locale, mode, from: before.runAt, to: after.runAt,
    paired: paired.length, excluded: cases.filter(q => !matched.has(q.id)).map(q => q.id),
    changes: null,
  };
  if (!paired.length) return result;
  const hit = (row, metric) => row[metric] === true || row.verdict === metric;
  result.changes = {};
  for (const [site, totals] of Object.entries(after.totals)) {
    const changes = result.changes[site] = {};
    for (const metric of Object.keys(totals)) {
      const item = changes[metric] = { before: 0, after: 0, gained: [], lost: [] };
      for (const row of paired) {
        const prior = hit(old.get(row.id)[site], metric);
        const now = hit(row[site], metric);
        if (prior) item.before++;
        if (now) item.after++;
        if (prior !== now) (now ? item.gained : item.lost).push(row.id);
      }
    }
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, path, ...rest] = process.argv.slice(2);
  const read = file => JSON.parse(readFileSync(file, 'utf8'));
  if (command === '--template' && !path) console.log(JSON.stringify(template(), null, 2));
  else if (command === '--score' && path && !rest.length)
    console.log(JSON.stringify(score(read(path)), null, 2));
  else if (command === '--compare' && path && rest.length === 1)
    console.log(JSON.stringify(compare(read(path), read(rest[0])), null, 2));
  else throw Error('用 --template 生成空表，--score <记录.json> 复核，或 --compare <前次.json> <本次.json> 对照');
}
