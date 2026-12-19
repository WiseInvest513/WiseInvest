import { z } from 'zod'
import { defineTool, TICKS, ToolError, type ToolResult } from './core'
import { timestamp, validDate } from './market-data'
import { ticks } from './ticks'

const markets = ['us', 'hk', 'cn'] as const
type Market = typeof markets[number]
const labels = { all: '三市场', us: '美股', hk: '港股', cn: 'A 股' }
const zones = { us: 'America/New_York', hk: 'Asia/Hong_Kong', cn: 'Asia/Shanghai' }
const states = { listed: '已上市', priced: '已定价', subscription: '申购期', upcoming: '预计安排', unconfirmed: '待核实' }
type Dates = { listingDate?: string; applyDate?: string; filingDate?: string }
type Security = { id: string; symbol: string; name: string; price?: number; currency: string }
type Offering = Security & Dates & {
  status: keyof typeof states; exchange: string; board?: string; securityType?: string
  source: string; sourceUrl: string; updatedAt?: string; retrievedAt?: string; retainedFields?: string[]
  prospectusDate?: string; applyEndDate?: string; pricingDate?: string; expectedPricingDate?: string
  expectedDate?: string; expectedDateKind?: string; legacyDateUnverified?: boolean; listingSourceUrl?: string
  firstDayGain?: number; firstDayClose?: number; firstDayAsOf?: string; firstDaySourceUrl?: string
  priceLow?: number; priceHigh?: number; sharesOffered?: number; lotSize?: number; minApplicationShares?: number
  subscriptionMultiple?: number; ballotRate?: number; issuePE?: number; applyCode?: string
  industry?: string; mainBusiness?: string; fullName?: string; underwriter?: string
}
type Profile = Dates & {
  symbol: string; nameZh?: string; nameEn?: string; fullNameZh?: string; aliases?: string[]
  industry?: string; mainBusiness?: string; identitySourceUrl: string; englishNameSourceUrl?: string
}
type Quote = Security & {
  listingDate: string; listingSourceUrl?: string
  milestones: { 1?: { date: string; close: number; gain: number; sourceUrl: string } }
}
type Quotes = { records: Record<string, Quote>; stats?: { status: string; lastSuccessAt?: string } }
type Snapshot = {
  market: Market; updatedAt: string; partialUpdatedAt?: string; attemptedAt?: string; warning?: string; status: string; records: Offering[]
}
type Identity = { version: number; updatedAt: string; records: Record<Market, Record<string, Profile>> }
type Enrichment = { version: number; updatedAt: string; markets: Record<Market, Quotes> }

const isoDate = z.string().date().optional()
const textKey = (value = '') => value.normalize('NFKC').replace(/\s/g, '').toLowerCase()
const url = (value?: string) => !!value && /^https:\/\/[a-z0-9.-]+\//i.test(value)
const round = (value: number) => +value.toFixed(4)

// Never promote a partial retrieval, provider attempt or a future timestamp
// to the date of a complete market snapshot.
function observed(value?: string) {
  return validDate(value) && Date.parse(value) <= Date.now() ? value : timestamp(value)
}

function profileFor(market: Market, row: Offering, p?: Profile) {
  if (!p || p.symbol !== row.symbol || !url(p.identitySourceUrl)) return
  const keys = ['listingDate', 'applyDate', 'filingDate'] as const
  if (!keys.some(key => validDate(p[key]) && p[key] === row[key])
    || keys.some(key => p[key] && row[key] && p[key] !== row[key])) return
  if ((market === 'us' && p.nameEn && p.nameEn !== row.name) || (market === 'cn' && p.nameZh !== row.name)
    || (p.englishNameSourceUrl && p.englishNameSourceUrl !== row.sourceUrl)) return
  return p
}

const securityFields = ['id', 'name', 'symbol', 'currency', 'price'] as const
function validReturn(price: number | undefined, close: number | undefined, gain: number | undefined) {
  return price != null && close != null && gain != null && price > 0 && close > 0 && Number.isFinite(gain)
    && Math.abs(100 * (close / price - 1) - gain) <= 0.011
}

