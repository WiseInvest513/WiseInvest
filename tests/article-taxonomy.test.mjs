import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expectedArticlePath } from './helpers/current-article-paths.mjs';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';
const taxonomy = load('lib/article-taxonomy.ts');
const { getAllArticles, getArticleRoute, toArticleListItem } = load('lib/articles.ts');
const { getPublicPlans } = load('lib/content-plans.ts');
const { filterArticleLibrary, readArticleLibraryFilters } = load('lib/article-library-filters.ts');
const { articleSeries } = load('lib/article-library.ts');
const { getSeriesReadingState, resolveSeriesResource, addSeriesReturnContext } = load('lib/article-series.ts');
const { getArticleTags, articleHasTag } = load('lib/article-learning-catalog.ts');
const baseline = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/baseline.json', import.meta.url)));
const data = JSON.parse(fs.readFileSync(new URL('../lib/article-taxonomy-data.json', import.meta.url)));
const articles = getAllArticles();
const registry = load('lib/article-routes.ts').articleUrlRegistry;
const migration = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/url-v2-plan.json', import.meta.url)));

test('the five focus pillars have the requested order while auxiliary material and frozen article URLs stay separate', () => {
  assert.deepEqual(taxonomy.primaryArticleDomains.map(d=>d.id), ['etf','us-stocks','crypto','cross-border','ai']);
  assert.deepEqual(taxonomy.primaryArticleDomains.map(d=>d.primaryArticleCount), [20,32,75,59,8]);
  assert.deepEqual(taxonomy.auxiliaryArticleDomains.map(d=>d.id), ['offers','site-guides','extended-reading']);
  assert.deepEqual(data.routeMigration, JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/taxonomy-plan.json', import.meta.url))).routeMigration);
  const approvedById = new Map(migration.articles.map(row => [row.articleId, row]));
  for (const a of data.articleAssignments) {
    const approved = approvedById.get(a.articleId);
    assert.equal(registry[a.articleId].routeCategory, a.routeCategory);
    if (!approved) {
      assert.equal(a.routeCategory, a.initialRouteCategory, a.articleId);
      continue;
    }
    assert.equal(a.initialRouteCategory, approved.before.split('/')[2], 'retain the v1 category as historical evidence');
    assert.equal(a.routeCategory, approved.domainId, 'freeze the explicit approved v2 category');
    assert.equal(a.routeMigrationId, data.routeMigration.id);
    assert.equal(getArticleRoute({id:a.articleId}), expectedArticlePath(approved));
    assert.equal(registry[a.articleId].storageKey, approved.storageKey);
  }
  assert.equal(getArticleRoute({id:'galaxy-etf-guide'}), `/articles/${registry['galaxy-etf-guide'].routeCategory}/${registry['galaxy-etf-guide'].slug}`);
  assert.equal(taxonomy.getArticleTaxonomy('galaxy-etf-guide').domainId,'etf');
  assert.ok(articleHasTag('galaxy-etf-guide','domain-brokers'), 'old domain tags retain historical membership');
  assert.equal(getArticleTags('easyclaw-ai-research-system')[0].id,'domain-ai');
  assert.equal(getArticleTags('nvidia-business-earnings')[0].id,'domain-us-stocks');
  for (const alias of data.categoryAliases) {
    const node=taxonomy.getCategoryBySegments(alias.path.split('/').slice(3));
    assert.equal(node.id,alias.destinationNodeId);
    assert.notEqual(node.entryPath,alias.path);
  }
});

test('SEO work topics can differ from article primary topics without duplicating the article', () => {
  const editorial = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/taxonomy-plan.json', import.meta.url)));
  const seo = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/seo-plan.json', import.meta.url)));
  for (const todoId of ['seo-binance-first-funding','seo-ibkr-funding-entry','seo-broker-transfer-pending','seo-nasdaq-index-identification']) {
    const task = editorial.todoAssignments.find(row=>row.todoId===todoId);
    const target = seo.todos.find(row=>row.todoId===todoId).targetArticleId;
    assert.notEqual(taxonomy.getArticleTaxonomy(target).topicId, task.topicId);
    assert.ok(taxonomy.getArticleTaxonomy(target).secondaryTopicIds.includes(task.topicId));
    assert.ok(taxonomy.getCategoryRelatedArticles(articles,task.topicId).some(article=>article.id===target));
    assert.ok(task.reason.includes('任务关注'));
    assert.equal(articles.filter(article=>article.id===target).length,1);
  }
});

test('every real article has one primary topic and preserves identity and series relationships', () => {
  assert.equal(articles.length, 200);
  const ink = taxonomy.getArticleTaxonomy('kraken-ink-points');
  assert.equal(ink.domainId, 'crypto');
  assert.equal(ink.topicId, 'crypto-exchanges');
  assert.deepEqual(articles.map(article => article.id).sort(), Object.keys(registry).sort());
  const newMemberships = {
    'binance-referral': ['binance'],
    'crypto-c2c-funding': ['binance'],
    'crypto-spot-futures': ['binance'],
    'gate-exchange-guide': ['crypto-tools'],
  };
  const byBaselineId = new Map(baseline.articles.map(article => [article.articleId, article]));
  const currentIds = new Set(articles.map(article => article.id));
  for (const id of byBaselineId.keys()) assert.ok(currentIds.has(id), id);
  assert.deepEqual(data.articleAssignments.map(a => a.articleId).sort(), articles.map(a => a.id).sort());
  assert.equal(new Set(data.articleAssignments.map(a => a.articleId)).size, articles.length);
  for (const article of articles) {
    const a = taxonomy.getArticleTaxonomy(article.id);
    assert.ok(a?.domain && a?.topic, article.id);
    assert.equal(a.topic.domainId, a.domainId);
    assert.equal(a.topic.parentId, a.domainId);
    for (const id of a.secondaryTopicIds) assert.ok(taxonomy.getTaxonomyNode(id));
    const previous = byBaselineId.get(article.id);
    if (previous) {
      assert.equal(article.categoryId, previous.currentCategoryId, article.id);
      const currentSeries = articleSeries.filter(series => series.existingArticleId === article.id || series.chapters.some(chapter => chapter.articleId === article.id));
      assert.deepEqual(currentSeries.map(series => series.id).sort(), [...previous.seriesIds, ...(newMemberships[article.id] ?? [])].sort(), article.id);
    }
    assert.equal(getArticleTags(article.id)[0].id, `domain-${a.domainId}`);
  }
});

test('directory pages have real primary content; internal candidate topics have no public route', () => {
  const counts = taxonomy.getTaxonomyCounts(articles);
  assert.equal(data.domains.reduce((n,d) => n + counts[d.id], 0), articles.length);
  for (const node of [...data.domains, ...data.topics]) {
    assert.equal(counts[node.id], node.primaryArticleCount);
    assert.ok(counts[node.id] > 0);
    if ('relatedArticleCount' in node) {
      const secondaryCount = articles.filter(article => taxonomy.getArticleTaxonomy(article.id).secondaryTopicIds.includes(node.id)).length;
      assert.equal(secondaryCount, node.relatedArticleCount, node.id);
    }
    if (node.standalonePage === false || node.id === 'offers') continue;
    assert.equal(taxonomy.getCategoryBySegments(node.entryPath.split('/').slice(3))?.id, node.id);
  }
  for (const id of ['networks', 'defi', 'token-research']) assert.equal(taxonomy.getCategoryBySegments(['crypto',id]), undefined);
  assert.equal(taxonomy.getCategoryBySegments(['research','unknown']), undefined);
  assert.equal(taxonomy.getCategoryHref('offers'), '/articles/offers');
});

test('semantic classification and filters distinguish securities, payment accounts and buying tutorials', () => {
  const expected = { 'starryblu-is-ucard':'cross-border', 'bit-account-guide':'cross-border', 'bank-broker-funding-details':'cross-border', 'ucard-subscribe-chatgpt':'ai', 'anthropic-ipo':'us-stocks', 'anthropic-how-to-buy':'us-stocks', 'galaxy-etf-guide':'etf', 'naval-leverage':'extended-reading', 'collective-ipo-guide':'extended-reading' };
  for (const [id, domainId] of Object.entries(expected)) assert.equal(taxonomy.getArticleTaxonomy(id)?.domainId, domainId, id);
  const brokerIds = filterArticleLibrary(articles, { taxonomyId: 'cross-border' }).map(a => a.id);
  assert.ok(brokerIds.includes('bank-broker-funding-details'));
  assert.ok(!brokerIds.includes('spacex-how-to-buy'));
  assert.equal(filterArticleLibrary(articles, { taxonomyId:'crypto' }).length, 75);
  assert.equal(filterArticleLibrary(articles, { taxonomyId:'etf' }).length, 20);
  for (const [id, topicId] of Object.entries({
    'crypto-exchange-app-download': 'crypto-exchanges',
    'kobeissi-top-1-percent-thinking': 'us-stocks-market',
    'w8ben-investor': 'cross-border-preparation',
    'hk-bank-home-remittance': 'cross-border-transfers',
    'gemini-membership': 'ai-subscriptions',
    'mac-mini-ai-agent-video': 'ai-tools',
  })) assert.equal(taxonomy.getArticleTaxonomy(id).topicId, topicId, id);
  const download = 'crypto-exchange-app-download';
  assert.ok(taxonomy.getCategoryRelatedArticles(articles, 'crypto-security').some(a => a.id === download));
  const registration = articleSeries.find(series => series.id === 'crypto-tools').chapters.filter(c => c.stageId === 'exchanges');
  assert.equal(registration[0].articleId, download);
  assert.equal(getArticleRoute({id:download}), '/articles/crypto/crypto-exchange-app-download');
  assert.equal(readArticleLibraryFilters('q=入金&topic=brokers-funding&sort=shortest', []).topic, 'brokers-funding');
  assert.ok(filterArticleLibrary(articles, { query:'入金', topic:'brokers-funding' }).every(a => taxonomy.getArticleTaxonomy(a.id).topicId === 'cross-border-transfers'));
  assert.ok(articleHasTag('wise-register','domain-payments'), 'historical tag remains accessible');
  assert.equal(getArticleTags('wise-register')[0].id, 'domain-cross-border');
});

test('old category destinations retain discoverability without assigning a second primary category', () => {
  for (const entry of data.legacyCategoryEntries) {
    if (!entry.destinationNodeId) continue;
    const visibleIds = new Set([...taxonomy.getCategoryArticles(articles,entry.destinationNodeId), ...taxonomy.getCategoryRelatedArticles(articles,entry.destinationNodeId)].map(a => a.id));
    const categoryId = entry.legacyPath.split('/').at(-1);
    for (const a of articles.filter(a => a.categoryId === categoryId)) assert.ok(visibleIds.has(a.id), `${entry.legacyPath}: ${a.id}`);
  }
});

test('planning identities preserve all legacy slots and never become article routes or progress entries', () => {
  const plans = load('lib/content-plans.json').plans;
  const pending = data.domains.flatMap(domain => getPublicPlans({domainId:domain.id}));
  assert.deepEqual(pending.map(item=>item.todoId).sort(), ['seo-alphabet-share-classes','seo-btc-hardware-wallet','seo-eth-purchase']);
  assert.deepEqual(pending.map(item=>item.todoId).sort(), plans.filter(item=>item.status!=='published').map(item=>item.todoId).sort());
  const editorial = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/taxonomy-plan.json', import.meta.url)));
  const seo = JSON.parse(fs.readFileSync(new URL('../docs/content-upgrade/seo-plan.json', import.meta.url)));
  assert.equal(plans.length, 9);
  assert.deepEqual(plans.map(p=>p.todoId).sort(), seo.todos.filter(p=>p.kind==='new-article' && p.publicationEligible).map(p=>p.todoId).sort());
  assert.deepEqual(editorial.todoAssignments.map(p=>p.todoId).sort(), seo.todos.map(p=>p.todoId).sort());
  assert.equal(editorial.legacyPlanningMigration.length, 11);
  assert.equal(new Set(plans.map(p=>p.todoId)).size, plans.length);
  for (const old of baseline.plannedChapters) {
    const migration = editorial.legacyPlanningMigration.filter(item => item.sourceKey === old.sourceKey);
    assert.equal(migration.length, 1, old.sourceKey);
    const matching = plans.filter(plan => plan.legacyPlanningKeys.includes(old.sourceKey));
    assert.equal(matching.length, migration[0].disposition==='public-new-content-plan' ? 1 : 0, old.sourceKey);
    const series = articleSeries.find(s=>s.id===old.seriesId);
    const chapter = series.chapters.find(c=>c.todoId===migration[0].todoId);
    if (matching[0]?.status === 'published') {
      assert.equal(chapter, undefined, 'published guides must replace their planning slot');
      assert.equal(matching[0].todoId, 'seo-exchange-yield-mechanics');
      assert.equal(series.chapters.filter(c => c.articleId === 'exchange-yield-mechanics').length, 1);
    } else {
      assert.equal(Boolean(chapter), Boolean(matching.length));
    }
    if (chapter) assert.equal(chapter.articleId,undefined);
    const reading=getSeriesReadingState(series,articles);
    assert.ok(reading.chapters.filter(c=>!c.articleId).every(c=>!c.href));
    assert.equal(reading.publishedCount,series.chapters.filter(c=>c.articleId).length);
  }
  for (const plan of plans) {
    assert.ok(!Object.hasOwn(plan,'articleId') && !Object.hasOwn(plan,'href') && !Object.hasOwn(plan,'missingEvidence'));
    assert.ok(!articles.some(a=>a.id===plan.todoId));
    assert.ok(!seo.candidateSuggestions.some(c=>c.candidateId===plan.todoId));
    assert.ok(taxonomy.getTaxonomyNode(plan.topicId));
    assert.equal(taxonomy.getDomainForNode(plan.topicId).id, plan.domainId);
    for (const placement of plan.seriesPlacements) {
      const series = articleSeries.find(s=>s.id===placement.seriesId);
      assert.ok(series);
      if (placement.stageId) assert.ok(series.stages.some(s=>s.id===placement.stageId));
    }
  }
});

test('category paths cannot be misclassified as eight-character article ids in series navigation', () => {
  const parent=articleSeries.find(s=>s.id==='nasdaq-investing');
  assert.equal(resolveSeriesResource('/articles/categories/research',parent,'practice').kind,'resource');
  const child=articleSeries.find(s=>s.id==='us-stock-funding');
  const context=getSeriesReadingState(child,articles,undefined,undefined,{fromSeries:parent.id,fromStage:'practice'}).returnTo;
  assert.ok(context);
  assert.equal(addSeriesReturnContext('/articles/categories/research?series=us-stock-funding',context),'/articles/categories/research?series=us-stock-funding');
});

const jsx=(type,props)=>({type,props});
const proxy=new Proxy({},{get:(_,key)=>String(key)});
const uiLoad=createTsLoader({
  'react/jsx-runtime':{jsx,jsxs:jsx}, 'react':{useRef:v=>({current:v}),useMemo:f=>f(),useId:()=> 'taxonomy-test',useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:()=>{}},
  'next/link':{__esModule:true,default:'a'},'next/image':{__esModule:true,default:'img'},
  'lucide-react':proxy, '@/components/article-card':{ArticleCard:props=>({type:'article-card',props})},
  '@/components/vip-benefits-card':{VipBenefitsCard:()=>null}, '@/components/content-access-gate':{ProtectedContentLink:'a'},
  './article-library.module.css':{__esModule:true,default:proxy}, './content-plans.module.css':{__esModule:true,default:proxy},
});
function nodes(tree) { if(!tree || typeof tree!=='object')return []; if(Array.isArray(tree))return tree.flatMap(nodes); if(typeof tree.type==='function')return nodes(tree.type(tree.props)); return [tree,...nodes(tree.props?.children)]; }

test('category UI filters actual memberships and renders compact cards, real topic links and collapsed plans', () => {
  const {ArticleLibrary}=uiLoad('app/articles/article-library.tsx');
  const tree=ArticleLibrary({articles:articles.map(toArticleListItem),view:'recommended',taxonomyId:'cross-border',searchQuery:'',onSearchChange:()=>{}});
  const rendered=nodes(tree);
  const cards=rendered.filter(n=>n.type==='article-card');
  const primaryIds=new Set(taxonomy.getCategoryArticles(articles,'cross-border').map(a=>a.id));
  assert.equal(primaryIds.size, 59);
  assert.ok(primaryIds.has('east-west-bank-value-checking'));
  assert.equal(getArticleRoute({id:'east-west-bank-value-checking'}), '/articles/cross-border/open-ewb');
  assert.deepEqual(cards.filter(c => primaryIds.has(c.props.article.id)).map(c => c.props.article.id).sort(), [...primaryIds].sort());
  assert.ok(cards.every(c=>c.props.variant==='compact'));
  assert.ok(rendered.some(n=>n.type==='a' && n.props.href==='/articles/categories/cross-border/transfers'));
  assert.ok(rendered.some(n=>n.type==='h1' && n.props.children==='跨境投资'));
  const crypto=nodes(ArticleLibrary({articles:articles.map(toArticleListItem),view:'recommended',taxonomyId:'crypto',searchQuery:'',onSearchChange:()=>{}}));
  assert.ok(crypto.some(n=>n.type==='details' && n.props['data-content-plans'] && !n.props.open));
  for (const [domainId, elements] of [['crypto', crypto], ['cross-border', rendered]]) {
    const pending = getPublicPlans({domainId}).map(plan=>plan.todoId);
    const visible = elements.filter(n=>n.props['data-todo-id']).map(n=>n.props['data-todo-id']);
    assert.deepEqual(visible.sort(), pending.sort(), domainId);
  }
});
