// A7s weekly reports can group by event name only. Target codes never contain input values.
const modules = {
  article_book: ["nasdaq-sp500-bluebook-guide", ["03", "06", "07", "10", "14", "19"]],
  article_path: ["nasdaq-investment-guide", ["select", "chapter", "calculate"]],
  article_premium: ["nasdaq-investment-guide", ["open"]],
  article_limits: ["nasdaq-investment-guide", ["open"]],
  article_drawdown: ["etf-historical-drawdowns", ["switch", "inspect"]],
  article_bit: ["bit-comparison", ["transfer", "source"]],
  article_claude: ["claude-how-to-subscribe", ["billing", "cancel"]],
  article_kraken: ["kraken-guide", ["verify", "crypto", "cash", "trade", "withdraw", "source"]],
} as const;

export function validModule(n: string, article: string, target: unknown): target is string {
  if (!Object.hasOwn(modules, n) || typeof target !== "string") return false;
  const [id, targets] = modules[n as keyof typeof modules];
  return article === id && (targets as readonly string[]).includes(target);
}

export function moduleAction(el: Element, type: string, key?: string): [string,string] | undefined {
  const path = el.closest("[data-investment-path]");
  if (type === "change") {
    if (!path) return;
    if (el.matches("select")) return ["article_path", "select"];
    if (el.matches("input") && path.hasAttribute("data-result-ready")) return ["article_path", "calculate"];
    return;
  }
  if (el.closest("[data-drawdown-history]")) {
    if (type === "click" && el.closest('button[aria-pressed="false"]')) return ["article_drawdown", "switch"];
    if (el.closest('[role="slider"]') && (type === "click" ||
        (type === "keydown" && /^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(key ?? "")))) return ["article_drawdown", "inspect"];
  }
  if (type !== "click" && type !== "auxclick") return;
  const link = el.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.hasAttribute("download")) return;
  if (link.dataset.bookChapter) return ["article_book", link.dataset.bookChapter];
  if (path) {
    if (link.hash) return ["article_path", "chapter"];
    if (link.pathname === "/etf") return ["article_premium", "open"];
    if (link.pathname === "/today/qdii-limits") return ["article_limits", "open"];
  }
  switch (link.closest<HTMLElement>("[data-account-steps]")?.dataset.accountSteps) {
    case "bit-comparison": return ["article_bit", link.hash === "#h-30" ? "transfer" : "source"];
    case "claude-how-to-subscribe": return ["article_claude", link.pathname.includes("8325617-") ? "cancel" : "billing"];
    case "kraken-guide": {
      const step = new Map([["#h-1","verify"], ["#h-5","crypto"], ["#h-6","cash"], ["#h-14","trade"], ["#h-7","withdraw"]]);
      return ["article_kraken", step.get(link.hash) ?? "source"];
    }
  }
}
