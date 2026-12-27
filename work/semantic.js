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
function solveScene(s){
 const items=db.items.map(b=>({...b,...s.patch[b.id],remark:s.remarks?.[b.id]||'',...s.design?.[b.id]})),byId=new Map(items.map(o=>[o.id,o])),raw=new Map(items.map(o=>[o.id,{...o}]))
 const done=new Set(),path=new Set(),bad=new Set(),plan=new Map()
 for(let o of items){
 let txt=o.remark.trim(),parts=splitNotes(txt),log=[],todo=[],rules=[]
 const original=base.get(o.id)
 if(!txt||o.off)continue
 let protectedPart=['墙柱','楼板','门窗'].includes(original.cat)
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
