import records from "@/lib/market-notes.json";
import { getMarketDayEvents, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import type { CalendarEvent } from "@/lib/calendar-events";

export const stages = { preview: "公布前瞻", result: "公布结果", reaction: "市场反应", review: "收盘复盘" } as const;

export interface MarketNote {
  date: string;
  event: string;
  stage: keyof typeof stages;
  recordedAt: string;
  title: string;
  summary: string;
  slug?: string;
  intro?: string;
  author?: string;
  tags?: string[];
  visual?: {
    title: string; period: string; heading: string; caption: string; unit: string;
    source: number; afterSection: number; rows: { label: string; value: number }[];
  };
  secondVisual?: MarketNote["visual"];
  sections: { heading: string; paragraphs: string[] }[];
  window?: string;
  sources: { name: string; url: string }[];
  monthly?: { period: string; change: number };
}

export interface MarketStory {
  event: CalendarEvent;
  entries: MarketNote[];
  lead: MarketNote;
  latest: MarketNote;
  slug: string;
  anchor: string;
  href: string;
}

const byEvent = new Map<string, MarketStory>();
const bySlug = new Map<string, MarketStory>();
for (const note of records as MarketNote[]) {
  const event = getMarketDayEvents(note.date).find(e => e.title === note.event);
  // A renamed or moved event must be reconciled in the importer, never matched by approximation.
  if (!event) continue;
  const existing = byEvent.get(event.id);
  if (existing) {
    existing.entries.push(note);
    existing.latest = note;
    if (note.stage === "result") existing.lead = note;
  } else {
    const anchor = "note-" + event.title.replace(/\s+/g, "-");
    const slug = note.slug;
    if (!slug || bySlug.has(slug)) throw new Error("缺少或重复的 Daily 短名 " + note.event);
    const story = {
      event, entries: [note], lead: note, latest: note, anchor,
      slug, href: MARKET_DAILY_PATH + "/" + slug,
    };
    byEvent.set(event.id, story);
    bySlug.set(slug, story);
  }
}

export const marketStories = [...byEvent.values()].sort((a, b) =>
  b.latest.recordedAt.localeCompare(a.latest.recordedAt) || b.entries.length - a.entries.length);

export function noteTime(note: MarketNote, withYear = false) {
  return new Date(Date.parse(note.recordedAt) + 8 * 3600000).toISOString().slice(withYear ? 0 : 5,16).replace("T", " ");
}

export function getDailyStories(date: string) {
  return marketStories.filter(story => story.event.date === date);
}

export function getEventStory(event: CalendarEvent) {
  return byEvent.get(event.id);
}

export function getStoryBySlug(slug: string) {
  return bySlug.get(slug);
}

export function imagePath(slug: string, note: MarketNote, kind: "cover" | "chart" | "chart-2") {
  return "/images/daily/" + slug + "-" + note.stage + "-" + kind + ".webp";
}

export function readingMinutes(story: MarketStory) {
  const text = storyMarkdown(story.entries.slice(story.entries.indexOf(story.lead)));
  return Math.max(1, Math.ceil(text.length / 400));
}

export function storyMarkdown(entries: MarketNote[], slug?: string) {
  const lead = entries[0];
  const figures = [lead.visual,lead.secondVisual];
  const sections = entries.flatMap(entry => entry.sections);
  return [lead.intro, ...sections.flatMap(({ heading, paragraphs }, i) =>
    ["## " + ("一二三四五六七八九十"[i] ?? (i + 1)) + "、" + heading, ...paragraphs,
      ...figures.flatMap((v,j) => slug && v && v.afterSection === i + 1
        ? ["![" + v.caption + "](" + imagePath(slug,lead,j ? "chart-2" : "chart") + ")"] : [])]
  )].join("\n\n");
}
