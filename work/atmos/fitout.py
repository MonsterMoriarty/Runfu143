# Decorative details in a separate collection. All positions follow drawing XY in metres.
from math import pi,sin,cos,radians
from random import uniform as U,choice as pick
decor=b.data.collections.new('渲染饰面与灯饰');sc.collection.children.link(decor)
def mesh(n,v,f,m,bevel=0):
 g=b.data.meshes.new(n);g.from_pydata(v,[],f);g.materials.append(m);g.update()
 a=b.data.objects.new(n,g);decor.objects.link(a)
 if bevel:
  be=a.modifiers.new('圆角','BEVEL');be.width=bevel;be.segments=3;be.harden_normals=True
 return a
cube=[(a,b0,c) for c in [-.5,.5] for b0 in [-.5,.5] for a in [-.5,.5]]
faces=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
def box(n,x,y,z,w,d,h,m,r=0,rot=0):
 a=mesh(n,[(i*w,j*d,k*h) for i,j,k in cube],faces,m,r)
 a.location=(x,-y,z);a.rotation_euler.z=radians(-rot);return a
def lathe(n,x,y,z,profile,m,num=32):
 v=[(r*cos(i*2*pi/num),r*sin(i*2*pi/num),h) for r,h in profile for i in range(num)]
 f=[(k*num+i,k*num+(i+1)%num,(k+1)*num+(i+1)%num,(k+1)*num+i) for k in range(len(profile)-1) for i in range(num)]
 f.extend([tuple(reversed(range(num))),tuple(range(len(v)-num,len(v)))])
 a=mesh(n,v,f,m);a.location=(x,-y,z)
 for p in a.data.polygons:
  if len(p.vertices)==4:p.use_smooth=True
 return a
def cyl(n,x,y,z,rad,h,m,rad2=None):
 return lathe(n,x,y,z,[(rad,0),(rad2 if rad2!=None else rad,h)],m)
def beam(n,p,q,rad,m):
 a=Vector((p[0],-p[1],p[2]));v=Vector((q[0],-q[1],q[2]))-a
 ob=cyl(n,*p,rad,v.length,m);ob.rotation_euler=v.to_track_quat('Z','Y').to_euler();return ob
def mark(n,p,q,m,d=.001):
 beam(n,p,q,d,m)
def surround(n,x,y,z,w,d,h,m,r=.001):
 for a in [-1,1]:
  box(n,x+a*(w-d)/2,y,z,d,d,h,m,r)
  box(n,x,y,z+a*(h-d)/2,w-2*d,d,d,m,r)
def ring(x,y):
 cyl('天花 · 窄边射灯',x,y,2.696,.041,.004,black)
 cyl('天花 · 内杯',x,y,2.694,.032,.002,bronze)
 cyl('天花 · 暖光',x,y,2.693,.016,.002,linen)
def strip(n,xyz,w,d,power,dir=(0,0,-1),col=(1,.575,.29)):
 a=light(n,xyz,power,w,col,dir,d);return a
def spot(n,p,q,power,cone=50):
 a=light(n,p,power,.052,(1,.67,.394),tuple(q[i]-p[i] for i in range(3)),kind='SPOT')
 a.data.spot_size=radians(cone);a.data.spot_blend=.78
 return a
for x,y in [(3.91,8.52),(3.91,8.79),(7.62,8.47),(7.62,8.74),(4.02,7.01),(6.30,6.70),(6.55,6.70),(7.61,6.37),(7.61,6.11),(5.19,3.32),(7.54,3.32),(5.19,1.84),(7.54,1.84),(8.91,7.44),(9.82,7.44),(9.22,8.54),(9.94,8.54),(2.26,5.94),(2.66,5.94),(9.16,9.71),(10.38,9.71),(10.38,11.07)]:ring(x,y)
# Walnut reveals and skirtings
for x,y0,y1 in [(3.249,7.61,10.31),(8.17,7.61,10.3),(8.40,7.61,9.08),(8.40,9.22,10.4),(10.318,8.11,8.91)]:
 box('顶边阴角',x,(y0+y1)/2,2.681,.026,y1-y0,.034,ebony,.002)
 box('贴脚线',x,(y0+y1)/2,.046,.022,y1-y0,.09,ebony,.002)
 for j in range(1,5):
  box('分缝',x,y0+(y1-y0)*j/5,1.37,.006,.004,2.59,black)
