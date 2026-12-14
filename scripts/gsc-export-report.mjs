#!/usr/bin/env node
// Read-only, offline. No OAuth, no upload and no exported data in the checkout.
import { execFileSync } from 'node:child_process';
import { realpathSync, writeFileSync } from 'node:fs';
import { dirname, basename, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const load = createArticleModuleLoader(root);
const { getArticleIdByPath, getArticleRoute } = load('lib/article-routes.ts');
const { getAllArticles } = load('lib/articles.ts');
const { platforms, getPlatformHref, getPlatformsForArticle } = load('lib/platforms.ts');
const origin = 'https://www.wise-invest.org';
const titles = new Map(getAllArticles().map(a => [a.id, a.title]));

// Use the workbook's typed cells, never formulas as executable input. Only the
// necessary sheets cross the subprocess boundary. No CSV or temporary files.
const reader = `
import sys
sys.path = [p for p in sys.path if p]
import json, openpyxl
sheets = json.loads(sys.argv[1])
book = openpyxl.load_workbook(sys.argv[2], read_only=True, data_only=True, keep_links=False)
try:
    print(json.dumps({s: list(book[s].values) for s in sheets}, default=str))
finally:
    book.close()
`;

function read(file, sheets, python) {
  if (!file.toLowerCase().endsWith('.xlsx')) throw Error('请使用 Search Console 的 XLSX 导出文件');
  const book = JSON.parse(execFileSync(python, ['-E', '-B', '-c', reader, JSON.stringify(Object.keys(sheets)), resolve(file)],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));
  return Object.fromEntries(Object.entries(sheets).map(([name, header]) => {
    const [actual, ...rows] = book[name];
    if (JSON.stringify(actual) !== JSON.stringify(header)) throw Error(name + '表头不符，请检查导出语言和维度');
    return [name, rows.filter(row => row.some(v => v != null && v !== ''))];
  }));
}

const performanceHeader = ['点击次数', '展示', '点击率', '排名'];
export function readExports({ performance, coverage, drilldown, python = 'python3' }) {
  const data = read(performance, {
    图表: ['日期', ...performanceHeader], 查询数: ['热门查询', ...performanceHeader],
    网页: ['排名靠前的网页', ...performanceHeader], 设备: ['设备', ...performanceHeader], 过滤器: ['过滤器', '值'],
  }, python);
  const index = coverage && read(coverage, {
    图表: ['日期', '未编入索引', '已编入索引', '展示'], 严重问题: ['原因', '来源', '验证', '网页'], 元数据: ['资源', '值'],
  }, python);
  const detail = drilldown && read(drilldown, {
    表格: ['网址', '上次抓取日期'], 图表: ['日期', '受影响的网页数'], 元数据: ['资源', '值'],
  }, python);
  return { data, index, detail, files: [performance, coverage, drilldown].filter(Boolean).map(f => basename(f)) };
}

export function classify(url) {
  const u = new URL(url);
  const raw = { url, query: !!u.search, anchor: !!u.hash, key: url };
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.port) throw Error('网址非公开网页');
  if (u.pathname.startsWith('/_next/')) return { ...raw, type: '静态资源' };
  if (!['wise-invest.org', 'www.wise-invest.org'].includes(u.hostname)) return { ...raw, type: '其他主机' };
  const id = getArticleIdByPath(u.pathname);
  const path = id ? getArticleRoute({ id }) : u.pathname.replace(/\/$/, '') || '/';
  if (id) return { ...raw, key: origin + path, id, type: '文章', legacy: u.pathname.replace(/\/$/, '') !== path };
  if (platforms.some(p => getPlatformHref(p.slug) === path)) return { ...raw, key: origin + path, type: '产品专题' };
  return { ...raw, type: '主站其他页面' };
}

function metrics(rows) {
  const seen = new Set();
  return rows.map(([label, clicks, impressions, , position]) => {
    if (typeof label !== 'string' || !label.trim() || seen.has(label)) throw Error('维度为空或重复，请导出单一期间的报表');
    seen.add(label);
    if (![clicks, impressions].every(n => Number.isSafeInteger(n) && n >= 0)
      || (impressions > 0 && (!Number.isFinite(position) || position <= 0)) || (impressions === 0 && clicks > 0)) {
      throw Error('点击、展示或平均排名缺失或异常');
    }
    return { label, clicks, impressions, position: impressions ? position : null };
  });
}

