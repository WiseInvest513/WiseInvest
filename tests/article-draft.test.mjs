import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { prepareDraft, composeDraft, checkDraft, finalizeDraft, normalizeArticleBody } from '../scripts/article-draft.mjs';
import { parseArticleMarkdown } from '../scripts/lib/article-validation.mjs';
import { syncArticleRoutes } from '../scripts/sync-article-routes.mjs';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const PLAN = {
  id: 'sample-concept', slug: 'sample-account-concept', title: '从账户用途理解开户准备', categoryId: 'crypto', type: 'concept',
  summary: '区分身份认证、资金转移与交易操作，按自己的任务准备资料并核对每一步结果。',
  date: '2026-11-06', access: 'PUBLIC', target: 'crypto/sample/article.md',
  guide: {
    audience: ['还不了解账户认证与买币区别的入门读者', '准备了解资金路径但还没有开始操作的人'],
    outcomes: ['区分身份核验、资金入账与下单成交三种结果', '根据账户用途列出材料与资金检查清单'],
    prepare: '先列出自己要完成的具体任务及现有账户资料，无需为了阅读先转账或买币。',
    status: '本文解释账户与资金的基本关系，不保证开户或交易成功；具体功能由真实账户状态决定。',
  },
  outline: ['身份核验和入金有什么区别？', '转出后怎样确认资金到账？'],
  seo: {
    primaryQuery: '账户认证和入金有什么区别', intent: '概念解释',
    readerScenario: '测试夹具：第一次准备交易账户，尚不清楚认证与资金之间的区别。',
    slugRationale: '测试夹具：account concept 表达账户概念，不承诺具体平台开户。',
    coverage: ['身份认证和资金结果两节'], notCovered: ['具体平台注册操作'], relatedArticles: [],
    google: [{ query: '账户认证和入金有什么区别', checkedOn: '2026-12-07', locale: '测试夹具，非真实搜索证据',
      searchUrl: 'https://www.google.com/search?q=账户认证和入金有什么区别', observedDomains: ['example.com'], resultTypes: ['测试用概念说明'],
      observation: '此为自动测试的结构化样例，不声称执行过真实 Google 检索。' }],
  },
};
const BODY = `# ${PLAN.title}\r\n\r\n先从使用账户的目的出发，认识身份核验与资金操作的区别。\r\n\r\n## ${PLAN.outline[0]}\r\n\r\n身份核验需要本人真实资料，但通过核验不代表已经完成入金。\r\n\r\n## 五、${PLAN.outline[1]}\r\n\r\n转出后要检查收款账户的实际状态，不能把付款成功当作交易成交。\r\n`;
function setRules(root, { publicRules = [], vipRules = [] } = {}) {
  fs.writeFileSync(path.join(root, 'lib/content-access-rules.ts'), `
    import { genUid } from './article-uid';
    export const defaultArticleAccessRule={access:"PUBLIC"};
    export const publicArticleAccessRules=${JSON.stringify(publicRules)};
    export const vipArticleAccessRules=${JSON.stringify(vipRules)};
    export const publicArticlePaths=new Set(publicArticleAccessRules.map(r=>'/articles/'+r.categoryId+'/'+genUid(r.articleId)));
    export const vipArticlePaths=new Set(vipArticleAccessRules.map(r=>'/articles/'+r.categoryId+'/'+genUid(r.articleId)));
  `);
}
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wise-article-draft-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const directory of ['lib', 'content/articles', 'public/images/articles/covers']) fs.mkdirSync(path.join(root, directory), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib/articles-data.ts'), 'export const categories=[{id:"crypto"}]; export const subcategories=[{id:"exchange",categoryId:"crypto"}];');
  fs.writeFileSync(path.join(root, 'lib/article-taxonomy-data.json'), JSON.stringify({
    domains: [{ id: 'crypto', routeSegment: 'crypto' }, { id: 'banking', routeSegment: 'banking' }],
    articleAssignments: [{ articleId: PLAN.id, domainId: 'crypto', initialRouteCategory: 'crypto' }],
  }));
  fs.writeFileSync(path.join(root, 'lib/article-url-registry.json'), '{}\n');
  for (const filename of ['article-registration.ts', 'article-uid.ts', 'article-release.ts', 'content-access.ts', 'article-routes.ts']) fs.copyFileSync(path.join(projectRoot, 'lib', filename), path.join(root, 'lib', filename));
  fs.writeFileSync(path.join(root, 'lib/registration-brands.ts'), 'export function getRegistrationBrand(){return undefined;}');
  setRules(root);
  fs.writeFileSync(path.join(root, 'lib/article-library.ts'), 'export const articleSeries=[];');
  const cover = path.join(root, 'public/images/articles/covers/sample.webp');
  fs.copyFileSync(path.join(projectRoot, 'public/images/articles/covers/galaxy-etf-guide.webp'), cover);
  fs.writeFileSync(path.join(root, 'lib/article-covers.ts'), `export const articleCovers={"${PLAN.id}":{src:"/images/articles/covers/sample.webp",alt:"账户核验与资金操作的概念图"}};`);
  const plan = structuredClone(PLAN);
  const target = path.join(root, 'content/articles', plan.target);
  const draftFile = name => path.join(root, '.article-drafts', plan.id, name);
  const prepare = () => prepareDraft({ root, plan });
  const compose = body => composeDraft({ root, id: plan.id, body: body ?? BODY });
  const check = () => checkDraft({ root, id: plan.id });
  const review = () => {
    const checked = check();
    return { planSha256: checked.planSha256, articleSha256: checked.articleSha256, coverSha256: checked.coverSha256, checks: {
      guide: '导读对应两节正文：身份认证与资金结果分别检查。',
      facts: '正文是基础概念说明，没有新增产品费用、资格或收益数字。',
      visuals: '测试封面来自本地既有素材，尺寸与文件体积已核对。',
      referrals: '这篇概念文章没有邀请码、注册链接或优惠承诺。',
      access: '已核对文章统一公开阅读，未请求线上权限数据库。',
      seo: '测试夹具验证搜索意图记录与最终审阅门禁，不代表实际关键词研究。',
    } };
  };
  const finish = input => finalizeDraft({ root, id: plan.id, review: input });
  return { root, plan, target, cover, draftFile, prepare, compose, check, review, finish };
}

