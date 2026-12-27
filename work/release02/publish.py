from curation import notes,details
from pathlib import Path
import base64,json,hashlib,html,math,csv,io,re
work=Path(__file__).resolve().parent;root=work.parents[1];out=root/'outputs/润府143-日夜方案'
def read(n):return (work/n).read_text('utf8')
def load(n):return json.loads(read(n))
def write(n,s):(out/n).write_text(s,'utf8')
scene=load('scene.json');it={q['id']:q for q in scene['items']}
assert hashlib.sha256((root/'Models/Projects/runfu143/current.json').read_bytes()).hexdigest()==scene['sha256']
lights=load('lights.json');points=lights['plan'];cabs=lights['cabinets']
modes=['白模','日景','夜景'];items=[]
def get(p,pr):
 files=list((out/p).glob(pr+'-*.png'))
 assert len(files)==1,(p,pr)
 return files[0].relative_to(out).as_posix()
for i,(tt,area,*body) in enumerate(notes,1):
 n='%02d'%i
 items.append(dict(id=n,tt=tt,area=area,body=body,paths=[get(t,n) for t in modes]))
for i,(tt,cap) in details.items():
 items.append(dict(id=i,tt=tt,area='局部特写',body=[cap],paths=['']+[get('局部/'+t,i) for t in modes[1:]]))
write('打开图册.html',read('paired.html').replace('__ITEMS__',json.dumps(items,ensure_ascii=False)))
byid={a['id']:a for a in items}
def num(n):return str(round(float(n),3)).removesuffix('.0')
def wh(*ns):return ' × '.join(num(n) for n in ns)
# Full drawing uses the wall polygons, ceiling centres and cabinet IDs of the paired model.
def obj(q,fill,stroke='none',sw=0,r=0):
 x=q['x'];y=q['y'];w=q['w'];d=q['d'];a=q.get('a',0)
 end=f' fill="{fill}" stroke="{stroke}" stroke-width="{sw}" transform="translate({x} {y}) rotate({a})"/>'
 if q.get('poly'):
  pairs=' '.join(f'{p*w},{v*d}' for p,v in q['poly'])
  return f'<polygon points="{pairs}"'+end
 return f'<rect x="{-w/2}" y="{-d/2}" width="{w}" height="{d}" rx="{r}"'+end
def tx(x,y,text,size=180,color='#22382f',anchor='middle',bold=0):
 return f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" fill="{color}" font-weight="{700 if bold else 400}">{text}</text>'
