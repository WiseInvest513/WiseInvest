import type { MarketStory } from "@/lib/market-notes";
import { splitQuestionText } from "@/lib/question-keywords";
import { questionTopics } from "@/lib/question-topics";

export type DailyQuestionTopic = {
  slug: string;
  name: string;
  featured: boolean;
  questions: { title: string; answer: string; aliases?: readonly string[] }[];
};

// Keep the shared topic library on the server. A passing mention in a closing
// update is still searchable and tappable, but isn't a suggested reading topic.
export function getDailyQuestions({ event, lead, entries }: MarketStory, comparisons: string[]) {
  const slugs = new Set<string>();
  function collect(text: string) {
    splitQuestionText(text.replace(/!?\[[^\]]*\]\([^)]*\)|`[^`]*`|https?:\/\/\S+/g, " "), slugs);
  }
  function collectEntry(entry: MarketStory["lead"]) {
    collect([entry.intro, ...entry.sections.flatMap(s => [s.heading, ...s.paragraphs])].join("\n"));
  }
  collect([event.title, ...(lead.tags ?? []), lead.title, lead.summary].join("\n"));
  collectEntry(lead);
  comparisons.forEach(collect);
  const featured = new Set(slugs);
  for (const entry of entries) if (entry !== lead) collectEntry(entry);

  const topics: DailyQuestionTopic[] = [];
  for (const slug of slugs) {
    const topic = questionTopics.find(t => t.slug === slug);
    if (!topic) continue;
    const { name, title, answer } = topic;
    topics.push({
      slug, name, featured: featured.has(slug),
      questions: [{ title, answer }, ...topic.questions.map(([title, answer, aliases]) => ({ title, answer, aliases }))],
    });
  }
  return topics;
}
