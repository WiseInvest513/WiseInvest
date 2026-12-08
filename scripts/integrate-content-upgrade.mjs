import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { approvedUrlMigration } from './lib/content-upgrade-url-migration.mjs';

// Editorial planning only. This script does not import runtime modules, update
// articles, synchronize the route registry, or expose To Do items as pages.
const root = fileURLToPath(new URL('../', import.meta.url));
const directory = path.join(root, 'docs/content-upgrade');
const inputNames = ['baseline.json', 'seo-plan.json', 'taxonomy-plan.json', 'url-plan.json', 'url-v2-plan.json'];
const outputNames = ['content-plan.json', 'integration-check.json'];
const args = process.argv.slice(2);
const checkOnly = args.length === 1 && args[0] === '--check';
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors = [];
const warnings = [];
const fail = (code, context, message) => errors.push({ code, context, message });
const warn = (code, context, message) => warnings.push({ code, context, message });
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const string = value => typeof value === 'string' && value.trim().length > 0;
const sorted = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'en'));
const requireString = (value, context) => {
  if (!string(value)) fail('missing-string', context, 'Expected a non-empty string.');
  return string(value) ? value : '';
};
const requireArray = (value, context) => {
  if (!Array.isArray(value)) fail('missing-array', context, 'Expected an array.');
  return Array.isArray(value) ? value : [];
};
function strings(value, context, optional = false) {
  if (optional && value === undefined) return [];
  const values = requireArray(value, context);
  for (const [index, item] of values.entries()) requireString(item, `${context}[${index}]`);
  const valid = values.filter(string);
  if (new Set(valid).size !== valid.length) fail('duplicate-array-value', context, 'Repeated values are not allowed.');
  return valid;
}
function keyed(rows, key, context) {
  const result = new Map();
  for (const [index, row] of requireArray(rows, context).entries()) {
    if (!object(row)) { fail('invalid-row', `${context}[${index}]`, 'Expected an object.'); continue; }
    const value = requireString(row[key], `${context}[${index}].${key}`);
    if (!value) continue;
    if (result.has(value)) fail('duplicate-id', context, `Duplicate ${key}: ${value}`);
    else result.set(value, row);
  }
  return result;
}
function references(values, allowed, context) {
  for (const value of values) if (!allowed.has(value)) fail('unknown-reference', context, `Unknown reference: ${value}`);
}
function validateSlug(value, context) {
  if (!string(value) || !slugPattern.test(value)) fail('invalid-slug', context, 'Use lowercase English letters, digits and single hyphens.');
}
function checkUnique(values, context) {
  const seen = new Map();
  for (const [id, value] of values) {
    if (seen.has(value)) fail('duplicate-path', context, `${value} belongs to both ${seen.get(value)} and ${id}.`);
    else seen.set(value, id);
  }
}
function validateLocalPath(value, context) {
  if (!string(value) || !/^\/(?:articles|s)\//.test(value) || /[?#\\]/.test(value) || value.includes('/../') || value.includes('/./') || value.includes('//')) {
    fail('invalid-article-path', context, `Expected a local article path without query or hash: ${String(value)}`);
  }
}
function sourceReference(value, context) {
  requireString(value, context);
  if (!string(value)) return null;
  if (/^https?:\/\//.test(value)) {
    fail('local-seo-record-required', context, 'Provide the saved original SEO record; a live URL alone cannot be independently verified by this local integration gate.');
    return null;
  }
  const filename = value.split('#')[0];
  const absolute = path.isAbsolute(filename) ? filename : path.resolve(root, filename);
  if (absolute.startsWith(directory + path.sep)) {
    fail('self-referential-seo-origin', context, 'A new planning file cannot establish original SEO demand by citing itself or another upgrade plan.');
    return null;
  } else if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
    fail('missing-seo-source-file', context, `Source report does not exist: ${filename}`);
    return null;
  }
  return absolute;
}
function readOriginalKeywords() {
  const filename = process.env.WISE_CONTENT_UPGRADE_KEYWORDS_TSV ?? '/Users/balala/Downloads/wiseinvest-keywords-L1L2L3-for-chatgpt.tsv';
  if (!fs.existsSync(filename)) throw new Error(`Original keyword TSV is missing: ${filename}. Set WISE_CONTENT_UPGRADE_KEYWORDS_TSV to the original source; no generated workbook is accepted as a substitute.`);
  const raw = fs.readFileSync(filename, 'utf8');
  const text = raw.replace(/^\uFEFF/, '');
  const records = [];
  let row = [], value = '', quoted = false;
  // TSV cells stay text, including empty notes. Support escaped quotes and
  // embedded delimiters without type guessing or loss of source row identity.
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') { value += '"'; index++; }
    else if (char === '"' && (quoted || value === '')) quoted = !quoted;
    else if (char === '\t' && !quoted) { row.push(value); value = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      row.push(value); records.push(row); row = []; value = '';
      if (char === '\r' && text[index + 1] === '\n') index++;
    } else value += char;
  }
  if (quoted) throw new Error('Original TSV has an unclosed quoted field.');
  if (row.length || value.length) { row.push(value); records.push(row); }
  if (JSON.stringify(records[0]) !== JSON.stringify(['level', 'term', 'category', 'note'])) throw new Error('Original TSV must retain the level, term, category, note columns.');
  const rows = records.slice(1).map((cells, index) => {
    if (cells.length !== 4) throw new Error(`Original TSV row ${index + 2} has ${cells.length} cells; expected 4.`);
    return { row: index + 2, level: cells[0], term: cells[1], category: cells[2], note: cells[3] };
  });
  return { filePath: filename, sha256: hash(raw), rows, rowCount: rows.length };
}
function newArticleEvidence(todo, todoId, originalKeywords) {
  if (!['new-article', 'split-existing'].includes(todo.kind)) return null;
  const context = `todo:${todoId}`;
  // Explicit handoff fields only. Do not manufacture demand from a title,
  // related article, complete-looking syllabus, or a competitor's existence.
  const origin = requireArray(todo.origin, `${context}.origin`);
  if (!origin.length) fail('original-seo-source-required', context, 'At least one traceable original SEO record is required.');
  const verifiedRows = [];
  for (const [index, item] of origin.entries()) {
    const originContext = `${context}.origin[${index}]`;
    if (!object(item)) { fail('invalid-seo-origin', originContext, 'Expected query, record and original source identifiers.'); continue; }
    requireString(item.query, `${originContext}.query`);
    sourceReference(item.record, `${originContext}.record`);
    if (item.tsvRow !== undefined) {
      const row = Number.isInteger(item.tsvRow) ? originalKeywords?.rows.find(row => row.row === item.tsvRow) : null;
      if (!row) { fail('original-keyword-row-missing', originContext, `Invalid original TSV row: ${item.tsvRow}`); continue; }
      if (item.query !== row.term) fail('original-keyword-term-mismatch', originContext, `Original TSV row ${row.row} is ${row.term}, not ${item.query}.`);
      if (item.originalNote !== row.note) fail('original-keyword-note-mismatch', originContext, 'Original note must be copied faithfully, including noise or evidence limitations.');
      if (item.source !== `${row.level} 原词`) fail('original-keyword-level-mismatch', originContext, `Expected ${row.level} 原词.`);
      verifiedRows.push({ ...row, sourceRef: `${originalKeywords.filePath}#row=${row.row}`, mirroredRecord: item.record });
    }
  }
  requireString(todo.exactReaderQuery, `${context}.exactReaderQuery`);
  if (!verifiedRows.some(row => row.term === todo.exactReaderQuery)) fail('new-article-query-not-in-original-tsv', context, 'The exact query must be traced to its actual original TSV row; inferred variants or a generated workbook alone do not qualify.');
  const demandEvidence = requireArray(todo.demandEvidence, `${context}.demandEvidence`);
  if (!demandEvidence.length) fail('demand-evidence-required', context, 'Provide recorded demand evidence; an unverified candidate belongs in candidateSuggestions.');
  for (const [index, evidence] of demandEvidence.entries()) {
    const evidenceContext = `${context}.demandEvidence[${index}]`;
    if (!object(evidence)) { fail('invalid-demand-evidence', evidenceContext, 'Expected type, query, record, observation and limitation.'); continue; }
    const recordPath = sourceReference(evidence.record, `${evidenceContext}.record`);
    for (const field of ['type', 'query', 'observation', 'limitation']) requireString(evidence[field], `${evidenceContext}.${field}`);
    const matchingOrigin = origin.find(item => object(item) && item.query === evidence.query && item.record === evidence.record);
    if (!matchingOrigin) fail('demand-origin-mismatch', evidenceContext, 'Demand evidence must point to the same query and record as an explicit origin.');
    if (evidence.type === 'google-suggestion' || evidence.type === 'gsc-observation') {
      const row = verifiedRows.find(row => row.term === evidence.query && row.mirroredRecord === evidence.record);
      const expectedNote = evidence.type === 'google-suggestion' ? /Google\s*联想/i : /GSC|Search Console|展示|曝光/i;
      if (!row || !expectedNote.test(row.note)) fail('demand-not-supported-by-original-note', evidenceContext, 'The original TSV note does not support the claimed source type.');
      if (row && evidence.observation !== row.note) fail('demand-observation-note-mismatch', evidenceContext, 'The recorded observation must preserve the original TSV note.');
    } else if (evidence.type === 'google-serp') {
      if (!recordPath || !/\.(md|json|txt)$/i.test(recordPath)) fail('unverifiable-serp-record', evidenceContext, 'SERP evidence requires a readable saved report.');
      else if (!fs.readFileSync(recordPath, 'utf8').replace(/\s+/g, '').includes(evidence.query.replace(/\s+/g, ''))) fail('query-absent-from-serp-report', evidenceContext, 'Exact query was not found in the cited saved search report.');
    } else fail('unverified-demand-type', evidenceContext, 'Unsupported demand type remains internal research until its original evidence is explicitly verified.');
  }
  requireString(todo.coverageGap, `${context}.coverageGap`);
  requireString(todo.whyStandalone, `${context}.whyStandalone`);
  if (todo.publicationEligible !== true) fail('new-article-not-eligible', context, 'Only explicitly eligible tasks belong in the scheduled To Do list.');
  return {
    originalSource: originalKeywords?.filePath ?? null,
    originalSourceSha256: originalKeywords?.sha256 ?? null,
    originalRows: verifiedRows,
    limitations: [
      'Original TSV terms and notes were checked directly; a Google suggestion note is a source attribution, not a measure of search volume.',
      'Saved SERP reports were checked for the cited query; this gate does not replay Google or establish demand size, ranking causality or conversion value.',
      'Coverage gaps and standalone rationale remain editorial judgments requiring human review and the missing publication evidence.',
    ],
  };
}

