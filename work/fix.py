from pathlib import Path
def sub(f,li):
 p=Path(f);s=p.read_text('utf8')
 for a,b in li:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s,'utf8')
sub('make.py',[
 ("'主卫管井及隔墙','wall',H=2750,poly=shaft.simplify(.001)","'主卫管井','wall',H=2750,poly=shaft.difference(box(13900,2060,14520,2260)).simplify(.001)"),
 ("for h,n in zip(door","add('794 795 796 797','淋浴隔墙基座','wall',[13900,2060,14520,2260],1000,tag='plinth',layer='墙柱',note='为 59C 玻璃分层，分界高度待核')\nfor h,n in zip(door"),
 ("poly=contour('3BE')","poly=contour('3BE').convex_hull"),
 ("bounds(sum(b['4B0'][2][13:17],[]))","[5564.73,3080.663,7179.73,3758.028]"),
 ("'梳妆凳','round',H=455","'梳妆凳','round',[13868,4028.732,14120,4488.909],H=455"),
 ("'圆边几','round',H=530","'圆边几','round',H=530"),
 ("'主卫管井','wall'","'主卫管井','wall'"),
 ("'3A0','书房小沙发','sofa',H=755","'3A0','书房小沙发','sofa',H=755"),
 ("[ 'fire' ][0]","'fire'"),
 ("[3240,10300,6860,11420]","[3240,10300,6860,11420]"),
 ])
sub('mesh.js',[
 ('beam(u,dir*(t-82),960,133,24,24','beam(u-Math.sign(off)*17,dir*(t-82),960,96,24,24'),
 ('u+Math.sign(off)*63','u-Math.sign(off)*60'),
 ('C(0,0,h,10,10,1)',''),
 ('B(-.052*w,.194*d,h*.43,w*.675,d*.214,h*.542','B(-.052*w,.179*d,h*.43,w*.675,d*.214,h*.57'),
 ('B(0,-d*.39,h*.28,w,d*.22,h*.65,\'solid\',54)',"B(0,-d*.39,h*.28,w,d*.22,h*.65,'solid',54)"),
 ('B(x,-d*.29,h*.49','B(x,-d*.29,h*.502'),
 ('B(s*u*.443,-v*.112,h*.52,u*.113,v*.59,h*.282','B(s*u*.443,-v*.112,h*.52,u*.113,v*.59,h*.269'),
 ('let u=o.turn?', 'let u=o.turn?'),
 ('B(i*w*.455,d*.035,h*.28,w*.09,d*.923,h*.47', "B(i*w*.455,d*(o.id==='3A0'&&i===-1?-.04:.035),h*.28,w*.09,d*(o.id==='3A0'&&i===-1?.762:.923),h*.47"),
 ('w*.857/n,d*.765,h*.205','w*.857/n,d*.765,h*.205'),
 ('}else if(k===\'wc\')', "}else if(k==='wc')"),
 ])