for y,x0,x1 in [(6.607,1.76,3.24),(6.747,8.39,9.21),(9.069,8.39,10.33),(11.38,3.24,6.86)]:
 box('胡桃封边',(x0+x1)/2,y,2.672,x1-x0,.028,.056,nut,.002)
# Window blinds and fittings
blind=surf('亚麻百叶','987554',.57,0,'c9ad84',(2,2,46),.00018)
cord=surf('百叶拉带','605143',.63)
def blinds(x,y,top,w,drop,spacing=.038,m=blind,angle=-.35):
 box('窗帘盒',x,y,top,w,.07,.058,nut,.003)
 for i in range(int(drop/spacing)):
  a=box('窗帘 · 木百叶',x,y,top-.045-i*spacing,w,.052,.0025,m)
  a.rotation_euler.x=angle
 for s in [-1,1]:
  box('编带',x+s*(w*.387),y+.023,top-drop/2-.021,.012,.002,drop,cord)
blinds(5.37,1.157,2.389,1.408,.65,.033)
blinds(7.58,1.157,2.389,.739,.65,.033)
blinds(7.58,11.394,2.343,1.192,2.05,.041,nut,.10)
blinds(9.43,11.38,2.409,2.066,1.88,.042,blind,-.17)
# Linen at the big picture window, draping only the existing opening.
voile=surf('本白窗纱','f7eddb',.92,0,'e6d9bd',(95,95,.87),.00012)
nt=voile.node_tree;L=nt.links.new
tr=nt.nodes.new('ShaderNodeBsdfTransparent')
mix=nt.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.49
L(nt.nodes.get('Principled BSDF').outputs[0],mix.inputs[1]);L(tr.outputs[0],mix.inputs[2]);L(mix.outputs[0],nt.nodes.get('Material Output').inputs[0])
def drape(x0,x1,y,z0,top):
 n=round((x1-x0)*56);m=14;verts=[];quads=[]
 for i in range(n+1):
  x=x0+(x1-x0)*i/n
  for j in range(m+1):
   t=j/m;phase=x*39+.35*sin(x*17)+.24*cos(x*11+t*5)
   vert=(x+.006*sin(3*t+x*12),-y+.034*sin(phase)+.006*sin(phase*2),z0+t*(top-z0)+.003*cos(phase))
   verts.append(vert)
   if j and i:
    v=i*(m+1)+j;quads.append((v-m-2,v-1,v,v-m-1))
 a=mesh('垂纱',verts,quads,voile)
 for p in a.data.polygons:p.use_smooth=True
 sub=a.modifiers.new('柔纱','SUBSURF');sub.render_levels=2
