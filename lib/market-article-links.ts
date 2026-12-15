import { getDayPriorities, getMarketDayEvents, getMarketDayPath, marketDays } from "@/lib/market-calendar";
import { getDailyContext } from "@/lib/market-day-context";
import { marketStories } from "@/lib/market-notes";
import { storyLink, type LearningLink } from "./learning-links";
import { storySubjects } from "./market-subjects";
import { questionTopics } from "./question-topics";

// Build the reverse links from the same editorial choices as the daily sidebar.
// Only the few matching URLs and labels go to the article reader.
const byArticle = new Map<string, Map<string, LearningLink>>();
const earningsWithStories = new Set<string>();

function add(id: string, subject: string, date: string, post?: LearningLink) {
  const links = byArticle.get(id) ?? new Map<string, LearningLink>();
  if (links.has(subject) || links.size >= 3) return;
  links.set(subject, post ?? {
    kind: "day",
    title: subject + "日程",
    meta: date,
    href: getMarketDayPath(date),
  });
  byArticle.set(id, links);
}

// Link to the specific short post first. The rest of the slots can point to day schedules.
for (const story of marketStories) {
  const { event } = story;
  const { macro, earnings } = getDailyContext([event]);
  const reading = (earnings ?? macro)?.reading;
  const subject = earnings ? earnings.companies[0]?.symbol ?? event.title : macro?.prices[0]?.code ?? macro?.heading;
  if (!reading || !subject) continue;
  const post = storyLink(story);
  const ids = new Set([reading.id]);
  // The company-specific reading and the glossary's general guide can differ.
  for (const slug of storySubjects(story)) {
    const topic = questionTopics.find(t => t.slug === slug);
    if (topic) ids.add(topic.guideId);
  }
  for (const id of ids) {
    add(id, subject, event.date, post);
    if (earnings) earningsWithStories.add(id);
  }
}

for (const date of marketDays) {
  const { macro, earnings } = getDailyContext(getDayPriorities(getMarketDayEvents(date)));
  if (macro?.prices.length) add(macro.reading.id, macro.prices[0].code, date);
  if (macro?.tradingHours) add(macro.reading.id, "美股交易时间", date);
  if (earnings && !earningsWithStories.has(earnings.reading.id)) add(earnings.reading.id, earnings.subject + "财报", date);
}

export function getArticleMarketLinks(id: string) {
  const links = byArticle.get(id);
  return links ? Array.from(links.values()) : undefined;
}
