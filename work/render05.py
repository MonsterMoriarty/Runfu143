from pathlib import Path
exec(Path('render.py').read_text('utf8').split("if 'cut' in opt:")[0])
sc,cam=start()
view('05-客厅望向餐厨',(7.995,10.165,1.67),(5.53,6.85,1.04),lens=19,wh=(2048,1320))