"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Check, Copy, Download, ImageDown, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { CalendarEvent } from "@/lib/calendar-events";
import styles from "./week-actions.module.css";

type WeekActionsProps = {
  start: string;
  end: string;
  events: CalendarEvent[];
  isHistorical: boolean;
};

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type WeekImage = { blob: Blob; url: string };

function WeekImagePreview({ image, start, end }: { image: WeekImage; start: string; end: string }) {
  const [zoom, setZoom] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "pending" | "copied" | "failed">("idle");

  async function copyImage() {
    setCopyState("pending");
    try {
      // Keep the write in the click handler so browsers retain the user gesture.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": image.blob })]);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <>
      <header className={styles.toolbar}>
        <div>
          <DialogTitle>市场大事件周历</DialogTitle>
          <DialogDescription role="status" data-copy={copyState}>
            {copyState === "failed" ? "复制失败，请允许剪贴板访问后重试，或右键、长按图片复制。"
              : copyState === "copied" ? "图片已复制，可以直接粘贴。"
              : "优先展示重点事件 · PNG 宽 2200 像素"}
          </DialogDescription>
        </div>
        <div className={styles.buttons}>
          <button className={styles.primary} type="button" onClick={copyImage} disabled={copyState === "pending"}>
            {copyState === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            {copyState === "pending" ? "复制中…" : "复制图片"}
          </button>
          <a href={image.url} download={`wise-market-week-${start}.png`} className={styles.secondary}>
            <Download size={16} aria-hidden />下载 PNG
          </a>
          <button className={styles.secondary} type="button" onClick={() => setZoom(value => !value)}>
            {zoom ? <ZoomOut size={16} aria-hidden /> : <ZoomIn size={16} aria-hidden />}
            {zoom ? "适应窗口" : "放大查看"}
          </button>
        </div>
      </header>
      <div className={styles.preview} data-zoom={zoom} tabIndex={0}>
        <img src={image.url} alt={`${start} 至 ${end} 市场大事件周历`} />
      </div>
    </>
  );
}

export function WeekActions({ start, end, events, isHistorical }: WeekActionsProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [imagePending, setImagePending] = useState(false);
  const [preview, setPreview] = useState<WeekImage | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function exportImage() {
    setImagePending(true);
    setMessage("");
    try {
      const { makeWeekImage } = await import("./week-export");
      const image = await makeWeekImage(start, end, events, isHistorical);
      if (!image) throw new Error("Unable to render calendar image");
      setPreview({ blob: image, url: URL.createObjectURL(image) });
    } catch {
      setMessage("暂时无法生成图片，请重试。");
    } finally {
      setImagePending(false);
    }
  }

  async function exportReminders() {
    try {
      const { makeWeekCalendar } = await import("./week-export");
      const calendar = makeWeekCalendar(events);
      if (!calendar) {
        setMessage("本期暂无可导入的提醒。");
        return;
      }
      download(new Blob([calendar], { type: "text/calendar;charset=utf-8" }), `wise-market-reminders-${start}.ics`);
      setMessage("导入个人日历后，请开启通知。优先在公布前一晚北京时间 20:00 提醒。");
    } catch {
      setMessage("暂时无法生成日历提醒，请重试。");
    }
  }

  if (events.length === 0) return null;

  return (
    <div className={styles.actions}>
      <div className={styles.buttons}>
        <button type="button" ref={trigger} className={styles.primary} aria-haspopup="dialog" onClick={exportImage} disabled={imagePending}>
          <ImageDown size={16} aria-hidden="true" />
          {imagePending ? "正在生成…" : "导出预览图"}
        </button>
        {!isHistorical && (
          <button type="button" className={styles.secondary} onClick={exportReminders}
            title="仅导入尚未公布且有明确时间的重点事件，优先在公布前一晚北京时间 20:00 提醒">
            <CalendarPlus size={16} aria-hidden="true" />
            下载提醒日历
          </button>
        )}
      </div>
      <p role="status" className={styles.status}>{message}</p>
      <Dialog open={Boolean(preview)} onOpenChange={open => { if (!open) setPreview(null); }}>
        <DialogContent closeLabel="关闭预览" className={styles.dialog}
          onCloseAutoFocus={event => {
            event.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}>
          {preview && <WeekImagePreview image={preview} start={start} end={end} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
