import zipfile,hashlib,csv,re,json
from pathlib import Path
from pypdf import PdfReader
from PIL import Image
work=Path(__file__).resolve().parent
root=work.parents[1]
out=root/'outputs/润府143-日夜方案'
pre=json.loads((work/'scene.json').read_text('utf8'))['sha256']
cur=hashlib.sha256((root/'Models/Projects/runfu143/current.json').read_bytes()).hexdigest()
assert cur==pre
sz={}
seen=set()
for tag in ['白模','日景','夜景','局部/日景','局部/夜景']:
 files=sorted((out/tag).glob('*.png'))
 assert [p.name.split('-')[0] for p in files]==(list('ABCDEHI') if '/' in tag else ['%02d'%n for n in range(1,22)])
 for p in files:
  with Image.open(p) as im:
   sz[tag,p.name]=im.size
   if p.name.startswith('09-'):assert im.size==(1660,1120)
   else:assert max(im.size)==(2020 if '/' in tag else 2000 if tag=='白模' else 1800)
   im.verify()
  h=hashlib.sha256(p.read_bytes()).hexdigest()
  assert h not in seen
  seen.add(h)
for (t,n),dim in sz.items():
 if '日景' in t:assert sz[t.replace('日景','夜景'),n]==dim
assert len(seen)==77
doc=PdfReader(str(out/'设计修改方案.pdf'))
assert len(doc.pages)==37
for i,page in enumerate(doc.pages):
 text=''.join(page.extract_text().split())
 if i==0:print(text[:95])
 assert len(text)>18
 if 4<=i<=24:assert ('图%02d'%(i-3)) in text,(i,text[:120])
print('verified PDF',len(doc.pages))
assert sum(1 for a in csv.DictReader((out/'灯位坐标.csv').open(encoding='utf-8-sig')))==34
assert len(list(out.glob('模型/*.blend')))==3
zipfile_path=root/'outputs/润府143-炉火与海图-完整交付.zip'
with zipfile.ZipFile(zipfile_path,'w',allowZip64=True) as z:
 for p in sorted(out.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(out.parent).as_posix(),compress_type=zipfile.ZIP_DEFLATED if p.suffix not in ['.blend','.png','.jpg'] else zipfile.ZIP_STORED)
with zipfile.ZipFile(zipfile_path,'r') as z:
 assert not z.testzip()
 print('files',len(z.namelist()),'zip MB',round(zipfile_path.stat().st_size/1e6,2),'pngs',len(seen),'hash',cur)

