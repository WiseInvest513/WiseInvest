// Advisory only. Compare local data against one pinned remote-tracking commit.
// Neither snapshot establishes what was actually published or indexed.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { validate } from './market-daily.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const ref = 'refs/remotes/origin/main';
const calendarFile = 'lib/calendar-events.json';
const notesFile = 'lib/market-notes.json';

// As in lib/market-notes.ts, only the first entry declares the public slug.
// Scope stages to the exact calendar date + event, never the headline or array position.
function stories(notes) {
  const groups = new Map();
  for (const { date, event, stage, slug, ...entry } of notes) {
    const key = JSON.stringify([date, event]);
    if (!groups.has(key)) groups.set(key, { date, event, path: '/daily/' + slug, stages: new Map() });
    groups.get(key).stages.set(stage, entry);
  }
  return groups;
}

export function compareMarketCoverage(reference, local) {
  const before = stories(reference);
  const after = stories(local);
  const summary = {
    reference: { pages: before.size, records: reference.length },
    local: { pages: after.size, records: local.length },
    referenceOnlyPages: 0, localOnlyPages: 0, changedPaths: 0,
    referenceOnlyStages: 0, localOnlyStages: 0, older: 0, newer: 0, edited: 0,
  };
  const differences = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(key);
    const b = after.get(key);
    const { date, event } = a ?? b;
    if (!b) summary.referenceOnlyPages++;
    else if (!a) summary.localOnlyPages++;
    else if (a.path !== b.path) summary.changedPaths++;
    const stages = [];
    for (const stage of new Set([...(a?.stages.keys() ?? []), ...(b?.stages.keys() ?? [])])) {
      const prev = a?.stages.get(stage);
      const next = b?.stages.get(stage);
      if (isDeepStrictEqual(prev, next)) continue;
      // validate() enforces canonical ISO timestamps. More than one stage can
      // share a timestamp, so compare each stage independently.
      let change;
      if (!next) change = 'referenceOnlyStages';
      else if (!prev) change = 'localOnlyStages';
      else if (next.recordedAt < prev.recordedAt) change = 'older';
      else if (next.recordedAt > prev.recordedAt) change = 'newer';
      else change = 'edited';
      summary[change]++;
      stages.push({ stage, change, referenceAt: prev?.recordedAt ?? null, localAt: next?.recordedAt ?? null });
    }
    if (stages.length || a?.path !== b?.path) {
      differences.push({ date, event, referencePath: a?.path ?? null, localPath: b?.path ?? null, stages });
    }
  }
  return { status: differences.length ? 'review' : 'matched', summary, differences };
}

function git(...args) {
  return execFileSync('git', ['--no-lazy-fetch', '--no-replace-objects', ...args], {
    cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function marketCoverage({ runGit = git, read = readFileSync } = {}) {
  const report = {
    checkedAt: new Date().toISOString(), ref, commit: null,
    scope: '只读对比工作区与本地跟踪引用。差异待复核，未查线上发布或索引状态。',
  };
  let step = '读取本地跟踪引用';
  try {
    const sha = runGit('rev-parse', '--verify', ref + '^{commit}');
    if (!/^[0-9a-f]{40}$/.test(sha)) throw Error();
    report.commit = sha;
    const snapshot = load => {
      const calendar = JSON.parse(load(calendarFile));
      const notes = JSON.parse(load(notesFile));
      validate(calendar, notes);
      return notes;
    };
    step = '读取和校验参考版本的日历与手记';
    const reference = snapshot(file => runGit('show', sha + ':' + file));
    step = '读取和校验工作区的日历与手记';
    const local = snapshot(file => read(root + file, 'utf8'));
    return { ...report, ...compareMarketCoverage(reference, local) };
  } catch {
    // Never report missing/invalid data as an empty list of published pages.
    return { ...report, status: 'unavailable', issue: step + '失败，暂不比较' };
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(marketCoverage(), null, 2));
}
