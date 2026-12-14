import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { chmod, mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';

// Capture the CLI's fixed configuration path under an isolated temporary HOME.
// No real account files or network calls are needed, even when a test fails.
const home = await mkdtemp(join(tmpdir(), 'wise-search-console-'));
const originalHome = process.env.HOME;
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new Error('Unexpected network request'); };
after(async () => {
  globalThis.fetch = originalFetch;
  await rm(home, { recursive: true, force: true });
});
async function loadIsolatedCli() {
  process.env.HOME = home;
  try {
    assert.equal(homedir(), home);
    return await import('../scripts/search-console.mjs?test-home');
  } finally {
    if (originalHome === undefined) delete process.env.HOME;
    else process.env.HOME = originalHome;
  }
}
const { site, scope, localPage, transport, serviceToken, run } = await loadIsolatedCli();
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const client = {
  type: 'service_account', project_id: 'wise-invest-506916',
  client_email: 'wise-gsc-reader@wise-invest-506916.iam.gserviceaccount.com',
  private_key_id: 'unit-test-key', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  token_uri: 'https://untrusted.invalid/oauth',
};
const tokenUrl = 'https://oauth2.googleapis.com/token';
const propertyUrl = 'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Awise-invest.org';
const inspectUrl = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const page = 'https://www.wise-invest.org/platforms/starryblu';
const token = { access_token: 'offline.fake-token', token_type: 'Bearer', scope };
const access = { siteUrl: 'sc-domain:wise-invest.org', permissionLevel: 'siteRestrictedUser' };

test('专用身份仅向固定端点发送限时只读授权，签名由临时公钥验证', async t => {
  assert.equal(scope, 'https://www.googleapis.com/auth/webmasters.readonly');
  assert.equal(site, 'sc-domain:wise-invest.org');
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(token));
  const now = Math.floor(Date.now() / 1000);
  assert.equal(await serviceToken(client), token.access_token);
  assert.equal(mock.mock.callCount(), 1);
  const [url, init] = mock.mock.calls[0].arguments;
  assert.equal(url, tokenUrl);
  assert.equal(init.method, 'POST');
  assert.equal(init.redirect, 'error');
  assert.equal(init.body.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  assert.ok(!init.body.toString().includes('PRIVATE'));
  const [header, payload, signature] = init.body.get('assertion').split('.');
  const decode = value => JSON.parse(Buffer.from(value, 'base64url'));
  assert.deepEqual(decode(header), { alg: 'RS256', typ: 'JWT', kid: client.private_key_id });
  const claims = decode(payload);
  assert.deepEqual(claims, { iss: client.client_email, scope, aud: tokenUrl, iat: claims.iat, exp: claims.iat + 600 });
  assert.ok(claims.iat >= now && claims.iat <= Math.floor(Date.now() / 1000));
  assert.ok(verify('RSA-SHA256', Buffer.from(header + '.' + payload), publicKey, Buffer.from(signature, 'base64url')));
});

test('错误身份在签发前被拒绝，非 Bearer 和超范围授权不可用', async t => {
  let response;
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(response));
  for (const override of [
    { type: 'authorized_user' }, { project_id: 'another-project' },
    { client_email: 'another@wise-invest-506916.iam.gserviceaccount.com' },
    { private_key: '' }, { private_key_id: '' },
  ]) await assert.rejects(serviceToken({ ...client, ...override }), /专属/);
  assert.equal(mock.mock.callCount(), 0);
  for (const override of [{ token_type: 'Basic' }, { access_token: '' },
    { scope: 'https://www.googleapis.com/auth/webmasters' }, { scope: scope + ' email' }]) {
    response = { ...token, ...override };
    await assert.rejects(serviceToken(client), /只读/);
  }
});

test('只允许主域及 www 的 HTTP(S) 网页，拒绝跨站输入、用户信息、非默认端口和锚点', async t => {
  assert.equal(localPage(page + '?a=1&b=2'), page + '?a=1&b=2');
  assert.equal(localPage('http://wise-invest.org'), 'http://wise-invest.org/');
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  for (const url of [
    '/platforms', 'ftp://wise-invest.org/', 'https://wise-invest.org.example.org/',
    'https://example.org@wise-invest.org/', 'https://wise-invest.org:8443/',
    'https://vip.wise-invest.org/', 'https://127.0.0.1/', page + '#section',
  ]) {
    assert.throws(() => localPage(url));
    await assert.rejects(async () => transport('unused').inspect(url));
    await assert.rejects(run(['report', '--page', url]));
  }
  assert.equal(mock.mock.callCount(), 0);
});

test('站点身份不符或权限未验证时拒绝返回可用状态', async t => {
  let response;
  t.mock.method(globalThis, 'fetch', async () => Response.json(response));
  for (response of [{ ...access, siteUrl: 'sc-domain:example.org' },
    { ...access, permissionLevel: 'siteUnverifiedUser' }, {}]) {
    await assert.rejects(transport('unused').status(), /无法读取/);
  }
});

