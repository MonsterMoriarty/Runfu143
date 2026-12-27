"""Build the render-only underside from the actual floor's upward triangles."""
import bpy
from mathutils import Vector

def add_ceilings(scene):
    result=[]
    bpy.context.view_layer.update()
    for slab in list(scene.objects):
        if slab.type!='MESH' or slab.get('kind')!='floor' and slab.get('id')!='slab': continue
        level=slab.get('ceiling_mm',2700)*.001
        coords=[slab.matrix_world @ v.co for v in slab.data.vertices]
        faces=[tuple(reversed(p.vertices[:])) for p in slab.data.polygons
               if (slab.matrix_world.to_3x3() @ p.normal).z > .999]
        if not faces: raise ValueError('Missing floor top')
        mesh=bpy.data.meshes.new('顶面')
        mesh.from_pydata([(v.x,v.y,level) for v in coords],[],faces)
        mesh.update()
        ceiling=bpy.data.objects.new('天花板 · %.0f mm'%(level*1000),mesh)
        scene.collection.objects.link(ceiling)
        ceiling.hide_select=True
        material=bpy.data.materials.new('天花板 · 暖白')
        material.use_nodes=True
        material.use_backface_culling=True
        nt=material.node_tree
        n=nt.nodes.new
        link=nt.links.new
        shader=nt.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(.79,.756,.685,1)
        shader.inputs['Roughness'].default_value=.87
        # Only a camera ray travelling down from above passes through. All lights are blocked.
        mul=n('ShaderNodeMath');mul.operation='MULTIPLY'
        link(n('ShaderNodeLightPath').outputs['Is Camera Ray'],mul.inputs[0])
        link(n('ShaderNodeNewGeometry').outputs['Backfacing'],mul.inputs[1])
        mix=n('ShaderNodeMixShader')
        link(mul.outputs[0],mix.inputs[0]);link(shader.outputs[0],mix.inputs[1])
        link(n('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[2])
        link(mix.outputs[0],nt.nodes.get('Material Output').inputs[0])
        mesh.materials.append(material)
        result.append(ceiling)
    return result
