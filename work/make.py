from planbase import *
from shapely.geometry import MultiPolygon
from shapely import concave_hull
out=Path('../outputs')
qa=out/'校核';qa.mkdir(exist_ok=True)
objs=[]
def rowfile(name,header,rows):
 with open(qa/(name+'.csv'),'w',newline='',encoding='utf-8-sig') as f:
  t=csv.writer(f);t.writerow(header.split());t.writerows(rows)
def rings(p):
 return [[round(x,3),round(y,3)] for x,y in list(p.exterior.coords)[:-1]]
def add(h,name,kind,rect=None,H=850,side='S',z=0,layer=None,poly=None,tag=None,note='',**more):
 if poly is not None: rect=poly.bounds
 if rect is None:rect=bbox(h.split()[0])
 x,y,r,t=rect
 item=dict(id=tag or h.split()[0],src=h,room=room,name=name,type=kind,cat=layer or ('柜体' if kind in ['cab','shelf','bar','counter','corner','island','vanity'] else '家具'),x=round((x+r)/2,4),y=round((y+t)/2,4),w=round(r-x,3),d=round(t-y,3),h=H,z=z,a=0,side=side,note=note,**more)
 if poly is not None:item['poly']=[[round((u-x)/(r-x)-.5,7),round((v-y)/(t-y)-.5,7)] for u,v in rings(poly)]
 objs.append(item)
 return item
rooms={'A13':'公卫','A14':'门厅','A15':'次卧','A16':'书房','A17':'主卧','A18':'客餐厨及玄关','A19':'衣帽间','A1A':'生活阳台','A1B':'北侧外平台','A1C':'主卫','—':'景观阳台'}
areas=[4.22,8.27,10.02,11.94,15.82,56.95,9.60,3.98,2.78,2.52]
peri=[8.44,11.74,13.36,16.32,17.26,46.36,13.04,7.98,8.54,7.88]
zones=[]
for i,a in enumerate(air.geoms):
 k=min(range(10),key=lambda i:abs(areas[i]-a.area/1e6)) if a.area>1300000 else 10
 ref=list(rooms)[k];zones.append(dict(room=rooms[ref],ref=ref,area=round(a.area/1e6,6),per=round(a.length/1000,6),pts=rings(a.simplify(.001)),target=areas[k] if k<10 else None,p0=peri[k] if k<10 else None))
room='建筑'
add('BS-非承重墙','整体楼板','floor',H=140,z=-140,tag='slab',layer='楼板',poly=slab)
# orthogonal decomposition of exact wall regions
def divide(p):
 xs=sorted(set(x for x,y in p.exterior.coords))
 stacks=[]
 for a,c in zip(xs,xs[1:]):
  q=p.intersection(box(a,-1,c,17000))
  for f in getattr(q,'geoms',[q]):
   if f.area<.001:continue
   u,v,r,t=f.bounds
   assert abs(f.area-(r-u)*(t-v))<.01
   for i,s in enumerate(stacks):
    if s[2]==u and s[1]==v and s[3]==t: stacks[i]=(s[0],v,r,t);break
   else: stacks.append((u,v,r,t))
 return stacks
def decomp(p):
 from shapely.affinity import affine_transform
 A=divide(p);B=[(b,a,d,c) for a,b,c,d in divide(affine_transform(p,[0,1,1,0,0,0]))]
 return min([A,B],key=lambda s:(len(s),-min(min(c-a,d-b) for a,b,c,d in s)))
col=box(*bbox('91B'));rail=P[7];shaft=P[30]
plain=walls.difference(unary_union([col,rail,shaft]))
rec=sorted([s for p in plain.geoms if p.area>0.001 for s in decomp(p)],key=lambda s:(s[1],s[0]))
for j,r in enumerate(rec,1):
 s=box(*r);refs=' '.join(h for h,li in w.items() if s.boundary.intersection(LineString(li)).length>0)
 center=s.centroid
 zn=min(zones,key=lambda z:Polygon(z['pts']).distance(center))['room']
 add(refs,zn+'墙段 '+str(j).zfill(2),'wall',r,2700,tag='W%02d'%j,layer='墙柱')
add('91B','厨房结构柱','wall',H=2700,layer='墙柱')
add('BS-非承重墙 P01','外平台三面围护','wall',H=1100,poly=rail.simplify(.001),tag='parapet',layer='墙柱',note='围护高度与平台用途待核')
add('5BB 5BD 794 795','主卫管井','wall',H=2700,poly=shaft.difference(box(13900,2060,14520,2260)).simplify(.001),tag='shaft',layer='墙柱')
add('794 795 796 797','淋浴隔墙基座','wall',[13900,2060,14520,2260],1000,tag='plinth',layer='墙柱',note='为 59C 玻璃分层，分界高度待核')
for h,n in zip(door,['入户门','公卫门','主卫门','门厅侧门','次卧门','主卧门','书房门']):
 add(h,n,'door',doorbox[h],2100,layer='门窗',hinge=line(h,3)[0],leaf=bounds(sum(b[h][2][3:],[])))
