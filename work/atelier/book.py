from pathlib import Path
import sys,json,hashlib,zipfile,math
here=Path(__file__).resolve().parent
root=here.parents[1];out=root/'outputs'/'浅木与羊毛'
sys.path.insert(0,str(here.parent/'lib'))
from plan import draw_plan
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader
from PIL import Image
ref=Path('../inputs/参考效果/客厅沙发参考.jpg')
data=json.loads((here.parent/'atmos'/'scene.json').read_text('utf8'))
assert hashlib.sha256((root/'Models/Projects/runfu143/current.json').read_bytes()).hexdigest()==data['sha256']
imgs={int(f.name[:2]):f for f in out.glob('*.png')}
assert len(imgs)==8
for f in imgs.values():
 im=Image.open(f);im.verify()
for n,f in [('Georgia','georgia.ttf'),('Gita','georgiai.ttf'),('title','Source Han Serif SC Heavy (TrueType).ttf'),('song','STSONG.TTF'),('sans','msyh.ttc')]:
 pdfmetrics.registerFont(TTFont(n,'C:/Windows/Fonts/'+f))
W,H=1152,768
doc=out/'南昌润府143-浅木与羊毛.pdf'
c=Canvas(str(doc),pagesize=(W,H),pageCompression=1)
c.setTitle('浅木与羊毛  |  南昌润府 143 住宅室内设计方案')
c.setAuthor('润府 143  ·  室内设计研究')
bg='#f6f3eb';ink='#302c24';leaf='#2a443b';sub='#655f52';accent='#895634';hair='#c5baaa';light='#fbf7ee'
def box(x,y,w,h,color):
 c.setFillColor(color);c.rect(x,y,w,h,stroke=0,fill=1)
def txt(x,y,t,sz=15,font='sans',col=ink,align='left'):
 c.setFont(font,sz);c.setFillColor(col)
 {'left':c.drawString,'center':c.drawCentredString,'right':c.drawRightString}[align](x,y,t)
def line(x,y,x1,y1,col=hair,w=.6):
 c.setLineWidth(w);c.setStrokeColor(col);c.line(x,y,x1,y1)
def img(i,x,y,w,h):
 a=imgs[i] if isinstance(i,int) else i
 iw,ih=ImageReader(str(a)).getSize();f=min(w/iw,h/ih)
 c.drawImage(str(a),x+(w-iw*f)/2,y+(h-ih*f)/2,iw*f,ih*f,mask='auto')
def para(x,y,t,mx,sz=16,lead=28,col=sub,font='sans'):
 l=''
 for ch in t:
  if ch=='\n' or (pdfmetrics.stringWidth(l+ch,font,sz)>mx and ch not in '、，。）》」；'):
   txt(x,y,l,sz,font,col);y-=lead;l=''
  if ch!='\n':l+=ch
 if l:txt(x,y,l,sz,font,col)
 return y-lead
def pg(no,title,section):
 box(0,0,W,H,bg);c.bookmarkPage(str(no));c.addOutlineEntry(title,str(no))
 txt(46,730,'南昌润府  143',13,'sans',leaf);txt(185,730,section,12,'Gita',accent)
 txt(1105,730,'浅木与羊毛     /     %02d'%no,12,'sans',sub,'right');line(46,713,1106,713)
def finish():
 c.showPage()
def photo(i,no,category,english,title,entries,foot):
 pg(no,title,english)
 ratio=ImageReader(str(imgs[i])).getSize();ratio=ratio[0]/ratio[1]
 w=min(789,ratio*627);y=(627-w/ratio)/2+49
 img(i,46,y,w,w/ratio)
 x=46+w+(51 if w<650 else 34);end=1106;space=end-x
 txt(x,638,category,14,'sans',accent)
 txt(x,574,title,30 if w<650 else 25,'title',leaf)
 line(x,545,end,545)
 yp=496
 for hd,content in entries:
  txt(x,yp,hd,17,'sans',ink)
  yp=para(x,yp-31,content,space,15.3,25,sub)-25
 if yp<41:print('TIGHT',no,yp)
 line(x,100,end,100)
 txt(x,70,foot,12,'sans',accent)
 finish()
