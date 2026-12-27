const fs=require('fs'),sharp=require('sharp'),{DatabaseSync}=require('node:sqlite'),pad=n=>String(n).padStart(3,'0'),{pics,sources,stats}=require('./progress/inventory.json'),data=require('./exports/catalog.json')
let A=data.items.filter(x=>x.id.startsWith('RF-001-')),S=data.scenes.slice(0,18),notes=Object.fromEntries(sources.map(s=>[s.n,s])),byG={}
function store(f,o){fs.writeFileSync(f+'.new',typeof o==='string'?o:JSON.stringify(o,null,2));fs.renameSync(f+'.new',f)}
for(let p of pics){
let s=notes[p.note],code='G'+pad(p.g)
let r=p.note===1?S[p.k-1]:{...p,n:S.length+1,title:code+' · '+s.title.replace(/[<>"&]/g,''),room:s.md.match(/- 空间：([^\n、/ ]+)/)?.[1]||'未分类',ids:[]}
Object.assign(r,{note:p.note,code,g:p.g,author:s.author,url:s.url})
if(p.note!==1)S.push(r);byG[p.g]=r}
for(let [i,j] of stats.dup){byG[i].duplicate=byG[j].code;byG[j].duplicate=byG[i].code}
data.meta={title:'润府143 · 住宅素材馆',rules:data.meta.rules,sources:'来源按 scenes[].note 关联 notes，待识别原图不可作为已入库对象。'}
for(let a of A)for(let v of a.views)v.code=S[v.n-1].code
;(async()=>{
for(let f of fs.readdirSync('progress/labels').filter(x=>/^\d+\.txt$/.test(x))){
let note=parseInt(f),i=0
for(let line of fs.readFileSync('progress/labels/'+f,'utf8').trim().split(/\r?\n/)){
if(!line.trim())continue
let [cat,type,name,look,detail,...boxes]=line.trim().split(/\s+/),id='RF-'+pad(note)+'-'+pad(++i),views=[]
if(!boxes.length)throw Error(line)
for(let b of boxes){
let [g,x,y,r,t]=b.split(',').map(Number),s=byG[g]
let left=x*10,top=y*10,width=Math.min(s.width,10*r)-left,height=Math.min(s.height,10*t)-top
if(!(s.note===note&&width>0&&height>0&&r*10-s.width<10&&t*10-s.height<10))throw Error(line+' '+b)
let file=(cat==='饰面'?'materials':'objects')+'/'+id+'-'+(views.length+1)+'-'+b.replaceAll(',','_')+'.webp'
if(!fs.existsSync(file))await sharp(s.file).extract({left,top,width,height}).webp({lossless:true}).toFile(file)
views.push({id,file,n:s.n,code:s.code,scene:s.id,view:s.title,left,top,width,height,quality:Math.min(width,height)<90?'小局部，需对照原图':'矩形取景，可能含遮挡'})
if(!s.ids.includes(id))s.ids.push(id)}
A.push({id,cat,type,name,look,detail,views,photos:new Set(views.map(x=>S[x.n-1].hash||x.n)).size,rooms:[...new Set(views.map(x=>S[x.n-1].room))],model:'未建模',review:'待审核',size:'待确认',material:'实际材质及色号待确认',brand:'待确认',related:[]})
}}
for(let a of A)a.related=A.filter(b=>b.type===a.type&&b.id!==a.id).map(b=>b.id)
let report={...stats,withObjects:S.filter(s=>s.ids.length).length,objects:A.length,crops:A.reduce((n,a)=>n+a.views.length,0),pending:S.filter(s=>!s.ids.length).map(s=>s.code)}
let db=new DatabaseSync('database/runfu.sqlite')
db.exec('BEGIN;DELETE FROM evidence')
let obj=db.prepare('INSERT OR REPLACE INTO objects VALUES(?,?,?,?)'),ev=db.prepare('INSERT INTO evidence VALUES(?,?,?,?)'),pic=db.prepare('INSERT OR REPLACE INTO photos VALUES(?,?,?)')
for(let s of S)pic.run(s.n,s.src,JSON.stringify(s))
for(let a of A){obj.run(a.id,a.cat,a.name,JSON.stringify(a));for(let v of a.views)ev.run(v.file,a.id,v.n,JSON.stringify(v))}
for(let s of sources)db.prepare('INSERT OR REPLACE INTO metadata VALUES(?,?)').run('N'+pad(s.n),JSON.stringify(s))
db.exec('COMMIT');if(db.prepare('pragma foreign_key_check').all().length)throw Error('sql')
db.close()
data.items=A;data.scenes=S;data.notes=notes;data.progress=report
store('exports/catalog.json',data);store('web/catalog.js','const DB='+JSON.stringify(data));store('progress/status.json',report);console.log(report.withObjects,A.length,report.crops,report.pending.length)
})()
