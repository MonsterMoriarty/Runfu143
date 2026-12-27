from pathlib import Path
import subprocess as sp,zipfile,time,json,urllib.request as web,tempfile,hashlib,os,re
from html.parser import HTMLParser
root=Path('..').resolve();out=root/'outputs';data=out/'本次交付'
class Check(HTMLParser):
 def handle_starttag(self,tag,attrs):
  for k,v in attrs:
   if k in ['href','src'] and not v.startswith('http'):assert (data/v).is_file(),v
Check().feed((data/'校核报告.html').read_text('utf8'))
with (data/'文件校验.sha256').open('w',encoding='utf8') as m:
 for f in sorted(data.rglob('*')):
  if f.is_file() and f.name!='文件校验.sha256':m.write(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(data).as_posix()+'\n')
files=[out/'启动三维工作台.cmd',root/'打开三维工作台.cmd']
for f in [root/'inputs',out/'Studio3',data,out/'三套配色预览']:
 files.extend(p for p in f.rglob('*') if p.is_file() and '__pycache__' not in p.parts)
zipname=out/'润府143-Studio3.zip'
with zipfile.ZipFile(zipname,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,'Runfu143/'+p.relative_to(root).as_posix())
with tempfile.TemporaryDirectory(dir=Path('v3/lab').resolve(),prefix='解压验证') as dest:
 with zipfile.ZipFile(zipname) as z:
  assert not z.testzip()
  z.extractall(dest)
  print(len(z.infolist()),zipname.stat().st_size)
 d=Path(dest)/'Runfu143';cwd=d/'outputs/Studio3'
 def get(path):
  return web.build_opener(web.ProxyHandler({})).open('http://127.0.0.1:48779/'+path,timeout=3).read()
 def trial():
  proc=sp.Popen([cwd/'runtime/python.exe','-X','utf8','server.py','--quiet'],cwd=cwd,env={**os.environ,'RF3_HOME':'','RF3_PORT':'48779'},creationflags=sp.CREATE_NO_WINDOW,stdout=sp.PIPE,stderr=sp.PIPE)
  try:
   for i in range(16):
    if proc.poll()!=None:raise RuntimeError(proc.stderr.read().decode())
    try:
     api=json.loads(get('api'));break
    except OSError:time.sleep(.2)
   assert Path(api['home'])==d/'Models' and api['skp']
   assert get('app.js')==(out/'Studio3/app.js').read_bytes()
   assert get('fflate.module.js')==(out/'Studio3/fflate.module.js').read_bytes()
   assert get('')==(out/'Studio3/index.html').read_bytes()
   s=json.loads(get('p/runfu143/state'))
   assert json.loads(get('p/runfu143/baseline'))==json.loads((out/'Studio3/data.json').read_text('utf8'))
   assert s['settings']['ceiling']==2700 and s['remarks']['504']=='这是书柜'
   return s
  finally:proc.terminate();proc.wait(timeout=10);proc.stdout.close();proc.stderr.close()
 s=trial()
 p=d/'Models/Projects/runfu143/current.json'
 s['remarks']['W01']='副本验证'
 p.write_text(json.dumps(s),'utf8');assert trial()==s
 print('clean install + relaunch OK')
live=json.loads((root/'Models/Projects/runfu143/current.json').read_text('utf8'))
old=json.loads((out/'Studio3/seed.json').read_text('utf8'))
print('Live project stored separately from installer:',live['title'],'local edits:',not all(live[k]==v for k,v in old.items()))