test('missing per-article guide fails before creating any managed draft', t => {
  const f = fixture(t);
  for (const field of ['audience', 'outcomes', 'prepare', 'status']) {
    const plan = structuredClone(f.plan); delete plan.guide[field];
    assert.throws(() => prepareDraft({ root: f.root, plan }), /guide|导读/);
  }
  const plan = structuredClone(f.plan); plan.guide.outcomes = ['把文章里的关键信息转成可执行步骤'];
  assert.throws(() => prepareDraft({ root: f.root, plan }), /boilerplate/);
  assert(!fs.existsSync(path.join(f.root, '.article-drafts')));
});

test('prepare requires type, real taxonomy, nonempty outline, real date and explicit access', t => {
  const f = fixture(t);
  for (const invalid of [{ type: 'misc' }, { categoryId: 'unknown' }, { subcategoryId: 'bank' }, { outline: [] }, { date: '2026-02-30' }, { access: undefined }]) {
    assert.throws(() => prepareDraft({ root: f.root, plan: { ...f.plan, ...invalid } }));
  }
  assert(!fs.existsSync(path.join(f.root, '.article-drafts')));
});

test('prepare requires every outline heading to end with a fullwidth question mark', t => {
  const f = fixture(t);
  for (const heading of ['检查资金结果', '转出后怎样确认资金到账?']) {
    f.plan.outline[1] = heading;
    assert.throws(() => f.prepare(), /提纲第 2 节.*全角问号/);
  }
  assert(!fs.existsSync(path.join(f.root, '.article-drafts')));
});

