import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const filePath = searchParams.get("path");

    if (!filePath) {
      return NextResponse.json({ error: "缺少文件路径参数" }, { status: 400 });
    }

    // 构建完整的文件路径
    const documentsDir = path.resolve(process.cwd(), "lib/anthology/documents");
    const fullPath = path.resolve(documentsDir, filePath);

    // 安全检查：确保文件真正位于 documents 目录内。
    // 不能用 startsWith —— 同级目录 documents-x/ 同样满足前缀匹配。
    const relativePath = path.relative(documentsDir, fullPath);
    if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return NextResponse.json({ error: "无效的文件路径" }, { status: 400 });
    }

    // 检查文件是否存在
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    // 解析符号链接后再校验一次，防止软链逃逸出 documents 目录
    const realPath = fs.realpathSync(fullPath);
    const realRelativePath = path.relative(documentsDir, realPath);
    if (!realRelativePath || realRelativePath.startsWith("..") || path.isAbsolute(realRelativePath)) {
      return NextResponse.json({ error: "无效的文件路径" }, { status: 400 });
    }

    // 检查文件扩展名
    const ext = path.extname(realPath).toLowerCase();
    if (ext !== ".pdf") {
      return NextResponse.json({ error: "不是 PDF 文件" }, { status: 400 });
    }

    // 读取文件（用 realPath，确保读到的就是校验过的那个文件）
    const fileBuffer = fs.readFileSync(realPath);

    // 返回 PDF 文件（使用 Response 而不是 NextResponse）
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(path.basename(realPath))}"`,
        "Cache-Control": "public, max-age=3600",
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("[PDF API] 错误:", error);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
