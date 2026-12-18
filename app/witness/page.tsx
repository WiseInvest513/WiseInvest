import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, ChevronDown, ChevronRight, ClipboardCheck, FileCheck2,
  FileSignature, IdCard, Info, Landmark, MapPin, MessageCircle, MessagesSquare, RotateCcw, Search,
} from "lucide-react";
import { Harbour } from "./harbour";
import { BankComparison, BankMark } from "./bank-comparison";
import { EditorialSurface } from "@/components/editorial-surface";
import { WitnessSectionLinks } from "@/components/witness-entry";
import { getArticleListCover } from "@/lib/article-covers";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { banks, cities, lookup } from "./banks";
import { WitnessContact } from "./witness-contact";
import styles from "./witness.module.css";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const url = siteConfig.url("/witness");
const title = "内地见证开户指南｜香港银行申请条件与网点查询";
const description = "不方便赴港时，按城市查询汇丰、渣打、东亚、恒生和星展的内地网点记录，对照银行公开条件、渠道费用、预约材料和见证流程。";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
    robots: { index: !filtered, follow: true },
  };
}

const steps = [
  [MessagesSquare, "确认资格与预约", "说明开户用途和账户类型，核对见证资格，约好网点与时间。"],
  [IdCard, "本人到指定网点", "按清单带齐证件和证明，问清月费和资产计算方式。"],
  [FileSignature, "完成见证并递交", "核验身份并签署文件。若需律师见证，先核实资格与收费。"],
  [FileCheck2, "跟进银行审核", "保留回执，向开户行查进度和补件通知，核对资产留存条款。"],
  [BadgeCheck, "获批后启用账户", "核对姓名和账户类型，按通知激活，再查转账限额与费用。"],
] as const;

const questions = [
  ["见证开户和直接赴港开户有什么区别？", "见证路径允许符合条件的人在指定地点核验和签署资料。它改变了申请地点和材料交接方式，账户类别、功能与费用仍要向开户行逐项核对。"],
  ["没有护照或港澳通行证可以申请吗？", "先向银行说明持有哪些证件、申请哪个地区。部分路径还要核对长期签证和地址证明，仅凭内地身份证无法判断是否符合要求。"],
  ["存满 50 万元三个月后可以取出吗？", "先看书面条款中的计息方式、到期日和客户等级要求。取款可能改变日均余额、月费或优惠资格。各家方案没有统一的三个月期限。"],
  ["可以同时申请香港和新加坡账户吗？", "先向银行确认两个地区是否都受理你的申请。各地会分别核实用途、资料和资格，一地获批不意味着另一地自动开通。"],
  ["本人要到场几次？", "请网点确认面签、补件和领卡是否都要本人到场，以及哪些环节可以线上完成。即使有视频见证，仍可能需要到指定网点。"],
  ["办理前要核对哪些费用？", "分开询问一次性见证费、寄送费和后续账户管理费。要求写明收费主体、凭证及未获批时的退款条件，切勿向个人转入用于证明资产的资金。"],
];

// Use the same native fragment link on both return paths so Back restores
// the original section even after the reader switches between page anchors.
const bankPerkHref = "/perk/bank#witness-account";
const guideIds = ["wise-witness-guide", "jianzheng", "hk-bank-comparison", "bank-account-preparation"];

