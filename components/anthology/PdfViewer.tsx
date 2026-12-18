"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ZoomIn, ZoomOut } from "lucide-react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";
import styles from "@/app/anthology/anthology.module.css";

// The site's frame policy blocks embedded PDF viewers. Render just the visible page,
// keeping the same-origin file endpoint and the standalone browser reader as fallback.
export function PdfViewer({ pdfPath, title }: { pdfPath: string; title?: string }) {
  const url = "/api/pdf?path=" + encodeURIComponent(pdfPath);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    let cancelled = false;
    let task: PDFDocumentLoadingTask | undefined;
    async function open() {
      const runtimeUrl = "/api/anthology/pdf-runtime";
      const lib: typeof import("pdfjs-dist") = await import(/* webpackIgnore: true */ runtimeUrl);
      if (cancelled) return;
      lib.GlobalWorkerOptions.workerSrc = "/api/anthology/pdf-worker";
      task = lib.getDocument({ url, isEvalSupported: false });
      const doc = await task.promise;
      if (cancelled) return;
      const number = Number(new URLSearchParams(window.location.search).get("pdfPage"));
      if (Number.isInteger(number) && number >= 1 && number <= doc.numPages) setPage(number);
      setPdf(doc);
    }
    open().catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; void task?.destroy(); };
  }, [url]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let render: RenderTask | undefined;
    async function draw(doc: PDFDocumentProxy) {
      const sheet = await doc.getPage(page);
      const target = canvas.current;
      if (!target || cancelled) return;
      const size = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({ scale: Math.min(1600 * zoom, 2600) / Math.max(size.width, size.height) });
      target.width = Math.ceil(viewport.width);
      target.height = Math.ceil(viewport.height);
      render = sheet.render({ canvas: target, viewport });
      await render.promise;
      if (cancelled) return;
      setReady(true);
      const content = await sheet.getTextContent().catch(() => null);
      if (!cancelled) setText(content?.items.map(item => "str" in item ? item.str : "").join(" ") ?? "");
    }
    setReady(false);
    setText("");
    draw(pdf).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; render?.cancel(); };
  }, [pdf, page, zoom]);

  function go(number: number) {
    if (!pdf || !Number.isInteger(number) || number < 1 || number > pdf.numPages) return;
    setPage(number);
    scroller.current?.scrollTo(0, 0);
    const location = new URL(window.location.href);
    if (number === 1) location.searchParams.delete("pdfPage");
    else location.searchParams.set("pdfPage", String(number));
    window.history.replaceState(window.history.state, "", location);
  }

  return <section className={styles.pdf} aria-label={title || "PDF 文档"}>
    <div className={styles.pdfTools}>
      {pdf && !error && <>
        <button aria-label="上一页" disabled={page <= 1} onClick={() => go(page - 1)}><ChevronLeft size={18} /></button>
        <form key={page} onSubmit={event => {
          event.preventDefault();
          go(Number(new FormData(event.currentTarget).get("page")));
        }}>
          <input type="number" name="page" min={1} max={pdf.numPages} defaultValue={page} aria-label="PDF 页码" />
          <span> / {pdf.numPages}</span>
        </form>
        <button aria-label="下一页" disabled={page >= pdf.numPages} onClick={() => go(page + 1)}><ChevronRight size={18} /></button>
        <button aria-label="缩小" disabled={zoom === 1} onClick={() => setZoom(zoom - .5)}><ZoomOut size={17} /></button>
        <button aria-label="放大" disabled={zoom === 3} onClick={() => setZoom(zoom + .5)}><ZoomIn size={17} /></button>
      </>}
      <a href={url + "#page=" + page} target="_blank" rel="noopener noreferrer">单独打开 PDF <ExternalLink size={14} /></a>
    </div>
    {error ? <p role="alert">当前浏览器无法预览，请单独打开 PDF 阅读。</p> :
      <div className={styles.pdfPage} ref={scroller} aria-busy={!ready}>
        {!ready && <p role="status">正在打开第 {page} 页…</p>}
        <canvas ref={canvas} aria-label={"第 " + page + " 页"} style={{ width: zoom * 100 + "%", visibility: ready ? "visible" : "hidden" }} />
        <span className="sr-only">{text}</span>
      </div>}
  </section>;
}
