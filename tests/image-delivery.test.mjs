import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const fromRepo = file => fileURLToPath(new URL('../' + file, import.meta.url));
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wise-image-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  function put(file, data) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  function check() {
    return spawnSync(process.execPath, [fromRepo('scripts/check-images.mjs')], { cwd: root, encoding: 'utf8' });
  }
  const signature = 'public/images/brand/wise-invest-signature.png';
  for (const file of [signature, '.vercelignore']) put(file, fs.readFileSync(fromRepo(file)));
  put('lib/market-notes.json', '[]');
  put('content/articles/demo/example.md', '![图](./%E5%9B%BE.png?v=1#view)');
  put('public/content/articles/demo/图.png', fs.readFileSync(fromRepo('public/favicon-32.png')));
  return { put, check, signature };
}

test('valid encoded article paths pass, real missing images stop the gate before indexing', t => {
  const { put, check } = fixture(t);
  put('assets/source-images/hires.psd', 'not for web');
  const good = check();
  assert.equal(good.status, 0, good.stderr);
  put('content/articles/demo/example.md', '![图](./lost.png)');
  const bad = check();
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /example.md 缺少图片 \/content\/articles\/demo\/lost.png/);
});

test('reject bad placement, wrong format, incorrect cover size, duplicates and replaced signature', t => {
  const { put, check, signature } = fixture(t);
  const icon = fs.readFileSync(fromRepo('public/favicon-32.png'));
  put('public/images/home/originals/banner.png', icon);
  put('public/images/home/copy.png', icon);
  put('public/images/home/copy.jpg', icon);
  put('public/images/home/error.png', '<html>404</html>');
  put('public/images/articles/covers/wrong.png', icon);
  put('public/images/articles/covers/over.webp', Buffer.alloc(25 * 1024 + 1));
  put('public/images/articles/demo/mockup.psd', 'source');
  put(signature, icon);
  put('.vercelignore', '');
  const result = check();
  assert.equal(result.status, 1);
  for (const reason of ['原稿、原型', '内容重复', '内容为 png', '无法识别图片', '640×360 WebP',
    '超过 25 KiB', '封面未登记', '制图文件', '签名原件', '.vercelignore 缺少']) {
    assert.ok(result.stderr.includes(reason), result.stderr);
  }
});

test('bare article paths, missing map logos and oversized brand assets fail', t => {
  const { put, check } = fixture(t);
  put('content/articles/demo/example.md', '![图](图.png)');
  put('app/roadmap/fund-flow/network.ts', 'const bank = logo("not-found");');
  put('components/CapitalFlowMap.tsx', 'const icon = `${iconBase}/other.jpeg`;');
  put('public/images/perks/overview/brand.svg', Buffer.alloc(64 * 1024 + 1));
  const result = check();
  assert.equal(result.status, 1);
  for (const reason of ['相对图片地址', 'not-found.jpeg', 'other.jpeg', '超过 64 KiB'])
    assert.ok(result.stderr.includes(reason), result.stderr);
});
