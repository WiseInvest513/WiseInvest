import { cache } from "react";

const ETF_SITE = "https://www.wise-etf.com";

export const homeEtfLinks = {
  site: `${ETF_SITE}/`,
  funds: `${ETF_SITE}/today/qdii-limits`,
  etfs: `${ETF_SITE}/etf?sort=premium&direction=desc`,
};

type Tone = "green" | "red" | "orange" | "neutral";
export type HomeEtfSnapshotStatus = "fresh" | "partial" | "stale" | "unavailable";

type Metric = {
  value: string;
  tone: Tone;
  date?: string;
  navDate?: string;
  asOf?: string;
  navAsOf?: string;
  snapshotStatus: HomeEtfSnapshotStatus;
  available: boolean;
  historical: boolean;
  source: string;
};

export type HomeEtfRow = Metric & { code: string; name: string; href: string };

type Product = {
  code: string;
  name: string;
};

type DailyBoardRow = Record<string, unknown>;
export type HomeEtfGroup = {
  status: HomeEtfSnapshotStatus;
  sourceStatus: HomeEtfSnapshotStatus;
  asOf?: string;
  usingFallback: boolean;
  source: string;
};

// Product identities are curated; amounts always come from a valid public snapshot.
const fundProducts: Product[] = [
  {
    code: "019172",
    name: "摩根纳斯达克 100 指数 A",
  },
  {
    code: "019441",
    name: "万家纳斯达克 100 指数",
  },
  {
    code: "017028",
    name: "国泰标普 500 ETF 联接 A",
  },
];

const etfProducts: Product[] = [
  {
    code: "159509",
    name: "景顺长城纳斯达克科技 ETF",
  },
  {
    code: "513100",
    name: "国泰纳斯达克 100 ETF",
  },
  {
    code: "513500",
    name: "博时标普 500 ETF",
  },
];

const pending: Metric = {
  value: "待确认", tone: "neutral", snapshotStatus: "unavailable", available: false, historical: false, source: "WiseTicks",
};

function record(value: unknown): DailyBoardRow {
  return value && typeof value === "object" && !Array.isArray(value) ? value as DailyBoardRow : {};
}

function snapshotStatus(value: unknown): HomeEtfSnapshotStatus {
  return value === "fresh" || value === "partial" || value === "stale" ? value : "unavailable";
}

function finite(value: unknown): number | undefined {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return;
  const parsed = Number(value);
  if (Number.isFinite(parsed)) return parsed;
}

function shanghaiDay(value = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(value);
}

function readDate(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const date = value.match(/^\d{4}-\d{2}-\d{2}(?=$|T)/)?.[0];
  if (!date) return;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || !parsed.toISOString().startsWith(date)) return;
  if (value === date) return date <= shanghaiDay() ? date : undefined;
  const timestamp = Date.parse(value);
  if (Number.isFinite(timestamp) && timestamp <= Date.now() + 60_000) return shanghaiDay(new Date(timestamp));
}

function timestamp(value: unknown): string | undefined {
  return readDate(value) ? value as string : undefined;
}

function formatFund(row: DailyBoardRow, expectedDate?: string): Metric {
  const agency = record(record(row.subscription_channels).agency);
  const channel = Object.keys(agency).length ? agency : {
    snapshot_status: row.subscription_snapshot_status, status: row.subscription_status,
    as_of: row.subscription_as_of, daily_limit_cny: row.daily_limit_cny, daily_limit: row.daily_limit,
    source_label: row.subscription_source_label,
  };
  const date = readDate(channel.as_of);
  const rawStatus = snapshotStatus(channel.snapshot_status);
  const state = rawStatus === "fresh" && (!expectedDate || date !== expectedDate || expectedDate !== shanghaiDay()) ? "stale" : rawStatus;
  const base: Metric = { ...pending, date, asOf: timestamp(channel.as_of), snapshotStatus: state, source: "WiseTicks · 代销 / 平台展示" };
  if (!date || (state !== "fresh" && state !== "stale")) return base;
  const valid = { ...base, available: state === "fresh", historical: state === "stale" };

  const status = channel.status;
  if (status === "suspended" || status === "closed") {
    return { ...valid, value: "暂停申购" };
  }
  if (status === "limited") {
    const textAmount = typeof channel.daily_limit === "string"
      ? channel.daily_limit.trim().match(/^(\d+(?:,\d{3})*(?:\.\d+)?)\s*元$/)?.[1]?.replaceAll(",", "") : undefined;
    const amount = finite(channel.daily_limit_cny) ?? finite(textAmount);
    if (amount === undefined || amount <= 0) return { ...base, value: "限额待确认" };
    return { ...valid, value: `限额 ${amount.toLocaleString("zh-CN")} 元`, tone: "orange" };
  }
  if (status === "open") {
    const amount = finite(channel.daily_limit_cny);
    return amount !== undefined && amount <= 0 ? base : { ...valid, value: "开放申购", tone: "green" };
  }
  return base;
}

