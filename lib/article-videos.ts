import { videoData } from "./public-videos";

// Reviewed excerpts only. Both times are seconds from the beginning of the
// original upload. Never promote a channel sync candidate automatically.
export const chapterVideos = [
  {
    articleId: "kraken-guide",
    heading: "一、Kraken Pro 从哪里开始？",
    after: "这篇使用 **Kraken Pro**",
    youtubeId: "_Njgg0kGZl8", start: 0, end: 231,
    title: "Kraken 和 Kraken Pro 怎么选？",
    note: "看各款应用的分工。可用服务取决于注册地区。",
  },
  {
    articleId: "tokenized-us-stocks",
    heading: "二、和在券商或 BIT 买到的真美股差在哪？",
    after: "所以，**链上美股是哪个平台**",
    youtubeId: "AcAUIluoNC8", start: 270, end: 388,
    title: "股票、股票代币与永续合约",
    note: "对照上表看持有人权利，尤其留意分红和投票权。",
  },
  {
    articleId: "qqq-buying-walkthrough",
    heading: "买入页这四项，提交前看一遍",
    after: "比如每个月投入",
    youtubeId: "DUE_PZ6KoFQ", start: 148, end: 351,
    title: "支付宝买纳指基金的操作步骤",
    note: "片中演示境内基金，限购金额和费率看当天的订单页。",
  },
  {
    articleId: "bit-account-guide",
    heading: "第二步：居住地址及地址证明",
    after: "地址证明应显示申请人姓名和居住地址",
    youtubeId: "7r7mqYG_Wus", start: 271, end: 325,
    title: "BIT 开户时的地址证明",
    note: "对照填写位置，材料种类和有效期看当前申请页。",
  },
  {
    articleId: "easyclaw-ai-research-system",
    heading: "六、怎样用自然语言条件建立一个研究池？",
    after: "所以我在最后特意加了一句",
    youtubeId: "qXoWBXZ3Y0E", start: 490, end: 755,
    title: "把筛选条件写给 EasyClaw",
    note: "重点看提问方式，片中的公司名单和估值是当时的结果。",
  },
  {
    articleId: "zhongan-register",
    heading: "二、众安银行怎么开户？",
    after: "**12、** 提交后返回 App 核对申请状态",
    youtubeId: "C38zcwH7dNI", start: 277, end: 456,
    title: "众安银行 App 开户流程",
    note: "画面供核对步骤，访港开户资格和材料请查银行最新要求。",
  },
  {
    articleId: "safepal-za-ibkr-funding",
    heading: "第三步：在盈透查看资金可用状态",
    after: "到这一步，两端记录才连起来",
    youtubeId: "VKxROmFRFiE", start: 518, end: 658,
    title: "众安汇款到盈透的操作顺序",
    note: "这是 6 月的另一次演示。收款账号和附言请用自己本次的盈透指令。",
  },
  {
    articleId: "giffgaff-guide",
    heading: "三、注册开卡",
    after: "下面沿用**网页端**操作截图",
    youtubeId: "EQ2bNF9ziPc", start: 216, end: 423,
    title: "在网页激活 giffgaff SIM 卡",
    note: "看激活码和账号填写位置，套餐和充值金额以官网当日显示为准。",
  },
] as const;

export function getArticleVideo(articleId: string) {
  const clip = chapterVideos.find(item => item.articleId === articleId);
  if (!clip) return;
  const source = videoData.find(item => item.youtubeId === clip.youtubeId);
  if (source) return { ...clip, date: source.date, href: `${source.youtubeLink}&t=${clip.start}s` };
}

export type ArticleClip = NonNullable<ReturnType<typeof getArticleVideo>>;