// Match the exact offering before applying a translated name. Tickers can be reused.
function firstDay(market: Market, row: Offering, today: string, q?: Quote) {
  const point = q?.milestones?.[1]
  const verifiedClose = () => row.firstDayAsOf === row.listingDate && url(row.firstDaySourceUrl)
    && validReturn(row.price, row.firstDayClose, row.firstDayGain)
  if (point && q && securityFields.every(k => q[k] === row[k])
    && validDate(q.listingDate) && point.date === q.listingDate && point.date <= today
    && (!row.legacyDateUnverified || !row.expectedDate || row.expectedDate === point.date)
    && (!row.listingDate || row.listingDate === point.date) && url(point.sourceUrl)
    && validReturn(row.price, point.close, point.gain)) {
    if (!row.listingDate && market === 'us' && row.status === 'priced' && url(q.listingSourceUrl)) {
      row.status = 'listed'
      row.listingDate = point.date
      row.listingSourceUrl = q.listingSourceUrl
    }
    if (row.status === 'listed' && row.listingDate === point.date && (!Number.isFinite(row.firstDayGain)
      || (market === 'hk' && !verifiedClose()))) {
      row.firstDayGain = point.gain
      row.firstDayClose = point.close
      row.firstDayAsOf = point.date
      row.firstDaySourceUrl = point.sourceUrl
    }
  }
  if (row.status !== 'listed' || !validDate(row.listingDate) || row.listingDate > today
    || !Number.isFinite(row.firstDayGain) || (row.firstDayAsOf && row.firstDayAsOf !== row.listingDate)
    || (market === 'hk' && !verifiedClose())) return null
  return row.firstDayGain ?? null
}

function issue(market: Market, raw: Offering, today: string, profile?: Profile, quote?: Quote) {
  const row = { ...raw }
  // WiseTicks' combined PS/PSUS offering correction. The quoted $50 applied only to PSUS.
  if (market === 'us' && row.id === '1299328-117295' && row.symbol === 'PS') {
    Object.assign(row, {
      price: undefined, priceLow: undefined, priceHigh: undefined, expectedDate: undefined, expectedDateKind: undefined,
      sharesOffered: 8103392, status: 'listed', listingDate: '2026-04-29', firstDayGain: undefined,
      source: 'PS 联合发行招股书，PS 无独立发行价',
      sourceUrl: 'https://www.sec.gov/Archives/edgar/data/2026053/000114036126018103/ny20040230x30_424b4.htm',
      listingSourceUrl: 'https://www.sec.gov/Archives/edgar/data/2026053/000119312526257665/ps-20260331.htm',
    })
  }
  const firstDayGainPct = firstDay(market, row, today, quote)
  const p = profileFor(market, row, profile)
  const end = row.applyEndDate || row.applyDate
  const future = [row.expectedDate, row.expectedPricingDate, row.listingDate, row.applyDate].some(d => validDate(d) && d >= today)
  if (row.status === 'listed' && (!validDate(row.listingDate) || row.listingDate > today)) row.status = 'unconfirmed'
  if (row.status === 'upcoming' || row.status === 'subscription') {
    row.status = row.applyDate && row.applyDate <= today && end && end >= today ? 'subscription' : future ? 'upcoming' : 'unconfirmed'
  }
  const aliases = [row.id, row.symbol, row.name, row.fullName, row.applyCode, p?.nameZh, p?.fullNameZh, p?.nameEn, ...(p?.aliases ?? [])]
  if (market === 'us' && row.id === '377538-118108' && row.symbol === 'SPCX') aliases.push('SpaceX', '太空探索技术公司')
  if (market === 'us' && row.id === '1391441-118480' && row.symbol === 'SKHY') aliases.push('SK 海力士', '海力士')
  const date = row.listingDate || row.expectedDate || row.pricingDate || row.applyDate || row.filingDate || row.prospectusDate || ''
  const item = {
    market, id: row.id, symbol: row.symbol || null, name: p?.nameZh || row.name, status: row.status,
    currency: row.currency, price: row.price ?? null, priceLow: row.priceLow, priceHigh: row.priceHigh,
    listingDate: row.status === 'listed' ? row.listingDate : undefined, expectedDate: row.expectedDate,
    expectedDateKind: row.expectedDateKind, expectedPricingDate: row.expectedPricingDate, pricingDate: row.pricingDate,
    applyDate: row.applyDate, applyEndDate: row.applyEndDate, filingDate: row.filingDate, firstDayGainPct,
    securityType: row.securityType, retainedFields: row.retainedFields,
  }
  return { row, p, item, date, today, aliases: aliases.filter(Boolean).map(textKey) }
}
type Issue = ReturnType<typeof issue>

