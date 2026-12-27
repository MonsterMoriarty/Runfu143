from make import *
from readback import read
import numpy as np
import hashlib,html
from collections import Counter
g=read(qa/'原图基线.glb')
assert len(g)==len(objs) and not set(o['id'] for o in objs)-set(g)
assert list(W[0].values())==list(W[1].values())==list(W[2].values())
idx={o['id']:o for o in objs}
def boxg(h):
 pts=g[h][1]
 return tuple([*pts.min(axis=0)[[0,2]],*pts.max(axis=0)[[0,2]]])
def size(h,i):
 q=boxg(h);return q[i+2]-q[i]
def flat(h):
 q=g[h][2][:,:,[0,2]].round(3);s=[Polygon(t) for t in q if np.ptp(t[:,0])>0 and np.ptp(t[:,1])>0]
 return unary_union([poly for poly in s if poly.area>0])
shape=unary_union([flat(o['id']) for o in objs if o['type']=='wall'])
delta=shape.symmetric_difference(walls).area
dist=shape.boundary.hausdorff_distance(walls.boundary)
sdelta=flat('slab').symmetric_difference(slab).area
print('difference',delta,dist,sdelta)
assert delta<1 and dist<.005 and sdelta<1
triCount=sum(len(t) for n,v,t in g.values())
assert all(round(z['area'],2)==z['target'] and round(z['per'],2)==z['p0'] for z in zones if z['target'])
print('tris',triCount,'dims',Counter(r[0] for r in D))
def tidy(x):return round(float(x),4)
def part(h):
 o=idx[h];x,y,w,d=[o[k] for k in ('x','y','w','d')]
 return [round(x-w/2,3),round(y-d/2,3),round(x+w/2,3),round(y+d/2,3)]
rows=[]
for o in objs:
 h=o['id'];u=g[h][1]
 rows.append([h,o['room'],o['name'],o['cat'],o['src'],o['x'],o['y'],o['w'],o['d'],o['z'],o['h'],*map(tidy,boxg(h)),tidy(u[:,1].min()),tidy(u[:,1].max()),o['note'] or ('洞框含上方墙，平开门另含开启扇' if o['cat']=='门窗' else '')])
rowfile('01-模型对象','编号 空间 对象 图层 DWG依据_P02为主 中心X 中心Y 参数宽 参数深 底标高 高度 GLB最小X GLB最小Y GLB最大X GLB最大Y GLB最低 GLB最高 说明',rows)
rowfile('02-墙线配准','P01句柄 P02句柄 P03句柄 局部X1 局部Y1 局部X2 局部Y2 三图端点一致至0.001mm',[[a,c,e,*w[c][0],*w[c][1],'是']for a,c,e in zip(*[list(s) for s in W])])
rowfile('03-原图标注','图页 句柄 原图X1 原图Y1 原图X2 原图Y2 局部X1 局部Y1 局部X2 局部Y2 角度 类型码 CAD实测字段 定义点重算 文字替换 差值',[[f'P-0{r[0]}',*r[1:],round(r[12]-r[13],5)] for r in D])
rowfile('04-分区复核','空间 原图文字句柄 原图面积m² 重算面积m² 原图周长m 重算周长m 判定',[[z['room'],z['ref'],z['target'],z['area'],z['p0'],z['per'],'按图精度一致' if z['target'] else '无面积文字，边界推算']for z in sorted(zones,key=lambda z:z['ref'])])
rowfile('05-原图块范围','P02句柄 图层 最小X 最小Y 最大X 最大Y 投影宽 投影深 范围判断',[[h,l,x,y,r,t,round(r-x,3),round(t-y,3),'户型外排除' if x<0 or x>14960 else '图示符号' if '符号' in l else '户型内图元'] for h,(l,(x,y,r,t),ls,n) in b.items()])
dim={r[1]:r[12] for r in D}
C=[]
def check(n,ref,val,src=None):
 target=dim[ref] if src is None else src
 C.append([n,ref,round(target,4),tidy(val),round(val-target,4)])
 assert abs(val-target)<.02,(n,ref,val,target)
def verify52():
 check('外包宽','P02 墙线极值',size('slab',0),14960)
 check('外包深','P02 墙线极值',size('slab',1),11660)
 for h,ref in zip(door+win,['','','968','959','','98E','99D','94C','','94E','','','93F','950','953','946','','94A','']):
  r=doorbox[h] if h in door else bbox(h);j=0 if r[2]-r[0]>r[3]-r[1] else 1
  # full lintel spans opening
  check(idx[h]['name']+'洞宽',ref or 'P02 '+h,size(h,j),None if ref else r[j+2]-r[j])
 check('公卫门洞定义点','964',size('8F5',0))
 check('门厅北面留口','93C',size('north-gap',0))
 check('门厅净宽','9BD',boxg('W15')[0]-boxg('W01')[2])
 check('次卧净宽','9C5',boxg('W41')[0]-boxg('W23')[2])
 check('客厅净宽','9C6',boxg('W42')[0]-boxg('W41')[2])
 check('书房南段净宽','9C7',boxg('W50')[0]-boxg('W42')[2])
 check('主卧床尾沙发至东侧墙','A47',boxg('W14')[0]-boxg('3B8')[2])
 check('客厅西墙至双人沙发','A4E',boxg('3B0')[0]-boxg('W41')[2])
 check('书桌至次卧东墙','A4D',boxg('W41')[0]-boxg('3B6')[2])
 check('书房沙发至门侧墙','A4B',boxg('W43')[0]-boxg('3A0')[2])
 check('客厅沙发至阳台内窗','A5F',boxg('8FA')[1]-boxg('3B0')[3])
 for h in ['415','4B0','3C4','3B0','402','91B','457','494','3DC-1','3DC-2']:
  for a in [0,1]:
   target=idx[h]['wd'[a]]
   if h=='4B0' and a==1:target=3758.038-3080.663
   if h in ('3DC-1','3DC-2'):
    bb=bounds(line('3DC',int(h[-1])-1));target=bb[a+2]-bb[a]
   elif h in ('415','3C4','3B0','402','91B','457'):
    bb=bbox(h);target=bb[a+2]-bb[a]
   check(idx[h]['name']+' / '+'XY'[a],'P02 '+idx[h]['src'].split()[0],size(h,a),target)
