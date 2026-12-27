import bpy as b, sys,math,os,json,random
from mathutils import Vector, Euler
from pathlib import Path
base=Path(__file__).resolve().parent
os.chdir(base)
args=sys.argv[1:]
final='final' in args
save='save' in args
out=base.parent.parent/'outputs'/'老钱风实景预览' if final else base/('white' if 'white' in args else 'draft')
out.mkdir(exist_ok=True)
def load(path):
 exec(Path(path).read_text('utf8'),globals())
load('../v3/ceiling.py')
load('cameras.py')
scene=json.loads(Path('scene.json').read_text('utf8'))
items={item['id']:item for item in scene['items']}
random.seed(143)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(base/'scene.glb'))
sc=b.context.scene
src={o.get('id'):o for o in sc.objects if o.type=='MESH'}
assert set(src)==set(items),(set(src)-set(items),set(items)-set(src))
roofs=add_ceilings(sc)
assert len(roofs)==1 and all(f.normal.z<-.99 for f in roofs[0].data.polygons)
sc.render.engine='CYCLES'
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.refresh_devices()
for d in p.devices:d.use=d.type=='OPTIX'
sc.cycles.device='GPU' if any(d.use for d in p.devices) else 'CPU'
print('ENGINE',sc.cycles.device,len(src),len(roofs),[(d.name,d.use) for d in p.devices])
sc.cycles.samples=96 if final else (12 if 'white' in args else 6)
sc.cycles.use_denoising=True;sc.cycles.max_bounces=9;sc.cycles.diffuse_bounces=5;sc.cycles.glossy_bounces=4
sc.cycles.transparent_max_bounces=20
sc.cycles.sample_clamp_indirect=6
sc.cycles.adaptive_threshold=.025 if final else .08
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=b.data.worlds.new('天光');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.82,.91,1,1);bg.inputs[1].default_value=2.4
def light(name,xyz,power,size,col=(1,.869,.718),direction=(0,0,-1),width=None,kind='AREA'):
 data=b.data.lights.new(name,kind);lamp=b.data.objects.new(name,data);sc.collection.objects.link(lamp)
 lamp.location=(xyz[0],-xyz[1],xyz[2]);lamp.rotation_euler=Vector((direction[0],-direction[1],direction[2])).to_track_quat('-Z','Y').to_euler()
 data.energy=power;data.color=col
 if kind=='AREA':
  data.shape='RECTANGLE' if width else 'DISK';data.size=size
  if width:data.size_y=width
  data.specular_factor=0
 elif kind=='SUN': data.angle=size
 else:data.shadow_soft_size=size
 lamp.visible_camera=False;lamp.visible_glossy=False
 return lamp
light('斜阳',(3,16,7),3.1,.075,(1,.827,.63),(.38,-1,-.57),kind='SUN')
for x,y,w in [(5.14,11.8,3.6),(7.6,11.8,1.2),(9.4,11.8,2.08),(5.37,.88,1.42),(7.58,.88,.75)]:
 light('窗光',(x,y,1.64),w*85,w,(.87,.94,1),(0,-1 if y>2 else 1,-.09),2)
for x,y,pow in [(2.46,5.55,47),(4,6.1,28),(6.32,4.9,72),(6.4,2.28,65),(5.4,8.4,62),(9.36,7.82,56),(9.7,10.21,43),(7.56,10.84,9),(8.44,5.64,22)]:
 light('柔光',(x,y,2.665),pow,1.68 if x!=7.56 else .65)
for m in list(b.data.materials):
 if m.name.startswith('glass') or '玻璃' in m.name or '水体' in m.name:
  nt=m.node_tree;tr=nt.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.94,.98,.99,1);nt.links.new(tr.outputs[0],next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
for file in ['surfaces.py','fitout.py']:
 if 'white' not in args and Path(file).exists():load(file)
sc.view_settings.exposure=-1.45 if 'white' in args else -.56
cameras={}
for name,(loc,tgt,lens,aspect,shift) in views.items():
 data=b.data.cameras.new(name);cam=b.data.objects.new(name,data);sc.collection.objects.link(cam)
 cam.location=(loc[0],-loc[1],loc[2]);cam.rotation_euler=(Vector((tgt[0],-tgt[1],loc[2]))-cam.location).to_track_quat('-Z','Y').to_euler()
 data.lens=lens;data.clip_start=.02;data.clip_end=500;data.shift_y=shift;data.sensor_fit='HORIZONTAL'
 cameras[name]=cam
if save:
 sc.camera=cameras['L13'];sc.render.resolution_x=2160;sc.render.resolution_y=1532
 sc.cycles.samples=128
 sc.render.filepath='//室内渲染'
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(out/'润府143-老钱风.blend'),compress=True)
for name in list(views) if 'all' in args else args:
 if name not in views:continue
 aspect=views[name][3]
 sc.camera=cameras[name]
 res=(2160 if final else (1232 if 'white' in args else 696))
 sc.render.resolution_x=round(res*min(1,aspect))
 sc.render.resolution_y=round(res/max(1,aspect))
 sc.render.filepath=str(out/(name+'.png'))
 b.ops.render.render(write_still=True)
print('DONE',len(sc.objects))



