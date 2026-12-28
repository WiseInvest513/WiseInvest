// Run locally with 'node scripts/mcp-market-catalog.mjs' when the public
// WiseTicks company or industry directory changes. No network or live quotes.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolveWiseTicks } from "./lib/mcp-wiseticks.mjs";

const source = new URL("stocks-preview/", resolveWiseTicks());
console.log("WiseTicks source", source.href);
const read = file => readFileSync(new URL(file, source), "utf8");
const chain = JSON.parse(read("industry-catalog.json"));
const taxonomy = JSON.parse(read("taxonomy.json"));
const { quotes } = JSON.parse(read("data/quotes.json"));
const names = new Map(quotes.map(q => [q.symbol, q.name]));
for (const { companies } of chain.industries) {
  for (const c of companies) if (c.ticker && !names.has(c.ticker)) names.set(c.ticker, c.name);
}

// Preserve the same Chinese display names as WiseTicks without importing its
// app, executing the JS files or bundling their news and price snapshots.
const shared = existsSync(new URL("company-catalog.js", source));
for (const [key, legacy] of [["NAMES", "stock-content.js"], ["EXTRA_NAMES", "stock-model.js"]]) {
  const file = shared ? "company-catalog.js" : legacy;
  const literal = read(file).match(new RegExp("^export const " + key + "\\s*=\\s*\\{([^}]+)\\}", "m"))?.[1];
  if (!literal) throw new Error(`Check the display name format in ${file}`);
  for (const [, symbol, name] of literal.matchAll(/(\w+)\s*:\s*'([^']+)'/g)) names.set(symbol, name);
}

const companies = taxonomy.companies.map(({ symbol, primary_sector_id, product_ids }) => {
  const sector = taxonomy.sectors.find(s => s.id === primary_sector_id);
  const products = taxonomy.sectors.flatMap(s => s.products).filter(p => product_ids.includes(p.id)).map(p => p.label);
  return { symbol, name: names.get(symbol) ?? null, sector: sector.label, products };
});
const industries = chain.industries.map(({ id, label, companies, modules }) => ({
  id, label,
  stages: modules.map(({ id, title, summary, bottleneck, companyIds }) => {
    for (const key of companyIds) {
      if (!companies.some(c => c.id === key)) throw new Error(`Missing industry member: ${key}`);
    }
    return { id, title, summary, bottleneck, companyIds };
  }),
  members: companies.map(c => ({
    id: c.id, name: c.name, symbol: c.ticker && c.ticker !== "N/A" ? c.ticker : null,
    role: c.chainRole, products: c.products, riskWatch: c.invalidationSignals,
  })),
}));

// Only source-backed disclosures, with their original date and product.
const relationships = chain.relations.filter(r => r.evidence.level === "verified")
  .map(({ fromCompanyId, toCompanyId, label, product, evidence }) => {
    if (new URL(evidence.url).protocol !== "https:") throw new Error("Invalid evidence URL");
    return { from: fromCompanyId, to: toCompanyId, label, product, date: evidence.date, url: evidence.url };
  });

const output = {
  importedOn: chain.importedOn, taxonomyUpdated: taxonomy.updated,
  companies, industries, relationships,
};
const file = new URL("../lib/mcp/market-catalog.json", import.meta.url);
const contents = JSON.stringify(output, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== contents) throw Error("Regenerate MCP market catalogue");
} else writeFileSync(file, contents);
