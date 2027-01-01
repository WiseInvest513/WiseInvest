import { getArticleTag } from "@/lib/article-learning-catalog";
import { facetGuides, findGuides } from "./discovery";
import { entryLessons, exactSubject, findLessons, matchCourses } from "./learning";

// Recognise a learning stage independently of the subject. Specific product,
// market, delay and quotation lookups stay in the original specialised search.
const beginning = /入门|新手|小白|初学|起步|学起|零(?:基础|经验)|从[零0]|0[~至到-]1|第一次|头一回|第一步|没(?:有)?(?:接触|买|玩|投|学)过|刚接触|从哪|开始|入手|(?:想|怎么|如何)(?:学|玩|买|投资|炒)/;
const specific = /财报|持仓|收益|行情|回撤|溢价|手续费|限购|定投|合约|购汇|卖出|提现|出金|资金地图|到账|回款|附言|同名|收款人|失败|被拒|保证金|K线|买入价|期权链|行权|密码|加密文件|加密算法|[0-9]{4}/i;
const broker = /券商|证券公司|(?:证券|美股|港股|股票)[账帐][户号]/;
const movement = /入金|转回|汇回|转出|汇款|转账|转钱|打钱|汇钱|存钱|电汇|转[到至给进向入]|汇[到至给进向入]|打[到至给进入]|存[到进入]|划[到至给入]/;
function brokerDirection(text: string) {
  const target = broker.exec(text);
  if (!target || !movement.test(text)) return;
  const before = text.slice(0, target.index);
  const after = text.slice(target.index + target[0].length);
  if (/转回|汇回|转出|汇出到|转走|取回|提款|(?:转账?|转钱|汇款?|打钱)(?:到|至|给)/.test(after)
    || /(?:从|由)(?:境外|海外|美股|我的)?$/.test(before)) return "out";
  return "in";
}

// A stage alone is not a subject. Do not pick a product by a weak body match.
function stageOnly(text: string) {
  return !text.replace(new RegExp(beginning, "g"), "")
    .replace(/自己|请问|应该|可以|如何|怎么|什么|想要|一个|我是?|这个|完全|不懂|投资|学习|一下|[的了要想先做学个呢啊呀是]|\p{P}/gu, "");
}

export function readingIntent(query: string, limit: number) {
  const text = query.normalize("NFKC").replace(/\s+/g, "");
  if (specific.test(text) || /[「“"]/.test(text) || /[a-z]{2}/i.test(text.replace(/ETF|crypto/gi, ""))) return;
  const courses = matchCourses(text);
  const needsStart = (!!exactSubject(text) || beginning.test(text)) && !/(?:开户|注册).{0,6}(?:流程|申请|材料|步骤|证明|条件)|纳指|纳斯达克|标普|比特币|稳定币|期货|场外|认购|合规|监管|税务/.test(text);
  const direction = brokerDirection(text);
  if (direction === "out") return { withdrawal: true } as const;
  const deposit = direction === "in";
  if (!deposit && !courses.length && needsStart && stageOnly(text)) return {
    needsTopic: true, guides: [], lessons: [], browse: [{ kind: "directory" }],
  };
  const order = /下单|委托|订单/.test(text);
  if (!deposit && (!needsStart || !courses.length)) return;
  const guides: ReturnType<typeof facetGuides> = [];
  const browse: { kind: "directory"; collection: string }[] = [];
  // Match an action to a recipient, irrespective of the sender's vocabulary.
  if (deposit) {
    const tag = getArticleTag("topic-brokers");
    if (!tag) return;
    guides.push(...facetGuides(tag.name, ["task-fund"], 1));
    browse.push({ kind: "directory", collection: "tag:" + tag.id });
    // Account instructions alone cannot establish whether the source of
    // funds is eligible. Surface the actual passage, never infer a route.
    if (/境内|国内|内地|大陆/.test(text)) {
      const context = findGuides("购汇 境外证券", 4).find(g =>
        g.matchText?.includes("购汇") && g.matchText.includes("境外证券") && !guides.some(x => x.id === g.id));
      if (context) guides.push(context);
    }
  }
  if (needsStart) for (const c of courses) {
    guides.push(...facetGuides(c.subject, order ? ["task-trade"] : ["task-plan", "task-learn"], 2));
    browse.push({ kind: "directory", collection: "course:" + c.path.split("/").pop() });
  }
  const lessons = deposit ? findLessons("券商 入金", 2) : order ? findLessons(courses[0].subject + " 订单", 1)
    : entryLessons(courses, Math.min(3, limit));
  if (!guides.length && !lessons.length) return;
  return { guides, lessons: lessons.slice(0, limit), browse, deposit, start: !deposit && !order };
}
