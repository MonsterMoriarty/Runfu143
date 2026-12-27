from updateHeight import edit
edit('bundle.py',[("+txt('mesh.js')+"," +txt('mesh.js')+'\\n'+txt('materials.js')+'\\n'+txt('semantic.js')+'\\n'+txt('tour.js')+")])
edit('mesh.js',[
("new T.Mesh(g,palette[m])","new T.Mesh(g,surface(o,m,opts.style,g))"),
("'cab','counter','shelf','sofa'","'cab','counter','shelf','fridge','sofa'"),
(" B(0,-10,z0,w,d-20,q,'solid',2)\n if(k==='shelf'){", """ if(o.face==='open'&&q>100&&w>60&&d>48){
 const cols=o.bays||Math.max(1,Math.round(w/650)),rows=Math.max(1,Math.round(q/390))
 B(0,-d/2+8,z0,w,16,q,'solid')
 for(let i=0;i<=cols;i++) B((i/cols-.5)*(w-18),8,z0,18,d-16,q,'wood')
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
 B(((i+.5)/cols-.5)*(w-18),8,z0+j*q/rows,(w-18)/cols-18,d-16,18,'wood')
 }else{
 B(0,-10,z0,w,d-20,q,'solid',2)
 if(k==='shelf'&&(!o.face||o.face==='auto')){"""),
("let nx=Math.max(1,Math.round(w/480))","let nx=o.bays||Math.max(1,Math.round(w/480))"),
(" B(((i+.5)/nx-.5)*w,d/2-10", """ if(o.face==='louver'&&w/nx>70&&t>94){
 const ww=w/nx-4,xx=((i+.5)/nx-.5)*w,zz=z0+z+2,rows=Math.floor((t-48)/33)
 for(let s of [-1,1]){
 B(xx+s*(ww/2-11),d/2-10,zz,22,20,t-4,'wood',1)
 B(xx,d/2-10,zz+(s===1?t-26:0),ww-44,20,22,'wood',1)}
 B(xx,d/2-18,zz+22,ww-44,4,t-48,'shade')
 for(let r=0;r<rows;r++)B(xx,d/2-8,zz+22+r*(t-48)/rows,ww-44,16,(t-48)/rows*.63,'wood',1)
 }else B(((i+.5)/nx-.5)*w,d/2-10"""),
("if(!counter&&j===0","if(o.face!=='louver'&&!counter&&j===0"),
(" }}\n body(h-top"," }}}\n body(h-top"),
(" }else if(k==='washer'){",""" }else if(k==='fridge'){
 B(0,-10,0,w,d-20,h,'solid',9)
 for(let s of [-1,1])B(s*w*.25,d/2-10,h*.32+3,w/2-3,20,h*.68-3,'lac',3)
 B(0,d/2-10,0,w,20,h*.32-3,'lac',3)
 B(w*.24,d/2-1,h*.68,w*.11,3,h*.12,'trim')
 }else if(k==='washer'){"""),
('let ms=Object.keys(palette)','let ms=settings.style&&settings.style!=="white"?Object.keys(palette):Object.keys(tones)'),
("metallicFactor:0,roughnessFactor:.82","metallicFactor:v.metalness,roughnessFactor:v.roughness"),
("original_name:base.get(o.id)","front:o.face||'auto',finish:o.finish||'auto',bays:o.bays||0,original_name:base.get(o.id)")
])
