# 美股财报与公司研究：本地审阅入口

2026-12-06 修订。首批八篇已完成实质改稿，每篇 3–4 张正文图；保留文章 ID、路由与访问规则。本轮只保存在 MyBlog 本地，未提交、推送或部署。以下为本机已有 3002 开发服务预览。

| 文章 | 本地预览 | 正文文件 | 正文图 | 对应入口 |
| --- | --- | --- | ---: | --- |
| 一份美股财报怎么读 | [打开](http://localhost:3002/articles/strategy/S4RNiT8v) | [Markdown](../../content/articles/strategy/us-earnings-reading/index.md) | 4 | 通用阅读 |
| 财报超预期是什么意思 | [打开](http://localhost:3002/articles/strategy/egpEsZ4s) | [Markdown](../../content/articles/strategy/earnings-expectations-guide/index.md) | 4 | 财报复盘 |
| 买纳指基金为什么看公司财报 | [打开](http://localhost:3002/articles/index/4QEsNWtz) | [Markdown](../../content/articles/index/nasdaq-fund-company-earnings/index.md) | 3 | 指数与基金关联 |
| 建立季度跟踪清单 | [打开](http://localhost:3002/articles/strategy/y6avwMe0) | [Markdown](../../content/articles/strategy/quarterly-company-checklist/index.md) | 3 | 下一季继续验证 |
| 美光靠什么赚钱 | [打开](http://localhost:3002/articles/strategy/KcMPRAT8) | [Markdown](../../content/articles/strategy/micron-business-earnings/index.md) | 4 | MU；DRAM、NAND、HBM |
| 博通靠什么赚钱 | [打开](http://localhost:3002/articles/strategy/wKrDdemb) | [Markdown](../../content/articles/strategy/broadcom-business-earnings/index.md) | 3 | AVGO；定制计算、网络、软件 |
| 英伟达财报怎么看 | [打开](http://localhost:3002/articles/strategy/A8DSBTUH) | [Markdown](../../content/articles/strategy/nvidia-business-earnings/index.md) | 4 | NVDA；计算与网络 |
| 微软 AI 投入怎样变成收入 | [打开](http://localhost:3002/articles/strategy/6opDPqlZ) | [Markdown](../../content/articles/strategy/microsoft-ai-earnings/index.md) | 4 | MSFT；云与平台 |

## 改稿重点

方法篇补上三张表的实算、真实旧指引复核、基金持仓与汇率溢价情景、两季判断更新。公司篇补上客户需求、产品与产业位置、历史形成的能力和成本、竞争替代、跨期财务及证据能够支持的判断。使用固定历史窗口教学，未把旧季度包装成当前最新研究。

新增 24 张正文素材：3 张内置 image_gen 立体示意、21 张 Matplotlib 数据或机制图；保留原有 4 张合适的正文图。共 28 个独立正文图片资源，29 处引用（旧指引复核图被两篇共用）。封面独立保留，不重复插入正文。新图均复用完整原始 Wise 签名，置于右上角；数据图明确区分官方披露、算术归并、假设算例与机制示意。

## 验证与边界

- 八篇改稿逐篇严格校验：0 问题。
- 全站 `article:validate`：128 篇，0 错误、0 提示。
- `article:audit`：128 篇，0 篇需要检查。
- `article:images`：884 张索引，0 跳过。
- 本地八篇均返回 200；全文八章完整，29 处正文图片均加载；桌面无溢出。额外检查财报入门、美光、博通手机布局和英伟达深色正文。
- 导读、引用卡与预览测试共 34 项：33 通过，1 项全库引用检查失败。失败为已有 `ai-bubble-45-days` 的段内纳指系列链接未转卡片，已核对 HEAD 原文同样存在；本轮未修改该旧文。

当前审阅哈希及逐篇语义记录见 [reviews.json](reviews.json)，实际页面报告见 [revision-preview-check.json](revision-preview-check.json)。初版审阅留在 `reviews-initial-superseded.json`；旧的 `preview-check.json` 只代表初版，不作为本轮验收。

完整十八篇选题、入口、代码与状态见 [registry.json](registry.json)。后续十篇仍为 planned：三篇产业词条，以及 AAPL、AMZN、GOOGL、META、TSLA、ADBE、COST；没有生成空正文或指向未完成文章的正文卡片。

## 图片来源与复现

- [images.json](images.json)：原图、成品和来源记录。
- [revision-image-prompts.json](revision-image-prompts.json)：本轮内置 image_gen 提示词与风格参考。
- `assets/source-images/earnings-reading/data/`：逐图输入数据、单位、来源与分类。
- [render-charts.py](render-charts.py)：复现 21 张图表原稿。
- [brand-revision-images.cjs](brand-revision-images.cjs)：完整签名合成与 WebP 网页版；不会修改签名原图。
