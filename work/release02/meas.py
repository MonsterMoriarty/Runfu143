from pathlib import Path
exec(Path(__file__).with_name('base.py').read_text('utf8'))
for k in ['902','904','906','8F4','3C7','N0d29d64c9919','497','496','Ia4c6e5aa1ae2','Nfa98f60f8bcd','415','491','3A0','Ieaad1df0fbef','3C4','3AA','42B','490']:
 o=M[k]
 v=coords(o)
 for j,m in enumerate(o.data.materials):
  inds=set(i for poly in o.data.polygons if poly.material_index==j for i in poly.vertices)
  if len(inds):
   ar=v[list(inds)]
   print('BOUNDS',k,m.name,np.round(np.r_[ar.min(axis=0),ar.max(axis=0)],2),flush=True)
