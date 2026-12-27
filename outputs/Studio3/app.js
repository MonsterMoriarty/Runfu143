import * as T from 'three'
import {OrbitControls} from './OrbitControls.js'
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {DRACOLoader} from './DRACOLoader.js'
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
 const orient=['cab','counter','shelf','fridge','sofa','bed','desk','monitor','wc','washer','shower','sink','vanity','fire','coffee','bench','dispenser'].includes(k)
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
 // Reflect in the object's frame before its placement rotation. Openings follow the wall span.
 if(o.mirror){
  const alongY=o.vertical&&(isOpen(o)||k==='wall'&&!o.poly)
  local.scale[alongY?'z':'x']=-1
 }
 if(k==='asset'){
  const list=partsOf(o)
  for(const u of list){
   let t=new T.Mesh(u.geometry,assetFinish(o,u,opts.style))
   t.scale.set(o.w/o.rawW,o.h/o.rawH,o.d/o.rawD)
   t.castShadow=t.receiveShadow=true;t.userData.part=u.key;local.add(t)
  }
 }else if(k==='wall'&&!o.poly){
  const vertical=!!o.vertical,span=vertical?d:w,dep=vertical?w:d
  function block(l,r,lo,hi){
    lo=Math.max(lo,0);hi=Math.min(h,hi)
    if(hi-lo<.01||r-l<.01)return
    // Cut positions belong to the attached doors/windows, not to the wall's finish.
    const m=(r+l)/2*(o.mirror?-1:1)
    B(vertical?0:m,vertical?m:0,lo,vertical?dep:r-l,vertical?r-l:dep,hi-lo,'wall')
  }
  let last=-span/2
  for(const [l,r,b,t] of o.holes||[]){
   block(last,l,0,h);block(l,r,0,b);block(l,r,t,h);last=r
  }
  block(last,span/2,0,h)
 }else if(k==='door'||k==='slide'||k==='window'||k==='gap'){
  if(k==='gap')return root
  const vert=o.vertical??(d>w),span=vert?d:w,dep=vert?w:d,win=k==='window',edge=Math.min(win?34:26,span*.1,h*.1),thick=Math.min(dep,win?80:125),H=Math.min(h,cut)
  function beam(u,v,z,a,b,t,m='trim',r=0){return vert?B(v,u,z,b,a,t,m,r):B(u,v,z,a,b,t,m,r)}
  for(let s of [-1,1])beam((span-edge)*s/2,0,0,edge,thick,H)
  beam(0,0,H-edge,span-2*edge,thick,edge)
  if(win)beam(0,0,0,span-2*edge,thick,edge)
  if(opts.hideLeaf)return root
  const kind=win?(o.windowKind||'pane'):(o.swing||(k==='slide'?'sliding':'hinge')),style=win?'glass':o.panel||(k==='slide'?'glass':'solid')
  const slide=kind==='sliding'||kind==='horizontal'||kind==='vertical',up=kind==='vertical',n=win&&kind==='pane'?1:Math.max(slide?2:1,o.leaves||(slide?2:1))
  const w0=span-edge*2,h0=H-edge-(win?edge:5),a=w0/(up?1:n)-2,t=h0/(up?n:1)-2,b=Math.min(slide?thick*.41:thick*.82,42)
  for(let i=0;i<n;i++){
   const x=up?0:(i+.5-n/2)*w0/n,z=(win?edge:5)+(up?i*h0/n:0)+1,v=slide?(i%2?1:-1)*thick*.24:0
   const e=Math.min(style==='mirror'?13:win&&kind==='pane'?0:32,a*.18,t*.22)
   if(style==='solid')beam(x,v,z,a,b,t,'wood')
   else{
    for(let s of [-1,1]){
     if(e>0)beam(x+s*(a-e)/2,v,z,e,b,t)
     if(e>0)beam(x,v,s<0?z:z+t-e,a-2*e,b,e)
    }
    if(style==='louver'){
     const count=Math.max(1,Math.floor((t-2*e)/42))
     for(let j=0;j<count;j++)beam(x,v,z+e+(t-2*e)*j/count,a-2*e,b*.76,(t-2*e)*.84/count,'wood')
    }else beam(x,v,z+e,a-2*e,Math.min(10,b),t-2*e,style==='mirror'?'mirror':'glass')
   }
   if(o.detached&&thick<=35){beam(x+a*.42,v+b*.40,z+t*.46,16,Math.min(b*.20,4),145,'steel')}else if(kind!=='pane'&&t>220&&a>80){
    const s=(o.hinge==='right'?-1:1)*(i%2?-1:1),dz=z+Math.min(t*.52,1010),X=x+s*(a/2-(win||slide?17:58))
    if(up)beam(x,v+b*.5+8,z+t-20,Math.min(a*.4,126),14,13,'steel')
    else if(slide||win)beam(X,v+b*.5+6,dz-65,12,12,130,'steel')
    else{
     beam(X,v+b*.5+14,dz,18,28,18,'steel')
     beam(X-s*40,v+b*.5+32,dz,98,12,13,'steel')
     for(let q of [.18,.82])beam(x-s*(a/2-3),v+(o.outward?-1:1)*(b/2+3),z+t*q,8,8,74,'steel')
    }
   }
  }
 }else if(k==='coupe'||k==='sectional'){
  const fancy=k==='coupe',D=o.seatDepth|| (fancy?1090:910),arm=fancy?160:120,baseH=h*.19,Cushion=h*.35,stop=h*.54
  const pad=(x,y,z,a,b,c,m,r,rot=0)=>B(x-w/2,y-d/2,z,a,b,c,m,r,rot)
  // Each run shares the same corner, each end has its own cushion layout.
  for(const flip of [false,true]){
   const length=flip?d:w,start=flip?D:0,L=length-start
   const put=(x,y,z,a,b,c,m,r)=>pad(flip?y:x,flip?x:y,z,flip?b:a,flip?a:b,c,m,r)
   put(start+L/2,D/2,14,L-72,D-104,baseH-28,'steel',45)
   put(start+L/2,D/2,baseH*.62,L-5,D-8,h*.16,'solid',48)
   const backStart=flip?D*.21:0,run=length-arm-backStart
   put(backStart+run/2,D*.107,h*.23,run,D*.214,h*.676,'fabric',fancy?100:35)
   put(length-arm/2,D*.52,h*.22,arm,D*.96,h*.56,'fabric',fancy?78:32)
   const n=Math.max(1,Math.round((length-D-arm)/910))
   for(let i=0;i<n;i++){
    let s=(length-D-arm)/n,x=D+s*(i+.5)
    put(x,D*.60,h*.26,s-5,D*.8,h*.30,'fabric',fancy?85:42)
    const cushion=put(x,D*.266,stop-30,s-10,D*.192,h*.48,'pillow',fancy?90:41)
    if(cushion)if(flip)cushion.rotation.z=.13;else cushion.rotation.x=-.13
    if(fancy)put(x,D*.11,h*.90,s-4,D*.2,h*.041,'solid',12)
   }
  }
  pad(D*.60,D*.60,h*.26,D*.79,D*.79,h*.30,'fabric',96)
  pad(D*.618,D*.265,stop-29,D*.74,D*.19,h*.48,'pillow',92)
  pad(D*.265,D*.67,stop-29,D*.19,D*.63,h*.48,'pillow',92)
  pad(D*.43,D*.43,h*.47,D*.45,D*.16,h*.45,'fabric',65,-42)
 }else if(k==='dispenser'){
  body(0,h,'steel',8);B(0,d*.38,0,w*.975,d*.19,h*.985,'screen',7)
  B(0,d*.51,h*.70,w*.945,12,h*.27,'shade',6)
  B(0,d*.51,h*.055,w*.69,8,h*.61,'solid',5)
  B(0,d*.514,h*.06,w*.74,28,13,'trim',3)
  B(0,d*.52,h*.59,w*.16,24,h*.073,'steel',5)
  for(let s of [-1,0,1])B(w*.22*s,d*.54,h*.8,w*.094,6,10,s?'trim':'water',2)
  }else if(k==='floor'||k==='wall'||k==='corner'){
 let m=k==='floor'?'floor':k==='wall'?'wall':'wood'
 if(o.poly)poly(0,h,m);else body(0,h,m)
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
 B(0,d*.172,h*.425,w,d*.65,h*.16,Object.hasOwn(schemes,opts.style)&&(!o.finish||o.finish==='auto')?'linen':'fabric',72)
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
 let u=o.turn?Math.min(486,w*.9):w,v=o.turn?Math.min(488,d*.9):d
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
 if((k==='sectional'||k==='coupe'||k==='dispenser'||o.src==='家具库'&&['sofa','chair','bench'].includes(k))&&local.children.length){
   const box=new T.Box3().setFromObject(local,true),sz=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3())
   const sy=o.h/sz.y,sx=o.w/sz.x,sd=o.d/sz.z
   const swap=Math.abs(Math.sin(local.rotation.y))>.5
   local.scale.multiply(new T.Vector3(swap?sd:sx,sy,swap?sx:sd))
   local.position.set(-p.x*sx,-box.min.y*sy,-p.z*sd)
 }
 return root
}

const finishNames={auto:'跟随全屋',nut:'深胡桃木',oak:'浅橡木',chalk:'暖白哑光',clay:'燕麦灰',sage:'灰绿色',carbon:'炭黑'}
const faces={auto:'原模型',slab:'平板门',louver:'木百叶',open:'开放格'}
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
function baseSurface(o,m,style,geom){
 if(!style||style==='white'||m==='glass'||m==='mirror'||style==='original'&&(!o.finish||o.finish==='auto'))return palette[m]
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

palette.mirror=new T.MeshStandardMaterial({name:'mirror',color:0x96b5bf,metalness:.45,roughness:.13});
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


const linked={'44E':['48C'],'42B':['48A'],'4B0':['4B0-basin'],'3C4':['497','496','430','438'],'38D':['3FA'],'540':['45C'],'457':['494'],'43E':['454'],'382':['504'],'383':['490','491']}
const parentOf=Object.fromEntries(Object.entries(linked).flatMap(([p,cc])=>cc.map(c=>[c,p])))
const cabTypes=['cab','shelf','vanity','counter','island','corner']
const isCabinet=o=>cabTypes.includes(o.type)
const typeNames={cab:'鞋柜 衣柜 高柜 餐边柜 边柜 收纳柜 储物柜 斗柜 床头柜 酒柜 矮柜 薄柜 玄关柜 入户鞋柜 玄关鞋柜 鞋子柜 壁柜 整墙柜 餐厅边柜 电视柜 家政柜 洗衣柜 电器柜 咖啡柜 吊柜 地柜 储藏柜 装饰柜 抽屉柜 展柜 鞋帽柜 次净衣柜 柜子 柜体',shelf:'书架 书柜 开放柜 展示柜 开放书架 置物架',counter:'橱柜 厨柜 操作台 水吧台 吧台 台面 灶台地柜',island:'岛台 中岛 中岛台',vanity:'浴室柜 洗手台 洗漱台 洗面台 台盆柜',desk:'桌子 书桌 电脑桌 办公桌 梳妆台 书台 工作台 办公台 写字台',table:'餐桌',round:'圆几 边几 小圆桌 茶几 圆凳',lamp:'床头灯 台灯 落地灯',tv:'电视 移动电视 独立电视 电视机',monitor:'显示器 屏幕',chair:'单椅 休闲椅 餐椅 书桌椅 椅子 单人椅',bed:'单人床 双人床 床',bench:'坐凳 换鞋凳 长凳 脚凳 矮凳',sofa:'沙发 单人沙发 双人沙发 三人沙发',sink:'台盆 水槽 洗手盆 水盆 面盆 洗菜盆 长盆',hob:'灶台 燃气灶 双眼灶',coffee:'咖啡机',washer:'洗衣机 烘干机 洗烘一体机',fridge:'冰箱 双开门冰箱',fire:'壁炉 电壁炉',wc:'坐便 马桶 坐便器',glass:'玻璃隔断 玻璃移门',screen:'屏风 百叶隔断 格栅隔断 隔断'}
const aliases=Object.entries(typeNames).flatMap(([k,v])=>v.split(' ').map(n=>[n,k])).sort((a,b)=>b[0].length-a[0].length)
function interval(o){
 let a=Math.abs(Math.cos(o.a*rad)),b=Math.abs(Math.sin(o.a*rad))
 return [(a*o.w+b*o.d)/2,(b*o.w+a*o.d)/2]
}
function distances(a,b){
 let A=interval(a),B=interval(b)
 return [Math.abs(a.x-b.x)-A[0]-B[0],Math.abs(a.y-b.y)-A[1]-B[1],Math.max(b.z-a.z-a.h,a.z-b.z-b.h)]
}
function neighbors(o,items){
 return items.filter(b=>b.id!==o.id&&!b.off&&b.type!=='floor').map(b=>{
 const d=distances(o,b),gap=Math.hypot(...d.map(x=>Math.max(x,0)))
 let where=d[0]<0&&d[1]<0?d[2]<-.2?'包围框重叠':(b.z>=o.z+o.h-.1?'在上方':'在下方'):d[0]>=d[1]?(b.x>o.x?'右侧':'左侧'):(b.y>o.y?'图下':'图上')
 return {id:b.id,name:b.name,where,mm:+gap.toFixed(1)}
 }).sort((a,b)=>a.mm-b.mm).slice(0,5)
}
function splitNotes(s){
 const cleaned=s.replace(/[\r\n。！!；;、,]/g,'，').replace(/\s+/g,'').replace(/＃/g,'#').replace(/([0-9])毫米/g,'$1mm')
 const list=[]
 for(let text of cleaned.split('，').filter(Boolean)){
 if(/不用|不要|暂不|不做|不改|不靠|取消|不是|未定|待定|待核|不贴|不动|不想|不能|无需|不需要|不换|不放|能否|是否|[?？]/.test(text)){list.push(text);continue}
 text=text.replace(/^(?:这里|这边|这个位置|这个|它|这|该物件)?(?:原来|其实|应该)?(?:是|作为|用作|做成|改为|改成|设为|换成|标为|叫做|叫|用途为|用途[：:])(?:一个|一组|一张|一台|一把|一面|一盏|个)?/,'')
 text=text.replace(/^把(?:这个|它)(?:做成|改成|改为|换成)/,'').replace(/^改成/,'')
 if(!text)continue
 const role=aliases.find(([n])=>text.startsWith(n)&&/^(?:靠|贴|落地|到顶|通顶|放在|摆在|放到|放地上|做到顶|高\d|柜高|在#|悬空|离地)/.test(text.slice(n.length)))
 if(role){list.push(role[0]);text=text.slice(role[0].length)}
 if(/^(靠|贴|紧贴|靠着|紧靠)/.test(text))text=text.replace(/(左|右|上|下|东|西|南|北)(?:边|侧)?的?墙/,'$1墙').replace(/墙(?:摆放|放置|放)$/,'墙')
 const pieces=text.match(/^((?:靠|贴|紧贴|紧靠|靠着)[东西南北上下左右]?墙)(?:并|且)?(落地|到顶|通顶|做到顶)$/)
 if(pieces)list.push(pieces[1],pieces[2]);else list.push(text)
 }
 return list
}
function resolveV2(s){
 const items=db.items.map(b=>({...b,...s.patch[b.id],remark:s.remarks?.[b.id]||'',...s.design?.[b.id]})),byId=new Map(items.map(o=>[o.id,o])),raw=new Map(items.map(o=>[o.id,{...o}]))
 const done=new Set(),path=new Set(),bad=new Set(),plan=new Map()
 for(let o of items){
 let txt=o.remark.trim(),parts=splitNotes(txt),log=[],todo=[],rules=[]
 const original=base.get(o.id)
 if(!txt||o.off)continue
 if(original.type==='asset'){o.relation='原件已保留 · 备注不改变原始网格';continue}
 let protectedPart=original.type==='asset'||['墙柱','楼板','门窗'].includes(original.cat)
 for(let part of parts){
 if(protectedPart||/不要|不用|别改|取消|暂不|不是|不靠|不动|不做|不改|不贴|待定|未定|待核|不想|不能|无需|不需要|不换|不放|能否|是否|[?？]/.test(part)){todo.push(part);continue}
 let name=part.replace(/^(?:(?:这里|这|它|这个|该物件)?(?:改为|换成|改成|是|做成|作为|用途为|叫做|叫|为|标为|设为|用作|用途[：:]))?(?:一个|一张|一组|一台|一把|个|一面|一盏)?/,'')
 let role=aliases.find(([n])=>n===name)
 if(role||original.name===name){
 let k=role?.[1]||original.type
 if(original.name.includes(name)||name==='沙发'&&original.type==='curve'||name==='柜子'&&isCabinet(original)||name==='柜体'&&isCabinet(original))k=original.type
 if(k!==original.type){
 o.type=k;delete o.poly;delete o.device;delete o.turn
 if(k==='shelf'&&!o.face)o.face='open'
 if(!o.side||o.side==='S'&&o.d>o.w&&!['tv','table','chair','bed'].includes(original.type))o.side=o.w<o.d?'E':'S'
 if(!Object.hasOwn(s.patch[o.id]||{},'h')){
 let h={lamp:440,tv:1450,monitor:515,coffee:420,washer:850,fridge:1850,bed:1050,desk:750,round:485,chair:795,bench:460,table:750,sofa:825,wc:735,sink:260,hob:50,fire:520,counter:900,vanity:850,island:900,glass:2100,screen:2260}[k]||(/矮柜|床头柜|斗柜|电视柜|地柜|边柜|鞋柜/.test(name)?850:s.settings.cab)
 o.h=h
 }
 }
 o.name=name;log.push('用途 · '+name);continue
 }
 let bay=part.match(/^(?:分成|分为|改成|做成|分|做)?([一二三四五六七八九十两]|\d{1,2})(?:扇门|个格子|列|格|开门|门)$/)
 if(bay&&['cab','shelf','counter','island','vanity'].includes(o.type)){
 const n=+bay[1]||('一二三四五六七八九十'.indexOf(bay[1].replace('两','二'))+1)
 if(n<1||n>12||Math.max(o.w,o.d)/n<80)todo.push(part)
 else{o.bays=n;log.push('横向 '+n+' 格')}
 continue
 }
 let m=part.match(/^(?:柜高|高度|高|底标高|离地|悬空)(?:调为|设为|改为|为|到|=|改成|调整为|调到|改到)?(\d+(?:\.\d+)?)(?:毫米|mm)?$/i)
 if(m){let key=/高/.test(part)&&!part.startsWith('底')?'h':'z',v=+m[1];if(v< (key==='h'?60:0)||v>s.settings.ceiling)todo.push(part);else{o[key]=v;log.push((key==='h'?'高 ':'底标高 ')+v+' mm')}continue}
 if(/^(?:落地|放在地上|放地上|贴地)$/.test(part)){o.z=0;log.push('落地');continue}
 if(/^(?:通顶|到顶|做到顶|做通顶|顶天立地|顶到天花板|柜子到顶)$/.test(part)){rules.push({kind:'top',part});continue}
 if(/^(?:柜门|门板)?(?:做|用|做成|改为|改成)?(?:开放格|改开放格|开放式|百叶门|百叶|木百叶|木百叶门|平板门)$/.test(part)&&['cab','counter','shelf','vanity','island'].includes(o.type)){o.face=part.includes('百叶')?'louver':part.includes('开放')?'open':'slab';log.push(faces[o.face]);continue}
 if(/^(?:深胡桃木|胡桃木|浅橡木|橡木|暖白|炭黑|雾绿|灰绿)$/.test(part)){o.finish=part.includes('胡桃')?'nut':part.includes('橡')?'oak':part==='暖白'?'chalk':part==='炭黑'?'carbon':'sage';log.push(finishNames[o.finish]+' · 材质预览');continue}
 m=part.match(/^(?:靠|贴|靠近|紧贴|紧靠|贴着|靠着)?([东西南北左右上下]?)(?:侧)?墙(?:面|边)?(?:留缝?|间距|距墙)?(\d+)?(?:mm|毫米)?$/i)
 if(m){rules.push({kind:'wall',dir:m[1],gap:+m[2]||0,part});continue}
 m=part.match(/^(?:放在|摆在|放到|置于|落在|置放于|放|在)?(#[\w-]+|[\u4e00-\u9fa5]+?)(?:的)?(?:上|上面|顶上|顶部|上方)$/)
 if(m&&!part.includes('#')&&!/在|放|置|摆/.test(part)&&!['台面','桌面','柜顶','桌','台','柜子'].includes(m[1]))m=null
 if(m&&!/侧上方/.test(part)){rules.push({kind:'on',ref:m[1],part});continue}
 m=part.match(/^(?:放在|靠|紧靠|放到|贴|在|移到|移至)?(#[\w-]+|[\u4e00-\u9fa5]+?)(?:的)?([左右东西南北上下])(?:侧|边|方)(?:留缝?|间距|间隔|距离)?(\d+)?(?:mm|毫米)?$/i)
 if(m){rules.push({kind:'side',ref:m[1],dir:m[2],gap:+m[3]||0,part});continue}
 if(/^(?:留缝?|间距|间隔)\d+(?:mm|毫米)?$/i.test(part)&&['wall','side'].includes(rules.at(-1)?.kind)){rules.at(-1).gap=+part.match(/\d+/)[0];continue}
 todo.push(part)
 }
 if(!protectedPart&&['sink','coffee','lamp','hob','monitor','keys'].includes(o.type)&&!rules.some(r=>r.kind==='on')&&!log.some(t=>/底标高|落地/.test(t))&&log.some(t=>t.includes('用途'))&&!/不|取消/.test(txt))rules.unshift({kind:'on',ref:'台面',part:'承托面'})
 plan.set(o.id,{rules,log,todo})
 }
 function resolve(o){
 if(done.has(o.id)||o.off)return
 if(path.has(o.id)){for(let h of path)bad.add(h);return}
 path.add(o.id)
 const init=raw.get(o.id),p=plan.get(o.id)||{rules:[],log:[],todo:[]},parent=byId.get(parentOf[o.id])
 if(parent&&!parent.off){
 resolve(parent)
 const old=raw.get(parent.id)
 if(!p.rules.some(r=>r.kind==='side'||r.kind==='wall')){o.x+=parent.x-old.x;o.y+=parent.y-old.y}
 if(!p.rules.some(r=>r.kind==='on')&&!p.log.some(t=>/底标高|落地/.test(t)))o.z+=parent.z+parent.h-old.z-old.h
 }else if(parent?.off)o.warning='原关联对象 '+parent.name+' 已停用，保留当前标高，请确认支撑或壁挂方式。'
 for(let r of p.rules.filter(r=>r.kind!=='top')){
 let candidates=items.filter(b=>b!==o&&!b.off&&b.type!=='floor'),A=interval(o),target
 if(r.kind==='wall'){
 let best=Infinity,axis,sign
 for(let b of candidates.filter(b=>b.type==='wall'&&b.h>=s.settings.ceiling-1&&!b.a&&!b.poly)){
 let B=interval(b)
 for(let [i,k] of ['x','y'].entries()){
 let v=Math.sign(b[k]-o[k]),dir=i?(v<0?'北上':'南下'):(v<0?'西左':'东右'),d=Math.abs(b[k]-o[k])-A[i]-B[i]
 if(!dir.includes(r.dir)||d<-.5||d>=best||d>2500||distances(o,b)[1-i]>-Math.min(80,A[1-i]))continue
 target=b;best=d;axis=k;sign=v
 }}
 if(target&&r.gap<=2500){o[axis]+=sign*(best-r.gap);p.log.push('靠墙 #'+target.id+' · '+r.gap+' mm')}
 else p.todo.push(r.part)
 continue
 }
 let ref=r.ref
 if(ref[0]==='#')target=candidates.find(b=>b.id.toLowerCase()===ref.slice(1).toLowerCase())
 else{
 let possible=candidates.filter(b=>b.room===o.room)
 if(r.kind==='on'&&['台','台面','桌','桌面','柜顶','柜子'].includes(ref))possible=possible.filter(b=>(isCabinet(b)||['table','desk','round','tea','podium'].includes(b.type))&&distances(o,b).slice(0,2).every(v=>v<0))
 else possible=possible.filter(b=>b.name.includes(ref)||base.get(b.id).name.includes(ref))
 if(possible.length===1)target=possible[0]
 else if(possible.includes(parent)&&r.kind==='on')target=parent
 }
 if(!target||r.gap>5000){p.todo.push(r.part);continue}
 resolve(target)
 if(bad.has(o.id))break
 if(r.kind==='on'){
 let B=interval(target)
 if(!isCabinet(target)&&!['table','round','tea','desk','podium'].includes(target.type)||B.some((b,i)=>b<A[i]-.1)){p.todo.push(r.part);continue}
 for(let [i,k] of ['x','y'].entries())if(Math.abs(o[k]-target[k])>B[i]-A[i]+.1)o[k]=target[k]
 o.z=target.z+target.h;p.log.push('承托 · '+target.name+' #'+target.id)
 }else{
 let i='左右东西'.includes(r.dir)?0:1,k=i?'y':'x',u=i?'x':'y'
 o[k]=target[k]+('左西上北'.includes(r.dir)?-1:1)*(A[i]+interval(target)[i]+r.gap)
 if(distances(o,target)[1-i]>=0)o[u]=target[u]
 p.log.push('#'+target.id+' '+r.dir+'侧 · '+r.gap+' mm')
 }
 }
 if(p.rules.some(r=>r.kind==='top')){o.h=s.settings.ceiling-o.z;p.log.push('到顶 '+s.settings.ceiling+' mm')}
 let problem=bad.has(o.id)?'存在循环依赖':o.h<1||o.z+o.h>s.settings.ceiling+.01?'超出墙顶':''
 if(!problem&&['x','y','z','h'].some(k=>Math.abs(init[k]-o[k])>.01)&&o.remark){
 for(let b of items){
 if(o===b||b.off||['floor','rug'].includes(b.type)||(linked[o.id]||[]).includes(b.id))continue
 if(distances(o,b).every(v=>v<-.5)&&!distances(init,raw.get(b.id)).every(v=>v<-.5)){problem='可能与 '+b.name+' #'+b.id+' 重叠';break}
 }}
 if(problem&&!o.remark)o.warning=problem+'，请检查手动尺寸。'
 if(problem&&o.remark){
 for(let k of ['x','y','z','h'])o[k]=init[k]
 p.log=p.log.filter(t=>/用途|材质/.test(t));p.todo.push(problem+'，位置与高度保留手动值')
 }
 o.relation=p.log.join(' / ');o.review=p.todo.join('、');done.add(o.id);path.delete(o.id)
 }
 items.forEach(resolve)
 for(let o of items){
 if(o.off||!o.remark&&!s.patch[o.id]&&!s.design?.[o.id]||['floor','wall','door','window','gap','slide','rug'].includes(o.type))continue
 let problems=[]
 for(let b of items){
 if(b===o||b.off||['floor','rug'].includes(b.type))continue
 const d=distances(o,b)
 if(d.every(v=>v<-.5)&&!distances(base.get(o.id),base.get(b.id)).every(v=>v<-.5))problems.push('#'+b.id+' '+b.name)
 }
 if(problems.length)o.warning=[o.warning,'新增包围框重叠 · '+problems.slice(0,3).join('、')+'，请在俯视图复核。'].filter(Boolean).join(' ')
 }
 return {items,byId}
}

const presets=[
 ['cab','收纳高柜',1200,600,2400,'柜体'],['shelf','开放书柜',900,350,2200,'柜体',{face:'open'}],['counter','地柜',1400,600,900,'柜体'],['table','餐桌',1600,820,750],['desk','书桌',1400,700,750],['chair','餐椅',460,480,820],['bed','双人床',1800,2100,1050],['bench','软凳',500,420,440],['sofa','单人沙发',980,940,820],['sofa','双人沙发',1920,940,820],['sectional','L 型沙发',2950,2250,825],['coupe','Minotti Coupé',3310,2350,680,'家具',{seatDepth:1090}],['dispenser','嵌入式饮水机',450,360,560,'设备',{z:1050}],['door','平开门',900,160,2100,'门窗'],['slide','推拉门',1500,160,2100,'门窗',{swing:'sliding',leaves:2,panel:'glass'}],['window','整面玻璃窗',1600,180,1450,'门窗',{z:850,windowKind:'pane'}],['wall','直墙',3000,160,2700,'墙柱'],['round','圆几',620,620,430]]
const isOpen=o=>['door','window','gap','slide'].includes(o.type)
const isSection=o=>['coupe','sectional'].includes(o.type)
const frameTypes={door:'门',slide:'移门',window:'窗',gap:'空洞'}
const shelfID=()=>crypto.randomUUID().replaceAll('-','').slice(0,12)
function preset(i,id,x=0,y=0){
 const [type,name,w,d,h,cat='家具',extra={}]=presets[i]
 return {type,name,w,d,h,x,y,cat,id,a:0,z:0,room:'新放置',src:'家具库',side:'S',...extra}
}
let sourceItems=[],db={items:[],zones:[]},base=new Map(),assets=new Map()
function setupScene(s,source){
 db=source;sourceItems=source.items.slice()
 if(s.sourceType==='dwg'){
 for(const o of sourceItems.slice())if(isOpen(o)){
   const {x,y,w,d,a}=o
   sourceItems.push({id:'H-'+o.id,name:'洞口墙 · '+o.name,room:'建筑',cat:'墙柱',src:o.src,x,y,w,d,z:0,h:2700,a,side:'S',type:'wall',infill:o.id,vertical:d>w})
 }
 }
}
const align=(a,b)=>({x:a.x*Math.cos(b*rad)-a.y*Math.sin(b*rad),y:a.x*Math.sin(b*rad)+a.y*Math.cos(b*rad)})
const relative=(point,origin)=>align({x:point.x-origin.x,y:point.y-origin.y},-origin.a)
const toWorld=(x,y,origin)=>{let p=align({x,y},origin.a);return {x:p.x+origin.x,y:p.y+origin.y}}
const axis=o=>o.a+(o.vertical?90:0)
const span=o=>o.vertical?o.d:o.w
const depth=o=>o.vertical?o.w:o.d
function inFrame(p,o){return relative(p,{...o,a:axis(o)})}
function wallHit(w,o,slop=1){
 if(o.id===w.id||w.off||w.type!=='wall'||w.poly||Math.abs(Math.sin((axis(w)-axis(o))*rad))>.0001)return null
 const {x,y}=inFrame(o,w)
 if(Math.abs(y)>slop||o.z>=w.z+w.h||o.z+o.h<=w.z)return null
 let l=Math.max(-span(w)/2,x-span(o)/2),r=Math.min(span(w)/2,x+span(o)/2)
 return r-l>.01?[l,r,Math.max(0,o.z-w.z),Math.min(w.h,o.z+o.h-w.z)]:null
}
function perforate(items){
 let walls=items.filter(b=>!b.off&&b.type==='wall'&&!b.poly)
 for(let w of walls){w.holes=[];w.openings=[]}
 for(let o of items.filter(b=>!b.off&&isOpen(b)&&!b.detached)){
  o.hosts=[];let coverage=0
  for(let w of walls){
   const hole=wallHit(w,o)
   if(hole){
    if(w.holes.some(q=>hole[0]<q[1]-.01&&hole[1]>q[0]+.01)){o.clash='洞口重叠';continue}
    coverage+=hole[1]-hole[0];w.holes.push(hole);w.openings.push(o.id);o.hosts.push(w.id)
    if(o.z+o.h>w.z+w.h+.1||o.z<w.z-.1)o.clash='洞口超过墙高'
   }
  }
  if(coverage<span(o)-.1)o.clash=coverage?'洞口超出墙边':'未吸附到墙体，暂时独立放置'
  if(o.clash)o.warning=o.clash
 }
 for(let w of walls){
  w.holes.sort((a,b)=>a[0]-b[0])
  w.consumed=w.holes.length===1&&w.holes[0][1]-w.holes[0][0]>=span(w)-.001&&w.holes[0][2]<=.001&&w.holes[0][3]>=w.h-.001
 }
}
function solveScene(s){
 db.items=[...sourceItems,...s.extra||[]];base=new Map(db.items.map(o=>[o.id,o]))
 const state=resolveV2(s)
 for(const o of state.items){
  const old=base.get(o.id),cfg=s.custom?.[o.id]||{}
  if(old.infill&&!s.patch[o.id]?.h)o.h=s.settings.ceiling
  if(old.type==='asset'){o.name=old.name;o.type='asset';o.h=s.patch[o.id]?.h??old.h}
  if(o.id==='8FB'&&o.remark.includes('玻璃门'))Object.assign(o,{name:'公卫外开玻璃门',type:'door',panel:'glass',outward:true,review:''})
  if(o.id==='50A'&&o.remark.includes('镜'))Object.assign(o,{name:'双扇镜面移门',type:'slide',panel:'mirror',leaves:2,detached:true,review:''})
  if(['4F8','4FA','534'].includes(o.id))Object.assign(o,{type:'door',panel:'glass',detached:true})
  if(o.id==='45C'&&o.remark.includes('水槽'))Object.assign(o,{name:'吧台水槽',type:'sink',review:''})
  if(o.id==='596'&&o.remark.includes('冰箱'))Object.assign(o,{name:'嵌入冰箱',type:'fridge',review:''})
  if(o.id==='472'&&o.remark.includes('咖啡台'))Object.assign(o,{name:'咖啡台',device:true,review:''})
  if(o.id==='491'&&o.remark.includes('吧台桌'))Object.assign(o,{name:'吧台桌',review:''})
  if(o.id==='504'&&o.type==='shelf')delete o.warning
  if(o.id==='4DC'&&o.type==='shelf'){o.type='corner';o.name='转角书柜';o.poly=old.poly}
  Object.assign(o,cfg)
  if(cfg.type&&cfg.type!=='asset'&&cfg.type!==old.type){o.poly=undefined;o.device=false}
  if(o.type==='wall'||isOpen(o))o.vertical??=old.d>old.w
  if(o.type==='window')o.windowKind??=span(o)>1180?'horizontal':'pane'
  if(isSection(o)){
    o.seatDepth??=o.type==='coupe'?1090:910
    o.arm=o.type==='coupe'?160:120
    o.w=Math.max(o.w,o.seatDepth+o.arm+280);o.d=Math.max(o.d,o.seatDepth+o.arm+280)
  }
 }
 perforate(state.items)
 return state
}
function wallSnap(o,x,y,items,threshold=70){
 const opt={x,y};let best=threshold,score=Infinity
 const walls=items.filter(b=>!b.off&&b.id!==o.id&&b.type==='wall'&&!b.poly)
 if(isOpen(o)){
  for(const w of walls){
    let q=inFrame({x,y},w),s=Math.abs(q.y)+Math.max(0,Math.abs(q.x)-span(w)/2)
    if(s>Math.max(180,depth(w)/2+threshold)||s>=score)continue
    score=s
    const loc=toWorld(q.x,0,{...w,a:axis(w)})
    Object.assign(opt,loc,{a:axis(w)-(o.vertical?90:0),[o.vertical?'w':'d']:depth(w),guide:w.id})
  }
  return opt
 }
 for(let w of walls){
   const angle=axis(w),q=inFrame({x,y},w)
   const [u,v]=interval({...o,a:o.a-angle}),limit=span(w)/2
   if(Math.abs(q.x)>limit+u+threshold)continue
   let delta=(q.y<0?-1:1)*(depth(w)/2+v)-q.y
   if(Math.abs(delta)>=best)continue
   let dx=0,nearest=threshold
   for(let side of [-1,1])for(let other of [-1,1]){
    let gap=side*limit-(q.x+other*u)
    if(Math.abs(gap)<nearest){nearest=Math.abs(gap);dx=gap}
   }
   best=Math.abs(delta)
   Object.assign(opt,toWorld(q.x+dx,q.y+delta,{...w,a:angle}),{guide:w.id})
 }
 if(opt.guide){
   for(const w of walls){
    if(w.id===opt.guide||Math.abs(Math.sin((axis(w)-axis(walls.find(z=>z.id===opt.guide)))*rad))<.99999)continue
    const q=inFrame(opt,w),[u,v]=interval({...o,a:o.a-axis(w)})
    if(Math.abs(q.x)>span(w)/2+u+.01)continue
    const dy=Math.sign(q.y)*(depth(w)/2+v)-q.y
    if(Math.abs(dy)<threshold){Object.assign(opt,toWorld(q.x,q.y+dy,{...w,a:axis(w)}));break}
   }
 }
 return opt
}
function scaled(o,k,sign,delta){
 let min=isSection(o)&&k!=='h'?(o.seatDepth||910)+(o.arm||(o.type==='coupe'?160:120))+280:Math.min(60,o[k]),v=Math.max(min,Math.round((o[k]+delta)*10)/10)
 if(k==='h')return {h:v,z:o.z+(sign<0?o.h-v:0)}
 let shift=(v-o[k])*sign/2
 return {[k]:v,...toWorld(k==='w'?shift:0,k==='d'?shift:0,o)}
}



// Plan dimensions use the same millimetre axes as the editor: +X right, +Y down.
// Each result is a visible point pair on a shared horizontal/vertical scan line.
const planTol=1e-5
function measureKind(o){
 if(o.off||o.type==='floor'||o.type==='gap')return ''
 if(o.type==='asset'&&(o.cat==='柜体'||/窗帘|窗纱|门垫|门把|柜|curtain|doormat|cabinet/i.test(o.name)))return ''
 if(o.type==='podium'||o.type==='asset'&&/地台|podium|platform/i.test(o.name))return '地台'
 if(o.type==='window'||o.type==='asset'&&/窗|window/i.test(o.name))return '窗'
 if(['door','slide'].includes(o.type)||o.cat==='门窗'||o.type==='asset'&&/门|door/i.test(o.name))return '门'
 return o.type==='wall'||o.cat==='墙柱'?'墙':''
}
function planOutline(o){
 let u=o.w/2,v=o.d/2
 let xy=[[-u,-v],[u,-v],[u,v],[-u,v]]
 if(o.poly?.length>=3)xy=o.poly.map(([x,y])=>[x*o.w,y*o.d])
 else if(isSection(o)){
  const d=o.seatDepth||(o.type==='coupe'?1090:910)
  xy=[[-u,-v],[u,-v],[u,-v+d],[-u+d,-v+d],[-u+d,v],[-u,v]]
 }
 return xy.map(([x,y])=>{const p=toWorld(o.mirror?-x:x,y,o);return [p.x,p.y]})
}
function boundaryOutlines(o){
 if(o.type!=='wall'||o.poly||!o.holes?.length)return [planOutline(o)]
 // Lintels don't close an empty passage. The actual door or window owns its plan span.
 const parts=[]
 function solid(left,right){
  if(right-left<planTol)return
  const mid=(left+right)/2
  const center=toWorld(o.vertical?0:mid,o.vertical?mid:0,o)
  parts.push(planOutline({...o,...center,[o.vertical?'d':'w']:right-left}))
 }
 let last=-span(o)/2
 for(const [l,r] of o.holes){solid(last,l);last=Math.max(last,r)}
 solid(last,span(o)/2)
 return parts
}
function outlineBand(points,cross){
 const stops=[...new Set(points.map(p=>p[cross]))].sort((a,b)=>a-b)
 const edges=[]
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[(i+1)%points.length]
  if(Math.abs(q[cross]-p[cross])<planTol)continue
  const slope=(q[1-cross]-p[1-cross])/(q[cross]-p[cross])
  edges.push({lo:Math.min(p[cross],q[cross]),hi:Math.max(p[cross],q[cross]),at:v=>p[1-cross]+(v-p[cross])*slope})
 }
 return {stops,edges,min:stops[0],max:stops.at(-1)}
}
function planClearances(o,items){
 const result=[null,null,null,null] // up, down, left, right
 const subject=planOutline(o),bands=[outlineBand(subject,0),outlineBand(subject,1)]
 function store(q){
  const now=result[q.dir]
  if(now){
   if(q.mm>now.mm+planTol)return
   if(Math.abs(q.mm-now.mm)<planTol){
    if(!!q.overlap!==!!now.overlap){if(!q.overlap)return}
    else if(q.kind==='墙'&&now.kind!=='墙'||(now.kind==='墙')===(q.kind==='墙')&&now.offset<=q.offset+planTol)return
   }
  }
  result[q.dir]=q
 }
 for(const b of items){
  if(b.id===o.id||b.off||o.type==='wall'&&o.openings?.includes(b.id))continue
  const kind=measureKind(b)
  if(!kind)continue
  // A mounted leaf is measured to other boundaries, never back to the same wall.
  if(isOpen(o)&&!o.detached&&b.type==='wall'&&wallHit(b,o))continue
  // While a door is being dragged off a wall its previous opening has
  // already closed in the preview. Preserve the other openings on that wall.
  let boundary=b
  if(isOpen(o)&&b.type==='wall'&&b.openings?.includes(o.id)){
   const holes=items.filter(leaf=>leaf.id!==o.id&&b.openings.includes(leaf.id))
    .map(leaf=>wallHit(b,leaf)).filter(Boolean).sort((a,b)=>a[0]-b[0])
   boundary={...b,holes}
  }
  for(const outline of boundaryOutlines(boundary)){
   const overlaps=[null,null,null,null]
   for(let cross=0;cross<2;cross++){
    const A=bands[cross],B=outlineBand(outline,cross)
    const lo=Math.max(A.min,B.min),hi=Math.min(A.max,B.max)
    if(hi-lo<planTol)continue
    const center=cross?o.y:o.x
    const stops=[lo,...A.stops.filter(n=>n>lo&&n<hi),...B.stops.filter(n=>n>lo&&n<hi),hi].sort((a,b)=>a-b)
    // Between consecutive vertices the facing edges are linear. Check both ends
    // of that span so a short jamb or a rotated corner isn't missed by a centre ray.
    for(let i=1;i<stops.length;i++){
     const l=stops[i-1],r=stops[i],mid=(l+r)/2
     if(r-l<planTol)continue
     const slice=s=>s.edges.filter(e=>e.lo<mid&&e.hi>mid).sort((a,b)=>a.at(mid)-b.at(mid))
     const a=slice(A),c=slice(B)
     for(let j=0;j+1<a.length;j+=2)for(let k=0;k+1<c.length;k+=2){
      for(let positive=0;positive<=1;positive++){
       const edge=a[j+positive],target=c[k+1-positive],dir=2*cross+positive
       const gap=v=>(positive?1:-1)*(target.at(v)-edge.at(v))
       const gl=gap(l),gr=gap(r)
       const v=Math.abs(gl-gr)<planTol?Math.max(l,Math.min(r,center)):(gl<gr?l:r)
       const point=u=>cross?[u,v]:[v,u]
       const distance=gap(v)
       const rec={dir,kind,id:b.id,name:b.name,start:point(edge.at(v)),end:point(target.at(v)),offset:Math.abs(center-v),mm:Math.max(0,Math.round(distance*10)/10)}
       if(distance>=-planTol)store(rec)
       else if((gap(mid)<-planTol&&(positive?a[j].at(mid)<c[k+1].at(mid)-planTol:a[j+1].at(mid)>c[k].at(mid)+planTol))||Math.max(gl,gr)>planTol){
        const overlap=-distance
        if(!overlaps[dir]||overlap>overlaps[dir].overlap)overlaps[dir]={...rec,overlap}
       }
      }
     }
    }
   }
   // Attribute an intersection only to the side with the shortest way out.
   const blocked=overlaps.filter(Boolean).sort((p,q)=>p.overlap-q.overlap)[0]
   if(blocked)store(blocked)
  }
 }
 return result
}

function bytesOfImage(tex){
 if(typeof document==='undefined'||!tex?.image)return
 let img=tex.image,c=document.createElement('canvas');c.width=img.width;c.height=img.height
 if(!c.width||!c.height||c.width*c.height>16777216)return
 let ctx=c.getContext('2d')
 if(tex.isDataTexture&&img.data?.length===c.width*c.height*4)ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data),c.width,c.height),0,0)
 else ctx.drawImage(img,0,0)
 return Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),x=>x.charCodeAt(0))
}
function glb(items,settings={}){
 const json={asset:{version:'2.0',generator:'Studio 3'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
 const blobs=[],matIndex=new Map(),maps=new Map()
 let len=0
 function bv(array){
  const data=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
  const i=json.bufferViews.push({buffer:0,byteOffset:len,byteLength:data.length})-1
  blobs.push(data);len+=data.length
  if(len%4){let pad=new Uint8Array(4-len%4);blobs.push(pad);len+=pad.length}
  return i
 }
 function accessor(arr,type){
  const n=type==='VEC3'?3:type==='VEC2'?2:1
  const a={bufferView:bv(arr),type,count:arr.length/n,componentType:n===1?5125:5126}
  if(n===3){
   a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x)
   for(let i=0;i<arr.length;i++){let v=arr[i];if(!Number.isFinite(v))throw Error('无效顶点');a.min[i%3]=Math.min(a.min[i%3],v);a.max[i%3]=Math.max(a.max[i%3],v)}
  }
  return json.accessors.push(a)-1
 }
 function material(m){
  if(matIndex.has(m))return matIndex.get(m)
  const p={baseColorFactor:[...m.color.toArray(),m.opacity],metallicFactor:m.metalness??0,roughnessFactor:m.roughness??.78}
  if(m.map){
    if(!maps.has(m.map)){
      const data=bytesOfImage(m.map)
      if(data){
        const i=(json.images??=[]).push({bufferView:bv(data),mimeType:'image/png'})-1
        maps.set(m.map,(json.textures??=[]).push({source:i})-1)
      }
    }
    if(maps.has(m.map))p.baseColorTexture={index:maps.get(m.map)}
  }
  const id=json.materials.push({name:m.name||'饰面',pbrMetallicRoughness:p,doubleSided:m.side===T.DoubleSide,alphaMode:m.transparent?'BLEND':m.alphaTest?'MASK':'OPAQUE'})-1
  matIndex.set(m,id);return id
 }
 for(let o of items){
  if(o.off||o.consumed||o.type==='gap')continue
  const root=build(o,settings),parts=new Map()
  root.position.setScalar(0);root.updateMatrixWorld(true)
  root.traverse(t=>{
   if(!t.isMesh)return
   const m=t.material
   if(!parts.has(m))parts.set(m,{p:[],n:[],i:[],u:[],seen:new Map()})
   let q=parts.get(m),g=t.geometry.applyMatrix4(t.matrixWorld)
   let p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index,keys=[]
   for(let i=0;i<p.count;i++){
    let a=[p.getX(i)/1000,p.getY(i)/1000,p.getZ(i)/1000,n.getX(i),n.getY(i),n.getZ(i)]
    if(uv&&m.map){const st=new T.Vector2(uv.getX(i),uv.getY(i));m.map.updateMatrix();st.applyMatrix3(m.map.matrix);a.push(st.x,m.map.flipY?1-st.y:st.y)}
    let key=a.map((v,j)=>Math.round(v*(j<3?1e7:1e5))).join()
    if(!q.seen.has(key)){
     q.seen.set(key,q.p.length/3);q.p.push(...a.slice(0,3));q.n.push(...a.slice(3,6));q.u.push(a[6]??0,a[7]??0)
    }
    keys.push(q.seen.get(key))
   }
   const reverse=t.matrixWorld.determinant()<0
   for(let i=0;i<(idx?idx.count:p.count);i+=3){
    let a=keys[idx?idx.getX(i):i],b=keys[idx?idx.getX(i+1):i+1],c=keys[idx?idx.getX(i+2):i+2]
    if(a!==b&&a!==c&&b!==c)q.i.push(a,reverse?c:b,reverse?b:c)
   }
   g.dispose()
  })
  const primitives=[]
  for(const [m,q] of parts){
   if(!q.i.length)continue
   const attrs={POSITION:accessor(new Float32Array(q.p),'VEC3'),NORMAL:accessor(new Float32Array(q.n),'VEC3')}
   if(m.map)attrs.TEXCOORD_0=accessor(new Float32Array(q.u),'VEC2')
   primitives.push({attributes:attrs,indices:accessor(new Uint32Array(q.i),'SCALAR'),material:material(m)})
  }
  if(!primitives.length)throw Error('请检查空对象 '+o.id+' '+o.name)
  const name=o.id+' · '+o.name
  json.scenes[0].nodes.push(json.nodes.length)
  json.nodes.push({name,translation:[o.x/1000,o.z/1000,o.y/1000],mesh:json.meshes.push({name,primitives})-1,extras:{id:o.id,source:o.src,room:o.room,category:o.cat,height_mm:o.h,ceiling_mm:settings.ceiling||2700,kind:o.type,remark:o.remark||'',front:o.face,finish:o.finish,leaves:o.leaves,wallIds:o.hosts}})
 }
 if(!json.nodes.length)throw Error('请先添加对象')
 json.buffers=[{byteLength:len}]
 let txt=new TextEncoder().encode(JSON.stringify(json)),size=(txt.length+3)&~3
 const buf=new ArrayBuffer(28+len+size),u=new DataView(buf),bytes=new Uint8Array(buf)
 ;[0x46546c67,2,buf.byteLength,size,0x4e4f534a].forEach((x,i)=>u.setUint32(i*4,x,true))
 bytes.fill(32,20,20+size);bytes.set(txt,20)
 u.setUint32(size+20,len,true);u.setUint32(size+24,0x004e4942,true)
 let off=size+28;for(const chunk of blobs){bytes.set(chunk,off);off+=chunk.length}
 return buf
}
// Non-destructive face subsets reference immutable source geometry in the project.
function partsOf(o){
 const a=assets.get(o.asset);if(!a)throw Error('缺少原件 '+o.name)
 return o.parts.map(r=>{
  const p=a.parts[r.key]
  let g=p.geometry
  if(r.faces){
   const sub=new T.BufferGeometry()
   for(const attr of ['position','normal','uv'])if(g.attributes[attr])sub.setAttribute(attr,g.attributes[attr])
   sub.setIndex(r.faces.flatMap(t=>[3*t,3*t+1,3*t+2]))
   g=sub.toNonIndexed()
  }else g=g.clone()
  g.translate(-o.center[0],-o.center[1],-o.center[2])
  return {key:r.key,material:p.material,geometry:g}
 })
}



// The underside is visible only from inside. The shadow pass sees both sides,
// including during orthographic editing. Derived surfaces never enter project data.
function ceilingFor(items,height){
 const roof=new T.Group()
 roof.name='天花板 · 光影'
 const plaster=new T.MeshStandardMaterial({name:'顶面',color:0xf3eee5,roughness:.94,side:T.BackSide,shadowSide:T.DoubleSide})
 for(const o of items){
  if(o.type!=='floor'||o.off)continue
  const points=o.poly||[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2((o.mirror?-x:x)*o.w,-y*o.d)))
  const face=new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),plaster)
  face.name=roof.name+' · '+o.id
  face.position.set(o.x,height,o.y)
  face.rotation.y=-o.a*rad
  face.castShadow=face.receiveShadow=true
  roof.add(face)
 }
 roof.userData.release=()=>{roof.removeFromParent();roof.children.forEach(c=>c.geometry.dispose());plaster.dispose()}
 return roof
}
function lightThroughWindows(light,center,span,vector){
 light.position.copy(center).addScaledVector(vector,span)
 light.target.position.copy(center)
 light.castShadow=true
 Object.assign(light.shadow.camera,{left:-span*.53,right:span*.53,top:span*.53,bottom:-span*.53,near:span*.01,far:span*2.5})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00014;light.shadow.normalBias=span*.0002
}
function lightHome(s,key,fill,center,span){
 lightThroughWindows(key,center,span,new T.Vector3(-.37,.59,1))
 lightThroughWindows(fill,center,span,new T.Vector3(.18,.72,-1))
 s.add(fill.target)
}

// Order follows the room selector thumbnails. Camera positions are set in DWG space.
const tour=[
 ['次卧','次卧','床头两侧分别是浅木书桌、深色开放书柜。留意柜深与枕侧的关系。','484 585 3B6',[2780,1480,8360],[380,1010,8310]],
 ['门厅','门厅','入口端景用深木矮柜、画灯与窄展示位。可先比较门厅薄柜的门色。','554 54F 39A',[1970,1510,1860],[3540,1150,3030]],
 ['客厅','客厅','窗边有吧柜和开放层板，浅色壁炉旁用深木百叶。两张茶几和壁炉矮柜按当前存档显示。','490 382 504 402',[6820,1490,8340],[3460,1100,9070]],
 ['衣帽间','衣帽间','镜柜下是白色洗漱台，旁边有亮格和深木百叶衣柜。台盆方向按 DWG。','592 548 588 456 457',[11995,1480,4030],[14420,995,3940]],
 ['生活阳台','生活阳台','并排洗烘机上方有通长木台面与搁板，侧面为百叶门。可单独试洗烘侧柜的门型。','552 3D8 3D9',[11200,1280,1980],[12760,730,2210]],
 ['书房','书房','双屏工位配黑色洞洞板和深桌面，侧柜为浅色。可先对照书桌和转角收纳。','3C4 4F5 59A 4DE 4DC',[8770,1480,10460],[10850,1120,10460]],
 ['公卫湿区','公卫','浅暖石色墙面配黑色花洒，淋浴与外侧干区分开。','549 49B 5A3',[9410,1490,2065],[10412,1460,1400]],
 ['餐厅','餐厨','深色纹理餐桌接岛台，灶区是深木上下柜与暗色台面。可比较岛台和高柜的明暗。','415 4B0 472 42C',[6740,1580,6460],[6390,1050,2010]],
 ['主卫','主卫','墙面和置物台为连续暖石色，置物托盘为木色。洗手台仍按 DWG 放在外侧。','49A 59C 3AC 457',[13335,1490,2935],[14470,1390,1640]],
 ['主卧','主卧','床头米白方格护墙，床头柜是浅色柜身配深木顶面。可比较两侧床头柜与床尾收纳。','38C 38D 54D 3FA',[11600,1530,7220],[14380,1070,7150]],
 ['厨房','餐厨','窗下是浅台面、金属水槽和深木地柜。检查操作台与水槽同高，以及侧边高柜分格。','44E 48C 42B 596',[6010,1540,2910],[6640,1080,1340]],
 ['玄关','玄关','弧形深木百叶围出转弯入口，透过隔断可见餐桌及咖啡机高柜。','57C 3C7 4A9 472',[1980,1500,5600],[4380,1320,5490]],
 ['公卫干区','过道','大镜面、长盆与双龙头组合，暖金属点缀。下柜收口可与家政柜一起比较。','43E 454 549',[10245,1430,4090],[9040,940,4000]]
]

const lines=[[[0.0,10040.0],[0.0,10280.0]],[[0.0,10280.0],[770.0,10280.0]],[[770.0,10040.0],[240.0,10040.0]],[[770.0,10280.0],[770.0,10040.0]],[[2480.0,10040.0],[2480.0,10280.0]],[[2480.0,10280.0],[3000.0,10280.0]],[[3020.0,10040.0],[2480.0,10040.0]],[[3240.0,10280.0],[3240.0,10040.0]],[[2480.0,10040.0],[770.0,10040.0]],[[770.0,10280.0],[2480.0,10280.0]],[[0.0,6019.017],[0.0,10040.0]],[[240.0,10040.0],[240.0,6139.017]],[[0.0,4680.0],[0.0,4920.0]],[[1320.0,4680.0],[0.0,4680.0]],[[240.0,4920.0],[1560.0,4920.0]],[[3910.0,1160.0],[3910.0,4680.0]],[[4150.0,920.0],[3910.0,920.0]],[[3910.0,4920.0],[4150.0,4920.0]],[[4150.0,4920.0],[4150.0,1160.0]],[[1320.0,920.0],[1320.0,1160.0]],[[2110.0,920.0],[1320.0,920.0]],[[1560.0,1160.0],[2110.0,1160.0]],[[2110.0,1160.0],[2110.0,920.0]],[[3310.0,920.0],[3310.0,1160.0]],[[3910.0,920.0],[3310.0,920.0]],[[3310.0,1160.0],[3910.0,1160.0]],[[1320.0,1160.0],[1320.0,3460.0]],[[1320.0,4260.0],[1320.0,4680.0]],[[1320.0,3460.0],[1560.0,3460.0]],[[1560.0,4260.0],[1320.0,4260.0]],[[1560.0,3460.0],[1560.0,1160.0]],[[1560.0,4680.0],[1560.0,4260.0]],[[1760.0,4680.0],[1560.0,4680.0]],[[1560.0,4920.0],[1760.0,4920.0]],[[1760.0,4920.0],[1760.0,4680.0]],[[3020.0,4680.0],[3020.0,4920.0]],[[3910.0,4680.0],[3020.0,4680.0]],[[3020.0,4920.0],[3910.0,4920.0]],[[4660.0,920.0],[4150.0,920.0]],[[4150.0,1160.0],[4660.0,1160.0]],[[4660.0,1160.0],[4660.0,920.0]],[[6080.0,920.0],[6080.0,1160.0]],[[6830.0,920.0],[6080.0,920.0]],[[6080.0,1160.0],[6830.0,1160.0]],[[6080.0,920.0],[4660.0,920.0]],[[4660.0,1160.0],[6080.0,1160.0]],[[6770.0,0.0],[6770.0,920.0]],[[6890.0,0.0],[6770.0,0.0]],[[6770.0,920.0],[6890.0,920.0]],[[6890.0,920.0],[6890.0,120.0]],[[6890.0,120.0],[10360.0,120.0]],[[10480.0,0.0],[6890.0,0.0]],[[10480.0,120.0],[10480.0,0.0]],[[10360.0,120.0],[10360.0,920.0]],[[10360.0,920.0],[10480.0,920.0]],[[10480.0,920.0],[10480.0,120.0]],[[9190.0,920.0],[8580.0,920.0]],[[8791.0,1160.0],[9190.0,1160.0]],[[9190.0,1160.0],[9190.0,920.0]],[[9850.0,920.0],[9850.0,1160.0]],[[11070.0,920.0],[9850.0,920.0]],[[9850.0,1160.0],[11070.0,1160.0]],[[11070.0,1160.0],[11070.0,920.0]],[[12480.0,920.0],[12480.0,1160.0]],[[12480.0,1160.0],[13060.0,1160.0]],[[13200.0,920.0],[12480.0,920.0]],[[12480.0,920.0],[11070.0,920.0]],[[11070.0,1160.0],[12480.0,1160.0]],[[9850.0,920.0],[9190.0,920.0]],[[9190.0,1160.0],[9850.0,1160.0]],[[14960.0,920.0],[14720.0,920.0]],[[14960.0,3220.0],[14960.0,920.0]],[[11170.0,9660.0],[11170.0,9900.0]],[[11930.0,9660.0],[11400.0,9660.0]],[[11410.0,9900.0],[11930.0,9900.0]],[[11930.0,9900.0],[11930.0,9660.0]],[[14150.0,9660.0],[14150.0,9900.0]],[[14720.0,9660.0],[14150.0,9660.0]],[[14150.0,9900.0],[14960.0,9900.0]],[[14960.0,9900.0],[14960.0,9660.0]],[[14150.0,9660.0],[11930.0,9660.0]],[[11930.0,9900.0],[14150.0,9900.0]],[[11170.0,9900.0],[11170.0,11420.0]],[[11170.0,11660.0],[11410.0,11660.0]],[[11410.0,11660.0],[11410.0,9900.0]],[[8180.0,11420.0],[8180.0,11660.0]],[[8180.0,11660.0],[8390.0,11660.0]],[[8390.0,11660.0],[8390.0,11420.0]],[[10480.0,11420.0],[10480.0,11660.0]],[[11170.0,11420.0],[10480.0,11420.0]],[[10480.0,11660.0],[11170.0,11660.0]],[[10480.0,11420.0],[8390.0,11420.0]],[[8390.0,11660.0],[10480.0,11660.0]],[[3000.0,10280.0],[3000.0,11660.0]],[[3000.0,11660.0],[3240.0,11660.0]],[[3240.0,11660.0],[3240.0,10280.0]],[[3020.0,6739.017],[3020.0,6800.837]],[[3020.0,7601.821],[3020.0,10040.0]],[[3240.0,6619.017],[3020.0,6619.017]],[[3020.0,6800.837],[3240.0,6800.837]],[[3240.0,7601.821],[3020.0,7601.821]],[[3240.0,6800.837],[3240.0,6619.017]],[[3240.0,10040.0],[3240.0,7601.821]],[[1640.0,6619.017],[1640.0,6739.017]],[[1640.0,6739.017],[3020.0,6739.017]],[[3020.0,6619.017],[1760.0,6619.017]],[[1640.0,6139.017],[1640.0,6619.017]],[[1760.0,6019.017],[1640.0,6019.017]],[[1760.0,6619.017],[1760.0,6019.017]],[[1640.0,6019.017],[240.0,6019.017]],[[240.0,6139.017],[1640.0,6139.017]],[[0.0,4920.0],[0.0,6019.017]],[[240.0,6019.017],[240.0,4920.0]],[[6860.0,10300.0],[6860.0,10670.0]],[[6860.0,11420.0],[6860.0,11660.0]],[[6980.0,10300.0],[6860.0,10300.0]],[[6860.0,10670.0],[6980.0,10670.0]],[[6980.0,11420.0],[6860.0,11420.0]],[[6860.0,11660.0],[6980.0,11660.0]],[[6980.0,10670.0],[6980.0,10300.0]],[[6980.0,11660.0],[6980.0,11420.0]],[[6860.0,10670.0],[6860.0,11420.0]],[[6980.0,11420.0],[6980.0,10670.0]],[[3240.0,11420.0],[3240.0,11660.0]],[[6860.0,11420.0],[3240.0,11420.0]],[[3240.0,11660.0],[6860.0,11660.0]],[[6860.0,11660.0],[6860.0,11420.0]],[[7930.0,10300.0],[7930.0,10420.0]],[[8180.0,10300.0],[7930.0,10300.0]],[[7930.0,10420.0],[8180.0,10420.0]],[[8390.0,10420.0],[8390.0,10300.0]],[[6980.0,10300.0],[6980.0,10420.0]],[[7930.0,10300.0],[6980.0,10300.0]],[[6980.0,10420.0],[7930.0,10420.0]],[[8180.0,10420.0],[8180.0,10470.0]],[[8180.0,11370.0],[8180.0,11420.0]],[[8180.0,10470.0],[8390.0,10470.0]],[[8390.0,11370.0],[8180.0,11370.0]],[[8390.0,10470.0],[8390.0,10420.0]],[[8390.0,11420.0],[8390.0,11370.0]],[[6980.0,11420.0],[6980.0,11660.0]],[[8180.0,11420.0],[6980.0,11420.0]],[[6980.0,11660.0],[8180.0,11660.0]],[[8180.0,11660.0],[8180.0,11420.0]],[[8180.0,6619.017],[8180.0,6800.837]],[[8180.0,7601.821],[8180.0,10300.0]],[[8390.0,6619.017],[8180.0,6619.017]],[[8180.0,6800.837],[8390.0,6800.837]],[[8390.0,7601.821],[8180.0,7601.821]],[[8390.0,6800.837],[8390.0,6739.017]],[[8390.0,10300.0],[8390.0,7601.821]],[[8180.0,6800.837],[8180.0,7601.821]],[[8390.0,7601.821],[8390.0,6800.837]],[[9212.338,6619.017],[8390.0,6619.017]],[[8390.0,6739.017],[9332.338,6739.017]],[[9332.338,6739.017],[9332.338,6619.017]],[[9212.338,6269.017],[9212.338,6619.017]],[[9332.338,6619.017],[9332.338,6389.017]],[[10332.338,6269.017],[9332.338,6269.017]],[[9332.338,6389.017],[10452.338,6389.017]],[[9212.338,6019.017],[9212.338,6269.017]],[[9332.338,6019.017],[9212.338,6019.017]],[[9332.338,6269.017],[9332.338,6019.017]],[[10682.338,6389.017],[10682.338,7939.663]],[[10802.338,6269.017],[10682.338,6269.017]],[[10682.338,8060.663],[10802.338,8060.663]],[[10802.338,8060.663],[10802.338,6269.017]],[[10332.338,7939.663],[10332.338,8060.663]],[[10682.338,7939.663],[10332.338,7939.663]],[[10452.338,8060.663],[10682.338,8060.663]],[[10332.338,8060.663],[10332.338,8110.0]],[[10332.338,8910.0],[10332.338,9080.0]],[[10332.338,8110.0],[10452.338,8110.0]],[[10452.338,8910.0],[10332.338,8910.0]],[[10332.338,9080.0],[10452.338,9080.0]],[[10452.338,8110.0],[10452.338,8060.663]],[[10452.338,8960.0],[10452.338,8910.0]],[[10452.338,9080.0],[11170.0,9080.0]],[[11400.0,8960.0],[10452.338,8960.0]],[[11400.0,9080.0],[11400.0,8960.0]],[[11170.0,9080.0],[11170.0,9660.0]],[[11400.0,9660.0],[11400.0,9080.0]],[[10332.338,5530.0],[10332.338,6269.017]],[[10452.338,6269.017],[10452.338,5650.0]],[[10682.338,6269.017],[10452.338,6269.017]],[[10452.338,6389.017],[10682.338,6389.017]],[[11070.0,3160.0],[10392.338,3160.0]],[[10452.338,3280.0],[11070.0,3280.0]],[[14720.0,3280.0],[14720.0,5530.0]],[[14960.0,5650.0],[14960.0,3220.0]],[[14520.0,1160.0],[14520.0,1180.0]],[[14520.0,1180.0],[14520.0,1380.0]],[[14520.0,1380.0],[14520.0,2160.0]],[[14520.0,1180.0],[14719.0,1180.0]],[[14719.0,1380.0],[14520.0,1380.0]],[[14520.0,2160.0],[14719.0,2160.0]],[[14719.0,1180.0],[14719.0,1380.0]],[[13900.0,2060.0],[13900.0,2260.0]],[[14520.0,2060.0],[13900.0,2060.0]],[[13900.0,2260.0],[14520.0,2260.0]],[[14520.0,2160.0],[14520.0,2060.0]],[[14719.0,2160.0],[14719.0,3160.0]],[[14520.0,2260.0],[14520.0,3160.0]],[[14719.0,2160.0],[14520.0,2160.0]],[[14520.0,3160.0],[14719.0,3160.0]],[[13060.0,1160.0],[13060.0,3160.0]],[[13060.0,3280.0],[13200.0,3280.0]],[[13200.0,3160.0],[13200.0,1160.0]],[[13710.0,920.0],[13200.0,920.0]],[[13200.0,1160.0],[13710.0,1160.0]],[[13710.0,1160.0],[13710.0,920.0]],[[14363.075,920.0],[14363.075,1160.0]],[[14363.075,1160.0],[14520.0,1160.0]],[[14720.0,920.0],[14363.075,920.0]],[[14363.075,920.0],[13710.0,920.0]],[[13710.0,1160.0],[14363.075,1160.0]],[[13250.0,3160.0],[13200.0,3160.0]],[[13200.0,3280.0],[13250.0,3280.0]],[[13250.0,3280.0],[13250.0,3160.0]],[[13950.0,3160.0],[13950.0,3280.0]],[[14719.0,3160.0],[13950.0,3160.0]],[[13950.0,3280.0],[14720.0,3280.0]],[[11152.338,3160.0],[11070.0,3160.0]],[[11070.0,3280.0],[11152.338,3280.0]],[[11152.338,3280.0],[11152.338,3160.0]],[[11950.0,3160.0],[11950.0,3280.0]],[[13060.0,3160.0],[11950.0,3160.0]],[[11950.0,3280.0],[13060.0,3280.0]],[[8580.0,3160.0],[8580.0,3280.0]],[[9440.0,3160.0],[8790.0,3160.0]],[[8790.0,3280.0],[9440.0,3280.0]],[[9440.0,3280.0],[9440.0,3160.0]],[[10332.338,3160.0],[10332.338,3280.0]],[[10392.338,3160.0],[10332.338,3160.0]],[[8580.0,1160.0],[8580.0,3160.0]],[[8790.0,3160.0],[8790.0,2260.0]],[[7210.0,920.0],[6830.0,920.0]],[[6830.0,1160.0],[7210.0,1160.0]],[[7210.0,1160.0],[7210.0,920.0]],[[7960.0,920.0],[7960.0,1160.0]],[[8580.0,920.0],[7960.0,920.0]],[[7960.0,1160.0],[8580.0,1160.0]],[[7960.0,920.0],[7210.0,920.0]],[[7210.0,1160.0],[7960.0,1160.0]],[[8791.0,1860.0],[8791.0,1160.0]],[[8790.0,2260.0],[8990.0,2260.0]],[[8990.0,1860.0],[8791.0,1860.0]],[[8990.0,2260.0],[8990.0,1860.0]],[[8990.0,1160.0],[8791.0,1160.0]],[[8990.0,1860.0],[8990.0,1160.0]],[[8580.0,3280.0],[8580.0,4700.0]],[[8580.0,4840.0],[8790.0,4840.0]],[[8790.0,4720.0],[8790.0,3280.0]],[[9390.0,4720.0],[8790.0,4720.0]],[[8790.0,4840.0],[9390.0,4840.0]],[[9390.0,4840.0],[9390.0,4720.0]],[[8160.0,4700.0],[8160.0,4840.0]],[[8580.0,4700.0],[8160.0,4700.0]],[[8160.0,4840.0],[8580.0,4840.0]],[[11100.0,5530.0],[10452.338,5530.0]],[[10452.338,5650.0],[11100.0,5650.0]],[[11100.0,5650.0],[11100.0,5530.0]],[[14070.0,5530.0],[14070.0,5650.0]],[[14720.0,5530.0],[14070.0,5530.0]],[[14070.0,5650.0],[14720.0,5650.0]],[[10332.338,3280.0],[10332.338,5530.0]],[[10452.338,5530.0],[10452.338,3280.0]],[[14720.0,5650.0],[14720.0,9660.0]],[[14960.0,9660.0],[14960.0,5650.0]],[[9690.0,2171.3],[11012.4,2171.3]],[[11007.2,2154.6],[9690.0,2154.6]],[[9690.0,2210.4],[11011.6,2210.4]],[[11006.5,2193.7],[9690.0,2193.7]],[[9690.0,2253.6],[11011.1,2253.6]],[[11006.0,2236.9],[9690.0,2236.9]],[[11923.7,5939.0],[11917.1,5939.0],[11900.6,5924.8],[11897.3,5928.3],[11897.3,5960.3],[11900.6,5963.8],[11911.3,5955.9],[11917.1,5939.0]],[[11913.8,6946.9],[11917.2,6974.1],[11907.2,6993.0],[11907.2,7000.1],[11920.4,7000.1],[11930.3,6993.4],[11935.1,6981.9],[11933.1,6969.4],[11925.0,6960.3],[11917.1,6957.5]],[[12019.6,7117.3],[12019.6,7127.9],[12011.5,7142.9],[12009.7,7156.3],[12022.0,7158.6],[12029.5,7156.3],[12029.5,7135.0],[12019.6,7127.9]],[[12089.0,7227.3],[12069.2,7213.1],[12065.9,7216.6],[12065.9,7248.6],[12079.1,7248.6],[12089.0,7227.3]],[[12221.3,6187.4],[12227.9,6187.4],[12234.5,6180.3],[12241.1,6180.3],[12244.4,6176.8],[12247.7,6144.8],[12241.1,6137.7],[12241.1,6130.6]],[[12224.6,7468.6],[12251.0,7458.0],[12242.3,7444.6],[12239.8,7429.8],[12235.5,7424.6],[12215.9,7436.8],[12207.0,7434.2],[12199.1,7415.6],[12191.5,7415.4],[12181.6,7429.6],[12191.5,7450.9],[12188.2,7461.5]],[[12264.3,7805.8],[12261.0,7802.2],[12241.1,7804.0],[12217.3,7798.8],[12206.3,7799.5],[12201.2,7806.6],[12201.4,7812.9]],[[12300.6,8412.7],[12303.9,8398.5],[12296.1,8390.3],[12285.3,8388.7],[12275.7,8394.2],[12270.9,8405.6],[12282.0,8413.5],[12300.6,8412.7]],[[12307.2,6112.9],[12300.6,6112.9],[12287.4,6127.1],[12277.5,6109.3],[12268.5,6113.6],[12264.3,6127.1]],[[12307.2,6453.6],[12290.7,6457.1],[12284.1,6474.9],[12293.7,6476.1],[12303.9,6485.5],[12313.9,6485.5],[12318.6,6474.6],[12316.6,6462.7],[12307.2,6453.6],[12307.2,6446.5]],[[12386.6,7834.2],[12363.4,7851.9],[12363.4,7859.0],[12366.8,7862.6],[12396.5,7848.4],[12386.6,7834.2],[12386.6,7820.0]],[[12423.0,5935.4],[12423.0,5960.3],[12439.5,5956.7],[12440.1,5946.1],[12434.3,5937.6],[12423.0,5935.4]],[[12486.4,6177.1],[12479.2,6190.9],[12482.5,6194.5],[12499.0,6194.5],[12507.5,6187.5],[12510.4,6176.4],[12508.9,6169.7]],[[12518.8,6854.6],[12522.2,6851.1],[12522.2,6812.0],[12518.8,6794.3]],[[12532.1,7812.9],[12507.8,7790.3],[12494.8,7788.3],[12475.9,7795.1]],[[12532.1,6961.1],[12462.6,6964.6],[12459.3,6957.5],[12468.9,6952.9],[12489.1,6950.4],[12495.7,6939.8],[12507.0,6949.6],[12512.2,6961.1]],[[12545.3,7905.1],[12522.7,7916.6],[12512.2,7926.4],[12515.9,7937.0],[12524.9,7943.0],[12539.3,7939.2]],[[12539.3,7939.2],[12551.9,7937.1],[12555.2,7933.5],[12555.1,7919.7],[12545.3,7901.6]],[[12558.5,7071.1],[12547.1,7052.0],[12538.7,7046.3],[12525.5,7060.5],[12551.9,7081.8],[12558.5,7071.1]],[[12575.1,7305.4],[12568.4,7312.5],[12535.4,7312.5],[12532.1,7316.0],[12525.5,7316.0]],[[12581.7,6776.5],[12575.1,6797.8],[12590.3,6795.2],[12601.5,6787.2],[12581.7,6776.5]],[[12588.3,6865.3],[12561.8,6826.2],[12565.1,6801.4],[12571.7,6801.4],[12575.1,6797.8]],[[12608.1,6872.4],[12601.5,6872.4],[12588.3,6865.3],[12585.0,6868.8],[12571.7,6868.8],[12541.7,6851.8],[12522.2,6847.5]],[[12637.9,8508.5],[12628.0,8554.6]],[[12697.4,5960.3],[12700.7,5953.2],[12710.4,5947.1],[12715.1,5936.2],[12713.0,5924.4],[12704.9,5916.0],[12694.1,5914.1],[12684.2,5924.8],[12700.7,5953.2]],[[12720.5,6545.9],[12707.3,6570.7],[12690.8,6570.7],[12687.5,6574.2],[12687.5,6581.3]],[[12727.8,7875.3],[12720.5,7880.3],[12690.8,7876.8],[12684.2,7880.3],[12674.9,7879.6],[12668.5,7872.4],[12667.6,7866.1]],[[12684.2,7880.3],[12687.5,7894.5],[12713.9,7894.5],[12730.5,7915.8],[12743.7,7915.2],[12756.9,7905.1],[12750.3,7883.9],[12727.8,7875.3]],[[12766.8,7720.6],[12763.5,7717.0],[12740.4,7717.0],[12717.2,7699.3],[12694.3,7697.8],[12687.5,7692.2]],[[12809.8,6293.9],[12809.8,6283.2],[12799.9,6283.2],[12783.4,6293.9],[12773.4,6293.9],[12770.1,6290.3],[12770.1,6265.5],[12793.3,6265.5],[12799.4,6275.0],[12799.9,6283.2]],[[12832.9,6783.6],[12819.7,6790.7],[12809.7,6782.0],[12796.6,6780.1],[12798.1,6769.7],[12806.5,6762.3],[12806.5,6751.7]],[[12859.4,7213.1],[12852.5,7215.9],[12839.6,7230.8],[12832.9,7230.8],[12819.7,7216.6],[12823.0,7206.0]],[[12872.6,7898.0],[12852.8,7894.5],[12846.2,7898.0],[12846.2,7908.7],[12855.9,7917.7],[12872.6,7919.3],[12873.5,7902.4],[12872.6,7898.0],[12869.3,7890.9]],[[12925.5,7642.5],[12928.8,7631.9],[12928.8,7610.6],[12905.7,7578.6],[12902.4,7582.2],[12902.4,7621.2]],[[12932.1,7067.6],[12928.8,7064.0],[12902.4,7067.6],[12895.8,7074.7],[12885.9,7074.7]],[[12918.9,8132.3],[12925.5,8160.7],[12948.7,8160.7],[12955.3,8146.5],[12955.3,8135.8],[12948.7,8128.7],[12942.1,8128.7],[12935.4,8139.4],[12922.2,8139.4]],[[13004.9,6918.5],[12995.0,6925.6],[12991.6,6937.0],[12982.7,6944.3],[12968.5,6943.4],[12963.4,6931.6],[12965.2,6918.5],[12995.0,6925.6]],[[13004.9,6489.1],[12988.3,6499.7],[12981.7,6496.2],[12961.9,6496.2],[12955.3,6503.3],[12956.6,6513.2],[12952.0,6521.0]],[[13034.6,6155.5],[13037.9,6132.8],[13034.3,6120.8],[13021.4,6109.3]],[[13024.7,6773.0],[13024.7,6790.7],[13018.1,6797.8],[12998.3,6797.8],[12991.7,6804.9],[12991.7,6826.2]],[[13037.9,6751.7],[13018.1,6726.9],[13008.2,6726.9],[13007.6,6744.7],[13013.8,6761.2],[13024.7,6773.0]],[[13173.5,8316.8],[13170.2,8323.9],[13172.1,8343.5],[13166.9,8363.0],[13160.3,8363.0],[13157.0,8359.4],[13153.7,8323.9],[13150.4,8320.4]],[[13173.5,6773.0],[13166.9,6780.1],[13130.5,6790.7]],[[13180.1,7039.2],[13176.8,7046.3],[13180.1,7060.5],[13160.9,7063.0],[13153.7,7067.6],[13130.5,7064.0],[13130.5,7049.8],[13137.1,7042.7],[13176.8,7046.3]],[[13180.1,6137.7],[13176.8,6155.5],[13170.2,6159.0],[13159.9,6149.4],[13149.7,6144.7],[13143.7,6134.2],[13130.5,6127.1]],[[13183.4,7117.3],[13183.4,7156.3],[13173.5,7166.9],[13147.1,7166.9],[13140.4,7113.7],[13143.7,7110.2],[13143.7,7103.1]],[[13186.7,6134.2],[13180.1,6137.7],[13163.6,6130.6],[13143.7,6134.2]],[[13223.1,6091.6],[13233.0,6070.3],[13234.0,6061.1],[13228.5,6053.9],[13219.9,6053.2],[13213.4,6059.2],[13203.3,6070.3],[13203.3,6077.4],[13196.6,6084.5]],[[13252.9,6925.6],[13246.2,6932.7],[13246.2,6939.8],[13242.9,6943.4],[13222.8,6945.8],[13186.7,6961.1],[13180.1,6968.2],[13176.8,6996.6],[13173.5,7000.1],[13163.6,7000.1],[13153.7,7014.3],[13137.1,7014.3],[13137.1,6993.0],[13140.4,6989.5],[13153.7,6989.5],[13157.0,6985.9],[13153.7,6939.8],[13160.3,6932.7],[13171.2,6931.5],[13180.1,6922.1],[13200.0,6922.1],[13209.9,6932.7],[13223.1,6932.7],[13226.4,6929.2],[13246.2,6932.7]],[[13269.4,6009.9],[13246.2,6013.5],[13226.4,6002.9]],[[13328.9,6542.3],[13332.2,6538.8],[13332.2,6531.7],[13325.3,6525.8],[13316.0,6523.3],[13305.8,6513.9],[13305.8,6510.4]],[[13328.9,6102.2],[13325.6,6098.7],[13302.5,6098.7],[13289.4,6105.4],[13279.3,6105.8]],[[13348.7,6482.0],[13352.0,6485.5],[13358.7,6485.5],[13369.5,6476.4],[13380.2,6464.6],[13385.1,6442.9],[13369.2,6439.0],[13345.4,6446.5]],[[13388.4,7032.1],[13388.4,7042.7],[13385.1,7046.3],[13368.6,7046.3],[13362.0,7053.4],[13368.6,7056.9],[13368.6,7067.6]],[[13431.4,7578.6],[13428.1,7614.1],[13418.2,7614.1],[13411.6,7564.4]],[[13404.9,6883.0],[13428.1,6885.3],[13437.2,6880.5],[13431.4,6858.2]],[[13388.4,6687.8],[13395.0,6691.4],[13403.2,6705.4],[13416.2,6714.2],[13437.3,6715.5],[13443.6,6708.3],[13443.7,6698.4],[13437.5,6691.0],[13395.0,6691.4]],[[13474.4,6854.6],[13474.4,6840.4],[13465.0,6834.4],[13461.2,6826.2],[13461.2,6804.9]],[[13474.4,5974.5],[13447.9,5960.3],[13444.6,5963.8],[13438.0,6002.9],[13441.3,6013.5],[13457.8,6013.5],[13467.1,5998.9],[13474.4,5974.5]],[[13514.1,6478.4],[13510.7,6496.2],[13494.2,6506.8],[13494.2,6538.8],[13497.5,6542.3],[13493.9,6556.0],[13487.6,6563.6],[13491.8,6575.9],[13504.1,6584.9],[13511.9,6579.9],[13514.4,6570.6],[13506.5,6547.5],[13508.5,6531.1],[13520.7,6513.9]],[[13514.1,6304.5],[13474.4,6322.3],[13447.9,6322.3],[13444.6,6318.7]],[[13514.1,7099.5],[13514.1,7088.9],[13502.8,7078.6],[13497.0,7064.0],[13497.5,7049.8]],[[13524.0,6893.7],[13524.0,6883.0],[13513.2,6875.2],[13497.5,6847.5]],[[13517.4,7436.7],[13507.4,7465.1],[13510.8,7468.6],[13526.9,7454.4],[13533.9,7443.8],[13525.7,7437.1],[13517.4,7436.7],[13514.1,7433.1]],[[13530.6,5956.7],[13514.1,5953.2],[13507.4,5960.3],[13500.8,5978.0]],[[13547.1,6173.2],[13540.5,6194.5],[13533.9,6201.6],[13524.0,6201.6],[13510.7,6190.9],[13517.4,6169.7],[13514.1,6166.1]],[[13560.3,6173.2],[13547.1,6173.2],[13530.6,6166.1],[13527.3,6169.7],[13517.4,6169.7]],[[13580.2,7940.6],[13576.9,7940.6],[13567.0,7922.9],[13567.0,7908.7],[13570.3,7905.1],[13580.2,7905.1],[13582.5,7875.0],[13576.9,7841.3]],[[13580.2,6730.4],[13583.5,6716.2],[13580.2,6570.7],[13583.5,6567.1],[13583.5,6560.1],[13580.2,6556.5],[13580.2,6503.3],[13583.5,6496.2],[13580.2,6492.6],[13580.2,6411.0],[13583.5,6407.4],[13583.5,6233.5],[13580.2,6230.0],[13583.5,6148.4],[13580.2,6144.8],[13580.2,6120.0],[13583.5,6116.4],[13583.5,5946.1],[13576.9,5921.2],[13583.5,5899.9],[13580.2,5836.0],[13583.5,5832.5],[13583.5,5821.8],[13580.2,5818.3],[13583.5,5772.2],[13570.3,5750.9],[11847.7,5750.9],[11844.4,5754.4],[11844.4,6531.7],[11847.7,6535.2],[11844.4,6549.4],[11844.4,6602.6],[11847.7,6606.2],[11847.7,6613.3],[11844.4,6616.8],[11844.4,8128.7],[11847.7,8132.3],[11847.7,8139.4],[11844.4,8142.9],[11844.4,8554.6],[12661.0,8554.6],[12657.1,8535.6],[12646.9,8519.5],[12637.9,8512.0]],[[12661.0,8554.6],[13573.6,8554.6],[13583.5,8540.4],[13580.2,8465.9],[13583.5,8462.3],[13583.5,8302.6],[13573.6,8267.2],[13583.5,8249.4],[13583.5,8182.0],[13580.2,8178.4],[13580.2,8160.7],[13583.5,8157.1],[13580.2,8150.0],[13580.2,8036.5],[13583.5,8032.9],[13580.2,7993.9],[13583.4,7966.2],[13580.2,7940.6],[13583.9,7923.5],[13580.2,7905.1]],[[13576.9,7841.3],[13583.5,7820.0],[13580.2,7734.8],[13583.5,7731.2],[13580.2,7709.9],[13583.5,7699.3],[13580.2,7649.6],[13583.5,7646.1],[13581.5,7574.8],[13576.9,7557.3],[13583.5,7532.5],[13580.2,7472.2],[13583.5,7468.6],[13576.9,7376.3],[13583.5,7294.7],[13580.2,7291.2],[13580.2,7262.8],[13583.5,7259.2],[13576.9,7234.4],[13566.7,7230.7],[13560.3,7220.2]],[[13576.9,7234.4],[13583.5,7191.8],[13580.2,7110.2],[13583.5,7106.6],[13580.2,7032.1],[13583.5,7028.5],[13580.2,6954.0],[13583.5,6950.4],[13576.9,6918.5],[13583.5,6861.7],[13580.2,6730.4]],[[12436.2,6787.2],[12447.2,6794.6],[12460.1,6796.6],[12472.6,6792.7],[12482.5,6783.6]],[[12565.1,6801.4],[12542.0,6798.6],[12518.8,6801.4]],[[12928.8,7064.0],[12929.1,7051.0],[12922.2,7040.2],[12910.8,7035.7],[12899.1,7039.2]],[[12948.7,6783.6],[12959.5,6777.5],[12964.5,6765.5],[12961.6,6752.7],[12952.0,6744.6]],[[13256.2,7500.6],[13269.0,7503.0],[13278.6,7493.4],[13277.2,7479.4],[13266.1,7472.2]],[[13524.0,6883.0],[13533.2,6873.0],[13530.6,6859.1],[13518.3,6853.8],[13507.4,6861.7]],[[833.4,8881.4],[843.4,8868.8],[843.4,8654.0],[833.4,8638.2]],[[833.4,8562.4],[843.4,8549.8],[841.1,8183.1],[833.4,8170.8]],[[833.4,8155.0],[843.4,8142.4],[843.4,7943.4],[833.4,7927.6]],[[833.4,7883.4],[843.4,7870.8],[838.5,7681.3],[830.1,7665.5]],[[838.5,7599.1],[843.4,7400.2],[833.4,7384.4]],[[833.4,7311.8],[843.4,7299.2],[843.4,7078.1],[833.4,7062.3]],[[850.1,9434.1],[843.4,9427.8],[841.8,8969.8],[833.4,8954.0]],[[1007.0,9429.3],[876.8,9424.6],[866.8,9434.1]],[[1367.8,6958.1],[1361.1,6967.6],[850.1,6964.4],[843.4,6970.7],[842.1,6983.1],[833.4,6996.0]],[[1391.2,9437.2],[1381.2,9427.8],[1170.7,9430.9],[1167.4,9427.8],[1063.9,9427.8],[1053.8,9437.2]],[[1528.1,6954.9],[1521.4,6964.4],[1471.3,6967.6],[1434.6,6967.6],[1427.9,6958.1],[1468.3,6952.0],[1528.1,6954.9]],[[1708.5,6954.9],[1701.8,6964.4],[1588.2,6961.2],[1584.9,6964.4],[1548.2,6964.4],[1541.5,6954.9]],[[1771.9,9434.1],[1761.9,9424.6],[1628.9,9431.8],[1618.3,9437.2]],[[1942.3,6958.1],[1935.6,6967.6],[1822.0,6965.9],[1738.6,6962.9],[1731.9,6954.9]],[[1968.9,9429.3],[1835.4,9424.6],[1825.4,9434.1]],[[2349.8,9437.2],[2339.7,9427.8],[2129.3,9430.9],[2126.0,9427.8],[2022.4,9427.8],[2012.4,9437.2]],[[2439.9,6954.9],[2433.3,6964.4],[2152.7,6967.6],[2042.5,6967.6],[2035.8,6958.1]],[[2566.9,8748.8],[2566.9,9197.2],[2570.2,9200.4],[2565.2,9424.6],[2556.8,9437.2]],[[2576.9,8726.6],[2580.2,8723.5],[2580.2,8707.7],[2576.9,8704.5],[2576.9,8376.1],[2580.2,8372.9],[2580.2,8347.7],[2576.9,8344.5],[2570.1,8348.1],[2568.5,8354.0]],[[2576.9,7577.1],[2580.2,7573.9],[2580.2,7529.7],[2576.9,7526.6],[2576.9,7289.7],[2580.2,7286.5],[2580.2,7254.9],[2576.9,7251.8],[2566.9,7261.3]],[[2576.9,7217.1],[2573.5,7217.1],[2568.5,7204.4],[2565.2,6977.1],[2560.9,6965.5],[2556.8,6961.2],[2470.0,6964.4],[2463.3,6954.9]],[[2566.9,8319.2],[2566.9,7997.1],[2571.8,7896.1],[2574.4,7889.1],[2580.2,7886.6],[2580.2,7842.4],[2573.2,7837.5],[2571.8,7829.7],[2566.9,7624.5],[2576.9,7615.0]],[[2580.2,7886.6],[2583.6,7889.7],[2576.9,8331.9],[2566.9,8319.2]],[[2568.5,8354.0],[2563.5,8458.2],[2565.2,8616.2],[2568.5,8714.0],[2570.0,8722.1],[2576.9,8726.6],[2576.9,8739.3],[2566.9,8748.8]],[[2576.9,8739.3],[2580.2,8742.4],[2580.2,9434.1],[2573.5,9440.7],[2563.8,9441.5],[2556.8,9437.2],[2349.8,9437.2],[2256.2,9443.6],[1979.0,9437.2],[1968.9,9429.3]],[[1979.0,9437.2],[1975.7,9440.4],[1885.5,9440.4],[1825.4,9434.1],[1621.6,9440.4],[1618.3,9437.2],[1391.2,9437.2],[1284.3,9443.6],[1140.6,9441.9],[1053.8,9437.2],[1017.1,9440.4],[1012.5,9432.2],[1007.0,9429.3]],[[1017.1,9440.4],[916.9,9438.9],[866.8,9434.1],[830.1,9437.2],[830.1,8957.2],[833.4,8954.0],[833.4,8881.4],[830.1,8878.2],[830.1,8815.1],[833.4,8811.9],[830.1,8641.4],[833.4,8638.2],[833.4,8562.4],[826.7,8335.0],[833.4,8170.8],[833.4,8155.0],[830.1,8151.9],[830.1,8129.8],[833.4,8126.6],[833.4,7984.5],[830.1,7981.3],[833.4,7883.4],[826.7,7668.7],[830.1,7665.5],[830.1,7611.8],[838.5,7599.1]],[[830.1,7611.8],[826.7,7608.7],[833.4,7384.4],[833.4,7311.8],[830.1,7308.6],[830.1,7229.7],[833.4,7226.5],[830.1,7065.5],[833.4,7062.3],[833.4,6996.0],[830.1,6992.8],[830.1,6954.9],[833.4,6951.8],[1261.0,6953.4],[1427.9,6958.1]],[[1528.1,6954.9],[1581.6,6948.6],[1708.5,6954.9],[1731.9,6954.9],[1738.5,6951.8],[1838.7,6951.8],[1942.3,6958.1],[2035.8,6958.1],[2139.3,6953.4],[2429.9,6951.8],[2439.9,6954.9],[2463.3,6954.9],[2570.2,6948.6],[2580.2,6961.2],[2580.2,7213.9],[2576.9,7217.1],[2576.9,7251.8]],[[2566.9,7261.3],[2566.9,7564.4],[2576.9,7577.1],[2583.6,7839.2],[2580.2,7842.4]],[[10330.0,9622.0],[10390.6,9622.0]],[[10330.0,8110.0],[10330.0,9620.0]],[[10350.0,9620.0],[10350.0,8910.0]],[[8170.0,6619.0],[8170.0,8003.6]],[[4114.4,7285.1],[4088.9,7253.9],[4061.4,7199.5],[4050.1,7154.2],[4047.2,7103.3],[4054.3,7056.7],[4069.1,7014.9],[4081.2,6993.0],[4099.5,6966.2],[4138.4,6925.9],[4180.2,6899.7],[4231.1,6879.9],[4277.7,6872.8],[4326.5,6874.9],[4380.3,6889.1],[4417.7,6908.2],[4458.7,6940.7],[4624.9,7105.5],[4625.6,7120.3],[4621.4,7127.4],[4607.9,7133.7],[4599.5,7130.9],[4590.3,7133.0],[4581.8,7141.5],[4583.2,7159.9],[4579.7,7167.7],[4342.8,7406.0],[4334.3,7408.8],[4318.7,7407.4],[4306.0,7417.3],[4307.4,7434.3],[4303.9,7444.9],[4297.5,7449.8],[4288.3,7451.9],[4279.1,7449.8],[4114.4,7285.1]],[[4437.4,6970.1],[4404.9,6943.5],[4368.9,6924.6],[4330.6,6913.2],[4291.0,6909.3],[4251.5,6913.1],[4213.1,6924.5],[4177.1,6943.4],[4144.6,6969.9],[4118.1,7002.4],[4099.1,7038.4],[4087.7,7076.7],[4083.9,7116.3],[4087.6,7155.8],[4099.0,7194.2],[4117.9,7230.2],[4144.4,7262.7]],[[4463.6,6944.0],[4425.3,6912.7],[4382.9,6890.3],[4337.7,6876.9],[4291.1,6872.4],[4244.5,6876.8],[4199.2,6890.2],[4156.8,6912.5],[4118.5,6943.7],[4087.2,6982.0],[4064.8,7024.4],[4051.4,7069.6],[4046.9,7116.2],[4051.3,7162.8],[4064.7,7208.1],[4087.0,7250.5],[4118.3,7288.8]],[[4460.4,7024.5],[4431.4,7000.8],[4399.3,6983.9],[4365.1,6973.7],[4329.7,6970.3],[4294.4,6973.7],[4260.2,6983.8],[4228.0,7000.7],[4199.0,7024.4],[4175.3,7053.3],[4158.4,7085.5],[4148.2,7119.7],[4144.8,7155.0],[4148.1,7190.3],[4158.3,7224.6],[4175.2,7256.8],[4198.8,7285.8]],[[4346.6,7402.4],[4576.8,7172.5]],[[4276.0,7446.8],[4118.3,7288.8]],[[4302.2,7420.7],[4144.4,7262.7]],[[4315.3,7402.4],[4198.8,7285.8]],[[4276.0,7446.8],[4289.1,7452.3],[4302.2,7446.8],[4307.6,7433.8],[4302.2,7420.7]],[[4595.2,7128.1],[4437.4,6970.1]],[[4576.8,7141.1],[4460.4,7024.5]],[[4621.3,7102.0],[4463.6,6944.0]],[[4595.2,7128.1],[4608.2,7133.5],[4621.3,7128.1],[4626.7,7115.0],[4621.3,7102.0]],[[1123.9,9342.3],[1163.9,9346.3],[1221.9,9365.3],[1261.9,9389.3],[1299.8,9423.3],[1327.8,9461.3],[1346.8,9501.3],[1353.8,9525.3],[1359.8,9557.3],[1360.8,9613.3],[1349.8,9661.3],[1327.8,9711.3],[1299.8,9749.3],[1263.9,9782.3],[1215.9,9810.3],[1175.9,9823.3],[1123.9,9829.3],[889.9,9830.3],[878.9,9820.3],[876.9,9812.3],[881.9,9798.3],[889.9,9794.3],[894.9,9786.3],[894.9,9774.3],[880.9,9762.3],[877.9,9754.3],[876.9,9418.3],[880.9,9410.3],[892.9,9400.3],[894.9,9384.3],[881.9,9373.3],[876.9,9363.3],[877.9,9355.3],[882.9,9347.3],[890.9,9342.3],[1123.9,9342.3]],[[1118.2,9793.4],[1159.9,9789.2],[1198.8,9777.2],[1234.0,9758.1],[1264.6,9732.9],[1289.9,9702.2],[1309.0,9667.1],[1321.1,9628.2],[1325.3,9586.5],[1321.2,9544.8],[1309.1,9505.9],[1290.1,9470.7],[1264.8,9440.1],[1234.2,9414.8],[1199.0,9395.6],[1160.2,9383.6],[1118.4,9379.3]],[[1118.2,9830.4],[1167.3,9825.4],[1213.1,9811.3],[1254.6,9788.8],[1290.7,9759.0],[1320.6,9722.9],[1343.1,9681.5],[1357.3,9635.7],[1362.3,9586.5],[1357.4,9537.3],[1343.2,9491.5],[1320.7,9450.1],[1291.0,9413.9],[1254.9,9384.1],[1213.4,9361.6],[1167.6,9347.3],[1118.5,9342.3]],[[1063.4,9771.2],[1100.7,9767.5],[1135.4,9756.7],[1166.8,9739.7],[1194.1,9717.1],[1216.7,9689.8],[1233.8,9658.4],[1244.6,9623.7],[1248.4,9586.4],[1244.6,9549.2],[1233.9,9514.5],[1216.9,9483.1],[1194.3,9455.7],[1167.0,9433.1],[1135.6,9416.0],[1100.9,9405.2],[1063.6,9401.5]],[[876.6,9423.5],[876.4,9748.8]],[[895.2,9342.2],[1118.5,9342.3]],[[895.2,9379.1],[1118.4,9379.3]],[[898.8,9401.3],[1063.6,9401.5]],[[895.2,9342.2],[882.1,9347.6],[876.7,9360.6],[882.1,9373.7],[895.2,9379.1]],[[894.9,9793.2],[1118.2,9793.4]],[[898.6,9771.0],[1063.4,9771.2]],[[894.9,9830.2],[1118.2,9830.4]],[[894.9,9793.2],[881.8,9798.6],[876.4,9811.7],[881.8,9824.8],[894.9,9830.2]],[[10269.0,11213.5],[10230.2,11224.1],[10169.3,11227.1],[10123.3,11219.1],[10075.7,11200.9],[10035.9,11175.5],[10003.8,11145.0],[9988.7,11125.1],[9971.6,11097.3],[9950.6,11045.4],[9943.7,10996.7],[9946.3,10942.1],[9958.8,10896.6],[9980.6,10852.9],[10015.4,10809.6],[10048.1,10783.1],[10094.5,10758.9],[10312.6,10674.1],[10326.4,10679.5],[10331.1,10686.2],[10331.5,10701.1],[10325.5,10707.7],[10323.7,10716.9],[10328.0,10728.1],[10345.3,10734.3],[10351.0,10740.7],[10472.3,11054.0],[10471.5,11062.9],[10463.9,11076.6],[10467.7,11092.2],[10483.8,11097.8],[10492.1,11105.4],[10494.0,11113.2],[10492.2,11122.5],[10486.5,11130.0],[10269.0,11213.5]],[[10112.6,10790.3],[10075.2,10809.1],[10043.2,10834.3],[10017.2,10864.7],[9997.6,10899.3],[9985.0,10937.0],[9979.7,10976.6],[9982.4,11017.2],[9993.4,11057.7],[10012.2,11095.2],[10037.4,11127.1],[10067.8,11153.1],[10102.4,11172.7],[10140.0,11185.4],[10179.7,11190.6],[10220.3,11188.0],[10260.8,11177.0]],[[10099.4,10755.8],[10055.3,10778.0],[10017.6,10807.7],[9986.9,10843.5],[9963.9,10884.2],[9949.0,10928.6],[9942.8,10975.4],[9945.9,11023.2],[9958.8,11070.9],[9981.1,11115.1],[10010.7,11152.8],[10046.6,11183.4],[10087.3,11206.5],[10131.7,11221.4],[10178.5,11227.6],[10226.3,11224.5],[10274.0,11211.5]],[[10171.7,10791.4],[10138.3,10808.2],[10109.7,10830.7],[10086.5,10857.9],[10069.0,10888.7],[10057.8,10922.4],[10053.1,10957.8],[10055.4,10994.0],[10065.3,11030.2],[10082.1,11063.6],[10104.6,11092.2],[10131.7,11115.4],[10162.6,11132.9],[10196.2,11144.1],[10231.6,11148.8],[10267.9,11146.5],[10304.0,11136.6]],[[10470.7,11049.1],[10354.3,10745.3]],[[10482.5,11131.6],[10274.0,11211.5]],[[10469.3,11097.1],[10260.8,11177.0]],[[10457.9,11077.7],[10304.0,11136.6]],[[10482.5,11131.6],[10492.8,11121.9],[10493.2,11107.8],[10483.4,11097.5],[10469.3,11097.1]],[[10321.1,10710.4],[10112.6,10790.3]],[[10325.6,10732.5],[10171.7,10791.4]],[[10307.9,10675.9],[10099.4,10755.8]],[[10321.1,10710.4],[10331.4,10700.7],[10331.8,10686.6],[10322.1,10676.3],[10307.9,10675.9]],[[10276.5,10376.4],[10236.5,10372.4],[10178.5,10353.4],[10138.5,10329.4],[10100.5,10295.4],[10072.5,10257.4],[10053.5,10217.4],[10046.5,10193.4],[10040.5,10161.4],[10039.5,10105.4],[10050.5,10057.4],[10072.5,10007.4],[10100.5,9969.4],[10136.5,9936.4],[10184.5,9908.4],[10224.5,9895.4],[10276.5,9889.4],[10510.4,9888.4],[10521.4,9898.4],[10523.4,9906.4],[10518.4,9920.4],[10510.4,9924.4],[10505.4,9932.4],[10505.4,9944.4],[10519.4,9956.4],[10522.4,9964.4],[10523.4,10300.4],[10519.4,10308.4],[10507.4,10318.4],[10505.4,10334.4],[10518.4,10345.4],[10523.4,10355.4],[10522.4,10363.4],[10517.4,10371.4],[10509.4,10376.4],[10276.5,10376.4]],[[10282.1,9925.2],[10240.4,9929.4],[10201.5,9941.5],[10166.4,9960.5],[10135.7,9985.8],[10110.4,10016.4],[10091.3,10051.6],[10079.2,10090.4],[10075.0,10132.2],[10079.1,10173.9],[10091.2,10212.8],[10110.3,10247.9],[10135.5,10278.6],[10166.1,10303.9],[10201.3,10323.0],[10240.2,10335.1],[10281.9,10339.3]],[[10282.2,9888.3],[10233.0,9893.2],[10187.2,9907.4],[10145.7,9929.9],[10109.6,9959.6],[10079.8,9995.7],[10057.2,10037.2],[10043.0,10083.0],[10038.0,10132.1],[10042.9,10181.3],[10057.1,10227.1],[10079.6,10268.6],[10109.4,10304.7],[10145.5,10334.5],[10186.9,10357.1],[10232.7,10371.3],[10281.9,10376.3]],[[10336.9,9947.5],[10299.7,9951.2],[10264.9,9961.9],[10233.5,9979.0],[10206.2,10001.5],[10183.6,10028.9],[10166.5,10060.3],[10155.7,10095.0],[10151.9,10132.2],[10155.7,10169.5],[10166.4,10204.2],[10183.4,10235.6],[10206.0,10263.0],[10233.3,10285.5],[10264.7,10302.6],[10299.4,10313.4],[10336.7,10317.2]],[[10523.7,10295.2],[10523.9,9969.8]],[[10505.1,10376.5],[10281.9,10376.3]],[[10505.2,10339.5],[10281.9,10339.3]],[[10501.5,10317.3],[10336.7,10317.2]],[[10505.1,10376.5],[10518.2,10371.1],[10523.6,10358.0],[10518.2,10344.9],[10505.2,10339.5]],[[10505.4,9925.4],[10282.1,9925.2]],[[10501.7,9947.6],[10336.9,9947.5]],[[10505.4,9888.5],[10282.2,9888.3]],[[10505.4,9925.4],[10518.5,9920.0],[10523.9,9907.0],[10518.5,9893.9],[10505.4,9888.5]],[[3590.0,7701.8],[3582.2,7662.9],[3560.7,7631.1],[3529.0,7609.7],[3490.1,7601.8]],[[3490.1,7601.8],[3240.0,7601.8]],[[3504.0,10281.0],[3538.3,10269.6],[3565.5,10247.6],[3583.5,10217.5],[3590.0,10182.0]],[[3590.0,10182.0],[3590.0,7701.8]],[[3238.5,10300.0],[3238.5,11420.0]],[[3238.5,11420.0],[6860.5,11420.0]],[[6860.5,10670.0],[6860.5,10300.0]],[[6860.5,10300.0],[5113.8,10300.0]],[[4936.8,10300.0],[3238.5,10300.0]],[[14343.3,6101.1],[14369.8,6098.3],[14394.4,6090.2],[14416.8,6077.3],[14436.2,6060.3],[14452.2,6039.6],[14464.4,6016.0],[14472.0,5989.8],[14474.7,5961.7],[14472.0,5933.6],[14464.4,5907.4],[14452.2,5883.7],[14436.2,5863.1],[14416.8,5846.0],[14394.4,5833.2],[14369.8,5825.1],[14343.3,5822.2]],[[14343.3,5822.2],[14316.8,5825.1],[14292.2,5833.2],[14269.9,5846.0],[14250.4,5863.1],[14234.4,5883.7],[14222.3,5907.4],[14214.6,5933.6],[14211.9,5961.7],[14214.6,5989.8],[14222.3,6016.0],[14234.4,6039.6],[14250.4,6060.3],[14269.9,6077.3],[14292.2,6090.2],[14316.8,6098.3],[14343.3,6101.1]],[[14343.3,6111.1],[14371.7,6108.0],[14398.1,6099.3],[14422.0,6085.6],[14442.8,6067.3],[14460.0,6045.2],[14473.0,6019.8],[14481.2,5991.8],[14484.1,5961.7],[14481.2,5931.6],[14473.0,5903.5],[14460.0,5878.1],[14442.8,5856.0],[14422.0,5837.8],[14398.1,5824.0],[14371.7,5815.3],[14343.3,5812.3]],[[14343.3,5812.3],[14314.9,5815.3],[14288.5,5824.0],[14264.6,5837.8],[14243.8,5856.0],[14226.6,5878.1],[14213.6,5903.5],[14205.4,5931.6],[14202.5,5961.7],[14205.4,5991.8],[14213.6,6019.8],[14226.6,6045.2],[14243.8,6067.3],[14264.6,6085.6],[14288.5,6099.3],[14314.9,6108.0],[14343.3,6111.1]],[[14343.3,5733.3],[14343.3,6191.5]],[[14343.3,6003.2],[14358.5,5999.9],[14371.0,5991.0],[14379.4,5977.8],[14382.4,5961.7],[14379.4,5945.5],[14371.0,5932.3],[14358.5,5923.4],[14343.3,5920.1]],[[14343.3,5920.1],[14328.1,5923.4],[14315.6,5932.3],[14307.2,5945.5],[14304.2,5961.7],[14307.2,5977.8],[14315.6,5991.0],[14328.1,5999.9],[14343.3,6003.2]],[[14512.4,5961.7],[14166.8,5961.7]],[[14528.4,6191.5],[14528.4,5733.3]],[[14528.4,5733.3],[14143.6,5733.3]],[[14143.6,5733.3],[14143.6,6191.5]],[[14143.6,6191.5],[14528.4,6191.5]],[[14547.1,6211.4],[14547.1,5713.4]],[[14547.1,5713.4],[14124.8,5713.4]],[[14124.8,5713.4],[14124.8,6211.4]],[[14124.8,6211.4],[14547.1,6211.4]],[[14343.3,8612.9],[14369.8,8609.4],[14394.4,8599.4],[14416.8,8583.5],[14436.2,8562.4],[14452.2,8536.9],[14464.4,8507.6],[14472.0,8475.2],[14474.7,8440.4],[14472.0,8405.6],[14464.4,8373.2],[14452.2,8343.9],[14436.2,8318.4],[14416.8,8297.3],[14394.4,8281.4],[14369.8,8271.4],[14343.3,8267.9]],[[14343.3,8267.9],[14316.8,8271.4],[14292.2,8281.4],[14269.9,8297.3],[14250.4,8318.4],[14234.4,8343.9],[14222.3,8373.2],[14214.6,8405.6],[14211.9,8440.4],[14214.6,8475.2],[14222.3,8507.6],[14234.4,8536.9],[14250.4,8562.4],[14269.9,8583.5],[14292.2,8599.4],[14316.8,8609.4],[14343.3,8612.9]],[[14343.3,8625.2],[14371.7,8621.5],[14398.1,8610.7],[14422.0,8593.7],[14442.8,8571.1],[14460.0,8543.7],[14473.0,8512.4],[14481.2,8477.7],[14484.1,8440.4],[14481.2,8403.1],[14473.0,8368.5],[14460.0,8337.1],[14442.8,8309.7],[14422.0,8287.1],[14398.1,8270.1],[14371.7,8259.3],[14343.3,8255.6]],[[14343.3,8255.6],[14314.9,8259.3],[14288.5,8270.1],[14264.6,8287.1],[14243.8,8309.7],[14226.6,8337.1],[14213.6,8368.5],[14205.4,8403.1],[14202.5,8440.4],[14205.4,8477.7],[14213.6,8512.4],[14226.6,8543.7],[14243.8,8571.1],[14264.6,8593.7],[14288.5,8610.7],[14314.9,8621.5],[14343.3,8625.2]],[[14343.3,8157.8],[14343.3,8724.7]],[[14343.3,8491.8],[14358.5,8487.8],[14371.0,8476.7],[14379.4,8460.4],[14382.4,8440.4],[14379.4,8420.4],[14371.0,8404.1],[14358.5,8393.0],[14343.3,8389.0]],[[14343.3,8389.0],[14328.1,8393.0],[14315.6,8404.1],[14307.2,8420.4],[14304.2,8440.4],[14307.2,8460.4],[14315.6,8476.7],[14328.1,8487.8],[14343.3,8491.8]],[[14512.4,8440.4],[14166.8,8440.4]],[[14528.4,8724.7],[14528.4,8157.8]],[[14528.4,8157.8],[14143.6,8157.8]],[[14143.6,8157.8],[14143.6,8724.7]],[[14143.6,8724.7],[14528.4,8724.7]],[[14547.1,8749.3],[14547.1,8133.2]],[[14547.1,8133.2],[14124.8,8133.2]],[[14124.8,8133.2],[14124.8,8749.3]],[[14124.8,8749.3],[14547.1,8749.3]],[[2036.6,2271.5],[2040.0,2272.9],[2040.0,2331.0],[2036.6,2332.3]],[[2036.6,2478.9],[2040.0,2480.3],[2040.0,3030.7],[2036.6,3032.1]],[[2036.6,3181.4],[2040.0,3182.8],[2040.0,3222.9],[2036.6,3224.3]],[[2036.6,3098.4],[2033.2,3101.2],[2033.2,3148.2],[2036.6,3151.0]],[[1636.3,2212.0],[1980.7,2210.0],[1995.9,2210.7],[1997.6,2213.4]],[[1636.3,3296.2],[1978.9,3298.9],[2005.0,3296.2],[2019.0,3289.6],[2026.7,3284.3],[2032.5,3272.6]],[[1563.4,2730.6],[1560.0,2733.4],[1560.0,2776.2],[1563.4,2779.0]],[[1566.8,3141.3],[1566.8,3166.2],[1561.7,3170.3],[1562.8,3260.5],[1574.5,3283.9],[1587.4,3291.7],[1636.3,3296.2],[1638.0,3293.4],[2009.5,3292.0]],[[2032.5,3272.6],[2038.3,3149.6],[2034.9,3030.7],[2034.9,2480.3],[2038.3,2407.0],[2034.9,2331.0],[2036.6,2253.7],[2028.5,2225.7],[2014.5,2215.2],[1639.7,2214.8],[1636.3,2212.0],[1615.5,2212.1],[1578.7,2220.3],[1566.2,2237.1],[1562.7,2253.4],[1565.1,2961.5],[1561.7,3135.8],[1566.8,3141.3]],[[11093.2,6070.1],[11090.2,6058.1],[11093.2,6021.2]],[[11488.7,6068.1],[11489.2,6023.2],[11486.2,6021.2],[11477.7,5982.9],[11461.6,5947.1],[11438.6,5915.3],[11409.7,5888.7],[11389.2,5875.4]],[[11192.2,6218.9],[11233.3,6235.2],[11271.9,6242.6],[11311.1,6242.1],[11349.5,6233.7],[11388.2,6217.9],[11420.5,6194.9],[11447.5,6165.9],[11468.1,6132.1],[11481.6,6094.9],[11486.2,6070.1],[11486.2,6021.2]],[[11389.2,5875.4],[11373.3,5865.2],[11349.3,5856.1],[11303.2,5847.4],[11263.2,5848.6],[11224.2,5857.7],[11191.2,5872.4],[11158.9,5897.2],[11131.9,5925.9],[11111.2,5959.5],[11097.7,5996.6],[11093.2,6021.2]],[[11389.2,5875.4],[11347.3,5859.1],[11300.2,5850.4],[11237.7,5857.1],[11191.2,5874.4]],[[11093.2,6021.2],[11093.2,6070.1],[11101.7,6108.8],[11117.7,6145.0],[11140.7,6177.2],[11169.7,6204.2],[11195.2,6222.9],[11240.3,6240.5],[11278.7,6246.6],[11317.6,6244.8],[11355.3,6235.1],[11388.2,6217.9]],[[8397.3,8929.2],[8404.8,8927.3],[8400.6,8897.8],[8394.3,8892.5]],[[8412.3,8989.7],[8404.7,8986.2],[8398.0,8941.9],[8392.1,8839.3],[8391.4,8503.5],[8394.3,8485.2],[8391.4,8470.5],[8391.4,8129.2],[8398.0,8024.7],[8404.5,7984.1],[8409.3,7976.9],[8415.8,7976.3],[8416.8,7967.8]],[[8519.8,8485.2],[8409.3,8485.2]],[[8533.3,8943.8],[8530.3,8932.8],[8536.7,8859.8],[8538.2,8786.4],[8530.3,8668.6],[8533.3,8659.5],[8524.3,8654.0]],[[8614.0,7766.0],[8612.5,7775.1],[8597.5,7778.8],[8591.6,7766.0],[8561.2,7769.2],[8531.6,7778.4],[8503.7,7793.4],[8478.0,7813.7],[8448.5,7844.8],[8433.6,7872.6]],[[8603.5,8934.7],[8590.1,8929.2],[8581.1,8929.2],[8552.8,8935.4],[8533.3,8943.8],[8525.8,8951.2]],[[8614.0,8655.8],[8593.1,8666.8],[8581.3,8668.5],[8549.8,8666.0],[8533.3,8659.5]],[[8628.6,8936.3],[8635.6,8901.7],[8637.9,8672.3],[8631.9,8655.8],[8614.0,8655.8]],[[8696.1,8033.8],[8693.4,8005.7],[8684.4,7981.3],[8654.3,7938.4]],[[8782.8,8210.0],[8775.4,8179.5],[8765.7,8160.6],[8752.2,8145.6],[8735.9,8135.5],[8711.1,8131.1],[8687.1,8141.5],[8672.8,8154.7],[8661.9,8172.1],[8654.3,8198.9],[8653.6,8222.7],[8657.8,8245.8],[8663.6,8261.1],[8675.4,8277.5],[8690.4,8289.2],[8707.5,8295.4],[8725.3,8295.7],[8742.5,8290.0],[8757.7,8278.7],[8769.9,8262.8],[8778.1,8243.4],[8782.8,8210.0]],[[8868.0,9173.2],[8882.5,9150.3],[8890.3,9110.8],[8888.3,9077.9],[8884.6,9063.4],[8876.9,9052.1],[8857.3,9045.1],[8570.5,9021.6],[8546.9,9016.5],[8534.3,9006.4],[8522.8,8938.3]],[[8519.1,8925.5],[8516.9,8857.6],[8520.4,8674.3],[8524.3,8654.0],[8524.3,8496.2],[8519.8,8485.2],[8524.3,8428.3],[8522.8,8147.6],[8525.2,8019.0],[8527.5,7988.7],[8534.8,7956.8],[8552.4,7946.2],[8565.7,7942.2],[8572.1,7943.9],[8605.0,7931.1],[8627.4,7931.1],[8654.3,7938.4],[8655.8,7934.7],[8676.4,7931.7],[8860.6,7917.1],[8876.9,7912.7],[8885.3,7899.8],[8889.4,7884.1],[8890.1,7850.6],[8885.5,7825.8],[8872.4,7793.5]],[[8989.0,8488.8],[8997.6,8450.5],[8998.7,8419.1],[9003.2,8046.7],[9001.7,7879.7],[8998.8,7846.8],[8993.6,7826.3],[8984.3,7810.6],[8971.6,7799.1],[8956.6,7793.0],[8920.9,7786.5],[8885.8,7787.2],[8872.4,7793.5],[8827.7,7783.6],[8706.6,7766.0],[8618.5,7762.3],[8614.0,7766.0],[8602.0,7763.3],[8591.6,7766.0]],[[8433.6,7872.6],[8410.3,7956.6],[8407.8,7975.1],[8412.3,7988.0]],[[8409.3,8989.7],[8407.8,9002.6],[8437.4,9101.8],[8460.1,9132.8],[8484.5,9156.7],[8511.8,9175.5],[8541.0,9188.9],[8571.7,9196.4],[8618.5,9200.7],[8742.4,9192.5],[8868.0,9173.2],[8877.0,9180.0],[8916.7,9183.5],[8945.9,9179.8],[8979.9,9167.3],[8990.7,9157.7],[8999.1,9140.0],[9005.0,9110.2],[9008.4,9042.9],[9003.1,8578.7],[8998.4,8514.3],[8989.0,8488.8],[8542.3,8491.6]],[[8561.7,7954.9],[8541.7,7991.6],[8534.8,8033.3],[8541.0,8075.2],[8560.3,8112.3]],[[8560.3,8112.3],[8574.9,8124.9],[8591.0,8133.6],[8608.2,8138.2],[8625.9,8138.4]],[[8625.9,8138.4],[8654.5,8125.7],[8677.0,8102.3],[8691.5,8070.7],[8696.1,8033.8]],[[8940.1,7835.3],[8946.6,7874.8],[8961.3,7912.0],[8977.2,7937.5],[9004.2,7967.0],[9028.1,7985.1],[9063.9,8003.0],[9102.6,8013.0],[9142.5,8014.8],[9181.1,8008.2],[9218.0,7993.3],[9250.9,7971.2],[9272.2,7950.3],[9295.1,7917.7],[9310.7,7881.1],[9318.4,7842.1],[9318.7,7812.2],[9311.9,7773.0],[9301.4,7745.1],[9281.0,7711.1],[9254.1,7682.2],[9221.7,7659.5],[9185.3,7644.1],[9146.4,7636.6],[9116.8,7636.4],[9077.9,7643.3],[9050.1,7653.7],[9015.9,7674.3],[8986.7,7701.5],[8963.9,7734.1],[8951.4,7761.3],[8941.8,7800.0],[8940.1,7835.3]],[[9171.1,7871.6],[9185.3,7878.0],[9191.0,7875.6],[9190.4,7866.5],[9177.4,7861.4]],[[9161.7,7896.9],[9171.9,7900.9],[9177.0,7896.1],[9177.4,7889.0],[9169.6,7883.7],[9173.5,7873.2]],[[9152.2,7851.1],[9156.2,7840.8],[9154.6,7830.5],[9149.1,7830.5],[9141.2,7838.9],[9141.2,7847.9]],[[9139.6,7843.2],[9130.9,7842.4],[9124.6,7847.9],[9125.4,7854.4],[9133.3,7858.2],[9128.5,7869.3]],[[9129.3,7870.1],[9114.4,7866.1],[9109.6,7869.3],[9116.5,7880.3],[9126.2,7881.9]],[[9094.6,7701.7],[9095.4,7670.1],[9110.4,7670.1],[9111.2,7701.7]],[[9119.1,7703.3],[9102.1,7719.6],[9092.2,7736.6],[9088.3,7764.2],[9094.2,7783.6],[9105.8,7800.3],[9121.8,7812.6],[9141.2,7819.5],[9160.9,7818.9],[9179.4,7812.2],[9194.8,7799.9],[9207.1,7779.9],[9210.6,7768.1],[9210.6,7749.1],[9205.3,7731.0],[9181.4,7703.3]],[[9064.7,7924.6],[9067.0,7927.7],[9220.8,7927.0],[9220.8,7702.5],[9181.4,7703.3],[9160.1,7697.0],[9142.7,7697.0],[9119.1,7703.3],[9064.7,7704.1],[9064.7,7924.6]],[[9113.6,7763.4],[9119.2,7776.8],[9129.0,7786.9],[9141.7,7793.0],[9156.2,7794.2]],[[9156.2,7794.2],[9172.1,7786.5],[9182.6,7772.3],[9185.4,7754.9],[9179.8,7738.1]],[[9179.8,7738.1],[9170.8,7728.5],[9159.4,7723.0],[9146.7,7722.0],[9134.1,7725.7]],[[9134.1,7725.7],[9117.7,7741.1],[9113.6,7763.4]],[[8940.0,7835.3],[8946.7,7874.9],[8961.2,7911.9],[8983.0,7945.1],[9011.6,7973.3],[9045.4,7994.9],[9082.5,8008.9],[9121.7,8014.9],[9161.7,8012.6]],[[9161.7,8012.6],[9201.3,8001.2],[9237.1,7981.7],[9267.9,7955.1],[9292.6,7922.0],[9309.6,7884.4],[9318.1,7844.5],[9317.9,7803.7],[9308.9,7763.4]],[[9308.9,7763.4],[9290.7,7725.2],[9264.8,7692.3],[9232.4,7666.0],[9194.5,7647.2],[9153.4,7637.3],[9111.7,7636.8],[9070.8,7645.4],[9032.4,7663.2]],[[9032.4,7663.2],[8992.2,7695.4],[8962.6,7736.5],[8944.7,7783.9],[8940.0,7835.3]],[[8458.6,9917.0],[8454.5,9911.6],[8454.5,9269.8],[8462.6,9267.0],[8849.3,9267.0],[8854.3,9271.8],[8854.3,9913.6],[8847.2,9917.0],[8458.6,9917.0]],[[8466.5,9908.8],[8466.5,9600.2]],[[8842.3,9908.8],[8466.5,9908.8]],[[8842.3,9600.2],[8842.3,9908.8]],[[8466.5,9908.8],[8842.3,9600.2]],[[8842.3,9908.8],[8466.5,9600.2]],[[8454.4,9917.0],[8454.4,9592.0]],[[8854.4,9917.0],[8454.4,9917.0]],[[8854.4,9592.0],[8854.4,9917.0]],[[8466.5,9600.2],[8842.3,9600.2]],[[8454.4,9592.0],[8854.4,9592.0]],[[8466.5,9583.8],[8466.5,9275.2]],[[8454.4,9592.0],[8454.4,9267.0]],[[8842.3,9275.2],[8842.3,9583.8]],[[8854.4,9267.0],[8854.4,9592.0]],[[8842.3,9583.8],[8466.5,9583.8]],[[8854.4,9592.0],[8454.4,9592.0]],[[8466.5,9275.2],[8842.3,9275.2]],[[8454.4,9267.0],[8854.4,9267.0]],[[8466.5,9583.8],[8842.3,9275.2]],[[8842.3,9583.8],[8466.5,9275.2]],[[8854.4,9267.0],[8454.4,9267.0]],[[14462.8,2950.1],[14582.8,2950.1]],[[14582.8,2500.1],[14462.8,2500.1]],[[14314.9,2606.0],[14277.3,2582.5],[14236.2,2565.8]],[[14432.8,2920.1],[14432.8,2530.1]],[[14243.6,2908.3],[14288.7,2890.0],[14329.9,2864.2]],[[14236.2,2884.4],[14277.3,2867.7],[14314.9,2844.2]],[[14432.8,2920.1],[14435.1,2931.8],[14441.6,2941.3],[14451.1,2947.8],[14462.8,2950.1]],[[14462.8,2950.1],[14396.5,2945.1]],[[14362.8,2833.8],[14362.8,2616.5]],[[14337.8,2824.0],[14337.8,2626.2]],[[14329.9,2586.0],[14288.7,2560.3],[14243.6,2541.9]],[[14462.8,2500.1],[14451.1,2502.5],[14441.6,2508.9],[14435.1,2518.4],[14432.8,2530.1]],[[14462.8,2500.1],[14386.7,2505.9]],[[14582.8,2950.1],[14582.8,2500.1]],[[14029.3,2565.8],[13988.3,2582.5],[13950.6,2606.0]],[[13935.6,2586.0],[13902.2,2617.2],[13875.9,2654.7]],[[14029.3,2884.4],[14080.5,2896.2],[14132.8,2900.1]],[[14021.9,2908.3],[14076.7,2920.9],[14132.8,2925.1]],[[13950.6,2606.0],[13921.0,2633.6],[13897.8,2666.7]],[[13897.8,2666.7],[13886.6,2695.0],[13882.8,2725.1]],[[13882.8,2725.1],[13886.6,2755.3],[13897.8,2783.5]],[[13897.8,2783.5],[13921.0,2816.7],[13950.6,2844.2]],[[13950.6,2844.2],[13988.3,2867.7],[14029.3,2884.4]],[[13875.9,2654.7],[13862.4,2688.7],[13857.8,2725.1]],[[13857.8,2725.1],[13862.4,2761.5],[13875.9,2795.6]],[[13875.9,2795.6],[13902.2,2833.1],[13935.6,2864.2]],[[13935.6,2864.2],[13976.9,2890.0],[14021.9,2908.3]],[[14132.8,2550.1],[14080.5,2554.1],[14029.3,2565.8]],[[14132.8,2525.1],[14076.7,2529.4],[14021.9,2541.9]],[[14021.9,2541.9],[13976.9,2560.3],[13935.6,2586.0]],[[14132.8,2925.1],[14188.8,2920.9],[14243.6,2908.3]],[[14132.8,2900.1],[14185.1,2896.2],[14236.2,2884.4]],[[14396.5,2945.1],[14132.8,2925.1]],[[14236.2,2565.8],[14185.1,2554.1],[14132.8,2550.1]],[[14243.6,2541.9],[14188.8,2529.4],[14132.8,2525.1]],[[14386.7,2505.9],[14132.8,2525.1]],[[9047.2,1428.8],[8991.0,1428.8]],[[8927.2,1878.8],[9047.2,1878.8]],[[9195.1,1772.9],[9232.7,1796.4],[9273.8,1813.1]],[[9077.2,1458.8],[9077.2,1848.8]],[[9266.4,1470.6],[9221.3,1488.9],[9180.1,1514.7]],[[9273.8,1494.5],[9232.7,1511.2],[9195.1,1534.7]],[[9077.2,1458.8],[9074.9,1447.3],[9068.4,1437.6],[9058.7,1431.1],[9047.2,1428.8]],[[9047.2,1428.8],[9113.5,1433.8]],[[9147.2,1545.1],[9147.2,1762.4]],[[9172.2,1554.9],[9172.2,1752.7]],[[9180.1,1792.9],[9221.3,1818.6],[9266.4,1837.0]],[[9047.2,1878.8],[9058.9,1876.4],[9068.4,1870.0],[9074.9,1860.5],[9077.2,1848.8]],[[9047.2,1878.8],[9123.3,1873.0]],[[9480.7,1813.1],[9521.7,1796.4],[9559.4,1772.9]],[[9574.4,1792.9],[9607.8,1761.7],[9634.1,1724.2]],[[9480.7,1494.5],[9429.5,1482.7],[9377.2,1478.8]],[[9488.1,1470.6],[9433.3,1458.0],[9377.2,1453.8]],[[9559.4,1772.9],[9589.0,1745.3],[9612.2,1712.2]],[[9612.2,1712.2],[9623.4,1683.9],[9627.2,1653.8]],[[9627.2,1653.8],[9623.4,1623.6],[9612.2,1595.4]],[[9612.2,1595.4],[9589.0,1562.2],[9559.4,1534.7]],[[9559.4,1534.7],[9521.7,1511.2],[9480.7,1494.5]],[[9634.1,1724.2],[9647.6,1690.2],[9652.2,1653.8]],[[9652.2,1653.8],[9647.6,1617.4],[9634.1,1583.3]],[[9634.1,1583.3],[9607.8,1545.8],[9574.4,1514.7]],[[9574.4,1514.7],[9533.1,1488.9],[9488.1,1470.6]],[[9377.2,1828.8],[9429.5,1824.8],[9480.7,1813.1]],[[9377.2,1853.8],[9433.3,1849.5],[9488.1,1837.0]],[[9488.1,1837.0],[9533.1,1818.6],[9574.4,1792.9]],[[9377.2,1453.8],[9321.2,1458.0],[9266.4,1470.6]],[[9377.2,1478.8],[9324.9,1482.7],[9273.8,1494.5]],[[9113.5,1433.8],[9377.2,1453.8]],[[9273.8,1813.1],[9324.9,1824.8],[9377.2,1828.8]],[[9266.4,1837.0],[9321.2,1849.5],[9377.2,1853.8]],[[9123.3,1873.0],[9377.2,1853.8]],[[8131.4,7999.1],[8136.5,7963.4],[8134.0,7935.3]],[[7886.0,8170.1],[7889.7,8055.4],[7909.0,8004.2]],[[7886.0,9466.9],[7887.2,9528.1],[7896.2,9581.8]],[[7880.9,8188.0],[7878.3,8479.0],[7883.4,8588.8],[7883.4,8693.4],[7880.9,8696.0],[7896.2,8770.0]],[[7880.9,9423.5],[7883.4,9357.1],[7883.4,9334.1],[7879.9,9321.6],[7879.7,9048.1],[7883.4,9022.7],[7883.4,8930.8],[7880.9,8928.3],[7880.9,8913.0],[7896.2,8841.5]],[[7865.5,8009.3],[7866.3,8017.2],[7852.8,8054.2],[7848.7,8088.4],[7837.4,8364.1],[7843.9,8678.2],[7848.4,8748.0],[7864.4,8793.1],[7865.5,8808.3],[7862.4,8825.8],[7851.8,8847.5],[7846.4,8897.5],[7841.3,9035.5],[7837.4,9293.3],[7850.9,9543.9],[7866.3,9596.8],[7865.5,9604.7],[7888.5,9612.4],[7911.5,9609.8]],[[7763.2,8808.3],[7791.3,8804.6],[7850.2,8803.2],[7852.7,8808.3]],[[7548.5,8024.6],[7553.6,8017.0],[7602.2,8017.0],[7607.3,8024.6]],[[7315.8,9668.5],[7317.0,9622.7],[7320.9,9612.4]],[[7315.8,9714.5],[7315.8,9760.4]],[[7310.7,9607.3],[7320.9,9612.4],[7397.7,9598.3],[7461.5,9592.0],[7709.5,9592.0],[7730.0,9597.1],[7747.9,9597.1],[7750.5,9594.5],[7765.9,9598.4],[7865.5,9604.7]],[[7911.5,9609.8],[7942.2,9617.5],[7960.1,9614.9],[7993.4,9620.0],[8134.0,9617.5],[8136.5,9645.6]],[[8180.0,9515.4],[8180.0,8902.7]],[[8088.0,7997.9],[7967.8,7996.6]],[[7834.9,8010.5],[7683.9,8023.4]],[[7683.9,8023.4],[7607.3,8024.6]],[[7548.5,8024.6],[7420.7,8020.9]],[[7420.7,8020.9],[7361.6,8010.2]],[[8145.7,7973.4],[8149.3,7958.3],[8149.3,7858.7],[8145.7,7843.6],[8131.4,7817.9],[8070.0,7811.5],[7814.4,7807.7],[7366.9,7811.5],[7315.8,7817.9],[7310.7,7823.0],[7292.8,7876.6],[7292.8,7940.4],[7313.2,8004.2],[7293.8,8055.4],[7282.6,8134.4],[7282.6,8665.3],[7293.7,8744.3],[7315.8,8808.3]],[[7285.1,8923.2],[7280.0,8928.3],[7283.8,9091.6],[7283.7,9290.8],[7282.6,9326.5],[7280.0,9329.0],[7280.0,9354.6],[7282.6,9357.1],[7282.6,9459.2],[7280.0,9461.8],[7280.0,9492.4],[7285.1,9497.5]],[[7285.1,8923.2],[7291.5,8875.8]],[[7291.5,8875.8],[7305.8,8830.2]],[[7315.8,8808.3],[7512.7,8810.8]],[[7520.3,8805.7],[7763.2,8808.3]],[[7768.4,8813.4],[7845.1,8813.4]],[[7865.5,8808.3],[7914.1,8808.3]],[[7914.1,8808.3],[8170.0,8808.3]],[[7282.6,9459.2],[7287.7,9461.8],[7287.7,9495.0],[7285.1,9497.5],[7293.8,9553.5],[7310.7,9607.3],[7303.0,9643.0],[7295.3,9663.0],[7291.2,9711.6],[7296.1,9749.6],[7313.2,9793.6],[7346.2,9802.5],[7402.7,9805.0],[7875.7,9807.7],[8042.0,9805.0],[8095.6,9802.6],[8131.4,9796.2],[8149.3,9752.8],[8149.3,9648.1],[8141.6,9617.5]],[[13105.3,6184.4],[13104.3,6194.6],[13111.5,6202.7],[13142.4,6190.5],[13105.3,6184.4]],[[12662.3,7860.7],[12730.6,7911.5],[12749.0,7912.8],[12722.3,7829.8],[12705.6,7756.5],[12699.5,7759.6],[12699.5,7774.9],[12702.5,7777.9],[12700.8,7821.0],[12696.4,7848.4],[12662.3,7860.7]],[[13120.8,8130.4],[13111.6,8113.4],[13095.5,8107.6],[13075.1,8106.3],[13061.9,8108.9],[13057.4,8118.9],[13046.4,8121.2],[13043.3,8124.2],[13043.3,8136.5],[13052.9,8137.1],[13071.2,8130.4],[13117.7,8133.4],[13120.8,8130.4]],[[13188.9,8164.1],[13183.1,8145.7],[13170.3,8133.5],[13168.1,8143.1],[13171.2,8153.7],[13179.1,8161.4],[13188.9,8164.1]],[[14815.4,8050.7],[14831.5,8032.6],[14840.1,7992.5],[14840.1,6313.1],[14831.6,6272.2],[14807.9,6257.4],[14784.4,6254.9],[14778.2,6245.7],[14756.7,6244.3],[14728.6,6230.3],[14706.9,6230.3],[14683.8,6239.8],[14672.4,6237.3],[14663.6,6230.3],[14641.9,6230.3],[14623.3,6242.6],[14620.2,6239.5],[14545.8,6239.5],[14542.8,6242.6],[14530.4,6242.6],[14527.3,6239.5],[14502.5,6242.6],[14329.0,6238.0],[14318.6,6233.4],[14305.2,6238.6],[14298.0,6251.8],[13836.4,6251.8],[13825.4,6230.2],[13822.9,6191.0],[13817.2,6174.5],[13805.1,6160.5],[13777.3,6148.7],[13755.8,6142.9],[13712.5,6138.4],[13625.7,6144.5],[13613.3,6104.7],[13579.3,6104.7],[13535.6,6128.1],[13489.7,6134.9],[13433.8,6130.9],[13407.6,6122.9],[13377.9,6107.8],[13350.0,6116.9],[13334.5,6150.6],[13340.7,7459.2],[13337.6,7462.3],[13339.2,7581.8],[13334.5,8161.0],[13347.4,8191.4],[13358.8,8202.5],[13374.8,8210.0],[13418.3,8196.1],[13472.5,8189.8],[13507.0,8191.5],[13548.4,8203.5],[13588.6,8228.4],[13601.0,8228.4],[13616.4,8213.1],[13619.7,8197.6],[13628.8,8182.5],[13724.9,8207.0],[13737.3,8207.0],[13777.5,8188.6],[13799.2,8167.1],[13801.7,8117.8],[13809.3,8085.0],[13827.1,8053.7],[14257.7,8059.9],[14267.0,8056.8],[14285.6,8072.1],[14319.7,8066.0],[14325.9,8069.1],[14333.0,8079.9],[14344.3,8083.8],[14384.6,8076.9],[14400.2,8069.1],[14635.7,8069.1],[14676.0,8090.5],[14682.2,8090.5],[14697.6,8078.3],[14706.9,8066.0],[14728.6,8069.1],[14744.1,8056.8],[14782.0,8059.8],[14815.4,8050.7]],[[12724.2,8096.7],[12711.8,8093.6],[12710.5,8100.3],[12712.8,8115.4],[12721.1,8127.3],[12724.2,8124.2],[12724.2,8096.7]],[[12631.3,6218.1],[12624.1,6223.2],[12606.5,6257.9],[12597.2,6257.9],[12619.7,6281.6],[12634.2,6289.5],[12653.0,6294.7],[12643.9,6228.1],[12631.3,6218.1]],[[14775.1,6466.3],[14790.6,6469.4],[14803.0,6416.2],[14810.5,6319.9],[14815.4,6303.9],[14815.4,6273.2],[14812.3,6270.2],[14798.9,6269.4],[14788.0,6261.6],[14778.2,6245.6]],[[14767.5,7707.6],[14770.3,7747.2],[14775.1,7753.4],[14781.8,7733.3],[14779.5,7707.3]],[[14768.9,7661.5],[14775.1,7658.4],[14778.2,7511.3],[14772.0,7422.5],[14775.1,7416.3],[14772.0,7373.4],[14775.1,7370.4],[14773.6,7287.6],[14781.3,6739.0],[14778.2,6736.0],[14781.3,6693.1],[14776.7,6601.2],[14772.0,6573.6],[14780.5,6560.4],[14790.6,6490.8],[14793.7,6487.8],[14809.2,6487.8],[14812.3,6490.8],[14812.3,7922.0],[14806.6,7929.3],[14793.7,7928.1]],[[14762.7,6398.9],[14775.1,6466.3],[14772.0,6472.4],[14772.0,6533.7],[14781.3,6542.9]],[[14815.4,8050.7],[14831.5,8032.6],[14840.2,7992.5],[14840.2,6313.1],[14832.5,6273.5],[14818.5,6264.0]],[[14325.9,7860.7],[14332.1,7851.5],[14363.1,7854.6],[14366.2,7860.7]],[[14620.2,6239.5],[14545.8,6239.5]],[[14502.5,6242.6],[14329.0,6238.0]],[[14299.6,6254.9],[14304.2,6337.6]],[[14308.5,6401.7],[14316.6,6447.9]],[[14307.4,6468.0],[14338.3,6472.4],[14347.6,6463.2],[14347.6,6460.2],[14330.7,6457.6],[14316.6,6447.9]],[[14279.4,7355.0],[14322.8,7364.2],[14312.8,7380.6],[14310.1,7399.5],[14319.7,7425.5],[14291.8,7428.6]],[[14322.8,7364.2],[14335.2,7361.2],[14350.7,7364.2],[14353.8,7361.2],[14425.0,7376.5],[14441.0,7354.2],[14450.0,7328.5],[14460.5,7251.0],[14465.3,7116.0],[14457.7,7008.9],[14442.7,6935.5],[14434.3,6919.9],[14406.4,6919.9],[14369.1,6930.8],[14344.5,6932.1]],[[14332.1,6926.0],[14329.0,6929.1],[14282.5,6929.1]],[[14400.2,8069.1],[14635.7,8069.1]],[[14744.1,8056.8],[14747.2,8044.6],[14770.9,8028.6],[14783.4,8013.0],[14789.0,7993.9],[14793.7,7928.1],[14776.5,7796.2],[14775.1,7753.4]],[[14779.5,7707.3],[14778.2,7686.0],[14772.0,7682.9],[14766.8,7697.6],[14767.5,7707.6]],[[14772.0,7682.9],[14768.9,7661.5],[14765.8,7658.4],[14765.8,7428.6],[14772.0,7422.5]],[[14239.1,7830.0],[14273.3,7853.1],[14316.6,7854.6],[14319.7,7860.7]],[[14258.5,6460.7],[14267.0,6451.0],[14256.6,6437.6],[14241.2,6430.2],[14224.2,6430.1],[14211.3,6435.7]],[[14214.4,7863.8],[14217.5,7860.7],[14232.9,7863.8],[14239.1,7854.6],[14239.1,7842.3],[14236.0,7839.2],[14239.1,7830.0]],[[14294.9,6858.6],[14344.5,6855.5],[14347.6,6858.6],[14333.5,6869.3],[14325.9,6883.1],[14325.4,6905.6],[14332.1,6926.0]],[[14347.6,6858.6],[14359.7,6859.7],[14415.7,6883.1],[14425.0,6883.1],[14440.5,6867.8],[14457.6,6763.5],[14460.6,6628.7],[14457.6,6543.0],[14448.5,6478.8],[14440.5,6447.9],[14434.3,6441.8],[14400.2,6441.8],[14371.2,6455.0],[14347.6,6460.2]],[[14211.3,6435.7],[14196.3,6484.6],[14189.6,6536.8],[14189.6,6711.5],[14195.8,6726.8]],[[14192.7,7661.5],[14189.6,7673.8],[14189.6,7781.0],[14200.0,7835.0],[14220.6,7872.9],[14245.3,7872.9],[14248.4,7869.9],[14270.1,7869.9],[14276.3,7872.9],[14266.8,7946.3],[14265.0,8020.3],[14267.0,8056.8],[14285.6,8072.1]],[[14276.3,7872.9],[14282.5,7863.8],[14319.7,7860.7],[14345.8,7864.6],[14366.2,7860.7],[14388.2,7862.8],[14418.8,7872.9],[14424.7,7869.3],[14437.5,7858.7],[14444.1,7843.6],[14459.1,7728.9],[14459.1,7554.2],[14451.6,7477.8],[14440.5,7425.5],[14437.4,7422.5],[14412.8,7418.7],[14388.2,7422.7],[14369.3,7431.6],[14319.7,7425.5]],[[14047.1,6743.6],[14084.2,6729.9],[14069.4,6717.1],[14050.8,6711.1],[14025.4,6714.5]],[[14084.2,6729.9],[14124.4,6731.3],[14130.7,6736.0],[14195.8,6726.8],[14245.3,6723.7],[14259.7,6742.4],[14279.4,6827.9],[14275.4,6836.8],[14277.6,6847.9],[14279.4,6852.4],[14294.9,6858.6]],[[14282.5,6929.1],[14279.4,6935.2],[14282.5,6968.9],[14278.5,6976.4],[14274.9,7036.2],[14257.7,7149.7],[14248.1,7161.7],[14233.8,7167.7],[14218.4,7166.1],[14192.7,7158.9],[14183.4,7152.8],[14124.5,7152.8],[14121.4,7155.8],[14112.1,7155.8],[14109.0,7152.8],[14078.0,7155.8],[14053.3,7140.5]],[[14016.1,7624.7],[14022.0,7625.6],[14035.0,7636.4],[14062.9,7651.4],[14087.3,7658.4]],[[14056.4,7214.1],[14028.5,7214.1],[14025.4,7217.1],[14015.0,7253.6],[14003.7,7348.9],[14003.7,7569.6],[14016.1,7624.7],[14017.5,7645.7],[14026.4,7664.8],[14037.8,7676.8],[14050.2,7676.8],[14105.9,7652.3],[14192.7,7661.5],[14214.0,7665.2],[14226.8,7670.7],[14242.2,7667.6],[14254.6,7655.4],[14265.1,7615.8],[14274.7,7505.3],[14279.4,7489.9],[14279.4,7477.6],[14276.3,7474.6],[14279.4,7440.8],[14276.3,7434.7],[14276.3,7361.2],[14279.4,7355.0],[14274.6,7339.6],[14268.4,7273.9],[14257.4,7240.2],[14248.4,7223.3],[14221.1,7224.0],[14192.7,7229.4],[14177.2,7238.6],[14118.5,7231.2],[14074.9,7229.4],[14067.2,7218.7],[14056.4,7214.1]],[[14025.4,6714.5],[14022.3,6732.9],[14047.1,6743.6]],[[14005.2,6849.4],[14000.6,6956.6],[14008.6,7100.9],[14017.6,7145.4],[14037.8,7177.3],[14057.6,7172.3],[14078.0,7155.8]],[[13836.4,6251.8],[13822.6,6444.7],[13820.9,6524.5],[13824.0,6527.6],[13811.6,6965.8],[13817.8,7146.6],[13811.6,7358.1],[13814.7,7361.2],[13811.6,7612.5],[13814.7,7615.5],[13811.6,7661.5],[13814.7,7664.6],[13811.6,7704.4],[13814.7,7707.5],[13814.7,7790.2],[13811.6,7793.3],[13811.6,7817.8],[13817.8,7857.6],[13817.8,7912.8],[13814.7,7915.9],[13823.0,8003.4],[13820.9,8038.4],[13827.1,8053.8]],[[13628.8,8182.5],[13724.9,8207.0],[13737.3,8207.0],[13777.5,8188.6],[13799.2,8167.1],[13801.7,8117.8],[13809.3,8085.0],[13827.1,8053.8],[14257.7,8059.9],[14267.0,8056.8]],[[13625.7,6144.5],[13712.5,6138.4],[13755.8,6142.9],[13805.1,6160.5],[13817.5,6175.1],[13823.1,6193.3],[13825.4,6230.2],[13836.4,6251.8],[14298.0,6251.8]],[[13334.5,8161.0],[13342.0,8182.3],[13353.5,8198.2],[13374.8,8210.1],[13418.3,8196.1],[13491.1,8189.8],[13526.4,8195.7],[13559.6,8208.9],[13588.6,8228.4],[13601.0,8228.4],[13616.4,8213.1],[13621.2,8194.1],[13628.8,8182.5],[13625.7,7906.7],[13631.9,7471.5],[13628.8,7468.4],[13628.8,7437.8],[13631.9,7434.7],[13625.7,6144.5],[13613.3,6104.7],[13579.3,6104.7],[13535.6,6128.1],[13484.1,6135.1],[13433.8,6130.9],[13399.0,6119.2],[13377.9,6107.7],[13350.0,6116.9],[13334.5,6150.6],[13340.7,7459.2],[13337.6,7462.3],[13339.2,7581.8],[13334.5,8161.0]],[[13297.4,6138.4],[13219.9,6138.4],[13201.3,6144.5],[13183.7,6166.7],[13172.7,6192.7],[13169.2,6217.8],[13165.8,6270.1],[13164.1,6401.9],[13167.2,6405.0],[13162.5,6659.4],[13156.5,6751.2],[13147.1,7063.8],[13151.7,7263.1],[13148.6,7266.2],[13148.6,7649.2],[13151.7,7652.3],[13151.7,7692.1],[13148.6,7695.2],[13151.7,7701.3],[13148.6,7949.6],[13151.7,7952.6],[13151.7,7968.0],[13148.6,7971.0],[13148.6,8029.2],[13151.7,8032.3],[13151.7,8053.8],[13148.6,8056.8],[13148.6,8084.4],[13157.9,8127.3]],[[13043.3,8136.5],[13043.3,8124.2],[13055.9,8120.0],[13061.9,8108.9],[13084.2,8106.1],[13114.6,8115.1],[13120.8,8130.4],[13138.0,8133.5],[13157.9,8127.3]],[[12956.6,8096.7],[13046.4,8121.2]],[[12928.7,8164.1],[12953.2,8145.1],[12962.8,8142.6],[12965.9,8145.7],[13009.4,8144.0],[13033.9,8141.3],[13043.3,8136.5],[13052.9,8137.1],[13071.2,8130.4],[13117.7,8133.4],[13120.8,8130.4]],[[13157.9,8127.3],[13170.3,8133.4],[13168.3,8145.9],[13173.9,8157.3],[13185.0,8163.6],[13245.6,8168.9],[13302.4,8166.1],[13334.5,8161.0]],[[12962.8,6150.6],[12969.0,6153.7],[12978.3,6153.7],[12981.4,6150.6],[13009.2,6150.6],[13033.9,6166.0],[13046.4,6178.2],[13142.5,6190.5],[13173.4,6190.5]],[[12811.0,6141.5],[12834.5,6104.9],[12855.3,6085.7],[12910.1,6061.8]],[[12811.0,8191.7],[12872.9,8210.1],[12931.8,8200.9]],[[12758.3,7453.1],[12755.2,7468.4],[12761.6,7597.5],[12755.2,7621.7],[12761.4,7682.9]],[[12752.1,6683.9],[12755.2,6858.6],[12752.1,6861.6],[12752.1,6883.1],[12758.3,6892.3],[12758.3,6922.9],[12755.2,6926.0],[12758.3,6990.3],[12752.1,6999.5],[12761.4,7410.2],[12754.7,7429.2],[12755.2,7447.0]],[[12730.4,8087.5],[12724.2,8096.7],[12724.2,8124.2],[12721.1,8127.3],[12732.9,8161.1],[12751.7,8191.5],[12776.6,8217.3],[12848.1,8262.2]],[[12714.9,6405.0],[12693.2,6444.8],[12687.0,6475.5],[12693.2,6576.6],[12693.2,7021.0],[12690.1,7027.1],[12693.2,7030.2],[12693.2,7073.1],[12690.1,7079.2],[12693.2,7082.3],[12693.2,7302.9],[12690.1,7306.0],[12694.8,7716.6],[12704.3,7735.2],[12705.6,7756.5],[12734.4,7869.6],[12749.0,7912.8],[12764.5,7940.4]],[[12662.3,7860.7],[12730.6,7911.5],[12749.0,7912.8]],[[12659.2,6184.4],[12665.4,6184.4],[12674.7,6196.6],[12702.5,6190.5]],[[12637.5,7974.1],[12653.0,7928.1]],[[12643.9,6228.1],[12653.0,6294.7],[12671.6,6303.9]],[[12696.3,8032.3],[12699.4,8035.4],[12705.8,8082.1],[12711.8,8093.6],[12710.9,8109.3],[12721.1,8127.3]],[[12597.2,6257.9],[12606.5,6257.9],[12627.1,6219.9],[12631.3,6218.1],[12631.1,6206.5],[12638.0,6197.1],[12649.2,6186.9],[12659.2,6184.4],[12674.7,6166.0],[12733.5,6156.8]],[[12578.6,6215.0],[12597.2,6257.9],[12613.2,6276.6],[12634.2,6289.5],[12653.0,6294.7]],[[12705.6,7756.5],[12699.4,7759.6],[12699.4,7774.9],[12702.5,7777.9],[12700.8,7821.0],[12696.3,7848.4],[12662.3,7860.7],[12640.8,7864.9],[12581.7,7906.7],[12566.9,7929.1],[12559.1,7954.8],[12552.3,8115.0],[12550.7,8256.0],[12558.1,8320.4],[12566.2,8344.9],[12637.5,8344.9],[12801.1,8329.5],[12872.9,8311.2],[12897.7,8286.7],[12926.2,8225.7],[12932.5,8200.0],[12928.7,8164.1],[12872.9,8096.7]],[[12962.8,6150.6],[12957.5,6076.8],[12948.3,6057.2],[12932.7,6042.1],[12912.8,6033.2],[12668.2,5955.7],[12575.5,5933.1],[12569.3,5939.2],[12560.6,5964.0],[12516.7,6101.6],[12548.7,6223.9],[12588.5,6312.8],[12625.7,6380.2]],[[14192.7,7158.9],[14189.0,7194.1],[14192.7,7229.4]],[[14279.4,6852.4],[14275.3,6891.0],[14282.5,6929.1]],[[14022.3,6732.9],[14007.7,6790.3],[14005.2,6849.4]],[[12978.3,6193.6],[13013.9,6192.8],[13046.4,6178.2]],[[12962.8,6150.6],[12917.8,6177.1],[12882.2,6215.0]],[[12761.4,7707.5],[12758.3,7765.8],[12764.5,7823.9]],[[12649.9,6405.0],[12664.4,6358.7]],[[12600.3,7943.4],[12614.2,7975.0],[12635.7,8001.2],[12663.6,8020.7],[12696.3,8032.3]],[[12649.9,6414.2],[12668.2,6434.2],[12693.2,6444.8]],[[890.0,9074.4],[884.6,9068.1],[290.0,9069.4],[290.0,10040.0],[888.2,10040.0],[890.0,9074.4]],[[890.0,9074.4],[884.6,9068.1],[290.0,9069.4],[290.0,10040.0],[888.2,10040.0],[890.0,9074.4]],[[10792.1,7986.6],[10787.8,7984.3],[10787.8,7938.1],[10792.1,7935.7]],[[10866.3,7914.9],[10792.1,7917.2],[10792.1,7935.7]],[[10866.3,7005.7],[10874.7,6946.5],[10871.6,6934.0],[10869.5,6651.8],[10866.3,6540.7],[10864.2,6538.4]],[[10879.0,6397.3],[10879.0,6401.9],[10868.4,6411.2],[10862.1,6443.6],[10864.2,6538.4],[10862.1,6540.7],[10862.1,7003.4],[10866.3,7005.7],[10864.2,7142.2],[10868.0,7154.7],[10862.1,7195.4],[10864.2,7260.2],[10859.9,7262.5],[10859.9,7373.6],[10862.1,7375.9],[10864.2,7776.1],[10868.4,7778.4]],[[10921.5,7151.5],[10868.4,7153.8]],[[10972.4,6401.9],[10959.6,6399.6],[10940.5,6404.2],[10936.3,6397.3],[10909.4,6393.2],[10879.0,6397.3]],[[10976.6,7903.4],[10976.6,7905.7],[10957.5,7910.3],[10936.3,7910.3],[10934.2,7908.0],[10911.9,7910.0],[10883.1,7901.5],[10868.4,7887.2],[10871.6,7572.5],[10875.4,7551.1],[10871.6,7526.2],[10866.3,7375.9],[10867.3,7299.6],[10870.3,7282.4],[10864.2,7260.2]],[[11006.3,6288.6],[10815.4,6288.6]],[[11033.9,6617.1],[11021.1,6619.4],[10957.5,6587.0],[10957.5,6577.8],[11033.0,6424.9],[11033.9,6415.8]],[[11046.6,7917.2],[11010.6,7916.1],[11005.7,7910.2],[11006.3,7903.4],[10987.2,7901.3],[10976.6,7903.4],[10960.9,7898.8],[10944.8,7901.5],[10934.2,7908.0]],[[11076.3,6786.0],[11075.3,6855.3],[11072.0,6864.6],[11076.3,6908.6],[11071.1,7047.3],[11064.8,7112.0],[11056.1,7158.4],[11062.7,7188.7],[11071.1,7267.2],[11075.2,7396.7],[11073.1,7470.7],[11068.9,7487.7],[11074.9,7516.8],[11075.2,7776.2],[11069.5,7859.7],[11061.4,7894.1]],[[11086.9,6792.9],[11062.2,6771.1],[11026.6,6750.1],[11002.1,6742.0],[11002.1,6730.4],[11048.7,6654.1],[11037.9,6633.6],[11034.3,6619.2]],[[11048.7,6654.1],[11092.8,6582.0],[11095.4,6573.1]],[[11265.0,6441.3],[11258.7,6422.8],[11185.8,6352.2],[11139.6,6284.2],[11133.9,6286.5],[11038.1,6415.8],[10972.4,6401.9],[10968.1,6392.7],[10948.3,6393.3],[10936.3,6397.3]],[[10879.0,6397.3],[10855.9,6391.5],[10832.4,6397.3],[10790.0,6392.7],[10786.8,6406.6]],[[11277.8,6566.2],[11277.8,6556.9],[11263.2,6543.0],[11254.4,6526.9],[11250.4,6526.2],[11180.2,6448.2],[11142.0,6503.7]],[[11290.0,6468.7],[11254.4,6526.9]],[[11321.9,6587.2],[11320.2,6582.4],[11286.0,6557.4],[11277.8,6556.9]],[[11345.6,8023.6],[10925.7,8023.6]],[[11146.3,6855.4],[11169.6,6894.7],[11176.0,6894.7],[11243.3,6804.1],[11346.1,6649.8],[11371.1,6600.9],[11369.0,6590.5],[11361.5,6583.9],[11336.4,6579.5],[11320.2,6582.4]],[[11492.0,6397.3],[11424.1,6397.3]],[[11511.1,6383.4],[11511.1,6302.5]],[[11479.3,6246.9],[10811.2,6246.9]],[[10788.0,6269.0],[10790.0,6392.7]],[[10786.8,6406.6],[10789.5,7912.8],[10792.1,7917.2]],[[10792.1,7935.7],[10794.2,7938.1],[10794.2,7984.3],[10790.0,8049.1],[10794.4,8053.0],[10819.6,8060.7],[11481.4,8060.7],[11496.8,8056.6],[11513.2,8039.8],[11511.1,8032.9],[11515.3,7914.9],[11511.1,7910.3],[11509.0,7894.1]],[[11513.2,7949.6],[11509.0,7947.3],[11504.7,7919.5],[11511.1,7910.3]],[[11520.5,6455.1],[11517.4,6420.4],[11506.8,6415.8]],[[11528.0,7709.0],[11530.2,7704.4],[11530.2,7535.5],[11528.0,7530.9]],[[11530.2,7873.3],[11525.9,7871.0],[11525.9,7817.8],[11530.2,7815.4],[11532.3,7808.5],[11528.8,7715.8],[11528.0,7709.0],[11523.8,7706.7],[11523.8,7533.2],[11528.0,7530.9],[11530.2,7523.9],[11530.2,7325.0],[11528.0,7315.7],[11521.7,7311.1]],[[11528.0,7315.7],[11530.2,7311.1],[11528.0,7271.8],[11530.2,7190.8],[11519.6,7156.1],[11496.2,7158.4]],[[11530.2,7112.2],[11525.9,6459.8],[11520.5,6455.1]],[[11506.8,6415.8],[11489.9,6421.6],[11307.5,6425.1],[11300.4,6450.1],[11290.0,6468.7]],[[11530.2,7815.4],[11532.3,7871.0],[11521.7,7891.8],[11509.0,7894.1],[11481.4,7887.2],[11330.8,7887.2],[11123.0,7895.2],[11067.8,7896.4],[11061.4,7894.1],[11050.8,7898.7],[11036.0,7896.4],[11006.3,7903.4]],[[11324.4,6640.2],[11330.3,6613.3],[11321.9,6587.2]],[[11530.2,7112.2],[11522.6,7133.5],[11519.6,7156.1]],[[12339.7,8754.5],[12343.6,8758.4],[12349.0,8757.0],[12357.7,8746.6],[12356.9,8737.4],[12339.7,8754.5]],[[11652.2,8793.6],[11479.1,8990.5],[11467.8,9012.1],[11467.8,9027.7],[11473.1,9040.0],[11481.9,9052.6],[11577.2,9116.6],[11627.2,9191.6],[11727.2,9291.5],[11739.7,9305.5],[11746.9,9320.6],[11840.3,9398.6],[11852.2,9403.8],[11877.2,9422.6],[11983.4,9508.4],[12028.1,9540.3],[12066.2,9561.8],[12119.4,9580.2],[12123.4,9587.8],[12167.6,9632.1],[12191.4,9649.3],[12212.4,9654.7],[12229.3,9652.7],[12242.4,9646.3],[12263.5,9627.4],[12390.8,9464.4],[12524.4,9305.8],[12655.7,9157.5],[12670.6,9132.1],[12675.6,9116.6],[12650.3,9079.3],[12627.2,9054.2],[12580.3,9013.6],[12569.4,9007.4],[12519.0,8954.5],[12503.7,8934.0],[12388.1,8824.8],[12330.2,8776.9],[12324.6,8775.6],[12321.0,8768.4],[12322.5,8760.8],[12319.4,8759.2],[12314.7,8759.2],[12303.7,8771.7],[12263.5,8795.5],[12220.7,8827.5],[12125.5,8875.8],[12069.3,8894.3],[12003.7,8898.1],[11980.3,8896.6],[11978.9,8886.9],[11930.3,8890.3],[11928.7,8895.0],[11902.7,8892.6],[11864.4,8884.0],[11812.1,8864.6],[11762.9,8837.6],[11717.6,8820.4],[11693.6,8815.4],[11678.6,8803.2],[11652.2,8793.6]],[[12095.9,8840.4],[12110.0,8832.6],[12110.0,8831.0],[12091.2,8831.0],[12095.9,8840.4]],[[12230.3,8593.8],[12225.6,8606.2],[12249.1,8643.7],[12263.1,8639.0],[12272.5,8626.5],[12267.2,8615.7],[12252.2,8600.0],[12235.0,8592.4],[12230.3,8593.8]],[[12125.6,8578.1],[12146.4,8569.2],[12160.0,8573.4],[12163.1,8554.7],[12160.8,8528.2],[12154.4,8521.9],[12135.0,8518.8],[12121.0,8524.1],[12115.9,8529.2],[12114.0,8560.1],[12125.6,8578.1]],[[11652.2,8793.5],[11483.0,8985.2],[11467.8,9012.1],[11467.8,9027.7],[11481.9,9052.6],[11577.2,9116.6]],[[11709.7,8861.8],[11692.8,8877.8],[11654.9,8933.7],[11614.7,8976.2],[11569.0,9018.3],[11556.7,9042.0],[11555.3,9058.9],[11564.7,9083.9],[11572.6,9095.0],[11577.2,9116.6]],[[11766.2,9018.3],[11735.0,8977.7]],[[11804.0,9093.1],[11772.5,9054.2]],[[11836.4,9394.8],[11747.5,9321.1],[11739.7,9305.5]],[[11938.1,8729.5],[11861.5,8685.8],[11797.5,8643.7],[11786.5,8631.2],[11766.2,8623.4]],[[11991.2,8724.9],[11991.2,8718.6],[11965.8,8717.9],[11944.6,8723.7],[11938.1,8729.5]],[[12081.9,8784.2],[12075.6,8792.0],[12056.9,8792.0],[12041.2,8782.6],[12006.7,8769.0]],[[12088.1,8637.5],[12089.7,8648.4],[12082.6,8656.7],[12057.5,8725.3],[12041.2,8782.6]],[[12078.7,8606.2],[12067.7,8593.8],[12060.0,8592.2],[12063.1,8581.3],[12047.5,8564.1],[12034.8,8556.6]],[[12099.0,8595.3],[12099.0,8617.2],[12095.9,8620.3],[12078.7,8606.2]],[[12067.6,8646.5],[12019.4,8682.1],[11999.0,8712.4],[11991.2,8718.6]],[[12095.9,8840.4],[12035.1,8870.5],[11980.3,8887.2],[11930.3,8890.3],[11928.7,8895.0],[11884.4,8889.3],[11841.7,8875.8],[11805.0,8861.0],[11786.4,8850.0]],[[12125.6,8826.3],[12085.0,8802.9]],[[12135.0,9584.9],[12130.3,9592.7],[12171.3,9635.1],[12188.0,9647.9],[12214.7,9654.8],[12233.6,9651.2],[12245.6,9643.8]],[[12160.0,8573.5],[12163.1,8554.7],[12160.8,8528.2],[12152.9,8521.2],[12135.0,8518.8],[12118.2,8526.2],[12114.4,8535.3],[12116.2,8550.0],[12113.9,8560.0],[12125.6,8578.1]],[[12181.9,9361.7],[12122.5,9333.6],[12097.3,9320.0],[12084.2,9309.0],[12045.9,9244.6]],[[12185.0,8623.4],[12178.7,8621.8],[12177.2,8610.9],[12166.3,8592.1],[12163.4,8579.5],[12156.9,8571.9],[12146.4,8569.2],[12125.6,8578.1],[12100.3,8594.9],[12091.2,8595.3],[12085.0,8585.9],[12066.2,8571.9],[12047.5,8564.1]],[[12034.8,8556.6],[11958.3,8495.7],[11917.8,8478.2],[11880.3,8512.6],[11786.5,8631.2]],[[11766.2,8623.4],[11714.5,8629.1],[11705.3,8631.2],[11697.5,8639.0],[11654.1,8695.5],[11642.8,8753.0]],[[12199.0,8626.5],[12200.6,8639.0],[12192.2,8663.9],[12168.4,8703.3],[12140.1,8736.1],[12120.9,8753.0]],[[12208.4,8765.4],[12180.3,8784.2],[12147.5,8818.5],[12139.6,8822.6],[12125.6,8826.3],[12124.0,8829.4],[12052.3,8834.7],[12011.5,8854.4]],[[12225.6,8656.2],[12218.3,8679.8],[12175.6,8779.5]],[[12210.0,8579.7],[12192.5,8592.4],[12183.4,8609.4],[12177.2,8610.9]],[[12249.0,8643.7],[12263.1,8639.0],[12272.5,8626.5],[12267.2,8615.7],[12252.2,8600.0],[12233.2,8592.3],[12225.6,8606.2],[12249.0,8643.7],[12250.6,8670.2],[12245.1,8696.8],[12235.0,8724.9],[12236.5,8738.9]],[[11577.2,9116.6],[11627.2,9191.6],[11646.2,9213.3],[11739.7,9305.5],[11852.2,9403.8],[11836.4,9394.8]],[[11852.2,9403.8],[11983.4,9508.4],[12056.3,9556.9],[12100.0,9574.9],[12135.0,9584.9],[12153.6,9586.0],[12169.4,9580.2],[12188.1,9561.5],[12259.6,9478.4],[12272.5,9458.5],[12297.5,9441.3],[12313.2,9415.7],[12322.5,9378.9],[12312.4,9364.2],[12297.5,9355.5],[12275.6,9333.6],[12194.2,9279.3],[12156.9,9258.7],[12097.5,9196.2],[12043.0,9163.2],[12005.3,9133.8],[11933.4,9043.3],[11902.5,9018.2],[11889.7,8998.0],[11756.9,8866.9]],[[12314.7,8729.5],[12280.4,8699.0],[12274.0,8696.8],[12255.3,8674.9],[12249.0,8673.4]],[[12322.5,8710.8],[12320.9,8701.4],[12326.2,8686.3],[12322.4,8672.9],[12316.1,8666.1],[12300.5,8659.9],[12288.8,8659.2],[12280.5,8664.3],[12270.0,8665.0],[12263.0,8659.9],[12250.6,8657.7]],[[12319.4,8721.7],[12342.8,8720.2],[12333.7,8712.0],[12322.5,8710.8]],[[12356.9,8737.4],[12339.7,8754.5],[12322.5,8760.8],[12314.7,8759.2],[12303.7,8771.7],[12263.4,8795.5],[12220.7,8827.5],[12106.7,8883.6],[12069.3,8894.3],[12003.7,8898.1],[11928.7,8895.0]],[[11786.4,8850.0],[11763.0,8837.6],[11688.4,8812.7],[11678.6,8803.2],[11652.2,8793.5],[11641.5,8773.6],[11645.6,8762.2],[11646.0,8755.6],[11642.8,8753.0],[11630.3,8754.5],[11615.3,8750.0],[11575.6,8760.8],[11578.7,8773.2],[11602.2,8790.4],[11605.3,8787.3],[11613.1,8788.9],[11635.0,8781.1],[11645.9,8785.7]],[[12569.4,9007.4],[12519.0,8954.5],[12503.7,8934.0],[12423.9,8858.0],[12388.1,8824.8],[12330.2,8776.9],[12325.6,8776.4],[12320.9,8768.0],[12322.5,8760.8]],[[12245.6,9643.8],[12263.5,9627.4],[12294.7,9589.9],[12323.7,9548.8],[12390.9,9464.4],[12524.4,9305.9],[12655.7,9157.5],[12670.6,9132.1],[12675.6,9116.6],[12650.3,9079.3],[12627.2,9054.2],[12580.3,9013.6],[12569.4,9007.4],[12561.5,9012.1],[12538.1,8988.7]],[[10399.5,11420.0],[11147.0,11420.0],[11156.9,11417.7],[11170.0,11408.6],[11170.0,9629.1],[11160.0,9623.1],[11150.3,9620.0],[10396.2,9620.0],[10381.2,9627.3],[10371.6,9638.3],[10370.0,11397.2],[10380.4,11410.8],[10399.5,11420.0]],[[10399.5,11420.0],[11147.0,11420.0]],[[11170.0,11408.6],[11170.0,9629.1]],[[10371.6,9638.3],[10370.0,11397.2]],[[3137.8,6581.8],[2504.1,6581.8]],[[3137.8,6154.7],[3137.8,6581.8]],[[2504.1,6154.7],[3137.8,6154.7]],[[3137.8,6581.8],[2504.1,6154.7]],[[3137.8,6154.7],[2504.1,6581.8]],[[3154.6,6595.6],[2487.2,6595.6]],[[3154.6,6140.9],[3154.6,6595.6]],[[2487.2,6140.9],[3154.6,6140.9]],[[2504.1,6581.8],[2504.1,6154.7]],[[2487.2,6595.6],[2487.2,6140.9]],[[2470.4,6581.8],[1836.7,6581.8]],[[2487.2,6595.6],[1845.1,6595.6]],[[1836.7,6154.7],[2470.4,6154.7]],[[1819.8,6140.9],[2487.2,6140.9]],[[2470.4,6154.7],[2470.4,6581.8]],[[2487.2,6140.9],[2487.2,6595.6]],[[1836.7,6581.8],[1836.7,6154.7]],[[1819.8,6582.1],[1819.8,6140.9]],[[2470.4,6581.8],[1836.7,6154.7]],[[2470.4,6154.7],[1836.7,6581.8]],[[1819.8,6140.9],[1819.8,6582.1]],[[4077.3,9935.0],[4075.8,9940.0],[4079.2,9946.4],[4143.7,9996.8],[4150.8,10007.5],[4168.2,10011.1],[4183.3,10022.2],[4181.9,10027.2],[4185.3,10033.6],[4205.4,10036.7],[4214.2,10047.1],[4269.2,10079.3],[4301.2,10104.7],[4323.0,10111.0],[4354.4,10128.6],[4376.1,10145.1],[4388.2,10148.6],[4391.4,10146.8],[4406.9,10156.7],[4431.5,10162.4],[4476.7,10187.5],[4610.6,10223.2],[4616.4,10230.3],[4643.1,10237.9],[4646.2,10236.1],[4650.4,10240.0],[4739.0,10260.0],[4740.7,10263.2],[4752.8,10266.7],[4755.9,10264.9],[4791.3,10269.6],[4793.0,10272.8],[4805.1,10276.2],[4817.7,10269.0],[4819.4,10272.2],[4836.3,10277.1],[4859.5,10278.3],[4868.2,10283.9],[4897.3,10285.1],[4910.9,10282.2],[4929.5,10290.3],[4943.8,10286.3],[4989.5,10291.3],[4995.8,10287.6],[5036.8,10290.2],[5051.7,10284.7],[5070.3,10292.8],[5079.8,10287.4]],[[5037.3,10115.6],[5040.7,10122.0],[5016.3,10124.0],[4968.6,10118.3]],[[4597.7,10003.1],[4578.8,9986.8],[4566.7,9983.3],[4563.5,9985.1],[4554.3,9971.7],[4527.7,9964.0],[4521.4,9967.6],[4497.9,9958.2],[4491.1,9945.4],[4467.1,9946.7]],[[4465.0,9954.2],[4467.1,9946.7],[4452.0,9926.1],[4439.9,9922.6],[4421.8,9922.6],[4410.1,9916.8],[4407.0,9918.6]],[[5342.3,10148.9],[5352.0,10151.7],[5355.4,10158.1],[5352.8,10176.3],[5321.1,10186.1]],[[4625.6,9951.5],[4626.9,9965.4],[4614.7,9973.0],[4587.6,10024.5],[4587.3,10031.9],[4591.8,10037.5],[4637.8,10045.8],[4648.7,10044.7],[4649.4,10042.2],[4720.8,10050.1],[4731.5,10050.5],[4748.6,10043.6],[4790.7,10051.8],[4796.8,10049.3],[4831.7,10055.4],[4845.7,10052.5],[4856.3,10061.0],[4859.3,10052.4],[4865.5,10047.4]],[[4896.1,10004.7],[4888.8,10002.7],[4883.3,10008.2],[4869.9,10011.5],[4860.5,10018.9],[4834.2,10019.5]],[[4080.4,9933.2],[4077.3,9935.0],[4067.1,9932.1],[4059.5,9924.6],[4056.6,9915.5],[4044.5,9912.1],[4041.8,9903.2],[4025.0,9895.3],[4011.2,9882.8],[4000.6,9864.3],[3985.0,9854.4],[3982.3,9845.5],[3947.9,9819.4],[3940.1,9801.0],[3908.1,9775.5],[3905.4,9766.7],[3868.7,9724.2],[3866.7,9709.6],[3854.0,9700.8],[3843.9,9697.6],[3840.8,9699.4],[3824.8,9681.7],[3814.0,9662.7]],[[4668.0,9904.2],[4656.9,9906.4],[4653.3,9918.9],[4640.9,9925.7],[4640.3,9936.8],[4646.9,9941.4]],[[4060.6,9746.2],[4053.6,9752.4],[4045.6,9768.7],[4027.9,9785.3],[4024.6,9793.0],[4030.6,9805.3],[4029.2,9810.3],[4036.0,9823.0],[4050.5,9827.2],[4054.9,9839.3],[4074.8,9851.2],[4107.3,9885.7],[4144.7,9909.4],[4161.4,9925.5],[4192.5,9942.8],[4212.5,9962.1],[4267.9,9992.4],[4309.3,10022.0],[4383.8,10053.9],[4402.2,10066.6],[4417.3,10083.9],[4431.8,10088.0],[4434.9,10086.2],[4497.5,10115.0],[4536.9,10123.6],[4543.0,10128.9],[4572.2,10138.6],[4576.0,10142.9],[4624.4,10156.8],[4631.1,10155.3],[4638.2,10163.5],[4686.4,10169.2],[4695.1,10177.7],[4706.6,10181.6],[4841.9,10202.9],[4856.6,10209.1],[4872.3,10205.7],[4898.7,10205.7],[4915.7,10213.2],[4926.1,10210.8],[5055.8,10215.6],[5056.5,10213.1],[5096.9,10218.0],[5176.2,10207.8],[5209.2,10210.9],[5216.2,10204.7],[5244.1,10206.8],[5267.9,10197.9],[5312.8,10196.2],[5321.7,10191.9],[5326.7,10185.0]],[[4707.7,9893.9],[4693.9,9887.5],[4684.2,9890.3],[4673.3,9896.0],[4668.0,9904.2],[4669.7,9907.4]],[[4960.3,9963.6],[4938.7,9965.6],[4930.3,9976.7],[4925.5,9975.3],[4888.8,10002.7]],[[4834.2,10019.5],[4830.3,10023.8],[4799.5,10012.6],[4794.3,10014.2],[4792.6,10018.3]],[[5338.0,10117.9],[5342.6,10111.1],[5335.1,10100.9],[5337.2,10093.4],[5305.6,10057.3],[5293.7,10055.6],[5260.2,10060.4],[5251.4,10056.4],[5236.2,10061.7]],[[4383.9,9898.5],[4385.4,9893.5],[4379.1,9887.4],[4365.5,9881.2],[4350.9,9867.4],[4313.9,9859.4],[4313.6,9851.2],[4300.2,9833.9],[4294.7,9835.0],[4273.6,9826.2],[4265.6,9826.7],[4250.9,9813.3],[4238.7,9810.8],[4227.1,9788.0],[4203.7,9777.9],[4193.3,9768.1],[4192.1,9760.4],[4186.4,9755.4],[4168.8,9752.9],[4153.7,9732.4],[4136.5,9719.3],[4124.4,9715.8],[4105.6,9726.7]],[[5214.3,10028.4],[5219.2,10029.8],[5229.1,10040.7],[5227.7,10045.7],[5243.4,10081.9],[5244.6,10096.6],[5196.5,10113.7],[5147.9,10122.9],[5062.7,10127.1],[5040.7,10122.0]],[[4968.6,10118.3],[4918.0,10111.1],[4888.9,10102.8],[4865.8,10092.3],[4855.6,10086.3],[4849.1,10076.3],[4847.9,10072.1],[4854.2,10068.5],[4856.3,10061.0]],[[3789.6,9603.6],[3799.3,9606.4],[3814.7,9632.0],[3819.0,9647.2],[3823.9,9648.6],[3831.7,9667.1],[3839.0,9669.2],[3844.1,9678.7],[3843.9,9697.6]],[[5219.2,10029.8],[5220.6,10024.8],[5214.8,10017.7],[5216.2,10012.7],[5194.8,9995.7],[5195.6,9989.3],[5191.4,9984.5],[5184.9,9984.8]],[[5036.4,9944.9],[5018.5,9934.3],[4993.8,9938.9],[4982.5,9950.0],[4960.8,9954.7],[4959.0,9960.4],[4962.0,9966.8]],[[4938.7,9965.6],[4932.3,9952.4],[4918.6,9935.4],[4917.6,9929.7],[4891.4,9911.4],[4872.2,9887.0],[4846.3,9879.2],[4822.6,9876.8],[4811.9,9871.2],[4800.9,9870.6],[4789.0,9862.9],[4775.1,9860.4],[4754.7,9866.8]],[[4754.7,9866.8],[4752.6,9874.3],[4724.3,9875.4],[4703.5,9890.0]],[[5620.5,10148.5],[5582.8,10169.2],[5568.9,10181.4],[5550.5,10181.6],[5527.7,10198.0],[5505.5,10201.1],[5480.9,10214.2],[5452.6,10221.1],[5448.8,10225.4],[5420.3,10234.1],[5396.3,10234.8],[5318.7,10258.5],[5289.9,10259.2],[5267.0,10265.3],[5259.3,10271.4],[5215.1,10273.2],[5192.4,10282.3],[5146.8,10287.4],[5074.9,10286.0]],[[5184.9,9984.8],[5177.6,9982.7],[5173.2,9970.6],[5159.1,9955.7],[5149.4,9952.9],[5098.1,9949.1],[5096.4,9945.9],[5072.2,9938.9],[5057.9,9942.9],[5045.8,9937.5],[5029.9,9940.3]],[[4944.0,9810.2],[4875.2,9794.4],[4852.2,9792.9],[4752.6,9802.1],[4682.1,9819.5],[4659.3,9834.0],[4641.4,9850.6],[4617.8,9863.0],[4597.1,9886.5],[4583.8,9896.3],[4612.6,9929.3],[4614.4,9940.1],[4600.5,9966.0],[4521.5,9935.8],[4444.7,9900.6],[4370.2,9860.4],[4298.5,9815.3],[4143.9,9702.5],[4126.3,9698.9],[4108.4,9700.8],[4067.6,9720.7],[4041.9,9740.5],[4019.7,9764.4],[4004.4,9786.9],[4004.9,9803.3],[4013.5,9819.3],[4082.5,9888.3],[4188.2,9967.6],[4310.7,10043.4],[4436.6,10107.5],[4519.1,10141.7],[4603.4,10170.9],[4689.4,10194.7],[4776.7,10213.1],[4865.1,10226.1],[5015.7,10235.6],[5155.6,10234.2],[5255.1,10223.5],[5345.6,10201.3],[5358.3,10192.0],[5367.3,10178.9],[5371.5,10163.5],[5370.3,10147.7],[5354.9,10095.7],[5341.1,10069.0],[5322.8,10045.3],[5316.2,10038.6],[5290.8,10034.7],[5245.8,10037.4],[5233.7,10033.9],[5228.6,10024.3],[5225.3,9999.1],[5227.5,9991.6],[5252.8,9958.2],[5249.4,9951.8],[5219.8,9937.1],[5209.5,9924.8],[5195.0,9914.2],[5178.0,9908.5],[5049.2,9901.0],[4945.5,9905.3],[4928.6,9900.4],[4924.1,9894.5],[4924.7,9887.0],[4949.5,9834.4],[4956.1,9813.6],[4944.0,9810.2]],[[5685.6,10012.0],[5687.8,10031.6],[5683.9,10081.9]],[[3817.3,9497.9],[3807.1,9505.8],[3807.4,9514.0],[3794.7,9536.6],[3798.1,9546.5],[3790.4,9555.1],[3794.1,9569.7],[3798.2,9573.6]],[[4341.0,9591.3],[4263.1,9551.5],[4218.6,9541.8],[4208.7,9545.2],[4209.2,9548.1]],[[5684.8,9941.4],[5684.9,9968.5],[5681.4,9981.0],[5685.5,9984.9],[5687.5,9996.3],[5695.7,10004.1]],[[3859.9,9431.7],[3827.6,9471.1],[3824.5,9486.0],[3817.3,9497.9]],[[3802.1,9499.2],[3783.3,9534.2],[3779.7,9546.7],[3780.1,9581.9],[3783.5,9588.3],[3788.3,9589.7],[3791.9,9577.2]],[[4361.3,9529.5],[4277.3,9549.2],[4270.2,9554.7]],[[5678.6,9899.1],[5672.6,9910.9],[5672.2,9921.6],[5690.7,9948.5],[5697.6,10001.9],[5695.0,10006.6],[5699.1,10010.5],[5697.4,10080.3],[5693.9,10094.1],[5684.7,10106.4]],[[5662.6,10138.0],[5626.6,10165.0],[5592.1,10183.5],[5450.7,10236.8],[5363.5,10260.8],[5277.4,10279.6],[5190.4,10292.9],[5102.9,10300.7],[5015.2,10303.1],[4927.6,10299.9],[4840.5,10291.1],[4754.1,10277.0],[4668.8,10257.3],[4571.7,10231.0],[4453.2,10187.6],[4305.4,10118.4],[4213.7,10061.6],[4133.6,10004.4],[4036.5,9922.7],[3986.9,9874.4],[3913.3,9795.3],[3843.4,9708.3],[3840.8,9699.4]],[[3814.0,9662.7],[3793.6,9626.4],[3789.3,9610.6],[3788.3,9589.7]],[[4437.5,9510.7],[4433.6,9515.0],[4427.2,9537.5],[4432.0,9538.9],[4433.0,9544.6],[4379.0,9604.9],[4359.2,9600.8],[4341.0,9591.3]],[[3954.8,9329.0],[3956.1,9342.9],[3926.9,9367.0],[3925.2,9377.4],[3917.3,9377.8],[3889.6,9410.4],[3881.2,9413.3],[3873.6,9411.2],[3870.7,9421.2]],[[4708.2,9645.2],[4703.1,9635.6],[4706.2,9633.8],[4706.2,9626.5],[4697.0,9620.3],[4679.2,9590.9],[4681.4,9583.4],[4673.8,9573.1],[4659.9,9540.0],[4649.2,9528.5],[4631.3,9520.3],[4627.6,9505.7],[4600.3,9500.6],[4592.3,9491.3],[4575.8,9485.4],[4563.8,9463.1],[4546.2,9460.7],[4542.5,9446.1],[4533.8,9441.9],[4521.7,9445.6]],[[3999.9,9290.6],[3999.7,9295.9],[3982.4,9315.3],[3969.1,9325.0],[3944.4,9334.4],[3873.6,9411.2]],[[5630.4,9747.3],[5637.7,9749.4],[5644.5,9762.1],[5639.5,9779.6],[5656.0,9795.2]],[[4457.6,9394.7],[4468.0,9395.0],[4476.3,9401.3],[4480.7,9414.9],[4496.5,9415.0],[4523.9,9429.5],[4529.4,9437.0],[4527.9,9442.0]],[[4341.0,9591.3],[4344.8,9587.0],[4343.1,9583.8],[4352.5,9578.3],[4359.3,9564.0],[4352.7,9559.5],[4351.1,9549.6],[4354.7,9540.3],[4389.4,9483.2],[4431.3,9422.4],[4449.3,9405.7],[4458.3,9392.2],[4431.1,9368.2],[4406.9,9361.3],[4336.5,9359.2],[4127.9,9384.6],[4123.0,9391.4],[4123.2,9399.8],[4132.9,9483.2],[4139.8,9506.5],[4144.7,9507.9],[4156.3,9532.1],[4185.8,9565.7],[4186.8,9571.4],[4230.6,9621.2],[4271.4,9651.9],[4279.6,9668.3],[4316.9,9709.0],[4345.6,9784.4],[4353.0,9789.3],[4361.7,9788.9],[4542.0,9722.0],[4704.4,9649.5],[4740.5,9625.9],[4780.6,9584.8]],[[4800.4,9578.8],[4803.5,9577.8],[4847.1,9595.8],[4859.2,9593.8],[4871.4,9597.3],[4878.9,9604.5],[4888.3,9602.1],[4900.4,9605.6],[4902.1,9608.8],[4918.1,9608.0],[4934.3,9615.3],[4976.7,9616.6],[4999.5,9625.9],[5015.6,9621.8],[5110.5,9622.5],[5114.4,9618.2],[5131.1,9615.7],[5169.5,9617.8]],[[5615.9,9670.1],[5614.2,9683.4],[5619.8,9692.8],[5617.7,9700.3],[5632.5,9712.7],[5633.5,9718.4],[5627.4,9726.9]],[[5633.5,9718.4],[5638.3,9719.8],[5655.4,9783.0],[5655.6,9805.9],[5661.4,9813.0],[5664.9,9846.4],[5684.7,9912.8],[5683.9,9935.7]],[[5615.9,9670.1],[5620.7,9671.5],[5632.5,9712.7]],[[4404.3,9343.8],[4390.4,9335.7],[4371.9,9318.8],[4373.4,9313.8],[4367.1,9307.4],[4353.7,9300.0],[4348.1,9301.1]],[[5609.8,9654.8],[5593.5,9647.4],[5569.8,9612.9],[5555.4,9596.9],[5538.2,9584.1],[5516.1,9579.2],[5506.1,9570.3],[5437.0,9563.1],[5409.4,9567.6],[5405.2,9563.7],[5393.4,9568.4],[5375.0,9569.5],[5305.1,9583.7],[5301.3,9588.0],[5271.8,9590.3],[5267.2,9597.1],[5229.6,9599.3],[5201.8,9608.4],[5199.7,9613.0]],[[4353.7,9300.0],[4348.1,9291.3],[4341.3,9288.4],[4339.3,9277.0],[4335.6,9272.7],[4317.9,9262.1],[4308.6,9248.6],[4282.9,9227.8],[4264.3,9219.1],[4258.1,9213.1],[4238.0,9210.0],[4220.9,9200.7],[4198.5,9201.4],[4182.3,9194.1],[4166.4,9200.7],[4158.0,9198.9],[4147.5,9205.7],[4103.7,9212.1],[4101.6,9216.6],[4075.7,9236.5],[4062.2,9238.1],[4060.5,9234.9],[4048.1,9240.4],[4035.6,9257.5],[4022.4,9267.2],[4016.6,9287.2]],[[3995.8,9286.7],[3956.3,9324.0],[3958.0,9327.2]],[[5610.0,9663.0],[5610.5,9652.3],[5589.8,9616.0],[5569.7,9593.3],[5545.8,9574.7],[5507.3,9555.1],[5459.9,9550.8],[5412.2,9552.2],[5364.8,9559.0],[5193.5,9597.1],[5098.8,9607.6],[5002.7,9606.1],[4882.0,9588.0],[4743.4,9549.8],[4639.9,9500.0],[4617.0,9486.2],[4605.3,9483.1],[4600.9,9471.0],[4567.4,9450.6],[4573.4,9438.8],[4564.2,9425.3],[4571.6,9408.5],[4567.8,9394.1],[4575.6,9385.3],[4570.5,9375.7],[4555.0,9365.9],[4534.8,9335.7],[4524.1,9335.9],[4514.6,9341.3],[4507.6,9357.7],[4469.2,9381.8],[4457.1,9378.4],[4335.5,9257.5],[4298.4,9227.8],[4240.3,9193.3],[4212.8,9185.5],[4184.3,9183.1],[4155.7,9186.3],[4128.2,9194.8],[4081.4,9218.0],[4063.4,9231.9],[4060.5,9234.9],[4061.7,9248.8]],[[3240.2,10300.0],[3390.2,10300.0]],[[3390.2,10268.6],[3390.2,9619.0]],[[12503.8,2568.7],[13063.2,2568.7]],[[13069.1,2566.7],[13070.1,2045.7]],[[13070.1,2045.7],[13070.1,1969.7]],[[12452.9,2518.7],[12454.8,2009.7]],[[12452.9,2013.7],[12449.9,2078.7],[12450.4,2455.7],[12452.9,2518.7]],[[13069.1,1961.3],[13070.1,1440.3]],[[13070.1,1440.3],[13070.1,1364.3]],[[12452.9,1913.3],[12454.8,1404.3]],[[12452.9,1408.3],[12449.9,1473.3],[12450.4,1850.3],[12452.9,1913.3]],[[4743.0,8708.1],[4745.1,8681.8],[4761.4,8634.4],[4791.8,8582.2],[4813.3,8553.8],[4861.4,8514.5],[4936.4,8482.1],[4971.6,8444.1],[5008.6,8423.9],[5037.5,8419.2],[5063.9,8421.4],[5087.7,8430.3],[5108.9,8446.0],[5141.4,8491.6],[5146.0,8504.1],[5160.0,8590.8],[5167.9,8619.4],[5177.7,8634.7],[5188.4,8643.3],[5208.8,8651.0],[5225.0,8649.3],[5275.3,8631.0],[5352.6,8590.2],[5390.4,8576.4],[5454.6,8566.4],[5467.7,8566.7],[5501.4,8576.2],[5535.3,8603.6],[5549.0,8610.3],[5592.4,8618.8],[5617.0,8635.8],[5635.2,8653.5],[5652.5,8677.8],[5669.4,8715.2],[5685.1,8739.7],[5712.4,8766.2],[5793.3,8821.4],[5809.8,8839.2],[5831.0,8869.7],[5855.5,8932.4],[5866.5,8990.0],[5867.3,9029.1],[5861.7,9068.9],[5844.9,9126.1],[5827.3,9160.6],[5788.8,9213.7],[5779.9,9222.7],[5743.2,9246.2],[5718.2,9257.0],[5682.9,9262.3],[5643.3,9258.3],[5595.9,9242.1],[5515.0,9186.9],[5487.4,9173.5],[5470.4,9167.1],[5444.1,9165.0],[5415.5,9172.9],[5302.8,9250.0],[5239.9,9273.0],[5204.4,9276.7],[5178.0,9274.6],[5107.5,9255.9],[5076.2,9237.9],[5058.4,9223.5],[5032.7,9196.8],[5006.0,9160.4],[4990.1,9132.7],[4965.8,9056.9],[4952.1,9035.5],[4941.4,9026.8],[4880.5,9007.1],[4852.3,8987.2],[4837.0,8966.0],[4811.1,8890.3],[4770.3,8813.0],[4749.0,8749.9],[4743.0,8708.1]],[[5394.2,8177.7],[5400.1,8124.8],[5413.4,8081.0],[5433.0,8049.5],[5454.5,8021.1],[5484.7,7998.4],[5509.5,7986.0],[5535.0,7980.0],[5570.4,7974.7],[5596.7,7976.8],[5637.4,7990.5],[5686.3,8021.3],[5744.4,8077.2],[5781.8,8091.2],[5808.0,8091.7],[5926.1,8066.3],[5987.3,8058.2],[6000.6,8060.1],[6041.4,8075.4],[6098.0,8116.8],[6114.6,8134.6],[6141.6,8174.2],[6156.9,8211.8],[6179.4,8300.8],[6185.6,8313.2],[6199.9,8324.8],[6227.2,8336.6],[6259.3,8362.6],[6288.6,8408.5],[6295.3,8440.5],[6306.1,8465.5],[6345.1,8526.7],[6358.9,8564.4],[6365.4,8625.8],[6361.6,8652.3],[6351.8,8682.7],[6321.4,8751.2],[6292.8,8790.1],[6255.6,8808.7],[6175.4,8822.0],[6075.3,8863.6],[6049.1,8863.1],[6021.9,8852.9],[6002.1,8835.3],[5990.7,8820.2],[5970.1,8779.9],[5962.6,8754.6],[5960.2,8732.0],[5963.1,8666.4],[5960.7,8643.8],[5957.8,8631.0],[5945.4,8606.2],[5923.5,8569.3],[5909.2,8557.8],[5885.1,8545.6],[5859.3,8548.3],[5796.7,8574.5],[5748.8,8584.4],[5735.7,8584.2],[5682.8,8578.3],[5656.0,8571.3],[5632.3,8564.0],[5597.7,8544.8],[5558.1,8509.8],[5533.0,8473.2],[5502.3,8398.1],[5420.3,8285.9],[5398.9,8222.9],[5394.2,8177.7]],[[5774.9,8259.8],[5768.7,8287.6],[5771.3,8312.5],[5783.4,8341.4],[5794.6,8352.3],[5794.2,8357.4],[5800.8,8365.0],[5816.9,8373.3],[5858.7,8378.2],[5864.8,8378.2],[5908.0,8355.6],[5925.6,8363.7],[5933.5,8361.9],[5950.6,8333.3],[5958.8,8304.7],[5956.2,8264.2],[5944.7,8236.8],[5930.7,8220.3],[5901.5,8218.1],[5877.0,8206.6],[5843.4,8203.3],[5814.0,8211.4],[5779.8,8211.0],[5761.2,8234.0],[5749.5,8261.1],[5745.4,8290.3],[5749.3,8319.6],[5764.6,8353.5],[5794.2,8357.4]],[[5933.5,8361.9],[5935.0,8366.8],[5942.1,8368.8],[5998.6,8359.6],[6010.0,8352.8],[5981.9,8171.7],[5976.9,8162.1],[5750.2,8197.5],[5669.6,8206.5],[5692.4,8404.3],[5711.6,8404.3],[5808.8,8391.1],[6018.9,8370.0],[6023.4,8365.5],[6003.1,8172.4],[5981.9,8171.7]],[[5709.5,8403.5],[5679.1,8210.5],[5693.6,8205.0]],[[5475.2,8826.6],[5470.5,8839.2],[5435.1,8866.0],[5435.5,8874.0],[5423.3,8888.4],[5427.7,8901.0],[5442.1,8895.2],[5461.7,8881.0],[5469.8,8871.4],[5497.1,8853.5],[5531.1,8855.2],[5538.9,8858.1]],[[6076.7,8863.0],[6170.3,8824.4],[6268.9,8804.2],[6291.4,8790.4],[6318.7,8755.6],[6343.8,8704.1],[6358.8,8662.3],[6365.1,8621.5],[6360.4,8574.2],[6353.1,8547.3],[6334.5,8507.7],[6310.8,8474.1],[6298.3,8448.5],[6291.3,8418.9],[6277.4,8388.1],[6256.8,8361.4],[6230.4,8340.2],[6191.5,8318.9],[6180.5,8303.2],[6159.8,8221.5],[6145.1,8182.0],[6123.2,8146.0],[6089.4,8109.8],[6043.2,8076.9],[6013.3,8063.8],[5980.1,8058.2],[5935.3,8062.9],[5807.6,8092.4],[5764.6,8087.0],[5746.8,8078.7],[5728.1,8063.5],[5677.6,8015.1],[5642.3,7993.2],[5598.4,7978.3],[5562.5,7975.6],[5526.9,7981.0],[5493.3,7994.0],[5463.5,8014.1],[5426.6,8058.1],[5408.6,8095.0],[5398.0,8134.7],[5394.8,8177.0],[5399.6,8221.8],[5408.3,8253.0],[5428.0,8298.2],[5443.5,8321.7],[5490.8,8379.1],[5510.5,8416.7],[5533.5,8473.2],[5556.6,8506.6],[5585.8,8534.8],[5619.9,8556.8],[5657.7,8571.6],[5720.5,8582.8],[5763.5,8583.0],[5776.3,8580.2],[5802.6,8572.5],[5859.6,8548.8],[5884.4,8546.1],[5907.0,8556.4],[5932.9,8584.2],[5949.0,8611.7],[5961.2,8644.7],[5963.9,8670.6],[5960.9,8737.3],[5965.3,8764.1],[5978.1,8798.4],[5998.0,8829.2],[6027.7,8855.9],[6050.3,8863.6],[6076.7,8863.0]],[[5499.8,9079.6],[5496.6,9072.7],[5477.2,9065.9],[5468.0,9054.7],[5468.4,9045.0],[5464.5,9041.0],[5463.7,9033.1],[5465.5,9030.9],[5476.4,9031.9],[5481.0,9035.3],[5481.8,9042.2],[5497.5,9057.2],[5512.1,9061.8],[5523.0,9060.6],[5521.7,9055.6],[5507.5,9047.6],[5502.6,9039.0],[5498.3,9017.4],[5504.4,9014.1],[5536.1,9032.5],[5538.7,9038.3],[5549.4,9043.8],[5553.5,9044.8],[5560.7,9040.4],[5561.6,9031.9],[5568.0,9027.5],[5590.3,9039.4],[5597.8,9035.3],[5601.0,9027.7],[5610.1,9028.4],[5630.4,9045.6],[5638.1,9043.6],[5642.4,9029.4],[5664.6,9033.2],[5669.2,9025.6],[5677.3,9025.9],[5683.8,9031.1],[5688.3,9025.6],[5688.0,9013.5],[5711.3,9015.1],[5719.6,9007.0],[5695.2,8995.6],[5681.2,8996.1],[5680.3,8988.2],[5699.3,8967.1],[5680.6,8966.9],[5677.9,8965.3],[5677.9,8955.2],[5661.1,8958.0],[5655.8,8955.5],[5653.9,8937.6],[5643.9,8938.7],[5635.5,8947.8],[5613.2,8962.0],[5606.9,8959.7],[5606.1,8951.7],[5610.6,8947.2],[5612.5,8935.9],[5609.8,8930.2],[5600.1,8933.2],[5588.2,8945.2],[5574.0,8953.0],[5566.0,8952.9],[5563.0,8944.1],[5577.7,8927.8],[5578.6,8910.3],[5565.6,8911.7],[5524.4,8941.9],[5512.4,8941.4],[5511.6,8933.5],[5519.2,8919.6],[5544.5,8901.8],[5548.6,8893.3],[5519.4,8893.4],[5500.1,8904.5],[5495.5,8899.8],[5493.9,8890.0],[5530.1,8869.3],[5537.9,8858.2]],[[5476.2,8826.5],[5468.6,8821.3],[5442.2,8829.1],[5434.1,8827.9],[5410.1,8849.2],[5398.6,8853.8],[5392.6,8843.6],[5392.7,8836.3],[5432.9,8797.6],[5433.4,8788.8],[5439.1,8780.1],[5435.0,8779.5],[5423.9,8788.7],[5418.0,8789.4],[5414.3,8783.7],[5390.7,8788.2],[5381.7,8799.9],[5369.4,8806.5],[5343.3,8841.5],[5335.1,8841.4],[5331.8,8821.5],[5338.5,8812.8],[5338.0,8803.8],[5344.3,8797.1],[5342.2,8786.3],[5348.4,8769.5],[5341.3,8749.1],[5327.3,8748.2],[5315.8,8755.8],[5312.0,8763.3],[5311.9,8770.3],[5302.2,8784.4],[5302.4,8800.5],[5292.2,8808.6],[5286.4,8832.3],[5279.2,8838.1],[5266.4,8840.5],[5263.4,8831.8],[5257.0,8828.4],[5248.6,8805.1],[5243.2,8801.7],[5237.2,8774.1],[5231.7,8769.7],[5223.9,8733.3],[5215.4,8729.1],[5215.0,8716.1],[5209.6,8706.7],[5182.6,8694.1],[5176.7,8694.0],[5175.0,8699.8],[5179.0,8707.8],[5173.1,8719.5],[5181.1,8728.7],[5181.6,8732.7],[5175.1,8738.4],[5178.7,8751.0],[5185.4,8759.5],[5184.8,8772.6],[5193.1,8786.2],[5187.8,8792.4],[5192.5,8806.1],[5186.9,8811.8],[5175.3,8806.8],[5167.3,8807.6],[5124.1,8785.2],[5108.1,8775.4],[5103.8,8768.0],[5085.2,8753.9],[5069.2,8756.2],[5039.0,8754.7],[5031.0,8764.6],[5037.6,8780.0],[5052.8,8790.5],[5056.3,8797.4],[5065.2,8804.5],[5076.8,8808.1],[5081.4,8813.7],[5090.8,8815.5],[5095.7,8819.3],[5094.8,8826.3],[5108.8,8834.9],[5106.7,8853.3],[5109.9,8872.1],[5120.4,8888.1],[5136.5,8898.5],[5155.4,8901.4],[5165.9,8899.4],[5201.5,8913.9],[5273.4,8936.4],[5274.8,8949.3],[5252.2,8968.0],[5240.0,8986.9],[5238.4,8995.4],[5243.8,8998.8],[5246.4,9014.6],[5252.9,9019.0],[5254.0,9028.9],[5259.4,9032.4],[5261.9,9044.3],[5275.8,9073.9],[5274.3,9088.2],[5279.5,9099.7],[5279.7,9110.8],[5290.7,9116.5],[5297.6,9128.0],[5309.5,9135.8],[5320.4,9134.7],[5326.6,9116.9],[5335.7,9115.4],[5342.7,9121.3],[5343.8,9127.2],[5354.6,9134.1],[5360.1,9137.2],[5369.9,9136.5],[5375.5,9122.8],[5370.8,9087.1],[5365.4,9083.6],[5357.8,9059.3],[5366.8,9053.3],[5370.2,9053.0],[5380.2,9062.0],[5386.6,9075.4],[5395.4,9082.5],[5432.3,9088.7],[5435.4,9082.4],[5406.6,9055.2],[5405.9,9048.2],[5411.9,9038.5],[5417.9,9037.9],[5436.5,9052.0],[5438.6,9062.9],[5460.9,9082.7],[5498.0,9081.8],[5500.8,9079.5]],[[5695.0,9261.3],[5742.8,9246.3],[5773.3,9227.0],[5798.9,9201.5],[5827.1,9160.8],[5847.9,9116.6],[5861.2,9069.6],[5866.8,9021.1],[5864.3,8972.3],[5853.9,8924.5],[5835.8,8879.1],[5812.7,8842.6],[5779.3,8809.7],[5701.3,8756.6],[5676.2,8725.9],[5644.1,8664.1],[5628.4,8645.3],[5606.1,8626.7],[5579.0,8614.9],[5542.7,8608.4],[5503.3,8578.4],[5477.2,8568.9],[5449.6,8567.3],[5405.7,8572.3],[5366.0,8584.8],[5274.6,8630.7],[5226.1,8648.5],[5210.1,8650.2],[5187.0,8642.8],[5171.8,8625.7],[5163.5,8604.7],[5146.6,8505.9],[5131.9,8474.9],[5110.4,8448.1],[5093.8,8434.0],[5065.9,8422.0],[5040.6,8420.1],[5011.6,8423.5],[4981.4,8436.8],[4944.3,8475.9],[4857.8,8517.2],[4826.3,8541.1],[4800.3,8570.9],[4759.5,8640.3],[4747.7,8673.3],[4743.7,8706.2],[4747.9,8743.5],[4770.2,8814.3],[4807.6,8881.8],[4831.8,8953.5],[4845.4,8977.7],[4865.4,8997.1],[4890.0,9010.1],[4936.4,9024.3],[4953.1,9036.5],[4964.0,9054.1],[4990.3,9131.0],[5014.4,9172.6],[5045.0,9209.7],[5074.5,9236.0],[5119.8,9260.2],[5160.2,9272.0],[5207.5,9276.3],[5236.4,9273.3],[5289.8,9255.2],[5332.2,9232.1],[5412.3,9174.6],[5437.2,9166.5],[5459.4,9165.7],[5492.5,9175.7],[5567.5,9224.1],[5611.0,9248.2]],[[5921.7,8336.0],[5931.6,8315.6],[5935.7,8293.3]],[[5935.7,8293.3],[5930.8,8264.0],[5916.2,8238.0]],[[5611.0,9248.2],[5652.2,9259.7],[5695.0,9261.3]],[[275.3,8809.0],[292.8,8804.6],[292.8,8767.2],[284.0,8762.4],[275.3,8762.8]],[[275.3,8188.1],[292.8,8183.7],[292.8,8139.7],[277.8,8128.6]],[[332.8,8782.6],[332.8,8729.7]],[[332.8,8665.9],[332.8,8588.8]],[[332.8,8390.7],[332.8,8331.2]],[[332.8,8192.5],[332.8,8067.0]],[[332.8,7835.8],[332.8,7747.7]],[[352.8,9060.0],[359.2,9040.1],[362.8,9000.6],[358.1,8984.4],[362.8,8969.7],[359.2,8939.0],[355.3,8932.3],[362.8,8921.3],[360.3,8912.5],[362.8,8888.3],[357.8,8881.7],[357.8,8866.2],[361.7,8856.6],[357.8,8850.8],[362.8,8839.8],[360.3,8837.6],[360.3,8813.4],[362.8,8811.2],[360.3,8776.0],[362.8,8769.4],[355.3,8758.4],[361.4,8743.2],[360.8,8727.8],[365.3,8720.9],[361.5,8700.1],[355.3,8692.3],[365.3,8679.1],[365.3,8668.1],[362.8,8665.9],[365.3,8637.3],[361.5,8630.6],[357.8,8593.2],[362.8,8588.8],[362.8,8580.0],[357.8,8575.6],[360.3,8569.0],[357.8,8555.8],[360.8,8551.6],[362.8,8491.9],[359.2,8467.8],[355.3,8461.1],[363.2,8450.0],[365.0,8438.8],[359.2,8408.4],[359.1,8401.2],[362.8,8397.3],[362.8,8370.8],[357.8,8364.2],[360.3,8302.6],[350.3,8287.2],[365.3,8258.5],[357.8,8240.9],[357.8,8227.7],[360.3,8225.5],[360.3,8196.9],[357.8,8194.7],[360.3,8188.1],[360.3,8128.6],[357.8,8126.4],[357.8,8115.4],[362.8,8108.8],[362.8,8089.0],[360.3,8086.8],[362.8,8042.8],[359.8,8038.6],[357.8,7998.7],[362.8,7985.5],[360.3,7961.3],[362.8,7959.1],[355.3,7945.9],[362.8,7932.7],[362.8,7904.1],[357.8,7897.5],[357.8,7875.4],[364.5,7862.2],[362.5,7850.8],[357.8,7844.6],[362.8,7829.2],[360.3,7791.8],[362.5,7784.9],[357.8,7778.6],[362.8,7712.5],[360.3,7701.5],[365.3,7694.9],[360.3,7626.6],[365.3,7620.0],[361.7,7595.9],[357.8,7591.4],[362.8,7567.2],[357.8,7556.2],[360.3,7525.3],[350.3,7503.3],[332.8,7494.5]],[[275.3,8974.1],[275.3,8914.7]],[[275.3,8850.8],[275.3,8714.3]],[[275.3,8381.8],[275.3,8335.6]],[[275.3,8278.4],[275.3,8205.7]],[[275.3,8199.1],[275.3,8130.8]],[[276.7,7996.9],[276.7,7584.4]],[[435.4,8480.9],[435.4,8434.7]],[[437.9,8597.6],[437.9,8547.0]],[[410.2,8924.4],[395.3,8923.5],[379.1,8912.5],[375.3,8392.9],[379.1,7650.9],[388.0,7641.3],[401.0,7636.4],[445.3,7633.1],[485.4,7644.2],[497.2,7655.6],[502.9,7668.5]],[[537.9,8758.4],[465.4,8760.6]],[[693.0,8696.7],[680.5,8729.7],[671.4,8734.8],[660.5,8734.1],[601.5,8699.5],[600.7,8691.6],[609.9,8674.5],[634.3,8595.4],[646.5,8483.3],[650.5,8388.5],[640.5,8307.0],[650.5,8300.4],[650.5,8291.6],[643.0,8285.0],[620.4,8285.0],[612.9,8296.0],[570.4,8285.0],[527.9,8287.2],[490.3,8277.9],[435.4,8271.8],[432.9,8267.4]],[[708.0,8254.1],[693.0,8267.4],[655.5,8267.4],[645.5,8260.8],[612.9,8263.0],[557.9,8254.1],[528.5,8260.1],[492.9,8257.4],[432.9,8267.4],[402.8,8265.2]],[[420.3,8276.2],[424.0,8307.1],[417.8,8373.0],[420.3,8375.2],[417.8,8518.4],[421.6,8643.8],[427.9,8652.7],[420.3,8685.7],[422.8,8698.9],[419.0,8705.6],[414.1,8820.0],[407.8,8886.1],[442.9,8886.1],[471.5,8878.3],[515.4,8877.3],[537.9,8868.4],[600.4,8868.4],[715.5,8888.3],[722.0,8879.3],[748.0,8782.6],[748.0,8769.4],[743.0,8760.6],[743.0,8738.5],[746.5,8728.9],[743.3,8719.2],[723.2,8707.1],[713.0,8696.7]],[[763.0,7851.2],[764.1,7833.7],[774.3,7791.7],[774.6,7756.1],[764.0,7690.3],[760.0,7675.3],[753.0,7668.5],[688.0,7675.1],[595.4,7672.9],[568.3,7681.0],[519.4,7673.9],[502.9,7668.5],[497.9,7670.7],[425.3,7661.9],[412.8,7661.9],[407.8,7666.3],[407.8,7697.1],[421.3,7807.0],[425.3,7829.2],[435.4,7838.0],[427.9,7877.6],[430.4,7917.3],[424.5,7943.2],[420.3,8071.4],[422.8,8073.6],[409.2,8232.1],[402.8,8271.8],[420.3,8276.2],[426.7,8272.1],[427.9,8267.4]],[[805.5,8698.9],[793.0,8725.3],[783.0,8734.1],[773.0,8734.1],[756.2,8724.7],[745.5,8725.3]],[[918.1,8705.5],[898.1,8736.3],[888.1,8742.9],[878.1,8742.9],[840.6,8712.1],[828.0,8707.7],[820.5,8698.9]],[[933.1,8965.3],[472.9,8962.0],[437.0,8959.5],[387.8,8945.5]],[[940.6,8709.9],[912.9,8704.2],[825.5,8696.7],[805.5,8698.9],[729.3,8693.4],[693.0,8696.7],[610.5,8693.4],[602.9,8687.9]],[[945.6,7611.2],[938.1,7609.0],[485.4,7609.0],[412.8,7620.0]],[[395.3,7626.6],[377.8,7624.4],[377.8,7591.4],[387.8,7578.2],[377.8,7573.8],[376.7,7538.6],[370.6,7522.3],[350.3,7503.3]],[[332.8,7494.5],[330.3,7496.7],[302.8,7494.5],[285.3,7498.9]],[[848.1,8304.8],[860.6,8289.4],[877.3,8282.4],[911.3,8259.9],[935.6,8282.8],[950.6,8280.6],[953.1,8265.2],[950.6,8263.0],[953.1,8251.9],[953.1,8185.9],[948.1,8174.9]],[[933.1,8965.3],[940.6,8883.9],[938.1,8798.0],[940.6,8795.8],[938.1,8773.8]],[[953.1,8621.8],[958.1,8635.1],[954.5,8663.6],[948.1,8674.7],[950.6,8694.5],[940.6,8709.9],[940.6,8727.5],[931.4,8738.8],[920.6,8762.8],[938.1,8773.8],[948.1,8765.0],[965.6,8765.0],[965.6,8758.4],[940.6,8727.5]],[[978.1,8395.1],[823.0,8386.3],[660.5,8386.3],[650.5,8390.7]],[[980.6,8324.6],[965.6,8320.2],[954.4,8305.9],[941.5,8300.6],[908.1,8302.6],[888.1,8300.4],[882.8,8302.9],[828.0,8304.8],[683.0,8296.0],[673.0,8307.0],[649.3,8313.1],[643.0,8318.0]],[[633.0,8606.4],[783.1,8620.8],[895.6,8624.0],[953.1,8621.8],[960.6,8613.0],[960.6,8599.8],[958.1,8597.6],[973.1,8474.3],[970.6,8472.1],[970.6,8450.1],[975.9,8421.1],[980.6,8417.1],[978.1,8395.1],[983.1,8381.8],[980.6,8359.8],[987.0,8342.3],[978.1,8307.0],[998.1,8260.8],[984.5,8251.1],[967.8,8246.7],[953.1,8247.5]],[[988.1,8908.1],[975.6,8914.7],[978.1,8936.7],[989.6,8932.0],[998.1,8916.9]],[[740.5,8236.5],[793.5,8212.8],[827.9,8207.1],[928.2,8175.8],[953.1,8174.9],[960.6,8168.3],[981.1,8167.4],[1037.4,8152.1],[1052.7,8153.4],[1065.4,8160.1],[1093.2,8159.5],[1093.2,8146.3],[1084.1,8115.2],[1059.9,8047.4],[1015.1,7941.7],[988.9,7862.0],[964.9,7798.6],[958.4,7789.6],[948.1,7785.2],[910.4,7810.7],[831.3,7839.3],[728.0,7860.0],[720.5,7857.8],[626.3,7876.1],[620.8,7882.6],[621.7,7890.6],[678.0,8016.4],[683.0,8020.8],[698.7,8058.0],[712.8,8078.2],[718.7,8102.0],[728.0,8108.8],[730.5,8115.4],[728.0,8133.0],[730.5,8135.2],[731.7,8173.2],[740.5,8240.9],[735.5,8247.5],[738.0,8263.0],[722.5,8265.3],[708.0,8256.3]],[[745.5,8285.0],[760.5,8285.0],[771.0,8276.7],[798.4,8263.5],[806.9,8262.3],[813.7,8266.8],[828.0,8304.8]],[[1065.7,8897.1],[1075.7,8894.9],[1082.9,8897.7],[1091.1,8905.3],[1093.2,8916.9],[1113.2,8919.1],[1117.4,8911.3],[1114.9,8902.9],[1103.0,8893.4],[1095.7,8892.7],[1085.7,8881.7],[1075.7,8894.9]],[[958.1,8971.9],[998.1,8974.1],[1010.6,8969.7],[1075.7,8969.7],[1078.2,8971.9],[1113.2,8967.5],[1140.7,8970.9],[1218.2,8971.9],[1224.4,8955.9],[1233.3,8886.1],[1230.8,8881.7],[1232.1,8828.8],[1234.4,8778.2],[1238.3,8767.2],[1233.3,8714.3],[1236.9,8692.4],[1238.3,8641.7],[1235.8,8639.5],[1235.8,8615.2],[1238.3,8613.0],[1238.3,8575.6],[1235.8,8573.4],[1240.8,8491.9],[1237.0,8410.5],[1236.9,8108.7],[1233.3,8084.6],[1233.3,8069.2],[1235.8,8067.0],[1233.3,7908.5],[1235.8,7906.3],[1227.1,7745.6],[1215.0,7607.0],[1210.7,7600.2],[1005.6,7602.4],[955.6,7595.8],[947.7,7602.2],[945.6,7611.2],[950.6,7736.7],[948.1,7785.2]],[[1318.3,9084.2],[1305.8,9079.8],[1298.3,9073.2],[1285.8,9075.4],[1263.3,9066.6],[1263.3,9007.2],[1269.4,8961.0],[1271.3,8912.5],[1280.8,8861.8],[1280.8,8765.0],[1278.3,8762.8],[1278.3,8727.5],[1280.8,8720.9],[1276.9,8697.3],[1274.5,8595.4],[1273.3,8390.7],[1298.3,8034.0],[1293.3,7703.7],[1295.8,7701.5],[1290.8,7655.3],[1290.8,7529.8],[1295.8,7512.1],[1295.8,7483.5],[1290.8,7474.7]],[[1703.5,7494.5],[1693.3,7486.6],[1681.1,7484.8],[1671.0,7476.9],[1666.0,7476.9],[1658.5,7485.7],[1601.0,7480.3],[1510.9,7478.0],[1358.3,7481.3],[1355.8,7479.1],[1295.8,7485.7]],[[1736.0,7474.7],[1720.9,7469.1],[1698.6,7467.1],[1693.5,7463.7],[1666.0,7465.9],[1608.4,7463.7],[1605.9,7465.9],[1583.1,7465.3],[1568.4,7461.5],[1550.9,7465.9],[1495.9,7461.5],[1465.9,7468.1],[1380.8,7465.9],[1375.8,7470.3],[1350.8,7468.1],[1330.8,7470.3],[1308.3,7463.7],[1290.8,7474.7],[1285.8,7472.5],[1253.3,7474.7],[1240.8,7485.7],[1239.0,7518.9],[1230.6,7551.2],[1225.7,7562.8],[1215.7,7569.4],[1217.1,7584.4],[1210.7,7600.2]],[[1215.7,7569.4],[1210.7,7567.2],[430.4,7567.2],[387.8,7578.2]],[[1263.3,9042.4],[1283.4,9050.3],[1298.3,9051.2],[1323.3,9062.2],[1343.3,9060.0],[1493.4,9068.8],[1523.4,9066.6],[1525.9,9068.8],[1623.6,9070.2],[1633.3,9071.9],[1641.0,9077.6],[1643.5,9088.6],[1658.5,9088.6],[1666.0,9073.2],[1688.1,9079.1],[1701.0,9073.2],[1725.0,9076.7],[1743.5,9075.4],[1751.0,9066.6],[1738.5,8912.5],[1738.5,8824.4],[1741.0,8822.2],[1733.5,8511.8],[1743.5,8190.3],[1743.5,8084.6],[1731.0,7721.3],[1731.0,7547.4],[1738.5,7498.9],[1731.0,7487.9],[1713.5,7485.7],[1703.5,7494.5],[1707.2,7517.2],[1702.4,7549.4],[1702.2,8025.2],[1693.5,8278.4],[1696.0,8280.6],[1696.0,8302.6],[1693.5,8304.8],[1697.4,9002.9],[1704.1,9061.9],[1701.0,9073.2]],[[385.3,8989.5],[422.8,9000.6],[1210.7,9000.6],[1220.7,8998.4],[1221.7,8982.8],[1218.2,8971.9]],[[1220.7,8998.4],[1238.3,9031.4],[1235.8,9033.6],[1235.8,9049.0],[1239.6,9061.7],[1240.8,9106.2],[1258.1,9110.7],[1323.3,9104.0],[1327.2,9096.3],[1324.4,9088.3],[1318.3,9084.2]],[[1328.3,9110.6],[1521.0,9102.2],[1530.9,9106.2],[1538.4,9104.0],[1615.9,9104.0],[1623.4,9106.2],[1654.1,9103.3],[1681.0,9108.4],[1688.5,9106.2],[1743.5,9108.4],[1743.5,9075.4]],[[1801.0,9110.6],[1803.5,9108.4],[1801.0,9088.6],[1803.5,9084.2],[1801.0,9082.0],[1802.5,9029.0],[1808.5,9007.2],[1793.5,8478.7],[1794.8,7917.2],[1806.0,7571.6],[1794.3,7537.4],[1792.6,7508.6],[1797.3,7481.3],[1791.9,7472.6],[1788.5,7470.3],[1746.0,7470.3],[1736.0,7474.7],[1731.0,7487.9]],[[1803.5,9084.2],[1808.5,9082.0],[1938.6,9088.6],[2006.1,9088.6],[2033.9,9082.7],[2039.3,9077.9],[2036.2,9068.8],[2042.2,9033.7],[2057.5,8993.9],[2067.3,8835.5],[2076.2,8390.7],[2076.2,8238.7],[2063.7,7763.1],[2066.2,7760.9],[2066.2,7661.9],[2060.0,7580.4],[2053.7,7567.2],[2048.7,7565.0],[2039.4,7549.3],[2033.2,7531.8],[2033.7,7523.1],[2038.1,7518.4],[2042.6,7501.6],[2024.1,7493.2],[2003.6,7490.1],[1911.1,7490.1],[1796.0,7496.7]],[[2058.7,8989.5],[2146.2,8982.9],[2151.2,8985.1],[2188.7,8969.7],[2191.2,8965.3],[2188.7,8954.3],[2201.2,8927.2],[2208.7,8879.5],[2208.7,7703.7],[2200.6,7646.4],[2188.7,7620.0],[2191.2,7611.2],[2183.7,7598.0],[2166.0,7590.0],[2123.7,7582.6],[2101.2,7580.4],[2061.2,7582.6]],[[2056.2,9000.6],[2177.6,9000.2],[2200.4,8993.9],[2226.7,8976.6],[2237.5,8941.1],[2240.0,8502.9],[2237.5,7631.0],[2234.7,7612.1],[2225.3,7594.8],[2210.4,7580.9],[2191.3,7571.7],[2121.2,7565.0],[2056.2,7565.0],[2053.7,7567.2]],[[472.7,8924.8],[491.9,8921.1],[507.3,8910.3],[515.7,8894.6],[515.4,8877.3]],[[410.2,8924.4],[441.4,8928.0],[472.7,8924.8]],[[1743.5,9108.4],[1801.0,9110.6]],[[14191.9,8456.4],[14198.9,8408.4],[14211.9,8380.4],[14225.9,8354.4],[14265.9,8314.4],[14315.9,8288.4],[14373.9,8280.4],[14421.9,8287.4],[14475.9,8313.4],[14517.9,8355.4],[14542.9,8405.4],[14550.9,8461.4],[14541.9,8517.4],[14530.9,8539.4],[14516.9,8565.4],[14476.9,8605.4],[14426.9,8631.4],[14368.9,8639.4],[14320.9,8632.4],[14266.9,8606.4],[14224.9,8564.4],[14199.9,8514.4],[14191.9,8456.4]],[[14236.4,8459.9],[14506.4,8459.9]],[[14371.4,8324.9],[14371.4,8594.9]],[[14506.4,8459.9],[14503.7,8432.7],[14495.8,8407.4],[14483.4,8384.4],[14466.9,8364.4],[14446.9,8348.0],[14424.0,8335.5],[14398.6,8327.7],[14371.4,8324.9],[14344.2,8327.7],[14318.9,8335.5],[14295.9,8348.0],[14276.0,8364.4],[14259.5,8384.4],[14247.0,8407.4],[14239.2,8432.7],[14236.4,8459.9]],[[14236.4,8459.9],[14239.2,8487.1],[14247.0,8512.5],[14259.5,8535.4],[14276.0,8555.4],[14295.9,8571.8],[14318.9,8584.3],[14344.2,8592.2],[14371.4,8594.9],[14398.6,8592.2],[14424.0,8584.3],[14446.9,8571.8],[14466.9,8555.4],[14483.4,8535.4],[14495.8,8512.5],[14503.7,8487.1],[14506.4,8459.9]],[[14551.4,8459.9],[14547.8,8423.6],[14537.3,8389.8],[14520.7,8359.3],[14498.7,8332.6],[14472.1,8310.6],[14441.5,8294.1],[14407.7,8283.6],[14371.4,8279.9],[14335.1,8283.6],[14301.4,8294.1],[14270.8,8310.6],[14244.1,8332.6],[14222.2,8359.3],[14205.6,8389.8],[14195.1,8423.6],[14191.4,8459.9]],[[14191.4,8459.9],[14195.1,8496.2],[14205.6,8530.0],[14222.2,8560.5],[14244.1,8587.2],[14270.8,8609.2],[14301.4,8625.8],[14335.1,8636.2],[14371.4,8639.9],[14407.7,8636.2],[14441.5,8625.8],[14472.1,8609.2],[14498.7,8587.2],[14520.7,8560.5],[14537.3,8530.0],[14547.8,8496.2],[14551.4,8459.9]],[[11020.4,7528.3],[11019.6,7520.9],[11015.2,7518.0],[11008.6,7527.6],[11010.0,7532.0],[11004.4,7536.4],[10992.3,7576.9],[10995.3,7590.1]],[[11038.8,7484.9],[11036.6,7491.5],[11031.4,7493.0],[11013.9,7513.7],[11001.2,7537.8],[10989.7,7573.9],[10985.7,7599.0]],[[11157.5,7526.8],[11158.3,7521.7],[11144.6,7496.8],[11136.6,7493.1],[11129.5,7481.2]],[[11157.5,7479.7],[11122.9,7474.6],[11095.1,7451.7],[11095.4,7447.7],[11114.0,7426.0]],[[11107.4,7448.0],[11092.7,7449.3],[11078.6,7442.9],[11031.4,7493.0]],[[10985.7,7599.0],[10982.8,7627.0],[10983.8,7677.7],[10987.6,7708.7],[10998.2,7746.2],[10999.0,7741.1]],[[10998.2,7746.2],[11005.0,7762.4],[11067.4,7838.4],[11078.1,7845.6],[11089.7,7839.0],[11095.6,7845.6]],[[11089.7,7839.0],[11142.8,7792.6],[11164.2,7763.2],[11179.7,7753.6],[11185.6,7755.1],[11193.7,7739.6],[11183.4,7731.5],[11183.4,7723.4],[11195.9,7723.4],[11195.9,7719.0],[11202.5,7716.8],[11200.6,7712.6],[11190.7,7713.1]],[[11204.7,7627.0],[11208.9,7616.1],[11206.2,7601.9],[11210.6,7599.0],[11210.6,7595.3],[11200.3,7585.7],[11201.1,7580.6],[11194.9,7573.3],[11197.5,7567.7],[11189.3,7565.9],[11180.4,7535.7],[11172.4,7526.8],[11172.3,7521.7],[11158.3,7506.9],[11153.9,7512.8]],[[11204.7,7673.3],[11204.0,7657.1],[11209.2,7654.2],[11208.4,7646.8],[11212.1,7643.2],[11205.5,7633.6]],[[11095.6,7845.6],[11108.1,7857.4],[11117.6,7857.3],[11155.8,7806.5],[11159.0,7800.7],[11156.1,7798.5]],[[11159.0,7800.7],[11167.9,7789.7],[11183.4,7777.9],[11196.5,7760.1],[11206.9,7735.0],[11213.9,7671.9],[11214.3,7618.9],[11210.3,7565.9],[11208.0,7550.3],[11199.0,7530.4],[11117.7,7430.4]],[[3216.6,9886.5],[3213.1,9882.2],[3203.6,9883.0],[3203.6,10231.4],[3216.6,10229.6],[3216.6,9886.5]],[[3216.6,10196.5],[3219.2,10195.7],[3219.2,9919.6],[3216.6,9917.9]],[[3218.4,10196.5],[3227.1,10195.7],[3227.1,9920.5],[3218.4,9917.9]],[[3412.5,10100.7],[3413.4,9917.0]],[[6002.1,6732.4],[6002.1,6667.6],[6354.0,6667.6],[6355.9,6732.4]],[[6429.7,6800.9],[6495.9,6798.1],[6512.6,6794.5],[6526.0,6783.8],[6533.1,6768.1],[6533.8,6759.0],[6530.0,6749.5],[6513.0,6737.1],[6355.9,6732.4],[6002.1,6732.4],[5839.1,6739.6],[5827.0,6752.1],[5823.4,6767.5],[5827.6,6782.8],[5838.7,6794.1],[5848.8,6798.1],[6429.7,6800.9]],[[6215.9,6821.9],[6217.8,6804.7],[6337.0,6804.7],[6340.6,6815.1],[6338.9,6821.9]],[[6363.5,6821.9],[6365.4,6804.7],[6429.7,6800.9]],[[5994.5,6808.5],[5990.7,6804.7],[5903.7,6804.7],[5899.9,6799.0]],[[6017.2,6823.8],[6019.1,6804.7],[6138.3,6804.7],[6142.0,6815.1],[6140.2,6821.9],[6130.7,6825.7]],[[5504.4,6852.3],[5510.1,6856.2],[6617.1,6853.3],[6838.4,6851.4],[6847.9,6848.5],[6809.2,6831.0],[6787.4,6824.7]],[[5445.7,6869.5],[6036.1,6871.4],[6039.9,6867.6]],[[5504.4,6869.5],[5506.3,6865.7],[6038.0,6865.7],[6234.8,6869.5],[6766.5,6869.5],[6770.3,6865.7]],[[5445.7,6890.4],[6157.2,6889.5],[6179.9,6886.6],[6883.9,6888.5],[6910.4,6886.6],[6914.1,6880.9]],[[6912.3,6858.1],[6910.4,6852.3],[6861.2,6851.4],[6847.9,6848.5]],[[6787.4,6824.7],[6140.2,6821.9]],[[6130.7,6825.7],[6017.2,6823.8],[6001.3,6826.0],[5992.6,6823.8],[5568.6,6826.8],[5511.8,6846.3],[5504.4,6852.3],[5442.0,6856.2],[5442.0,6863.8],[5445.7,6869.5],[5443.7,6883.4],[5447.2,6898.7],[5451.4,6901.9],[5975.6,6901.9],[6168.6,6899.0],[6178.1,6896.2],[6185.6,6900.0],[6702.2,6900.0],[6902.8,6897.1],[6909.6,6894.8],[6910.4,6886.6]],[[6908.5,6863.8],[6234.8,6863.8],[6232.9,6867.6]],[[6002.1,6900.0],[6004.0,6960.8],[6007.8,6962.8],[6348.4,6962.8],[6357.8,6957.1],[6355.9,6900.0]],[[11034.3,4930.0],[11034.3,3298.0]],[[3400.0,9519.6],[3400.0,9215.7]],[[5864.7,3758.0],[5864.7,6107.1]],[[5864.7,6107.1],[5868.7,6126.5],[5879.4,6142.4],[5895.3,6153.1],[5914.7,6157.1]],[[5914.7,6157.1],[6865.8,6157.1]],[[6865.8,6157.1],[6885.3,6153.1],[6901.1,6142.4],[6911.8,6126.5],[6915.7,6107.1]],[[6915.7,6107.1],[6915.7,3758.0]],[[10068.3,6721.0],[10350.3,7003.0]],[[10068.3,6721.0],[10350.3,7003.0]],[[8580.0,4838.0],[8580.0,3098.3]],[[7943.2,2606.8],[7943.2,2987.5]],[[7978.0,2592.8],[7933.0,2592.8]],[[7931.0,2594.8],[7931.0,3000.4]],[[7978.0,1760.0],[7978.0,3060.0]],[[7978.0,3071.3],[7978.0,4838.4]],[[7978.0,4838.4],[8578.0,4838.4]],[[8578.0,4838.4],[8578.0,4700.0]],[[8578.0,4280.0],[8578.0,1760.0]],[[4150.0,2726.2],[4150.0,4920.2]],[[4750.0,4920.2],[4750.0,2726.2]],[[10639.5,9914.4],[10640.8,10250.0],[10496.0,10251.8],[10494.5,9916.2],[10639.5,9914.4]],[[10619.4,10243.4],[10627.4,10244.8],[10627.4,10212.7],[10619.7,10212.7],[10620.9,10240.1]],[[10616.9,9932.3],[10628.7,9934.1],[10629.0,9921.9],[10617.2,9921.9],[10616.9,9932.3]],[[10616.9,10004.4],[10629.0,10005.8],[10628.7,9951.6],[10616.9,9953.0],[10616.9,10004.4]],[[10616.9,10068.0],[10629.0,10069.4],[10629.0,10014.8],[10616.9,10015.2],[10616.9,10068.0]],[[10616.9,10132.1],[10629.0,10133.5],[10629.0,10078.4],[10616.9,10078.9],[10616.9,10132.1]],[[10616.9,10181.1],[10629.0,10182.6],[10629.0,10142.5],[10616.9,10143.0],[10616.9,10181.1]],[[10601.3,10131.2],[10613.1,10132.6],[10612.8,10089.7]],[[10612.8,10082.2],[10612.8,9931.3]],[[10612.8,9922.4],[10601.3,9922.4],[10601.3,10131.2]],[[10598.5,10242.4],[10610.3,10242.0],[10610.3,10189.2],[10598.5,10189.6],[10598.5,10242.4]],[[10584.6,10181.1],[10610.0,10183.0],[10610.3,10142.5],[10584.9,10142.5],[10584.6,10181.1]],[[10584.6,10120.8],[10583.6,9922.4],[10572.1,9922.4],[10572.1,10131.2],[10573.1,10133.5],[10596.7,10133.5]],[[10598.5,10133.5],[10598.2,10039.7]],[[10597.6,10036.0],[10598.2,9967.6]],[[10597.6,9963.8],[10598.5,9921.9],[10587.0,9921.9],[10587.0,10118.0],[10585.4,10121.1],[10572.8,10120.8]],[[10571.5,10163.2],[10572.4,10181.1],[10577.7,10181.6],[10577.7,10143.0],[10573.1,10142.0],[10571.5,10163.2]],[[10581.8,10232.1],[10580.8,10189.2],[10569.3,10189.2],[10570.0,10242.0],[10571.4,10244.1],[10593.9,10243.8]],[[10595.4,10243.8],[10594.8,10189.2],[10583.6,10191.5],[10583.6,10232.1]],[[10569.0,9924.3],[10558.5,9925.7],[10558.5,9946.9],[10559.7,9949.2],[10569.0,9948.3]],[[10557.5,10129.3],[10558.5,10133.1],[10569.0,10132.1],[10569.0,10098.7],[10568.7,10098.2],[10569.0,9922.4],[10557.5,9922.4],[10557.5,10129.3],[10559.1,10101.5],[10569.0,10101.5]],[[10542.3,9952.1],[10543.5,9954.9],[10553.8,9953.5],[10553.8,9922.4],[10542.6,9921.9],[10542.3,9952.1]],[[10553.8,10059.1],[10542.9,10061.9],[10543.5,10096.3]],[[10542.6,10095.4],[10542.3,10130.2],[10543.5,10133.1],[10552.9,10133.1],[10553.8,9960.1],[10542.3,9962.0],[10542.9,10061.9]],[[10540.1,10181.1],[10551.6,10183.0],[10552.6,10167.0],[10565.6,10167.0],[10565.6,10157.1],[10552.2,10156.3],[10551.9,10142.5],[10540.1,10143.0],[10540.4,10161.8],[10542.0,10157.6],[10551.3,10158.0],[10550.7,10167.9],[10540.7,10167.5],[10540.1,10181.1]],[[10552.2,10232.1],[10550.4,10190.1],[10539.8,10190.1],[10540.7,10213.2]],[[10539.8,10212.3],[10541.4,10244.3],[10564.4,10243.8],[10566.2,10189.2],[10554.1,10190.6],[10554.1,10232.1]],[[10532.0,9914.4],[10532.0,10251.4]],[[10494.5,10249.5],[10495.7,10251.9],[10640.8,10250.9],[10640.5,9914.4],[10495.1,9914.4],[10494.5,10249.5]],[[10603.2,9758.5],[10626.1,9759.1],[10634.8,9764.8],[10635.8,9786.4],[10629.4,9799.9]],[[10604.5,9790.1],[10610.6,9798.4],[10614.3,9795.4],[10613.6,9790.1],[10619.2,9790.5],[10621.8,9785.0],[10614.4,9783.4],[10611.1,9774.6],[10606.8,9777.0],[10607.1,9783.4],[10602.5,9782.6],[10598.9,9786.8]],[[10569.7,9702.9],[10572.0,9706.2],[10577.9,9706.2],[10577.3,9710.4],[10582.5,9714.9],[10585.1,9706.2],[10590.4,9706.8],[10592.8,9701.1],[10585.9,9699.8],[10581.9,9691.0],[10577.8,9693.3],[10578.0,9699.1],[10569.7,9702.9]],[[10561.5,9758.5],[10617.3,9758.5]],[[10562.5,9656.7],[10609.4,9661.5],[10624.1,9655.8],[10626.4,9647.2],[10621.2,9635.9],[10614.2,9631.4],[10602.8,9629.9],[10559.2,9650.9],[10558.6,9654.7]],[[10557.6,9837.5],[10579.2,9877.8],[10589.6,9884.0],[10595.8,9882.1],[10603.2,9870.7],[10600.9,9852.2],[10581.5,9840.7],[10560.6,9835.7],[10557.6,9837.5]],[[10625.4,9771.7],[10538.9,9771.0],[10535.3,9772.8],[10535.3,9784.5],[10541.5,9797.8],[10554.7,9804.4],[10617.6,9804.4],[10630.7,9799.9],[10634.4,9795.5],[10637.6,9786.0],[10636.3,9775.1]],[[10602.2,9731.1],[10624.2,9730.8],[10634.4,9722.4],[10634.9,9696.5],[10624.8,9686.7],[10634.5,9702.1]],[[10624.5,9687.1],[10547.2,9686.8],[10536.3,9696.7],[10534.0,9716.4],[10634.9,9718.3]],[[10496.3,9783.4],[10498.3,9785.3],[10520.9,9763.8],[10505.6,9766.9],[10499.3,9772.8],[10496.3,9783.4]],[[10508.1,9827.2],[10540.9,9829.3],[10540.6,9827.0],[10511.1,9820.2],[10501.2,9810.5],[10495.7,9799.9],[10491.7,9811.6]],[[10541.6,9760.4],[10537.3,9762.7],[10509.8,9761.7],[10496.3,9772.5],[10488.7,9810.6],[10491.7,9818.8],[10501.2,9827.8],[10541.6,9833.8],[10556.0,9840.1],[10575.0,9877.0],[10586.7,9886.2],[10597.1,9884.8],[10606.8,9868.0],[10604.5,9853.3],[10597.2,9845.1],[10580.9,9837.4],[10558.6,9832.1],[10548.8,9824.8],[10513.4,9818.2],[10500.6,9804.1],[10497.3,9794.3],[10501.2,9786.3],[10521.2,9769.6],[10536.3,9766.4],[10541.6,9760.4]],[[10484.2,9685.2],[10486.8,9690.1],[10496.8,9672.6],[10504.9,9665.5],[10519.9,9659.4],[10543.8,9656.4],[10545.2,9652.8],[10517.6,9652.8],[10503.7,9656.6],[10489.8,9665.2],[10485.5,9673.1],[10484.2,9685.2]],[[10537.3,9718.3],[10534.0,9723.9],[10519.3,9724.3],[10499.2,9716.5],[10488.1,9700.2],[10492.0,9684.8],[10497.8,9675.7],[10518.0,9662.8],[10532.4,9660.2],[10559.2,9659.2],[10609.4,9664.5],[10620.1,9662.3],[10627.7,9656.2],[10629.4,9649.8],[10623.8,9634.8],[10615.0,9628.3],[10605.1,9626.5],[10592.0,9630.1],[10560.3,9647.7],[10517.6,9650.0],[10505.1,9653.0],[10488.1,9663.0],[10480.9,9681.4],[10489.4,9715.4],[10503.6,9728.0],[10513.7,9729.7],[10536.3,9726.9],[10537.3,9729.2]],[[10612.4,10356.8],[10568.9,10357.6],[10564.5,10361.2],[10570.0,10369.2],[10611.9,10369.5]],[[10603.6,10342.5],[10567.8,10341.9],[10548.5,10349.4],[10544.2,10354.7],[10543.2,10367.8],[10547.9,10376.2],[10568.3,10385.5]],[[10547.4,10384.9],[10600.8,10386.0],[10614.1,10365.1]],[[10614.1,10361.2],[10601.9,10341.1],[10556.8,10340.3],[10557.3,10344.1]],[[10526.3,11325.6],[10526.3,11305.2],[10508.9,11307.4],[10508.9,11321.9],[10526.3,11325.6]],[[10503.9,11331.4],[10503.1,11333.6],[10508.3,11336.3],[10532.9,11342.3],[10558.3,11342.3],[10559.7,11340.1]],[[10550.3,11339.4],[10569.1,11340.1],[10581.6,11336.7],[10586.4,11329.5],[10588.0,11311.0],[10585.8,11298.6],[10580.7,11293.5],[10539.4,11289.9],[10546.7,11292.8]],[[10518.4,11292.1],[10501.0,11297.9],[10495.2,11306.6],[10495.2,11323.4],[10503.1,11332.9]],[[10633.9,10753.7],[10642.8,10762.5],[10642.8,11213.5],[10637.2,11222.2],[10628.4,11226.6],[10619.6,11224.4],[10612.9,11217.8],[10597.4,11226.6],[10493.4,11226.6],[10481.3,11215.7],[10479.1,11206.9],[10479.1,10766.9],[10484.6,10758.1],[10493.4,10753.7],[10601.8,10753.7],[10608.5,10758.1],[10633.9,10753.7]],[[10621.8,10993.4],[10627.3,10997.8],[10631.7,10996.7],[10630.6,10982.4],[10625.1,10982.4],[10621.8,10993.4]],[[10611.8,10777.8],[10622.9,10784.4],[10634.8,10782.1],[10639.5,10777.8],[10640.6,10761.3]],[[10610.7,10761.3],[10621.8,10753.6],[10632.8,10753.6],[10642.8,10762.4],[10642.8,11213.4],[10637.1,11223.3],[10626.1,11226.6],[10611.8,11216.7]],[[10567.6,10795.4],[10572.0,10799.8],[10587.5,10797.6],[10588.6,10762.4]],[[10567.6,10816.3],[10572.0,10820.7],[10585.3,10820.7],[10589.7,10799.8],[10603.0,10797.6]],[[10567.6,10837.2],[10572.0,10841.6],[10585.3,10841.6],[10589.7,10820.7],[10603.0,10818.5]],[[10567.6,10858.1],[10572.0,10862.5],[10585.3,10862.5],[10589.7,10841.6],[10603.0,10839.4]],[[10567.6,10879.0],[10572.0,10883.4],[10585.3,10883.4],[10589.7,10862.5],[10603.0,10860.3]],[[10567.6,10899.9],[10572.0,10904.3],[10585.3,10904.3],[10589.7,10883.4],[10603.0,10881.2]],[[10567.6,10920.8],[10572.0,10925.2],[10585.3,10925.2],[10589.7,10904.3],[10603.0,10902.1]],[[10567.6,10941.7],[10572.0,10946.1],[10585.3,10946.1],[10589.7,10925.2],[10603.0,10923.0]],[[10567.6,10962.6],[10572.0,10967.0],[10585.3,10967.0],[10589.7,10946.1],[10603.0,10943.9]],[[10572.0,11067.1],[10585.3,11067.1],[10588.6,11062.7],[10587.5,11041.8],[10594.1,11047.3]],[[10567.6,11127.6],[10573.1,11133.1],[10587.5,11130.9],[10588.6,11116.6],[10585.3,11113.3],[10588.6,11106.7],[10588.6,11095.7],[10585.3,11092.4],[10588.6,11085.8],[10588.6,11074.8]],[[10567.6,10762.4],[10566.4,10992.3],[10568.7,11004.4]],[[10551.0,11067.1],[10564.2,11067.1],[10567.6,11062.7],[10566.4,11025.3]],[[10551.0,11133.1],[10564.2,11133.1],[10567.6,11127.6],[10567.6,11116.6],[10564.2,11113.3],[10567.6,11106.7],[10567.6,11095.7],[10564.2,11092.4],[10567.6,11085.8],[10567.6,11074.8]],[[10566.4,10979.1],[10552.1,10979.1],[10548.7,10982.4],[10548.7,10994.5],[10552.1,10998.9],[10564.2,10998.9],[10567.6,10995.6]],[[10601.8,10983.5],[10589.7,10987.9],[10585.3,11008.8],[10572.0,11008.8],[10565.3,11002.2],[10548.7,11004.4],[10548.7,11015.4],[10552.1,11019.8],[10564.2,11019.8],[10567.6,11016.5]],[[10601.8,11004.4],[10589.7,11008.8],[10585.3,11029.7],[10572.0,11029.7],[10565.3,11023.1],[10548.7,11025.3],[10548.7,11036.3],[10552.1,11040.7],[10564.2,11040.7],[10567.6,11037.4]],[[10588.6,11074.8],[10586.4,11072.6],[10567.6,11074.8],[10551.0,11072.6],[10548.7,11074.8],[10551.0,11092.4]],[[10588.6,11161.7],[10586.4,11159.5],[10567.6,11161.7],[10551.0,11159.5],[10548.7,11161.7],[10548.7,11172.7],[10552.1,11177.1],[10564.2,11177.1],[10567.6,11172.7],[10572.0,11177.1]],[[10588.6,11182.6],[10586.4,11180.4],[10567.6,11182.6],[10551.0,11180.4],[10548.7,11182.6],[10548.7,11193.6],[10552.1,11198.0],[10564.2,11198.0],[10567.6,11193.6],[10572.0,11198.0]],[[10567.6,11046.2],[10565.3,11044.0],[10548.7,11046.2],[10548.7,11063.8],[10552.1,11072.6]],[[10546.5,11064.9],[10545.4,11028.6],[10543.2,11026.4],[10545.4,11023.1],[10543.2,11005.5],[10545.4,11002.2],[10543.2,10984.6],[10545.4,10981.3],[10543.2,10963.7],[10545.4,10960.4],[10543.2,10942.8],[10545.4,10939.5],[10544.3,10860.3],[10529.9,10860.3],[10527.7,10862.5],[10529.9,10869.1]],[[10533.3,11165.0],[10532.2,11174.9],[10534.4,11177.1],[10545.4,11174.9],[10544.3,11159.5],[10529.9,11159.5],[10528.4,11165.5],[10532.2,11168.3]],[[10527.7,10810.8],[10531.0,10815.2],[10543.2,10815.2],[10545.4,10798.7],[10529.9,10797.6],[10527.7,10810.8]],[[10527.7,10831.7],[10531.0,10836.1],[10543.2,10836.1],[10545.4,10819.6],[10529.9,10818.5],[10527.7,10831.7]],[[10527.7,10852.6],[10531.0,10857.0],[10543.2,10857.0],[10545.4,10840.5],[10529.9,10839.4],[10527.7,10852.6]],[[10527.7,11062.7],[10527.7,11029.7],[10531.0,11026.4],[10543.2,11026.4]],[[10527.7,11140.8],[10531.0,11156.2],[10543.2,11156.2],[10546.5,11139.7]],[[10527.7,11193.6],[10531.0,11198.0],[10543.2,11198.0],[10545.4,11181.5],[10529.9,11180.4],[10527.7,11193.6]],[[10527.7,11215.6],[10529.9,11201.3],[10565.3,11201.3],[10568.7,11216.7],[10572.0,11218.9]],[[10525.5,10762.4],[10531.0,10760.2],[10545.4,10762.4],[10545.4,10792.1],[10543.2,10794.3],[10528.8,10792.1],[10527.7,10763.5]],[[10506.7,10968.1],[10510.0,10972.5],[10522.2,10972.5],[10524.4,10956.0],[10508.9,10954.9],[10506.7,10968.1]],[[10506.7,10989.0],[10510.0,10993.4],[10522.2,10993.4],[10524.4,10976.9],[10508.9,10975.8],[10506.7,10989.0]],[[10506.7,11009.9],[10510.0,11014.3],[10522.2,11014.3],[10524.4,10997.8],[10508.9,10996.7],[10506.7,11009.9]],[[10506.7,11140.8],[10510.0,11156.2],[10522.2,11156.2],[10525.5,11139.7]],[[10506.7,11172.7],[10510.0,11177.1],[10522.2,11177.1],[10524.4,11160.6],[10508.9,11159.5],[10506.7,11172.7]],[[10506.7,11193.6],[10510.0,11198.0],[10522.2,11198.0],[10524.4,11181.5],[10508.9,11180.4],[10506.7,11193.6]],[[10504.5,11064.9],[10510.0,11067.1],[10525.5,11064.9],[10523.3,11017.6],[10506.7,11019.8],[10506.7,11063.8]],[[10504.5,11110.0],[10510.0,11112.2],[10525.5,11110.0],[10525.5,11093.5],[10506.7,11094.6],[10504.5,11090.2]],[[10487.9,11177.1],[10503.4,11174.9],[10504.5,11115.5],[10502.3,11112.2],[10504.5,11110.0],[10501.2,11092.4]],[[10522.2,10931.8],[10510.0,10931.8],[10506.7,10935.1],[10506.7,10947.2],[10510.0,10951.6],[10524.4,10949.4],[10522.2,10931.8],[10524.4,10928.5],[10522.2,10910.9],[10524.4,10907.6],[10522.2,10890.0],[10524.4,10886.7],[10522.2,10869.1],[10524.4,10865.8],[10522.2,10848.2],[10524.4,10844.9],[10522.2,10827.3],[10524.4,10808.6],[10522.2,10806.4],[10525.5,10762.4],[10495.6,10759.8],[10486.9,10765.5],[10486.0,10780.5],[10489.0,10791.0]],[[10487.9,10816.3],[10503.4,10814.1],[10502.3,10791.0],[10485.7,10793.2],[10485.7,10811.9],[10489.0,10819.6]],[[10487.9,10975.8],[10503.4,10973.6],[10503.4,10850.4],[10501.2,10848.2],[10503.4,10820.7],[10487.9,10819.6],[10485.7,10842.7],[10489.0,10848.2],[10501.2,10848.2]],[[10489.0,10848.2],[10485.7,10852.6],[10485.7,10971.4],[10489.0,10979.1]],[[10504.5,11090.2],[10501.2,11037.4],[10503.4,11034.1],[10502.3,10979.1],[10485.7,10981.3],[10485.7,11002.2],[10489.0,11007.7]],[[10501.2,11007.7],[10489.0,11007.7],[10485.7,11011.0],[10485.7,11031.9],[10489.0,11037.4],[10501.2,11037.4]],[[10588.6,11140.8],[10586.4,11138.6],[10567.6,11140.8],[10487.9,11138.6],[10485.7,11140.8],[10485.7,11172.7],[10489.0,11180.4]],[[10487.9,11198.0],[10503.4,11195.8],[10502.3,11180.4],[10485.7,11182.6],[10487.3,11196.9],[10489.0,11201.3]],[[10525.5,11216.7],[10523.3,11201.3],[10487.9,11201.3],[10485.7,11203.5],[10485.7,11210.1],[10492.3,11218.9],[10523.3,11218.9],[10527.7,11215.6],[10531.0,11218.9],[10565.3,11218.9],[10568.7,11216.7]],[[10572.0,11218.9],[10589.7,11216.7],[10599.6,11218.9],[10603.0,11215.6],[10604.1,11181.5],[10588.6,11182.6]],[[10603.0,11138.6],[10604.1,10764.6],[10595.7,10760.1],[10545.4,10762.4]],[[10492.3,11226.6],[10599.6,11226.6],[10611.8,11216.7],[10611.8,10777.8],[10610.7,10761.3],[10600.7,10753.6],[10491.2,10753.6],[10479.6,10765.7],[10479.1,11212.3]],[[8180.0,10262.9],[8180.0,8825.4]],[[8139.3,8825.4],[8139.3,10261.1]],[[8702.6,6037.0],[8702.6,6601.0]],[[9290.0,4720.0],[9290.0,4570.0]],[[9290.0,4570.0],[8940.0,4570.0]],[[8890.0,4520.0],[8893.8,4539.1],[8904.6,4555.4],[8920.9,4566.2],[8940.0,4570.0]],[[8890.0,3651.7],[8890.0,3480.0]],[[8890.0,4293.8],[8890.0,3676.3]],[[8890.0,4520.0],[8890.0,4318.3]],[[8940.0,3430.0],[8920.5,3433.9],[8904.6,3444.6],[8893.9,3460.5],[8890.0,3480.0]],[[8940.0,3430.0],[9290.0,3430.0]],[[9290.0,3430.0],[9290.0,3280.0]],[[9390.0,3380.0],[8810.0,3380.0]],[[8810.0,4620.0],[9390.0,4620.0]],[[9390.0,4620.0],[9390.0,3380.0]],[[9340.0,3480.0],[9340.0,4520.0]],[[9290.0,4570.0],[9309.1,4566.2],[9325.4,4555.4],[9336.2,4539.1],[9340.0,4520.0]],[[8890.0,4520.0],[8893.9,4539.5],[8904.6,4555.4],[8920.5,4566.1],[8940.0,4570.0]],[[8940.0,3430.0],[8920.9,3433.8],[8904.6,3444.6],[8893.8,3460.9],[8890.0,3480.0]],[[9340.0,3480.0],[9336.1,3460.5],[9325.4,3444.6],[9309.5,3433.9],[9290.0,3430.0]],[[4149.6,1160.0],[4149.6,1742.0]],[[4750.0,1160.0],[4149.6,1160.0]],[[4150.0,1760.0],[6212.0,1760.0]],[[6212.0,1760.0],[6212.0,1160.0]],[[7960.0,1760.0],[8580.0,1760.0]],[[7960.0,1160.0],[7960.0,1760.0]],[[6212.0,1760.0],[7960.0,1760.0]],[[8950.0,3652.4],[8950.0,3490.0]],[[8950.0,4294.4],[8950.0,3675.6]],[[8950.0,4510.0],[8950.0,4317.7]],[[9280.0,4510.0],[8943.9,4510.0]],[[9280.0,3490.0],[9280.0,4515.1]],[[8944.9,3490.0],[9285.1,3490.0]],[[9339.9,3480.0],[9336.1,3460.9],[9325.3,3444.7],[9309.1,3433.9],[9290.0,3430.1]],[[8940.0,3430.1],[8920.6,3434.0],[8904.7,3444.7],[8894.0,3460.6],[8890.1,3480.0]],[[9290.0,4569.9],[9309.4,4566.0],[9325.3,4555.3],[9336.0,4539.4],[9339.9,4520.0]],[[8890.1,4520.0],[8893.9,4539.1],[8904.7,4555.3],[8920.9,4566.1],[8940.0,4569.9]],[[9339.9,3480.0],[9336.1,3460.9],[9325.3,3444.7],[9309.1,3433.9],[9290.0,3430.1]],[[9339.7,3480.0],[9335.8,3460.6],[9325.2,3444.8],[9309.4,3434.2],[9290.0,3430.3]],[[8940.0,3430.1],[8920.6,3434.0],[8904.7,3444.7],[8894.0,3460.6],[8890.1,3480.0]],[[8940.0,3430.3],[8921.0,3434.1],[8904.8,3444.8],[8894.1,3461.0],[8890.3,3480.0]],[[9290.0,4569.7],[9309.0,4565.9],[9325.2,4555.2],[9335.9,4539.0],[9339.7,4520.0]],[[9290.0,4569.9],[9309.4,4566.0],[9325.3,4555.3],[9336.0,4539.4],[9339.9,4520.0]],[[8890.3,4520.0],[8894.1,4539.0],[8904.8,4555.2],[8921.0,4565.9],[8940.0,4569.7]],[[8890.1,4520.0],[8893.9,4539.1],[8904.7,4555.3],[8920.9,4566.1],[8940.0,4569.9]],[[9290.0,3430.3],[8940.0,3430.3]],[[9339.7,3480.0],[9335.8,3460.6],[9325.2,3444.8],[9309.4,3434.2],[9290.0,3430.3]],[[9339.4,3480.0],[9335.6,3461.1],[9324.9,3445.1],[9308.9,3434.4],[9290.0,3430.6]],[[8940.0,3430.3],[8921.0,3434.1],[8904.8,3444.8],[8894.1,3461.0],[8890.3,3480.0]],[[8940.0,3430.6],[8920.8,3434.5],[8905.1,3445.1],[8894.5,3460.8],[8890.6,3480.0]],[[9339.7,4520.0],[9339.7,3480.0]],[[8890.3,3480.0],[8890.3,3651.7]],[[8890.3,3676.3],[8890.3,4293.8]],[[8890.3,4318.3],[8890.3,4520.0]],[[9290.0,4569.4],[9309.2,4565.5],[9324.9,4554.9],[9335.5,4539.2],[9339.4,4520.0]],[[9290.0,4569.7],[9309.0,4565.9],[9325.2,4555.2],[9335.9,4539.0],[9339.7,4520.0]],[[8890.6,4520.0],[8894.4,4538.9],[8905.1,4554.9],[8921.1,4565.6],[8940.0,4569.4]],[[8890.3,4520.0],[8894.1,4539.0],[8904.8,4555.2],[8921.0,4565.9],[8940.0,4569.7]],[[8940.0,4569.7],[9290.0,4569.7]],[[9289.0,4550.3],[8940.8,4550.3]],[[8909.7,3651.9],[8909.7,3481.0]],[[8909.7,4294.0],[8909.7,3676.1]],[[8909.7,4519.2],[8909.7,4318.1]],[[8941.0,3449.7],[9289.0,3449.7]],[[9320.3,3481.0],[9320.3,4519.0]],[[9290.0,3430.6],[8940.0,3430.6]],[[9339.4,3480.0],[9335.6,3461.1],[9324.9,3445.1],[9308.9,3434.4],[9290.0,3430.6]],[[9338.9,3480.0],[9335.1,3461.0],[9324.6,3445.4],[9309.0,3434.9],[9290.0,3431.1]],[[8940.0,3430.6],[8920.8,3434.5],[8905.1,3445.1],[8894.5,3460.8],[8890.6,3480.0]],[[8940.0,3431.1],[8921.3,3434.8],[8905.4,3445.4],[8894.8,3461.3],[8891.1,3480.0]],[[9339.4,4520.0],[9339.4,3480.0]],[[8890.6,3480.0],[8890.6,3651.7]],[[8890.6,3676.3],[8890.6,4293.8]],[[8890.6,4318.3],[8890.6,4520.0]],[[9290.0,4568.9],[9308.7,4565.2],[9324.6,4554.6],[9335.2,4538.7],[9338.9,4520.0]],[[9290.0,4569.4],[9309.2,4565.5],[9324.9,4554.9],[9335.5,4539.2],[9339.4,4520.0]],[[8891.1,4520.0],[8894.8,4538.7],[8905.4,4554.6],[8921.3,4565.2],[8940.0,4568.9]],[[8890.6,4520.0],[8894.4,4538.9],[8905.1,4554.9],[8921.1,4565.6],[8940.0,4569.4]],[[8940.0,4569.4],[9290.0,4569.4]],[[9330.0,3480.0],[9326.9,3464.4],[9318.3,3451.7],[9305.6,3443.1],[9290.0,3440.0]],[[8940.0,3440.0],[8924.4,3443.1],[8911.7,3451.7],[8903.1,3464.4],[8900.0,3480.0]],[[9290.0,4560.0],[9305.6,4556.9],[9318.3,4548.3],[9326.9,4535.6],[9330.0,4520.0]],[[8900.0,4520.0],[8903.0,4535.3],[8911.7,4548.3],[8924.7,4557.0],[8940.0,4560.0]],[[9290.0,3431.1],[8940.0,3431.1]],[[9338.9,3480.0],[9335.1,3461.0],[9324.6,3445.4],[9309.0,3434.9],[9290.0,3431.1]],[[9338.4,3480.0],[9334.6,3461.2],[9324.2,3445.8],[9308.8,3435.4],[9290.0,3431.6]],[[8940.0,3431.1],[8921.3,3434.8],[8905.4,3445.4],[8894.8,3461.3],[8891.1,3480.0]],[[8940.0,3431.6],[8921.5,3435.3],[8905.8,3445.8],[8895.3,3461.5],[8891.6,3480.0]],[[9338.9,4520.0],[9338.9,3480.0]],[[8891.1,3480.0],[8891.1,3651.7]],[[8891.1,3676.3],[8891.1,4293.8]],[[8891.1,4318.3],[8891.1,4520.0]],[[9290.0,4568.4],[9308.5,4564.7],[9324.2,4554.2],[9334.7,4538.5],[9338.4,4520.0]],[[9290.0,4568.9],[9308.7,4565.2],[9324.6,4554.6],[9335.2,4538.7],[9338.9,4520.0]],[[8891.6,4520.0],[8895.4,4538.8],[8905.8,4554.2],[8921.2,4564.6],[8940.0,4568.4]],[[8891.1,4520.0],[8894.8,4538.7],[8905.4,4554.6],[8921.3,4565.2],[8940.0,4568.9]],[[8940.0,4568.9],[9290.0,4568.9]],[[9290.0,3431.6],[8940.0,3431.6]],[[9338.4,3480.0],[9334.6,3461.2],[9324.2,3445.8],[9308.8,3435.4],[9290.0,3431.6]],[[9337.7,3480.0],[9333.9,3461.4],[9323.7,3446.3],[9308.6,3436.1],[9290.0,3432.3]],[[8940.0,3431.6],[8921.5,3435.3],[8905.8,3445.8],[8895.3,3461.5],[8891.6,3480.0]],[[8940.0,3432.3],[8921.8,3436.0],[8906.3,3446.3],[8896.0,3461.8],[8892.3,3480.0]],[[9338.4,4520.0],[9338.4,3480.0]],[[8891.6,3480.0],[8891.6,3651.7]],[[8891.6,3676.2],[8891.6,4293.8]],[[8891.6,4318.3],[8891.6,4520.0]],[[9290.0,4567.7],[9308.2,4564.0],[9323.7,4553.7],[9334.0,4538.2],[9337.7,4520.0]],[[9290.0,4568.4],[9308.5,4564.7],[9324.2,4554.2],[9334.7,4538.5],[9338.4,4520.0]],[[8892.3,4520.0],[8896.1,4538.6],[8906.3,4553.7],[8921.4,4563.9],[8940.0,4567.7]],[[8891.6,4520.0],[8895.4,4538.8],[8905.8,4554.2],[8921.2,4564.6],[8940.0,4568.4]],[[8940.0,4568.4],[9290.0,4568.4]],[[9289.1,4551.3],[8940.7,4551.3]],[[8908.7,3651.9],[8908.7,3480.9]],[[8908.7,4294.0],[8908.7,3676.1]],[[8908.7,4519.3],[8908.7,4318.1]],[[8940.9,3448.7],[9289.1,3448.7]],[[9321.3,3480.9],[9321.3,4519.1]],[[9290.0,3432.3],[8940.0,3432.3]],[[9337.7,3480.0],[9333.9,3461.4],[9323.7,3446.3],[9308.6,3436.1],[9290.0,3432.3]],[[9336.9,3480.0],[9333.2,3461.8],[9323.1,3446.9],[9308.2,3436.8],[9290.0,3433.1]],[[8940.0,3432.3],[8921.8,3436.0],[8906.3,3446.3],[8896.0,3461.8],[8892.3,3480.0]],[[8940.0,3433.1],[8922.1,3436.7],[8906.9,3446.9],[8896.7,3462.1],[8893.1,3480.0]],[[9337.7,4520.0],[9337.7,3480.0]],[[8892.3,3480.0],[8892.3,3651.7]],[[8892.3,3676.2],[8892.3,4293.8]],[[8892.3,4318.3],[8892.3,4520.0]],[[9290.0,4566.9],[9307.9,4563.3],[9323.1,4553.1],[9333.3,4537.9],[9336.9,4520.0]],[[9290.0,4567.7],[9308.2,4564.0],[9323.7,4553.7],[9334.0,4538.2],[9337.7,4520.0]],[[8893.1,4520.0],[8896.8,4538.2],[8906.9,4553.1],[8921.8,4563.2],[8940.0,4566.9]],[[8892.3,4520.0],[8896.1,4538.6],[8906.3,4553.7],[8921.4,4563.9],[8940.0,4567.7]],[[8940.0,4567.7],[9290.0,4567.7]],[[9290.0,3433.1],[8940.0,3433.1]],[[9336.9,3480.0],[9333.2,3461.8],[9323.1,3446.9],[9308.2,3436.8],[9290.0,3433.1]],[[9336.0,3480.0],[9332.4,3462.1],[9322.5,3447.5],[9307.9,3437.6],[9290.0,3434.0]],[[8940.0,3433.1],[8922.1,3436.7],[8906.9,3446.9],[8896.7,3462.1],[8893.1,3480.0]],[[8940.0,3434.0],[8922.4,3437.5],[8907.5,3447.5],[8897.5,3462.4],[8894.0,3480.0]],[[9336.9,4520.0],[9336.9,3480.0]],[[8893.1,3480.0],[8893.1,3651.7]],[[8893.1,3676.2],[8893.1,4293.8]],[[8893.1,4318.3],[8893.1,4520.0]],[[9290.0,4566.0],[9307.6,4562.5],[9322.5,4552.5],[9332.5,4537.6],[9336.0,4520.0]],[[9290.0,4566.9],[9307.9,4563.3],[9323.1,4553.1],[9333.3,4537.9],[9336.9,4520.0]],[[8894.0,4520.0],[8897.6,4537.9],[8907.5,4552.5],[8922.1,4562.4],[8940.0,4566.0]],[[8893.1,4520.0],[8896.8,4538.2],[8906.9,4553.1],[8921.8,4563.2],[8940.0,4566.9]],[[8940.0,4566.9],[9290.0,4566.9]],[[9289.3,4552.9],[8940.6,4552.9]],[[8907.1,3651.9],[8907.1,3480.7]],[[8907.1,4293.9],[8907.1,3676.1]],[[8907.1,4519.4],[8907.1,4318.1]],[[8940.7,3447.1],[9289.3,3447.1]],[[9322.9,3480.7],[9322.9,4519.3]],[[9290.0,3434.0],[8940.0,3434.0]],[[9336.0,3480.0],[9332.4,3462.1],[9322.5,3447.5],[9307.9,3437.6],[9290.0,3434.0]],[[9335.0,3480.0],[9331.5,3462.5],[9321.8,3448.2],[9307.5,3438.5],[9290.0,3435.0]],[[8940.0,3434.0],[8922.4,3437.5],[8907.5,3447.5],[8897.5,3462.4],[8894.0,3480.0]],[[8940.0,3435.0],[8922.5,3438.5],[8908.2,3448.2],[8898.5,3462.5],[8895.0,3480.0]],[[9336.0,4520.0],[9336.0,3480.0]],[[8894.0,3480.0],[8894.0,3651.7]],[[8894.0,3676.2],[8894.0,4293.8]],[[8894.0,4318.3],[8894.0,4520.0]],[[9290.0,4565.0],[9307.2,4561.6],[9321.8,4551.8],[9331.6,4537.2],[9335.0,4520.0]],[[9290.0,4566.0],[9307.6,4562.5],[9322.5,4552.5],[9332.5,4537.6],[9336.0,4520.0]],[[8895.0,4520.0],[8898.4,4537.2],[8908.2,4551.8],[8922.8,4561.6],[8940.0,4565.0]],[[8894.0,4520.0],[8897.6,4537.9],[8907.5,4552.5],[8922.1,4562.4],[8940.0,4566.0]],[[8940.0,4566.0],[9290.0,4566.0]],[[9290.0,3435.0],[8940.0,3435.0]],[[9335.0,3480.0],[9331.6,3462.8],[9321.8,3448.2],[9307.2,3438.4],[9290.0,3435.0]],[[9334.0,3480.0],[9330.5,3462.9],[9321.1,3448.9],[9307.1,3439.5],[9290.0,3436.0]],[[8940.0,3435.0],[8922.5,3438.5],[8908.2,3448.2],[8898.5,3462.5],[8895.0,3480.0]],[[8940.0,3436.0],[8922.9,3439.5],[8908.9,3448.9],[8899.5,3462.9],[8896.0,3480.0]],[[9335.0,4520.0],[9335.0,3480.0]],[[8895.0,3480.0],[8895.0,3651.8]],[[8895.0,3676.2],[8895.0,4293.8]],[[8895.0,4318.3],[8895.0,4520.0]],[[9290.0,4564.0],[9307.1,4560.5],[9321.1,4551.1],[9330.5,4537.1],[9334.0,4520.0]],[[9290.0,4565.0],[9307.2,4561.6],[9321.8,4551.8],[9331.6,4537.2],[9335.0,4520.0]],[[8896.0,4520.0],[8899.4,4536.8],[8908.9,4551.1],[8923.2,4560.6],[8940.0,4564.0]],[[8895.0,4520.0],[8898.4,4537.2],[8908.2,4551.8],[8922.8,4561.6],[8940.0,4565.0]],[[8940.0,4565.0],[9290.0,4565.0]],[[9289.5,4555.0],[8940.4,4555.0]],[[8905.0,3651.9],[8905.0,3480.5]],[[8905.0,4293.9],[8905.0,3676.1]],[[8905.0,4519.6],[8905.0,4318.2]],[[8940.5,3445.0],[9289.5,3445.0]],[[9325.0,3480.5],[9325.0,4519.5]],[[9290.0,3436.0],[8940.0,3436.0]],[[9334.0,3480.0],[9330.6,3463.2],[9321.1,3448.9],[9306.8,3439.4],[9290.0,3436.0]],[[9332.9,3480.0],[9329.5,3463.3],[9320.3,3449.7],[9306.7,3440.5],[9290.0,3437.1]],[[8940.0,3436.0],[8922.9,3439.5],[8908.9,3448.9],[8899.5,3462.9],[8896.0,3480.0]],[[8940.0,3437.1],[8923.3,3440.5],[8909.7,3449.7],[8900.5,3463.3],[8897.1,3480.0]],[[9334.0,4520.0],[9334.0,3480.0]],[[8896.0,3480.0],[8896.0,3651.8]],[[8896.0,3676.2],[8896.0,4293.8]],[[8896.0,4318.3],[8896.0,4520.0]],[[9290.0,4562.9],[9306.4,4559.6],[9320.3,4550.3],[9329.6,4536.4],[9332.9,4520.0]],[[9290.0,4564.0],[9307.1,4560.5],[9321.1,4551.1],[9330.5,4537.1],[9334.0,4520.0]],[[8897.1,4520.0],[8900.5,4536.7],[8909.7,4550.3],[8923.3,4559.5],[8940.0,4562.9]],[[8896.0,4520.0],[8899.4,4536.8],[8908.9,4551.1],[8923.2,4560.6],[8940.0,4564.0]],[[8940.0,4564.0],[9290.0,4564.0]],[[9290.0,3437.1],[8940.0,3437.1]],[[9332.9,3480.0],[9329.5,3463.3],[9320.3,3449.7],[9306.7,3440.5],[9290.0,3437.1]],[[9331.7,3480.0],[9328.6,3464.0],[9319.5,3450.5],[9306.0,3441.4],[9290.0,3438.3]],[[8940.0,3437.1],[8923.3,3440.5],[8909.7,3449.7],[8900.5,3463.3],[8897.1,3480.0]],[[8940.0,3438.3],[8923.8,3441.5],[8910.5,3450.5],[8901.5,3463.8],[8898.3,3480.0]],[[9332.9,4520.0],[9332.9,3480.0]],[[8897.1,3480.0],[8897.1,3651.8]],[[8897.1,3676.2],[8897.1,4293.8]],[[8897.1,4318.3],[8897.1,4520.0]],[[9290.0,4561.7],[9306.2,4558.5],[9319.5,4549.5],[9328.5,4536.2],[9331.7,4520.0]],[[9290.0,4562.9],[9306.4,4559.6],[9320.3,4550.3],[9329.6,4536.4],[9332.9,4520.0]],[[8898.3,4520.0],[8901.4,4536.0],[8910.5,4549.5],[8924.0,4558.6],[8940.0,4561.7]],[[8897.1,4520.0],[8900.5,4536.7],[8909.7,4550.3],[8923.3,4559.5],[8940.0,4562.9]],[[8940.0,4562.9],[9290.0,4562.9]],[[9289.7,4557.4],[8940.2,4557.4]],[[8940.0,4560.0],[9290.0,4560.0]],[[8902.6,3651.8],[8902.6,3480.3]],[[8902.6,4293.9],[8902.6,3676.1]],[[8902.6,4519.8],[8902.6,4318.2]],[[8900.0,3480.0],[8900.0,3651.8]],[[8900.0,3676.2],[8900.0,4293.9]],[[8900.0,4318.2],[8900.0,4520.0]],[[8940.3,3442.6],[9289.7,3442.6]],[[9290.0,3440.0],[8940.0,3440.0]],[[9327.4,3480.3],[9327.4,4519.7]],[[9330.0,4520.0],[9330.0,3480.0]],[[9290.0,3438.3],[8940.0,3438.3]],[[8940.0,3439.4],[9290.0,3439.4]],[[9331.7,3480.0],[9328.6,3464.0],[9319.5,3450.5],[9306.0,3441.4],[9290.0,3438.3]],[[9330.6,3480.0],[9327.4,3464.2],[9318.7,3451.3],[9305.8,3442.6],[9290.0,3439.4]],[[8940.0,3438.3],[8923.8,3441.5],[8910.5,3450.5],[8901.5,3463.8],[8898.3,3480.0]],[[8940.0,3439.4],[8924.2,3442.6],[8911.3,3451.3],[8902.6,3464.2],[8899.4,3480.0]],[[9330.6,3480.0],[9330.6,4520.0]],[[9331.7,4520.0],[9331.7,3480.0]],[[8898.3,3480.0],[8898.3,3651.8]],[[8898.3,3676.2],[8898.3,4293.9]],[[8898.3,4318.2],[8898.3,4520.0]],[[8899.4,3651.8],[8899.4,3480.0]],[[8899.4,4293.9],[8899.4,3676.2]],[[8899.4,4520.0],[8899.4,4318.2]],[[9290.0,4560.6],[9305.8,4557.4],[9318.7,4548.7],[9327.4,4535.8],[9330.6,4520.0]],[[9290.0,4561.7],[9306.2,4558.5],[9319.5,4549.5],[9328.5,4536.2],[9331.7,4520.0]],[[8899.4,4520.0],[8902.5,4535.5],[8911.3,4548.7],[8924.5,4557.5],[8940.0,4560.6]],[[8898.3,4520.0],[8901.4,4536.0],[8910.5,4549.5],[8924.0,4558.6],[8940.0,4561.7]],[[9290.0,4560.6],[8940.0,4560.6]],[[8940.0,4561.7],[9290.0,4561.7]],[[9330.0,4520.0],[9326.8,4535.6],[9317.9,4548.7],[9304.5,4557.3],[9290.0,4560.0]],[[8940.0,4560.0],[8924.4,4556.8],[8911.3,4547.9],[8902.7,4534.5],[8900.0,4520.0]],[[8900.0,3480.0],[8903.2,3464.4],[8912.1,3451.3],[8925.5,3442.7],[8940.0,3440.0]],[[9290.0,3440.0],[9305.6,3443.2],[9318.7,3452.1],[9327.3,3465.5],[9330.0,3480.0]],[[9340.0,3480.0],[9336.1,3460.5],[9324.8,3444.1],[9308.1,3433.4],[9290.0,3430.0]],[[8940.0,3430.0],[8920.5,3433.9],[8904.1,3445.2],[8893.4,3461.9],[8890.0,3480.0]],[[8890.0,4520.0],[8893.9,4539.5],[8905.2,4555.9],[8921.9,4566.6],[8940.0,4570.0]],[[9290.0,4570.0],[9309.5,4566.1],[9325.9,4554.8],[9336.6,4538.1],[9340.0,4520.0]],[[14510.0,3430.0],[14510.0,3570.6]],[[14510.0,3607.3],[14510.0,3780.0]],[[14230.0,3430.0],[14516.1,3430.0]],[[14230.0,3780.0],[14230.0,3424.9]],[[14515.1,3780.0],[14224.9,3780.0]],[[14221.0,3389.7],[14519.2,3389.7]],[[14550.3,3420.8],[14550.3,3570.6]],[[14550.3,3607.3],[14550.3,3789.0]],[[14519.0,3820.3],[14221.0,3820.3]],[[14189.7,3789.0],[14189.7,3421.0]],[[14220.9,3388.7],[14519.3,3388.7]],[[14551.3,3420.7],[14551.3,3570.6]],[[14551.3,3607.3],[14551.3,3789.1]],[[14519.1,3821.3],[14220.9,3821.3]],[[14188.7,3789.1],[14188.7,3420.9]],[[14220.7,3387.1],[14519.4,3387.1]],[[14552.9,3420.6],[14552.9,3570.6]],[[14552.9,3607.3],[14552.9,3789.3]],[[14519.3,3822.9],[14220.7,3822.9]],[[14187.1,3789.3],[14187.1,3420.7]],[[14220.5,3385.0],[14519.6,3385.0]],[[14555.0,3420.4],[14555.0,3570.6]],[[14555.0,3607.3],[14555.0,3789.5]],[[14519.5,3825.0],[14220.5,3825.0]],[[14185.0,3789.5],[14185.0,3420.5]],[[14220.3,3382.6],[14519.8,3382.6]],[[14557.4,3420.2],[14557.4,3570.6]],[[14557.4,3607.3],[14557.4,3789.7]],[[14519.7,3827.4],[14220.3,3827.4]],[[14182.6,3789.7],[14182.6,3420.3]],[[14120.0,3280.0],[14120.0,4630.0]],[[14120.0,4630.0],[14720.0,4630.0]],[[14220.0,3380.0],[14204.4,3383.1],[14191.7,3391.7],[14183.1,3404.4],[14180.0,3420.0]],[[14220.0,3380.0],[14520.0,3380.0]],[[14560.0,3420.0],[14556.9,3404.4],[14548.3,3391.7],[14535.6,3383.1],[14520.0,3380.0]],[[14560.0,3420.0],[14560.0,3570.6]],[[14560.0,3607.3],[14560.0,3790.0]],[[14520.0,3830.0],[14535.6,3826.9],[14548.3,3818.3],[14556.9,3805.6],[14560.0,3790.0]],[[14520.0,3830.0],[14220.0,3830.0]],[[14180.0,3790.0],[14183.1,3805.6],[14191.7,3818.3],[14204.4,3826.9],[14220.0,3830.0]],[[14180.0,3790.0],[14180.0,3420.0]],[[14180.0,3420.0],[14183.2,3404.4],[14192.1,3391.3],[14205.5,3382.7],[14220.0,3380.0]],[[14520.0,3380.0],[14535.6,3383.2],[14548.7,3392.1],[14557.3,3405.5],[14560.0,3420.0]],[[14560.0,3790.0],[14556.8,3805.6],[14547.9,3818.7],[14534.5,3827.3],[14520.0,3830.0]],[[14220.0,3830.0],[14204.4,3826.8],[14191.3,3817.9],[14182.7,3804.5],[14180.0,3790.0]],[[12459.9,1160.0],[12459.9,2568.7]],[[13059.9,2568.7],[13059.9,1159.7]],[[13059.9,1159.7],[12480.0,1159.7]],[[8799.3,6223.6],[8804.0,6220.9],[8804.0,6066.0],[8788.9,6065.1],[8788.9,6220.9],[8799.3,6223.6]],[[8833.0,6223.6],[8837.7,6220.9],[8837.7,6066.0],[8823.7,6065.1],[8823.7,6221.8],[8833.0,6223.6]],[[8866.7,6223.6],[8871.3,6220.9],[8871.3,6065.1],[8857.4,6065.1],[8857.4,6220.9],[8866.7,6223.6]],[[8901.6,6223.6],[8906.2,6220.9],[8906.2,6066.0],[8891.1,6065.1],[8891.1,6220.9],[8901.6,6223.6]],[[8935.2,6223.6],[8939.9,6220.9],[8939.9,6065.1],[8926.0,6065.1],[8926.0,6221.8],[8935.2,6223.6]],[[8970.1,6223.6],[8974.8,6220.1],[8974.8,6066.0],[8959.6,6065.1],[8959.6,6220.9],[8970.1,6223.6]],[[9003.8,6223.6],[9008.4,6220.9],[9008.4,6066.0],[8994.5,6065.1],[8994.5,6221.8],[9003.8,6223.6]],[[9037.5,6223.6],[9042.1,6220.9],[9042.1,6065.1],[9028.2,6065.1],[9028.2,6221.8],[9037.5,6223.6]],[[9072.4,6223.6],[9077.0,6220.9],[9077.0,6066.0],[9061.9,6065.1],[9061.9,6220.9],[9072.4,6223.6]],[[9106.0,6223.6],[9110.7,6220.9],[9110.7,6066.0],[9096.8,6065.1],[9096.8,6221.8],[9106.0,6223.6]],[[8743.5,6229.7],[9152.5,6229.3]],[[8745.9,6232.4],[9153.7,6232.4]],[[8799.3,6400.8],[8804.0,6398.1],[8804.0,6239.5],[8788.9,6238.6],[8788.9,6398.1],[8799.3,6400.8]],[[8833.0,6400.8],[8837.7,6398.1],[8837.7,6239.5],[8823.7,6238.6],[8823.7,6399.0],[8833.0,6400.8]],[[8866.7,6400.8],[8871.3,6398.1],[8871.3,6238.6],[8857.4,6238.6],[8857.4,6398.1],[8866.7,6400.8]],[[8901.6,6400.8],[8906.2,6398.1],[8906.2,6239.5],[8891.1,6238.6],[8891.1,6398.1],[8901.6,6400.8]],[[8939.9,6398.1],[8939.9,6238.6]],[[8926.0,6238.6],[8926.0,6399.0]],[[8974.8,6397.2],[8974.8,6239.5]],[[8959.6,6238.6],[8959.6,6398.1]],[[9003.8,6400.8],[9008.4,6398.1],[9008.4,6239.5],[8994.5,6238.6],[8994.5,6399.0],[9003.8,6400.8]],[[9037.5,6400.8],[9042.1,6398.1],[9042.1,6238.6],[9028.2,6238.6],[9028.2,6399.0],[9037.5,6400.8]],[[9072.4,6400.8],[9077.0,6398.1],[9077.0,6239.5],[9061.9,6238.6],[9061.9,6398.1],[9072.4,6400.8]],[[9106.0,6400.8],[9110.7,6398.1],[9110.7,6239.5],[9096.8,6238.6],[9096.8,6399.0],[9106.0,6400.8]],[[8954.8,6406.9],[9152.5,6406.7]],[[8743.5,6407.1],[8941.7,6406.9]],[[9153.9,6231.4],[8742.9,6231.4]],[[3558.4,2656.1],[3597.3,2648.3],[3629.1,2626.8],[3650.5,2595.0],[3658.4,2556.1]],[[3658.4,2556.1],[3650.5,2517.2],[3629.1,2485.4],[3597.3,2464.0],[3558.4,2456.1]],[[3558.4,2456.1],[3519.5,2464.0],[3487.7,2485.4],[3466.3,2517.2],[3458.4,2556.1]],[[3458.4,2556.1],[3466.3,2595.0],[3487.7,2626.8],[3519.5,2648.3],[3558.4,2656.1]],[[9193.9,6019.0],[8702.9,6019.0]],[[8702.9,6019.0],[8702.9,6619.0]],[[9193.9,6619.0],[9193.9,6019.0]],[[8742.9,6409.0],[8742.9,6059.0]],[[8742.9,6059.0],[9153.9,6059.0]],[[9153.9,6059.0],[9153.9,6409.0]],[[9153.9,6409.0],[8955.7,6409.0]],[[8940.4,6409.0],[8742.9,6409.0]],[[10332.3,5669.0],[9332.3,5669.0]],[[9332.3,5669.0],[9332.3,6269.0]],[[3390.0,10268.5],[3390.0,9619.5]],[[3564.0,2680.0],[3564.0,3680.0]],[[360.2,9117.3],[339.6,9119.0],[336.1,9122.4],[336.1,9342.2],[341.3,9345.9],[356.8,9343.9],[363.6,9354.2],[447.9,9354.2],[451.4,9350.8],[451.4,9161.6],[447.4,9114.3],[444.5,9110.4],[365.4,9110.4],[360.2,9117.3]],[[331.0,10240.5],[331.0,10284.8],[333.8,10296.9],[342.1,10320.0],[355.1,10340.9],[372.5,10360.0],[395.2,10376.6],[420.8,10388.3],[444.5,10393.9],[473.4,10394.3],[501.8,10388.7],[522.0,10380.7],[546.5,10365.4],[567.3,10345.4],[583.4,10321.6],[591.9,10301.8],[598.4,10273.9],[598.5,10248.5],[591.7,10220.2],[579.0,10193.8],[566.1,10176.1],[550.5,10160.6],[526.2,10144.0],[506.0,10135.1],[477.4,10128.3],[447.9,10127.5],[428.8,10131.2],[408.6,10138.6],[384.0,10153.2],[367.9,10167.3],[350.2,10189.7],[337.6,10215.2],[331.0,10240.5]],[[496.1,9589.4],[490.9,9580.9],[430.7,9580.9],[429.0,9589.4],[425.6,9591.1],[425.6,9943.9],[429.0,9957.3],[490.9,9959.2],[496.1,9952.4],[515.8,9959.8],[755.9,9957.5],[766.2,9938.8],[766.2,9811.0],[762.7,9804.1],[762.7,9736.0],[766.2,9730.8],[766.2,9603.0],[760.6,9586.5],[750.7,9579.2],[523.6,9579.2],[506.8,9580.7],[496.1,9589.4]],[[790.3,9311.6],[718.6,9082.1],[710.9,9080.7],[555.8,9128.1],[544.3,9134.3],[614.8,9371.2],[786.8,9320.1],[790.3,9311.6]],[[774.8,9098.5],[766.2,9101.9],[768.9,9118.2],[824.7,9303.0],[830.8,9303.6],[835.9,9299.6],[836.6,9293.2],[774.8,9098.5]],[[671.6,10160.4],[664.7,10160.4],[657.8,10151.8],[649.2,10155.3],[649.2,10165.5],[655.4,10168.9],[665.2,10167.6],[671.6,10160.4]],[[681.2,10115.7],[681.9,10112.6],[676.7,10112.6],[664.7,10124.6],[664.7,10138.2],[676.7,10145.0],[680.2,10133.1],[678.4,10119.5],[681.2,10115.7]],[[745.5,10047.9],[737.0,10047.9],[703.8,10076.4],[705.2,10096.0],[723.1,10112.8],[738.2,10110.6],[764.9,10087.3],[769.0,10080.4],[769.6,10076.8],[762.0,10063.9],[745.5,10047.9]],[[403.2,9337.1],[398.0,9342.2],[374.0,9342.2],[370.5,9338.8],[360.2,9347.4]],[[399.8,9117.3],[360.2,9117.3],[339.5,9119.0],[336.1,9122.4],[336.1,9342.2],[339.5,9345.6],[356.8,9343.9]],[[427.3,9945.6],[432.4,9942.2],[434.2,9596.2],[429.0,9589.4]],[[401.5,9165.0],[403.2,9337.1],[406.6,9343.9],[439.3,9343.9],[441.9,9338.8],[444.5,9255.3],[441.7,9169.9],[441.0,9165.0],[434.2,9161.6]],[[360.2,9117.3],[365.4,9110.4],[444.5,9110.4],[447.9,9117.3],[451.4,9161.6],[451.4,9350.8],[447.9,9354.2],[363.6,9354.2],[356.8,9343.9],[355.9,9129.2],[353.3,9119.0]],[[434.2,9161.6],[406.6,9161.6],[403.2,9165.0],[378.7,9162.7],[370.5,9166.7],[370.5,9338.8]],[[453.1,10255.8],[453.1,10267.7],[456.5,10271.1],[466.9,10271.1],[473.7,10264.3],[473.7,10257.5],[466.4,10251.3],[453.1,10255.8]],[[432.4,9942.2],[487.4,9940.5],[489.2,9937.1],[489.2,9603.0],[484.1,9594.5],[434.2,9596.2]],[[496.1,9952.4],[494.4,9845.0]],[[501.3,9880.8],[500.4,9790.5],[498.5,9785.0],[489.2,9785.4]],[[523.6,9920.0],[518.5,9911.5],[518.5,9630.3],[513.3,9621.8],[508.1,9621.8],[504.7,9662.7],[506.4,9916.6],[516.7,9916.6],[518.5,9911.5]],[[521.9,9580.9],[523.6,9623.5],[518.5,9630.3]],[[330.9,10240.5],[330.9,10284.8],[333.8,10296.9],[344.9,10325.4],[358.1,10344.6],[381.6,10367.5],[410.0,10384.1],[444.5,10393.9],[477.9,10393.8],[510.3,10385.8],[539.8,10370.4],[564.7,10348.4],[583.6,10321.1],[595.4,10290.2],[599.3,10255.8]],[[614.8,9580.9],[611.4,9586.0],[613.1,9638.8],[632.0,9638.8],[635.4,9633.7],[635.4,9591.1],[630.3,9580.9]],[[635.4,9908.1],[630.3,9899.6],[614.8,9899.6],[611.4,9903.0],[613.1,9954.1],[632.0,9954.1],[634.1,9950.9],[635.4,9908.1]],[[656.1,9183.7],[637.2,9149.6],[629.5,9147.8],[623.9,9153.3],[624.8,9160.0],[636.4,9183.8],[637.2,9194.0],[625.4,9210.2],[620.9,9229.8],[624.3,9249.5],[630.3,9260.4],[645.7,9273.4],[664.9,9279.4],[685.3,9277.5],[693.4,9283.2],[699.6,9296.2],[707.7,9296.2]],[[657.8,9845.0],[637.2,9843.3],[637.2,9722.3],[640.6,9718.9],[657.8,9718.9]],[[661.3,9959.2],[661.3,9857.0],[657.8,9845.0],[661.3,9839.9],[661.3,9727.4],[657.8,9718.9],[661.3,9710.4],[661.3,9580.9],[643.0,9578.1],[630.3,9580.9]],[[675.0,9226.3],[678.6,9213.0],[674.1,9207.3],[666.8,9208.5],[664.5,9215.4],[669.9,9221.2],[669.9,9229.7],[666.4,9237.1],[673.3,9245.1],[681.9,9238.3],[675.0,9226.3]],[[680.2,10153.5],[664.6,10167.9],[654.3,10168.5],[649.2,10165.5],[649.2,10155.2],[657.8,10151.8],[664.7,10160.4],[671.6,10160.4]],[[688.8,10105.8],[681.9,10112.6],[676.7,10112.6],[664.7,10124.6],[664.7,10138.2],[676.7,10145.0]],[[688.8,9270.7],[700.8,9269.0],[710.7,9256.8],[719.7,9238.3],[717.0,9217.9],[706.7,9200.1],[690.4,9187.5],[670.4,9182.0],[656.1,9183.7],[637.2,9194.0]],[[500.4,9751.3],[501.3,9664.4],[496.1,9649.0],[496.1,9589.4],[490.9,9580.9],[430.7,9580.9],[429.0,9589.4],[425.6,9591.1],[425.6,9943.9],[430.7,9959.2],[490.9,9959.2],[496.1,9952.4],[513.3,9959.6],[755.9,9957.5],[766.2,9938.8],[766.2,9811.0],[762.8,9804.1],[762.8,9736.0],[766.2,9730.8],[766.2,9603.0],[756.9,9582.4],[750.7,9579.2],[661.3,9580.9]],[[630.3,9580.9],[509.0,9580.0],[496.1,9589.4]],[[745.6,10047.9],[736.9,10047.9],[704.3,10075.1],[702.9,10089.3],[709.4,10101.9],[723.4,10112.9],[734.8,10112.4],[764.9,10087.3],[769.6,10076.8]],[[790.3,9311.6],[722.0,9088.1],[717.6,9081.4],[709.5,9081.3],[559.6,9127.0],[544.3,9134.3],[614.8,9371.2],[786.8,9320.1],[790.3,9311.6]],[[773.6,9132.4],[824.7,9303.0],[832.7,9302.8],[836.9,9296.0],[774.8,9098.5]],[[599.3,10255.8],[594.3,10228.1],[583.9,10202.2],[568.5,10178.9],[548.5,10158.9],[524.8,10143.3],[498.8,10132.8],[471.2,10127.6],[442.8,10128.0]],[[442.8,10128.0],[402.3,10141.7],[368.7,10166.5],[344.2,10200.1],[330.9,10240.5]],[[8859.9,4386.3],[8851.1,4376.0],[8846.7,4376.0],[8839.4,4384.8],[8845.3,4396.6],[8845.3,4458.5],[8854.0,4457.0],[8856.1,4395.3],[8859.9,4386.3]],[[8859.9,4225.8],[8854.8,4218.4],[8853.3,4156.6],[8847.9,4153.0],[8845.3,4155.1],[8843.8,4208.1],[8835.0,4209.6]],[[8843.8,4208.1],[8845.3,4216.9],[8841.2,4221.6],[8840.9,4231.7],[8849.8,4236.2],[8859.9,4225.8]],[[8854.0,4404.0],[8861.5,4402.8],[8869.9,4390.6],[8867.2,4376.0],[8861.4,4370.1],[8847.4,4365.2],[8834.0,4371.5],[8829.2,4381.9],[8831.7,4397.3],[8843.8,4405.5]],[[8835.0,4209.6],[8829.2,4222.8],[8831.9,4237.7],[8844.2,4246.6],[8859.1,4244.4],[8869.2,4231.8],[8867.5,4216.7],[8854.0,4206.6]],[[8832.1,4208.1],[8826.2,4212.5],[8822.6,4229.6],[8830.4,4245.2],[8846.1,4252.7],[8863.0,4248.8],[8874.6,4234.2],[8874.2,4217.0],[8863.0,4203.9],[8854.0,4200.7]],[[9069.3,4295.7],[8870.2,4293.5],[8846.8,4295.7],[8838.3,4302.2],[8839.8,4312.8],[8870.2,4318.6],[8864.5,4328.0],[8844.7,4332.4],[8827.4,4321.7],[8822.9,4304.6],[8829.7,4288.4],[8845.0,4279.9],[8854.2,4279.8],[8870.2,4293.5]],[[8870.2,4318.6],[9070.7,4316.4]],[[8854.0,4411.4],[8866.2,4406.7],[8874.2,4396.4],[8875.7,4383.4],[8870.2,4371.6]],[[8846.7,4358.3],[8830.1,4367.0],[8822.8,4384.4],[8828.2,4402.4],[8843.8,4412.8]],[[8859.9,3744.3],[8851.1,3733.9],[8846.7,3733.9],[8839.4,3742.8],[8845.3,3754.6],[8845.3,3816.4],[8854.0,3815.0],[8856.1,3753.2],[8859.9,3744.3]],[[8859.9,3583.7],[8854.8,3576.3],[8853.3,3514.5],[8847.9,3511.0],[8845.3,3513.0],[8843.8,3566.0],[8835.0,3567.5]],[[8843.8,3566.0],[8845.3,3574.9],[8841.2,3579.6],[8840.9,3589.6],[8849.8,3594.1],[8859.9,3583.7]],[[8854.0,3761.9],[8861.5,3760.8],[8869.9,3748.5],[8867.2,3733.9],[8861.4,3728.1],[8847.4,3723.1],[8834.0,3729.5],[8829.2,3739.8],[8831.7,3755.2],[8843.8,3763.4]],[[8835.0,3567.5],[8829.2,3580.8],[8831.9,3595.7],[8844.2,3604.5],[8859.1,3602.3],[8869.2,3589.7],[8867.5,3574.7],[8854.0,3564.6]],[[8832.1,3566.0],[8826.2,3570.5],[8822.6,3587.5],[8830.4,3603.2],[8846.1,3610.6],[8863.0,3606.7],[8874.6,3592.1],[8874.2,3574.9],[8863.0,3561.8],[8854.0,3558.7]],[[9069.3,3653.7],[8870.2,3651.5],[8846.8,3653.6],[8838.3,3660.1],[8839.8,3670.8],[8870.2,3676.5],[8864.5,3686.0],[8844.7,3690.3],[8827.4,3679.6],[8822.9,3662.6],[8829.7,3646.4],[8845.0,3637.8],[8854.2,3637.8],[8870.2,3651.5]],[[8870.2,3676.5],[9070.7,3674.3]],[[8854.0,3769.3],[8866.2,3764.7],[8874.2,3754.4],[8875.7,3741.4],[8870.2,3729.5]],[[8846.7,3716.3],[8830.1,3724.9],[8822.8,3742.3],[8828.2,3760.3],[8843.8,3770.8]],[[248.5,7540.0],[245.9,7529.2],[245.9,6745.8],[250.4,6739.0],[567.4,6739.0],[570.0,6749.8],[570.0,7533.3],[565.4,7540.0],[248.5,7540.0]],[[255.7,7519.8],[255.7,6759.2]],[[560.2,7519.8],[255.7,7519.8]],[[560.2,6759.2],[560.2,7519.8]],[[255.7,7519.8],[560.2,6759.2]],[[560.2,7519.8],[255.7,6759.2]],[[245.9,7540.0],[245.9,6739.0]],[[570.0,7540.0],[245.9,7540.0]],[[570.0,6739.0],[570.0,7540.0]],[[255.7,6759.2],[560.2,6759.2]],[[245.9,6739.0],[570.0,6739.0]],[[570.0,6739.0],[245.9,6739.0]],[[8166.7,3113.9],[8181.9,3147.1],[8200.7,3173.9],[8211.7,3184.8],[8243.6,3206.2]],[[8395.3,3075.0],[8198.7,3075.0],[8194.4,3067.5],[8195.7,3061.6],[8201.7,3056.6],[8392.3,3056.1],[8401.3,3065.0],[8395.3,3075.0]],[[8154.7,3038.3],[8158.1,3047.4],[8150.2,3067.3],[8156.9,3088.0],[8153.8,3092.8]],[[8427.3,3017.2],[8431.3,3013.8],[8443.9,3033.9],[8449.6,3076.2],[8443.3,3101.9],[8435.5,3116.3],[8431.2,3121.3],[8426.3,3119.5]],[[8169.3,3018.0],[8154.7,3038.3],[8132.5,3053.7],[7981.4,3055.9],[7976.1,3062.7],[7976.9,3072.2],[7980.1,3074.6],[8019.0,3077.2],[8123.8,3075.0],[8142.8,3082.8],[8165.7,3109.4],[8165.1,3098.3]],[[8425.3,3016.0],[8433.9,3058.3],[8431.8,3094.3],[8426.3,3119.5],[8403.3,3162.8],[8385.5,3182.0],[8350.4,3206.2],[8315.9,3215.3],[8280.5,3215.6],[8243.6,3206.2]],[[8167.7,3020.5],[8166.7,2939.3],[8170.7,2930.4],[8182.7,2922.6],[8246.6,2922.6],[8212.7,2948.2],[8189.7,2974.9],[8169.3,3018.0]],[[8247.6,2923.8],[8283.5,2914.9],[8310.5,2914.9],[8346.4,2923.8],[8383.3,2949.7],[8406.2,2976.7],[8425.3,3016.0]],[[8346.4,2923.8],[8403.3,2922.6],[8415.6,2931.7],[8420.8,2941.6],[8421.3,2994.9],[8440.0,3017.8],[8448.9,3036.2],[8454.0,3063.2],[8452.8,3082.7],[8445.2,3108.0],[8421.3,3139.5],[8420.8,3191.7],[8413.7,3203.2],[8405.3,3207.3],[8350.4,3206.2]],[[8243.6,3206.2],[8179.7,3207.3],[8170.4,3201.4],[8167.2,3194.0],[8165.7,3109.4]],[[8165.1,3098.3],[8162.7,3051.6],[8166.7,3021.6]],[[8111.8,2883.7],[8089.9,2885.9],[8076.9,2882.6],[8074.9,2847.0],[8082.4,2838.4],[8103.8,2838.1],[8113.6,2842.8],[8117.9,2853.5],[8117.4,2874.3],[8111.8,2883.7]],[[8086.9,2838.1],[8090.9,2834.8],[8093.9,2818.1],[8100.0,2821.6],[8103.8,2838.1]],[[8165.3,2788.1],[8165.7,2832.6],[8158.7,2833.7],[8156.7,2783.6],[8161.7,2783.6],[8165.3,2788.1]],[[8115.8,2755.8],[8117.8,2767.0],[8109.8,2778.1],[8079.9,2778.1],[8074.9,2771.4],[8075.9,2736.9],[8081.9,2731.9],[8107.8,2731.4],[8116.0,2739.7],[8115.8,2755.8]],[[8327.4,2693.6],[8328.4,2688.0],[8335.4,2691.4],[8335.4,2751.4],[8317.5,2757.0],[8277.5,2757.0],[8261.9,2751.9],[8260.6,2748.1],[8261.6,2690.2],[8266.6,2689.0],[8268.5,2692.5],[8269.5,2740.3],[8327.4,2739.2],[8329.4,2699.1],[8324.4,2691.4],[8321.5,2693.6],[8268.5,2692.5]],[[8181.7,2669.1],[8182.7,2680.2],[8228.6,2680.2],[8231.6,2678.0],[8231.6,2673.6],[8204.7,2648.0],[8198.7,2650.2],[8181.7,2669.1],[8176.7,2671.3],[8172.7,2669.1],[8172.7,2590.2],[8178.7,2593.6],[8184.0,2611.2],[8199.7,2640.2],[8198.7,2650.2]],[[8297.5,2486.8],[8304.5,2494.5],[8301.5,2501.2],[8305.5,2521.2],[8305.5,2586.8],[8301.5,2606.8],[8303.6,2615.3],[8293.5,2618.0],[8291.5,2521.2],[8294.5,2501.2],[8301.5,2501.2]],[[8203.9,2637.9],[8187.7,2606.2],[8180.1,2573.3],[8181.3,2527.0],[8191.2,2494.5],[8208.2,2465.8],[8231.2,2442.9],[8258.7,2427.4],[8288.8,2420.2],[8306.5,2420.0]],[[8181.7,2424.5],[8181.7,2413.4],[8186.7,2410.0],[8257.6,2410.0],[8260.6,2412.3]],[[8335.4,2411.1],[8399.3,2410.0],[8403.3,2414.5],[8402.3,2423.4]],[[8335.4,2403.4],[8405.3,2403.9],[8416.7,2413.6],[8420.8,2422.3],[8423.3,2543.5],[8420.8,2672.4],[8413.9,2683.3],[8408.3,2686.4],[8338.4,2686.9],[8335.4,2691.4]],[[8260.6,2402.2],[8180.7,2403.9],[8175.7,2405.6],[8166.7,2418.9],[8166.7,2674.7],[8172.6,2684.1],[8177.7,2686.4],[8257.6,2687.5],[8261.6,2690.2]],[[8327.4,2402.2],[8268.5,2403.4]],[[8205.7,2451.2],[8206.7,2459.0],[8186.0,2492.4],[8178.7,2515.7],[8173.2,2517.1],[8173.7,2421.2],[8181.7,2424.5],[8205.7,2451.2],[8211.6,2452.3],[8246.7,2425.9],[8268.5,2416.7],[8267.5,2371.1],[8270.5,2366.7],[8324.4,2366.7],[8329.4,2372.2],[8328.4,2417.8],[8334.4,2417.8],[8374.4,2445.6],[8383.5,2444.1],[8402.3,2423.4],[8410.3,2418.9],[8415.3,2427.8],[8415.3,2490.1],[8409.3,2491.3],[8385.3,2456.7],[8384.3,2443.4]],[[8019.0,3055.0],[8020.0,2350.0],[8023.0,2346.7],[8490.2,2346.7],[8496.1,2353.3],[8496.1,3261.8],[8492.1,3266.2],[8021.0,3266.2],[8019.0,3077.2]],[[8260.6,2347.8],[8261.6,2418.9]],[[8309.5,2347.8],[8330.3,2352.6],[8336.4,2360.0],[8334.4,2417.8]],[[8306.5,2420.0],[8329.8,2425.2],[8351.2,2434.9],[8370.3,2448.6],[8386.7,2465.9],[8400.1,2486.2],[8410.0,2509.0],[8416.0,2533.8],[8417.7,2560.2]],[[8417.7,2560.2],[8414.5,2584.7],[8407.4,2607.5],[8383.5,2646.4],[8367.3,2661.7],[8348.8,2673.7],[8328.4,2681.8],[8306.5,2685.8]],[[8306.5,2685.8],[8277.5,2684.5],[8249.9,2675.7],[8225.0,2660.0],[8203.9,2637.9]],[[6925.3,1258.7],[6928.9,1296.7],[6950.0,1317.4],[7010.0,1269.0]],[[6823.1,1320.8],[6826.6,1307.0],[6822.5,1299.7],[6819.5,1258.7]],[[6442.1,1324.3],[6682.0,1324.3]],[[6699.6,1348.5],[6445.7,1348.5],[6445.7,1362.3],[6449.2,1365.7],[6685.5,1365.7],[6692.6,1348.5]],[[6445.7,1383.0],[6667.9,1383.0]],[[6445.7,1424.4],[6653.8,1424.4]],[[6442.1,1459.0],[6657.3,1459.0]],[[6442.1,1483.2],[6657.3,1483.2]],[[6445.7,1517.7],[6653.8,1517.7]],[[6445.7,1559.1],[6667.9,1559.1]],[[6921.8,1552.2],[6921.8,1386.5],[6914.8,1369.2]],[[6794.8,1590.2],[6893.6,1590.2],[6911.2,1579.9],[6921.8,1552.2]],[[6682.0,1579.9],[6449.2,1579.9],[6442.1,1597.1],[6682.0,1597.1],[6689.0,1593.7],[6682.0,1579.9]],[[6939.5,1365.7],[6914.8,1369.2],[6900.7,1355.4],[6787.8,1355.4],[6770.1,1379.5],[6770.1,1559.1],[6777.2,1576.4],[6794.8,1590.2],[6801.9,1600.6],[6886.5,1600.6],[6893.6,1590.2]],[[6442.1,1617.9],[6682.0,1617.9]],[[6939.5,1365.7],[6943.0,1369.2],[6943.0,1573.0],[6939.5,1579.9],[6957.1,1607.5],[7024.1,1662.8],[7242.8,1661.1],[7271.0,1644.5],[7274.5,1638.6],[7274.5,1296.7],[7271.0,1289.7],[7253.3,1281.1],[7020.6,1279.4],[6999.4,1293.2],[6967.7,1324.3],[6967.7,1334.6],[7038.2,1403.7],[7038.2,1424.4],[7045.3,1431.4],[7076.5,1440.7],[7091.1,1462.4],[7091.1,1479.7],[7058.0,1516.2],[7048.8,1521.2],[7027.6,1517.7],[7002.9,1493.5],[7001.3,1457.1],[7010.0,1441.7],[7027.6,1424.4],[7027.6,1417.5],[6964.1,1355.4],[6946.5,1348.5],[6937.3,1328.5],[6928.8,1325.9],[6823.1,1320.8],[6752.6,1324.3],[6734.9,1320.8],[6682.0,1269.0],[6682.0,1262.1]],[[6890.1,1683.5],[6890.1,1669.7],[6906.2,1654.8],[6904.2,1642.0]],[[7006.5,1683.5],[7010.0,1669.7],[6971.2,1631.7],[6953.6,1624.8],[6950.0,1617.9],[6957.1,1607.5]],[[6950.0,1617.9],[6734.9,1623.0],[6674.9,1680.0],[6657.3,1686.9],[6424.5,1686.9],[6406.9,1683.5],[6392.7,1669.7],[6389.2,1659.3],[6389.2,1275.9],[6399.8,1258.7],[6671.4,1258.7],[6682.0,1262.1],[6685.5,1258.7],[7002.9,1258.7],[7010.0,1262.1],[7013.5,1258.7],[7278.1,1258.7],[7299.2,1275.9],[7299.2,1659.3],[7295.0,1665.9],[7263.5,1684.2],[7253.4,1686.9],[7027.6,1686.9],[7020.6,1683.5],[6995.9,1686.9],[6900.7,1686.9],[6890.1,1683.5],[6876.0,1686.9],[6689.0,1686.9],[6674.9,1680.0]],[[7316.9,1707.7],[7331.0,1697.3],[7331.0,1241.4],[7327.4,1237.9],[6361.0,1237.9],[6361.0,1700.8],[6368.1,1707.7],[7316.9,1707.7]],[[2369.7,6369.3],[2366.9,6363.6],[2372.6,6362.2],[2372.6,6358.0],[2355.7,6356.6],[2343.1,6363.6],[2344.5,6369.3],[2371.2,6374.9]],[[2254.8,6346.7],[2250.6,6349.5],[2138.4,6356.6],[2138.4,6373.5],[2141.2,6376.3],[2254.8,6383.4],[2260.4,6380.6],[2382.4,6380.6],[2392.2,6383.4],[2487.7,6378.0],[2498.7,6373.5],[2501.5,6369.3],[2501.5,6359.4],[2497.3,6355.2],[2393.6,6349.5],[2390.8,6293.1],[2254.8,6293.1],[2254.8,6346.7],[2254.8,6348.1],[2257.6,6350.9],[2385.2,6350.9],[2392.2,6346.7]],[[2254.8,6383.4],[2254.8,6422.9],[2388.0,6422.9],[2391.5,6418.7],[2392.2,6383.4]],[[3240.5,10340.0],[3240.5,11180.0]],[[3240.5,11180.0],[3640.5,11180.0]],[[3640.5,11180.0],[3640.5,10340.0]],[[3640.5,10340.0],[3240.5,10340.0]],[[3640.0,10740.0],[4790.0,10740.0]],[[4790.0,10740.0],[4809.5,10736.1],[4825.4,10725.4],[4836.1,10709.5],[4840.0,10690.0]],[[4840.0,10690.0],[4840.0,10349.9]],[[4840.0,10349.9],[4836.0,10330.5],[4825.3,10314.6],[4809.4,10303.9],[4790.0,10300.0]],[[4790.0,10300.0],[3640.0,10300.0]],[[3640.0,10340.0],[3640.0,10740.0]],[[14720.0,3618.7],[14720.0,3558.2]],[[14720.0,3736.3],[14720.0,3653.2]],[[14592.0,3570.1],[14478.7,3570.1]],[[14481.5,3606.8],[14592.0,3606.8]],[[11035.5,10952.9],[11061.8,10955.2],[11060.3,10975.6],[11035.5,10977.9],[11030.2,10986.8],[11007.7,10994.9]],[[11006.3,10932.5],[11032.6,10941.6],[11035.5,10952.9],[11035.5,10977.9]],[[10996.1,10886.1],[11088.1,10886.1],[11088.1,11042.4],[11085.2,11044.7],[10996.1,11044.7]],[[10996.1,11002.8],[11007.7,10996.0],[11006.3,10932.5],[10997.5,10924.6]],[[10961.0,10615.2],[10963.9,10616.3],[10993.9,10744.4],[10996.1,10886.1],[10993.9,10908.9],[10997.5,10924.6],[10994.6,10928.0],[10993.9,11181.8],[10987.3,11209.0],[10988.8,11212.4]],[[10952.2,10597.1],[10952.2,10941.6]],[[10952.2,10989.2],[10952.2,11329.2]],[[10952.2,10941.6],[10971.2,10940.5],[10971.2,10989.2],[10961.0,10990.3]],[[10905.5,10941.6],[10952.2,10941.6]],[[10934.7,10941.6],[10933.2,10599.3],[10934.7,10595.9],[10950.8,10595.9],[10959.5,10598.2],[10961.0,10615.2],[10958.1,10941.6],[10958.1,10989.2],[10961.0,10990.3],[10961.0,11309.9],[10960.0,11324.1],[10956.6,11330.3],[10949.3,11331.4],[10937.6,11331.4],[10933.2,11325.8],[10934.7,10989.2]],[[10888.0,10989.2],[10958.1,10989.2]],[[10904.0,10711.5],[10890.9,10711.5],[10886.5,10717.2],[10886.5,10937.1],[10888.0,10941.6],[10905.5,10941.6]],[[10885.0,10946.1],[10885.0,10983.5],[10888.0,10989.2],[10886.5,11211.3],[10889.4,11218.1],[10897.3,11221.0],[10905.5,11215.8]],[[10867.5,10671.9],[10858.7,10678.7],[10858.7,10683.2],[10877.9,10692.5],[10886.1,10686.9],[10885.3,10676.3],[10877.1,10671.1],[10867.5,10671.9]],[[10886.5,10743.3],[10873.4,10742.8],[10867.5,10738.7],[10860.2,10738.7],[10854.4,10743.3],[10863.1,10751.2],[10863.1,10756.9],[10854.4,10763.7],[10859.3,10770.1],[10864.6,10771.6],[10870.4,10767.1],[10886.5,10767.1]],[[10854.4,10654.9],[10890.9,10654.9],[10904.0,10658.3],[10902.6,10707.0],[10905.5,10730.8],[10908.4,10731.9],[10908.4,10777.3],[10905.5,10778.4]],[[10854.4,10708.1],[10866.0,10713.8],[10864.6,10727.4],[10851.5,10729.0],[10841.2,10736.5],[10841.2,10771.6],[10849.7,10779.2],[10886.5,10780.7]],[[10836.8,10701.3],[10848.6,10708.2],[10902.6,10707.0]],[[10835.4,10589.1],[10855.2,10581.7],[10873.2,10580.5],[10890.0,10585.8],[10902.6,10598.2],[10902.6,10618.6],[10885.4,10634.6],[10868.5,10637.8],[10835.4,10628.8]],[[10835.4,10662.8],[10857.3,10651.5],[10888.0,10651.5],[10890.9,10654.9]],[[10905.5,11215.8],[10905.5,10730.8]],[[10993.0,11382.0],[11022.5,11372.5],[11052.8,11350.2],[11067.5,11329.8],[11074.1,11306.9],[11070.4,11273.1],[11058.3,11251.8],[11038.8,11234.1],[11017.6,11222.1],[10985.8,11213.6],[10985.8,11220.4],[11010.2,11226.5],[11024.0,11233.7]],[[10985.8,11220.4],[10961.0,11309.9]],[[10835.4,11283.8],[10858.9,11277.3],[10909.9,11255.5],[10917.2,11249.8],[10917.2,11239.6],[10905.5,11227.2],[10909.2,11222.2],[10933.2,11219.2]],[[10822.2,11320.1],[10876.3,11343.9],[10901.1,11358.6]],[[10837.0,11339.1],[10892.3,11365.4],[10898.2,11364.3]],[[11025.3,11234.0],[11051.7,11266.4],[11058.1,11292.9],[11055.9,11317.1],[11045.1,11339.9],[11025.3,11360.9],[11031.1,11366.6]],[[11025.3,11360.9],[10992.2,11375.5],[10963.8,11379.4],[10930.4,11376.3],[10902.7,11370.8],[10898.5,11364.1],[10901.1,11358.6],[10911.3,11354.1],[10911.3,11341.6],[10867.2,11317.9],[10835.4,11305.4],[10825.3,11310.3],[10817.0,11326.3],[10819.3,11342.8],[10835.4,11355.2],[10893.8,11375.3],[10953.2,11384.4],[10993.0,11382.0]],[[10835.4,11355.2],[10833.9,11388.1],[10842.9,11400.5],[10851.4,11404.0],[11080.8,11404.0],[11091.6,11398.5],[11095.4,11391.5],[11095.4,10541.5],[11088.6,10533.6],[11082.2,10531.3],[10850.0,10531.3],[10838.2,10537.9],[10833.9,10544.9],[10835.4,10589.1],[10829.5,10601.6],[10829.5,10615.2],[10835.4,10628.8],[10833.9,10657.1],[10836.8,10701.3],[10833.9,10704.7],[10833.9,10735.3],[10835.4,10739.9],[10841.2,10739.9]],[[10835.4,10739.9],[10833.9,11231.7],[10835.4,11236.2],[10856.0,11229.7]],[[10825.1,11270.2],[10888.1,11245.5],[10909.9,11234.0]],[[11035.5,10057.1],[11061.8,10059.4],[11060.3,10079.8],[11035.5,10082.0],[11030.2,10091.0],[11007.7,10099.0]],[[11006.3,10036.7],[11032.6,10045.8],[11035.5,10057.1],[11035.5,10082.0]],[[10996.1,9990.2],[11088.1,9990.2],[11088.1,10146.6],[11085.2,10148.9],[10996.1,10148.9]],[[10996.1,10107.0],[11007.7,10100.2],[11006.3,10036.7],[10997.5,10028.8]],[[10961.0,9719.4],[10963.9,9720.5],[10993.9,9848.6],[10996.1,9990.2],[10993.9,10013.0],[10997.5,10028.8],[10994.6,10032.2],[10993.9,10286.0],[10987.3,10313.2],[10988.8,10316.6]],[[10952.2,9701.2],[10952.2,10045.8]],[[10952.2,10093.4],[10952.2,10433.3]],[[10952.2,10045.8],[10971.2,10044.6],[10971.2,10093.4],[10961.0,10094.5]],[[10905.5,10045.8],[10952.2,10045.8]],[[10934.7,10045.8],[10933.2,9703.5],[10934.7,9700.1],[10950.8,9700.1],[10959.5,9702.4],[10961.0,9719.4],[10958.1,10045.8],[10958.1,10093.4],[10961.0,10094.5],[10961.0,10414.1],[10960.0,10428.3],[10956.6,10434.5],[10949.3,10435.6],[10937.6,10435.6],[10933.2,10429.9],[10934.7,10093.4]],[[10888.0,10093.4],[10958.1,10093.4]],[[10904.0,9815.7],[10890.9,9815.7],[10886.5,9821.4],[10886.5,10041.2],[10888.0,10045.8],[10905.5,10045.8]],[[10885.0,10050.3],[10885.0,10087.7],[10888.0,10093.4],[10886.5,10315.5],[10889.4,10322.3],[10897.3,10325.1],[10905.5,10320.0]],[[10867.5,9776.0],[10858.7,9782.8],[10858.7,9787.4],[10877.9,9796.7],[10886.1,9791.1],[10885.3,9780.5],[10877.1,9775.3],[10867.5,9776.0]],[[10886.5,9847.4],[10873.4,9846.9],[10867.5,9842.9],[10860.2,9842.9],[10854.4,9847.4],[10863.1,9855.4],[10863.1,9861.0],[10854.4,9867.8],[10859.3,9874.3],[10864.6,9875.8],[10870.4,9871.2],[10886.5,9871.2]],[[10854.4,9759.0],[10890.9,9759.0],[10904.0,9762.4],[10902.6,9811.2],[10905.5,9835.0],[10908.4,9836.1],[10908.4,9881.4],[10905.5,9882.6]],[[10854.4,9812.3],[10866.0,9818.0],[10864.6,9831.6],[10851.5,9833.2],[10841.2,9840.6],[10841.2,9875.8],[10849.7,9883.4],[10886.5,9884.8]],[[10836.8,9805.5],[10848.6,9812.4],[10902.6,9811.2]],[[10835.4,9693.3],[10855.2,9685.9],[10873.2,9684.6],[10890.0,9690.0],[10902.6,9702.4],[10902.6,9722.8],[10885.4,9738.7],[10868.5,9742.0],[10835.4,9733.0]],[[10835.4,9767.0],[10857.3,9755.6],[10888.0,9755.6],[10890.9,9759.0]],[[10905.5,10320.0],[10905.5,9835.0]],[[10993.0,10486.2],[11022.5,10476.6],[11052.8,10454.4],[11067.5,10433.9],[11074.1,10411.1],[11070.4,10377.3],[11058.3,10356.0],[11038.8,10338.3],[11017.6,10326.2],[10985.8,10317.8],[10985.8,10324.5],[11010.2,10330.7],[11024.0,10337.9]],[[10985.8,10324.5],[10961.0,10414.1]],[[10835.4,10388.0],[10858.9,10381.4],[10909.9,10359.7],[10917.2,10354.0],[10917.2,10343.8],[10905.5,10331.4],[10909.2,10326.4],[10933.2,10323.4]],[[10822.2,10424.3],[10876.3,10448.1],[10901.1,10462.8]],[[10837.0,10443.3],[10892.3,10469.6],[10898.2,10468.5]],[[11025.3,10338.1],[11051.7,10370.6],[11058.1,10397.0],[11055.9,10421.3],[11045.1,10444.1],[11025.3,10465.1],[11031.1,10470.7]],[[11025.3,10465.1],[10992.2,10479.6],[10963.8,10483.5],[10930.4,10480.5],[10902.7,10474.9],[10898.5,10468.3],[10901.1,10462.8],[10911.3,10458.3],[10911.3,10445.8],[10867.2,10422.1],[10835.4,10409.5],[10825.3,10414.4],[10817.0,10430.5],[10819.3,10446.9],[10835.4,10459.4],[10893.8,10479.5],[10953.2,10488.6],[10993.0,10486.2]],[[10835.4,10459.4],[10833.9,10492.3],[10842.9,10504.6],[10851.4,10508.1],[11080.8,10508.1],[11091.6,10502.7],[11095.4,10495.7],[11095.4,9645.7],[11088.6,9637.8],[11082.2,9635.5],[10850.0,9635.5],[10838.2,9642.1],[10833.9,9649.1],[10835.4,9693.3],[10829.5,9705.8],[10829.5,9719.4],[10835.4,9733.0],[10833.9,9761.3],[10836.8,9805.5],[10833.9,9808.9],[10833.9,9839.5],[10835.4,9844.0],[10841.2,9844.0]],[[10835.4,9844.0],[10833.9,10335.9],[10835.4,10340.4],[10856.0,10333.8]],[[10825.1,10374.4],[10888.1,10349.7],[10909.9,10338.1]],[[14511.5,1531.2],[14517.3,1539.9],[14518.2,1480.4],[14512.5,1481.4],[14511.5,1531.2]],[[14511.5,1770.9],[14517.3,1779.5],[14518.2,1720.1],[14512.5,1721.0],[14511.5,1727.7],[14492.3,1727.7]],[[14511.5,1727.7],[14511.5,1770.9]],[[14493.3,1770.9],[14493.8,1790.0],[14500.0,1796.7],[14503.9,1793.9],[14504.8,1770.9]],[[14511.5,1489.1],[14486.6,1490.0],[14484.4,1501.0],[14485.8,1528.3],[14488.5,1530.8],[14511.5,1531.2]],[[14492.3,1727.7],[14484.7,1731.6],[14484.7,1766.1],[14490.8,1770.8],[14511.5,1770.9]],[[14511.5,1567.7],[14486.6,1568.6],[14484.7,1571.5],[14485.8,1606.9],[14491.7,1610.1],[14511.5,1609.8],[14512.5,1560.0],[14518.2,1559.0],[14518.2,1697.1],[14516.3,1698.0],[14511.5,1685.6],[14505.8,1684.6],[14505.8,1727.7]],[[14484.7,1657.8],[14485.6,1685.6],[14493.3,1687.5],[14492.3,1727.7]],[[14209.4,1600.2],[14211.3,1617.5],[14220.9,1623.3],[14226.6,1618.5],[14228.7,1622.2],[14225.7,1629.0],[14228.6,1636.7]],[[14225.7,1657.8],[14222.8,1671.2],[14215.1,1676.0],[14211.3,1685.6],[14212.2,1695.1],[14206.5,1700.9],[14209.4,1722.0]],[[14200.7,1745.0],[14209.4,1751.7],[14210.7,1744.3],[14216.2,1739.8],[14206.5,1738.3],[14203.6,1745.9]],[[14219.9,1723.9],[14209.4,1722.0],[14201.7,1724.9],[14186.4,1749.8],[14190.2,1759.4]],[[14142.2,1798.7],[14142.2,1791.0],[14148.9,1783.3],[14165.2,1784.3],[14161.7,1774.9],[14163.3,1771.8],[14172.0,1772.8],[14178.7,1754.6],[14186.4,1754.6]],[[14099.1,1487.1],[14109.1,1496.2],[14114.4,1493.9],[14124.0,1495.8],[14129.0,1492.0],[14128.5,1486.0],[14123.0,1481.4],[14129.0,1479.8],[14148.1,1494.0],[14151.8,1493.9],[14144.1,1500.6],[14143.4,1509.2],[14147.0,1514.0],[14153.7,1509.2],[14160.4,1515.6],[14169.1,1513.0],[14169.1,1516.9],[14161.4,1518.8],[14160.5,1523.6],[14167.2,1531.2],[14176.7,1531.7],[14184.4,1539.9],[14189.2,1538.9],[14184.4,1556.2],[14187.8,1562.2],[14200.2,1558.7],[14203.6,1562.8],[14200.7,1570.5],[14204.3,1579.0],[14211.5,1582.9],[14225.7,1574.4],[14229.3,1577.2],[14227.6,1584.0],[14217.0,1589.7],[14219.9,1603.1]],[[14055.9,1480.4],[14061.6,1485.2],[14068.1,1484.5],[14072.2,1478.5],[14081.8,1493.9],[14085.6,1493.9],[14102.9,1484.3],[14102.9,1467.0],[14098.1,1469.9],[14093.3,1468.0],[14089.1,1475.9]],[[14052.1,1657.3],[14272.7,1657.8],[14275.6,1667.3]],[[14274.6,1658.7],[14510.6,1657.8],[14512.5,1638.6],[14184.4,1637.6],[14179.9,1589.0],[14169.4,1553.4],[14154.1,1531.9],[14137.1,1523.3],[14086.1,1512.7],[14038.6,1510.6],[13991.3,1516.2],[13956.1,1525.5]],[[14182.5,1636.7],[14048.2,1638.1],[14042.5,1648.2]],[[13992.6,1485.2],[13995.5,1485.2],[13999.3,1478.5],[14011.9,1489.1],[14031.9,1489.1],[14037.7,1476.6],[14052.1,1487.1],[14055.9,1478.5]],[[13984.0,1815.0],[13989.7,1809.2],[14017.5,1813.4],[14028.1,1817.8],[14028.1,1830.3],[14038.6,1835.1],[14039.5,1826.4],[14044.4,1824.5],[14046.3,1814.0],[14055.9,1815.0],[14062.6,1808.0],[14079.9,1812.1],[14083.7,1825.5],[14088.5,1815.0],[14094.3,1815.0],[14097.1,1818.8]],[[13957.1,1512.1],[13960.9,1502.5],[13969.6,1510.2],[13980.1,1490.0],[13987.8,1497.7],[13997.4,1495.8],[13999.3,1489.1],[13990.7,1484.3]],[[13946.5,1529.3],[13941.9,1525.4],[13942.7,1516.9],[13938.9,1516.9],[13933.5,1525.5],[13926.4,1523.6],[13932.2,1543.7],[13930.2,1547.5]],[[13930.2,1547.5],[13917.7,1585.6],[13913.5,1622.3],[13913.1,1670.5],[13920.4,1716.3],[13932.6,1747.1],[13948.2,1763.0],[13968.3,1772.8],[14020.0,1783.1],[14065.3,1784.1],[14107.5,1779.0],[14151.0,1763.4],[14165.2,1748.2],[14170.2,1738.4],[14180.6,1697.5],[14183.5,1657.8]],[[13908.2,1745.0],[13919.6,1747.3],[13920.6,1754.6],[13934.1,1767.6],[13950.3,1775.1],[13952.7,1783.3],[13971.5,1794.8],[13974.4,1802.5],[13985.9,1797.7],[13990.7,1809.2]],[[13913.0,1745.9],[13914.8,1735.3],[13904.3,1719.1],[13895.7,1719.3],[13889.0,1706.6],[13891.9,1699.0],[13883.2,1692.3],[13884.2,1677.9],[13890.1,1672.2],[13891.9,1658.7],[13883.2,1654.9],[13881.3,1667.3]],[[13878.4,1624.2],[13888.7,1618.6],[13887.6,1609.3],[13893.8,1601.2],[13892.8,1592.6],[13898.6,1592.6],[13900.5,1585.9],[13911.0,1580.1],[13912.8,1572.8],[13910.1,1568.6],[13903.4,1571.5]],[[10306.2,1166.7],[10314.8,1161.0],[10255.4,1160.0],[10256.3,1165.8],[10306.2,1166.7]],[[10545.8,1166.7],[10554.4,1161.0],[10495.0,1160.0],[10496.0,1165.8],[10502.7,1166.7],[10502.7,1185.9]],[[10502.7,1166.7],[10545.8,1166.7]],[[10545.8,1184.9],[10564.9,1184.5],[10571.7,1178.2],[10568.8,1174.4],[10545.8,1173.4]],[[10264.0,1166.7],[10265.0,1191.7],[10276.0,1193.8],[10303.2,1192.4],[10305.7,1189.7],[10306.2,1166.7]],[[10502.7,1185.9],[10506.5,1193.6],[10541.0,1193.6],[10545.7,1187.4],[10545.8,1166.7]],[[10342.6,1166.7],[10343.6,1191.7],[10346.4,1193.6],[10381.8,1192.4],[10385.0,1186.5],[10384.8,1166.7],[10334.9,1165.8],[10334.0,1160.0],[10472.0,1160.0],[10472.9,1161.9],[10459.5,1167.7],[10459.5,1172.5],[10502.7,1172.5]],[[10432.7,1193.6],[10460.5,1192.6],[10462.4,1184.9],[10502.7,1185.9]],[[10375.2,1468.9],[10392.4,1467.0],[10398.2,1457.4],[10393.4,1451.6],[10397.1,1449.5],[10403.9,1452.6],[10411.6,1449.7]],[[10432.7,1452.6],[10446.1,1455.4],[10450.9,1463.1],[10460.5,1467.0],[10470.1,1466.0],[10475.8,1471.8],[10496.9,1468.9]],[[10519.9,1477.5],[10526.6,1468.9],[10519.3,1467.6],[10514.8,1462.0],[10513.2,1471.8],[10520.9,1474.6]],[[10498.8,1458.3],[10496.9,1468.9],[10499.8,1476.5],[10524.7,1491.9],[10534.3,1488.1]],[[10573.6,1536.0],[10565.9,1536.0],[10558.3,1529.3],[10559.2,1513.0],[10549.8,1516.6],[10546.8,1514.9],[10547.7,1506.3],[10529.5,1499.6],[10529.5,1491.9]],[[10262.1,1579.2],[10271.1,1569.2],[10268.8,1563.8],[10270.7,1554.2],[10267.0,1549.3],[10260.9,1549.8],[10256.3,1555.2],[10254.8,1549.2],[10268.9,1530.1],[10268.8,1526.4],[10275.5,1534.1],[10284.1,1534.8],[10288.9,1531.2],[10284.1,1524.5],[10290.5,1517.8],[10288.0,1509.2],[10293.7,1511.1],[10294.7,1517.8],[10298.5,1517.8],[10306.2,1511.1],[10306.6,1501.5],[10314.8,1493.8],[10313.8,1489.0],[10331.1,1493.8],[10337.1,1490.4],[10333.7,1478.0],[10337.7,1474.6],[10345.5,1477.5],[10353.9,1473.9],[10357.8,1466.7],[10349.3,1452.6],[10352.1,1448.9],[10358.9,1450.7],[10364.6,1461.2],[10378.1,1458.3]],[[10255.4,1622.4],[10260.2,1616.6],[10259.5,1610.1],[10253.5,1606.0],[10268.8,1596.5],[10268.8,1592.6],[10259.2,1575.4],[10242.0,1575.4],[10244.8,1580.1],[10242.9,1584.9],[10250.9,1589.2]],[[10432.2,1626.2],[10432.7,1405.6],[10442.3,1402.7]],[[10433.6,1403.6],[10432.7,1167.7],[10413.5,1165.8],[10412.6,1493.8],[10364.0,1498.3],[10328.3,1508.8],[10306.8,1524.2],[10298.2,1541.2],[10287.6,1592.1],[10285.5,1639.7],[10291.1,1687.0],[10300.4,1722.1]],[[10411.6,1495.7],[10413.0,1630.0],[10423.1,1635.8]],[[10260.2,1685.7],[10259.2,1681.8],[10253.5,1678.9],[10264.0,1666.4],[10264.0,1646.3],[10251.5,1640.6],[10262.1,1626.2],[10253.5,1622.4]],[[10589.9,1694.3],[10584.1,1688.5],[10588.3,1660.8],[10592.8,1650.2],[10605.2,1650.2],[10610.0,1639.6],[10601.3,1638.7],[10599.5,1633.9],[10588.9,1631.9],[10589.9,1622.4],[10583.0,1615.6],[10587.0,1598.4],[10600.4,1594.5],[10589.9,1589.7],[10589.9,1584.0],[10593.7,1581.1]],[[10287.0,1721.2],[10277.4,1717.3],[10285.1,1708.7],[10265.0,1698.1],[10272.6,1690.5],[10270.7,1680.9],[10264.0,1678.9],[10259.2,1687.6]],[[10304.3,1731.7],[10300.3,1736.3],[10291.8,1735.5],[10291.8,1739.4],[10300.4,1744.8],[10298.5,1751.9],[10318.6,1746.1],[10322.5,1748.0]],[[10322.5,1748.0],[10360.5,1760.5],[10397.2,1764.8],[10445.4,1765.1],[10491.2,1757.8],[10522.0,1745.7],[10538.0,1730.0],[10547.7,1710.0],[10558.0,1658.3],[10559.0,1612.9],[10554.0,1570.8],[10538.3,1527.2],[10523.1,1513.0],[10513.3,1508.0],[10472.4,1497.6],[10432.7,1494.8]],[[10519.9,1770.1],[10522.2,1758.6],[10529.5,1757.6],[10542.5,1744.1],[10550.0,1727.9],[10558.2,1725.5],[10569.8,1706.8],[10577.4,1703.9],[10572.6,1692.4],[10584.1,1687.6]],[[10520.9,1765.3],[10510.2,1763.5],[10494.0,1773.9],[10494.3,1782.6],[10481.6,1789.3],[10473.9,1786.4],[10467.2,1795.0],[10452.8,1794.1],[10447.2,1788.1],[10433.6,1786.4],[10429.8,1795.0],[10442.3,1796.9]],[[10399.1,1799.8],[10393.5,1789.6],[10384.2,1790.6],[10376.1,1784.5],[10367.5,1785.4],[10367.5,1779.7],[10360.8,1777.8],[10355.1,1767.2],[10347.7,1765.4],[10343.6,1768.2],[10346.4,1774.9]],[[8942.8,6426.9],[8941.1,6449.2],[8931.9,6454.2],[8925.7,6462.6],[8923.7,6472.8],[8926.2,6482.9],[8932.7,6491.0],[8943.6,6496.4],[8954.0,6496.3],[8963.3,6491.8],[8971.8,6477.8],[8972.1,6467.4],[8967.9,6457.9],[8956.0,6448.7]],[[8949.7,6501.2],[8963.3,6496.5],[8969.7,6491.0],[8976.0,6477.2],[8973.7,6459.5],[8956.5,6444.7],[8952.5,6385.2],[8944.0,6385.2],[8939.9,6409.8],[8943.4,6448.1]],[[8939.9,6445.8],[8928.0,6452.5],[8920.8,6464.0],[8920.1,6477.6],[8926.1,6489.9]],[[8480.6,9809.8],[8505.9,9827.0],[8503.2,9849.7]],[[8508.6,9577.0],[8507.6,9603.9],[8504.1,9607.8],[8495.1,9606.9],[8483.3,9610.5]],[[8528.5,9795.3],[8525.8,9800.8],[8532.1,9807.1],[8524.0,9815.3],[8520.4,9813.4],[8510.9,9816.1],[8498.7,9812.5]],[[8488.7,9612.3],[8510.5,9618.9],[8511.3,9625.9],[8519.5,9628.6],[8516.8,9637.7],[8537.5,9647.6],[8532.1,9660.3],[8546.6,9664.8],[8546.6,9668.5],[8540.2,9671.0],[8533.0,9679.3]],[[8547.5,9623.2],[8537.5,9635.7],[8533.0,9634.0],[8523.1,9624.1],[8521.2,9603.7],[8515.7,9615.4],[8507.7,9602.3]],[[8544.8,9728.3],[8549.3,9734.6],[8538.4,9760.0],[8539.4,9766.3],[8533.9,9771.8]],[[8544.8,9709.2],[8534.4,9735.5],[8531.2,9753.6],[8534.8,9796.2],[8529.7,9796.6],[8526.7,9791.7]],[[8532.1,9771.8],[8540.3,9773.6],[8545.7,9779.9],[8549.3,9778.1],[8554.7,9790.8],[8560.1,9789.9],[8564.7,9793.5],[8564.7,9797.1],[8557.4,9801.7],[8554.7,9798.9],[8538.4,9799.9],[8534.8,9796.2]],[[8546.6,9731.0],[8552.0,9731.9],[8554.7,9728.3],[8551.9,9712.4],[8554.7,9705.6],[8547.9,9705.6],[8544.8,9709.2]],[[8579.9,9673.2],[8565.6,9663.0],[8567.4,9658.5],[8580.4,9661.1],[8589.1,9668.5]],[[8579.1,9637.7],[8583.7,9639.5],[8593.6,9651.3],[8595.6,9661.5],[8590.7,9661.6],[8588.2,9654.9],[8582.7,9654.6],[8576.4,9634.0],[8567.6,9648.3],[8560.1,9646.7],[8561.1,9652.2],[8554.7,9660.3],[8550.9,9654.1],[8546.2,9628.7]],[[8554.7,9660.3],[8553.8,9677.5],[8557.4,9685.7],[8563.7,9678.1],[8555.6,9659.4]],[[8598.1,9775.4],[8579.1,9791.7],[8578.2,9790.8],[8579.2,9778.9],[8586.4,9770.0],[8594.5,9770.0],[8598.1,9775.4]],[[8597.2,9798.0],[8593.6,9804.4],[8581.8,9812.5],[8571.0,9813.4],[8571.8,9807.3],[8583.5,9801.3],[8588.2,9793.5],[8603.5,9798.9],[8601.7,9807.1]],[[8617.1,9731.0],[8612.8,9741.0],[8607.2,9749.1],[8600.8,9739.1],[8610.2,9730.2],[8615.3,9728.3],[8617.1,9731.0]],[[8622.5,9609.6],[8611.7,9619.5],[8613.5,9631.3],[8608.2,9637.7],[8604.4,9634.0],[8597.2,9634.0],[8597.2,9619.5]],[[8600.8,9719.2],[8599.0,9712.9],[8608.1,9710.2],[8621.3,9714.9],[8623.4,9719.2],[8612.6,9723.1],[8600.8,9719.2]],[[8628.0,9837.9],[8618.9,9821.6],[8616.2,9818.9],[8612.6,9820.7],[8610.8,9813.4],[8602.6,9806.2]],[[8618.9,9681.2],[8613.5,9681.2],[8608.1,9690.2],[8612.6,9706.5],[8620.7,9698.4],[8620.7,9691.1]],[[8647.8,9700.2],[8631.6,9720.1],[8633.4,9729.2],[8641.5,9718.3],[8645.1,9722.8]],[[8644.2,9632.2],[8634.3,9634.9],[8635.1,9639.5],[8644.2,9638.6],[8652.4,9644.9],[8646.9,9659.4],[8673.7,9666.6],[8697.7,9680.5],[8717.2,9700.1],[8731.1,9724.2],[8738.4,9751.0],[8739.2,9770.9]],[[8654.2,9729.2],[8642.5,9751.8],[8637.0,9751.8],[8634.3,9742.8],[8639.0,9732.9],[8645.1,9722.8],[8653.2,9717.9],[8654.2,9729.2]],[[8651.5,9586.9],[8647.8,9586.9],[8642.4,9596.0],[8637.2,9597.1],[8624.3,9618.6],[8621.6,9611.4]],[[8663.2,9738.2],[8656.0,9741.9],[8656.0,9745.5],[8635.3,9763.1],[8631.6,9768.1],[8633.4,9773.6]],[[8651.5,9586.9],[8655.1,9596.0],[8666.8,9603.2],[8646.0,9604.1],[8644.2,9611.4],[8654.2,9615.9],[8649.7,9625.9]],[[8648.7,9765.4],[8653.3,9771.8],[8662.7,9772.9],[8666.6,9782.0],[8671.4,9779.9],[8663.2,9798.0],[8665.9,9813.4]],[[8689.4,9736.4],[8682.2,9725.6],[8689.4,9708.3],[8666.8,9725.6],[8664.8,9713.9],[8658.7,9707.4]],[[8628.0,9678.4],[8612.6,9677.5],[8609.9,9674.8],[8615.3,9667.6],[8614.4,9662.1],[8646.9,9659.4]],[[8739.2,9770.9],[8729.9,9804.7],[8715.3,9828.4],[8695.2,9847.5],[8670.8,9860.8],[8643.8,9867.4],[8626.1,9867.8],[8591.7,9858.4],[8567.2,9842.7],[8543.1,9815.2],[8540.8,9823.4],[8533.9,9827.9],[8532.1,9823.4],[8527.9,9822.4],[8523.1,9827.9],[8517.7,9826.1],[8504.1,9847.0]],[[4387.0,5060.2],[4348.8,5035.1],[4335.9,5030.1],[4309.5,5075.6],[4313.1,5080.8],[4353.2,5106.1]],[[4531.1,5269.3],[4498.2,5228.5],[4443.5,5170.0],[4362.2,5103.0],[4353.2,5106.1],[4351.2,5112.1],[4354.0,5116.4],[4392.6,5145.6],[4453.6,5201.4],[4514.8,5272.6],[4549.1,5323.4],[4595.8,5415.0],[4624.0,5493.8],[4633.7,5531.0],[4641.5,5533.5],[4649.3,5526.7],[4621.5,5439.1],[4585.7,5358.9],[4531.1,5269.3]],[[4641.5,5533.5],[4653.4,5585.4],[4707.6,5576.6],[4696.3,5521.1],[4702.3,5514.0],[4693.6,5481.2],[4672.7,5418.4],[4637.5,5339.3],[4605.2,5280.9],[4575.2,5236.5],[4534.1,5185.8],[4476.9,5125.9],[4436.1,5090.4],[4395.4,5059.4],[4387.0,5060.2],[4384.7,5067.9],[4401.4,5081.2]],[[4604.1,5307.8],[4562.0,5243.8],[4514.0,5184.4],[4460.3,5130.0],[4401.4,5081.2]],[[4688.5,5518.7],[4673.5,5463.7],[4654.3,5410.0],[4631.1,5358.0],[4604.1,5307.8]],[[3712.2,4999.2],[3669.9,5016.9],[3658.6,5024.8],[3681.5,5072.0],[3687.9,5072.0],[3731.3,5052.9]],[[3966.1,4996.7],[3913.8,5001.1],[3834.8,5013.8],[3733.7,5043.7],[3731.3,5052.9],[3735.1,5058.0],[3740.2,5058.0],[3836.0,5029.1],[3959.7,5012.0],[4020.9,5012.0],[4123.1,5024.5],[4204.2,5045.2],[4240.4,5058.0],[4246.8,5052.9],[4245.5,5042.7],[4157.4,5016.7],[4070.9,5001.5],[3966.1,4996.7]],[[4246.8,5052.9],[4296.5,5072.0],[4319.5,5022.2],[4267.2,5000.5],[4264.6,4991.6],[4232.6,4980.5],[4168.8,4962.7],[4083.5,4947.6],[4017.1,4941.8],[3963.5,4941.8],[3898.5,4947.5],[3816.9,4961.4],[3764.6,4975.4],[3716.1,4991.8],[3712.1,4999.2],[3717.2,5005.4],[3737.6,4999.0]],[[4038.8,4957.7],[3962.2,4956.8],[3886.1,4963.4],[3811.0,4977.5],[3737.6,4999.0]],[[4260.8,5005.6],[4206.8,4987.3],[4151.6,4973.2],[4095.5,4963.3],[4038.8,4957.7]],[[4309.5,6429.1],[4343.2,6398.1],[4351.2,6386.8],[4313.4,6350.2],[4307.4,6352.4],[4273.2,6385.2]],[[4071.8,6518.3],[4119.4,6496.3],[4189.4,6457.4],[4274.1,6394.7],[4273.2,6385.2],[4267.9,6381.8],[4263.1,6383.5],[4182.9,6443.4],[4072.6,6501.8],[4015.0,6522.7],[3914.8,6545.9],[3831.5,6554.2],[3793.1,6554.6],[3788.8,6561.6],[3793.5,6570.7],[3885.2,6565.0],[3971.7,6549.7],[4071.8,6518.3]],[[3788.8,6561.6],[3735.5,6560.6],[3730.9,6615.2],[3787.5,6617.7],[3793.0,6625.3],[3826.9,6624.7],[3892.9,6619.7],[3978.2,6604.6],[4042.6,6587.4],[4093.0,6569.1],[4152.1,6541.5],[4224.1,6500.4],[4268.4,6469.4],[4308.3,6437.4],[4309.6,6429.2],[4302.6,6425.0],[4285.8,6438.0]],[[4016.8,6579.8],[4089.1,6554.5],[4158.3,6522.3],[4224.1,6483.4],[4285.8,6438.0]],[[3791.8,6610.7],[3848.8,6609.4],[3905.5,6603.8],[3961.6,6594.0],[4016.8,6579.8]],[[3545.2,2508.8],[3546.4,2503.8],[3552.7,2509.4],[3572.4,2511.1],[3582.8,2488.9]],[[3514.0,2507.6],[3514.6,2500.6],[3517.9,2499.5],[3519.8,2502.4],[3516.9,2511.7],[3521.5,2515.2],[3529.6,2514.6],[3531.4,2502.4],[3535.7,2504.4],[3536.0,2509.9]],[[3592.6,2511.7],[3596.1,2509.6],[3596.6,2498.8],[3600.0,2501.9],[3599.0,2508.7],[3608.8,2508.8],[3602.4,2514.6],[3601.8,2521.6],[3609.4,2528.0],[3611.2,2525.7],[3611.1,2519.9],[3607.0,2518.7],[3604.2,2522.2]],[[3486.3,2517.5],[3490.3,2521.6],[3489.8,2527.4],[3511.7,2520.4],[3507.7,2526.9],[3496.1,2532.7],[3494.4,2526.3]],[[3537.1,2535.6],[3532.5,2538.5],[3531.4,2544.4],[3536.5,2542.4],[3543.5,2530.4],[3539.0,2528.9],[3534.8,2533.3],[3527.2,2533.7],[3526.2,2536.2],[3531.9,2539.7]],[[3505.4,2549.0],[3510.0,2551.4],[3516.3,2541.4],[3511.1,2540.3],[3509.4,2535.6],[3501.3,2536.2],[3494.4,2545.3],[3503.4,2542.0],[3508.8,2544.4],[3505.4,2548.4],[3499.6,2544.9]],[[3483.4,2532.1],[3474.2,2533.9],[3468.4,2530.4],[3472.4,2540.3],[3468.4,2546.5],[3466.7,2551.5],[3473.0,2555.4],[3474.2,2551.4],[3468.4,2547.3]],[[3544.1,2552.5],[3538.7,2552.6],[3539.4,2560.1],[3541.2,2560.1],[3544.1,2552.5],[3548.1,2546.6],[3552.3,2546.5],[3548.2,2553.2],[3544.1,2552.5]],[[3594.3,2584.0],[3603.6,2572.4],[3612.2,2584.6],[3614.0,2581.1],[3608.2,2574.7],[3608.5,2567.1],[3616.9,2553.1],[3624.4,2550.8]],[[3620.3,2589.3],[3593.8,2584.0],[3583.1,2574.7],[3584.5,2571.2]],[[3469.5,2555.4],[3460.9,2556.6],[3467.2,2562.4],[3466.6,2567.1],[3470.2,2567.7],[3472.4,2560.7],[3475.9,2561.9],[3477.9,2570.0],[3466.1,2581.7],[3475.3,2588.1],[3476.5,2595.1],[3486.3,2591.6],[3488.6,2587.5],[3486.9,2579.4]],[[3507.1,2595.7],[3514.6,2584.0],[3510.6,2584.6],[3508.8,2581.1],[3500.7,2587.5],[3507.1,2595.7]],[[3556.2,2599.8],[3545.8,2598.0],[3545.2,2592.8],[3539.4,2589.3],[3538.3,2584.9],[3542.3,2579.4],[3552.7,2582.9],[3559.7,2577.6]],[[3498.4,2602.7],[3501.3,2595.7],[3497.7,2585.3],[3490.9,2578.3],[3479.4,2581.7],[3481.1,2588.1],[3486.9,2584.0]],[[3497.8,2610.3],[3504.2,2605.6],[3490.9,2596.3],[3495.0,2610.3],[3501.3,2615.5],[3505.1,2614.2],[3506.5,2606.8],[3511.1,2610.3],[3518.1,2609.1],[3525.7,2595.2],[3536.8,2599.0],[3545.2,2596.9]],[[6538.8,3769.7],[6618.1,3767.6],[6619.1,3758.0]],[[6618.1,3767.6],[6623.1,3768.6],[6626.1,3765.5],[6625.1,3758.0],[6120.2,3758.0],[6118.7,3765.2],[6121.2,3768.6],[6206.6,3769.7],[6538.8,3769.7]],[[6206.6,3769.7],[6206.6,3780.3],[6209.6,3783.5],[6259.8,3783.5],[6264.3,3779.2],[6264.8,3769.7]],[[6299.9,3769.7],[6299.9,3780.3],[6302.9,3783.5],[6353.1,3783.5],[6357.7,3779.2],[6358.1,3769.7]],[[6480.6,3769.7],[6480.6,3781.4],[6483.6,3783.5],[6533.8,3783.5],[6538.4,3779.2],[6538.8,3769.7]],[[7179.7,3080.7],[5564.7,3080.7]],[[5564.7,3080.7],[5564.7,3758.0]],[[5564.7,3758.0],[7179.7,3758.0]],[[7179.7,3758.0],[7179.7,3080.7]],[[6643.7,3179.9],[6643.7,3658.8]],[[6643.7,3658.8],[6100.7,3658.8]],[[6100.7,3658.8],[6100.7,3179.9]],[[6100.7,3179.9],[6643.7,3179.9]],[[6356.2,3636.8],[6353.2,3642.8],[6363.5,3649.7],[6375.8,3649.0],[6385.3,3641.1],[6388.3,3630.8]],[[6354.2,3627.8],[6356.2,3636.8],[6369.5,3643.3],[6388.3,3630.8]],[[6333.2,3441.4],[6330.2,3441.4],[6334.2,3458.5],[6341.2,3468.4],[6353.9,3477.7],[6365.2,3479.9],[6382.6,3478.0],[6397.5,3468.7],[6406.7,3453.7],[6408.5,3436.3],[6400.5,3417.2]],[[6422.3,3596.7],[6555.6,3460.4],[6563.6,3450.4],[6563.6,3445.4],[6553.0,3435.1],[6546.6,3437.6],[6518.5,3463.4],[6356.2,3623.7]],[[6360.2,3432.4],[6341.2,3413.3],[6332.1,3427.4],[6330.2,3441.4]],[[6355.2,3615.7],[6305.6,3616.5],[6301.1,3622.7],[6303.1,3642.8],[6353.2,3642.8]],[[6388.3,3630.8],[6422.3,3596.7],[6616.7,3597.7],[6619.7,3591.7],[6617.7,3208.9],[6613.7,3205.9],[6130.9,3207.1],[6124.8,3216.0],[6126.8,3595.7],[6380.2,3599.7]],[[6100.7,3187.9],[6101.7,3655.8],[6106.8,3658.8],[6641.7,3657.8],[6643.7,3186.9],[6639.7,3180.9],[6109.8,3179.9]],[[6395.3,3412.3],[6386.4,3404.7],[6375.7,3400.8],[6364.3,3400.6],[6353.3,3404.5]],[[10914.0,4403.6],[10912.7,4392.4],[10930.8,4360.3],[10933.3,4345.1],[10929.9,4339.8],[10916.7,4332.6]],[[10908.6,4408.9],[10930.1,4409.8],[10939.8,4400.7],[10941.8,4391.9],[10958.8,4375.7],[10956.7,4349.7],[10946.3,4340.7]],[[10941.8,4394.6],[10957.9,4392.4],[10970.5,4384.7],[10975.0,4375.7],[10972.8,4350.6]],[[10914.0,4607.5],[10912.7,4596.4],[10930.8,4564.3],[10933.3,4549.0],[10929.9,4543.8],[10916.7,4536.5]],[[10908.6,4612.9],[10930.1,4613.8],[10939.8,4604.7],[10941.8,4595.8],[10958.8,4579.7],[10956.7,4553.7],[10946.3,4544.6]],[[10941.8,4598.5],[10957.9,4596.4],[10970.5,4588.6],[10975.0,4579.7],[10972.8,4554.5]],[[2859.4,6289.1],[2866.4,6291.1],[2894.5,6261.0]],[[2905.5,6252.0],[2906.2,6239.3],[2912.0,6234.0],[2919.5,6236.0],[2926.9,6233.6],[2929.5,6225.0],[2937.5,6228.0],[2932.7,6233.1],[2933.0,6238.1],[2939.3,6243.0],[2935.3,6245.9],[2924.5,6245.0],[2906.5,6250.0]],[[2912.5,6307.1],[2918.5,6307.1],[2924.5,6301.1],[2943.2,6305.3],[2948.5,6303.1],[2952.5,6296.1],[2949.5,6288.1]],[[2890.5,6298.1],[2879.5,6307.1],[2879.6,6310.6],[2891.5,6313.1],[2908.6,6304.3],[2912.5,6307.1]],[[2966.6,6314.1],[2969.6,6309.5],[2981.5,6305.7],[2983.6,6301.4],[2973.6,6299.1],[2961.6,6307.1],[2948.5,6303.1]],[[2714.3,6316.4],[2732.9,6301.6],[2753.7,6293.9],[2779.4,6294.8],[2797.9,6301.5],[2814.9,6312.6],[2825.3,6310.7],[2839.5,6304.3],[2846.4,6287.1],[2851.4,6296.1],[2856.4,6296.1],[2860.1,6277.7],[2852.4,6268.0]],[[2941.5,6311.6],[2926.5,6309.1],[2922.6,6317.3],[2923.5,6325.9],[2929.5,6328.1],[2953.6,6316.1]],[[2536.0,6340.1],[2544.0,6342.1],[2549.0,6335.1],[2559.0,6332.1],[2569.0,6319.1]],[[2567.0,6312.1],[2569.0,6319.1],[2588.1,6328.1],[2613.0,6332.5],[2638.2,6344.7],[2656.2,6349.1],[2661.3,6345.5],[2659.2,6337.1],[2682.2,6323.1],[2680.2,6316.1],[2683.2,6309.1],[2693.2,6309.1],[2714.3,6316.4]],[[2588.1,6328.1],[2583.1,6333.1],[2591.1,6340.1],[2596.1,6339.1],[2601.1,6351.1],[2623.1,6348.1],[2628.1,6340.1]],[[2725.2,6319.1],[2732.3,6319.1],[2731.3,6326.1],[2743.3,6335.1],[2762.3,6330.1],[2758.3,6339.1],[2759.2,6345.4],[2767.3,6353.6],[2765.3,6359.2],[2768.9,6364.5],[2775.1,6363.1],[2786.3,6347.1],[2782.3,6344.1]],[[2897.5,6366.2],[2907.5,6366.2],[2913.5,6372.2],[2920.5,6371.2],[2927.5,6363.2],[2941.5,6362.2],[2943.5,6365.2],[2948.5,6361.2],[2958.6,6361.2],[2965.6,6374.2],[2972.6,6364.2],[2982.0,6364.2],[2988.6,6368.2],[3009.6,6360.8],[3024.6,6351.1],[3008.6,6347.1],[3008.5,6337.6],[3004.6,6336.1],[3001.3,6341.9],[2983.6,6337.1],[2969.4,6342.1],[2966.6,6335.1],[2969.6,6331.1],[2953.6,6330.1],[2955.6,6319.1],[2953.6,6312.1],[2941.5,6311.6]],[[2637.1,6376.2],[2646.1,6370.2],[2637.1,6364.2],[2637.1,6359.2],[2616.1,6363.2],[2614.1,6368.2],[2616.2,6372.8],[2626.1,6372.2],[2637.1,6376.2]],[[2815.4,6382.2],[2819.8,6379.4],[2819.7,6371.8],[2828.4,6366.0],[2827.4,6357.2],[2812.3,6356.7],[2799.3,6372.2],[2799.3,6376.2],[2815.4,6382.2]],[[2471.9,6382.2],[2477.9,6387.2],[2542.0,6379.2],[2526.0,6367.2],[2511.0,6371.2],[2513.5,6362.2],[2501.0,6356.1],[2501.0,6351.1],[2512.0,6343.1],[2518.0,6351.1],[2533.0,6350.1],[2543.2,6355.5],[2556.0,6352.1],[2541.0,6348.1],[2536.0,6343.1],[2535.0,6336.1]],[[2571.0,6401.2],[2577.1,6399.2],[2587.1,6388.2],[2612.1,6389.2],[2611.5,6394.2],[2602.1,6396.2],[2596.1,6394.2]],[[2523.0,6383.2],[2525.0,6389.2],[2540.0,6395.2],[2543.0,6404.2],[2550.2,6399.5],[2568.8,6395.7],[2573.1,6401.2]],[[2858.4,6375.7],[2841.4,6379.8],[2838.4,6384.2],[2830.4,6383.2],[2817.4,6401.2],[2821.0,6405.6],[2827.4,6403.2]],[[2609.1,6410.2],[2622.1,6407.2],[2626.1,6412.2],[2631.1,6404.2],[2645.2,6393.6],[2662.2,6392.2],[2661.2,6397.2]],[[2441.9,6412.2],[2450.9,6410.2],[2463.9,6393.2],[2470.9,6395.2],[2474.9,6406.2],[2483.9,6386.2]],[[2442.9,6414.2],[2429.9,6403.2],[2431.9,6398.2],[2424.9,6387.2],[2432.9,6392.2],[2443.9,6389.2],[2441.9,6373.2],[2458.8,6383.4],[2467.8,6384.6],[2471.9,6382.2],[2471.9,6376.2]],[[2657.2,6398.2],[2661.2,6397.2],[2675.2,6405.2],[2666.9,6428.5],[2678.1,6433.4],[2677.2,6438.3],[2681.2,6445.3],[2692.2,6448.3],[2695.2,6439.3],[2704.0,6436.2],[2717.9,6416.9],[2746.3,6422.2],[2743.4,6427.0],[2733.3,6429.2],[2738.3,6435.2],[2748.3,6432.8],[2753.3,6426.2],[2758.3,6425.2]],[[2764.3,6444.3],[2773.3,6447.3],[2784.2,6442.7],[2788.3,6433.2],[2783.3,6423.2],[2794.2,6419.0]],[[2783.3,6423.2],[2777.3,6406.2],[2770.3,6400.2],[2763.3,6385.2],[2753.9,6387.1],[2750.3,6391.2],[2751.3,6407.2],[2746.3,6412.2],[2731.1,6407.4],[2722.3,6398.7],[2733.9,6392.5],[2750.3,6391.2]],[[2764.3,6444.3],[2761.3,6487.3],[2765.3,6493.3],[2774.3,6486.3],[2773.3,6447.3]],[[2753.3,6286.1],[2728.6,6295.9],[2709.2,6314.1]],[[2798.4,6292.9],[2776.3,6286.3],[2753.3,6286.1]],[[1712.1,4647.4],[1616.5,4647.4]],[[6625.9,11420.0],[6610.2,11407.3],[6590.5,11402.8],[6570.8,11407.3],[6555.0,11420.0]],[[6805.9,11420.0],[6790.2,11407.3],[6770.5,11402.8],[6750.8,11407.3],[6735.0,11420.0]],[[3631.2,11420.0],[3615.5,11407.3],[3595.8,11402.8],[3576.1,11407.3],[3560.4,11420.0]],[[3451.2,11420.0],[3435.5,11407.3],[3415.8,11402.8],[3396.1,11407.3],[3380.4,11420.0]],[[6445.9,11420.0],[6430.2,11407.3],[6410.5,11402.8],[6390.8,11407.3],[6375.0,11420.0]],[[6265.9,11420.0],[6250.2,11407.3],[6230.5,11402.8],[6210.8,11407.3],[6195.0,11420.0]],[[3811.2,11420.0],[3795.5,11407.3],[3775.8,11402.8],[3756.1,11407.3],[3740.4,11420.0]],[[3991.2,11420.0],[3975.5,11407.3],[3955.8,11402.8],[3936.1,11407.3],[3920.4,11420.0]],[[8791.0,1161.4],[8791.0,1860.0]],[[8791.0,1860.0],[8991.0,1860.0]],[[8991.0,1842.0],[8991.0,1178.0]],[[12192.7,3309.8],[12183.9,3307.8],[12183.9,3282.0],[12193.7,3280.0],[12933.8,3280.0],[12944.6,3283.0],[12944.6,3306.8],[12934.8,3309.8]],[[12192.7,3281.0],[12192.7,3309.8],[12196.7,3313.8],[12929.8,3313.8],[12934.8,3309.8],[12934.8,3281.0]],[[12202.6,3313.8],[12205.6,3332.6],[12238.2,3330.7],[12239.2,3313.8]],[[12889.3,3313.8],[12892.3,3332.6],[12924.9,3330.7],[12925.9,3313.8]],[[12225.4,3438.9],[12246.1,3441.9],[12880.4,3441.9],[12902.2,3438.9]],[[12225.4,3450.8],[12225.4,3332.6]],[[12215.5,3331.6],[12214.5,3454.8],[12218.4,3458.8],[12224.6,3456.9],[12225.4,3450.8]],[[12904.1,3331.6],[12904.1,3445.9],[12900.6,3452.3],[12906.0,3458.5],[12914.0,3452.8],[12912.0,3332.6]],[[12215.5,3438.9],[12198.7,3439.9],[12198.7,3463.7],[12201.6,3465.7],[12238.2,3465.7],[12243.1,3462.7],[12884.4,3462.7],[12888.3,3465.7],[12924.9,3465.7],[12929.8,3462.7],[12929.8,3440.9],[12913.0,3438.9]],[[10833.2,7196.7],[10834.0,7454.1],[10833.2,7456.6],[10804.0,7456.6],[10802.3,7085.6],[10804.8,6833.8],[10831.5,6833.8],[10834.0,6837.8],[10833.2,7098.5],[10827.5,7092.9]],[[10868.9,7121.8],[10863.4,7110.9],[10854.0,7105.4],[10851.0,7099.7],[10833.2,7098.5]],[[10803.1,7211.1],[10819.4,7210.3],[10831.5,7196.7],[10851.8,7195.9],[10853.4,7190.2],[10862.4,7186.2],[10867.5,7178.5],[10868.9,7161.3],[10892.4,7161.3],[10894.8,7158.8]],[[10894.8,7158.8],[10893.2,7133.1],[10868.9,7133.1]],[[10903.7,7144.4],[10902.1,7158.8],[10905.4,7162.1],[10904.6,7174.9],[10901.3,7178.2],[10896.4,7177.3],[10896.4,7167.7],[10892.4,7161.3]],[[10877.8,7162.1],[10877.0,7293.2],[10921.6,7293.2],[10920.0,7163.7],[10927.2,7158.1],[10931.3,7145.2],[10920.0,7131.5]],[[10920.0,7131.5],[10920.0,7028.5],[10923.2,7024.5],[10923.2,7006.0],[10920.0,7001.1],[10877.8,7001.1],[10877.8,7133.1]],[[8400.9,9150.5],[8398.3,9150.5],[8389.1,9136.4],[8389.1,8276.4],[8398.3,8262.3],[8400.9,8262.3]],[[8418.0,8268.2],[8403.6,8257.6],[8400.9,8260.0],[8400.9,9154.0],[8411.4,9150.5],[8418.0,9141.1],[8415.4,9138.8],[8417.2,8842.9],[8414.8,8711.8],[8417.2,8570.7],[8415.4,8275.2],[8418.0,8268.2]],[[8598.6,11420.0],[8585.0,11412.3],[8570.0,11409.8],[8555.0,11412.3],[8541.4,11420.0]],[[10328.6,11420.0],[10315.0,11412.3],[10300.0,11409.8],[10285.0,11412.3],[10271.4,11420.0]],[[8778.6,11420.0],[8765.0,11412.3],[8750.0,11409.8],[8735.0,11412.3],[8721.4,11420.0]],[[8958.6,11420.0],[8945.0,11412.3],[8930.0,11409.8],[8915.0,11412.3],[8901.4,11420.0]],[[10148.6,11420.0],[10135.0,11412.3],[10120.0,11409.8],[10105.0,11412.3],[10091.4,11420.0]],[[9968.6,11420.0],[9955.0,11412.3],[9940.0,11409.8],[9925.0,11412.3],[9911.4,11420.0]],[[10332.3,6251.0],[9332.3,6251.0]],[[2255.0,10032.4],[2251.5,10014.9],[2241.8,10000.6],[2227.5,9991.0],[2210.0,9987.4],[2192.5,9991.0],[2178.2,10000.6],[2168.5,10014.9],[2165.0,10032.4]],[[2435.0,10032.4],[2431.5,10014.9],[2421.8,10000.6],[2407.5,9991.0],[2390.0,9987.4],[2372.5,9991.0],[2358.2,10000.6],[2348.5,10014.9],[2345.0,10032.4]],[[1805.0,10032.4],[1670.0,10032.4]],[[1722.0,10002.4],[1670.0,10032.4]],[[1083.2,10032.4],[1081.6,10020.7],[1070.1,10000.7],[1060.7,9993.5],[1038.2,9987.4],[1015.7,9993.5],[1006.3,10000.7],[994.8,10020.7],[993.2,10032.4]],[[903.2,10032.4],[899.7,10014.9],[890.0,10000.6],[875.7,9991.0],[858.2,9987.4],[840.7,9991.0],[826.4,10000.6],[816.7,10014.9],[813.2,10032.4]],[[1443.2,10032.4],[1578.2,10032.4]],[[1526.2,10002.4],[1578.2,10032.4]],[[2075.0,10032.4],[2071.5,10014.9],[2061.8,10000.6],[2047.5,9991.0],[2030.0,9987.4],[2012.5,9991.0],[1998.2,10000.6],[1988.5,10014.9],[1985.0,10032.4]],[[1895.0,10032.4],[1891.5,10014.9],[1881.8,10000.6],[1867.5,9991.0],[1850.0,9987.4],[1832.5,9991.0],[1818.2,10000.6],[1808.5,10014.9],[1805.0,10032.4]],[[1263.2,10032.4],[1261.6,10020.7],[1250.1,10000.7],[1240.7,9993.5],[1218.2,9987.4],[1195.7,9993.5],[1186.3,10000.7],[1174.8,10020.7],[1173.2,10032.4]],[[1443.2,10032.4],[1439.7,10014.9],[1430.0,10000.6],[1415.7,9991.0],[1398.2,9987.4],[1380.7,9991.0],[1366.4,10000.6],[1356.7,10014.9],[1353.2,10032.4]],[[7703.2,10300.0],[7696.8,10286.9],[7686.9,10276.7],[7674.4,10270.1],[7660.0,10267.8],[7645.6,10270.1],[7633.1,10276.7],[7623.2,10286.9],[7616.8,10300.0]],[[7883.2,10300.0],[7876.8,10286.9],[7866.9,10276.7],[7854.4,10270.1],[7840.0,10267.8],[7825.6,10270.1],[7813.1,10276.7],[7803.2,10286.9],[7796.8,10300.0]],[[7294.3,10300.0],[7288.0,10286.9],[7278.1,10276.7],[7265.5,10270.1],[7251.2,10267.8],[7236.8,10270.1],[7224.2,10276.7],[7214.3,10286.9],[7208.0,10300.0]],[[7114.3,10300.0],[7108.0,10286.9],[7098.1,10276.7],[7085.5,10270.1],[7071.2,10267.8],[7056.8,10270.1],[7044.2,10276.7],[7034.3,10286.9],[7028.0,10300.0]],[[7523.2,10300.0],[7516.8,10286.9],[7506.9,10276.7],[7494.4,10270.1],[7480.0,10267.8],[7465.6,10270.1],[7453.1,10276.7],[7443.2,10286.9],[7436.8,10300.0]],[[7343.2,10300.0],[7336.8,10286.9],[7326.9,10276.7],[7314.4,10270.1],[7300.0,10267.8],[7285.6,10270.1],[7273.1,10276.7],[7263.2,10286.9],[7256.8,10300.0]],[[7474.3,10300.0],[7468.0,10286.9],[7458.1,10276.7],[7445.5,10270.1],[7431.2,10267.8],[7416.8,10270.1],[7404.2,10276.7],[7394.3,10286.9],[7388.0,10300.0]],[[7654.3,10300.0],[7648.0,10286.9],[7638.1,10276.7],[7625.5,10270.1],[7611.2,10267.8],[7596.8,10270.1],[7584.2,10276.7],[7574.3,10286.9],[7568.0,10300.0]],[[11800.9,9625.2],[11797.4,9607.7],[11787.7,9593.4],[11773.4,9583.7],[11755.9,9580.2],[11738.4,9583.7],[11724.1,9593.4],[11714.5,9607.7],[11710.9,9625.2]],[[11800.9,9625.2],[11804.5,9642.7],[11814.1,9657.0],[11828.4,9666.7],[11845.9,9670.2],[11863.4,9666.7],[11877.7,9657.0],[11887.4,9642.7],[11890.9,9625.2]],[[11620.9,9625.2],[11624.5,9642.7],[11634.1,9657.0],[11648.4,9666.7],[11665.9,9670.2],[11683.4,9666.7],[11697.7,9657.0],[11707.4,9642.7],[11710.9,9625.2]],[[11620.9,9625.2],[11617.4,9607.7],[11607.7,9593.4],[11593.4,9583.7],[11575.9,9580.2]],[[12250.9,9625.2],[12385.9,9625.2]],[[12334.0,9595.2],[12385.9,9625.2]],[[12334.0,9655.2],[12385.9,9625.2]],[[14446.7,9625.2],[14443.1,9607.7],[14433.5,9593.4],[14419.2,9583.7],[14401.7,9580.2],[14384.2,9583.7],[14369.9,9593.4],[14360.2,9607.7],[14356.7,9625.2]],[[14266.7,9625.2],[14270.2,9642.7],[14279.9,9657.0],[14294.2,9666.7],[14311.7,9670.2],[14329.2,9666.7],[14343.5,9657.0],[14353.1,9642.7],[14356.7,9625.2]],[[14446.7,9625.2],[14450.2,9642.7],[14459.9,9657.0],[14474.2,9666.7],[14491.7,9670.2],[14509.2,9666.7],[14523.5,9657.0],[14533.1,9642.7],[14536.7,9625.2]],[[14581.7,9580.2],[14564.2,9583.7],[14549.9,9593.4],[14540.2,9607.7],[14536.7,9625.2]],[[13906.7,9625.2],[13771.7,9625.2]],[[13823.6,9595.2],[13771.7,9625.2]],[[13823.6,9655.2],[13771.7,9625.2]],[[11980.9,9625.2],[11977.4,9607.7],[11967.7,9593.4],[11953.4,9583.7],[11935.9,9580.2],[11918.4,9583.7],[11904.1,9593.4],[11894.5,9607.7],[11890.9,9625.2]],[[12160.9,9625.2],[12157.4,9607.7],[12147.7,9593.4],[12133.4,9583.7],[12115.9,9580.2],[12098.4,9583.7],[12084.1,9593.4],[12074.5,9607.7],[12070.9,9625.2]],[[14266.7,9625.2],[14263.1,9607.7],[14253.5,9593.4],[14239.2,9583.7],[14221.7,9580.2],[14204.2,9583.7],[14189.9,9593.4],[14180.2,9607.7],[14176.7,9625.2]],[[14150.0,9666.3],[14169.4,9649.7],[14176.7,9625.2]],[[14086.7,9625.2],[14083.1,9607.7],[14073.5,9593.4],[14059.2,9583.7],[14041.7,9580.2],[14024.2,9583.7],[14009.9,9593.4],[14000.2,9607.7],[13996.7,9625.2]],[[14720.0,9660.1],[14720.0,9610.1]],[[14690.0,9610.1],[14690.0,9660.1]],[[14690.0,5700.1],[14690.0,9610.1]],[[14719.5,9660.1],[14719.5,5662.0]],[[14695.5,5662.0],[14695.5,9660.1]],[[10334.8,6989.5],[10081.8,6736.5]],[[10349.3,7004.0],[10067.3,6722.0]],[[10054.6,6734.7],[10336.6,7016.7]],[[10350.3,7003.0],[10682.3,7003.0]],[[10682.3,6407.0],[10068.3,6407.0]],[[10068.3,6407.0],[10068.3,6721.0]],[[10068.3,6721.0],[10350.3,7003.0]],[[10332.3,7041.0],[10682.3,7041.0]],[[10682.3,7021.0],[10332.3,7021.0]],[[10673.3,7902.0],[10673.3,7041.0]],[[10673.3,7041.0],[10332.3,7041.0]],[[10332.3,7041.0],[10332.3,7902.0]],[[10682.3,7902.0],[10332.3,7902.0]],[[1760.2,6620.6],[1909.2,6620.6]],[[1780.2,6522.5],[1789.4,6548.6],[1805.1,6570.9],[1826.2,6588.0],[1851.7,6599.0]],[[1760.2,6470.6],[1760.2,6620.6]],[[1780.2,6515.6],[1788.9,6544.6],[1805.5,6569.2],[1828.5,6587.8],[1856.6,6599.0]],[[1780.2,6521.6],[1789.5,6548.0],[1805.4,6570.5],[1826.7,6587.9],[1852.5,6599.0]],[[3180.0,6259.1],[3180.0,6359.1]],[[3200.0,6359.1],[3200.0,6259.1]],[[3182.0,6265.1],[3182.0,6359.1]],[[3180.0,6359.1],[3180.0,6599.1]],[[1760.2,6019.0],[1760.2,6119.0]],[[1780.2,6119.0],[1780.2,6019.0]],[[1780.2,6593.0],[1780.2,6025.0]],[[1762.2,6025.0],[1762.2,6119.0]],[[1760.2,6119.0],[1760.2,6599.0]],[[1780.2,6599.0],[1780.2,6119.0]],[[2260.2,6599.1],[2160.2,6599.1]],[[2160.2,6619.1],[2260.2,6619.1]],[[2166.2,6617.1],[2260.2,6617.1]],[[3180.0,6599.1],[2166.2,6599.1]],[[3200.0,6599.1],[2260.2,6599.1]],[[2260.2,6619.1],[3200.2,6619.1]],[[2060.2,6599.0],[1960.2,6599.0]],[[2054.2,6601.0],[1960.2,6601.0]],[[1960.2,6599.0],[1760.2,6599.0]],[[14592.0,3284.4],[14592.0,3950.6]],[[14595.0,3281.5],[14595.0,3953.5]],[[14610.0,3280.0],[14610.0,3955.0]],[[14610.0,3955.0],[14720.0,3955.0]],[[14592.0,3959.4],[14592.0,4625.6]],[[14594.9,3956.5],[14594.9,4628.5]],[[14610.0,3955.0],[14610.0,4630.0]],[[8170.0,6619.0],[8170.0,6800.8]],[[8170.0,7601.8],[8170.0,10299.8]],[[10332.0,9471.5],[10332.0,9620.5]],[[10350.0,9622.0],[11152.0,9622.0]],[[11170.0,9488.0],[10350.0,9488.0]],[[10350.0,9488.0],[10350.0,9604.0]],[[10350.0,9604.0],[11170.0,9604.0]],[[10332.0,9081.5],[10332.0,9468.5]],[[10350.0,9470.0],[11170.0,9470.0]],[[11170.0,9098.0],[10350.0,9098.0]],[[10350.0,9098.0],[10350.0,9452.0]],[[10350.0,9452.0],[11170.0,9452.0]],[[11010.0,1160.0],[11010.0,2160.0]],[[11040.0,2160.0],[11040.0,1160.0]],[[11040.0,1522.4],[11040.0,2522.4]],[[11070.0,2522.4],[11070.0,1522.4]],[[11152.0,9630.0],[11152.0,11410.0]],[[3490.0,9349.5],[3490.0,9279.5]],[[3410.0,9411.5],[3434.1,9406.6],[3453.8,9393.4],[3467.1,9373.6],[3472.0,9349.5]],[[3410.0,9429.5],[3441.1,9423.2],[3466.6,9406.1],[3483.7,9380.7],[3490.0,9349.5]],[[3410.0,9411.5],[3434.1,9406.6],[3453.8,9393.4],[3467.1,9373.6],[3472.0,9349.5]],[[3472.0,9349.5],[3472.0,9279.5]],[[3400.0,9569.6],[3400.0,9519.6]],[[3270.0,9681.6],[3292.6,9679.3],[3313.6,9672.8],[3332.6,9662.5],[3349.2,9648.8],[3362.9,9632.2],[3373.2,9613.2],[3379.7,9592.2],[3382.0,9569.6]],[[3270.0,9699.6],[3296.2,9697.0],[3320.6,9689.4],[3342.7,9677.4],[3361.9,9661.5],[3377.8,9642.3],[3389.8,9620.2],[3397.4,9595.8],[3400.0,9569.6]],[[3270.0,9681.6],[3292.6,9679.3],[3313.6,9672.8],[3332.6,9662.5],[3349.2,9648.8],[3362.9,9632.2],[3373.2,9613.2],[3379.7,9592.2],[3382.0,9569.6]],[[3382.0,9569.6],[3382.0,9519.6]],[[3382.0,9519.6],[3240.0,9519.6]],[[3400.0,9279.5],[3490.0,9279.5]],[[3490.0,9279.5],[3490.0,8001.8]],[[3490.0,8001.8],[3400.0,8001.8]],[[3240.0,9519.5],[3400.0,9519.5]],[[3400.0,9519.5],[3400.0,7781.8]],[[3400.0,7781.8],[3240.0,7781.8]],[[3472.0,7931.8],[3472.0,8001.8]],[[3490.0,8001.8],[3490.0,7931.8]],[[3490.0,7931.8],[3483.9,7901.2],[3466.6,7875.2],[3440.6,7857.9],[3410.0,7851.8]],[[3472.0,7931.8],[3467.3,7908.1],[3453.8,7888.0],[3433.7,7874.5],[3410.0,7869.8]],[[3382.0,7731.8],[3382.0,7781.8]],[[3400.0,7781.8],[3400.0,7731.8]],[[3400.0,7731.8],[3397.4,7705.6],[3389.8,7681.2],[3377.8,7659.1],[3361.9,7639.9],[3342.7,7624.0],[3320.6,7612.0],[3296.2,7604.5],[3270.0,7601.8]],[[3382.0,7731.8],[3379.8,7709.9],[3373.5,7689.0],[3363.2,7669.7],[3349.2,7652.6],[3332.1,7638.6],[3312.9,7628.3],[3292.0,7622.0],[3270.0,7619.8]],[[12650.0,3110.0],[11850.0,3110.0]],[[11850.0,3140.0],[12650.0,3140.0]],[[3258.0,6774.1],[3258.0,6619.1]],[[3200.0,6259.4],[3200.0,6619.1]],[[3200.0,6619.1],[3258.0,6619.1]],[[3258.0,6619.1],[3258.0,6259.4]],[[3258.0,6259.4],[3200.0,6259.4]],[[11850.0,5530.0],[11850.0,4930.0]],[[11832.0,4930.0],[11832.0,5530.0]],[[258.0,6739.0],[258.0,6139.0]],[[9194.3,6019.0],[9194.3,6619.0]],[[3910.0,4662.0],[3110.0,4662.0]],[[1760.0,4662.0],[1560.0,4662.0]],[[3240.5,10340.0],[3640.2,10340.0]],[[3640.2,10300.0],[3240.5,10300.0]],[[3683.7,2430.0],[3683.7,2680.0]],[[3683.7,2680.0],[3910.0,2680.0]],[[11034.3,4930.0],[10470.3,4930.0]],[[8790.0,2278.0],[9390.0,2278.0]],[[9390.0,2260.0],[8790.0,2260.0]],[[10682.3,7921.7],[10332.3,7921.7]],[[3564.0,2430.0],[3910.0,2430.0]],[[3910.0,2412.0],[3564.0,2412.0]],[[10802.3,6251.0],[10452.3,6251.0]],[[13320.0,5548.0],[14070.0,5548.0]],[[14070.0,5530.0],[13320.0,5530.0]],[[11100.0,5548.0],[11850.0,5548.0]],[[11850.0,5530.0],[11100.0,5530.0]],[[3240.5,11220.0],[3640.2,11220.0]],[[3640.2,11180.0],[3240.5,11180.0]],[[13060.0,3062.0],[12460.0,3062.0]],[[3723.0,6569.1],[3260.0,6569.1]],[[3724.4,6571.0],[3258.6,6571.0]],[[3725.0,6575.4],[3258.0,6575.4]],[[3258.0,6619.1],[3725.0,6619.1]],[[8390.0,9943.2],[8390.0,10860.2]],[[8391.1,9941.8],[8391.1,10861.6]],[[8393.8,9941.2],[8393.8,10862.2]],[[8420.0,10862.2],[8420.0,9941.2]],[[11054.5,4928.6],[11449.7,4844.6]],[[11445.5,4825.1],[11050.3,4909.1]],[[11447.0,4825.5],[11049.1,4910.1]],[[11448.0,4827.1],[11048.9,4911.9]],[[11052.5,4929.1],[11451.6,4844.2]],[[11052.4,3513.2],[11447.6,3429.2]],[[11443.4,3409.7],[11048.3,3493.7]],[[11445.0,3410.1],[11047.0,3494.7]],[[11445.9,3411.7],[11046.8,3496.5]],[[11050.5,3513.7],[11449.5,3428.8]],[[11450.0,4804.7],[11056.4,4713.8]],[[11451.2,4805.8],[11054.8,4714.2]],[[11451.4,4807.6],[11053.9,4715.8]],[[11049.9,4732.9],[11447.5,4824.7]],[[11447.9,3389.3],[11054.3,3298.4]],[[11449.1,3390.4],[11052.7,3298.8]],[[11449.3,3392.2],[11051.8,3300.4]],[[11047.8,3317.5],[11445.4,3409.3]],[[14720.0,5632.0],[14670.0,5632.0]],[[14670.0,5662.0],[14720.0,5662.0]],[[13370.0,5632.0],[13320.0,5632.0]],[[13320.0,5662.0],[13370.0,5662.0]],[[14670.0,5632.0],[13370.0,5632.0]],[[13370.0,5662.0],[14670.0,5662.0]],[[10852.3,5638.0],[10802.3,5638.0]],[[10802.3,5668.0],[10852.3,5668.0]],[[11850.3,5638.0],[11800.3,5638.0]],[[11800.3,5668.0],[11850.3,5668.0]],[[11800.3,5638.0],[10852.3,5638.0]],[[10852.3,5668.0],[11800.3,5668.0]],[[8169.9,6291.1],[8169.9,6338.9]],[[8169.9,6038.5],[8169.9,6599.5]],[[8187.9,6599.5],[8187.9,6038.5]],[[8187.9,6055.0],[8699.9,6055.0]],[[8699.9,6583.0],[8187.9,6583.0]],[[8699.9,6583.0],[8699.9,6055.0]],[[8699.9,6055.0],[8189.9,6055.0]],[[8189.9,6055.0],[8189.9,6583.0]],[[8189.9,6583.0],[8699.9,6583.0]],[[3683.7,2430.0],[3564.7,2430.0]],[[3665.7,2548.0],[3657.9,2509.1],[3636.4,2477.3],[3604.7,2455.9],[3565.7,2448.0]],[[3683.7,2560.0],[3683.7,2430.0]],[[3683.7,2680.0],[3683.7,2561.0]],[[3565.7,2662.0],[3604.7,2654.1],[3636.4,2632.7],[3657.9,2600.9],[3665.7,2562.0]],[[3563.7,2680.0],[3683.7,2680.0]],[[3240.5,10300.0],[3600.5,10300.0]],[[3600.5,10282.0],[3458.5,10282.0]],[[3258.5,10082.0],[3262.5,10122.3],[3274.2,10159.8],[3292.6,10193.8],[3317.0,10223.4],[3346.6,10247.8],[3380.6,10266.3],[3418.2,10277.9],[3458.5,10282.0]],[[3258.5,10082.0],[3258.5,9680.0]],[[3240.5,9680.0],[3240.5,10300.0]],[[3259.5,10081.0],[3259.5,9680.0]],[[3259.5,10081.0],[3263.5,10121.3],[3275.2,10158.8],[3293.6,10192.8],[3318.0,10222.4],[3347.6,10246.8],[3381.6,10265.3],[3419.2,10276.9],[3459.5,10281.0]],[[3258.5,10081.0],[3262.5,10121.5],[3274.3,10159.2],[3292.8,10193.4],[3317.3,10223.1],[3347.1,10247.7],[3381.2,10266.2],[3418.9,10277.9],[3459.5,10282.0]],[[3601.5,10281.0],[3459.5,10281.0]],[[3258.0,7598.3],[3258.0,7191.5]],[[3257.3,7599.7],[3257.3,7190.1]],[[3240.0,7189.5],[3240.0,7600.3]],[[3255.8,7600.3],[3255.8,7189.5]],[[3258.0,7186.0],[3258.0,6776.1]],[[3257.3,7187.4],[3257.3,6774.7]],[[3240.0,6774.1],[3131.0,6774.1]],[[3240.0,6774.1],[3240.0,7188.0]],[[3255.8,7188.0],[3255.8,6774.1]],[[3240.0,7583.8],[3240.0,6792.1]],[[3240.0,6792.1],[3131.0,6792.1]],[[9390.0,3138.5],[9390.0,2713.5]],[[9389.3,3139.9],[9389.3,2712.1]],[[9387.8,3140.5],[9387.8,2711.5]],[[8790.0,3124.0],[9372.0,3124.0]],[[9372.0,3124.0],[9372.0,2728.0]],[[9372.0,2728.0],[8790.0,2728.0]],[[11438.8,4930.0],[11056.1,4930.0]],[[11440.2,4930.7],[11054.7,4930.7]],[[11440.8,4932.2],[11054.1,4932.2]],[[11054.1,4948.0],[11440.8,4948.0]],[[11052.6,4948.0],[11052.6,5530.0]],[[11070.6,5530.0],[11424.3,5530.0]],[[11424.3,5530.0],[11424.3,4948.0]],[[11424.3,4948.0],[11070.6,4948.0]],[[11070.6,4948.0],[11070.6,5530.0]],[[11048.8,4930.0],[10470.3,4930.0]],[[10470.3,4948.0],[11050.8,4948.0]],[[11052.3,5530.0],[11052.3,4948.0]],[[11034.3,5530.0],[11034.3,4948.0]],[[11034.3,4948.0],[10470.3,4948.0]],[[10470.3,4948.0],[10470.3,5530.0]],[[9390.0,2706.5],[9390.0,2281.5]],[[9389.3,2707.9],[9389.3,2280.1]],[[9387.8,2708.5],[9387.8,2279.5]],[[9372.0,2278.0],[8790.0,2278.0]],[[8790.0,2710.0],[9372.0,2710.0]],[[8790.0,2692.0],[9372.0,2692.0]],[[9372.0,2692.0],[9372.0,2296.0]],[[9372.0,2296.0],[8790.0,2296.0]],[[14720.0,4930.0],[14138.0,4930.0]],[[14138.0,5529.5],[14720.0,5529.5]],[[14720.0,4948.0],[14138.0,4948.0]],[[14138.0,4948.0],[14138.0,5511.5]],[[14138.0,5511.5],[14720.0,5511.5]],[[14117.0,4930.0],[13732.7,4930.0]],[[14118.4,4930.7],[13731.3,4930.7]],[[14119.0,4932.2],[13730.7,4932.2]],[[13730.7,4948.0],[14119.0,4948.0]],[[14120.5,5530.0],[14120.5,4948.0]],[[13747.2,5530.0],[14102.5,5530.0]],[[14102.5,5530.0],[14102.5,4948.0]],[[14102.5,4948.0],[13747.2,4948.0]],[[13747.2,4948.0],[13747.2,5530.0]],[[10802.3,6247.5],[10802.3,5671.5]],[[10801.7,6248.9],[10801.7,5670.1]],[[10800.1,6249.5],[10800.1,5669.5]],[[10452.3,6251.0],[10784.3,6251.0]],[[10452.3,6233.0],[10784.3,6233.0]],[[10784.3,6233.0],[10784.3,5686.0]],[[10784.3,5686.0],[10452.3,5686.0]],[[714.2,6739.0],[1165.9,6739.0]],[[712.7,6139.0],[712.7,6721.0]],[[730.7,6139.0],[730.7,6721.0]],[[730.7,6721.0],[1149.4,6721.0]],[[1149.4,6721.0],[1149.4,6139.0]],[[3110.0,3883.8],[3110.0,4267.6]],[[3110.0,4274.6],[3110.0,4658.5]],[[3110.7,3882.4],[3110.7,4269.1]],[[3110.7,4273.2],[3110.7,4659.9]],[[3112.2,3881.8],[3112.2,4269.6]],[[3128.0,4269.6],[3128.0,3881.8]],[[3112.2,4272.6],[3112.2,4660.5]],[[3128.0,4660.5],[3128.0,4272.6]],[[3128.0,4662.0],[3910.0,4662.0]],[[3910.0,3880.3],[3128.0,3880.3]],[[3910.0,3898.3],[3128.0,3898.3]],[[3128.0,3898.3],[3128.0,4644.0]],[[3128.0,4644.0],[3910.0,4644.0]],[[13725.7,4930.0],[13341.4,4930.0]],[[13727.1,4930.7],[13340.0,4930.7]],[[13727.7,4932.2],[13339.4,4932.2]],[[13339.4,4948.0],[13727.7,4948.0]],[[13729.2,5530.0],[13729.2,4948.0]],[[13355.9,5530.0],[13711.2,5530.0]],[[13711.2,5530.0],[13711.2,4948.0]],[[13711.2,4948.0],[13355.9,4948.0]],[[13355.9,4948.0],[13355.9,5530.0]],[[11828.5,4930.0],[11445.8,4930.0]],[[11829.9,4930.7],[11444.4,4930.7]],[[11830.5,4932.2],[11443.8,4932.2]],[[11443.8,4948.0],[11830.5,4948.0]],[[11832.0,5530.0],[11832.0,4948.0]],[[11442.3,4948.0],[11442.3,5530.0]],[[11460.3,5530.0],[11814.0,5530.0]],[[11814.0,5530.0],[11814.0,4948.0]],[[11814.0,4948.0],[11460.3,4948.0]],[[11460.3,4948.0],[11460.3,5530.0]],[[12459.9,2590.2],[12459.9,3058.5]],[[12460.5,2588.8],[12460.5,3059.9]],[[12462.1,2588.2],[12462.1,3060.5]],[[12477.9,3062.0],[13059.9,3062.0]],[[13059.9,3044.0],[13059.9,2604.7]],[[13059.9,2604.7],[12477.9,2604.7]],[[12477.9,2604.7],[12477.9,3044.0]],[[12477.9,3044.0],[13059.9,3044.0]],[[3564.0,1178.8],[3564.0,1587.4]],[[3564.0,2001.9],[3564.0,2410.5]],[[3564.0,1590.4],[3564.0,1998.9]],[[3910.0,1195.3],[3582.0,1195.3]],[[3582.0,1195.3],[3582.0,2394.0]],[[3582.0,2394.0],[3910.0,2394.0]],[[8810.0,4715.5],[8810.0,3284.5]],[[8806.9,3281.5],[8806.9,4718.5]],[[8780.0,3298.0],[8780.0,4702.0]],[[3110.0,3800.0],[3110.0,3880.0]],[[3230.0,3680.0],[3205.8,3682.4],[3183.3,3689.4],[3162.9,3700.5],[3145.1,3715.1],[3130.5,3732.9],[3119.4,3753.3],[3112.4,3775.8],[3110.0,3800.0]],[[3230.0,3698.0],[3191.0,3705.8],[3157.9,3727.9],[3135.8,3761.0],[3128.0,3800.0]],[[3910.0,3680.0],[3230.0,3680.0]],[[3230.0,3698.0],[3209.4,3700.1],[3190.3,3706.0],[3157.9,3727.9],[3136.0,3760.3],[3130.1,3779.4],[3128.0,3800.0]],[[3128.0,3800.0],[3128.0,3880.0]],[[3128.0,3880.0],[3910.0,3880.0]],[[3910.0,3698.0],[3230.0,3698.0]],[[4750.0,4920.0],[4151.0,4920.0]],[[4740.0,5510.0],[4737.0,5450.7],[4728.2,5393.1],[4713.9,5337.5],[4694.4,5284.2],[4670.0,5233.5],[4640.9,5185.7],[4607.6,5141.1],[4570.1,5099.9],[4528.9,5062.4],[4484.3,5029.1],[4436.5,5000.0],[4385.8,4975.6],[4332.5,4956.1],[4276.9,4941.8],[4219.3,4933.0],[4160.0,4930.0]],[[4750.0,5520.0],[4750.0,4920.0]],[[4740.0,5511.0],[4737.0,5451.6],[4728.2,5393.9],[4713.9,5338.2],[4694.3,5284.8],[4669.9,5234.1],[4640.8,5186.2],[4607.3,5141.4],[4569.8,5100.2],[4528.6,5062.7],[4483.8,5029.2],[4435.9,5000.1],[4385.2,4975.7],[4331.8,4956.1],[4276.1,4941.8],[4218.4,4933.0],[4159.0,4930.0]],[[4739.0,5511.0],[4736.0,5451.7],[4727.2,5394.1],[4712.9,5338.5],[4693.4,5285.2],[4669.0,5234.5],[4639.9,5186.7],[4606.6,5142.1],[4569.1,5100.9],[4527.9,5063.4],[4483.3,5030.1],[4435.5,5001.0],[4384.8,4976.6],[4331.5,4957.1],[4275.9,4942.8],[4218.3,4934.0],[4159.0,4931.0]],[[240.0,7540.0],[240.0,10040.5]],[[240.0,10040.5],[290.0,10040.5]],[[290.0,9540.5],[272.0,9601.9],[259.1,9664.2],[251.4,9727.2],[248.8,9790.5],[251.4,9853.8],[259.1,9916.7],[272.0,9979.1],[290.0,10040.5]],[[290.0,9040.5],[272.0,9101.9],[259.1,9164.2],[251.4,9227.2],[248.8,9290.5],[251.4,9353.8],[259.1,9416.7],[272.0,9479.1],[290.0,9540.5]],[[290.0,8540.5],[272.0,8601.9],[259.1,8664.2],[251.4,8727.2],[248.8,8790.5],[251.4,8853.8],[259.1,8916.7],[272.0,8979.1],[290.0,9040.5]],[[290.0,8040.5],[272.0,8101.9],[259.1,8164.2],[251.4,8227.2],[248.8,8290.5],[251.4,8353.8],[259.1,8416.7],[272.0,8479.1],[290.0,8540.5]],[[290.0,7540.0],[272.0,7601.4],[259.1,7663.8],[251.3,7726.9],[248.8,7790.2],[251.3,7853.6],[259.1,7916.6],[272.0,7979.0],[290.0,8040.5]],[[290.0,7540.0],[240.0,7540.0]],[[13244.1,5611.8],[13185.3,5611.8]],[[13302.1,5611.8],[13243.3,5611.8]],[[13360.0,5611.8],[13301.2,5611.8]],[[13418.0,5611.8],[13359.2,5611.8]],[[13475.9,5611.8],[13417.1,5611.8]],[[13533.9,5611.8],[13475.1,5611.8]],[[13591.8,5611.8],[13533.0,5611.8]],[[13649.8,5611.8],[13591.0,5611.8]],[[13707.7,5611.8],[13648.9,5611.8]],[[13765.7,5611.8],[13706.9,5611.8]],[[13823.6,5611.8],[13764.8,5611.8]],[[13881.6,5611.8],[13822.8,5611.8]],[[13939.5,5611.8],[13880.7,5611.8]],[[13997.5,5611.8],[13938.7,5611.8]],[[14055.4,5611.8],[13996.6,5611.8]],[[14113.4,5611.8],[14054.6,5611.8]],[[14166.3,5631.8],[14157.6,5617.7],[14141.9,5612.2],[14126.3,5617.7],[14117.5,5631.8]],[[14171.3,5611.8],[14112.5,5611.8]],[[13190.3,5591.8],[13199.1,5605.9],[13214.7,5611.4],[13230.4,5605.9],[13239.1,5591.8]],[[10754.6,5611.8],[10695.8,5611.8]],[[10813.6,5611.8],[10754.7,5611.8]],[[10872.5,5611.8],[10813.6,5611.8]],[[10931.4,5611.8],[10872.5,5611.8]],[[10990.3,5611.8],[10931.4,5611.8]],[[11049.2,5611.8],[10990.3,5611.8]],[[11108.1,5611.8],[11049.3,5611.8]],[[11167.0,5611.8],[11108.2,5611.8]],[[11225.9,5611.8],[11167.1,5611.8]],[[11284.8,5611.8],[11226.0,5611.8]],[[11343.8,5611.8],[11284.9,5611.8]],[[11402.7,5611.8],[11343.8,5611.8]],[[11461.6,5611.8],[11402.7,5611.8]],[[11520.5,5611.8],[11461.6,5611.8]],[[11579.4,5611.8],[11520.5,5611.8]],[[11638.3,5611.8],[11579.5,5611.8]],[[11697.2,5611.8],[11638.4,5611.8]],[[11756.1,5611.8],[11697.3,5611.8]],[[11815.1,5611.8],[11756.2,5611.8]],[[11874.0,5611.8],[11815.1,5611.8]],[[11932.9,5611.8],[11874.0,5611.8]],[[11986.8,5631.8],[11978.0,5617.6],[11962.4,5612.1],[11946.7,5617.6],[11937.9,5631.8]],[[11991.8,5611.8],[11932.9,5611.8]],[[10700.8,5591.8],[10709.5,5605.9],[10725.2,5611.5],[10740.9,5605.9],[10749.6,5591.8]],[[760.0,4970.0],[760.0,5969.0]],[[1760.0,5969.0],[1760.0,4970.0]],[[1760.0,5969.0],[760.0,5969.0]],[[760.0,5969.0],[760.0,6019.0]],[[1760.0,6019.0],[1760.0,5969.0]],[[760.0,4920.0],[760.0,4970.0]],[[760.0,4970.0],[1760.0,4970.0]],[[1760.0,4970.0],[1760.0,4920.0]],[[10452.3,5668.0],[10802.3,5668.0]],[[11950.0,3098.0],[13060.0,3098.0]],[[13060.0,3080.0],[11950.0,3080.0]],[[9390.0,3142.0],[8790.0,3142.0]],[[1167.4,6139.0],[1167.4,6721.0]],[[1185.4,6139.0],[1185.4,6721.0]],[[1604.1,6721.0],[1604.1,6139.0]],[[1622.0,6721.0],[1167.4,6721.0]],[[1167.4,6739.0],[1622.1,6739.0]],[[258.0,6139.0],[258.0,6721.0]],[[276.0,6139.0],[276.0,6721.0]],[[694.7,6721.0],[694.7,6139.0]],[[712.7,6721.0],[258.0,6721.0]],[[258.0,6739.0],[712.7,6739.0]],[[13338.0,5530.0],[13338.0,4930.0]],[[13320.0,4930.0],[13320.0,5530.0]],[[8169.9,6037.0],[8702.9,6037.0]],[[8702.9,6019.0],[8169.9,6019.0]],[[1622.0,6139.0],[1622.0,6739.0]],[[10452.3,3298.0],[11052.3,3298.0]],[[13059.9,2568.7],[12459.9,2568.7]],[[12459.9,2586.7],[13059.9,2586.7]],[[10470.3,4123.3],[10901.3,4123.3]],[[10901.3,4123.3],[10901.3,3298.0]],[[10470.3,4125.3],[10901.3,4125.3]],[[10470.3,4123.3],[10470.3,3298.0]],[[10901.3,4930.0],[10901.3,4123.2]],[[10901.3,4123.2],[10470.3,4123.2]],[[10901.3,4121.2],[10470.3,4121.2]],[[10470.3,4948.5],[10470.3,4123.2]],[[4732.0,2708.4],[4732.0,1778.0]],[[4732.0,2244.7],[4732.0,2706.9]],[[4750.0,2706.9],[4750.0,2244.7]],[[4732.0,1779.5],[4732.0,2241.7]],[[4750.0,2241.7],[4750.0,1779.5]],[[4150.0,1778.0],[4750.0,1778.0]],[[4750.0,1760.0],[4150.0,1760.0]],[[4150.0,2726.4],[4750.0,2726.4]],[[4750.0,2708.4],[4150.0,2708.4]],[[4168.0,2708.4],[4730.0,2708.4]],[[4730.0,2708.4],[4730.0,1778.0]],[[4730.0,1778.0],[4168.0,1778.0]],[[4168.0,2708.4],[4168.0,1778.0]],[[14120.0,4648.0],[14120.0,4912.0]],[[14120.0,4648.0],[14320.0,4648.0]],[[14320.0,4630.0],[14120.0,4630.0]],[[14120.0,4930.0],[14320.0,4930.0]],[[14320.0,4912.0],[14120.0,4912.0]],[[10050.3,6739.0],[10050.3,6389.0]],[[9370.3,6398.0],[9370.3,6739.0]],[[9370.3,6739.0],[10030.3,6739.0]],[[10030.3,6739.0],[10030.3,6398.0]],[[9370.3,6398.0],[10030.3,6398.0]],[[14520.0,2098.0],[13900.0,2098.0]],[[13900.0,2108.0],[13960.0,2108.0]],[[14460.0,2108.0],[14520.0,2108.0]],[[8169.9,6619.0],[8702.9,6619.0]],[[8702.9,6601.0],[8169.9,6601.0]],[[9350.3,6739.0],[9350.3,6389.0]],[[9690.0,2190.0],[8990.0,2190.0]],[[8990.0,2220.0],[9690.0,2220.0]],[[9690.0,2150.0],[8990.0,2150.0]],[[8990.0,2180.0],[9690.0,2180.0]],[[9690.0,2230.0],[8990.0,2230.0]],[[8990.0,2260.0],[9690.0,2260.0]],[[14720.0,4630.0],[14320.0,4630.0]],[[14320.0,4630.0],[14320.0,4930.0]],[[14320.0,4930.0],[14720.0,4930.0]],[[3564.0,1178.0],[3910.0,1178.0]],[[14719.0,2160.0],[14520.0,2160.0],[14520.0,3160.0],[14719.0,3160.0],[14719.0,2160.0]],[[13960.0,2107.5],[13960.0,2260.0],[14460.0,2260.0],[14460.0,2107.5],[13960.0,2107.5]],[[1760.0,4680.0],[1760.0,4920.0]],[[3020.0,4680.0],[3020.0,4920.0]],[[3020.0,3540.0],[2891.2,3546.5],[2766.1,3565.6],[2645.3,3596.6],[2529.6,3639.0],[2419.4,3692.1],[2315.5,3755.2],[2218.5,3827.7],[2129.0,3909.0],[2047.7,3998.5],[1975.2,4095.5],[1912.1,4199.4],[1859.0,4309.6],[1816.6,4425.3],[1785.6,4546.1],[1766.5,4671.2],[1760.0,4800.0]],[[3020.0,4800.0],[2960.0,4800.0]],[[2960.0,4800.0],[2960.0,3540.0]],[[2960.0,3540.0],[3020.0,3540.0]],[[3020.0,3540.0],[3020.0,4800.0]],[[10332.3,3280.0],[10332.3,3160.0]],[[9440.0,3280.0],[9440.0,3160.0]],[[9440.0,4112.3],[9531.2,4107.7],[9619.8,4094.2],[9705.4,4072.2],[9787.3,4042.2],[9865.3,4004.6],[9938.9,3959.9],[10007.6,3908.6],[10071.0,3851.0],[10128.6,3787.6],[10179.9,3718.9],[10224.6,3645.3],[10262.2,3567.3],[10292.2,3485.4],[10314.2,3399.8],[10327.7,3311.2],[10332.3,3220.0]],[[9440.0,3220.0],[9500.0,3220.0]],[[9500.0,3220.0],[9500.0,4112.3]],[[9500.0,4112.3],[9440.0,4112.3]],[[9440.0,4112.3],[9440.0,3220.0]],[[13250.0,3280.0],[13250.0,3160.0]],[[13950.0,3280.0],[13950.0,3160.0]],[[13250.0,3220.0],[13253.6,3291.6],[13264.2,3361.1],[13281.5,3428.2],[13305.0,3492.5],[13334.5,3553.7],[13369.5,3611.4],[13409.8,3665.3],[13455.0,3715.0],[13504.7,3760.2],[13558.6,3800.5],[13616.3,3835.5],[13677.5,3865.0],[13741.8,3888.5],[13808.9,3905.8],[13878.4,3916.4],[13950.0,3920.0]],[[13950.0,3220.0],[13890.0,3220.0]],[[13890.0,3220.0],[13890.0,3920.0]],[[13890.0,3920.0],[13950.0,3920.0]],[[13950.0,3920.0],[13950.0,3220.0]],[[1320.0,3460.0],[1560.0,3460.0]],[[1320.0,4260.0],[1560.0,4260.0]],[[1440.0,3460.0],[1358.2,3464.1],[1278.8,3476.3],[1202.1,3496.0],[1128.6,3522.9],[1058.7,3556.6],[992.7,3596.6],[931.1,3642.7],[874.3,3694.3],[822.7,3751.1],[776.6,3812.7],[736.6,3878.7],[702.9,3948.6],[676.0,4022.1],[656.3,4098.8],[644.1,4178.2],[640.0,4260.0]],[[1440.0,4260.0],[1440.0,4200.0]],[[1440.0,4200.0],[640.0,4200.0]],[[640.0,4200.0],[640.0,4260.0]],[[640.0,4260.0],[1440.0,4260.0]],[[6860.0,11420.0],[3240.0,11420.0]],[[3240.0,11420.0],[3240.0,11660.0]],[[3240.0,11660.0],[6860.0,11660.0]],[[6860.0,11660.0],[6860.0,11420.0]],[[6860.0,11580.0],[3240.0,11580.0]],[[6860.0,11500.0],[3240.0,11500.0]],[[6860.0,10670.0],[6860.0,11420.0]],[[6860.0,11420.0],[6980.0,11420.0]],[[6980.0,11420.0],[6980.0,10670.0]],[[6980.0,10670.0],[6860.0,10670.0]],[[6920.0,10690.0],[6920.0,11163.3]],[[6950.0,11163.3],[6950.0,10690.0]],[[6890.0,10926.7],[6890.0,11400.0]],[[6920.0,11400.0],[6920.0,10926.7]],[[7930.0,10300.0],[6980.0,10300.0]],[[6980.0,10300.0],[6980.0,10420.0]],[[6980.0,10420.0],[7930.0,10420.0]],[[7930.0,10420.0],[7930.0,10300.0]],[[7930.0,10380.0],[6980.0,10380.0]],[[7930.0,10340.0],[6980.0,10340.0]],[[9850.0,920.0],[9190.0,920.0]],[[9190.0,920.0],[9190.0,1160.0]],[[9190.0,1160.0],[9850.0,1160.0]],[[9850.0,1160.0],[9850.0,920.0]],[[9850.0,1080.0],[9190.0,1080.0]],[[9850.0,1000.0],[9190.0,1000.0]],[[12480.0,920.0],[11070.0,920.0]],[[11070.0,920.0],[11070.0,1160.0]],[[11070.0,1160.0],[12480.0,1160.0]],[[12480.0,1160.0],[12480.0,920.0]],[[12480.0,1080.0],[11070.0,1080.0]],[[12480.0,1000.0],[11070.0,1000.0]],[[4660.0,1160.0],[6080.0,1160.0]],[[6080.0,1160.0],[6080.0,920.0]],[[6080.0,920.0],[4660.0,920.0]],[[4660.0,920.0],[4660.0,1160.0]],[[4660.0,1000.0],[6080.0,1000.0]],[[4660.0,1080.0],[6080.0,1080.0]],[[10480.0,11420.0],[8390.0,11420.0]],[[8390.0,11420.0],[8390.0,11660.0]],[[8390.0,11660.0],[10480.0,11660.0]],[[10480.0,11660.0],[10480.0,11420.0]],[[10480.0,11580.0],[8390.0,11580.0]],[[10480.0,11500.0],[8390.0,11500.0]],[[14150.0,9660.0],[11930.0,9660.0]],[[11930.0,9660.0],[11930.0,9900.0]],[[11930.0,9900.0],[14150.0,9900.0]],[[14150.0,9900.0],[14150.0,9660.0]],[[14150.0,9820.0],[11930.0,9820.0]],[[14150.0,9740.0],[11930.0,9740.0]],[[13710.0,1160.0],[14363.1,1160.0]],[[14363.1,1160.0],[14363.1,920.0]],[[14363.1,920.0],[13710.0,920.0]],[[13710.0,920.0],[13710.0,1160.0]],[[13710.0,1000.0],[14363.1,1000.0]],[[13710.0,1080.0],[14363.1,1080.0]],[[7210.0,1160.0],[7960.0,1160.0]],[[7960.0,1160.0],[7960.0,920.0]],[[7960.0,920.0],[7210.0,920.0]],[[7210.0,920.0],[7210.0,1160.0]],[[7210.0,1000.0],[7960.0,1000.0]],[[7210.0,1080.0],[7960.0,1080.0]],[[3240.0,7601.8],[3020.0,7601.8]],[[3240.0,6800.8],[3020.0,6800.8]],[[2329.0,6800.8],[2333.2,6882.7],[2345.3,6962.3],[2365.0,7039.0],[2392.0,7112.6],[2425.7,7182.6],[2465.8,7248.7],[2511.9,7310.3],[2563.6,7367.2],[2620.5,7418.9],[2682.2,7465.0],[2748.2,7505.1],[2818.2,7538.9],[2891.8,7565.8],[2968.6,7585.5],[3048.1,7597.7],[3130.0,7601.8]],[[3130.0,6860.8],[3130.0,6800.8]],[[3130.0,6800.8],[2329.0,6800.8]],[[2329.0,6800.8],[2329.0,6860.8]],[[2329.0,6860.8],[3130.0,6860.8]],[[2480.0,10040.0],[770.0,10040.0]],[[770.0,10040.0],[770.0,10280.0]],[[770.0,10280.0],[2480.0,10280.0]],[[2480.0,10280.0],[2480.0,10040.0]],[[2480.0,10200.0],[770.0,10200.0]],[[2480.0,10120.0],[770.0,10120.0]],[[10332.3,8110.0],[10452.3,8110.0]],[[10332.3,8910.0],[10452.3,8910.0]],[[11192.3,8910.0],[11188.4,8830.9],[11176.8,8753.2],[11157.8,8677.3],[11131.4,8603.9],[11098.1,8533.3],[11057.9,8466.2],[11011.2,8403.0],[10958.0,8344.3],[10899.3,8291.2],[10836.2,8244.4],[10769.1,8204.2],[10698.5,8170.9],[10625.0,8144.6],[10549.1,8125.5],[10471.4,8113.9],[10392.3,8110.0]],[[10392.3,8850.0],[10392.3,8910.0]],[[10392.3,8910.0],[11192.3,8910.0]],[[11192.3,8910.0],[11192.3,8850.0]],[[11192.3,8850.0],[10392.3,8850.0]],[[8180.0,11420.0],[6980.0,11420.0]],[[6980.0,11420.0],[6980.0,11660.0]],[[6980.0,11660.0],[8180.0,11660.0]],[[8180.0,11660.0],[8180.0,11420.0]],[[8180.0,11580.0],[6980.0,11580.0]],[[8180.0,11500.0],[6980.0,11500.0]],[[8180.0,6800.8],[8390.0,6800.8]],[[8180.0,7601.8],[8390.0,7601.8]],[[8285.0,7601.8],[8366.9,7597.7],[8446.4,7585.5],[8523.2,7565.8],[8596.8,7538.9],[8666.8,7505.1],[8732.8,7465.0],[8794.5,7418.9],[8851.4,7367.2],[8903.1,7310.3],[8949.2,7248.7],[8989.3,7182.6],[9023.0,7112.6],[9050.0,7039.0],[9069.7,6962.3],[9081.8,6882.7],[9086.0,6800.8]],[[8285.0,6800.8],[8285.0,6860.8]],[[8285.0,6860.8],[9086.0,6860.8]],[[9086.0,6860.8],[9086.0,6800.8]],[[9086.0,6800.8],[8285.0,6800.8]],[[8160.0,4280.0],[8160.0,4700.0]],[[8160.0,4700.0],[8580.0,4700.0]],[[8580.0,4700.0],[8580.0,4280.0]],[[8580.0,4280.0],[8160.0,4280.0]],[[8160.0,4280.0],[8160.0,4700.0],[8580.0,4700.0],[8580.0,4280.0],[8160.0,4280.0]],[[8160.0,4280.0],[8160.0,4700.0]],[[8580.0,4280.0],[8160.0,4280.0]],[[8160.0,4700.0],[8580.0,4700.0]],[[8580.0,4700.0],[8580.0,4280.0]]];

const $=id=>document.getElementById(id),events=(id,fn)=>$(id).onclick=fn
const cv=$('cv'),view=$('view'),sel=$('selected'),room=$('room'),views=$('views'),form=$('form')
let renderer
try{renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch(e){$('notice').textContent='请用已开启硬件加速的 Chrome 或 Edge 打开本页';$('notice').style.display='block';throw e}
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),world=new T.Group();scene.add(world)
scene.add(new T.HemisphereLight(0xfffefa,0xc9d4d8,1.79))
const sun=new T.DirectionalLight(0xfff7ea,1.94)
sun.position.set(-1200,17100,11300);sun.target.position.set(7480,0,5830);scene.add(sun,sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-10200,right:10200,top:10000,bottom:-10000,near:1200,far:34000});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=5
const side=new T.DirectionalLight(0xe4efff,.6);side.position.set(3,4,-5);scene.add(side)
let ceilingLayer
let camera,orb,width,height,normalSize=19200,topdown=false,mode=0,cut=false,focus='',hidden=new Set(),moving=false,measuring=false,mark=null,pointer=null,didMove=false,tools={},objects=new Map(),helper
let pending=0
const note=t=>{$('notice').style.display='block';$('notice').textContent=t;clearTimeout(pending);pending=setTimeout(()=>$('notice').style.display='none',4200)}
const flag=(id,v)=>$(id).classList.toggle('on',v)
const clean=(n,d=3)=>+n.toFixed(d)
const textsafe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const pid=new URL(location.href).searchParams.get("p")||"runfu143"
if(!/^(?:runfu143|[a-f0-9]{32})$/.test(pid))throw Error("无效项目")
const cacheKey="runfu-studio3-"+pid,onDisk=true,route="/p/"+pid+"/";let isHome=pid==="runfu143"
let doc={project:'runfu143',version:1,patch:{},settings:{ceiling:2700,door:2100,sill:950,cab:2400}},rev='0',dirty=false,busy=false,conflict=false,stack=[],future=[],memoryOnly=false
const fields={x:'中心 X · 向右',y:'中心 Y · 向下',w:'X 向尺寸',d:'Y 向尺寸',z:'底标高',h:'高度',a:'顺时针 °'}
function valid(s){
 if(!s||Array.isArray(s.patch)||Array.isArray(s.settings)||s.project!=='runfu143'||s.version!==1||!s.patch||!s.settings)throw Error('非本户型的修改存档')
 for(let [id,p] of Object.entries(s.patch)){
  if(!/^[a-zA-Z0-9-]+$/.test(id)||id==='constructor'||!p||typeof p!=='object')throw Error('存档编号有误')
  for(let [k,n] of Object.entries(p)){
   if(k==='off'&&typeof n==='boolean')continue
   if(!Object.hasOwn(fields,k)||!Number.isFinite(n)||Math.abs(n)>50000000||(['w','d','h'].includes(k)&&n<=0))throw Error('存档参数有误')
  }
 }
 for(let k of ['ceiling','door','sill','cab'])if(!Number.isFinite(s.settings[k])||s.settings[k]>10000||s.settings[k]<0)throw Error('高度参数异常')
 validateTextBoxes(s);return migrated(s)
}
function stat(msg,warn=false){$('save').textContent=msg;$('save').classList.toggle('warn',warn)}
function cache(){
 try{localStorage.setItem(cacheKey,JSON.stringify({rev,dirty,doc}))}catch{memoryOnly=true}
}
async function flush(){
 cache()
 if(!onDisk){stat(memoryOnly?'请导出备份':'已存本浏览器',memoryOnly);return}
 if(busy||conflict)return
 busy=true
 try{
 while(dirty){
  const snapshot=JSON.stringify(doc);stat('正在存盘')
  const r=await fetch(route+'state',{method:'POST',headers:{'Content-Type':'application/json','X-Studio':'3','X-Revision':rev},body:snapshot,keepalive:snapshot.length<50000})
  if(r.status===409){conflict=true;throw Error('另一窗口已修改，已阻止覆盖。请先备份再刷新合并。')}
  if(!r.ok)throw Error('保存失败')
  rev=r.headers.get('X-Revision');dirty=JSON.stringify(doc)!==snapshot;cache()
 }
 stat('已写入本机')
 }catch(e){stat(conflict?'版本冲突 · 请备份':'未写盘 · 请备份',true);note(conflict?e.message:'请检查启动窗口是否仍开着，修改会在重连时重试')}
 finally{busy=false}
}
setInterval(()=>{if(onDisk&&dirty&&!busy&&!conflict)flush()},6000)
addEventListener('beforeunload',e=>{if(dirty&&(onDisk||memoryOnly)){e.preventDefault();e.returnValue=''}})
function change(id,p,reset=false){
 let members=(linked[id]||[]).filter(i=>base.has(i)),prev={...base.get(id),...doc.patch[id]},next=reset?base.get(id):{...prev,...p}
 let angle=(next.a-prev.a)*rad,c=Math.cos(angle),s=Math.sin(angle)
 const active=get(id)
 if(!reset&&active&&isSection(active)){
  if('w' in p&&!('x' in p))Object.assign(p,scaled(active,'w',active.mirror?-1:1,p.w-active.w))
  if('d' in p&&!('y' in p))Object.assign(p,scaled(active,'d',1,p.d-active.d))
 }
 if(!reset&&active&&isOpen(active)&&('x' in p||'y' in p||'w' in p||'d' in p)){
   const next={...active,...p}
   if(active.detached&&!active.infill&&all().some(w=>wallHit(w,next))){p.detached=false}
 }
 commit(()=>{
 if('detached' in p){(doc.custom[id]??={}).detached=p.detached;delete p.detached}
 if(active?.type==='wall'&&!reset){
  for(const other of active.openings||[]){
   let f=get(other)
   if(f.hosts?.length===1&&(angle||next.x!==prev.x||next.y!==prev.y)&&!('w'in p||'d'in p)){
    const offset=relative(f,prev)
    patch(f.id,{...toWorld(offset.x,offset.y,next),a:f.a+next.a-prev.a})
   }
  }
 }
 for(let h of members){
 let sub={...base.get(h),...doc.patch[h]},x=sub.x-prev.x,y=sub.y-prev.y,delta=next.z-prev.z+next.h-prev.h
 if(angle||next.x!==prev.x||next.y!==prev.y||delta)patch(h,{x:clean(next.x+x*c-y*s,4),y:clean(next.y+x*s+y*c,4),a:clean(sub.a+next.a-prev.a,4),z:clean(sub.z+delta,4)})
 }
 if(reset){delete doc.custom[id];delete doc.patch[id];delete doc.design[id];delete doc.remarks[id]}else patch(id,p)
 },[id,...members])
}
let current,onlyCab=false,hideLeaf='',memoTimer
const get=id=>current.byId.get(id)
const all=()=>current.items
function snapshot(){return JSON.stringify(doc)}
function commit(fn,ids=null){
 let before=snapshot();fn()
 if(before===snapshot())return
 const candidate=solveScene(doc)
 for(const item of candidate.items){
  const prev=get(item.id)
  if(item.clash&&item.clash!==prev?.clash&&!item.off&&(!item.clash.startsWith('未吸附')||prev?.hosts?.length)){
   doc=JSON.parse(before);solveScene(doc);rebuild();inspector();draw();note(item.name+' · '+item.clash+'。未应用，可先解除墙体关联。');return false
  }
 }
 
 stack.push(before);if(stack.length>120)stack.shift();future=[];changed(ids);return true
}
function changed(ids){
 dirty=true;flush();recalc();showTour(mode)
 refreshRooms();updateList();layers();inspector();heightPanel();draw()
}
function patch(id,p){
 const q={...doc.patch[id],...p}
 for(let k of Object.keys(q))if(q[k]===(base.get(id)[k]??false))delete q[k]
 if(Object.keys(q).length)doc.patch[id]=q;else delete doc.patch[id]
}
function undo(back){
 let a=back?stack:future,b=back?future:stack
 if(!a.length)return
 b.push(snapshot());doc=JSON.parse(a.pop());changed()
}
events('undo',()=>undo(true));events('redo',()=>undo(false))
function removeObj(g){g.removeFromParent();g.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material?.userData.tmp)c.material.dispose()})}
function remake(id){
 let old=objects.get(id);if(old)removeObj(old)
 let o=get(id),g=build(o,{hideLeaf:o.id===hideLeaf,cut:cut?1120:0,style:doc.style,ceiling:doc.settings.ceiling})
 g.visible=!hidden.has(o.cat)&&!o.off;g.traverse(c=>{if(c.isMesh)c.userData.id=id})
 objects.set(id,g);world.add(g)
}
function rebuild(){for(let id of base.keys())remake(id)}
function highlight(){
 if(helper){removeObj(helper);helper=null}
 const g=objects.get(focus)
 if(g?.visible&&g.children[0].children.length){
 helper=new T.BoxHelper(g,0x096257);helper.material.transparent=true;helper.material.opacity=.86;helper.material.depthTest=false;helper.material.userData.tmp=true;helper.renderOrder=90;scene.add(helper)
 }
}
const planPoints=[]
for(const l of lines)for(let j=1;j<l.length;j++)planPoints.push(l[j-1][0],0,l[j-1][1],l[j][0],0,l[j][1])
const planGeo=new T.BufferGeometry();planGeo.setAttribute('position',new T.Float32BufferAttribute(planPoints,3))
const cad=new T.LineSegments(planGeo,new T.LineBasicMaterial({color:0x07685f,transparent:true,opacity:.78,depthTest:false,depthWrite:false}));cad.renderOrder=32;cad.visible=false;scene.add(cad)
function draw(){
 if(!camera)return
 renderer.render(scene,camera)
 drawTextBoxes()
 drawHandles()
}
function resize(){
 width=view.clientWidth;height=view.clientHeight;renderer.setSize(width,height,false)
 if(!camera)return
 let ratio=width/height
 if(camera.isPerspectiveCamera)camera.aspect=ratio
 else{
 let span=Math.max(normalSize,normalSize*(mode===7?.90:topdown?.925:.865)*ratio)
 camera.left=-span/2;camera.right=span/2;camera.top=span/(ratio*2);camera.bottom=-camera.top
 }
 camera.updateProjectionMatrix();draw()
}
new ResizeObserver(resize).observe(view)
const cams=[
 [[12150,25700,16700],[7550,1220,6000],20200],
 [[7480,24500,5830],[7480,0,5830],16300],
 [[1000,19800,-5000],[7500,1100,6200],20100],
 [[7995,1670,10165],[5530,1040,6850],0],
 [[7770,1610,6580],[6070,1050,2620],0],
 [[10890,1570,8810],[13830,980,7050],0],
 [[9100,1580,7330],[10130,1100,10560],0],
 [[10750,14000,6600],[11750,1180,3150],8150]]
function pose(n,keep=false){
 mode=n;views.selectedIndex=n;let [eye,target,span]=cams[n];normalSize=span;topdown=n===1
 if(!keep&&cut){cut=false;rebuild();highlight()}
 let old=hideLeaf
 hideLeaf=n===11?'8F6':n===20?'8F5':''
 for(let id of new Set([old,hideLeaf]))if(id)remake(id)
 if(old||hideLeaf)highlight()
 showTour(n)
 if(!topdown){cad.visible=false;flag('cad',false);disableTools()}

 orb?.dispose();camera=span?new T.OrthographicCamera(-1,1,1,-1,5,80000):new T.PerspectiveCamera(n>=8?73:55,1,18,66000)
 camera.position.set(...eye);if(topdown)camera.up.set(0,0,-1)
 orb=new OrbitControls(camera,cv);orb.target.set(...target);orb.enableRotate=!topdown;orb.maxPolarAngle=Math.PI*.57;orb.minZoom=.25;orb.maxZoom=80;orb.zoomToCursor=true;orb.screenSpacePanning=true
 if(topdown){orb.mouseButtons.LEFT=T.MOUSE.PAN;orb.touches.ONE=T.TOUCH.PAN}
 orb.update();orb.addEventListener('change',draw)
 markMode()
 resize()
}
views.onchange=()=>pose(views.selectedIndex);events('home',()=>pose(0))
events('cut',()=>{cut=!cut;flag('cut',cut);rebuild();highlight();draw();markMode()})
events('cad',()=>{if(!topdown)pose(1);cad.visible=!cad.visible;flag('cad',cad.visible);draw()})
function disableTools(){endTextMode();cancelGesture();measuring=moving=false;flag('drag',false);flag('measure',false);if(mark){removeObj(mark);mark=null}tools={};cv.style.cursor='';if(orb)orb.enabled=true}
events('measure',()=>{if(!topdown)pose(1);let on=!measuring;disableTools();measuring=on;flag('measure',on);if(on){cv.style.cursor='crosshair';note('依次点击两个平面点，靠近墙角时自动吸附')}draw()})
function distance(p){
 let dist=(camera.right-camera.left)/camera.zoom/width*9,snap=null;for(let l of lines.slice(0,269))for(let a of l){let d=Math.hypot(p.x-a[0],p.z-a[1]);if(d<dist){snap=a;dist=d}}if(snap)p.set(snap[0],0,snap[1])
 if(!tools.first){
 if(mark){removeObj(mark);mark=null}
 tools.first=p;note('起点 '+clean(p.x,1)+' / '+clean(p.z,1)+' mm，请点终点')
 }else{
 const a=tools.first;tools.first=null
 mark=new T.Line(new T.BufferGeometry().setFromPoints([a,p]),new T.LineBasicMaterial({color:0xc65d25,depthTest:false,transparent:true}));mark.material.userData.tmp=true;mark.renderOrder=35;scene.add(mark)
 $('mode').textContent='距离 '+clean(p.distanceTo(a),1)+' mm　ΔX '+clean(p.x-a.x,1)+'　ΔY '+clean(p.z-a.z,1)
 }draw()
}
const option=(k,n)=>'<option value="'+textsafe(k)+'">'+textsafe(n)+'</option>'
room.innerHTML=option('','所有空间')+[...new Set(db.items.map(o=>o.room))].map(n=>option(n,n)).join('')
function refreshRooms(){
 let old=room.value;room.innerHTML=option('','所有空间')+[...new Set(all().map(o=>o.room))].map(n=>option(n,n)).join('')
 if(all().some(o=>o.room===old))room.value=old
}
function updateList(){
 const q=$('search').value.toLowerCase()
 const found=all().filter(o=>(!onlyCab||isCabinet(o))&&(!room.value||o.room===room.value)&&(o.id+' '+o.room+o.src+o.name+base.get(o.id).name+o.remark).toLowerCase().includes(q))
 sel.innerHTML=option('','选择对象 · '+found.length+' 项')+found.map(o=>option(o.id,(o.off?'× ':'')+(hasEdit(o.id)?'● ':'')+o.name+'　'+o.id)).join('')
 sel.value=focus;$('count').textContent=all().filter(o=>hasEdit(o.id)).length+' 项已修改'
 $('undo').disabled=!stack.length;$('redo').disabled=!future.length
}
function selectItem(id){if(id)endTextMode();
 if(pickingFaces)stopFace();if(focus&&get(focus)&&get(focus).remark!==(doc.remarks[focus]||'')){recalc();showTour(mode)}
 if(id&&hideLeaf===id){hideLeaf='';remake(id);showTour(mode);markMode()}
 if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0
 focus=id
 if(id&&!isCabinet(get(id))&&onlyCab){onlyCab=false;flag('cabs',false)}
 if(id&&(!sel.querySelector('option[value="'+id+'"]'))){room.value='';$('search').value=''}
 if(id&&hidden.has(get(id).cat)){hidden.delete(get(id).cat);layers()}
 updateList();inspector();draw()
 if(id){const panel=document.querySelector('aside');if(innerWidth>730){const edge=$('redoNote').getBoundingClientRect().bottom-innerHeight;panel.scrollTop=Math.max(0,edge+64)}else form.scrollIntoView({block:'end',behavior:'instant'}),window.scrollBy(0,form.getBoundingClientRect().top-view.getBoundingClientRect().bottom)}
}
sel.onchange=()=>selectItem(sel.value)
room.onchange=()=>{$('search').value='';selectItem('')}
$('search').oninput=()=>selectItem('')
function input(k,label,n){return '<label>'+label+'<input type="number" id="'+k+'" autocomplete="off" step="any" value="'+(typeof n==='number'?clean(n,4):textsafe(String(n)))+'"></label>'}
function inspector(){
 highlight()
 let group=textsafe(room.value)
 if(!focus){
 const arr=all().filter(o=>o.room===group&&o.id!=='slab'&&(!onlyCab||isCabinet(o)))
 form.innerHTML='<div class="tag">P-02　/　平面布置</div><h2>'+(group||'全屋概览')+'</h2>'+
 (group?'<p class="muted">筛选出 '+arr.length+' 个对象。按同一偏移量移动本组，隔墙与洞口可在「建筑」内单独选取。</p><div class="grid">'+input('dx','平移 ΔX',0)+input('dy','平移 ΔY',0)+'</div><button id="shift" class="gutter">移动本组</button>':'<div class="metrics"><div><small>外包宽 / mm</small><b>14,960</b></div><div><small>外包深 / mm</small><b>11,660</b></div></div>')+
 '<div class="muted">点选模型可写更改备注、改尺寸与位置。选「全景对照」切换区域，用「只选柜体」筛选列表。「移动」支持俯视拖动。</div><div class="hint">点「文字框」在图上标注。通过「存档与导出」可下载俯视和正反轴测图。</div>'
 form.insertAdjacentHTML('beforeend',changesPanel());bindPicking();homePanel()
 if(group)events('shift',()=>{
 let dx=Number($('dx').value),dy=Number($('dy').value)
 if(![dx,dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=20000))return note('偏移超出范围')
 commit(()=>arr.forEach(o=>{let raw={...base.get(o.id),...doc.patch[o.id]};patch(o.id,{x:clean(raw.x+dx,4),y:clean(raw.y+dy,4)})}))
 })
 return
 }
 let o=get(focus)
 let info={...fields};if(o.type==='window')info.z='窗台高 · 待核'
 form.innerHTML='<div class="tag">'+textsafe(o.room)+'　/　'+textsafe(o.cat)+'</div><h2>'+textsafe(o.name)+'<span>'+o.id+'</span></h2>'+editBlock(o)+'<h3 class="gutter">位置与尺寸<span>毫米</span></h3><div class="grid">'+Object.entries(info).map(([k,v])=>input('prop'+k,v,o[k])).join('')+'</div><div class="muted gutter">来源　'+textsafe(o.src)+'<br>以平面包围框中心定位，单位 mm。'+(linked[o.id]?'<br>平移、转向与顶标高变化将联动 '+linked[o.id].map(id=>get(id).name).join('、')+'。':'')+(o.note?'<br>'+textsafe(o.note):'')+'</div><div class="row"><button id="off">'+(o.off?'重新启用':'停用对象')+'</button><button id="reset">复原此项</button></div><div id="warn" class="muted gutter"></div>'
 form.insertAdjacentHTML('beforeend','<h3>相邻对象<span>包围框间距</span></h3>'+nearby(o));bindRelation(o);bindPicking();specialPanel(o)
 for(let k in fields)$('prop'+k).onchange=e=>{
 const v=Number(e.target.value),id=o.id
 if((['w','d','h'].includes(k)&&v<Math.min(base.get(id)[k]*.2,60))||!e.target.value||!isFinite(v)||Math.abs(v)>50000000||(['w','d','h'].includes(k)&&v<=0)||(['window','door','slide'].includes(o.type)&&(k==='z'?v: o.z)+(k==='h'?v:o.h)>doc.settings.ceiling)){
 note('数值超出范围，请核对尺寸或洞口标高');e.target.value=o[k];return
 }
 change(id,{[k]:v});if(get(id)[k]!==v)note('备注约束生效，请编辑备注后调整')
 }
 events('off',()=>toggleItem(o))
 events('reset',()=>change(o.id,{},true))
 if(o.off)$('warn').textContent='此项已停用，不参与导出。'
 else if(doc.patch[o.id])$('warn').textContent='已偏离交付基线。请用 DWG 叠合复核相邻对象和通行空间。'
}
function layers(){
 $('layers').innerHTML=''
 for(let name of new Set(db.items.map(o=>o.cat))){
 let button=document.createElement('button');button.textContent=name;button.className=hidden.has(name)?'off':''
 button.onclick=()=>{hidden.has(name)?hidden.delete(name):hidden.add(name);layers();highlight();draw()}
 $('layers').append(button)
 }
 for(let [id,g] of objects){let o=get(id);g.visible=!hidden.has(o.cat)&&!o.off}
}
const hLabels={ceiling:'层高 / 墙顶',door:'平开门高',sill:'常规窗台',cab:'通高柜高'}
function heightPanel(){$('heights').innerHTML=Object.entries(hLabels).map(([k,n])=>input(k,n,doc.settings[k])).join('')}
events('apply',()=>{
 const next=Object.fromEntries(Object.keys(hLabels).map(k=>[k,Number($(k).value)])),orig=doc.settings
 if(!Object.values(next).every(x=>x>0&&x<=8500)||next.door>next.ceiling||next.sill>=2300||next.cab>next.ceiling||next.ceiling<2300)return note('检查净高、窗台及门柜的相对高度')
 if(all().some(o=>!o.off&&['window','slide','gap'].includes(o.type)&&o.z+o.h>next.ceiling))return note('有窗顶或洞口高于墙顶，请先调整')
 commit(()=>{
 for(let o of all()){
 if(next.ceiling!==orig.ceiling&&o.type==='wall'&&o.h===orig.ceiling)patch(o.id,{h:next.ceiling})
 if(next.door!==orig.door&&o.type==='door')patch(o.id,{h:next.door})
 if(next.cab!==orig.cab&&o.cat==='柜体'&&base.get(o.id).h===2400)patch(o.id,{h:next.cab})
 if(next.sill!==orig.sill&&o.type==='window'&&[900,950].includes(base.get(o.id).z))patch(o.id,{z:next.sill,h:2300-next.sill})
 }
 doc.settings=next
 })
})
addEventListener('keydown',e=>{
 if(/input|select|textarea/i.test(e.target.tagName))return
 if($('panel').open)return
 if(e.key==='Escape'){stopFace();disableTools();selectItem('');$('menu').hidden=true}
 if(stretch||pointer?.o)return
 if(e.ctrlKey&&['z','y'].includes(e.key)){e.preventDefault();undo(e.key==='z')}
 if(!focus||!e.key.startsWith('Arrow'))return
 e.preventDefault();let s=e.shiftKey?1:10,o=get(focus)
 let [k,n]={ArrowLeft:['x',-s],ArrowRight:['x',s],ArrowUp:['y',-s],ArrowDown:['y',s]}[e.key]
 change(focus,{[k]:clean(o[k]+n,4)})
})
function download(name,blob){
 let a=document.createElement('a');a.download=doc.title+'-'+name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
events('files',()=>$('menu').hidden=!$('menu').hidden)
document.addEventListener('click',e=>{if(e.target!==$('files'))$('menu').hidden=true})
events('backup',()=>download('修改记录.json',new Blob([snapshot()],{type:'application/json'})))
events('import',()=>$('load').click())
$('load').onchange=restoreJSON
events('relations',dumpRelations)
events('colour',()=>saveModel('glb',doc.style))
events('skp',()=>saveModel('skp',doc.style))
events('glb',()=>saveModel('glb','white'))
events('png',saveCurrentImage)
events('snap',cloneProject)
function markMode(){
 $('mode').textContent=(cut?'剖切 1120 · 层高 ':'全高 ')+doc.settings.ceiling+' mm'+(topdown?' · 平面':'')+'　/　'+styles[doc.style]+(hideLeaf?' · 门扇暂隐':'')
 $('cut').textContent=cut?'恢复全高':'剖切 1120'
 flag('cut',cut)
 for(const e of $('swatches').children) {e.classList.toggle('active',e.dataset.style===doc.style);e.setAttribute('aria-pressed',String(e.dataset.style===doc.style))}
}
function recalc(){
 const prev=current
 current=solveScene(doc)
 if(!prev&&current.items.some(o=>o.type==='floor'))lightHome(scene,sun,side,new T.Vector3(7480,1350,5830),20000)
 ceilingLayer?.userData.release()
 ceilingLayer=ceilingFor(current.items,doc.settings.ceiling)
 scene.add(ceilingLayer)
 for(const [id,g] of objects)if(!current.byId.has(id)){removeObj(g);objects.delete(id)}
 if(focus&&!get(focus))focus=''
 for(const o of current.items)if(!prev||prev.style!==doc.style||prev.ceiling!==doc.settings.ceiling||JSON.stringify(o)!==JSON.stringify(prev.byId.get(o.id)))remake(o.id)
 current.style=doc.style;current.ceiling=doc.settings.ceiling
 markMode()
}
const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]||doc.custom[id]
function migrated(s){
 if(s.projectId!==pid)throw Error('模型不匹配，请切换项目')
 s.extra??=[];s.custom??={};s.assets??=[];validateItems(s)
 for(const it of s.extra)if(!/^[A-Za-z0-9-]+$/.test(it.id)||!Number.isFinite(it.w)||!Number.isFinite(it.h)||!Number.isFinite(it.d))throw Error('物件数据无效')
 if(!s.heightEdition){
 if(s.settings.ceiling===2750){
 s.settings.ceiling=2700
 for(let [id,p] of Object.entries(s.patch))if(p.h===2750&&base.get(id)?.type==='wall'&&base.get(id).h===2700)delete p.h
 }
 s.heightEdition=2
 }
 s.remarks??={};s.design??={};s.style??='white'
 if(typeof s.style!=='string'||!Object.hasOwn(styles,s.style)||typeof s.remarks!=='object'||typeof s.design!=='object'||Array.isArray(s.design)||Array.isArray(s.remarks))throw Error('方案参数异常')
 const goodId=id=>/^[\w-]+$/.test(id)&&!Object.hasOwn(Object.prototype,id)
 for(let [id,v] of Object.entries(s.remarks))if(!goodId(id)||typeof v!=='string'||v.length>1200)throw Error('备注格式有误')
 for(let [id,q] of Object.entries(s.design)){
 if(!goodId(id)||!q||typeof q!=='object'||Array.isArray(q))throw Error('柜体格式有误')
 for(let [k,v] of Object.entries(q))if(!(k==='bays'&&Number.isInteger(v)&&v>=0&&v<=12||k==='finish'&&typeof v==='string'&&Object.hasOwn(finishNames,v)||k==='face'&&typeof v==='string'&&Object.hasOwn(faces,v)||k==='side'&&['E','W','N','S'].includes(v)))throw Error('饰面参数有误')
 }
 return s
}
function selectBox(id,txt,map,v){
 return '<label>'+txt+'<select class="wide" id="'+id+'">'+Object.entries(map).map(([x,label])=>'<option value="'+x+'" '+(x===String(v)?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
}
function closet(o){
 const allow=['cab','counter','island','shelf','vanity'].includes(o.type)
 const h=selectBox('finish','单件饰面',finishNames,o.finish||'auto')
 return '<div class="grid details">'+h+(allow?selectBox('face','柜门形式',faces,o.face||'auto')+selectBox('bays','横向分格',Object.fromEntries(Array.from({length:13},(_,i)=>[i,i?i+' 格':'自动'])),o.bays||0)+(o.type==='island'?'':selectBox('side','柜门朝向 · 俯视',{N:'图上',E:'图右',S:'图下',W:'图左'},o.side||'S')):'')+'</div>'
}
function nearby(o){
 return '<div class="links">'+neighbors(o,all()).map(n=>'<button data-pick="'+n.id+'">'+textsafe(n.name)+' <small>#'+n.id+'</small><span>'+n.where+' · '+n.mm+' mm</span></button>').join('')+'</div>'
}
function relationText(o){
 return (o.warning?'<div class="hint">'+textsafe(o.warning)+'</div>':'')+(o.relation?'<div class="done">'+textsafe(o.relation)+'</div>':'')+(o.review?'<div class="hint">待核　'+textsafe(o.review)+'</div>':'')+(o.off&&o.remark?'<div class="hint">已停用，重新启用后应用备注。</div>':'')
}
function editBlock(o){
 return '<label for="remark" class="topic">更改备注</label><textarea id="remark" maxlength="1200" rows="2" placeholder="这是鞋柜，靠右墙，到顶">'+textsafe(o.remark)+'</textarea><div class="row"><button class="primary" id="redoNote">按备注重新渲染</button><button id="nearCam">近看</button></div><div id="result">'+relationText(o)+'</div><details class="guide"><summary>可识别的写法与限制</summary><p>用逗号分开，例如「这是书柜，开放格，靠左墙」「这是床头灯，放在 #38D 上」「这是边柜，在 #3B0 左侧，留 100」。左右按俯视图，尺寸用毫米。可用落地、到顶、柜高 2200、底标高 150、胡桃木、百叶门、四扇门。</p><p>采用本机规则。已识别的备注优先于对应手动值，清除备注可解除约束。难以识别的部分只记录。门窗、墙体及楼板请用数字调整。邻近间距按包围框估算。</p></details>'+closet(o)
}
function bindRelation(o){
 const id=o.id,t=$('remark')
 let started=false
 t.oninput=()=>{
 if(!started){stack.push(snapshot());if(stack.length>120)stack.shift();future=[];started=true}
 if(t.value)doc.remarks[id]=t.value;else delete doc.remarks[id]
 dirty=true;flush();updateList()
 $('result').textContent='已记录原文，重新渲染或刷新时会应用。'
 clearTimeout(memoTimer)
 memoTimer=setTimeout(()=>{
 if(!t.isConnected||focus!==id||t.value!==(doc.remarks[id]||''))return
 const resolved=solveScene(doc).byId.get(id)
 if(resolved.remark)$('result').innerHTML='<small>解析预览 · 点上方按钮应用</small>'+relationText(resolved)
 },450)
 }
 $('redoNote').onclick=()=>{recalc();showTour(mode);updateList();inspector();draw();note(get(id).review?'已更新 · 有待核内容':'已重新渲染并更新相邻关系')}
 for(let key of ['finish','face','bays','side']){
 let field=$(key);if(!field)continue
 field.onchange=()=>{const val=key==='bays'?+field.value:field.value
 commit(()=>{
 let q=doc.design[id]??={}
 if(!val||val==='auto'||key==='side'&&val===base.get(id).side)delete q[key];else q[key]=val
 if(!Object.keys(q).length)delete doc.design[id]
 if(key==='finish'&&val!=='auto'&&doc.style==='white'){doc.style='walnut';note('已开启材质预览，可随时切回白模')}
 })
 if(val&&val!=='auto'&&get(id)[key]!==val)note('备注中已有对应要求，请先修改或清除该部分备注')
 }
 }
 $('nearCam').onclick=()=>{
 let obj=get(id),a=({N:Math.PI,E:Math.PI/2,W:-Math.PI/2,S:0}[obj.side]||0)-obj.a*rad
 let eye=Math.max(1300,Math.max(obj.w,obj.d,obj.h)*1.48)
 const target=[obj.x,obj.z+obj.h*.49,obj.y]
 pose(0);let p=new T.Vector3(...target)
 camera.position.copy(p).add(new T.Vector3(Math.sin(a+.33)*eye,eye*.55,Math.cos(a+.33)*eye))
 orb.target.copy(p);normalSize=eye*1.4;orb.update();resize();note('遮挡时可关闭墙柱图层或转动视角')
 }
}
function bindPicking(){for(const e of form.querySelectorAll('[data-pick]'))e.onclick=()=>selectItem(e.dataset.pick)}
function changesPanel(){
 const a=all().filter(o=>o.remark||o.warning)
 return a.length?'<h3 class="gutter">备注与提醒</h3><div class="links">'+a.map(o=>'<button data-pick="'+o.id+'">'+textsafe(o.name)+'　#'+o.id+(o.review?' · 待核':'')+'<small>'+textsafe(o.remark||o.warning)+'</small></button>').join('')+'</div>':''
}
function initControls(){
 $('swatches').innerHTML=Object.entries(styles).map(([id,label])=>'<button data-style="'+id+'"><i></i>'+label+'</button>').join('')
 for(let e of $('swatches').children)e.onclick=()=>commit(()=>doc.style=e.dataset.style)
 $('visit').innerHTML=option('','全景对照 · 13 处')+tour.map(([title],i)=>option(i+1,String(i+1).padStart(2,'0')+'　'+title)).join('')
 for(let i=0;i<tour.length;i++)cams.push([tour[i][4],tour[i][5],0])
 views.innerHTML=Array.from(views.options).slice(0,8).map(e=>e.outerHTML).join('')+tour.map(([title],i)=>option(i+8,'对照 · '+title)).join('')
 $('visit').onchange=()=>pose($('visit').value?7+Number($('visit').value):0)
 flag('cabs',false);$('cabs').onclick=()=>{onlyCab=!onlyCab;flag('cabs',onlyCab);room.value='';$('search').value='';selectItem('');if(onlyCab)sel.focus()}
}
function showTour(n){
 const item=tour[n-8],e=$('tourInfo')
 $('visit').value=item?String(n-7):''
 e.hidden=!item
 if(item){
 e.innerHTML='<p>'+item[2]+'</p>'+item[3].split(' ').map(id=>'<button data-target="'+id+'">'+textsafe(get(id).name)+'</button>').join('')
 for(const b of e.querySelectorAll('button'))b.onclick=()=>selectItem(b.dataset.target)
 const leaf=n===11?'8F6':n===20?'8F5':''
 if(leaf){
 const btn=document.createElement('button')
 btn.textContent=hideLeaf?'显示门扇':'隐藏门扇'
 btn.title='仅当前视角，模型导出包含门扇'
 btn.onclick=()=>{hideLeaf=hideLeaf?'':leaf;remake(leaf);highlight();showTour(n);markMode();draw()}
 e.append(btn)
 }
 }
}
function dumpRelations(){
 recalc();inspector();draw()
 download('备注与邻接.json',new Blob([JSON.stringify({units:'mm',doc,objects:all().filter(o=>o.remark||o.warning||hasEdit(o.id)).map(o=>({id:o.id,原名:base.get(o.id).name,名称:o.name,备注:o.remark,应用:o.relation,待核:o.review,提醒:o.warning,相邻:neighbors(o,all()),当前参数:[o.x,o.y,o.z,o.w,o.d,o.h,o.a]}))},null,2)],{type:'application/json'}))
}


function checkedGLB(bytes){
 if(bytes.byteLength<24||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('文件不是 GLB')
 let size=new DataView(bytes).getUint32(12,true)
 let data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)))
 for(const x of [...data.buffers||[],...data.images||[]])if(x.uri&&!x.uri.startsWith('data:'))throw Error('请导出已嵌入全部贴图和缓冲区的 GLB')
 return data
}
function faceSets(g,samePlane=false){
 const p=g.attributes.position,ids=new Map(),first=new Map(),parent=[],normals=[]
 function find(i){while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
 for(let j=0;j<p.count;j+=3){
  let i=j/3;parent[i]=i
  if(samePlane)normals.push(new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,j+k))).getNormal(new T.Vector3()))
  const keys=[0,1,2].map(k=>{
    let key=[p.getX(k+j),p.getY(k+j),p.getZ(k+j)].map(v=>Math.round(v*100)).join()
    if(!ids.has(key))ids.set(key,ids.size)
    return ids.get(key)
  })
  for(let k=0;k<3;k++){
   let u=keys[k],v=keys[(k+1)%3],e=u<v?u+','+v:v+','+u
   let f=first.get(e)
   if(f===undefined)first.set(e,i)
   else if(!samePlane||normals[f].dot(normals[i])>.999995)parent[find(i)]=find(f)
  }
 }
 const groups=new Map()
 for(let i=0;i<parent.length;i++){let root=find(i);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(i)}
 return [...groups.values()]
}
async function parseAsset(bytes){
 const source=checkedGLB(bytes)
 const loader=new GLTFLoader()
 loader.setMeshoptDecoder(MeshoptDecoder);loader.setDRACOLoader(draco)
 const {scene:sc}=await loader.parseAsync(bytes,'')
 sc.updateMatrixWorld(true)
 let parts=[],groups=[]
 function walk(node,top){
  if(!node.visible)return
  if(node.isMesh){
    const geometry=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone()
    if(!geometry.attributes.position||!geometry.attributes.position.count)return
    if(node.isSkinnedMesh||node.morphTargetInfluences?.length){
      for(let i=0;i<geometry.attributes.position.count;i++){
        const idx=node.geometry.index?node.geometry.index.getX(i):i
        const v=node.getVertexPosition(idx,new T.Vector3());geometry.attributes.position.setXYZ(i,v.x,v.y,v.z)
      }
      geometry.computeVertexNormals()
    }
    const save=(g,matrix)=>{
     g.applyMatrix4(matrix).scale(1000,1000,1000)
     if(matrix.determinant()<0)for(let a of Object.values(g.attributes)){
      for(let i=0;i<a.count;i+=3)for(let k=0;k<a.itemSize;k++){
       const v=a.getComponent(i,k);a.setComponent(i,k,a.getComponent(i+1,k));a.setComponent(i+1,k,v)
      }
     }
     if(!g.attributes.normal)g.computeVertexNormals()
     g.computeBoundingBox()
     const key=parts.length
     const label=node.userData.name||node.name||top.name||'未命名部件'
     parts.push({key,geometry:g,material:node.material,name:label,box:g.boundingBox,source:node.userData.id||top.source})
     top.parts.push({key})
    }
    if(node.isInstancedMesh)for(let i=0;i<node.count;i++){
     let mat=new T.Matrix4();node.getMatrixAt(i,mat);save(geometry.clone(),mat.premultiply(node.matrixWorld))
    }else save(geometry,node.matrixWorld)
  }
  for(const child of node.children)walk(child,top)
 }
 let roots=sc.children
 // A single scene wrapper commonly contains separately named objects.
 if(roots.length===1&&!roots[0].isMesh&&roots[0].children.length>1&&!roots[0].userData.id&&(!roots[0].name||/scene|model|root|整屋|全屋|建筑|house|组合|层|^group$/i.test(roots[0].name)||roots[0].children.length>12))roots=roots[0].children
 for(const root of roots){
  const group={name:root.userData.name||root.name||'',source:root.userData.id||root.userData.name?.match(/^([A-Za-z0-9-]+) · /)?.[1],parts:[]}
  walk(root,group);if(group.parts.length)groups.push(group)
 }
 if(!parts.length)throw Error('模型没有可编辑的三维面')
 return {parts,groups,animated:!!source.animations?.length}
}
function partBox(a,r){
 const p=a.parts[r.key]
 if(!r.faces)return p.box
 const box=new T.Box3(),q=new T.Vector3()
 for(let f of r.faces)for(let k=0;k<3;k++)box.expandByPoint(q.fromBufferAttribute(p.geometry.attributes.position,3*f+k))
 return box
}
function describe(asset,parts,name,sourceId){
 const a=assets.get(asset),box=new T.Box3()
 for(let r of parts)box.union(partBox(a,r))
 let size=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3());p.y=box.min.y
 if(!Number.isFinite(size.length())||!Number.isFinite(p.length())||!size.length())throw Error('部件没有有效尺寸')
 let w=Math.max(.1,size.x),h=Math.max(.1,size.y),d=Math.max(.1,size.z)
 let category=/柜|cabinet|cupboard|closet/i.test(name)?'柜体':/墙|wall|柱/i.test(name)?'墙柱':/窗|门|door|window/i.test(name)?'门窗':'家具'
 return {id:'I'+shelfID(),asset,type:'asset',name:(name||'导入对象').slice(0,100),src:'模型原件',parts,sourceId,center:p.toArray(),x:p.x,y:p.z,z:p.y,w,d,h,rawW:w,rawD:d,rawH:h,a:0,room:'导入模型',cat:category,side:'S'}
}
function smartGroups(a,parts,force=false){
 const islands=[]
 for(const r of parts){
  if(r.faces){islands.push(r);continue}
  const g=a.parts[r.key].geometry
  if(g.attributes.position.count>1500000){islands.push(r);continue}
  const connected=faceSets(g)
  if(connected.length===1||connected.length>2000)islands.push(r)
  else for(const faces of connected)islands.push({key:r.key,faces})
 }
 if(force||islands.length<2||islands.length>1500)return islands.map(r=>[r])
 const clusters=[]
 for(const r of islands){
  const b=partBox(a,r),sz=b.getSize(new T.Vector3())
  const kind=sz.y>1900&&Math.min(sz.x,sz.z)<360&&Math.max(sz.x,sz.z)>1150?'wall':sz.y<350&&sz.x>2900&&sz.z>2900?'floor':'member'
  const found=clusters.filter(v=>kind==='member'&&v.kind===kind&&v.box.clone().expandByScalar(3).intersectsBox(b))
  let c=found[0]
  if(!c){c={box:b.clone(),parts:[],kind};clusters.push(c)}
  c.box.union(b);c.parts.push(r)
  for(const more of found.slice(1)){c.box.union(more.box);c.parts.push(...more.parts);clusters.splice(clusters.indexOf(more),1)}
 }
 return clusters.map(v=>v.parts)
}
function inferred(o){
 const n=o.name
 if(/窗|window/i.test(n))return 'window'
 if(/移门|滑门/i.test(n))return 'slide'
 if(/门|door/i.test(n))return 'door'
 if(/墙|wall/i.test(n))return 'wall'
 if(/柜|cupboard|cabinet|shelf/i.test(n))return 'cab'
 if(/sofa|沙发/i.test(n))return 'sofa'
 if(/chair|椅/.test(n))return 'chair'
 if(/table|桌/i.test(n))return 'table'
 if(/床|bed/i.test(n))return 'bed'
 if(o.h>1900&&Math.min(o.d,o.w)<350&&Math.max(o.d,o.w)>1200)return 'wall'
 return 'cab'
}
function getImports(key,smart){
 let a=assets.get(key),items=[]
 for(let [i,g] of a.groups.entries()){
  const whole=describe(key,g.parts,g.name||'组合 '+(i+1),g.source)
  let candidates=[g.parts]
  if(smart&&!g.source&&(!g.name||/组合|未分组|mesh|default|object|^组|group/i.test(g.name)||Math.max(whole.w,whole.d)>4500&&whole.h>1900))candidates=smartGroups(a,g.parts)
  const split=candidates.length>1
  for(const [j,pp] of candidates.entries()){
   let id=g.source||'node-'+i
   const o=describe(key,pp,split?(g.name||'拆出对象')+' '+(j+1):whole.name,split?id+'-'+j:id)
   if(split||g.name.includes('未分组')||!g.name){
     o.note='自动识别结果待核，可点选面拆分或合并。'
     if(inferred(o)==='wall'){o.cat='墙柱';o.name='疑似墙体 '+(items.length+1)}
   }
   if(o.cat==='门窗')o.note='导入原件保留开合状态。转为门窗后可预览闭合效果。'
   items.push(o)
  }
 }
 return items
}
function sliced(o,parts,label){
 let child=describe(o.asset,parts,label,o.sourceId)
 const [dx,dz,dy]=child.center.map((v,i)=>(v-o.center[i])*(o.mirror&&i===0?-1:1))
 if(o.mirror)child.mirror=true
 Object.assign(child,toWorld(dx*o.w/o.rawW,dy*o.d/o.rawD,o),{z:o.z+dz*o.h/o.rawH,a:o.a,w:child.w*o.w/o.rawW,d:child.d*o.d/o.rawD,h:child.h*o.h/o.rawH,cat:o.cat,room:o.room,parentId:o.id,note:'来源 #'+o.id+'，原件及备注可从分组记录恢复。'})
 return child
}
function replaceByGroup(old,children,label){
 if(!children.length)return note('未找到可拆分的面')
 let ids=old.map(o=>o.id),links=old.flatMap(o=>o.origins||[o.id])
 commit(()=>{
  for(const id of ids)patch(id,{off:true})
  for(const o of children){o.origins=ids;o.operation=label;doc.extra.push(o);if(!doc.assets.includes(o.asset))doc.assets.push(o.asset)}
 })
 selectItem(children[0].id)
 note(label+'完成，原件已停用。原备注和关系保留在原件上。')
}
function splitMesh(o,method){
 const a=assets.get(o.asset)
 const parts=method==='nodes'?o.parts.map(r=>[r]):smartGroups(a,o.parts,method==='all')
 if(parts.length<2)return note('未找到独立部分，可改用「选面拆出」')
 if(parts.length>500)return note('零件过多，请改用选面拆分')
 if(confirm('将「'+o.name+'」拆成 '+parts.length+' 件？原件将保留，可撤销。'))replaceByGroup([o],parts.map((g,i)=>sliced(o,g,(a.parts[g[0].key].name||o.name)+' · '+(i+1))),'拆分')
}
let pickingFaces=false,picked=new Set(),painted=[],triOnly=false
function stopFace(){
 pickingFaces=false;picked.clear()
 for(const g of painted)removeObj(g)
 painted=[];$('facebar').hidden=true
}
function pickFace(e){
 const o=get(focus),g=objects.get(focus)
 if(!o?.asset||!g)return stopFace()
 hit(e)
 const r=ray.intersectObject(g,true)[0]
 if(!r)return
 const mesh=r.object,idx=g.children[0].children.indexOf(mesh),f=r.faceIndex
 const region=triOnly?[f]:faceSets(mesh.geometry,true).find(a=>a.includes(f))
 const remove=picked.has(idx+'-'+f)
 for(let i of region)remove?picked.delete(idx+'-'+i):picked.add(idx+'-'+i)
 for(const g of painted)removeObj(g)
 painted=[]
 g.children[0].children.forEach((m,i)=>{
  let ids=[...picked].filter(k=>k.startsWith(i+'-')).map(k=>+k.split('-')[1])
  if(!ids.length)return
  let geo=m.geometry.clone();geo.setIndex(ids.flatMap(j=>[3*j,3*j+1,3*j+2]))
  let mat=new T.MeshBasicMaterial({color:0xfa8e34,transparent:true,opacity:.82,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
  mat.userData.tmp=true
  const hl=new T.Mesh(geo,mat);hl.matrixAutoUpdate=false;hl.matrix.copy(m.matrixWorld);scene.add(hl);painted.push(hl)
 })
 $('paintCount').textContent=picked.size+' 个三角面';draw()
}
function finishFace(){
 let o=get(focus),yes=[],no=[]
 o.parts.forEach((r,i)=>{
  const list=r.faces||Array.from({length:assets.get(o.asset).parts[r.key].geometry.attributes.position.count/3},(_,v)=>v)
  const y=[],n=[];list.forEach((f,j)=>(picked.has(i+'-'+j)?y:n).push(f))
  if(y.length)yes.push({key:r.key,faces:y})
  if(n.length)no.push({key:r.key,faces:n})
 })
 if(!yes.length||!no.length)return note('请只选中需要拆出的部分')
 stopFace();replaceByGroup([o],[sliced(o,yes,o.name+' · 选中'),sliced(o,no,o.name+' · 其余')],'选面拆出')
}



let magnet=true,stretch=null
events('magnet',()=>{magnet=!magnet;flag('magnet',magnet);note(magnet?'靠近墙面、墙角会吸附，按 Alt 临时关闭':'已关闭墙吸附')})
events('abortFace',()=>{stopFace();draw()});events('detach',finishFace)
$('triOnly').onchange=e=>triOnly=e.target.checked
function setCustom(id,data){commit(()=>Object.assign(doc.custom[id]??={},data))}
function toggleItem(o){
 if(!o.off&&o.type==='wall'&&o.openings?.length)return note('请先移开门窗或解除与墙体的关联')
 if(!o.off&&isOpen(o)&&o.hosts?.length&&o.type!=='gap'){
   modal('移除门窗','<p>原洞口如何处理？可随时撤销。</p><div class="row"><button class="primary" id="fillHole">移除并补墙</button><button id="keepHole">保留空洞</button></div>')
   events('keepHole',()=>{closePanel();setCustom(o.id,{type:'gap'})})
   events('fillHole',()=>{closePanel();commit(()=>patch(o.id,{off:true}))})
 }else commit(()=>patch(o.id,{off:!o.off}))
}
function homePanel(){
 if(!isHome){
  form.querySelector('.tag').textContent='项目 / '+(doc.sourceType==='model'?'外部模型':'住宅')
  const info=form.querySelector('.metrics')
  if(info){const box=sceneExtents().size;info.innerHTML='<div><small>外包宽 / mm</small><b>'+Math.round(box.x)+'</b></div><div><small>外包深 / mm</small><b>'+Math.round(box.z)+'</b></div>'}
  const hint=form.querySelector('.hint');if(hint)hint.textContent='选中原件后可手动拆分、合并或转为参数模型。'
  const tip=form.querySelector('.muted:not(p)');if(tip)tip.textContent='在「家具库」添加模型。选中后拖动彩色手柄改尺寸，切换到「移动」时自动吸附墙面。'
 }
 const n=all().filter(o=>o.type==='asset'&&!o.off&&o.note).length
 if(n)form.insertAdjacentHTML('afterbegin','<button class="wide" id="reviewAssets">查看拆分结果 · '+n+' 项待核</button>')
 if($('reviewAssets'))events('reviewAssets',listAssets)
}
const categories={cab:'柜体',shelf:'书柜',counter:'地柜',wall:'墙段',door:'房门',slide:'推拉门',window:'窗户',table:'桌',bed:'床',chair:'椅',bench:'凳',sofa:'沙发',sectional:'L 型沙发',coupe:'Coupé 沙发',dispenser:'饮水机'}
// The hinge selector describes the visible leaf. Mirroring is its own inverse.
function hingeSide(o,side){
 // Legacy DWG items can carry a coordinate pair. Match the existing leaf renderer's default.
 const right=side==='right'
 return right!==!!o.mirror?'right':'left'
}
function flipObject(o){
 const id=o.id,mirror=!o.mirror
 const applied=commit(()=>{
  const cfg=doc.custom[id]??={}
  if(mirror===!!base.get(id).mirror)delete cfg.mirror
  else cfg.mirror=mirror
  if(!Object.keys(cfg).length)delete doc.custom[id]
 })
 if(applied)note(o.name+' · '+(mirror?'已左右翻转':'已恢复左右方向')+'，中心位置不变')
}
function specialPanel(o){
 const id=o.id,forms=[],root=base.get(id),raw=root.type==='asset'
 let html=''
 const choose=(k,label,opts,value)=>{forms.push(k);return selectBox('v-'+k,label,opts,value)}
 if(isOpen(o)){
  const win=o.type==='window',gap=o.type==='gap',slide=o.swing==='sliding'||(!o.swing&&o.type==='slide')
  html='<div class="grid details">'+choose('type','对象类型',{door:'门',window:'窗',gap:'留空洞'},win?'window':gap?'gap':'door')
  if(win)html+=choose('windowKind','窗型',{pane:'正面整块玻璃',horizontal:'左右推拉窗',casement:'平开窗',vertical:'上下推拉窗'},o.windowKind)
  else if(!gap)html+=choose('swing','门型 · 关闭',{hinge:'平开门',sliding:'移门'},slide?'sliding':'hinge')+choose('panel','门扇材质',{solid:'实心',glass:'玻璃',louver:'百叶',mirror:'镜面'},o.panel||(slide?'glass':'solid'))
  if(!gap&&(!win||o.windowKind!=='pane')){
   const multi=win?['horizontal','vertical'].includes(o.windowKind):slide
   html+=choose('leaves','分扇数量',multi?{2:'2 扇',3:'3 扇',4:'4 扇',6:'6 扇'}:{1:'1 扇',2:'2 扇',3:'3 扇',4:'4 扇'},o.leaves||(multi?2:1))
   if(!multi)html+=choose('hinge','铰链方向',{left:'左侧',right:'右侧'},hingeSide(o,o.hinge))+choose('outward','开启方向',{0:'内开',1:'外开'},o.outward?1:0)
  }
  html+='</div><div class="row"><button id="hostMode">'+(o.detached?'连接墙体':'解除墙体关联')+'</button><small>'+textsafe(o.hosts?.length?'已开洞 · '+o.hosts.join(' / '):'独立放置')+'</small></div>'
 }
 if(isSection(o)){
   const extra=o.arm+o.seatDepth
   html='<div class="grid details">'+input('netW','横向净座长',clean(o.w-extra,1))+input('netD','纵向净座长',clean(o.d-extra,1))+input('totalW','横向外包总长',clean(o.w,1))+input('totalD','纵向外包总长',clean(o.d,1))+choose('mirror','转角位置',{0:'图左',1:'图右'},o.mirror?1:0)+input('depthSeat','座体总深',o.seatDepth)+'</div><small>单位 mm · 改变一侧时固定转角和另一侧</small>'
 }
 if(raw){
  if(o.type==='asset'){
   html='<div class="row"><button class="primary" id="convert">转为参数模型</button><button id="split">拆分 / 合并</button></div>'
   if(o.note)html+='<button id="approvePart">确认当前拆分</button>'
  }else html+='<button id="revert">还原转换前的原件</button>'
  if(o.origins)html+='<button id="ungroup">还原'+textsafe(o.operation)+'前的组合</button>'
 }
 if(o.infill)html+='<div class="hint">这是原洞口的墙段。移动门窗会自动补墙。</div>'
 if(!o.off){
  const flip=o.type==='gap'?'':'<button id="flipLR" aria-pressed="'+!!o.mirror+'" title="以对象中心线为轴左右翻转，再点一次还原"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"><path d="M10 1v18" stroke-dasharray="3 2"/><path d="M7 4v12H1zM13 4v12h6z"/></svg>左右翻转</button>'
  html='<div class="row mini">'+flip+'<button id="rename">改名</button><button id="duplicate">复制</button><button id="addToLib">存到家具库</button></div>'+html
 }
 if(!o.off)html+='<section id="clearanceReadout" hidden></section>'
 const block=document.createElement('div');block.className='feature';block.innerHTML=html;form.querySelector('h2').after(block)
 const on=(k,fn)=>{if($(k))events(k,fn)}
 on('flipLR',()=>flipObject(o))
 on('rename',()=>{const name=prompt('对象名称',o.name)?.trim();if(name)setCustom(id,{name:name.slice(0,90)})})
 on('approvePart',()=>setCustom(id,{note:''}))
 on('duplicate',()=>duplicate(o))
 on('addToLib',()=>guard(async()=>{
  const bytes=glb([o],{...doc.settings,style:doc.style==='white'?'original':doc.style})
  await addLibrary(bytes,'glb',o.name);note('已加入共享库 · '+o.name)
 }))
 on('hostMode',()=>{
  if(o.detached){
   const {guide,...p}=wallSnap(o,o.x,o.y,all())
   if(!guide)return note('请先移动到目标墙附近')
   commit(()=>{patch(id,p);(doc.custom[id]??={}).detached=false})
  }else setCustom(id,{detached:true})
 })
 on('convert',()=>conversion(o));on('split',()=>splitPanel(o))
 on('ungroup',()=>{
  commit(()=>{
    const siblings=doc.extra.filter(e=>JSON.stringify(e.origins)===JSON.stringify(o.origins))
    for(const v of siblings)patch(v.id,{off:true})
    for(const id of o.origins)patch(id,{off:false})
  });selectItem(o.origins[0])
 })
 on('revert',()=>{commit(()=>{const original=o.restore
   if(original)for(let k of ['patch','custom','design','remarks']){delete doc[k][id];if(original[k]!=null)doc[k][id]=original[k]}
   else delete doc.custom[id]
 })})
 for(let k of forms)$('v-'+k).onchange=e=>{
  let val=e.target.value
  if(k==='hinge')val=hingeSide(o,val)
  if(k==='leaves')val=Number(val)
  if(k==='mirror'||k==='outward')val=val==='1'
  let q={[k]:val}
  if(k==='swing'||k==='windowKind')q.leaves=['vertical','horizontal','sliding'].includes(val)?2:1
  if(k==='type')q.name=frameTypes[val]
  if(k==='mirror'){
    const p=toWorld((o.w-o.seatDepth)*(val?-1:1),0,o)
    commit(()=>{patch(id,p);Object.assign(doc.custom[id]??={},q)})
  }else setCustom(id,q)
 }
 if(isSection(o)){
  for(let key of ['netW','netD','totalW','totalD','depthSeat'])$(key).onchange=e=>{
   let val=+e.target.value
   if(!Number.isFinite(val)||val<1||val>20000)return inspector()
   if(key==='depthSeat'){
    if(val<550||val>Math.min(o.w,o.d)-o.arm-280){note('座深需要容纳转角、扶手与直座');return inspector()}
    return setCustom(id,{seatDepth:val})
   }
   change(id,{[key.endsWith('W')?'w':'d']:val+(key.startsWith('net')?o.arm+o.seatDepth:0)})
  }
 }
}
function splitPanel(o){
 const candidates=all().filter(x=>!x.off&&x.type==='asset'&&x!==o)
 modal('调整分组','<p>保留原件和备注，可撤销。按住 Shift 可在选面时旋转视角。</p><div class="row"><button id="autoSplit">智能拆分</button><button id="splitNode">按原件分组</button><button id="splitAll">按相连面拆分</button><button id="splitFace" class="primary">选面拆出</button></div><h3>选择其他对象合并</h3><div class="choices">'+candidates.map(x=>'<label><input type="checkbox" value="'+x.id+'"> '+textsafe(x.name)+' · '+x.id+'</label>').join('')+'</div><button id="merge" class="primary">合并为一个对象</button>')
 for(const [k,m] of [['autoSplit','smart'],['splitNode','nodes'],['splitAll','all']])events(k,()=>{closePanel();splitMesh(o,m)})
 events('splitFace',()=>{closePanel();disableTools();pickingFaces=true;$('facebar').hidden=false;$('paintCount').textContent='点击选面';draw()})
 events('merge',()=>guard(async()=>{
   let ids=Array.from($('content').querySelectorAll('input:checked'),e=>get(e.value))
   if(!ids.length)throw Error('请至少再选一件')
   const list=[o,...ids],bytes=glb(list,{style:'original'})
   const a=await attach('glb',bytes),merged=describe(a.key,a.data.parts.map(p=>({key:p.key})),o.name+' · 组合')
   closePanel();replaceByGroup(list,[merged],'合并')
 }))
}
function conversion(o){
 const type=inferred(o),size=[o.w,o.d,o.h].map(Math.round).join(' × ')
 modal('转为参数模型','<div class="grid">'+selectBox('targetType','结构类型',categories,type)+selectBox('frontSide','正面方向',{S:'图下',W:'图左',N:'图上',E:'图右'},o.d>o.w?'E':'S')+'</div><div id="compare"><figure><canvas></canvas><figcaption>原件</figcaption></figure><figure><canvas></canvas><figcaption>转换预览</figcaption></figure></div><p>沿用原位置、角度、底标高和尺寸 '+size+' mm。门会关闭，规则结构将替换异形轮廓、五金和贴图。可随时还原。</p><button id="applyConvert" class="primary">确认转换</button>')
 const [a,b]=$('compare').querySelectorAll('canvas')
 thumbnail(o,a,'original')
 const cfg=()=>({type:$('targetType').value,side:$('frontSide').value,cat:({door:'门窗',slide:'门窗',window:'门窗',wall:'墙柱',cab:'柜体',shelf:'柜体',counter:'柜体'})[$('targetType').value]||'家具',name:o.name,note:'由原件转换，可还原',vertical:o.d>o.w})
 function preview(){thumbnail({...o,...cfg()},b,'light')}
 $('targetType').onchange=$('frontSide').onchange=preview;preview()
 events('applyConvert',()=>{
   const data=cfg()
   if(isSection(data)&&Math.min(o.w,o.d)<1530)return alert('该尺寸放不下转角与两侧座位，请先改大外包尺寸')
   if(isOpen(data)&&o.z+o.h>doc.settings.ceiling+.05)return alert('门窗上缘高于当前层高，请先核对洞口尺寸')
   data.restore=Object.fromEntries(['custom','patch','remarks','design'].map(k=>[k,doc[k][o.id]??null]))
   closePanel();commit(()=>{doc.custom[o.id]={...doc.custom[o.id],...data}})
 })
}


// One gesture owns the pointer. Neither dragging nor stretching writes a partial history entry.
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
const liftGrip=$('liftGrip')
const measureLabels=['宽度','进深','高度']
const axisKeys=['w','d','h']
function floorPoint(e){
 const r=cv.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-r.left)/width*2-1,y:1-(e.clientY-r.top)/height*2},camera)
 return ray.ray.intersectPlane(plane,new T.Vector3())
}
function hit(e){
 const p=floorPoint(e)
 const hits=ray.intersectObjects([...objects.values()].filter(o=>o.visible),true)
 const id=hits.find(h=>{
  const target=h.object.userData.id
  return target!=='slab'&&(!moving||!get(target)?.infill)&&(!onlyCab||isCabinet(get(target)))
 })?.object.userData.id
 return {p,id}
}
function liveObject(){
 const o=current&&get(focus)
 if(!o||o.off||!objects.get(o.id)?.visible||pickingFaces||measuring)return null
 if(stretch?.o.id===o.id)return {...o,...stretch.patch}
 if(pointer?.o?.id===o.id&&pointer.newPos)return {...o,...pointer.newPos}
 return o
}
function previewTransform(o,changes={}){
 const n={...o,...changes},g=objects.get(o.id)
 if(!g)return
 g.position.set(n.x,n.z,n.y);g.rotation.y=-n.a*rad
 g.scale.set(n.w/o.w,n.h/o.h,n.d/o.d)
 helper?.update()
}
function cancelGesture(){
 const o=stretch?.o||pointer?.o
 pointer=null;stretch=null
 if(o){previewTransform(o);orb.enabled=true;markMode()}
}
events('drag',()=>{
 if(!topdown)pose(1)
 const on=!moving
 disableTools();moving=on;flag('drag',on);cv.style.cursor=on?'move':''
 if(on&&!focus)note('拖动主体移动，拖动彩色手柄调整尺寸')
 draw()
})
cv.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||stretch)return
 if(editingText){e.stopImmediatePropagation();beginTextAction(e,cv);return}
 if(pickingFaces&&!e.shiftKey){e.stopImmediatePropagation();pickFace(e);return}
 const {p,id}=hit(e)
 didMove=false;pointer={x:e.clientX,y:e.clientY,p,id,pid:e.pointerId}
 if(measuring||moving&&id){
  orb.enabled=false;cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation()
  if(moving){
   if(focus!==id)selectItem(id)
   pointer.o=get(id)
  }
 }
},true)
cv.addEventListener('pointermove',e=>{
 if(!pointer||e.pointerId!==pointer.pid)return
 if(Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>3)didMove=true
 if(!moving||!pointer.o||!didMove)return
 const p=floorPoint(e),q=pointer,o=q.o,step=e.altKey?1:5
 if(!p||!q.p)return
 const x=o.x+Math.round((p.x-q.p.x)/step)*step,y=o.y+Math.round((p.z-q.p.z)/step)*step
 const target=magnet&&!e.altKey?wallSnap(o,x,y,all(),Math.max(18,Math.min(110,(camera.right-camera.left)/camera.zoom/width*10))):{x,y}
 const {guide,...rest}=target
 q.newPos=rest;previewTransform(o,rest)
 $('mode').textContent=(guide?'吸附 #'+guide+'  ·  ':'')+'X '+clean(rest.x,1)+'   Y '+clean(rest.y,1)+' mm'
 draw()
})
function release(e){
 if(!pointer||e.pointerId!==pointer.pid)return
 const q=pointer;pointer=null;orb.enabled=true
 if(e.type!=='pointerup'){
  if(q.o){previewTransform(q.o);markMode();draw()}
  return
 }
 if(q.newPos){
  previewTransform(q.o)
  change(q.id,q.newPos);markMode()
  const final=get(q.id)
  highlight();draw()
  if(final&&!final.clash&&(Math.abs(final.x-q.newPos.x)>.01||Math.abs(final.y-q.newPos.y)>.01))note('对象未到达拖动位置，请核对门窗洞口或备注约束')
 }else if(!didMove){
  if(measuring&&q.p)distance(q.p)
  else if(!q.o)selectItem(q.id||'')
  else draw()
 }
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,release)
function bindGrip(btn,index,sign){
 const key=axisKeys[index],label=measureLabels[index]
 btn.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||stretch||pointer?.o)return
  const o=get(focus)
  if(!o||o.off)return
  e.preventDefault();e.stopPropagation()
  btn.setPointerCapture(e.pointerId);orb.enabled=false
  const [vx,vy]=btn===liftGrip?[0,-.2]:btn.projection
  stretch={x:e.clientX,y:e.clientY,o,el:btn,pid:e.pointerId,vx,vy}
 }
 btn.onpointermove=e=>{
  if(stretch?.el!==btn||e.pointerId!==stretch.pid)return
  const {x,y,o,vx,vy}=stretch
  const delta=((e.clientX-x)*vx+(e.clientY-y)*vy)/(vx*vx+vy*vy),step=e.altKey?1:5
  const patch=scaled(o,key,sign,Math.round(delta/step)*step)
  if(patch[key]>50000||isOpen(o)&&(patch.z??o.z)+(patch.h??o.h)>Math.max(o.z+o.h,doc.settings.ceiling)+.01)return
  stretch.patch=patch
  previewTransform(o,patch)
  $('mode').textContent=label+' '+clean(patch[key],1)+' mm    Δ '+clean(patch[key]-o[key],1);draw()
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
  if(stretch?.el!==btn||e.pointerId!==stretch.pid)return
  const {patch,o}=stretch;stretch=null;orb.enabled=true
  previewTransform(o)
  if(patch&&e.type==='pointerup')change(o.id,patch)
  markMode();highlight();draw()
 }
}
bindGrip(liftGrip,2,1)
function drawHandles(){
 const box=$('handles'),o=liveObject(),inPlan=!!(o&&moving&&topdown)
 liftGrip.hidden=!inPlan
 $('navigationTip').hidden=inPlan
 if(inPlan)liftGrip.querySelector('b').textContent=clean(o.h,1)+' mm'
 const visibleGrips=[]
 if(!o||o.type==='gap'&&o.infill){
  box.replaceChildren();drawClearances(null,[]);return
 }
 const ctr=new T.Vector3(o.x,o.z+o.h/2,o.y)
 const needed=topdown?4:6
 if(box.children.length!==needed){
  box.replaceChildren()
  for(let j=0;j<needed;j++){
   const index=j>>1,sign=j%2?1:-1,btn=document.createElement('button')
   btn.className='grip g'+index
   btn.title='拖动调整'+measureLabels[index]+(sign<0?' −':' +')
   btn.setAttribute('aria-label',btn.title)
   bindGrip(btn,index,sign);box.append(btn)
  }
 }
 for(let j=0;j<needed;j++){
  const index=j>>1,sign=j%2?1:-1,key=axisKeys[index],btn=box.children[j]
  const v=new T.Vector3(key==='w'?sign:0,key==='h'?sign:0,key==='d'?sign:0).applyAxisAngle(new T.Vector3(0,1,0),-o.a*rad)
  const worldPt=ctr.clone().addScaledVector(v,o[key]/2),p=worldPt.clone().project(camera),t=worldPt.clone().addScaledVector(v,100).project(camera)
  const vx=(t.x-p.x)*width/200,vy=(p.y-t.y)*height/200,scale=Math.hypot(vx,vy)
  btn.hidden=scale<.004||Math.abs(p.z)>1
  if(btn.hidden)continue
  const d=Math.max(0,23-scale*o[key]/2)
  const x=(1+p.x)*width/2+d*vx/scale,y=(1-p.y)*height/2+d*vy/scale
  btn.projection=[vx,vy]
  btn.style.left=x+'px';btn.style.top=y+'px'
  btn.style.cursor=Math.abs(vx)>Math.abs(vy)?'ew-resize':'ns-resize'
  visibleGrips.push({x,y})
 }
 drawClearances(inPlan?o:null,visibleGrips)
}


// Dimension graphics are screen-space only. They never participate in picking or exports.
const guideNames=['上','下','左','右'],guideArrows=['↑','↓','←','→']
function drawClearances(o,grips){
 const svg=$('planGuides'),info=$('clearanceReadout')
 if(info)info.hidden=!o
 if(!o){if(svg.childElementCount)svg.replaceChildren();return}
 const values=planClearances(o,all())
 if(info){
  const rows=values.map((q,i)=>{
   const name=q?q.name:'无边界',hint=q?q.name+'  #'+q.id:'这个方向未找到墙、门窗或地台'
   const value=!q?'—':q.overlap?'重叠':String(q.mm)
   return '<div title="'+textsafe(hint)+'" class="'+(q?.overlap?'intersects':'')+'"><span>'+guideNames[i]+'</span><b>'+value+'</b><small>'+textsafe(name)+'</small></div>'
  }).join('')
  const html='<div class="distTitle" title="按图上外沿测量，含墙体、门窗、地台，不计高度差。">四向净距 <span>平面 · mm</span></div><div class="dirGrid">'+rows+'</div>'
  if(info.dataset.content!==html){info.innerHTML=html;info.dataset.content=html}
 }
 const project=([x,y])=>{
  const p=new T.Vector3(x,0,y).project(camera)
  return [(1+p.x)*width/2,(1-p.y)*height/2]
 }
 const top=$('tools').offsetTop+$('tools').offsetHeight+5,bottom=$('foot').offsetTop-6
 const occupied=grips.map(({x,y})=>[x-12,y-12,x+12,y+12])
 let strokes='',labels=''
 for(const [i,q] of values.entries()){
  if(!q)continue
  const horizontal=i>=2,sign=i%2?1:-1,vertical=!horizontal
  const [x,y]=project(q.start),[u,v]=project(q.end)
  const dx=vertical?5:0,dy=horizontal?5:0
  const path='M'+x+' '+y+'L'+u+' '+v+'M'+(x-dx)+' '+(y-dy)+'l'+2*dx+' '+2*dy+'M'+(u-dx)+' '+(v-dy)+'l'+2*dx+' '+2*dy
  const tone=q.overlap?'collision':q.mm===0?'contact':'free'
  strokes+='<g class="'+tone+'"><path class="halo" d="'+path+'"/><path d="'+path+'"/></g>'
  const txt=guideArrows[i]+' '+(q.overlap?'重叠':q.mm+'')
  const w=Math.ceil(q.overlap?56:24+7.2*String(q.mm).length),h=22
  const cx=(x+u)/2,cy=(y+v)/2
  const minX=w/2+4,maxX=width-minX,minY=top+h/2,maxY=bottom-h/2
  if(maxX<minX||maxY<minY)continue
  const choices=[[cx,cy]]
  for(const gap of [22,47,72,97]){
   const reach=gap+(horizontal?w/2:h/2)
   choices.push([x+(horizontal?reach*sign:0),y+(vertical?reach*sign:0)])
   for(const p of [-1,1])choices.push([cx+(vertical?p*(gap+w/2):0),cy+(horizontal?p*(gap+h/2):0)])
  }
  for(const [px,py] of choices){
   const ax=Math.round(Math.max(minX,Math.min(maxX,px))),ay=Math.round(Math.max(minY,Math.min(maxY,py)))
   const a=ax-w/2,b=ay-h/2
   if(occupied.some(box=>a<box[2]+3&&a+w>box[0]-3&&b<box[3]+3&&b+h>box[1]-3))continue
   occupied.push([a,b,a+w,b+h])
   labels+='<g class="'+tone+'"><rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" rx="5"/><text x="'+ax+'" y="'+(ay+4)+'">'+txt+'</text></g>'
   break
  }
 }
 svg.innerHTML=strokes+labels
}

function revisionPlan(old,incoming){
 const matchKey=o=>!o.sourceId||o.parentId||o.origins?null:/^node-\d+$/.test(o.sourceId)?(!/未分组|^组合|^mesh/i.test(o.name)?'name:'+o.name:null):/^node-/.test(o.sourceId)?null:'id:'+o.sourceId
 function groups(list){
  let m=new Map()
  for(const o of list){let k=matchKey(o);if(!k)continue;if(!m.has(k))m.set(k,[]);m.get(k).push(o)}
  return m
 }
 let a=groups(old),b=groups(incoming),same=[],newer=[],kept=new Set(old)
 for(let obj of incoming){
   const k=matchKey(obj),set=a.get(k)
   if(k&&set?.length===1&&b.get(k).length===1&&set[0].cat===obj.cat){
    same.push([set[0],obj]);kept.delete(set[0])
   }else newer.push(obj)
 }
 return {same,newer,kept:[...kept]}
}
async function reviewRevision(f,format,bytes){
 const res=await attach(format,bytes),next=getImports(res.key,true)
 if(!next.length)throw Error('文件没有可识别的模型')
 const root=doc.sourceAsset||doc.extra.find(o=>o.sourceId)?.asset
 const prev=doc.extra.filter(x=>(x.asset===root||x.sceneOriginal)&&x.sourceId&&!x.origins)
 const {same,newer,kept}=revisionPlan(prev,next)
 const names=xs=>xs.map(o=>textsafe(o.name)+' · '+o.id).join('<br>')||'无'
 modal('对照新版本 · '+f.name,'<p>仅对照唯一编号或同名的独立对象。勾选的项目替换底模，继续沿用本项目的尺寸修改、备注及转换。未匹配旧件原样保留，手动拆出的零件请另行核对。</p><h3>匹配 '+same.length+' 件</h3><div class="choices">'+same.map(([o,n],i)=>'<label><input type="checkbox" name="same" value="'+i+'" '+(o.name===n.name&&!get(o.id)?.off?'checked':'')+'> '+textsafe(o.name)+' → '+textsafe(n.name)+'<small>#'+o.id+' '+(hasEdit(o.id)?'有修改 · ':'')+[o.w,o.d,o.h].map(Math.round).join('×')+' → '+[n.w,n.d,n.h].map(Math.round).join('×')+'</small></label>').join('')+'</div><details><summary>保留的旧件 · '+kept.length+'</summary>'+names(kept)+'</details><h3>未匹配新件 · '+newer.length+' 件</h3><div class="choices">'+newer.map((o,i)=>'<label><input type="checkbox" name="newer" value="'+i+'"> '+textsafe(o.name)+'</label>').join('')+'</div><p>未匹配的新件默认跳过，按需勾选。操作前的版本将保留在历史中。</p><button class="primary" id="revise">合并已选项</button>')
 events('revise',()=>{
  const selected=k=>Array.from(content.querySelectorAll('input[name="'+k+'"]:checked'),el=>Number(el.value))
  const replacements=new Map(selected('same').map(i=>[same[i][0].id,same[i][1]])),extra=selected('newer').map(i=>newer[i])
  if(!extra.length&&!replacements.size)return alert('请先选择要更新的对象')
  closePanel()
  if(commit(()=>{
   doc.extra=doc.extra.map(o=>replacements.has(o.id)?{...replacements.get(o.id),id:o.id,sceneOriginal:true}:o)
   for(const o of extra)doc.extra.push({...o,sceneOriginal:true})
   doc.assets.push(res.key);doc.sourceName=f.name;doc.sourceAsset=res.key
  })){fit();pose(0);note('已更新 '+replacements.size+' 件，新增 '+extra.length+' 件，可在历史版本中恢复。')}
 })
}
function validateItems(s){
 const validId=id=>typeof id==='string'&&/^[A-Za-z0-9-]+$/.test(id)&&!Object.hasOwn(Object.prototype,id)
 const seen=new Set()
 if(!Array.isArray(s.extra)||!Array.isArray(s.assets)||!s.custom||typeof s.custom!=='object'||Array.isArray(s.custom))throw Error('存档对象无效')
 const check=o=>{
   if(!o||typeof o!=='object'||Array.isArray(o)||Object.hasOwn(o,'__proto__'))throw Error('对象信息不正确')
   for(const k of ['w','d','h','x','y','z','a','seatDepth','rawW','rawD','rawH','leaves','bays'])if(k in o&&(!Number.isFinite(o[k])||Math.abs(o[k])>5e7))throw Error('对象参数异常')
   if(o.mirror!=null&&typeof o.mirror!=='boolean')throw Error('左右翻转状态异常')
   if(o.leaves!=null&&(!Number.isInteger(o.leaves)||o.leaves<1||o.leaves>12))throw Error('分扇参数异常')
 }
 for(const o of s.extra){
   check(o)
   if(!validId(o.id)||seen.has(o.id)||![o.w,o.h,o.d].every(n=>n>0)||![o.x,o.y,o.z,o.a].every(Number.isFinite)||typeof o.name!=='string'||!o.name||typeof o.type!=='string')throw Error('存档对象或编号异常')
   if(o.type==='asset'&&(!s.assets.includes(o.asset)||!Array.isArray(o.parts)||!Array.isArray(o.center)))throw Error('缺少原件引用')
   seen.add(o.id)
 }
 for(const [id,o] of Object.entries(s.custom)){
   if(!validId(id)||'id' in Object(o)||'asset' in Object(o))throw Error('对象引用有误')
   check(o)
 }
}


const draco=new DRACOLoader().setDecoderPath('./').setDecoderConfig({type:'js'})
let info,buffered,command
const panel=$('panel'),content=$('content')
function modal(title,html){$('panelTitle').textContent=title;content.innerHTML=html;if(!panel.open)panel.showModal();content.scrollTop=0}
function closePanel(){panel.close();content.replaceChildren()}
events('dismiss',closePanel)
function fatal(e){console.error(e);$('busy').hidden=true;modal('未能完成操作','<div class="hint">'+textsafe(e.message||String(e))+'</div><p>原文件仍保留。请检查文件、模型版本或存档连接。</p><button id="recover">返回项目管理</button>');events('recover',()=>guard(projects))}
let running=false
async function guard(fn,label='正在处理模型…'){
 if(running)return
 running=true;$('busy').textContent=label;$('busy').hidden=false
 try{return await fn()}catch(e){fatal(e)}finally{$('busy').hidden=true;running=false}
}
async function request(path,data,headers={}){
 const r=await fetch(path,data?{method:'POST',body:data,headers:{'X-Studio':'3',...headers}}:{cache:'no-store'})
 if(!r.ok)throw Error((await r.json()).error||'服务暂不可用')
 return r
}
async function requestJSON(...args){return (await request(...args)).json()}
async function cleanState(){
 if(dirty&&!busy)await flush()
 for(let t=0;t<50&&busy;t++)await new Promise(done=>setTimeout(done,50))
 if(dirty||busy||conflict)throw Error('请先将当前项目的修改写入本机，或备份再切换')
}
async function persistNew(id,document){
 let path='/p/'+id+'/state',r=await request(path)
 await request(path,JSON.stringify(document),{'X-Revision':r.headers.get('X-Revision')})
}
async function loadResources(d){
 for(const key of new Set((d.extra||[]).filter(o=>o.type==='asset').map(o=>o.asset))){
  if(!/^[a-f0-9]{32}$/.test(key))throw Error('无效原件编号')
  if(!assets.has(key))assets.set(key,await parseAsset(await (await request(route+'asset/'+key)).arrayBuffer()))
 }
}
async function attach(format,bytes,prefix=route){
 const q=await requestJSON(prefix+'attach/'+format,bytes)
 const raw=await (await request(prefix+'asset/'+q.key)).arrayBuffer()
 const data=await parseAsset(raw);assets.set(q.key,data)
 return {key:q.key,stats:q.stats,data}
}
async function projects(){
 info=await requestJSON('/api')
 modal('项目管理','<div class="row"><button id="blank">新建空白项目</button><button class="primary" id="startImport">导入整屋 · SKP / GLB</button>'+(!isHome&&doc.extra.some(o=>o.sourceId)?'<button id="newVersion">对照更新本项目</button>':'')+'</div><small>每次导入整屋均建立独立文件夹。名称相同也不会覆盖。</small><div class="projectList">'+info.projects.map(p=>'<button data-project="'+p.id+'"><b>'+textsafe(p.title)+'</b><small>'+(pid===p.id?'当前项目　':'')+p.id.slice(0,8)+'　·　'+p.edits+' 项修改</small></button>').join('')+'</div><div class="hint">项目和历史在 '+textsafe(info.home)+'\\Projects<br>共享家具在 Library · '+(info.skp?'本机已找到 SKP 组件':'SKP 需要本机安装 SketchUp 2022')+'</div>')
 events('blank',()=>{let title=prompt('新项目名称');if(title?.trim())guard(()=>newProject(title))})
 if($('newVersion'))events('newVersion',()=>choose('revise'))
 events('startImport',()=>choose('scene'))
 for(let el of content.querySelectorAll('button[data-project]'))el.onclick=()=>guard(async()=>{
  await cleanState();location.href='/?p='+el.dataset.project
 })
}
async function newProject(title){
 await cleanState();let p=await requestJSON('/new',JSON.stringify({title}));location.href='/?p='+p.id
}
function choose(which){command=which;$('modelFile').value='';$('modelFile').click()}
$('modelFile').onchange=()=>{
 const f=$('modelFile').files[0];if(!f)return
 guard(async()=>{
  let format=f.name.split('.').pop().toLowerCase()
  if(!['glb','skp'].includes(format))throw Error('支持 GLB 和 SKP 格式')
  if(f.size>256*1024*1024)throw Error('单个文件上限 256 MB')
  const title=f.name.replace(/\.[^.]+$/,'').slice(0,80),bytes=await f.arrayBuffer()
  if(format==='glb')checkedGLB(bytes)
  if(command==='library'){await addLibrary(bytes,format,title);return library()}
  await cleanState()
  if(command==='revise')return reviewRevision(f,format,bytes)
  let p=await requestJSON('/new',JSON.stringify({title,preparing:true})),prefix='/p/'+p.id+'/'
  const result=await attach(format,bytes,prefix)
  let items=getImports(result.key,true),d=await requestJSON(prefix+'state')
  if(!items.length)throw Error('没有可导入的实体')
  let height=Math.max(...items.slice(0,10000).map(o=>o.z+o.h))
  delete d.preparing;d.extra=items.map(o=>({...o,sceneOriginal:true}));d.sourceAsset=result.key;d.assets=[result.key];d.sourceName=f.name;d.settings.ceiling=Math.max(2700,Math.min(9900,Math.ceil(height-.05)))
  d.importNote=[result.data.animated?'按静态姿态载入':'',result.stats.skipped?'有 '+result.stats.skipped+' 个面未能读取':''].filter(Boolean).join('，')
  await persistNew(p.id,d);location.href='/?p='+p.id+'#inspect'
 },'正在读取模型、识别分组与相连面…')
}
async function addLibrary(bytes,format,name){
 if(format==='glb')await parseAsset(bytes)
 return requestJSON('/library/'+format,bytes,{'X-Name':encodeURIComponent(name)})
}
function listAssets(){
 const objects=all().filter(o=>o.type==='asset'&&!o.off)
 modal('导入检查 · '+objects.length+' 件','<p>有分组的对象沿用原件。拆分建议可逐个定位检查，也能继续拆分或合并。'+textsafe(doc.importNote||'')+'</p><div class="choices">'+objects.map(o=>'<button data-id="'+o.id+'">'+textsafe(o.name)+' <small>'+(o.note?'待核 · ':'')+[o.w,o.d,o.h].map(Math.round).join(' × ')+' mm</small></button>').join('')+'</div><button class="primary" id="finishCheck">返回模型</button>')
 events('finishCheck',closePanel)
 for(const el of content.querySelectorAll('[data-id]'))el.onclick=()=>{closePanel();selectItem(el.dataset.id);$('nearCam').click()}
}
function restoreJSON(e){
 let f=e.target.files[0];if(!f)return;e.target.value=''
 guard(async()=>{
  const q=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
  if(q.projectId===undefined&&isHome&&q.project==='runfu143')q.projectId='runfu143'
  const saved=valid(q);await loadResources(saved);for(const it of saved.extra)if(it.type==='asset')partsOf(it)
  if(!confirm('合并本项目的存档？同名字段采用导入值，其他修改保留，可撤销。'))return
  commit(()=>{
   for(const k of ['patch','design','custom'])for(const [id,v] of Object.entries(saved[k]))doc[k][id]={...doc[k][id],...v}
   Object.assign(doc.remarks,saved.remarks);doc.settings=saved.settings;doc.style=saved.style
   doc.extra=[...new Map([...doc.extra,...saved.extra].map(v=>[v.id,v])).values()]
   doc.assets=[...new Set([...doc.assets,...saved.assets])]
   if(saved.textBoxes)doc.textBoxes=[...new Map([...(doc.textBoxes||[]),...saved.textBoxes].map(v=>[v.id,v])).values()]
  })
 })
}
function cloneProject(){
 const title=prompt('副本名称',doc.title+' · 副本')?.trim();if(!title)return
 guard(async()=>{
  await cleanState()
  const r=await requestJSON(route+'copy',JSON.stringify({title}))
  location.href='/?p='+r.id
 })
}
async function historyPanel(){
 const list=await requestJSON(route+'history')
 modal('历史版本','<p>选择本机保存的时间点可恢复整个项目，当前状态会先保留。</p><div class="choices">'+(list.length?list.map(k=>'<button data-key="'+k+'">'+k.slice(0,8)+'　'+k.slice(9,15).match(/../g).join(':')+' · '+k.slice(16,19)+'</button>').join(''):'还没有历史版本')+'</div>')
 for(const el of content.querySelectorAll('[data-key]'))el.onclick=()=>guard(async()=>{
  const next=valid(await requestJSON(route+'history/'+el.dataset.key))
  await loadResources(next)
  if(!confirm('恢复这个时间点的项目？可撤销。'))return
  closePanel();commit(()=>{doc=next;focus=''})
 })
}
function saveModel(format,style){guard(async()=>{
  recalc()
  const bytes=glb(all(),{...doc.settings,style})
  const r=await request(route+'export/'+format,bytes)
  const blob=await r.blob()
  download((style==='white'?'白模':'当前方案')+'.'+format,blob)
  note('已导出 '+format.toUpperCase()+' · 项目 exports 文件夹已留存')
},'正在生成独立对象与材质 · '+format.toUpperCase())}
const thumbScene=new T.Scene()
thumbScene.background=new T.Color(0xf0f1ef)
thumbScene.add(new T.HemisphereLight(0xffffff,0xd8d6d3,1.94))
const lamp=new T.DirectionalLight(0xfff9e8,2.12);lamp.position.set(4,8,5);thumbScene.add(lamp)
let thumbRenderer
function thumbnail(o,canvas,style='light'){
 if(!thumbRenderer){thumbRenderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});thumbRenderer.setSize(360,232)}
 const obj=build(o,{style});obj.position.setScalar(0);thumbScene.add(obj)
 const box=new T.Box3().setFromObject(obj,true),p=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3())
 const zoom=Math.max(5,sz.x*.88+sz.z*.65,(sz.y*.84+sz.z*.42+sz.x*.24)*1.57)*.61
 const cam=new T.OrthographicCamera(-zoom,zoom,zoom*.644,-zoom*.644,.1,zoom*22)
 cam.position.copy(p).addScaledVector(new T.Vector3(3.3,4.1,6.8),zoom);cam.lookAt(p);thumbRenderer.render(thumbScene,cam)
 canvas.width=360;canvas.height=232;canvas.getContext('2d').drawImage(thumbRenderer.domElement,0,0);removeObj(obj)
}
function sceneExtents(){
 const box=new T.Box3()
 for(let g of objects.values())if(g.visible)box.expandByObject(g,true)
 if(box.isEmpty())box.set(new T.Vector3(-4000,0,-3000),new T.Vector3(4000,2500,3000))
 return {center:box.getCenter(new T.Vector3()),size:box.getSize(new T.Vector3())}
}
function fit(){
 const {center:p,size:s}=sceneExtents(),l=Math.max(500,s.x,s.z,s.y),t=p.toArray(),span=Math.max(1.35*(s.x+.42*s.z),1.4*(s.z+s.y*.75),l)
 cams[0]=[[p.x+.35*l,p.y+l*1.8,p.z+l*.97],t,span]
 cams[1]=[[p.x,p.y+2*l,p.z],t,Math.max(1.2*s.x,1.35*s.z,500)]
 cams[2]=[[p.x-.4*l,p.y+l*1.8,p.z-l],t,span]
 sun.position.set(p.x-l*.62,p.y+l*1.6,p.z+l*.48);sun.target.position.copy(p)
 Object.assign(sun.shadow.camera,{left:-l,right:l,top:l,bottom:-l,near:1,far:l*5});sun.shadow.camera.updateProjectionMatrix()
}
function initialPlace(o){
 const p=orb.target
 let x=Math.round(p.x),y=Math.round(p.z)
 if(isOpen(o)){
  let walls=all().filter(w=>!w.off&&w.type==='wall'&&!w.poly&&span(w)>span(o)+20&&w.h>=o.h+o.z&&!w.holes?.length)
  walls.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))
  let w=walls[0]
  if(w){Object.assign(o,{x:w.x,y:w.y,a:axis(w),d:depth(w)});return}
  o.detached=true
 }
 const occupied=all().filter(t=>!t.off&&!['floor','rug'].includes(t.type))
 for(let r=0;r<=6200;r+=150){
  for(let j=0;j<Math.max(1,Math.ceil(r/50));j++){
   let t=j*2*Math.PI/Math.max(1,Math.ceil(r/50))
   o.x=x+Math.round(r*Math.cos(t));o.y=y+Math.round(r*Math.sin(t))
   if(!occupied.some(q=>distances(o,q).every(n=>n<1)))return
  }
 }
}
function insertOne(o){
 initialPlace(o)
 const ok=commit(()=>{doc.extra.push(o);if(o.asset&&!doc.assets.includes(o.asset))doc.assets.push(o.asset)})
 if(!ok)return
 closePanel();if(!isHome){fit();pose(0)}
 selectItem(o.id)
 note('已放置 '+o.name+' · 点击「移动」拖到目标位置')
}
function duplicate(o){
 let copy={...o,id:'N'+shelfID(),name:o.name+' · 副本',room:'新放置'}
 for(const k of ['infill','hosts','holes','openings','origins','restore','clash','remark','review','warning','relation','sourceId'])delete copy[k]
 insertOne(copy)
}
async function library(){
 info=await requestJSON('/api')
 const own=info.library
 modal('家具库','<div class="row"><input id="catalogQuery" placeholder="搜索家具、门窗或墙体"><button id="single" class="primary">导入单件 · SKP / GLB</button></div><p class="muted">共享模板 · 选中卡片放入当前项目。每件家具都可以独立修改。</p><div id="cards"></div>')
 events('single',()=>choose('library'))
 const holder=$('cards')
 const add=(label,sub)=>{const el=document.createElement('article');el.innerHTML='<button class="card"><canvas></canvas><b>'+textsafe(label)+'</b><small>'+textsafe(sub)+'</small></button>';holder.append(el);return el}
 $('catalogQuery').oninput=e=>{for(let el of holder.children)el.hidden=!el.textContent.toLowerCase().includes(e.target.value.toLowerCase())}
 for(const item of own){
  const el=add(item.name,'已收藏 · '+item.format)
  el.insertAdjacentHTML('beforeend','<button class="archive" title="移出家具库">×</button>')
  el.querySelector('.archive').onclick=()=>guard(async()=>{if(confirm('从家具库移除模板？已放入项目的家具保持不变。')){await request('/library/'+item.key,'archive');el.remove()}})
  el.firstChild.onclick=()=>guard(async()=>{
    const a=await attach(item.key,'copy')
    const o=describe(a.key,a.data.parts.map(p=>({key:p.key})),item.name)
    o.z=0;o.room='新放置';insertOne(o)
  })
 }
 for(const [i,[kind,name,w,d,h]] of presets.entries()){
  const el=add(name,[w,d,h].join(' × ')+' mm')
  el.firstChild.onclick=()=>insertOne(preset(i,'N'+shelfID()))
  requestAnimationFrame(()=>{if(el.isConnected)thumbnail(preset(i,'thumbnail'),el.querySelector('canvas'),i===11?'walnut':'light')})
 }
 for(const [i,item] of own.entries()){
  if(!holder.isConnected)break
  try{
   let data=await parseAsset(await (await request('/library/'+item.key)).arrayBuffer())
   const key='lib-'+item.key;assets.set(key,data)
   const obj=describe(key,data.parts.map(p=>({key:p.key})),item.name)
   thumbnail(obj,holder.children[i].querySelector('canvas'),'original');assets.delete(key)
  }catch{holder.children[i].querySelector('small').textContent='缩略图未生成'}
 }
}
events('projects',()=>guard(projects));events('whole',()=>choose('scene'));events('catalog',()=>guard(library));events('history',()=>guard(historyPanel))
async function startStudio(){
 $('busy').textContent='正在载入项目…';$('busy').hidden=false
 const r=await request(route+'state')
 rev=r.headers.get('X-Revision');doc=valid(await r.json())
 let cacheData
 try{cacheData=JSON.parse(localStorage.getItem(cacheKey))}catch{}
 if(cacheData?.dirty&&cacheData.rev===rev){doc=valid(cacheData.doc);dirty=true}
 if(cacheData?.dirty&&cacheData.rev!==rev){localStorage.setItem(cacheKey+'-conflict-'+Date.now(),JSON.stringify(cacheData));note('保留了冲突前的草稿，当前以磁盘版为准')}
 await loadResources(doc)
 isHome=doc.sourceType==='dwg';setupScene(doc,isHome?await requestJSON(route+'baseline'):{items:[],zones:[]})
 $('projectName').textContent=doc.title;document.title=doc.title+' · 三维工作台'
 $('persist').textContent='按项目独立保存 · 项目管理可查看本机目录。「历史版本」可恢复本项目的旧修改。Alt 暂停吸附。'
 initControls()
 if(!isHome){
  for(const el of [$('cad'),$('visit'),document.querySelector('.help a')])el.hidden=true
  views.innerHTML=Array.from(views.options).slice(0,3).map(e=>e.outerHTML).join('')
 }
 recalc();refreshRooms();updateList();heightPanel();if(!isHome)fit();pose(0);layers();inspector();draw()
 $('busy').hidden=true;stat('已连接本机存档')
 if(dirty)flush()
 if(location.hash==='#inspect'){history.replaceState(null,'',location.pathname+location.search);listAssets()}
 if(!all().length)note('新项目已创建 · 在家具库中选择墙体或家具开始')
 function gotoRoom(){let r=location.hash.match(/^#room=(\d+)$/);if(isHome&&r&&+r[1]>0&&+r[1]<=13)pose(+r[1]+7)}
 addEventListener('hashchange',gotoRoom);gotoRoom()
}


// Text is a project annotation in model coordinates. It is never a mesh.
let editingText=false,textAction=null
function validateTextBoxes(s){
 if(s.textBoxes===undefined)return
 if(!Array.isArray(s.textBoxes))throw Error('文字框列表无效')
 const ids=new Set()
 for(const t of s.textBoxes){
  if(!t||typeof t.id!=='string'||!/^T[a-f0-9]{12}$/.test(t.id)||ids.has(t.id)||
     typeof t.text!=='string'||!t.text.trim()||t.text.length>60||
     ![t.x,t.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=5e7))throw Error('文字框内容或位置无效')
  ids.add(t.id)
 }
}
function boxScreen(t,cam,w,h){
 const p=new T.Vector3(t.x,0,t.y).project(cam)
 if(Math.abs(p.z)>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return null
 return [(1+p.x)*w/2,(1-p.y)*h/2]
}
function endTextMode(){
 if(textAction)textAction.cancel()
 editingText=false
 $('textBar').hidden=true;flag('textTool',false)
 if(cv.style.cursor==='crosshair'&&!measuring)cv.style.cursor=''
}
events('textDone',()=>{endTextMode();draw()})
events('textTool',()=>{
 const start=!editingText
 if(!start){endTextMode();draw();return}
 if(mode>2)pose(1)
 disableTools();selectItem('')
 editingText=true;flag('textTool',true);$('textBar').hidden=false
 cv.style.cursor='crosshair';draw()
})
function editText(t){
 const adding=!t.id
 modal(adding?'新增文字框':'编辑文字框','<form id="textForm"><input id="boxText" aria-label="文字内容" placeholder="输入文字" maxlength="60" required autocomplete="off"><div class="textActions">'+(adding?'':'<button id="deleteText" type="button">删除文字框</button>')+'<button type="submit" id="confirmText" class="primary">'+(adding?'添加':'保存')+'</button></div></form>')
 const input=$('boxText')
 input.value=t.text||'';input.focus();input.select()
 if(!adding)events('deleteText',()=>{
  commit(()=>doc.textBoxes=doc.textBoxes.filter(q=>q.id!==t.id))
  closePanel()
 })
 $('textForm').onsubmit=e=>{
  e.preventDefault()
  const text=input.value.trim()
  if(!text){input.focus();return}
  commit(()=>{
   if(adding)(doc.textBoxes??=[]).push({id:'T'+shelfID(),x:t.x,y:t.y,text})
   else doc.textBoxes.find(q=>q.id===t.id).text=text
  })
  closePanel()
 }
}
function beginTextAction(e,el,t){
 if(!editingText||e.button!==0||!e.isPrimary||textAction)return
 const p=floorPoint(e)
 if(!p)return
 e.preventDefault();e.stopPropagation()
 const pid=e.pointerId
 el.setPointerCapture(pid)
 const action={cancel:()=>finish(),draft:null}
 textAction=action
 function move(m){
  if(m.pointerId!==pid||!t||Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<3&&!action.draft)return
  const pt=floorPoint(m),r=cv.getBoundingClientRect()
  if(pt&&m.clientX>=r.left&&m.clientX<=r.right&&m.clientY>=r.top&&m.clientY<=r.bottom){
   action.draft={...t,x:clean(t.x+pt.x-p.x,2),y:clean(t.y+pt.z-p.z,2)}
   drawTextBoxes()
  }
 }
 function finish(up){
  if(up&&up.pointerId!==pid)return
  for(const n of ['pointerup','pointercancel','lostpointercapture'])el.removeEventListener(n,finish)
  el.removeEventListener('pointermove',move)
  if(el.hasPointerCapture(pid))el.releasePointerCapture(pid)
  textAction=null
  if(up?.type!=='pointerup'){drawTextBoxes();return}
  if(action.draft)commit(()=>Object.assign(doc.textBoxes.find(q=>q.id===t.id),action.draft))
  else if(Math.hypot(up.clientX-e.clientX,up.clientY-e.clientY)<4)editText(t||{x:clean(p.x,2),y:clean(p.z,2)})
 }
 for(const n of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,finish)
 el.addEventListener('pointermove',move)
}
function drawTextBoxes(){
 const layer=$('preview'),entries=mode<=2?doc.textBoxes||[]:[]
 layer.hidden=!!(measuring||pickingFaces||moving&&focus)
 layer.classList.toggle('compactText',Math.min(width*.75,height)<820)
 layer.classList.toggle('editingText',editingText)
 const nodes=new Map([...layer.children].map(el=>[el.dataset.key,el]))
 for(const t of entries){
  let el=nodes.get(t.id)
  if(!el){
   el=document.createElement('button');el.className='textPin';el.dataset.key=t.id
   el.onpointerdown=e=>beginTextAction(e,el,el.entry)
   el.onclick=e=>{if(e.detail===0&&editingText)editText(el.entry)}
   layer.append(el)
  }
  nodes.delete(t.id)
  el.entry=t;el.disabled=!editingText
  if(el.textContent!==t.text)el.textContent=t.text
  const pos=boxScreen(textAction?.draft?.id===t.id?textAction.draft:t,camera,width,height)
  el.hidden=!pos
  if(pos){el.style.left=pos[0]+'px';el.style.top=pos[1]+'px'}
 }
 for(const el of nodes.values())el.remove()
}

const sheetViews=[['平面俯视图',1],['轴测图',0],['反向轴测图',2]]
const sheetWidth=2560,sheetHeight=1920
let sheetRenderer
function paintTextBoxes(ctx,cam,w,h){
 const size=Math.max(10,Math.round(Math.min(w/75,h/54)))
 ctx.save();ctx.font='600 '+size+'px "Microsoft YaHei UI",sans-serif'
 ctx.textBaseline='middle';ctx.textAlign='center'
 for(const t of doc.textBoxes||[]){
  const point=boxScreen(t,cam,w,h)
  if(!point)continue
  const bw=Math.min(w-4,ctx.measureText(t.text).width+size*1.2),bh=size*1.86
  const x=Math.max(bw/2,Math.min(w-bw/2,point[0])),y=Math.max(bh/2,Math.min(h-bh/2,point[1]))
  ctx.fillStyle='rgba(255,255,255,.94)';ctx.beginPath()
  ctx.roundRect(x-bw/2,y-bh/2,bw,bh,size*.35);ctx.fill()
  ctx.lineWidth=size*.04;ctx.strokeStyle='rgba(38,75,61,.18)';ctx.stroke()
  ctx.fillStyle='#203e38';ctx.fillText(t.text,x,y+size*.04,bw-size*.9)
 }
 ctx.restore()
}
function pngBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),'image/png'))
}
function saveCurrentImage(){
 guard(async()=>{
  const c=document.createElement('canvas')
  c.width=cv.width;c.height=cv.height
  const items=[helper,mark,...painted].filter(Boolean),visible=items.map(o=>o.visible)
  try{
   items.forEach(o=>o.visible=false);renderer.render(scene,camera)
   const ctx=c.getContext('2d')
   ctx.drawImage(cv,0,0)
   if(mode<=2)paintTextBoxes(ctx,camera,c.width,c.height)
  }finally{items.forEach((o,i)=>o.visible=visible[i]);draw()}
  download('视图.png',await pngBlob(c))
 },'正在保存当前视图…')
}
function makeSheetScene(style){
 const s=new T.Scene(),group=new T.Group()
 s.add(group)
 for(const o of all())if(!o.off&&!hidden.has(o.cat))group.add(build(o,{style,ceiling:doc.settings.ceiling}))
 group.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(group)
 if(box.isEmpty()){removeObj(group);throw Error('没有可见模型可导出')}
 const center=box.getCenter(new T.Vector3()),span=Math.max(100,box.getSize(new T.Vector3()).length())
 const key=new T.DirectionalLight(sun.color,sun.intensity)
 key.position.copy(center).addScaledVector(new T.Vector3(-.43,.86,.28),span)
 key.target.position.copy(center)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-span*.53,right:span*.53,top:span*.53,bottom:-span*.53,near:span*.01,far:span*2.1})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00018;key.shadow.normalBias=span*.00022
 const ceiling=ceilingFor(all(),doc.settings.ceiling),fill=side.clone()
 if(ceiling.children.length)lightHome(s,key,fill,center,span)
 s.add(ceiling,key,key.target,fill,new T.HemisphereLight(0xfffefa,0xc9d4d8,1.79))
 return {s,group,center,span,dispose(){ceiling.userData.release();removeObj(group);key.shadow.dispose();fill.shadow.dispose()}}
}
// Preserve the three view directions, then frame the actual model independently
// from the zoom, viewport size, selection, helpers and camera of the editor.
function sheetCamera(model,index){
 const {group,center,span}=model
 const [eye,target]=cams[index]
 const eyeVector=new T.Vector3(...eye).sub(new T.Vector3(...target)).normalize()
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,span*5)
 cam.position.copy(center).addScaledVector(eyeVector,span*2)
 if(index===1)cam.up.set(0,0,-1)
 cam.lookAt(center);cam.updateMatrixWorld(true)
 const extent=new T.Box3(),matrix=new T.Matrix4(),box=new T.Box3()
 group.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry.attributes.position.count)return
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  matrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld)
  extent.union(box.copy(g.boundingBox).applyMatrix4(matrix))
 })
 if(extent.isEmpty())throw Error('当前没有可见的实体')
 const size=extent.getSize(new T.Vector3()),p=extent.getCenter(new T.Vector3())
 const halfW=.55*Math.max(1,size.x,size.y*sheetWidth/sheetHeight),halfH=halfW*sheetHeight/sheetWidth
 Object.assign(cam,{left:p.x-halfW,right:p.x+halfW,top:p.y+halfH,bottom:p.y-halfH})
 cam.updateProjectionMatrix()
 return cam
}
function renderSheet(model,index,c,includeText){
 if(!sheetRenderer){
  sheetRenderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  sheetRenderer.shadowMap.enabled=true;sheetRenderer.shadowMap.type=T.PCFSoftShadowMap
 }
 const w=c.width,h=c.height,cam=sheetCamera(model,index)
 const r=sheetRenderer
 if(r.domElement.width!==w||r.domElement.height!==h)r.setSize(w,h,false)
 r.render(model.s,cam)
 const ctx=c.getContext('2d')
 const paper=ctx.createLinearGradient(0,0,w*.25,h)
 paper.addColorStop(0,'#f3f4f1');paper.addColorStop(1,'#dee4e1')
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h)
 ctx.drawImage(r.domElement,0,0)
 if(includeText)paintTextBoxes(ctx,cam,w,h)
}
async function exportSheets(model,style,indices,includeText){
 const c=document.createElement('canvas');c.width=sheetWidth;c.height=sheetHeight
 const archive=indices.length>1,files={}
 for(const index of indices){
  const [title,view]=sheetViews[index],name=title+'-'+styles[style]+'.png'
  renderSheet(model,view,c,includeText)
  const png=await pngBlob(c)
  if(!archive)download(name,png)
  else files[name]=new Uint8Array(await png.arrayBuffer())
 }
 if(archive){
  const {zipSync}=await import('./fflate.module.js')
  download('三视角-'+styles[style]+'.zip',new Blob([zipSync(files,{level:0})],{type:'application/zip'}))
 }
}
function drawingsPanel(){
 if(!all().some(o=>!o.off&&!hidden.has(o.cat))){note('没有可见对象，请先显示图层或添加模型');return}
 let style=doc.style,model,working=false
 const cards=sheetViews.map(([name],i)=>'<button class="sheetCard" data-sheet="'+i+'" aria-label="下载'+name+' PNG"><canvas width="640" height="480"></canvas><span>'+name+'<b>↓ PNG</b></span></button>').join('')
 modal('导出三视角图片','<div id="sheetPanel"><div class="sheetHeading"><b>材质预览</b><small>仅用于本次出图</small></div><div id="printStyles">'+$('swatches').innerHTML+'</div><p id="styleCaption"></p><div id="sheetCards">'+cards+'</div><div id="sheetBottom"><div><b>2560 × 1920 px</b><small>按可见图层出全高图，点上方图片可单独下载</small></div><label '+(!doc.textBoxes?.length?'hidden':'')+'><input id="includeText" type="checkbox" checked> 包含文字框</label><button class="primary" id="allSheets">打包下载 3 张 · ZIP</button></div><div id="printStatus" role="status"></div></div>')
 const root=$('sheetPanel'),caption=$('styleCaption'),status=$('printStatus'),include=$('includeText')
 const choices=[...$('printStyles').children],buttons=[...root.querySelectorAll('.sheetCard')]
 const cleanup=()=>{model?.dispose();model=null;if(sheetRenderer)sheetRenderer.setSize(1,1,false)}
 panel.addEventListener('close',cleanup,{once:true})
 function refresh(next){
  if(working||!root.isConnected)return
  try{
   if(!model||style!==next){model?.dispose();model=null;model=makeSheetScene(next)}
   style=next;caption.textContent=styleNotes[style];status.textContent=''
   for(const b of choices){
    const on=b.dataset.style===style
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
   }
   buttons.forEach((b,i)=>renderSheet(model,sheetViews[i][1],b.querySelector('canvas'),include.checked))
  }catch(err){cleanup();status.textContent='无法生成图片 · '+err.message}
 }
 async function save(indices){
  if(working||!model)return
  working=true;status.textContent='正在生成高清图片…'
  const controls=[...root.querySelectorAll('button,input'),$('dismiss')]
  controls.forEach(el=>el.disabled=true)
  const hold=e=>e.preventDefault()
  panel.addEventListener('cancel',hold)
  try{
   await exportSheets(model,style,indices,include.checked)
   status.textContent=(indices.length>1?'三张图片已打包':sheetViews[indices[0]][0]+'已生成')+'，请查看浏览器下载。'
  }catch(err){status.textContent='图片生成失败 · '+err.message}
  finally{working=false;controls.forEach(el=>el.disabled=false);panel.removeEventListener('cancel',hold)}
 }
 for(const b of choices)b.onclick=()=>refresh(b.dataset.style)
 buttons.forEach((b,i)=>b.onclick=()=>save([i]))
 include.onchange=()=>refresh(style)
 events('allSheets',()=>save([0,1,2]))
 refresh(style)
}
events('drawings',drawingsPanel)

startStudio().catch(fatal)