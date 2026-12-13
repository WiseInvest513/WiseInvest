import type { NextRequest } from "next/server";
import { fundMapPath } from "@/lib/fund-flow-menu";

// Redirect before a streaming layout starts rendering the old preview.
export function GET(request: NextRequest) {
  return new Response(null, { status: 308, headers: { Location: fundMapPath + request.nextUrl.search } });
}