drape(3.681,6.835,11.373,.112,2.47)
box('窗楣',5.05,11.34,2.57,3.62,.174,.26,nut,.008)
box('窗楣 · 细收边',5.05,11.24,2.44,3.62,.022,.015,brass,.003)
# Raised garden balcony and false louvre screen
box('景观阳台 · 透光顶',7.578,10.905,2.684,1.127,.893,.02,linen,.005)
for x in [7.001,8.157]:box('顶窗框',x,10.92,2.662,.037,.98,.064,nut,.002)
for y in [10.44,11.38]:box('顶窗框',7.58,y,2.662,1.12,.042,.064,nut,.002)
for j in range(36):box('地台 · 拼板线',3.26+j*.1425,10.865,.1003,.0016,1.11,.0005,bronze)
box('地台 · 铜条',5.815,10.303,.088,5.15,.004,.016,brass)
box('地台 · 踢脚暗缝',5.815,10.304,.017,5.15,.006,.033,ebony)
box('假百叶 · 可擦写白板框',8.438,10.904,1.379,.032,.746,.931,brass,.009)
box('假百叶 · 可擦写白板',8.455,10.904,1.379,.009,.718,.908,porcelain,.004)
box('白板笔托',8.474,10.904,.93,.055,.55,.014,bronze,.004)
beam('白板笔',(8.476,10.83,.946),(8.476,10.99,.946),.008,black)
# Hall. Stone cuff and figured cabinet front, copper wall and suspended glass tank.
box('玄关 · 铜棕饰面',2.46,6.576,1.39,1.357,.066,2.537,burnt,.032)
for x in [1.788,3.13]:
 box('竖向边框',x,6.528,1.366,.046,.049,2.645,ebony,.009)
 box('嵌铜',x,6.499,1.35,.004,.004,2.57,brass)
box('顶框',2.46,6.527,2.584,1.354,.052,.202,nut,.01)
for x in [1.786,3.134]:box('玄关 · 洞石端头',x,6.41,.447,.051,.408,.74,limestone,.019)
box('玄关 · 洞石台面',2.46,6.41,.836,1.398,.413,.037,marble,.012)
for i in range(2):
 for j in range(3):
  xx=2.46+(i-.5)*.643; zz=.205+j*.239
  box('斗柜 · 编纹面板',xx,6.207,zz,.638,.027,.232,ebony,.005)
  surround('斗柜 · 边框',xx,6.19,zz,.633,.012,.226,bronze)
  for k in range(31):
   box('斗柜 · 凹凸木刻',xx+(k-15)*.019,6.188,zz,.010,.012,.179,hwood if k%2 else ebony,.004)
  box('斗柜 · 黄铜拉手',xx,6.172,zz+.051,.15,.022,.009,brass,.004)
box('斗柜 · 承托',2.471,6.396,1.283,.83,.458,.033,ebony,.007)
box('斗柜 · 托板铜边',2.471,6.163,1.288,.832,.01,.007,brass)
for x in [2.16,2.78]:
 box('铜支架',x,6.55,1.161,.022,.023,.225,bronze,.004)
 beam('铜承托',(x,6.55,1.061),(x,6.25,1.273),.009,brass)
for x in [2.15,2.79]:
 for y in [6.18,6.615]:box('玻璃缸边',x,y,1.47,.006,.006,.34,nickel)
for y in [6.18,6.615]:box('超白玻璃 · 缸沿',2.47,y,1.636,.64,.007,.006,nickel)
for x in [2.26,2.66]:spot('玄关洗墙',(x,5.94,2.689),(x,6.54,1.35),14,64)
strip('玄关柜底',(2.46,6.155,.081),1.19,.025,2.2)
strip('托板照明',(2.46,6.29,1.249),.78,.018,2.4)
strip('龟缸照明',(2.46,6.35,1.692),.45,.018,2.0)
x=2.949
beam('壁灯',(x,6.541,1.996),(x,6.306,1.996),.012,brass)
cyl('壁灯 · 灯罩',x,6.31,1.83,.132,.156,linen,.061)
cyl('壁灯 · 铜钮',x,6.31,1.981,.02,.041,brass)
light('玄关壁灯',(x,6.30,1.835),6,.057,(1,.51,.19),kind='POINT')
# Dining-kitchen
box('灶后挡水',8.557,3.014,1.347,.022,2.519,.929,onyx,.001)
box('操作台背板',4.163,3.821,1.37,.022,2.18,.962,limestone,.001)
box('操作台灯',4.417,3.812,1.851,.023,2.04,.006,glow)
strip('吊柜下灯',(4.46,3.81,1.841),.056,2.04,14)
for y in [2.93,3.53,4.15,4.69]:
 box('地柜 · 拉手',4.773,y,.77,.032,.111,.012,brass,.004)
