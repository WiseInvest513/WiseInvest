# 六家交易所的注册意向怎么看

先用 Search Console 找到带来点击的关键词和落地页。再到 A7s 的 `wise-invest.org` 站点查看同一时间段内的自定义事件。按品牌与日期核对交易所渠道后台的新增注册、有效注册和返佣数据，三组数据只做汇总对照。

## 统计范围

| 品牌 | 复制成功 | 点击注册链接 |
| --- | --- | --- |
| 币安 | `exchange_binance_copy` | `exchange_binance_register_click` |
| Bitget | `exchange_bitget_copy` | `exchange_bitget_register_click` |
| 欧易 | `exchange_okx_copy` | `exchange_okx_register_click` |
| Gate | `exchange_gate_copy` | 当前只有邀请码，注册指引进入站内教程 |
| Bybit | `exchange_bybit_copy` | `exchange_bybit_register_click` |
| 海妖 | `exchange_kraken_copy` | `exchange_kraken_register_click` |

复制按钮成功写入剪贴板才记一次。注册按钮点击计一次，用户是否到达外站、提交注册或完成认证，要在渠道后台确认。两种动作可能来自同一人，也可能重复发生，不能相加当作注册人数。无数据时先核对部署日期、统计拦截与原始事件保留期。

## 从搜索入口查到具体动作

在 A7s 中选一个事件，按以下字段查看分布。以币安为例，先看 `exchange_binance_register_click`，再看 `exchange_binance_copy`。

| 字段 | 用法 |
| --- | --- |
| `landing` | 当前文档首次打开的公开路径。通过站内客户端导航进入教程后仍保留原来的专题路径。刷新、重开标签页或整页跳转会重新计算，无法确认时为 `unknown`。 |
| `page` | 发生操作时的公开页面。可检查哪篇教程、哪个专题带来了动作。 |
| `placement` | `platform` 产品专题、`article` 正文注册卡、`footer` 文末真实注册外链。钱包、支付卡、教程指引、VIP 申请与规则链接均不计入这组事件。 |
| `exchange` | 实际点击的交易所。币安教程文末点击海妖链接，计入海妖。 |
| `source` | `google` 表示来源域为 Google，`campaign` 表示入口含营销标记，另有 `internal`、`external`、`unknown`。Google 来源也可能来自其他服务，具体搜索表现查 Search Console。 |

### 可选的只读查询

通过已授权的统计客户端使用 [A7s Stats API](https://a7s.ai/docs/api)。下列路径仅供按需查询，沿用本机请求预算，不增加日常采集频率。使用已核对归属的站点 ID，统计日期按站点时区对齐。

```text
GET /api/sites/{siteId}/stats/timeseries?period=7d&interval=day&lens=human&metric=events&filter=event:is:exchange_binance_register_click
GET /api/sites/{siteId}/stats/breakdown?period=7d&lens=human&dim=prop_key&propKey=landing&filter=event:is:exchange_binance_register_click
```

第一条按天读取 `human`，得到 7 天内每日点击次数。对某篇教程加上 `&filter=page:is:/articles/crypto/binance-register` 可查该页的点击。第二条用来查看原落地页，换成 `propKey=placement` 或 `propKey=source` 可看位置或来源。分组返回的访客数、页面浏览量与事件次数口径不同。分析复制时替换事件名即可。

## 隐私与验证

沿用站点的 [A7s 自定义事件](https://a7s.ai/docs/custom-events) 与同源代理。代理对这组事件单独重建报文，只保留事件名、站点、公开路径、自动化浏览器标记及上述分类属性，移除 SDK 访客 ID、原始来源、查询、片段和其他属性。继续使用现有代理的 User-Agent 转发规则，不额外保存用户或会话标识。统计以动作次数为主，不据此推算独立人数或逐人追溯搜索词。

本地验证运行 `node --test tests/exchange-events.test.mjs tests/a7s-proxy.test.mjs tests/article-registration.test.mjs`。浏览器联调时拦截统计上报与外部跳转，不向生产环境注入测试事件。
