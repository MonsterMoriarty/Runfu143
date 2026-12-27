"""Read/write native SketchUp files on the main thread of a dedicated local worker.
All positions in the interchange GLB are metres Y-up. SKP coordinates are inches Z-up.
"""
import ctypes as C, os, sys, struct, math, json, tempfile
from pathlib import Path
from collections import defaultdict
from array import array
R=C.c_void_p
I=C.c_size_t
D=C.c_double
P=D*3
M=D*16
Color=C.c_ubyte*4
ref=C.byref
class Mapping(C.Structure):
    _fields_=[('n',I),('uv',(D*2)*4),('idx',I*4),('material',R)]
def library():
    opts=[Path(os.getenv("RF_SKETCHUP_DIR",os.devnull)),Path(os.getenv("ProgramFiles",r"C:\Program Files"))/'SketchUp/SketchUp 2022',Path(r'E:\软件\SketchUpPro2022_22.0.354_Green\SketchUp 2022')]
    return next((d for d in opts if (d/'SketchUpAPI.dll').is_file() and (d/'SketchUpCommonPreferences.dll').is_file()),None)
def load():
    global su,handle
    d=library()
    if not d:raise RuntimeError('找不到 SketchUp 2022。请将 RF_SKETCHUP_DIR 设为本机 SketchUp 安装目录。')
    handle=os.add_dll_directory(str(d))
    su=C.CDLL(str(d/'SketchUpAPI.dll'))
    for k in ['Group','ComponentInstance','Face']:
        getattr(su,'SU'+k+'ToDrawingElement').restype=R
    su.SUInitialize()
def call(k,*args):
    err=getattr(su,'SU'+k)(*args)
    if err:raise RuntimeError(k+' error '+str(err))
def new(k,*args):
    r=R()
    call(k,ref(r),*args)
    return r
def get(k,obj,cls=R):
    r=cls();call(k,obj,ref(r));return r
def name(k,obj):
    q=new('StringCreate')
    try:
        if getattr(su,'SU'+k+'GetName')(obj,ref(q)):return ''
        n=get('StringGetUTF8Length',q,I);buf=C.create_string_buffer(n.value+1)
        call('StringGetUTF8',q,len(buf),buf,ref(n))
        return buf.value.decode('utf8','replace')
    finally:su.SUStringRelease(ref(q))
def children(obj,kind):
    n=get('EntitiesGetNum'+kind,obj,I)
    if n.value:
        buf=(R*n.value)();call('EntitiesGet'+kind,obj,n,buf,ref(n))
        for i in range(n.value):yield R(buf[i])
def srgb(t):return max(0,min(255,round(255*(t*12.92 if t<=.0031308 else 1.055*t**(1/2.4)-.055))))
def linear(x):
    t=x/255
    return t/12.92 if t<=.04045 else ((t+.055)/1.055)**2.4
def sub(a,b):return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def dot(a,b):return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def normal(a,b,c):
    x=cross(sub(b,a),sub(c,a));l=math.sqrt(dot(x,x))
    if l>1e-12:return tuple(v/l for v in x)
def edges(t):return zip(t,t[1:]+t[:1])
def glb(file):
    b=Path(file).read_bytes()
    if b[:4]!=b'glTF':raise ValueError('须使用 GLB 2.0')
    n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=memoryview(b)[28+n:]
    def view(i):
        v=j['bufferViews'][i];p=v.get('byteOffset',0)
        return raw[p:p+v['byteLength']]
    def acc(i):
        a=j['accessors'][i];fmt={'VEC3':'3f','VEC2':'2f','SCALAR':{5125:'I',5123:'H',5121:'B'}.get(a['componentType'],'I')}[a['type']]
        start=a.get('byteOffset',0)
        return list(struct.iter_unpack('<'+fmt,view(a['bufferView'])[start:start+a['count']*struct.calcsize(fmt)]))
    return j,view,acc
