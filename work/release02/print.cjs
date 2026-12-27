const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),fs=require('node:fs')
const dir=path.resolve('outputs/润府143-日夜方案/'), file=name=>url.pathToFileURL(path.join(dir,name)).href;
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true})
try{const p=await b.newPage({viewport:{width:1440,height:1000}});const issues=[];p.on('pageerror',err=>issues.push(String(err)))
 await p.goto(file('设计修改方案.html'),{timeout:90000});await p.emulateMedia({media:'print'})
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))})
 const check=await p.evaluate(()=>Array.from(document.querySelectorAll('article'),(a,i)=>{
 let f=a.querySelector('footer'),fr=f?.getBoundingClientRect().y||a.getBoundingClientRect().bottom
 let bad=Array.from(a.querySelectorAll('p,img,table,h3,svg,.sw,.caption,.credit')).filter(n=>n.getBoundingClientRect().bottom>fr+.5||n.getBoundingClientRect().right>a.getBoundingClientRect().right+.5).map(n=>[n.tagName,n.innerText?.slice(0,26),Math.ceil(n.getBoundingClientRect().bottom-fr)])
 return [i+1,bad]}).filter(t=>t[1].length))
 console.log('print page overflow',JSON.stringify(check))
 if(!process.argv.includes('quick')){
 const sharp=require('sharp')
 const dest=path.join('work','release02','printmedia')
 fs.mkdirSync(dest,{recursive:true})
 const paths=await p.evaluate(()=>Array.from(document.images,i=>i.src))
 const mapping=new Map()
 for(let urlstr of new Set(paths.filter(u=>u.startsWith('file:')))){
 const jpg=path.resolve(dest,mapping.size+'.jpg')
 await sharp(url.fileURLToPath(urlstr)).jpeg({quality:urlstr.includes('09-')?96:92,chromaSubsampling:"4:4:4"}).toFile(jpg)
 mapping.set(urlstr,url.pathToFileURL(jpg).href)
 }
 await p.evaluate(async mapping=>{let d=new Map(mapping);await Promise.all([...document.images].map(async im=>{if(d.has(im.src))im.src=d.get(im.src);await im.decode()}))},Array.from(mapping))
 await p.pdf({path:path.join(dir,'设计修改方案.pdf'),preferCSSPageSize:true,printBackground:true,timeout:180000})
 }
 await p.emulateMedia({media:'screen'})
 await p.setContent('<html><body style="margin:0"><img width="1200" src="'+file("全屋灯位.svg")+'"></body></html>');await p.locator("img").screenshot({path:'work/release02/lcheck.png'})
 await p.setViewportSize({width:1440,height:920})
 await p.goto(file('打开图册.html'))
 await p.waitForSelector('#photo[src]')
 for(const [i,mode] of [[1,2],[6,0],[8,1],[20,2],[22,1],[0,1]]){
  await p.selectOption('#choice',String(i));await p.locator('#modes button').nth(mode).click();await p.locator('#photo').evaluate(im=>im.decode())
  const parts=await p.evaluate(()=>[location.hash,document.querySelector('#photo').getAttribute('src'),document.body.scrollWidth])
  console.log(parts)
 }
 await p.screenshot({path:'work/release02/gallery.png'})
 await p.keyboard.press('ArrowRight');await p.keyboard.press('3')
 await p.setViewportSize({width:390,height:844})
 await p.screenshot({path:'work/release02/mobile.png'})
 console.log('mobile',await p.evaluate(()=>[location.hash,document.body.scrollWidth,document.querySelectorAll('option').length]),'errors',issues)
}finally{await b.close()}})()
