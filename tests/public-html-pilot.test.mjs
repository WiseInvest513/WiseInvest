import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { createElement, use } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';
import { publicCatalog } from '../scripts/geo-review.mjs';

// Exercise the initial React shell, not a search across all response bytes.
// In a streamed response those bytes can include a hidden copy of the answer.
let segment;
const Template = createTsLoader({ 'next/navigation': { useSelectedLayoutSegment: () => segment } })('app/template.tsx').default;
async function firstShell(section) {
  segment = section;
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  function Answer() {
    return createElement('h1', null, use(promise));
  }
  const shell = new Promise((ready, fail) => {
    const output = new PassThrough();
    output.once('data', chunk => ready(chunk.toString()));
    output.on('error', fail);
    const stream = renderToPipeableStream(
      createElement('html', null, createElement('body', null,
        createElement('main', null, createElement(Template, null, createElement(Answer))))),
      { onShellReady: () => stream.pipe(output), onError: fail },
    );
  });
  // Give the renderer one turn to flush the loading state if one exists.
  await new Promise(done => setImmediate(done));
  resolve('公开正文');
  return shell;
}

test('公开栏目在首段可见 HTML 中输出正文，覆盖站点地图和额外入口', async () => {
  const sections = new Set([...publicCatalog().keys()].map(path => path.split(/[/?]/)[1] || null));
  const dirs = ['app', ...[...sections].filter(Boolean).map(s => 'app/' + s), 'app/questions/[slug]'];
  for (const dir of dirs) {
    const file = dir + '/loading';
    for (const ext of ['tsx', 'ts', 'js', 'jsx']) {
      assert.equal(existsSync(new URL('../' + file + '.' + ext, import.meta.url)), false,
        file + ' 会重新为公开正文添加自动加载边界');
    }
  }
  for (const section of sections) {
    const html = await firstShell(section);
    assert.match(html, /<main><h1>公开正文<\/h1><\/main>/);
    assert.doesNotMatch(html, /加载中| hidden/);
  }
});

test('账户、登录和内部页面等待内容时仍显示原有加载提示', async () => {
  for (const section of ['account', 'admin', 'login', 'oauth', 'dev']) {
    assert.match(await firstShell(section), /加载中/);
  }
});
