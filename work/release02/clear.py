from pathlib import Path
exec(Path(__file__).with_name('base.py').read_text('utf8'))
data={}
for k in ['8F4','8F5','8F6','8F7','902','904','906','8F9','8FA','8FB','Nec221c3fb997','905']:
 o=M[k];v=coords(o);q=I[k];ax=1 if q['d']>q['w'] else 0
 j=[m.name for m in o.data.materials].index('trim')
 idx=set(i for p in o.data.polygons if p.material_index==j for i in p.vertices)
 ar=v[list(idx)];base=before[k][0,ax];end=before[k][1,ax];span=end-base;height=before[k][1,2]
 t=ar[(ar[:,ax]>base+span*.2)&(ar[:,ax]<end-span*.2)]
 levels=np.unique(np.round(ar[:,2],1));sides=np.unique(np.round(ar[:,ax]-base,1))
 print('CAV',k,span,levels[:18].tolist(),sides[:12].tolist(),sides[-12:].tolist())

