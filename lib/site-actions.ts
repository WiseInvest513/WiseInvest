export const actions = ["next", "tutorial", "tool", "perk", "copy", "register", "vip"] as const;
export type ArticleAction = (typeof actions)[number];
export const shanghaiDay = (now: number) => new Date(now + 8 * 3600000).toISOString().slice(0, 10);
export function ticksTarget(url: URL) {
  return ["www.wise-etf.com", "wise-etf.com"].includes(url.hostname) &&
    url.protocol === "https:" && !url.port && !url.password && !url.username &&
    /^\/(?:$|nasdaq$|etf(?:\/[0-9]{6})?\/?$|today\/(?:qdii-limits|etf-premium)\/?$|stocks\/earnings\/?$|(?:qdii|qdii-limits|earnings|etf-premium|fund|ipo|crypto|guide|learn|macro|onchain|tools|stocks)(?:\/[a-zA-Z0-9-]+)*\/?$)/.test(url.pathname);
}
export function handoff(target: URL, path: string, article?: string) {
  if (!ticksTarget(target)) return;
  const source = article === "etf-premium-nav" ? "premium_nav" :
    article === "qqq-buying-walkthrough" ? "qqq_buying" : article ? "article" :
    path === "/" ? "home" : /^\/questions(\/|$)/.test(path) ? "questions" :
    /^\/tools(\/|$)/.test(path) ? "tools" : "other";
  const url = new URL(target.href);
  url.searchParams.set("wi_from", source);
  return url.href;
}

export function classifyLink(url: URL, origin: string, path: string, next: boolean, sponsored: boolean): ArticleAction | undefined {
  if (ticksTarget(url)) return "tool";
  if (url.protocol === "https:" && url.hostname === "vip.wise-invest.org") return "vip";
  if (url.origin !== origin && !["https://wise-invest.org","https://www.wise-invest.org"].includes(url.origin))
    return sponsored && url.protocol === "https:" ? "register" : undefined;
  if (url.pathname === path) return;
  if (/^\/vip(\/|$)/.test(url.pathname)) return "vip";
  if (/^\/(perk|wealth|articles\/offers)(\/|$)/.test(url.pathname)) return "perk";
  if (/^\/tools(\/|$)/.test(url.pathname)) return "tool";
  if (/^\/articles\/[^/]+\/[^/]+/.test(url.pathname)) return next ? "next" : "tutorial";
}
