from pathlib import Path
import bpy as b
from mathutils import Vector
import json
db=json.loads(Path('active.json').read_text('utf8'))
idx={o['id']:o for o in db['items']}
b.ops.wm.open_mainfile(filepath=str(Path('../outputs/润府143.blend').resolve()))
sc=b.context.scene
items={o.name.split(' · ')[0]:o for o in sc.objects if o.type=='MESH'}
assert set(items)==set(idx)
heights=[]
for id,o in items.items():
 p=idx[id]
 assert abs(o.location.x*1000-p['x'])<.002 and abs(o.location.y*1000+p['y'])<.002 and abs(o.location.z*1000-p['z'])<.002,id
 if p['cat']=='门窗' or p['type']=='wall' and p['h']==2700:
  high=max((o.matrix_world@Vector(point)).z for point in o.bound_box)*1000
  assert abs(high-2700)<.002,(id,high)
  heights.append(high)
assert len(heights)==80 and len(items)==171 and sc.unit_settings.length_unit=='MILLIMETERS'
print('Native verified',len(items),len(heights),min(heights),max(heights))
