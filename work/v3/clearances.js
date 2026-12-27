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