def regions(pts,faces):
    # Merge only contiguous, equally oriented coplanar triangles within a material.
    fs=[];ns=[];adj=defaultdict(list)
    for t in faces:
        v=normal(*(pts[i] for i in t))
        if not v:continue
        f=len(fs);fs.append(t);ns.append(v)
        for a,b in edges(t):adj[min(a,b),max(a,b)].append(f)
    near=defaultdict(list);soft=set()
    for (a,b),ids in adj.items():
        if len(ids)!=2:continue
        f,g=ids;k=dot(ns[f],ns[g])
        if k>.76:soft.add((a,b))
        if k>.999999995:near[f].append(g);near[g].append(f)
    seen=set()
    for f,t in enumerate(fs):
        if f in seen:continue
        seen.add(f);chunk=[f];boundary=set()
        for i in chunk:
            for g in near[i]:
                if g not in seen and all(abs(dot(ns[f],sub(pts[k],pts[t[0]])))<.00008 for k in fs[g]):
                    seen.add(g);chunk.append(g)
            for a,b in edges(fs[i]):
                if (b,a) in boundary:boundary.remove((b,a))
                else:boundary.add((a,b))
        chain=dict(boundary);rings=[]
        if len(chain)==len(boundary):
            while chain:
                u=next(iter(chain));ring=[u];v=chain.pop(u)
                while v!=u and v in chain:ring.append(v);v=chain.pop(v)
                if v!=u or len(ring)<3:rings=[];break
                rings.append(ring)
        if rings:
            def area(r):return sum(dot(cross(pts[a],pts[b]),ns[f]) for a,b in edges(r))
            rings.sort(key=area,reverse=True)
        if not rings or any(area(r)>0 for r in rings[1:]) or len(rings[0])>4000:
            for i in chunk:yield [fs[i]],soft
        else:yield rings,soft
def export(src,dst,tmp):
    j,view,acc=glb(src);model=new('ModelCreate');root=get('ModelGetEntities',model)
    mats=[];total=0;merges=0;counts={};smooth=0;skips=0
    for i,m in enumerate(j['materials']):
        q=new('MaterialCreate');p=m.get('pbrMetallicRoughness',{});rgba=p.get('baseColorFactor',[1]*4)
        call('MaterialSetName',q,(str(i+1)+' '+m.get('name','材质')).encode())
        col=Color(*(srgb(v) for v in rgba[:3]),255)
        call('MaterialSetColor',q,ref(col))
        if rgba[3]<1:call('MaterialSetUseOpacity',q,1);call('MaterialSetOpacity',q,D(rgba[3]))
        textured=False
        if 'baseColorTexture' in p:
            img=j['images'][j['textures'][p['baseColorTexture']['index']]['source']]
            if 'bufferView' in img:
                file=tmp/(str(i)+('.png' if img['mimeType']=='image/png' else '.jpg'))
                file.write_bytes(view(img['bufferView']))
                tex=R()
                if not su.SUTextureCreateFromFile(ref(tex),str(file).encode(),D(1),D(1)):
                    call('MaterialSetTexture',q,tex);textured=True
        call('ModelAddMaterials',model,1,ref(q))
        mats.append((q,textured))
    for node in j['nodes']:
        if 'mesh' not in node:continue
        group=new('GroupCreate');call('EntitiesAddGroup',root,group)
        title=node.get('name','对象')
        call('GroupSetName',group,title.encode('utf-8'))
        ents=get('GroupGetEntities',group)
        x,y,z=node.get('translation',(0,0,0));sc=1/.0254
        trans=M(1,0,0,0,0,1,0,0,0,0,1,0,x*sc,-z*sc,y*sc,1)
        call('GroupSetTransform',group,ref(trans))
        geom=new('GeometryInputCreate')
        vertex={};points=[];sets=[]
        for part in j['meshes'][node['mesh']]['primitives']:
            attrs=part['attributes'];p=acc(attrs['POSITION']);idx=acc(part['indices'])
            mat,tex=mats[part['material']]
            uv=acc(attrs['TEXCOORD_0']) if tex and 'TEXCOORD_0' in attrs else []
            local=[];mapping={}
            for i,(x,y,z) in enumerate(p):
                pos=(x*sc,-z*sc,y*sc);key=tuple(round(t,5) for t in pos)
                if key not in vertex:vertex[key]=len(points);points.append(pos)
                v=vertex[key];local.append(v)
                if uv:mapping.setdefault(v,uv[i])
            faces=[tuple(local[idx[k+a][0]] for a in range(3)) for k in range(0,len(idx),3)]
            sets.append((faces,mat,mapping))
        if not points:raise ValueError(title+' 无顶点')
        buf=(P*len(points))(*(P(*v) for v in points))
        call('GeometryInputSetVertices',geom,len(points),buf)
        for faces,mat,uvs in sets:
            data=Mapping();data.material=mat
            merges+=len(faces)
            for rings,soft in regions(points,faces):
                fi=I()
                for k,ring in enumerate(rings):
                    loop=new('LoopInputCreate')
                    for i in ring:call('LoopInputAddVertexIndex',loop,i)
                    for i,(u,v) in enumerate(edges(ring)):
                        if (min(u,v),max(u,v)) in soft:
                            call('LoopInputEdgeSetSoft',loop,i,1);call('LoopInputEdgeSetSmooth',loop,i,1);smooth+=1
                    if k:call('GeometryInputFaceAddInnerLoop',geom,fi,ref(loop))
                    else:call('GeometryInputAddFace',geom,ref(loop),ref(fi))
                data.n=0
                if uvs:
                    ring=rings[0]
                    for i in range(2,len(ring)):
                        ids=(ring[0],ring[1],ring[i])
                        if normal(*(points[q] for q in ids)):
                            for k,q in enumerate(ids):
                                data.idx[k]=q;data.uv[k][:]=(uvs[q][0],1-uvs[q][1])
                            data.n=3;break
                call('GeometryInputFaceSetFrontMaterial',geom,fi,ref(data))
                call('GeometryInputFaceSetBackMaterial',geom,fi,ref(data))
                total+=1
        call('EntitiesFill',ents,geom,1);call('GeometryInputRelease',ref(geom))
        counts[title]=get('EntitiesGetNumFaces',ents,I).value
        if not counts[title]:raise ValueError('无法为 '+title+' 生成有效面')
    call('ModelSaveToFile',model,str(dst).encode())
    call('ModelRelease',ref(model))
    return dict(groups=len(counts),input_triangles=merges,polygons=total,soft_edges=smooth,faces=sum(counts.values()),per=counts)


