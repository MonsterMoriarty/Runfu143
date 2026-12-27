from pathlib import Path
from PIL import Image
from zipfile import ZipFile,ZIP_DEFLATED
from readback import read
import re,json,hashlib,csv,urllib.request
out=Path('../outputs')
intro=Path('intro.txt').read_text('utf8').replace('门、窗、柜体等缺乏完整立面据实标注的竖向参数为示意值，定稿前需复尺。','图纸未标明的门高、窗台高、柜高等采用可编辑的示意值，定稿前需复尺。')
(out/'使用说明.txt').write_text(intro,encoding='utf-8-sig')
def load(p):return json.loads(Path(p).read_text('utf-8-sig'))
db=load('data.json')
(out/'校核/模型基线.json').write_text(json.dumps(db,ensure_ascii=False,indent=2),encoding='utf8')
src=(out/'住宅白模.html').read_text('utf8')
assert 'const db='+Path('data.json').read_text('utf8') in src
current=load('session.json')
assert json.loads(re.search('id="seed" type="application/json">(.*?)</script>',src)[1])['doc']==current==load(out/'校核/当前方案修改.json')
assert current['settings']['ceiling']==2700 and len(current['patch'])==6
assert load('PreRelease/current.json')['patch']==current['patch']
assert current['style']=='white' and len(load('tours.json'))==13
page=(out/'校核报告.html').read_text('utf8')
for f in ['校核报告.html','材质对照.html','住宅白模.html']:
 html=(out/f).read_text('utf8')
 for link in re.findall('(?:href|src)="([^"]+)"',html):
  if link.startswith('#'):assert 'id="'+link[1:]+'"' in html
  link=link.partition('#')[0]
  if link and not link.startswith(('https:','http:','data:')):assert (out/link).is_file(),link
assert all(f'住宅白模.html#room={i}' in page for i in range(1,14))
for pic in out.rglob('*.png'):
 with Image.open(pic) as im:
  print(pic.name,im.size)
  assert im.width>=1800;im.verify()
assert len(list((out/'视图').glob('*.png')))==8
assert len(list((out/'材质对照').glob('*.png')))==6
for i,name in enumerate(['胡桃暖石','浅橡奶白','雾绿浅木'],1):
 for which,orig in [('全屋','01-全屋轴测'),('餐厨','06-岛台与厨房')]:
  with Image.open(out/'材质对照'/f'0{i}-{name}-{which}.png') as a,Image.open(out/'视图'/(orig+'.png')) as b:assert a.size==b.size
assert hashlib.sha256((out/'润府143.glb').read_bytes()).hexdigest() in page
assert hashlib.sha256(Path('source.dwg').read_bytes()).hexdigest() in page
assert len(read(out/'润府143.glb'))==171
assert len(read(out/'校核/原图基线.glb'))==172
assert load('base-audit.json')==[971,0,62,[]] and load('active-audit.json')==[962,0,61,[]]
csvs=sorted((out/'校核').glob('*.csv'))
assert len(csvs)==9
for fp,n in zip(csvs,[172,269,321,11,299,52,171,52,6]):
 with fp.open(encoding='utf-8-sig') as f:assert len(list(csv.reader(f)))==n+1,fp
files=[f for f in out.rglob('*') if f.is_file() and f.suffix!='.zip']
assert not [f for f in files if f.suffix not in ['.png','.csv','.blend','.glb','.cs','.cmd','.json','.txt','.html','.svg']]
zname=out/'南昌润府143-白模交付包.zip'
tmp=Path('release.zip')
with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
 for f in files:z.write(f,'南昌润府143/'+f.relative_to(out).as_posix())
with ZipFile(tmp) as z:
 assert z.testzip()==None and len(z.namelist())==len(files)
 for f in files:assert z.read('南昌润府143/'+f.relative_to(out).as_posix())==f.read_bytes()
tmp.replace(zname)
print('checked',len(files),zname.stat().st_size)

