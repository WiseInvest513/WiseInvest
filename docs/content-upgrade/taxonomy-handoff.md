# 五大主线分类与阅读组织交接

2026-12-08，用户在分类 chat 直接要求重组，并明确选择「AI 以工具与应用为主」。后续总控已批准 URL-v2 的 148 条显式迁移，本模块已完成分类契约、任务说明和整合清单衔接。分类 UI 保持稳定；未写文章正文、slug 或 URL registry，未提交、推送、部署或启停服务器。

## URL-v2 本轮完成状态

- `initialRouteCategory` 保留首次 v1 分类作历史审计；`routeCategory` 取本次逐篇批准的 v2 首段并独立冻结，`routeMigrationId` 指向 `five-pillar-url-v2-2026-12-08`。未来普通分类编辑仍不自动迁移。
- 批准清单为 `url-v2-plan.json`，包括最终 ChatGPT `/articles/ai/chatgpt-subscription` 修订，中间 `/articles/ai/chatgpt-plus-subscription` 保留为别名。最终 articles 行集 SHA-256：`1fd9d93072f6a9d64301edf5947ae75e426c02bc89467de5cd2b04df2a2a7a2d`；前版批准哈希也留档。
- 整合脚本验证批准状态、行集哈希、148 个唯一身份、v1 来源哈希和逐篇 before/after/storageKey。仅消费已批准记录，不能按可编辑 domainId 重算 URL；计划改动会失败并保留旧输出。
- `content-plan` 使用新 effectivePath，同时逐篇保留 `legacyV1`；全部 148 条与当前 registry 一致。v1 的 9 条内容范围复核仍保留 todo，`affectsApprovedUrl: false` / `urlAwaitingContentDecision: false` 明确其不阻挡已批准地址；未代替总控将 24 扩写 / 3 链接标完成。
- 四条任务 reason 已解释工作主题与整篇主归属的区别；`nasdaq-investment-guide` 增加 `etf-selection` 辅助主题，主归属仍为 `etf-buying`，入口不再只依赖历史目录成员。
- 本轮 113 项测试、类型检查、148 篇文章校验（0 错误/提示、9 discovery）、列表审阅（0 待查）与整合 `--check` 通过。生产构建/HTTP/浏览器由总控联合验收；下方先前视觉记录不冒充 URL-v2 验收。

本轮修改文件：`lib/article-taxonomy-data.json`、`docs/content-upgrade/taxonomy-plan.json`、`scripts/integrate-content-upgrade.mjs`、新增 `scripts/lib/content-upgrade-url-migration.mjs`；测试 `article-taxonomy`、`article-gallery`、`article-library`、`article-category-guides`、`article-favorite-status`，新增 `content-upgrade-migration-contract`；生成 `content-plan.json` / `integration-check.json`，更新本交接与 `taxonomy-url-v2-checklist.md`。未改 `url-plan.json`、`url-v2-plan.json`、`seo-plan.json` 原始证据或 `execution-v2.json` 执行台账。

## 当前一级主线

| 顺序 | 主线 / 稳定 ID | 正式文章 | 二级分类 |
| --- | --- | ---: | --- |
| 1 | ETF 投资 / etf | 19 | 基础与运作、指数与产品选择、购买渠道与成本、定投与持有 |
| 2 | 美股投资 / us-stocks | 31 | 交易入门、公司研究、财报与投资方法、产业研究、市场与宏观 |
| 3 | 加密资产 / crypto | 38 | 资产与基础知识、交易所与账户、买卖/入金/回款、钱包与链上转账、安全与异常处理、U 卡与支付、链上资产与应用 |
| 4 | 跨境投资 / cross-border | 49 | 境外银行开户、券商选择与开户、资金中转与汇款、跨境支付与订阅、出海准备与通信 |
| 5 | AI 工具与应用 / ai | 6 | 工具使用与工作流、账号订阅与付款 |

