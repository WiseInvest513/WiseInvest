import crypto from 'node:crypto';

/** Consume an explicit approval snapshot; never derive new URLs from live taxonomy. */
export function approvedUrlMigration(plan, approval, articleIds, v1Source) {
  const hash = value => crypto.createHash('sha256').update(value).digest('hex');
  if (plan?.schemaVersion !== 2 || !['approved', 'approved-for-implementation', 'implemented-locally'].includes(plan.status)) {
    throw new Error('URL-v2 plan has not reached an approved migration state.');
  }
  if (approval?.status !== 'approved' || approval.planPath !== 'docs/content-upgrade/url-v2-plan.json' || !approval.id) {
    throw new Error('Taxonomy must name the explicit approved URL-v2 migration.');
  }
  if (!Array.isArray(plan.articles) || hash(JSON.stringify(plan.articles)) !== approval.approvedArticleRowsSha256) {
    throw new Error('URL-v2 article rows differ from the approved snapshot; obtain a new explicit approval before migrating.');
  }
  if (plan.sourceFiles?.v1?.sha256 !== hash(v1Source)) {
    throw new Error('The preserved URL-v1 source differs from the migration baseline.');
  }
  const rows = new Map(plan.articles.map(row => [row.articleId, row]));
  if (rows.size !== plan.articles.length || rows.size !== articleIds.size || [...articleIds].some(id => !rows.has(id))) {
    throw new Error('URL-v2 must cover every baseline article exactly once.');
  }
  return rows;
}
