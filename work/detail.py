import numpy as np,manifold3d as m,json,itertools
raw=np.fromfile('parts.bin','<f4')
parts=json.load(open('parts.json'))
off=0;shapes=[];bad=[];boxes=[];names=[]
for i,(h,name,n) in enumerate(parts):
 a=raw[off:off+n].reshape((-1,3));off+=n
 coords,ii=np.unique(a.round(3),return_inverse=True,axis=0)
 mesh=m.Mesh(np.ascontiguousarray(coords),np.ascontiguousarray(ii.reshape(-1,3),dtype='uint32'))
 s=m.Manifold(mesh)
 if s.status()!=m.Error.NoError or s.is_empty():bad.append((i,h,name))
 shapes.append(s);boxes.append((a.min(0),a.max(0)));names.append(h)
print('parts',len(parts),'bad',len(bad),bad[:20])
lo,hi=np.transpose(np.array(boxes),(1,0,2))
hits={};pairs=0
for i,h in enumerate(names):
 idx=np.flatnonzero((np.minimum(hi[i],hi[:i])-np.maximum(lo[i],lo[:i])>.05).all(axis=1))
 for j in idx:
  if h==names[j]:continue
  pairs+=1
  v=(shapes[i]^shapes[j]).volume()
  if v>10:
   print(h,names[j],i,j,(shapes[i]^shapes[j]).bounding_box())
   k=(h,names[j]);hits[k]=hits.get(k,0)+v
print('pairs',pairs)
for k,v in hits.items():print(*k,round(v/1000,3),'cm3')
json.dump([len(parts),len(bad),pairs,[(k,v) for k,v in hits.items()]],open('audit.json','w'))

