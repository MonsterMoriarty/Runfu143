exec(open('v3/bridge.py').read().split("use('../outputs")[0])
use('../outputs/Studio3/server.py',[
 ("        atomic(p/'current.json',serial(data))","""        folder=HOME.parent/'inputs'
        if folder.exists():
            for name in ('装修图纸(1).dwg','平面参考.png'):
                if (folder/name).is_file() and not (p/'original'/name).exists():shutil.copy2(folder/name,p/'original'/name)
        atomic(p/'current.json',serial(data))"""),
 ("elif path=='/ping':return self.output(dict(studio=3))","elif path=='/ping':return self.output(dict(studio=3,scope=hashlib.sha256(str(HOME).casefold().encode()).hexdigest()[:16]))"),
 ("if json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(URL+'/ping',timeout=2)).get('studio')!=3:raise","""check=json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(URL+'/ping',timeout=2))
        if check.get('studio')!=3:raise
        if check.get('scope')!=hashlib.sha256(str(HOME).casefold().encode()).hexdigest()[:16]:sys.exit('另一份工作台正在运行。请先关闭另一份，或设置 RF3_PORT 使用其他端口。')""")
])
use('v3/projects.js',[("const o=describe(a.key,a.data.parts.map","const o=describe(a.key,a.data.parts.map"),("  if(command==='revise')","  if(command==='revise')")])
use('v3/views.py',[("'walnut.glb':'润府143-胡桃暖石.glb'","'textured.glb':'润府143-胡桃暖石.glb','textured.skp':'润府143-胡桃暖石.skp'"),("start('v3/lab/walnut.glb')","start('v3/lab/textured.glb')")])
use('v3/page.py',[("u=u.rsplit('init()',1)",'''u=u.replace("const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]","const hasEdit=id=>doc.patch[id]||doc.remarks[id]||doc.design[id]||doc.custom[id]")
u=u.replace("||doc.custom[id]||doc.custom[id]", "||doc.custom[id]")
u=u.rsplit('init()',1)''')])
import shutil
root=Path('../outputs')
folder=root/'本次交付'/'校核'
for t in ['02-','03-','04-','05-','07-']:
 f=next((root/'校核').glob(t+'*'))
 shutil.copy2(f,folder/f.name)
for t in ['audit.json','native.log','tex.log']:
 shutil.copyfile(Path('v3/lab')/t,folder/(t.split('.')[0]+'.json'))
shutil.copyfile('v3/backup/current.json',folder/'迁移时修改记录.json')
Path('../打开三维工作台.cmd').write_text('@echo off\nsetlocal\npushd "%~dp0outputs\\Studio3"\nruntime\\python.exe -X utf8 server.py\nif errorlevel 1 pause\npopd\n','ascii')

