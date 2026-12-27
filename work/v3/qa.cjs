const assert=require('assert'),fs=require('fs')
const user={...require('./backup/current.json'),sourceType:'dwg'},dwg=require('../data.json')
setupScene(user,dwg)
const state=solveScene(user)
const active=state.items.filter(o=>!o.off)
console.log('objects',active.length,active.filter(o=>o.clash||o.review||o.warning).map(o=>[o.id,o.name,o.review,o.warning]))
console.log(active.filter(o=>o.remark).map(o=>o.id+' '+o.name+' '+o.type+' '+o.h))
for(const o of active){
 if(o.type==='gap')continue
 const g=build(o),b=new T.Box3().setFromObject(g,true)
 assert(!b.isEmpty(),o.id)
}
const sample=[preset(16,'wall',0,0),preset(13,'door',0,0),preset(0,'cabinet',500,1400)]
perforate(sample)
assert.equal(sample[0].holes[0][0],-450)
const move=wallSnap(sample[2],400,397,sample)
assert.equal(move.y,380)
sample[1].x=630;perforate(sample);assert.equal(sample[0].holes[0][0],180)
sample[1].off=true;perforate(sample);assert.equal(sample[0].holes.length,0)
sample[1].off=false;perforate(sample)
for(let k of ['hinge','sliding'])for(let m of ['solid','glass','louver'])assert(build({...sample[1],swing:k,panel:m}).children[0].children.length>3)
for(let k of ['pane','horizontal','vertical','casement'])assert(build({...preset(15,'test'),windowKind:k}).children[0].children.length>3)
let cp=preset(11,'coupe')
assert.deepEqual(scaled({...cp,a:0},'w',1,300),{x:150,y:0,w:3610})
function save(file,items,style='white'){fs.writeFileSync('v3/lab/'+file+'.glb',Buffer.from(glb(items,{style,ceiling:2700})))}
save('sample',sample)
save('current',active)
save('walnut',active,'walnut')
save('sofa',[cp],'light')
save('catalog',presets.map((p,i)=>preset(i,'p'+i,i%5*4050,Math.floor(i/5)*3300)),'light')
fs.writeFileSync('v3/lab/active.json',JSON.stringify(active))

let records=[],arr=[]
for(let o of active){
 let r=build(o);r.updateMatrixWorld(true)
 r.traverse(t=>{
  if(!t.isMesh)return
  let g=t.geometry.applyMatrix4(t.matrixWorld)
  if(g.index)g=g.toNonIndexed()
  let a=g.attributes.position.array
  arr.push(Buffer.from(a.buffer));records.push([o.id,t.material.name,a.length])
 })
}
fs.writeFileSync('v3/lab/parts.bin',Buffer.concat(arr))
fs.writeFileSync('v3/lab/parts.json',JSON.stringify(records))

