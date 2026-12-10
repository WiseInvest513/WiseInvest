import data from "./article-taxonomy-data.json";

/** Directory membership is independent of the frozen canonical route category. */
export type ArticleDomain = (typeof data.domains)[number];
export type ArticleTopic = (typeof data.topics)[number];
export type ArticleAssignment = (typeof data.articleAssignments)[number];
export type TaxonomyNode = ArticleDomain | ArticleTopic;
export const articleDomains = data.domains;
export const articleTopics = data.topics;
export const primaryArticleDomains = articleDomains.filter(domain => domain.navigationGroup === "primary");
export const auxiliaryArticleDomains = articleDomains.filter(domain => domain.navigationGroup !== "primary");
const nodeAliases: Readonly<Record<string, string>> = data.nodeAliases;
const resolveNodeId = (id: string) => nodeAliases[id] ?? id;
const domains = new Map(articleDomains.map(item => [item.id, item]));
const topics = new Map(articleTopics.map(item => [item.id, item]));
const assignments = new Map(data.articleAssignments.map(item => [item.articleId, item]));
export const taxonomyFilterIds = [...domains.keys(), ...topics.keys(), ...Object.keys(nodeAliases)];

export function getTaxonomyNode(id?: string): TaxonomyNode | undefined {
  return id ? domains.get(resolveNodeId(id)) ?? topics.get(resolveNodeId(id)) : undefined;
}
export function getArticleTaxonomy(articleId: string) {
  const assignment = assignments.get(articleId);
  if (!assignment) return undefined;
  return { ...assignment, domain: domains.get(assignment.domainId)!, topic: topics.get(assignment.topicId)! };
}
export function getArticleTaxonomyFields(articleId: string) {
  const a = assignments.get(articleId);
  return a ? { domainId: a.domainId, topicId: a.topicId, secondaryTopicIds: a.secondaryTopicIds } : {};
}
export function getCategoryHref(nodeId: string) {
  return getTaxonomyNode(nodeId)?.entryPath ?? "/articles/categories";
}
export function getDomainForNode(nodeId: string) {
  nodeId = resolveNodeId(nodeId);
  return domains.get(nodeId) ?? domains.get(topics.get(nodeId)?.domainId ?? "");
}
export function getDomainTopics(domainId: string) {
  return articleTopics.filter(topic => topic.domainId === domainId && topic.navigationVisible && topic.standalonePage);
}
export function getCategoryBySegments(segments: readonly string[]) {
  const pathname = `/articles/categories/${segments.join("/")}`;
  // /categories/offers is a URL-owned permanent alias, not a second category page.
  const node = [...articleDomains, ...articleTopics.filter(topic => topic.standalonePage)].find(node => node.entryPath === pathname);
  return node ?? getTaxonomyNode(data.categoryAliases.find(alias => alias.path === pathname)?.destinationNodeId);
}
/** Resolve only public category routes and their configured permanent redirects. */
export function getCategoryByPath(pathname: string): TaxonomyNode | undefined {
  const segments = pathname.match(/^\/articles\/categories\/([^/]+(?:\/[^/]+)*)$/)?.[1];
  if (segments) return getCategoryBySegments(segments.split("/"));
  const legacyId = pathname.match(/^\/articles\/([^/]+)$/)?.[1];
  if (!legacyId) return;
  const entry = getLegacyCategoryEntry(legacyId);
  if (!entry || entry.behavior === "compatibility-bridge") return;
  return getTaxonomyNode(entry.destinationNodeId);
}
export function articleBelongsToNode(articleId: string, nodeId: string) {
  nodeId = resolveNodeId(nodeId);
  const a = assignments.get(articleId);
  return Boolean(a && (a.domainId === nodeId || a.topicId === nodeId));
}
export function getCategoryArticles<T extends { id: string }>(articles: readonly T[], nodeId: string): T[] {
  return articles.filter(article => articleBelongsToNode(article.id, nodeId));
}
export function getCategoryRelatedArticles<T extends { id: string }>(articles: readonly T[], nodeId: string): T[] {
  nodeId = resolveNodeId(nodeId);
  const legacyIds = new Set([
    ...data.legacyCategoryEntries.filter(entry => entry.destinationNodeId === nodeId).flatMap(entry => entry.preserveRelatedArticleIds),
    ...data.historicalCategoryMemberships.filter(entry => entry.destinationNodeId === nodeId).flatMap(entry => entry.articleIds),
  ]);
  return articles.filter(article => {
    const a = assignments.get(article.id);
    return a && !articleBelongsToNode(article.id, nodeId) && (legacyIds.has(article.id) || a.secondaryTopicIds.some(id => id === nodeId || topics.get(id)?.domainId === nodeId));
  });
}
export function getLegacyDomainArticleIds(domainId: string) {
  return data.historicalCategoryMemberships.find(entry => entry.path === `/articles/categories/${domainId}`)?.articleIds;
}
export function getTaxonomyCounts(articles: readonly { id: string }[]) {
  const counts: Record<string, number> = {};
  for (const article of articles) {
    const a = assignments.get(article.id);
    if (!a) continue;
    counts[a.domainId] = (counts[a.domainId] ?? 0) + 1;
    counts[a.topicId] = (counts[a.topicId] ?? 0) + 1;
  }
  return counts;
}
export function getArticleBreadcrumb(articleId: string) {
  const a = getArticleTaxonomy(articleId);
  if (!a) return [{ title: "文章中心", href: "/articles" }];
  const nodes: TaxonomyNode[] = [a.domain];
  if (a.topic.standalonePage) nodes.push(a.topic);
  return [{ title: "文章中心", href: "/articles" }, ...nodes.map(node => ({ title: node.title, href: node.entryPath }))];
}
export function getLegacyCategoryEntry(id: string) {
  return data.legacyCategoryEntries.find(entry => entry.legacyPath === `/articles/${id}`);
}
