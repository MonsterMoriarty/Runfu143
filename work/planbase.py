import json,math,csv,os
from pathlib import Path
from shapely.geometry import box,Polygon,LineString,Point,MultiPoint
from shapely.ops import unary_union,polygonize
from shapely import set_precision
W,B,D,O=json.load(open('cad.json'))
w=W[1];b=B[1]
P=list(polygonize(unary_union(list(map(LineString,w.values())))))
def bbox(h):return b[h][1]
def bounds(pts):return MultiPoint(pts).bounds
def line(h,i):return b[h][2][i]
door=['8F4','8F5','8F6','8F7','902','904','906']
doorbox={h:bounds(line(h,0)+line(h,1)) for h in door}
win=[h for h in b if b[h][0]=='DS-门窗' and h not in door]
opening=unary_union([box(*r) for r in [*doorbox.values(),*[bbox(h) for h in win]]])
walls=unary_union([p for i,p in enumerate(P) if i!=8]+[box(*bbox('91B'))]).difference(opening)
shell=unary_union([walls,opening,box(2110,920,3310,1160)])
slab=Polygon(shell.exterior).simplify(.001)
extra=[box(11010,1160,11070,3160),box(11152.338,3160,11950,3280),box(11100,5530,14070,5650),box(8180,10470,8390,11370)]
air=slab.difference(unary_union([shell,*extra]))
if __name__=='__main__':
 print(slab.wkt)
 for a in air.geoms: print(a.bounds,a.area/1e6,a.length/1000)
 print('walls',walls.area/1e6,doorbox)
 print([(h,bbox(h)) for h in win])
 print('coords',[(h,v) for h,v in w.items() if v[0][0]==10332.338][:10])
