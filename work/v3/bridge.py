from pathlib import Path
def use(path,edits):
 f=Path(path);s=f.read_text('utf8')
 for a,b in edits:
  assert a in s,a
  s=s.replace(a,b)
 f.write_text(s,'utf8')
use('../outputs/Studio3/server.py',[
 ("(pid=='runfu143')","(project(pid)/'original'/'baseline.json').exists()"),
 ("if action=='baseline' and not post and pid=='runfu143':","if action=='baseline' and not post:"),
 ("            if action=='state':","""            if action=='copy' and post:
                with LOCK:
                    nextId=uid();nextP=project(nextId);setup(nextP)
                    q=read(f);q.update(projectId=nextId,title=str(json.loads(data)['title'])[:80])
                    for folder in ['assets','original']:shutil.copytree(p/folder,nextP/folder,dirs_exist_ok=True)
                    validate(q,nextId);atomic(nextP/'current.json',serial(q))
                    return self.output(info(q))
            if action=='state':"""),
 ("'unsafe-inline' blob:;","'unsafe-inline' 'wasm-unsafe-eval' blob:;")
])
use('v3/page.py', [(',isHome=pid==="runfu143"',';let isHome=pid==="runfu143"'),("u=u.rsplit('init()',1)[0]","""u=u.rsplit('init()',1)[0]
u=u.replace('if(next.ceiling!==orig.ceiling&&o.type===\\'wall\\'&&base.get(o.id).h===2700)',"if(next.ceiling!==orig.ceiling&&o.type==='wall'&&o.h===orig.ceiling)")""".replace("""u.replace('if(next""","""u.replace("if(next""").replace("2700)',","2700)\","))])
use('v3/projects.js',[('setupScene(doc,isHome?', "isHome=doc.sourceType==='dwg';setupScene(doc,isHome?")])
use('v3/shapes.js',[('u.geometry.clone(),','u.geometry,')])

