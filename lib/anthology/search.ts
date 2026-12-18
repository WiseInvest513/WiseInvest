import path from "node:path";
import { readFile } from "node:fs/promises";
import { authors, entries, formats, normalize, type Entry } from "./catalog";
import { getDocumentsDirectory } from "./word-loader";

// Build only when a reader searches text. Index the listed sources, never a client-supplied path.
// Extract without images so a search does not populate the reader cache with 40 MB of base64.
async function indexText(item: Entry) {
  const file = path.join(getDocumentsDirectory(), item.path);
  if (!item.years) return [{ text: normalize(await readFile(file, "utf8")), year: undefined }];
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ path: file });
  return value.split(/(?=^\d{4}年巴菲特致股东的信)/m)
    .filter(part => /^\d{4}年巴菲特致股东的信/.test(part))
    .map(part => ({ text: normalize(part), year: Number(part.slice(0, 4)) }));
}

const textCache = new Map<string, ReturnType<typeof indexText>>();
export type Match = { id: string; year?: number; inText?: boolean };

export async function searchAnthology(query: string): Promise<Match[]> {
  // Treat an investor's name, an edition year and a format as filters even when
  // typed together. "Li Lu" must not match unrelated text containing "li" and "lu".
  const normalized = query.trim().toLowerCase()
    .replace(/li\s+lu\b/g, "lilu")
    .replace(/((?:19|20)\d{2})\s*年?/g, " $1 ")
    .replace(/(巴菲特|查理[· ]?芒格|芒格|段永平|李录|股东信|股东大会)/g, " $1 ");
  const terms = normalized.split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return [];
  const direct: Match[] = [];
  const body: Match[] = [];
  for (const item of entries) {
    const author = authors.find(p => p.id === item.person);
    const fields = [item.author, item.person, author?.english ?? "", item.kind, item.title,
      item.years ? "致股东的信" : item.path, ...(item.years ?? []).map(String)].map(normalize);
    const rest = terms.filter(term => !fields.some(field => field.includes(term)));
    const year = item.years?.find(y => query.includes(String(y)));
    if (!rest.length) {
      direct.push({ id: item.id, year });
      continue;
    }
    if (item.path.endsWith(".pdf") || rest.some(t => /^(?:19|20)\d\d$/.test(t) || t === "芒格" ||
      authors.some(p => [normalize(p.name), p.id, normalize(p.english)].includes(t)) ||
      formats.some(kind => kind === t))) continue;
    const pending = textCache.get(item.id) ?? indexText(item);
    textCache.set(item.id, pending);
    try {
      const match = (await pending).find(section =>
        (!year || year === section.year) && rest.every(t => section.text.includes(t)));
      if (match) body.push({ id: item.id, year: match.year, inText: true });
    } catch {
      textCache.delete(item.id);
      throw new Error("无法检索文集正文");
    }
  }
  return direct.concat(body);
}
