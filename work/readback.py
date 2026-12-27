from pathlib import Path
import json,re,struct,numpy as np
def read(path):
 buf=path.read_bytes()
 a,b,c,d,e=struct.unpack_from('<5I',buf)
 assert a==1179937895 and b==2 and c==len(buf)
 j=json.loads(buf[20:20+d])
 raw=buf[28+d:]
 def arr(i):
  t=j['accessors'][i];off=j['bufferViews'][t['bufferView']]['byteOffset']
  if t['componentType']==5126:return np.frombuffer(raw,'<f4',count=3*t['count'],offset=off).reshape((-1,3)).astype(float)
  return np.frombuffer(raw,'<u4',count=t['count'],offset=off).reshape((-1,3))
 objs={}
 for n in j['nodes']:
  h=n['extras']['id']
  xyz=[];tris=[]
  for p in j['meshes'][n['mesh']]['primitives']:
   ps=arr(p['attributes']['POSITION']);idx=arr(p['indices']);ns=arr(p['attributes']['NORMAL'])
   assert np.isfinite(ps).all() and np.isfinite(ns).all() and np.max(idx)<len(ps)
   pts=(ps+np.array(n['translation']))*1000
   xyz.append(pts);tris.append(pts[idx])
  objs[h]=(n,np.vstack(xyz),np.vstack(tris))
 return objs
if __name__=='__main__':
 dest=Path.home()/'Downloads'
 new=read(dest/'润府143-当前方案.glb')
 old=read(Path('../outputs/润府143.glb'))
 print(len(old),len(new))
 for h in old:
  if not np.array_equal(old[h][1],new[h][1]):print(h,new[h][0]['translation'])
 assert len(old)==len(new)==172 and abs(new['3DC-1'][0]['translation'][0]-5.475164)<1e-6
 h=(dest/'润府143-已固化方案.html').read_text('utf8')
 seed=json.loads(re.search('id="seed" type="application/json">(.*?)</script>',h)[1])
 assert seed['doc']==json.loads(Path('Runfu143/edits-v1/current.json').read_text('utf8'))
 print('verified')
 Path('snapcheck.js').write_text(h.split('<script>')[1].split('</script>')[0],'utf8')
