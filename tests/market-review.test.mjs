import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import { marketReview } from '../scripts/lib/market-review.mjs';

test('缺少输入时逐项报告，错误的份额或报告期不被当成成功', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'wise-evidence-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  mkdirSync(join(dir,'hold/data'),{recursive:true});
  writeFileSync(join(dir,'hold/data/index.json'),JSON.stringify({funds:[{id:'sample',count:0}]}));
  writeFileSync(join(dir,'hold/data/sample.json'),'{}');
  const boardFile=join(dir,'board.json');
  writeFileSync(boardFile,JSON.stringify({etfs:{data:[]},funds:{data:[]}}));
  const checked=await marketReview({dist:dir,boardFile});
  assert.equal(checked.异常数,4);
  assert.match(checked.异常[0],/缺报误作数字/);
  assert.ok(checked.异常.some(label=>label.includes('IPO')));
});