for y in [2.02,2.52,3.04,3.55,4.06]:
 box('地柜 · 拉手',7.968,y,.75,.023,.12,.012,brass,.003)
for y in [2.881,3.636]:box('岛台 · 黄铜边条',6.372,y if y>3 else 2.960,.108,1.60,.009,.026,brass,.002)
for i in range(55):
 box('岛台 · 竖凹槽',5.60+i*.0285,3.64,.464,.009,.006,.77,limestone,.002)
for i in range(8):
 box('通风格栅',4.754,2.242,1.81+i*.005,.005,.855,.002,bronze)
for y in [2.15,2.335]:box('冰箱 · 拉手',4.765,y,1.101,.034,.018,.744,steel,.008)
# Inverted scalloped pendant, centred on the existing dining table.
cyl('吊灯 · 底盘',6.39,4.665,2.677,.082,.023,bronze)
cyl('吊灯 · 吊杆',6.39,4.665,1.963,.007,.715,bronze)
lathe('餐吊灯 · 外罩',6.39,4.665,1.737,[(.37,0),(.37,.016),(.295,.118),(.142,.26),(.077,.274)],hwood,84)
lathe('餐吊灯 · 内层',6.39,4.665,1.707,[(.29,0),(.292,.039)],linen,72)
cyl('餐吊灯 · 黄铜尖顶',6.39,4.665,1.998,.031,.089,brass)
light('餐桌光',(6.39,4.665,1.691),20,.47,(1,.73,.43))


# Reading room, filing recess and adjoining two-seat work surface
books=[surf('书脊',p,.54) for p in '732e20 855e3b 49473b 162d37 2b2928 c2a676 d9cfab 794327 2d413a a9997d d4bc9d 382924 e7d8bf 8e8469'.split()]
paper=surf('书页','ded4bb',.69)
def shelf(code):
 o=items[code];side=o['side']
 w=o['d' if side in 'EW' else 'w']/1000
 x=o['x']*.001;y=o['y']*.001;dz=o['z']*.001
 h=o['h']*.001;thick=o['w' if side in 'EW' else 'd']*.001
 n=round((h-.093)/.39);rh=(h-.093)/n
 def local(title,u,v,z,W,D,H,mat,rad=0):
  if side=='S':return box(title,x+u,y+thick/2+v,z+dz,W,D,H,mat,rad)
  return box(title,x+(thick/2+v)*(1 if side=='E' else -1),y+u,z+dz,D,W,H,mat,rad)
 for i in range(n):
  z=.096+rh*i; length=w-.065
  offset=-w/2+.03
  if i>=1:
   local('层板灯槽',0,-.028,z+rh-.022,w-.045,.011,.005,linen)
   if side=='S':strip('书架顶光',(x,y+thick/2-.026,z+rh-.03),w-.054,.028,2.25)
   else:strip('书架顶光',(x+(thick/2-.026)*(1 if side=='E' else -1),y,z+rh-.03+dz),.028,w-.054,1.6)
  bound=length*U(.56,.965)
  if i%3==0:offset+=length-bound
  if i in [2,5] and w>.53:
   for j in range(4):
    local('横置书',-.17,-.15,z+.0145+.029*j,.283+U(0,.05),.21,.028,pick(books),.002)
    local('书芯',-.17,-.045,z+.0145+.029*j,.27,.001,.018,paper)
   offset=.054;bound=w*.416
  cur=0
  while cur<bound-.04:
   bw=U(.018,.049);bh=U(.174,.31);d=U(.146,.205);v=U(-.081,-.03)
   ax=offset+cur+bw/2
   local('精装册',ax,v-d/2,z+bh/2,bw,d,bh,pick(books),.002)
   local('页芯',ax,v-d/2-.005,z+bh,bw-.005,d-.02,.001,paper)
   if random.random()<.8:
    m=pick([paper,brass,ebony])
    for j in [bh-.036,bh-.044,.031]:
     local('烫印',ax,v+.0005,z+j,bw-.006,.0016,U(.001,.0055),m)
   cur+=bw+.002
