from pathlib import Path
import subprocess as sp,sys
exec(Path('v3/build.py').read_text('utf8').split("write(v/'core.cjs'")[0])
app=read(out/'app.js')
source=test_header+"""
const assert=require('node:assert/strict')
const doc={...require('../../../outputs/Studio3/seed.json'),sourceType:'dwg'}
setupScene(doc,require('../../../outputs/Studio3/data.json'))
const objects=solveScene(doc).items
const all=()=>objects,hidden=new Set()
const sun=new T.DirectionalLight(0xfff7ea,1.94),side=new T.DirectionalLight(0xe4efff,.6)
const removeObj=o=>o.removeFromParent()
"""+app[app.index('const cams='):app.index('function pose(')]+part('drawings.js').split('function drawingsPanel(')[0]+"""
const copy=JSON.stringify(doc)
const armchair={type:'sofa',id:'QA',name:'单人沙发'}
const source=new T.MeshStandardMaterial({name:'面料',color:0x112233})
const g=new T.BoxGeometry(100,500,150),part={material:source,geometry:g}
assert.equal(assetFinish(armchair,part,'original'),source)
assert.equal(assetFinish(armchair,part,'white'),palette.lac)
assert.equal(surface(armchair,'fabric','original',g),palette.fabric)
assert.equal(surface(armchair,'fabric','white',g),palette.fabric)
const fabrics=new Set()
for(const style of Object.keys(styles)){
 if(schemes[style]){
  const textile=assetFinish(armchair,part,style)
  assert.equal(textile,surface(armchair,'fabric',style,g))
  assert.equal(assetFinish({...armchair,name:'餐椅'},part,style),surface({...armchair,type:'chair'},'fabric',style,g))
  assert.equal(assetFinish({...armchair,finish:'nut'},part,style),palette.nut)
  fabrics.add(textile.color.getHex())
 }
 const model=makeSheetScene(style)
 model.s.updateMatrixWorld(true)
 // View from eye level and from above through the centre of the living room.
 const up=new T.Raycaster(new T.Vector3(5300,1500,8700),new T.Vector3(0,1,0))
 const down=new T.Raycaster(new T.Vector3(5300,9000,8700),new T.Vector3(0,-1,0))
 const hit=up.intersectObject(model.s,true)[0]
 assert(hit&&Math.abs(hit.point.y-2700)<.01 && hit.object.castShadow,'missing opaque ceiling at 2700 mm')
 assert.equal(hit.object.material.shadowSide,T.DoubleSide)
 assert(down.intersectObject(model.s,true)[0].point.y<2600,'ceiling obscures plan')
 assert.equal(model.s.children.filter(o=>o.isDirectionalLight&&o.castShadow).length,2)
 for(const [label,index] of sheetViews){
  const cam=sheetCamera(model,index)
  const frame=new T.Box3(),vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  model.group.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.position.count)return
   assert(o.material)
   frame.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(vp,o.matrixWorld)))
  })
  for(const k of ['x','y','z'])assert(frame.min[k]>-1&&frame.max[k]<1,'out of bounds '+style+label)
  assert(Math.max(frame.max.x,frame.max.y)>.90)
 }
 model.dispose()
 console.log('OK',style,'3 fitted cameras')
}
assert.equal(fabrics.size,3);assert.equal(JSON.stringify(doc),copy)
console.log('OK white/original, upholstery, override, project unchanged')
"""
f=v/'lab'/'check-sheets.cjs'
write(f,source.replace("require('../package/","require('../../package/"))
sys.exit(sp.call(['node',str(f)]))
