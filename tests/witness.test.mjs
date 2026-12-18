import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({
  './witness.module.css': {}, './editorial-surface.module.css': {},
  '@/components/article-image': {}, '@/components/article-registration-card': {},
  '@/components/article-vip-invitation': {}, '@/components/article-vip-reference-prompt': {},
  '@/components/article-link-card': {},
});
const { banks, cities, lookup } = load('app/witness/banks.ts');
const page = load('app/witness/page.tsx');
const { WitnessEntry } = load('components/witness-entry.tsx');
const { getArticleRoute, getAllArticles } = load('lib/articles.ts');
const { renderInline } = load('lib/article-renderer.tsx');
const { getTicksHref } = load('lib/home-journeys.ts');
const props = (params = {}) => ({ searchParams: Promise.resolve(params) });
const render = async params => renderToStaticMarkup(await page.default(props(params)));

test('each listed city can be queried with or without a bank and never synthesizes branches', () => {
  assert.deepEqual(banks.map(b => b.code), ['hsbc', 'scb', 'bea', 'hang-seng', 'dbs']);
  for (const bank of banks) {
    assert.match(bank.locator, /^https:\/\//);
    assert.match(bank.source, /^https:\/\//);
    for (const [name, branches] of Object.entries(bank.locations)) {
      assert.ok(cities.includes(name));
      assert.ok(lookup('', name).some(entry => entry.bank === bank));
      const [result] = lookup(bank.code, name);
      assert.deepEqual(result.named, branches.length ? [[name, branches]] : []);
      assert.deepEqual(result.cityOnly, branches.length ? [] : [name]);
    }
  }
  assert.deepEqual(lookup('dbs', '乌鲁木齐'), []);
  assert.deepEqual(lookup('bea', '东莞')[0].named, [['东莞', ['东莞支行']]]);
  assert.ok(!lookup('scb', '广州')[0].named[0][1].includes('佛山分行'));
  assert.ok(lookup('hsbc', '北京')[0].named[0][1].includes('中粮广场支行'));
});

test('the service preserves anchors, qualification boundaries and real tutorials', async () => {
  const html = await render();
  for (const id of ['banks','locator','process','faq','contact']) {
    assert.ok(html.includes('id="' + id + '"') && html.includes('href="#' + id + '"'), id);
  }
  assert.match(html, /渠道历史记录/);
  // City names like 昆明 have UTF-8 URL escapes containing "98%".
  assert.doesNotMatch(html.replace(/<[^>]*>/g, ''), /98%|下卡率|保证获批/);
  assert.doesNotMatch(html, /AMAP_KEY|work\.weixin|\/witness\/contact-code/);
  assert.ok((await page.generateMetadata(props())).robots.index);
  const meta = await page.generateMetadata(props({ city:'广州' }));
  assert.equal(meta.robots.index, false);
  assert.ok(meta.alternates.canonical.endsWith('/witness'));
  const articles = getAllArticles();
  for (const id of ['wise-witness-guide','jianzheng','hk-bank-comparison','bank-account-preparation']) {
    const article = articles.find(a => a.id === id);
    assert.ok(article && html.includes('href="' + getArticleRoute(article) + '"') && html.includes(article.title), id);
  }
  assert.match(await render({bank:'dbs',city:'广州'}), /暂无具体支行名称/);
  assert.match(await render({bank:'dbs',city:'乌鲁木齐'}), /暂未收录星展银行/);
  assert.doesNotMatch(await render({bank:'unknown-bank',city:'unknown-city'}), /unknown-bank|unknown-city/);
});

test('the comparison and city shortcuts open the same directory as a full GET search', async () => {
  const html = await render();
  for (const name of ['银行服务', '预约前核对', '渠道记录']) assert.ok(html.includes(name));
  assert.equal((html.match(/type="radio" name="comparison"/g) ?? []).length, 3);
  assert.equal((html.match(/data-bank="/g) ?? []).length, banks.length);
  const links = Array.from(html.matchAll(/href="\/witness\?city=([^"#]+)#locator"/g), m => decodeURIComponent(m[1]));
  assert.deepEqual(links.sort(), [...cities].sort());
  const all = await render({ bank: '', city: '' });
  const rows = all.slice(all.indexOf('id="locator"'), all.indexOf('id="process"'));
  for (const bank of banks) {
    assert.ok(html.includes('data-bank="' + bank.code + '"'));
    assert.ok(html.includes('href="/witness?bank=' + bank.code + '#locator"'));
    assert.ok(html.includes('href="' + bank.source + '"'));
    assert.ok(html.includes(bank.published) && html.includes(bank.check) && html.includes(bank.fee));
    assert.ok(rows.includes('href="' + bank.locator + '"'));
    for (const branch of Object.values(bank.locations).flat()) assert.ok(rows.includes(branch));
  }
  assert.match(await render({ bank: 'hang-seng', city: '南京' }), /仅提供商业银行服务/);
  const empty = await render({ bank: 'dbs', city: '乌鲁木齐' });
  assert.match(empty, /星展银行 · 乌鲁木齐/);
  assert.doesNotMatch(empty, /乌鲁木齐 · 0 家银行/);
  assert.ok(empty.includes('查看乌鲁木齐其他银行'));
  assert.match(rows, /<li>国际金融中心支行<\/li>/);
});

test('only relevant articles get the entry, and old WITNESS links stay local with their anchor', () => {
  const entry = articleId => renderToStaticMarkup(createElement(WitnessEntry, {articleId}));
  for (const id of ['huifeng-register','hsbc-account','hk-bank-comparison','zhongan-register','jianzheng','wise-witness-guide']) {
    assert.match(entry(id), /href="\/witness"/);
  }
  for (const id of ['wise-register','east-west-bank-guide','SGB-register','bank-fx-transfer-cost']) assert.equal(entry(id),'');
  for (const hash of ['', '#banks', '#locator', '#faq', '#process', '#contact']) {
    const href = 'https://www.wise-witness.com/' + hash;
    for (const input of [href, '[查看流程](' + href + ')', '[' + href + '](' + href + ')']) {
      const html = renderToStaticMarkup(renderInline(input));
      assert.ok(html.includes('href="/witness' + hash + '"'));
      assert.doesNotMatch(html, /wise-witness\.com|target="_blank"/);
    }
  }
  const unrelated = 'https://wise-witness.com.example.org/';
  assert.ok(renderToStaticMarkup(renderInline(unrelated)).includes('href="' + unrelated + '"'));
});

test('legacy website guide links distinguish external WiseTicks tools from the local service', () => {
  const html = input => renderToStaticMarkup(renderInline(input));
  for (const [slug, title] of [['hold', 'WiseTicks 机构与名人持仓'], ['ipo', 'WiseTicks IPO 新股日历']]) {
    const oldUrl = 'https://www.wise-' + slug + '.com/';
    const ticks = getTicksHref('/' + slug);
    for (const text of [oldUrl, '[' + oldUrl + '](' + oldUrl + ')', 'http://wise-' + slug + '.com']) {
      const output = html(text);
      assert.ok(output.includes('href="' + ticks + '"') && output.includes(title));
      assert.match(output, /target="_blank" rel="noopener noreferrer"/);
      assert.doesNotMatch(output, /wise-(hold|ipo)\.com/);
      assert.equal(output.match(/<a /g).length, 1);
    }
    assert.match(html('[原文说明](' + oldUrl + ')'), /原文说明/);
    for (const other of [oldUrl + 'report', oldUrl + '?ref=other', oldUrl + '#other',
      oldUrl.replace('.com', '.com.example.org'), oldUrl.replace('www.', 'other.'),
      oldUrl.replace('.com', '.com@example.org')]) {
      assert.ok(html(other).includes('href="' + other + '"'), other);
    }
    assert.doesNotMatch(renderToStaticMarkup(renderInline(oldUrl, false)), /<a /);
  }
  const local = html('https://www.wise-witness.com/#locator');
  assert.match(local, /Wise Witness 见证开户/);
  assert.match(local, /href="\/witness#locator"/);
  assert.doesNotMatch(local, /target=/);
  const guide = getAllArticles().find(article => article.id === 'web-guide');
  assert.ok(guide);
  const links = guide.content.split('\n').filter(line => /www\.wise-(hold|ipo|witness)\.com/.test(line)).map(html);
  assert.equal(links.length, 6);
  for (const href of [getTicksHref('/hold'), getTicksHref('/ipo'), '/witness']) {
    assert.equal(links.filter(link => link.includes('href="' + href + '"')).length, 2);
  }
  assert.doesNotMatch(links.join(''), /wise-(hold|ipo|witness)\.com/);
  for (const [id, count] of [['wise-witness-guide', 2], ['domestic-hk-us-guide', 1]]) {
    const article = getAllArticles().find(item => item.id === id);
    const mentions = article.content.split('\n').filter(line => line.includes('www.wise-witness.com/'));
    assert.equal(mentions.length, count, id);
    for (const line of mentions) {
      const rendered = html(line);
      assert.match(rendered, /href="\/witness"/);
      assert.doesNotMatch(rendered, /wise-witness\.com/);
    }
  }
});

test('bank consultations use the same personal QR, with no hotlinking, caching or indexing', async () => {
  const { WechatQrImage } = load('components/wechat-qr-image.tsx');
  const personal = renderToStaticMarkup(createElement(WechatQrImage));
  const original = decodeURI(personal.match(/src="([^"]+)"/)[1]);
  assert.equal(original, '/images/微信图片520.png');
  const bank = renderToStaticMarkup(createElement(WechatQrImage, { bankContact: true }));
  assert.match(bank, /src="\/witness\/contact-code"/);
  assert.match(bank, /个人微信二维码/);
  assert.match(bank, /referrerPolicy="no-referrer"/i);
  const html = await render();
  assert.match(html, /查看个人微信二维码/);
  assert.doesNotMatch(html, /企业微信/);
  const { GET } = load('app/witness/contact-code/route.ts');
  const req = site => new Request('https://example.org/witness/contact-code', { headers: { 'Sec-Fetch-Site': site } });
  assert.equal((await GET(req('cross-site'))).status, 403);
  const res = await GET(req('same-origin'));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.match(res.headers.get('x-robots-tag'), /noindex/);
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [255, 216, 255]);
  assert.deepEqual(bytes, readFileSync('public' + original));
});
