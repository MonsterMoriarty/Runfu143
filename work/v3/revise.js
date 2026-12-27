function revisionPlan(old,incoming){
 const matchKey=o=>!o.sourceId||o.parentId||o.origins?null:/^node-\d+$/.test(o.sourceId)?(!/未分组|^组合|^mesh/i.test(o.name)?'name:'+o.name:null):/^node-/.test(o.sourceId)?null:'id:'+o.sourceId
 function groups(list){
  let m=new Map()
  for(const o of list){let k=matchKey(o);if(!k)continue;if(!m.has(k))m.set(k,[]);m.get(k).push(o)}
  return m
 }
 let a=groups(old),b=groups(incoming),same=[],newer=[],kept=new Set(old)
 for(let obj of incoming){
   const k=matchKey(obj),set=a.get(k)
   if(k&&set?.length===1&&b.get(k).length===1&&set[0].cat===obj.cat){
    same.push([set[0],obj]);kept.delete(set[0])
   }else newer.push(obj)
 }
 return {same,newer,kept:[...kept]}
}
async function reviewRevision(f,format,bytes){
 const res=await attach(format,bytes),next=getImports(res.key,true)
 if(!next.length)throw Error('文件没有可识别的模型')
 const root=doc.sourceAsset||doc.extra.find(o=>o.sourceId)?.asset
 const prev=doc.extra.filter(x=>(x.asset===root||x.sceneOriginal)&&x.sourceId&&!x.origins)
 const {same,newer,kept}=revisionPlan(prev,next)
 const names=xs=>xs.map(o=>textsafe(o.name)+' · '+o.id).join('<br>')||'无'
 modal('对照新版本 · '+f.name,'<p>仅对照唯一编号或同名的独立对象。勾选的项目替换底模，继续沿用本项目的尺寸修改、备注及转换。未匹配旧件原样保留，手动拆出的零件请另行核对。</p><h3>匹配 '+same.length+' 件</h3><div class="choices">'+same.map(([o,n],i)=>'<label><input type="checkbox" name="same" value="'+i+'" '+(o.name===n.name&&!get(o.id)?.off?'checked':'')+'> '+textsafe(o.name)+' → '+textsafe(n.name)+'<small>#'+o.id+' '+(hasEdit(o.id)?'有修改 · ':'')+[o.w,o.d,o.h].map(Math.round).join('×')+' → '+[n.w,n.d,n.h].map(Math.round).join('×')+'</small></label>').join('')+'</div><details><summary>保留的旧件 · '+kept.length+'</summary>'+names(kept)+'</details><h3>未匹配新件 · '+newer.length+' 件</h3><div class="choices">'+newer.map((o,i)=>'<label><input type="checkbox" name="newer" value="'+i+'"> '+textsafe(o.name)+'</label>').join('')+'</div><p>未匹配的新件默认跳过，按需勾选。操作前的版本将保留在历史中。</p><button class="primary" id="revise">合并已选项</button>')
 events('revise',()=>{
  const selected=k=>Array.from(content.querySelectorAll('input[name="'+k+'"]:checked'),el=>Number(el.value))
  const replacements=new Map(selected('same').map(i=>[same[i][0].id,same[i][1]])),extra=selected('newer').map(i=>newer[i])
  if(!extra.length&&!replacements.size)return alert('请先选择要更新的对象')
  closePanel()
  if(commit(()=>{
   doc.extra=doc.extra.map(o=>replacements.has(o.id)?{...replacements.get(o.id),id:o.id,sceneOriginal:true}:o)
   for(const o of extra)doc.extra.push({...o,sceneOriginal:true})
   doc.assets.push(res.key);doc.sourceName=f.name;doc.sourceAsset=res.key
  })){fit();pose(0);note('已更新 '+replacements.size+' 件，新增 '+extra.length+' 件，可在历史版本中恢复。')}
 })
}
function validateItems(s){
 const validId=id=>typeof id==='string'&&/^[A-Za-z0-9-]+$/.test(id)&&!Object.hasOwn(Object.prototype,id)
 const seen=new Set()
 if(!Array.isArray(s.extra)||!Array.isArray(s.assets)||!s.custom||typeof s.custom!=='object'||Array.isArray(s.custom))throw Error('存档对象无效')
 const check=o=>{
   if(!o||typeof o!=='object'||Array.isArray(o)||Object.hasOwn(o,'__proto__'))throw Error('对象信息不正确')
   for(const k of ['w','d','h','x','y','z','a','seatDepth','rawW','rawD','rawH','leaves','bays'])if(k in o&&(!Number.isFinite(o[k])||Math.abs(o[k])>5e7))throw Error('对象参数异常')
   if(o.mirror!=null&&typeof o.mirror!=='boolean')throw Error('左右翻转状态异常')
   if(o.leaves!=null&&(!Number.isInteger(o.leaves)||o.leaves<1||o.leaves>12))throw Error('分扇参数异常')
 }
 for(const o of s.extra){
   check(o)
   if(!validId(o.id)||seen.has(o.id)||![o.w,o.h,o.d].every(n=>n>0)||![o.x,o.y,o.z,o.a].every(Number.isFinite)||typeof o.name!=='string'||!o.name||typeof o.type!=='string')throw Error('存档对象或编号异常')
   if(o.type==='asset'&&(!s.assets.includes(o.asset)||!Array.isArray(o.parts)||!Array.isArray(o.center)))throw Error('缺少原件引用')
   seen.add(o.id)
 }
 for(const [id,o] of Object.entries(s.custom)){
   if(!validId(id)||'id' in Object(o)||'asset' in Object(o))throw Error('对象引用有误')
   check(o)
 }
}

