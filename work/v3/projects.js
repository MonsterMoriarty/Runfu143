const draco=new DRACOLoader().setDecoderPath('./').setDecoderConfig({type:'js'})
let info,buffered,command
const panel=$('panel'),content=$('content')
function modal(title,html){$('panelTitle').textContent=title;content.innerHTML=html;if(!panel.open)panel.showModal();content.scrollTop=0}
function closePanel(){panel.close();content.replaceChildren()}
events('dismiss',closePanel)
function fatal(e){console.error(e);$('busy').hidden=true;modal('未能完成操作','<div class="hint">'+textsafe(e.message||String(e))+'</div><p>原文件仍保留。请检查文件、模型版本或存档连接。</p><button id="recover">返回项目管理</button>');events('recover',()=>guard(projects))}
let running=false
async function guard(fn,label='正在处理模型…'){
 if(running)return
 running=true;$('busy').textContent=label;$('busy').hidden=false
 try{return await fn()}catch(e){fatal(e)}finally{$('busy').hidden=true;running=false}
}
async function request(path,data,headers={}){
 const r=await fetch(path,data?{method:'POST',body:data,headers:{'X-Studio':'3',...headers}}:{cache:'no-store'})
 if(!r.ok)throw Error((await r.json()).error||'服务暂不可用')
 return r
}
async function requestJSON(...args){return (await request(...args)).json()}
async function cleanState(){
 if(dirty&&!busy)await flush()
 for(let t=0;t<50&&busy;t++)await new Promise(done=>setTimeout(done,50))
 if(dirty||busy||conflict)throw Error('请先将当前项目的修改写入本机，或备份再切换')
}
async function persistNew(id,document){
 let path='/p/'+id+'/state',r=await request(path)
 await request(path,JSON.stringify(document),{'X-Revision':r.headers.get('X-Revision')})
}
async function loadResources(d){
 for(const key of new Set((d.extra||[]).filter(o=>o.type==='asset').map(o=>o.asset))){
  if(!/^[a-f0-9]{32}$/.test(key))throw Error('无效原件编号')
  if(!assets.has(key))assets.set(key,await parseAsset(await (await request(route+'asset/'+key)).arrayBuffer()))
 }
}
async function attach(format,bytes,prefix=route){
 const q=await requestJSON(prefix+'attach/'+format,bytes)
 const raw=await (await request(prefix+'asset/'+q.key)).arrayBuffer()
 const data=await parseAsset(raw);assets.set(q.key,data)
 return {key:q.key,stats:q.stats,data}
}
async function projects(){
 info=await requestJSON('/api')
 modal('项目管理','<div class="row"><button id="blank">新建空白项目</button><button class="primary" id="startImport">导入整屋 · SKP / GLB</button>'+(!isHome&&doc.extra.some(o=>o.sourceId)?'<button id="newVersion">对照更新本项目</button>':'')+'</div><small>每次导入整屋均建立独立文件夹。名称相同也不会覆盖。</small><div class="projectList">'+info.projects.map(p=>'<button data-project="'+p.id+'"><b>'+textsafe(p.title)+'</b><small>'+(pid===p.id?'当前项目　':'')+p.id.slice(0,8)+'　·　'+p.edits+' 项修改</small></button>').join('')+'</div><div class="hint">项目和历史在 '+textsafe(info.home)+'\\Projects<br>共享家具在 Library · '+(info.skp?'本机已找到 SKP 组件':'SKP 需要本机安装 SketchUp 2022')+'</div>')
 events('blank',()=>{let title=prompt('新项目名称');if(title?.trim())guard(()=>newProject(title))})
 if($('newVersion'))events('newVersion',()=>choose('revise'))
 events('startImport',()=>choose('scene'))
 for(let el of content.querySelectorAll('button[data-project]'))el.onclick=()=>guard(async()=>{
  await cleanState();location.href='/?p='+el.dataset.project
 })
}
async function newProject(title){
 await cleanState();let p=await requestJSON('/new',JSON.stringify({title}));location.href='/?p='+p.id
}
function choose(which){command=which;$('modelFile').value='';$('modelFile').click()}
$('modelFile').onchange=()=>{
 const f=$('modelFile').files[0];if(!f)return
 guard(async()=>{
  let format=f.name.split('.').pop().toLowerCase()
  if(!['glb','skp'].includes(format))throw Error('支持 GLB 和 SKP 格式')
  if(f.size>256*1024*1024)throw Error('单个文件上限 256 MB')
  const title=f.name.replace(/\.[^.]+$/,'').slice(0,80),bytes=await f.arrayBuffer()
  if(format==='glb')checkedGLB(bytes)
  if(command==='library'){await addLibrary(bytes,format,title);return library()}
  await cleanState()
  if(command==='revise')return reviewRevision(f,format,bytes)
  let p=await requestJSON('/new',JSON.stringify({title,preparing:true})),prefix='/p/'+p.id+'/'
  const result=await attach(format,bytes,prefix)
  let items=getImports(result.key,true),d=await requestJSON(prefix+'state')
  if(!items.length)throw Error('没有可导入的实体')
  let height=Math.max(...items.slice(0,10000).map(o=>o.z+o.h))
  delete d.preparing;d.extra=items.map(o=>({...o,sceneOriginal:true}));d.sourceAsset=result.key;d.assets=[result.key];d.sourceName=f.name;d.settings.ceiling=Math.max(2700,Math.min(9900,Math.ceil(height-.05)))
  d.importNote=[result.data.animated?'按静态姿态载入':'',result.stats.skipped?'有 '+result.stats.skipped+' 个面未能读取':''].filter(Boolean).join('，')
  await persistNew(p.id,d);location.href='/?p='+p.id+'#inspect'
 },'正在读取模型、识别分组与相连面…')
}
async function addLibrary(bytes,format,name){
 if(format==='glb')await parseAsset(bytes)
 return requestJSON('/library/'+format,bytes,{'X-Name':encodeURIComponent(name)})
}
function listAssets(){
 const objects=all().filter(o=>o.type==='asset'&&!o.off)
 modal('导入检查 · '+objects.length+' 件','<p>有分组的对象沿用原件。拆分建议可逐个定位检查，也能继续拆分或合并。'+textsafe(doc.importNote||'')+'</p><div class="choices">'+objects.map(o=>'<button data-id="'+o.id+'">'+textsafe(o.name)+' <small>'+(o.note?'待核 · ':'')+[o.w,o.d,o.h].map(Math.round).join(' × ')+' mm</small></button>').join('')+'</div><button class="primary" id="finishCheck">返回模型</button>')
 events('finishCheck',closePanel)
 for(const el of content.querySelectorAll('[data-id]'))el.onclick=()=>{closePanel();selectItem(el.dataset.id);$('nearCam').click()}
}
function restoreJSON(e){
 let f=e.target.files[0];if(!f)return;e.target.value=''
 guard(async()=>{
  const q=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
  if(q.projectId===undefined&&isHome&&q.project==='runfu143')q.projectId='runfu143'
  const saved=valid(q);await loadResources(saved);for(const it of saved.extra)if(it.type==='asset')partsOf(it)
  if(!confirm('合并本项目的存档？同名字段采用导入值，其他修改保留，可撤销。'))return
  commit(()=>{
   for(const k of ['patch','design','custom'])for(const [id,v] of Object.entries(saved[k]))doc[k][id]={...doc[k][id],...v}
   Object.assign(doc.remarks,saved.remarks);doc.settings=saved.settings;doc.style=saved.style
   doc.extra=[...new Map([...doc.extra,...saved.extra].map(v=>[v.id,v])).values()]
   doc.assets=[...new Set([...doc.assets,...saved.assets])]
   if(saved.textBoxes)doc.textBoxes=[...new Map([...(doc.textBoxes||[]),...saved.textBoxes].map(v=>[v.id,v])).values()]
  })
 })
}
function cloneProject(){
 const title=prompt('副本名称',doc.title+' · 副本')?.trim();if(!title)return
 guard(async()=>{
  await cleanState()
  const r=await requestJSON(route+'copy',JSON.stringify({title}))
  location.href='/?p='+r.id
 })
}
async function historyPanel(){
 const list=await requestJSON(route+'history')
 modal('历史版本','<p>选择本机保存的时间点可恢复整个项目，当前状态会先保留。</p><div class="choices">'+(list.length?list.map(k=>'<button data-key="'+k+'">'+k.slice(0,8)+'　'+k.slice(9,15).match(/../g).join(':')+' · '+k.slice(16,19)+'</button>').join(''):'还没有历史版本')+'</div>')
 for(const el of content.querySelectorAll('[data-key]'))el.onclick=()=>guard(async()=>{
  const next=valid(await requestJSON(route+'history/'+el.dataset.key))
  await loadResources(next)
  if(!confirm('恢复这个时间点的项目？可撤销。'))return
  closePanel();commit(()=>{doc=next;focus=''})
 })
}
function saveModel(format,style){guard(async()=>{
  recalc()
  const bytes=glb(all(),{...doc.settings,style})
  const r=await request(route+'export/'+format,bytes)
  const blob=await r.blob()
  download((style==='white'?'白模':'当前方案')+'.'+format,blob)
  note('已导出 '+format.toUpperCase()+' · 项目 exports 文件夹已留存')
},'正在生成独立对象与材质 · '+format.toUpperCase())}
const thumbScene=new T.Scene()
thumbScene.background=new T.Color(0xf0f1ef)
thumbScene.add(new T.HemisphereLight(0xffffff,0xd8d6d3,1.94))
const lamp=new T.DirectionalLight(0xfff9e8,2.12);lamp.position.set(4,8,5);thumbScene.add(lamp)
let thumbRenderer
function thumbnail(o,canvas,style='light'){
 if(!thumbRenderer){thumbRenderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});thumbRenderer.setSize(360,232)}
 const obj=build(o,{style});obj.position.setScalar(0);thumbScene.add(obj)
 const box=new T.Box3().setFromObject(obj,true),p=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3())
 const zoom=Math.max(5,sz.x*.88+sz.z*.65,(sz.y*.84+sz.z*.42+sz.x*.24)*1.57)*.61
 const cam=new T.OrthographicCamera(-zoom,zoom,zoom*.644,-zoom*.644,.1,zoom*22)
 cam.position.copy(p).addScaledVector(new T.Vector3(3.3,4.1,6.8),zoom);cam.lookAt(p);thumbRenderer.render(thumbScene,cam)
 canvas.width=360;canvas.height=232;canvas.getContext('2d').drawImage(thumbRenderer.domElement,0,0);removeObj(obj)
}
function sceneExtents(){
 const box=new T.Box3()
 for(let g of objects.values())if(g.visible)box.expandByObject(g,true)
 if(box.isEmpty())box.set(new T.Vector3(-4000,0,-3000),new T.Vector3(4000,2500,3000))
 return {center:box.getCenter(new T.Vector3()),size:box.getSize(new T.Vector3())}
}
function fit(){
 const {center:p,size:s}=sceneExtents(),l=Math.max(500,s.x,s.z,s.y),t=p.toArray(),span=Math.max(1.35*(s.x+.42*s.z),1.4*(s.z+s.y*.75),l)
 cams[0]=[[p.x+.35*l,p.y+l*1.8,p.z+l*.97],t,span]
 cams[1]=[[p.x,p.y+2*l,p.z],t,Math.max(1.2*s.x,1.35*s.z,500)]
 cams[2]=[[p.x-.4*l,p.y+l*1.8,p.z-l],t,span]
 sun.position.set(p.x-l*.62,p.y+l*1.6,p.z+l*.48);sun.target.position.copy(p)
 Object.assign(sun.shadow.camera,{left:-l,right:l,top:l,bottom:-l,near:1,far:l*5});sun.shadow.camera.updateProjectionMatrix()
}
function initialPlace(o){
 const p=orb.target
 let x=Math.round(p.x),y=Math.round(p.z)
 if(isOpen(o)){
  let walls=all().filter(w=>!w.off&&w.type==='wall'&&!w.poly&&span(w)>span(o)+20&&w.h>=o.h+o.z&&!w.holes?.length)
  walls.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))
  let w=walls[0]
  if(w){Object.assign(o,{x:w.x,y:w.y,a:axis(w),d:depth(w)});return}
  o.detached=true
 }
 const occupied=all().filter(t=>!t.off&&!['floor','rug'].includes(t.type))
 for(let r=0;r<=6200;r+=150){
  for(let j=0;j<Math.max(1,Math.ceil(r/50));j++){
   let t=j*2*Math.PI/Math.max(1,Math.ceil(r/50))
   o.x=x+Math.round(r*Math.cos(t));o.y=y+Math.round(r*Math.sin(t))
   if(!occupied.some(q=>distances(o,q).every(n=>n<1)))return
  }
 }
}
function insertOne(o){
 initialPlace(o)
 const ok=commit(()=>{doc.extra.push(o);if(o.asset&&!doc.assets.includes(o.asset))doc.assets.push(o.asset)})
 if(!ok)return
 closePanel();if(!isHome){fit();pose(0)}
 selectItem(o.id)
 note('已放置 '+o.name+' · 点击「移动」拖到目标位置')
}
function duplicate(o){
 let copy={...o,id:'N'+shelfID(),name:o.name+' · 副本',room:'新放置'}
 for(const k of ['infill','hosts','holes','openings','origins','restore','clash','remark','review','warning','relation','sourceId'])delete copy[k]
 insertOne(copy)
}
async function library(){
 info=await requestJSON('/api')
 const own=info.library
 modal('家具库','<div class="row"><input id="catalogQuery" placeholder="搜索家具、门窗或墙体"><button id="single" class="primary">导入单件 · SKP / GLB</button></div><p class="muted">共享模板 · 选中卡片放入当前项目。每件家具都可以独立修改。</p><div id="cards"></div>')
 events('single',()=>choose('library'))
 const holder=$('cards')
 const add=(label,sub)=>{const el=document.createElement('article');el.innerHTML='<button class="card"><canvas></canvas><b>'+textsafe(label)+'</b><small>'+textsafe(sub)+'</small></button>';holder.append(el);return el}
 $('catalogQuery').oninput=e=>{for(let el of holder.children)el.hidden=!el.textContent.toLowerCase().includes(e.target.value.toLowerCase())}
 for(const item of own){
  const el=add(item.name,'已收藏 · '+item.format)
  el.insertAdjacentHTML('beforeend','<button class="archive" title="移出家具库">×</button>')
  el.querySelector('.archive').onclick=()=>guard(async()=>{if(confirm('从家具库移除模板？已放入项目的家具保持不变。')){await request('/library/'+item.key,'archive');el.remove()}})
  el.firstChild.onclick=()=>guard(async()=>{
    const a=await attach(item.key,'copy')
    const o=describe(a.key,a.data.parts.map(p=>({key:p.key})),item.name)
    o.z=0;o.room='新放置';insertOne(o)
  })
 }
 for(const [i,[kind,name,w,d,h]] of presets.entries()){
  const el=add(name,[w,d,h].join(' × ')+' mm')
  el.firstChild.onclick=()=>insertOne(preset(i,'N'+shelfID()))
  requestAnimationFrame(()=>{if(el.isConnected)thumbnail(preset(i,'thumbnail'),el.querySelector('canvas'),i===11?'walnut':'light')})
 }
 for(const [i,item] of own.entries()){
  if(!holder.isConnected)break
  try{
   let data=await parseAsset(await (await request('/library/'+item.key)).arrayBuffer())
   const key='lib-'+item.key;assets.set(key,data)
   const obj=describe(key,data.parts.map(p=>({key:p.key})),item.name)
   thumbnail(obj,holder.children[i].querySelector('canvas'),'original');assets.delete(key)
  }catch{holder.children[i].querySelector('small').textContent='缩略图未生成'}
 }
}
events('projects',()=>guard(projects));events('whole',()=>choose('scene'));events('catalog',()=>guard(library));events('history',()=>guard(historyPanel))
async function startStudio(){
 $('busy').textContent='正在载入项目…';$('busy').hidden=false
 const r=await request(route+'state')
 rev=r.headers.get('X-Revision');doc=valid(await r.json())
 let cacheData
 try{cacheData=JSON.parse(localStorage.getItem(cacheKey))}catch{}
 if(cacheData?.dirty&&cacheData.rev===rev){doc=valid(cacheData.doc);dirty=true}
 if(cacheData?.dirty&&cacheData.rev!==rev){localStorage.setItem(cacheKey+'-conflict-'+Date.now(),JSON.stringify(cacheData));note('保留了冲突前的草稿，当前以磁盘版为准')}
 await loadResources(doc)
 isHome=doc.sourceType==='dwg';setupScene(doc,isHome?await requestJSON(route+'baseline'):{items:[],zones:[]})
 $('projectName').textContent=doc.title;document.title=doc.title+' · 三维工作台'
 $('persist').textContent='按项目独立保存 · 项目管理可查看本机目录。「历史版本」可恢复本项目的旧修改。Alt 暂停吸附。'
 initControls()
 if(!isHome){
  for(const el of [$('cad'),$('visit'),document.querySelector('.help a')])el.hidden=true
  views.innerHTML=Array.from(views.options).slice(0,3).map(e=>e.outerHTML).join('')
 }
 recalc();refreshRooms();updateList();heightPanel();if(!isHome)fit();pose(0);layers();inspector();draw()
 $('busy').hidden=true;stat('已连接本机存档')
 if(dirty)flush()
 if(location.hash==='#inspect'){history.replaceState(null,'',location.pathname+location.search);listAssets()}
 if(!all().length)note('新项目已创建 · 在家具库中选择墙体或家具开始')
 function gotoRoom(){let r=location.hash.match(/^#room=(\d+)$/);if(isHome&&r&&+r[1]>0&&+r[1]<=13)pose(+r[1]+7)}
 addEventListener('hashchange',gotoRoom);gotoRoom()
}

