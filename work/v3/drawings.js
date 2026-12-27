const sheetViews=[['平面俯视图',1],['轴测图',0],['反向轴测图',2]]
const sheetWidth=2560,sheetHeight=1920
let sheetRenderer
function paintTextBoxes(ctx,cam,w,h){
 const size=Math.max(10,Math.round(Math.min(w/75,h/54)))
 ctx.save();ctx.font='600 '+size+'px "Microsoft YaHei UI",sans-serif'
 ctx.textBaseline='middle';ctx.textAlign='center'
 for(const t of doc.textBoxes||[]){
  const point=boxScreen(t,cam,w,h)
  if(!point)continue
  const bw=Math.min(w-4,ctx.measureText(t.text).width+size*1.2),bh=size*1.86
  const x=Math.max(bw/2,Math.min(w-bw/2,point[0])),y=Math.max(bh/2,Math.min(h-bh/2,point[1]))
  ctx.fillStyle='rgba(255,255,255,.94)';ctx.beginPath()
  ctx.roundRect(x-bw/2,y-bh/2,bw,bh,size*.35);ctx.fill()
  ctx.lineWidth=size*.04;ctx.strokeStyle='rgba(38,75,61,.18)';ctx.stroke()
  ctx.fillStyle='#203e38';ctx.fillText(t.text,x,y+size*.04,bw-size*.9)
 }
 ctx.restore()
}
function pngBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),'image/png'))
}
function saveCurrentImage(){
 guard(async()=>{
  const c=document.createElement('canvas')
  c.width=cv.width;c.height=cv.height
  const items=[helper,mark,...painted].filter(Boolean),visible=items.map(o=>o.visible)
  try{
   items.forEach(o=>o.visible=false);renderer.render(scene,camera)
   const ctx=c.getContext('2d')
   ctx.drawImage(cv,0,0)
   if(mode<=2)paintTextBoxes(ctx,camera,c.width,c.height)
  }finally{items.forEach((o,i)=>o.visible=visible[i]);draw()}
  download('视图.png',await pngBlob(c))
 },'正在保存当前视图…')
}
function makeSheetScene(style){
 const s=new T.Scene(),group=new T.Group()
 s.add(group)
 for(const o of all())if(!o.off&&!hidden.has(o.cat))group.add(build(o,{style,ceiling:doc.settings.ceiling}))
 group.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(group)
 if(box.isEmpty()){removeObj(group);throw Error('没有可见模型可导出')}
 const center=box.getCenter(new T.Vector3()),span=Math.max(100,box.getSize(new T.Vector3()).length())
 const key=new T.DirectionalLight(sun.color,sun.intensity)
 key.position.copy(center).addScaledVector(new T.Vector3(-.43,.86,.28),span)
 key.target.position.copy(center)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-span*.53,right:span*.53,top:span*.53,bottom:-span*.53,near:span*.01,far:span*2.1})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00018;key.shadow.normalBias=span*.00022
 const ceiling=ceilingFor(all(),doc.settings.ceiling),fill=side.clone()
 if(ceiling.children.length)lightHome(s,key,fill,center,span)
 s.add(ceiling,key,key.target,fill,new T.HemisphereLight(0xfffefa,0xc9d4d8,1.79))
 return {s,group,center,span,dispose(){ceiling.userData.release();removeObj(group);key.shadow.dispose();fill.shadow.dispose()}}
}
// Preserve the three view directions, then frame the actual model independently
// from the zoom, viewport size, selection, helpers and camera of the editor.
function sheetCamera(model,index){
 const {group,center,span}=model
 const [eye,target]=cams[index]
 const eyeVector=new T.Vector3(...eye).sub(new T.Vector3(...target)).normalize()
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,span*5)
 cam.position.copy(center).addScaledVector(eyeVector,span*2)
 if(index===1)cam.up.set(0,0,-1)
 cam.lookAt(center);cam.updateMatrixWorld(true)
 const extent=new T.Box3(),matrix=new T.Matrix4(),box=new T.Box3()
 group.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry.attributes.position.count)return
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  matrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld)
  extent.union(box.copy(g.boundingBox).applyMatrix4(matrix))
 })
 if(extent.isEmpty())throw Error('当前没有可见的实体')
 const size=extent.getSize(new T.Vector3()),p=extent.getCenter(new T.Vector3())
 const halfW=.55*Math.max(1,size.x,size.y*sheetWidth/sheetHeight),halfH=halfW*sheetHeight/sheetWidth
 Object.assign(cam,{left:p.x-halfW,right:p.x+halfW,top:p.y+halfH,bottom:p.y-halfH})
 cam.updateProjectionMatrix()
 return cam
}
function renderSheet(model,index,c,includeText){
 if(!sheetRenderer){
  sheetRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  sheetRenderer.shadowMap.enabled=true;sheetRenderer.shadowMap.type=T.PCFSoftShadowMap
 }
 const w=c.width,h=c.height,cam=sheetCamera(model,index)
 const r=sheetRenderer
 if(r.domElement.width!==w||r.domElement.height!==h)r.setSize(w,h,false)
 r.render(model.s,cam)
 const ctx=c.getContext('2d')
 const paper=ctx.createLinearGradient(0,0,w*.25,h)
 paper.addColorStop(0,'#f3f4f1');paper.addColorStop(1,'#dee4e1')
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h)
 ctx.drawImage(r.domElement,0,0)
 if(includeText)paintTextBoxes(ctx,cam,w,h)
}
async function exportSheets(model,style,indices,includeText){
 const c=document.createElement('canvas');c.width=sheetWidth;c.height=sheetHeight
 const archive=indices.length>1,files={}
 for(const index of indices){
  const [title,view]=sheetViews[index],name=title+'-'+styles[style]+'.png'
  renderSheet(model,view,c,includeText)
  const png=await pngBlob(c)
  if(!archive)download(name,png)
  else files[name]=new Uint8Array(await png.arrayBuffer())
 }
 if(archive){
  const {zipSync}=await import('./fflate.module.js')
  download('三视角-'+styles[style]+'.zip',new Blob([zipSync(files,{level:0})],{type:'application/zip'}))
 }
}
function drawingsPanel(){
 if(!all().some(o=>!o.off&&!hidden.has(o.cat))){note('没有可见对象，请先显示图层或添加模型');return}
 let style=doc.style,model,working=false
 const cards=sheetViews.map(([name],i)=>'<button class="sheetCard" data-sheet="'+i+'" aria-label="下载'+name+' PNG"><canvas width="640" height="480"></canvas><span>'+name+'<b>↓ PNG</b></span></button>').join('')
 modal('导出三视角图片','<div id="sheetPanel"><div class="sheetHeading"><b>材质预览</b><small>仅用于本次出图</small></div><div id="printStyles">'+$('swatches').innerHTML+'</div><p id="styleCaption"></p><div id="sheetCards">'+cards+'</div><div id="sheetBottom"><div><b>2560 × 1920 px</b><small>按可见图层出全高图，点上方图片可单独下载</small></div><label '+(!doc.textBoxes?.length?'hidden':'')+'><input id="includeText" type="checkbox" checked> 包含文字框</label><button class="primary" id="allSheets">打包下载 3 张 · ZIP</button></div><div id="printStatus" role="status"></div></div>')
 const root=$('sheetPanel'),caption=$('styleCaption'),status=$('printStatus'),include=$('includeText')
 const choices=[...$('printStyles').children],buttons=[...root.querySelectorAll('.sheetCard')]
 const cleanup=()=>{model?.dispose();model=null;if(sheetRenderer)sheetRenderer.setSize(1,1,false)}
 panel.addEventListener('close',cleanup,{once:true})
 function refresh(next){
  if(working||!root.isConnected)return
  try{
   if(!model||style!==next){model?.dispose();model=null;model=makeSheetScene(next)}
   style=next;caption.textContent=styleNotes[style];status.textContent=''
   for(const b of choices){
    const on=b.dataset.style===style
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
   }
   buttons.forEach((b,i)=>renderSheet(model,sheetViews[i][1],b.querySelector('canvas'),include.checked))
  }catch(err){cleanup();status.textContent='无法生成图片 · '+err.message}
 }
 async function save(indices){
  if(working||!model)return
  working=true;status.textContent='正在生成高清图片…'
  const controls=[...root.querySelectorAll('button,input'),$('dismiss')]
  controls.forEach(el=>el.disabled=true)
  const hold=e=>e.preventDefault()
  panel.addEventListener('cancel',hold)
  try{
   await exportSheets(model,style,indices,include.checked)
   status.textContent=(indices.length>1?'三张图片已打包':sheetViews[indices[0]][0]+'已生成')+'，请查看浏览器下载。'
  }catch(err){status.textContent='图片生成失败 · '+err.message}
  finally{working=false;controls.forEach(el=>el.disabled=false);panel.removeEventListener('cancel',hold)}
 }
 for(const b of choices)b.onclick=()=>refresh(b.dataset.style)
 buttons.forEach((b,i)=>b.onclick=()=>save([i]))
 include.onchange=()=>refresh(style)
 events('allSheets',()=>save([0,1,2]))
 refresh(style)
}
events('drawings',drawingsPanel)
