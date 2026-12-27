from pathlib import Path
import json,sys,csv,numpy as np
sys.path[:0]=['.','../outputs/Studio3']
from readback import read
from skp import glb
lab=Path('v3/lab')
out=Path('../outputs/本次交付/校核')
out.mkdir(exist_ok=True)
def write(name,head,rows):
 with (out/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(head.split());w.writerows(rows)
j,view,acc=glb(lab/'currentback.glb')
def skpt(n):
 m=np.array(n['matrix']).reshape(4,4).T
 a=np.vstack([acc(p['attributes']['POSITION']) for p in j['meshes'][n['mesh']]['primitives']])
 return ((a@m[:3,:3].T+m[:3,3])/m[3,3])*1000
A=read(lab/'current.glb')
B={n['name'].split(' · ')[0]:skpt(n) for n in j['nodes']}
assert set(A)==set(B)
def bbox(arr):
 xyz=arr[:,[0,2,1]];return np.r_[xyz.min(0),xyz.max(0)]
measure=[]
items={o['id']:o for o in json.loads((lab/'active.json').read_text('utf8'))}
for id,v in A.items():
 a,b=bbox(v[1]),bbox(B[id])
 o=items[id];measure.append([id,o['name'],o['room'],o.get('src',''),*a.round(4),*b.round(4),round(max(abs(a-b)),5),o.get('remark','')])
print('diff',max(x[-2] for x in measure),[(x[0],x[-2]) for x in measure if x[-2]>.01][:12])
write('各对象坐标','编号 对象 空间 原依据 GLB左 GLB上 GLB底 GLB右 GLB下 GLB顶 SKP左 SKP上 SKP底 SKP右 SKP下 SKP顶 最大差mm 修改备注',measure)
rows=[r for r in list(csv.reader(next(Path('../outputs/校核').glob('09-*.csv')).open(encoding='utf-8-sig')))[1:]]
def measures(geo):
 def boxg(h):return bbox(geo[h])
 def size(h,a):
  r=boxg(h);return r[a+3]-r[a]
 ys=[size('slab',0),size('slab',1)]
 for id in '8F4 8F5 8F6 8F7 902 904 906 8F8 8F9 8FA 8FB 8FC 8FD 8FE 8FF 900 901 903 905'.split():
  ys.append(max(size('H-'+id,a) for a in (0,1)))
 ys.extend([size('H-8F5',0),size('H-north-gap',0)])
 for x,y in [('W15','W01'),('W41','W23'),('W42','W41'),('W50','W42'),('W14','3B8'),('3B0','W41'),('W41','3B6'),('W43','3A0')]:
  ys.append(boxg(x)[0]-boxg(y)[3])
 ys.append(boxg('H-8FA')[1]-boxg('3B0')[4])
 for h in ['415','4B0','3C4','3B0','402','91B','457','494','3DC-1','3DC-2']:
  for i in [0,1]:ys.append(size(h,1-i if h=='494' else i))
 return ys
checks=[]
for i,(r,a,b) in enumerate(zip(rows,measures({k:v[1] for k,v in A.items()}),measures(B),strict=True)):
 n,ref,t=r[:3];val=float(t)
 comment='洞口墙段跨距' if 2<=i<23 else ''
 if i in (46,47):comment='494 已旋转 270°，此处沿原局部轴测量'
 if i==12:n='公卫外开玻璃门原窗洞宽'
 checks.append([n,ref,t,round(a,4),round(b,4),round(max(abs(val-a),abs(val-b)),5),comment])
print(len(checks),max(r[-2] for r in checks),[r for r in checks if r[-2]>.01])
write('尺寸反测','项目 DWG标注或图块 参照mm GLB反测mm SKP回读mm 最大偏差mm 说明',checks)
print('walltops',set(round(r[9],2) for r in measure if items[r[0]]['type']=='wall'))
print('state',items['494']['a'],len(measure))

