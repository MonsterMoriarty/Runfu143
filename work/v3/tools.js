let magnet=true,stretch=null
events('magnet',()=>{magnet=!magnet;flag('magnet',magnet);note(magnet?'靠近墙面、墙角会吸附，按 Alt 临时关闭':'已关闭墙吸附')})
events('abortFace',()=>{stopFace();draw()});events('detach',finishFace)
$('triOnly').onchange=e=>triOnly=e.target.checked
function setCustom(id,data){commit(()=>Object.assign(doc.custom[id]??={},data))}
function toggleItem(o){
 if(!o.off&&o.type==='wall'&&o.openings?.length)return note('请先移开门窗或解除与墙体的关联')
 if(!o.off&&isOpen(o)&&o.hosts?.length&&o.type!=='gap'){
   modal('移除门窗','<p>原洞口如何处理？可随时撤销。</p><div class="row"><button class="primary" id="fillHole">移除并补墙</button><button id="keepHole">保留空洞</button></div>')
   events('keepHole',()=>{closePanel();setCustom(o.id,{type:'gap'})})
   events('fillHole',()=>{closePanel();commit(()=>patch(o.id,{off:true}))})
 }else commit(()=>patch(o.id,{off:!o.off}))
}
function homePanel(){
 if(!isHome){
  form.querySelector('.tag').textContent='项目 / '+(doc.sourceType==='model'?'外部模型':'住宅')
  const info=form.querySelector('.metrics')
  if(info){const box=sceneExtents().size;info.innerHTML='<div><small>外包宽 / mm</small><b>'+Math.round(box.x)+'</b></div><div><small>外包深 / mm</small><b>'+Math.round(box.z)+'</b></div>'}
  const hint=form.querySelector('.hint');if(hint)hint.textContent='选中原件后可手动拆分、合并或转为参数模型。'
  const tip=form.querySelector('.muted:not(p)');if(tip)tip.textContent='在「家具库」添加模型。选中后拖动彩色手柄改尺寸，切换到「移动」时自动吸附墙面。'
 }
 const n=all().filter(o=>o.type==='asset'&&!o.off&&o.note).length
 if(n)form.insertAdjacentHTML('afterbegin','<button class="wide" id="reviewAssets">查看拆分结果 · '+n+' 项待核</button>')
 if($('reviewAssets'))events('reviewAssets',listAssets)
}
const categories={cab:'柜体',shelf:'书柜',counter:'地柜',wall:'墙段',door:'房门',slide:'推拉门',window:'窗户',table:'桌',bed:'床',chair:'椅',bench:'凳',sofa:'沙发',sectional:'L 型沙发',coupe:'Coupé 沙发',dispenser:'饮水机'}
// The hinge selector describes the visible leaf. Mirroring is its own inverse.
function hingeSide(o,side){
 // Legacy DWG items can carry a coordinate pair. Match the existing leaf renderer's default.
 const right=side==='right'
 return right!==!!o.mirror?'right':'left'
}
function flipObject(o){
 const id=o.id,mirror=!o.mirror
 const applied=commit(()=>{
  const cfg=doc.custom[id]??={}
  if(mirror===!!base.get(id).mirror)delete cfg.mirror
  else cfg.mirror=mirror
  if(!Object.keys(cfg).length)delete doc.custom[id]
 })
 if(applied)note(o.name+' · '+(mirror?'已左右翻转':'已恢复左右方向')+'，中心位置不变')
}
function specialPanel(o){
 const id=o.id,forms=[],root=base.get(id),raw=root.type==='asset'
 let html=''
 const choose=(k,label,opts,value)=>{forms.push(k);return selectBox('v-'+k,label,opts,value)}
 if(isOpen(o)){
  const win=o.type==='window',gap=o.type==='gap',slide=o.swing==='sliding'||(!o.swing&&o.type==='slide')
  html='<div class="grid details">'+choose('type','对象类型',{door:'门',window:'窗',gap:'留空洞'},win?'window':gap?'gap':'door')
  if(win)html+=choose('windowKind','窗型',{pane:'正面整块玻璃',horizontal:'左右推拉窗',casement:'平开窗',vertical:'上下推拉窗'},o.windowKind)
  else if(!gap)html+=choose('swing','门型 · 关闭',{hinge:'平开门',sliding:'移门'},slide?'sliding':'hinge')+choose('panel','门扇材质',{solid:'实心',glass:'玻璃',louver:'百叶',mirror:'镜面'},o.panel||(slide?'glass':'solid'))
  if(!gap&&(!win||o.windowKind!=='pane')){
   const multi=win?['horizontal','vertical'].includes(o.windowKind):slide
   html+=choose('leaves','分扇数量',multi?{2:'2 扇',3:'3 扇',4:'4 扇',6:'6 扇'}:{1:'1 扇',2:'2 扇',3:'3 扇',4:'4 扇'},o.leaves||(multi?2:1))
   if(!multi)html+=choose('hinge','铰链方向',{left:'左侧',right:'右侧'},hingeSide(o,o.hinge))+choose('outward','开启方向',{0:'内开',1:'外开'},o.outward?1:0)
  }
  html+='</div><div class="row"><button id="hostMode">'+(o.detached?'连接墙体':'解除墙体关联')+'</button><small>'+textsafe(o.hosts?.length?'已开洞 · '+o.hosts.join(' / '):'独立放置')+'</small></div>'
 }
 if(isSection(o)){
   const extra=o.arm+o.seatDepth
   html='<div class="grid details">'+input('netW','横向净座长',clean(o.w-extra,1))+input('netD','纵向净座长',clean(o.d-extra,1))+input('totalW','横向外包总长',clean(o.w,1))+input('totalD','纵向外包总长',clean(o.d,1))+choose('mirror','转角位置',{0:'图左',1:'图右'},o.mirror?1:0)+input('depthSeat','座体总深',o.seatDepth)+'</div><small>单位 mm · 改变一侧时固定转角和另一侧</small>'
 }
 if(raw){
  if(o.type==='asset'){
   html='<div class="row"><button class="primary" id="convert">转为参数模型</button><button id="split">拆分 / 合并</button></div>'
   if(o.note)html+='<button id="approvePart">确认当前拆分</button>'
  }else html+='<button id="revert">还原转换前的原件</button>'
  if(o.origins)html+='<button id="ungroup">还原'+textsafe(o.operation)+'前的组合</button>'
 }
 if(o.infill)html+='<div class="hint">这是原洞口的墙段。移动门窗会自动补墙。</div>'
 if(!o.off){
  const flip=o.type==='gap'?'':'<button id="flipLR" aria-pressed="'+!!o.mirror+'" title="以对象中心线为轴左右翻转，再点一次还原"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"><path d="M10 1v18" stroke-dasharray="3 2"/><path d="M7 4v12H1zM13 4v12h6z"/></svg>左右翻转</button>'
  html='<div class="row mini">'+flip+'<button id="rename">改名</button><button id="duplicate">复制</button><button id="addToLib">存到家具库</button></div>'+html
 }
 if(!o.off)html+='<section id="clearanceReadout" hidden></section>'
 const block=document.createElement('div');block.className='feature';block.innerHTML=html;form.querySelector('h2').after(block)
 const on=(k,fn)=>{if($(k))events(k,fn)}
 on('flipLR',()=>flipObject(o))
 on('rename',()=>{const name=prompt('对象名称',o.name)?.trim();if(name)setCustom(id,{name:name.slice(0,90)})})
 on('approvePart',()=>setCustom(id,{note:''}))
 on('duplicate',()=>duplicate(o))
 on('addToLib',()=>guard(async()=>{
  const bytes=glb([o],{...doc.settings,style:doc.style==='white'?'original':doc.style})
  await addLibrary(bytes,'glb',o.name);note('已加入共享库 · '+o.name)
 }))
 on('hostMode',()=>{
  if(o.detached){
   const {guide,...p}=wallSnap(o,o.x,o.y,all())
   if(!guide)return note('请先移动到目标墙附近')
   commit(()=>{patch(id,p);(doc.custom[id]??={}).detached=false})
  }else setCustom(id,{detached:true})
 })
 on('convert',()=>conversion(o));on('split',()=>splitPanel(o))
 on('ungroup',()=>{
  commit(()=>{
    const siblings=doc.extra.filter(e=>JSON.stringify(e.origins)===JSON.stringify(o.origins))
    for(const v of siblings)patch(v.id,{off:true})
    for(const id of o.origins)patch(id,{off:false})
  });selectItem(o.origins[0])
 })
 on('revert',()=>{commit(()=>{const original=o.restore
   if(original)for(let k of ['patch','custom','design','remarks']){delete doc[k][id];if(original[k]!=null)doc[k][id]=original[k]}
   else delete doc.custom[id]
 })})
 for(let k of forms)$('v-'+k).onchange=e=>{
  let val=e.target.value
  if(k==='hinge')val=hingeSide(o,val)
  if(k==='leaves')val=Number(val)
  if(k==='mirror'||k==='outward')val=val==='1'
  let q={[k]:val}
  if(k==='swing'||k==='windowKind')q.leaves=['vertical','horizontal','sliding'].includes(val)?2:1
  if(k==='type')q.name=frameTypes[val]
  if(k==='mirror'){
    const p=toWorld((o.w-o.seatDepth)*(val?-1:1),0,o)
    commit(()=>{patch(id,p);Object.assign(doc.custom[id]??={},q)})
  }else setCustom(id,q)
 }
 if(isSection(o)){
  for(let key of ['netW','netD','totalW','totalD','depthSeat'])$(key).onchange=e=>{
   let val=+e.target.value
   if(!Number.isFinite(val)||val<1||val>20000)return inspector()
   if(key==='depthSeat'){
    if(val<550||val>Math.min(o.w,o.d)-o.arm-280){note('座深需要容纳转角、扶手与直座');return inspector()}
    return setCustom(id,{seatDepth:val})
   }
   change(id,{[key.endsWith('W')?'w':'d']:val+(key.startsWith('net')?o.arm+o.seatDepth:0)})
  }
 }
}
function splitPanel(o){
 const candidates=all().filter(x=>!x.off&&x.type==='asset'&&x!==o)
 modal('调整分组','<p>保留原件和备注，可撤销。按住 Shift 可在选面时旋转视角。</p><div class="row"><button id="autoSplit">智能拆分</button><button id="splitNode">按原件分组</button><button id="splitAll">按相连面拆分</button><button id="splitFace" class="primary">选面拆出</button></div><h3>选择其他对象合并</h3><div class="choices">'+candidates.map(x=>'<label><input type="checkbox" value="'+x.id+'"> '+textsafe(x.name)+' · '+x.id+'</label>').join('')+'</div><button id="merge" class="primary">合并为一个对象</button>')
 for(const [k,m] of [['autoSplit','smart'],['splitNode','nodes'],['splitAll','all']])events(k,()=>{closePanel();splitMesh(o,m)})
 events('splitFace',()=>{closePanel();disableTools();pickingFaces=true;$('facebar').hidden=false;$('paintCount').textContent='点击选面';draw()})
 events('merge',()=>guard(async()=>{
   let ids=Array.from($('content').querySelectorAll('input:checked'),e=>get(e.value))
   if(!ids.length)throw Error('请至少再选一件')
   const list=[o,...ids],bytes=glb(list,{style:'original'})
   const a=await attach('glb',bytes),merged=describe(a.key,a.data.parts.map(p=>({key:p.key})),o.name+' · 组合')
   closePanel();replaceByGroup(list,[merged],'合并')
 }))
}
function conversion(o){
 const type=inferred(o),size=[o.w,o.d,o.h].map(Math.round).join(' × ')
 modal('转为参数模型','<div class="grid">'+selectBox('targetType','结构类型',categories,type)+selectBox('frontSide','正面方向',{S:'图下',W:'图左',N:'图上',E:'图右'},o.d>o.w?'E':'S')+'</div><div id="compare"><figure><canvas></canvas><figcaption>原件</figcaption></figure><figure><canvas></canvas><figcaption>转换预览</figcaption></figure></div><p>沿用原位置、角度、底标高和尺寸 '+size+' mm。门会关闭，规则结构将替换异形轮廓、五金和贴图。可随时还原。</p><button id="applyConvert" class="primary">确认转换</button>')
 const [a,b]=$('compare').querySelectorAll('canvas')
 thumbnail(o,a,'original')
 const cfg=()=>({type:$('targetType').value,side:$('frontSide').value,cat:({door:'门窗',slide:'门窗',window:'门窗',wall:'墙柱',cab:'柜体',shelf:'柜体',counter:'柜体'})[$('targetType').value]||'家具',name:o.name,note:'由原件转换，可还原',vertical:o.d>o.w})
 function preview(){thumbnail({...o,...cfg()},b,'light')}
 $('targetType').onchange=$('frontSide').onchange=preview;preview()
 events('applyConvert',()=>{
   const data=cfg()
   if(isSection(data)&&Math.min(o.w,o.d)<1530)return alert('该尺寸放不下转角与两侧座位，请先改大外包尺寸')
   if(isOpen(data)&&o.z+o.h>doc.settings.ceiling+.05)return alert('门窗上缘高于当前层高，请先核对洞口尺寸')
   data.restore=Object.fromEntries(['custom','patch','remarks','design'].map(k=>[k,doc[k][o.id]??null]))
   closePanel();commit(()=>{doc.custom[o.id]={...doc.custom[o.id],...data}})
 })
}

