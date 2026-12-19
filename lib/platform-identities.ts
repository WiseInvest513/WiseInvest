import type { Platform } from "./platforms";

const genericAliases = new Set(["冷钱包", "钱包卡"]);
export const normalizeSearchTerm = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
// Keep the one-letter part of a product label attached to its Chinese noun.
// Splitting "A 股" into "a" and "股" also matches unrelated English names.
export const normalizeProductTerm = (value: string) => normalizeSearchTerm(value)
  .replace(/\ba 股/g, "a股").replace(/\bu 卡/g, "u卡");
const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Product names come from the same directory as the landing pages. Generic
// category aliases may help directory filtering, but must not identify a brand.
export function platformNames(platform: Platform) {
  return [...new Set([platform.slug, platform.slug.replace(/-/g, " "), platform.name, ...platform.aliases]
    .map(normalizeSearchTerm).filter(name => !genericAliases.has(name)))];
}

function namePattern(name: string) {
  return new RegExp(`(?<![a-z0-9])${escapePattern(name)}(?![a-z0-9])`, "g");
}

export function containsName(text: string, name: string) {
  return namePattern(name).test(text);
}

// Keep positions in normalized text for directional searches. Directory order
// remains unchanged for ordinary brand lookups and multi-brand comparisons.
export function platformMentions(platforms: Platform[], text: string) {
  const matches = platforms.flatMap(platform => {
    // Wise Invest and its other sites are not the Wise transfer account.
    if (platform.slug === "wise" && /\bwise\s+(invest|vip|etf|ipo|chain|crypto|sim|witness|hold)\b/.test(text)) return [];
    return platformNames(platform).flatMap(name => [...text.matchAll(namePattern(name))].map(match => ({
      platform, start: match.index, end: match.index + name.length,
    })));
  });
  // A longer identity at the same position wins: "Bitget Wallet" is a card,
  // not the exchange. Separate mentions in a comparison still keep both.
  return matches.filter(match => !matches.some(other =>
    other.platform.slug !== match.platform.slug && other.start <= match.start && other.end >= match.end
    && other.end - other.start > match.end - match.start));
}

export function matchPlatformNames(platforms: Platform[], query: string, allowPrefix = false): Platform[] {
  const text = normalizeProductTerm(query);
  if (!text) return [];
  const specific = platformMentions(platforms, text);
  if (specific.length) return [...new Map(specific.map(match => [match.platform.slug, match.platform])).values()];
  // Support typing a brand prefix without turning arbitrary substrings such
  // as "investigate" into Gate or "otherwise" into Wise.
  if (!allowPrefix || !/^[a-z0-9]{3,}$/.test(text)) return [];
  return platforms.filter(platform => platformNames(platform).some(name => name.startsWith(text)));
}
