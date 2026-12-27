def fixture(n,x,y,z,w,d,color,day,night,direction=(0,0,-1),cone=0):
 kind='SPOT' if cone else 'AREA'
 o=light(n,(x/1e3,y/1e3,z/1e3),0,w/1e3,direction,d/1e3,kind)
 l=o.data;l.color=color
 if cone:
  l.spot_size=math.radians(cone);l.spot_blend=.77
  l.shadow_soft_size=w/1e3
 l['日景']=day;l['夜景']=night
 return o
hue=(1,.73,.512);natural=(1,.886,.747);cool=(.72,.85,1.)
def sf(n,x,y,z,w,d,d1,d2,direction=(0,0,-1),color=hue):return fixture(n,x,y,z,w,d,color,d1,d2,direction)
for key,pts in scheme.items():
 for i,(x,y) in enumerate(pts):
  vec=(0,0,-1);day,night=5,52;angle=63
  if key=='餐桌':day,night,angle=6,52,42
  if key=='中岛':day,night,angle=3,26,52
  if key=='客厅':
   vec=[(-.48,0,-1),(-.02,.031,-1),(.14,-.44,-1),(.24,-.17,-1)][i]
   day=[12,3,3,4][i];night=[33,70,67,43][i];angle=[63,54,62,54][i]
  if key=='地台':vec=(-.4,.25,-1);night=21
  if key=='阳台':day,night=1,31
  if key=='办公间':day,night=2,36
  if key=='书房':day,night=8,19
  if key=='玄关':day,night=16,30;vec=(0,.23,-1)
  if key=='厨房':day,night=1,27
  fixture(key+' 暗藏射灯',x,y,2672,23,0,(1,.76,.568),day,night,vec,angle)
for x,y,z,w,d,a,t in [(5700,8240,2645,3050,2450,49,13),(6300,5080,2650,2250,2300,64,11),(6380,2210,2600,2220,1700,36,8),(2600,5500,2570,1050,990,34,9),(4200,6120,2600,1350,1400,32,9),(9360,7630,2520,1660,1570,37,6),(9690,10350,2540,1910,1420,31,6),(7680,10820,2550,1100,685,9,3),(4910,10720,2520,2750,880,8,7)]:
 sf('反射补光',x,y,z,w,d,a,t,color=(1,.93,.831))
for x,y,w in [(5060,11820,3560),(7580,11820,1170),(9440,11820,2050),(5310,840,1420),(7560,840,750)]:
 sf('天光',x,y,1370,w,2050,w*.092,w*.00094,(0,-1 if y>2000 else 1,-.16),cool)
for j in range(6):
 z=78+(j+1)*step-27
 for x,y,w,d in [(9692,6680,620,22),(10398,7460,22,795),(10753,9530,727,22),(3420,10080,20,306),(508,9422,20,1040),(10228,6842,141,137)]:
  if x==508 and j==5:continue
  sf('书柜层板暗槽',x,y,78+(j+1)*(1880-78-15)/5-27 if x==508 else z,w,d,1.2 if w+d>500 else .69,3.4 if w+d>500 else 1.45)
for z in [1173,1562,1916,2261]:
 sf('酒柜内侧暗槽',3550,10862,z,19,1020,1.8,4.5)
for k in ['585','592','548','588']:
 o=I[k]
 for s in [-1,1]:
  x=o['x']+s*(o['w']/2-38) if o['side']!='E' else o['x']+260
  y=o['y']+s*(o['d']/2-38) if o['side']=='E' else o['y']+(-260 if o['side']=='N' else 260)
  sf('衣柜内藏灯 '+k,x,y,1270,16,1920,.5,3,(-1,0,0) if o['side']=='E' else (0,1 if o['side']=='N' else -1,0))
