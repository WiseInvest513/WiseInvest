import test from 'node:test';
import assert from 'node:assert/strict';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader();
const { questionTopics } = load('lib/question-topics.ts');
const { questionEvidence } = load('lib/mcp/question-sources.ts');
const { search } = load('lib/mcp/research.ts');
const { WISE } = load('lib/mcp/core.ts');

test('each authored subquestion links to the matching answer and cites its own public references', async () => {
  for (const topic of questionTopics) {
    for (const [question, answer] of topic.questions) {
      const link = questionEvidence(topic, { question, answer });
      assert.ok(link.sources.length > 0, question);
      const result = await search.run({ query: question, kind: 'question', limit: 1 });
      const hit = result.data.results[0];
      assert.equal(hit.title, question);
      assert.equal(hit.summary, answer);
      assert.equal(hit.url, WISE + link.href);
      assert.equal(result.sources[0].url, hit.url);
      assert.deepEqual(result.sources.slice(1, 1 + link.sources.length), link.sources);
      assert.ok(link.href.startsWith('/questions/' + topic.slug + '#faq:~:text='));
      const sentence = decodeURIComponent(link.href.split(':~:text=')[1]);
      assert.ok(answer.startsWith(sentence), question);
      assert.equal(topic.questions.filter(([, value]) => value.includes(sentence)).length, 1);
      for (const ref of link.sources) {
        assert.ok(topic.sources.some(([title,url]) => ref.title === title && ref.url === url));
      }
      assert.deepEqual(questionEvidence({ ...topic, sources: [...topic.sources].reverse() }, { question, answer }), link);
    }
  }
});

test('the Fed, SEC and corporate earnings call are not displaced by unrelated earlier documents', async () => {
  for (const [query, url] of [
    ['美联储的 2% 通胀目标看哪个指标？', 'https://www.federalreserve.gov/faqs/economy_14400.htm'],
    ['美国券商给我的 Form CRS 也是这份准则吗？', 'https://www.investor.gov/introduction-investing/investing-basics/glossary/form-crs'],
    ['为什么电话会说的资本开支比现金流量表里的高？', 'https://www.microsoft.com/en-us/Investor/events/FY-2026/earnings-fy-2026-q1'],
    ['美国房价涨了，CPI 的住房项会涨一样多吗？', 'https://www.bls.gov/cpi/factsheets/owners-equivalent-rent-and-rent.htm'],
  ]) {
    const result = await search.run({query, limit:1});
    assert.equal(result.data.results[0].title, query);
    assert.equal(result.sources[1].url, url);
  }
});

test('aliases target the reviewed text, with no user input in the fragment or change to the topic URL', async () => {
  const t = questionTopics.find(x => x.slug === 'crs');
  const broad = await search.run({ query: 'CRS', kind:'question' });
  assert.equal(broad.data.results[0].url, WISE + '/questions/crs');
  const specific = await search.run({ query:'没有税号怎么办', kind:'question' });
  assert.equal(specific.data.results[0].title,'没有税务编号，可以直接留空吗？');
  assert.ok(!decodeURIComponent(specific.data.results[0].url).includes('没有税号怎么办'));
  assert.equal(questionEvidence(t,{question:t.questions[0][0], answer:'client-supplied'}),undefined);
});
