switches=[]
def bar(n,a,c,r,m):
 q=[];tube(q,n,a,c,r,m);return q[0]
def curve(n,pts,r,m,loop=False):
 g=b.data.curves.new(n,'CURVE');g.dimensions='3D';g.bevel_depth=r*.001;g.bevel_resolution=2;g.use_fill_caps=True
 seg=g.splines.new('POLY');seg.points.add(len(pts)-1)
 for q,(x,y,z) in zip(seg.points,pts):q.co=(x*.001,-y*.001,z*.001,1)
 seg.use_cyclic_u=loop;o=b.data.objects.new(n,g);sc.collection.objects.link(o);o.data.materials.append(m);return o
def oval(n,x,y,z,rx,ry,rz,m,a=0,tilt=0):
 v=[];f=[]
 for i in range(17):
  e=pi*(i/16-.5)
  for j in range(32):
   t=pi*j/16;X=cos(e)*cos(t)*rx;Y=sin(t)*cos(e)*ry;Z=rz*sin(e)
   X,Z=X*cos(tilt)+Z*sin(tilt),Z*cos(tilt)-X*sin(tilt)
   v.append((x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a),z+Z))
   if i:t1=(i-1)*32+j;t2=(i-1)*32+(j+1)%32;f.append((t2,t1,t1+32,t2+32))
 o=mesh(n,v,f,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def groupmesh(n,items,m):
 v=[];f=[]
 for x,y,z,w,d,h in items:
  off=len(v)
  v.extend([(x+a*w*.5,y+c*d*.5,z+t*h) for t in [0,1] for a,c in [(-1,1),(1,1),(1,-1),(-1,-1)]])
  for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:f.append(tuple(off+k for k in face))
 return mesh(n,v,f,m)
def edge_bevel(o,rad=1):
 be=o.modifiers.new('刨边','BEVEL');be.width=rad*.001;be.segments=3;be.harden_normals=True
 o.modifiers.new('柔化','WEIGHTED_NORMAL')
 return o
planks=[wood('亚麻宽板'+str(i),c,c2,0) for i,(c,c2) in enumerate([('b09b81','c7b497'),('b4a085','caba9f'),('b9a78e','d1bfa5'),('b39f85','c6b598'),('b5a48c','c8b6a2')])]
sets=[[] for m in planks]
for j in range(49):
 y=114+232*j;x=-R.uniform(0,2440)
 while x<11870:
  size=R.uniform(1870,2870)
  if y>970 and y<11420:
   l=max(x,180);r=min(x+size,11870)
   if l<r-4:pick(sets).append(((l+r)/2,y,-1.25,r-l-1.3,230.8,1.83))
  x+=size
for m,blocks in zip(planks,sets):edge_bevel(groupmesh('室内宽板',blocks,m),.39)
M['slab'].data.materials[0]=shadeWood
for x,y,z,w,d in [(5480,8724,1,3390,2730),(9485,8060,1,1740,1920)]:
 mm=rug if x==5480 else teal
 box('平织毯',x,y,z,w,d,10,mm,4)
 for offset in [37,45]:
  curve('锁边',[(x+u*(w/2-offset),y+v*(d/2-offset),11.16) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]],1,umberRug,True)
# high level reveals and skirtings follow the model's inside returns.
for x,y,w,d in [(3244,8754,8,2300),(8176,8951,8,2690),(8394,8340,8,1477),(2460,6614,1410,8),(9210,6735,690,8),(3240,6711,8,178),(1190,4924,1106,8),(2160,6015,760,8),(4146,3020,8,3810),(8576,2930,8,3475),(6365,1164,4440,8),(10280,9090,12,157),(1756,5520,8,1180),(8184,9866,8,820)]:
 if x in [2160,10280,3240,8184,1190,9210,1756,3244,8176,8394]:continue
 if x not in [9210,1756]:box('踢脚',x,y,0,w,d,50,lightwood,1)
# Pleated cellular shades span only the existing window openings.
for k,drop in [('8F8',411),('8FE',365),('8FD',339),('901',328),('905',247)]:
 x,y,z,w,d,h=envelope(k);side=1 if y<2000 else -1
 a=y+side*81
 v=[];f=[]
 for j in range(1+round(drop/12)):
  for s in [-1,1]:v.append((x+s*(w*.5-18),a+side*12*(j%2),z+h-14-12*j))
  if j:f.append((2*j-2,2*j-1,2*j+1,2*j))
 mesh('日夜蜂巢帘',v,f,blinds)
 box('帘头',x,a,z+h-41,w-32,43,40,blinds,3)
 box('收口底梁',x,a,z+h-24-round(drop/12)*12,w-32,37,13,blinds,2)
