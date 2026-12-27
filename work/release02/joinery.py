# Marine chronometer and a bowed six-drawer cabinet, opposite the fire
def clock(x,y,z,r):
 oval('航钟外壳',x,y,z,31,r,r,aged)
 oval('航钟盘面',x-19,y,z,19,r*.92,r*.92,parch)
 for j in range(60):
  a=pi*j/30;st=r*(.64 if j%5==0 else .78)
  bar('刻度',(x-40,y+sin(a)*st,z+cos(a)*st),(x-40,y+sin(a)*r*.83,z+cos(a)*r*.83),4 if j%5==0 else 1.7,ink)
 for a,d in [(-1.02,.51),(1.04,.78)]:
  bar('航钟针',(x-43,y,z),(x-43,y+sin(a)*d*r,z+cos(a)*d*r),6,iron)
 oval('轴',x-48,y,z,11,17,17,aged)
 for rr in [r*.94,r]:
  curve('镶边',[(x-17,y+rr*cos(i*pi/64),z+rr*sin(i*pi/64)) for i in range(128)],7,bronze,True)
clock(8140,8898,1685,342)
frameX('航钟壁板',8174,8898,1640,1239,1470,123,6,pale)
replace('N0d29d64c9919')
slab('斗柜脚',8033,8880,0,226,1077,96,84,ink,5)
slab('斗柜体',8047,8880,87,266,1198,685,74,honey,3)
slab('斗柜顶板',8030,8880,772,300,1200,28,86,wal,4)
for j in range(3):
 for y in [8593,9167]:
  z=96+j*224
  slab('六屉弧面',7920,y,z,80,570,219,38,honey,4)
  for yy in [y-71,y+71]:
   box('内嵌座',7888,yy,z+128,15,36,30,bronze,3)
  box('嵌入执手',7882,y,z+127,4,168,21,bronze,2)
# Green-lacquered lobby casework, weighted plinth and chamfered cove
for o in list(sc.objects):
 if o.name.startswith(('斗柜扣手','吊杆','抽屉拉手')):o.hide_render=True
replace('3C7')
slab('玄关底座',2460,6436,0,1228,307,105,88,ink,3)
slab('玄关铜脚环',2460,6436,75,1238,311,15,91,aged,2)
slab('玄关柜',2459.9,6435,96,1399.8,368,705,98,verdigris,5)
slab('玄关顶',2459.9,6419,801,1399.8,400,29,99,wal,4)
for x in [2050,2460,2870]:
 for z,h in [(106,433),(546,247)]:
  slab('挂绿柜门',x,6249,z,403,60,h,27,verdigris,4)
  frameY('门芯',x,6221,z+h*.5,346,h-53,30,3,bronze)
  oval('圆扣',x,6220,z+h-.29*h,25,1.2,25,aged)
box('泥灰壁',2460,6613,831,1375,10,1832,parch)
frameY('玄关拱角',2471,6598,1656,1126,1575,237,12,pale)
frameY('铜包边',2471,6594,1656,1084,1533,220,2,aged)
for s in [-1,1]:
 x=2471+s*350
 box('水景框柱',x,6406,828,43,406,838,wal,5)
 box('铜包边',x,6201,830,9,8,830,bronze,2)
for x in [2173,2770]:
 box('缸内灯',x,6407,1623,8,377,8,led)
for j in range(3):
 spun('龟缸顶簿',2321,6432,1660+j*23,245,162,22,library[9-j],.02*j,2)
vase(2650,6423,1660,china,.93);sprig(2650,6423,1848,.84)
# Panel leaves independent of casings. Do not extend into the head.
for x,y,h,sign in [(8306,7201.33,2073,1),(8264,7201.33,2073,-1),(10371.33,8510,2073,-1)]:
 for z,H in [(462,714),(h-580,963)]:
  frameX('暗色嵌条',x+sign*3,y,z,573,H,77,5,shadeWood)
  frameX('门芯',x+sign*2,y,z,545,H-28,67,2,bronze)
for h in [410,990,1810]:
 box('入户门铜横线',2390,4823,h,1190,4,6,bronze)
frameY('门芯',2300,4826,1038,888,1830,96,6,shadeWood)
box('入户门锁片',2819,4830,746,83,14,536,bronze,6)
bar('入户竖执手',(2819,4848,836),(2819,4848,1192),9,iron)
for z in [836,1192]:bar('入户支座',(2819,4832,z),(2819,4848,z),9,iron)
for x in [1900,1940,1980,2020,2060]:
 box('压条',x,4827,155,7,12,1760,wal,2)
# Wine shelf face and brass stands, sculpted bar base
for y in [10324,11048,11406]:
 box('酒柜金属立边',3634,y,856,11,9,1439,bronze,2)
for w,y in [(702,10685),(333,11227)]:
 for z in [861,1209,1599,1954]:
  frameX('酒架圆角栏边',3624,y,z+144,w-14,282,47,5,bronze)
  if w>400:
   bar('防倾栏',(3618,y-344,z+54),(3618,y+344,z+54),6,bronze)
   for u in [-320,320]:bar('防倾托',(3618,y+u,z),(3618,y+u,z+54),5,bronze)
for y in [10407,10524,10640,10758,10876]:
 cyl('水晶杯口',3512,y,2158,37,2,metalP)
