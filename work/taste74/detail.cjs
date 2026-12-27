const a=require('./imgs.json'),sharp=require('sharp'),root='E:/小红书装修参考图库/',fs=require('fs'),notes=require('./notes.json'),obs=require('./obs.json');
(async()=>{for(let k=0;k<a.length;k+=48){let layers=[];for(let j=k;j<Math.min(k+48,a.length);j++){
let {p,w,h}=a[j],im=sharp(root+p),rot=[656,658,660,661,662,663,664].includes(j+1);if(rot)im=sharp(await im.rotate(90).png().toBuffer()),[w,h]=[h,w];
let {data}=await im.clone().resize(100,100,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true}),best=-1,bx=50,by=50;
for(let y=17;y<=77;y+=5)for(let x=16;x<=84;x+=5){let score=0;for(let v=y-9;v<y+9;v++)for(let u=x-9;u<x+9;u++){let i=(v*100+u)*3,r=data[i],g=data[i+1],b=data[i+2];score+=Math.min(60,Math.abs(g-data[i-3])+Math.abs(g-data[i-300]))+Math.max(0,r-g-24)*.4+Math.abs(g-b)*.13} score*=1-((x-50)**2+(y-51)**2)/5000;if(score>best){best=score;bx=x;by=y}}
let width=Math.min(220,w),height=Math.min(220,h),left=Math.min(w-width,Math.max(0,Math.round(w*bx/100-110))),top=Math.min(h-height,Math.max(0,Math.round(h*by/100-110)));
layers.push({input:await im.extract({left,top,width,height}).png().toBuffer(),left:j%8*224,top:Math.floor(j%48/8)*224});
if([3,64,104,179,268,292,300,361,401,544,576,642,662,669,731,757].includes(j+1))await sharp(root+p).rotate(rot?90:0).resize({width:790,height:910,fit:'inside'}).jpeg({quality:95}).toFile('z'+(j+1)+'.jpg')
}await sharp({create:{width:1792,height:1344,channels:3,background:'#121212'}}).composite(layers).jpeg({quality:92}).toFile('d'+(k/48)+'.jpg')}})()
