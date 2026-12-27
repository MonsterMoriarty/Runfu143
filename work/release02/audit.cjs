const {chromium}=require('playwright'),fs=require('fs'),url=require('url'),path=require('path')
const dir='work/release02/',dest='outputs/润府143-日夜方案/'
;(async()=>{const b=await chromium.launch({channel:'chrome',headless:true})
try {
for(let variant of process.argv.slice(2)){
 const files=fs.readdirSync(dest+variant).filter(f=>f.endsWith('.png')).sort()
 let p=await b.newPage({viewport:{width:1480,height:300*Math.ceil(files.length/4)}})
 fs.writeFileSync(dir+'audit.html','<style>body{margin:0;display:grid;grid-template-columns:repeat(4,370px);font:14px Microsoft YaHei;background:#222;color:white}div{height:300px;text-align:center}img{width:100%;height:275px;display:block;object-fit:contain}</style>'+files.map(f=>'<div><img src="'+url.pathToFileURL(path.resolve(dest+variant,f))+'">'+f.slice(0,-4)+'</div>').join(''))
 await p.goto(url.pathToFileURL(path.resolve(dir+'audit.html')).href)
 let sizes=await p.evaluate(()=>Promise.all([...document.images].map(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]})))
 console.log(variant,files.length,JSON.stringify(sizes))
 await p.screenshot({path:dir+'audit'+variant+'.jpg',quality:90})
 await p.close()
}
}finally{await b.close()}})()