function OfficialLink({ href, label }: { href: string; label: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={styles.external}>
    {label}<ArrowUpRight size={15} aria-hidden />
  </a>;
}

const regions = [
  ["华南", "广州 深圳 佛山 东莞 珠海 中山 江门 肇庆 汕头 揭阳"],
  ["华东", "上海 杭州 南京 苏州 宁波 无锡 昆山 厦门 福州 南昌 合肥 济南 青岛"],
  ["华北", "北京 天津 石家庄 唐山"],
  ["华中", "武汉 长沙 郑州"],
  ["西南", "成都 重庆 昆明"],
  ["东北", "沈阳 大连 哈尔滨"],
  ["西北", "西安 乌鲁木齐"],
];

function cityLink(city: string) {
  return "/witness?city=" + encodeURIComponent(city) + "#locator";
}

function CityDirectory() {
  return (
    <div className={styles.regions} aria-label="按地区选择城市" role="group">
      {regions.map(([area, names]) => <div key={area}>
        <h3>{area}</h3>
        <div>{names.split(" ").map(name => (
          <a key={name} href={cityLink(name)}>{name}</a>
        ))}</div>
      </div>)}
    </div>
  );
}

function Locator({ bank, city, showAll }: { bank: string; city: string; showAll: boolean }) {
  const results = lookup(bank, city);
  const selected = banks.find(item => item.code === bank);
  const filtered = Boolean(bank || city || showAll);
  const resultTitle = selected
    ? selected.name + " · " + (city || Object.keys(selected.locations).length + " 个城市有记录")
    : (city || "全部城市") + " · " + results.length + " 家银行有记录";
  const total = banks.reduce((count, item) => count + Object.values(item.locations).flat().length, 0);
  return <section id="locator" className={styles.panel} aria-labelledby="locator-title">
    <header className={styles.sectionHead}>
      <h2 id="locator-title"><span aria-hidden>02</span>内地网点查询</h2>
      <span className={styles.tally}>已收录 <b>{cities.length}</b> 个城市 · <b>{total}</b> 条具名网点记录</span>
    </header>
    <form className={styles.form} action="/witness#locator" method="get" autoComplete="off" role="search" aria-label="查询内地网点">
      <label>
        <Landmark size={18} aria-hidden />
        <select autoComplete="off" name="bank" aria-label="银行" defaultValue={bank}>
          <option value="">全部银行</option>
          {banks.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden />
      </label>
      <label>
        <MapPin size={18} aria-hidden />
        <select autoComplete="off" name="city" aria-label="所在城市" defaultValue={city}>
          <option value="">全部城市</option>
          {cities.map(name => <option key={name}>{name}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden />
      </label>
      <button type="submit"><Search size={17} aria-hidden />查询网点</button>
    </form>
    <p className={styles.notice}><Info size={16} aria-hidden />历史记录仅供查找，出发前请向银行确认具体支行是否受理个人见证申请。</p>
    {!filtered ? <CityDirectory /> : <>
      <div className={styles.resultHead}>
        <strong>{resultTitle}</strong>
        <a href="/witness#locator"><RotateCcw size={14} aria-hidden />清空筛选</a>
      </div>
      {results.map(({ bank: item, named, cityOnly }) =>
        <article className={styles.result} key={item.code}>
          <h3><BankMark code={item.code} />{item.name}</h3>
          <div className={styles.branches}>
            {named.map(([name, branches]) => <div key={name}>
              <strong>{city ? branches.length + " 条记录" : name}</strong>
              <ul>{branches.map(branch => <li key={branch}>{branch}</li>)}</ul>
            </div>)}
            {!!cityOnly.length && <p><b>仅有城市记录</b>{!city && cityOnly.join("、") + "。"}暂无具体支行名称，请向银行查询。</p>}
            {item.code === "hang-seng" && (!city || ["南京", "宁波", "厦门"].includes(city)) &&
              <p>恒生官网将南京、宁波、厦门分行列为仅提供商业银行服务。个人业务请先咨询其他网点。</p>}
          </div>
          <OfficialLink href={item.locator} label={item.name.slice(0,2) + "官网查网点"} />
        </article>)}
      {!results.length && selected && <div className={styles.empty}>
        <p>暂未收录{selected.name}在{city}的网点。可换个城市，或直接向银行核实。</p>
        <a href={cityLink(city)}>查看{city}其他银行<ArrowRight size={15} aria-hidden /></a>
        <OfficialLink href={selected.locator} label={selected.name + "官网查网点"} />
      </div>}
    </>}
  </section>;
}

export default async function WitnessPage({ searchParams }: Props) {
  const params = await searchParams;
  const bank = banks.find(item => item.code === params.bank)?.code ?? "";
  const city = cities.find(name => name === params.city) ?? "";
  const articles = getAllArticles().filter(item => guideIds.includes(item.id))
    .sort((a, b) => guideIds.indexOf(a.id) - guideIds.indexOf(b.id));
  const trail = [["首页", "/"], ["银行卡福利", bankPerkHref], ["见证开户", "/witness"]];
  const schema = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", name, position: i + 1, item: siteConfig.url(path) })),
  };

  return <EditorialSurface section="perks">
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className={styles.mast}>
        <div className={styles.frame}>
          <div className={styles.topbar}>
            <nav className={styles.crumbs} aria-label="面包屑">
              <a href={bankPerkHref}><ArrowLeft size={16} aria-hidden />银行卡福利</a>
              <span aria-current="page">见证开户</span>
            </nav>
            <WitnessSectionLinks className={styles.links} />
          </div>
          <div className={styles.intro}>
            <div className={styles.lead}>
              <div className={styles.kicker} lang="en">WISE WITNESS</div>
              <h1>香港银行<span>见证开户</span></h1>
              <p>暂时不便赴港？符合条件的申请人可在内地指定网点<br />核验身份、签署文件，再由香港开户行审批。</p>
              <div className={styles.actions}>
                <a className={styles.gold} href="#locator"><MapPin size={18} aria-hidden />查询内地网点</a>
                <a className={styles.outline} href="#contact"><MessageCircle size={18} aria-hidden />个人微信咨询</a>
              </div>
            </div>
            <Harbour />
          </div>
        </div>
      </header>
      <div className={styles.frame}>
        <BankComparison />
        <Locator key={bank + city} bank={bank} city={city} showAll={params.bank === "" && params.city === ""} />
        <section id="process" className={styles.panel}>
          <header className={styles.sectionHead}>
            <h2><span aria-hidden>03</span>见证申请流程</h2>
            <a href="#contact" className={styles.external}>咨询办理路径<ArrowRight size={16} aria-hidden /></a>
          </header>
          <ol className={styles.steps}>
            {steps.map(([Icon, name, detail]) => (
              <li key={name}>
                <span><Icon size={21} aria-hidden /></span><h3>{name}</h3><p>{detail}</p>
              </li>
            ))}
          </ol>
          <div className={styles.reminder}>
            <strong><ClipboardCheck size={17} aria-hidden />预约前先问清</strong>
            <span>证件和签证是否符合要求？</span>
            <span>哪家支行受理，要带哪些原件？</span>
            <span>谁收见证费，未获批如何退费？</span>
          </div>
        </section>
        <div className={styles.columns}>
          <section id="faq" className={styles.panel}>
            <h2><span aria-hidden>04</span>常见问题</h2>
            {questions.map(([q, answer]) => <details key={q} className={styles.faq}>
              <summary>{q}<ChevronDown size={17} aria-hidden /></summary><p>{answer}</p>
            </details>)}
          </section>
          <WitnessContact />
        </div>
        <section className={styles.panel}>
          <header className={styles.sectionHead}>
            <h2><span aria-hidden>05</span>开户与材料准备教程</h2>
            <a href={bankPerkHref} className={styles.external}>返回银行卡福利<ArrowRight size={16} aria-hidden /></a>
          </header>
          <div className={styles.guides}>
            {articles.map(article => {
              const cover = getArticleListCover(article.id);
              return <a className={styles.guide} key={article.id} href={getArticleRoute(article)}>
                {cover && <Image src={cover} width={160} height={90} alt="" unoptimized />}
                <span>{article.title}</span><ChevronRight size={16} aria-hidden />
              </a>;
            })}
          </div>
        </section>
      </div>
    </div>
  </EditorialSurface>;
}
