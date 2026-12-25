import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { inspectBody, publicCatalog } from '../scripts/geo-review.mjs';
import { parseUploads, readChannel, suggestArticle, syncVideos } from '../scripts/youtube-sync.mjs';

const { videoData, videoRoutes, genVideoUid } = loadTsModule('lib/public-videos.ts');
const owner = 'UCoJBRA-r6XyZfBiz6sbdpDw';
const origin = 'https://www.youtube.com';
const first = '123456789_0';
function playlist(ids = [first], n = ids.length) {
  const contents = ids.map(contentId => ({lockupViewModel: {
    contentId, contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
    metadata:{lockupMetadataViewModel:{title:{content:'Kraken 演示'},browseId:owner}}
  }}));
  const header = { playlistHeaderRenderer:{
    playlistId: 'UUoJBRA-r6XyZfBiz6sbdpDw',
    ownerEndpoint:{browseEndpoint:{browseId:owner}}, numVideosText:{runs:[{text:String(n)}]}
  }};
  const content = {sectionListRenderer:{contents:[{itemSectionRenderer:{contents}}]}};
  return '<script>var ytInitialData = '+JSON.stringify({header,contents:{
    twoColumnBrowseResultsRenderer:{tabs:[{tabRenderer:{content}}]}
  }})+';</script>';
}
const xml = `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">
<link rel="alternate" href="${origin}/channel/${owner}"/><title>WiseInvest</title><entry>
<id>yt:video:${first}</id><yt:channelId>${owner}</yt:channelId><title>Kraken 演示</title>
<link rel="alternate" href="${origin}/watch?v=${first}"/><published>2025-10-11T19:00:00Z</published></entry></feed>`;
const html = text => new Response(text, {headers:{'content-type':'text/html'}});
const feed = text => new Response(text, {headers:{'content-type':'application/atom+xml; charset=utf-8'}});

test('旧链接和去重依据固定，两个目录都指向同一视频，失效地址保留并停止索引', () => {
  const paths = publicCatalog();
  const legacy = {
    "UCKdg2Ki4SE": "kbhve66h",
    "DtO1J03SB-k": "5afb2qgb",
    "wRA6sseqNtU": "ub7uvbuf",
    "OT7JlKBwc2w": "fo2asl4f",
    "DjtUP6e9hDU": "kxku4g5b",
    "EQ2bNF9ziPc": "pos89psd",
    "yRK_eKMvYFc": "p2q9jgti",
    "pCsQo_aIrWk": "a1np7z3c",
    "9ji8KUh9ojs": "pjzgq27e",
    "GG5qdaUgScc": "kgboyurg",
    "h50rjDBiTIg": "pbdvnr0h",
    "6NoGmOejUsI": "f5bgz7ia",
    "BB7KtDfbXsU": "kox904yd",
    "WWZiufXWkqE": "fxpwwwcd",
    "1Lw8VssYFNE": "u2k8rzmh",
    "ZxElS0gVpY4": "f1iofjxb",
    "2_Dar77OX5M": "kk4hiidf",
    "frRapUcAFPI": "pf5n6elf",
    "bRWxDaZepJQ": "a6hirnpb",
    "wqMChW__dyk": "p7j233fi",
    "8zzn-IHIBIk": "ksq2kskc",
    "o94W7r8M2kY": "ftw3c8qe",
    "2LcPWwwMSqw": "u6e1bn8g"
};
  const {allCategories} = loadTsModule('app/videos/video-player.tsx');
  for(const [id, uid] of Object.entries(legacy))
    assert.ok(videoRoutes.some(v=>v.youtubeId===id && genVideoUid(v.id)===uid));
  for (const key of ['id','youtubeId']) assert.equal(new Set(videoRoutes.map(row=>row[key])).size,videoRoutes.length);
  assert.equal(new Set(videoRoutes.map(row=>genVideoUid(row.id))).size,videoRoutes.length);
  for(const video of videoData) {
    assert.match(video.youtubeId,/^[\w-]{11}$/);
    assert.equal(video.youtubeLink,origin+'/watch?v='+video.youtubeId);
    assert.ok(video.category.split(',').every(c=>allCategories.includes(c.trim())));
    assert.ok(video.title.trim() && new Date(video.date).toISOString().startsWith(video.date));
    for(const base of ['/videos/','/practice/video-content/']) {
      const path=base+genVideoUid(video.id);
      assert.equal(paths.get(path)?.youtubeId,video.youtubeId);
      assert.equal(paths.get(path)?.canonical,'/videos/'+genVideoUid(video.id));
    }
  }
  for (const v of videoRoutes.filter(row=>!row.youtubeLink))
    assert.equal(paths.get('/videos/'+genVideoUid(v.id)).noindex,true);
});

