// One gesture owns the pointer. Neither dragging nor stretching writes a partial history entry.
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
const liftGrip=$('liftGrip')
const measureLabels=['宽度','进深','高度']
const axisKeys=['w','d','h']
function floorPoint(e){
 const r=cv.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-r.left)/width*2-1,y:1-(e.clientY-r.top)/height*2},camera)
 return ray.ray.intersectPlane(plane,new T.Vector3())
}
function hit(e){
 const p=floorPoint(e)
 const hits=ray.intersectObjects([...objects.values()].filter(o=>o.visible),true)
 const id=hits.find(h=>{
  const target=h.object.userData.id
  return target!=='slab'&&(!moving||!get(target)?.infill)&&(!onlyCab||isCabinet(get(target)))
 })?.object.userData.id
 return {p,id}
}
function liveObject(){
 const o=current&&get(focus)
 if(!o||o.off||!objects.get(o.id)?.visible||pickingFaces||measuring)return null
 if(stretch?.o.id===o.id)return {...o,...stretch.patch}
 if(pointer?.o?.id===o.id&&pointer.newPos)return {...o,...pointer.newPos}
 return o
}
function previewTransform(o,changes={}){
 const n={...o,...changes},g=objects.get(o.id)
 if(!g)return
 g.position.set(n.x,n.z,n.y);g.rotation.y=-n.a*rad
 g.scale.set(n.w/o.w,n.h/o.h,n.d/o.d)
 helper?.update()
}
function cancelGesture(){
 const o=stretch?.o||pointer?.o
 pointer=null;stretch=null
 if(o){previewTransform(o);orb.enabled=true;markMode()}
}
events('drag',()=>{
 if(!topdown)pose(1)
 const on=!moving
 disableTools();moving=on;flag('drag',on);cv.style.cursor=on?'move':''
 if(on&&!focus)note('拖动主体移动，拖动彩色手柄调整尺寸')
 draw()
})
cv.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||stretch)return
 if(editingText){e.stopImmediatePropagation();beginTextAction(e,cv);return}
 if(pickingFaces&&!e.shiftKey){e.stopImmediatePropagation();pickFace(e);return}
 const {p,id}=hit(e)
 didMove=false;pointer={x:e.clientX,y:e.clientY,p,id,pid:e.pointerId}
 if(measuring||moving&&id){
  orb.enabled=false;cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation()
  if(moving){
   if(focus!==id)selectItem(id)
   pointer.o=get(id)
  }
 }
},true)
cv.addEventListener('pointermove',e=>{
 if(!pointer||e.pointerId!==pointer.pid)return
 if(Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>3)didMove=true
 if(!moving||!pointer.o||!didMove)return
 const p=floorPoint(e),q=pointer,o=q.o,step=e.altKey?1:5
 if(!p||!q.p)return
 const x=o.x+Math.round((p.x-q.p.x)/step)*step,y=o.y+Math.round((p.z-q.p.z)/step)*step
 const target=magnet&&!e.altKey?wallSnap(o,x,y,all(),Math.max(18,Math.min(110,(camera.right-camera.left)/camera.zoom/width*10))):{x,y}
 const {guide,...rest}=target
 q.newPos=rest;previewTransform(o,rest)
 $('mode').textContent=(guide?'吸附 #'+guide+'  ·  ':'')+'X '+clean(rest.x,1)+'   Y '+clean(rest.y,1)+' mm'
 draw()
})
function release(e){
 if(!pointer||e.pointerId!==pointer.pid)return
 const q=pointer;pointer=null;orb.enabled=true
 if(e.type!=='pointerup'){
  if(q.o){previewTransform(q.o);markMode();draw()}
  return
 }
 if(q.newPos){
  previewTransform(q.o)
  change(q.id,q.newPos);markMode()
  const final=get(q.id)
  highlight();draw()
  if(final&&!final.clash&&(Math.abs(final.x-q.newPos.x)>.01||Math.abs(final.y-q.newPos.y)>.01))note('对象未到达拖动位置，请核对门窗洞口或备注约束')
 }else if(!didMove){
  if(measuring&&q.p)distance(q.p)
  else if(!q.o)selectItem(q.id||'')
  else draw()
 }
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,release)
function bindGrip(btn,index,sign){
 const key=axisKeys[index],label=measureLabels[index]
 btn.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||stretch||pointer?.o)return
  const o=get(focus)
  if(!o||o.off)return
  e.preventDefault();e.stopPropagation()
  btn.setPointerCapture(e.pointerId);orb.enabled=false
  const [vx,vy]=btn===liftGrip?[0,-.2]:btn.projection
  stretch={x:e.clientX,y:e.clientY,o,el:btn,pid:e.pointerId,vx,vy}
 }
 btn.onpointermove=e=>{
  if(stretch?.el!==btn||e.pointerId!==stretch.pid)return
  const {x,y,o,vx,vy}=stretch
  const delta=((e.clientX-x)*vx+(e.clientY-y)*vy)/(vx*vx+vy*vy),step=e.altKey?1:5
  const patch=scaled(o,key,sign,Math.round(delta/step)*step)
  if(patch[key]>50000||isOpen(o)&&(patch.z??o.z)+(patch.h??o.h)>Math.max(o.z+o.h,doc.settings.ceiling)+.01)return
  stretch.patch=patch
  previewTransform(o,patch)
  $('mode').textContent=label+' '+clean(patch[key],1)+' mm    Δ '+clean(patch[key]-o[key],1);draw()
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
  if(stretch?.el!==btn||e.pointerId!==stretch.pid)return
  const {patch,o}=stretch;stretch=null;orb.enabled=true
  previewTransform(o)
  if(patch&&e.type==='pointerup')change(o.id,patch)
  markMode();highlight();draw()
 }
}
bindGrip(liftGrip,2,1)
function drawHandles(){
 const box=$('handles'),o=liveObject(),inPlan=!!(o&&moving&&topdown)
 liftGrip.hidden=!inPlan
 $('navigationTip').hidden=inPlan
 if(inPlan)liftGrip.querySelector('b').textContent=clean(o.h,1)+' mm'
 const visibleGrips=[]
 if(!o||o.type==='gap'&&o.infill){
  box.replaceChildren();drawClearances(null,[]);return
 }
 const ctr=new T.Vector3(o.x,o.z+o.h/2,o.y)
 const needed=topdown?4:6
 if(box.children.length!==needed){
  box.replaceChildren()
  for(let j=0;j<needed;j++){
   const index=j>>1,sign=j%2?1:-1,btn=document.createElement('button')
   btn.className='grip g'+index
   btn.title='拖动调整'+measureLabels[index]+(sign<0?' −':' +')
   btn.setAttribute('aria-label',btn.title)
   bindGrip(btn,index,sign);box.append(btn)
  }
 }
 for(let j=0;j<needed;j++){
  const index=j>>1,sign=j%2?1:-1,key=axisKeys[index],btn=box.children[j]
  const v=new T.Vector3(key==='w'?sign:0,key==='h'?sign:0,key==='d'?sign:0).applyAxisAngle(new T.Vector3(0,1,0),-o.a*rad)
  const worldPt=ctr.clone().addScaledVector(v,o[key]/2),p=worldPt.clone().project(camera),t=worldPt.clone().addScaledVector(v,100).project(camera)
  const vx=(t.x-p.x)*width/200,vy=(p.y-t.y)*height/200,scale=Math.hypot(vx,vy)
  btn.hidden=scale<.004||Math.abs(p.z)>1
  if(btn.hidden)continue
  const d=Math.max(0,23-scale*o[key]/2)
  const x=(1+p.x)*width/2+d*vx/scale,y=(1-p.y)*height/2+d*vy/scale
  btn.projection=[vx,vy]
  btn.style.left=x+'px';btn.style.top=y+'px'
  btn.style.cursor=Math.abs(vx)>Math.abs(vy)?'ew-resize':'ns-resize'
  visibleGrips.push({x,y})
 }
 drawClearances(inPlan?o:null,visibleGrips)
}

