from qa import *
def table(head,rows):
 return '<table><thead><tr>'+''.join('<th>'+str(x)+'</th>'for x in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+str(x)+'</td>' for x in row)+'</tr>'for row in rows)+'</tbody></table>'
def svg():
 s=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-960 -700 16900 13280" style="width:100%;display:block" font-family="Microsoft YaHei, sans-serif">']
 def pts(p):return ' '.join(f'{round(a)},{round(c)}' for a,c in p)
 for i,z in enumerate(zones):s.append(f'<polygon points="{pts(z["pts"])}" fill="{["#ddecec","#f0efe9","#e4eae4","#edf1ee"][i%4]}"/>')
 for o in objs:
  if o['cat']=='墙柱':
   x=flat(o['id']).simplify(.01)
   s.append(f'<polygon points="{pts(x.exterior.coords)}" fill="#334949"/>')
 for h,(c,r,ls,n) in b.items():
  if r[0]<0 or r[2]>14960 or '符号' in c or c=='DS-绿化陈设':continue
  color='#067873' if c=='DS-门窗' else '#9a7048' if h in ['3DC','4B0','415','457','402','494'] else '#78928f'
  s.append(f'<g fill="none" stroke="{color}" stroke-width="{19 if c=="DS-门窗" else 10}">')
  for l in ls:
   if len(l)>1 and LineString(l).length>=90:s.append('<polyline points="'+pts(LineString(l).simplify(4).coords)+'"/>')
  s.append('</g>')
 anc=[[9950,2600],[2550,2130],[12570,3980],[13200,9000],[7560,10970],[9640,7530],[6150,7300],[2670,2070],[1790,7150],[8530,520],[13620,2010]]
 anc[1]=[11740,1690]
 for (x,y),z in zip(anc,zones):
  n=z['room'].replace('客餐厨及玄关','客餐厨 · 玄关')
  s.append(f'<text x="{x}" y="{y}" text-anchor="middle" fill="#154a49" stroke="#fff" stroke-width="64" paint-order="stroke" font-size="201" font-weight="bold">{n}</text>')
 def dim(a,c,z,label,v=False):
  g='translate(0,0)' if not v else 'translate(0,11660) rotate(-90)'
  s.append(f'<g transform="{g}" fill="#965523" stroke="#b2703e" stroke-width="12"><path d="M{a},{z}H{c}M{a},{z-90}v180M{c},{z-90}v180"/><text text-anchor="middle" x="{(a+c)/2}" y="{z-85}" stroke="none" font-size="212">{label}</text></g>')
 dim(0,14960,-310,'14 960 mm');dim(0,11660,-490,'11 660 mm',True)
 for a,c in [(240,3020),(3240,8180),(8390,11170),(11400,14720)]:dim(a,c,12255,f'{c-a:,}')
 s.append('</svg>');return ''.join(s)