function calendar({ row, today }: Issue, from?: string, to?: string) {
  const start = from ?? (to ? '0001-01-01' : today)
  const finish = to ?? '9999-12-31'
  const events: { date: string; label: string }[] = []
  const add = (date: string | undefined, label: string) => {
    if (validDate(date) && date >= start && date <= finish) events.push({ date, label })
  }
  add(row.filingDate, '提交招股书')
  const end = row.applyEndDate || row.applyDate
  if (row.applyDate && end && row.applyDate < start && start < end) add(start, '申购中')
  add(row.applyDate, end === row.applyDate ? '申购日' : '申购开始')
  if (end !== row.applyDate) add(end, '申购截止')
  add(row.pricingDate, '定价')
  add(row.listingDate, row.status === 'listed' ? '确认上市' : '上市待确认')
  if (row.expectedPricingDate && row.expectedPricingDate !== row.pricingDate)
    add(row.expectedPricingDate, row.expectedPricingDate < today ? '原预计定价' : '预计定价')
  if (row.expectedDate && ![row.expectedPricingDate, row.pricingDate, row.listingDate].includes(row.expectedDate)) {
    const label = row.expectedDateKind === 'listing' ? '上市' : row.expectedDateKind === 'pricing' ? '定价' : '日程'
    add(row.expectedDate, (row.expectedDate < today ? '原预计' : '预计') + label)
  }
  return events.sort((a, b) => a.date.localeCompare(b.date))
}

function stats(issues: Issue[]) {
  const values = issues.map(i => i.item.firstDayGainPct).filter((v): v is number => v !== null)
  const sample = values.length
  const positive = values.filter(v => v > 0).length
  return {
    listed: issues.length, sample, missing: issues.length - sample, positive,
    coveragePct: issues.length ? round(100 * sample / issues.length) : null,
    firstListing: issues.at(-1)?.date ?? null, lastListing: issues.at(0)?.date ?? null,
    flat: values.filter(v => v === 0).length, negative: values.filter(v => v < 0).length,
    averageGainPct: sample ? round(values.reduce((sum, v) => sum + v, 0) / sample) : null,
    winRatePct: sample ? round(positive / sample * 100) : null,
  }
}

function detail({ row, p, item }: Issue) {
  return {
    ...item, originalName: row.name, exchange: row.exchange, board: row.board, prospectusDate: row.prospectusDate,
    sharesOffered: row.sharesOffered, lotSize: row.lotSize, minApplicationShares: row.minApplicationShares,
    applyCode: row.applyCode, subscriptionMultiple: row.subscriptionMultiple, ballotRatePct: row.ballotRate, issuePE: row.issuePE,
    industry: p?.industry || row.industry, mainBusiness: p?.mainBusiness || row.mainBusiness,
    ...(item.market === 'hk' ? { sponsor: row.underwriter } : { underwriter: row.underwriter }),
    firstDayClose: item.firstDayGainPct != null ? row.firstDayClose : undefined,
    updatedAt: observed(row.updatedAt), retrievedAt: observed(row.retrievedAt),
    source: row.source, sourceUrl: row.sourceUrl, identitySourceUrl: p?.identitySourceUrl, listingSourceUrl: row.listingSourceUrl,
    firstDaySourceUrl: item.firstDayGainPct != null ? row.firstDaySourceUrl || row.sourceUrl : undefined,
  }
}

