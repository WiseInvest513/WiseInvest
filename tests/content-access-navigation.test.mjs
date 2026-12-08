import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const jsx = (type, props) => ({ type, props });

function harness() {
  const slots = [];
  const requests = [];
  const pushes = [];
  const modules = new Map();
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!slots[index]) slots[index] = { value: initial };
      return [slots[index].value, value => { slots[index].value = value; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!slots[index]) slots[index] = { current: initial };
      return slots[index];
    },
  };
  function load(filename) {
    if (modules.has(filename)) return modules.get(filename).exports;
    const module = { exports: {} };
    modules.set(filename, module);
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const dependencies = {
      react,
      'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
      'next/link': { __esModule: true, default: 'next-link' },
      'next/navigation': { useRouter: () => ({ push: href => pushes.push(href) }) },
      'lucide-react': new Proxy({}, { get: (_, key) => String(key) }),
      '@/lib/utils': { cn: (...values) => values.filter(Boolean).join(' ') },
    };
    const mockRequire = name => {
      if (Object.hasOwn(dependencies, name)) return dependencies[name];
      const resolved = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(filename), name);
      if (name.endsWith('.json')) return JSON.parse(fs.readFileSync(resolved, 'utf8'));
      if (name.startsWith('@/') || name.startsWith('.')) return load(resolved + '.ts');
      return require(name);
    };
    const fetch = (url, options) => {
      let resolve;
      let reject;
      const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
      requests.push({ url, options, respond: body => resolve({ ok: true, json: async () => body }), reject });
      if (url === '/api/content/activity') resolve({ ok: true });
      return promise;
    };
    const window = { location: { origin: 'http://127.0.0.1:3038', assign() { throw new Error('Unexpected document navigation'); } } };
    new Function('require', 'module', 'exports', 'fetch', 'window', code)(mockRequire, module, module.exports, fetch, window);
    return module.exports;
  }
  const api = load(path.join(root, 'components/content-access-gate.tsx'));
  const render = (component, props) => { cursor = 0; return component(props); };
  const renderLink = props => render(api.ProtectedContentLink, { href: '/roadmap/member-route', children: '会员路线', ...props });
  return { ...api, renderLink, renderGate: () => render(api.useContentAccessGate), requests, pushes };
}

function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return [tree, ...nodes(tree.props?.children)];
}
const link = tree => nodes(tree).find(node => node.type === 'next-link' || node.type === 'a');
const dialog = (h, tree) => nodes(tree).find(node => node.type === h.LoginRequiredDialog);
function click(overrides = {}) {
  return {
    defaultPrevented: false,
    button: 0,
    currentTarget: { getAttribute: () => null, hasAttribute: () => false },
    preventDefault() { this.defaultPrevented = true; },
    ...overrides,
  };
}

