const fs=require('fs'),{chromium}=require('playwright'),url=require('node:url'),path=require('path');
const dest='outputs/润府143-日夜方案'
;(async()=>{
const b=await chromium.launch({headless:true,channel:'chrome'})
try{
 const pg=await b.newPage({viewport:{width:1540,height:884}})
 let doc='<meta charset="utf-8"><style>body{margin:0;background:#f6f2e9;color:#273f34;font:19px Microsoft Yahei;padding:31px 44px}header,footer{display:flex;justify-content:space-between;align-items:baseline}header{height:80px}b{font:700 42px SimSun;letter-spacing:6px}main{display:grid;grid-template-columns:1.37fr 1fr 1fr;grid-template-rows:389px 289px;gap:14px;height:692px}div{position:relative}div:first-child{grid-row:1/3}img{height:100%;width:100%;object-fit:cover;position:absolute;inset:0}div:first-child img{object-position:67% center}div span{position:absolute;bottom:0;left:0;background:#163128df;color:#faf8f0;padding:8px 16px;font:17px Microsoft Yahei;letter-spacing:2px}footer{margin-top:21px;color:#715e46;font-size:17px}</style><header><b>炉火与海图</b><span>南昌润府　143 ㎡　　 /　　 住宅空间设计</span></header><main>'
 for(let [tag,no,key] of [['夜景','02','炉边'],['日景','03','窗边吧台'],['夜景','07','转角书架'],['日景','17','客餐厅'],['夜景','20','电竞双工位']]){
 let name=fs.readdirSync(path.join(dest,tag)).find(f=>f.startsWith(no+'-'))
 doc+='<div><img src="'+url.pathToFileURL(path.resolve(dest,tag,name))+'"><span>'+no+'　'+key+'</span></div>'
 }
 fs.writeFileSync('work/release02/montage.html',doc+'</main><footer><span>浅木　 /　 驼色织物　 /　 松针绿　 /　 旧铜</span><span>日景与夜景选页</span></footer>')
 await pg.goto(url.pathToFileURL(path.resolve('work/release02/montage.html')).href)
 await pg.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
 await pg.screenshot({path:dest+'/方案选页.jpg',quality:94})
}finally{await b.close()}})()
