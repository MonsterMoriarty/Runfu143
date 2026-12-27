from pathlib import Path
import bpy as b,json,sys,os,math,hashlib
from mathutils import Vector
import numpy as np
folder=Path(__file__).resolve().parent
os.chdir(folder)
project=folder.parents[1]
src=project/'Models/Projects/runfu143/current.json'
info=json.loads(Path('scene.json').read_text('utf-8'))
assert hashlib.sha256(src.read_bytes()).hexdigest()==info['sha256']
I={v['id']:v for v in info['items']}
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(folder/'scene.glb'))
sc=b.context.scene
M={o.get('id'):o for o in sc.objects if o.type=='MESH'}
assert set(M)==set(I)
def load(f):exec(compile(Path(f+'.py').read_text('utf-8'),f+'.py','exec'),globals())
load('../v3/ceiling')
ceiling,=add_ceilings(sc)
def coords(o):
 n=len(o.data.vertices)
 mat=np.array(o.matrix_world)
 v=np.empty(n*3,dtype=np.float32)
 o.data.vertices.foreach_get('co',v)
 return (np.dot(v.reshape(-1,3),mat[:3,:3].T)+mat[:3,3])*[1e3,-1e3,1e3]
def bb(o):
 v=coords(o)
 return np.array([v.min(axis=0),v.max(axis=0)])
before={k:bb(o) for k,o in M.items()}
assert np.allclose(bb(ceiling)[:,2],2700)
if __name__=='__main__' and sys.argv[0].endswith('base.py'):
 for k in M:
  q=I[k]
  if q['type']=='wall':continue
  print(k,q['name'],before[k].round(1).ravel().tolist(),[m.name for m in M[k].data.materials],flush=True)
 print('OK',flush=True)
