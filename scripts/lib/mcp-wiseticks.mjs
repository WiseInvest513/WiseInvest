import { existsSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Resolve one complete checkout for all four catalogues, including symlinks.
// This runs only in the local sync/check scripts, never in the public route.
const parent = fileURLToPath(new URL("../../../", import.meta.url));
const required = [
  "stocks-preview/industry-catalog.json", "stocks-preview/taxonomy.json",
  "stocks-preview/data/quotes.json", "stocks-preview/data/news.json",
  "stocks-preview/stock-model.js", "public/hold/data/index.json",
  "src/learn/learning-index-model.js", "src/learn/learning-hub.js",
];

export function resolveWiseTicks(base = parent, override = process.env.WISE_TICKS_ROOT) {
  const candidates = override ? [resolve(override)] :
    ["ewxtf", "WiseTicks", "WiseTicks-Review"].map(name => join(base, name));
  const root = candidates.find(dir => required.every(file => existsSync(join(dir, file))) &&
    ["company-catalog.js", "stock-content.js"].some(file => existsSync(join(dir, "stocks-preview", file))));
  if (!root) throw new Error("未找到完整的 WiseTicks 公开数据源，请设置 WISE_TICKS_ROOT 指向已核对的本地仓库。");
  return pathToFileURL(realpathSync(root) + "/");
}
