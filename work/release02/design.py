import random
random.seed(143)
R=random.Random(1413);pick=R.choice
sc.cycles.samples=32 if final else 6
sc.cycles.max_bounces=8;sc.cycles.diffuse_bounces=5;sc.cycles.glossy_bounces=3
sc.cycles.sample_clamp_indirect=5;sc.cycles.adaptive_threshold=.026 if final else .09
sc.cycles.use_light_tree=True
for o in list(sc.objects):
 if o.type=='LIGHT':b.data.objects.remove(o,do_unlink=True)
def rgb(s):
 return tuple(((int(s[j:j+2],16)/255+.055)/1.055)**2.4 for j in (0,2,4))+(1,)
def mat(n,c,r=.55,metal=0,c2='',scale=None,bump=0,cloth=False,emit=0):
 m=b.data.materials.new(n);m.use_nodes=True;g=m.node_tree;N=g.nodes.new;L=g.links.new
 p=g.nodes.get('Principled BSDF');m.diffuse_color=rgb(c)
 p.inputs['Base Color'].default_value=rgb(c);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=metal
 if emit:
  p.inputs['Emission Color'].default_value=rgb(c);p.inputs['Emission Strength'].default_value=emit
 if cloth:
  p.inputs['Sheen Weight'].default_value=.082;p.inputs['Sheen Roughness'].default_value=.68
 if scale:
  tex=N('ShaderNodeNewGeometry')
  v=N('ShaderNodeVectorMath');v.operation='MULTIPLY';v.inputs[1].default_value=scale;L(tex.outputs['Position'],v.inputs[0])
  noise=N('ShaderNodeTexNoise');L(v.outputs[0],noise.inputs['Vector'])
  for label,num in [('Scale',1.),('Detail',4.5),('Roughness',.56),('Distortion',.17 if cloth else .072)]:noise.inputs[label].default_value=num
  ramp=N('ShaderNodeValToRGB');L(noise.outputs[0],ramp.inputs[0])
  for e,d,col in zip(ramp.color_ramp.elements,[.27,.73],[c,c2]):
   e.color=rgb(col);e.position=d
  L(ramp.outputs[0],p.inputs[0])
 if bump:
  t=N('ShaderNodeTexNoise');L(N('ShaderNodeNewGeometry').outputs['Position'],t.inputs[0])
  t.inputs['Scale'].default_value=465 if cloth else 280;t.inputs['Detail'].default_value=2
  bm=N('ShaderNodeBump');bm.inputs['Distance'].default_value=bump;bm.inputs['Strength'].default_value=.47
  L(t.outputs[0],bm.inputs['Height']);L(bm.outputs[0],p.inputs['Normal'])
 return m
def fab(n,c,c2,k=95):return mat(n,c,.76,0,c2,(k,k,k),.00092,True)
def wood(n,c,c2,axis=2):
 scale=[19,18,20];scale[axis]=1.45
 return mat(n,c,.66,0,c2,scale,.0002)
