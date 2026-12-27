const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true})
try{const p=await b.newPage({viewport:{width:1660,height:1120}})
for (let tag of ['白模','日景','夜景']){
await p.goto(url.pathToFileURL(path.resolve('work/release02/sheet.html')).href+'?'+encodeURIComponent(tag))
await p.evaluate(async()=>{await document.querySelector('img').decode();await document.fonts.ready})
console.log(tag,await p.evaluate(()=>[document.body.scrollHeight,document.querySelector('aside').scrollHeight]))
await p.screenshot({path:'outputs/润府143-日夜方案/'+tag+'/09-景观阳台家具与门窗定位.png'})
}}finally{await b.close()}})()
