// Metadata only. Never request a URL supplied by a title, feed, or playlist.
import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Parser from 'rss-parser';
import { createArticleModuleLoader } from './lib/article-validation.mjs';

const here = fileURLToPath(import.meta.url);
const root = dirname(dirname(here));
const channel = 'UCoJBRA-r6XyZfBiz6sbdpDw';
const uploads = 'UUoJBRA-r6XyZfBiz6sbdpDw';
const origin = 'https://www.youtube.com';
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id);
const watch = id => origin + '/watch?v=' + id;

function dateInChina(value) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp > Date.now() + 60000) throw Error('视频发布日期无效');
  return new Date(timestamp + 8 * 3600000).toISOString().slice(0, 10);
}

// Read the channel's public Uploads page. Never accept just the first page
// or treat a consent screen, layout change or duplicated row as a removal.
export function parseUploads(html) {
  const source = html.match(/var ytInitialData\s*=\s*(\{.*?\});\s*<\/script>/s)?.[1];
  if (!source) throw Error('未取得公开上传列表');
  const page = JSON.parse(source);
  const header = page.header?.playlistHeaderRenderer;
  if (header?.playlistId !== uploads || header.ownerEndpoint?.browseEndpoint?.browseId !== channel)
    throw Error('频道或播放列表不匹配');
  const count = Number(header.numVideosText?.runs?.[0]?.text?.replaceAll(',', ''));
  const tabs = page.contents?.twoColumnBrowseResultsRenderer?.tabs;
  const sections = tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents ?? [];
  const entries = sections.flatMap(section => section.itemSectionRenderer?.contents ?? []);
  const videos = new Map();
  for (const item of entries) {
    const model = item.lockupViewModel;
    const classic = item.playlistVideoRenderer;
    const id = model?.contentId ?? classic?.videoId;
    const title = model?.metadata?.lockupMetadataViewModel?.title?.content ?? classic?.title?.runs?.[0]?.text;
    if (!validId(id) || !title?.trim() || videos.has(id) ||
        (model && model.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO') ||
        !JSON.stringify(item).includes('"browseId":"' + channel + '"'))
      throw Error('上传列表存在缺项、重复、非本频道内容或未读完的分页');
    videos.set(id, title.trim());
  }
  if (!count || count !== videos.size) throw Error('上传列表不完整，保留上次清单');
  return videos;
}

async function readText(path, request) {
  const response = await request(origin + path, {
    redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(18000),
    headers: { 'accept-language': 'en-US' },
  });
  if (!response.ok || !/^(?:text\/html|application\/(?:atom\+)?xml|text\/xml)\b/i.test(response.headers.get('content-type') ?? ''))
    throw Object.assign(Error('公开频道元数据不可用 HTTP ' + response.status), { status: response.status });
  return response.text();
}

// Match topics only. These are review suggestions, never automatic article edits.
const topics = [
  [/Kraken|海妖/i, 'kraken-guide'], [/QQQ/i, 'qqq-buying-walkthrough'],
  [/中期选举/, 'sp500-midterm-strategy'], [/BIT\s*证券/i, 'bit-account-guide'],
  [/BBAE|必贝/i, 'BBAE'], [/EasyClaw/i, 'easyclaw-ai-research-system'],
  [/BiyaPay/i, 'biyapay'], [/代币化美股|bStocks|rToken|MSX|币安.*美股/i, 'tokenized-us-stocks'],
  [/BenPay/i, 'Benpay-vcard'], [/StarryBlu/i, 'StarryBlu-vcard'], [/UU\s*Wallet/i, 'UUWallet-vcard'],
  [/复星证券/, 'futu-broker'], [/见证开户/, 'wise-witness-guide'], [/澳门蚂蚁/, 'aomenmayi-register'],
  [/众安开户|众安银行开户/, 'zhongan-register'], [/致富证券/, 'zhifu'],
  [/嘉信理财开户/, 'jiaxin'], [/giffgaff/i, 'giffgaff-guide'],
  [/Bybit.*卡/i, 'bybit-vcard'], [/Claude.*订阅/i, 'claude-how-to-subscribe'],
  [/SafePal.*入金盈透/i, 'safepal-za-ibkr-funding'],
  [/盈透|IBKR/i, 'IBKR'], [/SafePal.*出金/i, 'safepal-bank-remittance'],
  [/SafePal.*卡/i, 'safepal-vcard'], [/Bitget.*卡/i, 'bitget-vcard'],
  [/iFast/i, 'ifast-guide'], [/Wise.*注册/i, 'wise-register'], [/众安.*开户|众安.*开卡/, 'zhongan-register'],
  [/汇丰银行/, 'huifeng-register'], [/WiseInvest|个人投资网站/i, 'web-guide'],
];

export function suggestArticle(title) {
  if (/plasma one/i.test(title)) return undefined;
  return topics.find(([pattern]) => pattern.test(title))?.[1];
}

async function readFeedDates(uploadsList, request) {
  const xml = await readText('/feeds/videos.xml?channel_id=' + channel, request);
  if (/<!DOCTYPE/i.test(xml)) throw Error('无效的视频订阅');
  const feed = await new Parser({customFields:{item:['yt:channelId']}}).parseString(xml);
  if (feed.link !== origin + '/channel/' + channel || !feed.items.length) throw Error('视频订阅与频道不匹配');
  const dates = new Map();
  for (const item of feed.items) {
    const id = item.id?.replace(/^yt:video:/, '');
    if (!uploadsList.has(id) || dates.has(id) || item['yt:channelId'] !== channel || item.link !== watch(id))
      throw Error('最新视频与上传列表不一致，请稍后复查');
    dates.set(id, dateInChina(item.isoDate));
  }

  return dates;
}

async function checkChannel(known, request) {
  const uploadsList = parseUploads(await readText('/playlist?list=' + uploads + '&hl=en', request));
  let dates;
  let warning;
  try {
    dates = await readFeedDates(uploadsList, request);
  } catch (error) {
    // Never downgrade identity, integrity, rate limit or access failures.
    if (![500, 502, 503, 504].includes(error.status)) throw error;
    dates = new Map();
    warning = 'Atom HTTP ' + error.status + '，已核对完整公开上传列表。已收录日期沿用目录，未重新核实。';
  }
  const rows = [];
  for (const [youtubeId, title] of uploadsList) {
    let date = dates.get(youtubeId) ?? known.get(youtubeId)?.date;
    if (!date) {
      // Older uploads may be outside the recent Atom window. Fetch only the
      // public HTML document, never its player, thumbnails, media or scripts.
      const html = await readText('/watch?v=' + youtubeId + '&hl=en', request);
      if (!html.includes('"channelId":"' + channel + '"') || !html.includes('"videoId":"' + youtubeId + '"') ||
          !html.includes('"isUnlisted":false')) throw Error('无法核对公开视频 ' + youtubeId);
      date = dateInChina(html.match(/itemprop="datePublished" content="([^"]+)/)?.[1]);
    }
    rows.push({ youtubeId, title, date, url: watch(youtubeId) });
  }
  return { rows, warning };
}