const getIpo = defineTool('get_ipo_data', 'IPO 日历、公司与首日表现',
  'calendar 按各交易所当地日期查日程，默认从今天起。search 按名称或代码搜索，detail 按代码或发行 ID 查单次发行。history 按确认上市日统计首日涨跌和样本覆盖率。日期区间含首尾，预期安排可能变化。',
  {
    mode: z.enum(['calendar', 'search', 'detail', 'history']).default('calendar'),
    market: z.enum(['all', ...markets]).default('all').describe('us 美股、hk 港股、cn A 股、all 三市场'),
    query: z.string().trim().min(1).max(100).optional().describe('名称、代码或发行 ID，search、detail 必填'),
    from: isoDate.describe('起始日期 YYYY-MM-DD'), to: isoDate.describe('结束日期 YYYY-MM-DD'),
    limit: z.number().int().min(1).max(30).default(10), offset: z.number().int().min(0).max(10000).default(0),
  }, { mode: 'history', market: 'cn', limit: 5 }, async ({ mode, market, from, to, query, limit, offset }) => {
    if (from && to && from > to) throw new ToolError('起始日期不能晚于结束日期')
    if ((mode === 'search' || mode === 'detail') && !query) throw new ToolError('请提供公司名称、代码或发行 ID')
    const now = new Date()
    const selected = market === 'all' ? markets : [market]
    const [identity, enrichment, files] = await Promise.all([
      ticks<Identity>('/ipo-data/identity.json').catch(() => null),
      ticks<Enrichment>('/ipo-data/enrichment.json').catch(() => null),
      Promise.all(selected.map(m => ticks<Snapshot>('/ipo-data/' + m + '.json').catch(() => null))),
    ])
    const all: Issue[] = []
    const warnings: string[] = []
    const times: string[] = []
    const coverage = selected.map((m, i) => {
      const file = files[i]
      if (file?.market !== m || file.status === 'unavailable' || !Array.isArray(file.records) || !file.records.length) {
        warnings.push(labels[m] + '快照不可用，已排除该市场。')
        return { market: m, status: 'unavailable', partial: true, stale: true }
      }
      const profiles = identity?.version === 1 ? identity.records?.[m] : undefined
      const quotes = enrichment?.version === 1 ? enrichment.markets?.[m] : undefined
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: zones[m] }).format(now)
      const valid = file.records.filter(r => typeof r?.id === 'string' && typeof r.name === 'string'
        && typeof r.currency === 'string' && /^[A-Z]{3}$/.test(r.currency)
        && Object.hasOwn(states, r.status) && url(r.sourceUrl))
      if (!valid.length || new Set(valid.map(r => r.id)).size !== valid.length) {
        warnings.push(labels[m] + '发行记录缺失或重复，已排除该市场。')
        return { market: m, status: 'unavailable', partial: true, stale: true }
      }
      const skipped = file.records.length - valid.length
      for (const row of valid) all.push(issue(m, row, today, profiles?.[row.id], quotes?.records?.[row.id]))
      const updatedAt = observed(file.updatedAt)
      const partialUpdatedAt = observed(file.partialUpdatedAt)
      if (updatedAt) times.push(updatedAt)
      const stale = file.status === 'stale' || !updatedAt || now.getTime() - Date.parse(updatedAt) > 48 * 3600000
      const quotePartial = !quotes?.records || (!!quotes.stats?.status && quotes.stats.status !== 'ok')
      const partial = !updatedAt || !!skipped || !!file.partialUpdatedAt || file.status !== 'ok' || !profiles || quotePartial
      if (skipped) warnings.push(labels[m] + '排除资料或来源缺失的 ' + skipped + ' 条记录。')
      if (stale) warnings.push(labels[m] + '快照已标记过期或超过 48 小时未完整更新。' + (file.warning || ''))
      else if (file.status !== 'ok' || file.partialUpdatedAt) warnings.push(labels[m] + '只完成部分更新。' + (file.warning || ''))
      if (!profiles) warnings.push(labels[m] + '名称补充资料缺失，检索可能不完整。')
      if (quotePartial) warnings.push(labels[m] + '补充行情覆盖不全。')
      if (partialUpdatedAt) warnings.push(`${labels[m]}上次完整更新 ${updatedAt || '未知'}，部分补充 ${partialUpdatedAt}，日程可能不全。`)
      return { market: m, status: file.status, stale, partial, updatedAt, attemptedAt: observed(file.attemptedAt),
        partialUpdatedAt, quoteStatus: quotes?.stats?.status, quoteLastSuccessAt: observed(quotes?.stats?.lastSuccessAt) }
    })
    if (coverage.every(c => c.status === 'unavailable')) throw new ToolError('所选市场 IPO 快照暂不可用')
    const asOf = times.length === selected.length ? times.sort((a, b) => Date.parse(a) - Date.parse(b))[0] : null
    const base = { coverage, stale: coverage.some(c => c.stale), partial: coverage.some(c => c.partial),
      asOfBasis: '所选市场上次完整更新中最早的时间，单条资料和补充行情另计',
      identityUpdatedAt: observed(identity?.updatedAt), quotesUpdatedAt: observed(enrichment?.updatedAt) }
    const sources: ToolResult['sources'] = [{ title: 'WiseTicks IPO ' + (mode === 'history' ? '历史表现' : '日历与新股'),
      url: TICKS + '/ipo' + (mode === 'history' ? '/history' : market === 'all' ? '' : '/' + market) }]
    const key = textKey(query)
    const hkCode = /^(?:hk[.:]?)?\d{1,5}(?:\.hk)?$/.test(key) ? key.replace(/\D/g, '').padStart(5, '0') : ''
    const exact = key ? all.filter(r => r.aliases.includes(key) || (r.item.market === 'hk' && r.row.symbol === hkCode)) : []
    let matches = exact.length ? exact : all.filter(r => !key || r.aliases.some(a => a.includes(key)))
    const page = <T,>(list: T[]) => list.slice(offset, offset + limit)
    const result = (summary: string, data: object): ToolResult => ({
      summary, sources, asOf, warnings, data: { ...base, ...data },
    })
    if (mode === 'calendar') {
      const issues = matches.map(r => ({ ...r.item, events: calendar(r, from, to) })).filter(r => r.events.length)
        .sort((a, b) => a.events[0].date.localeCompare(b.events[0].date))
      const rows = page(issues)
      const preview = rows.slice(0, 3).map(r => `${r.events[0].date} ${r.name} ${r.events[0].label}`).join('、')
      return result(`${labels[market]} IPO 日历收录 ${issues.length} 项发行。\n${preview || '本页没有匹配日程，未收录的安排无法确认。'}`,
        { total: issues.length, issues: rows })
    }
    matches = matches.filter(r => (!from || r.date >= from) && (!to || r.date <= to)).sort((a, b) => b.date.localeCompare(a.date))
    if (mode === 'history') {
      const listed = matches.filter(r => r.item.status === 'listed')
      const counts = stats(listed)
      const byMarket = coverage.filter(c => c.status !== 'unavailable').map(c => ({
        market: c.market, ...stats(listed.filter(r => r.item.market === c.market)),
      }))
      const summary = `${labels[market]}已确认上市 ${counts.listed} 项，有效首日样本 ${counts.sample} 项，缺失 ${counts.missing} 项。\n`
        + (counts.sample ? `平均涨跌幅 ${counts.averageGainPct}%，首日上涨 ${counts.positive} 项，占 ${counts.winRatePct}%。` : '无有效样本，无法计算平均涨跌幅或上涨比例。')
      warnings.push('按实际上市日统计。有效样本等权，平盘计入分母，缺失排除。未扣费用，不按中签率加权。')
      return result(summary, { ...counts, byMarket, issues: page(listed).map(r => r.item) })
    }
    if (mode === 'detail' && matches.length === 1) {
      const record = detail(matches[0])
      if (url(record.sourceUrl)) sources.push({ title: record.source, url: record.sourceUrl })
      if (record.firstDaySourceUrl && url(record.firstDaySourceUrl) && record.firstDaySourceUrl !== record.sourceUrl)
        sources.push({ title: '首日收盘', url: record.firstDaySourceUrl })
      const price = record.price ?? (record.priceLow && record.priceHigh ? record.priceLow + '–' + record.priceHigh : null)
      return result(`${record.name}（${record.symbol || record.id}）${states[record.status]}，${price ? '发行报价 ' + price + ' ' + record.currency : '无可用独立发行价'}。\n`
        + `确认上市日 ${record.listingDate || '待核实'}，首日涨跌幅 ${record.firstDayGainPct == null ? '暂无' : round(record.firstDayGainPct) + '%'}。`, { issue: record })
    }
    const rows = page(matches).map(r => r.item)
    if (mode === 'detail' && matches.length > 1) warnings.push('匹配多个发行项目，请指定市场及发行 ID 查询详情。')
    return result(`${labels[market]}匹配 ${matches.length} 次发行。\n`
      + (rows.slice(0, 3).map(r => `${r.name}（${r.symbol || r.id}）${states[r.status]}`).join('、') || '本页没有匹配记录。'),
    { total: matches.length, issues: rows })
  })

export const ipoTools = [getIpo]
