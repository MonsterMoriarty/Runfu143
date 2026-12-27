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
  body(0,h,'steel',8);B(0,d*.42,0,w*.975,d*.19,h*.985,'screen',7)
  B(0,d*.51,h*.70,w*.945,12,h*.27,'shade',6)
  B(0,d*.51,h*.055,w*.69,8,h*.61,'solid',5)
  B(0,d*.514,h*.06,w*.74,28,13,'trim',3)
  B(0,d*.52,h*.59,w*.16,24,h*.073,'steel',5)
  for(let s of [-1,0,1])B(w*.22*s,d*.54,h*.8,w*.094,6,10,s?'trim':'water',2)
 }

