import type { CalendarEvent, CalendarEventCategory, CalendarEventImpact } from "@/lib/calendar-events";

const minute = 60_000;
const day = 24 * 60 * minute;
const exactTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function beijingTimestamp(date: string, time: string) {
  return Date.parse(`${date}T${time}:00+08:00`);
}

function calendarTimestamp(timestamp: number) {
  return new Date(timestamp).toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function escapeCalendarText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[,;]/g, "\\$&");
}

// iCalendar counts UTF-8 bytes, including the space used to continue a folded line.
function foldCalendarLine(line: string) {
  const utf8 = new TextEncoder();
  let output = "";
  let bytes = 0;
  for (const character of line) {
    const characterBytes = utf8.encode(character).length;
    if (bytes + characterBytes > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += character;
    bytes += characterBytes;
  }
  return output;
}

export function makeWeekCalendar(events: CalendarEvent[], now = Date.now()) {
  const stamp = calendarTimestamp(now);
  const focus = events.filter(event => event.impact === "high");
  const entries = (focus.length ? focus : events).flatMap((event) => {
    if (!exactTime.test(event.time)) return [];
    const release = beijingTimestamp(event.date, event.time);
    if (!Number.isFinite(release) || release <= now) return [];

    const evening = beijingTimestamp(event.date, "20:00");
    const reminder = [evening - day, evening, release - 30 * minute]
      .find((candidate) => candidate > now && candidate < release);
    const alarm = reminder === undefined ? [] : [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeCalendarText(event.title)}`,
      `TRIGGER:-PT${(release - reminder) / minute}M`,
      "END:VALARM",
    ];

    return [[
      "BEGIN:VEVENT",
      `UID:${encodeURIComponent(event.id)}@wise-invest.org`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${calendarTimestamp(release)}`,
      `SUMMARY:${escapeCalendarText(event.title)}`,
      `DESCRIPTION:${escapeCalendarText(event.description)}`,
      ...alarm,
      "END:VEVENT",
    ]];
  });

  if (entries.length === 0) return null;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wise Invest//Market Calendar//ZH",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Wise Invest 市场关注日历",
    ...entries.flat(),
    "END:VCALENDAR",
    "",
  ].map(foldCalendarLine).join("\r\n");
}

const categoryColors = {
  经济数据: { ink: "#214EB9", stripe: "#376CFA" },
  宏观: { ink: "#8C5300", stripe: "#F5AC0A" },
  美股财报: { ink: "#067354", stripe: "#0AA67A" },
} satisfies Record<CalendarEventCategory, { ink: string; stripe: string }>;

const impactColors = {
  high: { label: "重要", tint: "#FFE8EB", ink: "#AD1930", accent: "#ED3853" },
  medium: { label: "中等", tint: "#FFF5D9", ink: "#895000", accent: "#EFA319" },
  low: { label: "低影响", tint: "#E0F7EE", ink: "#006448", accent: "#09A47A" },
} satisfies Record<CalendarEventImpact, { label: string; tint: string; ink: string; accent: string }>;

const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const priority = { high: 0, medium: 1, low: 2 };
const posterWidth = 1100;
const margin = 20;
const innerWidth = posterWidth - margin * 2;
const ink = "#15233F";
const muted = "#465676";
const typeface = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';

function shortDate(date: string) {
  return date.slice(5).replace("-", "/");
}

// Input is already ordered by the site's calendar, including 盘前 and 盘后.
// Reserve space for each category after the high-impact events, then restore day order.
export function posterDays(events: CalendarEvent[]) {
  const byDate = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const entries = byDate.get(event.date);
    if (entries) entries.push(event);
    else byDate.set(event.date, [event]);
  }
  return Array.from(byDate, ([date, entries]) => {
    const ranked = [...entries].sort((a, b) => priority[a.impact] - priority[b.impact]);
    const picks = new Set(ranked.filter(event => event.impact === "high"));
    for (const event of ranked) {
      if (picks.size >= 6) break;
      if (![...picks].some(pick => pick.category === event.category)) picks.add(event);
    }
    for (const event of ranked) {
      if (picks.size >= 6) break;
      picks.add(event);
    }
    return { date, total: entries.length, entries: entries.filter(event => picks.has(event)) };
  });
}

