# 内容升级基线

记录日期：2026-12-08。数据来自当前本地文件，未核对线上部署。

## 数量与身份

- 已发表文章：148 篇；Markdown/MDX：148 个。
- 当前分类：19 个；二级分类：7 个。
- 产品专题：31 个，分为 6 类。
- 系列：13 个；现有无链接规划章节：11 条。规划章节不计入文章数。
- 有明确产品归属的文章：44 篇；计入通用前置课后被产品专题收录的文章：56 篇。
- 明确作为系列章节或综合教程的文章：108 篇。
- 身份／引用异常：0 项错误、0 项警告。未发现重复文章 ID、重复规范地址、注册表缺失或产品／系列引用未发表文章。

## 关联口径

- productSlugs 复用 getPlatformsForArticle，仅计非 shared 分组；不根据正文中提到品牌自动归属。
- productHubSlugs 和 productMemberships 保留全部专题收录及 shared 标记。通用转账课可被多家专题引用，但不因此成为每个品牌的专文。
- seriesIds 包含明确章节与 existingArticleId；阶段资源链接另列 seriesResourceIds 和 seriesResources。
- plannedChapters 原样保留已有系列占位、序号和说明，不新造 articleId。sourceKey 只是本次配置定位，后续统一 To Do 应分配稳定 todoId 并去重。
- bodySha256 对作者正文计算，不含 frontmatter、不进行图片地址转换；fileSha256 包含 frontmatter，便于区分正文变化与路由元数据变化。
- currentPath 调用现有 getArticleRoute；storageKey 与 historicalPaths 从现有注册表读取。不会运行 article:routes 或写回注册表。

## 重复运行

首次生成：

```sh
node scripts/content-upgrade-inventory.mjs
```

核对当前文件是否仍与基线一致（不写文件）：

```sh
node scripts/content-upgrade-inventory.mjs --check
```

后续实施会使该核对失败，这是预期的基线差异。只有决定重建基线时才运行 --refresh；先保留旧基线用于迁移验收。脚本仅能写本目录的 baseline.json 和 baseline-notes.md，未修改文章、路由、界面或 package.json。

源文件集合指纹：`0504ce0937fff03c79ab42f0cb1ecc951735f5a89a105adbe565de723fb71c82`。
