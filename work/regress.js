const trialDoc=JSON.parse(fs.readFileSync('TestRelease/edits-v1/current.json','utf8'))
let m=solveScene(trialDoc),item=m.byId.get('554')
assert(item.face==='louver'&&item.h===2700&&item.bays===4&&item.relation.includes('W15')&&item.finish==='nut')
for(let key of ['white','light']){
 fs.writeFileSync('saved-'+key+'.glb',glb(m.items,{...trialDoc.settings,style:key}))
}
for(let t of ['不要改成鞋柜','希望改成亮一点的灯带效果','这是鞋柜，换成拱门','靠 #notfound 左侧，留 10','这是鞋柜，靠 #554 左侧','这是鞋柜，柜高 3300']){
 const s=solveScene({...user,remarks:{'554':t}}).byId.get('554');assert(s.review,t)
}
let moved=solveScene({...user,patch:{...user.patch,'W15':{x:3955}},remarks:{'554':'这是鞋柜，靠右墙，做到顶','44E':'高940','48C':'水槽，放在 #44E 上面'}}).byId
console.log(moved.get('554').relation,moved.get('554').review,moved.get('48C').relation)
let tagged=solveScene({...user,remarks:{'3DC-1':'这是茶几，在 #3B0 左侧，留100'}}).byId
assert(Math.abs(distances(tagged.get('3DC-1'),tagged.get('3B0'))[0]-100)<.001)
assert.equal(moved.get('48C').z,940)
console.log('case notes and serialized scene ok')

