/** Only formats the article content already available to the current reader. */
export function cleanExportText(value: string): string {
  return value.replace(/<!--[^]*?-->/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)(?:\{card\})?/g, "$1")
    .replace(/\{card\}/g, "").replace(/<[^>]+>/g, "")
    .replace(/\*\*([^]*?)\*\*|__([^]*?)__/g, "$1$2")
    .replace(/`([^`]+)`|\*([^*]+)\*/g, "$1$2")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}

export type ExportBlock = { type: "heading" | "paragraph" | "reference"; text: string };
export function getExportBlocks(markdown: string): ExportBlock[] {
  const blocks: ExportBlock[] = [];
  let paragraph: string[] = [], fence = "", inTable = false;
  const flush = () => {
    const text = cleanExportText(paragraph.join(" "));
    if (text) blocks.push({ type: "paragraph", text });
    paragraph = [];
  };
  for (const raw of markdown.replace(/<!--[^]*?-->/g, "").split("\n")) {
    const line = raw.trim();
    const marker = line.match(/^(`{3,}|~{3,})/)?.[1];
    if (marker) { flush(); if (!fence) fence = marker[0]; else if (marker[0] === fence) fence = ""; continue; }
    if (fence) continue;
    if (line.startsWith("|")) {
      flush();
      if (!inTable) blocks.push({ type: "reference", text: "本节表格请在原文中查看。" });
      inTable = true; continue;
    }
    inTable = false;
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (heading) { flush(); blocks.push({ type: "heading", text: cleanExportText(heading[1]) }); continue; }
    const card = line.match(/^\[([^\]]+)\]\(.+\)\{card\}$/);
    if (card) {
      flush();
      const previous = blocks[blocks.length - 1];
      if (previous?.type === "reference") previous.text += ` · ${cleanExportText(card[1])}`;
      else blocks.push({ type: "reference", text: `延伸阅读：${cleanExportText(card[1])}` });
      continue;
    }
    if (!line || /^!\[|^([-*_])\1{2,}$/.test(line)) { flush(); continue; }
    if (/^(?:[-*+]\s|>\s)/.test(line)) { flush(); paragraph.push(line.replace(/^>\s*/, "").replace(/^[-*+]\s+/, "• ")); flush(); }
    else paragraph.push(line);
  }
  flush();
  return blocks;
}

// Keep Latin words together and closing punctuation off the start of a line.
export function wrapExportText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const tokens = text.match(/[A-Za-z0-9]+(?:[./'’-][A-Za-z0-9]+)*|\s+|[^]/gu) ?? [];
  const lines: string[] = [];
  let current = "";
  const append = (token: string) => {
    if (!current && /^\s+$/.test(token)) return;
    if (current && measure(current + token) > maxWidth) {
      if (/^[，。！？；：、）》」』】,.!?;:)]$/.test(token)) {
        const chars = Array.from(current.trimEnd());
        const last = chars.pop() ?? "";
        if (chars.length) lines.push(chars.join(""));
        current = last + token;
      } else { lines.push(current.trimEnd()); current = token.trimStart(); }
    } else current += token;
  };
  for (const token of tokens) {
    if (measure(token) > maxWidth) Array.from(token).forEach(append);
    else append(token);
  }
  if (current) lines.push(current.trimEnd());
  return lines.filter(Boolean);
}

/** Cut at a complete sentence, never disguise a partial sentence as the full text. */
export function fitExportParagraph(text: string, maxLines: number, wrap: (text: string) => string[]): string | null {
  if (wrap(text).length <= maxLines) return text;
  const sentences = text.match(/[^。！？!?]+[。！？!?][”’」』]?/g) ?? [];
  let fitted = "";
  for (const sentence of sentences) {
    if (wrap(fitted + sentence).length > maxLines) break;
    fitted += sentence;
  }
  return fitted || null;
}