export function aggregate(rows) {
  let clicks = 0, impressions = 0, weighted = 0;
  for (const row of rows) {
    clicks += row.clicks;
    impressions += row.impressions;
    weighted += row.position * row.impressions;
  }
  return { clicks, impressions, ctr: impressions ? clicks / impressions : null, position: impressions ? weighted / impressions : null };
}

function groupsByKey(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.key)) map.set(row.key, []);
    map.get(row.key).push(row);
  }
  return [...map].map(([key, group]) => ({
    key, type: group[0].type, id: group[0].id, variants: group.length,
    canonicalPresent: group.some(row => row.url === key), ...aggregate(group),
  }));
}

const byImpressions = (a, b) => b.impressions - a.impressions || b.clicks - a.clicks;
const byClicks = (a, b) => b.clicks - a.clicks || byImpressions(a, b);
const dateOf = value => String(value).slice(0, 10);
const byDay = (a, b) => dateOf(a[0]).localeCompare(dateOf(b[0]));

export function analyze(data) {
  const days = metrics([...data.图表].sort(byDay));
  if (!days.length) throw Error('图表没有可用的日数据');
  const pages = metrics(data.网页).map(row => ({ ...row, ...classify(row.label) }));
  const queries = metrics(data.查询数).sort(byImpressions);
  const grouped = groupsByKey(pages);
  const articles = grouped.filter(row => row.type === '文章').sort(byImpressions);
  const byKey = new Map(grouped.map(row => [row.key, row]));
  const products = platforms.map(product => {
    const key = origin + getPlatformHref(product.slug);
    const guide = origin + getArticleRoute({ id: product.mainArticleId });
    return { name: product.name, key, guide, landing: byKey.get(key), tutorial: byKey.get(guide) };
  });
  return { days, pages, grouped, queries, products, articles, devices: metrics(data.设备) };
}

const number = n => n.toLocaleString('zh-CN');
const pct = n => n === null ? '—' : (100 * n).toFixed(2) + '%';
const values = row => [number(row.clicks), number(row.impressions), pct(row.ctr), row.position?.toFixed(2) ?? '—'];
const columns = ['点击', '展示', '点击率', '平均排名'];
const escape = s => String(s).replace(/[\r\n]+/g, ' ').replace(/[\\|*_<>\x60[\]]/g, '\\$&');
const link = (title, key) => '[' + escape(title) + '](' + key + ')';
function table(head, rows) {
  const line = cells => '| ' + cells.join(' | ') + ' |';
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
}
const unique = (rows, field) => new Set(rows.map(row => row[field])).size;
const issueDate = rows => [...rows].sort(byDay).at(-1);
const rowCounts = rows => [rows.length, unique(rows, 'url'), unique(rows, 'key')];
const rowLabels = ['原始行', '独立网址', '归一后'];
function breakdown(rows, performance) {
  const groups = [['总计', rows]];
  for (const type of new Set(rows.map(r => r.type))) groups.push([type, rows.filter(r => r.type === type)]);
  return table(['页面类型', ...rowLabels, ...(performance ? columns : [])],
    groups.map(([name, items]) => [name, ...rowCounts(items), ...(performance ? values(aggregate(items)) : [])]));
}
const articleLink = row => link(titles.get(row.id) ?? row.id, row.key);