box(0,0,W,H,leaf)
c.bookmarkPage('1');c.addOutlineEntry('客餐厅全景','1')
img(7,316,126,836,557.333)
txt(44,686,'南昌润府  143',17,'sans',light)
line(44,661,265,661,'#829086')
txt(44,528,'浅木',60,'title',light)
txt(44,446,'与羊毛',60,'title',light)
txt(45,386,'Oak & Wool',26,'Gita','#dbc5a2')
txt(45,202,'老钱风住宅设计方案',16,'sans',light)
txt(45,169,'玄关  /  客厅  /  餐厨',13,'sans','#dad7cc')
txt(45,144,'书房  /  景观阳台',13,'sans','#dad7cc')
txt(316,80,'从窗边地台望向餐厨',15,'sans',light)
txt(1102,80,'NANCHANG     /     143',12,'Georgia','#dad7cc','right')
finish()
pg(2,'平面与落位','Plan')
draw_plan(c,data['items'],.0525)
txt(46,47,'局部平面示意图     /     按当前模型坐标绘制，省略非本次设计区域的陈设。',12,'sans',sub)
x=655
txt(x,642,'日光穿过客餐厅',31,'title',leaf)
para(x,600,'用深色地毯衬托金驼色沙发。木作退到周边，客厅和餐厨共用一片暖白平顶。站在窗边，可以越过低靠背一路看到厨房的两扇窗。',446,16,27)
for j,(mark,name,cap) in enumerate([('A','玄关','斗柜与龟缸上下叠放，右侧鞋柜收住视线。'),('B','客厅','沙发长边背向餐桌，短边沿茶柜一侧回折。'),('C','餐厨','长桌接横岛，冰箱在左侧靠窗端。'),('D','书房','小沙发与转角书柜相对，圆几靠近扶手。'),('E','办公间','百叶移门后是窗边双工位，文件柜留在对面。'),('F','景观阳台','地台抬高 100 mm，尽端接假百叶门。')]):
 y=482-55*j;line(x,y+24,1104,y+24);txt(x,y-5,mark,17,'Georgia',leaf);txt(x+31,y-5,name,15,'sans',ink)
 txt(x+119,y-5,cap,13,'sans',sub)
line(x,169,1104,169)
para(x,133,'本册为概念效果图。摆位及标注尺寸取自当前白模，家具细节以实物参考为准。效果图中的透视、软装和窗景只表达设计意向。',442,13.2,23)
finish()
pg(3,'沙发实拍与设计对照','Minotti  /  Coupé')
img(ref,46,271,315,420)
img(1,390,271,630,420)
txt(46,242,'指定实物  /  Minotti 深圳 · Vincy',12,'sans',accent)
txt(390,242,'沙发与织物意向  /  落位方向见全景与平面',12,'sans',accent)
line(46,218,1106,218)
txt(46,166,'指定沙发',29,'title',leaf)
txt(181,166,'Coupé',29,'Gita',leaf)
txt(46,120,'3,030 × 2,270 mm',23,'Georgia',accent)
txt(46,83,'客厅 L 形组合的模型占位尺寸',13,'sans',sub)
para(390,173,'以左图实拍锁定金驼色混纺织物、低卷背、内凹包扣、坐垫弧面与纤薄金属底边。右图展示同款沙发与炭褐色羊毛地毯的搭配。订货时按原图核对转角模块、面料小样与缝线，保留原厂比例。',704,16,28)
para(390,70,'地毯建议先按 3.3 × 2.6 m 放样，包住沙发与三件银色树桩几，边缘避开地台踏步。',710,14,23,accent)
finish()
photo(2,4,'客厅   /   B','Living room','围坐在炉火旁',[
('一面安静的墙','用暖白灰泥延续墙面，黑色金属薄边只框住火光。上方保留狮头挂饰，壁灯靠向单椅，给提花面料一点侧光。'),
('沿窗的吧台','酒柜、窄书架与吧台在地台转角相接。把小凳收进台下，给单椅与台阶之间留出走动的位置。')],'壁炉占位宽 1,000 mm')
photo(3,5,'玄关   /   A','Entrance','回家先看见一缸水',[
('把玻璃托在光里','斗柜与透明龟缸分开承托。沿墙做两片不等宽的烟茶色亚麻衬板，弧形上沿把视线引向右侧的小罩灯。缸底与柜面之间保留约 470 mm，方便随手放钥匙。'),
('柜门各有用处','斗柜用两列三层编织抽面，边框手感圆润。右侧鞋柜改用浅木细百叶，关门后与斗柜形成疏密变化。'),
('落地复核','托板按满水和造景总重单独验算，预留换水、过滤、照明及检修的位置。')],'斗柜 1,400 × 400 × 830 mm      /      龟缸底标高 1,300 mm')
photo(4,6,'餐厨厅   /   C','Kitchen & dining','六席与一道横岛',[
('把重心放在餐桌','2 米长桌两侧各三把弯背椅。桌端与横岛相接，用 150 mm 高差分开就餐与备餐。低悬的褶绸灯罩给长桌一片柔光。'),
('顺着窗光备餐','左侧吊柜和嵌入冰箱靠窗衔接。后窗下是主槽，岛台留小槽，右侧保留双眼灶。操作面用细拉丝不锈钢，墙边用小块暖白釉砖。')],'岛台 1,615 × 677 mm')
photo(5,7,'书房   /   D','Library','留一盏灯给阅读',[
('小沙发与大留白','把棕色皮革收在一张约 1.44 米宽的小沙发上。靠墙的低弧背给靛蓝纸本画留出整片墙面。手边是直径约 380 mm 的圆几和一盏亚麻罩阅读灯。'),
('让书架绕过转角','书柜沿原墙转折，弧形层板减轻转角处的拥挤感。只给部分层板加藏光，书脊的阴影仍然清楚。底部留封闭收纳，把零散物件藏起来。'),
('一小块冷色','书房的旧蓝色织毯呼应画中的靛蓝，也把阅读区与后面的办公间连在一起。')],'阅读区与办公间以百叶移门分隔')
photo(8,8,'书房   /   E','Workroom','两个人的窗边',[
('让光从侧面来','1.8 米长桌沿右墙布置。两台屏幕并排放，浅色百叶控制窗边的斜光。桌前沿磨圆，皮质桌垫与椅背同色。'),
('把文件留在伸手处','左手是百叶文件柜。靠窗的假百叶门朝办公间一面挂可擦写白板，另一面朝向景观阳台。')],'双工位桌 1,800 × 800 mm')
photo(6,9,'景观阳台   /   F','Loggia','窗边的一步',[
('只抬高十厘米','浅木地台从吧台一端延续至小阳台，前沿一条细铜边提示高差。保留原有玻璃门和窗扇，不在窄通道里另放桌椅。'),
('从薄纱到百叶','客厅一面用暖白亚麻纱帘散射日光，阳台一面用可调的浅色木百叶，让午后的影子落在地板上。'),
('顶光与天花','阳台局部嵌入柔光膜，周边以细铜框收口。发光面下方保持干净，实体顶板仍在上方遮光。')],'连续地台 5,150 × 1,115 mm      /      完成面高差 100 mm')
pg(10,'材料与照明','Material notes')
txt(46,639,'依照织物选木色',34,'title',leaf)
txt(46,596,'把沙发面料、地毯和大块木样放在一起，在窗边日光与晚间灯光下各看一次。木色以实物小样为准。',16,'sans',sub)
colors=[('暖白灰泥','#e3d9c9'),('浅榛橡木','#b99f81'),('驼金织物','#ac7c4a'),('炭褐羊毛','#574b40'),('苔绿提花','#636144'),('靛蓝织毯','#324253')]
for j,(lab,col) in enumerate(colors):
 xx=46+178*j;box(xx,457,170,96,col);txt(xx,428,lab,14,'sans',ink)