test('compose/check cannot run before a guide has been prepared', t => {
  const f = fixture(t);
  assert.throws(() => f.compose(), /prepare/);
  assert.throws(() => f.check(), /prepare/);
  f.prepare();
  assert.throws(() => f.check(), /compose/);
  assert(!fs.existsSync(f.target));
});

test('SEO evidence is required before creating a draft and must match its primary query', t => {
  const f = fixture(t);
  for (const change of [
    p => { delete p.seo; },
    p => { p.seo.google = []; },
    p => { p.seo.primaryQuery = '另一个未检索的问题'; },
    p => { p.seo.google[0].searchUrl = 'https://google.com.example.org/search?q=x'; },
    p => { p.seo.google[0].checkedOn = '2026-02-30'; },
    p => { p.seo.google[0].observation = '已搜索'; },
  ]) {
    const plan = structuredClone(f.plan); change(plan);
    assert.throws(() => prepareDraft({ root: f.root, plan }), /SEO 计划/);
    assert(!fs.existsSync(path.join(f.root, '.article-drafts')));
  }
  f.prepare(); f.compose();
  const review = f.review(); delete review.checks.seo;
  assert.throws(() => f.finish(review), /review.checks.seo/);
  assert(!fs.existsSync(f.target));
});

test('changing an approved plan invalidates its receipt instead of silently carrying it forward', t => {
  const f = fixture(t); f.prepare();
  const plan = JSON.parse(fs.readFileSync(f.draftFile('plan.json'), 'utf8'));
  plan.guide.status += '新的内容边界。';
  fs.writeFileSync(f.draftFile('plan.json'), JSON.stringify(plan));
  assert.throws(() => f.compose(), /计划已变动/);
  assert(!fs.existsSync(f.target));
});

test('normalization removes only exact duplicate title, numbers H2 and preserves fenced examples and hard breaks', () => {
  const body = '# 标题\r\n\r\n段落  \r\n换行\r\n## 三、第一章\r\n内容\r\n```markdown\r\n## 示例标题\r\n```\r\n  ## Second\r\n内容\r\n~~~markdown\r\n## Another example\r\n~~~~\r\n';
  const result = normalizeArticleBody(body, '标题');
  assert(!result.startsWith('# '));
  assert(result.includes('段落  \n换行'));
  assert(result.includes('## 一、第一章'));
  assert(result.includes('## 二、Second'));
  assert(result.includes('```markdown\n## 示例标题\n```'));
  assert(result.includes('~~~markdown\n## Another example\n~~~~'));
  assert(normalizeArticleBody('# 不同标题\n正文', '标题').startsWith('# 不同标题'));
});

test('numbering keeps decimal rates, amounts and dates instead of treating them as ordinals', () => {
  const result = normalizeArticleBody('## 0.5% 的费率如何计算\n内容\n## 1.5 万元门槛\n内容\n## 2026.11 的记录\n内容\n## 2. 明确的第二节\n内容\n', '费用');
  assert(result.includes('## 一、0.5% 的费率如何计算'));
  assert(result.includes('## 二、1.5 万元门槛'));
  assert(result.includes('## 三、2026.11 的记录'));
  assert(result.includes('## 四、明确的第二节'));
});

test('a prepared article composes with its authored guide and estimated read time, still outside the site', t => {
  const f = fixture(t); f.prepare(); const result = f.compose();
  const raw = fs.readFileSync(result.articleFile, 'utf8');
  assert.equal(parseArticleMarkdown(raw).meta.guideAudience, f.plan.guide.audience.join(' | '));
  assert.equal(parseArticleMarkdown(raw).meta.guideStatus, f.plan.guide.status);
  assert.match(raw, /^authoringVersion: 2$/m);
  assert.match(raw, /^readTime: [1-9]\d*$/m);
  assert(!raw.includes('\r'));
  assert(!fs.existsSync(f.target));
  const checked = f.check();
  assert.match(checked.articleSha256, /^[a-f0-9]{64}$/);
  assert.match(checked.coverSha256, /^[a-f0-9]{64}$/);
  assert.match(checked.accessScope, /未查询线上/);
});

