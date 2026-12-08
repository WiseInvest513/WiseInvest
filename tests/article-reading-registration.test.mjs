import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const compile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const meter = {};
new Function('exports', compile('../lib/article-reading-meter.ts'))(meter);
const source = compile('../components/article-reading-registration.tsx');
const member = { user: { name: 'Reader', image: null } };

function harness({ session = null, count = 0, authenticated = false } = {}) {
  let now = 0, listener, cleanup, interval, prompt = null, routeRefreshes = 0;
  let reading = { count, authenticated, locked: !authenticated && count >= meter.READING_LIMIT };
  let articleLocked = reading.locked;
  const requests = [], locks = [], storage = new Map(), effects = [];
  const events = () => {
    const listeners = new Map();
    return {
      addEventListener(name, callback) { listeners.set(name, callback); },
      removeEventListener(name) { listeners.delete(name); },
      dispatchEvent(event) { listeners.get(event.type)?.(event); },
    };
  };
  const window = {
    ...events(), setTimeout: () => 1, clearTimeout() {},
    setInterval(callback) { interval = callback; return 1; }, clearInterval() { interval = undefined; },
  };
  const document = { ...events(), hidden: false, hasFocus: () => true, querySelector: () => null };
  const jsx = (type, props) => ({ type, props });
  const dependencies = {
    react: {
      useState: () => [prompt, (value) => { prompt = value; }],
      useRef: (value) => ({ current: value }),
      useEffect: (effect) => effects.push(effect),
    },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'next/navigation': { useRouter: () => ({ refresh() { routeRefreshes++; } }) },
    '@/lib/article-reading-meter': meter,
    '@/lib/auth/nav-session-client': {
      subscribeNavSession(callback) { listener = callback; callback(session); return () => { listener = undefined; }; },
      readNavSession: async () => session,
    },
    '@/lib/popup-cooldown': { recordPopupShown() {}, shouldShowAutomaticPopup: () => true },
  };
  const exports = {};
  new Function('exports', 'require', 'window', 'document', 'performance', 'fetch', 'navigator', 'localStorage', 'location', source)(
    exports,
    (name) => dependencies[name] ?? new Proxy({}, { get: () => () => null }),
    window, document, { now: () => now },
    async (url, init) => {
      requests.push({ url, method: init.method });
      if (init.method === 'POST' && !reading.authenticated) {
        const nextCount = Math.min(reading.count + 1, meter.READING_LIMIT);
        reading = { ...reading, count: nextCount, locked: nextCount >= meter.READING_LIMIT };
      }
      const snapshot = { ...reading };
      return { ok: true, json: async () => snapshot };
    },
    {}, { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    { pathname: '/articles/crypto/first-buy', search: '?series=crypto', hash: '#steps' },
  );
  exports.ArticleReadingRegistration({ articleId: 'first-buy', onLockChange(locked) {
    locks.push(locked);
    // The reader refreshes its server payload only when the verified lock changes.
    if (articleLocked !== locked) { articleLocked = locked; routeRefreshes++; }
  } });
  for (const effect of effects) cleanup = effect();
  return {
    requests, locks,
    get prompt() { return prompt; },
    get refreshes() { return routeRefreshes; },
    emit(nextSession, nextReading) { session = nextSession; if (nextReading) reading = nextReading; listener?.(session); },
    async flush() { for (let i = 0; i < 8; i++) await Promise.resolve(); },
    async tick(times = 1) { for (let i = 0; i < times; i++) { now += 1000; await interval?.(); } },
    close() { cleanup?.(); },
  };
}

test('already signed-in readers issue one status request without refreshing the article again', async () => {
  const h = harness({ session: member, authenticated: true });
  await h.flush();
  assert.equal(h.requests.length, 1);
  assert.equal(h.refreshes, 0);
  h.emit(member);
  h.emit({ user: { name: 'Updated display name', image: null } });
  await h.flush();
  assert.equal(h.requests.length, 1, 'display-session broadcasts do not reload reading state');
  assert.equal(h.refreshes, 0);
  h.close();
});

test('a locked guest signing in unlocks via verified reading status, once, and sign-out rechecks the lock', async () => {
  const h = harness({ count: meter.READING_LIMIT });
  await h.flush();
  h.emit(member, { count: meter.READING_LIMIT, authenticated: true, locked: false });
  await h.flush();
  assert.equal(h.requests.length, 2);
  assert.deepEqual(h.locks, [true, false]);
  assert.equal(h.refreshes, 1, 'the verified lock change alone refreshes the server article');
  h.emit(member);
  await h.flush();
  assert.equal(h.requests.length, 2);
  h.emit(null, { count: meter.READING_LIMIT, authenticated: false, locked: true });
  await h.flush();
  assert.deepEqual(h.locks, [true, false, true]);
  assert.equal(h.refreshes, 2);
  h.close();
});

test('signing in while already reading a full article rechecks status without another route refresh', async () => {
  const h = harness();
  await h.flush();
  h.emit(member, { count: 0, authenticated: true, locked: false });
  await h.flush();
  assert.equal(h.requests.length, 2);
  assert.equal(h.refreshes, 0);
  h.close();
});

test('guest dwell counting still prompts at five, locks at fifteen, and preserves the reading return URL', async () => {
  for (const nextCount of [meter.READING_REMINDER_AT, meter.READING_LIMIT]) {
    const h = harness({ count: nextCount - 1 });
    await h.flush();
    await h.tick(meter.READING_DWELL_MS / 1000 - 1);
    assert.equal(h.requests.filter((request) => request.method === 'POST').length, 0);
    assert.equal(h.prompt, null);
    await h.tick();
    assert.equal(h.requests.filter((request) => request.method === 'POST').length, 1);
    assert.equal(h.prompt.count, nextCount);
    assert.equal(h.prompt.locked, nextCount === meter.READING_LIMIT);
    assert.equal(h.prompt.callback, '/articles/crypto/first-buy?series=crypto#steps');
    assert.equal(h.refreshes, nextCount === meter.READING_LIMIT ? 1 : 0);
    await h.tick();
    assert.equal(h.requests.filter((request) => request.method === 'POST').length, 1);
    h.close();
  }
});
