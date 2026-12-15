import { readFile, mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const imageDir = new URL("../public/images/", import.meta.url);
const xml = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const svg = (w, h, body) => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+body+'</svg>');
const text = (x,y,size,content,color="#182d4c",weight=600,anchor="start") =>
  '<text font-family="Arial, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="'+size+'" font-weight="'+weight+'" x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'">'+xml(content)+'</text>';
const number = value => (value > 0 ? "+" : "") + String(value).replace("-", "−");

export function artworkFiles(notes) {
  const slugs = new Map();
  return notes.flatMap(note => {
    const key = note.date + "/" + note.event;
    if (note.slug) slugs.set(key, note.slug);
    if (!note.visual) return [];
    const stem = slugs.get(key) + "-" + note.stage;
    return ["cover","chart"].map(kind => ({ note, kind, name: stem + "-" + kind + ".webp" }));
  });
}

// Draw the actual data at publication time. The site only serves the two lightweight files.
export async function draw(note, kind) {
  const v = note.visual;
  const isCover = kind === "cover";
  const width = isCover ? 640 : 1200, height = isCover ? 360 : 246 + v.rows.length * 96;
  const logo = sharp(new URL("brand/wise-invest-signature.png", imageDir).pathname);
  const meta = await logo.metadata();
  const w = Math.round(width * .16), h = Math.round(meta.height * w / meta.width);
  const signature = await logo.resize(w).ensureAlpha().composite([{
    input: svg(w,h,'<rect width="100%" height="100%" rx="'+h*.2+'"/>'), blend: "dest-in",
  }]).png().toBuffer();
  const layers = [{ input: signature, left: width - w - Math.round(width*.037), top: Math.round(width*.035) }];
  const macro = note.tags.includes("宏观数据");
  const ink = macro ? "#3556b1" : "#106962";
  let body;
  if (isCover) {
    const icon = note.tags.includes("零售销售") ? "domestic" : macro ? "index" : note.tags.includes("美股财报") ? "industry" : "bank";
    const art = await sharp(await readFile(new URL("articles/category-icons/"+icon+"-ivory.webp", imageDir))).resize(234,234).png().toBuffer();
    layers.push({ input: art, left: 383, top: 78 });
    const first = v.rows[0];
    const unit = v.unit;
    const metric = number(first.value);
    const size = Math.min(68, Math.floor((335 - unit.length*23) / (metric.length*.61)));
    body = '<defs><linearGradient id="wash" x1="0" x2="1" y1="0" y2=".6"><stop stop-color="#fffefa"/><stop offset="1" stop-color="'+(macro ? "#dae6ff" : "#d4eeeb")+'"/></linearGradient></defs>'+
      '<rect width="100%" height="100%" fill="url(#wash)"/>'+
      '<g fill="none" stroke="white" opacity=".74"><circle cx="551" cy="226" r="182" stroke-width="28"/><circle cx="551" cy="226" r="209" stroke-width="2"/></g>'+
      '<rect x="35" y="36" width="6" height="23" rx="3" fill="'+ink+'"/>'+
      text(55,56,22,v.period,ink,650)+
      text(32,135,Math.min(54,345 / v.title.length),v.title,"#142841",800)+
      text(35,213,28,first.label,"#465674")+
      text(30,298,size,metric+(unit==="%" ? "%" : ""),ink,750)+
      (unit==="%" ? "" : text(43 + size*(metric.length*.56 - (metric.includes(".") ? .26 : 0)),296,24,unit,ink));
  } else {
    const min = Math.min(0,...v.rows.map(r=>r.value)), max = Math.max(0,...v.rows.map(r=>r.value));
    const scale = 557 / (max - min || 1), zero = 341 - min*scale;
    body = '<rect width="100%" height="100%" fill="#fbfcff"/>'+
      text(49,78,43,v.heading,"#172b48",750)+text(50,136,29,v.period+"   /   "+v.unit,"#526886",500);
    v.rows.forEach(({label,value},i) => {
      const y = 200 + 96*i;
      const end = zero + value*scale;
      const color = value < 0 ? "#ba612c" : ink;
      body += text(50,y+12,34,label)+
        '<path d="M341 '+y+'H898" stroke="#e7ecf4" stroke-width="3"/>'+
        '<rect x="'+Math.min(zero,end)+'" y="'+(y-18)+'" width="'+Math.abs(value)*scale+'" height="36" rx="6" fill="'+color+'"/>'+
        text(1144,y+13,39,number(value)+(v.unit === "%" ? "%" : ""),color,750,"end");
    });
    body += '<path d="M'+zero+' 161V'+(height-108)+'" stroke="#8a9bb2" stroke-width="3"/>'+
      text(zero,height-75,25,"0","#526886",500,"middle")+
      text(50,height-31,24,"来源  "+note.sources[v.source].name,"#526886",500);
  }
  return sharp(svg(width,height,body)).composite(layers).webp({quality:isCover ? 78 : 89, effort:5}).toBuffer();
}

export async function ensureArtwork(notes, write = false, dir = new URL("daily/", imageDir)) {
  if (write) await mkdir(dir, { recursive: true });
  const files = artworkFiles(notes);
  for (const {note,kind,name} of files) {
    const url = new URL(name, dir);
    let bytes;
    try { bytes = await readFile(url); }
    catch (err) {
      if (!write || err.code !== "ENOENT") throw err;
      bytes = await draw(note,kind);
      await writeFile(url, bytes, {flag:"wx"});
    }
    const info = await sharp(bytes).metadata();
    if (info.format !== "webp" || info.width !== (kind === "cover" ? 640 : 1200)
      || info.height !== (kind === "cover" ? 360 : 246 + 96*note.visual.rows.length)
      || bytes.length > (kind === "cover" ? 25 : 140)*1024) throw Error("Daily 图片尺寸或体积异常 " + name);
  }
  return files.length;
}
