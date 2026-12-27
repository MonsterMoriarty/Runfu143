import math, struct, json, numpy as np
from shapely import union_all,polygons,area
def footprint(source):
 raw=source.read_bytes()
 n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n])
 def data(i,index=False):
  a=d['accessors'][i];b=d['bufferViews'][a['bufferView']]
  return np.frombuffer(raw,dtype='<u4' if index else '<f4',count=(1 if index else 3)*a['count'],offset=28+n+b.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,3))
 profiles={}
 for node in d['nodes']:
  code=node['extras']['id']
  if code not in ['Ieaad1df0fbef','Icfc2ebf0ebc9']:continue
  rings=[]
  for p in d['meshes'][node['mesh']]['primitives']:
   xy=((data(p['attributes']['POSITION'])+node['translation'])[:,[0,2]]*1000)
   tri=polygons(np.round(xy[data(p['indices'],True)],1))
   rings.extend(tri[area(tri)>0.1])
  profiles[code]=union_all(rings,grid_size=.2).buffer(1).simplify(3)
 return profiles
def draw_plan(c,items,s):
 # Architectural footprint, millimetres. No source edits.
 c.saveState()
 c.translate(47,666);c.scale(s,-s);c.translate(-1000,-730)
 clip=c.beginPath();clip.rect(1000,730,10510,11130);c.clipPath(clip,stroke=0)
 def shape(points,color,stroke='#b9a892',lw=10):
  c.setFillColor(color);c.setStrokeColor(stroke);c.setLineWidth(lw)
  p=c.beginPath();p.moveTo(*points[0])
  for pt in points[1:]:p.lineTo(*pt)
  p.close();c.drawPath(p,fill=1,stroke=bool(lw))
 def rect(x,y,w,h,color,stroke='#b9a892',r=0,lw=10):
  c.setFillColor(color);c.setStrokeColor(stroke);c.setLineWidth(lw)
  c.roundRect(x-w/2,y-h/2,w,h,r,stroke=bool(lw),fill=1)
 def draw_item(o,col,edge,rad=0):
  c.saveState();c.translate(o['x'],o['y']);c.rotate(o['a'])
  if 'poly' in o:shape([(u*o['w'],v*o['d']) for u,v in o['poly']],col,edge)
  else:rect(0,0,o['w'],o['d'],col,edge,rad)
  c.restoreState()
 c.setLineJoin(1)
 for o in items:
  if o['type']=='floor':draw_item(o,'#fffcf6','#b89b77')
 for code in ['383']:
  draw_item(next(o for o in items if o['id']==code),'#e6d8c4','#c5af90')
 rect(5480,8930,3260,2590,'#e0d8ce','#c4b6a9',15)
 for o in items:
  typ=o['type'];code=o['id']
  if typ=='wall' and not code.startswith('H-'):
   draw_item(o,'#554a3e','#554a3e')
  elif typ in ['slide','window','door']:
   c.saveState();c.translate(o['x'],o['y']);c.rotate(o['a'])
   if o['d']>o['w']:c.rotate(90)
   width=max(o['w'],o['d'])
   rect(0,0,width,90 if typ!='door' else 54,'#ebe9df','#857a71',0,15)
   if typ=='window':rect(0,0,width,8,'#887d72',lw=0)
   c.restoreState()
 for o in items:
  code=o['id'];k=o['type']
  if k in ['wall','slide','door','window','floor','podium'] or code in ['Ieaad1df0fbef','Icfc2ebf0ebc9','I991971958313','If15c7aa5597e']:continue
  if o['room']=='主卧' or (o['x']<3060 and o['y']>6200 and code not in ['3C7','Ia4c6e5aa1ae2']) or o['x']>11300 or (o['x']>8630 and o['y']<5680) or (o['x']<4100 and o['y']<4570):continue
  if o['z']>1750:continue
  col,edge,r='#dfcbb1','#99846c',16
  if k in ['sofa','chair','round','bench']:col,edge,r='#c49770','#896248',min(o['w'],o['d'])*.35
  if k in ['sink','monitor','keys','fridge','hob','dispenser','fire'] or code=='Ia4c6e5aa1ae2':col,edge='#aaa79a','#726b61'
  if k=='table':r=68
  draw_item(o,col,edge,r)
 # The L's 3.03 x 2.27 m outer envelope and actual orientation.
 from pathlib import Path
 profiles=footprint(Path(__file__).resolve().parents[1]/'atmos'/'scene.glb')
 for k,geo in profiles.items():
  for poly in getattr(geo,'geoms',[geo]):
   if poly.area>1000:shape(list(poly.exterior.coords),'#c58e57' if k.startswith('Ieaa') else '#999895','#775435',13)
 c.setFillColor('#516043');c.circle(7936,7951,220,stroke=0,fill=1)
 for x,y,lab in [(2440,5550,'A'),(5700,8630,'B'),(5240,2660,'C'),(9650,8010,'D'),(9420,9950,'E'),(7550,10870,'F')]:
  c.setFillColor('#2e483f');c.circle(x,y,197,stroke=0,fill=1)
  c.saveState();c.translate(x,y);c.scale(1,-1);c.setFont('Georgia',226);c.setFillColor('#ffffff');c.drawCentredString(0,-79,lab);c.restoreState()
 c.restoreState()
