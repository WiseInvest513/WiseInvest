import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';
const { getArticleFavoriteHrefs } = load('lib/article-favorite-status.ts');

test('visible article favorites use individual canonical lookups, including legacy saved hrefs beyond the preview', async () => {
  const calls = [];
  const next = '/articles/crypto/buy-bitcoin';
  const result = await getArticleFavoriteHrefs(['/articles/bbae-account-opening-and-funding?series=us-stock-zero-to-one#h-1', '/articles/brokers/bbae-account', '/articles/cross-border/bbae-account', next], async (url, options) => {
    const href = new URL(url, 'https://www.wise-invest.org').searchParams.get('href');
    calls.push(href);
    assert.equal(options.cache, 'no-store');
    return Response.json({ ok: true, href: href.includes('bbae') ? '/articles/bbae-account' : href, favorited: href.includes('bbae') });
  });
  assert.deepEqual(calls, ['/articles/cross-border/bbae-account', next]);
  assert.deepEqual([...result], ['/articles/cross-border/bbae-account']);
});

test('failed or unsigned favorite lookups do not fabricate saved status and series identity remains distinct', async () => {
  const series = '/articles/series/us-stock-zero-to-one';
  const signal = new AbortController().signal;
  const result = await getArticleFavoriteHrefs([series, '/articles/bbae-account', '/articles/crypto/buy-bitcoin'], async (url, options) => {
    assert.equal(options.signal, signal);
    const href = new URL(url, 'https://www.wise-invest.org').searchParams.get('href');
    if (href === series) return Response.json({ ok: true, favorited: true });
    if (href.includes('bbae')) return new Response(null, { status: 401 });
    throw new Error('network unavailable');
  }, signal);
  assert.deepEqual([...result], [series]);
});

test('article UI queries current, next and series favorites and protects status from stale reads', () => {
  const source = fs.readFileSync(new URL('../app/articles/articles-content.tsx', import.meta.url), 'utf8');
  assert.match(source, /getArticleFavoriteHrefs\(\[selectedArticleHref, nextFavoriteHref, seriesFavoriteHref\]/);
  assert.match(source, /favoriteRevision\.current === revision/);
  assert.match(source, /return \(\) => controller\.abort\(\)/);
  assert.doesNotMatch(source, /payload\.favorites\.map/);
});
