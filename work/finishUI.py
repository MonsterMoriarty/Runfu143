from updateHeight import edit
edit('mesh.js',[
 ('if(door){\n const l=orig.leaf','if(door){\n if(opts.hideLeaf)return root\n const l=orig.leaf'),
 ("front:o.face||'auto',","review:o.review||'',notice:o.warning||'',front:o.face||'auto',")
])
edit('tour.js',[
 ('[11995,1540,4020],[14420,1250,3940]','[11995,1480,4030],[14420,995,3940]'),
 ('[11350,1390,2040],[12760,1010,2210]','[11200,1280,1980],[12760,730,2210]'),
 ('[9700,1470,2010],[10412,1480,1310]','[9410,1490,2065],[10412,1460,1400]'),
 ('[13440,1510,2630],[14250,1360,1550]','[13335,1490,2935],[14470,1390,1640]'),
 ('[10120,1500,4050],[9060,1130,4010]','[10245,1430,4090],[9040,940,4000]'),
 ('保留你已停用的壁炉矮柜及两张茶几的新位置。','两张茶几和壁炉矮柜按当前存档显示。')
])
edit('ui.js',[
 ("let current,onlyCab=false","let current,onlyCab=false,hideLeaf='',memoTimer"),
 ("build(o,{cut:cut?1120:0","build(o,{hideLeaf:o.id===hideLeaf,cut:cut?1120:0"),
 (" showTour(n)\n if(!topdown)", """ let old=hideLeaf
 hideLeaf=n===11?'8F6':n===20?'8F5':''
 for(let id of new Set([old,hideLeaf]))if(id)remake(id)
 if(old||hideLeaf)highlight()
 showTour(n)
 if(!topdown)"""),
 (" for(const b of e.querySelectorAll('button'))b.onclick=()=>selectItem(b.dataset.target)", """ for(const b of e.querySelectorAll('button'))b.onclick=()=>selectItem(b.dataset.target)
 const leaf=n===11?'8F6':n===20?'8F5':''
 if(leaf){
 const btn=document.createElement('button')
 btn.textContent=hideLeaf?'显示门扇':'隐藏门扇'
 btn.title='仅当前视角，模型导出包含门扇'
 btn.onclick=()=>{hideLeaf=hideLeaf?'':leaf;remake(leaf);highlight();showTour(n);markMode();draw()}
 e.append(btn)
 }"""),
 ("+'　/　'+styles[doc.style]","+'　/　'+styles[doc.style]+(hideLeaf?' · 门扇暂隐':'')"),
 ("(cut?'剖切 1120 · ':'全高 ')", "(cut?'剖切 1120 · 层高 ':'全高 ')"),
 ("function selectItem(id){","""function selectItem(id){
 if(focus&&get(focus).remark!==(doc.remarks[focus]||'')){recalc();showTour(mode)}
 if(id&&hideLeaf===id){hideLeaf='';remake(id);showTour(mode);markMode()}"""),
 ("let found=all()" if False else "const found=all()", "const found=all()"),
 ("o.src+o.name+o.remark","o.src+o.name+base.get(o.id).name+o.remark"),
 ("let q=doc.design[id]??={}", "let q=doc.design[id]??={}"),
 ("if(key==='finish'&&val!=='auto'&&doc.style==='white'){doc.style='walnut';note('已开启材质预览，可随时切回白模')}\n })}","""if(key==='finish'&&val!=='auto'&&doc.style==='white'){doc.style='walnut';note('已开启材质预览，可随时切回白模')}
 })
 if(val&&val!=='auto'&&get(id)[key]!==val)note('备注中已有对应要求，请先修改或清除该部分备注')
 }"""),
 (" let before=snapshot();fn()"," let before=snapshot();fn()"),
 ("let saved=await r.json();if(saved.project)doc=valid(saved)", """let saved=await r.json(),legacy=!!(saved.project&&!saved.heightEdition)
 if(saved.project)doc=valid(saved)"""),
 ("}else stat('已连接本机存档')","}else if(legacy){dirty=true;flush()}else stat('已连接本机存档')"),
 ("for(let i of ['cad','labels','drag','measure'])","for(let i of ['cad','labels','drag','measure','cabs','cut'])"),
 ("  const snapshot=JSON.stringify(doc);stat('正在存盘')","  const snapshot=JSON.stringify(doc);stat('正在存盘')"),
 ("$('result').textContent='原文已记录，点上方按钮应用。刷新时将自动计算。'", """$('result').textContent='已记录原文，重新渲染或刷新时会应用。'
 clearTimeout(memoTimer)
 memoTimer=setTimeout(()=>{
 if(!t.isConnected||focus!==id||t.value!==(doc.remarks[id]||''))return
 const resolved=solveScene(doc).byId.get(id)
 if(resolved.remark)$('result').innerHTML='<small>解析预览 · 点上方按钮应用</small>'+relationText(resolved)
 },450)"""),
 ("if(onlyCab)sel.focus()", "if(onlyCab)sel.focus()"),
 ("if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0","if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0"),
 (" updateList();inspector();draw()\n}\nsel.onchange",""" updateList();inspector();draw()
 if(id){const panel=document.querySelector('aside');if(innerWidth>730){const edge=$('redoNote').getBoundingClientRect().bottom-innerHeight;panel.scrollTop=Math.max(0,edge+64)}else form.scrollIntoView({block:'end',behavior:'instant'}),window.scrollBy(0,form.getBoundingClientRect().top-view.getBoundingClientRect().bottom)}
}
sel.onchange"""),
 ("$('redoNote').onclick=()=>{recalc();updateList();inspector();draw();","$('redoNote').onclick=()=>{recalc();showTour(mode);updateList();inspector();draw();"),
 ("$('snap',", "$('snap',") if False else ("for(let [k,v] of Object.entries(q))if(!(k==='bays'", "for(let [k,v] of Object.entries(q))if(!(k==='bays'"),
 ("for(let k of ['remarks','design'])Object.assign(doc[k],s[k]);doc.style=s.style;", """for(let [id,v] of Object.entries(s.design))doc.design[id]={...doc.design[id],...v}
 Object.assign(doc.remarks,s.remarks);doc.style=s.style;"""),
 (" for(let [id,v] of Object.entries(s.remarks))", " for(let [id,v] of Object.entries(s.remarks))"),
 (" s.remarks??={};s.design??={};s.style??='white'", " s.remarks??={};s.design??={};s.style??='white'"),
 ("<div class=\"muted\">点选模型或使用上方列表，可调整位置、尺寸和角度。「移动」支持直接拖动。楼板与墙体可分别编辑。</div>", """<div class="muted">点选模型可写更改备注、改尺寸与位置。选「全景对照」切换区域，用「只选柜体」筛选列表。「移动」支持俯视拖动。</div>"""),
 ("let group=room.value", "let group=room.value"),
 ("room.value='';$('search').value='';selectItem('');if(onlyCab)", "room.value='';$('search').value='';selectItem('');if(onlyCab)"),
 ("if(measuring)distance(q.p);else selectItem(q.id||'')","if(measuring)distance(q.p);else selectItem(q.id||'')"),
 ("let id=hits.find(h=>h.object.userData.id!=='slab')?.object.userData.id", "let id=hits.find(h=>h.object.userData.id!=='slab'&&(!onlyCab||isCabinet(get(h.object.userData.id))))?.object.userData.id"),
 ("commit(()=>arr.forEach(o=>patch(o.id,{x:clean(o.x+dx,4),y:clean(o.y+dy,4)})))","commit(()=>arr.forEach(o=>{let raw={...base.get(o.id),...doc.patch[o.id]};patch(o.id,{x:clean(raw.x+dx,4),y:clean(raw.y+dy,4)})}))"),
 ("if(q.newPos)change(q.id,q.newPos)", "if(q.newPos){change(q.id,q.newPos);const final=get(q.id);objects.get(q.id).position.set(final.x,final.z,final.y);helper?.update();draw();if(Math.abs(final.x-q.newPos.x)>.01||Math.abs(final.y-q.newPos.y)>.01)note('当前有位置约束，请先修改对应备注')}"),
 (" $('undo').disabled=!stack.length;", " $('undo').disabled=!stack.length;")
])
edit('template.html',[
 ("<button id=\"cabs\">只选柜体","<button id=\"cabs\" title=\"筛选模型和列表中的柜体\">只选柜体"),
 ("<div id=\"tourInfo\" hidden>", "<div id=\"tourInfo\" hidden>"),
 ("竖向参数<span>毫米","竖向参数<span>毫米"),
 ("<section id=\"form\">", "<section id=\"form\">")
])
