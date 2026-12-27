from updateHeight import edit
edit('semantic.js',[
 ("玄关柜 电视柜","玄关柜 入户鞋柜 玄关鞋柜 鞋子柜 壁柜 整墙柜 餐厅边柜 电视柜"),("梳妆台 书台","梳妆台 书台 工作台 办公台 写字台"),
 ("function solveScene(s){",r"""function splitNotes(s){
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
function solveScene(s){"""),
 (r"let txt=o.remark.trim().replace(/\s+/g,'').replace(/＃/g,'#'),parts=txt.split(/[，。；,;、]/).filter(Boolean),log=[],todo=[],rules=[]", "let txt=o.remark.trim(),parts=splitNotes(txt),log=[],todo=[],rules=[]"),
 ('if(protectedPart||/不要|别改|取消|暂不|不是|不靠|不动|不做|不改|不贴|待定|[?？]/.test(part))','if(protectedPart||/不要|不用|别改|取消|暂不|不是|不靠|不动|不做|不改|不贴|待定|未定|待核|不想|不能|无需|不需要|不换|不放|能否|是否|[?？]/.test(part))'),
 ("let m=part.match(/^(?:柜高",r"""let bay=part.match(/^(?:分成|分为|改成|做成|分|做)?([一二三四五六七八九十两]|\d{1,2})(?:扇门|个格子|列|格|开门|门)$/)
 if(bay&&['cab','shelf','counter','island','vanity'].includes(o.type)){
 const n=+bay[1]||('一二三四五六七八九十'.indexOf(bay[1].replace('两','二'))+1)
 if(n<1||n>12||Math.max(o.w,o.d)/n<80)todo.push(part)
 else{o.bays=n;log.push('横向 '+n+' 格')}
 continue
 }
 let m=part.match(/^(?:柜高"""),
 ("(?:调为|设为|改为|为|到|=)?", "(?:调为|设为|改为|为|到|=|改成|调整为|调到|改到)?"),
 ("通顶|到顶|做到顶|顶天立地","通顶|到顶|做到顶|做通顶|顶天立地"),
 ("if(/^(?:开放格|改开放格|开放式|百叶门|百叶|木百叶|平板门)$/.test(part)&&isCabinet(o))", "if(/^(?:柜门|门板)?(?:做|用|做成|改为|改成)?(?:开放格|改开放格|开放式|百叶门|百叶|木百叶|木百叶门|平板门)$/.test(part)&&['cab','counter','shelf','vanity','island'].includes(o.type))"),
 ("(?:靠|贴|靠近|紧贴|贴着|靠着)?","(?:靠|贴|靠近|紧贴|紧靠|贴着|靠着)?"),
 ("if(m){rules.push({kind:'on',ref:m[1],part});continue}", "if(m&&!part.includes('#')&&!/在|放|置|摆/.test(part)&&!['台面','桌面','柜顶','桌','台','柜子'].includes(m[1]))m=null\n if(m&&!/侧上方/.test(part)){rules.push({kind:'on',ref:m[1],part});continue}"),
 ("if(target){o[axis]+=", "if(target&&r.gap<=2500){o[axis]+="),
 ("if(!target){p.todo.push(r.part);continue}", "if(!target||r.gap>5000){p.todo.push(r.part);continue}"),
 ("if(distances(o,b).every(v=>v<-.5)&&!distances(init,raw.get(b.id)).every(v=>v<-.5))", "if(distances(o,b).every(v=>v<-.5)&&!distances(init,raw.get(b.id)).every(v=>v<-.5))"),
 ("if(problem&&o.remark){", "if(problem&&!o.remark)o.warning=problem+'，请检查手动尺寸。'\n if(problem&&o.remark){"),
 (" items.forEach(resolve)\n return {items,byId}", """ items.forEach(resolve)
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
 return {items,byId}""")
])
edit('ui.js',[
 ("到顶、柜高 2200、底标高 150、胡桃木、百叶门。", "到顶、柜高 2200、底标高 150、胡桃木、百叶门、四扇门。"),
 ("if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0", "if(id&&innerWidth>730)document.querySelector('aside').scrollTop=0"),
 ("if(!t.isConnected||focus!==id", "if(!t.isConnected||focus!==id"),
 ("$('nearCam').onclick=()=>{","$('nearCam').onclick=()=>{"),
 ("heightPanel();pose(0);layers();inspector();draw()", "heightPanel();pose(0);layers();inspector();draw()"),
 ("'非本户型的 v1 存档'", "'非本户型的修改存档'"),
 ("if(!Object.hasOwn(styles,s.style)","if(typeof s.style!=='string'||!Object.hasOwn(styles,s.style)"),
 ("k==='finish'&&Object.hasOwn(finishNames,v)||k==='face'&&Object.hasOwn(faces,v)","k==='finish'&&typeof v==='string'&&Object.hasOwn(finishNames,v)||k==='face'&&typeof v==='string'&&Object.hasOwn(faces,v)"),
 ("if(!s||s.project", "if(!s||Array.isArray(s.patch)||Array.isArray(s.settings)||s.project")
])