function formatEtf(row: DailyBoardRow, expectedDate?: string): Metric {
  const asOf = timestamp(row.premium_quote_as_of ?? row.quote_as_of);
  const navAsOf = timestamp(row.premium_nav_as_of ?? row.nav_as_of ?? row.nav_date);
  const date = readDate(asOf), navDate = readDate(navAsOf);
  const rawStatus = snapshotStatus(row.premium_snapshot_status);
  const aligned = row.premium_alignment === "aligned" || row.premium_alignment === "expected_lag";
  const state = rawStatus === "fresh" && (!expectedDate || date !== expectedDate || !aligned) ? "stale" : rawStatus;
  const base: Metric = { ...pending, date, navDate, asOf, navAsOf, snapshotStatus: state, source: "WiseTicks · 收盘价对最近披露净值" };
  if (!date || !navDate || navDate > date || (state !== "fresh" && state !== "stale")
    || row.premium_basis !== "market_close_vs_latest_published_nav") return base;
  const premium = finite(row.premium ?? row.premium_pct);
  if (premium === undefined) return base;

  return {
    ...base,
    value: `${premium > 0 ? "+" : ""}${premium.toFixed(2)}%`,
    tone: premium > 0 ? "red" : premium < 0 ? "green" : "neutral",
    available: state === "fresh", historical: state === "stale",
  };
}

function selectRows(
  products: Product[],
  path: "fund" | "etf",
  rows: DailyBoardRow[] | undefined,
  format: (row: DailyBoardRow) => Metric,
): HomeEtfRow[] {
  return products.map(({ code, name }) => {
    const row = rows?.find((item) => item?.code === code);
    const metric = row ? format(row) : pending;
    return { code, name, href: `${ETF_SITE}/${path}/${code}`, ...metric };
  });
}

function toOverview(payload?: unknown) {
  const data = record(payload), expected = record(data.expected);
  const fundData = record(data.funds), etfData = record(data.etfs);
  const funds = Array.isArray(fundData.data) ? fundData.data.map(record) : undefined;
  const etfs = Array.isArray(etfData.data) ? etfData.data.map(record) : undefined;
  const fundRows = selectRows(fundProducts, "fund", funds, row => formatFund(row, readDate(expected.fund_subscription_date)));
  const etfRows = selectRows(etfProducts, "etf", etfs, row => formatEtf(row, readDate(expected.etf_close_date)));
  const group = (raw: DailyBoardRow, rows: HomeEtfRow[], hasDataset: boolean): HomeEtfGroup => ({
    sourceStatus: snapshotStatus(raw.status),
    status: !hasDataset ? "unavailable" : rows.every(row => row.available) ? "fresh"
      : rows.some(row => row.available) ? "partial" : rows.some(row => row.snapshotStatus === "stale") ? "stale" : "unavailable",
    asOf: readDate(raw.as_of), usingFallback: !hasDataset || !rows.some(row => row.available || row.historical), source: "WiseTicks",
  });
  const groups = { funds: group(fundData, fundRows, Boolean(funds)), etfs: group(etfData, etfRows, Boolean(etfs)) };
  return {
    funds: fundRows, etfs: etfRows, groups,
    usingFallback: groups.funds.usingFallback || groups.etfs.usingFallback,
  };
}

export const homeEtfFallback = toOverview();

export const getHomeEtfOverview = cache(async function getHomeEtfOverview() {
  try {
    const response = await fetch(`${ETF_SITE}/api/daily-board`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(1400),
    });
    if (!response.ok) return homeEtfFallback;

    return toOverview(await response.json());
  } catch {
    return homeEtfFallback;
  }
});