export async function readChannel(known, request = fetch) {
  return (await checkChannel(known, request)).rows;
}

export async function syncVideos({request = fetch, directory = join(root, '.cache', 'youtube')} = {}) {
  const load = createArticleModuleLoader(root);
  const { videoData, archivedVideos, genVideoUid } = load('lib/public-videos.ts');
  const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
  const articles = new Map(getAllArticles().map(article => [article.id, getArticleRoute(article)]));
  const known = new Map(videoData.map(video => [video.youtubeId, video]));
  const { rows, warning } = await checkChannel(known, request);
  const publicIds = new Set(rows.map(row => row.youtubeId));
  const results = rows.map(row => {
    const existing = known.get(row.youtubeId);
    const archive = archivedVideos.find(item => item.youtubeId === row.youtubeId);
    const articleId = suggestArticle(row.title);
    return {
      ...row, status: existing ? '已收录' : archive ? '恢复公开待核对' : '待选',
      path: existing ? '/videos/' + genVideoUid(existing.id) : null,
      articleCandidate: articles.get(articleId) ?? null,
    };
  });
  const summary = {
    频道: channel, 公开: rows.length, 目录内: results.filter(row => row.path).length,
    待选: results.filter(row => !row.path).map(row => row.youtubeId),
    未在公开列表: [...known.keys()].filter(id => !publicIds.has(id)),
    日期变化: warning ? null : rows.filter(row => known.has(row.youtubeId) && known.get(row.youtubeId).date !== row.date).map(row => row.youtubeId),
    ...(warning ? { 提示: warning } : {}),
    教程候选: results.filter(row => row.articleCandidate).length,
  };
  await mkdir(directory, { recursive: true });
  const temp = join(directory, randomUUID() + '.tmp');
  await writeFile(temp, JSON.stringify({ ...summary, videos: results }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  await rename(temp, join(directory, warning ? 'review-uploads.json' : 'review.json'));
  return summary;
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  try { console.log(JSON.stringify(await syncVideos(), null, 2)); }
  catch (error) { console.error('视频同步未完成，保留原清单。', error.message); process.exitCode = 1; }
}
