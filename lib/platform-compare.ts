// Compare selections live in the fragment. The category remains the sole
// indexable URL and the order in a shared link matches the reader's columns.
export function comparisonHash(slugs: readonly string[]) {
  return `#compare=${slugs.join(",")}`;
}

export function comparisonSelection(hash: string, available: readonly string[]) {
  const selected = hash.startsWith("#compare=") ? hash.slice(9).split(",") : [];
  if (selected.length < 2 || selected.length > 3 || new Set(selected).size !== selected.length
      || !selected.every(slug => available.includes(slug))) {
    return available.slice(0, 2);
  }
  return selected;
}

// Swapping keeps every selector useful even when the category has exactly
// three products and all three are on screen.
export function changeComparison(slugs: readonly string[], column: number, next: string) {
  return slugs.map((slug, index) => {
    if (index === column) return next;
    return slug === next ? slugs[column] : slug;
  });
}
