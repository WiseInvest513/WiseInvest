"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Info, Landmark, ReceiptText, X } from "lucide-react";
import type { Perks2FeeDetails } from "../data";
import styles from "./fee-details-dialog.module.css";

export function FeeDetailsDialog({
  details,
  productTitle,
  variant = "inline",
}: {
  details: Perks2FeeDetails;
  productTitle: string;
  variant?: "inline" | "panel";
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={variant === "panel" ? styles.panelTrigger : styles.inlineTrigger}
        >
          <ReceiptText className={variant === "panel" ? "h-5 w-5" : "h-3 w-3"} aria-hidden="true" />
          费率详情
        </button>
      </Dialog.Trigger>

      {/* Escape the cards' transform / backdrop-filter containing blocks. */}
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog}>
          <header className={styles.header}>
            <span className={styles.brandIcon}><Landmark size={22} strokeWidth={1.6} aria-hidden="true" /></span>
            <div className={styles.heading}>
              <p className={styles.eyebrow}>{productTitle}</p>
              <Dialog.Title className={styles.title}>{details.title}</Dialog.Title>
              <Dialog.Description className={styles.subtitle}>{details.subtitle ?? "查看各类交易费率与适用条件。"}</Dialog.Description>
            </div>
            <Dialog.Close className={styles.close} aria-label="关闭费率详情">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>
          </header>

          <div className={styles.body} role="region" aria-label="费率明细内容" tabIndex={0}>
            {details.highlight && (
              <section className={styles.highlight} aria-label="开户权益">
                <div className={styles.highlightHeading}>
                  <h3>{details.highlight.label}</h3>
                  <span className={styles.productTag}>{details.highlight.value}</span>
                </div>
                {details.highlight.note && <p>{details.highlight.note}</p>}
              </section>
            )}

            <section aria-label="各类交易费率" className={styles.rates}>
              <div className={styles.columnLabels} aria-hidden="true"><span>交易品种</span><span>费率与适用条件</span></div>
              <dl>
                {details.rows.map((row, index) => (
                  <div key={`${row.label}-${index}`} className={styles.row} data-featured={Boolean(row.badge)}>
                    <dt>
                      <span>{row.label}</span>
                      {row.badge && <span className={styles.badge}>{row.badge}</span>}
                    </dt>
                    <dd>
                      <strong>{row.value}</strong>
                      {row.note && <span className={styles.note}>{row.note}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {details.notice && <p className={styles.notice}><Info size={16} aria-hidden="true" /><span>{details.notice}</span></p>}
          </div>

          <footer className={styles.footer}>
            <Dialog.Close className={styles.done}>关闭</Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
