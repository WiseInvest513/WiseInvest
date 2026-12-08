import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { platforms, platformCategories, getPlatformArticleIds, getPlatformsForArticle, searchPlatforms } = load('lib/platforms.ts');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'lib/article-url-registry.json'), 'utf8'));
const entries = registry.articles ?? registry;
function articleIdsIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return articleIdsIn(file);
    if (!entry.name.endsWith('.md')) return [];
    const id = fs.readFileSync(file, 'utf8').match(/^id:\s*["']?([^\n"']+)/m)?.[1]?.trim();
    return id ? [id] : [];
  });
}
const publishedIds = new Set(articleIdsIn(path.join(root, 'content/articles')));

test('all product pages have unique stable slugs, real published tutorials, local icons and valid related products', () => {
  const slugs = new Set(platforms.map(item => item.slug));
  assert.equal(slugs.size, platforms.length);
  for (const platform of platforms) {
    assert.match(platform.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(platformCategories.some(category => category.id === platform.categoryId));
    assert.ok(fs.existsSync(path.join(root, 'public', platform.icon)), platform.icon);
    assert.ok(publishedIds.has(platform.mainArticleId), platform.mainArticleId);
    assert.ok(getPlatformArticleIds(platform).includes(platform.mainArticleId));
    assert.equal(new Set(platform.sections.map(section => section.id)).size, platform.sections.length);
    const membership = platform.sections.flatMap(section => section.articleIds);
    assert.equal(new Set(membership).size, membership.length, `${platform.slug}: duplicate reading card`);
    for (const id of membership) {
      assert.ok(publishedIds.has(id), `${platform.slug}: unpublished article ${id}`);
      assert.ok(entries[id]?.slug, `${platform.slug}: missing canonical URL for ${id}`);
    }
    for (const related of platform.related ?? []) assert.ok(slugs.has(related) && related !== platform.slug, related);
  }
});

test('required products are placed in the six requested categories', () => {
  const expected = { 'us-brokers': ['ibkr', 'bbae', 'schwab'], 'hk-brokers': ['chief', 'fosun', 'tengda'], exchanges: ['binance', 'bitget', 'okx', 'kraken', 'gate'] };
  assert.equal(platformCategories.length, 6);
  for (const [category, slugs] of Object.entries(expected)) {
    for (const slug of slugs) assert.equal(platforms.find(item => item.slug === slug)?.categoryId, category);
  }
  for (const category of platformCategories) assert.ok(platforms.some(item => item.categoryId === category.id));
});

test('search recognizes Chinese and English names, casing and blank or unknown queries', () => {
  assert.deepEqual(searchPlatforms('  kRaKeN  ').map(item => item.slug), ['kraken']);
  assert.deepEqual(searchPlatforms('盈透').map(item => item.slug), ['ibkr']);
  assert.deepEqual(searchPlatforms('Bitget Wallet').map(item => item.slug), ['bitget-wallet-card']);
  assert.equal(searchPlatforms('银行').length, 10);
  assert.equal(searchPlatforms('').length, platforms.length);
  assert.equal(searchPlatforms('does-not-exist').length, 0);
});

test('article backlinks keep exchanges and wallet cards separate and do not attach generic lessons to every brand', () => {
  const slugs = id => getPlatformsForArticle(id).map(item => item.slug);
  assert.deepEqual(slugs('bitget-exchange'), ['bitget']);
  assert.deepEqual(slugs('bitget-vcard'), ['bitget-wallet-card']);
  assert.deepEqual(slugs('gate-exchange-guide'), ['gate']);
  assert.deepEqual(slugs('Gate-vcard'), ['gate-card']);
  assert.deepEqual(slugs('crypto-transfer-basics'), []);
  assert.deepEqual(slugs('futu-broker'), ['fosun']);
  assert.deepEqual(slugs('bbae-schwab-ibkr-comparison'), ['ibkr', 'bbae', 'schwab']);
});