function indexSection(index, detail) {
  const lines = ['## 索引检查'];
  if (index) {
    const latest = issueDate(index.图表.filter(([, no, yes]) => Number.isFinite(no) && Number.isFinite(yes)));
    if (!latest) throw Error('索引图表缺少有效日期和数量');
    const [date, excluded, indexed] = latest;
    lines.push(dateOf(date) + ' 的索引图表记录已编入 ' + number(indexed) + ' 个网址，未编入 ' + number(excluded) + ' 个。范围为' + escape(Object.fromEntries(index.元数据).站点地图) + '。',
      table(['未编入原因', '网址数'], index.严重问题.map(([reason, , , count]) => [escape(reason), number(count)])));
  }
  if (detail) {
    const [date, count] = issueDate(detail.图表);
    const rows = detail.表格.map(([url]) => classify(url));
    const articles = rows.filter(r => r.id);
    const canonical = articles.filter(r => r.url === r.key);
    const candidates = rows.filter(r => r.type === '产品专题' && r.url === r.key);
    const dates = detail.表格.map(([, d]) => dateOf(d)).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
    const reason = Object.fromEntries(detail.元数据).问题名称;
    lines.push('### ' + escape(reason),
      dateOf(date) + ' 的图表显示 ' + count + ' 个受影响网址。下面按明细表重新分类，静态资源优先单列，包含其他子域的资源。' +
        (dates.length ? '明细中最晚抓取日期为 ' + dates.at(-1) + '。' : ''),
      breakdown(rows, false),
      '文章明细里有 ' + canonical.length + ' 行直接指向当前标准地址，' + articles.filter(r => r.legacy).length + ' 行是历史路径，' +
        articles.filter(r => r.query).length + ' 行带查询参数。后两类可以重叠。旧地址或带参数地址出现在明细中，不能证明对应的当前文章也有同一问题。',
      '先在 Search Console 逐条检查当前标准地址，确认 Google 选择的规范页、最近抓取时间与索引状态。旧网址再查跳转目标和内链。');
    if (candidates.length) lines.push('明细中的产品专题包括 ' + candidates.map(r => link(r.key.slice(origin.length), r.key)).join('、') + '。');
    if (canonical.length) lines.push('<details><summary>查看明细中出现的当前文章标准地址</summary>\n\n' +
      [...new Map(canonical.map(r => [r.key, r])).values()].map(r => '- ' + articleLink(r)).join('\n') + '\n\n</details>');
  }
  return lines.join('\n\n');
}

