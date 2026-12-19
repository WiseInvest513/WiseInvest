import assert from 'node:assert/strict';
import test from 'node:test';
import { compareMarketCoverage, marketCoverage } from '../scripts/geo-market-coverage.mjs';

const date = '2026-12-15';
const at = '2026-12-15T15:00:00.000Z';
const preview = { date, event: 'PPI', stage: 'preview', slug: 'us-ppi', recordedAt: '2026-12-15T09:00:00.000Z' };
const result = { date, event: 'PPI', stage: 'result', recordedAt: at };
const reaction = { ...result, stage: 'reaction' };
const other = { ...preview, event: '公司财报', slug: 'company' };

test('an older local snapshot and independent additions do not cancel each other out', () => {
  const { status, summary, differences } = compareMarketCoverage(
    [preview, result, reaction], [preview, other, { ...preview, date: '2026-12-16', slug: 'other-ppi' }]);
  assert.equal(status, 'review');
  assert.equal(summary.reference.records, summary.local.records);
  assert.equal(summary.referenceOnlyStages, 2);
  assert.equal(summary.localOnlyStages, 2);
  assert.equal(summary.localOnlyPages, 2);
  assert.equal(differences[0].localPath, '/daily/us-ppi');
  assert.deepEqual(differences[0].stages.map(row => row.stage), ['result', 'reaction']);
  assert.equal(differences[1].referencePath, null);
  assert.equal(differences[2].date, '2026-12-16');
});

test('the same event retains its path across stages and interleaved records', () => {
  const same = compareMarketCoverage([preview, other, result], [other, preview, result]);
  assert.equal(same.status, 'matched');
  assert.deepEqual(same.differences, []);
  const changed = compareMarketCoverage([preview, result, other], [{ ...preview, slug: 'new-ppi' }, result]);
  assert.equal(changed.summary.changedPaths, 1);
  assert.equal(changed.summary.referenceOnlyPages, 1);
  assert.equal(changed.differences[0].localPath, '/daily/new-ppi');
  assert.deepEqual(changed.differences[0].stages, []);
  assert.equal(changed.differences[1].localPath, null);
});

test('distinguishes time direction and edits with equal timestamps without printing the note body', () => {
  const { summary, differences } = compareMarketCoverage([preview, result, reaction], [
    { ...preview, recordedAt: '2026-12-15T08:00:00.000Z' },
    { ...result, recordedAt: '2026-12-15T16:00:00.000Z' },
    { ...reaction, recordedAt: '2026-12-15T16:00:00.000Z' },
  ]);
  assert.equal(summary.older, 1);
  assert.equal(summary.newer, 2);
  assert.equal(differences[0].stages[1].referenceAt, at);
  const edit = compareMarketCoverage([preview], [{ ...preview, title: '未发布的摘要' }]);
  assert.equal(edit.summary.edited, 1);
  assert.doesNotMatch(JSON.stringify(edit), /未发布的摘要/);
});

test('pins both files at the same local tracking commit and never requests a network operation', () => {
  const args = [];
  const sha = 'a'.repeat(40);
  const data = marketCoverage({
    runGit(...command) {
      args.push(command);
      return command[0] === 'rev-parse' ? sha : '[]';
    },
    read: () => '[]',
  });
  assert.equal(data.commit, sha);
  assert.equal(data.status, 'matched');
  assert.deepEqual(args, [
    ['rev-parse', '--verify', 'refs/remotes/origin/main^{commit}'],
    ['show', sha + ':lib/calendar-events.json'],
    ['show', sha + ':lib/market-notes.json'],
  ]);
});

test('missing reference, unreadable file or failed calendar validation is unknown, never zero', () => {
  const runGit = cmd => cmd === 'rev-parse' ? 'a'.repeat(40) : '[]';
  for (const report of [
    marketCoverage({ runGit() { throw Error('tracking ref missing'); } }),
    marketCoverage({ runGit, read: () => '{' }),
    marketCoverage({ runGit, read: file => file.endsWith('market-notes.json') ? JSON.stringify([preview]) : '[]' }),
  ]) {
    assert.equal(report.status, 'unavailable');
    assert.equal(report.summary, undefined);
    assert.match(report.scope, /未查线上/);
  }
});
