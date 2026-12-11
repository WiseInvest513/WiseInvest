import { Check, Download, Landmark, MessageSquareText, Smartphone, Wifi } from "lucide-react";
import styles from "@/app/crypto/crypto-learning.module.css";
import { LearningLesson, LearningLink, LearningPage, learningMetadata, type LearningPageContent } from "@/app/learning-page";
import { getArticleRoute } from "@/lib/article-routes";
import { getSeriesOverviewHref } from "@/lib/article-series";
import { getCategoryHref } from "@/lib/article-taxonomy";
import { overseasLearningHref } from "@/lib/topic-learning";

export const metadata = learningMetadata(
  overseasLearningHref,
  "个人出海准备｜海外 App 下载、登录验证与旅行 eSIM",
  "海外 App 下载好了，手机能上网却收不到验证码？按应用商店、账号绑定号码、短信能力和账号恢复逐项排查，再区分旅行流量与境外开户的准备事项。",
);

const content = {
  href: overseasLearningHref,
  breadcrumb: "出海准备",
  title: <>海外 App <span className="whitespace-nowrap">登录不了？</span></>,
  answer: <>找不到应用，先查<strong>官方下载入口、商店地区和机型</strong>。能打开应用却收不到验证码，查<strong>账号绑定的号码和这条线路的短信能力</strong>。仅含数据的旅行 eSIM 负责联网。短信仍然发到绑定的号码，你也可以查看平台是否提供其他验证方式。</>,
  roles: [
    { label: "应用", explanation: "从哪里下载，设备能不能安装" },
    { label: "账号", explanation: "用什么登录，收不到验证码怎样恢复" },
    { label: "线路", explanation: "哪张卡上网，哪个号码收短信" },
  ],
  diagram: {
    title: <><span>能上网</span>，收不到验证码？</>,
    caption: "假设你在旅途中打开订房 App，手机能查地图，但登录短信迟迟没到。",
    steps: [
      { title: "确认应用能打开", location: "官方商店 · 订房 App", icon: Download, tone: "blue", field: "应用状态", value: "已安装", statusIcon: Check, explanation: "应用能进入登录页，接下来查看这一步要求的验证方式。" },
      { title: "看验证码发给谁", location: "应用内 · 登录验证", icon: MessageSquareText, tone: "orange", field: "接收号码", value: "尾号 27", explanation: "登录页显示验证码发往尾号 27。这是你出发后没有启用的原号码。" },
      { title: "区分上网与收短信", location: "运营商 · 旅行套餐", icon: Wifi, tone: "green", field: "套餐类型", value: "仅数据", explanation: "旅行 eSIM 给手机提供了数据连接。登录短信仍要通过尾号 27 的线路接收。" },
    ],
    note: "先确认尾号 27 是否仍由你使用，以及这条线路在目的地能否收短信。",
  },
  actions: [
    { label: "排查短信验证", href: "#login-check" },
    { label: "检查 App 与流量", href: "#app-and-data" },
  ],
  next: {
    description: "按需要继续查准备总览、账号注册，以及手机号和旅行上网教程。",
    links: [
      { label: "出海准备总览", href: getArticleRoute({ id: "overseas-start" }) },
      { label: "出海教程路线", href: getSeriesOverviewHref("overseas") },
      { label: "出海准备与通信文章", href: getCategoryHref("cross-border-preparation") },
    ],
  },
} satisfies LearningPageContent;

const loginChecks = [
  { stage: "看号码", title: "登录页显示的尾号，还是你的现用号码吗？", explanation: "打开仍登录的旧手机或浏览器，到账号安全设置核对绑定号码和恢复邮箱。若要换号，趁原号码仍可用，通过应用自己的设置完成修改，再核对新号码是否保存成功。" },
  { stage: "试短信", title: "号码没变，先试一条普通短信", explanation: "检查原号线路是否启用，让熟人给原号发一条运营商短信。普通短信也收不到，先向运营商核对目的地的漫游和短信服务。普通短信能收，再查平台是否支持这个区号、页面是否提示等待，或是否提供其他验证方式。" },
  { stage: "找回", title: "原号码用不了，走应用的官方恢复流程", explanation: "在仍登录的设备上查看是否已设恢复邮箱、备用验证码或其他验证方法。保留这台设备上的登录状态。若已全部退出，用应用提供的找回入口或官方客服处理，具体方式和等待时间以该服务为准。" },
] as const;