def rect(x,y,w,d,fill,r=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{d}" fill="{fill}" rx="{r}"/>'
def circle(x,y,r,c):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
g=[obj(it['slab'],'#fffdf8','#a6afa5',14)]
for k,q in it.items():
 if q['type'] in ['wall','floor','monitor','keys','window','door','slide','screen','lamp','glass'] or q['z']>100 or k in ['Ieaad1df0fbef','If15c7aa5597e']:continue
 color='#eee9de' if q['type'] not in ['podium','carpet'] else '#d6cdbc'
 if k in cabs:color='#aac0b1'
 g.append(obj(q,color,'#c9bda9',8,37))
g+= [rect(4140,7235,3030,1088,'#debf91',95),rect(6084,7780,1086,1725,'#debf91',95)]
for x in [7240,7920]:g.append(rect(x-200,10460,400,380,'#efe9db',30))
g.append(circle(7580,10570,110,'#ae6042'))
for q in it.values():
 if q['type']=='wall' and not q.get('holes'):g.append(obj(q,'#34463f'))
 if q['type']=='window':g.append(obj(q,'#d6e7e9','#96a5aa',14))
 if q['type'] in ['slide','door','screen','glass']:g.append(obj(q,'#fbf8f0','#988b78',9))
for k in cabs:
 q=it[k];x=q['x'];y=q['y'];w=q['w'];d=q['d']
 if d>w:g.append(rect(x-26,y-d*.37,52,d*.74,'#216b51',24))
 else:g.append(rect(x-w*.37,y-26,w*.74,52,'#216b51',24))
for area,pts in points.items():
 for x,y in pts:g.extend([circle(x,y,116,'#fff6d9'),circle(x,y,89,'#9b5735'),circle(x,y,47,'#f9d18e')])
for n,x,y in [('电梯厅',2480,1970),('玄关',3090,5300),('餐厨',5540,2800),('水吧',9420,5580),('公卫',9460,2900),('生活阳台',11580,1920),('主卫',14030,1520),('衣帽间',12560,3860),('主卧',13180,7080),('次卧',1640,8080),('客厅',5230,8170),('地台',5780,10950),('阳台',7580,11255),('书房',9560,8590),('办公间',9360,10590)]:
 g.append(tx(x,y,n,218,'#35463f',bold=1))
N=sum(map(len,points.values()))
def svgstart(w,h):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="Microsoft YaHei, sans-serif">'
plan='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -40 15260 11850" font-family="Microsoft YaHei, sans-serif">'+''.join(g)+'</svg>'
sheet=svgstart(1800,1350)+rect(0,0,1800,1350,'#f6f3eb')+tx(73,84,'南昌润府 143 ㎡    /    全屋灯位与柜内照明',38,anchor='start',bold=1)+tx(1734,83,'设计定位   ·   顶板标高 2700 mm',21,anchor='end')
sheet+='<g transform="translate(60 137) scale(.098)">'+''.join(g)+'</g>'
sheet+=circle(1575,341,11,'#9b5735')+tx(1602,348,'顶灯 '+str(N)+' 处',22,anchor='start')+rect(1563,399,24,6,'#216b51')+tx(1602,411,'柜内 11 组',22,anchor='start')
for i,line in enumerate(['餐桌三灯等距','中心距 632 mm','岛台另设两灯','射灯向下或洗墙','柜灯沿搁板内藏','衣柜按开门感应','图中保留家具','以便核对位置']):sheet+=tx(1563,526+i*48,line,21,anchor='start')
sheet+=tx(68,1321,'平面方向与白模一致。图示为照明设计意向，回路、配光和预埋须结合设备深化。',22,anchor='start')+'</svg>'
write('全屋灯位.svg',sheet)
with (out/'灯位坐标.csv').open('w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['分区','编号','模型 X (mm)','模型 Y (mm)','顶板标高 (mm)'])
 for n,coords in points.items():
  for j,(x,y) in enumerate(coords,1):w.writerow([n,j,num(x),num(y),2700])
def table(titles,rows,cl=''):
 def trow(rr,e):return '<tr>'+''.join(f'<{e}>{val}</{e}>' for val in rr)+'</tr>'
 return '<table class="'+cl+'"><thead>'+trow(titles,'th')+'</thead><tbody>'+''.join(trow(r,'td') for r in rows)+'</tbody></table>'
holes=[]
for q in it.values():
 if not q.get('holes'):continue
 k=q['openings'][0]
 nm={'8FA':'客厅至阳台玻璃门','8F9':'地台至阳台玻璃门','8FE':'办公间南窗','Nec221c3fb997':'书房至办公间三联门','north-gap':'门厅北侧留口'}.get(k,it.get(k,{}).get('name'))
 for x0,x1,z0,z1 in q['holes']:
  holes.append([k,nm,wh(x1-x0,z1-z0),num(z0),num(z1)])
assert len(holes)==21
hhead=['模型编号','墙体开口','宽 × 高','底标高','顶标高']
furn=[]
for k,name in [('Ieaad1df0fbef','Coupé 主沙发'),('Nc18d41bad67d','壁炉'),('N0d29d64c9919','客厅斗柜兼茶柜'),('3C7','玄关斗柜'),('415','餐桌'),('4B0','岛台'),('Nfa98f60f8bcd','厨房吊柜'),('383','地台'),('490','酒柜'),('491','吧台'),('Nbda80d999e1a','吧台端柜'),('59A','书房正面书柜'),('4DC','斜面书柜'),('4DE','书房侧书柜'),('3A0','书房沙发'),('3A3','圆边几'),('4F5','办公间书柜'),('3C4','双工位桌'),('3AA','文件柜'),('534','百叶移屏扇体')]:
 q=it[k];furn.append([k,name,wh(q['w'],q['d'],q['h']),num(q['x'])+'，'+num(q['y']),num(q['z'])])
fhead=['模型编号','名称','模型宽 × 深 × 高','中心 X，Y','底标高']
print('lights',N,'open',len(holes),'sizes',furn[:3])
doorhead=['名称','墙洞宽 × 高','原框内宽 × 高','洞底']
doorrows=[]
for k,label,span,z,b in holes:
 if k in ['8F4','8F5','8F6','8F7','902','904','906','8F9','8FA','8FB','Nec221c3fb997']:
  W,H=map(float,span.split(' × '))
  doorrows.append([label,span,wh(W-52,H-26),z])
gnotes='尺寸按白模的墙体开口与门框内边分别列出，原门框单侧占 26。框内尺寸未扣门扇开启角、执手或五金，现场通行净宽须结合安装样板确认。'
fnotes='表中宽、深沿物件自身方向。XY 为平面中心，按原模型坐标计，显示到 0.001 mm。吧台端柜旋转 90°，平面占 800 × 1110。壁炉主体深 235，装饰前缘出挑 8，总深 243。'
snotes='窗边小椅 460 × 480 × 825，中心（4386，11087.66），转角 −135°，底标高由 0 提至 +100。书房沙发按模型标注高 755 建形，原网格软包最高点约 755.44。'
gapnotes='办公间侧的木百叶门为独立滑屏，门扇 921 × 2130，墙体开口宽 900。柜背位于 X 8429.415，门背擦写板边缘至 X 8425，图示最小横向余量约 4.4。'
det='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>门洞与柜体 · 润府 143</title><style>body{font:17px/1.7 Microsoft YaHei,sans-serif;background:#f6f4ee;color:#213d35;margin:4vw auto;width:92%;max-width:1130px}h1,h2{font-family:SimSun;margin-top:1.35em}table{width:100%;border-collapse:collapse;font-size:16px}th,td{padding:7px;border-bottom:1px solid #ccbda9;text-align:left}th,a{color:#895530}tr:hover{background:white}header{display:flex;gap:32px}div{overflow:auto}p{max-width:62em}</style><header><a href="打开图册.html">← 返回看图</a><a href="全屋灯位.svg">平面灯位图</a><a href="灯位坐标.csv">灯位坐标表</a></header>'
det+='<h1>白模开口与成品外廓　/　mm</h1><p>'+gnotes+'</p><div>'+table(doorhead,doorrows)+'</div><p>'+gapnotes+'</p><h2>全屋墙体开口</h2><div>'+table(hhead,holes)+'</div><h2>家具与柜体</h2><p>'+fnotes+'</p><div>'+table(fhead,furn)+'</div><p>'+snotes+'</p>'
det+='<h2>场景校核</h2><p>原白模共 204 个物件，墙体类 84 个。用白模世界坐标复核主体位置与外廓。斜面书柜、酒柜和地台分件重建，绿植在实墙内切止。两组上吊门以开、合状态出图。灯具、装饰面、摆件与软包层次属于设计深化。</p><p>三联门后退到 X 10369.33 至 11032.67，Y 9085 至 9195。墙面 Y 9080，柜背 Y 9200，两侧各有 5 mm 几何余量。现场需复核吊轨、阻尼器和柜背垂直度。</p><p>核对基准　Models/Projects/runfu143/current.json<br>SHA-256　<code style="word-wrap:break-word">'+scene['sha256']+'</code></p>'
write('门洞与柜体.html','<!doctype html><html lang="zh-CN">'+det+'</html>')
css=read('book.css')
book=['<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>南昌润府 143㎡ · 炉火与海图</title><style>'+css+'</style><body>']
pg=0
def page(category,title,code,content,cl=''):
 global pg
 pg+=1
 book.append(f'<article class="{cl}"><header><div><label>润府 143　 /　 {category}</label><h1>{title}</h1></div><strong>{code}</strong></header>{content}<footer><span>南昌　 /　 住宅空间设计　　　　　炉火与海图</span><span>设计意向　 ·　 尺寸单位 mm　　　　　 {pg:02}</span></footer></article>')
def pic(n,m=1,cl=''):
 a=byid[n];return f'<img class="{cl}" alt="{a["tt"]}" src="{a["paths"][m]}">'
def block(h,p):return '<section><b>'+h+'</b><p>'+p+'</p></section>'
def pair(n):
 return '<div class="pair">'+''.join('<figure>'+pic(n,m)+'<figcaption>'+modes[m]+'</figcaption></figure>' for m in [1,2])+'</div>'
def swatches():
 return '<div class="sw">'+''.join(f'<div><i style="background:#{c}"></i>{name}</div>' for c,name in [('deceb5','暖灰泥'),('bd9d7b','浅榆木'),('996b3e','麦芽驼'),('374e42','松针绿'),('74423d','暗红漆'),('303642','墨蓝灰')])+'</div>'
pg=1
book.append('<article class="cover">'+pic('02',2)+'<div><label>南昌润府　 /　 143 ㎡</label><h1>炉火<br>与海图</h1><p>围坐、藏书与窗前的两把椅子</p><hr><p>克制老钱风住宅设计<br>日夜效果与白模尺寸复核</p><small>21 组对照　　 07 组局部　　 全屋照明</small></div></article>')
page('设计主张','坐下来，先看见窗与火','01 / 03 / 17',
 '<div class="statement">'+pic('01')+'<div>'+block('客厅的主角是坐在一起的人','长边面向窗景，短边围住炉火。低靠背让餐桌与窗边仍能互相看见。炭灰地毯把银色树桩和驼色座体连成一个围坐区。')+block('让收藏决定墙面','火焰之上只留一枚狮首。对面以航钟收住斗柜，书房挂双半球地图。三件物品彼此有关联，其他墙面尽量安静。')+block('弧线在手会碰到的地方出现','吧台端头、餐椅围背、斗柜屉面有触感。柜门与顶角只借一道细线呼应。玻璃门和墙洞保持原来方正的边界。')+swatches()+'</div></div>')
refs=load('refs.json')
refdata=[
 (14,1,'16　杭州设计师周鹏','书架包围矮座，陈设疏密交替。把这种围合感移到转角书柜，改用浅榆木与六层连续书格。'),
 (30,2,'37　Retro-style / lucas','大面留白衬一件小收藏。以圆托铸铜狮首取代画芯，壁炉与座面共同压低视觉重心。'),
 (48,5,'71　肆意言居 DESIGN','顶角细线呼应软包弧边。只保留客餐厅的细线转角，餐桌上方取消装饰吊灯。'),
 (70,1,'93　杭州木头人家居设计','借鉴弧角展示架与水平层板的关系。酒柜将细铜栏、横卧瓶托和竖放瓶区分开。'),
 (27,6,'30　NON 弄设计事务所','冷色织物在暖木中划出安静角落。阅读区落在绿毯上，蓝色只留给双工位和屏后光。'),
 (49,2,'72　Minotti 深圳 Vincy','唯一指定款为 Coupé。按提供的同款照片还原滚背、暗缝和驼色织物，原户型决定尺寸及布局。')]
parts=[]
for j,i,title,cap in refdata:
 pp=Path(refs[j][i-1]);assert pp.exists()
 parts.append('<div><img src="data:image/webp;base64,'+base64.b64encode(pp.read_bytes()).decode()+'"><h3>'+title+'　·　'+pp.stem+'</h3><p>'+cap+'</p></div>')
page('参考提炼','从六张参考图到这套房','参考图　/　非本案效果图','<div class="refs">'+''.join(parts)+'</div><div class="credit">来自业主本地小红书装修参考图库。编号为原笔记文件夹前缀，末尾为图片编号。索引收录 74 篇、762 张图，本页为选读样例。</div>')
page('材质与照明','木色退后，让物件显出轮廓','材料及光线',
 '<div class="materials">'+pic('C',1)+pic('D',2)+'<div>'+block('木面','室内通铺低光泽宽板。柜体以浅榆、白榉为主，纹理沿构件长边，降低色差。地台单独用灰褐塑木窄板。')+block('墙面','暖白矿物涂料作底，壁炉用稍深的陶灰色细砂质感。厨房使用浅灰珐琅板与缎面金属；全案不铺大面冷石。'.replace('；','，'))+block('织物与金属','驼色粗织、奶油圈绒、苔绿帆布各占一小块。保留仿古银茶几，旧铜只用于细边、扣件与藏品。')+block('日夜两套光','白天由窗光塑形，蜂巢帘削弱高处眩光。入夜突出炉火、书脊与酒瓶，餐桌留三束独立光，电竞蓝光停在洞洞板前。')+swatches()+'</div></div>')
for i,a in enumerate(items[:21],1):
 n=a['id']
 if n=='09':
  page('景观阳台','三门一窗与两人坐席','图 09','<div class="annot">'+pic('09')+'<div>'+block('日常坐席','桌椅按指定位置背靠客厅玻璃门、面向电窗。小几桌面与座椅各留 30。')+block('通行状态','先折收两椅，移开圆几。原平面没有独立的常设通道。两椅展开时，优先从办公间侧接近座位。')+block('不可兼得的两项','沿门背靠布置和三门同时畅通在这里无法兼得。方案保留指定摆法和原玻璃门，通行依靠折收。')+'</div></div>');continue
 annotations=''.join(block(name,txt) for name,txt in zip(['保留','造型改动','新增陈设','视觉效果','动线与使用'],a['body']))
 page(a['area'],a['tt'],'图 '+n,pair(n)+'<div class="five">'+annotations+'</div>','plates')

# Two hand-drawn pocket door sections show dimension chains independently from camera perspective.
def leafslot():
 s=svgstart(780,405)+rect(0,0,780,405,'#efebe1')
 s+=tx(30,38,'书房侧　/　俯视局部，厚度方向放大',19,anchor='start')
 s+=rect(390,65,358,60,'#34463f')+tx(569,103,'墙　Y 9080',17,'#fff')
 for j in range(3):
  s+=rect(409+j*8,130+j*38,270,34,['#966338','#b08458','#d1aa79'][j],4)+tx(539+j*8,152+j*38,'门扇 '+str(j+1)+'　34',16,'#fff')
 s+=rect(390,245,358,89,'#ded0b8')+tx(569,296,'右侧书柜　Y 9200',17)
 s+=rect(366,125,2,120,'#34463f')+rect(356,125,28,2,'#34463f')+rect(356,245,28,2,'#34463f')+tx(332,192,'120',18)
 s+=tx(146,149,'原洞宽 1940',20)+tx(146,188,'框内宽 1888',20)+tx(152,277,'三扇同时向右收起',17)+rect(53,226,213,3,'#9b5735')+'<path d="M262 220 L282 227 262 235Z" fill="#9b5735"/>'
 s+=tx(30,380,'办公间侧　 /　 5 + 34 + 4 + 34 + 4 + 34 + 5 = 120 mm',18,anchor='start')
 return s+'</svg>'
page('节点核对','门藏在柜后，地面不设轨道','08 / 11 / 21',
 '<div class="pocket"><div>'+leafslot()+block('书房与办公间　·　三联门','从办公间看向书房，门扇全收至右侧。三扇深度合计 110，墙和柜背间距 120，剩余各 5。夹口保持原框内宽，门扇与洞口没有重叠。')+block('景观阳台与办公间　·　独立滑屏',gapnotes+'图 08 展示开启，图 11 展示关闭。')+'</div><div>'+pic('21')+block('深化前做实物样板','两道移门的余量都很小。复核吊轮、止摆件、阻尼、板材翘曲与白板凸出量，禁止以缩洞、移柜或加地轨消化误差。')+'</div></div>')
page('全屋照明','一道顶板，分区点亮','34 处顶灯　/　11 组柜灯',
 '<div class="light"><div>'+plan+'</div><div>'+block('读图','褐色圆点为顶灯中心，绿色短线为柜内照明。家具轮廓仅供定位。顶板在 +2700 参与遮光与反射，地台上净高 2600。')+block('公共区　16 处','电梯厅 2、玄关 2、水吧 1、客厅 4、厨房 3、岛台 2、地台 1、景观阳台 1。')+block('餐桌　3 处','三点共用 X 6385.23。Y 分别为 4020.542、4652.542、5284.542，间距 632。')+block('其余区域　15 处','书房与办公间各 2，次卧 2，主卧 3，衣帽间 2，公卫 2，主卫及生活阳台各 1。')+block('柜内光','六组书柜和酒柜采用搁板内藏光。次卧及衣帽间共四组衣柜，建议门控竖向照明。')+'</div></div>')
page('开口校核','门洞与框内尺寸分开看','单位 mm',
 '<div class="tables"><div>'+table(doorhead,doorrows)+block('读数方法',gnotes)+'</div><div>'+table(hhead[1:], [r[1:] for r in holes if r[0] in ["8F8","8FC","8FD","8FE","8FF","900","901","903","905","north-gap"]])+block('玻璃门与电动窗','8F9、8FA 保留原扇体和开启方式。905 为上下开启的电动推拉窗，洞底较地台高 120。534 是独立滑屏，见前页收纳说明。')+'</div></div>')
page('尺寸核对','平面中心与主体基础尺寸','单位 mm','<div class="dims"><div>'+table(fhead,furn)+'</div><div>'+block('模型口径',fnotes)+block('高度',snotes)+block('门与家具','门洞和门框的开口分别复核。椅子采用原中心，电竞椅调整了座壳和轮脚。其余主体围绕白模基础尺寸建形。')+block('设计精度','用于比对体量与位置。木皮、织物及主沙发细节按照片重建，现场色样与产品加工尺寸仍需打样。')+'</div></div>')
for n,(title,cap) in details.items():
 page('近景',title,'局部 '+n,pair(n)+'<div class="caption">'+cap+'</div>','closeup')
page('交付说明','看图顺序与复核范围','档案',
 '<div class="endgrid"><div>'+pic('14')+'</div><div>'+block('如何看图','打开图册.html 可按编号切换白模、白天、夜晚。先看 01 和 17 核对沙发双向，接着看 07、09、12、14、21 复核转角、门扇和高差。')+block('模型与范围','白模基准为 Models/Projects/runfu143/current.json。主体、开口及固定玻璃门以其为准。效果图覆盖已确认的公共区域、书房和办公间。卧室、衣帽、卫浴另列照明点位，未扩展为独立效果图。')+block('场景与材质','日夜光为方案模拟，窗外为环境贴图，非楼盘实景。参考索引收录 74 篇、762 张图，选读案例仅用于本次设计讨论。Coupé 依据实拍与模型外廓复原，未使用厂家生产图。')+block('公开素材','<a href="https://polyhaven.com/a/modern_buildings_2">Poly Haven · Modern Buildings 2</a>　/　<a href="https://polyhaven.com/a/modern_buildings_night">Modern Buildings Night</a><br><a href="https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson">Natural Earth · 1∶110m 陆地轮廓</a>，用于书房装饰地图。')+'</div></div>')
book.append('</body></html>')
write('设计修改方案.html',''.join(book))
print(pg,'pages')
