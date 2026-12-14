import { getCollectionPlatforms, platformCollections, type PlatformCollection } from "./platform-collections";
import { comparisonHash } from "./platform-compare";
import { getPlatformBrand } from "./platform-tags";
import { getPlatformHref, platforms, type Platform, type PlatformCategoryId } from "./platforms";

// The bank shelf includes non-HK accounts. Only members of a collection
// receive that collection's breadcrumb, even if the shelf promotes it.
const featured: Partial<Record<PlatformCategoryId, string>> = {
  exchanges: "crypto-exchanges", cards: "crypto-cards", banks: "hong-kong-banks",
  transfers: "cross-border-payments", onchain: "onchain-investing",
  "us-brokers": "us-brokers", "hk-brokers": "hk-brokers",
};
export function getFeaturedCollection(category: PlatformCategoryId) {
  return platformCollections.find(item => item.slug === featured[category]);
}

export function getParentCollection(platform: Platform) {
  const collection = getFeaturedCollection(platform.categoryId);
  return collection && getCollectionPlatforms(collection).some(p => p.slug === platform.slug) ? collection : undefined;
}

// Keep the current product in the first column. Only select peers in the
// same comparison, even if another related product belongs to this brand.
export function getComparisonHref(collection: PlatformCollection, platform: Platform) {
  const href = getPlatformHref(collection.slug);
  const members = collection.comparisons.map(row => row.slug);
  if (!members.includes(platform.slug)) return href;
  const peers = members.filter(slug => slug !== platform.slug);
  const peer = platform.related?.find(slug => peers.includes(slug)) ?? peers[0];
  return peer ? href + comparisonHash([platform.slug, peer]) : href;
}

export function getBrandSiblings(platform: Platform) {
  const brand = getPlatformBrand(platform);
  return platforms.filter(p => p.slug !== platform.slug && getPlatformBrand(p) === brand);
}

// The wallet directory already has these entries. Do not invent wallet hubs
// or reuse an exchange's sign-up code for an independent wallet.
const wallets: Record<string, { name: string; href: string }> = {
  Binance: { name: "币安钱包", href: "/perk/crypto#product-binance-wallet" },
  OKX: { name: "欧易钱包", href: "/perk/crypto#product-okx-wallet" },
  Bitget: { name: "Bitget Wallet", href: "/perk/crypto#product-bitget-wallet" },
};
export const getBrandWallet = (platform: Platform) => wallets[getPlatformBrand(platform)];
