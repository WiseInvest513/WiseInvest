import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const modules = new Map();
function load(relative) {
  const filename = path.join(root, relative);
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const js = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  new Function('require', 'module', 'exports', js)(name => {
    if (name.endsWith('article-url-registry.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-url-registry.json', import.meta.url), 'utf8')) };

    if (name.endsWith('.css')) return new Proxy({}, { get: (_, key) => String(key) });
    if (name === '@/components/copy-text-button') return { CopyTextButton: ({ value, children }) => createElement('button', { 'data-copy': value }, children) };
    if (name.startsWith('@/')) {
      const base = name.slice(2);
      return load(['.ts', '.tsx'].map(ext => base + ext).find(file => fs.existsSync(path.join(root, file))));
    }
    if (name.startsWith('.')) {
      const base = path.resolve(path.dirname(filename), name);
      const resolved = ['.ts', '.tsx'].map(ext => base + ext).find(file => fs.existsSync(file));
      if (resolved) return load(path.relative(root, resolved));
    }
    return require(name);
  }, module, module.exports);
  return module.exports;
}
const { parseRegistrationCallout } = load('lib/article-registration.ts');
const { getRegistrationBrand } = load('lib/registration-brands.ts');
const { ArticleRegistrationCard } = load('components/article-registration-card.tsx');
const asOf = new Date('2026-12-06T04:00:00Z');
const render = props => renderToStaticMarkup(createElement(ArticleRegistrationCard, { asOf, ...props }));
const { getChannelBenefits, getRegistrationBenefitSnapshot, channelBenefitPolicies, channelBenefitDate } = load('lib/registration-benefits.ts');
const { getRegistrationChannel } = load('lib/registration-channels.ts');
const plainText = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function benefitSection(html) {
  const section = html.match(/<section\b[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, 'registration cards keep their benefit section');
  return section;
}
const benefitItems = html => [...benefitSection(html).matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(match => plainText(match[1]));

test('the six referral guides each render one copyable exchange code with the correct channel', () => {
  for (const slug of ['binance', 'bitget', 'okx', 'gate', 'bybit', 'kraken']) {
    const source = fs.readFileSync(path.join(root, 'content/articles/crypto', slug + '-referral-code/index.md'), 'utf8');
    const cards = source.split('\n').map(parseRegistrationCallout).filter(Boolean);
    assert.equal(cards.length, 1, slug);
    const html = render(cards[0]);
    const expected = slug === 'bybit' ? { code: 'WISE6666', registration: 'https://partner.bybit.com/b/WISE6666' } : getRegistrationChannel(slug);
    assert.ok(html.includes('data-copy="' + expected.code + '"'), slug);
    assert.doesNotMatch(html, /同步最新政策/);
    if (expected.registration) {
      assert.ok(html.includes('href="' + expected.registration + '"'), slug);
      assert.match(html, /rel="sponsored noopener noreferrer"/);
    } else {
      assert.match(html, /App 注册页面/);
      assert.doesNotMatch(html, /gate\.com\/share\//);
    }
  }
});

test('standalone invitation compatibility does not promote prose or incomplete links to cards', () => {
  const link = '[注册 Gate 账户](https://www.gate.com/)';
  for (const line of [link, link + ' · 邀请码：**ABC**', link + ' · 邀请链接 · 福利：同步最新政策',
    '点击' + link + ' · 邀请码：**ABC** · 福利：同步最新政策', link + ' · 优惠码：**ABC** · 福利：活动']) {
    assert.equal(parseRegistrationCallout(line), undefined);
  }
});

test('every published invitation card has an explicit brand and a nonempty local icon', () => {
  const directory = path.join(root, 'content/articles');
  const files = fs.readdirSync(directory, { recursive: true }).filter(file => /\.mdx?$/.test(file));
  let checked = 0;
  for (const file of files) {
    const raw = fs.readFileSync(path.join(directory, file), 'utf8');
    if (!/^id:/m.test(raw)) continue;
    for (const line of raw.split('\n')) {
      const card = parseRegistrationCallout(line);
      if (!card) continue;
      const brand = getRegistrationBrand(card.href, card.title);
      assert.ok(brand, `${file}: missing brand for ${card.title}`);
      assert.ok(brand.iconSrc.startsWith('/'), `${file}: use a bundled brand icon`);
      const icon = path.join(root, 'public', brand.iconSrc);
      assert.ok(fs.existsSync(icon) && fs.statSync(icon).size > 0, `${file}: missing or empty icon ${brand.iconSrc}`);
      assert.match(render(card), /<section[^>]+aria-label=/, `${file}: every invitation keeps its benefit column`);
      checked++;
    }
  }
  assert.ok(checked > 0);
});

test('generic invitations display exclusive invitation guidance without claiming a reward or missing offer', () => {
  for (const props of [
    { title: '注册 GamsGo 账户', href: 'https://gamsgo.com/partner/GwZjT' },
    { title: '注册 SGB 账户', code: '3p1o5t' },
    { title: '注册 Wise 账户', href: 'https://wise.com/invite/ihpc/ewke85g' },
    { title: '注册 汇立银行 账户', code: 'FPNLGF' },
  ]) {
    const brand = getRegistrationBrand(props.href, props.title);
    assert.equal(brand.benefits.kind, 'invitation', props.title);
    assert.ok(brand.benefits.items.every(item => item.value === ''), props.title);
    const section = benefitSection(render(props));
    assert.match(section, /aria-label="独家福利"/);
    assert.match(section, /绑定邀请关系/);
    assert.doesNotMatch(plainText(section), /暂无|待补|\d+\s*%|返佣|现金|手续费|减免|折扣/, props.title);
  }
  const unknown = benefitSection(render({ title: '注册 示例云工具 账户', href: 'https://example.com/invite' }));
  assert.match(unknown, /aria-label="独家福利"/);
  assert.match(unknown, /绑定邀请关系/);
  assert.doesNotMatch(plainText(unknown), /暂无|待补|\d+\s*%|返佣|现金|手续费|减免|折扣/);
});

test('an unknown discount code keeps discount guidance without inventing a discount amount', () => {
  const coupon = render({ title: '领取 示例产品 优惠', code: 'EXAMPLE', codeLabel: '优惠码', href: 'https://example.com/buy' });
  assert.match(coupon, /<section[^>]+aria-label="优惠说明"/);
  assert.match(coupon, /福利待补充/);
  assert.match(coupon, /结算时填写优惠码/);
  assert.doesNotMatch(coupon, /独家福利|九折|9折|20%/);
});

test('Predict applies its confirmed 10 percent reduction to trading fees, not a permanent commission rebate', () => {
  const html = render({ title: '注册 Predict 账户', code: '05JQU', href: 'https://predict.fun?ref=05JQU' });
  const section = plainText(benefitSection(html));
  assert.match(section, /交易手续费减免/);
  assert.match(section, /10%/);
  assert.match(section, /05JQU/);
  assert.doesNotMatch(section, /20%|永久|返佣|现金|本金|福利待补充/);
  assert.match(html, /href="https:\/\/predict\.fun\?ref=05JQU"/);
  assert.match(html, /data-copy="05JQU"/);
});

test('IBKR promises application support while leaving approval and processing time to the broker', () => {
  const html = render({ title: '注册 盈透证券 账户', href: 'https://ibkr.com/referral/fengyang247' });
  const section = plainText(benefitSection(html));
  assert.match(section, /开户支持/);
  assert.match(section, /快速通过/);
  assert.match(section, /协助.*开户审核/);
  assert.match(section, /审核结果与处理时间由券商决定/);
  assert.doesNotMatch(section, /开户即通过|\d+\s*%|现金|福利待补充/);
});

test('Tengda December card features the share reward and its retention conditions', () => {
  const html = render({ title: '注册 腾达证券 账户', code: 'XDG74RHG' });
  const section = plainText(benefitSection(html));
  assert.doesNotMatch(section, /终身免佣|合计年化 6%/);
  assert.match(section, /1／2／4 股/);
  assert.match(section, /30 天、90 天/);
  assert.match(section, /每天维持/);
  assert.equal(benefitItems(html).length, 1);
  assert.match(html, /data-copy="XDG74RHG"/);
});

test('Chief invitations use the same code in the catalogs, copy button, benefits and article links', () => {
  const chief = getRegistrationChannel('chief');
  assert.equal(chief.code, 'NG2595');
  assert.equal(chief.registration, `https://service.chiefgroup.com.hk/account-open/login?PromoCode=${chief.code}`);
  const { perkSections } = load('app/perk/data.ts');
  const products = perkSections.flatMap(section => section.subcategories.flatMap(sub => sub.products ?? []));
  for (const id of ['chief-securities', 'chief-securities-ipo']) {
    const product = products.find(item => item.id === id);
    assert.equal(product.code, chief.code);
    assert.equal(product.registerLink, chief.registration);
  }
  const legacy = load('lib/perks-data.ts').perks.find(item => item.id === 'chief-securities');
  assert.equal(legacy.code, chief.code);
  assert.equal(legacy.link, chief.registration);
  const { articleRegistrationBenefits } = load('lib/registration-benefits.ts');
  assert.ok(articleRegistrationBenefits[chief.name].items.some(item => item.condition.includes(chief.code)));
  for (const file of [
    'broker/致富/zhifu.md',
    'index/qqq-buying-walkthrough/index.md',
    'offers/december-2026-account-rewards/december-2026-account-rewards.md',
  ]) {
    const markdown = fs.readFileSync(path.join(root, 'content/articles', file), 'utf8');
    const card = markdown.split('\n').map(parseRegistrationCallout).find(item => item?.title === '注册 致富证券 账户');
    assert.equal(card?.code, chief.code, file);
    assert.equal(card.href, chief.registration, file);
    const html = render(card);
    assert.ok(html.includes(`data-copy="${chief.code}"`), file);
    assert.ok(html.includes(`href="${chief.registration}"`), file);
  }
});

test('Chief December card features the 10,000 HKD tier and voucher breakdown', () => {
  const html = render({ title: '注册 致富证券 账户', syncChannel: true });
  const section = plainText(benefitSection(html));
  assert.match(section, /最高 HK\$888.*1 万港币档股票现金券/);
  assert.doesNotMatch(section, /HK\$1,288|Wise 渠道美股权益/);
  assert.match(section, /30 天内净入金.*留存 30 天/);
  assert.match(section, /净入金 1 万港币得 88.*留存 30 天再得 200/);
  assert.match(section, /美股、港股、美股期权各满 10 笔有效交易.*每项加 200 港币.*三项可叠加/);
  assert.match(section, /另享约 100 港币开户股票券.*2027 年 1 月 31 日 23:59/);
  assert.equal(benefitItems(html).length, 1);
  assert.doesNotMatch(section, /英伟达|留存 60 天/);
});

test('Chief welcome offer separates the opening voucher from 1万 tier trading rewards', () => {
  const policy = channelBenefitPolicies['致富证券'].find(p => p.id === 'chief-2026-12');
  const tier = policy.wealth.tiers.find(t => t.label === '净入金 1 万港币');
  assert.equal(tier.value, 'HK$288–888');
  const guide = fs.readFileSync(path.join(root, 'content/articles/broker/致富/zhifu.md'), 'utf8');
  const rewards = guide.split('## 四、')[1].split('## 五、')[0];
  for (const markets of [0, 1, 2, 3]) {
    const amount = 88 + 200 + markets * 200;
    assert.ok(rewards.replaceAll('**', '').includes(`| ${markets * 200} 港币 | ${amount} 港币 |`));
  }
  assert.match(rewards, /988 港币/);
  assert.match(rewards, /chief-december-original\.jpg/);
  assert.doesNotMatch(guide, /7\.webp|英伟达股票奖赏|留存.{0,3}60 天/);
});

test('Ant Bank Macau invitation card uses exclusive invitation copy after March 2026 gift samples expired', () => {
  const html = render({ title: '注册 蚂蚁银行澳门 账户', code: 'LPQEUGML' });
  const section = plainText(benefitSection(html));
  assert.match(section, /独家福利/);
  assert.match(section, /专属邀请入口/);
  assert.doesNotMatch(section, /2 股|阿里巴巴|iPhone|HK\$3,000|HK\$1,000,000|福利待补充/);
  assert.match(html, /data-copy="LPQEUGML"/);
});

test('registration callouts support codes, link-only invitations and discount codes without inventing a URL', () => {
  const bbae = parseRegistrationCallout('> 注册 BBAE 账户 · 邀请码：**stiibsmu3** · 福利：首次入金 2,000 美元，领取 20 美元奖励');
  assert.equal(bbae.href, undefined);
  assert.equal(bbae.code, 'stiibsmu3');
  assert.match(bbae.benefitText, /2,000/);
  const wise = parseRegistrationCallout('> [注册 Wise 账户](https://wise.com/invite/ihpc/ewke85g) · 邀请链接');
  assert.equal(wise.code, undefined);
  assert.equal(wise.href, 'https://wise.com/invite/ihpc/ewke85g');
  const discount = parseRegistrationCallout('> [领取 XeSIM 优惠](https://xesim.cc/?DIST=RkJHFVg%3D) · 优惠码：**WISE666**');
  assert.equal(discount.codeLabel, '优惠码');
  for (const text of ['> [普通链接](https://example.com)', '> https://example.com', '> 注册流程需要邀请码', '> [注册 示例 账户](javascript:alert) · 邀请码：**ABC**']) assert.equal(parseRegistrationCallout(text), undefined);
});

test('wallets and payment cards never inherit the exchange trading rebate', () => {
  for (const name of ['Bitget Wallet Card', 'Bybit Card', 'Gate Card', '币安钱包', 'OKX Web3 钱包', 'Bybit Wallet']) {
    const brand = getRegistrationBrand('https://partner.bybit.com/b/WISE6666', `注册 ${name} 账户`);
    assert.doesNotMatch(JSON.stringify(brand?.benefits ?? {}), /20%|交易手续费返佣/, name);
    const html = render({ title: `注册 ${name} 账户`, code: 'EXAMPLE' });
    assert.doesNotMatch(html, /20%|交易手续费返佣/, name);
  }
  for (const name of ['币安', 'OKX 欧易', 'Bitget', 'Bybit', 'Gate 交易所', 'WEEX']) {
    const brand = getRegistrationBrand(undefined, `注册 ${name} 账户`);
    assert.equal(brand.benefits.period, '永久有效');
    assert.equal(brand.benefits.items[0].value, '20%');
    assert.ok(fs.existsSync(path.join(root, 'public', brand.iconSrc)));
  }
});

test('article rewards retain their basis, thresholds and voucher or shipping limits', () => {
  const stable = render({ title: '注册 StableStock 账户', code: 'WISE666' });
  assert.match(stable, /20%/);
  assert.match(stable, /返还基数.*待补充/);
  assert.match(stable, /不代表交易本金返还/);
  assert.match(render({ title: '注册 StockCoin 账户', code: 'OQTACJ' }), /35%.*现货与合约返佣/s);
  const bybit = render({ title: '注册 Bybit Card 账户', code: 'JJKZWA4' });
  assert.match(bybit, /10%/);
  assert.match(bybit, /充值至少 100U/);
  assert.match(bybit, /75U/);
  assert.doesNotMatch(bybit, /永久|交易手续费返佣/);
  const uu = render({ title: '注册 UU Wallet 账户', code: 'd1wvsq' });
  assert.match(uu, /100%/);
  assert.match(uu, /50%/);
  assert.match(uu, /开卡费/);
  assert.match(uu, /回传表单/);
  assert.match(render({ title: '注册 StarryBlu 账户', code: 'MPFK00F' }), /优惠券.*(?:不是|非)现金/s);
  assert.match(render({ title: '注册 SafePal 账户', code: '884823' }), /邮费自付/);
  const xesim = render({ title: '领取 XeSIM 优惠', code: 'WISE666', codeLabel: '优惠码' });
  assert.match(xesim, /9 折/);
  assert.match(xesim, /X2 Pro/);
});

test('code-only cards explain App entry and do not turn the article into a fake registration link', () => {
  const html = render({ title: '注册 BBAE 账户', code: 'stiibsmu3' });
  assert.match(html, /在 App 注册页面填写/);
  assert.match(html, /入金等值 1 万港币，可领取 20 美元渠道奖励/);
  assert.doesNotMatch(html, /rel="sponsored/);
  assert.ok([...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].every(match => ['/articles/offers/account-rewards-2026-12#h-19', '/vip/apply?partner=bbae'].includes(match[1])));
  const wise = render({ title: '注册 Wise 账户', href: 'https://wise.com/invite/ihpc/ewke85g' });
  assert.match(wise, /通过邀请链接注册/);
  assert.doesNotMatch(wise, /复制邀请码|undefined/);
});

test('explicit article benefit corrections override outdated brand formatting', () => {
  const html = render({ title: '注册 BBAE 账户', code: 'stiibsmu3', benefitText: '此奖励已结束，仅保留邀请入口。' });
  assert.match(html, /此奖励已结束/);
  assert.doesNotMatch(html, /\$20|\$2,000/);
});

test('published OKX and Bybit text and channel links use the confirmed WISE6666 code', () => {
  for (const name of ['okx', 'bybit']) {
    const raw = fs.readFileSync(path.join(root, `content/articles/crypto/${name}/${name}.md`), 'utf8');
    const cards = raw.split('\n').map(parseRegistrationCallout).filter(Boolean);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].code, 'WISE6666');
    assert.ok(cards[0].href.endsWith('/WISE6666'));
    assert.doesNotMatch(raw, /58547997|WISE5130|oyicn\.link/);
  }
});


test('Shanghai admission deadlines expire without changing existing participants’ task windows', () => {
  assert.equal(channelBenefitDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.match(getChannelBenefits('致富证券', new Date('2026-12-31T15:59:59Z')).summaryText, /288.*888/);
  const after = getChannelBenefits('致富证券', new Date('2026-12-31T16:00:00Z'));
  assert.doesNotMatch(JSON.stringify(after.items), /288|388|888|1288/);
  assert.match(after.period, /结束/);
  assert.match(after.note, /已参与者按原活动规则/);
  assert.match(getChannelBenefits('BIT', new Date('2027-01-03T15:59:59Z')).summaryText, /1,500/);
  assert.doesNotMatch(JSON.stringify(getChannelBenefits('BIT', new Date('2027-01-03T16:00:00Z')).items), /1,500/);
  assert.doesNotMatch(JSON.stringify(getChannelBenefits('致富证券', new Date('2026-11-30T04:00:00Z'))), /288|388|888/);
});

test('monthly archives stay on their version while evergreen cards move to the new policy', () => {
  const old = getRegistrationBenefitSnapshot('致富证券', 'chief-2026-12', asOf);
  const fixture = { id: 'test-chief-january', startsOn: '2027-01-01', endsOn: '2027-01-31', updatedAt: '2027-01-01', sourceLabel: 'test', sourceHref: 'https://example.com', benefits: { title: '测试下期', summaryText: '新月测试奖励', items: [{ value: 'TEST', label: '测试奖励', condition: '测试条件' }] } };
  channelBenefitPolicies['致富证券'].push(fixture);
  try {
    assert.match(getChannelBenefits('致富证券', new Date('2027-01-06')).summaryText, /新月/);
    const archived = getRegistrationBenefitSnapshot('致富证券', 'chief-2026-12', new Date('2027-01-06'));
    assert.deepEqual(archived.items, old.items);
    assert.match(archived.period, /报名已结束/);
  } finally { channelBenefitPolicies['致富证券'].pop(); }
});

test('current markers use channel identity and snapshots remain explicit', () => {
  const current = parseRegistrationCallout('> 注册 BBAE 账户 · 邀请码：**OLD** · 福利：同步最新政策');
  assert.equal(current.syncChannel, true);
  assert.equal(current.benefitText, undefined);
  const html = render(current);
  assert.match(html, /data-copy="stiibsmu3"/);
  assert.doesNotMatch(html, /OLD|同步最新政策|rel="sponsored/);
  const archived = parseRegistrationCallout('> 注册 BBAE 账户 · 邀请码：**ARCHIVE** · 福利：政策 bbae-2026-12-channel');
  assert.equal(archived.benefitPolicyId, 'bbae-2026-12-channel');
  assert.match(render(archived), /data-copy="ARCHIVE"/);
});

test('all published fixed policy references resolve to the correct brand and article anchors', () => {
  const directory = path.join(root, 'content/articles');
  for (const file of fs.readdirSync(directory, { recursive: true }).filter(file => /\.mdx?$/.test(file))) {
    const content = fs.readFileSync(path.join(directory, file), 'utf8');
    for (const line of content.split('\n')) {
      const card = parseRegistrationCallout(line);
      if (!card?.benefitPolicyId) continue;
      const brand = getRegistrationBrand(card.href, card.title, asOf);
      assert.ok(getRegistrationBenefitSnapshot(brand.name, card.benefitPolicyId, asOf), `${file}: ${card.benefitPolicyId}`);
    }
  }
  const monthly = fs.readFileSync(path.join(directory, 'offers/december-2026-account-rewards/december-2026-account-rewards.md'), 'utf8');
  const headings = [...monthly.matchAll(/^#{1,4} (.+)$/gm)].map(match => match[1]);
  for (const [name, pattern] of [['致富证券', /致富/], ['复星证券', /复星/], ['腾达证券', /腾达/], ['BIT', /BIT/], ['BBAE', /BBAE/], ['Kraken 海妖', /Kraken|海妖/]]) {
    const index = Number(getChannelBenefits(name, asOf).detailsHref.split('#h-')[1]);
    assert.match(headings[index], pattern);
  }
});

test('one monthly exchange update reaches the brand card, both catalogs and footer, without altering wallets', () => {
  const { perkSections } = load('app/perk/data.ts');
  const { perks } = load('lib/perks-data.ts');
  const { ArticleVipFooter } = load('components/article-vip-footer.tsx');
  const fixture = { id: 'test-monthly-extra', startsOn: '2000-01-01', updatedAt: '2026-12-06', sourceLabel: 'test', sourceHref: 'https://example.com', benefits: { title: '本月加码', summaryText: '测试月度任务', items: [{ value: 'TEST', label: '测试月度任务', condition: '完成测试指定任务' }] } };
  for (const name of ['Binance 币安', 'Bitget', 'OKX 欧易', 'Gate']) channelBenefitPolicies[name].push(fixture);
  try {
    for (const id of ['binance', 'bitget', 'okx', 'gate']) {
      const profile = getRegistrationChannel(id);
      const product = perkSections.flatMap(section => section.subcategories.flatMap(sub => sub.products ?? [])).find(product => product.id === id);
      assert.match(product.benefit, /20%.*测试月度任务/);
      assert.match(perks.find(product => product.id === id).benefit, /20%.*测试月度任务/);
      assert.equal(product.code, profile.code);
      assert.equal(product.registerLink, profile.registration ?? profile.tutorial);
      assert.match(render({ title: `注册 ${profile.name} 账户` }), /测试月度任务/);
    }
    const footer = renderToStaticMarkup(createElement(ArticleVipFooter));
    assert.equal((footer.match(/测试月度任务/g) ?? []).length, 4);
    for (const name of ['Bitget Wallet', 'Gate Card', 'OKX Web3 钱包']) assert.doesNotMatch(JSON.stringify(getRegistrationBrand(undefined, `注册 ${name} 账户`, asOf)), /测试月度任务/);
  } finally { for (const name of ['Binance 币安', 'Bitget', 'OKX 欧易', 'Gate']) channelBenefitPolicies[name].pop(); }
});

test('December cards each show one curated reward and a partner-specific VIP application', () => {
  const cases = [
    ['致富证券', 'chief-securities', '最高 HK$888'],
    ['腾达证券', 'tengda-securities', '1／2／4 股'],
    ['复星证券', 'fosun-securities', 'HK$188'],
    ['BIT', 'bit-securities', '$50／100／200'],
    ['BBAE', 'bbae', '20 美元渠道奖励'],
    ['Kraken 海妖', 'kraken', '10 USDC'],
  ];
  for (const [name, slug, reward] of cases) {
    const card = render({ title: `注册 ${name} 账户`, syncChannel: true });
    assert.equal(benefitItems(card).length, 1, name);
    assert.ok(plainText(benefitSection(card)).includes(reward), name);
    assert.ok(card.includes(`href="/vip/apply?partner=${slug}"`), name);
    assert.match(card, /账户达标并通过核验后，可免费加入 Wise VIP 群/);
    assert.match(card, />免费加入VIP <svg/);
  }
  const active = getChannelBenefits('复星证券', new Date('2026-12-20T15:59:59Z'));
  assert.match(active.items[0].condition, /1 万港币.*连续留存 5 个工作日/);
  const closed = getChannelBenefits('复星证券', new Date('2026-12-20T16:00:00Z'));
  assert.doesNotMatch(JSON.stringify(closed.items), /HK\$188/);
});
