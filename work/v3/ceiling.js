// The underside is visible only from inside. The shadow pass sees both sides,
// including during orthographic editing. Derived surfaces never enter project data.
function ceilingFor(items,height){
 const roof=new T.Group()
 roof.name='天花板 · 光影'
 const plaster=new T.MeshStandardMaterial({name:'顶面',color:0xf3eee5,roughness:.94,side:T.BackSide,shadowSide:T.DoubleSide})
 for(const o of items){
  if(o.type!=='floor'||o.off)continue
  const points=o.poly||[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2((o.mirror?-x:x)*o.w,-y*o.d)))
  const face=new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),plaster)
  face.name=roof.name+' · '+o.id
  face.position.set(o.x,height,o.y)
  face.rotation.y=-o.a*rad
  face.castShadow=face.receiveShadow=true
  roof.add(face)
 }
 roof.userData.release=()=>{roof.removeFromParent();roof.children.forEach(c=>c.geometry.dispose());plaster.dispose()}
 return roof
}
function lightThroughWindows(light,center,span,vector){
 light.position.copy(center).addScaledVector(vector,span)
 light.target.position.copy(center)
 light.castShadow=true
 Object.assign(light.shadow.camera,{left:-span*.53,right:span*.53,top:span*.53,bottom:-span*.53,near:span*.01,far:span*2.5})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00014;light.shadow.normalBias=span*.0002
}
function lightHome(s,key,fill,center,span){
 lightThroughWindows(key,center,span,new T.Vector3(-.37,.59,1))
 lightThroughWindows(fill,center,span,new T.Vector3(.18,.72,-1))
 s.add(fill.target)
}