for code in ['59A','4DE','504','4F5']:shelf(code)
# Warm reading light, inlaid canvas and the blue woven finish from the study reference.
box('阅读区 · 靛蓝织物',9.365,7.909,.0015,1.92,2.322,.003,oxford,.001)
box('办公间 · 靛蓝织物',9.801,10.336,.0015,2.717,2.128,.003,oxford)
box('书房木饰面',8.415,8.332,1.38,.047,1.456,2.626,walnut,.003)
for j in [7.64,8.024,8.45,8.95]:
 box('木皮拼缝',8.441,j,1.35,.003,.003,2.688,ebony)
ink=surf('靛蓝画面','122849',.89,0,'253e68',(26,12,9),.00035)
def painting(x,y,z,w,h):
 box('书房 · 实木画框',x,y,z,.053,w,h,ebony,.005)
 box('书房 · 卡纸',x+.029,y,z,.01,w-.025,h-.025,paper,.001)
 box('书房 · 靛蓝',x+.036,y,z,.006,w*.716,h*.682,ink)
 box('书房 · 青墨',x+.0395,y-w*.197,z,.003,w*.298,h*.682,oxford)
painting(8.469,8.278,1.516,.825,1.04)
painting(8.424,9.82,1.578,.84,.91)
for x,y in [(8.98,7.90),(9.854,7.42)]:
 light('书房漫反射',(x,y,2.638),29,.96,(1,.861,.715),(0,0,-1))
spot('挂画洗墙',(9.22,8.54,2.68),(8.46,8.31,1.38),25,61)
spot('书柜洗墙',(9.82,7.44,2.68),(9.71,6.736,1.27),26,65)
spot('书柜洗墙',(9.94,8.54,2.68),(10.37,7.51,1.17),26,66)
strip('书房间接光',(9.35,7.956,2.60),1.5,.55,6.5,(0,0,1),(1,.853,.68))
def lamp(x,y,z):
 lathe('阅读灯座',x,y,z,[(.094,0),(.097,.018),(.061,.037),(.045,.19),(.025,.23),(.014,.25),(.014,.326)],bronze)
 cyl('铜颈',x,y,z+.219,.013,.114,brass)
 cyl('亚麻灯罩',x,y,z+.29,.164,.168,linen,.09)
 cyl('灯罩边',x,y,z+.289,.165,.006,brass)
 light('台灯光',(x,y,z+.27),8,.098,(1,.614,.329),kind='POINT')
lamp(9.193,7.836,.611)
lamp(8.63,9.731,.893)
for i in range(3):
 box('办公间 · 文档夹',8.61,10.09,.904+i*.027,.265,.192,.024,pick(books),.002)
# Open bar shelves
glassgreen=surf('酒瓶 · 墨绿','12221b',.164,.16)
glassamber=surf('酒瓶 · 茶琥珀','492314',.14,.14)
for i in range(4):
 level=.735+.096+i*(1.565-.093)/4
 if i<3:strip('酒柜灯',(3.595,10.864,level+.323),.032,1,2.4)
 for j in range(9):
  if (j+i*6)%11 in (0,1):continue
  x=3.51+U(-.023,.024);y=10.423+j*.11
  H=U(.242,.297);R=U(.031,.043)
  lathe('酒藏',x,y,level,[(R*.92,0),(R,.01),(R,H*.61),(R*.86,H*.683),(.013,H*.75),(.012,H)],pick([glassgreen,glassgreen,glassamber]),20)
  cyl('酒标',x,y,level+.039,R+.0005,H*.31,pick([paper,ivory,ebony,hide]))
  cyl('瓶封',x,y,level+H-.04,.013,.041,pick([brass,matte,hide]))
