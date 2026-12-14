import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { Server } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { connectDesktop, refreshDesktop } from '../scripts/gsc-desktop.mjs';

const site = 'sc-domain:wise-invest.org';
const scope = 'https://www.googleapis.com/auth/webmasters.readonly';
const installed = {
  project_id: 'wise-invest-506916', client_id: '123-mock.apps.googleusercontent.com',
  client_secret: 'test-secret', redirect_uris: ['http://localhost'],
  auth_uri: 'https://invalid.example/authorize', token_uri: 'https://invalid.example/token',
};
const desktop = { installed };
const granted = { access_token: 'test-access', token_type: 'Bearer', refresh_token: 'test-refresh', scope };
const session = { site, scope, client_id: installed.client_id, refresh_token: granted.refresh_token };
const owner = { site, scope, permissionLevel: 'siteOwner' };

async function sandbox(t) {
  const dir = await mkdtemp(join(tmpdir(), 'wise-desktop-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// Exercise the actual request handler without binding sockets. In particular,
// never follow an OAuth redirect or contact another listener on the machine.
function loopback(t) {
  let listener;
  t.mock.method(Server.prototype, 'listen', function (port, hostname, ready) {
    assert.equal(port, 0);
    assert.equal(hostname, '127.0.0.1');
    this.address = () => ({ port: 32456 });
    this.close = () => { listener = undefined; };
    this.closeAllConnections = () => {};
    listener = this.listeners('request')[0];
    ready();
    return this;
  });
  return async (address, headers = {}) => {
    const url = new URL(address);
    assert.equal(url.origin, 'http://127.0.0.1:32456');
    if (!listener) throw new Error('listener closed');
    const response = {};
    await listener({ url: url.pathname + url.search, method: 'GET', headers: { host: headers.Host ?? url.host } }, {
      writeHead(status, fields) {
        response.status = status;
        response.headers = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key.toLowerCase(), value]));
      },
      end(text) { response.text = text; },
    });
    return response;
  };
}

async function start(local, config, overrides = {}) {
  let announce;
  const ready = new Promise(resolve => { announce = resolve; });
  const finished = connectDesktop(desktop, {
    site, scope, config, token: async () => granted, status: async () => owner,
    announce, timeoutMs: 4000, ...overrides,
  });
  // Capture expected rejection before the test awaits the callback response.
  const outcome = finished.then(success => ({ success }), error => ({ error }));
  const address = await Promise.race([ready, finished]);
  assert.match(address, /^http:\/\/127\.0\.0\.1:\d+\/authorize$/);
  const response = await local(address);
  assert.equal(response.status, 302);
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['referrer-policy'], 'no-referrer');
  const destination = new URL(response.headers.location);
  const params = destination.searchParams;
  const origin = new URL(address).origin;
  assert.equal(params.get('redirect_uri'), origin);
  const callback = (extra = {}) => origin + '/?' + new URLSearchParams({
    code: 'test-code', state: params.get('state'), scope, ...extra,
  });
  return { destination, params, callback, outcome };
}

test('本机随机端口、S256、专用权限和所有者验证通过后才原子写入 0600 的刷新凭据', async t => {
  const config = await sandbox(t);
  const local = loopback(t);
  let fields;
  const { destination, params, callback, outcome } = await start(local, config, {
    token: async body => { fields = body; return granted; },
    status: async token => {
      assert.equal(token, granted.access_token);
      assert.deepEqual(await readdir(config), []);
      return owner;
    },
  });
  assert.equal(destination.origin + destination.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.doesNotMatch(destination.href, /test-secret|test-refresh|test-access|code_verifier/);
  assert.deepEqual(Object.fromEntries(params), {
    client_id: installed.client_id, redirect_uri: params.get('redirect_uri'), response_type: 'code',
    scope, access_type: 'offline', prompt: 'select_account consent', include_granted_scopes: 'false',
    state: params.get('state'), code_challenge: params.get('code_challenge'), code_challenge_method: 'S256',
  });
  assert.match(params.get('state'), /^[A-Za-z0-9_-]{43}$/);
  assert.equal((await local(callback(), { Host: 'other.invalid' })).status, 404);
  assert.equal((await local(callback({ state: 'invalid' }))).status, 400);
  assert.equal((await local(callback() + '&state=invalid')).status, 400);
  assert.equal(fields, undefined);
  const response = await local(callback({ iss: 'https://accounts.google.com' }));
  assert.equal(response.status, 200);
  assert.doesNotMatch(response.text, /test-|client_id/);
  assert.deepEqual(await outcome, { success: owner });
  assert.deepEqual(fields, {
    client_id: installed.client_id, client_secret: installed.client_secret,
    grant_type: 'authorization_code', code: 'test-code', redirect_uri: params.get('redirect_uri'), code_verifier: fields.code_verifier,
  });
  assert.match(fields.code_verifier, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(createHash('sha256').update(fields.code_verifier).digest('base64url'), params.get('code_challenge'));
  assert.deepEqual(await readdir(config), ['session.json']);
  const file = join(config, 'session.json');
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), session);
});

