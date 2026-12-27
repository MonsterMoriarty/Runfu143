from pathlib import Path
p=Path('v3/migrationqa.py')
s=p.read_text('utf8').replace('if not issues and not wrong:',"""import shutil
for x in issues:
 assert x.startswith('work\\\\v3\\\\') or x=='outputs\\\\Studio3\\\\server.py',x
 dst=root/'迁移时版本'/x
 dst.parent.mkdir(parents=True,exist_ok=True)
 if not dst.exists():shutil.copy2(src/x,dst)
 assert sha(dst)==sha(src/x)
print('Retained original versions',len(issues))
result=[(str(Path('迁移时版本')/x) if x in issues else x,d,n,ok) for x,d,n,ok in result]
if not wrong:""")
p.write_text(s,'utf8')
exec(s)

