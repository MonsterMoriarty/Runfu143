const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true})
try{const p=await b.newPage({viewport:{width:1660,height:1120}})
await p.goto(url.pathToFileURL(path.resolve('work/verify1/sheet.html')).href)
await p.evaluate(async()=>{await document.querySelector('img').decode();await document.fonts.ready})
await p.screenshot({path:'outputs/白模复核01/06a-景观阳台家具与门窗定位.png'})
}finally{await b.close()}})()
