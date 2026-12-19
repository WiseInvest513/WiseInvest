import { z } from "zod";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { authors, documentHref, entries, formats, normalize, readings, type Entry } from "@/lib/anthology/catalog";
import { getDocumentsDirectory } from "@/lib/anthology/word-loader";
import { defineTool, ToolError, WISE } from "./core";
import pdf from "./pdf-text.json";

type Edition = { year?: number; text: string };
const documents = new Map<string, Promise<Edition[]>>();
async function load(item: Entry): Promise<Edition[]> {
  const file = path.join(getDocumentsDirectory(), item.path);
  if (item.path.endsWith(".pdf")) {
    const pages = (pdf as Record<string, string[]>)[item.id];
    if (!pages) throw new Error("PDF index unavailable");
    return [{ text: pages.map((p,i) => "〔PDF 第 " + (i+1) + " 页〕\n" + p).join("\n\n") }];
  }
  if (item.years) {
    const {extractRawText} = await import("mammoth");
    const {value} = await extractRawText({path:file});
    const parts = new Map<number,string>();
    for (const part of value.split(/(?=^\d{4}年巴菲特致股东的信)/m)) {
      const year = Number(part.slice(0,4));
      if (!item.years.includes(year)) continue;
      parts.set(year, ((parts.get(year) ?? "") + "\n" + part).trim());
    }
    return [...parts].map(([year,text]) => ({year,text}));
  }
  const text = (await readFile(file,"utf8")).replace(/!\[([^\]]*)\]\([^)]+\)/g,"$1")
    .replace(/<[^>]*>/g,"").trim();
  return [{text}];
}

function editions(item: Entry) {
  const pending = documents.get(item.id) ?? load(item).catch(error => {
    documents.delete(item.id);
    throw error;
  });
  documents.set(item.id,pending);
  return pending;
}

function termIndex(text: string, term: string) {
  if (!/^达美(?:航空(?:公司)?)?$/.test(term)) return text.indexOf(term);
  const full = text.indexOf("达美航空");
  if (full >= 0) return full;
  // Some interviews abbreviate the airline to 达美. Exclude unrelated phrases like 到达美洲.
  for (const { index } of text.matchAll(/达美(?!洲|国)/g)) {
    if (/航司|航空|航班|航线/.test(text.slice(Math.max(0, index - 90), index + 90))) return index;
  }
  return -1;
}

// Keep the passage as written, including speaker labels, spacing and case.
// A compiled speech may include later editorial material under an older title.
function locate(edition: Edition, term: string, title: string) {
  const normalized=normalize(edition.text);
  const at=termIndex(normalized,term);
  if (at<0) return [];
  const year = edition.year ?? Number(title.match(/(?:19|20)\d{2}/)?.[0]);
  let before=0, start=0;
  for (const c of edition.text) {
    if (before>=at) break;
    before+=normalize(c).length;
    start+=c.length;
  }
  const excerpt=edition.text.slice(Math.max(0,start-90),start+term.length+130).trim();
  const context=edition.text.slice(Math.max(0,start-450),start+450);
  const laterYears=year ? [...new Set(Array.from(context.matchAll(/((?:19|20)\d{2})\s*年/g),m=>Number(m[1])).filter(y=>y>year))] : [];
  const caution=laterYears.length ? "附近段落提及 "+laterYears.join("、")+" 年，晚于标题年份。可能含后加资料，请核对发言人和原始日期。" : undefined;
  return [{year:edition.year,excerpt,caution}];
}

