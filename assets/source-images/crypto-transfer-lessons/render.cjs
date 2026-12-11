const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require(path.resolve('node_modules/sharp'));
const sourceDir = __dirname;
const dest = 'public/images/articles/crypto-transfer-lessons';
const W=1000,H=680,navy='#193854',ink='#17283b',muted='#465e6d',gold='#a26d25',teal='#196c68',paper='#fbfaf5';
const font='Hiragino Sans GB, PingFang SC, sans-serif';
const enc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const t=(x,y,v,size=36,color=ink,weight=500,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+anchor+'">'+enc(v)+'</text>';
const rect=(x,y,w,h,fill,rx=0,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
const line=(x1,y1,x2,y2,color,w=4,dash='')=>'<path d="M'+x1+','+y1+' L'+x2+','+y2+'" stroke="'+color+'" fill="none" stroke-linecap="round" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
const circ=(x,y,r,fill,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="3"/>';
const split=(x,y,amount,unit)=>t(x,y,amount,70,navy,700)+t(x,y+48,unit,34,muted);
function panel(title,kind,content,footer){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="680">'+rect(0,0,W,H,paper)+rect(0,0,14,H,navy)+t(58,70,kind,32,gold,650)+t(56,159,title,52,navy,700)+line(58,190,942,190,'#d6d5c7',2)+content+line(58,585,942,585,'#d6d5c7',2)+t(58,640,footer,34,muted)+'</svg>';
}
async function run(){
 await fs.mkdir(dest,{recursive:true});
 const sig=await sharp('public/images/brand/wise-invest-signature.png').resize({width:160}).png().toBuffer();
 const {width:sw,height:sh}=await sharp(sig).metadata();
 const clip=Buffer.from('<svg width="'+sw+'" height="'+sh+'"><rect width="'+sw+'" height="'+sh+'" rx="'+sh*0.2+'" fill="white"/></svg>');
 const rounded=await sharp(sig).composite([{input:clip,blend:'dest-in'}]).png().toBuffer();
 async function output(id,svg,extra=[]){await sharp(Buffer.from(svg)).composite([...extra,{input:rounded,left:W-sw-37,top:26}]).webp({quality:86}).toFile(path.join(dest,id+'.webp'))}
 async function scene(id,src,title,foot){
   const art=await sharp(path.join(sourceDir,src+'.png')).resize(640,354,{fit:'cover',position:'centre'}).png().toBuffer();
   const svg=panel(title,'教学示意',rect(58,208,884,358,'#f4ebe1',22),foot);
   await output(id,svg,[{input:art,top:210,left:180}]);
 }
 await scene('wallet-token-and-gas','fee-pockets','同一钱包，分两种资产记账', '普通以太坊钱包发 USDT，用 ETH 支付 Gas。');
 await scene('deposit-tag','tag-role','交易所怎样认出你的充值？','共用地址接收，必填的 Memo 帮平台分到个人账户。');
 await scene('paired-transfer-records','matched-receipts','怎样认出是同一笔转账？','用同一 TxID 配对，再对网络、收款地址和净额。');
 await output('wallet-gas-arithmetic',panel('这笔 USDT 转账花了多少 ETH？','教学算例',
  t(62,262,'实际消耗',33,muted)+t(482,262,'每单位实际价格',33,muted)+split(62,350,'46,000','Gas')+t(377,345,'×',61,gold)+split(482,350,'6','Gwei / Gas')+
  rect(58,437,884,112,navy,16)+t(86,510,'276,000 Gwei',45,'#fff',650)+t(453,511,'=',48,'#dfc798')+t(536,511,'0.000276 ETH',46,'#fff',650),'收款地址的代币转入量仍按 USDT 单独核对。'));
 await output('receiver-net-target',panel('收款要足额，应从哪一端倒算？','教学算例',
  t(62,261,'希望对方净收',34,muted)+t(62,367,'100',89,navy,700)+t(266,365,'USDT',38,muted,600)+line(382,329,911,329,'#c6ac75',4)+circ(913,329,7,gold)+
  rect(480,242,369,59,paper)+t(492,284,'加回同币种扣费',37,gold,600)+t(479,394,'+ 0.098 USDT',43,gold,650)+rect(58,437,884,111,'#dcece6',16)+t(83,509,'发送账户总扣款',38,teal)+t(439,509,'100.098 USDT',54,navy,700),'仅适用于从输入金额中扣费；以当次预览为准。'));
 await output('common-network',panel('先找两端共同支持的网络','教学示意 · 假设选项',
  '<ellipse cx="377" cy="392" rx="309" ry="142" fill="#ddd6c7" fill-opacity="0.46" stroke="#a58e65" stroke-width="3"/><ellipse cx="623" cy="392" rx="309" ry="142" fill="#9ac6be" fill-opacity="0.46" stroke="#6faba3" stroke-width="3"/>'+
  t(210,260,'发送端',37,navy,650,'middle')+t(799,260,'接收端',37,navy,650,'middle')+
  t(203,404,'Ethereum',37,muted,650,'middle')+t(793,404,'Tron',39,muted,650,'middle')+
  t(500,369,'共同可选',33,teal,600,'middle')+t(500,427,'Arbitrum One',40,navy,700,'middle'),'再核同一代币版本和收款地址，随后比较费用。'));
 await output('minimum-net-amount',panel('净到账能越过最低额吗？','教学算例 · 单位 USDT',
  t(60,260,'输入总额 10，扣费 1',38,ink,600)+rect(60,286,648,47,'#a89168',8)+t(731,326,'净收 9',36,gold,650)+
  t(60,409,'输入总额 11，扣费 1',38,ink,600)+rect(60,436,720,47,teal,8)+t(795,476,'净收 10',36,teal,650)+
  line(780,333,780,430,navy,3,'8 10')+t(60,549,'假设接收方最低充值额为 10',36,navy,600),'实际小额测试还须满足发送端最低提币额。'));
 await output('from-preview-to-deposit',panel('提币预览之后，还缺哪些证据？','历史实拍与后续核对',
  line(95,261,95,517,'#b8aea0',5,'8 11')+
  circ(95,256,20,gold)+t(146,270,'欧易预览',39,ink,650)+t(463,270,'预计 99.902 USDT',39,gold,650)+
  circ(95,377,20,paper,navy)+t(146,390,'发送记录',39,ink,650)+t(463,390,'提交后核对 TxID',38,navy)+
  circ(95,499,20,paper,navy)+t(146,512,'接收记录',39,ink,650)+t(463,512,'在 Bitget 查入账状态',36,navy),'本组旧图只拍到预览；后两步需查本人记录。'));
 await output('spot-and-funding',panel('充值完成后，可用金额在哪？','教学示意 · 假设净收 100 USDT',
  t(58,274,'选择的入账账户',35,muted)+t(58,359,'资金账户',56,navy,700)+t(58,418,'+100 USDT',40,teal,650)+
  line(365,348,618,348,'#8e7146',4,'10 10')+t(391,315,'本人划转',31,gold,650)+t(621,360,'›',56,gold,700)+
  t(678,274,'准备下单',35,muted)+t(678,359,'现货账户',53,navy,700)+
  rect(58,476,878,72,'#eaece2',12)+t(84,525,'若充值本来就记入现货，直接核对现货可用。',34,ink),'资金栏已有记录时，先查入账账户及冻结明细。'));
}
run().catch(e=>{console.error(e);process.exitCode=1})
