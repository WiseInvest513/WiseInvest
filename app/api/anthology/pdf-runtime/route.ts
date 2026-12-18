import { readFile } from "node:fs/promises";
import path from "node:path";

// Serve the ESM build untouched by the site's .mjs webpack rule.
export const dynamic = "force-static";

export async function GET() {
  const runtime = await readFile(path.join(process.cwd(), "node_modules/pdfjs-dist/build/pdf.min.mjs"));
  return new Response(new Uint8Array(runtime), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