const caution = "文集观点按当时语境阅读。机构季度持仓与个人历史表述分开核对，无法据此推断具体交易动机。";
const yearField = z.number().int().min(1900).max(2100).optional();
export const library = defineTool("search_wealth_library", "大师智慧库",
  "按作者、年份或关键词搜股东信、演讲、访谈与 PDF 文字。用 results[].read 读取正文，按 nextPage 续读。当前机构持仓用 get_holdings 或 compare_holdings。",
  {
    query:z.string().trim().min(1).max(80).optional(), author:z.enum(["buffett","munger","duan","lilu"]).optional(),
    kind:z.enum(formats).optional(), year:yearField, limit:z.number().int().min(1).max(20).default(6),
    documentId:z.string().max(160).optional(), page:z.number().int().positive().max(10000).optional(),
  }, {author:"buffett",kind:"股东信",year:2022}, async ({query,author,kind,year,limit,documentId,page}) => {
    if (documentId !== undefined) {
      const item = entries.find(e=>e.id===documentId);
      if (!item || query || kind || author || (year && !item.years?.includes(year))) throw new ToolError("请用文集检索结果中的 read 参数阅读。");
      const selected = year ?? item.years?.at(-1);
      const edition = (await editions(item)).find(e=>e.year===selected);
      if (!edition?.text) throw new ToolError("该期文集正文暂缺，请核对目录链接。");
      const number = page ?? 1;
      const chunks = edition.text.match(/[\s\S]{1,5000}/gu) ?? [];
      if (number > chunks.length) throw new ToolError("文集页码不存在。");
      const title = (selected ? selected + " 年 · " : "") + item.title;
      const url = WISE + documentHref(item,selected);
      const nextPage = number < chunks.length ? {documentId,year:selected,page:number+1} : undefined;
      return {summary:title+"，第 "+number+" / "+chunks.length+" 页。",
        data:{documentId,year:selected,title,url,author:item.author,text:chunks[number-1],page:number,pageCount:chunks.length,nextPage},
        sources:[{title,url}], warnings:[caution]};
    }
    if (page) throw new ToolError("请按文集返回的 nextPage 翻页。");
    const key = query?.normalize("NFKC").toLowerCase() ?? "";
    const named = authors.find(a=>[a.id,a.name,a.english,"芒格"].some(v=>(v!=="芒格" || a.id==="munger") && normalize(key).includes(normalize(v))));
    const date = year ?? (Number(key.match(/(?:19|20)\d{2}/)?.[0]) || undefined);
    const phrase = normalize(key).replace(/(?:19|20)\d{2}年?/,"").replace(/致股东的信|股东信|股东大会|访谈|演讲/g,"");
    const term = named ? phrase.replace(normalize(named.english),"").replace(normalize(named.name),"").replace(named.id,"").replace("芒格","") : phrase;
    const type = kind ?? formats.find(f=>key.includes(f));
    const selected = entries.filter(e=>(!author || e.person===author) && (!named || named.id===e.person) && (!type || e.kind===type)
      && (!date || e.years?.includes(date) || e.title.includes(String(date))));
    const results = [];
    const warnings = [caution];
    for (const item of selected) {
      const inTitle = !term || termIndex(normalize(item.title),term) >= 0;
      let matches: {year?:number;excerpt?:string;caution?:string}[] = [{year: item.years ? date : undefined}];
      if (!inTitle) {
        try {
          matches = (await editions(item)).flatMap(edition=>{
            if (date && item.years && date!==edition.year) return [];
            return locate(edition,term,item.title);
          }).reverse();
        } catch { warnings.push(item.title+" 正文暂不可用。"); continue; }
      }
      for (const match of matches) {
        if (match.caution && !warnings.includes(match.caution)) warnings.push(match.caution);
        const reading = item.years && match.year ? readings.find(r=>r.year===match.year) : undefined;
        results.push({title:item.title, author:item.author,kind:item.kind,years:item.years,
          year:match.year ?? (item.years ? null : Number(item.title.match(/(?:19|20)\d{2}/)?.[0]) || null),
          matchedIn:inTitle ? "目录" : "正文",excerpt:match.excerpt,contextWarning:match.caution,url:WISE+documentHref(item,match.year),
          read:{documentId:item.id,year:match.year ?? item.years?.at(-1)},
          ...(reading && {reading:{title:reading.title,excerpt:reading.anchor,original:reading.source}})});
      }
    }
    const hits = results.slice(0,limit);
    return {
      summary:hits.length ? "找到 "+results.length+" 份文集资料。\n"+hits.slice(0,3).map(h=>h.reading ? h.year+" 年 · "+h.reading.title+"｜"+h.reading.excerpt : h.title).join("\n")
        : "文集中未找到匹配的记录，请换用作者或关键词。",
      data:{total:results.length,results:hits},
      sources:hits.length ? hits.flatMap(({title,url,reading})=>[{title,url},...(reading ? [{title:"伯克希尔股东信原文",url:reading.original}]:[])])
        : [{title:"大师智慧库",url:WISE+"/anthology"}], warnings,
    };
  });
