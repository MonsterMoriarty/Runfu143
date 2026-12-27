exec(open('v3/build.py',encoding='utf8').read())
header="""
import * as T from '../package/build/three.module.js'
import {RoundedBoxGeometry} from '../package/examples/jsm/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from '../package/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../package/examples/jsm/libs/meshopt_decoder.module.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const draco=null;globalThis.self=globalThis
"""
write('v3/regression.mjs',header+core+'\n'+part('imports.js')+'\n'+part('revise.js')+"""
async function parse(file){
 const blob=fs.readFileSync('v3/lab/'+file+'.glb')
 assets.set(file,await parseAsset(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)))
 return getImports(file,true)
}
const skp=await parse('sampleback'),src=await parse('sample')
assert.equal(skp.length,3)
assert.equal(src.length,3)
assert.equal(revisionPlan(src,await parse('sample')).same.length,3)
const chair=preset(5,'ch',5500,5000),worktop=preset(2,'top',8000,5000)
const data=await parseAsset(glb([chair,worktop],{style:'white'}))
assets.set('fused',data);data.groups=[{name:'未分组',parts:data.parts.map(p=>({key:p.key}))}]
let both=getImports('fused',true);console.log('unlabelled',both.map(o=>[o.name,o.parts.length]));assert.equal(both.length,2)
let part=sliced(both[0],[both[0].parts[0]],'座板')
assert(part.w>0&&part.h>0)
const s=src.find(o=>/收纳/.test(o.name))
s.w=1560;s.a=90
let r=scaled(s,'w',1,420)
assert(Math.abs(r.x-s.x)<1e-6&&Math.abs(r.y-s.y-210)<1e-6)
let slider=preset(14,'d'),w=preset(16,'w');w.a=90;slider={...slider,...wallSnap(slider,10,30,[w])};perforate([w,slider]);assert.equal(w.holes.length,1)
let seat=preset(11,'ss');seat.w=3900;seat.d=2400
for(const mirror of [true,false]){let m=build({...seat,mirror}),size=new T.Box3().setFromObject(m,true).getSize(new T.Vector3());console.log('coupe',size.toArray());assert(Math.abs(size.x-3900)<1&&Math.abs(size.z-2400)<1&&Math.abs(size.y-680)<.01)}
for(const file of ['current','currentback','catalog']){
 let items=await parse(file)
 console.log('read',file,items.length)
 assert.equal(items.length,file==='catalog'?18:190)
 let doc={extra:items,assets:[file],custom:{},settings:{ceiling:2700},patch:{},remarks:{},design:{},sourceType:'model'}
 validateItems(doc);setupScene(doc,{items:[],zones:[]})
 const after=solveScene(doc)
 assert.equal(after.items.length,items.length)
 const bytes=glb(after.items,{style:'original'})
 fs.writeFileSync('v3/lab/'+file+'-rt.glb',Buffer.from(bytes))
}
console.log('ok')
""")

