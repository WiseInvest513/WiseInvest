# 入金与转账教学图

`render.cjs` 从本目录读取三张模型生成的原图，在项目根目录执行 `node assets/source-images/crypto-transfer-lessons/render.cjs` 即可重新导出网页使用的 9 张 WebP。脚本嵌入仓库的原始 Wise 签名；算式、图形、标签独立排版以便逐项校对。

三张概念插图使用内置 ImageGen。风格参考为 wise-editorial-3d 的 wallet.png、certificate.png。提示采用暖白摄影棚、深蓝皮革或纸质实物、少量香槟金、横幅、完整物件、右上角留白。下列三项分别指定主体与所解释的关系。

- **fee-pockets.png** 同一只打开的钱包有两个清晰独立的夹层，分别露出 USDT 与 ETH，供普通以太坊钱包的代币账与费用账示意使用。
- **tag-role.png** 一封带标签的信进入共享投递口，下方分往两个接收槽，说明共用地址场景中 Memo 的认领作用。
- **matched-receipts.png** 一发一收两份凭据各有同样的彩色识别标识，放大镜同时覆盖两份，说明用实际交易身份配对。图内不提供可用地址或哈希。
