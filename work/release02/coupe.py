# Restore the upholstered silhouette from the product reference in the original component extents.
# Retain the aluminium plinth and shoe meshes and the archived asset.
k='Ieaad1df0fbef'
cbase=M[k].copy();cbase.data=M[k].data.copy();sc.collection.objects.link(cbase);replace(k)
cbase.name='Coupé · 白模原铝底及脚垫'
bm=bmesh.new();bm.from_mesh(cbase.data)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if all(p.material_index>=2 for p in v.link_faces)],context='VERTS')
bm.to_mesh(cbase.data);bm.free()
def sno(x,p):return math.copysign(abs(x)**p,x)
def pillow(n,x,y,z,w,d,h,mt,p=.31,q=.32,tilt=0,a=0,wr=0,fall=0):
 v=[];f=[];a=math.radians(a);tilt=math.radians(tilt)
 for i in range(41):
  phi=pi*(i/40-.5)
  for j in range(96):
   t=pi*j/48
   u=sno(cos(t),p)*sno(cos(phi),q);v1=sno(sin(t),p)*sno(cos(phi),q);t1=sno(sin(phi),q)
   X=u*w/2;Y=v1*d/2;Z=t1*h/2
   if wr:
    X*=1-wr*.041*t1*t1;Y*=1+.14*wr*cos(pi*.92*u)*cos(t1*pi*.81)-wr*.081*u*u
    Z+=wr*1.5*math.sin(u*29+.5*t1)*abs(t1)**8
    Y+=wr*5.1*sin(20*u+2*v1)*t1**6
   if fall:Z+=fall*cos(pi*u*.5)*cos(pi*v1*.5) if Z>0 else 0
   Y,Z=Y*cos(tilt)-Z*sin(tilt),Z*cos(tilt)+Y*sin(tilt)
   v.append((X*cos(a)-Y*sin(a),X*sin(a)+Y*cos(a),Z))
   if i:
    k=(i-1)*96+j;nxt=(i-1)*96+(j+1)%96;f.append((nxt,k,k+96,nxt+96))
 v=np.array(v);low=v.min(axis=0);hi=v.max(axis=0)
 v=(v-(low+hi)*.5)/(hi-low)*[w,d,h]+[x,y,z]
 if wr:
  group.append(curve('Coupé · 靠枕滚边',[tuple(v[i*96]) for i in range(41)]+[tuple(v[i*96+48]) for i in range(39,0,-1)],1.7,mt,True))
 if '腰背' in n and '侧' not in n:
  for dx in [-w*.19,w*.19]:
   v[:,1]-=12*np.exp(-((v[:,0]-x-dx)**2+(v[:,2]-451)**2)/1854)*np.maximum(0,(v[:,1]-y)/(d*.5))
 if '滚枕' in n:
  # Cloth panel seam around the centre with a tiny crease.
  idx=1 if '侧' in n else 0
  u=v[:,idx]-(y if idx else x)
  v[:,2]-=3.5*np.exp(-u*u/216.)*np.maximum(0,(v[:,2]-z)/(h*.5))
 obj=mesh(n,v,f,mt)
 for poly in obj.data.polygons:poly.use_smooth=True
 group.append(obj)
 return obj
group=[cbase]
weave=fab('Coupé 双纱粗织','563a1e','ba8d52',212)
weave2=fab('Coupé 绗缝','5e4226','956c43',230)
for i,(a,c,fwd) in enumerate([(4140,5035,8323),(5042,5936,8323),(5943,6810,8323)]):
 x=(a+c)/2;w=c-a
 pillow('Coupé 蓬面',x,7949,233,w,748,322,weave,.204,.38,fall=15)
 pillow('Coupé 后拱',x,7408,312,w,346,480,weave,.224,.24)
 pillow('Coupé 腰背',x,7506,439,w,280,206,weave,.294,.597,tilt=6)
 pillow('Coupé 上滚枕',x,7409,594,w,348,172,weave,.223,.65)
 for dx in [-.19*w,.19*w]:
  group.append(oval('Coupé 包扣',x+dx,7637,451,19,11,19,weave2))
  group.append(curve('Coupé 扣眼',[(x+dx+19*cos(j*pi/12),7644,451+19*sin(j*pi/12)) for j in range(24)],1.4,umber,True))
for y,d in [(7779,1088),(8916.5,1177)]:
 pillow('Coupé 侧拱',6990,y,310,360,d,476,weave,.211,.22)
 pillow('Coupé 侧滚枕',6990,y,594,360,d,172,weave,.25,.58)
 pillow('Coupé 侧腰背',6900,y,447,279,d,193,weave,.32,.54)
pillow('Coupé 贵妃垫',6457,8916.5,233,746,1177,322,weave,.204,.38,fall=15)
for y in [8692,9140]:group.append(oval('Coupé 包扣',6763,y,452,8,18,18,weave2))
for i,(x,y,z,w,d,h,t,a) in enumerate([(4597.34,7844.285,496,490.57,303.57,471.73694,21,-13),(5469,7854,490,468,255,449,18,-4),(6341,7844,496,492,289,470,21,11),(6517,8919,490,252,469,450,18,79)]):
 pillow('Coupé 羽绒靠垫',x,y,(z+h/2+382)/2,w,d,z+h/2-382,sandP if i>1 else ginger,.47,.45,t,a,1)
b.context.view_layer.update()
for i,part in enumerate(group):
 if part.type=='CURVE':
  converted=b.data.meshes.new_from_object(part.evaluated_get(b.context.evaluated_depsgraph_get()))
  clone=b.data.objects.new(part.name,converted);sc.collection.objects.link(clone)
  clone.matrix_world=part.matrix_world.copy()
  group[i]=clone;b.data.objects.remove(part,do_unlink=True)
b.context.view_layer.update()
for obj in group:
 if '靠枕滚边' in obj.name:
  for vx in obj.data.vertices:vx.co.z=min(.7318,vx.co.z)
print('SOFA NEW',limits(group),flush=True)
assert np.allclose(limits(group),before[k],atol=.01,rtol=0)