test('只请求本频道清单和时间，按北京时间处理，遇到新视频生成候选', async () => {
  const directory=await mkdtemp(join(tmpdir(),'wise-youtube-'));
  const calls=[];
  const request = async (url,opts)=>{
    calls.push(url);
    assert.equal(opts.redirect,'error');
    assert.equal(opts.credentials,'omit');
    return url.includes('/feeds/') ? feed(xml) : html(playlist());
  };
  const result=await syncVideos({directory,request});
  assert.deepEqual(result.待选,[first]);
  assert.deepEqual(calls,[origin+'/playlist?list=UUoJBRA-r6XyZfBiz6sbdpDw&hl=en',origin+'/feeds/videos.xml?channel_id='+owner]);
  const file=join(directory,'review.json');
  const before=await readFile(file,'utf8');
  const row=JSON.parse(before).videos[0];
  assert.equal(row.date,'2025-10-12');
  assert.equal(row.path,null);
  assert.match(row.articleCandidate,/kraken-register$/);
  await assert.rejects(syncVideos({directory,request:async()=>new Response('',{status:429})}),/429/);
  assert.equal(await readFile(file,'utf8'),before);
});

test('拒绝错频道、错条数、重复、缺页、恶意网址和动态跳转，不覆盖已有结果', async () => {
  for(const body of ['<html>',playlist([first],3),playlist([first,first]),playlist(['../example.com']),
    playlist().replaceAll(owner,'UCxxxxxxxxxxxxxxxxxxxxxx')]) assert.throws(()=>parseUploads(body));
  await assert.rejects(readChannel(new Map(),async url=>url.includes('/feeds/')?
    feed(xml.replace('/watch?v=', '/other?v=')):html(playlist())),/不一致/);
});

test('不会把订阅源中的最近条目当全量，已知历史日期可复用，未知条目仅查 HTML',async()=>{
  const old='12345678901',other='12345678902',calls=[];
  const rows=await readChannel(new Map([[old,{date:'2025-10-10'}]]),async url=>{
    calls.push(url);
    if(url.includes('/feeds/'))return feed(xml);
    if(url.includes('/playlist?'))return html(playlist([first,old,other]));
    return html(`<meta itemprop="datePublished" content="2025-10-08T21:00:00Z">{"channelId":"${owner}","videoId":"${other}","isUnlisted":false}`);
  });
  assert.deepEqual(rows.map(r=>r.date),['2025-10-12','2025-10-10','2025-10-09']);
  assert.equal(calls.length,3);
  assert.equal(calls.at(-1),origin+'/watch?v='+other+'&hl=en');
  assert.equal(suggestArticle('汇丰银行开户'), 'huifeng-register');
  assert.equal(suggestArticle('众安开户与盈透转账'),'zhongan-register');
  assert.equal(suggestArticle('Plasma One 入金盈透和嘉信理财'),undefined);
});

test('检查播放器和外链的实际编号，归档页不得嵌入播放器',()=>{
  const main='<main><h1>视频内容</h1><h2>视频标题足够长且便于用户查找</h2>';
  const player=main+'<iframe src="'+origin+'/embed/'+first+'" title="视频标题"></iframe><a href="'+origin+'/watch?v='+first+'">视频标题</a></main>';
  const expected={youtubeId:first,video:'视频标题'};
  assert.equal(inspectBody(player,expected).issue,undefined);
  assert.ok(inspectBody(player.replace(first,'another-id'),expected).issue);
  assert.ok(inspectBody(player,{archivedVideo:'视频标题'}).issue);
  assert.equal(inspectBody(main+'<div data-archived-video>视频标题</div></main>',{archivedVideo:'视频标题'}).issue,undefined);
});

test('订阅服务故障时独立核验完整上传列表，不替换上一次完整记录', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'wise-youtube-fallback-'));
  const file = join(directory, 'review.json');
  const request = async url => url.includes('/feeds/') ? feed(xml) : html(playlist());
  await syncVideos({ directory, request });
  const before = await readFile(file, 'utf8');
  const known = videoData[0].youtubeId;
  const fallback = async url => {
    if (url.includes('/feeds/')) return new Response('', {status:503});
    if (url.includes('/playlist?')) return html(playlist([known, first]));
    assert.equal(url, origin + '/watch?v=' + first + '&hl=en');
    return html(`<meta itemprop="datePublished" content="2025-10-08T21:00:00Z">{"channelId":"${owner}","videoId":"${first}","isUnlisted":false}`);
  };
  const summary = await syncVideos({directory, request:fallback});
  assert.equal(summary.日期变化, null);
  assert.match(summary.提示, /503/);
  const partial = JSON.parse(await readFile(join(directory, 'review-uploads.json'), 'utf8'));
  assert.deepEqual(partial.videos.map(v => v.date), [videoData[0].date, '2025-10-09']);
  for (const status of [403, 429]) {
    await assert.rejects(syncVideos({directory, request:async url => url.includes('/feeds/')
      ? new Response('', {status}) : html(playlist())}), new RegExp(String(status)));
  }
  await assert.rejects(syncVideos({directory, request:async url => url.includes('/watch?')
    ? html('no channel') : fallback(url)}), /无法核对/);
  assert.equal(await readFile(file,'utf8'), before);
  const recovered = await syncVideos({directory, request});
  assert.deepEqual(recovered.日期变化, []);
  assert.equal(recovered.提示, undefined);
});
