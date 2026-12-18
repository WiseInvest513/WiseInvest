export type WitnessBank = {
  code: string;
  name: string;
  account: string;
  assets: string;
  fee: string;
  published: string;
  check: string;
  source: string;
  locator: string;
  locations: Record<string, string[]>;
};

// City and branch leads from the WITNESS directory. An empty list deliberately
// means city-level information only. Neither list certifies acceptance.
export const banks: WitnessBank[] = [
  {
    code: "hsbc", name: "汇丰银行", account: "卓越理财",
    assets: "50 万元", fee: "见证费约 500–800 元",
    published: "可预约香港开户，由专人协助递交材料。内地核验需事先确认。",
    check: "核对两地卓越理财的结存和月费条件。HSBC One 的规则不同。",
    source: "https://www.hsbc.com.cn/zh-cn/premier/",
    locator: "https://www.hsbc.com.cn/branch-finder/",
    locations: {
      北京: ["中粮广场支行", "北京分行", "启皓中心支行", "融科资讯中心支行"],
      上海: ["商城支行", "香港广场支行", "徐家汇中心支行", "联洋支行", "古北路支行", "中山公园支行"],
      广州: ["花园酒店支行", "天河城支行", "国际金融中心支行"],
      深圳: ["香格里拉支行", "福田中心区支行", "深圳湾支行"],
      大连: ["柏威年支行"], 南京: ["新街口支行"],
      天津: [], 青岛: [], 沈阳: [], 哈尔滨: [], 杭州: [], 宁波: [], 苏州: [], 无锡: [], 昆山: [],
      厦门: [], 武汉: [], 郑州: [], 长沙: [], 西安: [], 成都: [], 重庆: [], 唐山: [], 昆明: [],
    },
  },
  {
    code: "scb", name: "渣打银行", account: "优先理财",
    assets: "50 万元", fee: "见证费约 800 元",
    published: "办理签字见证，须持目的地 90 天以上的长期合法居留签证。",
    check: "说明目的地和签证类型，确认适用的见证人、文件及递交方式。",
    source: "https://www.sc.com/cn/international-banking-new/",
    locator: "https://www.sc.com/cn/atms-and-branches-details/",
    locations: {
      北京: ["环球金融中心支行", "燕莎中心支行", "亚运村支行", "华贸支行", "国贸支行", "中关村支行", "东方广场支行", "东直门支行", "永定门支行"],
      上海: ["虹桥支行", "古北支行", "静安支行", "浦西支行", "徐家汇支行", "南京西路支行", "新天地支行", "城建国际支行", "陆家嘴支行", "闵行支行"],
      广州: ["天河支行", "珠江新城支行"], 佛山: ["佛山分行"],
      深圳: ["卓越支行", "罗湖支行", "华润城支行", "深圳湾支行", "太子路支行"],
      珠海: ["珠海分行", "珠海九洲支行"], 天津: ["天津友谊路", "天津凯德国贸"], 重庆: ["重庆金开支行", "重庆江北嘴支行"],
      杭州: [], 宁波: [], 厦门: [], 南京: [], 青岛: [], 沈阳: [], 成都: [], 福州: [], 武汉: [], 长沙: [], 郑州: [], 西安: [], 大连: [],
    },
  },
  {
    code: "bea", name: "东亚银行", account: "显卓理财",
    assets: "50 万元", fee: "曾有免见证费方案",
    published: "申请香港显卓理财账户，可在内地指定分行签署开户文件。",
    check: "核实本人证件、居留文件要求和指定分行，以及账户文件能否邮寄。",
    source: "https://www.hkbea.com.cn/PersonalBusiness/CrossBoundary/OpportunitiesInMainland/202401/t20240112_17100.shtml",
    locator: "https://www.hkbea.com.cn/resources/BranchNetwork/BaiduMap/index.shtml",
    locations: {
      北京: ["朝阳望京支行", "中关村支行", "金融街支行"],
      上海: ["浦西支行", "天山支行", "新天地支行", "徐家汇支行", "静安支行"],
      广州: ["南沙支行", "珠江新城支行", "江南西支行"], 佛山: ["佛山支行", "顺德支行"],
      肇庆: ["肇庆支行"], 揭阳: ["揭阳支行"], 东莞: ["东莞支行"], 汕头: ["汕头支行"],
      深圳: ["福田支行", "罗湖支行", "南山支行", "深圳湾支行", "福田口岸支行"],
      珠海: ["横琴支行", "珠海拱北支行"], 中山: ["中山支行"], 江门: ["江门支行"],
      沈阳: [], 哈尔滨: [], 大连: [], 天津: [], 石家庄: [], 济南: [], 青岛: [], 杭州: [], 南京: [], 合肥: [],
      苏州: [], 厦门: [], 福州: [], 武汉: [], 长沙: [], 郑州: [], 重庆: [], 成都: [], 西安: [], 乌鲁木齐: [], 南昌: [], 昆明: [], 宁波: [],
    },
  },
  {
    code: "hang-seng", name: "恒生银行", account: "优越理财家庭账户",
    assets: "50 万元", fee: "见证费需询价",
    published: "合资格客户可邀最多 3 位直系家人共享内地礼遇。香港账户须单独申请。",
    check: "先问当地是否提供个人银行服务，再核对香港账户见证资格及关系证明。",
    source: "https://www.hangseng.com.cn/zh-cn/greater-china/",
    locator: "https://www.hangseng.com.cn/zh-cn/contact-us/",
    locations: {
      北京: ["北京分行", "北京西城支行", "北京国贸支行"],
      上海: ["上海分行", "上海自贸试验区支行", "上海环贸广场支行", "上海古北支行", "上海浦东嘉里城支行", "上海中山公园支行"],
      广州: ["广州分行", "广州中信广场支行"], 深圳: ["深圳分行", "深圳后海支行", "深圳罗湖支行"], 东莞: ["东莞分行"],
      南京: [], 杭州: [], 宁波: [], 福州: [], 厦门: [], 天津: [], 济南: [], 昆明: [], 成都: [],
    },
  },
  {
    code: "dbs", name: "星展银行", account: "丰盛理财",
    assets: "100 万元", fee: "见证费约 500 元",
    published: "提供香港和新加坡开户签字见证，预约时另有证件和长期签证要求。",
    check: "丰盛理财存款与投资的月内日均余额须持续达到等值人民币 100 万元，另查签证有效期。",
    source: "https://www.dbs.com.cn/treasures-sc/treasures-banking-privileges.page",
    locator: "https://www.dbs.com.cn/index-sc/locator.page",
    locations: { 北京: [], 上海: [], 深圳: [], 广州: [] },
  },
];

export const cities = [...new Set(banks.flatMap(bank => Object.keys(bank.locations)))].sort(
  (a, b) => a.localeCompare(b, "zh-Hans-u-co-pinyin"),
);

export function lookup(bank?: string, city?: string) {
  return banks.filter(item => !bank || item.code === bank).flatMap(item => {
    const rows = Object.entries(item.locations).filter(([name]) => !city || city === name);
    if (!rows.length) return [];
    return [{
      bank: item,
      named: rows.filter(([, branches]) => branches.length),
      cityOnly: rows.filter(([, branches]) => !branches.length).map(([name]) => name),
    }];
  });
}
