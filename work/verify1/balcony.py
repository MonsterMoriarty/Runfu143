# Both additions are dimensioned to the inside face of the balcony window and sit on the deck.
from mathutils import Vector
camp=[];tea=[]
def tube(group,n,start,stop,r,m=edge):
 start=Vector((start[0],-start[1],start[2]));stop=Vector((stop[0],-stop[1],stop[2]))
 direction=stop-start
 o=cyl(n,0,0,0,r,direction.length,m)
 o.location=start*.001;o.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
 group.append(o)
def fabric(n,rows,m):
 v=[];f=[]
 for j,(y,z,w,dip) in enumerate(rows):
  for i in range(25):
   a=(i-12)/12
   v.append((7890+w*a/2,y,z-dip*(1-a*a)))
   if i and j:
    k=j*25+i;f.append((k-26,k-1,k,k-25))
 o=mesh(n,v,f,m)
 mod=o.modifiers.new('帆布','SOLIDIFY');mod.thickness=.003;mod.offset=0
 for p in o.data.polygons:p.use_smooth=True
 camp.append(o)
fabric('露营椅 坐面',[(11020,398,374,14),(11044,401,374,17),(11126,395,367,21),(11290,389,372,19),(11344,390,378,12)],white)
fabric('露营椅 靠背',[(11342,411,367,10),(11356,489,382,19),(11385,649,390,10),(11392,702,390,5),(11392,710,391,4)],mid)
for s in [-1,1]:
 x=7890+s*188
 tube(camp,'露营椅 折叠管A',(x,11042,112),(x,11342,386),10)
 tube(camp,'露营椅 折叠管B',(x-20*s,11377,112),(x-20*s,11040,392),10)
 tube(camp,'露营椅 靠背柱',(x,11341,371),(x,11388,712),9)
 tube(camp,'露营椅 帆布收边',(x,11031,396),(x,11339,385),7,mid)
 tube(camp,'露营椅 转轴',(x+s*12,11204,254),(x-s*32,11204,254),14,mid)
 for y,t in [(11042,x),(11377,x-20*s)]:
  camp.append(box('露营椅 脚套',t,y,100,24,37,24,edge,5))
tube(camp,'露营椅 头梁',(7702,11390,710),(8078,11390,710),10,mid)
tube(camp,'露营椅 前梁',(7702,11030,389),(8078,11030,389),9)
tube(camp,'露营椅 后梁',(7702,11342,380),(8078,11342,380),10)
tea.append(lathe('小茶几 轻量圆盘',7540,11290,427,[(0,103),(3,109),(6,110),(23,110),(23,105),(14,104),(12,100)],white,64))
tea.append(cyl('小茶几 中柱',7540,11290,164,12,263,mid))
for a in [30,150,270]:
 x=7540+92*cos(a*pi/180);y=11290+92*sin(a*pi/180)
 tube(tea,'小茶几 三脚底架',(7540,11290,186),(x,y,108),7,edge)
 tea.append(cyl('小茶几 脚垫',x,y,100,10,10,mid))
b.context.view_layer.update()
def limits(group):
 a=np.array([bb(o) for o in group])
 return np.array([a[:,0].min(axis=0),a[:,1].max(axis=0)])
for k,g,expect in [('茶几',tea,[[7430,11180,100],[7650,11400,450]]),('椅',camp,[[7690,11020,100],[8090,11400,720]])]:
 assert np.allclose(limits(g),expect,atol=.005,rtol=0),(k,limits(g))
 for door in ['8F9','8FA','534','905']:
  r=limits(g);d=bb(M[door])
  assert np.any(r[1]<d[0]) or np.any(r[0]>d[1]),(k,door)
assert limits(tea)[1,0]<limits(camp)[0,0]
print('WINDOW SET',limits(tea),limits(camp))
for k,n in {'8F9':'玻璃门 · 景观阳台与地台','8FA':'玻璃门 · 景观阳台与客厅','534':'木百叶门 · 景观阳台与办公间 · 上吊无地轨','905':'电动推拉窗 · 上下开启'}.items():
 M[k]['分界']=n
M['905']['上下电动升降']=True
M['383']['区域']='酒柜至办公间百叶门 · 含景观阳台 · 塑木地板 · 完成面 +100 mm'
# A fascia within the frame envelope for the electric actuator.
box('905 上下电动推拉窗 上盒',7580,11485,2250,1132,27,48,mid,2)
# Door hinges follow 8FA (mirrored 180 degrees) and 8F9 (long axis y).
# Revolve each entire 42 mm leaf, including the projected handle and hinge plates.
def clear_swing(key,axis,sign):
 v=coords(M[key]);p=v[:,:2]
 sel=(p[:,0]>7006.3)&(p[:,0]<7903.7) if key=='8FA' else (p[:,1]>10696.3)&(p[:,1]<11393.7)
 p=p[sel & (v[:,2]>104) & (v[:,2]<2174)]
 assert len(p)>20
 if key=='8F9':
  # A swept disk overbounds all intermediate angles, including the handle.
  radius=np.max(np.linalg.norm(p-axis,axis=1))
  dtea=math.dist(axis,(7540,11290))-110
  dseat=math.dist(axis,(7690,11020))
  print('8F9',radius,dtea,dseat,flush=True)
  assert min(dtea,dseat)>radius
 else:
  for a in np.linspace(0,sign*pi/2,181):
   rotated=(p-axis) @ np.array([[cos(a),sin(a)],[-sin(a),cos(a)]])+axis
   assert rotated[:,1].max()<11020
clear_swing('8F9',[6944,10700],-1)
clear_swing('8FA',[7900,10336],1)
assert limits(camp)[0,1]-10420>=599.99
assert limits(camp)[1,0]<before['534'][0,0]

