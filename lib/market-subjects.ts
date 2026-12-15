import type { CalendarEvent } from "./calendar-events";
import type { MarketStory } from "./market-notes";
import { historyTopic } from "./market-topic";
import { findQuestionSlug, splitQuestionText } from "./question-keywords";

export const indicators = new Map([
  ["ppi", "PPI"], ["cpi", "CPI"], ["pce", "PCE"], ["retail-sales", "零售销售"],
]);
export const financials = new Set(["free-cash-flow", "capex"]);

// An inflation report may compare several indicators. Only the announced
// series owns this release, including when the article is still a preview.
export function indicatorSlug(event: CalendarEvent) {
  if (event.category !== "经济数据") return;
  const code = historyTopic(event);
  if (code === "PPI" || code === "CPI" || code === "PCE") return code.toLowerCase();
  if (findQuestionSlug(event.title) === "retail-sales") return "retail-sales";
}

const subjects = new WeakMap<MarketStory, string[]>();

export function storySubjects(story: MarketStory) {
  const cached = subjects.get(story);
  if (cached) return cached;
  const { event, lead } = story;
  const found = new Set<string>();
  const indicator = indicatorSlug(event);
  if (indicator) found.add(indicator);
  if (event.category === "美股财报") {
    // Include the figures in the main report, never an unrelated
    // announcement mentioned in a later price-reaction update.
    const text = [...(lead.tags ?? []), lead.title, lead.summary, lead.intro,
      lead.visual?.heading, lead.secondVisual?.heading,
      ...lead.sections.flatMap(s => [s.heading, ...s.paragraphs])].join("\n");
    splitQuestionText(text.replace(/!?\[[^\]]*\]\([^)]*\)|`[^`]*`|https?:\/\/\S+/g, " "), found);
  }
  const result = [...found].filter(slug => slug === indicator || financials.has(slug));
  subjects.set(story, result);
  return result;
}
