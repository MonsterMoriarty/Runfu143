from pathlib import Path
from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
import os,json
src=Path.home()/'Documents/Codex/2026-12-25/dwg-https-yun-kujiale-com-design'
root=Path('..').resolve()
def sha(f):
 h=sha256()
 with f.open('rb') as s:
  while t:=s.read(1024*1024):h.update(t)
 return h.hexdigest()
def validate(f):
 x=f.relative_to(src);y=root/x
 a=sha(f)
 return (str(x),a,f.stat().st_size,y.is_file() and a==sha(y))
with ThreadPoolExecutor(6) as pool:
 result=list(pool.map(validate,(f for f in src.rglob('*') if f.is_file())))
issues=[x for x,_,_,ok in result if not ok]
print(len(result),sum(r[2] for r in result),len(issues),issues[:12])
archive=Path(os.environ['LOCALAPPDATA'])/'Runfu143/edits-v1'
existing=[f for f in archive.rglob('*') if f.is_file()]
wrong=[x.name for x in existing if not (root/'v2-archive'/x.relative_to(archive)).is_file() or sha(x)!=sha(root/'v2-archive'/x.relative_to(archive))]
print(len(existing),len(wrong),wrong[:3])
import shutil
for x in issues:
 assert x.startswith('work\\v3\\') or x=='outputs\\Studio3\\server.py',x
 dst=root/'迁移时版本'/x
 dst.parent.mkdir(parents=True,exist_ok=True)
 if not dst.exists():shutil.copy2(src/x,dst)
 assert sha(dst)==sha(src/x)
print('Retained original versions',len(issues))
result=[(str(Path('迁移时版本')/x) if x in issues else x,d,n,ok) for x,d,n,ok in result]
if not wrong:
 (root/'迁移清单.sha256').write_text(''.join(d+'  '+f+'\n' for f,d,_,_ in result)+''.join(sha(f)+'  '+str(Path('v2-archive')/f.relative_to(archive))+'\n' for f in existing),'utf8')
inp=Path('../inputs/装修图纸(1).dwg')
assert sha(inp)==sha(root/'inputs'/inp.name)
print('DWG',sha(inp))