test('frontmatter round-trips literal boundary quotes without silently changing authored text', t => {
  const f = fixture(t);
  f.plan.title = '"ETF" 费用怎么读';
  f.plan.guide.prepare = '"账户准备"只是读前检查，请核对当前可用账户与实际材料，不需要先转移资金。';
  f.plan.guide.status = '本文只解释操作的区别，不将文字中的 "核验通过" 当作承诺。';
  f.prepare(); f.compose(BODY.replace(PLAN.title, f.plan.title));
  const meta = parseArticleMarkdown(fs.readFileSync(f.draftFile('article.md'), 'utf8')).meta;
  assert.equal(meta.title, f.plan.title);
  assert.equal(meta.guidePrepare, f.plan.guide.prepare);
  assert.equal(meta.guideStatus, f.plan.guide.status);
  assert(f.check().articleSha256);
});

test('strict checking blocks incomplete bodies and missing assets without inserting filler', t => {
  const f = fixture(t); f.prepare();
  f.compose('## 空章节\n\n## 需要完善的章节\n\nTODO\n');
  assert.throws(() => f.check(), /body.emptySection|body.placeholder/);
  f.compose(BODY + '\n![操作截图](./missing.webp)\n');
  assert.throws(() => f.check(), /image.missing/);
  assert(!fs.existsSync(f.target));
});

test('already composed v1 drafts must fix H2 before checking or finalizing', t => {
  const f = fixture(t); f.prepare();
  const { articleFile } = f.compose(BODY.replace('？', '?'));
  const oldArticle = fs.readFileSync(articleFile, 'utf8').replace('authoringVersion: 2', 'authoringVersion: 1');
  fs.writeFileSync(articleFile, oldArticle);
  const receiptFile = f.draftFile('receipt.json');
  const receipt = JSON.parse(fs.readFileSync(receiptFile, 'utf8'));
  receipt.articleSha256 = createHash('sha256').update(oldArticle).digest('hex');
  fs.writeFileSync(receiptFile, JSON.stringify(receipt));

  assert.throws(() => f.check(), /body\.headingQuestion/);
  assert.throws(() => f.finish(), /body\.headingQuestion/);
  assert.equal(fs.readFileSync(articleFile, 'utf8'), oldArticle);
  assert(!fs.existsSync(f.target));

  const planFile = f.draftFile('plan.json');
  const oldPlan = fs.readFileSync(planFile, 'utf8').replace(PLAN.outline[0], '账户与认证');
  fs.writeFileSync(planFile, oldPlan);
  receipt.planSha256 = createHash('sha256').update(oldPlan).digest('hex');
  fs.writeFileSync(receiptFile, JSON.stringify(receipt));
  assert.throws(() => f.check(), /提纲第 1 节.*重新 prepare/);

  f.prepare();
  assert.throws(() => f.check(), /请先 compose/);
  f.compose();
  assert.equal(f.check().stage, 'checked');
});

test('static access and series association must match current website config', t => {
  const f = fixture(t); f.plan.access = 'MEMBER'; f.plan.seriesId = 'new-series';
  f.prepare(); f.compose();
  assert.throws(() => f.check(), /static-access-mismatch/);
  f.plan.access = 'PUBLIC';
  f.prepare(); f.compose();
  assert.throws(() => f.check(), /series-membership-missing/);
  fs.writeFileSync(path.join(f.root, 'lib/article-library.ts'), `export const articleSeries=[{id:"new-series",existingArticleId:"${f.plan.id}",chapters:[]}];`);
  assert.equal(f.check().staticAccess, 'PUBLIC');
  assert(!fs.existsSync(f.target));
});

