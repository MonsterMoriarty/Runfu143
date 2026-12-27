// A real exported/reimported asymmetrical sofa with an independently known world-space reflection plane.
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
const fixture=fs.readFileSync('v3/lab/sofa.glb')
assets.set('sofa',await parseAsset(bytes(fixture)))
const sofa=describe('sofa',assets.get('sofa').parts.map(({key})=>({key})),'Coupé','A')
Object.assign(sofa,{a:90,x:4300,y:7000,w:3010,d:2200,z:130})
function asScene(o,mirror){
 const s=JSON.parse(JSON.stringify({sourceType:'model',extra:[o],assets:[o.asset],custom:{[o.id]:{mirror}},patch:{},settings:{ceiling:2700},remarks:{},design:{}}))
 validateItems(s);setupScene(s,{items:[],zones:[]})
 return solveScene(s).items[0]
}
function points(o){
 const group=build(o,{style:'original'});group.updateMatrixWorld(true)
 const result=[]
 group.traverse(m=>{if(m.isMesh){
  let attr=m.geometry.attributes.position
  for(let i=0;i<attr.count;i++)result.push(new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld))
 }})
 return result
}
function assertFlip(a,b,axis,center){
 const A=points(a),B=points(b)
 assert.equal(A.length,B.length)
 assert(A.length>0)
 for(let i=0;i<A.length;i++){
  const expected=A[i];expected[axis]=center*2-expected[axis]
  if(expected.distanceTo(B[i])>.002)assert.fail('Incorrect reflection for '+a.name+' vertex '+i+': '+B[i].toArray()+' vs '+expected.toArray())
 }
}
const start=asScene(sofa,false),flipped=asScene(sofa,true)
assertFlip(start,flipped,'z',7000)
assertFlip({...start,a:270},{...flipped,a:270},'z',7000)
assert.deepEqual(points(asScene(sofa,false)),points(start))
console.log('OK rotated imported sofa, repeated flip and saved transforms')

// A separated piece must stay exactly where it was on the mirrored mesh.
const first=[flipped.parts[0]],child=sliced(flipped,first,'part')
const srcPiece=points({...flipped,parts:first}),piece=points(child)
assert.equal(piece.length,srcPiece.length)
assert(srcPiece.every((p,i)=>p.distanceTo(piece[i])<.01),'mirror must survive manual split')
console.log('OK mirrored split preserves placement')

const door=preset(13,'door',450,0),wall=preset(16,'wall')
perforate([wall,door])
assertFlip(door,{...door,mirror:true},'x',450)
const upright={...door,vertical:true,w:door.d,d:door.w}
assertFlip(upright,{...upright,mirror:true},'z',0)
function boundsByPiece(o){
 const b=build(o),boxes=[]
 b.updateMatrixWorld(true)
 b.traverse(g=>{if(g.isMesh){const box=new T.Box3().setFromObject(g,true);boxes.push([...box.min.toArray(),...box.max.toArray()].map(Math.round))}})
 return boxes
}
assert.deepEqual(boundsByPiece({...wall,mirror:true}),boundsByPiece(wall))
const coupe=preset(11,'L',1220,630)
assertFlip(coupe,{...coupe,mirror:true},'x',1220)
assertFlip({...coupe,a:90},{...coupe,a:90,mirror:true},'z',630)
console.log('OK doors in two orientations, wall aperture, preset Coupé')
const shape=fs.readFileSync('v3/lab/sofa.glb')
assert.equal(Buffer.compare(shape,fixture),0)
function vtx(o){
 const a=build(o);a.updateMatrixWorld(true)
 let volume=0
 a.traverse(m=>{
  if(!m.isMesh)return
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  const p=g.attributes.position
  for(let i=0;i<p.count;i+=3){
   const [u,v,w]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,i+k).applyMatrix4(m.matrixWorld))
   volume+=u.dot(v.cross(w))/6
  }
 })
 return volume
}
const reflectedBytes=glb([flipped],{style:'original'})
fs.writeFileSync('v3/lab/flip.glb',Buffer.from(reflectedBytes))
assets.set('out',await parseAsset(reflectedBytes))
const after=getImports('out',false)[0]
const origVol=vtx(start)
assert(Math.abs(vtx(after)/origVol-1)<.0001,'export changed face winding')
const average=o=>{const v=points(o);return v.reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(v.length)}
assert(average(after).distanceTo(average(flipped))<.01)
assert(average(after).distanceTo(average(start))>100)
console.log('OK GLB position, handedness and face winding')

