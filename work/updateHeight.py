from pathlib import Path
import json,os
def edit(fn,pairs):
 p=Path(fn);s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s,encoding='utf8')
def capture():
 s=json.loads((Path(os.environ['LOCALAPPDATA'])/'Runfu143/edits-v1/current.json').read_text('utf8'))
 if s['settings']['ceiling']==2750:s['settings']['ceiling']=2700
 assert s['settings']['ceiling']==2700
 s['heightEdition']=2
 Path('session.json').write_text(json.dumps(s,ensure_ascii=False,separators=(',',':')),encoding='utf8')
if __name__=='__main__':
 capture()
 edit('make.py',[('2750','2700')])
 edit('mesh.js',[('opts.ceiling||2750','opts.ceiling||2700'),("status:'竖向待核'","status:o.type==='wall'&&o.h===2700?'墙顶 2700 mm':'竖向待核',ceiling_mm:settings.ceiling||2700,kind:o.type,remark:o.remark||'',relation:o.relation||'',original_name:base.get(o.id)?.name||o.name")])
 edit('blend.py',[("Path('data.json')","Path('active.json')"),("o['竖向']='示意，待复核'","o['层高毫米']=2700;o['竖向']='层高 2700' if item['type']=='wall' and item['h']==2700 else '示意，待复核'"),("place(cam,(13,19,22),(7.55,6.1,1.1),20)","place(cam,(12.15,16.7,25.7),(7.55,6.0,1.22),20.2)")])
 edit('render.py',[("sc,cam=start(True)","sc,cam=start(False)"),("(13,19,22),(7.55,6.1,.52),19.2","(12.15,16.7,25.7),(7.55,6.0,1.22),20.2"),("(11,8.6,10),(11.75,3.15,.55),7.9","(10.75,6.6,14),(11.75,3.15,1.18),8.15")])
 edit('qa.py',[("g=read(out/'润府143.glb')","g=read(qa/'原图基线.glb')")])
 edit('bundle.py',[("fs.writeFileSync('../outputs/润府143.glb',glb(db.items))","""const user=JSON.parse(fs.readFileSync('session.json','utf8'))
const active=typeof solveScene==='function'?solveScene(user).items:db.items.map(o=>({...o,...user.patch[o.id]}))
fs.writeFileSync('../outputs/校核/原图基线.glb',glb(db.items))
fs.writeFileSync('../outputs/润府143.glb',glb(active,user.settings))
fs.writeFileSync('active.json',JSON.stringify({items:active.filter(o=>!o.off)}))"""),("fs.writeFileSync('cut.glb',glb(db.items,{cut:1120}))",""),("if Path('ui.js').exists():","if Path('ui.js').exists() and 'web' in sys.argv:"),("html=txt('template.html')","""html=txt('template.html').replace('type="application/json">{}</script>','type="application/json">'+json.dumps({'doc':json.loads(txt('session.json'))},ensure_ascii=False).replace('<',r'\\u003c')+'</script>')""")])

