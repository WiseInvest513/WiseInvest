import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const article = read('content/articles/crypto/bitget-referral/bitget-referral.md');
const body = article.replace(/^---[\s\S]*?---\s*/, '');

test('Bitget referral is a separate article covering accounts with and without an inviter', () => {
  assert.match(article, /^---\nid: bitget-referral\n/);
  assert.match(article, /categoryId: crypto\ndate: 2026-11-05/);
  assert.match(body.split('\n\n')[0], /先由官方客服核对原账户/);
  assert.match(body, /确认没有上级邀请人。.*询问原 UID 能否补绑/);
  assert.match(body, /确认已绑定。.*询问当前账户是否有可用的官方入口/);
  assert.match(body, /用原 UID 确认生效/);
  assert.match(read('content/articles/crypto/Bitget/bitget.md'), /id: bitget-exchange/);
});

test('Wise assistance and platform approval are distinct from a completed binding', () => {
  assert.match(body, /注册三天内.*联系 Wise 协助核对/);
  assert.match(body, /平台是否受理.*以官方答复为准/);
  assert.match(body, /原 UID 已建立／更新邀请关系.*登录同一个账户复核/);
  assert.doesNotMatch(body, /三天内一定|保证换绑|所有账户都能换绑/);
});

const closureReview = /24 小时(?:是|为)注销申请审核时间/;
const registrationWait = /相同手机号、邮箱或身份证件注册.*等待 (?:\*\*)?30 天/;
const prematureRegistration = /(?:注销完成后通常 24 小时|注销完成 24 小时后).*重新注册/;

test('the article distinguishes closure review from the wait to reuse registration details', () => {
  assert.match(body, closureReview);
  assert.match(body, registrationWait);
  assert.match(body, /\]\(https:\/\/www\.bitget\.com\/support\/articles\/12560603807406\)/);
  assert.match(body, /注销是不可逆的/);
  assert.match(body, /实名资料能否再次使用.*由平台按账户分别核验/);
  assert.doesNotMatch(body, prematureRegistration);
});

test('assets must settle in a user-controlled account before closure and security verification stays with the owner', () => {
  assert.match(body, /注销前确认资产已到本人控制的账户、没有挂起的提币/);
  assert.match(body, /本人在官方页面完成需要的安全验证/);
  assert.match(body, /验证码、密码、API Secret、助记词和证件全图由本人保管/);
});

test('reference links are internal or official Bitget help, and illustrations and the exchange code remain usable', () => {
  const externalLinks = [...body.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(([, url]) => url);
  assert.ok(externalLinks.length > 0);
  assert.ok(externalLinks.every(url => /^https:\/\/www\.bitget\.com\/support\/articles\/\d+$/.test(url)));
  const illustrations = [...body.matchAll(/!\[教学示意[^\]]*\]\((\/images\/[^)]+)\)/gu)];
  assert.equal(illustrations.length, 3);
  for (const [, url] of illustrations) assert.ok(fs.existsSync(path.join(root, 'public', url.slice(1))), url);
  assert.match(body, /\*\*wise5130\*\* 是否已经显示在注册表单/);
  assert.match(body, /\]\(\/articles\/crypto\/bitget-register\)\{card\}/);
  assert.match(body, /\]\(\/articles\/series\/exchange-referral\)\{card\}/);
  assert.match(body, /Wise 可能获得平台佣金/);
});

test('existing guide and FAQ link to the full article and use the same closure rules', () => {
  const guide = read('app/guide/exchange-referral/page.tsx');
  assert.match(guide, /getArticleRoute\(\{ id: "bitget-referral" \}\)/);
  assert.match(guide, /阅读完整 Bitget 处理指南/);
  assert.match(guide, closureReview);
  assert.match(guide, registrationWait);
  assert.match(guide, /text: `[^`]*\$\{bitgetClosurePolicy\}/);
  assert.match(guide, /\{bitgetClosurePolicy\}.*\{\" \"\}/);
  assert.match(guide, /href=\"https:\/\/www\.bitget\.com\/support\/articles\/12560603807406\"/);
  assert.doesNotMatch(guide, prematureRegistration);
  assert.match(article, /summary: .*官方客服查原 UID.*核对原账户的邀请关系/);
});

test('rendered Bitget panel and search FAQ both distinguish review and re-registration', () => {
  const load = createTsLoader({ './guide.module.css': {}, './editorial-surface.module.css': {} });
  const html = renderToStaticMarkup(load('app/guide/exchange-referral/page.tsx').default());
  const faq = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const answer = faq.mainEntity.find(item => item.name.startsWith('Bitget')).acceptedAnswer.text;
  const panel = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g).find(text => text.includes('>Bitget<'));
  for (const text of [panel, answer]) {
    assert.match(text, closureReview);
    assert.match(text, registrationWait);
    assert.doesNotMatch(text, prematureRegistration);
  }
  assert.ok(panel.includes('href="/articles/crypto/bitget-referral-code-changes?series=exchange-referral"'));
});
