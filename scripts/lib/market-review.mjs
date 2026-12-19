// Replay the same public files through the real MCP tools. No requests to
// cron, refresh, account or subscription endpoints. JSON URLs are fixed.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTsLoader } from '../../tests/helpers/load-ts-module.mjs';

const local = fileURLToPath(new URL('../../../ewxtf/public/', import.meta.url));
const markets = ['us','hk','cn'];

export async function marketReview({live=false, dist=process.env.WISE_TICKS_DIST,
  boardFile=process.env.WISE_DAILY_BOARD_FILE} = {}) {
  const dir = dist || local;
  if (!live && !dist && !existsSync(dir)) return {状态:'独立主站，未提供 WiseTicks 数据',异常数:0};
  const errors = [], warnings = [], stats = {};
  const requireFact = (ok, label) => { if (!ok) throw Error(label); };
  const task = async (label, run) => {
    try { stats[label] = await run(); }
    catch (e) { errors.push(label + ' ' + e.message); }
  };
  const cache = new Map();
  const production = live && createTsLoader()('lib/mcp/ticks.ts');
  function ticks(path) {
    if (!cache.has(path)) cache.set(path, (async () => {
      if (live) return production.ticks(path);
      if (path === '/api/daily-board' && boardFile) return JSON.parse(readFileSync(boardFile,'utf8'));
      if (!/^\/(hold\/data|ipo-data)\/[a-z0-9-]+\.json$/.test(path)) throw Error('非公开快照路径');
      return JSON.parse(readFileSync(join(dir,path),'utf8'));
    })());
    return cache.get(path);
  }
  const load = createTsLoader({'./ticks':{ticks}});
  const html = path => readFileSync(join(dir,path,'index.html'),'utf8');
  await task('机构报告', async () => {
    const index = await ticks('/hold/data/index.json');
    const get = load('lib/mcp/hold.ts').holdTools[0].run;
    let checked=0, missing=0;
    // Only known examples on the network. Check every institution locally.
    const funds = live ? index.funds.filter(f=>['buffett','duan'].includes(f.id)) : index.funds;
    requireFact(funds.length > 0, '无可核验的机构');
    for (const f of funds) {
      requireFact(/^[a-z0-9-]+$/.test(f.id),'机构编号');
      const detail = await ticks('/hold/data/'+f.id+'.json');
      for (const quarter of ['current','previous']) {
        const report = detail[quarter], prefix = f.id+' '+quarter;
        const current = quarter === 'current';
        const count = current ? f.count : f.priorCount;
        const amount = current ? f.value : f.priorValue;
        if (!report) {
          requireFact(count == null && amount == null,prefix+' 缺报误作数字');
          missing++;
          continue;
        }
        const result = await get({holder:f.id,quarter,limit:1});
        requireFact(result.asOf === index[quarter+'ReportDate'] && result.data.filingDate === report.filingDate
          && result.data.filingDate === (current ? f.filingDate : f.previousFilingDate), prefix+' 日期不符');
        requireFact(result.data.total === count && result.data.totalValueUsd === amount,prefix+' 股票数量或申报金额不符');
        requireFact(report.sources.every(s=>result.sources.some(link=>link.url===s.url)),prefix+' 来源不符');
        if (!live && dist) {
          const page = html('/hold/institutions/'+f.id);
          requireFact([result.asOf,report.filingDate,...report.sources.map(s=>s.url)].every(v=>page.includes(v)),prefix+' 页面缺少原件或日期');
        }
        checked++;
      }
    }
    if (missing) warnings.push('缺少对应期申报 '+missing+' 份，未按零计算');
    return {机构:funds.length,已对账:checked,缺报:missing,报告期:index.currentReportDate,上期:index.previousReportDate};
  });
  await task('IPO', async () => {
    const get = load('lib/mcp/ipo.ts').ipoTools[0].run;
    const result = await get({mode:'history',limit:1});
    const data = result.data, times = [], rows=[];
    for(const market of markets) {
      const snap=await ticks('/ipo-data/'+market+'.json');
      const c=data.coverage.find(row=>row.market===market);
      const m=data.byMarket.find(row=>row.market===market);
      requireFact(c?.updatedAt && c.updatedAt===snap.updatedAt && (c.partialUpdatedAt??null)===(snap.partialUpdatedAt??null), market+' 完整 / 部分日期不符');
      times.push(c.updatedAt);
      requireFact(m && m.listed===m.sample+m.missing && m.sample===m.positive+m.flat+m.negative,market+' 样本分母不符');
      requireFact(!snap.partialUpdatedAt || c.partial,market+' 部分补充误标完整');
      const undated=snap.records.filter(r=>!r.retrievedAt&&!r.updatedAt).length;
      if (c.stale || c.partial) warnings.push(market+' 覆盖不全或延迟，请看各市场日期');
      if (undated) warnings.push(market+' '+undated+' 条缺少单条更新及采集时间');
      if (!live && dist) {
        const page=html('/ipo/'+market);
        requireFact(page.includes('已收录 '+snap.records.length+' 条') && page.includes('已确认上市 '+m.listed+' 条') &&
          (!m.sample || page.includes('首日样本 '+m.sample+' 只')),market+' 页面样本与 MCP 不符');
        requireFact([c.updatedAt,c.partialUpdatedAt].filter(Boolean).every(v=>page.includes(v)),market+' 页面日期不符');
      }
      rows.push({市场:market,记录:snap.records.length,上市:m.listed,有效首日:m.sample,缺失:m.missing,
        完整更新:c.updatedAt,部分更新:c.partialUpdatedAt,延迟:c.stale,覆盖不全:c.partial,缺单条时间:undated});
    }
    requireFact(result.asOf===times.sort((a,b)=>Date.parse(a)-Date.parse(b))[0],'整体日期晚于完整覆盖');
    return rows;
  });
  if (live || boardFile) {
    for (const view of ['quota','premium']) await task(view==='quota'?'场外代销':'ETF', async () => {
      const isEtf = view==='premium';
      const board=await ticks('/api/daily-board');
      const section = isEtf ? board.etfs : board.funds;
      const result=await load('lib/mcp/funds.ts').fundTools[0].run({view,limit:90});
      const {rows,partial,fresh,expectedDate}=result.data;
      requireFact(rows.length===section.data.length && !partial,'看板行数或覆盖异常');
      for (const row of rows) {
        const r=section.data.find(r=>r.code===row.code);
        requireFact(r && (row.freshness!=='fresh' || expectedDate===row.asOf),row.code+' 时点不符');
        if (isEtf && row.premiumPct!=null)
          requireFact(Math.abs((r.market_price/r.nav-1)*100-row.premiumPct)<=.011 && row.navAsOf,row.code+' 折溢价或净值日不符');
        if (!isEtf && row.status!=='unknown') {
          const agency=r.subscription_channels?.agency??r;
          requireFact(row.status===(agency.status??r.subscription_status) &&
            (row.dailyLimitCny==null || row.dailyLimitCny===agency.daily_limit_cny),row.code+' 代销口径不符');
        }
        if (!live && dist && ['fresh','stale'].includes(row.freshness)) {
          const page=html('/'+row.kind+'/'+row.code);
          const fact=page.match(/最近收录(?:溢价|代销额度)<\/small><b>([^<]+)<\/b>/)?.[1] ?? '';
          requireFact(fact.includes(row.asOf) && (row.freshness!=='stale'||fact.includes('历史快照')) &&
            (isEtf ? fact.includes(row.navAsOf.slice(0,10)) && fact.includes(row.premiumPct.toFixed(2)+'%') :
              (row.dailyLimitCny ? fact.includes(row.dailyLimitCny+'元') : fact.includes(row.label))),row.code+' HTML 与看板快照不符');
        }
      }
      const unknown=rows.filter(r=>r.freshness==='unavailable').length;
      if (unknown===rows.length) throw Error('全部产品待确认');
      if (fresh!==rows.length) warnings.push(view+' '+(rows.length-fresh)+' 条历史、日期错位或不可用');
      return {份额:rows.length,符合日期:fresh,目标日:expectedDate,截至:result.asOf,待确认:unknown};
    });
  } else stats.日看板='未指定同版快照，离线测试仅验口径';
  return {范围:live?'线上公开快照与本地 MCP':dist?'本地双站构建与 MCP':'本地公开文件与 MCP',...stats,提示:warnings,异常数:errors.length,异常:errors};
}
