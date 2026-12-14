import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const oldThreshold = /(?:入金(?:了)?\s*(?:\*\*)?(?:100|300)\s*U\b|(?<![\d,.])(?:100|300)\s*U\s*入金)/i;
const newThreshold = /(?<![\d,.])1000\s*U\b/i;
const requiredTrade = /(?<![\d,.])10000\s*U\s*合约交易/i;
const oldTrade = /(?<!\d)300\s*U\s*杠杆交易/i;

const surfaces = [
  'app/vip/page.tsx',
  'app/vip/landing-content.ts',
  'app/perk/[section]/register-reward-button.tsx',
  'lib/identity/dev-preview-data.ts',
  'app/vip/apply/page.tsx',
  'app/admin/vip/page.tsx',
];

test('threshold assertions distinguish the 1000U deposit from other amounts and 10000U trading volume', () => {
  assert.match('入金 1000U、完成 10000U 合约交易', newThreshold);
  for (const amount of ['100', '11000', '10000', '1,1000', '1.1000']) {
    assert.doesNotMatch(`入金 ${amount}U`, newThreshold);
  }
  assert.match('完成 10000U 合约交易', requiredTrade);
  for (const amount of ['100', '1000', '11000', '110000', '1,10000', '1.10000']) {
    assert.doesNotMatch(`完成 ${amount}U 合约交易`, requiredTrade);
  }
  assert.match('入金 100U', oldThreshold);
  assert.match('300U 入金', oldThreshold);
  assert.doesNotMatch('入金 1000U、完成 10000U 合约交易', oldThreshold);
});

test('all Wise VIP eligibility surfaces require 1000U deposit and 10000U contract trading', () => {
  for (const file of surfaces) {
    const source = read(file);
    assert.match(source, newThreshold, file);
    assert.match(source, requiredTrade, file);
    assert.doesNotMatch(source, oldThreshold, file);
    assert.doesNotMatch(source, oldTrade, file);
    assert.doesNotMatch(source, /交易任意金额|任意金额交易/, file);
  }
  const popup = read('app/perk/[section]/register-reward-button.tsx');
  assert.equal((popup.match(/(?<![\d,.])1000U\b/g) || []).length, 3, 'Accessible dialog description, body and deposit step must agree');
  assert.equal((popup.match(/(?<![\d,.])10000U 合约交易/g) || []).length, 3, 'Accessible dialog description, body and trading step must agree');
  assert.match(popup, /5U 现金红包奖励/);
  assert.match(read('app/card/data.ts'), /Gate 注册与平台充值奖励、入金 1000U 并完成 10000U 合约交易后申请 Wise VIP/);
  assert.doesNotMatch(read('app/perk/data.ts'), /Wise\s*VIP/i, 'Product benefits do not imply automatic Wise VIP eligibility');
});

test('inline VIP conditions and shared tutorial invitations lead to the same reviewed application flow', () => {
  const notes = [
    ['content/articles/VIP/web.md', '如果你是对于加密感兴趣'],
    ['content/articles/vcard/Gate/Gate.md', '那同时大家如果说注册了 Gate'],
    ['content/articles/vcard/MP/MP.md', '同时，如果大家通过我的邀请码进行注册，入金'],
  ];
  for (const file of ['content/articles/crypto/Bitget/bitget.md', 'content/articles/crypto/bybit/bybit.md', 'content/articles/crypto/biance/biance.md']) {
    assert.match(read(file), /<!-- wise-vip-invitation -->/);
  }
  assert.match(read('components/article-vip-invitation.tsx'), /核验邀请关系与申请资格/);
  for (const [file, prefix] of notes) {
    const paragraph = read(file).split('\n').find(line => line.startsWith(prefix));
    assert.ok(paragraph, `${file} qualification paragraph must exist`);
    assert.match(paragraph, newThreshold, file);
    assert.match(paragraph, requiredTrade, file);
    assert.doesNotMatch(paragraph, oldThreshold, file);
    assert.doesNotMatch(paragraph, oldTrade, file);
    assert.doesNotMatch(paragraph, /交易任意金额|任意金额交易/, file);
  }
});

