import ezdxf,collections,json,math,csv
from ezdxf import disassemble,path
from PIL import Image, ImageDraw,ImageFont
d=ezdxf.readfile("model.dxf");m=d.modelspace()
origins=[(4499.282877802826,-16803.93974137885),(35795.90681886037,-14581.66727802325),(70305.8276697408,-14578.07929753673)]
def p(t):return [round(t[0]-x0,3),round(y0-t[1],3)]
def ix(x):return 0 if x<30000 else 1 if x<60000 else 2
W=[{} for i in origins];B=[{} for i in origins];D=[]
unk=collections.Counter()
for e in m:
 a=e.dxf; h=a.handle; l=a.layer
 if e.dxftype()=='LINE' and l.startswith('BS'):
  i=ix(a.start.x);x0,y0=origins[i];W[i][h]=[p(a.start),p(a.end)]
 if e.dxftype()=='DIMENSION':
  i=ix(a.defpoint.x);x0,y0=origins[i]
  u,v=p(a.defpoint2),p(a.defpoint3)
  D.append([i+1,h,*tuple(a.defpoint2)[:2],*tuple(a.defpoint3)[:2],*u,*v,a.get('angle',0),a.dimtype,round(a.actual_measurement,5),round(e.get_measurement(),5),a.get('text','')])
 if e.dxftype()=='INSERT' and l!='图框':
  i=ix(a.insert.x); x0,y0=origins[i];ls=[]
  for q in disassemble.recursive_decompose([e]):
   if q.dxftype()=='HATCH':
    for line in path.from_hatch(q):ls.append(list(map(p,line.flattening(2))))
   elif q.dxftype()=='LINE':ls.append([p(q.dxf.start),p(q.dxf.end)])
   else:
    try: ls.append(list(map(p,path.make_path(q).flattening(2))))
    except Exception:unk[q.dxftype()]+=1
  pts=sum(ls,[])
  if not pts: print(h,'empty');continue
  x,y=zip(*pts);bbox=[min(x),min(y),max(x),max(y)]
  B[i][h]=[l,bbox,ls,a.name[:16]]
print(unk)
for i in range(3):
 print(i,len(W[i]),len(B[i]),sum(r[0]==i+1 for r in D),sum(a!=b for a,b in zip(W[i].values(),W[1].values())))
json.dump([W,B,D,origins],open('cad.json','w'),ensure_ascii=True)
with open('blocks.txt','w',encoding='utf8') as file:
 for h,(l,(x,y,r,b),ls,n) in sorted(B[1].items(),key=lambda o:o[1][1][1]):
  print(h,l[3:5],*map(round,[x,y,r,b]),'/',round(r-x),round(b-y),len(ls),n[0:1]+n[8:12],file=file)
print(D[:1])
