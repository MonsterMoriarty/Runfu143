html=read('template.html')
html=html.replace('南昌润府 143 · 白模与材质工作台','栖居 · 三维工作台').replace('</style>',part('studio.css')+'</style>')
html=html.replace('<h1>南昌润府 143</h1><small>住宅白模　/　材质与柜体</small></div>','''<h1 id="projectName">三维工作台</h1><small>住宅设计　/　STUDIO 03</small></div>
<button id="projects">项目管理</button><button id="whole">导入整屋</button><button id="catalog">＋ 家具库</button>''')
html=cut(html,'<button id="glb"','<button id="relations"','<button id="skp">导出当前模型　SKP</button><button id="colour">导出当前模型　GLB</button><button id="glb">导出全高白模　GLB</button><button id="history">历史版本</button>')
html=html.replace('木纹仅供网页预览。','项目导出文件夹保留副本。').replace('保存可编辑副本　HTML','另存为独立项目')
html=html.replace('<button id="measure">','<button id="magnet" class="on" title="移动时吸附墙面与端点，Alt 暂停">墙吸附</button><button id="measure">')
html=html.replace('<div id="preview"></div>','''<div id="preview"></div><svg id="planGuides" aria-hidden="true"></svg><div id="handles"></div>
<div id="facebar" hidden><b id="paintCount">点击要拆出的面</b><label><input type="checkbox" id="triOnly"> 逐三角面</label><button class="primary" id="detach">拆出</button><button id="abortFace">退出</button></div>''')
html=html.replace('<main>','''<dialog id="panel"><div class="modalHead"><h2 id="panelTitle"></h2><button id="dismiss" aria-label="关闭弹窗">×</button></div><div id="content"></div></dialog>
<input hidden type="file" accept=".skp,.glb" id="modelFile"><div hidden id="busy"></div><main>''')
html=html[:html.index('<script id="seed"')]+'''<script type="importmap">{"imports":{"three":"./three.module.min.js"}}</script><script type="module" src="./app.js"></script></body></html>'''
html=html.replace('<div id="foot"><div>', '''<div id="foot"><button id="liftGrip" hidden title="上下拖动调高度，底标高不变" aria-label="上下拖动调高度"><span>↕</span> 高度 <b></b></button><div id="navigationTip">''')
html=html.replace('启用「移动」后可在俯视图拖动。','启用「移动」后拖主体移动，拖红绿圆点调宽度与进深，上下拖蓝色高度按钮调高。四向净距按图上外沿计算，不计高度差。')
html=html.replace('<button id="labels">空间名</button>','<button id="textTool" title="点图新增文字框，拖动可换位">文字框</button>')
html=html.replace('<div id="preview"></div>','''<div id="preview"></div><div id="textBar" hidden><span>点图新增文字框，拖动换位，点击文字可修改或删除</span><button id="textDone" class="primary">完成</button></div>''')
import re
html=re.sub(r'\.lbl(?: em)?\{[^}]*\}', '', html)
html=html.replace('<button id="skp">','<button id="drawings">导出三视角图片　PNG / ZIP</button><button id="skp">')
html=html.replace('导出保留完整高度，跳过已停用的对象。隐藏图层仍导出。项目导出文件夹保留副本。','SKP 和 GLB 保留全高和隐藏图层，副本存入项目目录。图片按可见图层下载。')
html=html.replace('#swatches',':is(#swatches,#printStyles)')
write(out/'fflate.module.js',read('package/examples/jsm/libs/fflate.module.js'))
write(out/'index.html',html)
u=read('ui.js')
u=u.replace('let camera,orb','let ceilingLayer\nlet camera,orb')
u=cut(u,"const stateKey=","let doc=",'''const pid=new URL(location.href).searchParams.get("p")||"runfu143"
if(!/^(?:runfu143|[a-f0-9]{32})$/.test(pid))throw Error("无效项目")
const cacheKey="runfu-studio3-"+pid,onDisk=true,route="/p/"+pid+"/";let isHome=pid==="runfu143"
''')
u=u.replace("||Math.abs(n)>50000","||Math.abs(n)>50000000").replace('Math.abs(v)>50000','Math.abs(v)>50000000')
u=cut(u,'const seed=','async function flush()', '')
u=u.replace("fetch('/state'","fetch(route+'state'").replace("'X-Project':'runfu143'","'X-Studio':'3'")
u=u.replace("let members=linked[id]||[]","let members=(linked[id]||[]).filter(i=>base.has(i))")
u=u.replace(" commit(()=>{\n for(let h of members)",''' const active=get(id)
 if(!reset&&active&&isSection(active)){
  if('w' in p&&!('x' in p))Object.assign(p,scaled(active,'w',active.mirror?-1:1,p.w-active.w))
  if('d' in p&&!('y' in p))Object.assign(p,scaled(active,'d',1,p.d-active.d))
 }
 if(!reset&&active&&isOpen(active)&&('x' in p||'y' in p||'w' in p||'d' in p)){
   const next={...active,...p}
   if(active.detached&&!active.infill&&all().some(w=>wallHit(w,next))){p.detached=false}
 }
 commit(()=>{
 if('detached' in p){(doc.custom[id]??={}).detached=p.detached;delete p.detached}
 if(active?.type==='wall'&&!reset){
  for(const other of active.openings||[]){
   let f=get(other)
   if(f.hosts?.length===1&&(angle||next.x!==prev.x||next.y!==prev.y)&&!('w'in p||'d'in p)){
    const offset=relative(f,prev)
    patch(f.id,{...toWorld(offset.x,offset.y,next),a:f.a+next.a-prev.a})
   }
  }
 }
 for(let h of members)''')
