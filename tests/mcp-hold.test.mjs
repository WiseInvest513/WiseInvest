import assert from 'node:assert/strict'
import test from 'node:test'
import { createTsLoader } from './helpers/load-ts-module.mjs'

const current = '2026-09-30'
const previous = '2026-06-30'
const stock = (cusip, shares, attrs) => ({
  cusip, name: cusip + ' INC', shares, value: 5 * shares, shareType: 'SH', securityClass: 'COM', option: '', ...attrs,
})
const report = (reportDate, holdings) => ({
  reportDate, holdings, filingDate: '2026-11-10', confidential: false,
  sources: [{ form: '13F-HR', url: 'https://www.sec.gov/example' }],
})
function fixture(modify = () => {}) {
  const index = {
    currentReportDate: current, previousReportDate: previous, fetchedAt: '2026-11-17',
    funds: [
      { id: 'buffett', name: '巴菲特', count: 2, profile: { name: '伯克希尔', person: '沃伦·巴菲特', searchAliases: ['Warren Buffett'] } },
      { id: 'duan', name: '段永平', count: 2, profile: { name: 'H&H', person: '段永平' } },
    ],
    people: [{ id: 'pelosi', name: '南希·佩洛西' }, { id: 'vance', name: '万斯' }],
    companies: [{ symbol: 'AAPL', name: '苹果', holders: [
      stock('A', 500, { fundId: 'buffett', fundName: '伯克希尔', reportDate: current, previousReportDate: previous, priorShares: 400 }),
      stock('A', 0, { fundId: 'duan', fundName: 'H&H', reportDate: current, state: 'exit', previousReportDate: previous, priorShares: 50 }),
      stock('A', 30, { fundId: 'wrong', fundName: '异期', reportDate: previous }),
      stock('A', 90, { fundId: 'put', fundName: '认沽', reportDate: current, option: 'PUT' }),
    ] }],
  }
  const buffett = {
    id: 'buffett',
    current: report(current, [stock('A', 500), stock('B', 10), stock('C', 1100, { option: 'CALL' }),
      stock('D', 1, { shareType: 'PRN' }), stock('E', 1, { securityClass: 'W EXP' }), stock('F', 0)]),
    previous: report(previous, [stock('A', 400), stock('Z', 1)]),
  }
  const duan = {
    id: 'duan',
    current: report(current, [stock('A', 0, { state: 'exit' }), stock('B', 20), stock('C', 1100), stock('D', 1), stock('E', 1)]),
    previous: report(previous, [stock('A', 50)]),
  }
  const disclosures = { verifiedAt: '2026-11-17', people: index.people.map(person => ({
    ...person, mode: person.id === 'pelosi' ? 'transactions' : 'annual', summary: '个人披露摘录', sources: [],
    periodLabel: '历史摘录', records: [{ name: '苹果', amount: '$1,001–$15,000', note: '配偶资产', extra: '忽略其他字段' }],
  })) }
  const files = { index, buffett, duan, disclosures }
  modify(files)
  const calls = []
  const load = createTsLoader({ './ticks': { ticks: async path => {
    calls.push(path)
    return files[/^\/hold\/data\/([a-z]+)\.json$/.exec(path)?.[1]]
  } } })
  const { holdTools: [get, compare] } = load('lib/mcp/hold.ts')
  return { get: get.run, compare: compare.run, calls }
}

test('目录不拉取明细，别名解析至机构申报，股票总额与分页独立', async () => {
  const { get, calls } = fixture()
  assert.equal((await get({})).data.total, 4)
  assert.deepEqual(calls, ['/hold/data/index.json'])
  const { data, sources } = await get({ holder: 'Warren Buffett', limit: 1 })
  assert.equal(data.institution, '伯克希尔')
  assert.equal(data.totalValueUsd, 2550)
  assert.equal(data.total, 2)
  assert.deepEqual(data.holdings.map(h => h.symbol), ['AAPL'])
  assert.equal(sources[1].url, 'https://www.sec.gov/example')
  assert.equal((await get({ holder: '巴菲特', quarter: '2026Q2' })).data.holdings[0].shares, 400)
  await assert.rejects(get({ holder: '巴菲特', quarter: '2026Q1' }), /仅收录/)
  await assert.rejects(get({ holder: '../../other' }), /唯一匹配/)
  assert.ok(calls.every(p => /^\/hold\/data\/(index|buffett)\.json$/.test(p)))
})

test('交易申报保留区间与归属，年度摘录不作为 13F 参与比较', async () => {
  const { get, compare } = fixture()
  const { data } = await get({ holder: '佩洛西' })
  assert.equal(data.mode, 'transactions')
  assert.equal(data.records[0].amount, '$1,001–$15,000')
  assert.equal(data.records[0].note, '配偶资产')
  assert.ok(!('extra' in data.records[0]))
  assert.equal((await get({ holder: '万斯' })).data.mode, 'annual')
  await assert.rejects(compare({ mode: 'common', holders: ['万斯', 'duan'] }), /无法与机构/)
})

