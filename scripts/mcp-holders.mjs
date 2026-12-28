// Reuse the published directory for name recognition. No positions in this file.
import { readFileSync, writeFileSync } from "node:fs";
import { resolveWiseTicks } from "./lib/mcp-wiseticks.mjs";
const index = JSON.parse(readFileSync(new URL("public/hold/data/index.json", resolveWiseTicks()), "utf8"));
const holders = [...index.funds, ...index.people].map(({ id, name, aliases, profile }) => {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error("Invalid public holder");
  const short = name.split("·").pop();
  const names = [name, short, id, profile?.name, profile?.person?.split(" · ")[0], profile?.entity, ...aliases ?? [], ...profile?.searchAliases ?? []];
  return { id, fund: !!profile, names: [...new Set(names.filter(v => v && v.length > 1))] };
});
const file = new URL("../lib/mcp/holder-names.json", import.meta.url);
const data = JSON.stringify(holders, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== data) throw Error("Update MCP holder directory");
} else writeFileSync(file, data);