illustration=svg()
(qa/'07-平面定位.svg').write_text(illustration,encoding='utf8')
css="""*{box-sizing:border-box}body{margin:0;background:#e9eeeb;color:#233938;font:15px/1.7 "Microsoft YaHei UI",sans-serif}main{max-width:1120px;margin:24px auto;background:white;padding:44px 56px}header,footer{display:flex;align-items:center;justify-content:space-between;color:#316c66;letter-spacing:1px;border-bottom:2px solid #235f59;padding-bottom:10px;font-size:13px}h1{font-size:31px;letter-spacing:1px;margin:24px 0 9px}h2{font-size:21px;margin:28px 0 12px;border-top:1px solid #c9d5d2;padding-top:16px}h3{font-size:16px;color:#16625b;margin:14px 0 4px}p{margin:5px 0 12px}small,.sub{font-size:13px;color:#5e726f}a{color:#0e625a;text-underline-offset:4px}ul{padding-left:20px}li{margin:8px 0}.stats{display:grid;grid-template-columns:repeat(4,1fr);background:#ecf3ef;padding:14px 20px;margin:18px 0;gap:12px}.stats b{display:block;color:#135c55;font:600 26px/1.4 'Segoe UI',sans-serif}table{border-collapse:collapse;width:100%;font:14px/1.55 'Segoe UI','Microsoft YaHei',sans-serif;font-variant-numeric:tabular-nums}th,td{padding:7px 10px;border-bottom:1px solid #e0e8e5;text-align:right}th{background:#ecf3ef;color:#1d5854;font-weight:600}td:first-child,th:first-child{text-align:left}tr{break-inside:avoid}.twocol{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0;break-inside:avoid}figure img{width:100%;display:block}figcaption{padding:7px 0 10px;font-size:13px}code{font:13px/1.7 Consolas,monospace;word-break:break-all}aside{background:#f9f4ea;color:#785630;padding:15px 19px;margin:10px 0;font-size:14px}footer{margin-top:35px;border-top:1px solid #d8dedb;border-bottom:none;padding:16px 0}button{border:1px solid #205f56;color:white;background:#205f56;padding:8px 14px;cursor:pointer;border-radius:4px}@media(max-width:760px){main{padding:20px;margin:0}.twocol,.stats{grid-template-columns:1fr 1fr}section{overflow:auto}table{font-size:12px}td,th{padding:5px}}@page{size:A4;margin:14mm}@media print{body,main{background:white;margin:0;padding:0;font-size:10pt}h2{font-size:15pt;margin:12px 0}h1{font-size:20pt}table{font-size:9pt}th,td{padding:4px 6px}.page{break-before:page}button{display:none}svg{max-height:151mm}aside,.sub,small{font-size:9pt}.stats b{font-size:16pt}.stats{padding:7px 14px}figure img{max-height:78mm;object-fit:contain}*{print-color-adjust:exact}}"""
areasTable=table(['分区','文字句柄','图示 m²','重算 m²','图示周长 m','重算 m'],[[z['room'],z['ref'],z['target'] or '—',f"{z['area']:.4f}",z['p0'] or '—',f"{z['per']:.4f}"]for z in sorted(zones,key=lambda x:x['ref'])])
def measures(rr):return table(['校核项目','标注或图块','图纸 mm','模型 mm','差值 mm'],[[n,ref,f'{a:,.4f}',f'{v:,.4f}',f'{e:.4f}' if e else '0'] for n,ref,a,v,e in rr])
def gallery(files):return '<div class="twocol">'+''.join(f'<figure><a href="视图/{f.name}"><img loading="lazy" src="视图/{f.name}" alt="{f.stem}"></a><figcaption>{f.stem}</figcaption></figure>'for f in files)+'</div>'
pics=sorted((out/'视图').glob('*.png'))
variants=sorted((out/'材质对照').glob('*.png'))
seen=json.loads(Path('tours.json').read_text('utf8'))
tourtable=table(['序号','空间','观察要点与对照建议','对象编号'],[[f'{i:02d}',f'<a href="住宅白模.html#room={i}">{r[0]}</a>',html.escape(r[2]),r[3].replace(' ',' · ')] for i,r in enumerate(seen,1)])
assert len(seen)==13
assert all(id in idx for r in seen for id in r[3].split())
assert json.loads(Path('active-audit.json').read_text())==[962,0,61,[]]
assert json.loads(Path('base-audit.json').read_text())==[971,0,62,[]]
css+=' .ref td,.ref th{{text-align:left}}.ref td:nth-child(2){{min-width:94px}}.ref td:nth-child(4){{min-width:142px;color:#476760}}.ref td:nth-child(1){{color:#986835}} .tabs{{display:flex;flex-wrap:wrap;gap:16px;margin:10px 0 18px}}.tabs a{{font-size:14px;font-weight:600}}'.replace('{{','{').replace('}}','}')
page=f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>南昌润府 143 · 模型与图纸校核</title><style>{css}</style><main>
<header><b>南昌润府　/　143 住宅</b><span>DWG　P-01 — P-03　　·　　01</span><button onclick="print()">打印 / 保存 PDF</button></header>
<h1>住宅白模与尺寸校核</h1>
<nav class="tabs"><a href="材质对照.html">同机位材质对照</a><a href="#edits">六项更改</a><a href="#tour">全景点位</a><a href="#photos">视图索引</a><a href="住宅白模.html">打开离线模型</a></nav>
<p>模型按《装修图纸(1).dwg》建模。户型图片和<a href="https://yun.kujiale.com/design/3FO37H1K32MR/show">酷家乐全景 · 13 处</a>用于辨认功能和选取观察方向。形体与尺寸冲突以图内几何为准。</p>
<div class="stats"><div><b>269 / 269</b>三图同位墙线</div><div><b>171</b>当前启用对象</div><div><b>52 / 52</b>当前方案反测通过</div><div><b>0.01 mm</b>反测最大绝对差</div></div>
<section id="edits"><h3>当前方案与基线差异　/　mm</h3><p>按用户指定，将全屋完成地面标高定为 0，墙顶统一为 2,700 mm。原图基线与当前模型共用这一高度。下表记录用户保留的六项编辑，平面坐标 X 向右、Y 向下。</p>
{table(['编号','对象','调整项目','原图基线','当前方案'],changeRows)}
<aside>壁炉矮柜 382 已停用。长条壁炉 504 的底标高仍为 415 mm，请设计师确认壁挂或支撑方式。两张茶几按修改后的坐标放置。下方定位图保留原 DWG 轮廓，便于对照。</aside></section>
{illustration}
<p class="sub">深灰为模型墙柱投影，细线为 P-02 室内图块，蓝绿为门窗，棕色突出茶几、电视、岛台餐桌及主卫洗漱位置。标注单位为 mm，图下方为分段净宽。<a href="校核/07-平面定位.svg">打开矢量图</a></p>
<aside>本次校核针对交付时的平面与静态占位。除指定的层高外，其他竖向、门扇五金、软包和柜门分缝为示意。模型用于方案沟通，施工前需补充立面与现场实测。</aside>
<section class="page"><h2>01　分区面积与边界闭合</h2>
<p>从 P-02 墙线构面，扣除门窗孔位，补入 91B 结构柱。以门洞、移门及开放交界划分净区，逐一核对图中 10 处面积与周长文字。重算结果按原图两位小数取整后全部相符。</p>
{areasTable}
<p class="sub">景观阳台由 1,200 × 1,000 的净边界独立求得。北侧外平台由围护位置识别，用途待核。各分区不含墙体和洞口带，不能据此推算产权面积。名称按功能补录，原图空间文字均为“未命名”。</p>
<h2>02　需要设计师确认的处理</h2>
<ul>
<li><b>客餐厅</b>　3DC 的两条闭合轮廓各建一个茶几，并保留 402 电视、372 单椅与两组沙发。六把备选餐椅 36C–36E、376–378 均位于户型外，未排入餐桌旁。</li>
<li><b>餐厨与玄关</b>　餐桌按 415 的 1,051 × 2,399.027 投影。岛台南缘与餐桌起点差 0.010，按餐桌起点收口。灶台避开 420 × 420 结构柱。弧形隔屏按 4A9、4A8、4AA 分片。</li>
<li><b>主卫与洗烘</b>　457 洗漱台在衣帽间东侧，局部 X 为 14,120–14,720，Y 为 3,280–4,630。沿其北段放置洗手盆。3D9、3D8 按生活阳台两台设备并列处理。与图片不同的浴缸不增设。</li>
<li><b>软包和洁具</b>　3B4 床品轮廓越过东侧墙面约 120，按两侧柜与内墙收束。3B8 床尾沙发贴墙裁合约 16。3DE 次卧床收至侧柜与书桌之间。两处坐便器后缘、洗烘设备靠墙侧也按完成面收口。包围框原值保留在表 05。</li>
<li><b>开口</b>　门厅北侧 93C 标注为 1,200，缺少门窗图块，保留空口。8F7 侧门保持外开。墙线中 1 mm 的管井侧差作为 W13 保留。23 类小型陈设不作逐件还原。</li>
</ul>
<aside>全屋 60 个全高墙柱和 20 处洞口上方墙体均收至 2,700。外平台围护高 1,100，淋浴低墙高 1,000。平开门高 2,100，通高柜 2,400，灶台 880，岛台和沿窗操作台 900，地台 145。阳台内窗窗台 1,000、窗顶 2,600，其余窗顶 2,300。除用户指定层高外，竖向尺寸待现场核对。未添加吊顶、顶板、照明系统或未给出的梁。</aside></section>
<section class="page"><h2>03　洞口与外轮廓反测</h2><p>分别回读原图基线和当前方案的节点变换与顶点。下列数据来自当前方案 GLB。洞宽取洞顶墙段沿洞口方向的全跨度，净通行宽还需扣门框。差值为模型减图纸。</p>{measures(currentMeasures[:23])}
<p class="sub">图块编号取 P-02。纯十六进制编号中 9xx 为 P-01 尺寸标注，Axx 为 P-03 标注。公卫门分别按图块及尺寸定义点核对。</p></section>
<section class="page"><h2>04　净距与家具反测</h2>{measures(currentMeasures[23:])}<p class="sub">茶几取双轮廓各自外包尺寸。洗手盆外沿取 457 内部盆体线。岛台取矩形台面线，排除附属符号。数值小数位反映数字换算精度。</p></section>
<section class="page"><h2>05　复核方法和原始数据</h2>
<h3>坐标转换</h3>
<p>用 AutoCAD 2026 对只读副本按 16 位精度导出 DXF。原图单位为毫米。以各图墙线最小 X 和最大 Y 的交点为局部原点，X 向右，Y 向下。局部 X 等于原图 X 减 X₀，局部 Y 等于 Y₀ 减原图 Y。</p>
{table(['图页','X₀ / mm','Y₀ / mm','尺寸数'],[[f'P-0{i+1}',f'{x:.8f}',f'{y:.8f}',[147,68,106][i]] for i,(x,y)in enumerate(O)])}
<p>GLB 使用米，坐标依次为局部 X、高度、局部 Y 除以 1,000。Blender Z 向上，俯视纵坐标取局部 Y 的相反数。尺寸表与编辑器使用毫米。</p>
<h3>静态几何复核</h3>
<ul><li>三张图各 269 条墙线在 0.001 mm 取整后逐端点相同。重新投影 GLB 的 62 个墙柱对象及楼板，二者分别与原墙柱围合区域、外轮廓的对称差面积均为 0 mm²。</li>
<li>321 条尺寸标注重新从定义点计算，按 0.00001 mm 与原图实测字段一致，包含图外标注。对两个 GLB 各做 52 项反测，见表 06 和 09。茶几反测检查尺寸，位置变化另见表 10。</li>
<li>原图基线含 172 个对象，GLB 共 {triCount:,} 个三角面，索引均在范围内，坐标及法线均为有限数。以生成端的 971 个实体分件按 0.001 mm 焊接，全部可构成有效实体。跨对象包围框各轴重叠大于 0.05 mm 的 62 对分件再求实体交集，未发现超过 10 mm³ 的相交。</li>
<li>当前方案含 171 个对象、{liveTris:,} 个三角面，全部 962 个分件通过实体检查。复核跨对象包围框重叠的 61 对分件，未发现超过 10 mm³ 的实体相交。三组材质方案的对象数量、外包尺寸和三角面数均已与白模比对。</li>
<li>检测不含同一组合内部、完整开门过程及人体动态通行。纸面软包线、花洒图例、五金和柜体内部结构仅作空间表达。网页修改后的版本需重新核对。</li></ul>
<h3>明细下载</h3>
<p>表 01 和 06 对应<a href="校核/原图基线.glb">原图基线</a>。表 08 至 10 对应<a href="润府143.glb">当前方案</a>和<a href="校核/当前方案修改.json">修改存档</a>。GLB 最高点包含门窗之上的墙体，单件门窗高度见参数列。</p><p>{'　 /　'.join(f'<a href="校核/{p.name}">{p.stem}</a>' for p in sorted(qa.glob('*.csv')))}</p>
<p class="sub">DWG　SHA-256<br><code>{hashlib.sha256(Path('source.dwg').read_bytes()).hexdigest()}</code><br>基线 GLB　SHA-256<br><code>{hashlib.sha256((qa/'原图基线.glb').read_bytes()).hexdigest()}</code><br>当前 GLB　SHA-256<br><code>{hashlib.sha256((out/'润府143.glb').read_bytes()).hexdigest()}</code></p></section>
<section class="page ref" id="tour"><h2>06　酷家乐全景与白模对照</h2><p>已通过白色箭头和小地图走访全部 13 处，并与房间列表核对。原页面点位均标为“未命名”。以下空间名按实际画面补录，编号对应工作台的「全景对照」。点空间名可打开对应的离线模型视角。</p>
{tourtable}
<p class="sub">参考画面中的饰面、灯光和陈设只用于辨认与讨论。所有机位均在 DWG 模型内设置，无全景测距。衣帽间和公卫干区对照视角默认暂隐遮挡门扇，可点击「显示门扇」恢复。正式几何保留原门扇。</p></section>
<section class="page" id="photos"><h2>07　全高白模</h2><p>8 张视图按 2,700 mm 墙顶渲染，室内图采用开放顶面采光。点击图片查看原尺寸。</p>{gallery(pics)}</section>
<section class="page"><h2>08　材质方案</h2><p>同一机位与光照下比较 3 套配色。<a href="材质对照.html">拖动滑块与白模对比</a>。木纹、色彩和反射均为示意，选材请以实物小样为准。</p>{gallery(variants).replace('视图/','材质对照/')}</section><footer>南昌润府 143　/　方案沟通版 <a href="住宅白模.html">直接打开预览</a></footer></main></html>"""
page=page.replace('23 类小型陈设','装饰、织物纹样与小型陈设')
(out/'校核报告.html').write_text(page,encoding='utf8')

