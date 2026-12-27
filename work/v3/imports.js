function checkedGLB(bytes){
 if(bytes.byteLength<24||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('文件不是 GLB')
 let size=new DataView(bytes).getUint32(12,true)
 let data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)))
 for(const x of [...data.buffers||[],...data.images||[]])if(x.uri&&!x.uri.startsWith('data:'))throw Error('请导出已嵌入全部贴图和缓冲区的 GLB')
 return data
}
function faceSets(g,samePlane=false){
 const p=g.attributes.position,ids=new Map(),first=new Map(),parent=[],normals=[]
 function find(i){while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
 for(let j=0;j<p.count;j+=3){
  let i=j/3;parent[i]=i
  if(samePlane)normals.push(new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,j+k))).getNormal(new T.Vector3()))
  const keys=[0,1,2].map(k=>{
    let key=[p.getX(k+j),p.getY(k+j),p.getZ(k+j)].map(v=>Math.round(v*100)).join()
    if(!ids.has(key))ids.set(key,ids.size)
    return ids.get(key)
  })
  for(let k=0;k<3;k++){
   let u=keys[k],v=keys[(k+1)%3],e=u<v?u+','+v:v+','+u
   let f=first.get(e)
   if(f===undefined)first.set(e,i)
   else if(!samePlane||normals[f].dot(normals[i])>.999995)parent[find(i)]=find(f)
  }
 }
 const groups=new Map()
 for(let i=0;i<parent.length;i++){let root=find(i);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(i)}
 return [...groups.values()]
}
async function parseAsset(bytes){
 const source=checkedGLB(bytes)
 const loader=new GLTFLoader()
 loader.setMeshoptDecoder(MeshoptDecoder);loader.setDRACOLoader(draco)
 const {scene:sc}=await loader.parseAsync(bytes,'')
 sc.updateMatrixWorld(true)
 let parts=[],groups=[]
 function walk(node,top){
  if(!node.visible)return
  if(node.isMesh){
    const geometry=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone()
    if(!geometry.attributes.position||!geometry.attributes.position.count)return
    if(node.isSkinnedMesh||node.morphTargetInfluences?.length){
      for(let i=0;i<geometry.attributes.position.count;i++){
        const idx=node.geometry.index?node.geometry.index.getX(i):i
        const v=node.getVertexPosition(idx,new T.Vector3());geometry.attributes.position.setXYZ(i,v.x,v.y,v.z)
      }
      geometry.computeVertexNormals()
    }
    const save=(g,matrix)=>{
     g.applyMatrix4(matrix).scale(1000,1000,1000)
     if(matrix.determinant()<0)for(let a of Object.values(g.attributes)){
      for(let i=0;i<a.count;i+=3)for(let k=0;k<a.itemSize;k++){
       const v=a.getComponent(i,k);a.setComponent(i,k,a.getComponent(i+1,k));a.setComponent(i+1,k,v)
      }
     }
     if(!g.attributes.normal)g.computeVertexNormals()
     g.computeBoundingBox()
     const key=parts.length
     const label=node.userData.name||node.name||top.name||'未命名部件'
     parts.push({key,geometry:g,material:node.material,name:label,box:g.boundingBox,source:node.userData.id||top.source})
     top.parts.push({key})
    }
    if(node.isInstancedMesh)for(let i=0;i<node.count;i++){
     let mat=new T.Matrix4();node.getMatrixAt(i,mat);save(geometry.clone(),mat.premultiply(node.matrixWorld))
    }else save(geometry,node.matrixWorld)
  }
  for(const child of node.children)walk(child,top)
 }
 let roots=sc.children
 // A single scene wrapper commonly contains separately named objects.
 if(roots.length===1&&!roots[0].isMesh&&roots[0].children.length>1&&!roots[0].userData.id&&(!roots[0].name||/scene|model|root|整屋|全屋|建筑|house|组合|层|^group$/i.test(roots[0].name)||roots[0].children.length>12))roots=roots[0].children
 for(const root of roots){
  const group={name:root.userData.name||root.name||'',source:root.userData.id||root.userData.name?.match(/^([A-Za-z0-9-]+) · /)?.[1],parts:[]}
  walk(root,group);if(group.parts.length)groups.push(group)
 }
 if(!parts.length)throw Error('模型没有可编辑的三维面')
 return {parts,groups,animated:!!source.animations?.length}
}
function partBox(a,r){
 const p=a.parts[r.key]
 if(!r.faces)return p.box
 const box=new T.Box3(),q=new T.Vector3()
 for(let f of r.faces)for(let k=0;k<3;k++)box.expandByPoint(q.fromBufferAttribute(p.geometry.attributes.position,3*f+k))
 return box
}
function describe(asset,parts,name,sourceId){
 const a=assets.get(asset),box=new T.Box3()
 for(let r of parts)box.union(partBox(a,r))
 let size=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3());p.y=box.min.y
 if(!Number.isFinite(size.length())||!Number.isFinite(p.length())||!size.length())throw Error('部件没有有效尺寸')
 let w=Math.max(.1,size.x),h=Math.max(.1,size.y),d=Math.max(.1,size.z)
 let category=/柜|cabinet|cupboard|closet/i.test(name)?'柜体':/墙|wall|柱/i.test(name)?'墙柱':/窗|门|door|window/i.test(name)?'门窗':'家具'
 return {id:'I'+shelfID(),asset,type:'asset',name:(name||'导入对象').slice(0,100),src:'模型原件',parts,sourceId,center:p.toArray(),x:p.x,y:p.z,z:p.y,w,d,h,rawW:w,rawD:d,rawH:h,a:0,room:'导入模型',cat:category,side:'S'}
}
function smartGroups(a,parts,force=false){
 const islands=[]
 for(const r of parts){
  if(r.faces){islands.push(r);continue}
  const g=a.parts[r.key].geometry
  if(g.attributes.position.count>1500000){islands.push(r);continue}
  const connected=faceSets(g)
  if(connected.length===1||connected.length>2000)islands.push(r)
  else for(const faces of connected)islands.push({key:r.key,faces})
 }
 if(force||islands.length<2||islands.length>1500)return islands.map(r=>[r])
 const clusters=[]
 for(const r of islands){
  const b=partBox(a,r),sz=b.getSize(new T.Vector3())
  const kind=sz.y>1900&&Math.min(sz.x,sz.z)<360&&Math.max(sz.x,sz.z)>1150?'wall':sz.y<350&&sz.x>2900&&sz.z>2900?'floor':'member'
  const found=clusters.filter(v=>kind==='member'&&v.kind===kind&&v.box.clone().expandByScalar(3).intersectsBox(b))
  let c=found[0]
  if(!c){c={box:b.clone(),parts:[],kind};clusters.push(c)}
  c.box.union(b);c.parts.push(r)
  for(const more of found.slice(1)){c.box.union(more.box);c.parts.push(...more.parts);clusters.splice(clusters.indexOf(more),1)}
 }
 return clusters.map(v=>v.parts)
}
function inferred(o){
 const n=o.name
 if(/窗|window/i.test(n))return 'window'
 if(/移门|滑门/i.test(n))return 'slide'
 if(/门|door/i.test(n))return 'door'
 if(/墙|wall/i.test(n))return 'wall'
 if(/柜|cupboard|cabinet|shelf/i.test(n))return 'cab'
 if(/sofa|沙发/i.test(n))return 'sofa'
 if(/chair|椅/.test(n))return 'chair'
 if(/table|桌/i.test(n))return 'table'
 if(/床|bed/i.test(n))return 'bed'
 if(o.h>1900&&Math.min(o.d,o.w)<350&&Math.max(o.d,o.w)>1200)return 'wall'
 return 'cab'
}
function getImports(key,smart){
 let a=assets.get(key),items=[]
 for(let [i,g] of a.groups.entries()){
  const whole=describe(key,g.parts,g.name||'组合 '+(i+1),g.source)
  let candidates=[g.parts]
  if(smart&&!g.source&&(!g.name||/组合|未分组|mesh|default|object|^组|group/i.test(g.name)||Math.max(whole.w,whole.d)>4500&&whole.h>1900))candidates=smartGroups(a,g.parts)
  const split=candidates.length>1
  for(const [j,pp] of candidates.entries()){
   let id=g.source||'node-'+i
   const o=describe(key,pp,split?(g.name||'拆出对象')+' '+(j+1):whole.name,split?id+'-'+j:id)
   if(split||g.name.includes('未分组')||!g.name){
     o.note='自动识别结果待核，可点选面拆分或合并。'
     if(inferred(o)==='wall'){o.cat='墙柱';o.name='疑似墙体 '+(items.length+1)}
   }
   if(o.cat==='门窗')o.note='导入原件保留开合状态。转为门窗后可预览闭合效果。'
   items.push(o)
  }
 }
 return items
}
function sliced(o,parts,label){
 let child=describe(o.asset,parts,label,o.sourceId)
 const [dx,dz,dy]=child.center.map((v,i)=>(v-o.center[i])*(o.mirror&&i===0?-1:1))
 if(o.mirror)child.mirror=true
 Object.assign(child,toWorld(dx*o.w/o.rawW,dy*o.d/o.rawD,o),{z:o.z+dz*o.h/o.rawH,a:o.a,w:child.w*o.w/o.rawW,d:child.d*o.d/o.rawD,h:child.h*o.h/o.rawH,cat:o.cat,room:o.room,parentId:o.id,note:'来源 #'+o.id+'，原件及备注可从分组记录恢复。'})
 return child
}
function replaceByGroup(old,children,label){
 if(!children.length)return note('未找到可拆分的面')
 let ids=old.map(o=>o.id),links=old.flatMap(o=>o.origins||[o.id])
 commit(()=>{
  for(const id of ids)patch(id,{off:true})
  for(const o of children){o.origins=ids;o.operation=label;doc.extra.push(o);if(!doc.assets.includes(o.asset))doc.assets.push(o.asset)}
 })
 selectItem(children[0].id)
 note(label+'完成，原件已停用。原备注和关系保留在原件上。')
}
function splitMesh(o,method){
 const a=assets.get(o.asset)
 const parts=method==='nodes'?o.parts.map(r=>[r]):smartGroups(a,o.parts,method==='all')
 if(parts.length<2)return note('未找到独立部分，可改用「选面拆出」')
 if(parts.length>500)return note('零件过多，请改用选面拆分')
 if(confirm('将「'+o.name+'」拆成 '+parts.length+' 件？原件将保留，可撤销。'))replaceByGroup([o],parts.map((g,i)=>sliced(o,g,(a.parts[g[0].key].name||o.name)+' · '+(i+1))),'拆分')
}
let pickingFaces=false,picked=new Set(),painted=[],triOnly=false
function stopFace(){
 pickingFaces=false;picked.clear()
 for(const g of painted)removeObj(g)
 painted=[];$('facebar').hidden=true
}
function pickFace(e){
 const o=get(focus),g=objects.get(focus)
 if(!o?.asset||!g)return stopFace()
 hit(e)
 const r=ray.intersectObject(g,true)[0]
 if(!r)return
 const mesh=r.object,idx=g.children[0].children.indexOf(mesh),f=r.faceIndex
 const region=triOnly?[f]:faceSets(mesh.geometry,true).find(a=>a.includes(f))
 const remove=picked.has(idx+'-'+f)
 for(let i of region)remove?picked.delete(idx+'-'+i):picked.add(idx+'-'+i)
 for(const g of painted)removeObj(g)
 painted=[]
 g.children[0].children.forEach((m,i)=>{
  let ids=[...picked].filter(k=>k.startsWith(i+'-')).map(k=>+k.split('-')[1])
  if(!ids.length)return
  let geo=m.geometry.clone();geo.setIndex(ids.flatMap(j=>[3*j,3*j+1,3*j+2]))
  let mat=new T.MeshBasicMaterial({color:0xfa8e34,transparent:true,opacity:.82,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
  mat.userData.tmp=true
  const hl=new T.Mesh(geo,mat);hl.matrixAutoUpdate=false;hl.matrix.copy(m.matrixWorld);scene.add(hl);painted.push(hl)
 })
 $('paintCount').textContent=picked.size+' 个三角面';draw()
}
function finishFace(){
 let o=get(focus),yes=[],no=[]
 o.parts.forEach((r,i)=>{
  const list=r.faces||Array.from({length:assets.get(o.asset).parts[r.key].geometry.attributes.position.count/3},(_,v)=>v)
  const y=[],n=[];list.forEach((f,j)=>(picked.has(i+'-'+j)?y:n).push(f))
  if(y.length)yes.push({key:r.key,faces:y})
  if(n.length)no.push({key:r.key,faces:n})
 })
 if(!yes.length||!no.length)return note('请只选中需要拆出的部分')
 stopFace();replaceByGroup([o],[sliced(o,yes,o.name+' · 选中'),sliced(o,no,o.name+' · 其余')],'选面拆出')
}


