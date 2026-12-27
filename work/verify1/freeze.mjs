import fs from 'node:fs'
import * as T from '../package/build/three.module.js'
import {RoundedBoxGeometry} from '../package/examples/jsm/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from '../package/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../package/examples/jsm/libs/meshopt_decoder.module.js'
import {createHash} from 'node:crypto'
const dir='Models/Projects/runfu143/',target='work/verify1/'
const read=f=>fs.readFileSync(f,'utf8')
const app=read('outputs/Studio3/app.js'),core=app.slice(app.indexOf('const tones='),app.indexOf('const tour=['))
const imports=read('work/v3/imports.js').split('function partBox')[0]
const {setupScene,solveScene,parseAsset,assets,glb,build}=new Function('T','GLTFLoader','RoundedBoxGeometry','MeshoptDecoder','draco',core+'\n'+imports+'\nreturn {setupScene,solveScene,parseAsset,assets,glb,build}')(T,GLTFLoader,RoundedBoxGeometry,MeshoptDecoder,null)
globalThis.self=globalThis
const raw=read(dir+'current.json'),doc=JSON.parse(raw)
setupScene(doc,JSON.parse(read(dir+'original/baseline.json')))
const state=solveScene(doc),items=state.items.filter(o=>!o.off&&!o.consumed&&o.type!=='gap')
for(const o of items.filter(o=>o.asset)){
 const buf=fs.readFileSync(dir+'assets/'+o.asset+'.glb')
 const data=await parseAsset(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
 assets.set(o.asset,data)
 console.log(o.id,o.name,[...new Set(data.parts.map(p=>p.material.name))].join('/'))
}
console.log('source',items.length,state.items.length)
const marks=items.map(o=>{let group=build(o),box=new T.Box3().setFromObject(group,true)
 return [o.id,o.name,o.type,o.side,o.face||'',o.a,...[o.x,o.y,o.z,o.w,o.d,o.h].map(Math.round),o.remark||''].join(' ')})
fs.writeFileSync(target+'list.txt',marks.join('\n'))
fs.writeFileSync(target+'scene.json',JSON.stringify({sha256:createHash('sha256').update(raw).digest('hex'),settings:doc.settings,items,labels:doc.textBoxes}))
fs.writeFileSync(target+'scene.glb',Buffer.from(glb(items,{style:'original',ceiling:doc.settings.ceiling})))