replace('491')
slab('吧台面',4645,10527.5,790,1200,440,45,96,horizontal,6)
slab('吧台下线',4645,10527.5,779,1170,410,11,82,bronze,3)
for x in [4166,5106]:
 slab('吧台脚',x,10527.5,100,144,344,49,68,iron,3)
 slab('吧台腿',x,10527.5,149,172,383,630,85,honey,7)
 for j in range(9):
  t=(j-4)*.335
  box('吧台腿细棱',x+86*sin(t),10527.5+109+83*cos(t),182,10,10,565,elm,4)
bar('吧台铜蹬',(4166,10664,347),(5106,10664,347),16,bronze)
# Brushed-metal flue with rounded enclosure and layered kitchen reveals
replace('Nfa98f60f8bcd')
slab('吊柜',4325,3043,1855,350,3750,835,104,lightwood,8)
for j in range(6):
 y=1524+j*607
 box('吊柜门芯',4493,y,1913,14,601,729,pale,5)
 frameX('吊柜线边',4499,y,2276,535,669,53,2.5,honey)
 box('吊柜扣手',4498,y,1950,4,177,13,bronze,2)
for z in [1867,2660]:box('柜沿',4499,3043,z,2,3527,8,wal)
for y in [2642,3973]:
 box('厨房分隔条',8576,y,910,3,7,1747,steel)
for z in [1832,2531]:
 box('罩沿',8284,cook,z,12,413,13,gun,2)
# Round-cornered ceiling profile around dining and salon, no central fixture
for x,y,w,d in [(5660,8545,4590,3130),(6267,3541,3440,4400)]:
 for ofs,r,col in [(0,12,pale),(51,4,parch)]:
  curve('顶面弧角细线',[(a,v,2697) for a,v in roundrect(x,y,w-ofs*2,d-ofs*2,238-ofs)],r,col,True)
for j in range(3):
 curve('边毯跑线',[(a,v,11.4) for a,v in roundrect(5480,8724,3190-j*27,2529-j*27,90-j*10)],2 if j else 3.3,parch,True)
for j in range(36):
 for s in [-1,1]:
  x=5480+(j-17.5)*80
  y=8724+s*1144
  curve('低对比菱形织带',[(x+31*cos(a*pi/2),y+26*sin(a*pi/2),11.35) for a in range(4)],1.75,umberRug,True)
# Twin workstation seats swivel on five-spoke bases. Preserve the centres and toe-in.
for k in ['37F','37E']:
 q=I[k]
 G=[cyl('工作椅气柱',0,0,63,25,354,gun),cyl('调节套',0,0,71,32,192,panel),oval('工作椅',0,8,402,227,223,46,panel),oval('工作椅垫',0,20,435,227,217,51,teal),
    curved('椅背钢框',226,185,-42,pi+.07,2*pi-.07,497,270,18,gun,7,7,59),
    curved('网布椅背',221,180,-41,pi+.09,2*pi-.09,512,248,34,teal,4,10,60),
    oval('腰托',0,-159,615,165,42,49,teal)]
 for i in range(5):
  X=212*cos(.4+2*pi*i/5);Y=212*sin(.4+2*pi*i/5)
  G.extend([bar('辐条',(0,0,112),(X,Y,61),13,gun),oval('脚轮',X,Y,31,23,27,31,iron)])
 for j in [-1,1]:
  G.append(bar('椅背支架',(j*160,-67,391),(j*204,-120,653),11,panel))
  G.append(bar('扶手托',(j*208,20,395),(j*221,25,573),12,gun))
  G.append(box('软扶手',j*220,17,564,45,193,24,charcoal,10))
 G.append(bar('镍饰背筋',(0,-175,398),(0,-235,661),14,softmetal))
 G.append(box('椅背扣板',0,-236,611,88,19,68,gun,7))
 localobj(k,G,485.918,481.4,q['h'],-90+q['turn'])
for y in [10250,10887]:
 box('电竞设备层板灯',11063,y,1805,9,493,6,led,2)
for s in [-1,1]:
 y=11130+s*64
 oval('手柄握把',11106,y,1480,37,33,57,china,0,.17)
 oval('摇杆',11077,y,1502,17,16,15,gun)
box('手柄',11108,11130,1480,50,145,57,china,20)
for j in range(4):oval('按键',11074,11130+14*cos(pi*j/2),1508+14*sin(pi*j/2),6,6,6,pick([iron,blue,red]))
# Read back the visible assembly bounds as a second check, after all design replacements.
b.context.view_layer.update()
def styled_dims(k,pref,offset=.04):
 grp=[o for o in sc.objects if o.type=='MESH' and (o.name.startswith(pref) if pref else o.get('原件')==k) and not o.hide_render]
 arr=limits(grp)
 print('STYLE',k,arr.round(2).ravel().tolist(),flush=True)
 assert np.allclose(arr,before[k],atol=offset,rtol=0),(k,before[k],arr)
styled_dims('3C7',('玄关底座','玄关顶','玄关柜','挂绿柜门'))
styled_dims('491',('吧台脚','吧台面','吧台腿'))
styled_dims('N0d29d64c9919',('斗柜脚','斗柜体','斗柜顶板'))
styled_dims('Nfa98f60f8bcd',('吊柜',))
styled_dims('415',('415 餐桌','415 柱脚'))
styled_dims('3A0',None,.5)
styled_dims('Nc18d41bad67d',('炉膛','壁炉立柱','壁炉檐','炉底'))
for k in ['8F9','8FA','8F4','902','904','906','905','3C4','3AA','3A3','Icfc2ebf0ebc9','I991971958313']:
 assert np.allclose(before[k],bb(M[k]),atol=.005,rtol=0)

