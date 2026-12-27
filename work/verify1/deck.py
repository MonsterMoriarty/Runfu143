# Rebuild only the finish and edge of #383, using the existing wall returns for the cut lines.
# Top of each plank at 100, never above. Existing glass-door sills are already at this height.
deck=[]
M['383'].hide_render=M['383'].hide_viewport=True
plank=clay('白模分区 · 塑木面板',.227)
end=clay('白模分区 · 塑木端面',.188)
groove=clay('白模分区 · 板缝',.118)
def strip(x0,x1,y0,y1,z,h,m,n='板',r=0):
 o=box('383 '+n,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,h,m,r)
 deck.append(o)
 return o
for l,r,front,back in [(3240,6860,10305,11420),(6980,8180,10420,11420),(8180,8390,10470,11370)]:
 strip(l,r,front,back,0,77,end,'踢面')
 strip(l,r,front,back,77,3,groove,'缝底')
 # first plank aligns with the return wall at y=10420. Seven equal runs continue to the window.
 for j in range(-1,7):
  a=10305 if j<0 else 10420+1000*j/7
  c=10420+1000*(j+1)/7
  a=max(a,front);c=min(c,back)
  if c-a<6:continue
  a+=1.8 if a>front else 0
  c-=1.8 if c<back else 0
  strip(l,r,a,c,80,20,plank,'塑木面板',1.4)
# Do not duplicate the door sills at the 100 mm level.
for k in ['H-8FA','H-8F9']:
 obj=M[k];obj.data.materials.append(plank);obj.data.materials.append(end)
 heights=coords(obj)[:,2]
 for face in obj.data.polygons:
  z=heights[list(face.vertices)]
  if z.max()<101:face.material_index=len(obj.data.materials)-(2 if z.min()>99 else 1)
b.context.view_layer.update()
ends=np.array([bb(o) for o in deck])
assert np.allclose(ends[:,0,:].min(axis=0),[3240,10305,0],atol=.002)
assert np.allclose(ends[:,1,:].max(axis=0),[8390,11420,100],atol=.002)
assert abs(ends[:,1,0].max()-before['534'][0,0])<.002
assert before['slab'][1,2] < .001
assert all(before[k][0,2]==0 for k in ['3C4','3A0','Ieaad1df0fbef'])
