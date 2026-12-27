const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url');
(async()=>{
let b=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await b.newPage({viewport:{width:1180,height:776},deviceScaleFactor:.6})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url.pathToFileURL(path.resolve('outputs/白模复核01/白模逐图复核.html')).href)
 let ids=[]
 for(let i=0;i<21;i++){
  await p.waitForFunction(i=>document.querySelector('#counter').textContent.startsWith(String(i+1).padStart(2,'0')),i)
  const id=await p.evaluate(async()=>{let img=document.querySelector('img');await img.decode();if(Math.max(img.naturalWidth,img.naturalHeight)<1660)throw Error('res');return document.querySelector('#num').innerText.slice(2)})
  ids.push(id);await p.screenshot({path:'work/verify1/check'+id+'.png'});await p.keyboard.press('ArrowRight')
 }
 await p.waitForFunction(()=>document.querySelector('#counter').textContent.startsWith('01'))
 await p.setViewportSize({width:390,height:844});await p.locator('nav button').last().click()
 await p.waitForFunction(()=>document.querySelector('#num').innerText.endsWith('08'))
 await p.screenshot({path:'work/verify1/phone.png',fullPage:true})
 if(new Set(ids).size!==21||errors.length)throw Error(JSON.stringify(errors));console.log(ids)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