u=u.replace('if(reset){delete doc.patch[id]','if(reset){delete doc.custom[id];delete doc.patch[id]')
u=u.replace('if(before===snapshot())return','''if(before===snapshot())return
 const candidate=solveScene(doc)
 for(const item of candidate.items){
  const prev=get(item.id)
  if(item.clash&&item.clash!==prev?.clash&&!item.off&&(!item.clash.startsWith('未吸附')||prev?.hosts?.length)){
   doc=JSON.parse(before);solveScene(doc);rebuild();inspector();draw();note(item.name+' · '+item.clash+'。未应用，可先解除墙体关联。');return false
  }
 }
 ''').replace('future=[];changed(ids)','future=[];changed(ids);return true')
u=u.replace('updateList();inspector();heightPanel();draw()','refreshRooms();updateList();layers();inspector();heightPanel();draw()')
u=cut(u,'function highlight(){','const planPoints=',"""function highlight(){
 if(helper){removeObj(helper);helper=null}
 const g=objects.get(focus)
 if(g?.visible&&g.children[0].children.length){
 helper=new T.BoxHelper(g,0x096257);helper.material.transparent=true;helper.material.opacity=.86;helper.material.depthTest=false;helper.material.userData.tmp=true;helper.renderOrder=90;scene.add(helper)
 }
}
""")
u=cut(u,"const anchors=","function resize()",'''function draw(){
 if(!camera)return
 renderer.render(scene,camera)
 drawTextBoxes()
 drawHandles()
}
''')
u=u.replace('labels=false,moving=false','moving=false')
u=u.replace(" if(!span){labels=false;flag('labels',false)}","")
u=u.replace("DWG 为平面依据。空间名显示原图分区，编辑后不自动重算面积。","点「文字框」在图上标注。通过「存档与导出」可下载俯视和正反轴测图。")
u='\n'.join(line for line in u.splitlines() if not line.startswith("events('labels',"))
u=u.replace("orb.maxPolarAngle=Math.PI*.57","orb.maxPolarAngle=Math.PI*.57").replace('orb.maxZoom=20','orb.maxZoom=80')
u=cut(u,"events('drag',","events('measure',",'')
u=cut(u,"const ray=new T.Raycaster","function distance(p)",'')
u=cut(u,"cv.addEventListener('pointerdown'","const option=",'')
u=u.replace("function disableTools(){","function disableTools(){endTextMode();cancelGesture();")
u=u.replace("function selectItem(id){","function selectItem(id){if(id)endTextMode();")
u=u.replace("return migrated(s)","validateTextBoxes(s);return migrated(s)")
u=u.replace("if(e.ctrlKey&&['z','y'].includes(e.key))","if(stretch||pointer?.o)return\n if(e.ctrlKey&&['z','y'].includes(e.key))")
u=u.replace("function updateList(){","""function refreshRooms(){
 let old=room.value;room.innerHTML=option('','所有空间')+[...new Set(all().map(o=>o.room))].map(n=>option(n,n)).join('')
 if(all().some(o=>o.room===old))room.value=old
}
function updateList(){""")
u=u.replace("if(focus&&get(focus).remark", "if(pickingFaces)stopFace();if(focus&&get(focus)&&get(focus).remark")
u=u.replace("let group=room.value","let group=textsafe(room.value)").replace("form.insertAdjacentHTML('beforeend',changesPanel());bindPicking()","form.insertAdjacentHTML('beforeend',changesPanel());bindPicking();homePanel()")
u=u.replace("'+o.room+'　/　'+o.cat+'","'+textsafe(o.room)+'　/　'+textsafe(o.cat)+'").replace("来源　P-02　'+o.src","来源　'+textsafe(o.src)").replace("'+o.note:","'+textsafe(o.note):")
u=u.replace("bindRelation(o);bindPicking()","bindRelation(o);bindPicking();specialPanel(o)")
u=u.replace("events('off',()=>commit(()=>patch(o.id,{off:!o.off}),[o.id]))","events('off',()=>toggleItem(o))")
u=u.replace("if(e.key==='Escape'){","if($('panel').open)return\\n if(e.key==='Escape'){stopFace();".replace('\\n','\n'))
u=u.replace("a.download='润府143-'+name","a.download=doc.title+'-'+name")
u=cut(u,"$('load').onchange=","events('relations',","$('load').onchange=restoreJSON\n")
u=cut(u,"events('colour',","events('png',","""events('colour',()=>saveModel('glb',doc.style))
events('skp',()=>saveModel('skp',doc.style))
events('glb',()=>saveModel('glb','white'))
""")
u=cut(u,"events('png',","function markMode()", "events('png',saveCurrentImage)\nevents('snap',cloneProject)\n")
u=u.replace("current=solveScene(doc)","""current=solveScene(doc)
 if(!prev&&current.items.some(o=>o.type==='floor'))lightHome(scene,sun,side,new T.Vector3(7480,1350,5830),20000)
 ceilingLayer?.userData.release()
 ceilingLayer=ceilingFor(current.items,doc.settings.ceiling)
 scene.add(ceilingLayer)
 for(const [id,g] of objects)if(!current.byId.has(id)){removeObj(g);objects.delete(id)}
 if(focus&&!get(focus))focus=''""")
