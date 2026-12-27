from pathlib import Path
exec(Path(__file__).with_name('base.py').read_text('utf8'))
args=sys.argv[1:]
final='final' in args
styled='style' in args
dest=project/'outputs/润府143-日夜方案'
out=dest/'白模' if final else folder/'test'
out.mkdir(exist_ok=True)
load('angles')
sc.render.engine='CYCLES'
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.refresh_devices()
for d in p.devices:d.use=d.type=='OPTIX'
sc.cycles.device='GPU' if any(d.use for d in p.devices) else 'CPU'
print('ENGINE',sc.cycles.device,len(M),flush=True)
sc.cycles.samples=24 if final else 5
sc.cycles.use_denoising=True
sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=2
sc.cycles.transparent_max_bounces=18;sc.cycles.sample_clamp_indirect=4
sc.cycles.adaptive_threshold=.028 if final else .1
sc.render.resolution_percentage=100;sc.render.use_persistent_data=True
sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.67
sc.world=b.data.worlds.new('白模天光');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,1,1,1);bg.inputs[1].default_value=2.35
def light(name,xyz,power,size,direction=(0,0,-1),width=None,kind='AREA'):
 data=b.data.lights.new(name,kind);lamp=b.data.objects.new(name,data);sc.collection.objects.link(lamp)
 lamp.location=(xyz[0],-xyz[1],xyz[2]);lamp.rotation_euler=Vector((direction[0],-direction[1],direction[2])).to_track_quat('-Z','Y').to_euler()
 data.energy=power
 if kind=='AREA':
  data.shape='RECTANGLE' if width else 'DISK';data.size=size
  if width:data.size_y=width
  data.specular_factor=0
 elif kind=='SUN':data.angle=size
 lamp.visible_camera=False;lamp.visible_glossy=False
 return lamp
light('斜阳',(3,16,7),2.27,.2,(.51,-1,-.53),kind='SUN')
for x,y,w in [(5.14,11.8,3.6),(7.6,11.8,1.2),(9.4,11.8,2.08),(5.37,.88,1.42),(7.58,.88,.75)]:
 light('窗光',(x,y,1.64),w*63,w,(0,-1 if y>2 else 1,-.09),2)
for x,y,pow,size in [(2.46,5.47,46,1.35),(4,6.1,28,1.4),(6.32,4.9,82,1.9),(6.4,2.28,87,2.1),(5.4,8.4,85,2.7),(9.36,7.82,57,1.6),(9.7,10.21,42,1.4),(7.56,10.84,10,.66),(8.44,5.64,22,1.3)]:
 light('模型散射补光',(x,y,2.657),pow,size)
def clay(n,v):
 m=b.data.materials.new(n);m.use_nodes=True
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(v,v,v,1);bs.inputs['Roughness'].default_value=.87
 a=nt.nodes.new('ShaderNodeAmbientOcclusion');a.samples=4;a.inputs['Distance'].default_value=.18;a.inputs['Color'].default_value=(v,v,v,1)
 a.inputs['Distance'].default_value=.14;nt.links.new(a.outputs['Color'],bs.inputs['Base Color'])
 return m
white=clay('白模',.73); mid=clay('白模中灰',.51);edge=clay('白模阴线',.32);shadow=clay('白模凹位',.156);stone=clay('白模地面',.54)
glass=b.data.materials.new('白模透视');glass.use_nodes=True
nt=glass.node_tree;t=nt.nodes.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=(.965,.965,.965,1)
nt.links.new(t.outputs[0],nt.nodes.get('Material Output').inputs[0])
slots={k:[m.name for m in o.data.materials] for k,o in M.items()}
for k,o in M.items():
 for j,m in enumerate(list(o.data.materials)):
  n=m.name
  mat=white
  if k=='slab':mat=stone
  elif n.startswith('glass') or '玻璃' in n or '水体' in n:mat=glass
  elif n in ('steel','trim','mirror') or '缝线' in n:mat=edge
  elif n in ('screen','shade') or '眼鼻' in n:mat=shadow
  elif n in ('solid','water') or k in ['8F4','902','904','906','534','383'] or '底座' in n:mat=mid
  o.data.materials[j]=mat
ceiling.data.materials[0].node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(.75,.75,.75,1)
chair='N85be7e14e8f1'
M[chair].location.z+=.100
if Path('fit.py').exists():load('fit')
else:
 def pose(n):M['534'].location.y=.9 if n=='06' else 0
cams={}
for name,(loc,tgt,lens,aspect,shift) in views.items():
 data=b.data.cameras.new(name);cam=b.data.objects.new(name,data);sc.collection.objects.link(cam)
 cam.location=(loc[0],-loc[1],loc[2]);cam.rotation_euler=(Vector((tgt[0],-tgt[1],loc[2]))-cam.location).to_track_quat('-Z','Y').to_euler()
 data.lens=lens;data.clip_start=.012;data.clip_end=500;data.shift_y=shift;data.sensor_fit='HORIZONTAL'
 if name in ['06f','06m']:
  data.type='ORTHO';data.ortho_scale=8.346 if name=='06f' else 1.98
  cam.rotation_euler=(0,0,0);data.clip_start=loc[2]-2.021
 cams[name]=cam
if Path('validation.py').exists():load('validation')

names=chosen.copy();names.insert(names.index('06')+1,'06a')
def file(n):return '%02d-'%(names.index(n)+1)+titles[n]+'.png'
if styled:load('design')
keys=chosen if 'set' in args else [n for n in args if n in views]
for tag in (['日景','夜景'] if 'both' in args else ['夜景'] if 'night' in args else ['日景']) if styled else ['白模']:
 if styled:time_of_day(tag)
 if final:out=dest/tag
 if styled and 'save' in args:
  pose('07');sc.camera=cams['07'];sc.render.resolution_x=1800;sc.render.resolution_y=1202
  sc.render.filepath='//'+tag
  b.context.preferences.filepaths.save_version=0
  b.ops.file.pack_all()
  b.ops.wm.save_as_mainfile(filepath=str(folder/(tag+'.blend')),compress=True)
 for name in keys:
  aspect=views[name][3]
  pose(name)
  sc.camera=cams[name]
  res=(1800 if styled else 2000) if final else 744
  sc.render.resolution_x=round(res*min(1,aspect))
  sc.render.resolution_y=round(res/max(1,aspect))
  sc.render.filepath=str(out/(file(name) if final else tag+name+'.png'))
  b.ops.render.render(write_still=True)
print('DONE',len(sc.objects),flush=True)
