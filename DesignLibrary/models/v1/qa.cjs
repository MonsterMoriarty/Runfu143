const {chromium}=require('playwright'),sharp=require('sharp')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1220,height:820}});p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(5000)
try{await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href);let imgs=[]
for(let i=0;i<4;i++){await p.locator('#tabs button').nth(i).click()
if(i===3)await p.evaluate(()=>pose(2.54,.26))
await p.waitForTimeout(390)
await p.screenshot({path:'compare'+i+'.jpg'})
let input=await sharp(await p.locator('#stage').screenshot()).resize(500).toBuffer()
imgs.push({input,left:i%2*500,top:Math.floor(i/2)*315})}
await sharp({create:{width:1000,height:630,channels:3,background:'#edeae4'}}).composite(imgs).jpeg({quality:93}).toFile('overview.jpg')
}finally{await b.close()}})()
