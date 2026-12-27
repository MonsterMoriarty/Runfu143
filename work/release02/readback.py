import bpy as b
from pathlib import Path
folder=Path(__file__).resolve().parent
for tag in ['结构复核','日景','夜景']:
 file=folder/(tag+'.blend')
 b.ops.wm.open_mainfile(filepath=str(file))
 sc=b.context.scene
 external=[(im.name,im.filepath) for im in b.data.images if im.source=='FILE' and not im.packed_file]
 print(tag,len(sc.objects),sc.camera.name,'packed',[(im.name,len(im.packed_file.data)) for im in b.data.images if im.packed_file],'external',external,flush=True)
 assert not external
 lamps=[o for o in sc.objects if o.type=='LIGHT']
 if tag!='结构复核':
  assert len([o for o in lamps if o.name.startswith('餐桌 暗藏射灯')])==3
  assert len([o for o in lamps if o.name.startswith('衣柜内藏灯')])==8
  assert len([o for o in lamps if o.name.startswith('书柜层板暗槽')])==35
  assert len([o for o in lamps if o.name.startswith('酒柜内侧暗槽')])==4
  assert (next(o for o in lamps if o.type=='LIGHT' and o.data.type=='SUN').data.energy>0)==(tag=='日景')
print('BLENDS_OK')
