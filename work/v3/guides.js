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
