function bytesOfImage(tex){
 if(typeof document==='undefined'||!tex?.image)return
 let img=tex.image,c=document.createElement('canvas');c.width=img.width;c.height=img.height
 if(!c.width||!c.height||c.width*c.height>16777216)return
 let ctx=c.getContext('2d')
 if(tex.isDataTexture&&img.data?.length===c.width*c.height*4)ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data),c.width,c.height),0,0)
 else ctx.drawImage(img,0,0)
 return Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),x=>x.charCodeAt(0))
}
function glb(items,settings={}){
 const json={asset:{version:'2.0',generator:'Studio 3'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
 const blobs=[],matIndex=new Map(),maps=new Map()
 let len=0
 function bv(array){
  const data=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
  const i=json.bufferViews.push({buffer:0,byteOffset:len,byteLength:data.length})-1
  blobs.push(data);len+=data.length
  if(len%4){let pad=new Uint8Array(4-len%4);blobs.push(pad);len+=pad.length}
  return i
 }
 function accessor(arr,type){
  const n=type==='VEC3'?3:type==='VEC2'?2:1
  const a={bufferView:bv(arr),type,count:arr.length/n,componentType:n===1?5125:5126}
  if(n===3){
   a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x)
   for(let i=0;i<arr.length;i++){let v=arr[i];if(!Number.isFinite(v))throw Error('无效顶点');a.min[i%3]=Math.min(a.min[i%3],v);a.max[i%3]=Math.max(a.max[i%3],v)}
  }
  return json.accessors.push(a)-1
 }
 function material(m){
  if(matIndex.has(m))return matIndex.get(m)
  const p={baseColorFactor:[...m.color.toArray(),m.opacity],metallicFactor:m.metalness??0,roughnessFactor:m.roughness??.78}
  if(m.map){
    if(!maps.has(m.map)){
      const data=bytesOfImage(m.map)
      if(data){
        const i=(json.images??=[]).push({bufferView:bv(data),mimeType:'image/png'})-1
        maps.set(m.map,(json.textures??=[]).push({source:i})-1)
      }
    }
    if(maps.has(m.map))p.baseColorTexture={index:maps.get(m.map)}
  }
  const id=json.materials.push({name:m.name||'饰面',pbrMetallicRoughness:p,doubleSided:m.side===T.DoubleSide,alphaMode:m.transparent?'BLEND':m.alphaTest?'MASK':'OPAQUE'})-1
  matIndex.set(m,id);return id
 }
 for(let o of items){
  if(o.off||o.consumed||o.type==='gap')continue
  const root=build(o,settings),parts=new Map()
  root.position.setScalar(0);root.updateMatrixWorld(true)
  root.traverse(t=>{
   if(!t.isMesh)return
   const m=t.material
   if(!parts.has(m))parts.set(m,{p:[],n:[],i:[],u:[],seen:new Map()})
   let q=parts.get(m),g=t.geometry.applyMatrix4(t.matrixWorld)
   let p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index,keys=[]
   for(let i=0;i<p.count;i++){
    let a=[p.getX(i)/1000,p.getY(i)/1000,p.getZ(i)/1000,n.getX(i),n.getY(i),n.getZ(i)]
    if(uv&&m.map){const st=new T.Vector2(uv.getX(i),uv.getY(i));m.map.updateMatrix();st.applyMatrix3(m.map.matrix);a.push(st.x,m.map.flipY?1-st.y:st.y)}
    let key=a.map((v,j)=>Math.round(v*(j<3?1e7:1e5))).join()
    if(!q.seen.has(key)){
     q.seen.set(key,q.p.length/3);q.p.push(...a.slice(0,3));q.n.push(...a.slice(3,6));q.u.push(a[6]??0,a[7]??0)
    }
    keys.push(q.seen.get(key))
   }
   const reverse=t.matrixWorld.determinant()<0
   for(let i=0;i<(idx?idx.count:p.count);i+=3){
    let a=keys[idx?idx.getX(i):i],b=keys[idx?idx.getX(i+1):i+1],c=keys[idx?idx.getX(i+2):i+2]
    if(a!==b&&a!==c&&b!==c)q.i.push(a,reverse?c:b,reverse?b:c)
   }
   g.dispose()
  })
  const primitives=[]
  for(const [m,q] of parts){
   if(!q.i.length)continue
   const attrs={POSITION:accessor(new Float32Array(q.p),'VEC3'),NORMAL:accessor(new Float32Array(q.n),'VEC3')}
   if(m.map)attrs.TEXCOORD_0=accessor(new Float32Array(q.u),'VEC2')
   primitives.push({attributes:attrs,indices:accessor(new Uint32Array(q.i),'SCALAR'),material:material(m)})
  }
  if(!primitives.length)throw Error('请检查空对象 '+o.id+' '+o.name)
  const name=o.id+' · '+o.name
  json.scenes[0].nodes.push(json.nodes.length)
  json.nodes.push({name,translation:[o.x/1000,o.z/1000,o.y/1000],mesh:json.meshes.push({name,primitives})-1,extras:{id:o.id,source:o.src,room:o.room,category:o.cat,height_mm:o.h,ceiling_mm:settings.ceiling||2700,kind:o.type,remark:o.remark||'',front:o.face,finish:o.finish,leaves:o.leaves,wallIds:o.hosts}})
 }
 if(!json.nodes.length)throw Error('请先添加对象')
 json.buffers=[{byteLength:len}]
 let txt=new TextEncoder().encode(JSON.stringify(json)),size=(txt.length+3)&~3
 const buf=new ArrayBuffer(28+len+size),u=new DataView(buf),bytes=new Uint8Array(buf)
 ;[0x46546c67,2,buf.byteLength,size,0x4e4f534a].forEach((x,i)=>u.setUint32(i*4,x,true))
 bytes.fill(32,20,20+size);bytes.set(txt,20)
 u.setUint32(size+20,len,true);u.setUint32(size+24,0x004e4942,true)
 let off=size+28;for(const chunk of blobs){bytes.set(chunk,off);off+=chunk.length}
 return buf
}
// Non-destructive face subsets reference immutable source geometry in the project.
function partsOf(o){
 const a=assets.get(o.asset);if(!a)throw Error('缺少原件 '+o.name)
 return o.parts.map(r=>{
  const p=a.parts[r.key]
  let g=p.geometry
  if(r.faces){
   const sub=new T.BufferGeometry()
   for(const attr of ['position','normal','uv'])if(g.attributes[attr])sub.setAttribute(attr,g.attributes[attr])
   sub.setIndex(r.faces.flatMap(t=>[3*t,3*t+1,3*t+2]))
   g=sub.toNonIndexed()
  }else g=g.clone()
  g.translate(-o.center[0],-o.center[1],-o.center[2])
  return {key:r.key,material:p.material,geometry:g}
 })
}


