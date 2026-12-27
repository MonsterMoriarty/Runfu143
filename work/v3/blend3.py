exec(open('v3/render3.py',encoding='utf8').read().split("if 'cut' in opt:")[0])
import json
sc,cam=start()
sc.unit_settings.system='METRIC';sc.unit_settings.length_unit='MILLIMETERS'
sc.render.filepath='//render_'
sc.render.resolution_x=2160;sc.render.resolution_y=1620
# Rebuild quads within planar regions only, preserve hard corners and borders
import bmesh
for o in sc.objects:
 if o.type!='MESH':continue
 bm=bmesh.new();bm.from_mesh(o.data)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.0000005)
 bm.normal_update()
 flat=[e for e in bm.edges if e.is_manifold and not e.seam and e.link_faces[0].material_index==e.link_faces[1].material_index and e.calc_face_angle() < .00012]
 if flat:bmesh.ops.dissolve_edges(bm,edges=flat,use_verts=False,use_face_split=False)
 bm.to_mesh(o.data);bm.free();o.data.update()
db=json.loads(Path('v3/lab/active.json').read_text('utf8'))
items={i['id']:i for i in db}
coll={}
def group(name):
 if name not in coll:
  c=b.data.collections.new(name);sc.collection.children.link(c);coll[name]=c
 return coll[name]
for o in list(sc.objects):
 if o.type=='MESH':
  if o.name.startswith('天花板'):continue
  item=items[o.name.split(' · ')[0]]
  n=item['room'] if item['room']!='建筑' else item['cat']
  o['源图']=item.get('src','DWG 洞口墙段');o['层高毫米']=2700;o['竖向']='层高 2700' if item['type']=='wall' and item['h']==2700 else '示意，待复核';o['毫米 X / Y']=[item['x'],item['y']]
 else:n='照明及机位'
 for cc in list(o.users_collection):cc.objects.unlink(o)
 group(n).objects.link(o)
def place(camera,loc,tgt,size):
 camera.location=(loc[0],-loc[1],loc[2]);camera.rotation_euler=(Vector((tgt[0],-tgt[1],tgt[2]))-camera.location).to_track_quat('-Z','Y').to_euler()
 camera.data.type='ORTHO' if size else 'PERSP'
 camera.data.ortho_scale=size or 1;camera.data.lens=20
place(cam,(12.15,16.7,25.7),(7.55,6.0,1.22),20.2)
cam.name='全屋轴测'
for name,loc,tgt in [('客厅望向餐厨',(7.995,10.165,1.67),(5.53,6.85,1.04)),('岛台与厨房',(7.77,6.58,1.61),(6.07,2.62,1.05)),('主卧',(10.89,8.81,1.57),(13.83,7.05,.98)),('书房',(9.1,7.33,1.58),(10.13,10.56,1.10))]:
 c=cam.copy();c.data=cam.data.copy();c.name=name;group('照明及机位').objects.link(c);place(c,loc,tgt,0);c.data.lens={'客厅望向餐厨':19,'主卧':19}.get(name,20)
for a in b.context.screen.areas:
 if a.type=='VIEW_3D':
  v=a.spaces.active;v.region_3d.view_location=(7.48,-5.83,.9);v.region_3d.view_distance=17.8;v.region_3d.view_rotation=cam.rotation_euler.to_quaternion();v.region_3d.view_perspective='ORTHO'
  v.overlay.show_overlays=False;v.shading.color_type='MATERIAL';v.shading.show_cavity=True;v.shading.cavity_type='BOTH'
b.ops.object.select_all(action='DESELECT')
sc.cycles.device='CPU'
b.context.preferences.filepaths.save_version=0
fn=str(Path('../outputs/本次交付/润府143.blend').resolve());b.ops.wm.save_as_mainfile(filepath=fn,compress=True)
b.ops.wm.open_mainfile(filepath=fn)
print('Saved native',len([o for o in b.context.scene.objects if o.type=='MESH']),len([o for o in b.context.scene.objects if o.type=='CAMERA']))


meshes=[o for o in b.context.scene.objects if o.type=='MESH']
print('Faces',sum(len(o.data.polygons) for o in meshes),[(o.name,len(o.data.polygons)) for o in meshes if o.name.startswith('W01')])
assert len([o for o in meshes if not o.name.startswith('天花板')])==190
