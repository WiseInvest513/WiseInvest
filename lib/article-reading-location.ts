import { splitArticleLead } from "./article-lead";

export function extractToc(content: string) {
  const toc: { id: string; text: string; level: number }[] = [];
  let inCode = false;
  let inFrame = false;
  for (const line of content.split("\n")) {
    const text = line.trim();
    if (inCode || (!inFrame && text.startsWith("```"))) {
      if (text.startsWith("```")) inCode = !inCode;
      continue;
    }
    if (inFrame || (/^<iframe/.test(text) && /src="[^"]+"/.test(text))) {
      inFrame = !text.includes("/>") && !text.includes("</iframe>");
      continue;
    }
    const match = text.match(/^(#{1,4})\s+(.+)/);
    if (match) toc.push({ id: `h-${toc.length}`, text: match[2].replace(/\*\*/g, ""), level: match[1].length });
  }
  return toc;
}

/** Resolve one position against the same headings used by the full article reader. */
export function resolveArticleReadingLocation(content: string, href: string) {
  const divider = href.indexOf("#");
  if (divider === -1) return { href, heading: null };
  const path = href.slice(0, divider);
  const anchor = href.slice(divider + 1);
  const chapter = /^h-\d+$/.test(anchor)
    ? extractToc(splitArticleLead(content).body).find(({ id }) => id === anchor)
    : undefined;
  return { href: chapter ? `${path}#${chapter.id}` : path, heading: chapter?.text ?? null };
}