# Cabinetry tops and ornamentation
for x,y,w,d,h in [(3.36,10.094,.235,.37,2.4),(3.412,10.864,.391,1.105,2.30),(9.69,6.562,.716,.34,2.4),(10.507,7.48,.337,.918,2.4),(10.761,9.406,.822,.393,2.4),(10.36,6.698,.608,.617,2.4)]:
 box('柜上封板',x,y,(h+2.694)/2,w,d,2.694-h,nut,.003)
# Planter behind the chaise. Integrate a shallow highlight along the wall.
spot('叶面点光',(7.62,8.47,2.689),(7.916,7.934,1.2),22,55)
# Thin inlaid borders around the fireside alcove
box('洞石壁炉背板',3.256,8.656,1.352,.031,1.507,2.677,limestone,.004)
for y in [7.887,9.425]:
 box('壁炉拼边',3.264,y,1.351,.046,.022,2.689,nut,.002)
 box('壁炉铜条',3.289,y,1.351,.004,.006,2.689,brass)
for y in [8.157,9.129]: box('壁炉 · 洞石',3.392,y,.392,.176,.056,.784,marble,.004)
box('壁炉 · 洞石楣',3.392,8.644,.796,.234,1.164,.096,marble,.006)
box('壁炉 · 踢脚',3.389,8.644,.062,.238,1.145,.12,darkstone,.004)
box('壁炉 · 铜箔',3.507,8.644,.124,.01,1.126,.009,brass,.003)
spot('兽首光',(3.91,8.52,2.687),(3.256,8.668,1.726),18,50)
spot('炉光',(3.91,8.79,2.687),(3.356,8.675,.86),9,46)
# Flame plane with distortion and soft edge based on local coordinates.
fire=b.data.materials.new('炉火');fire.use_nodes=True;tt=fire.node_tree
N=lambda typ:tt.nodes.new('ShaderNode'+typ);L=tt.links.new
def arithmetic(op,a,b0):
 u=N('Math');u.operation=op
 for j,q in enumerate([a,b0]):
  if isinstance(q,(float,int)):u.inputs[j].default_value=q
  else:L(q,u.inputs[j])
 return u.outputs[0]
vec=N('TexCoord').outputs['Generated']
split=N('SeparateXYZ');L(vec,split.inputs[0])
stretch=N('VectorMath');stretch.operation='MULTIPLY';L(vec,stretch.inputs[0]);stretch.inputs[1].default_value=(1,4,.62)
fl=N('TexNoise');L(stretch.outputs[0],fl.inputs[0]);fl.inputs['Scale'].default_value=4.4;fl.inputs['Detail'].default_value=6;fl.inputs['Distortion'].default_value=.53
val=arithmetic('SUBTRACT',arithmetic('MULTIPLY',fl.outputs[0],2.38),arithmetic('ADD',split.outputs[2],.586))
em=N('Emission');em.inputs[1].default_value=4.2
rmp=N('ValToRGB');L(val,rmp.inputs[0]);st=rmp.color_ramp.elements;st[0].position=.1;st[0].color=rgb('b11f01');st[1].position=.63;st[1].color=rgb('ffdd80');st.new(.35).color=rgb('fc700d')
L(rmp.outputs[0],em.inputs[0])
ms=N('MixShader');L(arithmetic('MULTIPLY',val,2.6),ms.inputs[0]);L(N('BsdfTransparent').outputs[0],ms.inputs[1]);L(em.outputs[0],ms.inputs[2]);L(ms.outputs[0],tt.nodes.get('Material Output').inputs[0])
mesh('壁炉 · 火焰',[(3.496,-8.253,.167),(3.496,-9.036,.167),(3.496,-9.036,.51),(3.496,-8.253,.51)],[(3,2,1,0)],fire)
for i in range(19):
 y=8.25+i*.042
 beam('炭木',(3.498,y,.145),(3.508,y+U(-.16,.17),U(.166,.218)),U(.009,.021),matte)
