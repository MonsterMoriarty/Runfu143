import urllib.request,html,re,concurrent.futures
from pathlib import Path
def getdoc(part):
 try:
  s=urllib.request.urlopen('https://extensions.sketchup.com/developers/sketchup_c_api/sketchup/struct_s_u_'+part+'.html',timeout=12).read().decode()
  a=[' '.join(html.unescape(re.sub('<[^>]+>', '',x)).split()) for x in re.findall(r'<tr class="memitem.*?</tr>',s,re.S)]
  Path('v3/lab/'+part+'.txt').write_text('\n'.join(a),encoding='utf8')
  print(part,len(a))
 except Exception as e:print(e)
with concurrent.futures.ThreadPoolExecutor(6) as ex:list(ex.map(getdoc,[x+'_ref' for x in 'geometry_input loop_input material texture entities mesh_helper group component_instance face image_rep'.split()]+['material_input']))

