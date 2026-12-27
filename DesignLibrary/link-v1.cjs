const fs=require('fs'),{DatabaseSync}=require('node:sqlite'),list=require('./models/v1/dimensions.json')
let db=new DatabaseSync('database/runfu.sqlite')
db.exec('BEGIN;CREATE TABLE IF NOT EXISTS model_versions(id TEXT,rev TEXT,meta TEXT,PRIMARY KEY(id,rev))')
let data=require('./exports/catalog.json')
for(let e of list){
let a=data.items.find(x=>x.id===e.id)
a.model='V1 比例估模 · 待审核';a.size=e.mm.join(' × ')+' mm（估算）';a.asset={...e,skp:'models/v1/'+a.id+'.skp',glb:'models/v1/'+a.id+'.glb',viewer:'models/v1/index.html#'+a.id}
db.prepare('INSERT OR REPLACE INTO model_versions VALUES(?,?,?)').run(a.id,'v1',JSON.stringify(a.asset))
db.prepare('UPDATE objects SET record=? WHERE id=?').run(JSON.stringify(a),a.id)}
db.exec('COMMIT');db.close()
fs.writeFileSync('exports/catalog.json',JSON.stringify(data,null,2));fs.writeFileSync('web/catalog.js','const DB='+JSON.stringify(data))
let s=fs.readFileSync('web/app.js','utf8')
if(!s.includes('function modelLinks'))s=s.replace("function tile(a)",`function modelLinks(a){return a.asset?'<div class="row"><a href="'+a.asset.viewer+'" target="_blank">查看模型 ↗</a><a download href="'+a.asset.skp+'">SKP ↓</a></div><small>'+a.size+'</small>':''}
function tile(a)`).replace("'+a.look+'</p><label>","'+a.look+'</p>'+modelLinks(a)+'<label>").replace("尺寸、品牌型号待确认。","实测尺寸、品牌型号待确认。").replace('未建模 · 申请后请导出清单。',"' +a.model+' · 申请后请导出清单。").replace("<p>同类对比","'+modelLinks(a)+'<p>同类对比")
fs.writeFileSync('web/app.js',s)
let html=fs.readFileSync('index.html','utf8')
if(!html.includes('models/v1'))html=html.replace('</nav>','</nav><a href="models/v1/index.html" target="_blank">三维样稿 · 4</a>').replace('所有条目待审核，实际用料、品牌型号与尺寸待确认。仅在选中并完成建模后提供 SKP。','所有条目待审核，实际用料、品牌型号与尺寸待确认。已估模对象可下载 SKP。')
fs.writeFileSync('index.html',html)