type Context = CanvasRenderingContext2D;

function write(context: Context, value: string, x: number, y: number, size: number,
  color = ink, weight = 600, align: CanvasTextAlign = "left") {
  context.font = `${weight} ${size}px ${typeface}`;
  context.textAlign = align;
  context.fillStyle = color;
  context.fillText(value, x, y);
}

function wrap(context: Context, value: string, size: number, weight: number, width: number) {
  context.font = `${weight} ${size}px ${typeface}`;
  const lines: string[] = [];
  let line = "";
  // Keep tickers, numbers and Latin words together when wrapping Chinese headlines.
  for (const token of value.match(/(?:（[^（）]{1,12}）|[\w.'-]+|.)[，、。；：）？！]*/gu) ?? []) {
    if (line && context.measureText(line + token).width > width) {
      lines.push(line.trim());
      line = "";
    }
    line += token;
  }
  if (line) lines.push(line.trim());
  return lines;
}

function balancedLines(context: Context, text: string, size: number, weight: number, width: number) {
  const lines = wrap(context, text, size, weight, width);
  if (lines.length === 1 || context.measureText(lines.at(-1) ?? "").width > width / 2) return lines;
  const balancedWidth = context.measureText(text).width / lines.length + size;
  const balanced = wrap(context, text, size, weight, Math.min(width, balancedWidth));
  return balanced.length <= lines.length ? balanced : lines;
}

function headline(context: Context, event: CalendarEvent, size: number, width: number) {
  const lines = balancedLines(context, event.title, size, 600, width);
  if (lines.length === 1) return lines;
  const company = event.category === "美股财报" && event.title.match(/^(.+?（[A-Z.-]+）)\s*(.+)$/u);
  if (company) {
    return [
      ...wrap(context, company[1], size, 600, width),
      ...wrap(context, company[2], size, 600, width),
    ];
  }
  return lines;
}

async function loadBrandImage(filename: string) {
  const image = new Image();
  image.src = `/images/brand/${filename}`;
  await image.decode();
  return image;
}

function drawHeader(context: Context, images: HTMLImageElement[], start: string, end: string, historical: boolean) {
  const [icon, wordmark, signature] = images;
  context.drawImage(icon, margin, 32, 31, 31);
  context.drawImage(wordmark, margin + 41, 36, 154, 154 * wordmark.naturalHeight / wordmark.naturalWidth);
  write(context, historical ? "往期市场大事件" : "本周大事件预览", posterWidth / 2, 45, 30, ink, 800, "center");
  const range = start.slice(0, 4) === end.slice(0, 4)
    ? `${start.slice(0, 4)} · ${shortDate(start)} – ${shortDate(end)}`
    : `${start} – ${end}`;
  write(context, `${range}  ·  北京时间`, posterWidth / 2, 71, 14, muted, 500, "center");

  const width = posterWidth * 0.16;
  const height = width * signature.naturalHeight / signature.naturalWidth;
  const x = posterWidth - margin - width;
  context.save();
  context.beginPath();
  context.roundRect(x, 22, width, height, height * 0.2);
  context.clip();
  context.drawImage(signature, x, 22, width, height);
  context.restore();
}

function layoutFocus(context: Context, events: CalendarEvent[], selected: CalendarEvent[]) {
  const items = (Object.keys(categoryColors) as CalendarEventCategory[]).flatMap(category => {
    const group = selected.filter(event => event.category === category);
    if (!group.length) return [];
    const lead = group.find(event => event.impact === "high") ?? group[0];
    return [{ category, lead, count: events.filter(event => event.category === category).length }];
  });
  const gap = 9;
  const width = (innerWidth + gap) / items.length - gap;
  const cards = items.map(({ category, lead, count }) => {
    const title = balancedLines(context, lead.title, 16, 700, width - 28);
    const copy = balancedLines(context, lead.description, 12, 500, width - 28);
    return { category, lead, count, title, copy, height: 48 + title.length * 21 + copy.length * 17 };
  });
  const height = Math.max(...cards.map(card => card.height));
  return { cards, gap, width, height };
}

function drawFocus(context: Context, layout: ReturnType<typeof layoutFocus>, top: number) {
  const { cards, gap, width, height } = layout;
  cards.forEach(({ category, lead, count, title, copy }, index) => {
    const x = margin + index * (width + gap);
    const colors = categoryColors[category];
    context.fillStyle = "#FFF";
    context.fillRect(x, top, width, height);
    context.fillStyle = colors.stripe;
    context.fillRect(x, top, width, 3);
    write(context, `${category} · ${count} 项`, x + 14, top + 24, 13, colors.ink, 700);
    write(context, `${shortDate(lead.date)}  ${lead.time}`, x + width - 14, top + 24, 12, colors.ink, 600, "right");
    title.forEach((line, row) => write(context, line, x + 14, top + 49 + row * 21, 16, ink, 700));
    const textY = top + 50 + title.length * 21;
    copy.forEach((line, row) => write(context, line, x + 14, textY + row * 17, 12, muted, 500));
  });
}

function drawLegend(context: Context, selected: CalendarEvent[], total: number, top: number) {
  write(context, `图内 ${selected.length} 项  ·  全周收录 ${total} 项`, margin, top + 30, 14, ink, 700);
  const levels = Object.keys(impactColors) as CalendarEventImpact[];
  const chipWidth = 113;
  const gap = 8;
  const start = posterWidth - margin - levels.length * (chipWidth + gap) + gap;
  write(context, "图中影响程度", start - 14, top + 30, 13, muted, 600, "right");
  levels.forEach((level, index) => {
    const colors = impactColors[level];
    const count = selected.filter(event => event.impact === level).length;
    const x = start + index * (chipWidth + gap);
    context.fillStyle = colors.tint;
    context.beginPath();
    context.roundRect(x, top + 11, chipWidth, 28, 6);
    context.fill();
    context.fillStyle = colors.accent;
    context.beginPath();
    context.arc(x + 13, top + 25, 4, 0, Math.PI * 2);
    context.fill();
    write(context, colors.label, x + 24, top + 30, 13, colors.ink, 700);
    write(context, `${count} 项`, x + chipWidth - 10, top + 30, 13, colors.ink, 700, "right");
  });
}

function layoutDays(context: Context, days: ReturnType<typeof posterDays>) {
  const width = innerWidth / days.length;
  const fontSize = days.length > 5 ? 13 : 15;
  const columns = days.map(day => ({
    ...day,
    rows: day.entries.map(event => ({
      event,
      lines: headline(context, event, fontSize, width - 24),
    })),
  }));
  const rowCount = Math.max(...columns.map(column => column.rows.length));
  const rowHeights = Array.from({ length: rowCount }, (_, row) => {
    const lineCount = Math.max(...columns.map(column => column.rows[row]?.lines.length ?? 0));
    return 40 + lineCount * (fontSize + 4);
  });
  const bodyHeight = rowHeights.reduce((total, height) => total + height, 0);
  const headerHeight = 42;
  return { columns, width, fontSize, rowHeights, headerHeight, bodyHeight };
}

// Match the earnings calendar's watermark, including when a short week has only one row.
function drawWatermark(context: Context, top: number, height: number) {
  context.save();
  context.font = "700 154px Georgia, serif";
  context.letterSpacing = "3.85px";
  context.textAlign = "center";
  context.fillStyle = "rgba(49, 72, 103, 0.09)";
  const text = "WiseInvest";
  const metrics = context.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent;
  const descent = metrics.actualBoundingBoxDescent;
  const scale = Math.min(innerWidth * 0.87 / metrics.width, height * 0.82 / (ascent + descent));
  context.translate(posterWidth / 2, top + height / 2);
  context.scale(scale, scale);
  context.fillText(text, 0, (ascent - descent) / 2);
  context.restore();
}

function drawDayColumns(context: Context, layout: ReturnType<typeof layoutDays>, top: number) {
  const { columns, width, fontSize, rowHeights, headerHeight, bodyHeight } = layout;
  context.fillStyle = "#FFF";
  context.fillRect(margin, top, innerWidth, bodyHeight + headerHeight);
  context.fillStyle = ink;
  context.fillRect(margin, top, innerWidth, headerHeight);

  // Paint only occupied cells. The watermark sits above the tints and behind the text.
  columns.forEach(({ rows }, column) => {
    let y = top + headerHeight;
    rows.forEach(({ event }, index) => {
      context.fillStyle = impactColors[event.impact].tint;
      context.fillRect(margin + column * width + 1, y + 1, width - 2, rowHeights[index] - 2);
      y += rowHeights[index];
    });
  });
  drawWatermark(context, top + headerHeight, bodyHeight);
  columns.forEach(({ date, rows, total }, column) => {
    const x = margin + column * width;
    const weekday = weekdays[new Date(date).getUTCDay()];
    write(context, shortDate(date), x + 11, top + 28, 19, "#FFF", 750);
    write(context, weekday, x + 67, top + 27, 12, "#D2DEFF");
    write(context, `${total} 项`, x + width - 10, top + 27, 12, "#FFF", 500, "right");
    let y = top + headerHeight;
    rows.forEach(({ event, lines }, index) => {
      const colors = impactColors[event.impact];
      const compact = width < 175;
      const metaSize = compact ? 10 : 12;
      const labelX = x + (compact ? 9 : 12);
      context.fillStyle = colors.accent;
      context.beginPath();
      context.arc(labelX + 3, y + 18, 3.5, 0, Math.PI * 2);
      context.fill();
      write(context, colors.label, labelX + 11, y + 22, metaSize, colors.ink, 750);
      const categoryX = labelX + 11 + context.measureText(colors.label).width + (compact ? 6 : 10);
      write(context, event.category, categoryX, y + 22, metaSize, muted, 550);
      write(context, event.time, x + width - (compact ? 8 : 12), y + 22, metaSize + 1, ink, 700, "right");
      lines.forEach((line, lineIndex) => {
        write(context, line, x + 12, y + 31 + fontSize + lineIndex * (fontSize + 4), fontSize);
      });
      y += rowHeights[index];
    });
    if (column) {
      context.fillStyle = "#3F5070";
      context.fillRect(x, top, 1, headerHeight);
    }
  });
}

export async function makeWeekImage(start: string, end: string, events: CalendarEvent[], isHistorical: boolean) {
  if (!events.length) return null;
  const images = await Promise.all(["wise-orbit-icon-512.png", "wise-invest-wordmark.svg", "wise-invest-signature.png"].map(loadBrandImage));
  await document.fonts.ready;
  const days = posterDays(events);
  const selected = days.flatMap(day => day.entries);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;

  // Measure with the same fonts used for the final 2× export, including long company names.
  const focus = layoutFocus(context, events, selected);
  const grid = layoutDays(context, days);
  const focusTop = 90;
  const legendTop = focusTop + focus.height;
  const gridTop = legendTop + 50;
  const bottom = gridTop + grid.bodyHeight + grid.headerHeight;
  const height = Math.ceil(bottom + 55);
  canvas.width = posterWidth * 2;
  canvas.height = height * 2;
  context.scale(2, 2);
  context.fillStyle = "#F4F6FB";
  context.fillRect(0, 0, posterWidth, height);
  drawHeader(context, images, start, end, isHistorical);
  drawFocus(context, focus, focusTop);
  drawLegend(context, selected, events.length, legendTop);
  drawDayColumns(context, grid, gridTop);

  context.fillStyle = ink;
  context.fillRect(margin, bottom, innerWidth, 36);
  write(context, "wise-invest.org/market-calendar", margin + 12, bottom + 23, 13, "#FFF");
  write(context, "盘前、盘后指美股交易时段。实际安排以发布机构或公司公告为准。", posterWidth - margin - 12, bottom + 23, 12, "#FFF", 500, "right");
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
}