for j,(hd,a,b0) in enumerate([
 ('木作与地面','浅榛灰橡木用低光泽开孔涂装，选纹理细、底色均匀的木皮。柜门相邻板材顺向排版，保留天然差别。','先做两扇相邻的足尺门样，在侧光下排除成束黑纹、重复山纹、镜像拼花和厚漆反光。'),
 ('台面与织物','餐桌、吧台和斗柜用哑光木面。厨房工作面用细拉丝不锈钢，挡水处用暖白釉砖，壁炉用灰泥与金属收边。','地毯选细密的炭褐色平织羊毛。提花留在单椅，靛蓝留在书房。控制纹样数量，让沙发的驼金色更突出。'),
 ('天花与照明','室内按 2,700 mm 净高处理。保留平顶和细阴缝，白天靠窗户采光。模拟光影时，顶面始终参与遮光与反射。','建议壁灯与吊灯用 2,700 K 暖光，操作台和阅读灯用 3,000 K。分路调光，晚间可单开壁炉侧灯和书架灯。')]):
 xx=46+359*j;line(xx,384,xx+330,384);txt(xx,342,hd,21,'title',leaf)
 yy=para(xx,298,a,326,15,25)
 para(xx,yy-15,b0,326,15,25)
line(46,112,1106,112)
txt(46,80,'参考图选自业主提供的小红书收藏，含 Minotti 深圳 · Vincy 的 Coupé 实拍、DCEO DESIGN 河颂映象府及它山设计书房。',13,'sans',sub)
txt(46,52,'本册供造型与材料讨论。现场开口、设备安装、承托及维护空间需在深化设计阶段复核。',13,'sans',sub)
finish()
c.save()
pdf=PdfReader(doc)
assert len(pdf.pages)==10
for i,p in enumerate(pdf.pages):print(i+1,p.extract_text().splitlines()[:3])
with zipfile.ZipFile(out.parent/'润府143-浅木与羊毛-8张原图.zip','w',zipfile.ZIP_STORED) as z:
 for i in [7,1,2,3,4,5,8,6]:z.write(imgs[i],imgs[i].name)
print(doc,doc.stat().st_size)


