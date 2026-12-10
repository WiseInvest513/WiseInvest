"use client";

import { getSeriesOverviewHref } from "@/lib/article-series";
import { SavedContentFavoriteButton } from "./saved-content-favorite-button";
import styles from "./series-reader.module.css";

export function SeriesFavoriteButton({ seriesId, title, summary }: { seriesId: string; title: string; summary: string }) {
  const href = getSeriesOverviewHref(seriesId);
  return <SavedContentFavoriteButton key={href} href={href} title={title} summary={summary} label="系列"
    metadata={{ seriesId, kind: "series" }} className={styles.favoriteButton} errorClassName={styles.favoriteError} />;
}
