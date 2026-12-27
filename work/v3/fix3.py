exec(open('v3/bridge.py').read().split("use('../outputs")[0])
use('v3/build.py',[("materials=read('materials.js')",'''mesh=mesh.replace(" return root\\\\n}".replace("\\\\\\\\n","\\\\n"),""" if((k==='sectional'||k==='coupe'||k==='dispenser'||o.src==='家具库'&&['sofa','chair','bench'].includes(k))&&local.children.length){
   const box=new T.Box3().setFromObject(local,true),sz=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3())
   const sy=o.h/sz.y,sx=o.w/sz.x,sd=o.d/sz.z
   const swap=Math.abs(Math.sin(local.rotation.y))>.5
   local.scale.multiply(new T.Vector3(swap?sd:sx,sy,swap?sx:sd))
   local.position.set(-p.x*sx,-box.min.y*sy,-p.z*sd)
 }
 return root
}""")
materials=read('materials.js')''')])
use('v3/regression.py',[("Math.abs(size.z-2400)<1","Math.abs(size.z-2400)<1&&Math.abs(size.y-680)<.01")])
use('v3/shapes.js',[("o.finish&&o.finish!=='auto'?palette[o.finish]:u.material","o.finish&&o.finish!=='auto'?surface(o,'wood',opts.style,u.geometry):u.material")])

