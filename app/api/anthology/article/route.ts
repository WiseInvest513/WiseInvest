import { NextRequest, NextResponse } from "next/server";
import { getArticleById } from "@/lib/anthology";

/**
 * API 路由：获取文章内容
 * 用于客户端组件通过 API 获取文章，支持 Word 文档加载
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const articleId = searchParams.get("id");

  if (!articleId) {
    return NextResponse.json(
      { error: "缺少文章 ID" },
      { status: 400 }
    );
  }

  try {
    const year = searchParams.has("year") ? Number(searchParams.get("year")) : undefined;
    const article = await getArticleById(articleId, year);
    
    if (!article) {
      return NextResponse.json(
        { error: year === undefined ? "文章不存在" : "没有收录该年股东信" },
        { status: 404 }
      );
    }

    return NextResponse.json(article);
  } catch (error) {
    console.error(`[API] 获取文章失败: ${articleId}`, error);
    return NextResponse.json(
      { error: "获取文章失败" },
      { status: 500 }
    );
  }
}
