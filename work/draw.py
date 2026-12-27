import json,sys
from PIL import Image,ImageDraw,ImageFont
from shapely.ops import polygonize,unary_union
from shapely.geometry import LineString
W,B,D,O=json.load(open('cad.json'))
i=1
def pt(p):return tuple(20+round(t*.112) for t in p)
im=Image.new('RGB',(1720,1350),'white');g=ImageDraw.Draw(im)
f=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',13)
for h,(l,(x,y,r,b),ls,n) in B[i].items():
 if l=='SH-符号标注':continue
 for line in ls:
  g.line(list(map(pt,line)),fill='#366f94' if '定制' in l else '#905132' if '门窗' not in l else 'green',width=1)
 if (r-x)*(b-y)>110000 and '定制' not in l:g.text(pt(((r+x)/2,(b+y)/2)),h,'red',anchor='mm',font=f)
for h,(a,b) in W[i].items():g.line([pt(a),pt(b)],fill='black',width=3)
im.save('plan.png')
P=list(polygonize(unary_union(list(map(LineString,W[1].values())))))
for k,p in enumerate(P):print(k,*(round(v) for v in p.bounds),round(p.area/1e6,3),len(p.exterior.coords))
print('total',sum(p.area for p in P)/1e6)
