const $=id=>document.getElementById(id),{items:A,scenes:S}=DB,D=$('d'),key='runfu.n001.v1',chosen=new Set(),find=id=>A.find(a=>a.id===id),modes=['对象','饰面','造型','原图搭配','我的选择'],states=['未选择','喜欢','备选','排除'],opts=a=>a.map(x=>'<option>'+x+'</option>').join(''),photo=n=>S[n-1]
let prefs={},mode=0,trail=[]
try{prefs=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
const pref=id=>prefs[id]||{status:'未选择',model:false,note:''}
function update(id,k,v){if(k==="model"&&pref(id).status==="排除")return;let p=prefs[id]={...pref(id),[k]:v};if(p.status==='排除')p.model=false;try{localStorage.setItem(key,JSON.stringify(prefs))}catch{$('msg').textContent='无法本地保存，请导出备份'}render()}
$('intro').textContent=DB.progress.notes+' 篇 · '+S.length+' 张原图 · '+DB.progress.withObjects+' 张已有标注 · '+A.length+' 条档案 · '+A.reduce((n,a)=>n+a.views.length,0)+' 个局部取景'
$('room').innerHTML=opts(['所有空间',...new Set(S.map(s=>s.room))])
$('status').innerHTML=opts(['选择状态',...states,'申请建模','有备注'])
function reset(m=mode){mode=m;$('q').value='';$('cat').innerHTML=opts(['全部类别',...new Set(A.filter(a=>m===1||m===2?a.cat===modes[m]:true).map(a=>m===1||m===2?a.type:a.cat))]);for(let s of ['room','status','multi'])$(s).selectedIndex=0;render()}
for(let s of ['q','cat','room','multi','status'])$(s).oninput=render
const pic=(file,name,action,label)=>'<button class=art onclick="'+action+'"><img loading=lazy src="'+file+'" alt="'+name+'"><span>'+label+'</span></button>'
function render(){
$('nav').innerHTML=modes.map((x,i)=>'<button class="'+(mode===i?'on':'')+'" onclick="reset('+i+')">'+x+'</button>').join('')
$('hero').style.display=mode?'none':''
let terms=$('q').value.trim().toLowerCase().split(/\s+/),f=$('status').value
let results=A.filter(a=>{let p=pref(a.id),fields=[a.cat,a.type,a.name,a.id,a.look,a.detail,...a.rooms,...a.views.map(v=>[v.code,v.scene,v.view,photo(v.n).author,photo(v.n).title].join(' ')),p.note].join(' ').toLowerCase()
return (mode!==1&&mode!==2||a.cat===modes[mode])&&(mode!==4||p.status!==states[0]||p.model||p.note)&&(!$('cat').selectedIndex||[a.cat,a.type].includes($('cat').value))&&(!$('room').selectedIndex||a.views.some(v=>photo(v.n).room===$('room').value&&terms.every(t=>[fields.split('n001-p')[0],v.code,v.scene,v.view,photo(v.n).author,p.note].join(' ').toLowerCase().includes(t))))&&(!$('multi').selectedIndex||(a.photos>1?1:2)===$('multi').selectedIndex)&&(!$('status').selectedIndex||f===p.status||f==='申请建模'&&p.model||f==='有备注'&&p.note)&&terms.every(t=>fields.includes(t))})
const matches=new Set(results.map(a=>a.id)),filter=['cat','multi','status'].some(k=>$(k).selectedIndex)
let list=mode===3?S.filter(s=>(!$('room').selectedIndex||s.room===$('room').value)&&terms.every(t=>!/^g\d+$/.test(t)||s.code.toLowerCase()===t)&&(s.ids.some(id=>matches.has(id))||!filter&&terms.every(t=>[s.id,s.code,s.title,s.author,s.ids.length?'已标注':'待识别'].join(' ').toLowerCase().includes(t)))).sort((a,b)=>a.g-b.g):results
$('count').textContent=list.length+(mode===3?' 张整图':' 条档案')+'　·　待建模 '+A.filter(a=>pref(a.id).model).length
$('cmp').textContent='对比 '+chosen.size+' / 4'
$('hint').textContent=mode===3?'可搜 G 编号、作者、标题或“待识别”。选择下方对象可定位至照片中的对应位置。':'图数按不同原图统计。重复席位、同款成组小件和局部视图保留在详情中。点击申请建模加入清单，再点可撤销。导出清单后即可按编号建模。'
$('grid').innerHTML=list.map(a=>mode===3?'<div class=tile>'+pic(a.file,a.title,'scene('+a.n+')',a.ids.length?a.ids.length+' 条 · 待复核':'待识别')+'<h3>'+a.title+'</h3><small>'+a.code+' · '+a.id+'　'+a.width+' × '+a.height+'</small></div>':tile(a)).join('')||'<p>暂无匹配记录</p>'
}
function modelLinks(a){return a.asset?'<div class="row"><a href="'+a.asset.viewer+'" target="_blank">查看模型 ↗</a><a download href="'+a.asset.skp+'">SKP ↓</a></div><small>'+a.size+'</small>':''}
function tile(a){let code=$('q').value.toUpperCase().match(/\bG\d{3}\b/)?.[0],vi=Math.max(0,a.views.findIndex(v=>v.code===code)),p=pref(a.id),id="'"+a.id+"'"
return '<div class=tile>'+pic(a.views[vi].file,a.name,'detail('+id+','+vi+')',a.photos+' 图 · '+a.views.length+' 处')+'<div class="actions"><button class="pick '+(p.status==='喜欢'?'on':'')+'" onclick="update('+id+',\'status\',\''+(p.status==='喜欢'?'未选择':'喜欢')+'\')">'+(p.status==='喜欢'?'♥':'♡')+' 喜欢</button><button class="request '+(p.model?'on':'')+'" aria-pressed="'+!!p.model+'" '+(p.status==='排除'?'disabled title="请先解除排除"':'')+' onclick="update('+id+',\'model\','+!p.model+')">'+(p.model?'✓ 撤销申请':'申请建模')+'</button></div><h3>'+a.name+'</h3><small>'+a.id+'　'+a.type+' · '+a.views[vi].code+'</small><p>'+a.look+'</p>'+modelLinks(a)+'<label><input type=checkbox '+(chosen.has(a.id)?'checked':'')+' onchange="toggle('+id+',this)"> 对比</label>　<small>'+(p.model?'已申请建模':p.status)+'</small></div>'}
function toggle(id,el){if(chosen.has(id))chosen.delete(id);else if(chosen.size<4)chosen.add(id);else{el.checked=false;alert('最多同时对比四项')} $('cmp').textContent='对比 '+chosen.size+' / 4'}
function show(fn,body,title,replace=false){
if(!D.open){trail=[];D.showModal()}
if(replace)trail.pop();trail.push(fn)
D.innerHTML='<div class="head row">'+(trail.length>1?'<button onclick="trail.pop();trail.pop()()">← 返回</button>':'')+'<strong>'+title+'</strong><button onclick="D.close()">关闭 ×</button></div>'+body;D.scrollTop=0}
function large(f){$('big').src=f;$('zoom').showModal()}
function stage(file,box=''){return '<div class=stage><div class=photo><img src="'+file+'" onclick="large(this.src)" title="点击放大">'+box+'</div></div>'}
function chips(ids,n){return '<div class=chips>'+ids.map(id=>'<button onclick="detail(\''+id+'\','+(n?Math.max(0,find(id).views.findIndex(v=>v.n===n)):0)+','+!!n+')">'+find(id).name+'</button>').join('')+'</div>'}
function scene(n){let s=photo(n)
show(()=>scene(n),'<div class=split><div>'+stage(s.file)+'<div class=strip>'+S.filter(t=>t.note===s.note).map(t=>'<button class="'+(n===t.n?'on':'')+'" onclick="scene('+t.n+')"><img src="'+t.file+'">'+t.code+'</button>').join('')+'</div></div><section class=info><small>'+s.code+(s.duplicate?' · 与 '+s.duplicate+' 同图':'')+' · '+s.id+' · '+s.width+' × '+s.height+'</small><h2>'+s.title+'</h2><a target=_blank href="'+s.file+'">打开完整原图 ↗</a><p>'+(s.ids.length?'本图搭配 · '+s.ids.length+' 条　待复核':'已归档 · 待识别')+'</p>'+chips(s.ids,n)+'<hr><a target="_blank" rel="noopener" href="'+s.url+'">查看来源 ↗</a><details><summary>笔记信息</summary><div id="noteText" style="white-space:pre-wrap;overflow-wrap:anywhere"></div></details>'+'</section></div>',s.room+' / 原图搭配');$('noteText').textContent=DB.notes[s.note].md}
function detail(id,k=0,full=false,rep=false){
let a=find(id),v=a.views[k],s=photo(v.n),p=pref(id),box='<i style="left:'+v.left/s.width*100+'%;top:'+v.top/s.height*100+'%;width:'+v.width/s.width*100+'%;height:'+v.height/s.height*100+'%"></i>'
show(()=>detail(id,k,full),'<div class=split><div>'+stage(full?s.file:v.file,full?box:'')+'<div class=strip>'+a.views.map((t,i)=>'<button onclick="detail(\''+id+'\','+i+','+full+',true)" class="'+(i===k?'on':'')+'"><img src="'+t.file+'">'+t.code+' · '+(i+1)+'</button>').join('')+'</div></div><section class=info><small>'+id+'　/　'+a.cat+'　/　'+a.type+'</small><h2>'+a.name+'</h2><div class=row><button class=dark id=swap>'+(full?'查看局部':'原图定位')+'</button><button onclick="scene('+v.n+')">同图搭配</button><a target=_blank href="'+s.file+'">整图 ↗</a></div><p>'+v.code+' · '+v.scene+' · '+s.title+'<br><small>'+v.width+' × '+v.height+'　'+v.quality+' · 点击图片放大</small></p><b>'+a.look+'</b><p>'+a.detail+'</p><small>'+a.material+'。实测尺寸、品牌型号待确认。仅保留真实取景，局部可能含邻物。</small><hr><div class=row><select id=vote>'+opts(states)+'</select><button id=apply></button></div><textarea placeholder="记录喜欢的细节、疑问或需排除的部分" id=memo></textarea><small>' +a.model+' · 申请后请导出清单。排除会撤销申请。</small>'+modelLinks(a)+'<p>同类对比 · 点开查看差异</p>'+chips(a.related)+'<p>本图同时出现</p>'+chips(s.ids.filter(x=>x!==id),v.n)+'</section></div>',a.name+'　'+(k+1)+' / '+a.views.length,rep)
$('swap').onclick=()=>detail(id,k,!full,true)
$('vote').value=p.status;$('memo').value=p.note
let sync=()=>{$('apply').disabled=pref(id).status==='排除';$('apply').textContent=pref(id).model?'撤销建模申请':'申请建模';$('apply').className=pref(id).model?'on':''}
sync();$('vote').onchange=e=>{update(id,'status',e.target.value);sync()};$('memo').onchange=e=>update(id,'note',e.target.value);$('apply').onclick=()=>{update(id,'model',!pref(id).model);sync()}
}
function compare(){if(chosen.size<2)return alert('请勾选 2 至 4 项')
show(compare,'<div class=compare>'+[...chosen].map(id=>{let a=find(id);return '<section><img src="'+a.views[0].file+'"><h3>'+a.name+'</h3><small>'+id+' · '+a.photos+' 图</small><p>'+a.look+'</p><p>'+a.detail+'</p><button onclick="detail(\''+id+'\')">查看视角</button></section>'}).join('')+'</div>','并排对比')}
function saveList(only){let a=document.createElement('a'),data=only?A.filter(x=>pref(x.id).model).map(x=>({...x,choice:pref(x.id)})):{key,prefs}
if(only&&!data.length)return alert('暂无申请，请打开对象详情选择申请建模')
a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=only?'Runfu143-待建模.json':'Runfu143-选择备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('load').onchange=async e=>{try{let t=JSON.parse(await e.target.files[0].text());if(t.key!==key)throw Error()
let next={};for(let [id,p] of Object.entries(t.prefs)){if(!find(id)||!states.includes(p.status)||typeof p.note!=='string'||typeof p.model!=='boolean'||p.status==='排除'&&p.model)throw Error();next[id]=p}
if(confirm('将用备份替换当前选择和备注，继续吗？')){localStorage.setItem(key,JSON.stringify(next));prefs=next;reset(4)}}catch{alert('无法导入，请确认是本馆的选择备份。')}e.target.value=''}
reset(0)
