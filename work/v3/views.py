from pathlib import Path
import shutil
out=Path('../outputs/本次交付')
out.mkdir(exist_ok=True)
for a,b in {'current.glb':'润府143.glb','current.skp':'润府143.skp','sofa.glb':'Coupe.glb','textured.glb':'润府143-胡桃暖石.glb','textured.skp':'润府143-胡桃暖石.skp'}.items():shutil.copyfile('v3/lab/'+a,out/b)
for file in ['render','blend']:
 t=Path(file+'.py').read_text('utf8').replace('../outputs/','../outputs/本次交付/').replace("open('render.py'","open('v3/render3.py'").replace("Path('active.json')","Path('v3/lab/active.json')").replace("in db['items']","in db").replace("item['src']","item.get('src','DWG 洞口墙段')").replace("'cut.glb' if cut else","cut if cut else")
 if file=='render':
  t+="""
if 'extra' in opt:
 sc,cam=start('v3/lab/sofa.glb')
 b.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001))
 view('09-Coupe',(3.0,5.8,3.7),(0,0,.30),4.62,wh=(1750,1250))
 sc,cam=start('v3/lab/textured.glb')
 view('10-胡桃暖石',(12.15,16.7,25.7),(7.55,6.0,1.22),20.2,wh=(2200,1740))
"""
 if file=='blend':
  t=t.replace("db=json.loads",'''# Rebuild quads within planar regions only, preserve hard corners and borders
import bmesh
for o in sc.objects:
 if o.type!='MESH':continue
 bm=bmesh.new();bm.from_mesh(o.data)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.0000005)
 bm.normal_update()
 flat=[e for e in bm.edges if e.is_manifold and not e.seam and e.link_faces[0].material_index==e.link_faces[1].material_index and e.calc_face_angle() < .00012]
 if flat:bmesh.ops.dissolve_edges(bm,edges=flat,use_verts=False,use_face_split=False)
 bm.to_mesh(o.data);bm.free();o.data.update()
db=json.loads''')
  t+="""
meshes=[o for o in b.context.scene.objects if o.type=='MESH']
print('Faces',sum(len(o.data.polygons) for o in meshes),[(o.name,len(o.data.polygons)) for o in meshes if o.name.startswith('W01')])
assert len(meshes)==190
"""
 Path('v3/'+file+'3.py').write_text(t,'utf8')
Path('../outputs/启动三维工作台.cmd').write_text('@echo off\nsetlocal\npushd "%~dp0Studio3"\nruntime\\python.exe -X utf8 server.py\nif errorlevel 1 pause\npopd\n','ascii')

