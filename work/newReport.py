from updateHeight import edit
from pathlib import Path
edit('report.py',[
 ("pics=sorted((out/'视图').glob('*.png'))","""pics=sorted((out/'视图').glob('*.png'))
variants=sorted((out/'材质对照').glob('*.png'))
seen=json.loads(Path('tours.json').read_text('utf8'))
tourtable=table(['序号','空间','观察要点与对照建议','对象编号'],[[f'{i:02d}',f'<a href="住宅白模.html#room={i}">{r[0]}</a>',html.escape(r[2]),r[3].replace(' ',' · ')] for i,r in enumerate(seen,1)])
assert len(seen)==13
assert all(id in idx for r in seen for id in r[3].split())
assert json.loads(Path('active-audit.json').read_text())==[962,0,61,[]]
assert json.loads(Path('base-audit.json').read_text())==[971,0,62,[]]
css+=' .ref td,.ref th{{text-align:left}}.ref td:nth-child(2){{min-width:94px}}.ref td:nth-child(4){{min-width:142px;color:#476760}}.ref td:nth-child(1){{color:#986835}} .tabs{{display:flex;flex-wrap:wrap;gap:16px;margin:10px 0 18px}}.tabs a{{font-size:14px;font-weight:600}}'.replace('{{','{').replace('}}','}')"""),
 ('<h1>平面定位与三维白模校核</h1>','''<h1>住宅白模与尺寸校核</h1>
<nav class="tabs"><a href="材质对照.html">同机位材质对照</a><a href="#edits">六项更改</a><a href="#tour">全景点位</a><a href="#photos">视图索引</a><a href="住宅白模.html">打开离线模型</a></nav>'''),
 ('酷家乐客厅全景','酷家乐全景 · 13 处'),
 ('<b>172</b>独立模型对象','<b>171</b>当前启用对象'),
 ('<b>52</b>GLB 尺寸反测项','<b>52 / 52</b>当前方案反测通过'),
 ('{illustration}', '''<section id="edits"><h3>当前方案与基线差异　/　mm</h3><p>按用户指定，将全屋完成地面标高定为 0，墙顶统一为 2,700 mm。原图基线与当前模型共用这一高度。下表记录用户保留的六项编辑，平面坐标 X 向右、Y 向下。</p>
{table(['编号','对象','调整项目','原图基线','当前方案'],changeRows)}
<aside>壁炉矮柜 382 已停用。长条壁炉 504 的底标高仍为 415 mm，请设计师确认壁挂或支撑方式。两张茶几按修改后的坐标放置。下方定位图保留原 DWG 轮廓，便于对照。</aside></section>
{illustration}'''),
 ('竖向、门扇五金、软包和柜门分缝为示意。','除指定的层高外，其他竖向、门扇五金、软包和柜门分缝为示意。'),
 ('暂用净高 2,750、平开门高 2,100、通高柜 2,400、厨台 880、岛台 900、地台 145。窗顶 2,300，窗台按图中功能分为 220 / 450 / 900 / 950 / 1,250 五档。所有竖向值均待核。','全屋 60 个全高墙柱和 20 处洞口上方墙体均收至 2,700。外平台围护高 1,100，淋浴低墙高 1,000。平开门高 2,100，通高柜 2,400，灶台 880，岛台和沿窗操作台 900，地台 145。阳台内窗窗台 1,000、窗顶 2,600，其余窗顶 2,300。除用户指定层高外，竖向尺寸待现场核对。'),
 ('重新解析交付 GLB 的节点变换与顶点。','分别回读原图基线和当前方案的节点变换与顶点。下列数据来自当前方案 GLB。'),
 ('{measures(C[:23])}',"{measures(currentMeasures[:23])}"),
 ('{measures(C[23:])}',"{measures(currentMeasures[23:])}"),
 ('另对最终 GLB 做 52 项独立反测，见表 06。','对两个 GLB 各做 52 项反测，见表 06 和 09。茶几反测检查尺寸，位置变化另见表 10。'),
 ('<li>GLB 共 {triCount:,} 个三角面','<li>原图基线含 172 个对象，GLB 共 {triCount:,} 个三角面'),
 ('<li>检测不含同一组合内部', '''<li>当前方案含 171 个对象、{liveTris:,} 个三角面，全部 962 个分件通过实体检查。复核跨对象包围框重叠的 61 对分件，未发现超过 10 mm³ 的实体相交。三组材质方案的对象数量、外包尺寸和三角面数均已与白模比对。</li>
<li>检测不含同一组合内部'''),
 ('<h3>明细下载</h3>','''<h3>明细下载</h3>
<p>表 01 和 06 对应<a href="校核/原图基线.glb">原图基线</a>。表 08 至 10 对应<a href="润府143.glb">当前方案</a>和<a href="校核/当前方案修改.json">修改存档</a>。GLB 最高点包含门窗之上的墙体，单件门窗高度见参数列。</p>'''),
 ('<br>GLB　SHA-256',"""<br>基线 GLB　SHA-256<br><code>{hashlib.sha256((qa/'原图基线.glb').read_bytes()).hexdigest()}</code><br>当前 GLB　SHA-256"""),
 ('<section class="page"><h2>06　视角索引</h2><p>点击图片查看原尺寸。前三张降低墙及高柜显示高度，后五张使用完整模型。室内图采用开放顶面采光。</p>{gallery(pics)}</section>', '''<section class="page ref" id="tour"><h2>06　酷家乐全景与白模对照</h2><p>已通过白色箭头和小地图走访全部 13 处，并与房间列表核对。原页面点位均标为“未命名”。以下空间名按实际画面补录，编号对应工作台的「全景对照」。点空间名可打开对应的离线模型视角。</p>
{tourtable}
<p class="sub">参考画面中的饰面、灯光和陈设只用于辨认与讨论。所有机位均在 DWG 模型内设置，无全景测距。衣帽间和公卫干区对照视角默认暂隐遮挡门扇，可点击「显示门扇」恢复。正式几何保留原门扇。</p></section>
<section class="page" id="photos"><h2>07　全高白模</h2><p>8 张视图按 2,700 mm 墙顶渲染，室内图采用开放顶面采光。点击图片查看原尺寸。</p>{gallery(pics)}</section>
<section class="page"><h2>08　材质方案</h2><p>同一机位与光照下比较 3 套配色。<a href="材质对照.html">拖动滑块与白模对比</a>。木纹、色彩和反射均为示意，选材请以实物小样为准。</p>{gallery(variants).replace('视图/','材质对照/')}</section>''')
])
edit('qa.py',[("g=baselineG\nC=originalC","currentMeasures=C\ng=baselineG\nC=originalC")])
