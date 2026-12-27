from pathlib import Path
exec(Path('render.py').read_text('utf8').replace("'cut.glb' if cut else '../outputs/润府143.glb'","cut+'.glb'"))
out=Path('../outputs/材质对照');out.mkdir(exist_ok=True)
for k,label in [('walnut','01-胡桃暖石'),('light','02-浅橡奶白'),('mist','03-雾绿浅木')]:
 sc,cam=start(k)
 sc.cycles.samples=32
 for m in b.data.materials:
  if m.name not in ('nut','oak','walFloor','oakFloor','basalt','stone'):continue
  nt=m.node_tree
  principled=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
  inp=principled.inputs['Base Color']
  col=inp.default_value[:]
  floor=m.name.endswith('Floor')
  stone=m.name in ('stone','basalt')
  tex=nt.nodes.new('ShaderNodeTexCoord')
  vec=nt.nodes.new('ShaderNodeVectorMath');vec.operation='MULTIPLY'
  vec.inputs[1].default_value=(1,1,1) if stone else (21,1,1) if floor else (24,24,.8)
  nt.links.new(tex.outputs['Object'],vec.inputs[0])
  noise=nt.nodes.new('ShaderNodeTexNoise')
  noise.inputs['Scale'].default_value=3.8;noise.inputs['Detail'].default_value=4;noise.inputs['Distortion'].default_value=.6
  nt.links.new(vec.outputs[0],noise.inputs[0])
  ramp=nt.nodes.new('ShaderNodeValToRGB')
  for e,q,w in zip(ramp.color_ramp.elements,(.30,.69),(.6,1.3) if not stone else (.8,1.2)):
   e.position=q;e.color=tuple(x*w for x in col[:3])+(1,)
  nt.links.new(noise.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],inp)
 view(label+'-餐厨',(7.77,6.58,1.61),(6.07,2.62,1.05),lens=20,wh=(2048,1320))
 view(label+'-全屋',(12.15,16.7,25.7),(7.55,6.0,1.22),20.2,wh=(2200,1740))


