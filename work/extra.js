function markMode(){
 $('mode').textContent=(cut?'剖切 1120 · ':'全高 ')+doc.settings.ceiling+' mm'+(topdown?' · 平面':'')+'　/　'+styles[doc.style]
 $('cut').textContent=cut?'恢复全高':'剖切 1120'
 flag('cut',cut)
 for(const e of $('swatches').children) {e.classList.toggle('active',e.dataset.style===doc.style);e.setAttribute('aria-pressed',String(e.dataset.style===doc.style))}
}
function recalc(){
 const prev=current
 current=solveScene(doc)
 for(const o of current.items)if(!prev||prev.style!==doc.style||prev.ceiling!==doc.settings.ceiling||JSON.stringify(o)!==JSON.stringify(prev.byId.get(o.id)))remake(o.id)
 current.style=doc.style;current.ceiling=doc.settings.ceiling
 markMode()
}
const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]
function migrated(s){
 if(!s.heightEdition){
 if(s.settings.ceiling===2750){
 s.settings.ceiling=2700
 for(let [id,p] of Object.entries(s.patch))if(p.h===2750&&base.get(id)?.type==='wall'&&base.get(id).h===2700)delete p.h
 }
 s.heightEdition=2
 }
 s.remarks??={};s.design??={};s.style??='white'
 if(!Object.hasOwn(styles,s.style)||typeof s.remarks!=='object'||typeof s.design!=='object'||Array.isArray(s.design)||Array.isArray(s.remarks))throw Error('方案参数异常')
 const goodId=id=>/^[\w-]+$/.test(id)&&!Object.hasOwn(Object.prototype,id)
 for(let [id,v] of Object.entries(s.remarks))if(!goodId(id)||typeof v!=='string'||v.length>1200)throw Error('备注格式有误')
 for(let [id,q] of Object.entries(s.design)){
 if(!goodId(id)||!q||typeof q!=='object'||Array.isArray(q))throw Error('柜体格式有误')
 for(let [k,v] of Object.entries(q))if(!(k==='bays'&&Number.isInteger(v)&&v>=0&&v<=12||k==='finish'&&Object.hasOwn(finishNames,v)||k==='face'&&Object.hasOwn(faces,v)||k==='side'&&['E','W','N','S'].includes(v)))throw Error('饰面参数有误')
 }
 return s
}
function selectBox(id,txt,map,v){
 return '<label>'+txt+'<select class="wide" id="'+id+'">'+Object.entries(map).map(([x,label])=>'<option value="'+x+'" '+(x===String(v)?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
}
function closet(o){
 const allow=['cab','counter','island','shelf','vanity'].includes(o.type)
 const h=selectBox('finish','单件饰面',finishNames,o.finish||'auto')
 return '<div class="grid details">'+h+(allow?selectBox('face','柜门形式',faces,o.face||'auto')+selectBox('bays','横向分格',Object.fromEntries(Array.from({length:13},(_,i)=>[i,i?i+' 格':'自动'])),o.bays||0)+(o.type==='island'?'':selectBox('side','柜门朝向 · 俯视',{N:'图上',E:'图右',S:'图下',W:'图左'},o.side||'S')):'')+'</div>'
}
function nearby(o){
 return '<div class="links">'+neighbors(o,all()).map(n=>'<button data-pick="'+n.id+'">'+textsafe(n.name)+' <small>#'+n.id+'</small><span>'+n.where+' · '+n.mm+' mm</span></button>').join('')+'</div>'
}
function relationText(o){
 return (o.warning?'<div class="hint">'+textsafe(o.warning)+'</div>':'')+(o.relation?'<div class="done">'+textsafe(o.relation)+'</div>':'')+(o.review?'<div class="hint">待核　'+textsafe(o.review)+'</div>':'')+(o.off&&o.remark?'<div class="hint">已停用，重新启用后应用备注。</div>':'')
}
function editBlock(o){
 return '<label for="remark" class="topic">更改备注</label><textarea id="remark" maxlength="1200" rows="2" placeholder="这是鞋柜，靠右墙，到顶">'+textsafe(o.remark)+'</textarea><div class="row"><button class="primary" id="redoNote">按备注重新渲染</button><button id="nearCam">近看</button></div><div id="result">'+relationText(o)+'</div><details class="guide"><summary>可识别的写法与限制</summary><p>用逗号分开，例如「这是书柜，开放格，靠左墙」「这是床头灯，放在 #38D 上」「这是边柜，在 #3B0 左侧，留 100」。左右按俯视图，尺寸用毫米。可用落地、到顶、柜高 2200、底标高 150、胡桃木、百叶门。</p><p>采用本机规则。已识别的备注优先于对应手动值，清除备注可解除约束。难以识别的部分只记录。门窗、墙体及楼板请用数字调整。邻近间距按包围框估算。</p></details>'+closet(o)
}
function bindRelation(o){
 const id=o.id,t=$('remark')
 let started=false
 t.oninput=()=>{
 if(!started){stack.push(snapshot());if(stack.length>120)stack.shift();future=[];started=true}
 if(t.value)doc.remarks[id]=t.value;else delete doc.remarks[id]
 dirty=true;flush();updateList()
 $('result').textContent='原文已记录，点上方按钮应用。刷新时将自动计算。'
 }
 $('redoNote').onclick=()=>{recalc();updateList();inspector();draw();note(get(id).review?'已更新 · 有待核内容':'已重新渲染并更新相邻关系')}
 for(let key of ['finish','face','bays','side']){
 let field=$(key);if(!field)continue
 field.onchange=()=>{const val=key==='bays'?+field.value:field.value
 commit(()=>{
 let q=doc.design[id]??={}
 if(!val||val==='auto'||key==='side'&&val===base.get(id).side)delete q[key];else q[key]=val
 if(!Object.keys(q).length)delete doc.design[id]
 if(key==='finish'&&val!=='auto'&&doc.style==='white'){doc.style='walnut';note('已开启材质预览，可随时切回白模')}
 })}
 }
 $('nearCam').onclick=()=>{
 let obj=get(id),a=({N:Math.PI,E:Math.PI/2,W:-Math.PI/2,S:0}[obj.side]||0)-obj.a*rad
 let eye=Math.max(1300,Math.max(obj.w,obj.d,obj.h)*1.48)
 const target=[obj.x,obj.z+obj.h*.49,obj.y]
 pose(0);let p=new T.Vector3(...target)
 camera.position.copy(p).add(new T.Vector3(Math.sin(a+.33)*eye,eye*.55,Math.cos(a+.33)*eye))
 orb.target.copy(p);normalSize=eye*1.4;orb.update();resize();note('遮挡时可关闭墙柱图层或转动视角')
 }
}
function bindPicking(){for(const e of form.querySelectorAll('[data-pick]'))e.onclick=()=>selectItem(e.dataset.pick)}
function changesPanel(){
 const a=all().filter(o=>o.remark||o.warning)
 return a.length?'<h3 class="gutter">备注与提醒</h3><div class="links">'+a.map(o=>'<button data-pick="'+o.id+'">'+textsafe(o.name)+'　#'+o.id+(o.review?' · 待核':'')+'<small>'+textsafe(o.remark||o.warning)+'</small></button>').join('')+'</div>':''
}
function initControls(){
 $('swatches').innerHTML=Object.entries(styles).map(([id,label])=>'<button data-style="'+id+'"><i></i>'+label+'</button>').join('')
 for(let e of $('swatches').children)e.onclick=()=>commit(()=>doc.style=e.dataset.style)
 $('visit').innerHTML=option('','全景对照 · 13 处')+tour.map(([title],i)=>option(i+1,String(i+1).padStart(2,'0')+'　'+title)).join('')
 for(let i=0;i<tour.length;i++)cams.push([tour[i][4],tour[i][5],0])
 views.innerHTML=Array.from(views.options).slice(0,8).map(e=>e.outerHTML).join('')+tour.map(([title],i)=>option(i+8,'对照 · '+title)).join('')
 $('visit').onchange=()=>pose($('visit').value?7+Number($('visit').value):0)
 $('cabs').onclick=()=>{onlyCab=!onlyCab;flag('cabs',onlyCab);room.value='';$('search').value='';selectItem('');if(onlyCab)sel.focus()}
}
function showTour(n){
 const item=tour[n-8],e=$('tourInfo')
 $('visit').value=item?String(n-7):''
 e.hidden=!item
 if(item){
 e.innerHTML='<p>'+item[2]+'</p>'+item[3].split(' ').map(id=>'<button data-target="'+id+'">'+textsafe(get(id).name)+'</button>').join('')
 for(const b of e.querySelectorAll('button'))b.onclick=()=>selectItem(b.dataset.target)
 }
}
function dumpRelations(){
 recalc();inspector();draw()
 download('备注与邻接.json',new Blob([JSON.stringify({units:'mm',doc,objects:all().filter(o=>o.remark||o.warning||hasEdit(o.id)).map(o=>({id:o.id,原名:base.get(o.id).name,名称:o.name,备注:o.remark,应用:o.relation,待核:o.review,提醒:o.warning,相邻:neighbors(o,all()),当前参数:[o.x,o.y,o.z,o.w,o.d,o.h,o.a]}))},null,2)],{type:'application/json'}))
}
