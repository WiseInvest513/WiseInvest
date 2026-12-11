import type { ConnectedSite, ReadingRecord, SavedContent } from "@/lib/account-reading";

export type AccountSection = "profile" | "favorites" | "progress" | "sites";

export const accountRecommendationsHref = "/account?tab=favorites&focus=recommendations";
export const favoriteRecommendationsTitleId = "favorite-recommendations-title";

export function getAccountSection(tab: string | string[] | undefined): AccountSection {
  return tab === "favorites" || tab === "progress" || tab === "sites" ? tab : "profile";
}

export function accountSectionHref(basePath: string, section: AccountSection) {
  return section === "profile" ? basePath : `${basePath}?tab=${section}`;
}

export type AccountPreviewData = {
  records: ReadingRecord[];
  favorites: SavedContent[];
  sites: ConnectedSite[];
};