sf('吊柜下洗',4445,3760,1835,33,2070,7,14)
sf('烟机下照',8150,3316,1590,105,760,6,10)
sf('龟缸内照',2450,6392,1617,538,265,4.2,4.5,color=(.9,1,.87))
sf('暗槽漫射',4960,11280,2620,3220,58,.1,11,(0,-.18,-1))
sf('藏光',2520,6100,2521,980,44,8,8,(0,.33,-1))
sf('卧室漫光',12870,7210,2630,2500,1790,54,30)
sf('办公桌反射',10900,10520,1240,28,1650,1.2,9,(1,0,.65),(.335,.55,1))
sf('电竞桌藏灯',10840,10521,689,34,1589,.33,3.8,(0,0,-1),(.2,.42,1))
sf('壁炉余光',3550,8634,257,88,700,.39,3.5,(1,0,.15),(1,.29,.051))
sf('阅读灯漫反射',9195,7836,811,211,211,1.5,6)
sf('桌面工作区',10826,10521,1760,50,1570,2.1,7,(-.14,0,-1),(.52,.722,1))
sf('书房掠光',8695,8374,2430,173,841,1.4,4,(-.45,0,-1))
sf('餐桌光域',6385,4775,2610,345,1300,3.4,11)
sf('厨房灯槽',6690,1740,2600,2750,121,4.1,15,(0,-.35,-1))
sf('酒柜光域',3790,10850,2210,163,827,3,9,(-.22,0,-1))
sf('电竞氛围',11046,10510,1781,30,1202,1.8,4,(1,0,-.28),(.17,.42,1))
sf('生态缸藏光',2460,6360,1268,525,133,2,2.7,(0,0,-1))
sf('壁炉掠光',3500,8674,2425,123,349,1.1,3.7,(-.36,0,-1))
sf('斗柜漫射',7860,8898,2445,170,530,.6,4,(.41,0,-1))
sf('楼板反光',7480,10840,2315,820,612,6,9)
sf('桌面束光',5420,8930,2330,641,396,1,13)
sf('座席回光',6700,7960,2270,970,1295,1,9)
sf('电竞灯池',10270,10520,2410,510,1500,2,6,(.4,0,-1),(.48,.6,1))
sf('龟缸前下洗',2471,6138,1580,578,44,2.25,3,(0,1,-.76),(.83,1,.91))
sun=light('日光',(5,13,5),3.7,.104,(.215,-1,-.538),kind='SUN');sun.data.color=(1,.844,.629)
world=sc.world.node_tree;sky=world.nodes.new('ShaderNodeTexEnvironment')
tex=world.nodes.new('ShaderNodeTexCoord');mapping=world.nodes.new('ShaderNodeMapping')
vec=world.nodes.new('ShaderNodeVectorMath');vec.operation='ABSOLUTE'
neg=world.nodes.new('ShaderNodeVectorMath');neg.operation='MULTIPLY'
pos=world.nodes.new('ShaderNodeVectorMath');pos.operation='MULTIPLY'
tot=world.nodes.new('ShaderNodeVectorMath');tot.operation='ADD'
neg.inputs[1].default_value=(0,-1,0);pos.inputs[1].default_value=(.258,0,.252)
L=world.links.new;L(tex.outputs['Generated'],vec.inputs[0]);L(vec.outputs[0],neg.inputs[0]);L(tex.outputs['Generated'],pos.inputs[0]);L(neg.outputs[0],tot.inputs[0]);L(pos.outputs[0],tot.inputs[1]);L(tot.outputs[0],mapping.inputs[0])
mapping.inputs['Location'].default_value[2]=.088
world.links.new(mapping.outputs['Vector'],sky.inputs[0]);world.links.new(sky.outputs['Color'],bg.inputs[0])
# Background light and the visible external panorama are independently exposed.
pworld=world.nodes.new('ShaderNodeLightPath');envmix=world.nodes.new('ShaderNodeMixShader')
indirect=world.nodes.new('ShaderNodeBackground')
L(pworld.outputs['Is Camera Ray'],envmix.inputs[0]);L(indirect.outputs[0],envmix.inputs[1]);L(bg.outputs[0],envmix.inputs[2])
L(envmix.outputs[0],world.nodes.get('World Output').inputs[0])
indirect.inputs[0].default_value=(.77,.858,1,1)
maps={key:b.data.images.load(str(folder/file)) for key,file in [('日景','modern_buildings_2.exr'),('夜景','modern_buildings_night.exr')]}
for im in maps.values():print(im.name,im.size[:],flush=True)
def time_of_day(tag):
 day=tag=='日景'
 for li in sc.objects:
  if li.type=='LIGHT' and tag in li.data:li.data.energy=li.data[tag]
 sky.image=maps[tag]
 mapping.inputs['Rotation'].default_value[2]=.989 if day else 3.435
 bg.inputs[1].default_value=1.94 if day else .095
 indirect.inputs[1].default_value=.75 if day else .046
 sc.view_settings.exposure=-.60 if day else .16
 sun.data.energy=11.3 if day else 0
 if 'switches' in globals():
  for target,x,y in switches:target.default_value=x if day else y
