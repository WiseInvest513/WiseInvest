import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const root=fileURLToPath(new URL('../../',import.meta.url));
const nativeRequire=createRequire(import.meta.url);
export function createTsLoader(mocks={}) {
 const modules=new Map();
 function load(relative) {
  const file=path.resolve(root,relative);
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',code)(name=>{
   if(Object.hasOwn(mocks,name))return mocks[name];
   if(name.startsWith('@/')||name.startsWith('.')){
    const base=name.startsWith('@/')?path.join(root,name.slice(2)):path.resolve(path.dirname(file),name);
    const target=['','.ts','.tsx','.json'].map(ext=>base+ext).find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
    if(!target)throw Error('Missing '+name+' from '+file);return load(target);
   }
   return nativeRequire(name);
  },module,module.exports);return module.exports;
 }
 return load;
}
export const loadTsModule=createTsLoader();
