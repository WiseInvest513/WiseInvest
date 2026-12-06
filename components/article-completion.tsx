"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2 } from "lucide-react";
import {
  fetchAccountReadingProgress,
  saveAccountReadingProgress,
} from "@/lib/article-reading-progress-client";
import {
  isSeriesProgressDisabled,
  readSeriesProgressIds,
  writeSeriesProgressIds,
} from "@/lib/article-series-progress";

export function ArticleCompletion({ articleId }: { articleId: string }) {
  const [complete, setComplete] = useState(false);
  const [account, setAccount] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setAccount(null);
    setMessage("");
    fetchAccountReadingProgress()
      .then((records) => {
        if (!active) return;
        setAccount(records !== null);
        if (records) {
          setComplete(
            Boolean(
              records.find((r) => r.articleId === articleId)?.completedAt,
            ),
          );
          // Opening is only a visit. Completion always requires the reader's action.
          void saveAccountReadingProgress(articleId, "visit").catch(() => {
            if (active) setMessage("本次阅读记录未保存，请稍后重试。");
          });
        } else {
          try {
            setComplete(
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
      if (record?.articleId === articleId)
        setComplete(Boolean(record.completedAt));
      if (!record && account === false) {
        try {
          setDisabled(isSeriesProgressDisabled(window.localStorage));
          setComplete(
            readSeriesProgressIds(window.localStorage).has(articleId),
          );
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
  }, [account, articleId]);
  async function toggle() {
    if (busy || account === null) return;
    setBusy(true);
    setMessage("");
    try {
      if (account) {
        const record = await saveAccountReadingProgress(
          articleId,
          complete ? "uncomplete" : "complete",
        );
        setComplete(Boolean(record.completedAt));
      } else {
        if (isSeriesProgressDisabled(window.localStorage)) {
          setDisabled(true);
          return;
        }
        const ids = readSeriesProgressIds(window.localStorage);
        if (complete) ids.delete(articleId);
        else ids.add(articleId);
        writeSeriesProgressIds(ids, window.localStorage);
        window.dispatchEvent(new CustomEvent("wise-reading-progress-changed"));
        setComplete(!complete);
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "进度未保存，请重试。",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      data-reading-chrome
      aria-label="文章阅读状态"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200/70 bg-white/75 p-4 text-sm dark:border-amber-900/50 dark:bg-slate-900/70"
    >
      <div>
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4 text-amber-600" />
          {complete ? "这篇已经读完了" : "读完这篇，留下一个学习脚印"}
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
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50 dark:border-amber-800 dark:text-amber-300"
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
            onClick={() => setRetry((n) => n + 1)}
          >
            重试
          </button>
        </div>
      )}
    </section>
  );
}
