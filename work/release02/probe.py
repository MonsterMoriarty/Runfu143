import bpy as b,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=1;s.cycles.use_denoising=False;s.render.resolution_x=1056;s.render.resolution_y=528
b.ops.object.camera_add(location=(0,0,0));s.camera=b.context.object
s.camera.data.type='PANO';s.camera.data.panorama_type='EQUIRECTANGULAR'
s.camera.rotation_euler.x=1.5707963
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True
g=s.world.node_tree
t=g.nodes.new('ShaderNodeTexEnvironment')
g.links.new(t.outputs[0],g.nodes.get('Background').inputs[0])
for name,e in [('modern_buildings_2',1.0),('modern_buildings_night',.1)]:
 t.image=b.data.images.load(str(Path.cwd()/(name+'.exr')))
 g.nodes.get('Background').inputs[1].default_value=e
 s.render.filepath=str(Path.cwd()/(name+'.png'))
 b.ops.render.render(write_still=True)
