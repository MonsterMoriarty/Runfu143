const $=id=>document.getElementById(id),events=(id,fn)=>$(id).onclick=fn
const cv=$('cv'),view=$('view'),sel=$('selected'),room=$('room'),views=$('views'),form=$('form')
let renderer
try{renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch(e){$('notice').textContent='请用已开启硬件加速的 Chrome 或 Edge 打开本页';$('notice').style.display='block';throw e}
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),world=new T.Group();scene.add(world)
scene.add(new T.HemisphereLight(0xfffefa,0xc9d4d8,1.79))
const sun=new T.DirectionalLight(0xfff7ea,1.94)
sun.position.set(-1200,17100,11300);sun.target.position.set(7480,0,5830);scene.add(sun,sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-10200,right:10200,top:10000,bottom:-10000,near:1200,far:34000});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=5
const side=new T.DirectionalLight(0xe4efff,.6);side.position.set(3,4,-5);scene.add(side)
let camera,orb,width,height,normalSize=19200,topdown=false,mode=0,cut=true,focus='',hidden=new Set(),labels=false,moving=false,measuring=false,mark=null,pointer=null,didMove=false,tools={},objects=new Map(),helper
let pending=0
const note=t=>{$('notice').style.display='block';$('notice').textContent=t;clearTimeout(pending);pending=setTimeout(()=>$('notice').style.display='none',4200)}
const flag=(id,v)=>$(id).classList.toggle('on',v)
const clean=(n,d=3)=>+n.toFixed(d)
const textsafe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const stateKey='nc-runfu-143-edits-v1',onDisk=location.protocol==='http:'&&location.hostname==='127.0.0.1'
let doc={project:'runfu143',version:1,patch:{},settings:{ceiling:2750,door:2100,sill:950,cab:2400}},rev='0',dirty=false,busy=false,conflict=false,stack=[],future=[],memoryOnly=false
const fields={x:'中心 X · 向右',y:'中心 Y · 向下',w:'X 向尺寸',d:'Y 向尺寸',z:'底标高',h:'高度',a:'顺时针 °'}
function valid(s){
 if(!s||s.project!=='runfu143'||s.version!==1||!s.patch||!s.settings)throw Error('非本户型的 v1 存档')
 for(let [id,p] of Object.entries(s.patch)){
  if(!/^[a-zA-Z0-9-]+$/.test(id)||id==='constructor'||!p||typeof p!=='object')throw Error('存档编号有误')
  for(let [k,n] of Object.entries(p)){
   if(k==='off'&&typeof n==='boolean')continue
   if(!Object.hasOwn(fields,k)||!Number.isFinite(n)||Math.abs(n)>50000||(['w','d','h'].includes(k)&&n<=0))throw Error('存档参数有误')
  }
 }
 for(let k of ['ceiling','door','sill','cab'])if(!Number.isFinite(s.settings[k])||s.settings[k]>10000||s.settings[k]<0)throw Error('高度参数异常')
 return s
}
function stat(msg,warn=false){$('save').textContent=msg;$('save').classList.toggle('warn',warn)}
function cache(){
 try{localStorage.setItem(cacheKey,JSON.stringify({rev,dirty,doc}))}catch{memoryOnly=true}
}
const seed=JSON.parse($('seed').textContent),cacheKey=stateKey+(seed.key||'')
async function flush(){
 cache()
 if(!onDisk){stat(memoryOnly?'请导出备份':'已存本浏览器',memoryOnly);return}
 if(busy||conflict)return
 busy=true
 try{
 while(dirty){
  const snapshot=JSON.stringify(doc);stat('正在存盘')
  const r=await fetch('/state',{method:'POST',headers:{'Content-Type':'application/json','X-Project':'runfu143','X-Revision':rev},body:snapshot,keepalive:snapshot.length<50000})
  if(r.status===409){conflict=true;throw Error('另一窗口已修改，已阻止覆盖。请先备份再刷新合并。')}
  if(!r.ok)throw Error('保存失败')
  rev=r.headers.get('X-Revision');dirty=JSON.stringify(doc)!==snapshot;cache()
 }
 stat('已写入本机')
 }catch(e){stat(conflict?'版本冲突 · 请备份':'未写盘 · 请备份',true);note(conflict?e.message:'请检查启动窗口是否仍开着，修改会在重连时重试')}
 finally{busy=false}
}
setInterval(()=>{if(onDisk&&dirty&&!busy&&!conflict)flush()},6000)
addEventListener('beforeunload',e=>{if(dirty&&(onDisk||memoryOnly)){e.preventDefault();e.returnValue=''}})
const linked={'44E':['48C'],'42B':['48A'],'4B0':['4B0-basin'],'3C4':['497','496','430','438'],'38D':['3FA'],'540':['45C'],'457':['494'],'43E':['454'],'382':['504'],'383':['490','491']}
function change(id,p,reset=false){
 let members=linked[id]||[],prev=get(id),next=reset?base.get(id):{...prev,...p}
 let angle=(next.a-prev.a)*rad,c=Math.cos(angle),s=Math.sin(angle)
 commit(()=>{
 for(let h of members){
 let sub=get(h),x=sub.x-prev.x,y=sub.y-prev.y,delta=next.z-prev.z+next.h-prev.h
 if(angle||next.x!==prev.x||next.y!==prev.y||delta)patch(h,{x:clean(next.x+x*c-y*s,4),y:clean(next.y+x*s+y*c,4),a:clean(sub.a+next.a-prev.a,4),z:clean(sub.z+delta,4)})
 }
 if(reset)delete doc.patch[id];else patch(id,p)
 },[id,...members])
}
const get=id=>({...base.get(id),...doc.patch[id]})
const all=()=>db.items.map(o=>get(o.id))
function snapshot(){return JSON.stringify(doc)}
function commit(fn,ids=null){
 let before=snapshot();fn()
 if(before===snapshot())return
 stack.push(before);if(stack.length>120)stack.shift();future=[];changed(ids)
}
function changed(ids){
 dirty=true;flush();if(ids)ids.forEach(remake);else rebuild()
 updateList();inspector();heightPanel();draw()
}
function patch(id,p){
 const q={...doc.patch[id],...p}
 for(let k of Object.keys(q))if(q[k]===(base.get(id)[k]??false))delete q[k]
 if(Object.keys(q).length)doc.patch[id]=q;else delete doc.patch[id]
}
function undo(back){
 let a=back?stack:future,b=back?future:stack
 if(!a.length)return
 b.push(snapshot());doc=JSON.parse(a.pop());changed()
}
events('undo',()=>undo(true));events('redo',()=>undo(false))
function removeObj(g){g.removeFromParent();g.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material?.userData.tmp)c.material.dispose()})}
function remake(id){
 let old=objects.get(id);if(old)removeObj(old)
 let o=get(id),g=build(o,{cut:cut?1120:0,ceiling:doc.settings.ceiling})
 g.visible=!hidden.has(o.cat)&&!o.off;g.traverse(c=>{if(c.isMesh)c.userData.id=id})
 objects.set(id,g);world.add(g)
}
function rebuild(){for(let id of base.keys())remake(id)}
function highlight(){
 if(helper){removeObj(helper);helper=null}
 for(let [id,g] of objects)g.traverse(t=>{
 if(!t.isMesh)return
 if(id===focus&& !t.material.userData.tmp){
   let m=t.material.clone();m.userData.tmp=true;m.color.lerp(new T.Color(0x329285),.53);t.material=m
 }else if(id!==focus&&t.material.userData.tmp){let m=t.material;t.material=palette[m.name];m.dispose()}
 })
 const g=objects.get(focus)
 if(g?.visible&&g.children[0].children.length){
 helper=new T.BoxHelper(g,0x096257);helper.material.transparent=true;helper.material.opacity=.88;helper.material.userData.tmp=true;scene.add(helper)
 }}
