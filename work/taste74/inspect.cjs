const fs=require('fs'),sharp=require('sharp'),root='E:/小红书装修参考图库/',read=p=>fs.readFileSync(root+p,'utf8'),idx=read('索引.md');
let dirs=fs.readdirSync(root).filter(x=>fs.statSync(root+x).isDirectory()).sort((a,b)=>idx.lastIndexOf(a)-idx.lastIndexOf(b)),imgs=[],notes=dirs.map((d,i)=>{
let md=read(d+'/笔记信息.md'),list=fs.readdirSync(root+d+'/images').filter(x=>/webp|jpg/i.test(x)).sort(),start=imgs.length+1;for(let f of list)imgs.push({n:i+1,p:d+'/images/'+f});return {d,md,start,end:imgs.length,ok:idx.includes(d)&&+md.match(/图片数量：\s*(\d+)/)?.[1]===list.length}});
fs.writeFileSync('notes.json',JSON.stringify(notes));console.log(notes.filter(x=>!x.ok).map(x=>x.d),imgs.length);
(async()=>{for(let k=0;k<imgs.length;k+=24){let layers=[];for(let j=k;j<Math.min(k+24,imgs.length);j++){
let im=imgs[j],buf=fs.readFileSync(root+im.p),{data,info}=await sharp(buf).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true}),N=data.length/3,dark=0,light=0,red=0,cool=0,sum=0;
for(let p=0;p<data.length;p+=3){let r=data[p],g=data[p+1],b=data[p+2],l=.2126*r+.7152*g+.0722*b;sum+=l;dark+=l<65;light+=l>185;red+=r>55&&r>1.55*g&&r>1.25*b&&g-b<22;cool+=b>r+20||g>r+15}
Object.assign(im,{w:info.width,h:info.height,avg:Math.round(sum/N),pct:[dark,light,red,cool].map(x=>+(x*100/N).toFixed(1))});
let left=j%6*310,top=Math.floor(j%24/6)*365;
layers.push({input:await sharp(buf).resize(308,340,{fit:'contain',background:'#181818'}).png().toBuffer(),left,top},{input:Buffer.from('<svg width="305" height="24"><text x="10" y="19" fill="white" font-size="19">'+(j+1)+' / N'+im.n+'</text></svg>'),left,top:top+340})}
await sharp({create:{width:1860,height:1460,channels:3,background:'#181818'}}).composite(layers).jpeg({quality:90}).toFile('g'+(k/24)+'.jpg');fs.writeFileSync('imgs.json',JSON.stringify(imgs))}
})()
