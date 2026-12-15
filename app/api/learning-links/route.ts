import { searchLearningLinks } from "@/lib/learning-links";
import { NextResponse, type NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  return NextResponse.json(q && q.length <= 100 ? searchLearningLinks(q) : [], {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