for h,n,s in zip(win,['客厅南窗','阳台移门','阳台内窗','公卫窗','生活阳台窗','厨房西窗','书房南窗','主卧窗','主卫窗','厨房东窗','次卧窗','景观阳台外窗'],[220,0,700,1250,900,950,220,450,1250,950,450,220]):
 add(h,n,'window' if s else 'slide',H=(2300 if s else 2100)-s,z=s,layer='门窗')
add('6E5 6E6 93C','门厅北侧留口','gap',[2110,920,3310,1160],2100,tag='north-gap',layer='门窗',note='1200 开口无门窗图块，保留空口，洞顶待核')
def cab(h,n,rect=None,H=2400,side='E',**kw):return add(h,n,'cab',rect,H,side,**kw)
def appl(h,n,kind,rect=None,H=850,side='S',z=0,**kw):return add(h,n,kind,rect,H,side,z,'设备',**kw)
room='门厅'
add('39A','换鞋凳','bench',H=470,side='E')
cab('554 464 524','门厅薄柜',[3564,1160,3910,3680],side='W')
cab('54F 556','储物高柜',[3110,3680,3910,4680],side='W')
room='玄关'
cab('57C 4EE','玄关储物柜',[760,4920.017,1760,6019.017],note='依据图中柜体投影，后侧余位保留')
add('3C7','玄关斗柜','cab',H=830,side='N')
for j,h in enumerate(['4A9','4A8','4AA']):
 q=Polygon(line(h,1)).buffer(0).simplify(1.4)
 add(h,'弧形隔屏 '+str(j+1),'screen',H=2380,poly=q,layer='隔断')
room='餐厨'
add('44E 450 442 44F','沿窗操作台','counter',[4150,1160,8580,1760],880,'S')
cab('596 467','嵌电器高柜',[4150,1760,4750,2726.395],device=True)
cab('42C 420 41E 414 41C','西侧收纳高柜',[4150,2726.395,4750,4920])
# curved return at entry from block
print('557',[(i,l[:2]) for i,l in enumerate(b['557'][2]) if len(l)>2][:4])
add('557','玄关弧形转角柜','corner',poly=Polygon([[4750,4920],[4750,5520]]+line('557',23)+[[4150,4920]]),H=2400)
add('42B 428 394 426','灶台地柜','counter',[7978,1760,8578,4280],880,'W')
add('42B 91B','结构柱旁收口','counter',[7978,4280,8160,4700],880,'W',tag='42B-return')
appl('48C','厨房水槽','sink',H=280,z=880)
appl('48A','双眼灶','hob',H=50,z=880)
add('4B0','岛台','island',[5564.73,3080.663,7179.73,3758.028],900,'S')
appl('4B0','岛台小水槽','sink',bounds(sum(b['4B0'][2][17:21],[])),245,'N',900,tag='4B0-basin')
add('415','连岛餐桌','table',H=750,poly=Polygon(sum(b['415'][2],[])).buffer(0).simplify(.01))
add('540 43C 514','水吧台','counter',[8170,6019.017,9212.338,6619.017],900,'N')
appl('45C 45D 49C','吧台设备','coffee',[8743,6065,9154,6501],420,'N',900)
cab('472','咖啡柜',side='N',device=True)
room='客厅'
for j in [0,1]:
 q=Polygon(line('3DC',j)).buffer(0).simplify(.7)
 add('3DC','异形茶几 · '+['大','小'][j],'tea',poly=q,H=[345,435][j],tag='3DC-'+str(j+1))
add('3B0','双人沙发','sofa',H=825,side='W')
def contour(h):
 p=MultiPoint(sum(b[h][2],[]));return concave_hull(p,ratio=.32).simplify(3)
