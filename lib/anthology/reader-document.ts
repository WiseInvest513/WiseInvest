import { entries } from "./catalog";
import { getArticleById } from "./index";

type ReaderDocument = {
  content: string;
  figures: { type: string; base64: string }[];
};

// Only registered documents and their actual years can populate this cache.
// Do not send Word's images twice, in both HTML and the hydration data.
const documents = new Map<string, ReaderDocument>();

export async function getReaderDocument(id: string, year?: number) {
  const entry = entries.find(item => item.id === id);
  if (!entry || entry.path.endsWith(".pdf")) return null;
  const selected = year ?? entry.years?.at(-1);
  if (selected !== undefined && !entry.years?.includes(selected)) return null;
  const params = new URLSearchParams({ id });
  if (selected !== undefined) params.set("year", String(selected));
  const key = params.toString();
  const cached = documents.get(key);
  if (cached) return cached;
  const article = await getArticleById(id, selected);
  if (!article?.content.trim()) return null;
  const figures: ReaderDocument["figures"] = [];
  const content = article.content.replace(
    /!\[([^\]]*)\]\(data:(image\/(?:png|jpe?g|gif|webp));base64,([A-Za-z0-9+/=]+)\)/gi,
    (_, alt, type, base64) => {
      const index = figures.push({ type, base64 }) - 1;
      return "![" + alt + "](/anthology/figure?" + key + "&index=" + index + ")";
    },
  );
  const document = { content, figures };
  documents.set(key, document);
  return document;
}
