import QRCode from "qrcode";
import { cleanExportText, fitExportParagraph, getExportBlocks, wrapExportText } from "./content";

export type ExportMode = "standard" | "extended";
export type ExportCardParams = {
  articleUrl: string; title: string; summary: string; date: string;
  readTime: number; categoryName: string; content: string; mode: ExportMode;
};
const FONT = '"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif';
const INK = "#172338", MUTED = "#7b8088", GOLD = "#aa8852", RULE = "#e6e7e9";
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => reject(new Error("图片加载超时，请重试。")), 15000);
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error("品牌标识加载失败，请重试。")); };
    image.src = src;
  });
}

export async function renderArticleCard(params: ExportCardParams): Promise<string> {
  const width = 1080, pad = 80, textWidth = width - pad * 2;
  const [signature, qr] = await Promise.all([
    loadImage("/images/brand/wise-invest-signature.png"),
    QRCode.toDataURL(params.articleUrl, { width: 360, margin: 4, errorCorrectionLevel: "M", color: { dark: INK, light: "#ffffff" } }).then(loadImage),
    document.fonts.ready,
  ]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前浏览器无法生成图片。");
  const font = (size: number, weight = 400) => { ctx.font = `${weight} ${size}px ${FONT}`; };
  const wrap = (value: string, size: number, weight = 400) => {
    font(size, weight);
    return wrapExportText(value, textWidth, text => ctx.measureText(text).width);
  };
  const title = cleanExportText(params.title);
  let titleSize = 60;
  while (wrap(title, titleSize, 650).length > 4 && titleSize > 32) titleSize -= 2;
  const titleLines = wrap(title, titleSize, 650);
  const metaLines = wrap([params.categoryName, params.date.replace(/-/g, "."), `约 ${params.readTime} 分钟阅读`].filter(Boolean).join("   /   "), 22);
  const titleY = 82;
  const metadataY = titleY + titleLines.length * titleSize * 1.35 + 24;
  const dividerY = metadataY + metaLines.length * 34 + 32;
  const bodyY = dividerY + 46;
  const bodyLimit = params.mode === "standard" ? 1120 : 1760;
  const layout: { lines: string[]; y: number; size: number; lineHeight: number; color: string; weight: number }[] = [];
  const blocks = getExportBlocks(params.content);
  let y = bodyY, truncated = false;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const heading = block.type === "heading", reference = block.type === "reference";
    const size = heading ? 30 : reference ? 23 : 30;
    const lineHeight = heading ? 46 : reference ? 38 : 53;
    const weight = heading ? 600 : 400;
    const gap = heading ? 22 : reference ? 25 : 32;
    if (heading && layout.length) y += 14;
    const available = Math.floor((bodyY + bodyLimit - y) / lineHeight);
    let lines = wrap(block.text, size, weight);
    // Never leave an orphan section heading at the foot of the excerpt.
    if (available < (heading ? lines.length + 3 : 1)) { truncated = true; break; }
    if (lines.length > available) {
      const fitted = fitExportParagraph(block.text, available, text => wrap(text, size, weight));
      if (fitted) lines = wrap(fitted, size, weight);
      else { truncated = true; break; }
      truncated = true;
    }
    layout.push({ lines, y, size, lineHeight, weight, color: reference ? MUTED : INK });
    y += lines.length * lineHeight + gap;
    if (truncated) break;
  }
  // An unusually long opening sentence should still export readable content.
  if (!layout.some(item => item.weight === 400)) {
    const first = blocks.find(block => block.type === "paragraph");
    if (first) {
      const lines = wrap(first.text, 30).slice(0, Math.max(1, Math.floor((bodyY + bodyLimit - y) / 53)));
      if (lines.length) {
        lines[lines.length - 1] = Array.from(lines[lines.length - 1]).slice(0, -1).join("") + "…";
        layout.push({ lines, y, size: 30, lineHeight: 53, color: INK, weight: 400 });
        y += lines.length * 53 + 32; truncated = true;
      }
    }
  }
  const footerY = y + 62, height = Math.ceil(footerY + 224);
  canvas.width = width * 2; canvas.height = height * 2;
  ctx.scale(2, 2); ctx.textBaseline = "top";
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height);
  const text = (value: string, x: number, top: number, size: number, color = INK, weight = 400) => {
    font(size, weight); ctx.fillStyle = color; ctx.fillText(value, x, top);
  };
  const rule = (top: number) => { ctx.fillStyle = RULE; ctx.fillRect(pad, top, textWidth, 1); };
  ctx.fillStyle = GOLD; ctx.fillRect(pad, 48, 42, 3);
  titleLines.forEach((line, i) => text(line, pad, titleY + i * titleSize * 1.35, titleSize, INK, 650));
  metaLines.forEach((line, i) => text(line, pad, metadataY + i * 34, 22, MUTED));
  rule(dividerY);
  for (const item of layout) item.lines.forEach((line, i) => text(line, pad, item.y + i * item.lineHeight, item.size, item.color, item.weight));
  text(truncated ? "正文节选 · 未完内容请扫码继续阅读" : "以上为正文文字 · 图片与完整排版请扫码查看", pad, footerY - 38, 21, MUTED);
  rule(footerY);
  // Export-specific placement requested by the user: signature belongs at the bottom.
  const signatureWidth = 228, signatureHeight = signatureWidth * signature.naturalHeight / signature.naturalWidth;
  ctx.save(); ctx.beginPath(); ctx.roundRect(pad, footerY + 42, signatureWidth, signatureHeight, signatureHeight * 0.2); ctx.clip();
  ctx.drawImage(signature, pad, footerY + 42, signatureWidth, signatureHeight); ctx.restore();
  text(new URL(params.articleUrl).hostname.replace(/^www\./, ""), pad, footerY + 127, 22, MUTED);
  const qrSize = 148, qrX = width - pad - qrSize;
  ctx.drawImage(qr, qrX, footerY + 24, qrSize, qrSize);
  text("扫码阅读全文", qrX + 8, footerY + 177, 20, MUTED);
  return canvas.toDataURL("image/png");
}
