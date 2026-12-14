# 产品资料复核

`lib/platform-reviews.ts` 只记录查过的官方出处、北京时间核对日期和具体范围。产品页可以用 `getPlatformReview(slug)` 显示「上次核对」。缺少证据的产品返回 `undefined`，页面不显示日期。核对产品功能不代表邀请码有效、奖励仍在发放或用户符合申请条件。

2026-12-14 开始追踪站内资料变化。下表为首批示例。完整记录以 `lib/platform-reviews.ts` 为准，按[产品 SEO 工作流程](seo-workflow.md)每日检查变化。

| 专题 | 核对内容 | 依据 |
| --- | --- | --- |
| StarryBlu | 多币种支付功能及 OCBC 监管账户用途 | [产品介绍](https://www.starryblu.com/zh)、[资金保障说明](https://www.starryblu.com/zh/security) |
| 币安 | 交易所现货余额与自托管钱包的区别 | [入门指南](https://www.binance.com/zh-CN/academy/articles/binance-beginner-s-guide)、[币安钱包说明](https://www.binance.com/zh-CN/academy/articles/what-is-binance-web3-wallet-and-how-does-it-work) |
| Bitget Wallet Card | 中国大陆暂停新申请及已有用户范围 | [钱包卡公告](https://web3.bitget.com/zh-CN/helpCenter/article/802) |
| BenPay Delta Card | 地区限制表中 Delta Card 的中国内地和香港条目，其他卡种另列 | [发卡地区清单](https://support.benpay.com/eng/docs/Does-BenPay-Card-have-country-and-regional-restrictions-Does-it-require-KYC) |
| SGB | 品牌名称和巴林中央银行监管信息 | [银行常见问题](https://www.sgb.com/faq) |

## 运行清单

```sh
node scripts/platform-review.mjs
node scripts/platform-review.mjs --check --json
node scripts/platform-review.mjs --as-of 2027-01-13
node scripts/platform-review.mjs --snapshot
node --test tests/platform-review.test.mjs tests/platform-invitation.test.mjs tests/article-registration.test.mjs
```

- 默认按北京时间当天运行。前两种命令适合日常检查。JSON 报告包含产品页、主教程、变更原因、已查来源和复核日。报告不输出邀请码或注册目标。
- `--as-of` 按指定日期计算复核和福利状态，使用的是当前代码里的资料。可以预览未来的到期情况，不能恢复某一天的历史网站。
- `--check` 在资料异常、站内变动、产品移除或复核到期时以非零状态退出。未首次核对、临近复核只提醒。成功退出仍需看 `withEvidence` 了解实际覆盖数。
- `--snapshot` 仅打印各产品当前的内容摘要值，不改文件。脚本不联网、不定时发送消息，也不自动修改权益或核对日期。

## 处理顺序

1. 先查资料异常和站内变动。脚本分别比较品牌资料与产品标签、主教程的标题摘要正文及地址、当前展示的邀请设置和当期福利。渠道政策切换也会触发变化提醒。缺少基线的新专题和已移除的专题需要单独核对。
2. 查已到期和七天内到期的记录。交易所与支付卡默认每 30 天复核，其他产品每 90 天复核。这是编辑提醒周期。看到官方调整或用户反馈时可以提前处理。
3. 补未首次核对的产品，先看交易所和支付卡。打开所属品牌的官方页面，核实具体地区、签约主体、产品版本和适用人群。外站改版与条款变更需要人工阅读，脚本不会感知远端页面变化。
4. 确认事实后，在 `lib/platform-reviews.ts` 写下本次实际核对的范围、日期及与该范围匹配的出处。无法确认时保留待核状态。既有出处已失效时，重新查证或移除失效的前台记录。更改教程或邀请权益时遵循项目原有审阅流程。
5. 对已检查的站内变化，运行 `--snapshot`，只把审过的产品及相关字段对应的摘要值更新至 `lib/platform-review-baseline.ts`。避免把其他未复核的变更一并覆盖。重新运行清单和测试，确认异常未被误消除。