test('finalize refuses missing, empty and stale reviews, then creates exactly one new article', t => {
  const f = fixture(t); f.prepare(); f.compose();
  assert.throws(() => f.finish(), /必须先审阅/);
  const review = f.review();
  assert.throws(() => f.finish({ ...review, checks: { ...review.checks, facts: true } }), /非空单行文本/);
  assert.throws(() => f.finish({ ...review, articleSha256: 'stale' }), /哈希已过期/);
  assert(!fs.existsSync(f.target));
  const result = f.finish(review);
  assert.equal(result.stage, 'finalized');
  assert(fs.existsSync(f.target));
  assert.equal(fs.readFileSync(f.target, 'utf8'), fs.readFileSync(f.draftFile('article.md'), 'utf8'));
  assert.deepEqual(JSON.parse(fs.readFileSync(f.draftFile('review.json'), 'utf8')), review);
  const entry = JSON.parse(fs.readFileSync(path.join(f.root, 'lib/article-url-registry.json'), 'utf8'))[f.plan.id];
  assert.deepEqual(entry, { slug: f.plan.slug, routeCategory: 'crypto', legacyPaths: [], storageKey: '/articles/crypto/sample-account-concept' });
  const previous = fs.readFileSync(f.target);
  assert.throws(() => f.finish(review), /已经完成/);
  assert.deepEqual(fs.readFileSync(f.target), previous);
});

test('changing body or cover invalidates prior composition/review hashes', t => {
  const f = fixture(t); f.prepare(); f.compose(); const review = f.review();
  fs.appendFileSync(f.draftFile('article.md'), '\n新段落。\n');
  assert.throws(() => f.finish(review), /正文已改变/);
  f.compose();
  fs.appendFileSync(f.cover, Buffer.from('changed'));
  assert.throws(() => f.finish(review), /哈希已过期/);
  assert(!fs.existsSync(f.target));
});

test('re-preparing a changed plan invalidates review even when composed article and cover are identical', t => {
  const f = fixture(t); f.prepare(); f.compose(); const review = f.review();
  f.plan.outline.push('下一轮审阅还要核对什么？');
  f.prepare(); f.compose(); const checked = f.check();
  assert.equal(checked.articleSha256, review.articleSha256);
  assert.equal(checked.coverSha256, review.coverSha256);
  assert.notEqual(checked.planSha256, review.planSha256);
  assert.throws(() => f.finish(review), /计划、文章或封面哈希已过期/);
  assert(!fs.existsSync(f.target));
});

test('permission checks use the public site policy despite historical VIP rule arrays', t => {
  const f = fixture(t); f.plan.access = 'VIP_PLUS';
  setRules(f.root, { vipRules: [{ articleId: f.plan.id, categoryId: 'crypto', access: 'VIP_PLUS' }] });
  f.prepare(); f.compose();
  assert.throws(() => f.check(), /计划权限 VIP_PLUS 与静态权限 PUBLIC 不一致/);
  f.plan.access = 'PUBLIC';
  f.prepare(); f.compose();
  assert.equal(f.check().staticAccess, 'PUBLIC');
});

test('finalization never overwrites an existing target or accepts a duplicate ID', t => {
  const f = fixture(t); f.prepare(); f.compose(); const review = f.review();
  fs.mkdirSync(path.dirname(f.target), { recursive: true });
  fs.writeFileSync(f.target, '这份现有文件属于用户。');
  assert.throws(() => f.finish(review), /目标文件已存在/);
  assert.equal(fs.readFileSync(f.target, 'utf8'), '这份现有文件属于用户。');
  fs.writeFileSync(path.join(f.root, 'content/articles/existing.md'), `---\nid: ${f.plan.id}\ntitle: 另一篇文章\n---\n正文`);
  assert.throws(() => f.prepare(), /id 已存在/);
});

test('a shared short UID across different domains is rejected before making a draft', t => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'lib/article-uid.ts'), 'export const genUid=()=>"collision";');
  const taxonomyPath = path.join(f.root, 'lib/article-taxonomy-data.json');
  const taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, 'utf8'));
  taxonomy.articleAssignments.push({ articleId: 'other', domainId: 'banking' });
  fs.writeFileSync(taxonomyPath, JSON.stringify(taxonomy));
  fs.writeFileSync(path.join(f.root, 'content/articles/existing.md'), '---\nid: other\ncategoryId: bank\nslug: other-account\n---\n正文');
  assert.throws(() => f.prepare(), /\/s\/collision/);
});

