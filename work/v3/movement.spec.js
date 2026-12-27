const assert=require('node:assert/strict')
const obj=(id,type,x,y,w,d,a=0)=>({id,type,x,y,w,d,a,z:0,h:2700,name:id})
const chair=obj('chair','chair',400,500,200,200)
const references=[
 obj('north','wall',400,-50,1000,100),
 obj('south','podium',430,960,600,120),
 obj('west','door',35,500,70,500),
 obj('east','window',920,500,80,500),
 obj('ignore','cab',530,500,50,80),
 obj('unrelated','wall',630,680,40,40),
 {...obj('off','wall',530,510,40,50),off:true},chair
]
const mm=(item,bounds=references)=>planClearances(item,bounds).map(q=>q?.mm??null)
assert.deepEqual(mm(chair),[400,300,230,380])
assert.deepEqual(mm({...chair,x:300,y:450}),[350,350,130,480])
assert.deepEqual(mm({...chair,d:400,a:90}),[400,300,130,280])
assert.deepEqual(mm({...chair,...scaled(chair,'w',1,100)}),[400,300,230,280])
assert.deepEqual(mm(chair,[]),[null,null,null,null])
assert.deepEqual(mm(chair,[obj('t','asset',400,800,400,40,0)]),[null,null,null,null])
console.log('OK four directions, live position, rotation, one-sided resize and excluded objects')
const host=obj('host','wall',500,100,1000,120)
const leaf=obj('leaf','window',400,100,440,120)
perforate([host,leaf])
assert.equal(planClearances(chair,[host,leaf])[0].id,'leaf')
assert.deepEqual(mm(leaf,[leaf,host]),[null,null,null,null])
assert.deepEqual(mm({...leaf,y:500},[leaf,host]),[280,null,null,null])
assert.equal(host.holes.length,1,'preview must not mutate the saved openings')
const second=obj('second','door',800,100,200,120)
perforate([host,leaf,second])
assert.equal(planClearances({...leaf,x:800,w:180,y:500},[leaf,host,second])[0].id,second.id)
perforate([host,leaf])
assert.deepEqual(mm(chair,[host,{...leaf,type:'gap'}]),[null,null,null,null])
assert.equal(mm(chair,[{...host,holes:[]}])[0],240)
const edge=obj('wall','wall',545,500,90,1200)
assert.deepEqual(mm(chair,[edge]),[null,null,null,0])
const conflict=planClearances({...chair,x:420},[edge])
assert.equal(conflict[3].overlap,20)
assert.deepEqual(mm(chair,[{...edge,off:true}]),[null,null,null,null])
const shaped={...chair,poly:[[-.5,-.5],[.5,-.5],[.5,-.2],[0,-.2],[0,.5],[-.5,.5]]}
const short=obj('return','wall',800,565,80,50)
assert.equal(mm(shaped,[short])[3],360)
assert.equal(mm({...shaped,mirror:true},[short])[3],260)
assert.equal(mm({...chair,a:45},[edge])[3],0)
assert.equal(mm({...chair,a:45},[references[3]])[3],338.6)
assert.equal(mm(chair,[obj('rot','wall',800,500,500,100,90)])[3],250)
assert.equal(mm(chair,[{...references[1],type:'asset',name:'窗边地台'}])[1],300)
assert.equal(mm(chair,[{...references[1],type:'cab',name:'地台吧柜'}])[1],null)
for(const name of ['三门衣柜','窗帘','门垫','地台柜'])assert.equal(mm(chair,[{...references[1],type:'asset',name}])[1],null)
const seed={...require('../../outputs/Studio3/seed.json'),sourceType:'dwg'}
setupScene(seed,require('../../outputs/Studio3/data.json'))
const scene=solveScene(seed).items
const chosen=scene.find(o=>o.id==='415')
console.time('200 passes on Runfu')
for(let i=0;i<200;i++)planClearances({...chosen,x:chosen.x+i},scene)
console.timeEnd('200 passes on Runfu')
console.log(planClearances(chosen,scene).map(q=>[q?.name,q?.mm]))
console.log('OK wall, opening, podium, edge contact, rotated and concave outlines')
