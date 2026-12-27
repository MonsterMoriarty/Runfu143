import sys
from pathlib import Path
import numpy as np
sys.path.insert(0,'../outputs/Studio3')
from skp import glb
def stats(path):
 j,v,a=glb(path)
 n=j['nodes'][0]
 assert len(j['nodes'])==1
 if 'matrix' in n:
  m=np.array(n['matrix']).reshape(4,4).T
 else:
  m=np.eye(4);m[:3,3]=n['translation']
 pieces=[]
 for p in j['meshes'][n['mesh']]['primitives']:
  pts=np.array(a(p['attributes']['POSITION']))@m[:3,:3].T+m[:3,3]
  ids=np.array(a(p['indices'])).reshape(-1,3)
  pieces.append(pts[ids])
 tri=np.vstack(pieces)
 vol=np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2]))/6
 return (tri.min((0,1))*1000,tri.max((0,1))*1000,vol.sum(),np.average(tri.sum(1)/4,axis=0,weights=vol)*1000)
folder=Path('v3/lab')
a,b=map(stats,[folder/'flip.glb',folder/'flipback.glb'])
for idx in [0,1,3]:np.testing.assert_allclose(a[idx],b[idx],rtol=0,atol=.01)
assert abs(1-a[2]/b[2])<1e-4
print('GLB and SKP bounds / centroid / winding OK',b[3].round(3))

