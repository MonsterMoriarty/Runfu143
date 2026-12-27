from updateHeight import edit
from pathlib import Path
edit('bundle.py',[
 ("p=Path('package')", "from sessionSync import save_seed\nsave_seed()\np=Path('package')"),
 ("fs.writeFileSync('active.json'", "fs.writeFileSync('tours.json',JSON.stringify(tour))\nfs.writeFileSync('active.json'"),
 ("wr('../outputs/住宅白模.html',html.replace", "wr('stage.html' if 'test' in sys.argv else '../outputs/住宅白模.html',html.replace")
])
edit('ui.js',[
 ("recalc();updateList();heightPanel();pose(0);layers();inspector();draw()", """recalc();updateList();heightPanel();pose(0);layers();inspector();draw()
 function fromLink(){
 let m=location.hash.match(/^#room=(\\d{1,2})$/)
 if(m&&+m[1]>=1&&+m[1]<=tour.length)pose(7+Number(m[1]))
 }
 addEventListener('hashchange',fromLink);fromLink()"""),
 ("const arr=all().filter(o=>o.room===group&&o.id!=='slab')","const arr=all().filter(o=>o.room===group&&o.id!=='slab'&&(!onlyCab||isCabinet(o)))"),
 ("$('count').textContent=all().filter(o=>hasEdit(o.id)).length+' 项已修改'", "$('count').textContent=all().filter(o=>hasEdit(o.id)).length+' 项已修改'"),
 ("$('cabs').onclick=()=>", "flag('cabs',false);$('cabs').onclick=()=>"),
 (" s.querySelector('#menu').hidden=true;", """ for(let key of ['selected','room','search','form','tourInfo','preview','layers','heights'])s.querySelector('#'+key).replaceChildren()
 s.querySelector('#menu').hidden=true;"""),
 ("if(!onDisk){stat(memoryOnly?", "if(!onDisk){stat(memoryOnly?"),
 ("if(cacheData?.dirty&&cacheData.rev===rev)", "if(cacheData?.dirty&&cacheData.rev===rev)"),
 ("s.heightEdition=2\n }", "s.heightEdition=2\n }"),
 ("return s\n}\nfunction selectBox", """return s
}
function selectBox""")
])
edit('qa.py',[
 ("'01-模型对象','编号 空间 对象 图层 DWG依据_P02为主 中心X 中心Y 参数宽 参数深 底标高待核 高度待核","'01-模型对象','编号 空间 对象 图层 DWG依据_P02为主 中心X 中心Y 参数宽 参数深 底标高 高度"),
 ("C=[]\ndef check","C=[]\ndef check")
])
s=Path('qa.py').read_text('utf8')
checks=s[s.index("check('外包宽'"):s.index("rowfile('06-成模反测'")]
s=s.replace(checks,'def verify52():\n'+''.join(' '+v+'\n'for v in checks.splitlines())+'verify52()\n')
s+="""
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
g=baselineG
C=originalC
"""
Path('qa.py').write_text(s,encoding='utf8')
