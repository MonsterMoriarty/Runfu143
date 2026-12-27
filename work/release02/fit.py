import math
from math import sin,cos,pi
def mesh(name,v,f,mat=white):
 data=b.data.meshes.new(name)
 data.from_pydata([(x*.001,-y*.001,z*.001) for x,y,z in v],[],f)
 data.update();data.materials.append(mat)
 o=b.data.objects.new(name,data);sc.collection.objects.link(o)
 return o
def box(n,x,y,z,w,d,h,mat=white,r=0):
 # z at base
 v=[(x+a*w/2,y+c*d/2,z+t*h) for t in [0,1] for a,c in [(-1,1),(1,1),(1,-1),(-1,-1)]]
 o=mesh(n,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
 if r:
  be=o.modifiers.new('小圆角','BEVEL');be.width=r/1000;be.segments=3;be.harden_normals=True
  o.modifiers.new('法线','WEIGHTED_NORMAL')
 return o
def lathe(n,x,y,z,profile,mat=white,N=32):
 vs=[(x+r*cos(t*2*pi/N),y-r*sin(t*2*pi/N),z+h) for h,r in profile for t in range(N)]
 fs=[tuple(range(N-1,-1,-1))]
 for i in range(len(profile)-1):
  for t in range(N):
   a=i*N+t;k=i*N+(t+1)%N;fs.append((a,k,k+N,a+N))
 fs.append(tuple(range(len(vs)-N,len(vs))))
 o=mesh(n,vs,fs,mat)
 for p in list(o.data.polygons)[1:-1]:p.use_smooth=True
 return o
def cyl(n,x,y,z,r,h,m=white):return lathe(n,x,y,z,[(0,r),(h,r)],m)
def envelope(k):
 q=I[k]
 return (q['x'],q['y'],q['z'],q['w'],q['d'],q['h'])
# Fixed cabinet extents. The 100 mm lower plinth meets the existing return table.
wine=[]
def winebox(*args):wine.append(box(*args))
M['490'].hide_render=True;M['490'].hide_viewport=True
winebox('490 背板',3250,10865,735,20,1115,1565,mid)
for y in [10318.5,11411.5]:winebox('490 边板',3440,y,735,400,22,1565,white,1.8)
winebox('490 台面内收口',3430,10865,735,380,1071,100,white)
for z in [837,1185,1575,1930,2276]:
 winebox('490 搁板',3440,10865,z,400,1071,24,white,2.5)
 winebox('490 内嵌槽',3557,10865,z-.3,13,1055,2,edge)
winebox('490 竖隔板',3440,11048,861,396,18,1415,white,1.5)
for level in [1209,1599,1954]:
 for y in [11136,11305]:winebox('490 瓶托',3436,y,level+140,344,148,13,white,2)
for z,ys in [(861,[10399,10506,10613,10835,10947]),(1209,[10410,10510,10610]),(1599,[10720,10844,10956])]:
 for i,y in enumerate(ys):
  h=(287,309,273)[i%3]
  wine.append(lathe('490 酒瓶',3445+11*(i%3),y,z,[(0,35),(4,39),(h-109,39),(h-97,35),(h-74,15),(h-14,14),(h-12,16),(h,16)],mid))
for y in [10404,10522,10640,10758,10876]:wine.append(lathe('490 杯具',3512,y,1954,[(0,35),(4,35),(10,4),(95,4),(104,27),(119,43),(146,46),(205,36)],white))
for y in [11137,11301]:
 for z in [861,1002,1209,1362,1599,1752,1954,2107]:
  o=lathe('490 横卧酒瓶',0,0,0,[(0,36),(4,41),(192,41),(219,36),(235,14),(297,14),(297,16),(309,16)],mid)
  o.location=(3.29,-y*.001,(z+51)*.001);o.rotation_euler.y=pi/2
  wine.append(o)
# Range axis is the original hob's. All accessories are fixed to the original wall.
cook=I['48A']['y']
box('厨房 珐琅板预留面',8579,3020,930,2,2520,1770,mid)
box('厨房 吸油烟机排烟罩',8431,cook,1750,292,402,950,white,5)
box('厨房 吸油烟机',8316,cook,1610,524,1000,150,white,10)
box('厨房 操控条',8053.5,cook,1630,4,930,20,edge,1)
for s in [-1,1]:
 box('厨房 滤网',8307,cook+s*214,1609,374,391,4,edge)
 for j in range(8):box('厨房 进风格',8150+j*42,cook+s*214,1606,12,370,3,mid)
box('厨房 磁吸架',8557,2270,1460,40,752,42,edge,3)
box('厨房 调料架',8503,2100,1360,144,401,12,white,3)
for j in range(3):
 y=1970+j*122;cyl('调味瓶',8501,y,1372,42,110);cyl('盖',8501,y,1482,44,16,mid)
for j in range(3):
 y=2404+j*90
 box('磁吸钩',8520,y,1451,42,18,28,mid,3)
 cyl('挂件',8495,y,1217,8,250,mid);lathe('挂件',8495,y,1150,[(0,9),(4,24),(43,33),(60,26),(80,7)],mid)
# The pegboard is a flush wall facing in front of W47/W48/W50. 36 x 54 fields.
v=[];fs=[]
for iy in range(36):
 for iz in range(54):
  y=9645+50*iy;z=25+50*iz
  start=len(v)
  for radius in (0,6.6):
   for i in range(16):
    a=2*pi*i/16; r=radius or 25/max(abs(cos(a)),abs(sin(a)))
    v.append((11169.4,y+cos(a)*r,z+sin(a)*r))
  for i in range(16):
   a=start+i;k=start+(i+1)%16;fs.append((a,k,k+16,a+16))
peg=mesh('3C4 电竞墙 满墙洞洞板 1800 x 2700',v,fs)
box('3C4 孔内衬',11169.8,10520,0,.2,1800,2700,shadow)
for y in [10220,10820]:box('3C4 拼合线',11169.23,y,0,.3,2,2700,edge)
# A small detachable headset, two hooks and a controller stand on the existing panel.
for y in [9819,9945,11120]:
 box('洞洞板 挂钩',11120,y,1521,98,14,14,mid,3)
 box('洞洞板 挂钩',11079,y,1528,14,14,28,mid,3)
cv=b.data.curves.new('电竞耳机','CURVE');cv.dimensions='3D';cv.bevel_depth=.010;cv.bevel_resolution=4
sp=cv.splines.new('POLY');sp.points.add(32)
for j,p in enumerate(sp.points):
 a=pi*j/32;p.co=(11.11,-9.819+.095*cos(a),1.414+.13*sin(a),1)
head=b.data.objects.new('电竞耳机',cv);cv.materials.append(edge);sc.collection.objects.link(head)
for s in [-1,1]:
 box('电竞耳机 耳罩',11110,9819+s*87,1333,90,46,114,mid,21)
 box('电竞耳机 软垫',11110,9819+s*54,1336,87,27,110,edge,13)
# A shallow door-mounted writing board. No new freestanding furniture.
screen=M['534'];paper=[box('534 擦写板',8422,10896.5,1055,4,611,759,white,1)]
for y in [10588,11205]:paper.append(box('534 收边',8422,y,1048,6,7,773,edge))
for z in [1048,1814]:paper.append(box('534 收边',8422,10896.5,z,6,618,7,edge))
tracks=[]
def top(n,x,y,z,w,d):
 tracks.append(box('悬吊上轨 '+n,x,y,z+.5,w,d,31.5,mid,2))
 tracks.append(box('悬吊槽 '+n,x,y,z,w-14,d-14,2,edge))
top('534',8405,10440,2130,46,1854)
top('55A 55C',12585,5612,2260,2970,62)
top('4F8 4FA',11040,2260,2150,75,2200)
top('50A',12455,3305,2150,1900,48)
top('5A3 5A2 5A4',9690,2205,2100,1400,129)
# 8F9 retained in its saved single glazed hinge configuration.
top('Nec221c3fb997',9778,9140,2074,2776,120)
# Same three-leaf louver in its open state. Original aperture and jambs preserved.
tri='Nec221c3fb997'
opened=[]
def op(*a):opened.append(box(*a))
for x in [8403]:op('三联门 立框',x,9140,0,26,120,2100,edge)
for j in range(3):
 x=10683+j*18;y=9102+j*38;w=1888/3-2
 for s in [-1,1]:op('三联门 开启',x+s*(w-32)/2,y,6,32,34,2067,mid)
 for z in [6,2041]:op('三联门 开启',x,y,z,w-64,34,32,mid)
 for h in range(47):op('三联门 开启',x,y,38+2003*h/47,w-64,24,36,white)
for y in [9081,9199]:op('三联门 右侧夹口',10317,y,0,26,2,2074,edge)
def pose(n):
 for o in [screen]+paper:o.location.y=(-10.8965 if o==screen else 0)+(.90 if n in ['06','06d','06g','06f'] else 0)
 isopen=n in ['08','08b','08c','08d','08e','05c','06f']
 for o in opened:o.hide_render=o.hide_viewport=not isopen
 M[tri].hide_render=M[tri].hide_viewport=isopen
 b.context.view_layer.update()
pose('01')
if Path('lighting.py').exists():load('lighting')
# Delineate the existing entry leaf and the inside lock at its existing handle.
box('8F4 门锁',2934,4825,911,64,9,246,edge,4)
box('8F4 锁芯',2934,4833,1085,39,7,38,mid,3)
box('8F4 门内拉手',2894,4856,1008,116,15,16,edge,4)

load('deck')
load('balcony')
load('amend')
