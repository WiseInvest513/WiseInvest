// Build-time only. Walk the actual checkout/output, including untracked files, without Git.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const image = /\.(?:png|jpe?g|gif|webp|avif|svg|ico)$/i;
const source = /\.(?:psd|psb|ai|fig|sketch|xcf|tiff?|bmp|heic|raw|dng|jfif|eps|svgz|apng)$/i;
const archive = /(?:^|\/)(?:source-images|web-originals|prototypes?|originals?|drafts?|retired|concepts|raw|screenshots?|ipo-social)(?:\/|$)/i;
const kib = bytes => (bytes / 1024).toFixed(1) + ' KiB';

export function* files(dir) {
  if (!fs.existsSync(dir)) return;
  if (fs.lstatSync(dir).isFile()) { yield dir; return; }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = dir + '/' + entry.name;
    if (entry.isDirectory()) yield* files(file);
    else if (entry.isFile() || entry.isSymbolicLink()) yield file;
  }
}

export function audit({ roots, maxMiB, limit, imageSize, legacy, verify, output = false }) {
  const errors = new Set(), seen = new Map(), references = new Set(), published = new Set();
  const fail = message => errors.add(message);
  let bytes = 0, count = 0;
  for (const root of roots) {
    for (const file of files(root)) {
      if (source.test(file)) fail(file + ' 制图文件请移至 assets/source-images/');
      if (!image.test(file)) continue;
      if (archive.test(file)) fail(file + ' 原稿、原型和预生成分享图不能进入发布目录');
      const stat = fs.lstatSync(file);
      const cap = limit(file);
      if (!cap) fail(file + ' 目录不符合规范，请移至对应业务目录');
      if (!stat.isFile() || !stat.size) {
        fail(file + ' 需要非空的普通图片文件');
        continue;
      }
      bytes += stat.size;
      count++;
      if (stat.size > cap * 1024 && cap) {
        fail(file + ' ' + kib(stat.size) + ' 超过 ' + cap + ' KiB，请等比缩小或转 WebP');
        continue;
      }
      if (!cap) continue;
      const data = fs.readFileSync(file);
      const sha = createHash('sha256').update(data).digest('hex');
      // Never let a filename exception cover replacement artwork.
      const ext = path.extname(file).slice(1).toLowerCase().replace('jpeg', 'jpg');
      let meta;
      try {
        if (/^\s*<(?:!doctype html|html)\b/i.test(data.toString('utf8', 0, 100))) throw Error();
        meta = imageSize(data, file);
        if (!meta.width || !meta.height) throw Error();
      } catch {
        fail(file + ' 无法识别图片或尺寸，请检查损坏的文件、错误页和占位文件');
        continue;
      }
      if (meta.type !== ext && legacy.formats[file] !== sha)
        fail(file + ' 内容为 ' + meta.type + '，请修正扩展名并同步引用');
      if (file.startsWith('public/')) published.add(file.slice(6));
      if (!output) {
        if (!seen.has(sha)) seen.set(sha, []);
        seen.get(sha).push(file);
      }
      verify?.(file, meta, sha, fail);
    }
  }
  if (!count) fail('未找到待发布的图片，请检查构建目录 ' + roots.join(', '));
  const size = (bytes / 1048576).toFixed(2) + ' MiB';
  if (bytes > maxMiB * 1048576) fail('图片合计 ' + size + ' 超过 ' + maxMiB + ' MiB，请排查批量生成和重复文件');

  function reference(url, from) {
    let src;
    try { src = decodeURIComponent(url.split(/[?#]/)[0]); }
    catch { fail(from + ' 图片地址编码错误 ' + url); return; }
    const name = path.posix.normalize(src);
    references.add(name);
    if (!published.has(name)) fail(from + ' 缺少图片 ' + name);
  }

  function scanCode(dirs) {
    for (const dir of dirs) for (const file of files(dir)) {
      if (file === 'lib/article-image-metadata.json' || file === 'stocks-preview/assets/sources.json') continue;
      if (!/\.(?:[cm]?[jt]sx?|css|json|html)$/.test(file) || /(?:\.test\.|\/__tests__\/)/.test(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      // Only complete root-relative literals. Dynamic paths are checked by the site's registries.
      const urls = file.endsWith('.css')
        ? /url\(\s*['"]?(\/(?!\/)[^'"()\r\n]+?)['"]?\s*\)/gi
        : /(["'`])(\/(?!\/)[^"'\r\n`]+?)\1/g;
      for (const match of text.matchAll(urls)) {
        const src = match[2] || match[1];
        if (image.test(src.split(/[?#]/)[0]) && !src.includes('${') && !src.includes('\\')) reference(src, file);
      }
    }
  }

  function finish() {
    const duplicates = [...seen.values()].filter(group => group.length > 1);
    for (const group of duplicates) {
      if (!legacy.aliases.some(paths => group.every(file => paths.includes(file))))
        fail('新图片内容重复，请复用已有地址 ' + group.join(' | '));
    }
    const unknown = [...published].filter(url => !references.has(url));
    console.log('图片检查 ' + roots.join(', ') + ' · ' + count + ' 张 · ' + size + ' / ' + maxMiB + ' MiB');
    if (!output) {
      console.log('重复内容 ' + duplicates.length + ' 组，未匹配静态引用 ' + unknown.length + ' 张（含动态地址和历史兼容，--report 查看）');
      if (process.argv.includes('--report')) {
        for (const group of duplicates) console.log('复用核对', group.join(' | '));
        for (const url of unknown) console.log('用途核对', 'public' + url);
      }
    }
    if (errors.size) {
      console.error([...errors].slice(0, 30).join('\n'));
      console.error('发现 ' + errors.size + ' 项图片问题。修正后执行 ' + (output ? 'npm run build' : 'npm run images:check'));
      process.exitCode = 1;
    }
  }
  return { fail, reference, scanCode, finish, isReferenced: url => references.has(url) };
}