wall=mat('暖白细砂','e9e2d3',.89,0,'f1ece2',(6,6,6),.00018)
elm=wood('榆木','a8896f','b99c80')
lightwood=wood('白榉','c4a684','d3ba9c')
honey=wood('浅柚木','977a65','a98a71')
shadeWood=wood('自然榛壳','835e47','997158')
horizontal=wood('榆木 横向','a78160','b99979',0)
wal=wood('茶木 横向','886650','a5856b',1)
decktone=wood('灰褐塑木','847669','938875',0)
softmetal=mat('拉丝镍','acaaa4',.39,.83)
silver=mat('锡银','cac6bc',.28,.91,'999991',(4,4,4),.00018)
gun=mat('枪灰','4a4642',.33,.75)
iron=mat('黑铁','211f1d',.39,.69);charcoal=mat('炭','272322',.82)
ink=mat('暗缝','342d29',.73)
sand=mat('米沙地板基底','b9a88f')
china=mat('暖瓷','e8dfcf',.235)
enamel=mat('浅灰珐琅板','c4c3b7',.31,.23)
steel=mat('缎面钢','b6b8b5',.34,.71)
leather=mat('马鞍','88482d',.54,0,'9a5a36',(14,14,14),.00032)
umber=mat('深鞍部','563524',.55,0,'77452b',(8,8,8),.00035)
fawn=fab('Coupé · 麦芽驼','80502c','bc8854',247)
sandP=fab('Coupé · 奶油','c3aa88','e2d3b6',162)
ginger=fab('Coupé · 焦糖','69452c','a26d3f',240)
bone=fab('羊毛圈绒','bdae92','eae2cd')
warm=fab('粗帆布','baad99','f7efd9')
teal=fab('墨绿棉麻','243e39','44635c')
rug=fab('墨灰圈绒','242625','4c4945',240)
umberRug=fab('格纹收边','4e453a','766559')
chest=mat('陶土','814234',.52);olive=mat('松针','293e30',.32)
glass2=b.data.materials.new('低反射透玻');glass2.use_nodes=True
g=glass2.node_tree;L=g.links.new;N=g.nodes.new
q=N('ShaderNodeMixShader');a=N('ShaderNodeBsdfTransparent');a.inputs[0].default_value=(.993,.995,.993,1)
bs=g.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=1;bs.inputs['Roughness'].default_value=.11
lf=N('ShaderNodeLayerWeight');lf.inputs[0].default_value=.36
f=N('ShaderNodeMath');f.operation='MULTIPLY';f.inputs[1].default_value=.31;L(lf.outputs[0],f.inputs[0]);L(f.outputs[0],q.inputs[0]);L(a.outputs[0],q.inputs[1]);L(bs.outputs[0],q.inputs[2]);L(q.outputs[0],g.nodes.get('Material Output').inputs[0])
blinds=mat('蜂巢帘','e7decf',.81,0,'d8c9b7',(47,51,43),.00013)
bottle=mat('墨绿酒瓶','22362b',.17,.18);wineglass=mat('酒红','53232a',.21,.26)
leaf=mat('龟背竹叶','264424',.45,0,'527138',(15,15,15),.00017)
claypot=mat('陶土盆','997555',.72)
fur=mat('狮首','886344',.68,0,'c6945e',(28,29,14),.00076)
mane=mat('鬃毛','503023',.81,0,'966744',(76,76,19),.0012,True)
panel=mat('电竞洞洞板','464953',.52,.38)
blue=mat('钴蓝','254a6c',.33,.3)
red=mat('牛血红','712923',.52)
paperM=mat('纸张','e4d3ae')
screenMat=mat('显示器','0c151d',.22,.1)
def base_mat(k,n):
 o=I[k];typ=o['type']
 if n.startswith('glass') or '玻璃' in n or '水体' in n:return glass2
 if k=='slab':return sand
 if k=='383':return decktone
 if typ=='wall':return wall
 if k=='Ieaad1df0fbef':
  return silver if '底座' in n else iron if '脚垫' in n else sandP if '象牙' in n else ginger if '抱枕' in n or '纽扣' in n else umber if '缝线' in n else fawn
 if k=='I991971958313':return iron if '眼鼻' in n else mane if '阴影' in n else fur
 if k=='Icfc2ebf0ebc9':return silver
 if k=='If15c7aa5597e':return leaf if '绿' in n else ink if '土' in n else claypot
 if k=='Ia4c6e5aa1ae2':return leaf if '草' in n else ink if '黑' in n else paperM if '砂' in n else olive if '龟' in n else claypot
 if k=='I24469a4b5589':return honey if '柜体' in n else softmetal if '电器' in n else china
 if typ in ['window','door','slide','screen']:
  if n=='steel':return softmetal
  if n=='trim':return gun if typ=='window' or k in ['8FA','8F9'] else shadeWood
  return elm if k!='8F4' else honey
 if typ=='fire':return iron if n!='screen' else charcoal
 if typ=='sofa':
  return gun if n=='steel' else (umber if n=='solid' else leather) if k=='3A0' else (bone if k=='N16f1b8215de5' else teal)
 if typ in ['chair','bench']:return (leather if n=='fabric' else honey) if k not in ['37E','37F'] else (gun if n!='fabric' else teal)
 if typ in ['monitor','keys','dispenser','washer']:return screenMat if n=='screen' else gun if n in ['trim','steel'] else charcoal
 if typ in ['sink','shower','wc','hob','fridge']:return iron if typ=='hob' else steel if n in ['steel','trim'] or typ=='sink' else enamel
 if typ in ['counter','island','vanity']:return steel if n=='lac' else honey if n=='wood' else shadeWood
 if typ in ['cab','corner','shelf']:
  if n=='trim' or n=='shade':return ink
  if n=='solid':return wal
  if k in ['3C7','N5453232938b0','N0d29d64c9919']:return honey
  if k in ['4F5','59A','4DE','4DC','504','484']:return elm
  return lightwood if k in ['557','Nfa98f60f8bcd'] else elm
 if typ=='desk':return horizontal if k!='3C4' else wal
 if typ=='round':return honey if n=='lac' else shadeWood
 if typ=='table':return wal if n=='lac' else honey
 if typ=='rug':return rug
 return elm if n=='wood' else softmetal if n=='steel' else bone if n=='fabric' else wall
for k,o in M.items():
 for j,n in enumerate(slots[k]):o.data.materials[j]=base_mat(k,n)
 if k in ['H-8FA','H-8F9']:
  for j in [-1,-2]:o.data.materials[j]=decktone
for o in list(sc.objects):
 if o.type not in ['CURVE','MESH'] or o.get('id') in M or o==ceiling:continue
 n=o.name
 t=softmetal
 if n.startswith('490'):
  t=pick([bottle,wineglass,olive]) if '瓶' in n and '托' not in n else glass2 if '杯' in n else wal if '背板' in n else elm
 elif n.startswith('4DC'):t=wal if '开放' in n else elm
 elif n.startswith('383'):t=ink if '缝底' in n else decktone
 elif n.startswith('3C4'):t=panel if '电竞墙' in n else iron
 elif '534 ' in n:t=china if '擦写板' in n else softmetal
 elif '三联门' in n:t=elm
 elif '小茶几' in n:t=red
 elif '露营椅' in n:t=warm if any(u in n for u in ['坐面','靠背','收边']) else gun
 elif '灯芯' in n:t=china
 elif '灯口' in n:t=ink
 elif '耳' in n or '洞洞' in n:t=iron
 elif '珐琅板' in n:t=enamel
 elif '厨房' in n:t=gun if '条' in n or '网' in n else steel
 elif '调味' in n:t=pick([olive,chest,china])
 elif '悬吊' in n:t=wal
 o.data.materials[0]=t
for f in ['finish','objects','art','lamps']:
 if Path(f+'.py').exists():load(f)
