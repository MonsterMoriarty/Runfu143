function furniture(T,id){
const {Vector3:V,BoxGeometry:Box,CylinderGeometry:Cyl,Shape,ExtrudeGeometry:Ext,RoundedBoxGeometry:Round}=T
let parts=[]
function put(n,g,m,x=0,y=0,z=0){g.translate(x,y,z);parts.push({n,g,m})}
function box(n,m,x,y,z,w,h,d,r=0){put(n,r?new Round(w,h,d,2,r):new Box(w,h,d),m,x,y,z)}
function bar(n,m,a,b,r,r2=r){let v=new V(...b).sub(new V(...a)),g=new Cyl(r2,r,v.length(),24);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize()));put(n,g,m,...a.map((q,i)=>(q+b[i])/2))}
function deform(g,f){let a=g.attributes.position;for(let i=0;i<a.count;i++)a.setXYZ(i,...f(a.getX(i),a.getY(i),a.getZ(i)));g.computeVertexNormals();return g}
function plate(shape,d){return new Ext(shape,{depth:d,bevelEnabled:false,curveSegments:24}).translate(0,0,-d/2)}
function prism(n,m,points,depth,x=0){let s=new Shape();points.forEach(([z,y],i)=>i?s.lineTo(-z,y):s.moveTo(-z,y));s.closePath();put(n,plate(s,depth).rotateY(Math.PI/2),m,x)}
if(id===1){
for(let k of [-1,1]){
let l=k<0?'左':'右'
bar(l+'前柱','黑漆',[k*323,0,294],[k*323,407,276],22,17)
bar(l+'后柱','黑漆',[k*323,0,-242],[k*323,518,-223],22,17)
bar(l+'底枨','黑漆',[k*323,53,-241],[k*323,53,291],12)
bar(l+'靠背长斜撑','黑漆',[k*326,8,85],[k*326,603,-290],14)
bar(l+'扶手斜撑','黑漆',[k*323,50,207],[k*323,546,100],12)
bar(l+'扶手','黑漆',[k*323,515,-278],[k*323,551,197],14)
bar(l+'座侧杆','黑漆',[k*310,343,-247],[k*310,382,274],15)
}
for(let [z,y] of [[268,124],[271,376],[-238,327],[-224,492]])bar('横拉杆 '+y,'黑漆',[-323,y,z],[323,y,z],11)
let seat=new Round(619,24,524,4,10)
put('弧垂座皮',deform(seat,(x,y,z)=>[x,y+367+z*.059-22*(1-(x/310)**2),z+9]),'栗棕')
let a=new Shape();a.moveTo(-341,0);a.bezierCurveTo(-343,224,-213,386,0,386);a.bezierCurveTo(213,386,343,224,341,0);a.lineTo(-341,0)
let panel=plate(a,20)
put('扇形斜靠背',deform(panel,(x,y,z)=>[x,577+y*.938+z*.346,-282-y*.346+z*.938]),'鞍棕')
let tongue=new Shape();tongue.moveTo(-64,0);tongue.lineTo(-64,223);tongue.lineTo(-88,258);tongue.bezierCurveTo(-91,313,91,313,88,258);tongue.lineTo(64,223);tongue.lineTo(64,0);tongue.closePath()
put('中央圆肩托片',plate(tongue,18).rotateX(-.325),'浅棕',0,348,-187)
}
if(id===6){
for(let k of [-1,1]){
prism((k<0?'左':'右')+'前腿','黑木',[[261,0],[213,0],[197,433],[244,433]],43,k*207)
box('前足底边'+k,'黑木',k*207,6,237,50,12,54)
box('座下侧枨'+k,'黑木',k*205,399,35,27,54,365,3)
}
prism('中轴折面宽背腿','黑木',[[-288,9],[-248,9],[-179,420],[-229,770],[-269,770],[-220,420]],195)
box('后足横边','黑木',0,9,-269,216,18,52,2)
box('前座枨','黑木',0,404,220,420,40,27,3)
function rounded(w,d,r,h){let s=new Shape(),x=w/2,z=d/2;s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);return plate(s,h).rotateX(-Math.PI/2)}
put('圆边座框',rounded(480,470,70,32),'黑木',0,431,20)
function cushion(w,d,h){let g=new Round(w,h,d,5,h*.44);return deform(g,(x,y,z)=>[x,y+9*(1-(x/(w/2))**2)*(1-(z/(d/2))**2),z])}
put('焦糖色坐垫',cushion(458,443,36),'焦糖',0,461,24)
function arc(w,d,h){let g=new Box(w,h,d,44,1,1);return deform(g,(x,y,z)=>[(346-z)*Math.sin(x/346),y,112-(346-z)*Math.cos(x/346)])}
put('弧背横梁',arc(591,39,98),'黑木',0,768,0)
let back=new Round(286,89,46,5,20)
put('靠背嵌垫',deform(back,(x,y,z)=>[(313-z)*Math.sin(x/313),y,112-(313-z)*Math.cos(x/313)]),'焦糖',0,795,0)
}
if(id===3){
box('通高石纹背板','云脉',0,1350,-146,950,2700,28)
for(let y of [1090,1640,2190]){
box('厚层板 '+y,'石横',0,y,4,958,48,300)
box('下嵌灯带 '+y,'灯芯',0,y-26,94,905,5,11)
}
for(let k of [-1,1]){
let s=new Shape();s.moveTo(475,156);s.lineTo(607,156);s.lineTo(607,-152);s.bezierCurveTo(604,-219,534,-195,544,-155);s.bezierCurveTo(551,-108,511,-80,475,-74);s.closePath()
let g=plate(s,2700).rotateX(-Math.PI/2)
if(k<0){g.rotateY(Math.PI);g=deform(g,(x,y,z)=>[x,y,-z]);let p=g.attributes;for(let i=0;i<p.position.count;i+=3)for(let a of [p.position,p.uv])for(let j=0;j<a.itemSize;j++){let ix=i*a.itemSize+j,t=a.array[ix];a.array[ix]=a.array[ix+a.itemSize];a.array[ix+a.itemSize]=t}g.computeVertexNormals()}
put(k<0?'左卷边':'右卷边',g,'古铜',0,1350,0)
}
}
if(id===4){
let w=2320,h=900,c=1260,L=(w-c)/2
for(let k of [-1,0,1]){
let x=k*(c+L)/2,ww=k?L:c
for(let y of [118,801])box('斑纹分板 '+k+' / '+y,'斑纹',x,y,0,ww-2,196,400)
if(k)box('立边 '+k,'斑纹',x,459,0,L-2,482,400)
}
box('内膛背面','炉壁',0,459,-188,c,486,22)
for(let k of [-1,1])box('深色侧衬 '+k,'炉内',k*623,459,6,14,486,386)
box('内沿底板','炉内',0,220,3,c,10,390)
box('内沿顶板','炉内',0,698,3,c,10,390)
box('炉芯细槽','黑漆',0,230,60,672,10,95)
box('火焰位置示意','火光',0,236,60,625,3,12)
box('内退底边','炉内',0,10,-20,w-50,20,350)
}
let bounds=new T.Box3();for(let {g} of parts){g.computeBoundingBox();bounds.union(g.boundingBox)}
let mid=bounds.getCenter(new V());for(let {g,m} of parts){g.translate(-mid.x,-bounds.min.y,-mid.z);if(["斑纹","云脉","石横"].includes(m)){let uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){let horiz=Math.abs(n.getY(i))>.5,side=Math.abs(n.getX(i))>.5;let u=side?p.getZ(i):p.getX(i),v=horiz?p.getZ(i):p.getY(i);let [w,h]=m==="斑纹"?[1020,924]:m==="云脉"?[840,665]:[1810,85];uv.setXY(i,.68+u/w,.22+v/h)}}}
return {parts,size:bounds.getSize(new V()).toArray().map(Math.round)}
}
if(typeof module!=='undefined')module.exports=furniture

