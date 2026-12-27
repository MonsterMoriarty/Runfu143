def rgb(h):
 return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1,)
def surf(name,col,rough=.49,metal=0,other=None,scale=(1,1,1),bump=0,style='',shine=0):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=rgb(col)
 nt=m.node_tree
 def N(kind):return nt.nodes.new('ShaderNode'+kind)
 L=nt.links.new
 bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=rgb(col);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
 if shine:
  bs.inputs['Emission Color'].default_value=rgb(col);bs.inputs['Emission Strength'].default_value=shine
 if style=='textile':
  bs.inputs['Sheen Weight'].default_value=.095
 if style=='wood' or style=='stone':
  bs.inputs['Coat Weight'].default_value=.16;bs.inputs['Coat Roughness'].default_value=.26
 if not other:return m
 coord=N('NewGeometry').outputs['Position']
 def scaled(vec,s):
  v=N('VectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=s;L(vec,v.inputs[0]);return v.outputs[0]
 def noise(vec,k,detail=4,r=.56,dist=.1):
  n=N('TexNoise');L(vec,n.inputs[0])
  for key,val in zip(['Scale','Detail','Roughness','Distortion'],[k,detail,r,dist]):n.inputs[key].default_value=val
  return n.outputs[0]
 def ramp(val,stops):
  n=N('ValToRGB');L(val,n.inputs[0]);rs=n.color_ramp.elements
  for j,(t,c) in enumerate(stops):
   el=rs[j] if j<2 else rs.new(t);el.position=t;el.color=rgb(c)
  return n.outputs[0]
 def mix(a,c,f,kind='MIX'):
  n=N('MixRGB');n.blend_type=kind;L(a,n.inputs[1]);L(c,n.inputs[2]);n.inputs[0].default_value=f;return n.outputs[0]
 vec=scaled(coord,scale)
 val=noise(vec,1,5,.58,.26)
 if style in ['wood','floor']:
  # quarter-sawn walnut. Two grain widths and a finer pore layer
  fine=noise(vec,9,3,.51,.37)
  val=mix(val,fine,.47)
  color=ramp(val,[(.32,col),(.475,col),(.58,other),(.75,other)])
  pores=noise(vec,27,2,.58,.22)
  color=mix(color,ramp(pores,[(.33,'967050'),(.62,'ffffff')]),.27,'MULTIPLY')
  if style=='floor':
   tile=N('TexBrick');L(coord,tile.inputs[0]);tile.offset=.38;tile.offset_frequency=2
   for key,v in {'Color1':rgb('e7dcd1'),'Color2':rgb('b6987c'),'Mortar':rgb('49342b'),'Scale':1,'Mortar Size':.0011,'Mortar Smooth':.4,'Bias':.05,'Brick Width':1.46,'Row Height':.177}.items():tile.inputs[key].default_value=v
   color=mix(color,tile.outputs[0],.89,'MULTIPLY');pores=mix(pores,tile.outputs[1],.66,'SUBTRACT')
 elif style=='stone':
  color=ramp(val,[(.20,col),(.44,col),(.481,other),(.485,'a69683'),(.5,col),(.56,other),(.68,col)])
  grit=noise(coord,62,5,.63,.1)
  color=mix(color,ramp(grit,[(.25,'998273'),(.64,'fffbf7')]),.28,'MULTIPLY')
  pores=grit
 elif style=='jasper':
  color=ramp(val,[(.3,col),(.472,col),(.49,other),(.51,other),(.54,col),(.65,other)])
  pores=noise(coord,290,3)
 else:
  color=ramp(val,[(.31,col),(.70,other)])
  pores=noise(coord,480 if style=='textile' else 175,3,.64,.2)
  if style=='textile':
   color=mix(color,ramp(pores,[(.23,'694b38'),(.51,'ece4db'),(.68,'ffffff')]),.32,'MULTIPLY')
 L(color,bs.inputs['Base Color'])
 if bump:
  bt=N('Bump');bt.inputs['Distance'].default_value=bump;bt.inputs['Strength'].default_value=.46
  L(pores,bt.inputs['Height']);L(bt.outputs[0],bs.inputs['Normal'])
 return m
walnut=surf('北美黑胡桃 · 直纹','492b1d',.36,0,'704732',(17,17,.9),.00032,'wood')
nut=surf('烟熏胡桃','40251a',.4,0,'603d2b',(16,16,.86),.00026,'wood')
hwood=surf('横纹胡桃','432217',.33,0,'865535',(1.6,1.6,23),.0003,'wood')
oak=surf('茶色橡木','603b26',.4,0,'906648',(15,15,.83),.00027,'wood')
plank=surf('鱼肚棕 · 长拼地板','78523b',.37,0,'936c50',(1.1,22,4),.00056,'floor')
marble=surf('浅香槟石','ceb79d',.31,0,'f6e6cc',(.56,1.24,2.8),.00021,'stone')
onyx=surf('深绿岩','1c2320',.25,0,'625f4f',(1.75,2.1,3.1),.00016,'stone')
darkstone=surf('烟棕石','382b26',.28,0,'80634d',(2.43,1.42,3.12),.0002,'stone')
limestone=surf('米色洞石','bba489',.49,0,'e5d5b9',(3,3,56),.00045)
plaster=surf('手工石灰','c6b5a0',.79,0,'dfd2bd',(1.86,1.86,1.86),.00035)
cream=surf('顶面灰泥','d7c7b3',.84,0,'f5eee1',(3,3,3),.00025)
burnt=surf('古铜漆','7b432b',.5,.15,'a15939',(5,5,3),.00025)
black=surf('墨黑','161517',.38,.18)
bronze=surf('古铜','594132',.33,.78,'291e17',(8,8,27),.00006)
brass=surf('拉丝黄铜','c39758',.28,.84,'977249',(6,6,110),.00003)
nickel=surf('镍银','afaaa3',.28,.87)
silver=surf('仿古银 · 树桩','eeeeec',.154,.85,'bcbdc2',(32,32,55),.00005)
steel=surf('烟黑不锈钢','564f49',.32,.84)
ebony=surf('黑檀','211b16',.31,0,'453126',(13,13,.9),.00028,'wood')
def textile(name,col,c2,k=45):return surf(name,col,.66,0,c2,(k,k,k),.00052,'textile')
camel=textile('Coupé · 驼色绒布','906239','a97949',92)
almond=textile('沙米','a5794f','c69862')
ivory=textile('象牙','c6b598','eee0c7')
mocha=textile('雪茄','845931','a77843')
woven=surf('苔棕提花','574332',.62,0,'b29a7c',(18,18,22),.0006,'jasper')
hide=surf('干邑皮','80311e',.405,0,'ae5333',(8,8,8),.00028)
cigar=surf('浓缩咖啡皮','3e2218',.43,0,'663e27',(7,7,7),.0003)
oxford=surf('靛青织物','1b3440',.74,0,'46616b',(7,7,7),.00065,'textile')
porcelain=surf('骨瓷','ede4ce',.23)
linen=surf('灯罩','ffcd84',.7,shine=2)
glow=surf('暖白灯带','ffcd82',.64,shine=6.8)
matte=surf('炭黑','211d1c',.66)
mirror=surf('镜面','f9f7f6',.015,1)
screen=surf('显示屏','10151b',.185,.45)
# Tint only render materials, all six imported object meshes remain intact.
for code,o in src.items():
 row=items[code];k=row['type']
 for sl in o.material_slots:
  lab=sl.material.name
  if k=='asset':
   for sub,new in [('焦糖驼',camel),('包布',camel),('缝线',mocha),('象牙白',ivory),('浅驼',almond),('深咖',mocha),('锡合金',silver),('拉丝铝',nickel),('树脂 米白',brass),('树脂 阴影',bronze),('眼鼻',black),('棕红大理石',darkstone),('暖白光',glow)]:
    if sub in lab:sl.material=new;break
   continue
  if lab=='glass':continue
  m={'trim':bronze,'wood':walnut,'steel':brass,'lac':nut,'shade':matte,'solid':nut,'screen':screen,'fabric':cigar,'pillow':almond,'rug':oxford,'mirror':mirror,'water':steel}.get(lab,plaster)
  if k=='wall':m=walnut if code in 'W32 W38 W39 W41 W42 W53 H-902 H-906 W40 W34 W43 W44 W45 H-904 W36 W35 N94e3ef10afdb W46 W27 91B W26 W33 W37 N4ef9c0c1c2ce'.split() else plaster
  if k=='floor':m=plank
  if k=='podium':m=plank
  if k in ['door','slide','window']:
   if lab=='wood':m=hwood if row.get('panel')=='louver' else walnut
   if lab=='trim' and row.get('panel')=='louver':m=nut
  if k in ['cab','shelf']:
   if lab=='trim':m=ebony
   if lab=='wood' and row.get('face')=='louver':m=hwood
   if lab=='solid':m=nut
   if code=='3C7':m=ebony
  if k=='counter' or k=='island':
   if lab=='lac':m=marble if k=='island' else onyx
   if lab=='wood' and k=='island':m=limestone
   if lab=='solid' and k=='island':m=limestone
  if k=='fridge':m=steel if lab!='trim' else screen
  if k=='desk':m=marble if lab=='lac' and row['y']>10300 and row['x']<6000 else walnut
  if k=='table':m=darkstone if lab=='lac' else walnut
  if k=='round':m=marble if lab=='lac' else bronze
  if k=='sink':m={'water':steel,'lac':nickel,'steel':brass,'trim':nickel}[lab]
  if k=='hob':m=black if lab=='shade' else steel
  if k=='chair':m=nut if lab=='trim' else hide if code in ['37E','37F'] else cigar
  if k=='sofa':
   m=bronze if lab=='steel' else woven if code=='N16f1b8215de5' else hide if code=='3A0' else cigar
  if k=='fire':m=black if lab!='steel' else brass
  if k in ['monitor','keys']:m=screen if lab=='screen' else steel if lab=='steel' else black
  sl.material=m
# Preserve the ray-dependent opacity of the skylight blocker.
tops=roofs[0].data.materials[0];tn=tops.node_tree
tn.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb('e0d2bc')
for name in ['slab','W41','W42','W37','W36','W40','W53','W26','W06','W04']:
 o=src[name];mod=o.modifiers.new('柔边','BEVEL');mod.width=.001;mod.segments=2;mod.harden_normals=True


