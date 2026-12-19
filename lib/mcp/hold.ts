import { z } from 'zod'
import { defineTool, TICKS, ToolError, type ToolResult } from './core'
import { ticks } from './ticks'
import { validDate } from './market-data'

type Period = 'current' | 'previous'
type Person = { id: string; name: string }
type Fund = Person & {
  entity: string
  aliases?: string[]
  profile: { name: string; entity: string; person: string; searchAliases?: string[] }
  count: number | null
  priorCount: number | null
  lastAvailableReportDate: string | null
}
type Position = {
  cusip: string; name: string; securityClass: string; shareType: string
  option?: string; kind?: string; shares: number; value: number; state?: string
}
type IndexedPosition = Position & {
  fundId: string; fundName: string; reportDate: string; previousReportDate: string
  priorShares: number; priorValue: number; weight: number; priorWeight: number
}
type Directory = {
  currentReportDate: string; previousReportDate: string; fetchedAt: string
  funds: Fund[]; people: Person[]
  companies: { symbol: string; name: string; holders: IndexedPosition[] }[]
}
type Report = {
  reportDate: string; filingDate: string; confidential: boolean
  holdings: Position[]; sources: { url: string; form: string }[]
}
type Disclosure = Person & {
  mode: 'transactions' | 'annual' | 'historical' | 'quarter' | 'unverified'
  periodLabel: string; summary: string; source: string
  sources: { label: string; url: string }[]
  records?: { name: string; ticker: string; amount: string; date: string; direction: string; note: string; url: string }[]
  holdings?: { name: string; ticker: string; cusip?: string; shares: number; value: number; pct: number }[]
}

const holder = z.string().trim().min(1).max(80)
const symbol = z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9.-]{0,14}$/).optional()
const windowArgs = {
  limit: z.number().int().min(1).max(40).optional().describe('返回条数，默认目录 40 条、明细 10 条'),
  offset: z.number().int().min(0).max(30000).default(0).describe('跳过的条数'),
}
const quarter = z.string().regex(/^(current|previous|\d{4}Q[1-4])$/).optional()
  .describe('机构报告期，current 为最新收录季度（默认），previous 为其前一期，也可指定 2026Q3 等已收录季度')
const basis = '仅统计机构 13F 披露的股票类证券（含 ETF），按 CUSIP 区分，不含期权、权证与本金类。披露有滞后，不能据此确定个人或实时仓位。'
const source = (title: string, path: string) => ({ title, url: TICKS + '/hold' + path })
const normalize = (s: string) => s.normalize('NFKC').replace(/[\s·]/g, '').toLowerCase()
const slice = <T,>(rows: T[], { offset, limit = 10 }: { offset: number; limit?: number }) => rows.slice(offset, offset + limit)
const weightPct = (value: number, total: number) => total > 0 ? +(100 * value / total).toFixed(4) : null
const reportDate = (index: Directory, period: Period) => period === 'current' ? index.currentReportDate : index.previousReportDate

async function directory() {
  const index = await ticks<Directory>('/hold/data/index.json')
  if (!index.funds?.length || !Array.isArray(index.people) || !Array.isArray(index.companies)
    || ![index.currentReportDate, index.previousReportDate].every(d => /^\d{4}-(03-31|06-30|09-30|12-31)$/.test(d))
    || index.currentReportDate <= index.previousReportDate) throw new ToolError('持仓目录或报告期无效')
  return index
}

function periodOf(index: Directory, requested = 'current'): Period {
  if (requested === 'current' || requested === 'previous') return requested
  for (const period of ['current', 'previous'] as const) {
    const date = reportDate(index, period)
    if (requested === date.slice(0, 4) + 'Q' + Number(date.slice(5, 7)) / 3) return period
  }
  throw new ToolError('仅收录 ' + index.currentReportDate + ' 和 ' + index.previousReportDate + ' 两个报告期')
}

