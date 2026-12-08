# Wise Orbit C · 2026-12-09

用户选定 `wise-orbit-c-approved.png` 中的 C 方案。主站和 WiseTicks 统一使用圆弧底部 W、中央尖角、上扬右笔画与独立圆点；不加入 BTC / ETH 符号。

- `wise-orbit-c.json` 是唯一几何源，正式输出为 SVG 路径。蓝色沿用 WiseTicks 的 `#4164ED`，消除概念图的生成纹理，保留已选轮廓和比例。
- `node scripts/sync-wise-brand.mjs` 更新主站的导航图标、Next 文件图标、PNG / ICO / Apple 图标及兼容副本。
- `node scripts/sync-wise-brand.mjs --etf-dir ../ewxtf` 同步 ETF 正式入口与旧路径；加 `--check` 只检查一致性。
- 原金色和 silver 路径继续作为同款 C 图标的兼容副本，页面不再按栏目覆盖成另一种图标。
- 主站字标 `Wise Invest` 与 ETF 的 `WiseTicks` 使用 Space Grotesk 650、0.13 倾斜及菱形 i 点；生成后的 SVG 不需要网页字体请求。主站深色主题使用独立浅色字标。
- `Invest` 的大写 I 使用短上下横画及右上斜切延伸，呼应 WiseTicks 的定制 T；保留底横画确保小尺寸下仍可识别为 I。i 的菱形点继续作为两站共同的字形细节。
- `generate-wise-wordmark.py` 可重建主站字标（编辑期依赖 fontTools / Brotli）。字体原文件与 SIL OFL 授权保留在本目录，不改变网站其他文字字体。
- 正文封面、人物签名与产品自身 Logo 不属于本次网站标识替换。

页面变更范围：共享页头、页脚、关于我品牌标题、生态入口、浏览器图标；网站交互与内容保持各自共享实现。