export default function OverseasLearningPage() {
  return (
    <LearningPage content={content}>
      <LearningLesson id="login-check" title="收不到登录验证码，先查这三处" icon={MessageSquareText} tone="orange">
        <p className={styles.lead}>收到注册邮件、连上互联网、收到手机短信，分别依赖邮箱、数据连接和对应号码的短信服务。从登录页显示的接收方式开始排查。</p>
        <ol className={styles.checks}>
          {loginChecks.map(({ stage, title, explanation }) => (
            <li key={stage}>
              <span className={styles.checkStage}>{stage}</span>
              <div><h3>{title}</h3><p>{explanation}</p></div>
            </li>
          ))}
        </ol>
        <div className={styles.readMore}>
          <LearningLink href={getArticleRoute({ id: "google-id" })}>看 Google 账号验证与安全设置</LearningLink>
          <LearningLink href="https://support.google.com/accounts/answer/183723?hl=zh-Hans">Google 官方恢复信息设置</LearningLink>
        </div>
      </LearningLesson>

      <LearningLesson id="app-and-data" title="出发前，怎样检查应用和旅行 eSIM？" icon={Smartphone} tone="blue">
        <p className={styles.lead}>拿出你会带走的那部手机，提前打开一遍要用的 App。再按行程核对一条可用的联网线路，以及登录需要的邮箱或手机号。</p>
        <div className={styles.custody}>
          <div>
            <h3><Download size={18} aria-hidden="true" />先查应用能否安装</h3>
            <p>从服务官网点进官方商店，核对当前地区是否上架、设备和系统是否兼容。能下载安装后，继续确认服务支持你的使用地区和验证方式。如果有官方网页版，可以提前试一遍。</p>
          </div>
          <div>
            <h3><Wifi size={18} aria-hidden="true" />再查套餐负责什么</h3>
            <p>准备旅行 eSIM 时，先查设备与运营商兼容性，再看覆盖地、有效期从何时开始、是否包含语音和短信。选择仅数据方案时，另行确认原号是否能在目的地接收短信。</p>
          </div>
        </div>
        <p className={styles.note}><strong>出发前试一次。</strong> 打开应用或官方网页版，检查恢复邮箱能收信、绑定号码能接收普通短信，并记下旅行套餐的启用时间。</p>
        <div className={styles.readMore}>
          <LearningLink href={getArticleRoute({ id: "AppleID" })}>看 Apple 账号与商店地区教程</LearningLink>
          <LearningLink href={getArticleRoute({ id: "overseas-mobile-basics" })}>看手机号与 eSIM 怎么选</LearningLink>
          <LearningLink href="https://support.apple.com/zh-cn/118227">Apple 官方旅行 eSIM 说明</LearningLink>
        </div>
      </LearningLesson>

      <LearningLesson id="bank-and-broker" title="准备境外银行账户或给券商入金？" icon={Landmark} tone="green">
        <p className={styles.lead}>先确认银行账户要用于收付款、换汇还是券商入金，再按用途核对材料和账户资格。如果要入金，在自己的券商账户里查本次收款资料、接受的币种和汇款人要求，确认银行一端也支持该方式。转账后，分别看银行汇出记录和券商入账记录。</p>
        <div className={styles.readMore}>
          <LearningLink href={getArticleRoute({ id: "bank-account-preparation" })}>看境外银行开户准备清单</LearningLink>
          <LearningLink href={getArticleRoute({ id: "bank-broker-funding-details" })}>看券商入金资料怎么核对</LearningLink>
        </div>
      </LearningLesson>
    </LearningPage>
  );
}
