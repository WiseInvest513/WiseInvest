export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Keep one same-origin script for both the site and the OAuth consent page.
    const sdk = await fetch("https://a7s.ai/js/a7s-quality.js", {
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (sdk.status !== 200 || !/^(?:text|application)\/javascript(?:\s*;|$)/i.test(sdk.headers.get("content-type") ?? "")) {
      await sdk.body?.cancel();
      throw new Error("SDK unavailable");
    }

    // Only the fixed public script is cacheable. Upstream cookies and headers stay upstream.
    return new Response(sdk.body, {
      headers: {
        "Content-Type": "text/javascript; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
