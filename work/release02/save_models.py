import bpy as b, math, os, csv
from pathlib import Path
folder=Path(__file__).resolve().parent
dest=folder.parents[1]/'outputs/润府143-日夜方案/模型'
dest.mkdir(exist_ok=True)
exec((folder/'angles.py').read_text('utf8'))
chosen.insert(8,'06m')
def configure(filename):
 b.ops.wm.open_mainfile(filepath=str(folder/filename))
 sc=b.context.scene;sc.frame_start=1;sc.frame_end=21;sc.render.fps=1
 cammap={o.data.name:o for o in sc.objects if o.type=='CAMERA'}
 screen=next(o for o in sc.objects if o.get('id')=='534')
 paper=[o for o in sc.objects if o.name.startswith('534 ') and o!=screen]
 tri=next(o for o in sc.objects if o.get('id')=='Nec221c3fb997')
 opened=[o for o in sc.objects if o.name.startswith('三联门 ')]
 assert len(opened)==156 and len(paper)==5,(len(opened),len(paper))
 sc.timeline_markers.clear()
 for i,k in enumerate(chosen,1):
  cam=cammap[k];m=sc.timeline_markers.new(('%02d '%i)+(titles[k] if i!=9 else '定位底图'),frame=i);m.camera=cam
  cam['图号']='%02d'%i
  cam['原图宽高比']=views[k][3]
  for t in [screen]+paper:
   t.location.y=(-10.8965 if t==screen else 0)+(.90 if i in (8,12,14) else 0)
   t.keyframe_insert(data_path='location',index=1,frame=i)
  for t in [tri]+opened:
   val=i in (14,19,20,21)
   t.hide_render=t.hide_viewport=val if t==tri else not val
   for path in ['hide_render','hide_viewport']:t.keyframe_insert(data_path=path,frame=i)
 for scr in b.data.screens:
  for area in scr.areas:
   if area.type=='VIEW_3D':
    sp=area.spaces.active
    sp.region_3d.view_perspective='CAMERA'
    sp.overlay.show_overlays=False
    sp.clip_start=.01
    sp.shading.color_type='MATERIAL'
 sc['看图']='时间轴帧号 01–21 对应图号，09 与 16 共用正投影机位。各图输出尺寸见机位表。'
 sc.frame_set(17);sc.camera=cammap['07']
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(dest/filename),compress=True)
 b.ops.wm.open_mainfile(filepath=str(dest/filename))
 sc=b.context.scene
 assert len(sc.timeline_markers)==21
 screen=next(o for o in sc.objects if o.get('id')=='534')
 tri=next(o for o in sc.objects if o.get('id')=='Nec221c3fb997')
 panel=next(o for o in sc.objects if o.name.startswith('三联门 开启'))
 for i,k in enumerate(chosen,1):
  sc.frame_set(i);b.context.view_layer.update()
  assert sc.camera.data.name==k,(sc.camera.data.name,k)
  val=i in (14,19,20,21)
  assert tri.hide_render==val and panel.hide_render!=val and panel.hide_viewport!=val,(i,val,tri.hide_render,panel.hide_render,panel.hide_viewport)
  assert abs(screen.location.y-(-10.8965+(.90 if i in (8,12,14) else 0)))<.00001
 assert not any(im.source=='FILE' and not im.packed_file for im in b.data.images)
 print(filename,'PASS 21',flush=True)
for name in ['结构复核','日景','夜景']:configure(name+'.blend')
with (dest/'机位表.csv').open('w',encoding='utf-8-sig',newline='') as stream:
 w=csv.writer(stream)
 w.writerow(['帧号','机位','白模宽','白模高','日夜宽','日夜高','阳台百叶门','书房三联门'])
 for i,k in enumerate(chosen,1):
  asp=views[k][3]
  w.writerow([i,titles[k] if i!=9 else '定位图底图',*[a for size in (2000,1800) for a in (round(size*min(asp,1)),round(size/max(asp,1)))],'开' if i in (8,12,14) else '关','开' if i in (14,19,20,21) else '关'])
(dest/'使用说明.txt').write_text('''南昌润府 143㎡　/　Blender 场景

使用 Blender 4.5 或兼容版本打开 .blend 文件，默认从图 17 开始。场景均在独立副本中，原编辑器项目保持不变。
直接在时间轴输入 1 至 21 的整数帧号，即可切换相机和门扇状态。图 09 使用图 16 的正投影底图，叠加标注请看图册。
图 08、12、14 开启阳台百叶门。图 14、19、20、21 将三联门收入柜后。图 07 可看到转角斜面书架。
切换机位不会自动改变画幅。若需重渲，请按机位表填写输出分辨率。白模保存的是形体核对用材质，实际光线以日景和夜景场景为准。
模型单位为米，图册与表格以毫米标注。默认视口为实体模式，材质、灯光请用 Cycles 渲染查看。
''',encoding='utf-8-sig')
