pose('01')
report={}
for k,o in M.items():
 baseline=before[k]
 revised=bb(o)
 if o==plant:assert np.allclose(revised[0],baseline[0],atol=.005) and revised[1,0]<8198;revised[1,0]=baseline[1,0]
 expected=baseline+(np.array([0.,0.,100.]) if k==chair else 0)
 if k in ['490','383']:
  a=np.array([bb(i) for i in (wine if k=='490' else deck)])
  revised=np.array([a[:,0].min(axis=0),a[:,1].max(axis=0)])
 assert np.allclose(expected,revised,rtol=0,atol=.005),(k,expected,revised)
 if o==plant:revised=bb(o)
 report[k]={'before':baseline.round(4).tolist(),'after':revised.round(4).tolist()}
assert np.allclose(bb(M['Ieaad1df0fbef']),[[4140,7235,0],[7170,9505,731.8685]],atol=.01)
assert np.allclose(bb(M['383']),[[3240,10305,0],[8390,11420,100]])
assert np.allclose(bb(M['8F4'])[:,0],[1760,3020])
assert np.allclose(bb(M[chair])[0,2],bb(M['383'])[1,2])
assert bb(M['491'])[1,1]<bb(M[chair])[0,1] and bb(M[chair])[1,1]<bb(M['8F8'])[0,1]
assert I['3A3']['x']>I['3A0']['x'] and I['3A3']['y']<I['3A0']['y']
assert I['3C4']['x']>I['8FE']['x']>I['534']['x'] and I['8FE']['x']>I['3AA']['x']
assert len(scheme['餐桌'])==3
assert len([1 for group in scheme.values() for x,y in group if 5985<x<6786 and 3652<y<5653])==3
assert min(bb(o)[0,2] for o in tracks)>2000
assert np.allclose(bb(peg)[:,1:],[[9620,0],[11420,2700]],atol=.01)
pose('06')
assert np.allclose(bb(screen)[:,1],before['534'][:,1]-900) and bb(screen)[1,0]<bb(M['3AA'])[0,0]
pose('08')
assert np.allclose(bb(screen),before['534']) and M[tri].hide_render
pose('01')
print('VERIFIED',len(M),'all baseline meshes, only chair Z modified; wine extents verified; ceiling',bb(ceiling)[:,2],flush=True)
Path('review.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),'utf8')
if 'save' in args and not styled:
 sc.camera=cams['07'];sc.render.resolution_x=2000;sc.render.resolution_y=1336
 sc.render.filepath='//proof'
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(folder/'结构复核.blend'),compress=True)