def import_model(src,dst,tmp):
    model=R();call("ModelCreateFromFile",ref(model),str(src).encode())
    root=get('ModelGetEntities',model);nodes=[];materials=[];meshes=[];views=[];accessors=[];raw=bytearray();images=[];textures=[]
    j=dict(asset={'version':'2.0','generator':'Studio3 · SketchUp'},scene=0,scenes=[{'nodes':[]}],materials=materials,meshes=meshes,nodes=nodes,bufferViews=views,accessors=accessors)
    def view(data):
        views.append(dict(buffer=0,byteOffset=len(raw),byteLength=len(data)))
        raw.extend(data);raw.extend(bytes(-len(raw)%4));return len(views)-1
    def acc(seq,k):
        a=dict(bufferView=view(seq.tobytes()),componentType=5125 if k==1 else 5126,count=len(seq)//k,type=['','SCALAR','VEC2','VEC3'][k])
        if k==3:a.update(min=[min(seq[t::3]) for t in range(3)],max=[max(seq[t::3]) for t in range(3)])
        accessors.append(a);return len(accessors)-1
    matids={}
    def material(m):
        if m.value in matids:return matids[m.value]
        rgba=[.77,.77,.74,1];label="素色";pbr=dict(baseColorFactor=rgba,metallicFactor=0,roughnessFactor=.82)
        if m.value:
            label=name('Material',m);col=Color();alpha=D(1);flag=C.c_bool()
            if not su.SUMaterialGetColor(m,ref(col)):rgba[:3]=[linear(v) for v in col[:3]]
            if not su.SUMaterialGetUseOpacity(m,ref(flag)) and flag.value:
                su.SUMaterialGetOpacity(m,ref(alpha));rgba[3]=max(.02,min(1,alpha.value))
            tex=R()
            if not su.SUMaterialGetTexture(m,ref(tex)) and tex.value:
                path=tmp/f'mat{len(images)}.png'
                if not su.SUTextureWriteToFile(tex,str(path).encode()) and path.exists():
                    pbr['baseColorTexture']={'index':len(images)};rgba[:3]=[1]*3
                    textures.append({'source':len(images)});images.append(dict(bufferView=view(path.read_bytes()),mimeType='image/png'))
        matids[m.value]=len(materials);materials.append(dict(name=label,pbrMetallicRoughness=pbr,doubleSided=True,alphaMode='BLEND' if rgba[3]<1 else 'OPAQUE'))
        return len(materials)-1
    tri=0;lost=0
    def walk(ents,mat,label,parent,t,depth):
        nonlocal tri,lost
        if depth>100:raise ValueError('模型嵌套过深')
        # Convert the node basis from X,Y,Z (inches) to X,Z,-Y (metres).
        tr=[t[col*4+row]*cs*rs*(.0254 if col==3 and row!=3 else 1)/(t[15] or 1) for col,cs in [(0,1),(2,1),(1,-1),(3,1)] for row,rs in [(0,1),(2,1),(1,-1),(3,1)]]
        prims=[];groups=defaultdict(lambda:(array('f'),array('f'),array('f'),array('I')))
        for f in children(ents,'Faces'):
            hidden=C.c_bool()
            if not su.SUDrawingElementGetHidden(R(su.SUFaceToDrawingElement(f)),ref(hidden)) and hidden.value:continue
            m=R()
            if su.SUFaceGetFrontMaterial(f,ref(m)) and su.SUFaceGetBackMaterial(f,ref(m)):m=mat
            helper=R()
            if su.SUMeshHelperCreate(ref(helper),f):lost+=1;continue
            try:
                nv=get('MeshHelperGetNumVertices',helper,I).value;nt=get('MeshHelperGetNumTriangles',helper,I).value
                if not nv or not nt:lost+=1;continue
                mid=material(m);v,n,uv,idx=groups[mid];offset=len(v)//3;cnt=I()
                xyz=(P*nv)();norm=(P*nv)();stq=(P*nv)();ids=(I*(nt*3))()
                call('MeshHelperGetVertices',helper,nv,xyz,ref(cnt));call('MeshHelperGetNormals',helper,nv,norm,ref(cnt))
                if 'baseColorTexture' in materials[mid]['pbrMetallicRoughness']:su.SUMeshHelperGetFrontSTQCoords(helper,nv,stq,ref(cnt))
                call('MeshHelperGetVertexIndices',helper,nt*3,ids,ref(cnt))
                for x,y,z in xyz:v.extend((x*.0254,z*.0254,-y*.0254))
                for x,y,z in norm:n.extend((x,z,-y))
                for u,w,q in stq:uv.extend((u/(q or 1),1-w/(q or 1)))
                idx.extend(i+offset for i in ids);tri+=nt
            finally:su.SUMeshHelperRelease(ref(helper))
        roots=parent
        if depth or groups:
            node={'name':label,'matrix':tr};parent.append(len(nodes));nodes.append(node)
            if groups:
                for mid,(v,n,uv,idx) in groups.items():
                    prims.append(dict(material=mid,indices=acc(idx,1),attributes={'POSITION':acc(v,3),'NORMAL':acc(n,3),'TEXCOORD_0':acc(uv,2)}))
                node['mesh']=len(meshes);meshes.append(dict(primitives=prims,name=label))
            if depth:roots=node['children']=[]
        for kind,kindname in [('Groups','Group'),('Instances','ComponentInstance')]:
            for g in children(ents,kind):
                dr=R(getattr(su,'SU'+kindname+'ToDrawingElement')(g))
                hide=C.c_bool()
                if not su.SUDrawingElementGetHidden(dr,ref(hide)) and hide.value:continue
                tr=get(kindname+'GetTransform',g,M);nm=name(kindname,g)
                if kind=='Groups':subent=get('GroupGetEntities',g)
                else:
                    definition=get(kindname+'GetDefinition',g);subent=get('ComponentDefinitionGetEntities',definition)
                    if not nm:nm=name('ComponentDefinition',definition)
                childmat=R()
                if su.SUDrawingElementGetMaterial(dr,ref(childmat)):childmat=mat
                walk(subent,childmat,nm or '组合',roots,tr,depth+1)
        if depth and not roots:node.pop('children',None)
    walk(root,R(),'未分组几何',j['scenes'][0]['nodes'],M(*(int(i%5==0) for i in range(16))),0)
    call('ModelRelease',ref(model))
    if not tri:raise ValueError('文件没有可见的三维面')
    if images:j.update(images=images,textures=textures)
    j['buffers']=[{'byteLength':len(raw)}]
    text=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();text+=b' '*(-len(text)%4)
    dst.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(text)+len(raw),len(text),b'JSON')+text+struct.pack('<I4s',len(raw),b'BIN\0')+raw)
    return dict(nodes=len(nodes),triangles=tri,textures=len(images),skipped=lost)
if __name__=='__main__':
    load()
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src,dst=map(lambda x:Path(x).resolve(),sys.argv[1:3])
            print(json.dumps((export if dst.suffix.lower()=='.skp' else import_model)(src,dst,Path(tmp)),ensure_ascii=False))
    finally:su.SUTerminate()

