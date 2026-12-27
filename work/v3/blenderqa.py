from pathlib import Path
import bpy as b, csv, json
from mathutils import Vector
out=Path('../outputs/本次交付')
b.ops.wm.open_mainfile(filepath=str((out/'润府143.blend').resolve()))
q=out/'校核'
ref={r[0]:list(map(float,r[4:10])) for r in list(csv.reader((q/'各对象坐标.csv').open(encoding='utf-8-sig')))[1:]}
result=[];issues=[]
for o in b.context.scene.objects:
 if o.type!='MESH':continue
 xyz=[o.matrix_world@v.co for v in o.data.vertices]
 dim=[(p.x*1000,-p.y*1000,p.z*1000)for p in xyz]
 coord=[func(t) for func in (min,max) for t in zip(*dim)]
 h=o.name.split(' · ')[0]
 d=max(abs(x-y) for x,y in zip(coord,ref[h]))
 f=len(o.data.polygons)
 if o.data.validate() or d>.002:issues.append((h,d))
 if h=='W01':assert f==6
 result.append([h,f,len(o.data.vertices),round(d,6)])
print(len(result),'max',max(r[3] for r in result),'bad',len(issues),issues[:15])
with (q/'Blender复核.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['编号','面数','顶点数','与白模GLB最大偏差mm']);w.writerows(result)
assert not issues and len(result)==190

