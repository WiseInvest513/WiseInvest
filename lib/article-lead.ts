// Optional per-article "先看结论" lead. Content between the markers is lifted
// out of the body and rendered right after the H1/summary header, before the
// 本文适合谁 guide blocks. Articles without markers are unchanged.

export const ARTICLE_LEAD_START = "<!-- wise-article-lead -->";
export const ARTICLE_LEAD_END = "<!-- /wise-article-lead -->";

export function splitArticleLead(content: string): { lead: string; body: string } {
  const start = content.indexOf(ARTICLE_LEAD_START);
  if (start === -1) return { lead: "", body: content };
  const end = content.indexOf(ARTICLE_LEAD_END, start + ARTICLE_LEAD_START.length);
  if (end === -1) return { lead: "", body: content };
  const lead = content.slice(start + ARTICLE_LEAD_START.length, end).trim();
  const body = (content.slice(0, start) + content.slice(end + ARTICLE_LEAD_END.length)).replace(/^\s+/, "");
  return { lead, body };
}
