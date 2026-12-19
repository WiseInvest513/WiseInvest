// Extract searchable public text by page, without shipping PDF.js or original
// PDF files in the MCP route. Only documents registered in the site's library.
import { readFileSync, writeFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { loadTsModule } from "../tests/helpers/load-ts-module.mjs";
const {entries} = loadTsModule("lib/anthology/catalog.ts");
const files = {};
for (const {id,path} of entries.filter(e=>e.path.endsWith(".pdf"))) {
  const source = new URL("../lib/anthology/documents/"+path,import.meta.url);
  const doc = await getDocument({data:new Uint8Array(readFileSync(source)), useSystemFonts:false, verbosity:0}).promise;
  const pages=[];
  for (let i=1;i<=doc.numPages;i++) {
    const page=await doc.getPage(i);
    const text=(await page.getTextContent()).items.map(c=>c.str+(c.hasEOL?"\n":"")).join("").trim();
    pages.push(text);
    page.cleanup();
  }
  if (!pages.some(Boolean)) throw Error("Missing text for "+id);
  console.log(id,pages.length,"pages");
  files[id]=pages;
  await doc.destroy();
}
const file = new URL("../lib/mcp/pdf-text.json",import.meta.url);
const contents=JSON.stringify(files,null,2)+"\n";
if(process.argv.includes("--check")){
  if (contents!==readFileSync(file,"utf8")) throw Error("Regenerate the MCP PDF index");
} else writeFileSync(file,contents);
