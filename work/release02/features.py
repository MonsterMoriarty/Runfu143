# Long-lens studies. Use exactly the same objects and lighting as the paired interiors.
from pathlib import Path
srcp=Path(__file__).with_name('proof.py')
code=srcp.read_text('utf8')
code=code.replace('cams={}',"""details={
'A':((4.275,10.327,.997),(6.153,7.934),30,1.48,-.102),
'B':((5.877,9.30,1.243),(3.247,8.661),43,.753,-.014),
'C':((6.348,11.172,1.254),(3.427,10.858),44,.834,.014),
'D':((9.947,8.983,1.074),(8.564,8.285),26,1.435,-.035),
'E':((7.601,6.352,1.122),(6.088,3.972),31,1.531,-.022),
'F':((5.557,8.079,1.157),(3.912,10.104),32,1.202,-.065),
'G':((4.814,9.823,1.152),(6.181,8.132),33,1.332,-.141),
'H':((5.006,9.65,1.143),(7.989,8.923),42,.828,.017),
'I':((9.923,8.966,1.42),(10.021,6.721),31,.764,-.068),
'J':((4.185,10.295,1.366),(5.92,8.24),28,1.441,-.195)}
views.update(details)
cams={}""")
code=code.replace('keys=chosen if',"""for k in details:
 cam=cams[k]
 loc,target=details[k][:2]
 cam.data.dof.use_dof=True
 cam.data.dof.focus_distance=((loc[0]-target[0])**2+(loc[1]-target[1])**2)**.5
 cam.data.dof.aperture_fstop=3.8
sc.cycles.samples=46 if final else 7
keys=chosen if""")
code=code.replace('if final:out=dest/tag',"""if final:
  out=dest/'局部'/tag
  out.mkdir(exist_ok=True,parents=True)""")
code=code.replace('1800 if styled','2020 if styled').replace("file(name) if final","name+'-'+{'A':'围坐','B':'炉边','C':'酒具','D':'阅读','E':'餐桌','F':'地台','G':'面料','H':'航钟','I':'转角','J':'客厅'}[name]+'.png' if final")
exec(compile(code,str(srcp),'exec'))

