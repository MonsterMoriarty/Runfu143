from pathlib import Path
from html import escape as esc
import json,csv,shutil
root=Path('..').resolve()
out=root/'outputs'/'本次交付'
q=out/'校核'
def read(p):return json.loads(p.read_text('utf-8-sig'))
def table(f):return list(csv.reader((q/f).open(encoding='utf-8-sig')))
rows=table('尺寸反测.csv')[1:]
coords=table('各对象坐标.csv')[1:]
native=read(q/'native.json')
assert len(rows)==52 and len(coords)==190 and max(float(r[5]) for r in rows)<=.01
assert native['groups']==190 and native['per'][next(k for k in native['per'] if k.startswith('W01 ·'))]==6
assert read(q/'audit.json')==[1258,0,61,[]]
assert len(table('Blender复核.csv'))==191
state=read(q/'迁移时修改记录.json')
assert [len(state[k]) for k in ['patch','design','remarks']]==[11,5,18]
active={o['id']:o for o in read(Path('v3/lab/active.json'))}
assert not any(o.get('clash') for o in active.values())
assert len([o for o in active.values() if o['type']=='wall' and o['h']==2700])==80
allids=sorted(set().union(*(state[k] for k in ['patch','design','remarks'])))
original={o['id']:o for o in read(Path('data.json'))['items']}
with (q/'更改对照.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['编号','原用途','当前用途','原有尺寸或状态修改','原有分格与面板修改','更改备注'])
 for k in allids:w.writerow([k,original[k]['name'],active.get(k,{}).get('name','已停用'),*[json.dumps(state[t].get(k,{}),ensure_ascii=False) for t in ['patch','design']],state['remarks'].get(k,'')])
print('records',len(allids))
views=sorted((out/'视图').glob('*.png'))
assert len(views)==10
def image(i):
 p=views[i];return '<figure><a href="视图/'+p.name+'"><img loading="lazy" src="视图/'+p.name+'"></a><figcaption>'+p.stem.replace('-','　',1)+'</figcaption></figure>'
def link(p,n):return '<a href="'+p+'">'+n+' ↗</a>'
html="""<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>南昌润府 143　模型校核</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f6f5f1;color:#263631;font:15px/1.8 "Microsoft YaHei",sans-serif}main,header,footer{max-width:1120px;margin:auto;padding:26px 5%}header{border-bottom:1px solid #ccd1cc;display:flex;justify-content:space-between}a{color:#0e6356;text-underline-offset:4px;margin-right:14px}strong,b{color:#0c5b50}h1{font-size:clamp(32px,5vw,52px);line-height:1.25;font-weight:600;letter-spacing:-.03em;margin:25px 0 12px}h2{margin:38px 0 15px;border-top:1px solid #c5cfc8;padding-top:24px}p{max-width:880px}small,figcaption{font-size:13px;color:#516761}figure{margin:0}img{width:100%;display:block;border-radius:10px}figure a{margin:0}figcaption{padding:6px 0 12px}.cols,.metrics{display:grid;gap:16px;grid-template-columns:1fr 1fr}.metrics{grid-template-columns:repeat(4,1fr);margin:28px 0}.metrics div{padding:16px 12px;border-top:2px solid #396d60}.metrics b{font-size:29px;display:block}aside{background:#e1eae4;padding:18px 22px;border-radius:10px;margin:20px 0}summary{cursor:pointer;font-weight:bold;margin:16px 0}details{overflow:auto}table{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}td,th{padding:6px;text-align:right;border-bottom:1px solid #d7dbd6}td:first-child,th:first-child{text-align:left}td:last-child{font-size:12px;color:#596463}footer{font-size:12px}@media(max-width:700px){.metrics{grid-template-columns:repeat(2,1fr)}.cols{grid-template-columns:1fr}header{font-size:12px}}@media print{figure,aside,tr{break-inside:avoid}header,main{padding:0}.cols{grid-template-columns:1fr 1fr}a{text-decoration:none}}
</style><header><strong>南昌润府　/　143</strong><span>住宅设计　·　第三版　/　交付快照</span></header>
<main><h1>全屋白模与尺寸复核</h1><p>平面依据为《装修图纸(1).dwg》P-02，沿用存档中的主动调整。平面参考图和酷家乐全景用于辨认用途和讨论饰面。下列图片与表格记录本次交付状态。</p>
<div class="metrics"><div><b>2,700</b>全高墙顶 / mm</div><div><b>190</b>独立导出对象</div><div><b>52 / 52</b>尺寸差在 0.01 mm 内</div><div><b>26</b>有修改或备注的对象</div></div>"""
html+=image(0)+'<p>'+''.join(link(n+'.'+s,t) for n,s,t in [('润府143','skp','SketchUp 2022'),('润府143','blend','Blender'),('润府143','glb','白模 GLB'),('润府143-胡桃暖石','glb','材质 GLB'),('润府143-胡桃暖石','skp','材质 SKP')])+'</p>'
html+="""<aside><strong>沟通前请核对竖向与门槛</strong><br>楼面为 0，模型外包 14,960 × 11,660 mm。常规门高 2,100、一般窗台 950、通高柜 2,400 mm 为示意值。淋浴基座 1,000、平台围护 1,100 mm 单独保留。公卫原窗洞 8FB 已按备注改为外开玻璃门，保留存档底标高 200 mm 和高度 2,000 mm，请结合现场确认高差。</aside>
<h2>01　平面与尺寸</h2><p>沿原图局部坐标向右为 X 正向，向下为 Y 正向，高度向上。模型前后分别在 GLB 和 SketchUp 2022 原生库中读取顶点，用洞口墙段跨距复核原洞宽。图面反测最大差为岛台进深约 0.01 mm。这里的差值仅衡量数字模型对图纸的复现，现场施工仍需复尺。</p>"""
html+=image(1)
html+='<p>'+''.join(link('校核/'+s,t)for s,t in [('尺寸反测.csv','52 项反测'),('各对象坐标.csv','190 件坐标'),('更改对照.csv','修改与备注'),('Blender复核.csv','Blender 复核'),('07-平面定位.svg','图纸基线定位')])+'</p>'
html+='<details><summary>展开全部 52 项尺寸　/　毫米</summary><table><thead><tr><th>测量项</th><th>图纸编号</th><th>参照</th><th>GLB</th><th>SKP</th><th>最大差</th><th>说明</th></tr></thead><tbody>'
for row in rows:html+='<tr>'+''.join('<td>'+esc(v if i not in [2,3,4,5] else ('%.5f'%float(v)).rstrip('0').rstrip('.'))+'</td>' for i,v in enumerate(row))+'</tr>'
html+='</tbody></table></details>'
html+="""<h2>02　全屋与重点空间</h2><p>导出时门默认关闭。客厅保留 DWG 异形茶几及存档位置，书柜 504 沿用四格开架。主卫洗手盆 494 已按存档旋转 270°，表中按原局部轴反测。衣帽间 50A 为双扇镜面移门。点击视图可看原图。</p><div class="cols">"""+''.join(image(i) for i in [3,2,4,5,6,7])+'</div>'
html+="""<h2>03　材质与备选家具</h2><p>胡桃暖石为材质试配。Coupé 为参照 Minotti Coupé 造型制作的可调示意，默认外包 3,310 × 2,350 × 680 mm，可在家具库中调整两段净座长和转角方向。沙发单独交付，当前户型中的原沙发保留。</p><div class="cols">"""+image(9)+image(8)+'</div>'+link('Coupe.skp','Coupé SKP')+link('Coupe.glb','Coupé GLB')
html+="""<h2>04　几何与文件检查</h2>
<p><b>回读</b>　白模 GLB、SKP 和 Blender 都有 190 个独立对象。两个未导出的列表项为已停用的 382 和不产生实体的门厅留口。20 个洞口配有独立墙段，直墙 W01 在 SKP 与 Blender 中均为 6 个面。材质版 SKP 重新读取到 2 张贴图。</p>
<p><b>编辑</b>　SKP 合并同材质共面片，曲面边线做柔化。Blender 文件也已合并平面斜边。GLB 使用三角网格，线框或编辑模式下仍能看到三角边。曲面、开洞及分材质处保留必要分界。</p>
<p><b>静态干涉</b>　白模 1,258 个实体分件均通过封闭性检查。仅在不同对象间对三轴包围框重叠均超过 0.05 mm 的 61 对分件计算交集，未检出超过 10 mm³ 的相交。检查不覆盖同一对象内部、开门轨迹、五金、施工余量及后续手工改动。</p>
<p><b>兼容性</b>　SKP 通过本机 SketchUpAPI 22.0.354 生成及回读，未逐件在 SketchUp 桌面端操作。Blender 4.5 已重新打开原生文件，190 个网格均通过验证，外包坐标相对 GLB 最大差小于 0.001 mm。导入的特殊材质、动画、光照与组件关系可能简化。</p>
<h2>05　全景参考</h2><p>编辑器保留 13 个对照机位，按存档中的空间顺序排列。</p><p>"""+'　·　'.join(esc(t[0])for t in read(Path('tours.json')))+"""</p><p>"""+link('https://yun.kujiale.com/design/3FO37H1K32MR/show','打开酷家乐全景')+link('使用说明.txt','查看使用说明')+'</p></main><footer>Runfu 143　/　Studio 03　·　用于方案沟通，所有现场尺寸需由设计方复核。</footer></html>'
(out/'校核报告.html').write_text(html,'utf8')

