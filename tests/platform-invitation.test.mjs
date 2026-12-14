import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';

const { platforms, getPlatform } = load('lib/platforms.ts');
const { getPlatformInvitation } = load('lib/platform-invitation.ts');
const { getRegistrationChannel } = load('lib/registration-channels.ts');
const { parseRegistrationCallout } = load('lib/article-registration.ts');
const articles = new Map(load('lib/articles.ts').getAllArticles().map(article => [article.id, article]));

function invitation(slug, content) {
  const platform = getPlatform(slug);
  const id = platform.mainArticleId;
  return getPlatformInvitation(platform, content === undefined ? articles.get(id) : { id, content });
}

test('published product invitations use a matching channel or their own main tutorial', () => {
  for (const platform of platforms) {
    const { channelId, mainArticleId, slug } = platform;
    const guide = articles.get(mainArticleId);
    assert.ok(guide, slug);
    const result = invitation(slug);
    if (channelId) {
      const { code, registration } = getRegistrationChannel(channelId);
      assert.deepEqual(result, code || registration ? { code, registration } : undefined, slug);
    } else if (result) {
      const entries = guide.content.split('\n').map(parseRegistrationCallout).filter(Boolean);
      assert.ok(entries.some(entry => entry.codeLabel === '邀请码' && !entry.benefitPolicyId
        && entry.code === result.code && (!result.registration || entry.href === result.registration)), slug);
    }
    if (result?.registration) {
      const url = new URL(result.registration);
      assert.equal(url.protocol, 'https:', slug);
      assert.doesNotMatch(url.hostname, /(^|\.)wise-invest\.org$/, slug);
    }
  }
});

test('code-only, link-only and combined invitations stay distinct', () => {
  for (const slug of ['starryblu', 'bbae', 'gate', 'gate-card', 'bybit-card', 'usmart-sg', 'biyapay', 'uu-wallet', 'paob', 'sgb', 'welab']) {
    const result = invitation(slug);
    assert.ok(result?.code, slug);
    assert.equal(result.registration, undefined, slug);
  }
  assert.equal(invitation('starryblu').code, 'MPFK00F');
  for (const slug of ['ibkr', 'wise', 'ifast']) {
    const result = invitation(slug);
    assert.ok(result?.registration, slug);
    assert.equal(result.code, undefined, slug);
  }
  for (const slug of ['chief', 'fosun', 'tengda', 'bit', 'stockcoin', 'binance', 'okx', 'bitget', 'bybit', 'kraken',
    'za-bank', 'antbank-macau', 'safepal', 'mp-card']) {
    const result = invitation(slug);
    assert.ok(result?.code && result.registration, slug);
  }
  assert.equal(invitation('binance').code, 'WISEBNB1');
  assert.equal(invitation('binance', '> 注册 币安 账户 · 邀请码：**OLD**').code, getRegistrationChannel('binance').code);
});

test('card, exchange, region and secondary brand callouts cannot cross over', () => {
  const mixed = '> 注册 Gate 交易所 账户 · 邀请码：**EXCHANGE**\n> 申请 Gate Card · 邀请码：**CARD**';
  assert.equal(invitation('gate-card', mixed).code, 'CARD');
  assert.equal(invitation('gate', mixed).code, getRegistrationChannel('gate').code);
  assert.notEqual(invitation('mp-card').code, invitation('binance').code);
  assert.notEqual(invitation('bybit-card').code, invitation('bybit').code);
  assert.equal(invitation('usmart-sg', '> 注册 盈立证券香港 账户 · 邀请码：**HK**'), undefined);
  assert.equal(invitation('safepal', '> 注册 SafePal X1 账户 · 邀请码：**DEVICE**'), undefined);
  assert.equal(invitation('starryblu', '> 注册 StarryBlu Card 账户 · 邀请码：**CARD**'), undefined);
  assert.equal(getPlatformInvitation(getPlatform('starryblu'), articles.get('wise-register')), undefined);
  assert.equal(getPlatformInvitation({ ...getPlatform('gate-card'), channelId: 'gate' }, articles.get('Gate-vcard')), undefined);
  for (const slug of ['antbank-hk', 'bitget-wallet-card', 'benpay', 'galaxy']) {
    assert.equal(invitation(slug), undefined, slug);
  }
});

test('product buttons reject unrelated destinations or incompatible invitation parameters', () => {
  for (const href of ['https://www.wise-invest.org/articles/crypto/bybit-register', 'https://partner.bybit.com/help',
    'https://partner.bybit.com/b/DIFFERENT']) {
    assert.equal(invitation('bybit', `> [注册 Bybit 账户](${href}) · 邀请码：**TEST**`), undefined);
  }
  const result = invitation('starryblu', '> [注册 StarryBlu 账户](https://www.wise-invest.org/perk) · 邀请码：**MiX0**');
  assert.deepEqual(result, { code: 'MiX0', registration: undefined });
});

test('examples, coupon codes, campaign records and conflicting invitations stay out of the product header', () => {
  const plain = '> 注册 StarryBlu 账户 · 邀请码：**Example**';
  const lines = [
    '~~~md', plain, '~~~', '```markdown', plain, '```', '    ' + plain,
    plain.replace('邀请码', '优惠码'), plain.replace('注册', '领取'), plain.replace('注册', '使用'),
    plain + ' · 福利：政策 example-2025', plain + ' · 福利：同步最新政策',
  ];
  assert.equal(invitation('starryblu', lines.join('\n')), undefined);
  assert.equal(invitation('starryblu', [plain, plain.replace('Example', 'OTHER')].join('\n')), undefined);
});
