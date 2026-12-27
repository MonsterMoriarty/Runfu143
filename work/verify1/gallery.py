from pathlib import Path
import os,sys,math,hashlib,json,zipfile
from PIL import Image
folder=Path(__file__).resolve().parent;os.chdir(folder)
sys.path[:0]=['../lib','../atelier']
from angles import views,titles,chosen
from plan import footprint
project=folder.parents[1]
out=project/'outputs/白模复核01'
info=json.loads(Path('scene.json').read_text('utf-8'))
assert hashlib.sha256((project/'Models/Projects/runfu143/current.json').read_bytes()).hexdigest()==info['sha256']
I={o['id']:o for o in info['items']}
review=json.loads(Path('review.json').read_text('utf8'))
assert len(review)==len(I)==204
profiles=footprint(folder/'scene.glb')
texts={
'01':('从餐桌一侧看向南窗。沙发长边面向窗和吧台，短边面向右侧壁炉。左墙是斗柜和绿植。','Ieaad1df0fbef N0d29d64c9919 Nc18d41bad67d 383'),
'01b':('从水吧一侧斜看，核对转角、茶几、单椅和壁炉的关系。狮子头在壁炉上方。','Ieaad1df0fbef Icfc2ebf0ebc9 N16f1b8215de5 I991971958313'),
'02':('从地台沿窗回看。小椅在窗与吧台之间，底标高由 0 调整为 100 mm。酒柜在原边界内分设横放格、立瓶格和杯架。','N85be7e14e8f1 491 Nbda80d999e1a 490'),
'03':('站在入户门内，面向原玄关斗柜和龟缸。龟缸底标高 1300 mm，柜面至缸底净距 470 mm。','3C7 Ia4c6e5aa1ae2 57C'),
'04':('沿餐桌中心线看向岛台。餐桌上方只有三处射灯，后方为岛台与厨房灯位。六把餐椅与冰箱位置照原模型。','415 4B0 596'),
'04b':('油烟机与双眼灶同轴，墙面预留整块金属珐琅板及磁吸架。罩体宽 1000 mm 为本轮试排，未指定产品。','48A 42B 48C'),
'05':('门在画面左侧墙，圆几在沙发右前方，书柜沿对面和右墙转角布置。左墙上方可见客厅龟背竹穿墙的叶尖，保留原位待确认。','906 3A0 3A3 59A'),
'06':('从地台向办公间看。前景是抬高 100 mm 的地台，透过玻璃门可见双工位。远端木百叶门沿原门线滑开 900 mm。','383 8F9 534 3C4'),
'06b':('从客厅斜看阳台转角。左侧是从客厅进入的玻璃门，右侧是地台通往阳台的玻璃门，远端为木百叶门。门扇下框随扇移动，地面不铺轨道。','8FA 8F9 534 905'),
'06c':('与 06 同一机位。木百叶门回到白模中的关闭位置，遮住办公桌。地台和两面玻璃门均未移动。','534 8F9 383'),
'07':('从窗边回望，核对主沙发与餐厅、两侧墙体的相对位置。入户大门在画面左后方，部分受墙角遮挡。','Ieaad1df0fbef 8F4 415'),
'07b':('从玄关反看电梯厅方向。沿用白模里原有的单扇入户门及洞口，补出门锁细节。','8F4 57C'),
'08':('面向办公间窗户。左侧双工位，右侧斗柜和带擦写板的木百叶门。窗边原有的两把椅子角度不变。','3C4 8FE 3AA 534'),
'08b':('正对电竞桌。洞洞板沿整面桌后墙从地面延伸到天花板，覆盖宽约 1800 mm、高 2700 mm。双屏及键盘保留原位。','3C4 497 496'),
'08e':('从办公间回望书房。三扇百叶门向左收叠，悬吊轨道在上方，通行范围内地面连续。全屋移门均按上吊无地轨设计。','Nec221c3fb997 3AA 4F5')
}
names={'Ieaad1df0fbef':'Coupé 主沙发','Icfc2ebf0ebc9':'三件茶几组合','N0d29d64c9919':'斗柜（茶柜）','N85be7e14e8f1':'窗边小椅','N16f1b8215de5':'客厅单椅','491':'吧台长边','Nbda80d999e1a':'吧台转角段','I991971958313':'狮子头','Ia4c6e5aa1ae2':'龟缸','8FA':'客厅侧玻璃门','8F9':'地台侧玻璃门','534':'办公间百叶门','8FE':'办公间窗','3AA':'斗柜（文件柜）','Nec221c3fb997':'三联移门'}
sv=[]
def poly(points):return '<polygon points="'+' '.join(f'{x:.1f},{y:.1f}' for x,y in points)+'"/>'
def plan(o):
 k=o['id'];t=o['type']
 if (t=='wall' and k.startswith('H-')) or k in ['If15c7aa5597e','Nfa98f60f8bcd','I991971958313','Ia4c6e5aa1ae2']:return
 x,y,w,d=o['x'],o['y'],o['w'],o['d']
 col,line='#e6e6e6','#9e9e9e'
 if t=='floor':col='#fff'
 if t=='podium':col='#ededed'
 if t=='wall':col=line='#515151'
 if t in ['sink','hob','fire','monitor','keys','fridge']:col='#b4b4b4'
 if t in ['chair','sofa','bench','asset','round']:col='#c5c5c5';line='#888'
 if t in ['door','window','slide']:
  col='#fff';line='#555'
  if w>d:d=65
  else:w=65
 if k in profiles:
  geo=profiles[k]
  s=''.join(poly(g.exterior.coords) for g in getattr(geo,'geoms',[geo]) if g.area>500)
  x=y=0
 elif 'poly' in o:s=poly([(u*w,v*d) for u,v in o['poly']])
 else:
  r=min(w,d)*.5 if t=='round' else min(w,d)*.16 if t in ['sofa','chair'] else 0
  s=f'<rect x="{-w/2}" y="{-d/2}" width="{w}" height="{d}" rx="{r}"/>'
 a=0 if k in profiles else o['a']
 sv.append(f'<g id="k{k}" transform="translate({x} {y}) rotate({a})" fill="{col}" stroke="{line}" stroke-width="16">{s}</g>')
