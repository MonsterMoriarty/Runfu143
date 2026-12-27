"""Local multi-project studio. File names on disk use server-assigned IDs only."""
import sys,os,json,threading,subprocess,time,re,shutil,uuid,webbrowser,tempfile,hashlib,mimetypes
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import skp
HERE=Path(__file__).resolve().parent
HOME=Path(os.getenv('RF3_HOME') or (HERE.parent.parent/'Models')).resolve()
PROJECTS=HOME/'Projects'
LIB=HOME/'Library'
LOCK=threading.RLock()
LIMIT=256*1024*1024
PORT=int(os.getenv('RF3_PORT','48773'))
URL='http://127.0.0.1:'+str(PORT)
def uid():return uuid.uuid4().hex
def serial(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def read(p):return json.loads(p.read_text('utf-8-sig'))
def atomic(path,data):
    path.parent.mkdir(exist_ok=True,parents=True)
    temp=path.with_name('.'+uid()+'.tmp')
    try:
        with temp.open('xb') as f:f.write(data);f.flush();os.fsync(f.fileno())
        os.replace(temp,path)
    finally:temp.unlink(missing_ok=True)
def stamp():return time.strftime('%Y%m%d-%H%M%S')+'-'+str(time.time_ns())[-9:]
def rev(f):return hashlib.sha256(f.read_bytes()).hexdigest()[:24]
def project(pid):
    if not re.fullmatch('runfu143|[a-f0-9]{32}',pid):raise ValueError('无效项目')
    return PROJECTS/pid
def setup(base):
    for name in ('original','assets','history','exports'): (base/name).mkdir(exist_ok=True,parents=True)
def initial():
    LIB.mkdir(exist_ok=True,parents=True)
    p=project('runfu143')
    if not (p/'current.json').exists():
        setup(p)
        old=HOME.parent/'v2-archive/current.json'
        data=read(old if old.exists() else HERE/'seed.json')
        if data['project']!='runfu143':raise ValueError('旧存档与户型不一致')
        data.update(projectId='runfu143',title='南昌润府 143',sourceType='dwg')
        atomic(p/'original'/'migration.json',serial(data))
        atomic(p/'original'/'baseline.json',(HERE/'data.json').read_bytes())
        folder=HOME.parent/'inputs'
        if folder.exists():
            for name in ('装修图纸(1).dwg','平面参考.png'):
                if (folder/name).is_file() and not (p/'original'/name).exists():shutil.copy2(folder/name,p/'original'/name)
        atomic(p/'current.json',serial(data))
def convert(src,dst):
    if not skp.library():raise ValueError('未找到 SketchUp 2022，请设置 RF_SKETCHUP_DIR 后重新启动')
    task=subprocess.run([sys.executable,'-X','utf8',str(HERE/'skp.py'),str(src),str(dst)],capture_output=True,cwd=HERE,timeout=360)
    if task.returncode or not dst.exists():
        err=task.stderr.decode('utf8','replace').strip().splitlines()
        raise ValueError('SKP 转换失败，请检查版本和几何。'+(err[-1][:180] if err else str(task.returncode)))
    return json.loads(task.stdout.decode('utf8').strip().splitlines()[-1])
def info(d):
    return dict(id=d['projectId'],title=d['title'],kind=d.get('sourceType',''),edits=len(set(d.get('patch',{}))|set(d.get('design',{}))|set(d.get('custom',{}))|set(d.get('remarks',{}))))
def validate(d,pid):
    if not isinstance(d,dict) or d.get('projectId')!=pid or not isinstance(d.get('title'),str) or not d['title'].strip():raise ValueError('修改不属于本项目')
    if (d.get('sourceType')=='dwg')!=(project(pid)/'original'/'baseline.json').exists():raise ValueError('项目来源不匹配')
    if any(not isinstance(d.get(k),dict) for k in ['patch','design','remarks','settings']):raise ValueError('缺少修改信息')
    for a in d.get('assets',[]):
        if not re.fullmatch('[a-f0-9]{32}',a) or not (project(pid)/'assets'/(a+'.glb')).is_file():raise ValueError('项目缺少原件，拒绝覆盖')
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*_):pass
    def output(self,p,code=200,typ='application/json',**options):
        buf=p if isinstance(p,bytes) else serial(p)
        self.send_response(code)
        self.send_header('Content-Length',str(len(buf)));self.send_header('Content-Type',typ)
        self.send_header('Cache-Control','no-cache')
        self.send_header('X-Frame-Options','DENY');self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src blob: 'self'; base-uri 'none'")
        for k,v in options.items():self.send_header(k,v)
        self.end_headers();self.wfile.write(buf)
    def disk(self,f,**opts):
        if not f.is_file():return self.output({'error':'文件不存在'},404)
        self.output(f.read_bytes(),200,{'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json','.css':'text/css'}.get(f.suffix,'application/octet-stream'),**opts)
    def handleRequest(self):
        try:
            if self.headers.get('Host')!=URL[7:]:return self.output({},403)
            post=self.command=='POST'
            path=urlsplit(self.path).path
            if post:
                if self.headers.get('Origin')!=URL or self.headers.get('X-Studio')!='3':return self.output({},403)
                count=int(self.headers.get('Content-Length',0))
                if count<1 or count>LIMIT:return self.output({'error':'文件需在 256 MB 以内'},413)
                data=self.rfile.read(count)
                if len(data)!=count:raise ValueError('上传未完成')
            elif path in ('/','/index.html'):return self.disk(HERE/'index.html')
            elif path=='/ping':return self.output(dict(studio=3,scope=hashlib.sha256(str(HOME).casefold().encode()).hexdigest()[:16]))
            elif path=='/api':
                projects=[]
                for f in sorted(PROJECTS.glob('*/current.json'),key=lambda f:-f.stat().st_mtime):
                    try:
                        doc=read(f)
                        if not doc.get('preparing'):projects.append(info(doc))
                    except Exception:continue
                return self.output(dict(projects=projects,library=[read(f) for f in sorted(LIB.glob('*/info.json'),key=lambda f:-f.stat().st_mtime)],skp=bool(skp.library()),home=str(HOME)))
            elif re.fullmatch('/[a-zA-Z0-9._-]+[.](?:m?js|css|json)',path):return self.disk(HERE/path[1:])
            if path=='/new' and post:
                q=json.loads(data);pid=uid();p=project(pid);setup(p)
                doc=dict(project='runfu143',version=1,projectId=pid,title=q['title'].strip()[:80],sourceType='model',heightEdition=2,style='original',patch={},design={},remarks={},extra=[],assets=[],settings=dict(ceiling=2700,door=2100,sill=950,cab=2400))
                if q.get('preparing'):doc['preparing']=True
                validate(doc,pid);atomic(p/'current.json',serial(doc))
                return self.output(info(doc))
            if path in ('/library/skp','/library/glb') and post:
                from urllib.parse import unquote
                label=unquote(self.headers.get('X-Name','家具'))[:80]
                key=uid();folder=LIB/key;folder.mkdir()
                ext=path.rsplit('/',1)[1];f=folder/('source.'+ext);atomic(f,data)
                if ext=='skp':convert(f,folder/'source.glb')
                elif data[:4]!=b'glTF':raise ValueError('请选择有效的 GLB')
                item=dict(key=key,name=label,format=ext.upper())
                atomic(folder/'info.json',serial(item));return self.output(item)
            match=re.fullmatch(r'/library/([a-f0-9]{32})',path)
            if match:
                folder=LIB/match[1]
                if post:
                    if data!=b'archive':raise ValueError()
                    (folder/'info.json').replace(folder/'archived.json');return self.output({'ok':True})
                return self.disk(folder/'source.glb')
            m=re.fullmatch(r'/p/([a-f0-9]{32}|runfu143)/([a-z0-9.-]+)(?:/([A-Za-z0-9.-]+))?',path)
            if not m:return self.output({},404)
            pid,action,key=m.groups();p=project(pid);f=p/'current.json'
            if not f.exists():return self.output({'error':'项目不存在'},404)
            if action=='copy' and post:
                with LOCK:
                    nextId=uid();nextP=project(nextId);setup(nextP)
                    q=read(f);q.update(projectId=nextId,title=str(json.loads(data)['title'])[:80])
                    for folder in ['assets','original']:shutil.copytree(p/folder,nextP/folder,dirs_exist_ok=True)
                    validate(q,nextId);atomic(nextP/'current.json',serial(q))
                    return self.output(info(q))
            if action=='state':
                with LOCK:
                    if post:
                        if self.headers.get('X-Revision')!=rev(f):return self.output({'error':'其他窗口已更新，已阻止覆盖'},409)
                        d=json.loads(data);validate(d,pid)
                        if not read(f).get('preparing'):atomic(p/'history'/(stamp()+'.json'),f.read_bytes())
                        atomic(f,serial(d))
                        return self.output({'ok':True},**{'X-Revision':rev(f)})
                    return self.disk(f,**{'X-Revision':rev(f)})
            if action=='history' and not post:
                if not key:return self.output(sorted([a.name for a in (p/'history').glob('*.json')],reverse=True)[:120])
                if re.fullmatch(r'[0-9-]+\.json',key):return self.disk(p/'history'/key)
            if action=='baseline' and not post:return self.disk(p/'original'/'baseline.json')
            if action=='asset' and re.fullmatch('[a-f0-9]{32}',key or ''):
                return self.disk(p/'assets'/(key+'.glb'))
            if action=='attach' and post:
                aid=uid();g=p/'assets'/(aid+'.glb');stats={}
                if key in ['glb','skp']:
                    file=p/'original'/(aid+'.'+key);atomic(file,data)
                    if key=='skp':stats=convert(file,g)
                    elif data[:4]==b'glTF':shutil.copyfile(file,g)
                    else:raise ValueError('请选择有效 GLB')
                elif re.fullmatch('[a-f0-9]{32}',key or ''):shutil.copyfile(LIB/key/'source.glb',g)
                else:raise ValueError('无效资源')
                return self.output(dict(key=aid,stats=stats))
            if action=='export' and post and key in ('glb','skp'):
                if data[:4]!=b'glTF':raise ValueError('导出数据无效')
                out=p/'exports'/(stamp()+'.'+key)
                if key=='glb':atomic(out,data)
                else:
                    with tempfile.TemporaryDirectory() as folder:
                        src=Path(folder)/'export.glb';src.write_bytes(data)
                        convert(src,out)
                return self.disk(out)
            return self.output({},404)
        except (BrokenPipeError,ConnectionResetError):pass
        except Exception as e:self.output({'error':str(e)[:300] or '请求无效'},400)
    do_GET=do_POST=handleRequest
if __name__=='__main__':
    initial()
    try:server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    except OSError:
        import urllib.request
        check=json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(URL+'/ping',timeout=2))
        if check.get('studio')!=3:raise
        if check.get('scope')!=hashlib.sha256(str(HOME).casefold().encode()).hexdigest()[:16]:sys.exit('另一份工作台正在运行。请先关闭另一份，或设置 RF3_PORT 使用其他端口。')
        webbrowser.open(URL);sys.exit()
    print(URL,HOME,flush=True)
    if '--quiet' not in sys.argv: webbrowser.open(URL)
    server.serve_forever()


