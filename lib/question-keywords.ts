// Lightweight, shared by the reader and the directory. Only reviewed pages
// belong here. Search-only questions and ambiguous abbreviations stay out.
export const questionKeywords: readonly { slug: string; aliases: readonly string[] }[] = [
  { slug: "ppi", aliases: ["PPI", "生产者价格指数", "生产者物价指数", "Producer Price Index"] },
  { slug: "cpi", aliases: ["CPI", "消费者价格指数", "消费物价指数", "消费者物价指数", "居民消费价格指数", "Consumer Price Index"] },
  { slug: "pce", aliases: ["PCE", "个人消费支出价格指数", "个人消费支出物价指数", "个人消费支出", "Personal Consumption Expenditures"] },
  { slug: "retail-sales", aliases: ["零售销售", "零售数据", "美国零售额", "零售及餐饮销售", "Retail Sales"] },
  { slug: "free-cash-flow", aliases: ["自由现金流", "FCF", "Free Cash Flow"] },
  { slug: "capex", aliases: ["资本开支", "资本性支出", "资本支出", "CapEx", "Capital Expenditures", "Capital Expenditure"] },
  { slug: "c2c", aliases: ["C2C", "P2P", "点对点交易"] },
  { slug: "crs", aliases: ["CRS", "共同申报准则", "Common Reporting Standard"] },
];

// Fold only single-width characters so offsets into the original text remain valid.
function fold(text: string) {
  return text.replace(/[！-～]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[A-Z]/g, ch => ch.toLowerCase());
}
const words = new Map(questionKeywords.flatMap(({ slug, aliases }) =>
  aliases.map(alias => [fold(alias), slug] as const)));
const alternatives = [...words.keys()].sort((a,b) => b.length - a.length).map(word => {
  const literal = word.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
  // Chinese doesn't have space-delimited words. Bound Latin symbols separately
  // so short aliases never fire inside other tokens (e.g. shipping, FCFX).
  if (!/^[a-z0-9]/.test(word)) return literal;
  const pattern = /^(c2c|p2p)$/.test(word) ? [...word].join("[ \\t　]*") : literal.replaceAll(" ", "[ \\t　]+");
  return "(?<![a-z0-9_])" + pattern + "(?![a-z0-9_])";
});
const terms = new RegExp(alternatives.join("|"), "g");

export function splitQuestionText(text: string, seen: Set<string>): { text: string; slug?: string }[] {
  const parts: { text: string; slug?: string }[] = [];
  let offset = 0;
  for (const match of fold(text).matchAll(terms)) {
    const start = match.index!;
    const key = match[0].replace(/[ \t　]+/g, " ");
    const slug = words.get(key) ?? words.get(key.replaceAll(" ", ""));
    if (!slug || seen.has(slug)) continue;
    // SEC Form CRS is a US brokerage disclosure, not tax information exchange.
    if (slug === "crs" && /form\s*$/i.test(text.slice(Math.max(0,start-12),start))) continue;
    if (slug === "c2c" && /^(借贷|贷款|网贷)/.test(text.slice(start + match[0].length).trimStart())) continue;
    if (start > offset) parts.push({ text: text.slice(offset, start) });
    offset = start + match[0].length;
    parts.push({ text: text.slice(start, offset), slug });
    seen.add(slug);
  }
  if (offset < text.length) parts.push({ text: text.slice(offset) });
  return parts;
}

export function findQuestionSlug(text: string) {
  return splitQuestionText(text, new Set()).find(part => part.slug)?.slug;
}
