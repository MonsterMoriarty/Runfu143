# The diagonal shelf uses the CAD pentagon, sectioned by the same shelves as the two neighbouring cases.
corner=M['4DC'];corner.hide_render=corner.hide_viewport=True
q=I['4DC'];pts=[(q['x']+x*q['w'],q['y']+y*q['d']) for x,y in q['poly']]
step=(2400-78-15)/6
join=[]
def wedge(z,h,m):
 v=[(x,y,z+e) for e in [0,h] for x,y in pts]
 fs=[(0,1,2,3,4),(9,8,7,6,5)]+[(i,5+i,5+(i+1)%5,(i+1)%5) for i in range(5)]
 o=mesh('4DC 转角层板',v,fs,m)
 be=o.modifiers.new('层板收口','BEVEL');be.width=.001;be.segments=3;be.harden_normals=True
 join.append(o)
wedge(0,78,edge)
for i in range(6):wedge(78+i*step,18,white)
wedge(2385,15,white)
for d in [(10366.338,6397.017,632,16),(10674.338,6705.017,16,632),(10059.338,6564.017,18,350),(10507.338,7012.016,350,18)]:
 x,y,w,h=d;join.append(box('4DC 开放转角',x,y,78,w,h,2307,mid,1))
b.context.view_layer.update()
assert np.allclose(limits(join),before['4DC'],atol=.005)
r=limits(opened[1:-2]);print('POCKET',r)
assert r[0,0]>before['4F5'][0,0] and r[1,0]<before['4F5'][1,0] and r[0,1]>before['W46'][1,1] and r[1,1]<before['4F5'][0,1]
# Cut the visible tips only at the inside face of the original wall, preserving the source plant and transform.
import bmesh
plant=M['If15c7aa5597e'];origPlant=plant.data
assert abs(bb(opened[-1])[0,0]-bb(opened[0])[1,0]-1888)<.01
assert min(bb(t)[0,2] for t in tracks[-2:])>=2073.997
def physical_clip():
 ma=plant.matrix_world.inverted()
 geo=origPlant.copy()
 bm=bmesh.new();bm.from_mesh(geo)
 bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=ma@Vector((8.197,0,0)),plane_no=ma.to_3x3()@Vector((1,0,0)),clear_outer=True)
 bm.to_mesh(geo);bm.free();plant.data=geo
 assert bb(plant)[1,0]<8197.1
physical_clip()
