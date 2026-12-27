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
let camera,orb,width,height,normalSize=19200,topdown=false,mode=0,cut=false,focus='',hidden=new Set(),labels=false,moving=false,measuring=false,mark=null,pointer=null,didMove=false,tools={},objects=new Map(),helper
let pending=0
const note=t=>{$('notice').style.display='block';$('notice').textContent=t;clearTimeout(pending);pending=setTimeout(()=>$('notice').style.display='none',4200)}
const flag=(id,v)=>$(id).classList.toggle('on',v)
const clean=(n,d=3)=>+n.toFixed(d)
const textsafe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const stateKey='nc-runfu-143-edits-v1',onDisk=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&['48763','48767'].includes(location.port)&&location.pathname==='/'
let doc={project:'runfu143',version:1,patch:{},settings:{ceiling:2700,door:2100,sill:950,cab:2400}},rev='0',dirty=false,busy=false,conflict=false,stack=[],future=[],memoryOnly=false
const fields={x:'中心 X · 向右',y:'中心 Y · 向下',w:'X 向尺寸',d:'Y 向尺寸',z:'底标高',h:'高度',a:'顺时针 °'}
function valid(s){
 if(!s||Array.isArray(s.patch)||Array.isArray(s.settings)||s.project!=='runfu143'||s.version!==1||!s.patch||!s.settings)throw Error('非本户型的修改存档')
 for(let [id,p] of Object.entries(s.patch)){
  if(!/^[a-zA-Z0-9-]+$/.test(id)||id==='constructor'||!p||typeof p!=='object')throw Error('存档编号有误')
  for(let [k,n] of Object.entries(p)){
   if(k==='off'&&typeof n==='boolean')continue
   if(!Object.hasOwn(fields,k)||!Number.isFinite(n)||Math.abs(n)>50000||(['w','d','h'].includes(k)&&n<=0))throw Error('存档参数有误')
  }
 }
 for(let k of ['ceiling','door','sill','cab'])if(!Number.isFinite(s.settings[k])||s.settings[k]>10000||s.settings[k]<0)throw Error('高度参数异常')
 return migrated(s)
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
function change(id,p,reset=false){
 let members=linked[id]||[],prev={...base.get(id),...doc.patch[id]},next=reset?base.get(id):{...prev,...p}
 let angle=(next.a-prev.a)*rad,c=Math.cos(angle),s=Math.sin(angle)
 commit(()=>{
 for(let h of members){
 let sub={...base.get(h),...doc.patch[h]},x=sub.x-prev.x,y=sub.y-prev.y,delta=next.z-prev.z+next.h-prev.h
 if(angle||next.x!==prev.x||next.y!==prev.y||delta)patch(h,{x:clean(next.x+x*c-y*s,4),y:clean(next.y+x*s+y*c,4),a:clean(sub.a+next.a-prev.a,4),z:clean(sub.z+delta,4)})
 }
 if(reset){delete doc.patch[id];delete doc.design[id];delete doc.remarks[id]}else patch(id,p)
 },[id,...members])
}
let current,onlyCab=false,hideLeaf='',memoTimer
const get=id=>current.byId.get(id)
const all=()=>current.items
function snapshot(){return JSON.stringify(doc)}
function commit(fn,ids=null){
 let before=snapshot();fn()
 if(before===snapshot())return
 stack.push(before);if(stack.length>120)stack.shift();future=[];changed(ids)
}
function changed(ids){
 dirty=true;flush();recalc();showTour(mode)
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
 let o=get(id),g=build(o,{hideLeaf:o.id===hideLeaf,cut:cut?1120:0,style:doc.style,ceiling:doc.settings.ceiling})
 g.visible=!hidden.has(o.cat)&&!o.off;g.traverse(c=>{if(c.isMesh)c.userData.id=id})
 objects.set(id,g);world.add(g)
}
function rebuild(){for(let id of base.keys())remake(id)}
function highlight(){
 if(helper){removeObj(helper);helper=null}
 for(let [id,g] of objects)g.traverse(t=>{
 if(!t.isMesh)return
 if(id===focus&& !t.material.userData.tmp){
   if(doc.style==='white'){let m=t.material.clone();m.userData.tmp=true;m.color.lerp(new T.Color(0x329285),.32);t.material=m}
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
 [[12150,25700,16700],[7550,1220,6000],20200],
 [[7480,24500,5830],[7480,0,5830],16300],
 [[1000,19800,-5000],[7500,1100,6200],20100],
 [[7995,1670,10165],[5530,1040,6850],0],
 [[7770,1610,6580],[6070,1050,2620],0],
 [[10890,1570,8810],[13830,980,7050],0],
 [[9100,1580,7330],[10130,1100,10560],0],
 [[10750,14000,6600],[11750,1180,3150],8150]]
function pose(n,keep=false){
 mode=n;views.selectedIndex=n;let [eye,target,span]=cams[n];normalSize=span;topdown=n===1
 if(!keep&&cut){cut=false;rebuild();highlight()}
 let old=hideLeaf
 hideLeaf=n===11?'8F6':n===20?'8F5':''
 for(let id of new Set([old,hideLeaf]))if(id)remake(id)
 if(old||hideLeaf)highlight()
 showTour(n)
 if(!topdown){cad.visible=false;flag('cad',false);disableTools()}
 if(!span){labels=false;flag('labels',false)}
 orb?.dispose();camera=span?new T.OrthographicCamera(-1,1,1,-1,5,80000):new T.PerspectiveCamera(n>=8?73:55,1,18,66000)
 camera.position.set(...eye);if(topdown)camera.up.set(0,0,-1)
 orb=new OrbitControls(camera,cv);orb.target.set(...target);orb.enableRotate=!topdown;orb.maxPolarAngle=Math.PI*.57;orb.minZoom=.25;orb.maxZoom=20;orb.zoomToCursor=true;orb.screenSpacePanning=true
 if(topdown){orb.mouseButtons.LEFT=T.MOUSE.PAN;orb.touches.ONE=T.TOUCH.PAN}
 orb.update();orb.addEventListener('change',draw)
 markMode()
 resize()
}
views.onchange=()=>pose(views.selectedIndex);events('home',()=>pose(0))
events('cut',()=>{cut=!cut;flag('cut',cut);rebuild();highlight();draw();markMode()})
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
 let id=hits.find(h=>h.object.userData.id!=='slab'&&(!onlyCab||isCabinet(get(h.object.userData.id))))?.object.userData.id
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
 if(q.newPos){change(q.id,q.newPos);const final=get(q.id);objects.get(q.id).position.set(final.x,final.z,final.y);helper?.update();draw();if(Math.abs(final.x-q.newPos.x)>.01||Math.abs(final.y-q.newPos.y)>.01)note('当前有位置约束，请先修改对应备注')}
 else if(!didMove&&e.type==='pointerup'){
 if(measuring)distance(q.p);else selectItem(q.id||'')
 }
}
cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',release)

const option=(k,n)=>'<option value="'+textsafe(k)+'">'+textsafe(n)+'</option>'
room.innerHTML=option('','所有空间')+[...new Set(db.items.map(o=>o.room))].map(n=>option(n,n)).join('')
function updateList(){
 const q=$('search').value.toLowerCase()
 const found=all().filter(o=>(!onlyCab||isCabinet(o))&&(!room.value||o.room===room.value)&&(o.id+' '+o.room+o.src+o.name+base.get(o.id).name+o.remark).toLowerCase().includes(q))
 sel.innerHTML=option('','选择对象 · '+found.length+' 项')+found.map(o=>option(o.id,(o.off?'× ':'')+(hasEdit(o.id)?'● ':'')+o.name+'　'+o.id)).join('')
 sel.value=focus;$('count').textContent=all().filter(o=>hasEdit(o.id)).length+' 项已修改'
 $('undo').disabled=!stack.length;$('redo').disabled=!future.length
}
function selectItem(id){
 if(focus&&get(focus).remark!==(doc.remarks[focus]||'')){recalc();showTour(mode)}
 if(id&&hideLeaf===id){hideLeaf='';remake(id);showTour(mode);markMode()}
 if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0
 focus=id
 if(id&&!isCabinet(get(id))&&onlyCab){onlyCab=false;flag('cabs',false)}
 if(id&&(!sel.querySelector('option[value="'+id+'"]'))){room.value='';$('search').value=''}
 if(id&&hidden.has(get(id).cat)){hidden.delete(get(id).cat);layers()}
 updateList();inspector();draw()
 if(id){const panel=document.querySelector('aside');if(innerWidth>730){const edge=$('redoNote').getBoundingClientRect().bottom-innerHeight;panel.scrollTop=Math.max(0,edge+64)}else form.scrollIntoView({block:'end',behavior:'instant'}),window.scrollBy(0,form.getBoundingClientRect().top-view.getBoundingClientRect().bottom)}
}
sel.onchange=()=>selectItem(sel.value)
room.onchange=()=>{$('search').value='';selectItem('')}
$('search').oninput=()=>selectItem('')
function input(k,label,n){return '<label>'+label+'<input type="number" id="'+k+'" autocomplete="off" step="any" value="'+n+'"></label>'}
function inspector(){
 highlight()
 let group=room.value
 if(!focus){
 const arr=all().filter(o=>o.room===group&&o.id!=='slab'&&(!onlyCab||isCabinet(o)))
 form.innerHTML='<div class="tag">P-02　/　平面布置</div><h2>'+(group||'全屋概览')+'</h2>'+
 (group?'<p class="muted">筛选出 '+arr.length+' 个对象。按同一偏移量移动本组，隔墙与洞口可在「建筑」内单独选取。</p><div class="grid">'+input('dx','平移 ΔX',0)+input('dy','平移 ΔY',0)+'</div><button id="shift" class="gutter">移动本组</button>':'<div class="metrics"><div><small>外包宽 / mm</small><b>14,960</b></div><div><small>外包深 / mm</small><b>11,660</b></div></div>')+
 '<div class="muted">点选模型可写更改备注、改尺寸与位置。选「全景对照」切换区域，用「只选柜体」筛选列表。「移动」支持俯视拖动。</div><div class="hint">DWG 为平面依据。空间名显示原图分区，编辑后不自动重算面积。</div>'
 form.insertAdjacentHTML('beforeend',changesPanel());bindPicking()
 if(group)events('shift',()=>{
 let dx=Number($('dx').value),dy=Number($('dy').value)
 if(![dx,dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=20000))return note('偏移超出范围')
 commit(()=>arr.forEach(o=>{let raw={...base.get(o.id),...doc.patch[o.id]};patch(o.id,{x:clean(raw.x+dx,4),y:clean(raw.y+dy,4)})}))
 })
 return
 }
 let o=get(focus)
 let info={...fields};if(o.type==='window')info.z='窗台高 · 待核'
 form.innerHTML='<div class="tag">'+o.room+'　/　'+o.cat+'</div><h2>'+textsafe(o.name)+'<span>'+o.id+'</span></h2>'+editBlock(o)+'<h3 class="gutter">位置与尺寸<span>毫米</span></h3><div class="grid">'+Object.entries(info).map(([k,v])=>input('prop'+k,v,o[k])).join('')+'</div><div class="muted gutter">来源　P-02　'+o.src+'<br>以平面包围框中心定位，单位 mm。'+(linked[o.id]?'<br>平移、转向与顶标高变化将联动 '+linked[o.id].map(id=>get(id).name).join('、')+'。':'')+(o.note?'<br>'+o.note:'')+'</div><div class="row"><button id="off">'+(o.off?'重新启用':'停用对象')+'</button><button id="reset">复原此项</button></div><div id="warn" class="muted gutter"></div>'
 form.insertAdjacentHTML('beforeend','<h3>相邻对象<span>包围框间距</span></h3>'+nearby(o));bindRelation(o);bindPicking()
 for(let k in fields)$('prop'+k).onchange=e=>{
 const v=Number(e.target.value),id=o.id
 if((['w','d','h'].includes(k)&&v<Math.min(base.get(id)[k]*.2,60))||!e.target.value||!isFinite(v)||Math.abs(v)>50000||(['w','d','h'].includes(k)&&v<=0)||(['window','door','slide'].includes(o.type)&&(k==='z'?v: o.z)+(k==='h'?v:o.h)>doc.settings.ceiling)){
 note('数值超出范围，请核对尺寸或洞口标高');e.target.value=o[k];return
 }
 change(id,{[k]:v});if(get(id)[k]!==v)note('备注约束生效，请编辑备注后调整')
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
const hLabels={ceiling:'层高 / 墙顶',door:'平开门高',sill:'常规窗台',cab:'通高柜高'}
function heightPanel(){$('heights').innerHTML=Object.entries(hLabels).map(([k,n])=>input(k,n,doc.settings[k])).join('')}
events('apply',()=>{
 const next=Object.fromEntries(Object.keys(hLabels).map(k=>[k,Number($(k).value)])),orig=doc.settings
 if(!Object.values(next).every(x=>x>0&&x<=8500)||next.door>next.ceiling||next.sill>=2300||next.cab>next.ceiling||next.ceiling<2300)return note('检查净高、窗台及门柜的相对高度')
 if(all().some(o=>!o.off&&['window','slide','gap'].includes(o.type)&&o.z+o.h>next.ceiling))return note('有窗顶或洞口高于墙顶，请先调整')
 commit(()=>{
 for(let o of all()){
 if(next.ceiling!==orig.ceiling&&o.type==='wall'&&base.get(o.id).h===2700)patch(o.id,{h:next.ceiling})
 if(next.door!==orig.door&&o.type==='door')patch(o.id,{h:next.door})
 if(next.cab!==orig.cab&&o.cat==='柜体'&&base.get(o.id).h===2400)patch(o.id,{h:next.cab})
 if(next.sill!==orig.sill&&o.type==='window'&&[900,950].includes(base.get(o.id).z))patch(o.id,{z:next.sill,h:2300-next.sill})
 }
 doc.settings=next
 })
})
addEventListener('keydown',e=>{
 if(/input|select|textarea/i.test(e.target.tagName))return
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
 commit(()=>{for(let [id,v] of Object.entries(s.patch)){doc.patch[id]={...doc.patch[id],...v}}for(let [id,v] of Object.entries(s.design))doc.design[id]={...doc.design[id],...v}
 Object.assign(doc.remarks,s.remarks);doc.style=s.style;doc.settings={...doc.settings,...s.settings}})
 }
 }catch(err){note('无法读取文件 · '+err.message)}
 e.target.value=''
}
events('relations',dumpRelations)
events('colour',()=>{recalc();download('当前配色.glb',new Blob([glb(all(),{...doc.settings,style:doc.style})],{type:'model/gltf-binary'}));note('已导出配色，网页木纹仅供预览')})
events('glb',()=>{recalc();note('正在构建完整高度的模型…');setTimeout(()=>{download('当前方案.glb',new Blob([glb(all(),doc.settings)],{type:'model/gltf-binary'}));note('已生成当前方案')},60)})
events('png',()=>{recalc();let old=focus;focus='';highlight();draw();cv.toBlob(b=>download('视图.png',b));focus=old;highlight();draw()})
events('snap',()=>{
 const s=document.documentElement.cloneNode(true)
 s.querySelector('#seed').textContent=JSON.stringify({doc,key:'-'+Date.now()}).replace(/</g,'\\u003c')
 for(let key of ['selected','room','search','form','tourInfo','preview','layers','heights'])s.querySelector('#'+key).replaceChildren()
 s.querySelector('#menu').hidden=true;s.querySelector('#notice').style.display='none'
 for(let i of ['cad','labels','drag','measure','cabs','cut'])s.querySelector('#'+i).classList.remove('on')
 download('已固化方案.html',new Blob(['<!doctype html>'+s.outerHTML],{type:'text/html;charset=utf-8'}))
})
async function init(){
 doc=valid(seed.doc||doc);initControls()
 let cacheData=null
 try{cacheData=JSON.parse(localStorage.getItem(cacheKey));if(cacheData)valid(cacheData.doc)}catch{cacheData=null}
 if(onDisk){
 $('persist').textContent='修改写入 %LOCALAPPDATA%\\Runfu143\\edits-v1，自动保留历史。跨电脑可使用 JSON 或可编辑副本。'
 try{
 const r=await fetch('/state',{cache:'no-store'});if(!r.ok||!r.headers.has('X-Revision'))throw Error()
 rev=r.headers.get('X-Revision')
 let saved=await r.json(),legacy=!!(saved.project&&!saved.heightEdition)
 if(saved.project)doc=valid(saved)
 if(cacheData?.dirty&&cacheData.rev===rev){doc=cacheData.doc;dirty=true;flush()}
 else if(cacheData?.dirty&&JSON.stringify(cacheData.doc)!==snapshot()){
 localStorage.setItem(cacheKey+'-conflict-'+Date.now(),JSON.stringify(cacheData.doc))
 note('检测到不同版本。已保留本机版，并暂存旧草稿。')
 stat('本机版本 · 有旧草稿',true)
 }else if(legacy){dirty=true;flush()}else stat('已连接本机存档')
 }catch{stat('无法读盘 · 请备份',true);conflict=true;if(cacheData)doc=cacheData.doc}
 }else{
 if(cacheData)doc=cacheData.doc
 else if(seed.doc)doc=valid(seed.doc)
 stat('浏览器存档',true)
 $('persist').textContent='直开 HTML 时仅存于当前浏览器。长期使用请双击「启动编辑.cmd」，已有修改可通过 JSON 导入，也可保存自带修改的 HTML 副本。'
 }
 recalc();updateList();heightPanel();pose(0);layers();inspector();draw()
 function fromLink(){
 let m=location.hash.match(/^#room=(\d{1,2})$/)
 if(m&&+m[1]>=1&&+m[1]<=tour.length)pose(7+Number(m[1]))
 }
 addEventListener('hashchange',fromLink);fromLink()
}
function markMode(){
 $('mode').textContent=(cut?'剖切 1120 · 层高 ':'全高 ')+doc.settings.ceiling+' mm'+(topdown?' · 平面':'')+'　/　'+styles[doc.style]+(hideLeaf?' · 门扇暂隐':'')
 $('cut').textContent=cut?'恢复全高':'剖切 1120'
 flag('cut',cut)
 for(const e of $('swatches').children) {e.classList.toggle('active',e.dataset.style===doc.style);e.setAttribute('aria-pressed',String(e.dataset.style===doc.style))}
}
function recalc(){
 const prev=current
 current=solveScene(doc)
 for(const o of current.items)if(!prev||prev.style!==doc.style||prev.ceiling!==doc.settings.ceiling||JSON.stringify(o)!==JSON.stringify(prev.byId.get(o.id)))remake(o.id)
 current.style=doc.style;current.ceiling=doc.settings.ceiling
 markMode()
}
const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]
function migrated(s){
 if(!s.heightEdition){
 if(s.settings.ceiling===2750){
 s.settings.ceiling=2700
 for(let [id,p] of Object.entries(s.patch))if(p.h===2750&&base.get(id)?.type==='wall'&&base.get(id).h===2700)delete p.h
 }
 s.heightEdition=2
 }
 s.remarks??={};s.design??={};s.style??='white'
 if(typeof s.style!=='string'||!Object.hasOwn(styles,s.style)||typeof s.remarks!=='object'||typeof s.design!=='object'||Array.isArray(s.design)||Array.isArray(s.remarks))throw Error('方案参数异常')
 const goodId=id=>/^[\w-]+$/.test(id)&&!Object.hasOwn(Object.prototype,id)
 for(let [id,v] of Object.entries(s.remarks))if(!goodId(id)||typeof v!=='string'||v.length>1200)throw Error('备注格式有误')
 for(let [id,q] of Object.entries(s.design)){
 if(!goodId(id)||!q||typeof q!=='object'||Array.isArray(q))throw Error('柜体格式有误')
 for(let [k,v] of Object.entries(q))if(!(k==='bays'&&Number.isInteger(v)&&v>=0&&v<=12||k==='finish'&&typeof v==='string'&&Object.hasOwn(finishNames,v)||k==='face'&&typeof v==='string'&&Object.hasOwn(faces,v)||k==='side'&&['E','W','N','S'].includes(v)))throw Error('饰面参数有误')
 }
 return s
}
function selectBox(id,txt,map,v){
 return '<label>'+txt+'<select class="wide" id="'+id+'">'+Object.entries(map).map(([x,label])=>'<option value="'+x+'" '+(x===String(v)?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
}
function closet(o){
 const allow=['cab','counter','island','shelf','vanity'].includes(o.type)
 const h=selectBox('finish','单件饰面',finishNames,o.finish||'auto')
 return '<div class="grid details">'+h+(allow?selectBox('face','柜门形式',faces,o.face||'auto')+selectBox('bays','横向分格',Object.fromEntries(Array.from({length:13},(_,i)=>[i,i?i+' 格':'自动'])),o.bays||0)+(o.type==='island'?'':selectBox('side','柜门朝向 · 俯视',{N:'图上',E:'图右',S:'图下',W:'图左'},o.side||'S')):'')+'</div>'
}
function nearby(o){
 return '<div class="links">'+neighbors(o,all()).map(n=>'<button data-pick="'+n.id+'">'+textsafe(n.name)+' <small>#'+n.id+'</small><span>'+n.where+' · '+n.mm+' mm</span></button>').join('')+'</div>'
}
function relationText(o){
 return (o.warning?'<div class="hint">'+textsafe(o.warning)+'</div>':'')+(o.relation?'<div class="done">'+textsafe(o.relation)+'</div>':'')+(o.review?'<div class="hint">待核　'+textsafe(o.review)+'</div>':'')+(o.off&&o.remark?'<div class="hint">已停用，重新启用后应用备注。</div>':'')
}
function editBlock(o){
 return '<label for="remark" class="topic">更改备注</label><textarea id="remark" maxlength="1200" rows="2" placeholder="这是鞋柜，靠右墙，到顶">'+textsafe(o.remark)+'</textarea><div class="row"><button class="primary" id="redoNote">按备注重新渲染</button><button id="nearCam">近看</button></div><div id="result">'+relationText(o)+'</div><details class="guide"><summary>可识别的写法与限制</summary><p>用逗号分开，例如「这是书柜，开放格，靠左墙」「这是床头灯，放在 #38D 上」「这是边柜，在 #3B0 左侧，留 100」。左右按俯视图，尺寸用毫米。可用落地、到顶、柜高 2200、底标高 150、胡桃木、百叶门、四扇门。</p><p>采用本机规则。已识别的备注优先于对应手动值，清除备注可解除约束。难以识别的部分只记录。门窗、墙体及楼板请用数字调整。邻近间距按包围框估算。</p></details>'+closet(o)
}
function bindRelation(o){
 const id=o.id,t=$('remark')
 let started=false
 t.oninput=()=>{
 if(!started){stack.push(snapshot());if(stack.length>120)stack.shift();future=[];started=true}
 if(t.value)doc.remarks[id]=t.value;else delete doc.remarks[id]
 dirty=true;flush();updateList()
 $('result').textContent='已记录原文，重新渲染或刷新时会应用。'
 clearTimeout(memoTimer)
 memoTimer=setTimeout(()=>{
 if(!t.isConnected||focus!==id||t.value!==(doc.remarks[id]||''))return
 const resolved=solveScene(doc).byId.get(id)
 if(resolved.remark)$('result').innerHTML='<small>解析预览 · 点上方按钮应用</small>'+relationText(resolved)
 },450)
 }
 $('redoNote').onclick=()=>{recalc();showTour(mode);updateList();inspector();draw();note(get(id).review?'已更新 · 有待核内容':'已重新渲染并更新相邻关系')}
 for(let key of ['finish','face','bays','side']){
 let field=$(key);if(!field)continue
 field.onchange=()=>{const val=key==='bays'?+field.value:field.value
 commit(()=>{
 let q=doc.design[id]??={}
 if(!val||val==='auto'||key==='side'&&val===base.get(id).side)delete q[key];else q[key]=val
 if(!Object.keys(q).length)delete doc.design[id]
 if(key==='finish'&&val!=='auto'&&doc.style==='white'){doc.style='walnut';note('已开启材质预览，可随时切回白模')}
 })
 if(val&&val!=='auto'&&get(id)[key]!==val)note('备注中已有对应要求，请先修改或清除该部分备注')
 }
 }
 $('nearCam').onclick=()=>{
 let obj=get(id),a=({N:Math.PI,E:Math.PI/2,W:-Math.PI/2,S:0}[obj.side]||0)-obj.a*rad
 let eye=Math.max(1300,Math.max(obj.w,obj.d,obj.h)*1.48)
 const target=[obj.x,obj.z+obj.h*.49,obj.y]
 pose(0);let p=new T.Vector3(...target)
 camera.position.copy(p).add(new T.Vector3(Math.sin(a+.33)*eye,eye*.55,Math.cos(a+.33)*eye))
 orb.target.copy(p);normalSize=eye*1.4;orb.update();resize();note('遮挡时可关闭墙柱图层或转动视角')
 }
}
function bindPicking(){for(const e of form.querySelectorAll('[data-pick]'))e.onclick=()=>selectItem(e.dataset.pick)}
function changesPanel(){
 const a=all().filter(o=>o.remark||o.warning)
 return a.length?'<h3 class="gutter">备注与提醒</h3><div class="links">'+a.map(o=>'<button data-pick="'+o.id+'">'+textsafe(o.name)+'　#'+o.id+(o.review?' · 待核':'')+'<small>'+textsafe(o.remark||o.warning)+'</small></button>').join('')+'</div>':''
}
function initControls(){
 $('swatches').innerHTML=Object.entries(styles).map(([id,label])=>'<button data-style="'+id+'"><i></i>'+label+'</button>').join('')
 for(let e of $('swatches').children)e.onclick=()=>commit(()=>doc.style=e.dataset.style)
 $('visit').innerHTML=option('','全景对照 · 13 处')+tour.map(([title],i)=>option(i+1,String(i+1).padStart(2,'0')+'　'+title)).join('')
 for(let i=0;i<tour.length;i++)cams.push([tour[i][4],tour[i][5],0])
 views.innerHTML=Array.from(views.options).slice(0,8).map(e=>e.outerHTML).join('')+tour.map(([title],i)=>option(i+8,'对照 · '+title)).join('')
 $('visit').onchange=()=>pose($('visit').value?7+Number($('visit').value):0)
 flag('cabs',false);$('cabs').onclick=()=>{onlyCab=!onlyCab;flag('cabs',onlyCab);room.value='';$('search').value='';selectItem('');if(onlyCab)sel.focus()}
}
function showTour(n){
 const item=tour[n-8],e=$('tourInfo')
 $('visit').value=item?String(n-7):''
 e.hidden=!item
 if(item){
 e.innerHTML='<p>'+item[2]+'</p>'+item[3].split(' ').map(id=>'<button data-target="'+id+'">'+textsafe(get(id).name)+'</button>').join('')
 for(const b of e.querySelectorAll('button'))b.onclick=()=>selectItem(b.dataset.target)
 const leaf=n===11?'8F6':n===20?'8F5':''
 if(leaf){
 const btn=document.createElement('button')
 btn.textContent=hideLeaf?'显示门扇':'隐藏门扇'
 btn.title='仅当前视角，模型导出包含门扇'
 btn.onclick=()=>{hideLeaf=hideLeaf?'':leaf;remake(leaf);highlight();showTour(n);markMode();draw()}
 e.append(btn)
 }
 }
}
function dumpRelations(){
 recalc();inspector();draw()
 download('备注与邻接.json',new Blob([JSON.stringify({units:'mm',doc,objects:all().filter(o=>o.remark||o.warning||hasEdit(o.id)).map(o=>({id:o.id,原名:base.get(o.id).name,名称:o.name,备注:o.remark,应用:o.relation,待核:o.review,提醒:o.warning,相邻:neighbors(o,all()),当前参数:[o.x,o.y,o.z,o.w,o.d,o.h,o.a]}))},null,2)],{type:'application/json'}))
}

init()