function identify(index: Directory, query: string): Fund | Person {
  const key = normalize(query)
  const names = (p: Fund | Person) => [p.id, p.name, ...('profile' in p
    ? [p.entity, p.profile.name, p.profile.entity, p.profile.person, ...p.aliases ?? [], ...p.profile.searchAliases ?? []]
    : [])].filter(Boolean).map(normalize)
  const all: (Person | Fund)[] = [...index.funds, ...index.people]
  const exact = all.filter(p => names(p).includes(key))
  const matches = exact.length ? exact : all.filter(p => names(p).some(n => n.includes(key)))
  if (!key || matches.length !== 1 || !/^[a-z0-9-]+$/.test(matches[0].id)) {
    throw new ToolError('未找到唯一匹配，请先用 get_holdings 查询目录，再输入机构或人物 ID')
  }
  return matches[0]
}

async function disclosure(person: Person, page: { offset: number; limit?: number }): Promise<ToolResult> {
  const raw = await ticks<{ verifiedAt: string; people: Disclosure[] }>('/hold/data/disclosures.json')
  const entry = raw.people.find(p => p.id === person.id)
  if (!entry) throw new ToolError('人物披露资料暂缺')
  const labels = { transactions: 'PTR 交易申报', annual: 'OGE 年度资产申报', historical: '机构历史 13F', quarter: '机构季度 13F', unverified: '待核验' }
  const rows = entry.mode === 'unverified' ? [] : entry.holdings?.map(({ name, ticker, shares, cusip, value, pct }) =>
    ({ name, ticker, shares, cusip, valueUsd: value, weightPct: pct }))
    ?? entry.records?.map(({ name, ticker, amount, date, direction, note, url }) =>
      ({ name, ticker, amount, date, direction, note, url })) ?? []
  return {
    summary: `${entry.name} · ${labels[entry.mode]} · ${entry.periodLabel}，收录 ${rows.length} 条。\n${entry.summary}`,
    asOf: raw.verifiedAt,
    data: {
      id: entry.id, name: entry.name, mode: entry.mode, disclosureType: labels[entry.mode],
      period: entry.periodLabel, verifiedAt: raw.verifiedAt, source: entry.source, total: rows.length,
      records: slice<unknown>(rows, page),
    },
    sources: [source(entry.name, '/people/' + entry.id), ...entry.sources.map(s => ({ title: s.label, url: s.url }))],
    warnings: [entry.summary],
  }
}

function isStock(row: Position) {
  return (!row.kind || row.kind === 'STOCK') && !row.option && row.shareType === 'SH'
    && !/\b(WT|WTS|WARRANTS?|RIGHTS?)\b|\bW\s+EXP/i.test(row.securityClass)
}

function activeAt(h: IndexedPosition, period: Period, date: string) {
  return isStock(h) && (period === 'current'
    ? h.reportDate === date && h.shares > 0 && h.state !== 'exit' && h.state !== 'omitted'
    : h.previousReportDate === date && h.priorShares > 0)
}

