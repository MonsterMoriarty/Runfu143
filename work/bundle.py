from pathlib import Path
import re,sys,json
from sessionSync import save_seed
save_seed()
p=Path('package')
def txt(path):return Path(path).read_text(encoding='utf8')
def sub(f,name):
 s=txt(p/'examples/jsm'/f)
 s=re.sub("import \\{(.*?)\\} from 'three';",r"const {\1}=T;",s,flags=re.S)
 return 'const '+name+'=(()=>{'+s.split('export {')[0]+';return '+name+'})();\n'
def wr(path,s):Path(path).write_text(s,encoding='utf8')
s=txt(p/'build/three.module.min.js')
x,y=s.rsplit('export{',1)
three='const T=(()=>{'+x+'return {'+','.join((k.split(' as ')[-1]+':'+k.split(' as ')[0]) for k in y.split('}')[0].split(','))+'}})();\n'
scene='const db='+txt('data.json')+';const base=new Map(db.items.map(o=>[o.id,o]));\n'
core=sub('geometries/RoundedBoxGeometry.js','RoundedBoxGeometry') +txt('mesh.js')+'\n'+txt('materials.js')+'\n'+txt('semantic.js')+'\n'+txt('tour.js')+'\n'
wr('generate.cjs',"const T=require('./package/build/three.cjs');\n"+scene+core+"""
const fs=require('fs')
const user=JSON.parse(fs.readFileSync('session.json','utf8'))
const active=typeof solveScene==='function'?solveScene(user).items:db.items.map(o=>({...o,...user.patch[o.id]}))
fs.writeFileSync('../outputs/校核/原图基线.glb',glb(db.items))
fs.writeFileSync('../outputs/润府143.glb',glb(active,user.settings))
fs.writeFileSync('tours.json',JSON.stringify(tour))
fs.writeFileSync('active.json',JSON.stringify({items:active.filter(o=>!o.off)}))

fs.writeFileSync('geom.json',JSON.stringify(db.items.map(o=>{
 let obj=build(o),b=new T.Box3().setFromObject(obj,true)
 return [o.id,b.min.toArray(),b.max.toArray()]
})))
""")
if Path('ui.js').exists() and 'web' in sys.argv:
 html=txt('template.html').replace('type="application/json">{}</script>','type="application/json">'+json.dumps({'doc':json.loads(txt('session.json'))},ensure_ascii=False).replace('<',r'\u003c')+'</script>')
 code=three+sub('controls/OrbitControls.js','OrbitControls')+scene+core+txt('overlay.js')+txt('ui.js')
 wr('stage.html' if 'test' in sys.argv else '../outputs/住宅白模.html',html.replace('/*content*/',code.replace('</script','<\\/script')).replace('/*license*/',txt(p/'LICENSE')))

