from updateHeight import edit,Path
p=Path('ui.js')
s=p.read_text('utf8')
s=s[:s.index('const linked=')]+s[s.index('function change('):]
s=s[:s.index('const get=id=>')]+"""let current,onlyCab=false
const get=id=>current.byId.get(id)
const all=()=>current.items
"""+s[s.index('function snapshot('):]
s=s.replace("let members=linked[id]||[],prev=get(id)","let members=linked[id]||[],prev={...base.get(id),...doc.patch[id]}").replace("let sub=get(h),x","let sub={...base.get(h),...doc.patch[h]},x")
s=s.replace("if(reset)delete doc.patch[id];else","if(reset){delete doc.patch[id];delete doc.design[id];delete doc.remarks[id]}else")
s=s.replace("2750","2700").replace("cut=true","cut=false").replace(" return s\n}"," return migrated(s)\n}")
s=s.replace("dirty=true;flush();if(ids)ids.forEach(remake);else rebuild()","dirty=true;flush();recalc();showTour(mode)").replace("cut:cut?1120:0,ceiling:","cut:cut?1120:0,style:doc.style,ceiling:")
s=s.replace('let m=t.material.clone();m.userData.tmp=true;m.color.lerp(new T.Color(0x329285),.53);t.material=m',"if(doc.style==='white'){let m=t.material.clone();m.userData.tmp=true;m.color.lerp(new T.Color(0x329285),.32);t.material=m}")
s=s.replace("[[13000,22000,19000],[7550,520,6100],19400]", "[[12150,25700,16700],[7550,1220,6000],20200]").replace("[[11000,10000,8600],[11750,550,3150],7900]", "[[10750,14000,6600],[11750,1180,3150],8150]")
s=s.replace("if(!keep){cut=n<2||n===7;flag('cut',cut);rebuild();highlight()}","if(!keep&&cut){cut=false;rebuild();highlight()}\n showTour(n)")
s=s.replace("PerspectiveCamera(55,1,18","PerspectiveCamera(n>=8?73:55,1,18")
s=s.replace("$('mode').textContent=topdown?'平面 · X 向右 / Y 向下 · mm':(cut?'低墙 1120':'全高')+' · 竖向待核'","markMode()").replace("$('mode').textContent=(cut?'低墙 1120':'全高')+' · 竖向待核'","markMode()")
s=s.replace("filter(o=>(!room.value","filter(o=>(!onlyCab||isCabinet(o))&&(!room.value").replace("o.src+o.name).toLowerCase()","o.src+o.name+o.remark).toLowerCase()")
s=s.replace("(doc.patch[o.id]?'● ':'')","(hasEdit(o.id)?'● ':'')").replace("Object.keys(doc.patch).length","all().filter(o=>hasEdit(o.id)).length")
s=s.replace(" focus=id\n", " focus=id\n if(id&&!isCabinet(get(id))&&onlyCab){onlyCab=false;flag('cabs',false)}\n")
s=s.replace(" if(group)events('shift'"," form.insertAdjacentHTML('beforeend',changesPanel());bindPicking()\n if(group)events('shift'")
s=s.replace("'+o.name+'<span>'+o.id+'</span></h2><div class=\"grid\">","'+textsafe(o.name)+'<span>'+o.id+'</span></h2>'+editBlock(o)+'<h3 class=\"gutter\">位置与尺寸<span>毫米</span></h3><div class=\"grid\">")
s=s.replace(" for(let k in fields)$('prop'"," form.insertAdjacentHTML('beforeend','<h3>相邻对象<span>包围框间距</span></h3>'+nearby(o));bindRelation(o);bindPicking()\n for(let k in fields)$('prop'")
s=s.replace(" change(id,{[k]:v})"," change(id,{[k]:v});if(get(id)[k]!==v)note('备注约束生效，请编辑备注后调整')")
s=s.replace("if(/input|select/i","if(/input|select|textarea/i")
s=s.replace("ceiling:'净高 / 墙顶'","ceiling:'层高 / 墙顶'").replace(" commit(()=>{\n for(let o of all())"," if(all().some(o=>!o.off&&['window','slide','gap'].includes(o.type)&&o.z+o.h>next.ceiling))return note('有窗顶或洞口高于墙顶，请先调整')\n commit(()=>{\n for(let o of all())")
s=s.replace("doc.settings={...doc.settings,...s.settings}","for(let k of ['remarks','design'])Object.assign(doc[k],s[k]);doc.style=s.style;doc.settings={...doc.settings,...s.settings}")
s=s.replace("events('glb',()=>{note","events('relations',dumpRelations)\nevents('colour',()=>{recalc();download('当前配色.glb',new Blob([glb(all(),{...doc.settings,style:doc.style})],{type:'model/gltf-binary'}));note('已导出配色，网页木纹仅供预览')})\nevents('glb',()=>{recalc();note")
s=s.replace("events('png',()=>{let old","events('png',()=>{recalc();let old")
s=s.replace("async function init(){","async function init(){\n doc=valid(seed.doc||doc);initControls()")
s=s.replace(" updateList();heightPanel();pose(0);layers();inspector();draw()"," recalc();updateList();heightPanel();pose(0);layers();inspector();draw()")
s=s.replace("init()\n",Path('extra.js').read_text('utf8')+"\ninit()\n")
p.write_text(s,encoding='utf8')
edit('template.html',[
('白模工作台','白模与材质工作台'),
('住宅白模　/　DWG 01—03','住宅白模　/　材质与柜体'),
('导出当前模型　GLB</button>','导出全高白模　GLB</button><button id="colour">导出当前配色　GLB</button><button id="relations">导出备注与邻接　JSON</button>'),
('临时隐藏图层不影响模型导出。','隐藏图层仍导出。木纹仅供网页预览。'),
('<button id="cut" class="on">低墙','<button id="cut">剖切 1120'),
('<aside><section><h3>对象定位','''<aside><section id="options"><h3>材质预览<span>平面尺寸不变</span></h3><div id="swatches"></div>
<div class="row"><select class="wide" id="visit" aria-label="全景对照"></select><button id="cabs">只选柜体</button></div><div id="tourInfo" hidden></div></section>
<section><h3>对象定位'''),
('按空间筛选','按空间筛选'),('竖向参数<span>示意 · mm','竖向参数<span>毫米'),
('高度均需现场复核。','全屋墙顶按 2700 设置，其它竖向待核。'),
('点选模型或使用上方列表','点选模型或使用上方列表') if False else ('</style>',Path('v2.css').read_text('utf8')+'</style>')])