function main() {
  if (args.length && !checkOnly) throw new Error('Usage: node scripts/integrate-content-upgrade.mjs [--check]');
  const missing = inputNames.filter(name => !fs.existsSync(path.join(directory, name)));
  if (missing.length) throw new Error(`Missing input files: ${missing.join(', ')}. No output files were written.`);
  const rawInputs = Object.fromEntries(inputNames.map(name => [name, fs.readFileSync(path.join(directory, name), 'utf8')]));
  const parsed = {};
  for (const [name, source] of Object.entries(rawInputs)) {
    try { parsed[name] = JSON.parse(source); }
    catch (error) { throw new Error(`Invalid JSON in ${name}: ${error.message}. Existing outputs remain unchanged.`); }
  }
  const baseline = parsed['baseline.json'];
  const seo = parsed['seo-plan.json'];
  const taxonomy = parsed['taxonomy-plan.json'];
  const urls = parsed['url-plan.json'];
  const urlsV2 = parsed['url-v2-plan.json'];
  for (const [name, document] of Object.entries(parsed)) {
    if (!object(document)) fail('invalid-document', name, 'Expected an object at the document root.');
  }
  if (errors.length) return finishErrors();
  const needsOriginalKeywords = Array.isArray(seo.todos) && seo.todos.some(todo => ['new-article', 'split-existing'].includes(todo?.kind));
  const originalKeywords = needsOriginalKeywords ? readOriginalKeywords() : null;
  if (originalKeywords && seo.decisionAudit?.originalKeywordSource?.sha256 !== undefined && seo.decisionAudit.originalKeywordSource.sha256 !== originalKeywords.sha256) {
    fail('original-keyword-source-hash-mismatch', 'seo.decisionAudit.originalKeywordSource', 'The independently read TSV differs from the declared original source.');
  }
  for (const [name, document] of [['seo-plan.json', seo], ['taxonomy-plan.json', taxonomy], ['url-plan.json', urls]]) {
    for (const field of ['baselineFingerprint', 'baselineSourceFingerprint']) {
      if (document[field] !== undefined && document[field] !== baseline.sourceFingerprint) {
        fail('baseline-fingerprint-mismatch', `${name}.${field}`, 'Plan was prepared from a different baseline.');
      }
    }
  }

  const baseArticles = keyed(baseline.articles, 'articleId', 'baseline.articles');
  const seoArticles = keyed(seo.existingArticles, 'articleId', 'seo.existingArticles');
  const assignments = keyed(taxonomy.articleAssignments, 'articleId', 'taxonomy.articleAssignments');
  const urlArticles = keyed(urls.articles, 'articleId', 'url.articles');
  const migratedUrls = approvedUrlMigration(urlsV2, taxonomy.routeMigration, new Set(baseArticles.keys()), rawInputs['url-plan.json']);
  if (baseline.counts?.publishedArticles !== baseArticles.size) fail('baseline-count-mismatch', 'baseline', 'Published article count does not match unique article IDs.');
  for (const [label, index] of [['SEO', seoArticles], ['taxonomy', assignments], ['URL', urlArticles]]) {
    for (const id of baseArticles.keys()) if (!index.has(id)) fail('missing-article', label, `Missing baseline article: ${id}`);
    for (const id of index.keys()) if (!baseArticles.has(id)) fail('extra-article', label, `Article is absent from the baseline: ${id}`);
  }
  const domains = keyed(taxonomy.domains, 'id', 'taxonomy.domains');
  const topics = keyed(taxonomy.topics, 'id', 'taxonomy.topics');
  const reserved = new Set(['categories', 'series', 'tags', 'all', 'search', 'api', 'sitemap']);
  for (const [id, domain] of domains) {
    requireString(domain.title ?? domain.name, `domain:${id}.title`);
    validateSlug(domain.routeSegment, `domain:${id}.routeSegment`);
    if (reserved.has(domain.routeSegment)) fail('reserved-domain-route', `domain:${id}`, `Reserved route namespace: ${domain.routeSegment}`);
    if (topics.has(id)) fail('ambiguous-taxonomy-id', id, 'A domain and topic must not share the same ID.');
  }
  checkUnique([...domains].map(([id, domain]) => [id, domain.routeSegment]), 'domain route segments');
  for (const [id, topic] of topics) {
    requireString(topic.title ?? topic.name, `topic:${id}.title`);
    requireString(topic.parentId, `topic:${id}.parentId`);
    validateSlug(topic.slug, `topic:${id}.slug`);
  }
  checkUnique([...topics].map(([id, topic]) => [id, `${topic.parentId}/${topic.slug}`]), 'sibling topic slugs');
  const topicRoots = new Map();
  function domainForTopic(id, chain = []) {
    if (domains.has(id)) return id;
    if (topicRoots.has(id)) return topicRoots.get(id);
    if (chain.includes(id)) { fail('taxonomy-cycle', id, [...chain, id].join(' -> ')); return null; }
    const topic = topics.get(id);
    if (!topic) { fail('unknown-topic-parent', id, `Parent chain: ${chain.join(' -> ')}`); return null; }
    const domainId = domainForTopic(topic.parentId, [...chain, id]);
    topicRoots.set(id, domainId);
    if (topic.domainId !== undefined && topic.domainId !== domainId) fail('topic-domain-mismatch', id, `Declared ${topic.domainId}; parent chain resolves to ${domainId}.`);
    return domainId;
  }
  for (const id of topics.keys()) domainForTopic(id);
  for (const [id, topic] of topics) {
    references(strings(topic.entryArticleIds, `topic:${id}.entryArticleIds`, true), baseArticles, `topic:${id}.entryArticleIds`);
  }

  const products = keyed(baseline.products, 'slug', 'baseline.products');
  const series = keyed(baseline.series, 'id', 'baseline.series');
  // New definitions must be explicit. Unknown proposed references are not
  // accepted merely because another planning row happens to mention them.
  for (const [label, values, key, index] of [
    ['taxonomy.plannedProducts', taxonomy.plannedProducts ?? [], 'slug', products],
    ['taxonomy.plannedSeries', taxonomy.plannedSeries ?? [], 'id', series],
  ]) {
    const extras = keyed(values, key, label);
    for (const [id, entry] of extras) {
      if (index.has(id)) fail('planned-definition-collision', label, `Already exists in baseline: ${id}`);
      else index.set(id, entry);
    }
  }

  const articles = [];
  const decisions = [];
  const categoryPath = (routeSegment, slug) => `/articles/${routeSegment ?? 'UNRESOLVED'}/${slug}`;
  for (const [id, base] of baseArticles) {
    const intent = seoArticles.get(id);
    const assignment = assignments.get(id);
    const url = urlArticles.get(id);
    if (!intent || !assignment || !url) continue;
    if (intent.bodySha256 !== undefined && intent.bodySha256 !== base.bodySha256) fail('seo-body-hash-mismatch', id, 'SEO reviewed body differs from the baseline body.');
    if (assignment.sourceEvidence?.bodySha256 !== undefined && assignment.sourceEvidence.bodySha256 !== base.bodySha256) fail('taxonomy-body-hash-mismatch', id, 'Taxonomy reviewed body differs from the baseline body.');
    if (assignment.sourceEvidence?.filePath !== undefined && assignment.sourceEvidence.filePath !== base.filePath) fail('taxonomy-file-path-mismatch', id, 'Taxonomy evidence points to a different source file.');
    requireString(intent.primaryIntent, `SEO:${id}.primaryIntent`);
    strings(intent.secondaryIntents, `SEO:${id}.secondaryIntents`);
    requireString(intent.readerStage, `SEO:${id}.readerStage`);
    if (!['keep', 'expand', 'split', 'link'].includes(intent.contentAction)) fail('invalid-content-action', id, `Unknown contentAction: ${intent.contentAction}`);
    const relatedArticleIds = strings(intent.relatedArticleIds, `SEO:${id}.relatedArticleIds`);
    references(relatedArticleIds, baseArticles, `SEO:${id}.relatedArticleIds`);
    const evidenceRefs = requireArray(intent.evidenceRefs, `SEO:${id}.evidenceRefs`);
    if (typeof intent.searchVerified !== 'boolean') fail('invalid-search-status', id, 'searchVerified must be a boolean.');
    if (intent.searchVerified === true && !evidenceRefs.length) fail('search-evidence-missing', id, 'Verified searches require evidence references.');
    references([assignment.domainId], domains, `assignment:${id}.domainId`);
    if (assignment.topicId !== null && assignment.topicId !== undefined) {
      references([assignment.topicId], topics, `assignment:${id}.topicId`);
      if (domainForTopic(assignment.topicId) !== assignment.domainId) fail('article-topic-domain-mismatch', id, 'Primary topic does not belong to the primary domain.');
    }
    const secondaryTopicIds = strings(assignment.secondaryTopicIds, `assignment:${id}.secondaryTopicIds`);
    references(secondaryTopicIds, topics, `assignment:${id}.secondaryTopicIds`);
    const productSlugs = strings(assignment.productSlugs, `assignment:${id}.productSlugs`);
    const seriesIds = strings(assignment.seriesIds, `assignment:${id}.seriesIds`);
    references(productSlugs, products, `assignment:${id}.productSlugs`);
    references(seriesIds, series, `assignment:${id}.seriesIds`);
    const sharedProductHubSlugs = strings(assignment.preservedRelationships?.sharedProductHubSlugs, `assignment:${id}.preservedRelationships.sharedProductHubSlugs`, true);
    const seriesResourceIds = strings(assignment.preservedRelationships?.seriesResourceIds, `assignment:${id}.preservedRelationships.seriesResourceIds`, true);
    references(sharedProductHubSlugs, products, `assignment:${id}.sharedProductHubSlugs`);
    references(seriesResourceIds, series, `assignment:${id}.seriesResourceIds`);
    if (url.currentPath !== base.currentPath || url.currentSlug !== base.currentSlug) fail('stale-current-url', id, 'Current URL or slug differs from the saved baseline.');
    if (url.storageKey !== undefined && url.storageKey !== base.storageKey) fail('storage-key-mismatch', id, 'URL plan must preserve the original bookmark and reading storage key.');
    validateSlug(url.currentSlug, `URL:${id}.currentSlug`);
    validateSlug(url.proposedSlug, `URL:${id}.proposedSlug`);
    if (typeof url.requiresContentDecision !== 'boolean') fail('invalid-content-decision-status', id, 'requiresContentDecision must be a boolean.');
    const displayRouteSegment = domains.get(assignment.domainId)?.routeSegment;
    // Keep v1 provenance while consuming only the explicitly approved v2 rows.
    const initialRouteSegment = assignment.initialRouteCategory;
    validateSlug(initialRouteSegment, `assignment:${id}.initialRouteCategory`);
    const routeDomainId = initialRouteSegment;
    if (url.domainId != null && url.domainId !== routeDomainId) fail('url-taxonomy-domain-conflict', id, 'URL plan differs from the frozen first-publication domain.');
    if (url.mainCategoryId != null && url.mainCategoryId !== routeDomainId) fail('url-taxonomy-domain-conflict', id, 'URL mainCategoryId differs from the frozen first-publication domain.');
    if (url.routeSegment != null && url.routeSegment !== initialRouteSegment) fail('url-taxonomy-route-segment-conflict', id, 'URL-v1 routeSegment differs from the retained initial segment.');
    const keepCurrentSlug = url.requiresContentDecision === true;
    const v1EffectiveSlug = keepCurrentSlug ? base.currentSlug : url.proposedSlug;
    const v1EffectivePath = categoryPath(initialRouteSegment, v1EffectiveSlug);
    const v1ProposedPath = categoryPath(initialRouteSegment, url.proposedSlug);
    if (url.proposedPath != null && url.proposedPath !== v1ProposedPath) fail('proposed-path-mismatch', id, 'URL-v1 proposedPath differs from its original domain and slug.');
    const migration = migratedUrls.get(id);
    if (migration.before !== v1EffectivePath || migration.beforeSlug !== v1EffectiveSlug) fail('v2-before-mismatch', id, 'URL-v2 must begin at the effective URL-v1 address.');
    if (migration.storageKey !== base.storageKey || migration.identity?.articleId !== id) fail('v2-identity-mismatch', id, 'Migration must preserve the article and storage identities.');
    const routeSegment = migration.domainId;
    validateSlug(routeSegment, `URL-v2:${id}.domainId`);
    if (reserved.has(routeSegment)) fail('v2-reserved-route', id, 'Article domain uses a reserved directory namespace.');
    validateSlug(migration.afterSlug, `URL-v2:${id}.afterSlug`);
    const effectiveSlug = migration.afterSlug;
    const effectivePath = categoryPath(routeSegment, effectiveSlug);
    const proposedPath = effectivePath;
    if (migration.after !== effectivePath) fail('v2-after-mismatch', id, 'URL-v2 after path differs from its approved domain and slug.');
    if (assignment.routeCategory !== routeSegment || assignment.routeMigrationId !== taxonomy.routeMigration.id) fail('v2-freeze-mismatch', id, 'Taxonomy frozen route must reference the approved v2 migration, not mutable display membership.');
    const historicalPaths = sorted([base.currentPath, v1EffectivePath, ...strings(base.historicalPaths, `baseline:${id}.historicalPaths`), ...strings(url.historicalPaths, `URL:${id}.historicalPaths`), ...strings(migration.historicalPaths, `URL-v2:${id}.historicalPaths`)]);
    for (const old of historicalPaths) validateLocalPath(old, `URL:${id}.historicalPaths`);
    if (keepCurrentSlug) decisions.push({ type: 'content-scope', articleId: id, source: 'url-v1', proposedSlug: url.proposedSlug, effectiveSlug,
      requiredContentScope: url.requiredContentScope ?? null, reason: url.changeReason ?? null, status: 'todo', affectsApprovedUrl: false });
    articles.push({
      articleId: id, title: base.title, filePath: base.filePath, bodySha256: base.bodySha256,
      primaryIntent: intent.primaryIntent, secondaryIntents: intent.secondaryIntents, readerStage: intent.readerStage,
      contentAction: intent.contentAction, scopeNotes: intent.scopeNotes ?? null, relatedArticleIds,
      evidenceRefs, searchVerified: intent.searchVerified,
      searchCoverage: intent.searchCoverage ?? null, verifiedQueries: intent.verifiedQueries ?? [],
      keywordVariants: intent.keywordVariants ?? [], bodySections: intent.bodySections ?? [],
      relatedTodoIds: intent.relatedTodoIds ?? [],
      domainId: assignment.domainId, displayRouteSegment, initialRouteSegment, routeSegment, routeMigrationId: taxonomy.routeMigration.id, topicId: assignment.topicId ?? null, secondaryTopicIds, productSlugs, seriesIds,
      preservedRelationships: { sharedProductHubSlugs, seriesResourceIds },
      classificationReason: assignment.reason ?? null,
      currentCategoryId: base.currentCategoryId, currentSlug: base.currentSlug, currentPath: base.currentPath,
      proposedSlug: effectiveSlug, proposedPath, effectiveSlug, effectivePath,
      legacyV1: { proposedSlug: url.proposedSlug, proposedPath: v1ProposedPath, effectiveSlug: v1EffectiveSlug, effectivePath: v1EffectivePath, requiresContentDecision: keepCurrentSlug },
      requiresContentDecision: keepCurrentSlug, requiredContentScope: url.requiredContentScope ?? null,
      urlAwaitingContentDecision: false, urlChangeReason: migration.why, approvedUrlContentScope: migration.contentScope, storageKey: base.storageKey,
      historicalPaths, redirectSourcePaths: historicalPaths.filter(old => old !== effectivePath),
      sourceRows: { seo: id, taxonomy: id, urlV1: id, urlV2: id },
    });
  }
  articles.sort((a, b) => a.articleId.localeCompare(b.articleId, 'en'));
  for (const [id, domain] of domains) {
    const actual = articles.filter(article => article.domainId === id).length;
    if (domain.primaryArticleCount !== undefined && domain.primaryArticleCount !== actual) fail('domain-count-mismatch', id, `Declared ${domain.primaryArticleCount}, actual ${actual}.`);
  }
  for (const [id, topic] of topics) {
    const primary = articles.filter(article => article.topicId === id).length;
    const related = articles.filter(article => article.secondaryTopicIds.includes(id)).length;
    if (topic.primaryArticleCount !== undefined && topic.primaryArticleCount !== primary) fail('topic-count-mismatch', id, `Declared ${topic.primaryArticleCount}, actual ${primary}.`);
    if (topic.relatedArticleCount !== undefined && topic.relatedArticleCount !== related) fail('topic-related-count-mismatch', id, `Declared ${topic.relatedArticleCount}, actual ${related}.`);
    if (topic.standalonePage === true && primary === 0) fail('empty-standalone-topic', id, 'An empty topic cannot create a public standalone page.');
  }
  checkUnique(articles.map(article => [article.articleId, article.effectivePath]), 'effective article paths');
  checkUnique(articles.map(article => [article.articleId, article.proposedPath]), 'proposed article paths');
  const pathOwners = new Map();
  for (const article of articles) {
    for (const url of [article.currentPath, ...article.historicalPaths, article.effectivePath]) {
      if (pathOwners.has(url) && pathOwners.get(url) !== article.articleId) fail('historical-path-ownership-conflict', url, `Claimed by ${pathOwners.get(url)} and ${article.articleId}.`);
      pathOwners.set(url, article.articleId);
    }
  }

  const todoIndex = keyed(seo.todos, 'todoId', 'seo.todos');
  // The internal research pool is never copied to plan.todos, publication
  // counts, article assignments, or public placement. Only legacy trace links
  // may refer to it, so historical plans do not become new commitments.
  const candidates = requireArray(seo.candidateSuggestions ?? [], 'seo.candidateSuggestions');
  const candidateIds = new Set();
  const legacyCandidateReferences = new Map();
  for (const [index, candidate] of candidates.entries()) {
    const pointer = `seo.candidateSuggestions[${index}]`;
    if (!object(candidate)) { warn('opaque-internal-candidate', pointer, 'Internal candidate has no inspectable mapping; it remains excluded.'); continue; }
    const ids = sorted([candidate.candidateId, candidate.todoId].filter(string));
    for (const id of ids) {
      if (candidateIds.has(id)) fail('duplicate-candidate-id', pointer, `Repeated internal candidate ID: ${id}`);
      candidateIds.add(id);
      if (todoIndex.has(id)) fail('candidate-in-public-todos', id, 'The same item cannot appear in candidateSuggestions and scheduled todos.');
    }
    for (const sourceKey of sorted(['legacyPlanningKeys', 'legacyPlannedChapterKeys'].flatMap(field => strings(candidate[field], `${pointer}.${field}`, true)))) {
      const references = legacyCandidateReferences.get(sourceKey) ?? [];
      references.push({ candidateIds: ids, sourceRef: pointer });
      legacyCandidateReferences.set(sourceKey, references);
    }
  }
  for (const article of articles) {
    const previousIds = strings(article.relatedTodoIds, `SEO:${article.articleId}.relatedTodoIds`);
    article.relatedCandidateIds = previousIds.filter(id => candidateIds.has(id) && !todoIndex.has(id));
    article.relatedTodoIds = previousIds.filter(id => !candidateIds.has(id));
    if (article.relatedCandidateIds.length) warn('candidate-reference-separated', article.articleId, 'Former To Do references moved to relatedCandidateIds and are excluded from scheduled work.');
    references(article.relatedTodoIds, todoIndex, `SEO:${article.articleId}.relatedTodoIds`);
  }
  const legacyChapters = keyed(baseline.plannedChapters, 'sourceKey', 'baseline.plannedChapters');
  for (const sourceKey of legacyCandidateReferences.keys()) references([sourceKey], legacyChapters, 'candidate historical planning keys');
  const explicitLegacyMappings = new Map();
  const todoAssignments = keyed(taxonomy.todoAssignments ?? [], 'todoId', 'taxonomy.todoAssignments');
  for (const id of todoAssignments.keys()) {
    if (candidateIds.has(id) && !todoIndex.has(id)) warn('candidate-placement-excluded', id, 'Old placement belongs to the internal candidate pool and will not be emitted as a To Do.');
    else references([id], todoIndex, 'taxonomy.todoAssignments');
  }
  const todos = [];
  for (const [todoId, todo] of todoIndex) {
    validateSlug(todoId, `todo:${todoId}.todoId`);
    if (baseArticles.has(todoId)) fail('todo-article-id-collision', todoId, 'To Do IDs must be distinct from published article IDs.');
    for (const field of ['articleId', 'body', 'content', 'url', 'href', 'path', 'currentPath', 'canonicalPath', 'canonicalUrl', 'publishedUrl', 'publishedPath', 'publishedAt', 'date', 'cover']) {
      if (Object.hasOwn(todo, field)) fail('published-field-on-todo', `todo:${todoId}.${field}`, 'To Do items cannot pretend to be published articles; use relatedArticleIds for existing content.');
    }
    if (todo.status !== 'todo') fail('invalid-todo-status', todoId, 'New planning items must explicitly use status: todo.');
    if (!['new-article', 'expand-existing', 'split-existing', 'link-existing'].includes(todo.kind)) fail('invalid-todo-kind', todoId, `Unknown kind: ${todo.kind}`);
    const originalSourceAudit = newArticleEvidence(todo, todoId, originalKeywords);
    requireString(todo.title, `todo:${todoId}.title`);
    requireString(todo.readerQuestion, `todo:${todoId}.readerQuestion`);
    if (!string(todo.priority) && !Number.isFinite(todo.priority)) fail('missing-todo-priority', todoId, 'Priority must be a non-empty label or a number.');
    const acceptance = todo.acceptanceCriteria;
    if (!string(acceptance) && !(Array.isArray(acceptance) && acceptance.length && acceptance.every(string))) fail('missing-acceptance-criteria', todoId, 'Provide concrete acceptance criteria.');
    const relatedArticleIds = strings(todo.relatedArticleIds, `todo:${todoId}.relatedArticleIds`);
    references(relatedArticleIds, baseArticles, `todo:${todoId}.relatedArticleIds`);
    if (todo.targetArticleId !== undefined) {
      requireString(todo.targetArticleId, `todo:${todoId}.targetArticleId`);
      references([todo.targetArticleId], baseArticles, `todo:${todoId}.targetArticleId`);
      if (!relatedArticleIds.includes(todo.targetArticleId)) fail('todo-target-not-related', todoId, 'targetArticleId is an existing edit target and must also appear in relatedArticleIds.');
    }
    if (todo.kind !== 'new-article' && !relatedArticleIds.length) fail('existing-content-target-missing', todoId, 'An expand, split or link task must reference existing articles.');
    const productSlugs = strings(todo.productSlugs, `todo:${todoId}.productSlugs`);
    const seriesIds = strings(todo.seriesIds, `todo:${todoId}.seriesIds`);
    references(productSlugs, products, `todo:${todoId}.productSlugs`);
    references(seriesIds, series, `todo:${todoId}.seriesIds`);
    requireArray(todo.missingEvidence, `todo:${todoId}.missingEvidence`);
    requireArray(todo.evidenceRefs, `todo:${todoId}.evidenceRefs`);
    strings(todo.keywordVariants, `todo:${todoId}.keywordVariants`, true);
    const assignment = todoAssignments.get(todoId);
    const domainId = assignment?.domainId ?? todo.domainId ?? (domains.has(todo.suggestedDomain) ? todo.suggestedDomain : null);
    const topicId = assignment?.topicId ?? todo.topicId ?? (topics.has(todo.suggestedTopic) ? todo.suggestedTopic : null);
    if (domainId !== null) references([domainId], domains, `todo:${todoId}.domainId`);
    if (topicId !== null) {
      references([topicId], topics, `todo:${todoId}.topicId`);
      if (domainId !== null && domainForTopic(topicId) !== domainId) fail('todo-topic-domain-mismatch', todoId, 'To Do topic and domain disagree.');
    }
    if (!domainId) warn('todo-taxonomy-mapping-pending', todoId, 'Suggested domain has not been explicitly mapped to a valid domain ID.');
    const legacyFields = ['legacyPlanningKeys', 'legacyPlannedChapterKeys'];
    const legacyKeys = sorted(legacyFields.flatMap(field => strings(todo[field], `todo:${todoId}.${field}`, true)));
    references(legacyKeys, legacyChapters, `todo:${todoId}.legacyPlanningKeys`);
    for (const sourceKey of legacyKeys) {
      const mapping = explicitLegacyMappings.get(sourceKey) ?? { todoIds: [], articleIds: [], evidence: [] };
      mapping.todoIds.push(todoId);
      mapping.evidence.push(...legacyFields.filter(field => todo[field]?.includes(sourceKey)).map(field => `seo.todos:${todoId}.${field}`));
      explicitLegacyMappings.set(sourceKey, mapping);
    }
    todos.push({ ...todo, domainId, topicId, relatedArticleIds, productSlugs, seriesIds,
      legacyPlanningKeys: legacyKeys, originalSourceAudit, planningOnly: true, placementStatus: domainId ? 'mapped' : 'todo', sourceRow: `seo.todos:${todoId}` });
  }
  todos.sort((a, b) => a.todoId.localeCompare(b.todoId, 'en'));
  const legacyMappings = keyed(taxonomy.plannedChapterMappings ?? [], 'sourceKey', 'taxonomy.plannedChapterMappings');
  for (const [sourceKey, mapping] of legacyMappings) {
    references([sourceKey], legacyChapters, 'taxonomy.plannedChapterMappings');
    const previousTodoIds = strings(mapping.todoIds ?? (mapping.todoId ? [mapping.todoId] : []), `legacy:${sourceKey}.todoIds`);
    const historicalCandidateIds = previousTodoIds.filter(id => candidateIds.has(id) && !todoIndex.has(id));
    const todoIds = previousTodoIds.filter(id => !candidateIds.has(id));
    const articleIds = strings(mapping.articleIds ?? (mapping.articleId ? [mapping.articleId] : []), `legacy:${sourceKey}.articleIds`);
    references(todoIds, todoIndex, `legacy:${sourceKey}.todoIds`);
    references(articleIds, baseArticles, `legacy:${sourceKey}.articleIds`);
    if (historicalCandidateIds.length) {
      const existing = legacyCandidateReferences.get(sourceKey) ?? [];
      existing.push({ candidateIds: historicalCandidateIds, sourceRef: `taxonomy.plannedChapterMappings:${sourceKey}` });
      legacyCandidateReferences.set(sourceKey, existing);
    }
    if (!todoIds.length && !articleIds.length) {
      if (!historicalCandidateIds.length) warn('legacy-mapping-unverified', sourceKey, 'No scheduled To Do or existing article mapping; historical record stays unverified.');
      continue;
    }
    const prior = explicitLegacyMappings.get(sourceKey) ?? { todoIds: [], articleIds: [], evidence: [] };
    prior.todoIds.push(...todoIds); prior.articleIds.push(...articleIds); prior.evidence.push(`taxonomy.plannedChapterMappings:${sourceKey}`);
    explicitLegacyMappings.set(sourceKey, prior);
  }
  const plannedChapterMappings = [...legacyChapters].map(([sourceKey, chapter]) => {
    const mapping = explicitLegacyMappings.get(sourceKey);
    const candidateReferences = legacyCandidateReferences.get(sourceKey) ?? [];
    if (!mapping) warn('legacy-planned-chapter-not-scheduled', sourceKey, candidateReferences.length
      ? 'Historical chapter is retained only as an internal candidate; it is not scheduled content.'
      : 'Historical chapter remains unverified; no new To Do was reconstructed.');
    return { sourceKey, seriesId: chapter.seriesId, stageId: chapter.stageId, title: chapter.title,
      status: mapping ? 'mapped' : candidateReferences.length ? 'historical-candidate' : 'unverified',
      todoIds: sorted(mapping?.todoIds ?? []), articleIds: sorted(mapping?.articleIds ?? []), evidence: mapping?.evidence ?? [],
      internalCandidateReferences: candidateReferences };
  });
  const keywordAssignments = requireArray(seo.keywordAssignments ?? [], 'seo.keywordAssignments');
  const keywordOrdinals = new Set();
  for (const [index, keyword] of keywordAssignments.entries()) {
    const context = `seo.keywordAssignments[${index}]`;
    if (!object(keyword)) { fail('invalid-keyword-assignment', context, 'Expected an object.'); continue; }
    requireString(keyword.term, `${context}.term`);
    if (!Number.isInteger(keyword.ordinal) || keyword.ordinal < 1 || keywordOrdinals.has(keyword.ordinal)) fail('invalid-keyword-ordinal', context, 'Each keyword row needs a unique positive ordinal.');
    keywordOrdinals.add(keyword.ordinal);
    if (!['reserve', 'mapped', 'todo'].includes(keyword.disposition)) fail('invalid-keyword-disposition', context, 'Use reserve, mapped or todo.');
    if (keyword.disposition === 'mapped' && !string(keyword.articleId)) fail('keyword-article-missing', context, 'Mapped keywords require an existing articleId.');
    if (keyword.disposition === 'todo' && !string(keyword.todoId)) fail('keyword-todo-missing', context, 'To Do keywords require a real todoId.');
    if (keyword.articleId !== undefined) references([keyword.articleId], baseArticles, `${context}.articleId`);
    if (keyword.todoId !== undefined) references([keyword.todoId], todoIndex, `${context}.todoId`);
  }
  if (errors.length) return finishErrors();

  const inputHashes = Object.fromEntries(inputNames.map(name => [name, hash(rawInputs[name])]));
  function assertInputsUnchanged() {
    const changed = inputNames.filter(name => !fs.existsSync(path.join(directory, name)) || fs.readFileSync(path.join(directory, name), 'utf8') !== rawInputs[name]);
    if (originalKeywords && (!fs.existsSync(originalKeywords.filePath) || hash(fs.readFileSync(originalKeywords.filePath)) !== originalKeywords.sha256)) changed.push(originalKeywords.filePath);
    if (changed.length) throw new Error(`Inputs changed while integrating: ${changed.join(', ')}. Stop and obtain a stable source snapshot; previous successful outputs are preserved.`);
  }
  const counts = {
    publishedArticles: articles.length, domains: domains.size, topics: topics.size, todos: todos.length, keywordAssignments: keywordAssignments.length,
    primaryDomains: [...domains.values()].filter(domain => domain.navigationGroup === 'primary').length,
    auxiliaryDomains: [...domains.values()].filter(domain => domain.navigationGroup !== 'primary').length,
    newArticleTodos: todos.filter(todo => todo.kind === 'new-article').length,
    splitExistingTodos: todos.filter(todo => todo.kind === 'split-existing').length,
    pendingContentDecisions: decisions.length,
    legacyPlannedChapters: plannedChapterMappings.length,
    unmappedLegacyPlannedChapters: plannedChapterMappings.filter(item => item.status !== 'mapped').length,
    todosWithoutDomain: todos.filter(todo => !todo.domainId).length,
  };
  const plan = {
    schemaVersion: 1, status: 'integration-draft', planningOnly: true, runtimeUse: false,
    baselineDate: baseline.capturedOn, baselineFingerprint: baseline.sourceFingerprint, inputHashes,
    originalKeywordSource: originalKeywords ? { filePath: originalKeywords.filePath, sha256: originalKeywords.sha256, rowCount: originalKeywords.rowCount } : null,
    notes: [
      'Generated for master coordination only; it is not a deployed taxonomy, route registry or publication feed.',
      'URL-v2 is an explicitly approved one-time migration. Its article rows, not mutable display domains, control the newly frozen canonical paths; v1 provenance remains in legacyV1.',
      'V1 content-scope review records retain their pending status and do not hold back approved v2 addresses. This script never marks the 24 expansion or 3 link tasks complete.',
      'Unknown suggested To Do placement and unmapped existing planned chapters stay pending; titles are never used to guess identity.',
      'Search verification values are source-plan declarations. Structural validation does not prove keyword demand or ranking improvements.',
      'New and split article To Dos require traceable original SEO origin, an exact reader query, demand evidence, a coverage gap and a standalone rationale. Internal candidateSuggestions are not scheduled or counted.',
    ],
    counts, domains: [...domains.values()], topics: [...topics.values()],
    sourceContracts: {
      taxonomyModel: taxonomy.model ?? null, taxonomyRoutes: taxonomy.routeContract ?? null,
      taxonomyBoundaryDecisions: taxonomy.boundaryDecisions ?? [], publicationPolicy: taxonomy.publicationPolicy ?? null,
      urlCanonicalPattern: urlsV2.canonicalPattern, urlMigration: taxonomy.routeMigration,
      urlV1CanonicalPattern: urls.canonicalPattern ?? null, urlV1Contract: urls.contract ?? null,
      seoEvidenceConventions: seo.evidenceConventions ?? null,
    },
    plannedProducts: taxonomy.plannedProducts ?? [], plannedSeries: taxonomy.plannedSeries ?? [],
    articles, todos, keywordAssignments, contentDecisions: decisions, plannedChapterMappings, warnings,
  };
  const planText = JSON.stringify(plan, null, 2) + '\n';
  const check = {
    schemaVersion: 1, status: 'passed', planningOnly: true, inputHashes, contentPlanSha256: hash(planText), counts,
    checks: {
      exactBaselineArticleJoin: true, uniqueArticleIds: true, validTaxonomyParentChains: true,
      validProductAndSeriesReferences: true, uniqueEffectiveArticlePaths: true, uniqueProposedArticlePaths: true,
      compatibleHistoricalPathOwnership: true, v1ContentScopeReviewRetained: true, approvedV2PlanControlsCanonical: true,
      todoPublicationIsolation: true, originalSeoDemandRequiredForNewArticles: true, originalTsvRowsIndependentlyVerified: true,
      candidateResearchPoolExcluded: true, originalPlansUnmodified: true,
    },
    unresolvedEditorialWork: warnings.length > 0 || decisions.length > 0,
    errors: [], warnings,
  };
  const contents = [planText, JSON.stringify(check, null, 2) + '\n'];
  assertInputsUnchanged();
  if (checkOnly) {
    const stale = outputNames.filter((name, index) => !fs.existsSync(path.join(directory, name)) || fs.readFileSync(path.join(directory, name), 'utf8') !== contents[index]);
    if (stale.length) throw new Error(`Saved integration outputs are missing or stale: ${stale.join(', ')}. --check wrote no files.`);
    assertInputsUnchanged();
  } else {
    // Validate everything before either result is written. Retain prior results
    // in memory so a filesystem write error can restore a successful pair.
    const previous = outputNames.map(name => fs.existsSync(path.join(directory, name)) ? fs.readFileSync(path.join(directory, name)) : null);
    try {
      for (const [index, name] of outputNames.entries()) fs.writeFileSync(path.join(directory, name), contents[index]);
      assertInputsUnchanged();
    } catch (error) {
      for (const [index, name] of outputNames.entries()) {
        const filename = path.join(directory, name);
        if (previous[index] !== null) fs.writeFileSync(filename, previous[index]);
        else if (fs.existsSync(filename)) fs.unlinkSync(filename);
      }
      throw error;
    }
  }
  console.log(JSON.stringify({ mode: checkOnly ? 'check' : 'integrate', status: 'passed', counts, warnings }, null, 2));
}
function finishErrors() {
  console.error(JSON.stringify({ status: 'failed', outputsWritten: false, errors, warnings }, null, 2));
  process.exitCode = 1;
}
try { main(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