verify52()
rowfile('06-成模反测','项目 DWG标注或图块 参照mm GLB反测mm 偏差mm',C)
print('checks',len(C),max(abs(r[-1]) for r in C))
print('areas',sum(z['area'] for z in zones),Counter(o['cat'] for o in objs))
print(C)


baselineG=g
originalC=C
g=read(out/'润府143.glb')
C=[]
verify52()
assert len(C)==len(originalC)==52
rowfile('09-当前方案尺寸反测','项目 DWG标注或图块 参照mm GLB反测mm 偏差mm',C)
liveTris=sum(len(t) for n,v,t in g.values())
activeItems=json.loads(Path('active.json').read_text('utf8'))['items']
liveIdx={o['id']:o for o in activeItems}
activeState=json.loads(Path('session.json').read_text('utf8'))
assert set(g)==set(liveIdx)==set(baselineG)-{'382'}
assert len(g)==171 and activeState['settings']['ceiling']==2700
assert activeState['patch']==json.loads(Path('PreRelease/current.json').read_text('utf8'))['patch']
assert activeState['style']=='white' and not activeState['remarks'] and not activeState['design']
assert Path('source.dwg').read_bytes()==Path('../inputs/装修图纸(1).dwg').read_bytes()
for id in (set(g)-set(activeState['patch'])):
 assert np.allclose(g[id][1],baselineG[id][1],atol=.0001,rtol=0),id
full=[h for h,o in liveIdx.items() if o['type']=='wall' and idx[h]['h']==2700]
tops=[h for h,o in liveIdx.items() if o['cat']=='门窗']
assert len(full)==60 and len(tops)==20
assert max(abs(g[h][1][:,1].max()-2700) for h in full+tops)<.001
assert abs(g['44E'][1][:,1].max()-g['48C'][1][:,1].min())<.001
assert abs(g['44E'][1][:,1].max()-900)<.001
assert g['8FA'][0]['translation'][1]==1 and liveIdx['8FA']['h']==1600
assert abs(g['504'][1][:,1].min()-415)<.01
currentRows=[]
for o in activeItems:
 h=o['id'];node,u,_=g[h];extra=node['extras']
 v=[o[k] for k in ('x','z','y')]
 assert np.allclose(np.array(node['translation'])*1000,v,atol=.0001,rtol=0),h
 assert extra['height_mm']==o['h'] and extra['ceiling_mm']==2700
 currentRows.append([h,o['room'],o['name'],o['cat'],o['src'],o['x'],o['y'],o['w'],o['d'],o['z'],o['h'],*map(tidy,boxg(h)),tidy(u[:,1].min()),tidy(u[:,1].max()),'已调整' if h in activeState['patch'] else '',o.get('warning') or o['note'] or ('洞框含上方墙，平开门另含开启扇' if o['cat']=='门窗' else '')])
rowfile('08-当前方案对象','编号 空间 对象 图层 依据 中心X 中心Y 参数宽 参数深 底标高 高度 GLB最小X GLB最小Y GLB最大X GLB最大Y GLB最低 GLB最高 状态 说明',currentRows)
changeRows=[]
for id in ('44E','48C','8FA','3DC-1','3DC-2','382'):
 orig=idx[id];now=liveIdx.get(id)
 def val(it):
  if not it:return '停用'
  if id.startswith('3DC-'):return str(it['x'])+' / '+str(it['y'])
  if id=='382':return '启用'
  if id=='44E':return str(it['h'])
  if id=='8FA':return str(it['z'])+' / '+str(it['z']+it['h'])
  return str(it['z'])
 field='中心 X / Y' if id.startswith('3DC-') else {'44E':'台面高','48C':'盆底标高','8FA':'窗台 / 窗顶','382':'可用状态'}[id]
 changeRows.append([id,orig['name'],field,val(orig),val(now)])
rowfile('10-更改对照','编号 名称 调整项目 原图基线 当前方案',changeRows)
(qa/'当前方案修改.json').write_text(json.dumps(activeState,ensure_ascii=False,separators=(',',':')),encoding='utf8')
for label in ('walnut','mist','light'):
 alt=read(Path(label+'.glb'))
 assert set(g)==set(alt)
 for id in g:
  for op in (np.min,np.max):
   assert np.allclose(op(g[id][1],axis=0),op(alt[id][1],axis=0),atol=.001,rtol=0),id
  assert len(alt[id][2])==len(g[id][2]),id
print('Current geometry verified',len(g),len(C),max(abs(r[-1]) for r in C),liveTris,len(full),len(tops))
currentMeasures=C
g=baselineG
C=originalC
