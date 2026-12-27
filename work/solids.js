let records=[],arr=[]
for(let o of db.items){
 let r=build(o);r.updateMatrixWorld(true)
 r.traverse(t=>{
  if(!t.isMesh)return
  let g=t.geometry.applyMatrix4(t.matrixWorld)
  if(g.index)g=g.toNonIndexed()
  let a=g.attributes.position.array
  arr.push(Buffer.from(a.buffer));records.push([o.id,t.material.name,a.length])
 })
}
fs.writeFileSync('parts.bin',Buffer.concat(arr))
fs.writeFileSync('parts.json',JSON.stringify(records))
