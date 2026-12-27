const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const files=d=>fs.readdirSync(d),read=f=>JSON.parse(fs.readFileSync(f,'utf8')),check=f=>{if(!fs.statSync(f).size)throw Error(f);return f}
let m=['# 润府143 模型索引','项目根目录 '+process.cwd(),'','## 当前白模','以网页编辑器中用户确认的白模为唯一几何依据。正式保存入口 '+check('Models/Projects/runfu143/current.json')+'，优先核对未保存编辑。不要用历史快照或 DWG 覆盖。','','## 素材馆模型','按编号或中文名查找。尺寸为估算宽×深×高 mm。版本号不代表审核通过。','']
let root='DesignLibrary/models'
for(let v of files(root).filter(x=>/^v\d+$/.test(x))){
let d=root+'/'+v
m.push('### '+v+' · [原图与三维预览]('+check(d+'/index.html')+')','')
for(let a of read(d+'/dimensions.json'))m.push('- '+a.id+' '+a.name+' · '+a.mm.join(' × ')+' · '+['skp','glb'].map(e=>'['+e+']('+check(d+'/'+a.id+'.'+e)+')').join(' / '))
}
m.push('','## 共享家具库','')
for(let k of files('Models/Library')){
let d='Models/Library/'+k;if(!fs.existsSync(d+'/info.json'))continue
m.push('- '+read(d+'/info.json').name+' · '+files(d).filter(x=>/\.(skp|glb|obj|fbx)$/i.test(x)).map(f=>'['+f+']('+check(d+'/'+f)+')').join(' / '))}
m.push('','## 当前项目资产','')
for(let k of read('Models/Projects/runfu143/current.json').assets)m.push('- '+check('Models/Projects/runfu143/assets/'+k+'.glb'))
fs.writeFileSync('模型索引.md',m.join('\n')+'\n')
