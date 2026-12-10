"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { readNavSession } from "@/lib/auth/nav-session-client";
import {
  fetchAccountReadingProgress,
  saveAccountReadingProgress,
} from "@/lib/article-reading-progress-client";
import {
  isSeriesProgressDisabled,
  readSeriesProgressIds,
  writeSeriesProgressIds,
} from "@/lib/article-series-progress";
import { useArticleTraversal } from "@/components/use-article-traversal";
import { useArticleReadingLocation } from "@/components/use-article-reading-location";

export function ArticleCompletion({ articleId, bodyRef, paneRef }: {
  articleId: string;
  bodyRef: RefObject<HTMLElement | null>;
  paneRef: RefObject<HTMLElement | null>;
}) {
  const [complete, setComplete] = useState(false);
  const [account, setAccount] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [retry, setRetry] = useState(0);
  const saving = useRef(false);
  const automaticAttempted = useRef(false);
  const manualOverride = useRef(false);
  const automaticFailed = useRef(false);
  const revision = useRef(0);
  const traversed = useArticleTraversal(bodyRef, paneRef);
  useArticleReadingLocation(articleId, account === true, bodyRef, paneRef);
  useEffect(() => {
    let active = true;
    const requestedRevision = revision.current;
    setMessage("");
    Promise.all([readNavSession(), fetchAccountReadingProgress()])
      .then(([session, records]) => {
        if (!active) return;
        // A previously authenticated session may receive 401. Don't convert that failed read into a guest write.
        if (session && records === null) throw new Error("账户登录已失效，请重新登录后重试。");
        setAccount(records !== null);
        if (records) {
          if (requestedRevision === revision.current) setComplete(
            Boolean(
              records.find((r) => r.articleId === articleId)?.completedAt,
            ),
          );
          void saveAccountReadingProgress(articleId, "visit").catch(() => {
            if (active && requestedRevision === revision.current) setMessage("本次阅读记录未保存，请稍后重试。");
          });
        } else {
          try {
            if (requestedRevision === revision.current) setComplete(
              readSeriesProgressIds(window.localStorage).has(articleId),
            );
            setDisabled(isSeriesProgressDisabled(window.localStorage));
          } catch {
            setDisabled(true);
          }
        }
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      });
    return () => {
      active = false;
    };
  }, [articleId, retry]);
  useEffect(() => {
    const changed = (event: Event) => {
      const record = (
        event as CustomEvent<
          { articleId: string; completedAt: string | null } | undefined
        >
      ).detail;
      if (record?.articleId === articleId) {
        revision.current += 1;
        if (!record.completedAt) manualOverride.current = true;
        setComplete(Boolean(record.completedAt));
      }
      if (!record && account === false) {
        try {
          const next = readSeriesProgressIds(window.localStorage).has(articleId);
          if (complete && !next) manualOverride.current = true;
          revision.current += 1;
          setDisabled(isSeriesProgressDisabled(window.localStorage));
          setComplete(next);
        } catch {
          /* Storage unavailable. */
        }
      }
    };
    const refresh = () => setRetry((n) => n + 1);
    window.addEventListener("wise-reading-progress-changed", changed);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("wise-reading-progress-changed", changed);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [account, articleId, complete]);

  const saveCompletion = useCallback(async (next: boolean, automatic = false) => {
    if (saving.current || account === null) return;
    const body = bodyRef.current;
    saving.current = true;
    revision.current += 1;
    setBusy(true);
    setMessage("");
    automaticFailed.current = false;
    try {
      if (account) {
        const record = await saveAccountReadingProgress(
          articleId,
          next ? "complete" : "uncomplete",
        );
        if (Boolean(record.completedAt) !== next) throw new Error("服务器未确认阅读状态，请重试。");
        setComplete(next);
      } else {
        if (isSeriesProgressDisabled(window.localStorage)) {
          setDisabled(true);
          return;
        }
        const ids = readSeriesProgressIds(window.localStorage);
        if (next) ids.add(articleId);
        else ids.delete(articleId);
        writeSeriesProgressIds(ids, window.localStorage);
        if (readSeriesProgressIds(window.localStorage).has(articleId) !== next) {
          throw new Error("浏览器未保存阅读进度，请重试或登录同步。");
        }
        window.dispatchEvent(new CustomEvent("wise-reading-progress-changed"));
        setComplete(next);
      }
      if (automatic && body?.isConnected && body === bodyRef.current) {
        toast.success("已自动标记为已读");
      }
    } catch (error) {
      automaticFailed.current = automatic;
      setMessage(
        error instanceof Error ? error.message : "进度未保存，请重试。",
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }, [account, articleId, bodyRef]);

  useEffect(() => {
    if (!traversed || complete || busy || account === null || (!account && disabled)) return;
    if (automaticAttempted.current || manualOverride.current) return;
    automaticAttempted.current = true;
    void saveCompletion(true, true);
  }, [account, busy, complete, disabled, saveCompletion, traversed]);

  function toggle() {
    manualOverride.current = true;
    void saveCompletion(!complete);
  }

  function retryProgress() {
    if (automaticFailed.current && !manualOverride.current) automaticAttempted.current = false;
    setRetry((n) => n + 1);
  }
  return (
    <section
      data-reading-chrome
      data-article-end
      aria-label="文章阅读状态"
      className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-amber-200/80 pt-5 text-sm dark:border-amber-800/60"
    >
      <div>
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
          本文结束
        </p>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {account ? (
            <>
              已读状态同步至
              <Link
                className="ml-1 text-amber-700 dark:text-amber-300"
                href="/account?tab=progress"
              >
                我的阅读进度
              </Link>
            </>
          ) : account === false ? (
            disabled ? (
              "本机进度已关闭，可在系列目录中重新开启。"
            ) : (
              "当前保存在此浏览器；登录后阅读可同步到账户。"
            )
          ) : message ? (
            "进度暂时无法读取，请重试。"
          ) : (
            "正在读取账户进度…"
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || account === null || (!account && disabled)}
        aria-pressed={complete}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
      >
        {complete && <Check className="h-4 w-4" />}
        {busy ? "正在保存…" : complete ? "已读完 · 取消标记" : "标记为已读"}
      </button>
      {message && (
        <div
          className="w-full text-xs text-amber-800 dark:text-amber-300"
          role="status"
        >
          {message}
          <button
            className="ml-3 underline"
            onClick={retryProgress}
          >
            重试
          </button>
        </div>
      )}
    </section>
  );
}
