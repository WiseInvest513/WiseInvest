import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Keep the bank contact URL stable while using the site's personal WeChat image.
export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const headers = {
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Robots-Tag": "noindex, noimageindex, noarchive",
    "X-Content-Type-Options": "nosniff",
  };
  if (site && site !== "same-origin") return new Response(null, { status: 403, headers });
  // The original upload has a .png name but contains JPEG bytes.
  const image = await readFile(join(process.cwd(), "public/images/微信图片520.png"));
  return new Response(new Uint8Array(image), { headers: { ...headers, "Content-Type": "image/jpeg" } });
}