test('拒绝非桌面配置、其他项目及非回环回调', async () => {
  for (const config of [{ web: installed }, { installed: { ...installed, project_id: 'other' } },
    { installed: { ...installed, redirect_uris: ['https://example.org/'] } },
    { installed: { ...installed, client_id: 'unexpected' } }]) {
    await assert.rejects(connectDesktop(config, { timeoutMs: 25, announce: () => {} }), /桌面应用/);
  }
});

test('拒绝错误回调及越权或不完整的响应，现有凭据保持原样', async t => {
  const config = await sandbox(t);
  const local = loopback(t);
  const file = join(config, 'session.json');
  await writeFile(file, 'previous', { mode: 0o600 });
  const challenges = new Set();
  const states = new Set();
  for (const { params = {}, grant = {}, property = {} } of [
    { params: { error: 'access_denied' } }, { params: { scope: scope + ' email' } },
    { params: { iss: 'https://untrusted.invalid' } }, { params: { code: '' } },
    { grant: { scope: scope + ' email' } }, { grant: { scope: undefined } },
    { grant: { refresh_token: '' } }, { grant: { token_type: 'Basic' } },
    { property: { permissionLevel: 'siteFullUser' } }, { property: { site: 'sc-domain:example.org' } },
  ]) {
    let requested = false;
    const flow = await start(local, config, {
      token: async () => { requested = true; return { ...granted, ...grant }; },
      status: async () => ({ ...owner, ...property }),
    });
    for (const [set, name] of [[challenges, 'code_challenge'], [states, 'state']]) {
      assert.ok(!set.has(flow.params.get(name)));
      set.add(flow.params.get(name));
    }
    const response = await local(flow.callback(params));
    assert.equal(response.status, 400);
    if (Object.keys(params).length) assert.equal(requested, false);
    const { error } = await flow.outcome;
    assert.ok(error);
    assert.doesNotMatch(response.text + error.message, /test-|access_denied|untrusted/);
    assert.equal(await readFile(file, 'utf8'), 'previous');
  }
});

test('授权超时会关闭回环监听，不写入凭据', async t => {
  const config = await sandbox(t);
  const local = loopback(t);
  let url;
  await assert.rejects(connectDesktop(desktop, {
    site, scope, config, announce: value => { url = value; }, timeoutMs: 25,
  }), /超时/);
  await assert.rejects(local(url), /listener closed/);
  assert.deepEqual(await readdir(config), []);
});

test('刷新只接受与原客户端、站点及只读权限匹配的凭据', async () => {
  const token = async () => assert.fail('不得发起刷新');
  for (const diff of [{ scope: 'email' }, { site: 'other' }, { client_id: 'other' }, { refresh_token: '' }]) {
    await assert.rejects(refreshDesktop(desktop, { ...session, ...diff }, { site, scope, token }), /不匹配/);
  }
  await assert.rejects(refreshDesktop(desktop, session, { site, scope,
    token: async () => ({ ...granted, scope: 'email' }) }), /只读授权/);
});

test('隔离目录中命令优先使用桌面刷新，损坏的会话不能降级为服务账号', async t => {
  const home = await sandbox(t);
  const config = join(home, 'Library/Application Support/WiseInvest/search-console');
  await mkdir(config, { recursive: true, mode: 0o700 });
  const original = process.env.HOME;
  process.env.HOME = home;
  try {
    assert.equal(homedir(), home);
    const { run } = await import('../scripts/search-console.mjs?mock-desktop');
    await writeFile(join(config, 'desktop.json'), JSON.stringify(desktop), { mode: 0o600 });
    const file = join(config, 'session.json');
    await writeFile(file, JSON.stringify(session), { mode: 0o600 });
    const mock = t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(init.redirect, 'error');
      if (url === 'https://oauth2.googleapis.com/token') {
        assert.deepEqual(Object.fromEntries(init.body), {
          client_id: installed.client_id, client_secret: installed.client_secret,
          grant_type: 'refresh_token', refresh_token: granted.refresh_token,
        });
        return Response.json({ token_type: 'Bearer', access_token: granted.access_token, scope });
      }
      assert.equal(url, 'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Awise-invest.org');
      assert.equal(init.headers.Authorization, 'Bearer ' + granted.access_token);
      return Response.json({ siteUrl: site, permissionLevel: 'siteOwner' });
    });
    assert.deepEqual(await run(['status']), owner);
    await writeFile(file, 'null');
    await assert.rejects(run(['status']), /不匹配/);
    assert.equal(mock.mock.callCount(), 2);
  } finally {
    if (original === undefined) delete process.env.HOME;
    else process.env.HOME = original;
  }
});
