import assert from 'node:assert/strict';
import test from 'node:test';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';
const { getAllArticles, toArticleListItem } = load('lib/articles.ts');
const { articleTags, articleLearningProfiles, getArticleTags, getArticleLearningProfile, articleHasTag, getArticleTagSimilarity } = load('lib/article-learning-catalog.ts');
const { getArticleReadingNextStep } = load('lib/article-reading-recommendations.ts');
const articles = getAllArticles().map(toArticleListItem);

test('every published article has four valid ordered tags and its own learning question', () => {
  assert.equal(new Set(articleTags.map(tag => tag.id)).size, articleTags.length);
  assert.deepEqual(Object.keys(articleLearningProfiles).sort(), articles.map(article => article.id).sort());
  const questions = new Set();
  for (const article of articles) {
    const profile = getArticleLearningProfile(article.id);
    assert.ok(profile, `Missing learning profile: ${article.id}`);
    assert.deepEqual(getArticleTags(article.id).map(tag => tag.level), ['domain','topic','task','concept'], article.id);
    assert.deepEqual(getArticleTags(article.id).map(tag => tag.color), ['red','yellow','blue','green']);
    assert.ok(profile.question.endsWith('？'), article.id);
    assert.ok(profile.solution.length > 15, article.id);
    assert.ok(!questions.has(profile.question), `Repeated question: ${article.id}`);
    questions.add(profile.question);
    for (const id of profile.tagIds) assert.ok(articleHasTag(article.id, id));
  }
  assert.deepEqual(getArticleTags('unknown'), []);
  assert.equal(articleHasTag('unknown','topic-chatgpt'), false);
});

test('recommendations offer problems and solutions without bodies or expired offer fallback', () => {
  for (const current of articles) {
    const result = getArticleReadingNextStep(current, articles);
    const candidates = [result.next, ...result.supporting].filter(Boolean);
    assert.ok(candidates.length > 0, `No next reading: ${current.id}`);
    assert.ok(candidates.length <= 4);
    assert.equal(new Set(candidates.map(item => item.id)).size, candidates.length);
    for (const item of candidates) {
      assert.notEqual(item.id, current.id);
      assert.notEqual(item.categoryId, 'offers');
      assert.equal(item.question, getArticleLearningProfile(item.id).question);
      assert.equal(item.solution, getArticleLearningProfile(item.id).solution);
      assert.ok(!Object.hasOwn(item, 'content'));
    }
  }
});

test('explicit questions connect payment steps and research methods, not only recent articles', () => {
  const next = id => getArticleReadingNextStep(articles.find(article => article.id === id), articles);
  assert.deepEqual([next('ucard-subscribe-chatgpt').next, ...next('ucard-subscribe-chatgpt').supporting].map(item => item.id), ['chatgpt-how-to-subscribe','chatgpt-which-card','ucard-comparison','crypto-transfer-basics']);
  assert.equal(next('nvidia-business-earnings').next.id, 'gpu-asic-industry');
  assert.equal(next('costco-business-earnings').next.id, 'us-earnings-reading');
  assert.equal(getArticleTagSimilarity('bank-account-preparation', 'nvidia-business-earnings'), 0);
});

test('tag collection renders only matching metadata and has its own canonical URL', async () => {
  const ArticleCard = () => null;
  const jsx = (type, props) => ({ type, props });
  const pageLoad = createTsLoader({
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '@/components/article-card': { ArticleCard },
    'next/link': { __esModule: true, default: 'a' },
    'next/navigation': { notFound: () => { throw Error('404'); } },
    '../../article-discovery.module.css': { __esModule: true, default: {} },
  });
  const page = pageLoad('app/articles/tags/[tagId]/page.tsx');
  const request = { params: Promise.resolve({ tagId: 'concept-cardpay' }) };
  const metadata = await page.generateMetadata(request);
  assert.equal(metadata.alternates.canonical, 'https://www.wise-invest.org/articles/tags/concept-cardpay');
  assert.equal(metadata.robots.index, true);
  const tree = await page.default(request);
  const cards = tree.props.children.at(-1).props.children;
  assert.equal(cards.length, articles.filter(article => articleHasTag(article.id, 'concept-cardpay')).length);
  for (const card of cards) {
    assert.equal(card.type, ArticleCard);
    assert.equal(card.props.variant, 'compact');
    assert.ok(articleHasTag(card.props.article.id, 'concept-cardpay'));
    assert.ok(!Object.hasOwn(card.props.article, 'content'));
    assert.ok(!Object.hasOwn(card.props.article, 'guideProfile'));
  }
  await assert.rejects(page.default({ params: Promise.resolve({ tagId: 'unknown-tag' }) }), /404/);
});