u=u.replace('doc.design[id]\\n','doc.design[id]\\n').replace('||doc.design[id]\nfunction migrated','||doc.design[id]||doc.custom[id]\nfunction migrated')
u=u.replace('if(!s.heightEdition){','''if(s.projectId!==pid)throw Error('模型不匹配，请切换项目')
 s.extra??=[];s.custom??={};s.assets??=[]
 for(const it of s.extra)if(!/^[A-Za-z0-9-]+$/.test(it.id)||!Number.isFinite(it.w)||!Number.isFinite(it.h)||!Number.isFinite(it.d))throw Error('物件数据无效')
 if(!s.heightEdition){''')
u=u.replace('if(!s||Array','if(!s||Array')
u=u.replace('+(o.review?', '+(o.review?')
u=u.replace("if(!o.off","if(!o.off")
u=u.replace("let id=hits.find","let id=hits.find")
u=u.replace("JSON.stringify(prev.byId.get(o.id)))remake","JSON.stringify(prev.byId.get(o.id)))remake")
u=u.replace("if(val&&val!=='auto'","if(val&&val!=='auto'")
u=u.replace("""step="any" value="'+n+'""","""step="any" value="'+(typeof n==='number'?clean(n,4):textsafe(String(n)))+'""")
u=u.replace("s.extra??=[];s.custom??={};s.assets??=[]","s.extra??=[];s.custom??={};s.assets??=[];validateItems(s)")
u=u.replace("title='+o.id","title='+o.id")
u=u.replace("const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]","const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]||doc.custom[id]")
u=u.replace("||doc.custom[id]||doc.custom[id]", "||doc.custom[id]")
u=u.rsplit('init()',1)[0]
u=u.replace("if(next.ceiling!==orig.ceiling&&o.type===\'wall\'&&base.get(o.id).h===2700)","if(next.ceiling!==orig.ceiling&&o.type==='wall'&&o.h===orig.ceiling)")
write(out/'app.js',"""import * as T from 'three'
import {OrbitControls} from './OrbitControls.js'
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {DRACOLoader} from './DRACOLoader.js'
"""+'\n'.join([core,read('tour.js'),read('overlay.js'),u,part('imports.js'),part('tools.js'),part('movement.js'),part('guides.js'),part('revise.js'),part('projects.js'),part('textboxes.js'),part('drawings.js'),"startStudio().catch(fatal)"]))

