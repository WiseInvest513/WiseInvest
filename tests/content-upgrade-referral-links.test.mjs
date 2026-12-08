import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';

const { getArticleRoute, getArticleIdByPath, articleUrlRegistry } = load('lib/article-routes.ts');
const { vipTutorialPaths, getArticleVipInvitation, getArticleVipReferences } = load('lib/article-vip-invitation.ts');
const { registrationChannels } = load('lib/registration-channels.ts');
const { perks } = load('lib/perks-data.ts');
const { perkSections } = load('app/perk/data.ts');

test('migrated partner tutorials and their historical links retain one contextual invitation', () => {
  assert.equal(vipTutorialPaths.length, 13);
  const suffix = '?series=example&fromStage=account#h-2';
  for (const tutorial of vipTutorialPaths) {
    const canonical = getArticleRoute(tutorial);
    const invitation = getArticleVipInvitation(tutorial);
    assert.equal(tutorial.path, canonical, tutorial.id);
    assert.ok(invitation, tutorial.id);
    for (const pathname of [canonical, ...articleUrlRegistry[tutorial.id].legacyPaths]) {
      const content = `[教程](${pathname}${suffix}){card}\n\n[再次阅读](${canonical}){card}`;
      assert.deepEqual(getArticleVipReferences(content, [tutorial]), [
        { href: canonical + suffix, invitation },
      ], `${tutorial.id}: ${pathname}`);
    }
  }
});

test('canonical URLs do not expand partner eligibility or recognize unrelated reference forms', () => {
  const tutorial = vipTutorialPaths.find(item => item.id === 'biance-guide');
  const href = getArticleRoute(tutorial);
  assert.deepEqual(getArticleVipReferences(`[教程](${href}){card}`, []), []);
  assert.deepEqual(getArticleVipReferences(`[教程](${href}){card}`, [{ ...tutorial, categoryId: 'bank' }]), []);
  for (const content of [
    `[教程](https://other.example${href}){card}`,
    `[教程](https://user@www.wise-invest.org${href}){card}`,
    `| 教程 | [币安](${href}) |`,
    `\`\`\`md\n[教程](${href}){card}\n\`\`\``,
  ]) assert.deepEqual(getArticleVipReferences(content, [tutorial]), []);
  const wallet = { id: 'bitget-vcard', categoryId: 'vcard' };
  assert.equal(getArticleVipInvitation(wallet), null);
  assert.deepEqual(getArticleVipReferences(`[钱包卡](${getArticleRoute(wallet)}){card}`, [wallet]), []);
});

test('every owned article link exposed by referral catalogs goes directly to its canonical article', () => {
  let checked = 0;
  const fields = new Set(['tutorial', 'tutorialLink', 'registerLink', 'link']);
  function inspect(value, trail) {
    if (!value || typeof value !== 'object') return;
    for (const [key, entry] of Object.entries(value)) {
      if (fields.has(key) && typeof entry === 'string') {
        const url = new URL(entry, 'https://www.wise-invest.org');
        if (url.hostname === 'www.wise-invest.org' && url.pathname.startsWith('/articles/')) {
          const id = getArticleIdByPath(url.pathname);
          assert.ok(id, `${trail}.${key}: ${entry}`);
          assert.equal(url.pathname, getArticleRoute({ id }), `${trail}.${key}`);
          checked++;
        }
      }
      if (entry && typeof entry === 'object') inspect(entry, `${trail}.${key}`);
    }
  }
  inspect(registrationChannels, 'registrationChannels');
  inspect(perks, 'perks');
  inspect(perkSections, 'perkSections');
  assert.ok(checked > 30, `Expected all three catalogs, checked ${checked} article links`);
});

test('StableStock resolves to its published article while the external iFAST video remains external', () => {
  const stableStock = perks.find(item => item.platform.toLowerCase().includes('stablestock'));
  assert.ok(stableStock);
  assert.equal(stableStock.tutorialLink, getArticleRoute({ id: 'stablestock' }));
  const products = perkSections.flatMap(section => section.subcategories.flatMap(category => category.products ?? []));
  assert.equal(products.find(product => product.id === 'ifast').tutorialLink, 'https://www.bilibili.com/video/BV1tz4qzvEN7');
});
