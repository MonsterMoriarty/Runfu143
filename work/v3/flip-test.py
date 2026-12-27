from pathlib import Path
import subprocess,sys
exec(Path('v3/build.py').read_text('utf8').split("write(v/'core.cjs'")[0])
imports=part('regression.py').split('header="""')[1].split('"""')[0]
f=v/'lab'/'flip-test.mjs'
f.write_text('\n'.join([imports.replace("from '../package/", "from '../../package/"),core,part('imports.js'),part('revise.js'),part('flip.spec.js')]),'utf8')
sys.exit(subprocess.call(['node',str(f)]))