test('an explicit planned domain allows a draft, but publishing needs the real taxonomy assignment', t => {
  const f = fixture(t);
  const taxonomyPath = path.join(f.root, 'lib/article-taxonomy-data.json');
  const taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, 'utf8'));
  taxonomy.articleAssignments = [];
  fs.writeFileSync(taxonomyPath, JSON.stringify(taxonomy));
  assert.throws(() => f.prepare(), /主领域/);
  f.plan.routeCategory = 'crypto';
  f.prepare(); f.compose();
  const review = f.review();
  assert.throws(() => f.finish(review), /主领域/);
  assert(!fs.existsSync(f.target));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.root, 'lib/article-url-registry.json'))), {});
  taxonomy.articleAssignments.push({ articleId: f.plan.id, domainId: 'banking' });
  fs.writeFileSync(taxonomyPath, JSON.stringify(taxonomy));
  assert.throws(() => f.finish(review), /主领域不一致/);
  assert(!fs.existsSync(f.target));
});

test('first publication uses the current domain and ordinary taxonomy edits keep its registered URL', t => {
  const f = fixture(t);
  const taxonomyFile = path.join(f.root, 'lib/article-taxonomy-data.json');
  const taxonomy = JSON.parse(fs.readFileSync(taxonomyFile, 'utf8'));
  taxonomy.domains.push({ id: 'us-stocks', routeSegment: 'us-stocks' });
  const assignment = taxonomy.articleAssignments[0];
  assignment.domainId = 'us-stocks';
  assignment.initialRouteCategory = 'research';
  fs.writeFileSync(taxonomyFile, JSON.stringify(taxonomy));

  f.prepare(); f.compose(); f.finish(f.review());
  const registered = JSON.parse(fs.readFileSync(path.join(f.root, 'lib/article-url-registry.json'), 'utf8'));
  assert.equal(registered[f.plan.id].routeCategory, 'us-stocks');
  assert.equal(registered[f.plan.id].storageKey, '/articles/us-stocks/sample-account-concept');

  assignment.domainId = 'crypto';
  fs.writeFileSync(taxonomyFile, JSON.stringify(taxonomy));
  assert.equal(syncArticleRoutes(f.root, { check: true }), 1);
});

test('reserved root namespaces cannot become an article domain; ordinary final segments remain available', t => {
  const f = fixture(t);
  const file = path.join(f.root, 'lib/article-taxonomy-data.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const segment of ['api', 'feed', 'search', 'all']) {
    data.domains[0].routeSegment = segment;
    data.articleAssignments[0].initialRouteCategory = segment;
    fs.writeFileSync(file, JSON.stringify(data));
    assert.throws(() => f.prepare(), /主领域/);
  }
  data.domains[0].routeSegment = data.articleAssignments[0].initialRouteCategory = 'crypto';
  fs.writeFileSync(file, JSON.stringify(data));
  for (const slug of ['api', 'feed', 'search', 'all']) {
    assert.equal(prepareDraft({ root: f.root, plan: { ...f.plan, slug } }).stage, 'prepared');
  }
});

test('managed target and draft paths reject traversal, absolute paths and symlinks', t => {
  const f = fixture(t);
  for (const target of ['../escape.md', '/tmp/escape.md', 'crypto/../escape.md', 'crypto\\escape.md']) {
    assert.throws(() => prepareDraft({ root: f.root, plan: { ...f.plan, target } }), /路径/);
  }
  assert.throws(() => prepareDraft({ root: f.root, plan: { ...f.plan, id: '../escape' } }), /id/);
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'wise-article-outside-'));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.symlinkSync(outside, path.join(f.root, '.article-drafts'));
  assert.throws(() => f.prepare(), /符号链接/);
  fs.unlinkSync(path.join(f.root, '.article-drafts'));
  fs.symlinkSync(outside, path.join(f.root, 'content/articles/crypto'));
  assert.throws(() => f.prepare(), /符号链接/);
  assert.deepEqual(fs.readdirSync(outside), []);
});