const planPoints=[]
for(const l of lines)for(let j=1;j<l.length;j++)planPoints.push(l[j-1][0],0,l[j-1][1],l[j][0],0,l[j][1])
const planGeo=new T.BufferGeometry();planGeo.setAttribute('position',new T.Float32BufferAttribute(planPoints,3))
const cad=new T.LineSegments(planGeo,new T.LineBasicMaterial({color:0x07685f,transparent:true,opacity:.78,depthTest:false,depthWrite:false}));cad.renderOrder=32;cad.visible=false;scene.add(cad)
const anchors=[[9890,2200],[11835,2065],[12520,4140],[12470,7650],[7560,10900],[9720,8410],[6030,5540],[2630,2550],[1590,8140],[8530,520],[13840,2310]]
function draw(){
 if(!camera)return
 renderer.render(scene,camera);let html=''
 if(labels)for(let [i,z] of db.zones.entries()){
 let [x,y]=anchors[i],p=new T.Vector3(x,cut?380:700,y).project(camera)
 if(Math.abs(p.z)<1)html+='<span class="lbl" style="left:'+((p.x+1)*50)+'%;top:'+((1-p.y)*50)+'%">'+z.room+'<em>'+z.area.toFixed(2)+'㎡</em></span>'
 }
 $('preview').innerHTML=html
}
function resize(){
 width=view.clientWidth;height=view.clientHeight;renderer.setSize(width,height,false)
 if(!camera)return
 let ratio=width/height
 if(camera.isPerspectiveCamera)camera.aspect=ratio
 else{
 let span=Math.max(normalSize,normalSize*(mode===7?.90:topdown?.925:.865)*ratio)
 camera.left=-span/2;camera.right=span/2;camera.top=span/(ratio*2);camera.bottom=-camera.top
 }
 camera.updateProjectionMatrix();draw()
}
new ResizeObserver(resize).observe(view)
const cams=[
 [[13000,22000,19000],[7550,520,6100],19400],
 [[7480,24500,5830],[7480,0,5830],16300],
 [[1000,19800,-5000],[7500,1100,6200],20100],
 [[6320,1560,10050],[6270,1230,3720],0],
 [[7770,1610,6580],[6070,1050,2620],0],
 [[10890,1570,8810],[13830,980,7050],0],
 [[9100,1580,7330],[10130,1100,10560],0],
 [[11000,10000,8600],[11750,550,3150],7900]]
