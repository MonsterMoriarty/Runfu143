# Hand modelled, sand-cast lion mask. Section coordinates are depth, lateral offset, elevation.
lionkey='I991971958313'
replace(lionkey)
gm=mat('铸铜 · 深褐','4c3421',.4,.63,'765736',(54,53,70),.00037)
gold=mat('铸铜 · 揩亮','8d6236',.373,.65,'b48c5c',(21,16,23),.00031)
baseMetal=mat('铸铜 · 鬃','664325',.38,.67,'986437',(84,68,67),.00036)
lionParts=[]
def add_piece(x,y,z,rx,ry,rz,mt=aged,a=0,tilt=0):
 lionParts.append(oval('狮首 · 铸件',x,y,z,rx,ry,rz,mt,a,tilt))
def tuft(pts,width,mt,depth=.49):
 ps=[Vector(p) for p in pts];v=[];fs=[]
 for i in range(17):
  u=i/16;t=1-u
  p=ps[0]*t*t*t+3*ps[1]*t*t*u+3*ps[2]*t*u*u+ps[3]*u*u*u
  a=((ps[1]-ps[0])*t*t+2*(ps[2]-ps[1])*t*u+(ps[3]-ps[2])*u*u).normalized()
  d=a.cross(Vector((1,0,0))).normalized()
  normal=d.cross(a)
  r=width*(max(0,sin(pi*u))**.6)*(1.35-.8*u)+.12
  for j in range(20):
   theta=2*pi*j/20
   point=p+r*(sin(theta)*d+cos(theta)*depth*(1+.13*cos(8*theta))*normal)
   v.append(tuple(point))
   if i:
    a0=(i-1)*20+j;a1=(i-1)*20+(j+1)%20;fs.append((a1,a0,a0+20,a1+20))
 obj=mesh('狮首 · 铸纹',v,fs,mt)
 for poly in obj.data.polygons:poly.use_smooth=True
 lionParts.append(obj)
add_piece(39,0,-8,39,211,210,gm)
add_piece(89,0,10,71,164,164,baseMetal)
rr=random.Random(204)
for layer,(t,rad,num,wd) in enumerate([(76,252,43,30),(107,211,36,27),(130,169,31,21)]):
 for j in range(num):
  a=2*pi*(j+layer*.52)/num
  l=rad*rr.uniform(.897,1.033)
  def knot(x,r,offset):return (x,r*sin(a+offset),r*cos(a+offset))
  turn=.13 if sin(a)>0 else -.13
  tuft([knot(t+18,rad*.48,-turn*.7),knot(t+29,rad*.75,-turn*.86),knot(t+rr.uniform(-24,24),l*.91,turn*.37),knot(t-46,l,turn)],rr.uniform(.72,1.16)*wd,rr.choice([baseMetal,aged,gm] if not layer else [baseMetal,aged,aged]),.87)
# Brow planes, round ears, lid edges, nose bridge and split muzzle.
add_piece(137,0,15,68,111,119,aged)
add_piece(148,0,68,58,84,74,aged)
add_piece(174,0,-64,45,81,65,gm)
add_piece(203,0,-86,34,54,42,aged)
for s in [-1,1]:
 add_piece(121,107*s,90,24,40,45,aged)
 add_piece(138,108*s,92,14,28,32,gm)
 add_piece(154,72*s,-9,36,48,47,aged,.09*s)
 add_piece(186,50*s,24,19,30,17,gm)
 add_piece(203,44*s,22,11,15,9,iron)
 add_piece(213,41*s,25,2,3,3,gold)
 tuft([(192,s*14,31),(220,35*s,39),(199,53*s,52),(156,99*s,39)],17,gold,.77)
 tuft([(195,31*s,18),(199,51*s,12),(189,60*s,12),(171,89*s,26)],7,gold)
 tuft([(207,30*s,18),(215,32*s,5),(185,65*s,-11),(174,94*s,-33)],9,baseMetal)
 add_piece(213,s*31,-53,33,41,33,gold,.16*s)
 tuft([(239,s*2,-65),(238,s*17,-84),(221,s*46,-84),(201,67*s,-68)],4.6,gm)
 for i in range(3):
  for j in range(3):add_piece(245-2*j-2*i,s*(20+10*j),-47-7*i+3*j,1.3,1.8,1.65,gm)
 for j in range(6):
  tuft([(171,76*s,-13-j*11),(169,119*s,-28-j*14),(166,134*s,-65-j*13),(144,(149-j*12)*s,-103-j*12)],13,aged,.62)
for i in range(-5,6):
 tuft([(186,13*i,-90),(199,15*i,-126),(153,15*i,-152),(124,17*i,-184+abs(i)*7)],14,baseMetal,.85)
add_piece(205,0,3,35,33,65,aged,0,-.37)
add_piece(240,0,-24,19,45,19,gm)
add_piece(243,0,-31,18,26,15,gm)
for s in [-1,1]:add_piece(255,25*s,-28,6,10,5,ink,s*.34)
for i in range(-4,5):tuft([(193,13*i,54),(210,13*i,99),(175,19*i,119),(143,19*i,146-abs(i)*11)],10,aged)
b.context.view_layer.update()
low,high=limits(lionParts);target=before[lionkey]
ratios=(target[1]-target[0])/(high-low)
S=Matrix.Diagonal(Vector((*ratios,1)))
offset=target[0]-ratios*low
for o in lionParts:
 o.data.transform(S);o.location=Vector((offset[0],-offset[1],offset[2]))*.001
b.context.view_layer.update()
assert np.allclose(limits(lionParts),before[lionkey],atol=.005)

