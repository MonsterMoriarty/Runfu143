bronze=mat('亚光古铜','957551',.38,.71)
verdigris=mat('墨绿细漆','344c42',.54,0,'45584a',(3,4,5),.00013)
parch=mat('纸麻灰泥','c8b597',.84,0,'d5c7ad',(22,23,19),.00032)
pale=mat('暖灰泥','dbceba',.86,0,'e8dcca',(10,10,10),.00029)
aged=mat('铜锈','745037',.37,.67,'a67c50',(36,32,37),.00043)
def pic(n,file,emit=0):
 m=mat(n,'ffffff',.76);g=m.node_tree;p=g.nodes['Principled BSDF']
 t=g.nodes.new('ShaderNodeTexImage');t.image=b.data.images.load(str(folder/file))
 g.links.new(t.outputs[0],p.inputs[0])
 if emit:
  g.links.new(t.outputs[0],p.inputs['Emission Color'])
  p.inputs['Emission Strength'].default_value=emit
 return m
def printX(n,x,y,z,w,h,m,sign=1,start=0,end=1):
 o=mesh(n,[(x,y+v*w*sign,z+t*h) for v,t in [(.5,0),(-.5,0),(-.5,1),(.5,1)]],[(0,1,2,3)],m)
 uv=o.data.uv_layers.new()
 for item,pt in zip(uv.data,[(start,0),(end,0),(end,1),(start,1)]):item.uv=pt
 return o
def roundrect(cx,cy,w,h,r):
 return [(cx+u*(w/2-r)+r*cos(pi/2*(a+j/12)),cy+v*(h/2-r)+r*sin(pi/2*(a+j/12))) for a,(u,v) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(13)]
def frameX(n,x,y,z,w,h,r,t,m):
 return curve(n,[(x,u,v) for u,v in roundrect(y,z,w,h,r)],t,m,True)
def frameY(n,x,y,z,w,h,r,t,m):
 return curve(n,[(u,y,v) for u,v in roundrect(x,z,w,h,r)],t,m,True)
def slab(n,x,y,z,w,d,h,r,m,bev=1):
 pts=roundrect(x,y,w,d,r);cnt=len(pts)
 vv=[(a,b0,H) for H in [z,z+h] for a,b0 in pts]
 ff=[list(range(cnt)),list(reversed(range(cnt,2*cnt)))]+[(j,(j+1)%cnt,(j+1)%cnt+cnt,j+cnt) for j in range(cnt)]
 return edge_bevel(mesh(n,vv,ff,m),bev)
def replace(k):M[k].hide_viewport=M[k].hide_render=True
# Wrapped, shallow plaster chimney surround. No change to the fire's original casing.
plaster=mat('壁炉陶灰','bca98b',.77,0,'d0ba9b',(10,9,9),.00031)
for y in [7860,9455]:
 frameX('壁炉边廊压线',3246,y,1330,371 if y<8000 else 450,2430,67,5,pale)
box('壁炉护墙',3247,8643,0,14,1140,2667,parch,4)
for a in [-1,1]:
 box('壁炉护墙 · 铜条',3256,8643+a*562,0,6,6,2665,bronze)
for dx,r,t,mt in [(3268,148,12,pale),(3268,123,3,bronze)]:
 frameX('壁炉壁龛边线',dx,8643,1642,1020-(148-r)*2,1740-(148-r)*2,r,t,mt)
oval('狮首底托',3261,8674,1754,16,365,365,verdigris)
for r,t,mt in [(360,7,aged),(337,1.7,metalP)]:
 curve('黄铜嵌圈',[(3272,8674+r*cos(i*pi/64),1754+r*sin(i*pi/64)) for i in range(128)],t,mt,True)
lion=M['I991971958313'];lion.data.materials[0]=aged;lion.data.materials[1]=umber
replace('Nc18d41bad67d')
box('炉膛',3263,8643,0,46,880,762,charcoal)
for j in [-1,1]:
 box('壁炉立柱',3358,8643+j*446,0,226,108,730,plaster,12)
 box('铸铁侧板',3362,8643+j*390,90,165,23,561,iron,2)
 for i in range(5):box('陶棱',3471,8643+j*446+(i-2)*17,91,9,11,559,pale,4)
box('炉底',3360,8643,0,221,959,94,plaster,8)
box('壁炉檐',3361.5,8643,739,243,1000,61,pale,9)
box('檐下',3359,8643,635,217,972,104,plaster,8)
for z in [90,635,724]:
 box('铜收边',3464,8643,z,18,795 if z<680 else 965,9,bronze,2)
box('铸铁上边',3372,8643,602,166,774,35,iron,3)
box('铸铁下边',3369,8643,90,169,774,37,iron,2)
box('耐热玻璃',3452,8643,127,4,771,475,glass2)
box('炉门扣手',3466,8296,213,10,17,247,bronze,4)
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

switches.append((em.inputs[1],2.3,7))
mesh('炉火',[(3374,8265,132),(3374,9021,132),(3374,9021,527),(3374,8265,527)],[(3,2,1,0)],fire)
coal=mat('余烬','ea500b',.5,0,emit=1.8)
for i in range(38):
 y=8295+i*18
 oval('炭火',R.uniform(3380,3411),y,R.uniform(139,164),27,R.uniform(23,36),R.uniform(14,32),pick([coal,charcoal,ink]))
for j in range(4):bar('炭枝',(3418,8304+j*146,145),(3404,8532+j*146,202),20,ink)
vase(3367,9024,800,olive,.83)
for i in range(3):
 spun('旧书',3372,8368,800+26*i,129,201,25,library[2+i],.062*i,1)
oval('铜质镇纸',3362,8390,917,37,37,41,aged)
# A genuine geographic silhouette printed as an original two-hemisphere engraving
atlas=pic('海图','atlas.png')
for x,y,z,w in [(8390,8363,1560,1130)]:
 s=1 if x==8390 else -1
 h=w*.685
 for dep,W,H,mm in [(14,w+142,h+122,shadeWood),(26,w+119,h+99,bronze),(29,w+108,h+88,paperM)]:
  box('海图裱框',x+s*dep,y,z-H/2,9,W,H,mm,2)
 printX('双半球',x+34*s,y,z-w*.32857,w,w*.65714,atlas,s)
 frameX('地图外框',x+33*s,y,z,w+134,h+114,5,7,umber)
horizon=pic('远岫','horizon.png',1.28)
for i,y in enumerate([10071.83,10967.65]):
 printX('山景双屏',10927.47,y,857.86,852.61,397.13,horizon,-1,i*.506,i*.506+.494)
load('joinery')
load('coupe')
load('lion')