function pose(n,keep=false){
 mode=n;views.selectedIndex=n;let [eye,target,span]=cams[n];normalSize=span;topdown=n===1
 if(!keep){cut=n<2||n===7;flag('cut',cut);rebuild();highlight()}
 if(!topdown){cad.visible=false;flag('cad',false);disableTools()}
 if(!span){labels=false;flag('labels',false)}
 orb?.dispose();camera=span?new T.OrthographicCamera(-1,1,1,-1,5,80000):new T.PerspectiveCamera(55,1,18,66000)
 camera.position.set(...eye);if(topdown)camera.up.set(0,0,-1)
 orb=new OrbitControls(camera,cv);orb.target.set(...target);orb.enableRotate=!topdown;orb.maxPolarAngle=Math.PI*.57;orb.minZoom=.25;orb.maxZoom=20;orb.zoomToCursor=true;orb.screenSpacePanning=true
 if(topdown){orb.mouseButtons.LEFT=T.MOUSE.PAN;orb.touches.ONE=T.TOUCH.PAN}
 orb.update();orb.addEventListener('change',draw)
 $('mode').textContent=topdown?'平面 · X 向右 / Y 向下 · mm':(cut?'低墙 1120':'全高')+' · 竖向待核'
 resize()
}
views.onchange=()=>pose(views.selectedIndex);events('home',()=>pose(0))
events('cut',()=>{cut=!cut;flag('cut',cut);rebuild();highlight();draw();$('mode').textContent=(cut?'低墙 1120':'全高')+' · 竖向待核'})
events('cad',()=>{if(!topdown)pose(1);cad.visible=!cad.visible;flag('cad',cad.visible);draw()})
events('labels',()=>{if(!camera.isOrthographicCamera)pose(1);labels=!labels;flag('labels',labels);draw()})
function disableTools(){measuring=moving=false;flag('drag',false);flag('measure',false);if(mark){removeObj(mark);mark=null}tools={};cv.style.cursor='';if(orb)orb.enabled=true}
events('drag',()=>{if(!topdown)pose(1);let on=!moving;disableTools();moving=on;flag('drag',on);cv.style.cursor=on?'move':'';if(on)note('拖动对象，松开按 5 mm 吸附。按住 Alt 细调至 1 mm')})
events('measure',()=>{if(!topdown)pose(1);let on=!measuring;disableTools();measuring=on;flag('measure',on);if(on){cv.style.cursor='crosshair';note('依次点击两个平面点，靠近墙角时自动吸附')}draw()})
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
function hit(e){
 let r=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/width*2-1,y:1-(e.clientY-r.top)/height*2},camera)
 let p=ray.ray.intersectPlane(plane,new T.Vector3())
 let hits=ray.intersectObjects([...objects.values()].filter(o=>o.visible),true)
 let id=hits.find(h=>h.object.userData.id!=='slab')?.object.userData.id
 return {p,id}
}
function distance(p){
 let dist=(camera.right-camera.left)/camera.zoom/width*9,snap=null;for(let l of lines.slice(0,269))for(let a of l){let d=Math.hypot(p.x-a[0],p.z-a[1]);if(d<dist){snap=a;dist=d}}if(snap)p.set(snap[0],0,snap[1])
 if(!tools.first){
 if(mark){removeObj(mark);mark=null}
 tools.first=p;note('起点 '+clean(p.x,1)+' / '+clean(p.z,1)+' mm，请点终点')
 }else{
 const a=tools.first;tools.first=null
 mark=new T.Line(new T.BufferGeometry().setFromPoints([a,p]),new T.LineBasicMaterial({color:0xc65d25,depthTest:false,transparent:true}));mark.material.userData.tmp=true;mark.renderOrder=35;scene.add(mark)
 $('mode').textContent='距离 '+clean(p.distanceTo(a),1)+' mm　ΔX '+clean(p.x-a.x,1)+'　ΔY '+clean(p.z-a.z,1)
 }draw()
}
cv.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 let {p,id}=hit(e);didMove=false;pointer={x:e.clientX,y:e.clientY,p,id}
 if(measuring||moving&&id){orb.enabled=false;cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation();if(moving){selectItem(id);pointer.o=get(id)}}
},true)
cv.addEventListener('pointermove',e=>{
 if(!pointer)return
 if(Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>3)didMove=true
 if(moving&&pointer.o&&didMove){
 let {p}=hit(e),q=pointer,o=q.o,s=e.altKey?1:5
 let x=o.x+Math.round((p.x-q.p.x)/s)*s,y=o.y+Math.round((p.z-q.p.z)/s)*s
 objects.get(o.id).position.set(x,o.z,y);helper?.update();q.newPos={x:clean(x,4),y:clean(y,4)};draw()
 }
})
function release(e){
 if(!pointer)return
 let q=pointer;pointer=null;orb.enabled=true
 if(q.newPos)change(q.id,q.newPos)
 else if(!didMove&&e.type==='pointerup'){
 if(measuring)distance(q.p);else selectItem(q.id||'')
 }
}
cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',release)

