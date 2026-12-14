// Desktop OAuth, following https://developers.google.com/identity/protocols/oauth2/native-app
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const random = () => randomBytes(32).toString('base64url');
const validToken = token => typeof token === 'string' && token.length > 0 && !/\s/.test(token);

function desktopCredentials(json) {
  const client = json?.installed;
  if (json?.web || client?.project_id !== 'wise-invest-506916' ||
      !/^[\w-]+\.apps\.googleusercontent\.com$/.test(client?.client_id ?? '') ||
      !validToken(client?.client_secret) ||
      !Array.isArray(client?.redirect_uris) ||
      !client.redirect_uris.some(uri => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(uri))) {
    throw new Error('请使用 Wise Invest 项目的 Google 桌面应用 OAuth 配置');
  }
  return { client_id: client.client_id, client_secret: client.client_secret };
}

function access(data, scope, initial) {
  if (!validToken(data?.access_token) || typeof data.token_type !== 'string' ||
      data.token_type.toLowerCase() !== 'bearer' || (initial || data.scope != null) && data.scope !== scope) {
    throw new Error('Google 未返回有效的 Search Console 只读授权');
  }
  return data.access_token;
}

export async function refreshDesktop(json, session, { site, scope, token }) {
  const client = desktopCredentials(json);
  if (session?.site !== site || session.scope !== scope || session.client_id !== client.client_id ||
      !validToken(session.refresh_token)) throw new Error('桌面授权不匹配，请重新运行 connect');
  const data = await token({ ...client, grant_type: 'refresh_token', refresh_token: session.refresh_token });
  return access(data, scope, false);
}

async function saveSession(config, session) {
  const temp = join(config, '.session-' + random());
  try {
    await writeFile(temp, JSON.stringify(session), { flag: 'wx', mode: 0o600 });
    await rename(temp, join(config, 'session.json'));
  } catch {
    await unlink(temp).catch(() => {});
    throw new Error('未能保存本机只读授权，请检查目录权限');
  }
}

export async function connectDesktop(json, {
  config, site, scope, token, status,
  announce = url => console.error('请在 Invest 浏览器中打开此本机地址（15 分钟内有效）\n' + url),
  timeoutMs = 15 * 60 * 1000,
}) {
  const client = desktopCredentials(json);
  const state = random();
  const verifier = random();
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return new Promise((resolve, reject) => {
    let origin, timer, used = false;
    const server = createServer(async (req, res) => {
      const send = (code, message, extra = {}) => {
        res.writeHead(code, {
          'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store',
          'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
          Connection: 'close', ...extra,
        });
        res.end(message);
      };
      if (used || req.method !== 'GET' || 'http://' + req.headers.host !== origin ||
          !/^\/(?:authorize)?(?:\?|$)/.test(req.url)) return send(404, '无效请求');
      const url = new URL(req.url, origin);
      if (url.pathname === '/authorize') {
        const params = new URLSearchParams({
          client_id: client.client_id, redirect_uri: origin, response_type: 'code', scope,
          access_type: 'offline', prompt: 'select_account consent', include_granted_scopes: 'false',
          state, code_challenge: challenge, code_challenge_method: 'S256',
        });
        return send(302, '', { Location: 'https://accounts.google.com/o/oauth2/v2/auth?' + params });
      }
      const params = url.searchParams;
      if (params.getAll('state').length !== 1 || params.get('state') !== state) return send(400, '授权状态不匹配');
      used = true;
      clearTimeout(timer);
      try {
        if (params.has('error')) throw new Error('未完成桌面授权，请重新运行 connect');
        if (params.getAll('code').length !== 1 || !validToken(params.get('code')) ||
            params.getAll('scope').some(value => value !== scope) ||
            params.getAll('iss').some(value => value !== 'https://accounts.google.com')) {
          throw new Error('授权回调无效，请重新运行 connect');
        }
        const data = await token({
          ...client, grant_type: 'authorization_code', code: params.get('code'),
          redirect_uri: origin, code_verifier: verifier,
        });
        const result = await status(access(data, scope, true));
        if (result.site !== site || result.permissionLevel !== 'siteOwner') {
          throw new Error('请选择拥有 wise-invest.org 所有者权限的 Invest 账号');
        }
        if (!validToken(data.refresh_token)) throw new Error('Google 未提供刷新凭据，请重新运行 connect');
        await saveSession(config, { site, scope, client_id: client.client_id, refresh_token: data.refresh_token });
        send(200, 'Wise Invest 已连接 Search Console，只读授权已保存到本机。可以关闭此页面。');
        resolve(result);
      } catch (error) {
        send(400, '未保存授权。请查看终端提示。');
        reject(error);
      } finally {
        server.close();
      }
    });
    server.once('error', () => {
      clearTimeout(timer);
      reject(new Error('无法启动本机 Google 授权监听'));
    });
    server.listen(0, '127.0.0.1', () => {
      origin = 'http://127.0.0.1:' + server.address().port;
      timer = setTimeout(() => {
        used = true;
        server.close();
        server.closeAllConnections();
        reject(new Error('桌面授权已超时，请重新运行 connect'));
      }, timeoutMs);
      announce(origin + '/authorize');
    });
  });
}
