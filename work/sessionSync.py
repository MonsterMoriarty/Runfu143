from pathlib import Path
import json,os,urllib.request
current=Path(os.environ['LOCALAPPDATA'])/'Runfu143/edits-v1/current.json'
def migrated(data):
 s=json.loads(json.dumps(data))
 assert s['project']=='runfu143' and s['version']==1
 if not s.get('heightEdition'):
  if s['settings']['ceiling']==2750:
   s['settings']['ceiling']=2700
   for k,v in s['patch'].items():
    if (k.startswith('W') or k in ['91B','shaft']) and v.get('h')==2750:v.pop('h')
  s['heightEdition']=2
 for k,v in (('style','white'),('design',{}),('remarks',{})):s.setdefault(k,v)
 return s
def save_seed():
 p=Path('session.json')
 s=migrated(json.loads((current if current.exists() else p).read_text('utf-8-sig')))
 ids={o['id'] for o in json.loads(Path('data.json').read_text('utf8'))['items']}
 missing=(set(s['patch'])|set(s['design'])|set(s['remarks']))-ids
 assert not missing, f'原图编号变化，须先映射 {missing}'
 p.write_text(json.dumps(s,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 return s
if __name__=='__main__':
 url='http://127.0.0.1:48763'
 c=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 with c.open(url+'/state',timeout=4) as f:
  prev=json.load(f)
  rev=f.headers['X-Revision']
 expected=json.loads(Path('session.json').read_text('utf8'))
 assert migrated(prev)==expected,'本机编辑已变化，停止本次迁移并重新取样'
 assert prev['patch']==expected['patch']
 if prev!=expected:
  body=json.dumps(expected,separators=(',',':'),ensure_ascii=False).encode('utf8')
  post=urllib.request.Request(url+'/state',data=body,headers={'Origin':url,'X-Project':'runfu143','X-Revision':rev,'Content-Type':'application/json'})
  with c.open(post,timeout=4) as resp:assert json.load(resp)==expected
  assert any(json.loads(f.read_text('utf8'))==prev for f in (current.parent/'history').glob('*-'+rev+'.json'))
 with c.open(url+'/state',timeout=4) as f:assert json.load(f)==expected==json.loads(current.read_text('utf8'))
 print('Live state verified',expected['settings'],list(expected['patch']))
