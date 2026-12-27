global.window={};require('./engine.js')
const T=window.THREE,fs=require('fs'),sharp=require('sharp'),build=require('./form.js'),write=fs.writeFileSync
let palette={'黑漆':'#201e1e','栗棕':'#86502e','鞍棕':'#a26b49','浅棕':'#ab7456','焦糖':'#b68058','黑木':'#302d2d','云脉':'#ffffff','石横':'#ffffff','古铜':'#8f7055','灯芯':'#ffe9ae','斑纹':'#ffffff','炉壁':'#543c33','炉内':'#322522','火光':'#ff8642'}
const refs={1:['按约 380 mm 前座高，对照图 02 座面到靠背顶及图 03 侧撑斜率。','座面下垂、后撑位置及靠背厚度估算，未附盖毯。','±15%'],3:['图 06 以书高约 260 mm 为参照，层间距约 550 mm，净宽约 950 mm。','下段被沙发遮挡，背板延至地面。进深及收口背面为推测。','宽高 ±15%，深度 ±30%'],4:['以原案例正面照片墙高暂按 2550 mm 比例换算，图 02、04 校核炉口与分板。','深度为估算，细槽标出火焰位置。无真实炉芯、管线或施工参数。','宽高 ±15%，深度 ±35%'],6:['餐桌高暂按 750 mm，以图 05、08 的桌椅比例估算，座高约 480 mm。','背腿折角、背垫内侧和座下连接简化。','±12%']}
let imgs={},out=[]
async function texture(n,f,left,top,width,height){let a=await sharp('../../references/'+f+'.webp').extract({left,top,width,height}).png().toBuffer()
let list=[];for(let i=0;i<4;i++){let b=sharp(a);if(i&1)b.flop();if(i&2)b.flip();list.push({input:await b.png().toBuffer(),left:i%2*width,top:(i>>1)*height})}
let p=await sharp({create:{width:width*2,height:height*2,channels:3,background:'black'}}).composite(list).removeAlpha().png().toBuffer()
imgs[n]=p;write(n+'.png',p)}
function save(a){
const id=+a.id.slice(-3),{parts,size}=build(T,id),names=[...new Set(parts.map(o=>o.m))],j={asset:{version:'2.0',generator:'Runfu143'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],materials:[],images:[],textures:[]},bins=[]
let len=0
function chunk(b){let i=j.bufferViews.push({buffer:0,byteOffset:len,byteLength:b.length})-1;bins.push(b,Buffer.alloc((4-b.length%4)%4));len+=Math.ceil(b.length/4)*4;return i}
function acc(array,size,type,extra={}){return j.accessors.push({bufferView:chunk(Buffer.from(array.buffer,array.byteOffset,array.byteLength)),componentType:type,count:array.length/size,type:['','SCALAR','VEC2','VEC3'][size],...extra})-1}
for(let n of names){let p={baseColorFactor:[...new T.Color(palette[n]).toArray(),1],roughnessFactor:.58,metallicFactor:n==='古铜'?.38:0}
if(imgs[n]){let source=j.images.push({bufferView:chunk(imgs[n]),mimeType:'image/png'})-1;p.baseColorTexture={index:j.textures.push({source})-1}}
let m={name:n,pbrMetallicRoughness:p,doubleSided:true};if(['灯芯','火光'].includes(n))m.emissiveFactor=p.baseColorFactor.slice(0,3);j.materials.push(m)}
for(let {n,g,m} of parts){
g.scale(.001,.001,.001);g.computeBoundingBox()
let attr=g.attributes,attributes={POSITION:acc(attr.position.array,3,5126,{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}),NORMAL:acc(attr.normal.array,3,5126)}
if(imgs[m])attributes.TEXCOORD_0=acc(attr.uv.array,2,5126)
let ix=g.index?Array.from(g.index.array):Array.from({length:attr.position.count},(_,i)=>i)
let indices=acc(new Uint32Array(ix),1,5125)
let mesh=j.meshes.push({name:n,primitives:[{attributes,indices,material:names.indexOf(m)}]})-1;j.scenes[0].nodes.push(j.nodes.push({mesh,name:n})-1)}
if(!j.images.length){delete j.images;delete j.textures}
j.buffers=[{byteLength:len}];let json=Buffer.from(JSON.stringify(j)),b=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
let word=n=>Buffer.from(new Uint32Array([n]).buffer)
write(a.id+'.glb',Buffer.concat([Buffer.from('glTF'),word(2),word(28+len+b.length),word(b.length),Buffer.from('JSON'),b,word(len),Buffer.from('BIN\0'),...bins]))
out.push({id:a.id,num:id,name:a.name,views:a.views.map(v=>v.file),mm:[size[0],size[2],size[1]],groups:parts.length,notes:refs[id]})}
;(async()=>{
await texture('斑纹','04',450,993,164,140)
await texture('云脉','06',716,910,152,120)
await texture('石横','06',505,662,364,17)
for(let a of require('../../collections/selection-01.json'))if(a.choice.model)save(a)
write('data.js','const models='+JSON.stringify(out)+',palette='+JSON.stringify(palette)+',maps='+JSON.stringify(Object.fromEntries(Object.entries(imgs).map(([n,b])=>[n,'data:image/png;base64,'+b.toString('base64')]))))
write('dimensions.json',JSON.stringify(out,null,2))
})()

