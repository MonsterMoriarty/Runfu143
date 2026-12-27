exec(open('fix.py',encoding='utf8').read().split("sub('make.py'")[0])
sub('ui.js',[
 ("topdown?.815:.875","topdown?.925:.865"),
 ("(mode===7?.85:","(mode===7?.90:"),
 ("const get=id=>","""const linked={'44E':['48C'],'42B':['48A'],'4B0':['4B0-basin'],'3C4':['497','496','430','438'],'38D':['3FA'],'540':['45C'],'457':['494'],'43E':['454'],'382':['504'],'383':['490','491']}
function change(id,p,reset=false){
 let members=linked[id]||[],prev=get(id),next=reset?base.get(id):{...prev,...p}
 let angle=(next.a-prev.a)*rad,c=Math.cos(angle),s=Math.sin(angle)
 commit(()=>{
 for(let h of members){
 let sub=get(h),x=sub.x-prev.x,y=sub.y-prev.y,delta=next.z-prev.z+next.h-prev.h
 if(angle||next.x!==prev.x||next.y!==prev.y||delta)patch(h,{x:clean(next.x+x*c-y*s,4),y:clean(next.y+x*s+y*c,4),a:clean(sub.a+next.a-prev.a,4),z:clean(sub.z+delta,4)})
 }
 if(reset)delete doc.patch[id];else patch(id,p)
 },[id,...members])
}
const get=id=>"""),
 ("commit(()=>patch(q.id,q.newPos),[q.id])","change(q.id,q.newPos)"),
 ("commit(()=>patch(id,{[k]:v}),[id])","change(id,{[k]:v})"),
 ("commit(()=>{delete doc.patch[o.id]},[o.id])","change(o.id,{},true)"),
 ("commit(()=>patch(focus,{[k]:clean(o[k]+n,4)}),[focus])","change(focus,{[k]:clean(o[k]+n,4)})"),
 ("+(o.note?'<br>'+o.note:'')","+(linked[o.id]?'<br>平移、转向与顶标高变化将联动 '+linked[o.id].map(id=>get(id).name).join('、')+'。':'')+(o.note?'<br>'+o.note:'')"),
 ("if(!e.target.value||", "if((['w','d','h'].includes(k)&&v<Math.min(base.get(id)[k]*.2,60))||!e.target.value||"),
 (" if(!topdown){cad.visible=false;", " if(!topdown){cad.visible=false;"),
 ("for(let l of lines.slice(0,269))for(let a of l)if(Math.hypot(p.x-a[0],p.z-a[1])<(camera.right-camera.left)/camera.zoom/width*9)p.set(a[0],0,a[1])","let dist=(camera.right-camera.left)/camera.zoom/width*9,snap=null;for(let l of lines.slice(0,269))for(let a of l){let d=Math.hypot(p.x-a[0],p.z-a[1]);if(d<dist){snap=a;dist=d}}if(snap)p.set(snap[0],0,snap[1])"),
 ("function selectItem(id){","function selectItem(id){\n if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0"),
 ("let group=room.value","let group=room.value"),
 ("if(group)events('shift',()=>{","if(group)events('shift',()=>{"),
 ("doc.settings=s.settings","doc.settings={...doc.settings,...s.settings}"),
 ("if(!s||s.project","if(!s||s.project"),
 ("document.addEventListener('click'","document.addEventListener('click'"),
 ("const seed=JSON.parse","const seed=JSON.parse"),
 ])
sub('template.html',[("存档与导出 ﹀","存档与导出 ▾"),("临时隐藏图层不影响导出。","临时隐藏图层不影响模型导出。")])
p=Path('../outputs/启动编辑.cmd');s=p.read_text('ascii')
s=s.replace("Get-ChildItem -LiteralPath . -Filter '*.html' | Where-Object Length -GT 500000 | Select-Object -First 1","Get-Item -LiteralPath (-join [char[]](20303,23429,30333,27169)+'.html')")
s=s.replace("(-join [char[]](20303,23429,30333,27169)+'.html')","((-join [char[]](20303,23429,30333,27169))+'.html')")
p.write_bytes(s.replace('\n','\r\n').encode('ascii'))

