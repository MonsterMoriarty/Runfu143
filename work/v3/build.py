from pathlib import Path
import json
v=Path('v3')
out=Path('../outputs/Studio3')
def read(f):return Path(f).read_text('utf8')
def part(f):return read(v/f)
def write(f,t):Path(f).write_text(t,'utf8')
def cut(s,a,b,t):i=s.index(a);return s[:i]+t+s[s.index(b,i+len(a)):]
def replace(s,a,b):
 assert a in s,a
 return s.replace(a,b)
mesh=read('mesh.js').split('// Binary glTF')[0]
mesh=cut(mesh," if(k==='floor'||k==='wall'||k==='corner'){"," }else if(k==='glass'||k==='screen'){",part('shapes.js').rstrip()[:-1]+""" }else if(k==='floor'||k==='wall'||k==='corner'){
 let m=k==='floor'?'floor':k==='wall'?'wall':'wood'
 if(o.poly)poly(0,h,m);else body(0,h,m)
""")
mesh=mesh.replace('let w=o.w,d=o.d,h=o.h,k=o.type','let w=o.w,d=o.d,h=o.h,k=o.type').replace("'coffee','bench'","'coffee','bench','dispenser'")
mesh=mesh.replace("u=o.turn?Math.min(486,w*.9):Math.min(486,w),v=o.turn?Math.min(488,d*.9):Math.min(488,d)","u=o.turn?Math.min(486,w*.9):w,v=o.turn?Math.min(488,d*.9):d")
mesh=mesh.replace("B(0,d*.42,0,w*.975,d*.19,h*.985","B(0,d*.38,0,w*.975,d*.19,h*.985")
mesh=replace(mesh,"w,d*.65,h*.16,'fabric',72)","w,d*.65,h*.16,Object.hasOwn(schemes,opts.style)&&(!o.finish||o.finish==='auto')?'linen':'fabric',72)")
mesh=mesh.replace(' return root\n}',""" if((k==='sectional'||k==='coupe'||k==='dispenser'||o.src==='家具库'&&['sofa','chair','bench'].includes(k))&&local.children.length){
   const box=new T.Box3().setFromObject(local,true),sz=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3())
   const sy=o.h/sz.y,sx=o.w/sz.x,sd=o.d/sz.z
   const swap=Math.abs(Math.sin(local.rotation.y))>.5
   local.scale.multiply(new T.Vector3(swap?sd:sx,sy,swap?sx:sd))
   local.position.set(-p.x*sx,-box.min.y*sy,-p.z*sd)
 }
 return root
}""")
materials=cut(read('materials.js'),'const styles=','const combinations=','')
materials=materials.replace('function surface(','function baseSurface(')
materials=materials.replace("if(!style||style==='white'||m==='glass')return palette[m]","if(!style||style==='white'||m==='glass'||m==='mirror'||style==='original'&&(!o.finish||o.finish==='auto'))return palette[m]")
materials+="\npalette.mirror=new T.MeshStandardMaterial({name:'mirror',color:0x96b5bf,metalness:.45,roughness:.13});\n"
materials+=part('palettes.js')+'\n'
semantic=read('semantic.js').replace('function solveScene(s)','function resolveV2(s)').replace("let protectedPart=['墙柱'","let protectedPart=original.type==='asset'||['墙柱'")
semantic=semantic.replace("const role=aliases.find","const role=aliases.find").replace("if(k!==o.type)","if(k!==o.type)").replace("if(!protectedPart&&","if(!protectedPart&&")
semantic=semantic.replace(" if(!txt||o.off)continue"," if(!txt||o.off)continue\n if(original.type==='asset'){o.relation='原件已保留 · 备注不改变原始网格';continue}")
core='\n'.join([mesh,materials,semantic,part('kernel.js'),part('clearances.js'),part('io.js'),part('ceiling.js')])
test_header="const T=require('../package/build/three.cjs');\n"+read('generate.cjs').split('const RoundedBoxGeometry=')[1].split('const tones=')[0].join(['const RoundedBoxGeometry=','\n'])+core+'\n'
write(v/'core.cjs',test_header+part('qa.cjs'))
write(v/'movement.cjs',test_header+part('movement.spec.js'))
if (v/'page.py').exists():
 exec(part('page.py'))

