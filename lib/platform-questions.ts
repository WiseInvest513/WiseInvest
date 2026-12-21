import { getArticleRoute } from "./article-routes";
import { containsName, matchPlatformNames, normalizeProductTerm, platformNames } from "./platform-identities";
import { getFeaturedCollection } from "./platform-navigation";
import { platformProfiles } from "./platform-profiles";
import { getPlatformHref, getPlatformSearchText, platformCategories, platforms } from "./platforms";

export const questionsPath = "/platforms/questions";

export function questionsHref(q: string, topic?: string) {
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (topic) search.set("topic", topic);
  return search.size ? `${questionsPath}?${search}` : questionsPath;
}

// Group by the directory shelf so products outside a comparison still have a
// home. Keep the guide's article ID in the anchor to survive editorial reordering.
export const questionGroups = platformCategories.map(category => {
  const collection = getFeaturedCollection(category.id);
  const products = platforms.filter(p => p.categoryId === category.id).flatMap(product => {
    const { question, answer } = platformProfiles[product.slug];
    const entry = {
      id: `product-${product.slug}`, question, answer,
      label: product.name, icon: product.icon,
      productHref: getPlatformHref(product.slug),
      tutorial: getArticleRoute({ id: product.mainArticleId }),
      searchText: normalizeProductTerm([product.slug, getPlatformSearchText(product), question, answer].join(" ")),
    };
    const faq = product.invitationFaq;
    if (!faq) return [entry];
    const aliases = platformNames(product).map(name => name + "邀请码");
    return [entry, {
      ...entry, id: "invitation-" + product.slug, question: faq.question, answer: faq.answer,
      tutorial: getArticleRoute({ id: faq.articleId }),
      searchText: normalizeProductTerm([getPlatformSearchText(product), ...aliases, faq.question, faq.answer].join(" ")),
    }];
  });
  const guides = collection?.guides.map(({ question, answer, articleId }) => ({
    id: `guide-${collection.slug}-${articleId}`, question, answer,
    label: "选择指南", icon: null, productHref: null,
    tutorial: getArticleRoute({ id: articleId }),
    searchText: normalizeProductTerm([category.name, collection.name, "选择指南", question, answer].join(" ")),
  })) ?? [];
  return { category, collection, entries: [...products, ...guides] };
});

export type PlatformQuestion = typeof questionGroups[number]["entries"][number];

export function searchPlatformQuestions(q: string, topic?: string) {
  const terms = normalizeProductTerm(q).split(" ").filter(Boolean);
  const active = questionGroups.find(group => topic && (group.category.id === topic || group.collection?.slug === topic));
  const direct = new Set(matchPlatformNames(platforms, q).map(product => `product-${product.slug}`));
  const priority = (item: PlatformQuestion) => Number(direct.has(item.id));
  // Calculate counts before applying the active topic, so switching categories
  // keeps the search and exposes matches outside the current selection.
  const matches = questionGroups.map(group => ({
    ...group,
    entries: group.entries.filter(({ searchText }) => terms.every(term =>
      /^[a-z0-9]+$/.test(term) ? containsName(searchText, term) : searchText.includes(term)
    )).sort((a, b) => priority(b) - priority(a)),
  }));
  const groups = matches.filter(group => group.entries.length && (!active || group.category === active.category))
    .sort((a, b) => priority(b.entries[0]) - priority(a.entries[0]));
  return {
    active: active?.category,
    matches,
    groups,
    total: matches.reduce((sum, group) => sum + group.entries.length, 0),
    count: groups.reduce((sum, group) => sum + group.entries.length, 0),
  };
}
