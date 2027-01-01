"""Prepare an editable Blender sample tray from the exported runtime package."""
import bpy,json,struct
from pathlib import Path
from mathutils import Vector

art=Path(__file__).resolve().parent
out=art.parents[1]/'test-results/kids'
src=out/'source'
data=(art/'children.glb').read_bytes()
size=struct.unpack_from('<I',data,12)[0]
doc=json.loads(data[20:20+size])
for key in ('shield','spray'):
    part=doc['bufferViews'][doc['extras']['hillPages'][key]]
    pos=28+size+part['byteOffset']
    (out/(key+'.webp')).write_bytes(data[pos:pos+part['byteLength']])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/'kit.glb'))
bpy.context.preferences.filepaths.file_preview_type='NONE'
def material(asset):
    mat=bpy.data.materials.new(asset)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    def image(path,y=0,color=False):
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(path),check_existing=True)
        if not color:tex.image.colorspace_settings.name='Non-Color'
        tex.location=(-930,y)
        return tex
    if asset in ('shield','spray'):
        tex=image(out/(asset+'.webp'),420,True)
        link(tex.outputs['Color'],bsdf.inputs['Base Color'])
        if asset=='spray':link(tex.outputs['Alpha'],bsdf.inputs['Alpha'])
        return mat
    def file(key):
        return src/asset/(asset+'_'+key+'_1k.jpg')
    tex=image(file('diff'),420,True)
    link(tex.outputs['Color'],bsdf.inputs['Base Color'])
    if asset=='fern_02':
        alpha=image(src/asset/'alpha.png',800)
        link(alpha.outputs['Color'],bsdf.inputs['Alpha'])
    if file('arm').is_file():
        rgb=nodes.new('ShaderNodeSeparateColor')
        rgb.location=(-530,60)
        link(image(file('arm'),0).outputs['Color'],rgb.inputs[0])
        link(rgb.outputs[1],bsdf.inputs['Roughness'])
    else:
        link(image(file('rough'),0).outputs['Color'],bsdf.inputs['Roughness'])
    bump=nodes.new('ShaderNodeNormalMap')
    bump.location=(-520,-340)
    link(image(file('nor_gl'),-350).outputs['Color'],bump.inputs['Color'])
    link(bump.outputs['Normal'],bsdf.inputs['Normal'])
    return mat

materials={}
def attach(obj,asset):
    if asset not in materials:materials[asset]=material(asset)
    obj.data.materials.append(materials[asset])

layout={'Fern0':(-4.5,-1.15),'Fern1':(-2,-1.15),'Fern0Far':(-4.5,1.25),'Fern1Far':(-2,1.25),
        'Shield':(.45,-1.15),'Scrub':(.45,1.25),'Crown':(3,1.25),'Rock0':(3,-1.15),'Rock1':(5.25,-1.15),
        'Stem':(-4.5,3.8),'Root':(-2,3.8),'Twig':(.45,3.8),
        'Runner':(5.25,1.25),'Tuft':(-2,-3.1),'Litter':(.45,-3.1)}
for obj in list(bpy.context.scene.objects):
    key=obj.name
    x,y=layout[key]
    if key in ('Stem','Root','Twig'):
        radius,height,end={'Stem':(.21,3.4,.61),'Root':(.11,1.1,.24),'Twig':(.067,2.1,.46)}[key]
        for vert in obj.data.vertices:
            f=radius*(1.-(1.-end)*vert.co.z)
            vert.co.x*=f
            vert.co.y*=f
            vert.co.z*=height
        obj.data.update()
        name='bark_brown_01'
    elif key.startswith('Fern'):name='fern_02'
    elif key.startswith('Rock'):name='rock_moss_set_01'
    else:name='spray' if key in ('Scrub','Crown') else 'shield'
    obj.location=(x,y,-min(v.co.z for v in obj.data.vertices))
    attach(obj,name)
for i,name in enumerate(('forest_leaves_03','red_dirt_mud_01')):
    bpy.ops.mesh.primitive_plane_add(size=2,location=(3+i*2.25,3.8,0))
    obj=bpy.context.object
    obj.name=name
    attach(obj,name)
bpy.ops.object.select_all(action='DESELECT')
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        space=a.spaces.active
        space.shading.type='SOLID'
        space.shading.color_type='TEXTURE'
        space.overlay.show_overlays=False
        space.region_3d.view_location=Vector((.4,1.1,.65))
        space.region_3d.view_distance=12
        space.region_3d.view_rotation=Vector((0,12,-11)).to_track_quat('-Z','Y')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'children-studio.blend'),compress=True)