五大主线共 143 篇，另有 5 篇辅助内容：限时福利 1、网站指南 2、延伸阅读 2。辅助内容放在目录下方「更多内容」，不是额外的主线。A 股打新和通用财富方法暂放延伸阅读，避免硬塞进美股或 ETF。

运行数据有 5 个 primary domain、3 个 auxiliary domain、26 个叶级主题，其中 23 个有独立主题页；三个辅助主题复用领域入口。每篇只有一个主归属，相关内容单独标注且不增加主篇数。所有独立页面已有真实文章，不创建空栏目。

## 分类边界与系列

- ETF 购买及持有任务优先归 ETF，银河 ETF 购买教程不因券商品牌而自动归开户。基金公司盈利/指数持有文章同样按内容任务判断。
- 美股包含交易、公司、财报、产业与宏观研究；英伟达、微软等 AI 公司的投资分析归美股。相关海外产业链公司可作为研究案例，并不宣称其必为美股上市公司。
- 跨境投资承接银行、券商开户、出海账号通信、换汇和中转；股票账户内部订单/结算状态仍在美股交易入门。
- ChatGPT/Claude 的订阅操作和付款问题归 AI，U 卡产品教程在加密、通用跨境支付账户在跨境投资；辅助主题和产品入口保持交叉发现。
- 分类、产品和系列是独立关系。13 个系列已发表成员、阶段 ID、顺序、可读综合教程、返回来源和阅读进度沿用原实现；不把所有分类文章变成一门顺序课程。首页三条精选路线依次为 ETF、美股、加密，完整系列另行浏览。

## 全站展示与 SEO 接线

桌面和手机使用同一份一级顺序与二级定义。标题进入分类页，独立箭头控制展开；文章页展开当前主领域。分类、标签红色领域、可见面包屑与结构化面包屑均读取当前映射。

分类前置简介、H1、metadata、canonical、CollectionPage/ItemList、子分类链接和 sitemap 均消费共享数据；分类卡片保留 compact，桌面两列、手机单列，浅金 📚 简介和完整 16:9 封面不变。文章正文、右侧目录/推荐、已有导读、图片、邀请卡和访问限制未因本次重组改写。搜索和筛选沿用 q/topic/sort 与浏览位置恢复。

这些是信息结构与可访问性实现，不代表已经测得收录、排名或流量提升。

## 本轮显式迁移后，文章地址再次冻结

- 当前目录：`/articles/categories/etf`、`us-stocks`、`crypto`、`cross-border`、`ai`，二级加各自 slug。
- 本轮用户明确授权五主线与 URL 一次对齐，139 个地址改变、9 个保留。首次值留在 `initialRouteCategory`，当前批准值为 `routeCategory`。如 `/articles/investing/how-to-place-your-first-us-stock-order` 进入历史映射，规范地址为 `/articles/us-stocks/first-order`。
- URL 模块修改 slug/registry；分类模块不写这些文件。文章 ID、旧 frontmatter categoryId、收藏 storageKey、系列身份保持不变。`lib/article-routes.ts` 仍是唯一文章地址生成器。
- 24 个旧领域/二级目录精确 308 到新入口；已有 19 个旧分类入口继续按映射兼容。query 多值和浏览器片段保留，别名不加入 sitemap。
- 老 `topic=research` 等筛选接受别名，控件显示当前节点；旧数字银行筛选仅在实际拥有对应旧文章的分类生效，不能把同参数带进 crypto。
- 历史目录文章关联保存在 historicalCategoryMemberships，移入其他主线的内容可在相关区继续发现。旧领域标签可查旧成员，新领域标签显示当前主归属，辅助 topic/task/concept 标签不变成分类树。

## To Do 与历史兼容

沿用 SEO 最终 evidence-screened 版本：36 项任务（9 new、24 expand、3 link），39 个无足够依据的候选内部保留。仅同一批 9 个合格新题进入默认折叠「待补充」，本次只重新映射领域和主题，没有自行扩题或发布新稿。

