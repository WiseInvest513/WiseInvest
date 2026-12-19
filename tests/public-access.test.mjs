import 'next/dist/server/node-environment-baseline.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import nextServer from 'next/server.js';
import { createTsLoader, loadTsModule } from './helpers/load-ts-module.mjs';
import { robotsPolicy, checkRobots, responseIssue, accessReview } from '../scripts/lib/public-access.mjs';

const origin = 'https://www.wise-invest.org';
const xml = '<urlset><url><loc>'+origin+'/questions</loc></url></urlset>';
const robots = 'User-agent: *\nDisallow: /admin$\nDisallow: /admin/\nDisallow: /api/\nDisallow: /login\nDisallow: /account$\nDisallow: /account/\nSitemap: '+origin+'/sitemap.xml';

test('按独立爬虫组、合并规则、最长路径、通配符与结束符核对公开和私有边界', () => {
  assert.deepEqual(checkRobots('main',robots,xml).issues,[]);
  const text = robots+'\nUser-agent: Claude-User\nDisallow: /*tions$\nUser-agent: Claude-User\nAllow: /questions/sub';
  assert.ok(checkRobots('main',text,xml).issues.some(s=>s.includes('Claude-User 拦截')));
  const allows = robotsPolicy(text).forAgent('claude-user');
  assert.ok(allows('/questions/sub'));
  assert.equal(allows('/questions'),false);
  assert.ok(robotsPolicy(text).forAgent('OAI-SearchBot')('/questions'));
  assert.ok(checkRobots('main',robots.replace('/api/','/api2/'),xml).issues.length);
  for (const path of ['/account','/admin']) {
    assert.ok(checkRobots('main',robots.replace('Disallow: '+path+'$',''),xml).issues.some(s=>s.endsWith(' '+path)));
  }
});

test('拒绝伪成功、验证页、重定向以及缺少重试时间的限流', async () => {
  const ok = new Response('',{headers:{'content-type':'text/html'}});
  assert.match(responseIssue(ok,404),/200/);
  assert.match(responseIssue(ok,200,'<title>Vercel Security Checkpoint</title>'),/验证/);
  assert.match(responseIssue(new Response(null,{status:429}),200),/Retry-After/);
  const paths=[];
  const report=await accessReview('main',{base:origin,request:async(url,opts)=>{
    assert.equal(opts.redirect,'manual');
    assert.equal(opts.credentials,'omit');
    paths.push(url);
    if (url.endsWith('.txt')) return new Response(robots);
    if (url.endsWith('.xml')) return new Response(xml);
    return new Response(null,{status:429,headers:{'retry-after':'60'}});
  }});
  assert.equal(report.异常数,1);
  assert.equal(paths.length,3);
});

test('视频、公开与登录路线、管理入口使用各自真实状态',()=>{
  const { middleware }=loadTsModule('middleware.ts');
  const read=path=>middleware(new nextServer.NextRequest(origin+path));
  const {videoData,genVideoUid}=loadTsModule('lib/public-videos.ts');
  for(const base of ['/videos/','/practice/video-content/']){
    for(const v of videoData)assert.equal(read(base+genVideoUid(v.id)).status,200);
    assert.equal(read(base+'unknown').status,404);
  }
  for(const path of ['/account','/admin','/roadmap/us-stocks-basics']){
    assert.equal(read(path).status,307);
    assert.equal(new URL(read(path).headers.get('location')).pathname,'/login');
  }
  assert.equal(read('/roadmap/fund-flow').status,200);
  assert.equal(read('/roadmap/unknown').status,404);
});

test('本机模拟限流，不发送短链、验证码或真实写入请求',async()=>{
  const limit=()=>({limit:async()=>({success:false,reset:Date.now()+45000})});
  const load=createTsLoader({
    '@/lib/ratelimit':{getRedirectLimit:limit,getCreateShortLimit:limit,getClientIp:()=>'',getAdminMutationLimit:limit,getVipBindingSubmitLimit:limit,isRedisRatelimitConfigured:()=>true},
    '@/lib/short-url':{isRedisConfigured:()=>true},
    '@/lib/email/otp':{requestEmailOtp:async()=>{throw Error('Too many OTP requests')}},
  });
  const req=new nextServer.NextRequest(origin+'/s/sample',{method:'POST',body:'{}'});
  const vip=load('lib/vip/api-guards.ts');
  for (const [response, wait] of [
    [await load('app/s/[id]/route.ts').GET(req,{params:{id:'sample'}}),1],
    [await load('app/api/short/create/route.ts').POST(req),1],
    [await load('app/api/auth/email-otp/request/route.ts').POST(req),600],
    [await vip.checkVipBindingSubmitLimit(req,'test'),45],
    [await vip.checkAdminMutationLimit(req,'test'),45],
  ]) {
    assert.equal(response.status,429);
    assert.equal(response.headers.get('retry-after'),String(wait));
  }
});
