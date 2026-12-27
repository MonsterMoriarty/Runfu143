const fs=require('fs')
let a=fs.readFileSync('web/app.js','utf8').replace('function tile(a){let p=',`function tile(a){let code=$('q').value.toUpperCase().match(/\\bG\\d{3}\\b/)?.[0],vi=Math.max(0,a.views.findIndex(v=>v.code===code)),p=`).replace("pic(a.views[0].file,a.name,'detail('+id+')'","pic(a.views[vi].file,a.name,'detail('+id+','+vi+')'").replace("a.id+'　'+a.type","a.id+'　'+a.type+' · '+a.views[vi].code").replace("'<div class=tile>'+pic(a.file","'<div class=tile>'+pic(a.file").replace("s.ids.length?'已标注':'待识别'","s.ids.length?'已标注':'待识别'").replace("'+s.code+' · '+s.id", "'+s.code+(s.duplicate?' · 与 '+s.duplicate+' 同图':'')+' · '+s.id")
fs.writeFileSync('web/app.js',a)
let p=fs.readFileSync('publish.cjs','utf8').replace('for(let a of A)for(let v',`for(let [i,j] of stats.dup){byG[i].duplicate=byG[j].code;byG[j].duplicate=byG[i].code}
data.meta={title:'润府143 · 住宅素材馆',rules:data.meta.rules,sources:'来源按 scenes[].note 关联 notes，待识别原图不可作为已入库对象。'}
for(let a of A)for(let v`).replace('views.map(x=>x.n)','views.map(x=>S[x.n-1].hash||x.n)')
fs.writeFileSync('publish.cjs',p)
