// Inject only Search Analytics' query(body) transport. Requests and results use
// https://developers.google.com/webmaster-tools/v1/searchanalytics/query
const timeZone = 'America/Los_Angeles';
const maxRows = 25_000;
const day = 86_400_000;

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error('请使用 YYYY-MM-DD 格式的有效日期');
  }
  return value;
}

// Move calendar labels in UTC, avoiding 23/25 hour Pacific daylight-saving days.
function shift(label, count) {
  const result = new Date(Date.parse(label) + count * day);
  if (!Number.isFinite(result.valueOf()) || result.getUTCFullYear() < 1 || result.getUTCFullYear() > 9999) {
    throw new Error('查询周期超出支持的日期范围');
  }
  return result.toISOString().slice(0, 10);
}

function positiveInteger(value, key) {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(n) || n <= 0) throw new Error(key + ' 必须是正整数');
  return n;
}

function exactFilter(dimension, expression) {
  if (typeof expression !== 'string' || !expression.trim() || expression.length > 4096) {
    throw new Error(dimension + ' 筛选值长度须为 1 到 4096 个字符');
  }
  if (dimension === 'page') {
    const url = URL.canParse(expression) && new URL(expression);
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || /\s/.test(expression)) {
      throw new Error('page 必须是完整的 HTTP 或 HTTPS 网页地址');
    }
  }
  return { dimension, operator: 'equals', expression };
}

function metrics(row) {
  // Preserve the API's CTR as a ratio and its weighted average position.
  const result = {};
  for (const key of ['clicks', 'impressions', 'ctr', 'position']) {
    const value = row[key];
    if (value != null && !Number.isFinite(value)) throw new Error('Search Analytics 指标格式异常');
    result[key] = value ?? null;
  }
  return result;
}

function dimensionRow(row, dimensions) {
  if (!Array.isArray(row.keys) || row.keys.length !== dimensions.length || row.keys.some(key => typeof key !== 'string')) {
    throw new Error('Search Analytics 返回的维度与请求不一致');
  }
  return Object.fromEntries(dimensions.map((dimension, i) => [dimension, dimension === 'date' ? date(row.keys[i]) : row.keys[i]]));
}

export async function getSearchReport(query, options = {}) {
  const days = positiveInteger(options.days ?? 28, 'days');
  const limit = positiveInteger(options.limit ?? 15, 'limit');
  if (limit > maxRows) throw new Error('limit 不能超过 25000');
  const filters = { page: options.page ?? null, query: options.query ?? null };
  const exact = Object.entries(filters).filter(([, value]) => value !== null).map(([key, value]) => exactFilter(key, value));
  const notes = [
    '日期按美国太平洋时间计算，起止日均包含在内。只使用已定稿的网页搜索数据。',
    '各期汇总单独查询。网页和搜索词明细可能省略部分数据，不能相加代替汇总。',
    '网页、搜索词及两者组合按点击次数取前 ' + limit + ' 项。截断标记只说明本次列表是否截短，不能保证 Google 已返回全部记录。',
  ];
  const report = {
    timeZone, dataState: 'final', latest: null, filters, limit, current: null, previous: null,
    pages: [], queries: [], dates: [], queryPages: [],
    truncated: { pages: false, queries: false, dates: false, queryPages: false }, notes,
  };

  async function request(start, end, dimensions, rowLimit, { probe = false, startRow = 0 } = {}) {
    const page = dimensions.includes('page') || (!probe && filters.page !== null);
    const result = await query({
      type: 'web', dataState: 'final', startDate: start, endDate: end,
      aggregationType: page ? 'auto' : 'byProperty', dimensions, rowLimit,
      ...(startRow ? { startRow } : {}),
      ...(!probe && exact.length ? { dimensionFilterGroups: [{ groupType: 'and', filters: exact }] } : {}),
    });
    // A successful response with no matching data may omit rows altogether.
    if (!result || typeof result !== 'object' || Array.isArray(result) || result.error ||
        (result.rows !== undefined && !Array.isArray(result.rows))) {
      throw new Error('Search Analytics 返回无效，无法确定是否有数据');
    }
    return result.rows ?? [];
  }

  let start = options.start == null ? null : date(options.start);
  let end = options.end == null ? null : date(options.end);
  if (!start && !end) {
    // Probe the property, not the filtered query. A sparse keyword must not
    // move the report to a different week, or hide a no-traffic period.
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(options.now ?? new Date());
    const from = shift(today, -89);
    const rows = await request(from, today, ['date'], 90, { probe: true });
    end = rows.map(row => dimensionRow(row, ['date']).date).sort().at(-1) ?? null;
    report.latest = end;
    if (!end) {
      notes.push('最近 90 天未找到已定稿的站点数据，未推算两期汇总。可指定更早的起止日期。');
      return report;
    }
    notes.push('截至站点最近一个有定稿数据的日期。');
  }
  start ??= shift(end, 1 - days);
  end ??= shift(start, days - 1);
  if (start > end) throw new Error('开始日期不能晚于结束日期');
  const length = (Date.parse(end) - Date.parse(start)) / day + 1;
  const previousStart = shift(start, -length);
  const previousEnd = shift(start, -1);
  if (exact.length) notes.push('两期汇总和明细均应用相同的精确筛选，大小写须一致。');

  async function period(first, last) {
    const rows = await request(first, last, [], 1);
    return { start: first, end: last, days: length, totals: rows.length ? metrics(rows[0]) : null };
  }
  report.current = await period(start, end);
  report.previous = await period(previousStart, previousEnd);
  if (options.devices) {
    // Keep the same exact URL and query on both sides. An absent device has
    // no returned observation, so never convert that to a zero-click row.
    const devices = async (from, to) => (await request(from, to, ['device'], 10))
      .map(row => ({ ...dimensionRow(row, ['device']), ...metrics(row) }));
    report.devices = {
      current: await devices(start, end),
      previous: await devices(previousStart, previousEnd),
    };
  }
  if (!report.current.totals || !report.previous.totals) notes.push('汇总为空表示该期没有返回数据，不按零计算。');

  for (const [key, dimensions] of [
    ['pages', ['page']], ['queries', ['query']], ['dates', ['date']], ['queryPages', ['query', 'page']],
  ]) {
    const cap = key === 'dates' ? Math.min(length, maxRows) : limit;
    const rows = await request(start, end, dimensions, Math.min(cap + 1, maxRows));
    // At the API ceiling a one-row probe distinguishes exactly 25,000 rows
    // from more results. Smaller lists use the extra row in the first call.
    report.truncated[key] = rows.length > cap || (rows.length === maxRows &&
      (await request(start, end, dimensions, 1, { startRow: maxRows })).length > 0);
    report[key] = rows.slice(0, cap).map(row => ({ ...dimensionRow(row, dimensions), ...metrics(row) }));
  }
  report.dates.sort((a, b) => a.date.localeCompare(b.date));
  if (report.dates.length < length) {
    notes.push('本期 ' + length + ' 天中有 ' + report.dates.length + ' 天返回了数据，缺失日期未补零。');
  }
  return report;
}