# Sculpted upholstered dining chairs and study seating, scaled in their original item frames.
def localobj(k,G,w,d,h,deg):
 x,y=I[k]['x'],I[k]['y']
 b.context.view_layer.update()
 mn,mx=limits(G);a=(mn+mx)*.5
 S=Matrix.Diagonal(Vector((w/(mx[0]-mn[0]),d/(mx[1]-mn[1]),h/(mx[2]-mn[2]),1)))
 tr=Matrix.Translation(Vector((-a[0],a[1],-mn[2]))*.001)
 for o in G:
  # Bake component transforms into the local mesh to prevent shear.
  o.data.transform(S@tr@o.matrix_world);o.matrix_world=Matrix.Translation((x*.001,-y*.001,0))@Matrix.Rotation(-math.radians(deg),4,'Z')
  o['原件']=k
 M[k].hide_render=M[k].hide_viewport=True
def curved(n,rx,ry,c,start,end,z,height,thick,m,slope=0,rounding=7,raiseby=0):
 v=[];fs=[]
 for j in range(49):
  a=start+(end-start)*j/48;u=cos(a);v0=sin(a)
  for offset,lev in [(0,0),(thick,0),(thick,1),(0,1)]:
   v.append(((rx-offset+slope*lev)*u,(ry-offset+slope*lev)*v0+c,z+height*lev+raiseby*lev*max(0,-v0)))
  if j:
   for i in range(4):
    p=(j-1)*4+i;q=(j-1)*4+(i+1)%4;fs.append((q,p,p+4,q+4))
 fs.extend([(0,1,2,3),(195,194,193,192)])
 o=mesh(n,v,fs,m)
 for p in list(o.data.polygons)[:-2]:p.use_smooth=True
 return edge_bevel(o,rounding)
for k in [k for k in M if I[k]['type']=='chair' and k.startswith('N')]:
 G=[oval('餐椅 软座',0,16,446,221,219,43,leather),
 curved('餐椅 弯曲木',222,218,23,pi-.22,2*pi+.22,640,131,21,honey,10,8,49),
 curved('餐椅 内衬',204,197,23,pi-.13,2*pi+.13,656,103,23,leather,9,10,46)]
 for i in [-1,1]:
  for j in [-1,1]:
   x=i*(148 if j==1 else 132);y=163*j+6
   G.append(bar('餐椅 腿',(i*179,j*193,6),(x,y,443),14,honey))
   if j==-1:G.append(bar('餐椅 后撑',(x,y,404),(i*153,-127,726),13,honey))
  G.append(bar('餐椅 扶手撑',(i*194,53,411),(i*214,44,678),12,honey))
 G.append(oval('餐椅 座框',0,14,412,211,206,25,shadeWood))
 localobj(k,G,460,480,820,I[k]['a'])
M['415'].hide_viewport=M['415'].hide_render=True
x,y=I['415']['x'],I['415']['y']
edge_bevel(box('415 餐桌',x,y,691,800,2000,59,wal),17)
for off in [-609,609]:
 lathe('415 柱脚',x,y+off,0,[(0,165),(22,165),(26,171),(43,174),(659,151),(688,152),(691,156)],honey,80)
for k in ['N16f1b8215de5','N85be7e14e8f1']:
 q=I[k];m=bone if k[1]=='1' else teal
 G=[cyl('单椅 底盘',0,0,0,337,80,gun),oval('单椅 厚座',0,15,214,476,453,186,m),oval('单椅 坐垫',0,65,354,393,390,79,m),curved('单椅 围背',472,444,29,pi-.53,2*pi+.53,230,355,115,m,18,48,235),oval('单椅 腰托',0,-209,538,305,114,153,m)]
 localobj(k,G,q['w'],q['d'],q['h'],q['a'])
 for o in G:o.location.z+=q['z']*.001+(.1 if k==chair else 0)
G=[box('书房沙发 基座',0,0,0,1310,544,118,umber,39),box('书房沙发',0,5,95,1438,607,228,leather,103),box('书房沙发 靠背',0,-217,251,1438,179,500,leather,82)]
for s in [-1,1]:
 G.append(box('书房沙发 扶手',s*655,0,174,128,610,411,leather,61))
 G.append(box('书房沙发 坐垫',s*291,76,267,577,466,157,leather,69))
 G.append(box('书房沙发 软靠',s*289,-115,397,570,159,354,leather,75))
localobj('3A0',G,1438.419,617.046,755,-90)
# Handle detail on the three doors and cabinetry.
for x,y in [(1990,6210),(2460,6210),(2928,6210)]:
 box('斗柜扣手',x,y,717,115,21,9,softmetal,3)
for y in [8490,8890,9290,9850,10250]:box('抽屉拉手',7874 if y<9400 else 8833,y,678,17,98,9,softmetal,2)
for x,y,z,w,d,h in [(8162,7225,1040,50,33,24),(3258,7185,1050,50,32,22)]:
 box('房门锁',x,y,z,w,d,h,steel,4)
