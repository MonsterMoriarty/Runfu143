import sys,json
sys.path.insert(0,'../../../outputs/Studio3')
import skp
import numpy as np
from pathlib import Path
checks=[]
for a in json.load(open('dimensions.json',encoding='utf8')):
 j,v,acc=skp.glb(Path('check-'+a['id']+'.glb'))
 pts=[]
 for n in j['nodes']:
  if 'mesh' not in n:continue
  tr=np.array(n.get('matrix',np.eye(4))).reshape(4,4).T
  for p in j['meshes'][n['mesh']]['primitives']:
   xyz=np.array(acc(p['attributes']['POSITION']))
   pts.extend(xyz@tr[:3,:3].T+tr[:3,3])
 size=(np.ptp(pts,axis=0)[[0,2,1]]*1000).round(2)
 print(a['id'],size)
 assert max(abs(size-a['mm']))<=1
 checks.append([a['id'],size.tolist(),len(j['nodes']),len(j.get('images',[]))])
Path('verified.json').write_text(json.dumps(checks))
