"use client";

import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import PerksLoading from "./perks/loading-indicator";
import PracticeLoading from "./practice/loading-indicator";
import ResourcesLoading from "./resources/loading-indicator";
import ToolsLoading from "./tools/loading-indicator";
import TweetsLoading from "./tweets/loading-indicator";

// A loading.tsx or a pending Suspense around the page puts its HTML in a
// hidden fragment until React runs. Reserve that fallback for navigation
// and private screens. Authorization always stays in the route and server.
const privateSections = new Set([
  "account", "admin", "dev", "login", "oauth", "preview-terms",
  "register", "reset-password", "test", "test-colors", "test-data", "test-simple",
]);
const indicators = new Map([
  ["perks", PerksLoading], ["practice", PracticeLoading], ["resources", ResourcesLoading],
  ["tools", ToolsLoading], ["tweets", TweetsLoading],
]);

const subscribe = () => () => {};
const onClient = () => false;
const onServer = () => true;

export default function SiteTemplate({ children }: { children: ReactNode }) {
  const section = useSelectedLayoutSegment() ?? "";
  // Keep the server tree on hydration. Adding a boundary after mount would
  // remount the page and reset forms, scroll position and reading timers.
  const hydrating = useSyncExternalStore(subscribe, onClient, onServer);
  const [initialDocument] = useState(hydrating);
  if (initialDocument && !privateSections.has(section)) return children;

  const Indicator = indicators.get(section) ?? Loading;
  return <Suspense fallback={<Indicator />}>{children}</Suspense>;
}

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[var(--site-action,#d97706)] border-r-transparent"></div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">加载中...</p>
      </div>
    </div>
  );
}
