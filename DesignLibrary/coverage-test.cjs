const fs=require('fs'),assert=require('node:assert/strict'),sharp=require('sharp'),{chromium}=require('playwright'),d=require('./exports/catalog.json')
;(async()=>{
assert.equal(d.scenes.length,762)
assert.equal(new Set(d.items.map(a=>a.id)).size,d.items.length)
for(const s of d.scenes)assert(fs.existsSync(s.file))
for(const a of d.items)for(const v of a.views){
let s=d.scenes[v.n-1],m=await sharp(v.file).metadata()
assert(s.ids.includes(a.id)&&v.code===s.code&&m.width===v.width&&m.height===v.height&&v.left>=0&&v.top>=0&&v.left+v.width<=s.width&&v.top+v.height<=s.height,v.file)
}
let b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage()
try{
p.setDefaultTimeout(5000)
await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href)
await p.fill('#q','G300 酒柜')
let wine=p.locator('.tile').filter({hasText:'RF-029-001'})
await wine.locator('.art').click()
assert((await p.innerText('#d .info')).includes('G300'))
assert.equal(await p.locator('.strip button').count(),7)
await p.click('#swap');assert(await p.locator('.photo i').count())
await p.keyboard.press('Escape')
await p.click('#nav button:nth-child(4)')
assert.equal(await p.locator('.tile').count(),762)
for(let g of ['G319','G400','G251','G006']){
await p.fill('#q',g)
assert.equal(await p.locator('.tile').count(),1)
await p.click('.art');assert((await p.textContent('#noteText')).includes('作者'))
assert.equal(await p.locator('.strip button').count(),d.notes[d.scenes.find(s=>s.code===g).note].ids.length)
await p.keyboard.press('Escape')
}
console.log('OK',d.progress.withObjects,d.items.length,d.progress.crops)
}finally{await b.close()}
})()
