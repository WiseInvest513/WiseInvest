import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await markdownFiles(filename));
    else if (entry.isFile() && /\.mdx?$/.test(entry.name)) files.push(filename);
  }
  return files.sort();
}

export async function articleImages(contentRoot, reportInvalid) {
  const urls = new Map();
  for (const filename of await markdownFiles(contentRoot)) {
    const content = await readFile(filename, "utf8");
    const basePath = path.relative(contentRoot, path.dirname(filename)).split(path.sep).join("/");
    // Match the Markdown image syntax supported by the article renderer.
    for (const match of content.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
      const source = match[1];
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(source)) continue;
      if (!source.startsWith("/") && !source.startsWith("./")) {
        reportInvalid?.(filename + " 相对图片地址须以 ./ 开头 " + source);
        continue;
      }
      const url = source.startsWith("/")
        ? source
        : `/content/articles/${basePath}/${source.replace(/^\.\//, "")}`;
      urls.set(url, filename);
    }
  }
  return urls;
}
