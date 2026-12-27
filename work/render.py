import bpy as b, sys,math,os
from mathutils import Vector
from pathlib import Path
opt=sys.argv[1:]
preview='test' in opt
out=Path('../outputs/视图');out.mkdir(exist_ok=True)
def start(cut=False):
 b.ops.wm.read_factory_settings(use_empty=True)
 b.ops.import_scene.gltf(filepath=str(Path('cut.glb' if cut else '../outputs/润府143.glb').resolve()))
 sc=b.context.scene
 sc.render.engine='CYCLES'
 p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.refresh_devices()
 for d in p.devices:d.use=d.type=='OPTIX'
 sc.cycles.device='GPU' if any(d.use for d in p.devices) else 'CPU'
 sc.cycles.samples=6 if preview else 32
 sc.cycles.use_denoising=True
 sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3;sc.cycles.transparent_max_bounces=8
 sc.cycles.use_fast_gi=True;sc.cycles.ao_bounces=2
 sc.render.resolution_percentage=100
 sc.render.image_settings.file_format='PNG'
 sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.world=b.data.worlds.new('Sky');sc.world.use_nodes=True
 bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.83,.90,1,1);bg.inputs[1].default_value=.87
 sc.world.light_settings.distance=.82;sc.world.light_settings.ao_factor=.64
 for o in sc.objects:
  if o.type!='MESH':continue
  if o.get('category')=='墙柱' or o.get('category')=='楼板':
   be=o.modifiers.new('Chamfer','BEVEL');be.width=.002;be.segments=2;be.harden_normals=True
  if o.get('category')=='隔断':o.visible_shadow=False
 for m in b.data.materials:
  if m.name.startswith('glass'):
   nt=m.node_tree;tr=nt.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.79,.89,.91,1);nt.links.new(tr.outputs[0],next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
 b.ops.object.light_add(type='SUN',location=(3,-5,14))
 sun=b.context.object;sun.data.energy=2.25;sun.data.angle=math.radians(19);sun.data.color=(1,.946,.85)
 sun.rotation_euler=Vector((.42,-.52,-1)).to_track_quat('-Z','Y').to_euler()
 b.ops.object.light_add(type='AREA',location=(5,-6,10))
 area=b.context.object;area.data.shape='DISK';area.data.size=12;area.data.energy=670
 b.ops.object.camera_add();cam=b.context.object;sc.camera=cam
 return sc,cam
def view(name,loc,target,sz=0,lens=24,wh=(2000,1450)):
 cam.location=(loc[0],-loc[1],loc[2]);cam.rotation_euler=(Vector((target[0],-target[1],target[2]))-cam.location).to_track_quat('-Z','Y').to_euler()
 if sz:cam.data.type='ORTHO';cam.data.ortho_scale=sz
 else:cam.data.type='PERSP';cam.data.lens=lens
 cam.data.clip_start=.025
 sc.view_settings.exposure=.45 if not sz else .1
 sc.render.resolution_x=wh[0]//(2 if preview else 1);sc.render.resolution_y=wh[1]//(2 if preview else 1)
 sc.render.filepath=str((Path(name+'.png') if preview else out/(name+'.png')).resolve())
 b.ops.render.render(write_still=True)
if 'cut' in opt:
 sc,cam=start(False)
 view('01-全屋轴测',(12.15,16.7,25.7),(7.55,6.0,1.22),20.2,wh=(2200,1740))
 view('02-正投影',(7.48,5.83,24),(7.48,5.83,0),16.2,wh=(2160,1720))
 view('03-卫浴衣帽间',(10.75,6.6,14),(11.75,3.15,1.18),8.15,wh=(1960,1470))
if 'full' in opt:
 sc,cam=start()
 view('04-全高反向轴测',(1,-5,19),(7.5,6.2,1.12),20.1,wh=(2200,1800))
 view('05-客厅望向餐厨',(7.995,10.165,1.67),(5.53,6.85,1.04),lens=19,wh=(2048,1320))
 view('06-岛台与厨房',(7.77,6.58,1.61),(6.07,2.62,1.05),lens=20,wh=(2048,1320))
 view('07-主卧',(10.89,8.81,1.57),(13.83,7.05,.98),lens=19,wh=(2048,1320))
 view('08-书房',(9.1,7.33,1.58),(10.13,10.56,1.10),lens=20,wh=(2048,1320))

