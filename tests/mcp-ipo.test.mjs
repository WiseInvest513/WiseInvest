import assert from 'node:assert/strict'
import test from 'node:test'
import { createTsLoader } from './helpers/load-ts-module.mjs'

const day = '2024-01-04'
const stamp = new Date().toISOString()
const link = 'https://www.example.com/report'
const offering = (symbol, attrs) => ({
  id: symbol, symbol, name: symbol + ' Corp', currency: 'USD', price: 10,
  sourceUrl: link, source: '示例', status: 'listed', listingDate: day, ...attrs,
})
const file = (market, records) => ({ market, records, status: 'ok', updatedAt: stamp })
function fixture(modify = () => {}) {
  const us = offering('ABC', { status: 'priced', listingDate: undefined, filingDate: '2024-01-01' })
  const hk = offering('01234', {
    currency: 'HKD', firstDayAsOf: '2024-01-05', firstDaySourceUrl: link, firstDayGain: 10,
  })
  const files = {
    us: { ...file('us', [us]), status: 'stale', updatedAt: '2024-01-01', partialUpdatedAt: stamp, warning: '日历不完整' },
    hk: file('hk', [hk]),
    cn: file('cn', [offering('000001', { currency: 'CNY', firstDayGain: -5 }),
      offering('000002', { currency: 'CNY', firstDayGain: 0 }), offering('000003', { currency: 'CNY' })]),
    identity: { version: 1, updatedAt: stamp, records: { us: {}, cn: {}, hk: {
      '01234': { symbol: '01234', listingDate: day, identitySourceUrl: link, nameZh: '示例公司' },
    } } },
    enrichment: { version: 1, updatedAt: stamp, markets: {
      cn: { records: {} }, hk: { records: {} }, us: { stats: { status: 'partial' }, records: {
        ABC: { ...us, listingDate: day, listingSourceUrl: link,
          milestones: { 1: { date: day, close: 12, gain: 20, sourceUrl: link } } },
      } },
    } },
  }
  modify(files)
  const calls = []
  const load = createTsLoader({ './ticks': { ticks: async path => {
    calls.push(path)
    const file = files[/^\/ipo-data\/([a-z]+)\.json$/.exec(path)?.[1]]
    if (!file) throw new Error('missing')
    return file
  } } })
  return { calls, run: load('lib/mcp/ipo.ts').ipoTools[0].run }
}

test('跨市场按有效样本等权，缺失与错日收盘排除，平盘进入分母，分页不改变统计', async () => {
  const { data, warnings } = await fixture().run({ mode: 'history', limit: 1 })
  assert.deepEqual(data.byMarket.map(m => [m.market, m.listed, m.sample]), [['us', 1, 1], ['hk', 1, 0], ['cn', 3, 2]])
  assert.equal(data.issues.length, 1)
  assert.equal(data.listed, 5)
  assert.equal(data.missing, 2)
  assert.equal(data.sample, 3)
  assert.equal(data.flat, 1)
  assert.equal(data.winRatePct, 33.3333)
  assert.equal(data.averageGainPct, 5)
  assert.equal(data.partial, true)
  assert.equal(data.stale, true)
  assert.equal(data.coverage[0].updatedAt, '2024-01-01')
  assert.equal(data.coverage[0].partialUpdatedAt, stamp)
  assert.match(warnings.join(' '), /日历不完整/)
})

test('港股代码归一化，匹配同一发行的译名，错日资料不合并', async () => {
  const { run, calls } = fixture()
  const { data } = await run({ mode: 'detail', market: 'hk', query: '1234.HK' })
  assert.equal(data.issue.name, '示例公司')
  assert.equal(data.issue.firstDayGainPct, null)
  assert.ok(!calls.includes('/ipo-data/us.json'))
  const changed = fixture(f => { f.identity.records.hk['01234'].listingDate = '2024-01-01' })
  assert.equal((await changed.run({ mode: 'search', query: '示例公司' })).data.total, 0)
})

test('代码复用时返回候选，详情按发行 ID 解析，行情不跨发行合并', async () => {
  const { run } = fixture(f => { f.us.records.push(offering('ABC', { id: 'old-id', name: 'Older Corp' })) })
  const { data, warnings } = await run({ mode: 'detail', query: 'ABC' })
  assert.equal(data.total, 2)
  assert.match(warnings.join(' '), /多个发行/)
  const old = await run({ mode: 'detail', query: 'old-id' })
  assert.equal(old.data.issue.firstDayGainPct, null)
})

test('预计日不可自动转为上市，错误收盘价、报价代码与报价日期不能确认上市', async () => {
  for (const modify of [q => { q.milestones[1].gain = 25 }, q => { q.symbol = 'XYZ' }, q => { q.listingDate = '2024-01-03' }]) {
    const { run } = fixture(f => {
      f.us.records[0].expectedDate = day
      modify(f.enrichment.markets.us.records.ABC)
    })
    const { data } = await run({ mode: 'history', market: 'us' })
    assert.equal(data.listed, 0)
    assert.equal(data.winRatePct, null)
    assert.equal(data.averageGainPct, null)
  }
})

test('按市场和区间查申购中、截止及预计上市，过期安排保留待核实标签', async () => {
  const { run } = fixture(f => {
    f.hk.records = [offering('00005', {
      status: 'subscription', listingDate: undefined, applyDate: '2024-01-02', applyEndDate: '2024-01-05',
      expectedDate: '2024-01-09', expectedDateKind: 'listing',
    })]
  })
  const { data } = await run({ mode: 'calendar', market: 'hk', from: day, to: '2024-01-09' })
  assert.equal(data.total, 1)
  assert.equal(data.issues[0].status, 'unconfirmed')
  assert.deepEqual(data.issues[0].events.map(e => e.label), ['申购中', '申购截止', '原预计上市'])
  await assert.rejects(run({ from: '2024-02-30' }))
  await assert.rejects(run({ from: day, to: '2024-01-01' }))
})

test('部分市场或补充源不可用时保留其余已核实样本，全部失败时拒绝返回伪零', async () => {
  const { run } = fixture(f => {
    delete f.hk
    delete f.enrichment
    delete f.identity
  })
  const { data } = await run({ mode: 'history' })
  assert.equal(data.sample, 2)
  assert.equal(data.partial, true)
  assert.equal(data.coverage[1].status, 'unavailable')
  assert.deepEqual(data.byMarket.map(m => m.market), ['us', 'cn'])
  await assert.rejects(run({ market: 'hk' }), /暂不可用/)
})

test('上次完整成功与部分补充、重试分开，跨市场缺失不冒充同日完整快照', async () => {
  const {run}=fixture(f=>{ f.us.attemptedAt=stamp })
  const result=await run({mode:'history'})
  assert.equal(result.asOf,'2024-01-01')
  assert.equal(result.data.coverage[0].attemptedAt,stamp)
  assert.ok(result.warnings.some(w=>w.includes('部分补充') && w.includes('2024-01-01')))
  for (const updatedAt of ['2099-01-01','2026-02-31','bad']) {
    const x=await fixture(f=>{f.hk.updatedAt=updatedAt}).run({market:'hk'})
    assert.equal(x.asOf,null)
    assert.equal(x.data.partial,true)
    assert.equal(x.data.stale,true)
  }
  for(const modify of [f=>{f.hk.status='unavailable'},f=>{f.hk.records=[]},f=>{f.hk.records.push(f.hk.records[0])}]){
    const x=fixture(modify)
    assert.equal((await x.run({mode:'history'})).asOf,null)
    await assert.rejects(x.run({market:'hk'}),/暂不可用/)
  }
})
