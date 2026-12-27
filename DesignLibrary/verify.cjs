const sharp=require('sharp'),fs=require('fs'),data=require('./exports/catalog.json')
;(async()=>{let checked=0
for(const s of data.scenes){
let raw=await sharp(s.file).removeAlpha().raw().toBuffer()
for(let v of data.items.flatMap(a=>a.views).filter(v=>v.n===s.n)){
let crop=await sharp(v.file).removeAlpha().raw().toBuffer()
for(let y=0;y<v.height;y++){let pos=((v.top+y)*s.width+v.left)*3
if(!raw.subarray(pos,pos+v.width*3).equals(crop.subarray(y*v.width*3,(y+1)*v.width*3)))throw Error(v.file)}
checked++
}}
console.log('pixel matched',checked)
fs.writeFileSync('reports/pixels.json',JSON.stringify({checked,failed:0}))
})()
