const assert=require('assert')
let trial=(k,t,patch={},design={})=>{
 const s=solveScene({...user,patch:{...user.patch,...patch},remarks:{[k]:t},design})
 const o=s.byId.get(k);console.log(k,o.name,[o.x,o.y,o.z,o.h],o.relation,o.review)
 assert(!o.review,t);return s.byId
}
assert.equal(trial('554','这是鞋柜，靠右墙，到顶').get('554').h,2700)
assert.equal(trial('4DE','这是书柜，开放格，靠右墙').get('4DE').face,'open')
assert.equal(trial('3FA','这是床头灯，放在 #38D 上',{'38D':{h:680}}).get('3FA').z,680)
assert.equal(trial('48C','这是水槽，放在台面上',{'44E':{h:930}}).get('48C').z,930)
assert.equal(trial('44E','柜高 930').get('48C').z,930)
assert.equal(trial('3AA','这是鞋柜，百叶门，柜高 1200，胡桃木').get('3AA').h,1200)
assert.equal(trial('3DC-1','这是边柜，在 #3B0 左侧，留 100').get('3DC-1').x,active.find(o=>o.id==='3B0').x-450-100-active.find(o=>o.id==='3DC-1').w/2)
let sample=solveScene({...user,remarks:{'3AA':'希望以后再改','3FA':'这是台灯，放在 #38D 上','38D':'这是床头柜，放在 #3FA 上','W02':'这是鞋柜'}})
assert(sample.byId.get('3AA').review&&sample.byId.get('W02').type==='wall'&&sample.byId.get('38D').review)
for(let style of Object.keys(styles)){
 for(let o of active)if(!o.off)for(let face of (isCabinet(o)?Object.keys(faces):['auto'])){
 const g=build({...o,face},{style});let box=new T.Box3().setFromObject(g,true)
 assert(!box.isEmpty()&&box.max.toArray().every(Number.isFinite))
 g.traverse(m=>{if(m.isMesh)assert(m.material.name)})
 }
}
console.log('all styles ok')
fs.writeFileSync('tours.json',JSON.stringify(tour));for(let st of ['walnut','light','mist'])fs.writeFileSync(st+'.glb',glb(active,{style:st,ceiling:2700}))

