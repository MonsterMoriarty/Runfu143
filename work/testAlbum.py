from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import urllib.parse,mimetypes,html
out=Path('../outputs').resolve()
files=[*sorted((out/'视图').glob('*.png')),*sorted((out/'材质对照').glob('*.png'))]
paths={'/'+f.relative_to(out).as_posix():f for f in out.rglob('*') if f.suffix in {'.png','.html','.svg'}}
htmltext='<meta charset="utf-8"><style>body{margin:2px;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;font:13px sans-serif}img{width:100%;height:148px;display:block;object-fit:contain;background:#ecece8}div{text-align:center}</style>'+''.join('<div><img src="/'+f.relative_to(out).as_posix()+'">'+f.stem+'</div>' for f in files)+'<a href="/材质对照.html">材质对照</a><a href="/校核报告.html">校核报告</a>'
class Check(BaseHTTPRequestHandler):
 def do_GET(self):
  url=urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
  if url=='/':bs=htmltext.encode('utf8');typ='text/html'
  elif url in paths:bs=paths[url].read_bytes();typ=mimetypes.guess_type(url)[0] or 'application/octet-stream'
  else:return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',typ+';charset=utf-8');self.send_header('Content-Length',str(len(bs)));self.end_headers();self.wfile.write(bs)
ThreadingHTTPServer(('127.0.0.1',48768),Check).serve_forever()
