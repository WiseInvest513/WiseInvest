"use client";

import { perkTargets } from "@/lib/perk-targets";
import { sendProduct } from "@/lib/directory-events";
import { useState, type ReactNode } from "react";
import { BookOpen, Copy, ExternalLink, Sparkles, X } from "lucide-react";
import type { Perks2Product } from "../data";
import { getSafeExternalUrl } from "@/lib/security/external-links";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { isWiseInvestHref } from "@/lib/content-access";
import styles from "./section-intro.module.css";

const isExternalUrl = (url: string) => (url.startsWith("http://") || url.startsWith("https://")) && !isWiseInvestHref(url);

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const trusted = event.nativeEvent.isTrusted;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        if (!document.execCommand("copy")) return;
      } catch { return; }
      finally { textarea.remove(); }
    }
    if (trusted) sendProduct(button, "copy");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      data-copied={copied}
      className={styles.compactAction}
    >
      <Copy className="h-3.5 w-3.5" />
      {copied ? "已复制" : "复制"}
    </button>
  );
}

function LinkButton({
  href,
  children,
  variant = "light",
}: {
  href: string;
  children: ReactNode;
  variant?: "light" | "dark";
}) {
  const className = `${variant === "dark" ? styles.primaryAction : styles.secondaryAction} flex-1`;

  if (isExternalUrl(href)) {
    return (
      <a data-perk-action={variant === "dark" ? "register" : "tutorial"} href={getSafeExternalUrl(href)} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }

  return (
    <ProtectedContentLink data-perk-action={variant === "dark" ? "register" : "tutorial"} href={href} className={className}>
      {children}
    </ProtectedContentLink>
  );
}

type ComparisonProduct = Pick<Perks2Product,
  "id" | "title" | "recommendationText" | "description" | "code" | "highlightValue"
  | "benefit" | "badge" | "tutorialLink" | "registerLink"
>;

export function CexComparisonDialog({ products }: { products: ComparisonProduct[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`px-4 ${styles.secondaryAction}`}
      >
        <Sparkles className="h-4 w-4" />
        对比交易所
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/35 px-4 py-6 backdrop-blur-sm">
          <section className={`max-h-[calc(100dvh-3rem)] w-full max-w-6xl overflow-y-auto rounded-2xl border p-4 shadow-[0_28px_80px_rgba(15,23,42,0.24)] ${styles.dialogSurface}`}>
            <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 md:flex-row md:items-start md:justify-between">
              <div>
                <div className={`gap-2 ${styles.statusPill}`}>
                  <Sparkles className="h-3.5 w-3.5" />
                  CEX 对比
                </div>
                <h2 className="mt-3 text-xl font-black text-slate-950 dark:text-white">
                  交易所注册入金怎么选
                </h2>
                <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
                  新手优先看注册、KYC、C2C 入金、现货交易、返佣绑定和后续链上钱包衔接。活动权益以交易所页面显示为准。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={`h-9 w-9 shrink-0 ${styles.compactAction}`}
                aria-label="关闭对比表"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={`overflow-x-auto ${styles.dialogTable}`}>
              <table className="min-w-[880px] w-full border-separate border-spacing-0 text-left text-sm">
                <thead>
                  <tr className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-400">
                    {["交易所", "适合场景", "邀请码", "核心权益", "推荐理由", "操作"].map((header) => (
                      <th key={header} className="border-b border-slate-200 px-3 py-3 dark:border-slate-800">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr data-perk-product={product.id} key={product.id} className="align-top">
                      <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                        <div className="font-black text-slate-950 dark:text-white">{product.title}</div>
                        <div className={`mt-1 text-xs font-bold ${styles.blueText}`}>{product.recommendationText}</div>
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {product.description}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="max-w-[150px] truncate rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-black tracking-[0.06em] text-slate-950 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                            {product.code ?? "无需填写"}
                          </span>
                          {product.code && <CopyCodeButton code={product.code} />}
                        </div>
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        <span className={`font-bold ${styles.warmText}`}>{product.highlightValue}</span>
                        <span className="ml-1">{product.benefit}</span>
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {product.badge ?? "补充选择"}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                        <div className="flex min-w-[160px] flex-col gap-2">
                          {perkTargets(product).tutorial && product.tutorialLink && (
                            <LinkButton href={product.tutorialLink}>
                              <BookOpen className="h-4 w-4" />
                              教程
                            </LinkButton>
                          )}
                          {perkTargets(product).register && <LinkButton href={product.registerLink} variant="dark">
                            注册
                            <ExternalLink className="h-4 w-4" />
                          </LinkButton>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
