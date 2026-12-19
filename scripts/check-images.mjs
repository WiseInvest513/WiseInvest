import fs from 'node:fs';
import { createRequire } from 'node:module';
import { audit } from './image-audit.mjs';
import { artworkFiles } from './daily-artwork.mjs';
import { articleImages } from './article-image-urls.mjs';

const { imageSize } = createRequire(import.meta.url)('next/dist/compiled/image-size');
const legacy = JSON.parse(fs.readFileSync(new URL('image-legacy.json', import.meta.url)));
const covers = 'public/images/articles/covers/';
const signature = 'public/images/brand/wise-invest-signature.png';
const rootIcons = new Set(['apple-touch-icon.png', 'favicon-32.png', 'favicon.ico', 'kraken-logo.jpg',
  'wise-invest-icon-silver.svg', 'wise-invest-icon.svg', '电报图片.png', '群聊.png', '草料图片.png']);

function limit(file) {
  if (file.startsWith(covers)) return 25;
  if (file.startsWith('public/images/perks/overview/') && file.endsWith('.svg')) return 64;
  if (file.startsWith('public/images/articles/category-icons/')) return 24;
  if (file.startsWith('public/images/articles/series/')) return 128;
  if (file.startsWith('public/images/articles/')) return 512;
  if (/^public\/(content\/articles|images\/vip)\//.test(file)) return 768;
  if (file.endsWith('-preview.webp') && file.startsWith('public/images/footer/')) return 24;
  if (file.startsWith('public/images/daily/')) return file.endsWith('-cover.webp') ? 25 : 140;
  if (/^public\/images\/(registration|capital-flow|market|brand|anthology|auth|wealth)\//.test(file)) return 64;
  if (/^public\/images\/(home|websites|profile|footer|perks)\//.test(file)) return 320;
  if (/^public\/images\/(wechat-qrcode.jpg|微信图片520.png)$/.test(file)) return 256;
  if (file.startsWith('public/') && rootIcons.has(file.slice(7))) return 256;
  if (/^app\/(?:icon\.svg|favicon\.png|witness\/marks\/[^/]+)$/.test(file)) return 64;
  if (file === 'app/witness/contact-code/enterprise.png') return 512;
  return 0;
}

const gate = audit({
  roots: ['public', 'app', 'components', 'lib'], maxMiB: 192, imageSize, limit, legacy,
  verify(file, meta, digest, fail) {
    if (file.startsWith(covers) && (meta.width !== 640 || meta.height !== 360 || meta.type !== 'webp'))
      fail(file + ' 文章封面须为 640×360 WebP');
    if (file.startsWith('public/images/articles/series/') && meta.type !== 'webp')
      fail(file + ' 系列封面请使用 WebP，原稿放 assets/source-images/article-series/');
    if (file === signature && digest !== '40a98eda41040c4520e2fd234167aec0bb9d5bdca59efc8c59661005420019e0')
      fail(file + ' 请恢复用户提供的品牌签名原件');
  },
});

gate.reference(signature.slice(6), '品牌签名');
gate.scanCode(['app', 'components', 'lib', 'public/wise-popup.js']);
// Both maps assemble local URLs from logo names rather than literal image paths.
const fundFlow = 'app/roadmap/fund-flow/network.ts';
const capitalMap = 'components/CapitalFlowMap.tsx';
if (fs.existsSync(fundFlow)) {
  for (const [, name] of fs.readFileSync(fundFlow, 'utf8').matchAll(/\blogo\(\s*["']([^"']+)["']\s*\)/g))
    gate.reference('/images/capital-flow/' + name + '.jpeg', fundFlow);
}
if (fs.existsSync(capitalMap)) {
  for (const [, file] of fs.readFileSync(capitalMap, 'utf8').matchAll(/\$\{iconBase\}\/([\w.-]+\.(?:jpeg|webp|png|svg))/g))
    gate.reference('/images/capital-flow/' + file, capitalMap);
}
for (const [url, article] of await articleImages('content/articles', gate.fail)) gate.reference(url, article);
for (const { name } of artworkFiles(JSON.parse(fs.readFileSync('lib/market-notes.json', 'utf8'))))
  gate.reference('/images/daily/' + name, 'lib/market-notes.json');
// These earlier public addresses are retained by tests/article-gallery.test.mjs.
const historical = new Set(['chatgpt-how-to-subscribe.webp', 'chatgpt-which-card.webp',
  'claude-how-to-subscribe.webp', 'series-chatgpt-subscribe-title-v2.webp', 'ucard-comparison-title-v2.webp']);
if (fs.existsSync(covers)) for (const name of fs.readdirSync(covers)) {
  if (!historical.has(name) && !gate.isReferenced(covers.slice(6) + name))
    gate.fail(covers + name + ' 封面未登记，请核对文章或系列映射，未使用的版本留在原稿目录');
}
const ignore = new Set(fs.readFileSync('.vercelignore', 'utf8').split(/\r?\n/).map(line => line.trim()));
for (const rule of ['/assets/source-images/', ...['jpg', 'jpeg', 'png', 'webp'].map(ext => '/content/articles/**/*.' + ext)]) {
  if (!ignore.has(rule)) gate.fail('.vercelignore 缺少 ' + rule);
}
gate.finish();
