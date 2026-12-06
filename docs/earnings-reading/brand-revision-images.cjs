const fs=require('fs'),path=require('path'),sharp=require('sharp');
const root='assets/source-images/earnings-reading',pub='public/images/articles/earnings-reading';
const generated={
 'hbm-manufacturing':'52d902d9-9cd0-45ef-be34-732e011e33b0',
 'broadcom-business-map':'13818311-3274-4eda-a0be-4e8ffe39f38a',
 'nvidia-system-map':'3273c71c-e858-4c85-80e5-83b0c9bede93'
};
(async()=>{
 const items=JSON.parse(fs.readFileSync(path.join(root,'data/chart-manifest.json'),'utf8'));
 for(const [id,key] of Object.entries(generated)){
  const original=path.join(root,id+'-generated.png');
  fs.copyFileSync('/Users/balala/.codex/generated_images/01a210a8-e29d-7753-a899-75bc3e42b0ce/exec-'+key+'.png',original);
  items.push({id,kind:'body',original,engine:'built-in image_gen',promptRecord:'docs/earnings-reading/revision-image-prompts.json',classification:'concept-illustration'});
 }
 for(const item of items){
  const m=await sharp(item.original).metadata(),w=Math.round(m.width*.16);
  const sig=await sharp('public/images/brand/wise-invest-signature.png').resize({width:w}).png().toBuffer();
  const sm=await sharp(sig).metadata(),h=sm.height,r=Math.round(h*.2);
  const mask=Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="white"/></svg>`);
  const rounded=await sharp(sig).composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  item.branded=path.join(root,item.id+'.png');
  await sharp(item.original).composite([{input:rounded,top:Math.round(m.height*.035),left:m.width-w-Math.round(m.width*.035)}]).png().toFile(item.branded);
  item.web=path.join(pub,item.id+'.webp');await sharp(item.branded).resize({width:1440}).webp({quality:item.engine==='Matplotlib'?88:76}).toFile(item.web);
  item.bytes=fs.statSync(item.web).size;item.signature='Intact original signature, top-right 16% width; rounded copy only; original unchanged';
 }
 const old=JSON.parse(fs.readFileSync('docs/earnings-reading/images.json'));
 fs.writeFileSync('docs/earnings-reading/images.json',JSON.stringify([...old.filter(x=>!items.some(y=>y.id===x.id)),...items],null,2)+'\n');
 for(let start=0;start<items.length;start+=6){
  const batch=items.slice(start,start+6),tiles=[];
  for(let i=0;i<batch.length;i++)tiles.push({input:await sharp(batch[i].web).resize({width:640,height:360,fit:'contain'}).png().toBuffer(),left:i%2*640,top:Math.floor(i/2)*360});
  await sharp({create:{width:1280,height:Math.ceil(batch.length/2)*360,channels:3,background:'#ffffff'}}).composite(tiles).png().toFile('/private/tmp/earnings-revision-contact-'+(start/6+1)+'.png');
 }
 console.log(items.map(x=>x.id+': '+Math.round(x.bytes/1024)+' KB').join('\n'));
})();