test('同季共同持仓仅取仍持有的相同 CUSIP，排除期权、权证、本金与重复机构', async () => {
  const { compare } = fixture()
  const input = { mode: 'common', holders: ['buffett', '段永平'] }
  assert.deepEqual((await compare(input)).data.holdings.map(r => r.cusip), ['B'])
  assert.deepEqual((await compare({ ...input, quarter: 'previous' })).data.holdings.map(r => r.cusip), ['A'])
  await assert.rejects(compare({ ...input, holders: ['巴菲特', '伯克希尔'] }), /不同机构/)
  const mismatch = fixture(f => { f.duan.current.reportDate = previous })
  await assert.rejects(mismatch.compare(input), /一致的申报/)
})

test('两季股数变化单列退出数量，缺失报告和保密缺项不能当作零', async () => {
  const args = { mode: 'changes', holders: ['巴菲特'] }
  const { data } = await fixture().compare(args)
  assert.deepEqual(data.changes.map(r => [r.state, r.shareChange]), [['increase', 100], ['new', 10]])
  assert.equal(data.counts.exit, 1)
  const missing = fixture(f => { f.buffett.previous = null })
  await assert.rejects(missing.compare(args), /一致的申报/)
  const hidden = fixture(f => { f.buffett.previous.confidential = true })
  assert.equal((await hidden.compare(args)).data.changes[1].shareChange, null)
  const corrupt = fixture(f => { f.buffett.current.holdings[0].value = null })
  await assert.rejects(corrupt.compare(args), /数量或金额/)
  const zero = fixture(f => { f.buffett.previous.holdings.push(stock('F', 0, { value: 344 })) })
  const result = await zero.compare(args)
  assert.equal(result.data.counts.exit, 1)
  assert.match(result.warnings.join(' '), /零股记录列值 344/)
})

test('公司反查排除异期、期权与已退出持仓，上一季按当季股数独立计算', async () => {
  const { compare, calls } = fixture()
  const args = { mode: 'company', symbol: 'aapl' }
  assert.deepEqual((await compare(args)).data.holders.map(h => h.id), ['buffett'])
  assert.deepEqual((await compare({ ...args, quarter: 'previous' })).data.holders.map(h => h.shares), [400, 50])
  assert.ok(calls.every(p => p === '/hold/data/index.json'))
})

test('数量与仓位分别按整季样本排名，分页不影响最高仓位和并列结果', async () => {
  const { compare } = fixture(({ index }) => {
    const { holders } = index.companies[0]
    holders[0].weight = 3
    for (const name of ['乙', '丙']) holders.push(stock('A', 100, { fundId: name, fundName: name, reportDate: current, weight: 15 }))
  })
  const { data, summary } = await compare({ mode: 'company', symbol: 'AAPL', limit: 1 })
  assert.equal(data.total, 3)
  assert.equal(data.holders.length, 1)
  assert.deepEqual(data.leaders.byShares.map(h => h.id), ['buffett'])
  assert.deepEqual(data.leaders.byWeight.map(h => h.id), ['乙', '丙'])
  assert.match(summary, /乙、丙.*15\.00%/)
  const second = (await compare(data.nextPage)).data
  assert.equal(second.holders[0].id, '乙')
  assert.deepEqual(second.leaders, data.leaders)
  assert.equal((await compare(second.nextPage)).data.nextPage, undefined)
})

test('缺失权重或混有不同证券时不推断仓位最高的机构', async () => {
  const args = { mode: 'company', symbol: 'AAPL' }
  assert.deepEqual((await fixture().compare(args)).data.leaders.byWeight, [])
  const { compare } = fixture(({ index }) => {
    const { holders } = index.companies[0]
    holders[0].weight = 20
    holders.push(stock('B', 100, { fundId: 'b', fundName: 'B', reportDate: current, weight: 10 }))
  })
  assert.deepEqual((await compare(args)).data.leaders, { byShares: [], byWeight: [] })
})

test('目录和明细按所选报告期返回，提交日期、采集时间和原始申报各自可查', async () => {
  const { get }=fixture()
  const dir=await get({quarter:'previous'})
  assert.equal(dir.asOf,previous)
  assert.equal(dir.data.fetchedAt,'2026-11-17')
  const item=await get({holder:'buffett'})
  assert.equal(item.asOf,current)
  assert.match(item.summary,/提交日为 2026-11-10/)
  for(const change of [{filingDate:'2026-02-31'},{filingDate:'2026-06-30'},{sources:[]},
    {sources:[{form:'13F-HR',url:'https://www.sec.gov.example.org/'}]}])
    await assert.rejects(fixture(f=>Object.assign(f.buffett.current,change)).get({holder:'buffett'}),/无法核实/)
})
