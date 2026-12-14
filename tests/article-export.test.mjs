import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const require = createRequire(import.meta.url);
const { getExportBlocks, cleanExportText, wrapExportText, fitExportParagraph } = require('../lib/article-export/content.ts');

test('export keeps actual paragraphs, headings, list content and readable references', () => {
  const blocks = getExportBlocks('## 一、账户\n\n**创建钱包**不等于开通账户。\n\n[开户教程](/articles/a){card}\n[入金教程](/articles/b){card}\n\n- 核对姓名\n\n> 必须使用本人账户。');
  assert.deepEqual(blocks, [
    { type: 'heading', text: '一、账户' },
    { type: 'paragraph', text: '创建钱包不等于开通账户。' },
    { type: 'reference', text: '延伸阅读：开户教程 · 入金教程' },
    { type: 'paragraph', text: '• 核对姓名' },
    { type: 'paragraph', text: '必须使用本人账户。' },
  ]);
});

test('export does not print raw code, image syntax, table pipes or private comments', () => {
  const blocks = getExportBlocks('<!-- internal -->\n正文\n\n```js\nconst hidden = 1\n```\n![截图](./1.png)\n\n|项目|金额|\n|---|---|\n|费用|1|\n\n后续正文。');
  assert.deepEqual(blocks.map(x => x.text), ['正文', '本节表格请在原文中查看。', '后续正文。']);
  assert.equal(cleanExportText('[完整标题](/path){card} **重点** `UID`'), '完整标题 重点 UID');
});

test('excerpt ends at complete sentences without losing the available paragraph', () => {
  const wrap = text => wrapExportText(text, 8, value => value.length);
  assert.equal(fitExportParagraph('第一句完整。第二句完整。第三句很长很长很长。', 2, wrap), '第一句完整。第二句完整。');
  assert.equal(fitExportParagraph('没有句号的一整段非常长文字', 1, wrap), null);
});

test('line wrapping keeps Latin names intact and avoids orphan punctuation', () => {
  const measure = text => text.length;
  const lines = wrapExportText('钱包 SafePal 和 Fiat24。下一句。', 12, measure);
  assert.ok(lines.some(line => line.includes('SafePal')));
  assert.ok(lines.some(line => line.includes('Fiat24')));
  assert.ok(lines.every(line => !/^[，。！？、]/.test(line)));
  assert.ok(lines.every(line => line.length <= 12));
});

test('the reported SafePal article exports substantial body with no raw card markers', () => {
  const markdown = readFileSync(new URL('../content/articles/vcard/SafePal/safepal.md', import.meta.url), 'utf8').replace(/^---[^]*?---/, '');
  const blocks = getExportBlocks(markdown);
  assert.ok(blocks.filter(b => b.type === 'paragraph').length > 10);
  assert.ok(blocks.some(b => b.type === 'paragraph' && b.text.includes('创建钱包成功只说明钱包这一层；支付账户要单独开通，账户通过之后卡片还要激活。')));
  assert.ok(blocks.every(b => !b.text.includes('{card}')));
});
