import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// One approved vector master. Compatibility paths are exports, not new designs.
const root = fileURLToPath(new URL('..', import.meta.url));
const brand = JSON.parse(await fs.readFile(path.join(root, 'assets/brand/wise-orbit-c.json'), 'utf8'));
const args = process.argv.slice(2);
const etfIndex = args.indexOf('--etf-dir');
const etfRoot = etfIndex >= 0 ? path.resolve(args[etfIndex + 1]) : null;
const check = args.includes('--check');
const { cx, cy, r } = brand.dot;
function svg(fill, background) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${brand.viewBox}" role="img"><title>Wise Orbit C</title>${background ? `<rect width="512" height="512" rx="${brand.radius}" fill="${background}"/>` : ''}<path d="${brand.path}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/></svg>\n`;
}
const icon = Buffer.from(svg('#FFFFFF', brand.blue));
const png = (size) => sharp(icon).resize(size, size).png().toBuffer();
const [png16, png32, png48, apple, png512] = await Promise.all([png(16), png(32), png(48), png(180), png(512)]);
const sizes = [16, 32, 48];
const images = [png16, png32, png48];
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const at = 6 + i * 16;
  header[at] = header[at + 1] = sizes[i];
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(image.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
const ico = Buffer.concat([header, ...images]);
const targets = new Map();
function add(base, files, content) {
  for (const file of files) targets.set(path.join(base, file), content);
}
add(root, ['public/wise-invest-icon.svg', 'public/wise-invest-icon-silver.svg', 'public/images/footer/wiseticks-icon.svg', 'app/icon.svg'], icon);
add(root, ['public/images/brand/wise-orbit-mark.svg'], svg(brand.blue));
add(root, ['public/images/brand/wise-orbit-mark-mono.svg'], svg(brand.navy));
add(root, ['public/images/brand/wise-orbit-mark-inverse.svg'], svg('#FFFFFF'));
add(root, ['public/favicon.ico'], ico);
add(root, ['public/favicon-32.png', 'app/favicon.png'], png32);
add(root, ['public/apple-touch-icon.png'], apple);
add(root, ['public/images/brand/wise-orbit-icon-512.png'], png512);
if (etfRoot) {
  await fs.access(path.join(etfRoot, 'src/platform/PlatformLayout.jsx'));
  add(etfRoot, ['public/wiseticks/brand/wiseticks-icon.svg', 'public/favicon.svg', 'public/learn/etf/wise-etf-mark.svg', 'public/wiseticks/brands/wise-invest.svg'], icon);
  add(etfRoot, ['public/wiseticks/brand/wiseticks-mark.svg'], svg(brand.blue));
  add(etfRoot, ['public/wiseticks/brand/wiseticks-mark-mono.svg'], svg(brand.navy));
  add(etfRoot, ['public/wiseticks/brand/wiseticks-mark-inverse.svg'], svg('#FFFFFF'));
  add(etfRoot, ['public/wiseticks/brand/favicon-32.png'], png32);
  add(etfRoot, ['public/wiseticks/brand/apple-touch-icon.png'], apple);
  add(etfRoot, ['public/favicon.ico'], ico);
}
let failures = 0;
for (const [file, content] of targets) {
  const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (check) {
    const actual = await fs.readFile(file).catch(() => null);
    if (!actual?.equals(bytes)) { console.error(`Brand export differs: ${file}`); failures++; }
  } else {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
  }
}
if (failures) process.exitCode = 1;
else console.log(`Wise Orbit C: ${targets.size} exports ${check ? 'verified' : 'updated'}${etfRoot ? ' across both sites' : ''}.`);