To Do 不是正式文章：没有正文空链接，不进入文章数、搜索、进度分母、阅读计数、收藏、sitemap 或 Article schema。可提供真实旧稿「可以先读」。publicationEligible 表示选题可规划，不代表写作/事实门禁已经完成。

旧 11 条规划稳定 sourceKey 审计保留：1 条公开新稿、5 条旧文维护、5 条内部候选。上轮已移除 10 个不应继续承诺的无链接章节；币安综合教程与其赚币待补、出海 7 篇、美股 6 阶段 28 篇及已有教程继续可读。网络/跨链、DeFi、代币研究等内部候选不生成空主题页。

此前收藏与系列修复继续保留：当前/下一篇使用单项收藏查询并规范化真实历史地址，按原 storageKey 查找；系列来源使用 getArticleIdByPath 精确判型，登录回跳保留多值 query 与 hash。未改数据库或服务端收藏规则。

## 文件与接口

- `lib/article-taxonomy-data.json`：纯 JSON，含当前领域/主题/148 条映射、旧入口、节点/目录别名、历史成员。运行关系按 articleId 引用；产品与系列的可编辑来源不复制。
- `lib/article-taxonomy.ts`：primary/auxiliary 分类、当前/旧节点解析、主/相关列表、计数、面包屑、目录地址。
- `lib/content-plans.json`：9 项规划的分类调整；完整证据、36 项映射与旧规划审计在 taxonomy-plan，不发给客户端。
- 共享展示：article-directory、article-library、categories 页面；article-learning-catalog 对齐领域标签。继承上轮 articles-content、article-page、series-reader、filters、series helper 的接线。
- `articles-data.ts` 仍没有运行时 import；加载器按 ID 附加当前 taxonomy，保留旧元数据，避免破坏无 require 的同步脚本。
- 上一阶段补充了 middleware 的旧目录别名。本轮整合脚本明确区分 displayRouteSegment、v1 initialRouteSegment 与已批准 v2 routeSegment，配合纯脚本审批校验 helper。生成的 content-plan/integration-check 已同步；URL registry、正文、navbar、网站介绍、资金图由各自负责人维护，本模块未覆盖。
- README/implementation-contract 加入用户最新分类覆盖说明，初期 URL 迁移和历史验收仍保留。

## 五主线展示阶段验证记录（早于 URL-v2）

- 118 项针对性测试通过：taxonomy、directory、library/filters/category-guides、gallery、learning-catalog、route-dispatch/slug-routes、series-return/navigation、favorite-status。含精确五主线顺序/计数、148 个冻结 routeCategory、24 个目录别名及历史标签兼容。
- `npm run article:validate`：148 篇，0 错误、0 提示，路由检查及 9 项 discovery 通过。
- `npx tsc --noEmit --incremental false` 通过。
- `npm run article:audit`：148 篇，0 篇需要检查；`git diff --check` 通过。
- 整合脚本生成与 `--check` 通过：148 篇、5 主线 + 3 辅助入口、26 主题、36 任务；另外逐项断言 148 个 effectivePath 与运行注册表完全一致。5 条历史占位仅作为内部候选的提示仍保留，不是遗漏的新稿排期。
- 本地浏览器使用现有 `http://localhost:3002`，Chrome / Playwright（Browser plugin not available），1440×1000 与 390×844。桌面跨分类、旧目录 query/hash、旧筛选刷新、手机目录展开/跳转均通过，截图已目视检查，无横向溢出、框架错误浮层或页面异常。
- 初次脚本过早读取 hydration 前的空筛选/点击未接好事件的按钮，已改为等待页面就绪后执行相同操作，4/4 重测通过；没有为了测试修改业务行为。控制台仅有本地 Vercel 调试统计脚本被既有 CSP 拦截，未改统计安全策略。
- 本轮没有重跑生产构建，没有把上一阶段构建/生产 HTTP 结果当作新分类验证。线上索引、真实账户数据库、其他浏览器仍由后续联合验收覆盖；不影响本地分类实现已完成。
