const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const root='E:/小红书装修参考图库',dir='work/release02'
const library=fs.readFileSync(root+'/索引.md','utf8').split("## 五、")[1].split(/\r?\n/).filter(l=>l.match(/^\| \d+ /)).map(line=>line.split('|').map(x=>x.trim()).filter(x=>x.startsWith('./'))[0]).filter(Boolean)
let groups=library.map(n=>path.join(root,n)).filter(n=>fs.existsSync(path.join(n,'images')))
if(!groups.length)groups=fs.readdirSync(root).map(n=>path.join(root,n)).filter(n=>fs.existsSync(path.join(n,'images')))
const files=groups.map(g=>fs.readdirSync(g+'/images').filter(s=>s.match(/\.(jpg|png|webp|jpeg)$/i)).map(f=>path.join(g,'images',f)))
fs.writeFileSync(dir+'/refs.json',JSON.stringify(files))
console.log(files.length,files.flat().length)
;(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:1440,height:1014}})
 const sel=process.argv.slice(2)
 const scans=sel.length?sel.map((id)=>files[id].map((src,j)=>[id+'.'+(j+1),src])).flat():files.map((arr,j)=>[j,arr[0]])
 for(let k=0;k<scans.length;k+=30){
 fs.writeFileSync(dir+'/ref.html','<style>body{margin:0;display:grid;grid-template-columns:repeat(6,240px);background:#222}div{height:202px;text-align:center;overflow:hidden;font:12px sans-serif;color:white}img{height:181px;width:100%;object-fit:contain;display:block}</style>'+scans.slice(k,k+30).map(([j,v])=>'<div><img src="'+pathToFileURL(v)+'">'+j+' '+path.basename(path.dirname(path.dirname(v))).slice(0,16)+'</div>').join(''))
 await p.goto(pathToFileURL(path.resolve(dir+'/ref.html')).href+'?'+k);await p.evaluate(()=>Promise.all([...document.images].map(m=>m.decode().catch(()=>{}))))
 await p.screenshot({path:dir+'/'+(sel.length?'edit':'ref')+k+'.jpg',quality:88})
 }
}finally{await b.close()}})()
