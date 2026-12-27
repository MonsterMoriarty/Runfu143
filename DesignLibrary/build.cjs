const fs=require('fs'),sharp=require('sharp'),{DatabaseSync}=require('node:sqlite'),path=require('path'),crypto=require('crypto')
const root='E:/小红书装修参考图库',dir=root+'/'+fs.readdirSync(root).find(x=>x.startsWith('1_没有喧嚣'))
const read=p=>fs.readFileSync(p,'utf8'),write=(p,x)=>fs.writeFileSync(p,typeof x==='string'?x:JSON.stringify(x,null,2))
const note=read(dir+'/笔记信息.md')
if(!note.includes('692423fd000000001e0057b8')||!read(root+'/索引.md').includes(path.basename(dir)))throw Error('笔记不符')
for(let d of ['references','objects','database','exports','reports','models','progress','materials','collections','web'])fs.mkdirSync(d,{recursive:true})
const titles='床边与挂衣区|壁炉左侧正视|壁炉右侧斜视|壁炉右侧正视|餐桌侧后方|沙发左侧正视|沙发右侧正视|餐桌斜后方|客厅全景|床头右侧近景|床尾正视|卧室向窗侧|梳妆区斜视|书桌俯视|书桌斜视|琴房向窗侧|钢琴正视|书桌正视'.split('|')
const scenes=[],items=[],refs=[],pad=n=>String(n).padStart(3,'0')
;(async()=>{
write('references/笔记信息.md',note)
for(let n=1;n<=18;n++){
let f=String(n).padStart(2,'0')+'.webp',src=dir+'/images/'+f,file='references/'+f,raw=fs.readFileSync(src)
if(!fs.existsSync(file))fs.copyFileSync(src,file)
if(!raw.equals(fs.readFileSync(file)))throw Error('原图不同 '+f)
let {width,height}=await sharp(raw).metadata()
scenes.push({n,id:'N001-P'+pad(n),title:titles[n-1],room:n==1?'床侧':n==5||n==8?'餐厨':n<=9?'客厅':n<=13?'卧室':n<=15?'书桌区':'琴房',src,file,width,height,hash:crypto.createHash('sha256').update(raw).digest('hex'),ids:[]})}
let i=0
for(let line of read('catalog.txt').trim().split(/\r?\n/)){
let [cat,type,name,look,detail,...boxes]=line.split(' '),id='RF-001-'+pad(++i),views=[]
for(let b of boxes){
let [n,x,y,r,t]=b.split(',').map(Number),s=scenes[n-1],left=x*10,top=y*10,width=Math.min(s.width,r*10)-left,height=Math.min(s.height,t*10)-top
if(!(width>0&&height>0&&r*10-s.width<10&&t*10-s.height<10))throw Error(name+b)
let file=(cat==='饰面'?'materials':'objects')+'/'+id+'-'+(views.length+1)+'.webp'
let crop={left,top,width,height}
if(!fs.existsSync(file)||process.env.RECROP)await sharp(s.file).extract(crop).webp({lossless:true}).toFile(file)
let m=await sharp(file).metadata()
if(m.width!==width||m.height!==height)throw Error(file)
let ref={id,n,file,...crop,scene:s.id,view:s.title,quality:Math.min(width,height)<90?'小局部，需对照原图':'矩形取景，可能含遮挡'}
views.push(ref);refs.push(ref);if(!s.ids.includes(id))s.ids.push(id)
}
items.push({id,cat,type,name,look,detail,views,photos:new Set(views.map(v=>v.n)).size,rooms:[...new Set(views.map(v=>scenes[v.n-1].room))],model:'未建模',review:'待审核',size:'待确认',material:'外观仅据照片，实际材质及色号待确认',brand:'待确认',related:[]})
}
for(let a of items)a.related=items.filter(b=>b.type===a.type&&b.id!==a.id).map(b=>b.id)
const rules='仅选已审核库内对象。不得臆造、替换或补绘。建模申请不代表渲染授权。几何以用户确认的网页白模为准。'
let meta={author:'小海螺',url:note.match(/https:[^\s]+/)[0],title:note.split('\n')[0].slice(2).trim(),rules,note}
let db=new DatabaseSync('database/runfu.sqlite')
db.exec('BEGIN; DROP TABLE IF EXISTS evidence; DROP TABLE IF EXISTS objects; DROP TABLE IF EXISTS photos; CREATE TABLE photos(n INTEGER PRIMARY KEY,source TEXT,record TEXT); CREATE TABLE objects(id TEXT PRIMARY KEY,category TEXT,name TEXT,record TEXT); CREATE TABLE evidence(file TEXT PRIMARY KEY,id TEXT REFERENCES objects(id),n INTEGER REFERENCES photos(n),crop TEXT);CREATE TABLE IF NOT EXISTS metadata(k TEXT PRIMARY KEY,v TEXT)')
db.prepare('INSERT OR REPLACE INTO metadata VALUES(?,?)').run('N001',JSON.stringify(meta))
for(let s of scenes)db.prepare('INSERT INTO photos VALUES(?,?,?)').run(s.n,s.src,JSON.stringify(s))
for(let a of items)db.prepare('INSERT INTO objects VALUES(?,?,?,?)').run(a.id,a.cat,a.name,JSON.stringify(a))
for(let r of refs)db.prepare('INSERT INTO evidence VALUES(?,?,?,?)').run(r.file,r.id,r.n,JSON.stringify(r))
db.exec('COMMIT')
let rows=t=>db.prepare('SELECT record FROM '+t).all().map(x=>JSON.parse(x.record))
let data={meta,items:rows('objects'),scenes:rows('photos')}
write('exports/catalog.json',data);write('web/catalog.js','const DB='+JSON.stringify(data))
for(let folder of ['materials','objects'])for(let f of fs.readdirSync(folder))if(/^RF-001-\d{3}-\d+\.webp$/.test(f)&&!refs.some(v=>v.file===folder+'/'+f))fs.renameSync(folder+'/'+f,'progress/old-'+f);let report={photos:scenes.length,objects:items.length,crops:refs.length,multi:items.filter(a=>a.photos>1).length,small:refs.filter(v=>v.width<90||v.height<90).length,counts:scenes.map(s=>s.ids.length),integrity:db.prepare('pragma integrity_check').get(),foreign:db.prepare('pragma foreign_key_check').all()}
console.log(report);write('reports/check.json',report);write('progress/N001.json',{status:'试点待审，未建模',pending:744,photos:scenes.map(({id,hash,ids})=>({id,hash,ids}))})
db.close()
})()