const option=(k,n)=>'<option value="'+textsafe(k)+'">'+textsafe(n)+'</option>'
room.innerHTML=option('','所有空间')+[...new Set(db.items.map(o=>o.room))].map(n=>option(n,n)).join('')
function updateList(){
 const q=$('search').value.toLowerCase()
 const found=all().filter(o=>(!room.value||o.room===room.value)&&(o.id+' '+o.room+o.src+o.name).toLowerCase().includes(q))
 sel.innerHTML=option('','选择对象 · '+found.length+' 项')+found.map(o=>option(o.id,(o.off?'× ':'')+(doc.patch[o.id]?'● ':'')+o.name+'　'+o.id)).join('')
 sel.value=focus;$('count').textContent=Object.keys(doc.patch).length+' 项已修改'
 $('undo').disabled=!stack.length;$('redo').disabled=!future.length
}
function selectItem(id){
 if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0
 focus=id
 if(id&&(!sel.querySelector('option[value="'+id+'"]'))){room.value='';$('search').value=''}
 if(id&&hidden.has(get(id).cat)){hidden.delete(get(id).cat);layers()}
 updateList();inspector();draw()
}
sel.onchange=()=>selectItem(sel.value)
room.onchange=()=>{$('search').value='';selectItem('')}
$('search').oninput=()=>selectItem('')
function input(k,label,n){return '<label>'+label+'<input type="number" id="'+k+'" autocomplete="off" step="any" value="'+n+'"></label>'}
function inspector(){
 highlight()
 let group=room.value
 if(!focus){
 const arr=all().filter(o=>o.room===group&&o.id!=='slab')
 form.innerHTML='<div class="tag">P-02　/　平面布置</div><h2>'+(group||'全屋概览')+'</h2>'+
 (group?'<p class="muted">筛选出 '+arr.length+' 个对象。按同一偏移量移动本组，隔墙与洞口可在「建筑」内单独选取。</p><div class="grid">'+input('dx','平移 ΔX',0)+input('dy','平移 ΔY',0)+'</div><button id="shift" class="gutter">移动本组</button>':'<div class="metrics"><div><small>外包宽 / mm</small><b>14,960</b></div><div><small>外包深 / mm</small><b>11,660</b></div></div>')+
 '<div class="muted">点选模型或使用上方列表，可调整位置、尺寸和角度。「移动」支持直接拖动。楼板与墙体可分别编辑。</div><div class="hint">DWG 为平面依据。空间名显示原图分区，编辑后不自动重算面积。</div>'
 if(group)events('shift',()=>{
 let dx=Number($('dx').value),dy=Number($('dy').value)
 if(![dx,dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=20000))return note('偏移超出范围')
 commit(()=>arr.forEach(o=>patch(o.id,{x:clean(o.x+dx,4),y:clean(o.y+dy,4)})))
 })
 return
 }
 let o=get(focus)
 let info={...fields};if(o.type==='window')info.z='窗台高 · 待核'
 form.innerHTML='<div class="tag">'+o.room+'　/　'+o.cat+'</div><h2>'+o.name+'<span>'+o.id+'</span></h2><div class="grid">'+Object.entries(info).map(([k,v])=>input('prop'+k,v,o[k])).join('')+'</div><div class="muted gutter">来源　P-02　'+o.src+'<br>以平面包围框中心定位，单位 mm。'+(linked[o.id]?'<br>平移、转向与顶标高变化将联动 '+linked[o.id].map(id=>get(id).name).join('、')+'。':'')+(o.note?'<br>'+o.note:'')+'</div><div class="row"><button id="off">'+(o.off?'重新启用':'停用对象')+'</button><button id="reset">复原此项</button></div><div id="warn" class="muted gutter"></div>'
 for(let k in fields)$('prop'+k).onchange=e=>{
 const v=Number(e.target.value),id=o.id
 if((['w','d','h'].includes(k)&&v<Math.min(base.get(id)[k]*.2,60))||!e.target.value||!isFinite(v)||Math.abs(v)>50000||(['w','d','h'].includes(k)&&v<=0)||(['window','door','slide'].includes(o.type)&&(k==='z'?v: o.z)+(k==='h'?v:o.h)>doc.settings.ceiling)){
 note('数值超出范围，请核对尺寸或洞口标高');e.target.value=o[k];return
 }
 change(id,{[k]:v})
 }
 events('off',()=>commit(()=>patch(o.id,{off:!o.off}),[o.id]))
 events('reset',()=>change(o.id,{},true))
 if(o.off)$('warn').textContent='此项已停用，不参与导出。'
 else if(doc.patch[o.id])$('warn').textContent='已偏离交付基线。请用 DWG 叠合复核相邻对象和通行空间。'
}
function layers(){
 $('layers').innerHTML=''
 for(let name of new Set(db.items.map(o=>o.cat))){
 let button=document.createElement('button');button.textContent=name;button.className=hidden.has(name)?'off':''
 button.onclick=()=>{hidden.has(name)?hidden.delete(name):hidden.add(name);layers();highlight();draw()}
 $('layers').append(button)
 }
 for(let [id,g] of objects){let o=get(id);g.visible=!hidden.has(o.cat)&&!o.off}
}
const hLabels={ceiling:'净高 / 墙顶',door:'平开门高',sill:'常规窗台',cab:'通高柜高'}
function heightPanel(){$('heights').innerHTML=Object.entries(hLabels).map(([k,n])=>input(k,n,doc.settings[k])).join('')}
events('apply',()=>{
 const next=Object.fromEntries(Object.keys(hLabels).map(k=>[k,Number($(k).value)])),orig=doc.settings
 if(!Object.values(next).every(x=>x>0&&x<=8500)||next.door>next.ceiling||next.sill>=2300||next.cab>next.ceiling||next.ceiling<2300)return note('检查净高、窗台及门柜的相对高度')
 commit(()=>{
 for(let o of all()){
 if(next.ceiling!==orig.ceiling&&o.type==='wall'&&base.get(o.id).h===2750)patch(o.id,{h:next.ceiling})
 if(next.door!==orig.door&&o.type==='door')patch(o.id,{h:next.door})
 if(next.cab!==orig.cab&&o.cat==='柜体'&&base.get(o.id).h===2400)patch(o.id,{h:next.cab})
 if(next.sill!==orig.sill&&o.type==='window'&&[900,950].includes(base.get(o.id).z))patch(o.id,{z:next.sill,h:2300-next.sill})
 }
 doc.settings=next
 })
})
addEventListener('keydown',e=>{
 if(/input|select/i.test(e.target.tagName))return
 if(e.key==='Escape'){disableTools();selectItem('');$('menu').hidden=true}
 if(e.ctrlKey&&['z','y'].includes(e.key)){e.preventDefault();undo(e.key==='z')}
 if(!focus||!e.key.startsWith('Arrow'))return
 e.preventDefault();let s=e.shiftKey?1:10,o=get(focus)
 let [k,n]={ArrowLeft:['x',-s],ArrowRight:['x',s],ArrowUp:['y',-s],ArrowDown:['y',s]}[e.key]
 change(focus,{[k]:clean(o[k]+n,4)})
})
function download(name,blob){
 let a=document.createElement('a');a.download='润府143-'+name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
events('files',()=>$('menu').hidden=!$('menu').hidden)
document.addEventListener('click',e=>{if(e.target!==$('files'))$('menu').hidden=true})
events('backup',()=>download('修改记录.json',new Blob([snapshot()],{type:'application/json'})))
events('import',()=>$('load').click())
$('load').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 try{
 const s=valid(JSON.parse(await f.text()))
 if(confirm('合并修改记录？相同对象的同一字段以导入值为准，其他修改保留。可撤销。')){
 commit(()=>{for(let [id,v] of Object.entries(s.patch)){doc.patch[id]={...doc.patch[id],...v}}doc.settings={...doc.settings,...s.settings}})
 }
 }catch(err){note('无法读取文件 · '+err.message)}
 e.target.value=''
}
events('glb',()=>{note('正在构建完整高度的模型…');setTimeout(()=>{download('当前方案.glb',new Blob([glb(all(),doc.settings)],{type:'model/gltf-binary'}));note('已生成当前方案')},60)})
events('png',()=>{let old=focus;focus='';highlight();draw();cv.toBlob(b=>download('视图.png',b));focus=old;highlight();draw()})
events('snap',()=>{
 const s=document.documentElement.cloneNode(true)
 s.querySelector('#seed').textContent=JSON.stringify({doc,key:'-'+Date.now()}).replace(/</g,'\\u003c')
 s.querySelector('#menu').hidden=true;s.querySelector('#notice').style.display='none'
 for(let i of ['cad','labels','drag','measure'])s.querySelector('#'+i).classList.remove('on')
 download('已固化方案.html',new Blob(['<!doctype html>'+s.outerHTML],{type:'text/html;charset=utf-8'}))
})
async function init(){
 let cacheData=null
 try{cacheData=JSON.parse(localStorage.getItem(cacheKey));if(cacheData)valid(cacheData.doc)}catch{cacheData=null}
 if(onDisk){
 $('persist').textContent='修改写入 %LOCALAPPDATA%\\Runfu143\\edits-v1，自动保留历史。跨电脑可使用 JSON 或可编辑副本。'
 try{
 const r=await fetch('/state',{cache:'no-store'});if(!r.ok||!r.headers.has('X-Revision'))throw Error()
 rev=r.headers.get('X-Revision')
 let saved=await r.json();if(saved.project)doc=valid(saved)
 if(cacheData?.dirty&&cacheData.rev===rev){doc=cacheData.doc;dirty=true;flush()}
 else if(cacheData?.dirty&&JSON.stringify(cacheData.doc)!==snapshot()){
 localStorage.setItem(cacheKey+'-conflict-'+Date.now(),JSON.stringify(cacheData.doc))
 note('检测到不同版本。已保留本机版，并暂存旧草稿。')
 stat('本机版本 · 有旧草稿',true)
 }else stat('已连接本机存档')
 }catch{stat('无法读盘 · 请备份',true);conflict=true;if(cacheData)doc=cacheData.doc}
 }else{
 if(cacheData)doc=cacheData.doc
 else if(seed.doc)doc=valid(seed.doc)
 stat('浏览器存档',true)
 $('persist').textContent='直开 HTML 时仅存于当前浏览器。长期使用请双击「启动编辑.cmd」，已有修改可通过 JSON 导入，也可保存自带修改的 HTML 副本。'
 }
 updateList();heightPanel();pose(0);layers();inspector();draw()
}
init()
