# 第一期本地实施契约

> **第二轮覆盖决定（2026-12-08）：** 用户要求继续把 ETF、美股、加密、跨境投资、AI 五主线与 URL、旧文 SEO 完整整合，并明确否定 `/articles/investing/how-to-place-your-first-us-stock-order` 的冗长命名。此次显式迁移授权覆盖本文件及分类续改中“沿用第一轮 routeCategory”的阶段决定。新规范路径按当前主领域一次对齐；该篇确定为 `/articles/us-stocks/first-order`，其余逐篇简化标题句式短名，保持主题区分。全部历代完整地址与 storageKey 保留，旧址一跳终址。迁移完成后的普通分类调整仍不自动改变地址。
>
> 本轮先由 URL 模块完成独占 slug 批次，再由三个旧文编辑组执行原 SEO 清单的 24 项扩写与 3 项入口优化。新 9 篇只保留 To Do／内部草稿，不 finalize、不进入正式文章数或 sitemap。旧文缺私人流水、设备照片等材料时不得伪造；先落实现有内容及官方资料可以支持的改进，逐项记录仍待材料的部分。第一轮验收为历史记录，本轮必须重新验证当前版本。

2026-12-08，总控根据用户整体升级授权作出的本轮实施决定。后续新文章仍为 To Do，不在本期批量编写或发布。

> **上一阶段决定（URL 冻结部分已被顶部第二轮授权覆盖）：** 一级主线调整为 **ETF、美股、加密、跨境投资、AI**；AI 以工具与应用为主，公司财报和投资研究归美股。当时分类续改保留首次 routeCategory；此处仅记录历史，当前地址以已批准的 `url-v2-plan.json` 为准。

## 当前实施选择

- 当前一级目录采用 `etf`、`us-stocks`、`crypto`、`cross-border`、`ai` 五个主线。`offers`、`site-guides`、`extended-reading` 放在独立的更多内容区，均只展示真实现稿。初期八领域保留在文章首次冻结路由键和历史兼容数据中。
- 保留现有 148 篇文章的稳定 ID。主领域、主题、产品与系列关联以逐篇分类方案为初始值；后续补充加密 To Do 主题不影响这批已发表文章的身份。
- 全部规范文章路径采用 `/articles/<已批准并冻结的主领域>/<slug>`。第一期 `url-plan.json` 保留为历史记录；第二期按已批准 `url-v2-plan.json` 逐篇实施，不根据可编辑分类字段静默迁移。后续普通标题、目录或归属修改仍保持地址稳定。
- iFAST 和 IBKR 分别采用 `ifast-account`、`ibkr-account`。币安等 9 篇历史内容范围核对继续保留综合正文；当前最终地址以第二轮映射为准，不因未来拆稿计划删除现有内容。范围决定、事实修正及仍缺的真实材料分别记录在 `execution-v2.json`，原第一期计划保留为来源快照。
- 分类新命名空间为 `/articles/categories/...`，限时福利 `/articles/offers` 保留为规范目录；别名直达规范目录。目录展示归属与注册表 routeCategory 分离。
- SEO 按用户最新纠正重新筛选新增内容：必须出自最初 SEO 结果并有具体需求与缺口依据。此前未经筛选的 75 项／21 个加密新题已撤回；最终仅 9 项有原始来源的新文规划进入前台，其中加密 3 项。39 项建议保留内部研究记录，不进入发布排期；24 项旧文扩写和 3 项入口优化单独维护。没有真实文章 ID 的规划只展示不可点击的待补内容。

## 并行实施文件边界

### 分类模块

先建立 `lib/article-taxonomy-data.json` 和 `lib/article-taxonomy.ts`，保持纯 JSON 契约，提供领域/主题/文章映射、分类 href、目录参数和旧分类入口映射。字段沿用 taxonomy-plan 的 domains/topics/articleAssignments。

分类独占：上述文件、`lib/content-plans.json` / `lib/content-plans.ts`、目录/列表/系列规划组件与样式、`lib/article-library.ts`、`lib/article-library-filters.ts`、`app/articles/articles-content.tsx`、`app/articles/categories/[...segments]/page.tsx`、`lib/articles-data.ts` 的类型补充、`lib/articles-fs.ts` 的文章分类元数据附加。

不要批改文章 frontmatter categoryId 或 slug。旧 categoryId 保留为兼容元数据，新展示领域通过 articleId 映射。不要给 articles-data.ts 引入运行时依赖。`app/articles/article-page.tsx` 的分类面包屑由分类模块负责，保留 URL 生成器与现有内容/访问行为。

### URL 模块

URL 独占：`lib/article-routes.ts` / registry、同步/创作路由校验脚本、middleware、next.config 的地址兼容、`lib/articles.ts` 的详情查找、旧单层与双层路由分发、短链、`lib/content-access.ts` 与访问判型、`app/sitemap.ts`、文章 frontmatter 的 slug 字段、地址导出/分享与相应测试。

不要改分类目录组件、正文内容、lib/article-library.ts、文章 frontmatter categoryId 或分类模块拥有的加载器。新目录页面由分类模块编写，URL 模块负责命名空间不会被拦截及旧分类到新目录的兼容。sitemap 读取 taxonomy 纯数据/提供的 helper，不等待另一套分类定义。

### SEO 模块

先按原始 SEO 证据筛选 seo-plan / handoff，与总控合并 To Do。URL frontmatter 批处理完成后，再优化已授权旧稿的正文、标题/摘要/导读与阅读入口；不并发改相同 Markdown。新题缺少原始需求证据时只留在内部候选，不进入前台 To Do、预计新增数量或正文目录。已有搜索依据但尚缺写作材料的独立选题可以保留 To Do。SEO 不改路由、分类、sitemap 或系列共享配置。

### 总控与其他工作

总控负责合并规划、修正跨模块引用、去重占位、协调共享文件和最终验证。`navbar`、网站介绍、资金地图等「新增界面」正在维护的文件保留，当前不要为分类迁移另行重做。需要修改未列明的共享文件时，先在交接说明登记并交总控分配，不请求用户重复授权。

## 执行与验证

可直接在各自边界内实施，不再停在提案。不得提交、推送、部署、重置共享目录或重启正在使用的服务器。各模块可运行针对性测试与类型检查；全站生产构建由总控在模块完成后串行执行。

实施完成报告准确说明修改文件、已运行检查、未处理问题。历史地址、阅读限制、来源上下文、To Do 隔离与元信息一致性按 integration-review.md 联合验收。
