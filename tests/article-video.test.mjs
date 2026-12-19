import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

let locked = false;
let props;
const load = createTsLoader({
  '@/components/article-image': { ArticleImage: ({ alt }) => createElement('img', { alt }) },
  '@/components/article-registration-card': { ArticleRegistrationCard: () => createElement('aside', null, '注册') },
  '@/components/article-link-card': { ArticleLinkCard: () => null, ArticleLinkCardGroup: ({ children }) => children },
  '@/components/article-vip-invitation': { ArticleVipInvitation: () => null },
  '@/components/article-vip-reference-prompt': { ArticleVipReferencePrompt: () => null },
  '@/lib/article-reading-meter-server': { requiresReadingRegistration: async () => locked },
  '@/app/articles/articles-content': { ArticlesContent: input => { props = input; return null; } },
});
const { getAllArticles } = load('lib/articles.ts');
const { splitArticleLead } = load('lib/article-lead.ts');
const { chapterVideos, getArticleVideo } = load('lib/article-videos.ts');
const { renderMarkdown, extractToc } = load('lib/article-renderer.tsx');
const { renderArticlePage } = load('app/articles/article-page.tsx');
const articles = getAllArticles();
const render = (text, extra) => renderToStaticMarkup(
  renderMarkdown(text, extractToc(text), undefined, [], [], undefined, undefined, new Set(), extra)
);

test('每篇最多一段，只选公开目录中已复核的片段', () => {
  assert.equal(new Set(chapterVideos.map(clip => clip.articleId)).size, chapterVideos.length);
  assert.equal(getArticleVideo('wise-witness-guide'), undefined);
  for (const { articleId } of chapterVideos) {
    const clip = getArticleVideo(articleId);
    assert.ok(clip, articleId);
    assert.match(clip.youtubeId, /^[\w-]{11}$/);
    assert.match(clip.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isInteger(clip.start) && Number.isInteger(clip.end) && clip.start >= 0 && clip.end > clip.start);
    assert.equal(clip.href, 'https://www.youtube.com/watch?v=' + clip.youtubeId + '&t=' + clip.start + 's');
  }
});

test('核对真实文章的段落和标题，初始 HTML 只有原片链接，其他正文、图表和目录完全一致', async () => {
  locked = false;
  for (const clip of chapterVideos) {
    const article = articles.find(a => a.id === clip.articleId);
    assert.ok(article, clip.articleId);
    renderToStaticMarkup(await renderArticlePage(article));
    const { body } = splitArticleLead(props.initialArticle.content);
    const html = render(body, props.initialChapterExtra);
    const card = html.match(/<section data-article-video[^>]*>[\s\S]*?<\/section>/g);
    assert.equal(card?.length, 1, clip.articleId);
    assert.equal(html.replace(card[0], ''), render(body), clip.articleId);
    assert.ok(card[0].includes(clip.title));
    assert.ok(card[0].includes(getArticleVideo(clip.articleId).href.replace('&', '&amp;')));
    assert.doesNotMatch(card[0], /<iframe|<img|<script|<video|<link|\/embed\//);
    assert.match(card[0], /aria-expanded="false"/);
    const intro = html.slice(0, html.indexOf(card[0]));
    assert.equal([...intro.matchAll(/<h[1-4] [^>]*>(.*?)<\/h/g)].at(-1)?.[1], clip.heading);
  }
});

test('失效的定位不漂移到别节，重复命中仅插入一次', () => {
  const extra = { heading: '开户', after: '核对材料', content: '仅此视频' };
  assert.doesNotMatch(render('## 开户\n新段落\n### 其他\n核对材料', extra), /仅此视频/);
  assert.doesNotMatch(render('## 换名\n核对材料', extra), /仅此视频/);
  assert.equal(render('## 开户\n核对材料\n核对材料', extra).split('仅此视频').length, 2);
});

test('注册限制下服务端不向访客下发片段、原片网址或完整正文', async () => {
  locked = true;
  for (const clip of chapterVideos) {
    const article = articles.find(a => a.id === clip.articleId);
    renderToStaticMarkup(await renderArticlePage(article));
    assert.ok(props.lockedContent.readingTrial);
    assert.equal(props.initialChapterExtra, undefined);
    assert.ok(props.initialArticle.content.length < article.content.length);
    assert.ok(!JSON.stringify(props).includes(clip.youtubeId), clip.articleId);
  }
});