test('an allowed protected link navigates through Next once and exposes its pending check', async () => {
  const h = harness();
  const props = { href: 'https://www.wise-invest.org/roadmap/member-route?route=funding#step-2', className: 'existing-layout' };
  const initial = link(h.renderLink(props));
  const event = click();
  const pending = initial.props.onClick(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(h.pushes.length, 0);
  const busy = link(h.renderLink(props));
  assert.equal(busy.props['aria-busy'], true);
  assert.match(busy.props.className, /existing-layout.*cursor-progress/);
  await busy.props.onClick(click());
  assert.equal(h.requests.length, 1, 'repeated clicks must not repeat the permission request');
  const destination = '/roadmap/member-route?route=funding#step-2';
  assert.equal(new URL(h.requests[0].url, 'http://localhost').searchParams.get('href'), destination);
  h.requests[0].respond({ allowed: true });
  await pending;
  assert.deepEqual(h.pushes, [destination]);
  assert.notEqual(link(h.renderLink(props)).props['aria-busy'], true);
});

test('denied links retain the current page and show the existing login dialog once', async () => {
  const h = harness();
  const pending = link(h.renderLink()).props.onClick(click());
  h.requests[0].respond({ allowed: false, reason: '请先登录' });
  await pending;
  assert.deepEqual(h.pushes, []);
  const blocked = dialog(h, h.renderLink());
  assert.equal(blocked.props.open, true);
  assert.equal(blocked.props.href, '/roadmap/member-route');
  assert.equal(blocked.props.reason, '请先登录');
  assert.equal(h.requests.filter(item => item.url === '/api/content/activity').length, 1);
  blocked.props.onOpenChange(false);
  assert.equal(dialog(h, h.renderLink()).props.open, false);
});

test('modified clicks, other targets and downloads keep browser navigation semantics', async () => {
  for (const overrides of [
    { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 },
    { currentTarget: { getAttribute: () => '_blank', hasAttribute: () => false } },
    { currentTarget: { getAttribute: () => null, hasAttribute: name => name === 'download' } },
  ]) {
    const h = harness();
    const event = click(overrides);
    await link(h.renderLink()).props.onClick(event);
    assert.equal(event.defaultPrevented, false);
    assert.equal(h.requests.length, 0);
    assert.equal(h.pushes.length, 0);
  }
});

test('public links, external links and caller-cancelled clicks do not run the access check', async () => {
  const h = harness();
  const publicEvent = click();
  await link(h.renderLink({ href: '/articles' })).props.onClick(publicEvent);
  assert.equal(publicEvent.defaultPrevented, false);
  const external = link(h.renderLink({ href: 'https://example.com/roadmap/member-route', target: '_blank' }));
  assert.equal(external.type, 'a');
  assert.equal(external.props.href, 'https://example.com/roadmap/member-route');
  assert.equal(external.props.target, '_blank');
  const cancelled = click();
  await link(h.renderLink({ onClick: event => event.preventDefault() })).props.onClick(cancelled);
  assert.equal(cancelled.defaultPrevented, true);
  assert.equal(h.requests.length, 0);
  assert.equal(h.pushes.length, 0);
});

test('the gate exposes the pending destination and suppresses duplicate and stale choices', async () => {
  const h = harness();
  const first = h.renderGate().guardHref('/roadmap/member-one');
  assert.equal(h.renderGate().checkingHref, '/roadmap/member-one');
  assert.equal(await h.renderGate().guardHref('/roadmap/member-one'), false);
  assert.equal(h.requests.length, 1);
  const second = h.renderGate().guardHref('/roadmap/member-two');
  assert.equal(h.renderGate().checkingHref, '/roadmap/member-two');
  h.requests[0].respond({ allowed: false });
  assert.equal(await first, false);
  assert.equal(h.renderGate().dialog.props.open, false, 'an outdated denial must not open a dialog');
  assert.equal(h.renderGate().checkingHref, '/roadmap/member-two');
  h.requests[1].respond({ allowed: true });
  assert.equal(await second, true);
  assert.equal(h.renderGate().checkingHref, null);
});

test('a public destination supersedes an in-flight guarded destination', async () => {
  const h = harness();
  const pending = h.renderGate().guardHref('/roadmap/member-one');
  assert.equal(await h.renderGate().guardHref('/articles'), true);
  assert.equal(h.renderGate().checkingHref, null);
  h.requests[0].respond({ allowed: true });
  assert.equal(await pending, false);
});

test('failed permission checks retain the existing guest fallback and clear pending feedback', async () => {
  const h = harness();
  const pending = h.renderGate().guardHref('/roadmap/member-one');
  h.requests[0].reject(new Error('network unavailable'));
  await Promise.resolve();
  assert.equal(h.requests[1].url, '/api/auth/session');
  h.requests[1].respond({});
  assert.equal(await pending, false);
  assert.equal(h.renderGate().checkingHref, null);
  assert.equal(h.renderGate().dialog.props.open, true);
});