test('recorded promotions, card fees, transfer examples and regular investments stay separate from Wise VIP eligibility', () => {
  assert.doesNotMatch(read('app/card/data.ts'), /教程里提到 100U 入金后解锁高比例优惠/);
  const gateCard = read('content/articles/vcard/Gate/Gate.md');
  assert.match(gateCard, /首充那 10 USDT 是手续费吗？.*将它列为免充值费的首充：申请成功后作为卡余额/);
  assert.match(gateCard, /交易所交易返佣、卡片积分抵扣与消费返现（若有）口径不同/);
  assert.doesNotMatch(gateCard, /首笔充值大于 100U 之后，也可以领取到额外的 50U 奖励/);
  assert.match(read('lib/registration-benefits.ts'), /"Gate Card": \{\s*title: "卡片消费权益",\s*items: \[\{ value: "积分返还"/);
  assert.match(read('content/articles/vcard/MP/MP.md'), /开卡及制卡费用是 \*\*100 USDT\*\*/);
  assert.match(read('content/articles/vcard/Bybit/bybit.md'), /原稿记录过充值约 \*\*100U\*\*.*历史活动样本/);
  assert.match(read('content/articles/crypto/Bitget/bitget.md'), /!\[Bitget 首页显示约 100 USDT 的总资产估值，单笔到账请查充值记录\]\(\.\/22.png\)/);
  const bybit = read('content/articles/crypto/bybit/bybit.md').replace(/\*\*/g, '');
  const bybitReward = bybit.split('\n').find(line => /20U 等值代币任务/.test(line));
  assert.ok(bybitReward, 'The historical Bybit reward task remains recorded');
  assert.match(bybitReward, /入金 100U、交易量超过 10U/);
  assert.match(bybitReward, /20U 手续费折扣券/);
  assert.match(bybitReward, /保留为历史例子，现在能否领取要看当期的活动页/);
  const bybitYield = bybit.split('\n').find(line => /555%.*9\.12U/.test(line));
  assert.ok(bybitYield, 'The 300U / two-day historical yield example remains explicit');
  assert.match(bybitYield, /300U.*2 天/);
  assert.match(bybitYield, /300 × 555% × 2 ÷ 365 ≈ 9\.12U/);
  assert.match(bybitYield, /限额、限期.*不是投入 300U 就能长期得到同样回报/);
  const okx = read('content/articles/crypto/okx/okx.md');
  assert.match(okx, /福利：同步最新政策/);
  assert.doesNotMatch(okx, /价值 100U (?:的)?新手奖励/);
  const binance = read('content/articles/crypto/biance/biance.md');
  assert.match(binance, /符合规则的交易手续费享永久 20% 返佣.*无需先成为 Wise VIP/);
  const dcaPage = read('app/practice/dca-investment/page.tsx');
  assert.match(dcaPage, /<h1>BTC \/ ETH 定投实盘<\/h1>/);
  const dcaPlan = dcaPage.split('\n').find(line => /每周末定投 BTC \/ ETH 各 100U/.test(line));
  assert.ok(dcaPlan, 'The live DCA page owns the regular contribution example');
  assert.doesNotMatch(dcaPlan, /VIP|申请资格|领取/, 'Recurring contributions are presented as an investment plan');
});

test('broker requirements, USD300 SVIP payment, UID validation and pending manual review remain unchanged', () => {
  assert.match(read('app/vip/landing-content.ts'), /支付 300 美元开通 SVIP，长期有效/);
  assert.match(read('content/articles/VIP/web.md'), /付费 300U 的方式/);
  // Article invitations now lead with benefits; actual eligibility remains on the VIP page and application.
  assert.match(read('components/article-vip-invitation.tsx'), /核验邀请关系与申请资格/);
  assert.match(read('app/vip/page.tsx'), /绑定 Wise 邀请关系/);
  assert.match(read('app/vip/page.tsx'), /入金 1000U、完成 10000U 合约交易/);
  assert.match(read('lib/vip/partners.ts'), /vipPlusVolumeThreshold: "50000"/);
  const api = read('app/api/account/partner-accounts/route.ts');
  assert.match(api, /getPartnerIdentifierError\(partnerSlug, rawIdentifier\)/);
  assert.match(api, /getBindingNoteError\(partnerSlug, rawNote, platformName\)/);
  assert.match(api, /status: "PENDING"/);
});