for o in sorted(I.values(),key=lambda o:{'floor':0,'podium':1,'wall':2,'window':3,'door':3,'slide':3}.get(o['type'],4)):plan(o)
for k,t,n,x,y,w,d,h in [('camp','chair','折叠露营椅',7890,11210,400,380,620),('tea','round','小茶几',7540,11290,220,220,350)]:
 I[k]=dict(id=k,type=t,name=n,x=x,y=y,w=w,d=d,h=h,z=100,a=0)
 plan(I[k])
names.update({'534':'办公间木百叶门','905':'上下电动推拉窗'})
texts.update({
'06a':('两扇玻璃门分别通往客厅和地台，木百叶门通往办公间。第四面为上下开启的电动推拉窗。点击图面可放大阅读。','8FA 8F9 534 905'),
'06d':('办公间地面标高为 0，百叶门外侧地台抬高 100 mm。塑木板在门扇前收口，未延伸进办公间。','383 534 3AA'),
'06e':('客厅侧看台阶。地台从酒柜开始，塑木板沿窗长向铺设。灰度仅用于区分铺装，实色待白模确认后呈现。','383 490 491'),
'06f':('从左至右依次为酒柜、窗边地台、景观阳台和办公间。塑木铺到百叶门为止。客厅、书房、办公间为 0，地台及景观阳台为 +100 mm。','383 3C4 3A0'),
'06i':('从客厅一侧看向电动推拉窗。露营椅面向客厅，圆几靠地台侧。窗扇沿竖向电动升降，保留原窗洞和上下分扇。','camp tea 905'),
'06m':('以平面图为准，左侧小茶几、右侧折叠椅。空椅前方留出 600 mm。坐人时空间收窄。两件家具均未占用门洞。','camp tea 383')
})
chosen.insert(chosen.index('06')+1,'06a')
views['06a']=views['06m'];titles['06a']='景观阳台家具与门窗定位'
data=[]
for k in chosen:
 name=titles[k];p=out/(k+'-'+name+'.png')
 with Image.open(p) as im:
  assert (k=='06a' and im.size==(1660,1120)) or (max(im.size)==2000 and abs(im.width/im.height-views[k][3])<.002)
  im.verify()
 note,ids=texts[k];lst=[]
 for j in ids.split():
  q=I[j];w,d,h=[q[t] for t in 'wdh']
  if d>w and j!='Ieaad1df0fbef':w,d=d,w
  dim=' × '.join(str(round(u)) for u in [w,d,h])
  lst.append([j,names.get(j,q['name']),dim])
 (x,y,z),(x2,y2),lens,aspect,shift=views[k]
 data.append(dict(id=k,title=name,src=p.name,note=note,items=lst,x=x*1000,y=y*1000,z=round(z*1000),angle=math.degrees(math.atan2(y2-y,x2-x)),fov=math.atan(18/lens)))
html=Path('gallery.html').read_text('utf8').replace('@@PLAN@@',''.join(sv)).replace('@@DATA@@',json.dumps(data,ensure_ascii=False))
(result:=out/'白模逐图复核.html').write_text(html,'utf8')
with zipfile.ZipFile(out.parent/'润府143-白模复核01.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=2) as f:
 for p in [result]+[out/d['src'] for d in data]:f.write(p,p.name)
print('READY',len(data),result)
