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


