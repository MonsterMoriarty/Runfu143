const tones={wall:0xf7f6f2,trim:0xc5c3bb,floor:0xd8d6d0,wood:0xedeae3,lac:0xf8f7f3,solid:0xe2ded5,fabric:0xe7e5de,pillow:0xfffefa,steel:0x919b9f,glass:0xabc8ce,shade:0x7c8589,screen:0x515b61,rug:0xc9c7c0,water:0xbac7c9}
const palette={}
for(const [k,c] of Object.entries(tones))palette[k]=new T.MeshStandardMaterial({name:k,color:c,roughness:.82,transparent:k==='glass',opacity:k==='glass'?.27:1,depthWrite:k!=='glass',side:k==='glass'?T.DoubleSide:T.FrontSide})
const rad=Math.PI/180
function build(o,opts={}){
 const orig=base.get(o.id)||o,root=new T.Group(),local=new T.Group()
 root.add(local);root.name=o.name;root.userData.id=o.id
 root.position.set(o.x,o.z,o.y);root.rotation.y=-o.a*rad
 let w=o.w,d=o.d,h=o.h,k=o.type
 const cut=opts.cut?Math.max(0,opts.cut-o.z):1e5
 if(['wall','cab','corner','shelf','screen','glass'].includes(k))h=Math.min(cut,h)
 if(h<=0)return root
 const orient=['cab','counter','shelf','fridge','sofa','bed','desk','monitor','wc','washer','shower','sink','vanity','fire','coffee','bench'].includes(k)
 if(orient){
 local.rotation.y=({E:90,N:180,S:0,W:-90}[o.side]||0)*rad
 if('EW'.includes(o.side))[w,d]=[d,w]
 }
 function add(g,x,y,z,m='lac',r=0){
 const t=new T.Mesh(g,surface(o,m,opts.style,g));t.position.set(x,z,y);t.rotation.y=-r*rad;t.castShadow=m!=='glass';t.receiveShadow=true;local.add(t);return t
 }
 function B(x,y,z,u,v,t,m='lac',r=0,a=0){
 if(Math.min(u,v,t)<=0)return
 return add(r>0?new RoundedBoxGeometry(u,t,v,r>24?3:1,Math.min(r,u*.49,v*.49,t*.49)):new T.BoxGeometry(u,t,v),x,y,z+t/2,m,a)
 }
 function C(x,y,z,u,v,t,m='lac',top=1){
 const mesh=add(new T.CylinderGeometry(top,1,t,40),x,y,z+t/2,m);mesh.scale.set(u/2,1,v/2);return mesh
 }
 function rod(a,b,r,m='steel'){
 const v=new T.Vector3(b[0]-a[0],b[2]-a[2],b[1]-a[1])
 let t=add(new T.CylinderGeometry(r,r,v.length(),12),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,m)
 t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 const path=(pts,z,t,m='wood',bevel=0)=>{
 const s=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,-y)))
 let g=new T.ExtrudeGeometry(s,{depth:t-2*bevel,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel*.45,bevelSegments:3,steps:1})
 g.rotateX(-Math.PI/2);return add(g,0,0,z+bevel,m)}
 const poly=(z,t,m,scale=1,r=0)=>path(o.poly.map(([x,y])=>[x*w*scale,y*d*scale]),z,t,m,r)
 const body=(z,t,m='lac',r=0)=>B(0,0,z,w,d,t,m,r)
 const feet=(t,ix=.4,iy=.4,sz=28)=>{for(let s of [-1,1])for(let v of [-1,1])B(s*w*ix,v*d*iy,0,sz,sz,t,'steel',4)}
 const high=opts.ceiling||2700
 if(k==='floor'||k==='wall'||k==='corner'){
 let m=k==='floor'?'floor':k==='wall'?'wall':'wood'
 if(o.poly)poly(0,h,m);else body(0,h,m)
 }else if(k==='door'||k==='gap'||k==='window'||k==='slide'){
 const vertical=d>w,span=vertical?d:w,dep=vertical?w:d
 function beam(u,v,z,a,b,t,m,r=0){return vertical?B(v,u,z,b,a,t,m,r):B(u,v,z,a,b,t,m,r)}
 if(h<cut&&h+o.z<high)body(h,Math.min(cut,high-o.z)-h,'wall')
 if(k==='window'&&o.z>0)body(-o.z,Math.max(0,Math.min(o.z,cut+o.z)),'wall')
 if(k!=='gap'&&cut>0){
 const door=k==='door',edge=door?26:37,thick=door?dep:72,H=Math.min(h,cut)
 for(let s of [-1,1])beam((span-edge)*s/2,0,0,edge,thick,H,'trim',1)
 if(h<=cut)beam(0,0,h-edge,span-2*edge,thick,edge,'trim',1)
 if(door){
 if(opts.hideLeaf)return root
 const l=orig.leaf,off=(vertical?(l[1]+l[3])/2-orig.y:(l[0]+l[2])/2-orig.x)*span/Math.max(orig.w,orig.d)
 const dir=Math.sign(vertical?(l[0]+l[2])/2-orig.x:(l[1]+l[3])/2-orig.y)
 const u=off-Math.sign(off)*edge,t=Math.max(1,span-2*edge)
 beam(u,dir*t/2,6,Math.min(60,t),t,Math.min(h-edge-12,cut-6),'wood',3)
 if(H>=1030){beam(u-Math.sign(off)*17,dir*(t-82),960,96,24,24,'steel',5);beam(u-Math.sign(off)*60,dir*(t-122),960,18,110,18,'steel',6)}
 }else{
 beam(0,0,0,span-2*edge,thick,edge,'trim',1)
 const n=k==='slide'?2:Math.ceil(span/1180)
 for(let i=1;i<n;i++)beam((i/n-.5)*span,0,edge,32,thick,Math.min(cut,h-edge)-edge,'trim',1)
 beam(0,0,edge,span-2*edge,12,Math.min(cut,h-edge)-edge,'glass')
 if(k==='slide'&&H>1080)beam(60,36,850,15,30,220,'steel',5)
 }}
 }else if(k==='glass'||k==='screen'){
 const v=w<d
 if(o.poly){
 poly(0,h,'wood')
 for(let i=1;i<o.poly.length;i++){
 let a=o.poly[i-1],b=o.poly[i],len=Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*d)
 for(let j=0;j<Math.floor(len/17);j++)rod([(a[0]+(b[0]-a[0])*j*17/len)*w,(a[1]+(b[1]-a[1])*j*17/len)*d,0],[(a[0]+(b[0]-a[0])*j*17/len)*w,(a[1]+(b[1]-a[1])*j*17/len)*d,h],3,'trim')
 }
 }else{
 body(0,h,k==='glass'?'glass':'wood')
 for(let s of [-1,1]) B(v?0:s*(w-20)/2,v?s*(d-20)/2:0,0,v?w:20,v?20:d,h,'trim')
 body(0,16,'trim');body(h-16,16,'trim')
 if(k==='screen')for(let i=-w/2+20;i<w/2-20;i+=28)B(i,0,16,7,d+5,h-32,'lac',2)
 }
 }else if(['cab','counter','vanity','shelf','island'].includes(k)){
 const counter=!['cab','shelf'].includes(k),z0=k==='vanity'?h*.28:Math.min(78,h*.12),top=counter?35:15
 if(k!=='vanity')B(0,0,0,w*.93,d*.88,z0,'trim',2)
 let q=h-z0-top
 if(o.face==='open'&&q>100&&w>60&&d>48){
 const cols=o.bays||Math.max(1,Math.round(w/650)),rows=Math.max(1,Math.round(q/390))
 B(0,-d/2+8,z0,w,16,q,'solid')
 for(let i=0;i<=cols;i++) B((i/cols-.5)*(w-18),8,z0,18,d-16,q,'wood')
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
 B(((i+.5)/cols-.5)*(w-18),8,z0+j*q/rows,(w-18)/cols-18,d-16,18,'wood')
 }else{
 B(0,-10,z0,w,d-20,q,'solid',2)
 if(k==='shelf'&&(!o.face||o.face==='auto')){
 B(0,d*.5-11,z0,w-34,20,q,'trim')
 for(let i=0;i<=6;i++)B(0,d*.5-15,z0+q*i/6,w,32,18,'lac')
 }else{
 let nx=o.bays||Math.max(1,Math.round(w/480)),ny=h>2050?2:k==='vanity'?2:1
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
 let frac=counter?.5:.78,z=ny===1?0:j*q*frac,t=ny===1?q:j===0?q*frac:q*(1-frac)
 if(o.face==='louver'&&w/nx>70&&t>94){
 const ww=w/nx-4,xx=((i+.5)/nx-.5)*w,zz=z0+z+2,rows=Math.floor((t-48)/33)
 for(let s of [-1,1]){
 B(xx+s*(ww/2-11),d/2-10,zz,22,20,t-4,'wood',1)
 B(xx,d/2-10,zz+(s===1?t-26:0),ww-44,20,22,'wood',1)}
 B(xx,d/2-18,zz+22,ww-44,4,t-48,'shade')
 for(let r=0;r<rows;r++)B(xx,d/2-8,zz+22+r*(t-48)/rows,ww-44,16,(t-48)/rows*.63,'wood',1)
 }else B(((i+.5)/nx-.5)*w,d/2-10,z0+z+2,w/nx-4,20,t-4,counter?'wood':'lac',1.8)
 if(o.face!=='louver'&&!counter&&j===0&&t>1200)B(((i+.82)/nx-.5)*w,d/2-.8,z0+t*.48,8,1.6,t*.22,'trim',2)
 }}}
 body(h-top,top,'lac',counter?4:1)
 if(o.device&&h>1400){
 B(0,d/2+4,880,w*.82,15,457,'shade',6);B(0,d/2+15,916,w*.69,16,306,'screen',4)
 B(0,d/2+32,1220,w*.55,24,19,'steel',5)
 }
 }else if(k==='table'||k==='desk'){
 if(o.poly)poly(h-52,52,'lac',1,0);else body(h-45,45,'lac',9)
 if(k==='table'){
 for(let y of [-.33,.32])C(0,d*y,0,w*.51,d*.112,h-52,'solid',.86)
 }else{
 for(let s of [-1,1])B(s*w*.436,0,(o.id==='3B6'&&s===1?5:0),36,d*.91,h-45-(o.id==='3B6'&&s===1?5:0),'wood',5)
 B(-w*.25,0,h-165,w*.35,d*.91,116,'wood',5)
 }
 }else if(k==='tea'){
 const top=poly(h-47,47,'lac',.994,9);top.geometry.computeBoundingBox();const sz=top.geometry.boundingBox.getSize(new T.Vector3()),cc=top.geometry.boundingBox.getCenter(new T.Vector3());top.geometry.translate(-cc.x,0,-cc.z);top.geometry.scale(w/sz.x,1,d/sz.z);poly(0,h-47,'solid',.68,9)
 }else if(k==='round'||k==='lamp'){
 if(k==='round'){C(0,0,0,w*.56,d*.56,h*.93,'solid',.69);C(0,0,h*.93,w,d,h*.07,'lac')}
 else{C(0,0,0,w*.6,d*.6,25,'steel');C(0,0,25,28,28,h*.51,'trim');C(0,0,h*.49,w,d,h*.51,'pillow',.82)}
 }else if(k==='rug'||k==='podium'){body(0,h,k==='rug'?'rug':'wood',3)}
 else if(k==='bed'){
 B(0,d*.035,0,w*.91,d*.92,h*.25,'trim',32)
 B(0,-d*.46,0,w,d*.08,h,'fabric',45)
 B(0,d*.04,h*.21,w*.97,d*.92,h*.25,'pillow',68)
 B(0,d*.172,h*.425,w,d*.65,h*.16,'fabric',72)
 B(0,-d*.11,h*.56,w*.99,d*.105,h*.085,'pillow',38)
 B(0,d*.329,h*.57,w,d*.16,h*.045,'solid',20)
 for(let i of [-1,1]){
 B(w*.237*i,-d*.295,h*.445,w*.436,d*.227,h*.17,'pillow',80,i*1.2)
 B(w*.21*i,-d*.23,h*.557,w*.35,d*.162,h*.15,'wood',72,-i*4)
 }
 }else if(k==='sofa'||k==='bench'){
 feet(h*.15);body(h*.14,h*.26,'solid',44)
 if(k==='bench')body(h*.38,h*.62,'fabric',58)
 else{
 let n=w>=1360?2:1
 B(0,-d*.39,h*.28,w,d*.22,h*.65,'solid',54)
 for(let j=0;j<n;j++){
 const x=((j+.5)/n-.5)*w*.86
 B(x,d*.107,h*.355,w*.857/n,d*.765,h*.205,'fabric',69)
 B(x,-d*.29,h*.502,w*.856/n,d*.243,h*.5,'pillow',82).rotation.x=-.115
 }
 for(let i of [-1,1])B(i*w*.455,d*(o.id==='3A0'&&i===1?-.04:.035),h*.28,w*.09,d*(o.id==='3A0'&&i===1?.762:.923),h*.47,'fabric',52)
 }
 }else if(k==='curve'||k==='lounge'){
 poly(0,h*.29,'solid',.84,15);poly(h*.26,h*.31,'fabric',.986,19)
 if(k==='curve'){
 const pts=o.back.map(([x,y])=>[(x-orig.x)/orig.w*w,(y-orig.y)/orig.d*d])
 path(pts,h*.45,h*.55,'wood',33)
 B(-.185*w,.014*d,h*.53,390,180,302,'pillow',86,22)
 B(.074*w,.164*d,h*.53,396,160,273,'pillow',74,9)
 }else{
 B(-.052*w,.179*d,h*.43,w*.675,d*.214,h*.57,'wood',92,38)
 B(-.078*w,.121*d,h*.56,w*.45,d*.212,h*.421,'pillow',103,38)
 }
 }else if(k==='chair'){
 let u=o.turn?Math.min(486,w*.9):Math.min(486,w),v=o.turn?Math.min(488,d*.9):Math.min(488,d)
 local.rotation.y=((o.side==='W'?-90:o.side==='E'?90:0)-(o.turn||0))*rad
 for(let i of [-1,1])for(let j of [-1,1])rod([i*u*.41,j*v*.4,1.55+(o.id==='374'&&i===-1?5:0)],[i*u*.335,j*v*.34,h*.53],14,'trim')
 B(0,v*.032,h*.49,u*.955,v*.92,h*.105,'wood',40)
 B(0,-v*.399,h*.5,u,v*.19,h*.5,'fabric',42)
 for(let s of [-1,1])B(s*u*.443,-v*.112,h*.52,u*.113,v*.59,h*.269,'fabric',23)
 }
 else if(k==='sink'){
 const t=h*.26;body(0,t*.34,'trim',6);B(0,0,t*.34,w*.945,d*.8,5,'water',2)
 for(let s of [-1,1]){
 B(0,s*d*.46,t*.31,w,d*.08,t*.69,'lac',8)
 B(s*w*.472,0,t*.31,w*.056,d*.87,t*.69,'lac',8)}
 for(let i of o.taps?[-.268,.268]:[0]){
 const x=w*i
 C(x,0,t*.34+4,38,38,4,'steel')
 rod([x,-d*.45,t],[x,-d*.45,h-12],13)
 rod([x,-d*.45,h-12],[x,-d*.11,h-12],12)
 rod([x,-d*.11,h-12],[x,-d*.11,h-56],11)
 }
 }else if(k==='fridge'){
 B(0,-10,0,w,d-20,h,'solid',9)
 for(let s of [-1,1])B(s*w*.25,d/2-10,h*.32+3,w/2-3,20,h*.68-3,'lac',3)
 B(0,d/2-10,0,w,20,h*.32-3,'lac',3)
 B(w*.24,d/2-1,h*.68,w*.11,3,h*.12,'trim')
 }else if(k==='washer'){
 body(0,h,'wood',12)
 B(0,d*.485,h*.83,w*.96,20,h*.145,'lac',4)
 for(let [r,m,y] of [[.69,'trim',.486],[.573,'shade',.497],[.514,'steel',.509]]){
 const disc=C(0,d*y,h*.44-9,w*r,w*r,18,m);disc.rotation.x=Math.PI/2}
 
 }else if(k==='shower'){
 const a=-d*.5+34
 rod([0,a,820],[0,a,h-32],15);rod([0,a,h-32],[0,d*.11,h-32],15)
 B(0,a,900,w*.56,68,44,'steel',12);C(0,d*.11,h-65,w*.64,w*.64,27,'trim')
 rod([w*.26,a,930],[w*.26,a+70,1500],13)
 B(0,a+30,1050,145,90,22,'trim',5)
 }else if(k==='wc'){
 B(0,-d*.34,0,w*.87,d*.32,h,'lac',40)
 C(0,d*.128,0,w*.686,d*.595,h*.45,'wood',1.13)
 C(0,d*.127,h*.33,w*.827,d*.67,h*.214,'lac',1.11)
 C(0,d*.124,h*.548,w,d*.741,h*.065,'pillow')
 C(0,-d*.34,h,51,51,4,'steel')
 }else if(k==='coffee'||k==='fire'){
 body(0,h,'trim',12)
 B(0,d/2-4,h*.09,w*.922,16,h*.816,'screen',4)
 B(0,d/2+3,h*.13,w*.85,10,18,'steel')
 if(k==='coffee'){B(0,d/2+4,h*.5,w*.28,40,h*.3,'steel',4);B(0,d/2+12,h*.11,w*.52,55,14,'trim')}
 }else if(k==='hob'){
 body(0,h*.42,'shade',9)
 for(let s of [-1,1]){C(0,s*d*.224,h*.42,w*.54,w*.54,h*.39,'trim');C(0,s*d*.224,h*.8,w*.39,w*.39,h*.2,'shade')}
 }else if(k==='keys'){body(0,h,'trim',6)}
 else if(k==='tv'||k==='monitor'){
 const tv=k==='tv'
 B(0,0,0,w*.46,d,22,'trim',6);B(0,-d*.13,22,w*.12,d*.22,h*.43,'steel',6)
 if(tv)B(0,0,h*.12,w,d*.535,h*.317,'solid',10)
 let z=tv?.438:.19
 B(0,0,h*z,w,d*.176,h*(1-z),'shade',9)
 B(0,d*.09,h*z+10,w-20,7,h*(1-z)-20,'screen',2)
 }
 return root
}
// Binary glTF. Each selectable element is a named mesh, positions in metres relative to its plan origin.
function glb(items,settings={}){
 const json={asset:{version:'2.0',generator:'Runfu 143 · DWG study'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]},blobs=[]
 let len=0
 function accessor(array,type,bounds){
 const n=type==='VEC3'?3:1
 json.bufferViews.push({buffer:0,byteOffset:len,byteLength:array.byteLength,target:n===1?34963:34962})
 len+=array.byteLength;blobs.push(new Uint8Array(array.buffer))
 return json.accessors.push({bufferView:blobs.length-1,componentType:n===1?5125:5126,count:array.length/n,type,...bounds})-1
 }
 let ms=settings.style&&settings.style!=="white"?Object.keys(palette):Object.keys(tones)
 for(const m of ms){const v=palette[m];json.materials.push({name:m,pbrMetallicRoughness:{baseColorFactor:[...v.color.toArray(),v.opacity],metallicFactor:v.metalness,roughnessFactor:v.roughness},...(m==='glass'?{alphaMode:'BLEND',doubleSided:true}:{})})}
 for(let o of items){
 if(o.off)continue
 const obj=build(o,settings),parts={}
 obj.position.setScalar(0);obj.updateMatrixWorld(true)
 obj.traverse(t=>{
 if(!t.isMesh)return
 const name=t.material.name,part=parts[name]??={p:[],n:[],i:[],map:new Map(),bounds:new T.Box3()}
 const g=t.geometry.applyMatrix4(t.matrixWorld),p=g.attributes.position,n=g.attributes.normal,idx=g.index
 let id=[]
 for(let i=0;i<p.count;i++){
 const vec=new T.Vector3().fromBufferAttribute(p,i).multiplyScalar(.001),a=[...vec.toArray(),n.getX(i),n.getY(i),n.getZ(i)]
 if(!a.every(Number.isFinite))throw Error(o.name+' 顶点无效')
 const key=a.map((x,j)=>Math.round(x*(j<3?1e7:1e5))).join()
 if(!part.map.has(key)){
 part.map.set(key,part.p.length/3);part.p.push(...a.slice(0,3));part.n.push(...a.slice(3));part.bounds.expandByPoint(vec)}
 id.push(part.map.get(key))
 }
 for(let i=0;i<(idx?idx.count:p.count);i+=3){
 const [a,b,c]=[0,1,2].map(j=>id[idx?idx.getX(i+j):i+j])
 if(a!==b&&b!==c&&a!==c)part.i.push(a,b,c)
 }
 g.dispose()
 })
 let primitives=[]
 for(let [name,q] of Object.entries(parts)){
 let pos=new Float32Array(q.p)
 primitives.push({attributes:{POSITION:accessor(pos,'VEC3',{min:q.bounds.min.toArray().map(Math.fround),max:q.bounds.max.toArray().map(Math.fround)}),NORMAL:accessor(new Float32Array(q.n),'VEC3')},indices:accessor(new Uint32Array(q.i),'SCALAR'),material:ms.indexOf(name)})
 }
 if(!primitives.length)continue
 const name=o.id+' · '+o.name
 json.scenes[0].nodes.push(json.nodes.length)
 json.nodes.push({name,translation:[o.x/1000,o.z/1000,o.y/1000],mesh:json.meshes.push({name,primitives})-1,extras:{id:o.id,source:o.src,room:o.room,category:o.cat,height_mm:o.h,status:o.type==='wall'&&o.h===2700?'墙顶 2700 mm':'竖向待核',ceiling_mm:settings.ceiling||2700,kind:o.type,remark:o.remark||'',relation:o.relation||'',review:o.review||'',notice:o.warning||'',front:o.face||'auto',finish:o.finish||'auto',bays:o.bays||0,original_name:base.get(o.id)?.name||o.name}})
 }
 json.buffers=[{byteLength:len}]
 let txt=new TextEncoder().encode(JSON.stringify(json)),size=(txt.length+3)&~3
 const buf=new Uint8Array(28+len+size),u=new DataView(buf.buffer)
 ;[0x46546c67,2,buf.length,size,0x4e4f534a].forEach((n,i)=>u.setUint32(i*4,n,true))
 buf.fill(32,20,20+size);buf.set(txt,20)
 u.setUint32(size+20,len,true);u.setUint32(size+24,0x004e4942,true)
 let offset=size+28;for(let a of blobs){buf.set(a,offset);offset+=a.length}
 return buf
}

