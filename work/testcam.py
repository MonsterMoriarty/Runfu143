from pathlib import Path
exec(Path("render.py").read_text("utf8").split("if 'cut' in opt:")[0])
preview=True
sc,cam=start()
for key,eye,tgt,lens in [('livingA',(7.995,10.165,1.67),(5.53,6.85,1.04),19),('livingB',(3.66,10.24,1.65),(6.28,6.86,.98),18),('livingC',(7.85,10.09,1.75),(5.3,7.88,.87),18)]:
 view(key,eye,tgt,lens=lens,wh=(1344,864))
