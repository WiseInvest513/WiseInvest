// Server-side joins. Pass only these short, public links to readers and search.
import { directory as searchDaily, matchesCompany } from "./daily-directory";
import { getMarketDayPath, MARKET_CALENDAR_PATH } from "./market-calendar";
import { getDailyContext } from "./market-day-context";
import { marketStories, noteTime, stages, type MarketStory } from "./market-notes";
import { financials, indicators, storySubjects } from "./market-subjects";
import { directory, questionPageSize, searchQuestions, termPage, type DirectoryTerm } from "./question-directory";
import { questionMarketLinks } from "./question-markets";
import { questionTopics } from "./question-topics";

export type LearningLink = {
  kind: "question" | "story" | "day" | "guide";
  title: string;
  href: string;
  meta?: string;
  articleId?: string;
};

function questionLink(term: DirectoryTerm, page = 1): LearningLink {
  const href = termPage(term) ?? "/questions?term=" + encodeURIComponent(term.id) + (page > 1 ? "&page=" + page : "");
  const meta = questionTopics.find(t => t.term === term.id)?.title ?? term.items.length + " 个相关问题";
  return { kind: "question", title: term.label, href, meta };
}

export function storyLink({ lead, href, latest }: MarketStory): LearningLink {
  return { kind: "story", title: lead.title, href, meta: noteTime(latest, true).slice(0, 10) + " · " + stages[latest.stage] };
}

// These are the same editorial assignments that produced the questions.
// A guide can answer several definitions even if their acronyms aren't in its text.
export function articleQuestions(id: string): LearningLink[] {
  const item = directory.items.find(row => row.id === id);
  if (!item) {
    const extra = directory.supplemental.find(row => row.id === id);
    return extra ? [{ kind: "question", title: extra.question, href: "/questions?q=" + encodeURIComponent(extra.question) }] : [];
  }
  const terms = item.terms.map(key => directory.terms.get(key)!);
  const links = terms.filter(termPage).map(term => questionLink(term));
  if (questionTopics.some(topic => topic.guideId === id)) return links;
  // The glossary's main tutorial can differ from this particular article.
  // Keep a path to the page holding this article's own directory question.
  const term = terms.find(t => !termPage(t));
  if (!term) return links;
  const page = Math.floor(term.items.indexOf(item) / questionPageSize) + 1;
  const entry = questionLink(term, page);
  return [...links, { ...entry, href: entry.href + "#question-" + encodeURIComponent(id) }];
}

export function marketSearchSubject(exact?: DirectoryTerm) {
  const slug = questionTopics.find(topic => topic.term === exact?.id)?.slug;
  return slug && (indicators.has(slug) || financials.has(slug)) ? slug : undefined;
}

export function searchLearningLinks(query: string, match = searchQuestions(query)): LearningLink[] {
  const q = query.trim();
  if (!q || q.length > 100) return [];
  const { exact, items } = match;
  const subject = marketSearchSubject(exact);
  const links: LearningLink[] = [];
  const add = (link: LearningLink) => {
    if (!links.some(item => item.href === link.href)) links.push(link);
  };
  const guide = (id: string) => {
    const row = directory.items.find(item => item.id === id) ?? directory.supplemental.find(item => item.id === id);
    if (row) add({ kind: "guide", title: row.title, href: row.href, articleId: id });
  };
  if (exact) {
    add(questionLink(exact));
    const topic = questionTopics.find(t => t.term === exact.id);
    if (topic) guide(topic.guideId);
  } else if (items.length && q.length >= 2) {
    add({ kind: "question", title: "「" + q + "」相关问答", meta: items.length + " 个问题", href: "/questions?q=" + encodeURIComponent(q) });
    const first = items[0];
    if (first.question === q) guide(first.id);
  }

  // A ticker finds its own note and reading, not every company associated
  // with the same accounting term. A definition searches across companies.
  const { posts } = searchDaily(marketStories, [], { q }, subject);
  for (const story of posts.slice(0, 2)) add(storyLink(story));
  const story = !exact && posts.find(post => matchesCompany(post, q));
  if (story) {
    for (const slug of storySubjects(story)) {
      const topic = questionTopics.find(t => t.slug === slug);
      const term = topic && directory.terms.get(topic.term);
      if (term) add(questionLink(term));
    }
    const { earnings } = getDailyContext([story.event]);
    if (earnings) guide(earnings.reading.id);
  } else if (subject && !posts.length) {
    // Keep an archived release or scheduled event distinct from a published note.
    const market = questionMarketLinks(subject);
    const past = market?.records[0];
    if (past) add({ kind: "day", title: past.title, href: getMarketDayPath(past.date), meta: past.date + " · 往期数据" });
    else if (exact && market && market.calendar.href !== MARKET_CALENDAR_PATH) {
      add({ kind: "day", href: market.calendar.href, title: exact.label + "日程", meta: market.calendar.date });
    }
  }
  return links;
}
