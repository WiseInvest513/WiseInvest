"""Reproducible teaching figures. No market data fetching; reviewed fixed-period inputs below.
Run from repository root: MPLCONFIGDIR=/private/tmp/wise-mpl python3 docs/earnings-reading/render-charts.py
Then node docs/earnings-reading/brand-revision-images.cjs.
"""
from pathlib import Path
import json, csv
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

FONT='/System/Library/Fonts/PingFang.ttc'
fm.fontManager.addfont(FONT)
plt.rcParams.update({'font.family':fm.FontProperties(fname=FONT).get_name(), 'axes.unicode_minus':False,
 'font.size':13, 'text.color':'#24394f','axes.labelcolor':'#536679','xtick.color':'#536679','ytick.color':'#536679',
 'axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False,'axes.spines.bottom':False})
NAVY='#263b54'; GOLD='#c3a16c'; BLUE='#7795ad'; MUTED='#77838d'; TEAL='#397b75'; RED='#af6653'; BG='#faf8f2'; GRID='#e7e3d9'
OUT=Path('assets/source-images/earnings-reading'); OUT.mkdir(exist_ok=True,parents=True)
MAN=[]
MS='https://www.microsoft.com/en-us/Investor/earnings/FY-2026-Q1/'
MU='https://investors.micron.com/news/press-release/2025/Micron-Technology-Inc--Reports-Results-for-the-Fourth-Quarter-and-Full-Year-of-Fiscal-2025-09-23-2025/default.aspx'
MU3='https://investors.micron.com/news/press-release/2025/Micron-Technology-Inc--Reports-Results-for-the-Third-Quarter-of-Fiscal-2025-06-25-2025/default.aspx'
MU2='https://investors.micron.com/news/press-release/2025/Micron-Technology-Inc--Reports-Results-for-the-Second-Quarter-of-Fiscal-2025-03-20-2025/'
NV='https://www.sec.gov/Archives/edgar/data/1045810/000104581025000230/nvda-20251026.htm'
NVP='https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2026'
AV='https://investors.broadcom.com/node/63716/pdf'
AVK='https://www.sec.gov/Archives/edgar/data/1730168/000173016825000121/avgo-20251102.htm'
FUND='https://99fund.com/upload/20251027/202510271761551898422.pdf'
def canvas(title,sub,foot):
 f=plt.figure(figsize=(12.8,7.2),dpi=150,facecolor=BG)
 f.text(.055,.925,title,fontsize=22,weight='bold',va='top')
 f.text(.055,.855,sub,fontsize=12,va='top',color=MUTED)
 f.text(.055,.052,foot,fontsize=10,color=MUTED)
 f.add_artist(plt.Line2D([.055,.945],[.105,.105],transform=f.transFigure,color=GRID,lw=1))
 return f

def axat(f,rect):
 a=f.add_axes(rect,facecolor=BG); a.set_axisbelow(True); a.grid(axis='y',color=GRID,linewidth=.8);a.tick_params(length=0,pad=9);return a

def save(f,name,data,sources,kind='official-data'):
 p=OUT/(name+'-plot.png');f.savefig(p,dpi=150,facecolor=BG);plt.close(f)
 payload={'id':name,'kind':kind,'sources':sources,'data':data}
 (OUT/'data'/f'{name}.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
 MAN.append({'id':name,'kind':'body','original':str(p),'engine':'Matplotlib','sourceData':str(OUT/'data'/f'{name}.json'),'sources':sources,'classification':kind})

def bars(a,labels,values,colors=None,fmt='.2f',suffix='',ylim=None):
 b=a.bar(np.arange(len(values)),values,color=colors or NAVY,width=.54,zorder=3)
 a.set_xticks(np.arange(len(values)),labels)
 lo=min(0,min(values));hi=max(values);span=hi-lo or 1
 a.set_ylim(*(ylim or (lo-span*.2 if lo<0 else 0,hi+span*.27)))
 a.axhline(0,color=GRID,lw=1)
 for r,v in zip(b,values):a.text(r.get_x()+r.get_width()/2,v+span*.025 if v>=0 else v-span*.035,format(v,fmt)+suffix,ha='center',va='bottom' if v>=0 else 'top',fontsize=15,weight='bold')
 return b

def waterfall(name,title,sub,labels,values,totals,foot,sources,kind='official-data'):
 f=canvas(title,sub,foot);a=axat(f,[.075,.23,.86,.53]);current=0; levels=[]
 for i,(label,v) in enumerate(zip(labels,values)):
  if i in totals:bottom=0;height=v;current=v;color=NAVY
  else:bottom=current if v>=0 else current+v;height=abs(v);current+=v;color=TEAL if v>=0 else GOLD
  a.bar(i,height,bottom=bottom,width=.64,color=color,zorder=3)
  end=bottom+height;levels.append(end)
  a.text(i,end+.9,('' if i in totals or v<0 else '+')+f'{v:,.3f}',ha='center',fontsize=12,weight='bold')
  if i<len(values)-1:a.plot([i+.32,i+.68],[current,current],color=MUTED,linewidth=.8,linestyle=':')
 a.set_xticks(range(len(labels)),labels,fontsize=11);a.set_ylim(0,max(levels)*1.19);a.set_ylabel('十亿美元',labelpad=12)
 save(f,name,{'labels':labels,'values':values,'totalIndices':totals},sources,kind)

def dual_trend(name,title,sub,periods,revenues,margins,sources):
 f=canvas(title,sub,'历史固定案例  ·  收入与毛利率分开刻度；折线变化不代表下一季预测')
 a=axat(f,[.075,.23,.40,.50]);bars(a,periods,revenues,[BLUE]*(len(periods)-1)+[NAVY],fmt='.3f');a.set_title('营业收入 · 十亿美元',loc='left',pad=20,fontsize=14)
 b=axat(f,[.565,.23,.36,.50]);x=np.arange(len(periods));b.plot(x,margins,color=GOLD,lw=3,marker='o',ms=9);b.set_xticks(x,periods);b.set_ylim(min(margins)-4,max(margins)+4);b.set_title('GAAP 毛利率 · %',loc='left',pad=20,fontsize=14)
 for xx,v in zip(x,margins):b.text(xx,v+1.05,f'{v:.1f}%',ha='center',fontsize=14,weight='bold')
 save(f,name,{'periods':periods,'revenue_usd_billions':revenues,'gaap_gross_margin_pct':margins},sources)

def box(a,x,y,w,h,title,detail='',color=NAVY):
 a.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.012,rounding_size=0.018',facecolor='#ffffff',edgecolor=GRID,lw=1.3))
 a.text(x+w/2,y+h*.68,title,ha='center',va='center',fontsize=16,weight='bold',color=color)
 if detail:a.text(x+w/2,y+h*.29,detail,ha='center',va='center',fontsize=12,color=MUTED,linespacing=1.5)

def arrow(a,p1,p2):a.add_patch(FancyArrowPatch(p1,p2,arrowstyle='-|>',mutation_scale=16,color=GOLD,lw=1.7,connectionstyle='arc3,rad=0'))

dual_trend('micron-quarter-trend','美光：增长并非一条直线','FY2025 Q1—Q4 · 同一财年的四个季度',['Q1','Q2','Q3','Q4'],[8.709,8.053,9.301,11.315],[38.4,36.8,37.7,44.7],[MU2,MU3,MU])
f=canvas('美光：现金还要重新投入制造','FY2025 全年 · 公司披露口径，单位为十亿美元','取整后存在微小差异  ·  净资本开支和调整后自由现金流均采用公司定义')
a=axat(f,[.09,.23,.82,.52]);bars(a,['经营现金流','净资本开支','调整后自由现金流'],[17.53,13.80,3.72],[NAVY,GOLD,TEAL]);save(f,'micron-cash-investment',{'operating_cash_flow':17.53,'net_capex':13.80,'adjusted_fcf':3.72,'unit':'USD billions'},[MU])
f=canvas('博通：两门生意都在贡献增长','FY2024 → FY2025 · 报告分部收入，十亿美元','收入增量：半导体约贡献 55%，软件约贡献 45%  ·  由两期差额计算')
a=axat(f,[.09,.24,.82,.51]);x=np.arange(2);v1=[30.096,21.478];v2=[36.858,27.029]
for xx,vals,col,lab in [(x-.18,v1,BLUE,'FY2024'),(x+.18,v2,NAVY,'FY2025')]:
 a.bar(xx,vals,width=.32,color=col,label=lab)
 for p,v in zip(xx,vals):a.text(p,v+.8,f'{v:.3f}',ha='center',weight='bold',fontsize=15)
a.set_xticks(x,['半导体解决方案','基础设施软件']);a.set_ylim(0,46);a.legend(frameon=False,ncol=2,loc='upper left');save(f,'broadcom-segment-growth',{'FY2024':v1,'FY2025':v2,'segments':['semiconductor','software'],'unit':'USD billions'},[AV])
f=canvas('同一份合同，不同的收入节奏','博通 FY2025 年报 · 以下为政策归纳，具体处理取决于履约义务与合同条件','开发服务、产品和软件服务是不同收入类型  ·  不是每个项目都必经的同一条流水线')
a=f.add_axes([.06,.20,.88,.58]);a.axis('off')
rows=[('开发服务 NRE','多数按开发进度','在开发期间履约'),('半导体产品','控制权转移','按合同交付条件'),('部分软件授权','可前期确认','需核对取消条款'),('支持与维护','随服务期间确认','持续履行服务义务')]
for i,(t,m,d) in enumerate(rows):
 y=.78-i*.23;box(a,.015,y,.25,.17,t,'',NAVY);arrow(a,(.28,y+.085),(.36,y+.085));box(a,.38,y,.56,.17,m,d,TEAL)
save(f,'broadcom-revenue-timing',{'rows':rows},[AVK],'policy-diagram')
f=canvas('英伟达：网络在系统中变得更重要','数据中心终端市场口径 · FY2025 Q3 与 FY2026 Q3，十亿美元','计算和网络包含于数据中心  ·  不与 Compute & Networking 报告分部混用')
a=axat(f,[.09,.23,.82,.52]);x=np.arange(2);v1=[27.644,3.127];v2=[43.028,8.187]
for xx,vals,col,lab in [(x-.18,v1,BLUE,'FY2025 Q3'),(x+.18,v2,NAVY,'FY2026 Q3')]:
 a.bar(xx,vals,width=.32,color=col,label=lab)
 for p,v in zip(xx,vals):a.text(p,v+1,f'{v:.3f}',ha='center',weight='bold',fontsize=15)
a.set_xticks(x,['数据中心 · 计算','数据中心 · 网络']);a.set_ylim(0,54);a.legend(frameon=False,loc='upper right');save(f,'nvidia-compute-network',{'FY2025Q3':v1,'FY2026Q3':v2,'unit':'USD billions'},[NV])
dual_trend('nvidia-margin-trend','收入扩大，毛利需要同时看同比和环比','英伟达 · FY2026 Q3 固定案例',['FY25 Q3','FY26 Q2','FY26 Q3'],[35.082,46.743,57.006],[74.6,72.4,73.4],[NVP])
f=canvas('英伟达：增长也会占用资金','资产负债表为时点余额；利润与现金为同一九个月，十亿美元','余额：2025-01-26 → 2025-10-26  ·  流量：FY2026 前九个月；不可当作单季现金')
a=axat(f,[.08,.24,.39,.49]);x=np.arange(2)
for xx,vals,c,l in [(x-.17,[23.065,10.080],BLUE,'财年初'),(x+.17,[33.391,19.784],NAVY,'Q3 期末')]:
 a.bar(xx,vals,.30,color=c,label=l)
 for p,v in zip(xx,vals):a.text(p,v+.9,f'{v:.2f}',ha='center',fontsize=12,weight='bold')
a.set_xticks(x,['应收净额','库存']);a.set_ylim(0,45);a.legend(frameon=False,ncol=2,fontsize=11)
b=axat(f,[.57,.24,.35,.49]);bars(b,['净利润','经营现金流'],[77.107,66.530],[NAVY,TEAL],fmt='.3f');b.set_title('同期间现金转换 ≈ 86.3%',fontsize=14,pad=15)
save(f,'nvidia-working-capital',{'balance_start':[23.065,10.080],'balance_end':[33.391,19.784],'nine_month_net_income':77.107,'nine_month_cfo':66.530,'unit':'USD billions'},[NV])
f=canvas('微软：三分部能相加，云指标有交叉','FY2026 Q1 · 三大报告分部合计 77.673 十亿美元','Azure 属于 Intelligent Cloud 的相关业务；Microsoft Cloud 横跨多个分部，不能再加一次')
a=axat(f,[.08,.30,.84,.43]);vals=[33.020,30.897,13.756];labels=['生产力与业务流程','智能云','更多个人计算'];bars(a,labels,vals,[NAVY,BLUE,GOLD],fmt='.3f');a.set_ylim(0,45)
f.text(.08,.16,'Microsoft Cloud：约 49.1 十亿美元（交叉口径）   ·   Azure：本季披露增速 40%',fontsize=12,color=TEAL)
save(f,'microsoft-segment-map',{'segments':labels,'revenues':vals,'cloud':49.1,'azure_growth_pct':40,'unit':'USD billions'},[MS+'press-release-webcast'])
waterfall('microsoft-capex-bridge','微软：资源投入与现金支付有时差','FY2026 Q1 · 数值为十亿美元；余项是算术差额',['现金支出','融资租赁','余项／时点差异','总资本开支'],[19.394,11.1,4.406,34.9],[0,3],'管理层总额与租赁为近似值  ·  余项不是独立披露的精确会计科目',[MS+'cash-flows','https://www.microsoft.com/en-us/investor/events/fy-2026/earnings-fy-2026-q1'])
f=canvas('设备相同，使用不同，回报也不同','虚构云公司 · 设备付现 100 亿元，使用五年、无残值，每年折旧 20 亿元','只说明资本化、折旧与现金的时点差异；忽略税与融资，不代表微软实际参数')
a=axat(f,[.08,.26,.84,.47]);x=np.arange(3)
for xx,vals,c,l in [(x-.18,[50,5,-75],NAVY,'情景 A：收入 50／运行成本 25'),(x+.18,[30,-5,-85],GOLD,'情景 B：收入 30／运行成本 15')]:
 a.bar(xx,vals,.32,color=c,label=l)
 for p,v in zip(xx,vals):a.text(p,v+(3 if v>=0 else -4),str(v),ha='center',va='bottom' if v>=0 else 'top',weight='bold',fontsize=15)
a.axhline(0,color=MUTED,lw=.8);a.set_xticks(x,['收入','扣折旧后利润','扣设备投入后现金']);a.set_ylim(-110,80);a.legend(frameon=False,fontsize=11,ncol=1,loc='lower left');save(f,'cloud-utilization-example',{'hypothetical':True,'capex':100,'life_years':5,'A':{'revenue':50,'cash_cost':25,'profit':5,'cash_after_capex':-75},'B':{'revenue':30,'cash_cost':15,'profit':-5,'cash_after_capex':-85},'unit':'CNY 100 million'},[],'hypothetical')
waterfall('microsoft-profit-bridge','一份利润表，逐层看到钱留下多少','微软 FY2026 Q1 · GAAP，十亿美元',['营业收入','收入成本','毛利润','营业费用','营业利润','非经营净费用','所得税','净利润'],[77.673,-24.043,53.630,-15.669,37.961,-3.660,-6.554,27.747],[0,2,4,7],'营业费用 = 研发 + 销售营销 + 管理费用  ·  历史案例，不代表最新季度',[MS+'income-statements'])
waterfall('microsoft-operating-cash-bridge','净利润到现金，中间发生了什么','微软 FY2026 Q1 · 十亿美元',['净利润','折旧、摊销\n及其他','股份支付','应收变化','其他调整\n合并净额','经营现金流'],[27.747,13.061,2.983,16.490,-15.224,45.057],[0,5],'其他调整为原表余项合计  ·  13.061 按原表全称保留，并非全部是折旧',[MS+'cash-flows'])
waterfall('microsoft-total-cash-bridge','经营现金增加，余额仍可能下降','微软 FY2026 Q1 · 现金及等价物，十亿美元',['期初现金','经营活动','投资活动','融资活动','汇率影响','期末现金'],[30.242,45.057,-34.559,-11.799,-.092,28.849],[0,5],'投资现金流已经包括设备购置  ·  不能把资本开支重复扣一次',[MS+'cash-flows'])
f=canvas('超预期，要问清比较的是哪一季','虚构 A 公司 · 相同营收定义，单位为亿美元','本季实际高于预期；下季仍增长，但指引中点低于下季一致预期')
a=axat(f,[.08,.25,.38,.49]);bars(a,['旧指引中点','一致预期','本季实际'],[100,100,105],[BLUE,GOLD,NAVY],fmt='.0f');a.set_ylim(0,125);a.set_title('本季 · 旧指引范围 98—102',fontsize=13,pad=16)
b=axat(f,[.57,.25,.35,.49]);bars(b,['一致预期','新指引中点'],[112,111],[GOLD,NAVY],fmt='.0f');b.errorbar(1,111,yerr=3,fmt='none',ecolor=TEAL,capsize=8,lw=2);b.set_ylim(0,130);b.set_title('下季 · 新指引范围 108—114',fontsize=13,pad=16)
save(f,'expectations-four-comparisons',{'hypothetical':True,'current_actual':105,'current_consensus':100,'old_guidance':[98,102],'next_consensus':112,'next_guidance':[108,114],'unit':'USD 100 million'},[],'hypothetical')
f=canvas('美光：实际结果超过了旧指引多少','FY2025 Q4 · 指引发表于 2025-06-25，实际发表于 2025-09-23','粗线表示旧指引区间，圆点为中点，菱形为实际  ·  未取得市场一致预期快照')
metrics=[('营业收入 · 十亿美元',10.4,10.7,11.0,11.315),('GAAP 毛利率 · %',40,41,42,44.7),('GAAP EPS · 美元',2.14,2.29,2.44,2.83)]
for i,(lab,lo,mid,hi,act) in enumerate(metrics):
 a=f.add_axes([.08,.62-i*.19,.84,.13],facecolor=BG);a.axis('off');span=act-lo; a.set_xlim(lo-span*.18,act+span*.18);a.set_ylim(0,1)
 a.hlines(.38,lo,hi,color=GOLD,lw=9,alpha=.65);a.plot(mid,.38,'o',color=NAVY,ms=8);a.plot(act,.38,'D',color=TEAL,ms=10)
 a.text(lo,.98,lab,fontsize=13,weight='bold');a.text(lo,.03,f'{lo:g}',ha='center',fontsize=12);a.text(hi,.03,f'{hi:g}',ha='center',fontsize=12);a.text(act,.65,f'实际 {act:g}',ha='center',fontsize=13,color=TEAL,weight='bold')
save(f,'micron-guidance-review',{'metrics':metrics,'guidance_date':'2025-06-25','actual_date':'2025-09-23'},[MU3,MU])
f=canvas('盈利预期提高，价格也可能下跌','虚构估值情景 · 价格 = 未来 EPS × 市盈率','不代表真实股票、目标价或行情归因；仅展示盈利与估值倍数共同作用')
a=f.add_axes([.06,.27,.88,.47]);a.axis('off');box(a,.02,.20,.32,.62,'原情景','EPS 10 × 30 倍\n价格 = 300');arrow(a,(.37,.52),(.57,.52));box(a,.61,.20,.32,.62,'更新后','EPS 10.5 × 27 倍\n价格 = 283.5',TEAL);a.text(.49,.15,'EPS +5%\n价格 −5.5%',ha='center',fontsize=15,color=RED,linespacing=1.5)
save(f,'earnings-valuation-example',{'hypothetical':True,'before':{'eps':10,'pe':30,'price':300},'after':{'eps':10.5,'pe':27,'price':283.5}},[],'hypothetical')
f=canvas('基金持有的是产业链上不同的生意','客户的付费、云的投入、供应商的收入，确认时间并不相同','经营传导为条件关系；基金持仓是另一层权益关系，不表示重复计算产业链收入')
a=f.add_axes([.06,.19,.88,.60]);a.axis('off');box(a,.01,.60,.22,.27,'终端客户','使用服务\n持续付费');box(a,.38,.60,.22,.27,'云厂商','建设容量\n提供服务');box(a,.75,.60,.22,.27,'供应商','计算、存储\n网络交付');arrow(a,(.25,.73),(.36,.73));arrow(a,(.62,.73),(.73,.73));box(a,.25,.06,.50,.28,'基金的一篮子权益','可能同时持有云厂商与供应商');arrow(a,(.49,.59),(.49,.36));arrow(a,(.86,.59),(.70,.36));save(f,'fund-business-chain',{'type':'conditional_business_and_holdings_relationship'},[],'mechanism-diagram')
f=canvas('五家公司，合计占净值约 36.78%','159660 · 2025 年第三季度末披露；Alphabet 两类股票按发行人合并','报告期末 2025-09-30，送出 2025-10-28  ·  非当前持仓；仅展示五家公司')
a=f.add_axes([.18,.22,.70,.53],facecolor=BG);labels=['英伟达 NVDA','微软 MSFT','苹果 AAPL','Alphabet','博通 AVGO'];vals=[9.55,8.11,7.96,5.76,5.40];y=np.arange(5);a.barh(y,vals,color=[NAVY,BLUE,BLUE,GOLD,GOLD],height=.53);a.set_yticks(y,labels);a.invert_yaxis();a.set_xlim(0,11);a.set_xticks([0,2,4,6,8,10],['0%','2%','4%','6%','8%','10%']);a.grid(axis='x',color=GRID);a.set_axisbelow(True);a.tick_params(length=0,pad=10)
for yy,v in zip(y,vals):a.text(v+.15,yy,f'{v:.2f}%',va='center',weight='bold',fontsize=16)
save(f,'fund-disclosed-holdings',{'fund':'159660','as_of':'2025-09-30','published':'2025-10-28','labels':labels,'pct_nav':vals,'alphabet_components':[2.98,2.78]},[FUND])
f=canvas('底层资产上涨，成交价回报仍可能为负','教学情景 · 美元资产 +8%，美元兑人民币 −3%，溢价 10% → 2%','人民币净值：1.08 × 0.97 − 1  ·  成交价：1.08 × 0.97 × 1.02 / 1.10 − 1')
a=axat(f,[.09,.26,.82,.46]);vals=[8,4.76,(1.08*.97*1.02/1.10-1)*100];bars(a,['美元资产','人民币净值','ETF 成交价'],vals,[NAVY,BLUE,RED],suffix='%',ylim=(-5,11));save(f,'fund-fx-premium',{'hypothetical':True,'asset_return':.08,'fx_return':-.03,'premium_start':.10,'premium_end':.02,'outputs_pct':vals},[],'hypothetical')
f=canvas('经营改善，与当季剩余现金分开判断','美光 FY2025 · 毛利改善，但 Q4 增加了净资本开支','Q2—Q4 毛利率为 GAAP；Q3—Q4 现金为公司口径，单位十亿美元，取整后略有差异')
a=axat(f,[.075,.25,.32,.48]);a.plot([0,1,2],[36.8,37.7,44.7],color=GOLD,marker='o',lw=3,ms=8);a.set_xticks([0,1,2],['Q2','Q3','Q4']);a.set_ylim(30,50);a.set_title('毛利率 · %',fontsize=14,pad=15)
for x,v in enumerate([36.8,37.7,44.7]):a.text(x,v+1.7,f'{v:.1f}%',ha='center',fontsize=13,weight='bold')
b=axat(f,[.52,.25,.42,.48]);x=np.arange(3)
for xx,vals,c,l in [(x-.17,[4.61,2.66,1.95],BLUE,'Q3'),(x+.17,[5.73,4.93,.803],NAVY,'Q4')]:
 b.bar(xx,vals,.30,color=c,label=l)
 for p,v in zip(xx,vals):b.text(p,v+.12,f'{v:g}',ha='center',fontsize=11,weight='bold')
b.set_xticks(x,['经营现金','净资本开支','调整后 FCF'],fontsize=11);b.set_ylim(0,7.8);b.legend(frameon=False,ncol=2);save(f,'micron-review-cash',{'margins':[36.8,37.7,44.7],'Q3_cash':[4.61,2.66,1.95],'Q4_cash':[5.73,4.93,.803]},[MU2,MU3,MU])
f=canvas('季度复核：保留旧判断，再接受新证据','事实、原因解释、未知项分别记录；不要用后来结果改写原预测','判断可以获得支持、需要修正，或仍然资料不足  ·  股价反应单独记录')
a=f.add_axes([.06,.19,.88,.59]);a.axis('off');box(a,.02,.62,.26,.25,'冻结第一版','事实 + 旧指引 + 条件');box(a,.38,.62,.26,.25,'读取新季度','实际结果 + 原始材料');arrow(a,(.30,.745),(.36,.745));box(a,.73,.62,.24,.25,'对照解释','口径、原因、时点');arrow(a,(.66,.745),(.71,.745))
for x,t,d,c in [(.03,'获得支持','哪项证据增强判断',TEAL),(.37,'需要修正','方向、时间或原因改变',RED),(.71,'资料不足','缺口仍然限制结论',MUTED)]:
 box(a,x,.07,.25,.28,t,d,c);arrow(a,(.84,.59),(x+.125,.37))
save(f,'quarterly-update-path',{'steps':['freeze','new-results','compare'],'outcomes':['supported','revise','insufficient-evidence']},[],'method-diagram')
(OUT/'data'/'chart-manifest.json').write_text(json.dumps(MAN,ensure_ascii=False,indent=2)+'\n')
print(f'Rendered {len(MAN)} charts, with source data and classification.')
