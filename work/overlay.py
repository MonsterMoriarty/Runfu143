from planbase import *
lines=[list(ln) for ln in w.values()]
for h,(c,r,ls,n) in b.items():
 if r[0]<0 or r[2]>14960 or '符号' in c:continue
 for l in ls:
  if len(l)>1:
   t=LineString(l)
   if t.length>45:lines.append([[round(x,1),round(y,1)] for x,y in t.simplify(2).coords])
open('overlay.js','w').write('const lines='+json.dumps(lines,separators=(',',':'))+';\n')
