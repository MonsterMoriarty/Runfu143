const fs=require('fs')
function edit(file,before,after){
let raw=fs.readFileSync(file,'utf8')
if(!raw.includes(before))throw Error(before)
fs.writeFileSync(file,raw.replace(before,after))
}
edit('web/app.js','<button class="pick ', '<div class="actions"><button class="pick ')
edit('web/app.js'," 喜欢</button><h3>"," 喜欢</button><button class=\"request '+(p.model?'on':'')+'\" aria-pressed=\"'+!!p.model+'\" '+(p.status==='排除'?'disabled title=\"请先解除排除\"':'')+' onclick=\"update('+id+',\\'model\\','+!p.model+')\">'+(p.model?'✓ 撤销申请':'申请建模')+'</button></div><h3>")
edit('web/app.js','function update(id,k,v){','function update(id,k,v){if(k==="model"&&pref(id).status==="排除")return;')
edit('web/app.js','选择不自动触发建模。','点击申请建模加入清单，再点可撤销。导出清单后即可按编号建模。')
edit('index.html','</style>',`
.tile .actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.tile .actions button{float:none;margin:0;padding:6px 10px;font-size:13px;flex:auto}
.tile .request:not(.on){border-color:#a9886b;color:#704328}
.tile .request.on{background:#455b49;border-color:#455b49}
.tile .request:disabled{opacity:.5;cursor:not-allowed}
.tile .request:hover:enabled{background:#62432d;color:white}
</style>`)

