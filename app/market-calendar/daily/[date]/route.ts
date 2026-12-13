import { getMarketDayEvents, getMarketDayPath } from "@/lib/market-calendar";

export const dynamic = "force-dynamic";

// Only real calendar days have a successor. Keep campaign parameters on old shares.
export async function GET(request: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!getMarketDayEvents(date).length) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 308,
    headers: { Location: getMarketDayPath(date) + new URL(request.url).search },
  });
}
