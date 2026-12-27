const fs=require('fs'),n=require('./notes.json'),a=require('./imgs.json'),o=require('./obs.json');
o[16]=o[16].replace('音箱又藏进书架','黑色双圆面板与唱片嵌在书架中');
o[66]=o[66].replace('出现了缸体','鱼缸背靠木面');
for(let {p} of a)if(!fs.existsSync('E:/小红书装修参考图库/'+p))throw Error(p);
let h=fs.readFileSync('template.txt','utf8').replace('DATA',()=>JSON.stringify([n,a,o]).replaceAll('<','\\u003c'));
new Function(h.split('<script>')[1].split('</script>')[0]);fs.mkdirSync('../../outputs',{recursive:true});let f=require('path').resolve('../../outputs/润府143审美研究.html');fs.writeFileSync(f,h);
(async()=>{let b=await require('playwright').chromium.launch({channel:'msedge',headless:true});try{let p=await b.newPage();p.on('pageerror',console.log);await p.goto(require('url').pathToFileURL(f).href);console.log(await p.evaluate(()=>[groups.length,imgs.length,notes.length]));await p.locator('figure').first().click();await p.waitForFunction(()=>photo.firstChild.naturalWidth>0,null,{timeout:3500});await p.evaluate(()=>{viewer.close();tab(1);query.value='G669';search()});await p.waitForTimeout(250);console.log(await p.evaluate(()=>[count.textContent,list.querySelectorAll('figure').length,document.images[0].naturalWidth]));}finally{await b.close()}})()
