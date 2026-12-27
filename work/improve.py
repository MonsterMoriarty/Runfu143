from pathlib import Path
from updateHeight import edit
a='(6.32,10.05,1.56),(6.27,3.72,1.23)'
b='(7.995,10.165,1.67),(5.53,6.85,1.04)'
edit('render.py',[(a+',lens=20',b+',lens=19')])
edit('blend.py',[(a,b),('place(c,loc,tgt,0)',"place(c,loc,tgt,0);c.data.lens={'客厅望向餐厨':19,'主卧':19}.get(name,20)")])
edit('ui.js',[('[[6320,1560,10050],[6270,1230,3720],0]','[[7995,1670,10165],[5530,1040,6850],0]'),("location.hostname==='127.0.0.1'","location.hostname==='127.0.0.1'&&['48763','48767'].includes(location.port)&&location.pathname==='/'")])
Path('render05.py').write_text("from pathlib import Path\nexec(Path('render.py').read_text('utf8').split(\"if 'cut' in opt:\")[0])\nsc,cam=start()\n"+next(x.strip() for x in Path('render.py').read_text('utf8').splitlines() if "view('05-" in x),encoding='utf8')