add('3C8','弧形沙发','curve',H=765,poly=contour('3C8').intersection(box(3600,9000,6000,10300)),back=line('3C8',70)[::3])
add('372','休闲椅','chair',H=795,turn=-45)
appl('402','独立电视','tv',H=1480)
add('382','壁炉矮柜','counter',H=415,side='E')
appl('504 502 3D2','长条壁炉','fire',[3240,7782,3490,9520],520,'E',415)
room='景观阳台'
add('383 366','窗边地台','podium',[3240,10300,6860,11420],145,layer='楼板')
cab('490 488','地台吧柜',[3240,10300,3640,11220],H=1180,z=145)
add('491','临窗小桌','desk',H=735,z=145)
add('534','书房侧滑屏','glass',[8390,9941,8420,10862],2130,layer='隔断')
room='次卧'
cab('585 54E 584 512 58C','次卧衣柜',[240,6139.017,1640,6739.017],side='S')
cab('484','床侧书柜',H=1880)
add('35E','次卧地毯','rug',H=5)
add('3DE','次卧床','bed',[290,7540,2240,9068.117],1035,'E',z=5,note='以侧柜、书桌净界收束软包，保留图块床尾线')
add('3B6','次卧书桌','desk',H=750,side='E')
add('374','书桌椅','chair',H=790,side='W')
room='书房'
cab('59A 5A0','书柜北段',[9332.338,6389.017,10050.338,6739.017],side='S')
add('4DC','转角书柜','corner',H=2400,poly=Polygon([(10050.338,6389.017),(10682.338,6389.017),(10682.338,7021.016),(10332.338,7021.016),(10050.338,6739.017)]))
add('4DE 3C6 3CC','书柜东段','shelf',[10332.338,7021.016,10682.338,7939.663],2400,'W')
add('3A0','书房小沙发','sofa',H=755,side='E')
add('3A3','圆边几','round',H=610)
cab('3AA','边柜',H=890)
cab('4F5 4F4','书桌侧柜',[10332.338,9080,11170,9620.007],H=2050,side='W')
add('3C4','双工位书桌','desk',H=750,side='W')
for i,(h,k,c) in enumerate([('37F','497','430'),('37E','496','438')]):
 add(h,'工位椅 '+str(i+1),'chair',H=805,side='E',turn=[0,-21][i])
 appl(k,'显示器 '+str(i+1),'monitor',H=515,side='W',z=750)
 appl(c,'键盘 '+str(i+1),'keys',H=21,z=750)
room='主卧'
add('35C','主卧地毯','rug',H=5)
add('3B4','主卧双人床','bed',[12516.659,6246.937,14720,8132.8],1075,'W',z=5,note='床品线越出墙及床头柜，按内墙面和两侧柜间净空裁合，保留床尾')
for i,h in enumerate(['38C','38D']):cab(h,'床头柜 '+str(i+1),H=500,side='W')
appl('3FA','床头灯','lamp',H=475,z=500)
add('3B8','床尾沙发','sofa',[10802.338,6246.937,11532.289,8060.663],765,'E',note='软包贴墙裁合，右边线对齐 P-03 A47')
add('39B','圆几','round',H=490)
add('3BE','窗边单椅','lounge',poly=contour('3BE').convex_hull,H=835,back=line('3BE',1)[::5])
cab('54D 57E','床尾收纳',[10452.338,5650,10802.338,6269.017],H=2400,side='E')
room='衣帽间'
cab('592 594 58E','西侧衣柜',[10452.338,3280,11052.338,4930],side='E')
cab('548 547 551 510','南侧衣柜西段',[10452.338,4930,11850,5530],side='N')
cab('588 550 54B 54A','南侧衣柜东段',[13320,4930,14720,5530],side='N')
cab('456 5A8','台侧窄柜',[14120,4630,14720,4930],side='W')
add('457 3EC','主卫外置洗漱台','vanity',[14120,3280,14720,4630],850,'W')
appl('457 494','主卫洗手盆','sink',[14180,3380,14560,3830],225,'W',850,tag='494',note='盆体外沿取 457，494 为配套龙头符号，龙头细节示意')
add('398','梳妆凳','round',[13868,4028.732,14120,4488.909],H=455)
for i,h in enumerate(['55A','55C']):
 x,y,r,t=bbox(h);add(h,'卧室双开移屏 '+str(i+1),'screen',[max(x,11100),y,min(r,14070),t+20],2260,layer='隔断')
room='主卫'
appl('3AC','主卫坐便','wc',[13857.77,2500.12,14520,2969.32],735,'W',note='后端按管井完成面裁合')
appl('49A','主卫淋浴','shower',[13785,1365,14520,1908],2180,'W')
add('59C','淋浴隔断','glass',[13900,2098,14520,2108],1060,z=1000,layer='隔断')
room='公卫'
appl('3AD','公卫坐便','wc',[8990,1409.58,9652,1878.78],735,'E',note='后端按包管面裁合')
appl('49B','公卫淋浴','shower',H=2180,side='S')
cab('549 545 520 582','家政柜',[8790,2260,9390,3160],side='E')
for i,h in enumerate(['5A3','5A2','5A4']):add(h,'淋浴联动隔扇 '+str(i+1),'glass',H=2100,layer='隔断')
room='过道'
add('43E 43F 555','双龙头洗手台','vanity',[8790,3280,9390,4720],850,'E')
appl('454 482 483','公卫长盆','sink',H=235,side='E',z=850,taps=2)
room='生活阳台'
for i,h in enumerate(['3D9','3D8']):
 x,y,r,t=bbox(h);appl(h,['洗衣机','烘干机'][i],'washer',[x,y,13060,t],850,'W')
cab('552 590 530','洗烘侧柜',[12459.853,2568.689,13059.853,3080],H=2100,side='W')
for i,h in enumerate(['4F8','4FA','50A']):add(h,'玻璃移门 '+str(i+1),'glass',H=2150,layer='隔断')
assert len(set(a['id'] for a in objs))==len(objs)
print(len(rec),len(objs),len(zones))
json.dump(dict(items=objs,zones=zones),open('data.json','w',encoding='utf8'),ensure_ascii=False)




