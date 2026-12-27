from planbase import *
ob=json.load(open('data.json',encoding='utf8'))['items']
G={h:(mi,ma) for h,mi,ma in json.load(open('geom.json'))}
def footprint(o):
 x,y,d,t=[o[k] for k in ['x','y','w','d']]
 return Polygon([(x+i*d,y+j*t) for i,j in o['poly']]).buffer(0) if 'poly' in o else box(x-d/2,y-t/2,x+d/2,y+t/2)
for i,o in enumerate(ob):
 id=o['id'];mi,ma=G[id]
 if o['type'] in ['wall','floor','door','slide','window','gap']:continue
 q=footprint(o)
 s=q.intersection(walls)
 if s.area>1:print('wall',id,o['name'],s.area,s.bounds)
 if not slab.covers(q):print('outside',id,q.difference(slab).area)
 for u in ob[:i]:
  if u['type'] in ['wall','floor','door','slide','window','gap','rug']:continue
  dz=min(o['z']+o['h'],u['z']+u['h'])-max(o['z'],u['z'])
  t=q.intersection(footprint(u))
  if dz>0 and t.area>1:print(id,u['id'],round(t.area),dz,t.bounds)
 if max(abs(mi[1]-o['z']),abs(ma[1]-o['z']-o['h']))>5:print('Z',id,mi[1],ma[1],o['z'],o['h'])
for h in door:
 mi,ma=G[h]
 print(h,mi,ma)

