# 主站图片存放与发布检查

先在现有目录、封面映射和组件中找可复用的地址。先确定展示宽度和是否需要放大，再导出网页文件。下表的目标是日常压缩建议，上限由 [检查脚本](../scripts/check-images.mjs) 按单张文件执行。1 KiB 为 1024 字节。

| 用途 | 网页目录 | 导出目标 | 上限 |
| --- | --- | --- | --- |
| 文章列表封面 | `public/images/articles/covers/` | 640×360 WebP，质量从 60 起试，10–20 KiB，登记到 `lib/article-covers.ts` | 25 KiB |
| 系列主封面 | `public/images/articles/series/` | WebP，优先 30–80 KiB，保留历史画幅 | 128 KiB |
| 分类小图标 | `public/images/articles/category-icons/` | 透明 WebP，8–16 KiB | 24 KiB |
| 文章插图、图解 | `public/images/articles/<专题>/` | 约 1200–1600 px 宽，优先 80–200 KiB | 512 KiB |
| Markdown 相对路径的步骤截图 | `public/content/articles/<与稿件相同的子目录>/` | 先脱敏，按原尺寸压缩，优先 100–300 KiB | 768 KiB |
| 可放大的服务截图 | `public/images/vip/` 下原业务目录 | 小字、数字与按钮放大后清楚，优先 100–300 KiB | 768 KiB |
| 名称标识、人物小头像 | `public/images/` 下的 `registration/`、`capital-flow/`、`market/`、`anthology/`、`auth/`、`brand/`、`wealth/` 及 `perks/overview/*.svg` | 优先真实 SVG 或约 2 倍显示宽度的位图，5–30 KiB | 64 KiB |
| 首页、站点、福利、个人头像、页脚 | `public/images/` 下的 `home/`、`websites/`、`perks/`、`profile/`、`footer/` | 头像宽约 704 px，插图优先 60–180 KiB | 320 KiB |
| 页脚二维码预览 | `public/images/footer/*-preview.webp` | 约 15 KiB，点击后再加载完整原图 | 24 KiB |
| 市场手记 | `public/images/daily/` | 由原有生成器导出 WebP，封面 640×360，图表宽 1200 px | 封面 25 KiB，正文图 140 KiB |

## 保留什么

- 新教程在 `content/articles/bank/example/index.md` 写 `![核对账户类型](./step.webp)`，对应文件放 `public/content/articles/bank/example/step.webp`。跨稿引用用以 `/` 开头的公开地址。裸文件名无法按文章目录解析。

- 制作原稿保存在 `assets/source-images/<用途>/`。文章和系列封面原稿分别放 `article-covers/` 和 `article-series/`。涉及个人信息的未脱敏材料留在私有工作区。公开目录只留页面使用的文件。沿用原有二维码、站点图标与见证开户标识的兼容地址，新增图片不散放到根目录。
- 新制主站封面、正文配图沿用 [品牌规范](../AGENTS.md)。右上角使用完整的 `public/images/brand/wise-invest-signature.png`，小型立体图标免签名。原始签名按文件指纹保护。核对品牌和地区，交易所、钱包和不同地区站点分别确认。
- 新截图先用 WebP 质量 82–90 试压，细字和透明背景可保留优化 PNG。保留可读性、长图放大、原图比例和历史链接。用真实页面检查缩略图、手机和深色背景，二维码再用手机实扫。原始数据可按需导出时，在用户点击后生成，避免为每条记录预存海报。

## 发布前

1. 运行 `npm run images:check -- --report`，核对本次涉及的重复文件、没有静态引用的路径和它们的实际调用方。动态拼接、兼容地址和历史外链需要人工核对。确认下线后移出公开目录，保留可恢复的原件。
2. `npm run build` 在文章检查后、图片索引刷新前自动执行 `npm run images:check`。按实际文件扫描 `public/`、`app/`、`components/`、`lib/`，合计上限 192 MiB。这个数字只计图片。平台函数包大小和单页流量分别核对。
3. 目录或格式不符、空文件、未登记的列表封面、尺寸无法读取、超限、新增相同内容副本、静态引用或正文缺图、签名原件变动、必要的部署排除项丢失都会中止构建。对照报错修正，再跑完整构建。检查不会自动删图、压图或改稿。检查外链、动态加载、图中文字、视觉质量和扫码仍由作者完成。
4. [历史兼容表](../scripts/image-legacy.json) 只记录既有格式错配的路径与哈希，以及确认共用同一图片的旧地址组。替换时修正格式，新页面直接复用原地址。业务新增目录或长期体量增长时，复核使用场景和实际体积，同步修改规则、文档及测试。不要靠重建兼容表或放宽总量来通过检查。
