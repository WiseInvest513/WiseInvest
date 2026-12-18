import { getReaderDocument } from "@/lib/anthology/reader-document";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const index = params.get("index");
  const id = params.get("id");
  if (!id || !index || !/^(0|[1-9]\d{0,4})$/.test(index)) return new Response(null, { status: 400 });
  const year = params.has("year") ? Number(params.get("year")) : undefined;
  const document = await getReaderDocument(id, year);
  const figure = document?.figures[Number(index)];
  if (!figure) return new Response(null, { status: 404 });
  return new Response(Buffer.from(figure.base64, "base64"), {
    headers: {
      "Content-Type": figure.type,
      "Cache-Control": "public, max-age=3600, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