async function reports(index: Directory, fund: Fund) {
  const detail = await ticks<{ id: string } & Record<Period, Report | null>>('/hold/data/' + fund.id + '.json')
  if (!detail || detail.id !== fund.id) throw new ToolError('机构明细缺失或与目录不匹配')
  // Reuse the reviewed mapping only for the same filing issuer, fund and CUSIP.
  const symbols = new Map<string, string>()
  for (const company of index.companies) {
    for (const h of company.holders) {
      if (h.fundId === fund.id && h.reportDate === index.currentReportDate && isStock(h))
        symbols.set(h.cusip + ':' + normalize(h.name), company.symbol)
    }
  }
  return (period: Period) => {
    const report = detail[period]
    const date = reportDate(index, period)
    if (!report || report.reportDate !== date || !Array.isArray(report.holdings))
      throw new ToolError(`${fund.profile.name} 缺少与 ${date} 一致的申报，无法判断持仓。`)
    if (!validDate(report.filingDate) || report.filingDate < date || Date.parse(report.filingDate) > Date.now()
      || !Array.isArray(report.sources) || !report.sources.length
      || !report.sources.every(s => /^https:\/\/(?:www\.)?sec\.gov\//i.test(s?.url) && /^13F-HR(?:\/A)?$/.test(s.form)))
      throw new ToolError('13F 提交日期或原始申报来源无法核实。')
    const stocks = report.holdings.filter(isStock)
    if (stocks.some(h => !h.cusip || !Number.isFinite(h.shares) || !Number.isFinite(h.value) || h.shares < 0 || h.value < 0))
      throw new ToolError('机构明细缺少有效证券标识、数量或金额。')
    const rows = stocks.filter(h => h.shares > 0 && h.state !== 'exit' && h.state !== 'omitted').sort((a, b) => b.value - a.value)
    const zeroShareValue = stocks.reduce((sum, h) => sum + (h.shares === 0 ? h.value : 0), 0)
    const warnings: string[] = []
    if (zeroShareValue) warnings.push(`${fund.profile.name} ${date} 申报中，零股记录列值 ${zeroShareValue} 美元，已从持仓和变动统计中排除。`)
    if (report.confidential) warnings.push(`${fund.profile.name} ${date} 申报有保密项目，持仓可能不完整。`)
    const total = rows.reduce((sum, row) => sum + row.value, 0)
    const positions = new Map(rows.map(h => [h.cusip, {
      cusip: h.cusip, symbol: symbols.get(h.cusip + ':' + normalize(h.name)) ?? null,
      name: h.name, securityClass: h.securityClass, shares: h.shares, valueUsd: h.value, weightPct: weightPct(h.value, total),
    }]))
    if (positions.size !== rows.length || !Number.isFinite(total)) throw new ToolError('机构持仓明细无效')
    return {
      id: fund.id, institution: fund.profile.name, reportDate: date, filingDate: report.filingDate,
      confidential: report.confidential, totalValueUsd: total, total: positions.size, positions, warnings,
      sources: report.sources.map(s => ({ title: `${fund.profile.name} ${date} ${s.form}`, url: s.url })),
    }
  }
}

const getHoldings = defineTool('get_holdings', '查询机构与名人披露',
  '不传 holder 列出目录。传机构、关联人物或 ID 查询指定季度的 13F，可用 symbol 在全部股票中筛选后分页。其他人物返回 PTR、OGE、历史或季度摘录，不支持季度与代码筛选。',
  { holder: holder.optional(), quarter, symbol: symbol.describe('机构 13F 证券代码，如 AAPL。仅支持公司反查索引收录的代码'), ...windowArgs },
  { holder: '巴菲特', symbol: 'AAPL', quarter: 'previous' }, async args => {
    if (args.symbol && !args.holder) throw new ToolError('按证券筛选请提供 holder，反查持有机构请用 compare_holdings 的 company 模式')
    const index = await directory()
    const period = periodOf(index, args.quarter)
    const date = reportDate(index, period)
    if (!args.holder) {
      const list = [
        ...index.funds.map(f => ({ id: f.id, institution: f.profile.name, person: f.profile.person, type: '13F',
          available: (period === 'current' ? f.count : f.priorCount) != null, lastAvailableReportDate: f.lastAvailableReportDate })),
        ...index.people.map(p => ({ id: p.id, person: p.name, type: 'disclosure' })),
      ]
      return {
        summary: `收录 ${index.funds.length} 家机构、${index.people.length} 位单独披露人物。\n机构报告期为 ${index.currentReportDate} 和 ${index.previousReportDate}。`,
        data: { reportDate: date, previousReportDate: index.previousReportDate, currentReportDate: index.currentReportDate, fetchedAt: index.fetchedAt,
          total: list.length, holders: slice(list, { offset: args.offset, limit: args.limit ?? 40 }) },
        asOf: date, sources: [source('机构目录', '/institutions'), source('人物披露', '/celebrities')],
      }
    }
    const target = identify(index, args.holder)
    if (!('profile' in target)) {
      if (args.symbol) throw new ToolError('单独披露人物不支持证券代码筛选，请省略 symbol 和 quarter')
      if (args.quarter) throw new ToolError('单独披露人物不支持季度筛选，请省略 quarter')
      return disclosure(target, args)
    }
    const company = args.symbol ? index.companies.find(c => c.symbol === args.symbol) : undefined
    if (args.symbol && !company) throw new ToolError(`${args.symbol} 未收录在公司反查索引中，无法判断持仓。可省略 symbol 查阅机构申报明细。`)
    const { positions, sources, warnings, ...report } = (await reports(index, target))(period)
    let matches = [...positions.values()]
    let missing = ''
    if (company) {
      // Issuer spellings can change across filings. Join by the indexed fund,
      // period and CUSIP, verifying the share count against the actual filing.
      const verified = new Set<string>()
      for (const h of company.holders) {
        if (h.fundId !== target.id || !activeAt(h, period, date)) continue
        const row = positions.get(h.cusip)
        if (!row || row.shares !== (period === 'current' ? h.shares : h.priorShares)
          || (period === 'current' && normalize(row.name) !== normalize(h.name))
          || (row.symbol && row.symbol !== company.symbol))
          throw new ToolError(`${report.institution} ${date} 的 ${company.symbol} 索引与申报明细不一致，无法核实持仓。`)
        verified.add(h.cusip)
      }
      matches = matches.filter(row => verified.has(row.cusip)).map(row => ({ ...row, symbol: company.symbol }))
      if (!matches.length) {
        missing = `未匹配到 ${company.symbol} 的公开股票持仓。代码映射或披露可能不完整，无法据此判断持股为零或已清仓。`
        warnings.push(missing)
      }
    }
    const rows = slice(matches, args)
    return {
      summary: `${report.institution}的 13F 报告期末为 ${date}，提交日为 ${report.filingDate}，披露了 ${report.total} 项股票类证券，市值合计 ${report.totalValueUsd.toLocaleString('en-US')} 美元。\n`
        + (rows.slice(0, 3).map(h => `${h.symbol ?? h.name} ${h.shares.toLocaleString('en-US')} 股`).join('、') || missing || '本页无对应持仓。'),
      data: { ...report, disclosureType: '13F', directoryFetchedAt: index.fetchedAt, associatedPerson: target.profile.person,
        ...(company && { symbol: company.symbol, matchedTotal: matches.length }), holdings: rows },
      sources: [source(report.institution, '/institutions/' + target.id), ...sources], asOf: date,
      warnings: [basis, ...warnings],
    }
  })

const compareHoldings = defineTool('compare_holdings', '比较机构持仓',
  'common 按同一季度与 CUSIP 取 2–5 家机构的全部交集。changes 对一家机构比较收录的两季股数，仅列本季仍持有的变动。company 按代码反查同季持有机构。均排除期权、权证与已退出项目。',
  {
    mode: z.enum(['common', 'changes', 'company']),
    holders: z.array(holder).min(1).max(5).optional().describe('机构名称、关联人物或机构 ID，changes 只传一家'),
    symbol: symbol.describe('company 必填，如 NVDA'),
    quarter, ...windowArgs,
  }, { mode: 'common', holders: ['buffett', 'duan'], limit: 5 }, async args => {
    const index = await directory()
    const period = periodOf(index, args.quarter)
    const date = reportDate(index, period)
    if (args.mode === 'company') {
      if (!args.symbol || args.holders) throw new ToolError('反查请提供 symbol 并省略 holders')
      const company = index.companies.find(c => c.symbol === args.symbol)
      if (!company) throw new ToolError('该代码未收录在公司反查索引中，无法判断持仓')
      const current = period === 'current'
      const active = company.holders.filter(h => activeAt(h, period, date))
        .map(h => ({ id: h.fundId, institution: h.fundName, cusip: h.cusip, shares: current ? h.shares : h.priorShares,
          valueUsd: current ? h.value : h.priorValue, weightPct: current ? h.weight : h.priorWeight }))
        .sort((a, b) => b.valueUsd - a.valueUsd)
      const total = new Set(active.map(h => h.id)).size
      const rows = slice(active, args)
      // A page sorted by market value cannot establish the largest portfolio weight.
      // Only compare like-for-like securities with a single position per filer.
      const comparable = total > 0 && active.length === total && !!active[0].cusip && active.every(h => h.cusip === active[0].cusip)
      function leadersBy(field: 'shares' | 'weightPct') {
        if (!comparable || !active.every(h => Number.isFinite(h[field]))) return []
        const max = Math.max(...active.map(h => h[field]))
        return active.filter(h => h[field] === max)
          .map(({ id, institution, shares, weightPct }) => ({ id, institution, shares, weightPct }))
      }
      const byShares = leadersBy('shares')
      const byWeight = leadersBy('weightPct')
      const nextOffset = args.offset + rows.length
      const nextPage = nextOffset < active.length ? { ...args, offset: nextOffset } : undefined
      return {
        summary: [
          `${date}，已收录机构中有 ${total} 家披露持有${company.name}（${company.symbol}）。`,
          byShares.length ? `持有数量最多的是${byShares.map(h => h.institution).join('、')}（${byShares[0].shares.toLocaleString('en-US')} 份）。` : '',
          byWeight.length ? `组合仓位最高的是${byWeight.map(h => h.institution).join('、')}（${byWeight[0].weightPct.toFixed(2)}%）。` : '',
          !rows.length ? '本页无对应记录。' : nextPage ? '更多持仓可按 nextPage 续查。' : '',
        ].filter(Boolean).join('\n'),
        data: { reportDate: date, symbol: company.symbol, name: company.name, total, holders: rows,
          leaders: { byShares, byWeight }, nextPage },
        sources: [source(company.name, '/companies/' + company.symbol)], asOf: date, warnings: [basis, '仅覆盖已收录且报告期一致的机构。'],
      }
    }
    const changes = args.mode === 'changes'
    if (!args.holders || args.symbol || (changes ? args.holders.length !== 1 || args.quarter : args.holders.length < 2))
      throw new ToolError('共同持仓需提供 2–5 家机构，两季变动需提供一家机构且省略 quarter。两者都省略 symbol')
    const funds = args.holders.map(name => {
      const fund = identify(index, name)
      if (!('profile' in fund)) throw new ToolError('个人披露无法与机构 13F 比较')
      return fund
    })
    if (new Set(funds.map(f => f.id)).size !== funds.length) throw new ToolError('请使用不同机构，别名不能重复计算')
    const loaders = await Promise.all(funds.map(f => reports(index, f)))
    const selected = loaders.map(load => load(period))
    const first = selected[0]
    if (changes) {
      const prior = loaders[0]('previous')
      const counts = { new: 0, disclosed: 0, increase: 0, decrease: 0, unchanged: 0, exit: 0, omitted: 0 }
      for (const key of prior.positions.keys()) if (!first.positions.has(key)) counts[first.confidential ? 'omitted' : 'exit']++
      const rows = [...first.positions.values()].map(row => {
        const previous = prior.positions.get(row.cusip)
        const priorShares = previous?.shares ?? (prior.confidential ? null : 0)
        const shareChange = priorShares == null ? null : row.shares - priorShares
        const state = !previous ? (prior.confidential ? 'disclosed' : 'new')
          : row.shares === previous.shares ? 'unchanged' : row.shares > previous.shares ? 'increase' : 'decrease'
        counts[state]++
        return { ...row, priorShares, shareChange, state }
      }).filter(row => row.state !== 'unchanged')
      return {
        summary: `${first.institution}，${prior.reportDate} 至 ${date}。\n新增 ${counts.new} 项、增持 ${counts.increase} 项、减持 ${counts.decrease} 项、退出 ${counts.exit} 项。`,
        data: { id: first.id, reportDate: date, previousReportDate: prior.reportDate, counts, total: rows.length, changes: slice(rows, args) },
        asOf: date, sources: [source(first.institution, '/institutions/' + first.id), ...first.sources, ...prior.sources],
        warnings: [basis, ...first.warnings, ...prior.warnings, '比较两季申报股数，未调整拆股等公司行动。退出和未再披露只计数，保密缺项不推断买卖。'],
      }
    }
    const common = [...first.positions.values()].filter(row => selected.every(f => f.positions.has(row.cusip)))
    const rows = slice(common, args).map(({ cusip, name, symbol }) => ({ cusip, name, symbol,
      holders: selected.map(f => {
        const h = f.positions.get(cusip)!
        return { id: f.id, institution: f.institution, shares: h.shares, valueUsd: h.valueUsd, weightPct: h.weightPct }
      }),
    }))
    return {
      summary: `${date}，${selected.map(f => f.institution).join('、')} 共同持有 ${common.length} 项。\n`
        + (rows.slice(0, 5).map(h => h.symbol ?? h.name).join('、') || '本页无共同持仓。'),
      data: { reportDate: date, institutions: selected.map(f => f.id), total: common.length, holdings: rows },
      sources: [source('共同持仓', '/common?' + funds.map(f => 'fund=' + f.id).join('&')), ...selected.flatMap(f => f.sources)],
      asOf: date, warnings: [basis, ...selected.flatMap(f => f.warnings)],
    }
  })

export const holdTools = [getHoldings, compareHoldings]
