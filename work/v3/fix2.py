exec(open('v3/bridge.py').read().split("use('../outputs")[0])
use('v3/revise.js',[("x=>x.asset===root&&x.sourceId","x=>(x.asset===root||x.sceneOriginal)&&x.sourceId")])
use('v3/projects.js',[
 ("</button></div><small>每次导入整屋","</button>'+(!isHome&&doc.extra.some(o=>o.sourceId)?'<button id=\"newVersion\">对照更新本项目</button>':'')+'</div><small>每次导入整屋"),
 (" events('startImport',"," if($('newVersion'))events('newVersion',()=>choose('revise'))\n events('startImport',"),
 ("let p=await requestJSON('/new',JSON.stringify({title})),prefix","if(command==='revise')return reviewRevision(f,format,bytes)\n  let p=await requestJSON('/new',JSON.stringify({title,preparing:true})),prefix"),
 ("d.extra=items;d.assets=","delete d.preparing;d.extra=items.map(o=>({...o,sceneOriginal:true}));d.sourceAsset=result.key;d.assets="),
 ("if(dirty)await flush()", "if(dirty&&!busy)await flush()\n for(let t=0;t<50&&busy;t++)await new Promise(done=>setTimeout(done,50))"),
 ("const saved=valid(q);await loadResources(saved)","const saved=valid(q);await loadResources(saved);for(const it of saved.extra)if(it.type==='asset')partsOf(it)"),
 ("for(const key of d.assets??[]){","for(const key of new Set((d.extra||[]).filter(o=>o.type==='asset').map(o=>o.asset))){")
])
use('v3/tools.js',[("for(const id of o.origins)patch(id,{off:false})","for(const id of o.origins)patch(id,{off:false})")])
use('v3/page.py',[
 ("u=u.rsplit('init()',1)","""u=u.replace("s.extra??=[];s.custom??={};s.assets??=[]","s.extra??=[];s.custom??={};s.assets??=[];validateItems(s)")
u=u.replace("title='+o.id","title='+o.id")
u=u.rsplit('init()',1)"""),
 ("part('tools.js'),part('projects.js')","part('tools.js'),part('revise.js'),part('projects.js')")])
use('../outputs/Studio3/server.py',[
 ("try:projects.append(info(read(f)))","try:\n                        doc=read(f)\n                        if not doc.get('preparing'):projects.append(info(doc))"),
 ("validate(doc,pid);atomic(p/'current.json'","if q.get('preparing'):doc['preparing']=True\n                validate(doc,pid);atomic(p/'current.json'"),
 ("atomic(p/'history'/(stamp()+'.json'),f.read_bytes())","if not read(f).get('preparing'):atomic(p/'history'/(stamp()+'.json'),f.read_bytes())"),
 ("edits=len(set(d.get('patch',{}))|set(d.get('custom',{}))|set(d.get('remarks',{})))","edits=len(set(d.get('patch',{}))|set(d.get('design',{}))|set(d.get('custom',{}))|set(d.get('remarks',{})))")
])
use('v3/imports.js',[("source:root.userData.id,parts:[]","source:root.userData.id||root.userData.name?.match(/^([A-Za-z0-9-]+) · /)?.[1],parts:[]")])

