from pathlib import Path
import json,urllib.request as http,urllib.error as err
import sys,os,hashlib,concurrent.futures
sys.path[:0]=['.','../outputs/Studio3']
from readback import read
import numpy as np
from skp import glb
lab=Path('v3/lab')
url='http://127.0.0.1:48774'
def req(path,p=None,revision=None):
 h={'X-Studio':'3','Origin':url}
 if revision is not None:h.update({'X-Revision':revision})
 if p is not None and not isinstance(p,bytes):p=json.dumps(p,ensure_ascii=False).encode()
 r=http.build_opener(http.ProxyHandler({})).open(http.Request(url+path,data=p,headers=h))
 b=r.read()
 return (json.loads(b) if b[:1] in (b'{',b'[') else b,r.headers.get('X-Revision'))
def get(*args):return req(*args)[0]
api=get('/api')
original=(lab/'TestModels/Projects/runfu143/current.json').read_bytes()
assert Path(api['home']).resolve()==(lab/'TestModels').resolve() and api['skp']
sample=[p for p in api['projects'] if p['title']=='sample']
assert len(sample)==2
for p in sample:
 path=lab/'TestModels/Projects'/p['id']
 d=get('/p/'+p['id']+'/state')
 a=read(next((path/'exports').glob('*.glb')))
 if len(a)==4:
  ss=next(o for o in d['extra'] if o['type']=='coupe')
  z=ss['id'];assert d['custom'][z]['mirror']
  assert np.max(abs(np.ptp(a[z][1],axis=0)-[3900,680,2400]))<.01
  q=get('/p/'+p['id']+'/attach/skp',next((path/'exports').glob('*.skp')).read_bytes());print('SKP read',q['stats'])
  assert q['stats']['nodes']==4
  f=lab/'cup-rt.glb';f.write_bytes(get('/p/'+p['id']+'/asset/'+q['key']))
  j,v,acc=glb(f)
  n=next(n for n in j['nodes'] if z in n['name']);assert max(abs(np.ptp(np.vstack([acc(k['attributes']['POSITION']) for k in j['meshes'][n['mesh']]['primitives']]),axis=0)*1000-[3900,680,2400]))<.01
 else:
  assert len(a)==3
  cab=next(o for o in d['extra'] if o['cat']=='柜体')
  assert abs(np.ptp(a[cab['id']][1][:,0])-1655)<.01
print('Both cross-exports verified')
r=get('/library/glb',(lab/'sofa.glb').read_bytes())['key']
aa=get('/p/runfu143/copy',dict(title='独立副本'))['id'];bb=get('/p/runfu143/copy',dict(title='独立副本'))['id'];assert aa!=bb
def edit(x):
 i,dx=x;prefix='/p/'+i+'/'
 a=get(prefix+'attach/'+r,b'copy')['key']
 s,v=req(prefix+'state')
 assert s['projectId']==i
 s['patch']['W01']={'x':dx};s['assets']=[a]
 get(prefix+'state',s,v)
 try:get(prefix+'state',s,v);assert False
 except err.HTTPError as e:assert e.code==409
 assert get(prefix+'history')
 return a
with concurrent.futures.ThreadPoolExecutor(2) as pool:
 i,j=list(pool.map(edit,[(aa,317),(bb,712)]))
assert i!=j
get('/library/'+r,b'archive')
for k,a,dx in [(aa,i,317),(bb,j,712)]:
 prefix='/p/'+k+'/'
 assert get(prefix+'asset/'+a)==(lab/'sofa.glb').read_bytes()
 assert get(prefix+'state')['patch']['W01']['x']==dx
assert original==(lab/'TestModels/Projects/runfu143/current.json').read_bytes()
print('Simultaneous copy, conflict, isolated history, same IDs, archived template verified')
for typ in ['current','currentback']:
 a=read(lab/'current.glb');b=read(lab/(typ+'-rt.glb'))
 def coords(arr):return np.r_[arr.min(0),arr.max(0)]
 aa=[max(abs(coords(a[id][1])-coords(w[1]))) for id,w in zip(a,b.values())]
 print(typ,len(aa),max(aa));assert max(aa)<.01

