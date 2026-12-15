import type { MarketStory } from "@/lib/market-notes";
import { StoryCard } from "./story-list";

export function NoteSection({ story }: { story: MarketStory }) {
  return <section id={story.anchor} className="scroll-mt-24"><StoryCard story={story} full /></section>;
}
