import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expectedArticlePath } from './helpers/current-article-paths.mjs';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
const baseline = read('docs/content-upgrade/integration-v2-baseline.json');
const plan = read('docs/content-upgrade/url-v2-plan.json');
const routes = load('lib/article-routes.ts');
const { getAllArticles } = load('lib/articles.ts');

test('the approved second migration preserves every pre-migration identity and complete historical path', () => {
  const articles = new Map(getAllArticles().map(article => [article.id, article]));
  const decisions = new Map(plan.articles.map(article => [article.articleId, article]));
  assert.equal(decisions.size, baseline.articleCount);
  const suffix = '?series=us-stock-zero-to-one&fromSeries=us-stock-funding&fromStage=basics&tag=a&tag=b#h-3';
  for (const before of baseline.articles) {
    const article = articles.get(before.articleId);
    const decision = decisions.get(before.articleId);
    assert(article, before.articleId);
    assert(decision, before.articleId);
    assert.equal(routes.getArticleStorageKey(article), before.registry.storageKey, before.articleId);
    const canonical = expectedArticlePath(decision);
    assert.equal(routes.getArticleRoute(article), canonical, before.articleId);
    assert.equal(article.slug, canonical.split('/').at(-1), before.articleId);
    const paths = new Set([
      before.canonicalPath, ...before.registry.legacyPaths, decision.after, decision.identity.shortPath,
    ]);
    for (const oldPath of paths) {
      assert.equal(routes.getArticleIdByPath(oldPath), article.id, oldPath);
      assert.equal(routes.canonicalArticleHref(oldPath + suffix), canonical + suffix, oldPath);
    }
  }
});

test('first-order has the approved concise address and accepts only its registered historical aliases', () => {
  const finalPath = '/articles/us-stocks/first-order';
  assert.equal(routes.getArticleRoute({ id: 'us-stock-first-order' }), finalPath);
  assert.equal(routes.canonicalArticleHref('/articles/investing/how-to-place-your-first-us-stock-order'), finalPath);
  assert.equal(routes.canonicalArticleHref('/articles/how-to-place-your-first-us-stock-order'), finalPath);
  assert.equal(routes.getArticleIdByPath('/articles/ai/first-order'), undefined);
  assert.equal(routes.getArticleIdByPath('/articles/crypto/first-order'), undefined);
});

test('the nine original To Do decisions keep their identities after publication', () => {
  const seo = read('docs/content-upgrade/seo-plan.json');
  const plans = read('lib/content-plans.json').plans;
  const approved = seo.todos.filter(todo => todo.kind === 'new-article');
  assert.equal(approved.length, 9);
  assert.deepEqual(plans.map(item => item.todoId).sort(), approved.map(item => item.todoId).sort());
  const articleIds = new Set(getAllArticles().map(article => article.id));
  assert.equal(plans.filter(item=>item.status==='published').length, 6);
  for (const item of plans) {
    assert(!articleIds.has(item.todoId), item.todoId);
    const isPublished = articleIds.has(item.todoId.replace(/^seo-/, ''));
    assert.equal(item.status, isPublished ? 'published' : 'awaiting-materials', item.todoId);
    if (isPublished) assert.deepEqual(item.seriesPlacements, [], item.todoId);
    for (const field of ['articleId', 'slug', 'href', 'content', 'publishedAt']) {
      assert.equal(item[field], undefined, `${item.todoId}: ${field}`);
    }
    assert.equal(item.publicationApproval, 'demand-reviewed-not-published');
  }
});
