import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import test from 'node:test';
import { approvedUrlMigration } from '../scripts/lib/content-upgrade-url-migration.mjs';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const migration = JSON.parse(read('docs/content-upgrade/url-v2-plan.json'));
const taxonomy = JSON.parse(read('lib/article-taxonomy-data.json'));
const baseline = JSON.parse(read('docs/content-upgrade/baseline.json'));
const original = read('docs/content-upgrade/url-plan.json');
const ids = new Set(baseline.articles.map(a=>a.articleId));
const consume = (plan=migration, approval=taxonomy.routeMigration, articles=ids, source=original) => approvedUrlMigration(plan,approval,articles,source);

test('approved v2 fixes the canonical path without deriving it from current directory membership', () => {
  const altered = structuredClone(taxonomy);
  altered.articleAssignments.find(a=>a.articleId==='us-stock-first-order').domainId='etf';
  const rows = consume(migration,altered.routeMigration);
  assert.equal(rows.size,148);
  assert.equal(rows.get('us-stock-first-order').after,'/articles/us-stocks/first-order');
  assert.equal(rows.get('us-stock-first-order').storageKey,baseline.articles.find(a=>a.articleId==='us-stock-first-order').storageKey);
});

test('changing an approved slug or domain cannot silently become a new migration', () => {
  for (const field of ['afterSlug','domainId']) {
    const modified = structuredClone(migration);
    modified.articles[0][field]='silently-changed';
    assert.throws(()=>consume(modified),/approved snapshot/);
  }
  assert.throws(()=>consume({...migration,status:'draft'}),/approved migration state/);
  assert.throws(()=>consume(migration,{...taxonomy.routeMigration,status:'draft'}),/explicit approved/);
});

test('approval cannot omit or duplicate identities and the original v1 evidence is retained', () => {
  assert.throws(()=>consume(migration,taxonomy.routeMigration,new Set([...ids,'missing-id'])),/exactly once/);
  const duplicate=structuredClone(migration);duplicate.articles[1]=duplicate.articles[0];
  const signed={...taxonomy.routeMigration,approvedArticleRowsSha256:crypto.createHash('sha256').update(JSON.stringify(duplicate.articles)).digest('hex')};
  assert.throws(()=>consume(duplicate,signed),/exactly once/);
  assert.throws(()=>consume(migration,taxonomy.routeMigration,ids,original+'\n'),/preserved URL-v1 source/);
});
