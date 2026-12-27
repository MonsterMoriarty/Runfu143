const fs=require('fs'),{chromium}=require('playwright'),dir='work/release02/'
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:2100,height:1380}})
await p.setContent('<style>body{margin:0}</style><canvas width="2100" height="1380"></canvas>')
await p.evaluate(paths=>{
let c=document.querySelector('canvas').getContext('2d'),W=2100,H=1380
let seed=2345;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function font(size,word,x,y){c.fillStyle='#41362a';c.font=size+'px Georgia';c.textAlign='center';c.fillText(word,x,y)}
function line(points,stroke,width,fill){c.beginPath();for(let p of points)c.lineTo(...p);c.strokeStyle=stroke;c.lineWidth=width;c.stroke();if(fill){c.fillStyle=fill;c.fill()}}
function ring(x,y,r,w,col){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
c.fillStyle='#e5ce9e';c.fillRect(0,0,W,H)
for(let s=0;s<25000;s++){c.fillStyle=rand()>.5?'#674b2614':'#ffefcc26';c.fillRect(rand()*W,rand()*H,rand()*15,rand()*7)}
for(let m of [21,29,39,55]){c.strokeStyle='#493927';c.lineWidth=m==29?6:2;c.strokeRect(m,m,W-m*2,H-m*2)}
font(72,'O R B I S     T E R R A R U M',1050,156)
font(26,'M A R E    •    T E R R A    •    C A E L U M',1050,203)
const rad=Math.PI/180
for(let j of [-1,1]){
 let x=1050+487*j,y=727,r=456,cen=90*j
 function pt(a,b){return [x+r*Math.cos(b*rad)*Math.sin((a-cen)*rad),y-r*Math.sin(b*rad)]}
 for(let i of [r,r+6,r+18,r+22])ring(x,y,i,i==r?4:2,'#493a22')
 for(let i=0;i<360;i++)line([6, i%5==0?18:11].map(d=>[x+(r+d)*Math.cos(i*rad),y+(r+d)*Math.sin(i*rad)]),'#483320',2)
 for(let a=-90;a<=90;a+=10){
 line(Array.from({length:181},(_,i)=>pt(a+cen,i-90)),'#947852',a%30?1:2)
 line(Array.from({length:181},(_,i)=>pt(i-90+cen,a)),'#947852',a%30?1:2)}
 for(let path of paths){
 if(!path.some(([a,b])=>a*j>=0))continue
 let ar=path.map(([a,b])=>pt(a*j>=0?a:0,b))
 line(ar,'#7b5a35',6,'#9c916c');line(ar,'#e1c991',2)
 }
 for(let a of [-23.45,23.45])line(Array.from({length:181},(_,i)=>pt(i-90+cen,a)),'#93432f',2)
}
for(let [x,y,n] of [[474,414,'AMERICA'],[337,661,'PACIFICVM'],[750,858,'BRASILIA'],[1437,407,'ASIA'],[1158,668,'AFRICA'],[1710,986,'AVSTRALIA'],[1390,837,'INDICVM']])font(27,n,x,y)
for(let [x,y,r] of [[1050,1141,84],[1050,314,65],[190,201,90],[1910,201,90],[190,1179,90],[1910,1179,90]]){
 for(let a of [.6,.7,.97])ring(x,y,a*r,2,'#694829')
 for(let i=0;i<16;i++){const pt=(a,l)=>[x+r*l*Math.sin(a*rad),y-r*l*Math.cos(a*rad)];line([pt(i*22.5-11,.24),pt(i*22.5,i%2?.55:i%4?.74:1),pt(i*22.5+11,.24),[x,y]],'#57371a',2,i%2?'#7b4034':'#55482a')}}
font(28,'O C C I D E N S',562,1274);font(28,'O R I E N S',1537,1274)
},JSON.parse(fs.readFileSync(dir+'land.dat')))
await p.screenshot({path:dir+'atlas.png'})
await p.evaluate(()=>{
const el=document.querySelector('canvas');el.width=2100;el.height=475;let c=el.getContext('2d')
let g=c.createLinearGradient(0,0,0,475);g.addColorStop(0,'#131d38');g.addColorStop(.46,'#72b2d0');g.addColorStop(.62,'#efab80');g.addColorStop(1,'#1f345a');c.fillStyle=g;c.fillRect(0,0,2100,475)
let seed=111;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
c.fillStyle='#fff7ce';c.beginPath();c.arc(1443,179,64,0,6.29);c.fill()
for(let j=0;j<8;j++){let z=0;c.beginPath();c.moveTo(0,475)
 for(let x=0;x<=2100;x+=3){z=.97*z+10*rnd()-5;c.lineTo(x,170+38*j+z+40*Math.sin(j+x/138)+18*Math.cos(x/42+j)+28*Math.sin(j+x/290))}
 c.lineTo(2100,475);c.fillStyle=['#8495b7','#6c82a2','#547799','#3c5f86','#2a4a73','#183957','#132646','#071932'][j];c.fill()}
for(let j=0;j<250;j++){c.fillStyle='#fffcdeaa';c.fillRect(rnd()*2100,rnd()*121,1+rnd()*2,1.7)}
})
await p.screenshot({clip:{x:0,y:0,width:2100,height:475},path:dir+'horizon.png'})
}finally{await b.close()}})()
