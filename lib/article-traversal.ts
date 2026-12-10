const EDGE_TOLERANCE = 4;
const MIN_READING_TIME = 2_000;

type ReadingViewport = {
  viewportHeight: number;
  height: number;
  from: number;
  to: number;
  scrolled: boolean;
  time: number;
};

export type ArticleTraversal = {
  height: number;
  through: number;
  startedAt: number;
  readyAt: number | null;
};

export function observeArticleTraversal(previous: ArticleTraversal | null, viewport: ReadingViewport): ArticleTraversal | null {
  const { viewportHeight, height, from, to, scrolled, time } = viewport;
  if (height <= viewportHeight + EDGE_TOLERANCE) return null;
  if (previous && Math.abs(previous.height - height) > Math.max(24, viewportHeight / 4)) {
    previous = null;
  } else if (previous?.readyAt != null && height > previous.through + EDGE_TOLERANCE) {
    previous = { ...previous, readyAt: null };
  }
  if (to <= from) return previous;
  if (!previous) {
    return from <= EDGE_TOLERANCE ? { height, through: to, startedAt: time, readyAt: null } : null;
  }

  // Never credit a gap left by an anchor jump, scrollbar drag or restored position.
  if (!scrolled || from > previous.through + EDGE_TOLERANCE || to <= previous.through) return previous;
  return {
    height,
    through: to,
    startedAt: previous.startedAt,
    readyAt: to >= height - EDGE_TOLERANCE ? Math.max(time, previous.startedAt + MIN_READING_TIME) : null,
  };
}
