from pathlib import Path
exec(Path(__file__).with_name('base.py').read_text('utf8'))
o=M['Ieaad1df0fbef'];v=coords(o)
for j,m in enumerate(o.data.materials):
 rows=[list(p.vertices) for p in o.data.polygons if p.material_index==j]
 adj={}
 for row in rows:
  for i in row:adj.setdefault(i,set()).update(row)
 parts=[]
 while adj:
  t=next(iter(adj));S={t};Q=[t]
  while Q:
   a=adj.pop(Q.pop())-S;Q.extend(a);S.update(a)
  ar=v[list(S)]
  parts.append((len(S),np.round(np.r_[ar.min(axis=0),ar.max(axis=0)]).astype(int).tolist()))
 print('PP',j,len(parts),sorted(parts,reverse=True)[:18])

