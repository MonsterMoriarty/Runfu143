const finishNames={auto:'跟随全屋',nut:'深胡桃木',oak:'浅橡木',chalk:'暖白哑光',clay:'燕麦灰',sage:'灰绿色',carbon:'炭黑'}
const faces={auto:'原模型',slab:'平板门',louver:'木百叶',open:'开放格'}
const styles={white:'白模',walnut:'胡桃暖石',light:'浅橡奶白',mist:'雾绿浅木'}
const combinations={
 walnut:['sand','bronze','walFloor','nut','chalk','clay','camel','ivory','brass','glass','carbon','black','fawn','pool'],
 light:['milk','taupe','oakFloor','oak','ivory','flax','oat','milk','silver','glass','carbon','black','flax','pool'],
 mist:['milk','bronze','oakFloor','oak','chalk','sage','olive','milk','brass','glass','carbon','black','oat','pool']
}
function woodgrain(floor){
 let s=512,arr=new Uint8Array(s*s*4),seed=111
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let y=0;y<s;y++) for(let x=0;x<s;x++){
 let plank=Math.floor(x/64),v=x+Math.sin(y*.017+x*.014)*1.2+Math.sin(.07*x+.004*y)*3+(floor?plank*113:0)
 let g=236+Math.sin(v*.7)*5+Math.sin(v*2.16)*4+Math.sin(v*.13)*5+Math.sin(v*.07)*6+rand()*10-5
 if(floor){g+=Math.sin(plank*135)*9;if(x%64<1||(y+plank*173)%512<1)g*=.79}
 let j=(y*s+x)*4;arr[j]=arr[j+1]=arr[j+2]=Math.min(255,g);arr[j+3]=255
 }
 let tex=new T.DataTexture(arr,s,s);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true;return tex
}
const grain=woodgrain(false),planks=woodgrain(true)
for(let [k,c] of Object.entries({nut:0x845738,oak:0xdcb88e,chalk:0xefe7d7,clay:0xb7a696,sage:0x8a9986,carbon:0x3e3937,sand:0xe9decd,bronze:0x5e4537,walFloor:0xbb916c,camel:0xc6a886,ivory:0xfcf5e8,brass:0xad8a58,black:0x22272c,fawn:0xbfb2a0,pool:0xa3bec0,milk:0xf9f5ed,taupe:0xb6a18a,oakFloor:0xe6cba2,flax:0xcebda4,oat:0xdfd3c0,silver:0xa2a3a2,olive:0xb3b49e,basalt:0x504b42,stone:0xd8d1c3})){
 palette[k]=new T.MeshStandardMaterial({name:k,color:c,roughness:/brass|silver|basalt|stone/.test(k)?.38:.75,metalness:/brass|silver/.test(k)?.45:0,map:k.endsWith('Floor')?planks:['nut','oak'].includes(k)?grain:null})
}
function surface(o,m,style,geom){
 if(!style||style==='white'||m==='glass')return palette[m]
 const paint=combinations[style]||combinations.light
 let key=paint[Object.keys(tones).indexOf(m)],cab=o.finish&&o.finish!=='auto'?o.finish:style==='mist'&&o.h<1200?'sage':style==='walnut'?'nut':'oak'
 if(['cab','shelf','counter','island','vanity','corner'].includes(o.type)){
 if(['wood','lac','solid'].includes(m))key=cab
 if(m==='lac'&&['counter','island','vanity'].includes(o.type))key=style==='walnut'&&['4B0','42B','42B-return','540'].includes(o.id)?'basalt':'chalk'
 }else if(o.type==='table'||o.type==='tea')key=m==='lac'?(style==='walnut'?'basalt':'stone'):paint[3]
 else if(o.type==='washer'||o.type==='wc')key=m==='wood'?'chalk':key
 else if(o.type==='desk'&&m==='lac')key=style==='walnut'&&o.room==='书房'?'carbon':paint[3]
 else if(o.type==='screen'&&m==='lac')key=paint[3]
 else if(o.type==='fridge')key=m==='trim'?'carbon':'silver'
 else if(['sofa','bed','curve','lounge'].includes(o.type)&&m==='wood')key=paint[6]
 if(o.finish&&o.finish!=='auto'&&!isCabinet(o)&&['wood','lac','fabric','solid','wall','floor'].includes(m))key=o.finish
 let mat=palette[key]||palette[m]
 if(mat.map){
 let p=geom.attributes.position,n=geom.attributes.normal,uv=geom.attributes.uv,unit=mat.map===planks?1550:850
 for(let i=0;i<p.count;i++){
 let horizontal=Math.abs(n.getY(i))>.65
 uv.setXY(i,(Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))/unit,(horizontal?p.getZ(i):p.getY(i))/(unit*1.5))
 }}
 return mat
}
