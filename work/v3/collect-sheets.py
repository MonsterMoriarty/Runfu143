from pathlib import Path
import zipfile,struct,hashlib,shutil,datetime
from PIL import Image
from io import BytesIO
source=Path('v3/lab/sheet-samples')
dest=Path('../outputs/三套配色预览')
dest.mkdir(exist_ok=True)
views=['平面俯视图','轴测图','反向轴测图']
finishes=[
 ('陶土烟橡','烟熏橡木与暖杏墙面，陶土沙发配深青单椅。','#704735','#b95d43','#245153'),
 ('靛蓝黄铜','靛蓝柜体衬浅色石材，搭配拉丝黄铜。','#213d5a','#c99b51','#ac6033'),
 ('苔绿梅紫','苔绿柜体与灰橡木，搭配梅紫沙发和锡银茶几。','#78876d','#744459','#d9a5a2')]
hashes=set()
def save(name,b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(2560,1920)
 im=Image.open(BytesIO(b));im.load()
 assert sum(hi-lo for lo,hi in im.getextrema()[:3])>260
 h=hashlib.sha256(b).hexdigest()
 assert h not in hashes
 hashes.add(h)
 (dest/name).write_bytes(b)
for label,*other in finishes:
 with zipfile.ZipFile(next(source.glob('*-'+label+'.zip'))) as z:
  assert not z.testzip() and len(z.namelist())==3
  for view in views:
   name=view+'-'+label+'.png'
   save(name,z.read(name))
save('带文字框的平面图.png',next(source.glob('*.png')).read_bytes())
stamp=datetime.datetime.fromtimestamp(Path('v3/lab/SheetsQA/Projects/runfu143/current.json').stat().st_mtime).strftime('%Y-%m-%d %H:%M')
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>南昌润府 143 · 三套配色</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:4vw;max-width:1920px;background:#faf9f6;color:#273833;font:15px/1.65 "Microsoft YaHei",sans-serif}header,nav,section,h2{display:flex;align-items:center;gap:12px}header{justify-content:space-between;flex-wrap:wrap;padding-bottom:26px}nav{gap:5px;flex-wrap:wrap}h1{margin:0;font-size:clamp(24px,2.4vw,38px);font-weight:600}small{color:#71817a;letter-spacing:.05em}button,a{font:inherit;color:inherit;cursor:pointer}button{border-radius:6px;background:transparent;border:1px solid #ccd4ce;padding:6px 14px}button[aria-pressed=true]{background:#1c5046;color:#fff;border-color:#1c5046}section{align-items:start;gap:2vw}article{flex:1;min-width:0}img{display:block;width:100%;height:auto;aspect-ratio:4/3;border-radius:7px}h2{margin:16px 0 4px;font-size:21px}i{width:14px;height:14px;border-radius:50%;background:var(--c);margin-right:-6px}p{margin:0;color:#616f69}footer{margin:36px 0 0;border-top:1px solid #d8ddd6;padding-top:15px;font-size:13px;color:#5d7068}footer a{float:right}@media(max-width:850px){section{display:block}article{margin-bottom:24px}button{padding:6px 10px}footer a{display:block;float:none}}
</style><header><div><small>南昌润府 143　 /　 住宅材质预览</small><h1>三套全屋配色</h1></div><nav>"""
for v in views:html+=f'<button aria-pressed="{str(v==views[1]).lower()}">{v}</button>'
html+='</nav></header><section>'
for label,detail,*colors in finishes:
 img=f'轴测图-{label}.png'
 chips=''.join(f'<i style="--c:{c}"></i>' for c in colors)
 html+=f'<article><a href="{img}" target="_blank" rel="noopener"><img src="{img}" alt="{label}"></a><h2>{label}{chips}</h2><p>{detail}</p></article>'
html+='</section><footer><a href="带文字框的平面图.png">查看带文字框的平面图 ↗</a>项目快照　'+stamp+'　 /　 点击图片查看高清原图　2560 × 1920 px</footer>'
html+="""
<script>for(const b of document.querySelectorAll('button'))b.onclick=()=>{for(const c of document.querySelectorAll('button'))c.setAttribute('aria-pressed',String(b===c));for(const im of document.images){im.src=b.textContent+'-'+im.alt+'.png';im.parentElement.href=im.src}}</script></html>"""
(dest/'配色对照.html').write_text(html,'utf8')
print(len(hashes),'verified PNG',stamp)
