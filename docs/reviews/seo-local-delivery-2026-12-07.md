# SEO 本地交付记录 · 2026-12-07

用户要求的本地第 1、2、3 项已完成。新增的 128 篇逐篇阅读与 Google 检索全部完成，另补 2 篇主查询；累计保留 150 条实际查询记录。原有 147 篇加上新增 Gate 交易所教程，目前 148 篇都有搜索意图、对应证据和英文地址。文章 ID 与历史收藏、阅读进度标识保持稳定。

## 文章、检索与内容修正

- [148 篇源码、主查询和本地预览对照](../article-search-intent.md)；[128 篇完成清单](seo-local-worklist-2026-12-07.json)；[实际 Google 记录](seo-google-search-intent-2026-12-07.json)。记录包含查询、日期、地区、结果来源、观察与取舍，不是搜索量报告。
- 按正文与检索意图调整必要的 `seoTitle`、摘要、导读、slug 和正文承诺。已匹配的文章保留；历史行情与活动明确时期，不强行改成常青教程。完整文章哈希见 [逐篇审阅](article-search-intent.json)。
- 新增 [Gate 交易所教程源码](../../content/articles/crypto/gate-exchange-guide/index.md)，[本地预览](http://localhost:3002/articles/gate-registration-deposit-and-spot-trading)。覆盖服务资格、注册邀请码、认证安全、链上充值、BTC 现货、提币及异常核对；Gate Card 保留独立定位，渠道主教程与 Predict 注册入口已指向新篇。
- OKX 普通邀请与欧洲站联盟换绑流程分别说明；Gate 老账户没有找到通用补绑依据，正文明确未知。未借 SEO 补缺编造链接、奖励或办理保证。事实核验范围见 [19 条一手来源记录](seo-source-checks-2026-12-07.json)。
- 修正历史文章章节编号、部分导读和站内引用；补齐缺失的列表封面。7 张沿用已审阅旧图并压缩，U 卡订阅与 Gate 两张新封面通过 imagegen 制作并使用真实品牌素材。详见 [旧图复用记录](seo-existing-covers-2026-12-07.json) 和 [新图提示与文件记录](../../assets/source-images/article-covers/seo-cover-generation-2026-12-07.json)。正文中的操作图、关系图保留。

## 创作规范与门禁

[SEO 创作规范](../article-seo.md) 已接入 [文章流程](../article-authoring.md)、项目 AGENTS，以及本机 [wise-article-authoring Skill](/Users/balala/.codex/skills/wise-article-authoring/SKILL.md)。Skill 文件在仓库外，已本地更新并通过 Skill 校验。

新稿 prepare 必须有逐篇 SEO 计划与对应 Google 查询记录；finalize 审阅必须说明搜索意图、slug、标题与正文的对应关系。字段校验检查日期、查询 URL、观察和范围，不能证明作者真的检索过，不允许用批量生成的假证据通过门禁。Gate 新稿已按 prepare → compose → check → finalize 入本地内容库，之后的共享 VIP 标记和 FAQ 接入另留 [当前稿件哈希复核](gate-exchange-guide-final-local-review.json)，不改写原回执。

## 已执行检查

| 检查 | 结果 |
| --- | --- |
| `npm run article:validate` | 148 篇，0 错误、0 提示；网址注册表一致 |
| `npm run article:audit` | 148 篇，0 篇需检查 |
| 新稿、导读、邀请卡、路由、引用及 VIP 相关测试 | 102 项通过 |
| 正文 FAQ 回归 | 4 项通过 |
| 学习目录与相关阅读 | 9 项通过（article:validate 内执行） |
| `npx tsc --noEmit` | 通过 |
| authoring Skill 校验 | 通过 |
| 本地正式网址 | 148 个 HTTP 200，搜索标题匹配当前元信息，canonical 与 Article JSON-LD 一致 |
| 历史网址 | 209 个 HTTP 308，直达最终地址并保留重复 query |
| 分类、系列、无效网址及本地 sitemap | 分类/系列正常，无效文章真实 404；sitemap 包含全部正式文章且无旧址 |
| Gate 浏览器检查 | 正文、导读、邀请卡、引用卡、文末模块正常；专属 FAQ 生效，窄屏无横向溢出 |

完整 [HTTP 记录](seo-local-http-2026-12-07.json) 与 [网址迁移说明](../article-url-migration.md) 可复核。新增 Gate 的旧 UID 曾因流式页面跳转返回 200，已在 middleware 渲染前改为 308，并通过全量复验。

## 本次边界

已完成的是搜索意图、地址与元信息、必要正文修正和本地检查，不表示逐条重新核验全部历史财务数字、截图、费用及产品规则。没有搜索量或 Search Console 数据，不宣称排名、点击或收录已改善。

所有内容保留在本地待审改动；没有 git 提交、推送、部署、生产构建或 sitemap 提交。后续发布及上线后的索引观察留待用户启动。仓库中同时存在其他工作改动，本报告只说明本轮 SEO 范围。
