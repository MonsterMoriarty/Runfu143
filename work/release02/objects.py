# Optical detail at shelf fronts. All CAD carcasses, including the diagonal, retain their outer outline.
led=mat('层内灯','ffdda0',.55,0,emit=2.5)
switches.append((led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'],0.36,1.74))
metalP=mat('精装压印','ccaf72',.37,.35)
library=[mat('精装 '+i,i,.71) for i in ['4d3227','b49b76','234844','682727','ebe0c7','9c6c46','395366','292321','c1ae8c','965541','585441','2d383a','c5ae86']]
def spun(n,x,y,z,w,d,h,m,ang=0,rad=0):
 o=box(n,0,0,0,w,d,h,m,rad);o.location=(x*.001,-y*.001,z*.001);o.rotation_euler.z=-ang
 return o
def shelf_detail(cx,cy,width,ang,count):
 def place(u,v):return cx+cos(ang)*u-sin(ang)*v,cy+sin(ang)*u+cos(ang)*v
 for j in range(6):
  z=96+j*step
  x,y=place(0,-49)
  spun('暗嵌发光槽',x,y,z+step-21,width-38,8,3,led,ang)
  wid=R.uniform(.49,.94)*width
  start=-width*.5+13 if (j+count)%2 else width*.5-13-wid
  if j==3 and count in [1,2,4]:wid=0
  u=start
  while u<start+wid-31:
   w=min(R.uniform(23,53),start+wid-u-3)
   front=-R.uniform(70,104);h=R.uniform(186,285)
   m=pick(library);x,y=place(u+w*.5,front-91)
   spun('藏书',x,y,z,w,182,h,m,ang,1.7)
   x,y=place(u+w*.5,front-1)
   spun('精装书脊',x,y,z,w,8,h,m,ang,2.3)
   for t in ([.12,.15,.69,.74,.85] if R.random()>.5 else [.10,.76,.79]):
    x,y=place(u+w*.5,front+3.4)
    spun('烫印',x,y,z+t*h,w*.71,1,2 if t!=.69 else 6,metalP,ang)
   u+=w+R.uniform(1,4)
  if wid==0 or (width-wid>221 and wid>0):
   pos=0 if wid==0 else (width*.5-109)*(1 if start<(-width*.5+30) else -1)
   x,y=place(pos,-158)
   if j%2:
    lathe('藏器',x,y,z,[(0,42),(8,58),(46,77),(87,76),(127,48),(136,25),(193,18),(199,25),(209,25),(209,18)],pick([olive,china,blue]),40)
   else:
    for h in range(3):spun('平放书',x,y,z+26*h,185,215,25,pick(library),ang+.17*h,2)
for idx,cfg in enumerate([(9691.338,6739,680,0),(10191.338,6880,380,pi/4),(10332.338,7480,872,pi/2),(10337.3+416,9605,787,0),(3490,10092,322,-pi/2)]):
 shelf_detail(*cfg,idx)
for z in [1185,1575,1930,2276]:box('酒柜内藏灯槽',3591,10865,z-3,9,1010,3,led)
for obj in wine:
 if '酒瓶' in obj.name and '横' not in obj.name:
  x,y,z=bb(obj)[0];x+=39;y+=39
  cyl('酒标',x,y,z+59,39.5,76,pick([paperM,red,china]))
  cyl('酒封',x,y,bb(obj)[1,2]-44,16.4,45,pick([metalP,red,ink]))
  cyl('酒标缎线',x,y,z+75,40,4,metalP)
def vase(x,y,z,m,S=1):
 lathe('手制器',x,y,z,[(a*S,r*S) for a,r in [(0,47),(7,53),(34,65),(92,86),(130,80),(175,37),(189,24),(225,23),(230,29),(230,19)]],m,44)
def sprig(x,y,z,S=1):
 for i in range(8):
  ang=i*2.4
  size=R.uniform(225,481)*S
  path=[(x+cos(ang)*size*.49*t*t,y+sin(ang)*size*.37*t*t,z+t*size) for t in [j/15 for j in range(16)]]
  curve('枝',path,1.5*S,olive)
  for j in range(5,16):
   a1,b1,c1=path[j];a=ang+(-1)**j*1.3
   oval('叶',a1+S*21*cos(a),b1+S*21*sin(a),c1+S*8,32*S,10*S,1.7*S,leaf,a,-.23)
def teacup(x,y,z,m):
 lathe('杯',x,y,z,[(0,22),(4,24),(14,29),(44,38),(46,38),(46,35),(36,32)],m)
 cyl('茶汤',x,y,z+36,32,2,umber)
def fruit(x,y,z,count,m=wal):
 lathe('果盘',x,y,z,[(0,84),(9,92),(24,126),(59,167),(73,173),(75,162),(54,148),(20,94)],m,52)
 for j in range(count):
  t=j*2.39;r=90*(j%3+1)/3
  oval('青梨',x+cos(t)*r,y+sin(t)*r,z+61+21*(j%2),37,37,42,pick([olive,claypot,metalP]))
vase(4439,3401,900,olive);sprig(4439,3401,1095,.97)
vase(3444,10671,863,blue,.76)
vase(8058,9070,800,china,1.07);sprig(8058,9070,1004,.97)
vase(2670,6462,830,chest,.68)
for i in range(3):spun('画册',6350,4770,750+27*i,270,364,26,[teal,paperM,wal][i],.048*i,3)
fruit(6400,4270,750,6)
fruit(5351,1431,900,5,china)
for i in range(2):
 x=5028+i*120;teacup(x,10530,835,china)
teacup(4550,10571,835,china)
for j in range(3):
 spun('封面',8006,8614,800+j*23,204,261,22,pick(library),.037*j,2)
for j in range(3):spun('精装图册',2356,6370,830+j*22,274,209,21,pick(library),.042*j,2)
for q in [2240,2690]:
 curve('吊杆',[(q,6550,1295),(q,6550,1657),(q,6610,1657)],4,gun)
box('龟缸暗托',2471,6399,1281,678,439,19,wal,3)
box('龟缸照明',2471,6399,1641,673,410,19,wal,2)
for xx in [2145,2797]:box('龟缸侧框',xx,6399,1300,10,435,341,gun,2)
for i in range(8):
 x=R.uniform(6120,7080)
 if 6155<x<6650:continue
 cyl('油瓶',x,1360,900,39,189,bottle)
for j in range(3):cyl('咖啡罐',4425,4100+j*144,900,55,120+24*j,[olive,china,red][j])
# Brushed pulls and shallow drawer reveals on the kitchen fronts
for x,y0,y1 in [(4751,2733,4901),(7976,1765,4266)]:
 for z in [485,719,847]:box('横分缝',x,(y0+y1)/2,z,2,y1-y0,3,wal)
 for y in np.linspace(y0,y1,5):box('通缝',x,y,81,3,3,757,wal)
 for y in np.linspace(y0+(y1-y0)/8,y1-(y1-y0)/8,4):
  box('拉手',x,y,764,26,210,7,softmetal,2)
  box('拉手',x,y,548,26,210,7,softmetal,2)
for x in [5010,5550,7020,7544]:box('拉手',x,1765,804,195,18,9,softmetal,2)
# Cups and details on the coffee table; find actual top faces, not the axis-aligned envelope.
def on_top(o,x,y):
 inv=o.matrix_world.inverted();ok,p,n,idx=o.ray_cast(inv@Vector((x*.001,-y*.001,1.54)),inv.to_3x3()@Vector((0,0,-1)))
 return (o.matrix_world@p).z*1000 if ok else None
for x,y in [(5098,8950),(5410,8990),(5245,9260)]:
 z=on_top(M['Icfc2ebf0ebc9'],x,y)
 if z:
  if x<5300:teacup(x,y,z,umber)
  else:lathe('低碗',x,y,z,[(0,52),(9,61),(39,93),(52,100),(52,94),(39,85),(19,51)],olive)
# Inset study lamp with a paper shade.
lathe('阅读灯',9195,7836,610,[(0,74),(8,75),(18,46),(35,38),(51,46),(159,40),(196,21),(247,11),(253,12)],olive,48)
lampshade=mat('纸灯罩','f8dda6',.65,0,emit=1)
switches.append((lampshade.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'],.43,2.4))
lathe('阅读灯罩',9195,7836,834,[(0,136),(3,136),(176,79),(180,78)],lampshade,64)
for z,r in [(834,136),(1013,79)]:cyl('阅读灯包边',9195,7836,z,r+1,3,wal)
# Put short coral lines of warm reflected light along top of cabinetry.
for x,y,w,d in [(4442,3790,16,2134),(8320,3316,24,823)]:
 box('台面暗槽',x,y,1853 if x<5000 else 1605,w,d,2,led)
# Desk surfaces: tactile keyboard, mats, mouse, speakers, wall storage and line lighting.
for k in ['430','438']:
 x,y,z,w,d,h=envelope(k)
 for i in range(6):
  for j in range(round(d/20)):
   box('键帽',x-w*.43+i*(w*.86/5),y-d/2+11+j*20,771,18,17,6,gun if j%4 else panel,1.3)
 box('桌垫',10594,y,751,392,741 if k=='430' else 791,3,teal,1)
 oval('鼠标',10585,y+317,775,61,33,23,gun)
for y in [10250,10887]:
 box('悬挂层板',11074,y,1810,189,556,17,wal,3)
 for j in range(3):
  cyl('镜头',11084,y-149+j*144,1827,48,79+j*22,gun)
  cyl('镜头盖',11084,y-149+j*144,1901+j*22,51,18,ink)
for y in [10087,10650,11130]:
 box('挂件',11136,y,1553,68,22,34,softmetal,2)
for y in [10072,10968]:
 box('屏后藏线',11130,y,986,31,49,243,iron,4)
for y in [9772,11295]:box('桌下藏线',11130,y,148,31,45,550,ink)
