import { readFile } from "node:fs/promises";
import path from "node:path";

// Serve the same installed PDF.js version as the reader, without adding a CDN to script-src.
export const dynamic = "force-static";

export async function GET() {
  const worker = await readFile(path.join(process.cwd(), "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"));
  return new Response(new Uint8Array(worker), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
