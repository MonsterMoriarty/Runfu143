const fs=require('fs'),sharp=require('sharp'),crypto=require('crypto'),root='E:/小红书装修参考图库/',notes=require('../work/taste74/notes.json'),imgs=require('../work/taste74/imgs.json'),pad=n=>String(n).padStart(3,'0'),read=p=>fs.readFileSync(p,'utf8')
let index=read(root+'索引.md'),sources=[],pics=[],seen={},dup=[]
for(let d of ['references/all','progress/notes','progress/labels'])fs.mkdirSync(d,{recursive:true})
for(let [i,{d}] of notes.entries()){
let n=i===0?2:i===1?1:i+1,md=read(root+d+'/笔记信息.md')
if(!index.includes(d))throw Error('index '+d)
let note={n,dir:d,title:md.split('\n')[0].replace(/^# /,'').trim(),author:md.match(/作者：(.+)/)?.[1].trim(),url:md.match(/https:[^\s]+/)?.[0],md,ids:[]}
sources.push(note)
fs.writeFileSync('progress/notes/N'+pad(n)+'.md',md)
}
;(async()=>{
for(let [i,a] of imgs.entries()){
let note=sources[a.n-1],k=note.ids.length+1,g=i+1,src=root+a.p,id='N'+pad(note.n)+'-P'+pad(k)
if(!a.p.startsWith(note.dir+'/images/'))throw Error(a.p)
let file=note.n===1?'references/'+String(k).padStart(2,'0')+'.webp':'references/all/G'+pad(g)+require('path').extname(src)
let raw=fs.readFileSync(src),hash=crypto.createHash('sha256').update(raw).digest('hex')
if(!fs.existsSync(file))fs.copyFileSync(src,file)
if(!raw.equals(fs.readFileSync(file)))throw Error(file)
if(seen[hash])dup.push([g,seen[hash]]);else seen[hash]=g
let {width,height}=await sharp(raw).metadata()
note.ids.push(g);pics.push({g,note:note.n,k,id,src,file,width,height,hash})
}
let stats={notes:notes.length,pictures:pics.length,unique:Object.keys(seen).length,dup}
console.log(stats.notes,stats.pictures,stats.unique)
fs.writeFileSync('progress/inventory.json',JSON.stringify({sources,pics,stats},null,2))
})()
