// The persisted IDs remain compatible with existing projects and backups.
const styles={white:'白模',walnut:'陶土烟橡',light:'靛蓝黄铜',mist:'苔绿梅紫',original:'原材质'}
const styleNotes={
 white:'白模，便于核对体量和采光。',
 walnut:'烟熏橡木与暖杏墙面，陶土色沙发配一抹深青，金属用古铜收边。',
 light:'靛蓝柜门衬托浅色石材，搭配白蜡木、琥珀皮革和拉丝黄铜。',
 mist:'苔绿柜体搭配灰橡木，梅紫色织物与淡粉靠垫呼应，配哑光锡银。',
 original:'导入原件沿用自带材质，参数对象沿用原始饰面。'
}
// Cabinet, stone, linen, chair, accessory and metal finishes have separate roles.
const schemes={
 walnut:{wall:0xe5d3bd,floor:0xc49c74,wood:0x674431,cab:0x704735,low:0x984c32,stone:0xe2cdb4,table:0x623a29,
  fabric:0xb95d43,pillow:0xf0d8b6,accent:0x245153,chair:0x305456,linen:0xe3c6a9,rug:0xc7afa0,trim:0x4c3529,steel:0xa17549},
 light:{wall:0xe0e3e1,floor:0xcac7c1,wood:0xbc9465,cab:0x213d5a,low:0x1a3554,stone:0xedeae2,table:0xe5ded2,
  fabric:0xded4be,pillow:0x304f70,accent:0xc07936,chair:0xb96d32,linen:0xc8d4db,rug:0x8295a2,trim:0xb89051,steel:0xcca45b},
 mist:{wall:0xdfe1d6,floor:0xb4ac98,wood:0xb6a585,cab:0x78876d,low:0x495e50,stone:0xe0dacf,table:0x533544,
  fabric:0x744459,pillow:0xd9a5a2,accent:0xa0ad84,chair:0xd4b4a1,linen:0xe5d9cb,rug:0xbdb9a8,trim:0x465347,steel:0xbcc0b7}
}
function honedStone(){
 const n=512,bytes=new Uint8Array(n*n*4)
 let seed=175
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n*2*Math.PI,y=j/n*2*Math.PI
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const fleck=(seed/4294967296-.5)*10
  const vein=Math.sin(x*2+y+Math.sin(4*y+x)*.32+Math.cos(9*x-3*y)*.13)
  const value=239+fleck+4*Math.cos(x+3*y)+3*Math.sin(4*x-y)-Math.pow(Math.abs(vein),40)*7
  bytes.set([value,value,value,255],(j*n+i)*4)
 }
 const tex=new T.DataTexture(bytes,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
const veins=honedStone()
for(const [id,s] of Object.entries(schemes)){
 for(const [role,color] of Object.entries(s)){
  const metal=role==='steel'||role==='trim'&&id==='light'
  const stone=role==='stone'||id==='light'&&['table','floor'].includes(role)
  const wood=role==='wood'||id==='walnut'&&['cab','table'].includes(role)
  const cloth=['pillow','linen','fabric','rug','accent'].includes(role)
  const map=stone?veins:wood?grain:role==='floor'?planks:null
  const key=id+'-'+role
  palette[key]=new T.MeshStandardMaterial({name:styles[id]+' · '+role,color,map,
   metalness:metal?.58:0,roughness:metal?.32:stone?.41:cloth?.94:wood?.59:.7})
 }
}
function themedFinish(style,role,g){
 const mat=palette[style+'-'+role]
 if(!mat?.map)return mat
 const {position:p,normal:n}=g.attributes
 if(!n||!p)return mat
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
 const uv=g.attributes.uv,unit=mat.map===veins?1900:mat.map===planks?1550:850
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  uv.setXY(i,(Math.abs(n.getX(i))>.65?z:x)/unit,(Math.abs(n.getY(i))>.65?z:y)/(unit*1.5))
 }
 return mat
}
function surface(o,m,style,g){
 if(!Object.hasOwn(schemes,style)||o.finish&&o.finish!=='auto')return baseSurface(o,m,style,g)
 const k=o.type
 let role=m
 if(['glass','mirror','screen','water','shade'].includes(m))return palette[m]
 if(['cab','corner','shelf','island','vanity','counter'].includes(k)&&['wood','lac','solid'].includes(m)){
  const worktop=['island','vanity','counter'].includes(k)
  role=worktop&&m==='lac'?'stone':o.face==='open'||k==='shelf'?'wood':worktop||o.h<1200?'low':'cab'
 }else if(['table','tea','round'].includes(k)&&m==='lac')role='table'
 else if(['desk','screen'].includes(k)&&m==='lac')role='wood'
 else if(['chair','bench','lounge'].includes(k)&&['fabric','solid','lac'].includes(m))role='chair'
 else if(k==='bed'&&['fabric','solid','wood'].includes(m))role=m==='wood'?'accent':'fabric'
 else if(['sofa','curve','coupe','sectional'].includes(k)&&['solid','wood'].includes(m))role='fabric'
 else if(['wc','sink','washer','fridge'].includes(k)&&['wood','solid','lac'].includes(m))return palette[k==='fridge'?'silver':'milk']
 else if(m==='lac'||m==='solid')role='stone'
 return themedFinish(style,role,g)||palette[m]
}
function assetFinish(o,u,style){
 if(style==='white')return palette.lac
 if(o.finish&&o.finish!=='auto')return surface(o,'wood',style,u.geometry)
 const source=u.material
 if(!Object.hasOwn(schemes,style)||source.transparent||source.transmission>0)return source
 const mat=source.name||'',obj=o.name||''
 let role
 if(/玻璃|镜面|glass|mirror|灯光|脚垫|屏幕/i.test(mat))return source
 if(/金属|合金|铝|黄铜|不锈钢|metal|brass|steel/i.test(mat))role='steel'
 else if(/抱枕|靠枕|pillow/i.test(mat))role=/咖|深|dark/i.test(mat)?'accent':/象牙|白|ivory/i.test(mat)?'linen':'pillow'
 else if(/面料|织物|绒|布|缝线|fabric|textile|leather/i.test(mat))role=/椅|凳|chair|stool/i.test(obj)?'chair':'fabric'
 else if(/台面|大理石|marble|stone/i.test(mat))role='stone'
 else if(/木纹|木饰面|oak|wood/i.test(mat))role='wood'
 else if(o.cat==='柜体')role=o.h<1200?'low':'cab'
 else if(o.cat==='墙柱')role='wall'
 else if(/地板|地面|floor/i.test(obj))role='floor'
 else if(/沙发|sofa|coupé/i.test(obj))role='fabric'
 else if(/凳|椅|chair|stool/i.test(obj))role='chair'
 return role?themedFinish(style,role,u.geometry):source
}