light('壁炉余晖',(3.567,8.66,.29),5,.21,(1,.239,.034),kind='POINT')

# Subtle broad reflection from the window, flatwoven floor finish.
graphite=textile('炭棕编织地面','242327','55453a',116)
edging=textile('地毯织边','39302b','574632',140)
box('客厅 · 粗纺铺面',5.483,8.991,.0015,3.195,2.375,.003,graphite,.001)
for j in [-1,1]:
 for v in [.021,.042]:
  box('织边',5.483+j*(1.59-v),8.991,.0033,.007,2.31,.0006,edging)
  box('织边',5.483,8.991+j*(1.18-v),.0033,3.13,.007,.0006,edging)
# The diffuse lighting passes through the glazing. Reflections stay visible on metal and glass.
for x,y,z,p,w,h,direction in [(5.44,11.268,1.27,52,3,1.83,(0,-1,-.14)),(5.72,7.26,2.652,10,2.85,.45,(0,0,-1)),(6.3,1.264,1.65,35,2,1.35,(0,1,-.3))]:
 a=light('反射面',(x,y,z),p,w,(.90,.94,1),direction,h)
 a.visible_glossy=True;a.data.specular_factor=1
# Distant hazy urban massing outside the apertures. Only a backdrop, no cast shadows.
def skyline():
 haze=[surf('远景灰蓝',c,.91,shine=1.59) for c in 'b6c2c5 b9c5c9 afbbbd ece7db d2d7d4 dbdfdb'.split()]
 for y in [-55,55]:
  for i in range(24):
   x=i*6.75-73;w=U(3,6.53);z=U(-6,4.7)
   obj=box('远景',x,y,z-15,w,2,30,pick(haze[1:]))
   obj.visible_shadow=False;obj.visible_diffuse=False
   for j in range(8):
    a=box('远景窗',x,y+(1.025 if y<0 else -1.025),z-.7-1.06*j,w*.84,.03,.395,pick(haze[:3]))
    a.visible_shadow=False;a.visible_diffuse=False
skyline()
for lab in ['缸体','水体']:
 for m in list(b.data.materials):
  if lab not in m.name:continue
  nt=m.node_tree;L=nt.links.new;mix=nt.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.11 if lab=='水体' else .073
  tr=nt.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.65,.86,.81,1) if lab=='水体' else (.95,1,.986,1)
  sh=nt.nodes.new('ShaderNodeBsdfPrincipled');sh.inputs['Base Color'].default_value=rgb('5f9688' if lab=='水体' else '96b5b2');sh.inputs['Roughness'].default_value=.07;sh.inputs['Metallic'].default_value=.32
  L(tr.outputs[0],mix.inputs[1]);L(sh.outputs[0],mix.inputs[2]);L(mix.outputs[0],next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
# The source mesh leaves a tiny leaf tip crossing the office wall. Mask just the protruding part with the wall finish.
for mat in src['If15c7aa5597e'].data.materials:
 if '龟背竹叶' not in mat.name:continue
 nt=mat.node_tree;L=nt.links.new
 geo=nt.nodes.new('ShaderNodeNewGeometry');sep=nt.nodes.new('ShaderNodeSeparateXYZ');L(geo.outputs[0],sep.inputs[0])
 k=nt.nodes.new('ShaderNodeMath');k.operation='GREATER_THAN';k.inputs[1].default_value=8.298;L(sep.outputs[0],k.inputs[0])
 output=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL');sh=output.inputs[0].links[0].from_socket
 mix=nt.nodes.new('ShaderNodeMixShader');L(sh,mix.inputs[1]);L(nt.nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[2]);L(k.outputs[0],mix.inputs[0]);L(mix.outputs[0],output.inputs[0])


