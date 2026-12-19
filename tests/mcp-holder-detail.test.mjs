import assert from 'node:assert/strict'
import test from 'node:test'
import { createTsLoader } from './helpers/load-ts-module.mjs'

const current = '2026-09-30'
const previous = '2026-06-30'
const position = (cusip, shares, name = cusip) => ({
  cusip, name, shares, value: 10 * shares, securityClass: 'COM', shareType: 'SH',
})
const apple = position('037833100', 7, 'APPLE INC')
const indexRow = { ...apple, fundId: 'buffett', reportDate: current, previousReportDate: previous, priorShares: 15 }
const query = { holder: '巴菲特', symbol: 'aapl', quarter: 'previous', limit: 1 }

function fixture(modify = () => {}) {
  const report = (reportDate, stock) => ({
    reportDate, confidential: false, filingDate: '2026-11-10',
    holdings: [...Array.from({ length: 12 }, (_, i) => position('BIG' + i, 100)), stock],
    sources: [{ form: '13F-HR', url: 'https://www.sec.gov/' + reportDate }],
  })
  const index = {
    currentReportDate: current, previousReportDate: previous,
    funds: [{ id: 'buffett', name: '巴菲特', profile: { name: '伯克希尔', person: '沃伦·巴菲特' } }],
    people: [{ id: 'pelosi', name: '佩洛西' }],
    companies: [{ symbol: 'AAPL', name: '苹果', holders: [{ ...indexRow }] }],
  }
  const buffett = { id: 'buffett', current: report(current, { ...apple }),
    previous: report(previous, position(apple.cusip, 15, 'APPLE INCORPORATED')) }
  modify(index.companies[0].holders, buffett)
  const load = createTsLoader({ './ticks': { ticks: async path => {
    if (path === '/hold/data/index.json') return index
    if (path === '/hold/data/buffett.json') return buffett
    assert.fail('Unexpected request ' + path)
  } } })
  return load('lib/mcp/hold.ts').holdTools[0].run
}

test('按证券代码筛选在分页之前，持仓金额、占比和来源仍按当季完整申报计算', async () => {
  const get = fixture()
  const result = await get(query)
  const { data } = result
  assert.equal(data.institution, '伯克希尔')
  assert.equal(data.symbol, 'AAPL')
  assert.equal(data.total, 13)
  assert.equal(data.totalValueUsd, 12150)
  assert.equal(data.matchedTotal, 1)
  assert.equal(data.reportDate, previous)
  assert.equal(result.asOf, previous)
  assert.equal(result.sources[1].url, 'https://www.sec.gov/' + previous)
  assert.match(result.summary, /AAPL 15 股/)
  assert.equal(data.holdings[0].weightPct, 1.2346)
  assert.equal(data.holdings[0].name, 'APPLE INCORPORATED')
  assert.deepEqual((await get({ ...query, quarter: '2026Q2' })).data, data)
  assert.equal((await get({ holder: 'buffett', symbol: 'AAPL' })).data.holdings[0].shares, 7)
  assert.equal((await get({ holder: 'buffett', limit: 1 })).data.holdings[0].shares, 100)
  const next = await get({ ...query, offset: 1 })
  assert.equal(next.data.matchedTotal, 1)
  assert.deepEqual(next.data.holdings, [])
  assert.match(next.summary, /本页无对应持仓/)
})

test('本季退出的证券仍可按上季股数查询，保密申报未匹配时不推断清仓', async () => {
  const get = fixture(([row], fund) => {
    Object.assign(row, { shares: 0, state: 'omitted' })
    fund.current.holdings.pop()
    fund.current.confidential = true
  })
  assert.equal((await get(query)).data.holdings[0].shares, 15)
  const result = await get({ ...query, quarter: 'current' })
  assert.equal(result.data.matchedTotal, 0)
  assert.deepEqual(result.data.holdings, [])
  assert.match(result.summary, /未匹配到 AAPL.*无法据此判断/)
  assert.match(result.warnings.join(' '), /保密项目/)
})

test('排除异期、其他机构和期权，重复索引不重复计数', async () => {
  const get = fixture(rows => rows.push({ ...indexRow }, { ...indexRow, fundId: 'duan', priorShares: 30 },
    { ...indexRow, previousReportDate: '2026-03-31', priorShares: 19 }, { ...indexRow, option: 'PUT', priorShares: 9 }))
  assert.deepEqual((await get(query)).data.holdings.map(h => h.shares), [15])
})

test('索引缺失、报告期错误、报告缺失和股数矛盾时明确报错，不回退到其他季度或头部持仓', async () => {
  const get = fixture()
  await assert.rejects(get({ symbol: 'AAPL' }), /请提供 holder/)
  await assert.rejects(get({ ...query, holder: 'pelosi' }), /单独披露人物不支持/)
  await assert.rejects(get({ ...query, symbol: 'ZZZZ' }), /未收录在公司反查索引/)
  await assert.rejects(get({ ...query, symbol: '../AAPL' }))
  await assert.rejects(get({ ...query, quarter: '2026Q1' }), /仅收录/)
  await assert.rejects(fixture((_, f) => { f.previous = null })(query), /缺少.*2026-06-30/)
  await assert.rejects(fixture(([row]) => { row.priorShares++ })(query), /索引与申报明细不一致/)
  await assert.rejects(fixture(([row]) => { row.cusip = 'UNRELATED' })(query), /索引与申报明细不一致/)
})
