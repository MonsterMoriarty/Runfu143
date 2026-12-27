const fs=require('fs')
let f='catalog.txt',s=fs.readFileSync(f,'utf8').trim().split(/\r?\n/)
function separate(i,from,data){let a=s[i-1].split(' ');s.push(data+' '+a.splice(5+from-1).join(' '));s[i-1]=a.join(' ')}
separate(50,2,'花艺 花材 失焦前景枝叶与花团 深绿褐色 仅见模糊轮廓，与09圆几花材关系待确认')
separate(54,4,'饰面 墙面 百叶外侧暗板 黑褐色 竖缝延伸至踢脚，与沙发墙用材关系待确认')
separate(185,2,'陈设 挂饰 桌面银色穗件 银色反光 与14彩织挂饰是否同件待确认')
separate(187,2,'陈设 摆件 浅绿小雕与方座 乳绿色 方座上可见低矮轮廓，与14环雕关系待确认')
separate(180,2,'造型 局部 桌下弧杆 金铜色 只见局部，是否椅架待确认')
separate(36,2,'软装 搭带 扶手顶窄带 灰棕色 仅露局部，与09深色宽带关系待确认')
separate(136,1+1,'桌几 局部 窗榻旁黑色方物 黑色 仅见局部，是否12茶架待确认')
console.log(s[135],s.at(-1))
if(s[135].includes('茶架'))fs.writeFileSync(f,s.join('\n')+'\n')
else console.log(s.findIndex(x=>x.includes('双层茶架'))+1)

