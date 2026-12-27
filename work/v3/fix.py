exec(open('v3/bridge.py').read().split("use('../outputs")[0])
use('v3/views.py',[(" bmesh.ops.dissolve_limit(bm,angle_limit=.0001,verts=list(bm.verts),edges=list(bm.edges),delimit={'MATERIAL','SEAM','SHARP','UV','NORMAL'})",""" bm.normal_update()
 flat=[e for e in bm.edges if e.is_manifold and not e.seam and e.link_faces[0].material_index==e.link_faces[1].material_index and e.calc_face_angle() < .00012]
 if flat:bmesh.ops.dissolve_edges(bm,edges=flat,use_verts=False,use_face_split=False)""")])
use('v3/page.py',[('u=u.rsplit(','''u=u.replace("""step="any" value="'+n+'""","""step="any" value="'+(typeof n==='number'?clean(n,4):textsafe(String(n)))+'""")
u=u.rsplit(''')])
