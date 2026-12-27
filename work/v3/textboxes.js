// Text is a project annotation in model coordinates. It is never a mesh.
let editingText=false,textAction=null
function validateTextBoxes(s){
 if(s.textBoxes===undefined)return
 if(!Array.isArray(s.textBoxes))throw Error('文字框列表无效')
 const ids=new Set()
 for(const t of s.textBoxes){
  if(!t||typeof t.id!=='string'||!/^T[a-f0-9]{12}$/.test(t.id)||ids.has(t.id)||
     typeof t.text!=='string'||!t.text.trim()||t.text.length>60||
     ![t.x,t.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=5e7))throw Error('文字框内容或位置无效')
  ids.add(t.id)
 }
}
function boxScreen(t,cam,w,h){
 const p=new T.Vector3(t.x,0,t.y).project(cam)
 if(Math.abs(p.z)>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return null
 return [(1+p.x)*w/2,(1-p.y)*h/2]
}
function endTextMode(){
 if(textAction)textAction.cancel()
 editingText=false
 $('textBar').hidden=true;flag('textTool',false)
 if(cv.style.cursor==='crosshair'&&!measuring)cv.style.cursor=''
}
events('textDone',()=>{endTextMode();draw()})
events('textTool',()=>{
 const start=!editingText
 if(!start){endTextMode();draw();return}
 if(mode>2)pose(1)
 disableTools();selectItem('')
 editingText=true;flag('textTool',true);$('textBar').hidden=false
 cv.style.cursor='crosshair';draw()
})
function editText(t){
 const adding=!t.id
 modal(adding?'新增文字框':'编辑文字框','<form id="textForm"><input id="boxText" aria-label="文字内容" placeholder="输入文字" maxlength="60" required autocomplete="off"><div class="textActions">'+(adding?'':'<button id="deleteText" type="button">删除文字框</button>')+'<button type="submit" id="confirmText" class="primary">'+(adding?'添加':'保存')+'</button></div></form>')
 const input=$('boxText')
 input.value=t.text||'';input.focus();input.select()
 if(!adding)events('deleteText',()=>{
  commit(()=>doc.textBoxes=doc.textBoxes.filter(q=>q.id!==t.id))
  closePanel()
 })
 $('textForm').onsubmit=e=>{
  e.preventDefault()
  const text=input.value.trim()
  if(!text){input.focus();return}
  commit(()=>{
   if(adding)(doc.textBoxes??=[]).push({id:'T'+shelfID(),x:t.x,y:t.y,text})
   else doc.textBoxes.find(q=>q.id===t.id).text=text
  })
  closePanel()
 }
}
function beginTextAction(e,el,t){
 if(!editingText||e.button!==0||!e.isPrimary||textAction)return
 const p=floorPoint(e)
 if(!p)return
 e.preventDefault();e.stopPropagation()
 const pid=e.pointerId
 el.setPointerCapture(pid)
 const action={cancel:()=>finish(),draft:null}
 textAction=action
 function move(m){
  if(m.pointerId!==pid||!t||Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<3&&!action.draft)return
  const pt=floorPoint(m),r=cv.getBoundingClientRect()
  if(pt&&m.clientX>=r.left&&m.clientX<=r.right&&m.clientY>=r.top&&m.clientY<=r.bottom){
   action.draft={...t,x:clean(t.x+pt.x-p.x,2),y:clean(t.y+pt.z-p.z,2)}
   drawTextBoxes()
  }
 }
 function finish(up){
  if(up&&up.pointerId!==pid)return
  for(const n of ['pointerup','pointercancel','lostpointercapture'])el.removeEventListener(n,finish)
  el.removeEventListener('pointermove',move)
  if(el.hasPointerCapture(pid))el.releasePointerCapture(pid)
  textAction=null
  if(up?.type!=='pointerup'){drawTextBoxes();return}
  if(action.draft)commit(()=>Object.assign(doc.textBoxes.find(q=>q.id===t.id),action.draft))
  else if(Math.hypot(up.clientX-e.clientX,up.clientY-e.clientY)<4)editText(t||{x:clean(p.x,2),y:clean(p.z,2)})
 }
 for(const n of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,finish)
 el.addEventListener('pointermove',move)
}
function drawTextBoxes(){
 const layer=$('preview'),entries=mode<=2?doc.textBoxes||[]:[]
 layer.hidden=!!(measuring||pickingFaces||moving&&focus)
 layer.classList.toggle('compactText',Math.min(width*.75,height)<820)
 layer.classList.toggle('editingText',editingText)
 const nodes=new Map([...layer.children].map(el=>[el.dataset.key,el]))
 for(const t of entries){
  let el=nodes.get(t.id)
  if(!el){
   el=document.createElement('button');el.className='textPin';el.dataset.key=t.id
   el.onpointerdown=e=>beginTextAction(e,el,el.entry)
   el.onclick=e=>{if(e.detail===0&&editingText)editText(el.entry)}
   layer.append(el)
  }
  nodes.delete(t.id)
  el.entry=t;el.disabled=!editingText
  if(el.textContent!==t.text)el.textContent=t.text
  const pos=boxScreen(textAction?.draft?.id===t.id?textAction.draft:t,camera,width,height)
  el.hidden=!pos
  if(pos){el.style.left=pos[0]+'px';el.style.top=pos[1]+'px'}
 }
 for(const el of nodes.values())el.remove()
}
