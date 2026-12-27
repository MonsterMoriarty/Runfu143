const {chromium}=require('playwright'),path=require('node:path'),cp=require('node:child_process')
;(async()=>{
const home=path.resolve('outputs/Studio3')
const srv=cp.spawn(path.join(home,'runtime','python.exe'),['server.py','--quiet'],{cwd:home,windowsHide:true,env:{...process.env,RF3_PORT:'49825'}})
let browser
try{
 await new Promise((ok,no)=>{srv.stdout.once('data',ok);srv.on('error',no)})
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1480,height:890}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.route('**/*',r=>r.request().method()==='GET'?r.continue():r.abort())
 await p.goto('http://127.0.0.1:49825/')
 await p.waitForSelector('#busy',{state:'hidden',timeout:32000})
 for(const index of [1,3,4]){
  await p.selectOption('#views',{index})
  await p.locator('#cv').screenshot({path:'work/atelier/studio-'+index+'.png'})
 }
 await p.locator('#drawings').evaluate(e=>e.click())
 await p.waitForSelector('#sheetCards canvas')
 await p.locator('#sheetCards').screenshot({path:'work/atelier/sheets.png'})
 console.log('QA',await p.locator('#printStatus').innerText(),errors)
 if(errors.length)throw Error(errors.join(','))
}finally{if (browser)await browser.close();srv.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