test('授权和 API 错误仅保留安全提示，不回显响应、签名、令牌及私钥', async t => {
  let response;
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const secret = ['hidden-sensitive-data', token.access_token, client.private_key, init.body?.get('assertion')].join(' ');
    return response(secret);
  });
  for (const [make, pattern] of [
    [secret => Response.json({ error: 'invalid_grant', error_description: secret }, { status: 400 }), /invalid_grant/],
    [secret => Response.json({ error: { message: secret, errors: [{ reason: secret }] } }, { status: 403 }), /HTTP 403/],
    [secret => new Response(secret, { status: 502 }), /HTTP 502/],
  ]) {
    response = make;
    await assert.rejects(serviceToken(client), err => {
      assert.match(err.message, pattern);
      assert.doesNotMatch(err.message, /hidden-sensitive-data|offline\.fake-token|PRIVATE KEY|eyJ/);
      return true;
    });
  }
});

test('错误码仅展示已知值，纯字母或下划线组成的未知内容也不会透出', async t => {
  let reason;
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: { errors: [{ reason }] } }, { status: 403 }));
  for (reason of ['Confidential', 'SECRET_BEARER_TOKEN']) {
    await assert.rejects(transport(token.access_token).status(), { message: 'Google 请求失败 HTTP 403 (request_failed)' });
  }
  reason = 'insufficientPermissions';
  await assert.rejects(transport(token.access_token).status(), { message: 'Google 请求失败 HTTP 403 (insufficientPermissions)' });
});

test('网络异常不保留包含令牌或签名的异常原文和错误链', async t => {
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    throw new Error('request failed ' + (init.headers?.Authorization ?? init.body.get('assertion')));
  });
  for (const request of [() => serviceToken(client), () => transport(token.access_token).status()]) {
    await assert.rejects(request, error => {
      assert.equal(error.message, 'Google 请求未完成，请检查网络连接后重试');
      assert.equal(error.cause, undefined);
      assert.doesNotMatch(error.stack, /Bearer|offline\.fake-token|eyJ/);
      return true;
    });
  }
});

test('帮助与参数校验不需凭证，授权目录和文件要求私有且拒绝符号链接', async t => {
  const folder = join(home, 'Library/Application Support/WiseInvest/search-console');
  const file = join(folder, 'reader.json');
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(token));
  assert.match(await run(['--help']), /status.*inspect.*report/);
  await assert.rejects(run(['submit']), /未知命令/);
  await assert.rejects(run(['inspect']), /--page/);
  await assert.rejects(run(['status']), /缺少/);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(file, '{invalid-test-secret', { mode: 0o600 });
  await assert.rejects(run(['status']), /无法读取本地/);
  await chmod(folder, 0o755);
  await assert.rejects(run(['status']), /权限/);
  await chmod(folder, 0o700);
  await chmod(file, 0o640);
  await assert.rejects(run(['status']), /权限/);
  await chmod(file, 0o600);
  await rename(file, file + '.tmp');
  await symlink(file + '.tmp', file);
  await assert.rejects(run(['status']), /权限/);
  await rm(file);
  assert.equal(mock.mock.callCount(), 0);
});

test('用隔离配置执行三种命令，只调用授权、站点读取、查询和索引检查', async t => {
  const folder = join(home, 'Library/Application Support/WiseInvest/search-console');
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await writeFile(join(folder, 'reader.json'), JSON.stringify(client), { mode: 0o600 });
  const mock = t.mock.method(globalThis, 'fetch', async url => {
    if (url === tokenUrl) return Response.json(token);
    if (url === propertyUrl) return Response.json(access);
    if (url === inspectUrl) return Response.json({ inspectionResult: { indexStatusResult: { verdict: 'PASS' } } });
    if (url === propertyUrl + '/searchAnalytics/query') return Response.json({});
    assert.fail('Unexpected endpoint');
  });
  assert.deepEqual(await run(['status']), { site, scope, permissionLevel: access.permissionLevel });
  assert.deepEqual(await run(['inspect', '--page', page]), { indexStatusResult: { verdict: 'PASS' } });
  const report = await run(['report', '--end', '2026-12-01', '--page', page, '--query', 'Wise']);
  assert.equal(report.site, site);
  assert.deepEqual(report.filters, { page, query: 'Wise' });
  assert.equal(report.current.totals, null);
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE KEY|offline\.fake-token/);
  for (const { arguments: [url, init] } of mock.mock.calls) {
    assert.equal(init.redirect, 'error');
    if (url === tokenUrl) continue;
    assert.equal(init.headers.Authorization, 'Bearer ' + token.access_token);
    assert.equal(init.method ?? 'GET', url === propertyUrl ? 'GET' : 'POST');
    if (url === inspectUrl) assert.deepEqual(JSON.parse(init.body), { siteUrl: site, inspectionUrl: page, languageCode: 'zh-CN' });
    if (url.endsWith('/query')) assert.equal(JSON.parse(init.body).dataState, 'final');
  }
});
