import { ticks } from "./ticks";

// Project public snapshots field by field. A missing source must not discard
// the other feeds or turn unavailable observations into zeros.
type Row = Record<string, unknown>;

export function row(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

export function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.map(row) : [];
}

export async function snapshot(path: string) {
  const payload = await ticks<unknown>(path).catch(() => null);
  const envelope = row(payload);
  return { data: row(envelope.data), status: envelope.status,
    checkedAt: timestamp(envelope.checked_at) };
}

export function finite(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return Number.isFinite(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}

export function timestamp(value: unknown, scheduled = false) {
  if (typeof value !== "string" || !validDate(value.slice(0, 10))
    || !/T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && (scheduled || ms <= Date.now() + 60_000) ? value : null;
}
