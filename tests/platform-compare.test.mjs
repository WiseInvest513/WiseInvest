import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';

const { comparisonHash, comparisonSelection, changeComparison } = load('lib/platform-compare.ts');
const { getCollectionPlatforms, platformCollections } = load('lib/platform-collections.ts');
const { getArticleRoute } = load('lib/article-routes.ts');
const { getPlatformHref } = load('lib/platforms.ts');
const { platformProfiles } = load('lib/platform-profiles.ts');
const { getComparisonHref, getFeaturedCollection } = load('lib/platform-navigation.ts');
const { platformCategories } = load('lib/platforms.ts');

test('a product comparison keeps the source product first and chooses a different member of the category', () => {
  for (const collection of platformCollections) {
    const slugs = collection.comparisons.map(p => p.slug);
    for (const product of getCollectionPlatforms(collection)) {
      const destination = new URL(getComparisonHref(collection, product), 'https://www.wise-invest.org');
      assert.equal(destination.pathname, getPlatformHref(collection.slug));
      const selected = comparisonSelection(destination.hash, slugs);
      assert.equal(selected[0], product.slug);
      assert.equal(selected.length, 2);
      assert.notEqual(selected[1], product.slug);
      assert.ok(slugs.includes(selected[1]));
    }
  }
});

test('comparison links preserve two or three products in order, with no duplicates or foreign products', () => {
  const available = ['binance', 'okx', 'bitget', 'kraken'];
  for (const list of [['okx', 'binance'], ['kraken', 'okx', 'bitget']]) {
    assert.equal(comparisonHash(list), '#compare=' + list.join(','));
    assert.deepEqual(comparisonSelection(comparisonHash(list), available), list);
  }
  for (const hash of ['', '#selection-guide', '#compare=kraken', '#compare=kraken,kraken',
    '#compare=okx,ibkr', '#compare=okx,binance,kraken,bitget', '#compare=okx,%', '#compare=okx,kraken,']) {
    assert.deepEqual(comparisonSelection(hash, available), available.slice(0, 2));
  }
});

test('choosing an existing product swaps the two columns without changing the third', () => {
  const selected = ['binance', 'okx', 'kraken'];
  assert.deepEqual(changeComparison(selected, 0, 'kraken'), ['kraken', 'okx', 'binance']);
  assert.deepEqual(changeComparison(selected, 1, 'bitget'), ['binance', 'bitget', 'kraken']);
  assert.deepEqual(selected, ['binance', 'okx', 'kraken']);
});

test('every comparison page renders two profiles and the complete linked comparison without JavaScript', () => {
  const server = createTsLoader({ './vip-benefits-card.module.css': {}, './vip-entry.module.css': {}, './overview.module.css': {}, './platform-collection.module.css': {} });
  const { PlatformCollectionPage } = server('app/platforms/platform-collection.tsx');
  for (const collection of platformCollections) {
    const html = renderToStaticMarkup(createElement(PlatformCollectionPage, { collection }));
    const topic = platformCategories.find(c => getFeaturedCollection(c.id)?.slug === collection.slug);
    assert.ok(html.includes(`href="/platforms/questions#${topic.id}"`), collection.slug);
    const [interactive, full] = html.split('id="comparison-heading"');
    assert.equal((interactive.match(/<select /g) ?? []).length, 2, collection.slug);
    assert.ok(full.includes('id="selection-guide"'));
    const products = getCollectionPlatforms(collection);
    assert.equal((full.match(/data-vip-benefits-card="platform-comparison"/g) ?? []).length,
      products.some(product => product.channelId) ? 1 : 0, collection.slug);
    assert.equal((full.match(/<th scope="row"/g) ?? []).length, products.length);
    products.forEach((product, index) => {
      const links = [getPlatformHref(product.slug), getArticleRoute({ id: product.mainArticleId })];
      const { focus, check } = collection.comparisons[index];
      for (const output of index < 2 ? [interactive, full] : [full]) {
        for (const href of links) assert.ok(output.includes(`href="${href}"`), href);
        assert.ok(output.includes(focus) && output.includes(check), product.slug);
      }
      if (index < 2) assert.ok(interactive.includes(platformProfiles[product.slug].audience), product.slug);
    });
  }
});