export function report({ data, index, detail, files }) {
  const { days, devices, pages, grouped, queries, products, articles } = analyze(data);
  const total = aggregate(days);
  const productPages = products.filter(p => p.landing).sort((a, b) => byImpressions(a.landing, b.landing));
  const main = products.filter(p => p.tutorial).sort((a, b) => byImpressions(a.tutorial, b.tutorial));
  const fixes = articles.filter(r => r.position > 0 && r.position <= 10 && !r.clicks);
  const lines = ['# WiseInvest 搜索表现与产品优化顺序',
    dateOf(days[0].label) + ' 至 ' + dateOf(days.at(-1).label) + '，效果图表共 ' + days.length + ' 个日期。' +
      data.过滤器.map(([field, value]) => escape(field) + '为「' + escape(value) + '」').join('，') + '。',
    '## 优先处理',
    '1. 先复核平均排名前十、尚无点击的文章。' + (fixes.length ?
      '按展示量排序，优先看' + fixes.slice(0, 3).map(r => '《' + articleLink(r) + '》').join('、') + '，合计 ' +
      number(aggregate(fixes.slice(0, 3)).impressions) + ' 次网页展示。逐页筛选真实查询，核对标题和首段是否回答了读者的问题。' : '本期没有符合条件的文章。'),
    '2. ' + (main.length ? '先从主教程展示最多的 ' + main.slice(0, 3).map(p => link(p.name, p.key)).join('、') +
      ' 检查专题入口、注册指引与相关问题。' : '') + '本期网页明细列出 ' + productPages.length + ' 个产品专题，' +
      '主教程和产品专题分开跟踪。搜索点击无法代表注册或开户。',
    '3. 复核展示较多的查询实际指向哪些页面。' + (queries.length ? '先筛选「' + escape(queries[0].label) + '」，再查看对应网页及设备。' : '') +
      '该导出分别汇总查询和网页，缺少两者的逐行对应关系。',
    '## 搜索表现',
    table(['统计范围', '行数', ...columns], [
      ['全站图表', days.length, ...values(total)],
      ['网页明细', pages.length, ...values(aggregate(pages))],
      ['查询明细', queries.length, ...values(aggregate(queries))],
      ...devices.map(row => [escape(row.label), 1, ...values(aggregate([row]))]),
    ]),
    '全站以图表为准。网页和查询各按导出行求和，不能与图表相加或互相替代。点击率按总点击除以总展示重算，平均排名按展示数加权，原表排名已舍入。破折号表示没有记录或分母为零。',
    '## 产品专题与主教程',
    '先看专题自身的网页表现。缺少导出行的专题不记作零点击。',
    table(['专题', ...columns], productPages.map(p => [link(p.name, p.key), ...values(p.landing)])),
    '下表按主教程的展示量排序。每个产品只取目录指定的主教程，避免七款卡对比等多产品文章被重复分摊。专题链接采用当前目录地址。',
    table(['产品', '主教程', '原始网址数', ...columns], main.map(p => [
      link(p.name, p.key), articleLink(p.tutorial), p.tutorial.variants, ...values(p.tutorial),
    ])),
    '## 文章优先级',
    '同一篇文章的历史网址、系列参数和章节锚点合并至注册表中的当前地址。展示按网页行加总，同一次搜索可能对应多个网址，无法还原独立搜索人数。',
  ];
  for (const [heading, rows] of [
    ['平均排名前十且零点击，按展示量复核', fixes],
    ['平均排名在第十名之后至第二十名，检查正文与内链', articles.filter(r => r.position > 10 && r.position <= 20)],
    ['已有点击，优先保护原有入口', [...articles].filter(r => r.clicks).sort(byClicks)],
  ]) {
    if (rows.length) lines.push('### ' + heading,
      table(['文章', '原始网址数', ...columns], rows.slice(0, 8).map(r => [articleLink(r), r.variants, ...values(r)])));
  }
  lines.push('## 真实搜索查询',
    '每行保留原始查询。先核对展示较多的词，再看实际带来点击的搜索词。',
    table(['按展示量排序', ...columns], queries.slice(0, 15).map(row => [escape(row.label), ...values(aggregate([row]))])),
    table(['按点击排序', ...columns], [...queries].filter(r => r.clicks).sort(byClicks).slice(0, 10).map(row => [escape(row.label), ...values(aggregate([row]))])),
    '## 历史地址归一',
    '只有主站的已登记文章与产品专题合并。其他网址保留原始值，不按标题、品牌或路径关键词猜测归属。',
    breakdown(pages, true));
  const rawArticles = pages.filter(r => r.id);
  const associated = articles.filter(r => getPlatformsForArticle(r.id).length);
  lines.push('文章中有 ' + rawArticles.filter(r => r.legacy).length + ' 行使用历史路径，' +
    rawArticles.filter(r => r.query).length + ' 行带参数，' + rawArticles.filter(r => r.anchor).length + ' 行带锚点，三类可以重叠。' +
    articles.filter(r => r.canonicalPresent).length + ' 篇在明细中有当前标准网址的独立记录。',
    '按本地产品关联表，' + associated.length + ' 篇文章与产品相关。每篇只计一次，合计 ' +
      number(aggregate(associated).clicks) + ' 次点击和 ' + number(aggregate(associated).impressions) +
      ' 次网页展示。关联由现有内容决定，不能据此判断改版带来的增量。');
  if (index || detail) lines.push(indexSection(index, detail));
  lines.push('## 来源', files.map(escape).join('、') + '。导出文件名中的日期与表内最后一个数据日分别记录。');
  const checks = aggregate(grouped);
  const full = aggregate(pages);
  if (checks.impressions !== full.impressions || checks.clicks !== full.clicks) throw Error('归一前后网页明细未能对齐');
  return lines.join('\n\n') + '\n';
}

export function outputPath(file) {
  const target = resolve(realpathSync(dirname(file)), basename(file));
  if (!target.endsWith('.md') || target.startsWith(realpathSync(root) + sep)) throw Error('请将报告写入仓库外的 .md 文件');
  return target;
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const { values: options } = parseArgs({ options: {
    performance: { type: 'string' }, coverage: { type: 'string' }, drilldown: { type: 'string' },
    out: { type: 'string' }, python: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (options.help || !options.performance || !options.out) {
    console.log('node scripts/gsc-export-report.mjs --performance 效果.xlsx [--coverage 索引.xlsx] [--drilldown 详情.xlsx] --out 仓库外新文件.md [--python python3]\n使用中文 Search Console 单期间导出，需安装 openpyxl。');
    if (!options.help) process.exitCode = 1;
  } else {
    const target = outputPath(options.out);
    const markdown = report(readExports(options));
    writeFileSync(target, markdown, { mode: 0o600, flag: 'wx' });
    console.log('已生成 ' + target);
  }
}
