// Local-only Search Console reader. No Next routes, public env or site login integration.
import { sign } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { getSearchReport } from './gsc-analytics.mjs';
import { connectDesktop, refreshDesktop } from './gsc-desktop.mjs';

export const site = 'sc-domain:wise-invest.org';
export const scope = 'https://www.googleapis.com/auth/webmasters.readonly';
const config = join(homedir(), 'Library/Application Support/WiseInvest/search-console');
const api = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(site);
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const account = 'wise-gsc-reader@wise-invest-506916.iam.gserviceaccount.com';

async function privateJson(file, optional = false) {
  const path = join(config, file);
  for (const part of [config, path]) {
    const stat = await lstat(part).catch(error => {
      if (error.code === 'ENOENT' && optional && part === path) return undefined;
      return null;
    });
    if (stat === undefined) return;
    if (!stat) throw new Error('缺少本机只读凭据，请参阅 docs/search-console.md');
    if ((part === config ? !stat.isDirectory() : !stat.isFile()) ||
        stat.uid !== process.getuid() || (stat.mode & 0o077)) throw new Error('本地授权文件或目录的访问权限过宽');
  }
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch { throw new Error('无法读取本地 Search Console 配置'); }
}

async function google(url, init) {
  let result;
  try {
    result = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(30000) });
  } catch {
    // Network errors can include request details, including authorization headers.
    throw new Error('Google 请求未完成，请检查网络连接后重试');
  }
  const data = await result.json().catch(() => null);
  if (!result.ok || !data || data.error) {
    const error = data?.error;
    const reason = typeof error === 'string' ? error : error?.errors?.[0]?.reason || error?.status;
    const safe = [
      'invalid_grant', 'invalid_client', 'invalid_scope', 'unauthorized_client', 'access_denied',
      'authError', 'insufficientPermissions', 'forbidden', 'accessNotConfigured', 'backendError', 'notFound',
      'rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded', 'dailyLimitExceeded',
      'INVALID_ARGUMENT', 'UNAUTHENTICATED', 'PERMISSION_DENIED', 'NOT_FOUND', 'RESOURCE_EXHAUSTED', 'UNAVAILABLE', 'INTERNAL',
    ].includes(reason) ? reason : 'request_failed';
    const tip = safe !== 'invalid_grant' ? '' : init?.body?.get?.('grant_type') === 'refresh_token'
      ? '，本机只读授权可能已过期或被撤销。请运行 npm run seo:gsc -- connect，在 Invest（出海账号）中重新授权'
      : '，请核对凭证有效期及本机时间';
    throw new Error('Google 请求失败 HTTP ' + result.status + ' (' + safe + ')' + tip);
  }
  return data;
}

// Only the fixed Google OAuth endpoint may receive this short-lived assertion.
export async function serviceToken(client) {
  if (client.type !== 'service_account' || client.project_id !== 'wise-invest-506916' ||
      client.client_email !== account || !client.private_key || !client.private_key_id) {
    throw new Error('请使用 Wise Invest 项目专属的 Search Console 服务账号');
  }
  const iat = Math.floor(Date.now()/1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const payload = encode({ alg:'RS256', typ:'JWT', kid:client.private_key_id }) + '.' +
    encode({ iss:account, scope, aud:tokenEndpoint, iat, exp:iat + 600 });
  const signature = sign('RSA-SHA256', Buffer.from(payload), client.private_key);
  const data = await google(tokenEndpoint, {
    method: 'POST', body: new URLSearchParams({
      grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion:payload + '.' + signature.toString('base64url'),
    }),
  });
  if (!data.access_token || data.token_type?.toLowerCase() !== 'bearer' || (data.scope != null && data.scope !== scope)) {
    throw new Error('Google 未返回有效的 Search Console 只读授权');
  }
  return data.access_token;
}

export function localPage(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || !['www.wise-invest.org','wise-invest.org'].includes(url.hostname) ||
      url.port || url.username || url.password || url.hash) throw new Error('请指定 wise-invest.org 的完整页面地址');
  return url.href;
}

export function transport(accessToken) {
  const read = (url, body) => google(url, {
    headers: { Authorization: 'Bearer ' + accessToken, ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
  });
  return {
    async status() {
      const {siteUrl, permissionLevel} = await read(api);
      if (siteUrl !== site || !['siteOwner','siteFullUser','siteRestrictedUser'].includes(permissionLevel)) {
        throw new Error('当前账号无法读取 wise-invest.org');
      }
      return {site:siteUrl, scope, permissionLevel};
    },
    query(body) { return read(api + '/searchAnalytics/query', body); },
    inspect(page) {
      return read('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
        siteUrl: site, inspectionUrl: localPage(page), languageCode: 'zh-CN',
      });
    },
  };
}

export async function run(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals:true, options:{
    ...Object.fromEntries(['start','end','days','limit','query','page'].map(name => [name, {type:'string'}])),
    devices:{type:'boolean'},
    help:{type:'boolean'},
  } });
  const [cmd='report', ...rest] = positionals;
  if (values.help || cmd === 'help') return 'npm run seo:gsc -- connect | status | daily | weekly | inspect --page URL | report [--days 28 | --start YYYY-MM-DD --end YYYY-MM-DD] [--page URL] [--query 关键词] [--devices] [--limit 15]';
  if (cmd === 'weekly' && !rest.length && !Object.keys(values).length) {
    const { weeklyReport } = await import('./gsc-weekly.mjs');
    return weeklyReport(config);
  }
  if (values.devices && cmd !== 'report') throw Error('--devices 仅用于 report');
  if (rest.length || !['connect','report','status','inspect','daily'].includes(cmd)) throw new Error('未知命令，请查看 --help');
  if (cmd === 'daily' && Object.keys(values).length) throw new Error('daily 检查按全站最新日期生成，不接受筛选参数');
  if (cmd === 'inspect' && !values.page) throw new Error('inspect 需要 --page');
  if (values.page != null) values.page = localPage(values.page);
  const desktop = {
    config, site, scope,
    token: fields => google(tokenEndpoint, { method: 'POST', body: new URLSearchParams(fields) }),
    status: accessToken => transport(accessToken).status(),
  };
  if (cmd === 'connect') return connectDesktop(await privateJson('desktop.json'), desktop);
  const session = await privateJson('session.json', true);
  const clientApi = transport(session === undefined
    ? await serviceToken(await privateJson('reader.json'))
    : await refreshDesktop(await privateJson('desktop.json'), session, desktop));
  if (cmd === 'status') return clientApi.status();
  if (cmd === 'daily') {
    const { dailyReport } = await import('./gsc-daily.mjs');
    return dailyReport(clientApi.query, config);
  }
  if (cmd === 'inspect') return (await clientApi.inspect(values.page)).inspectionResult;
  return {site, fetchedAt:new Date().toISOString(), ...await getSearchReport(clientApi.query, values)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run(process.argv.slice(2)).then(result => console.log(typeof result === 'string' ? result : JSON.stringify(result,null,2)))
    .catch(error => { console.error(error.message); process.exitCode=1; });
}
