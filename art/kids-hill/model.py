"""Blender 5.3, metres. Offline modelling and per-vertex accessibility bake."""
from pathlib import Path
from math import sin,cos,pi,tau
import random, shutil, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root=Path(__file__).resolve().parents[2]/'test-results/kids'
source=root/'source'
random.seed(3519)
rand=random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'

def part(name,verts,faces,uv):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    layer=data.uv_layers.new()
    for loop in data.loops:
        layer.data[loop.index].uv=uv[loop.vertex_index]
    for f in data.polygons:
        f.use_smooth=True
    return obj

def bake(obj,reach,two_sided=False):
    # Cosine hemisphere visibility. Both sides of leaves receive sky light.
    m=obj.data
    tree=BVHTree.FromPolygons([v.co for v in m.vertices],[p.vertices[:] for p in m.polygons])
    samples=[]
    for j in range(20):
        u=(j+.5)/20
        samples.append(Vector((u**.5*cos(2.4*j),u**.5*sin(2.4*j),(1-u)**.5)))
    attr=m.color_attributes.new(name="AO",domain='POINT',type='BYTE_COLOR')
    m.color_attributes.active_color=attr
    for v in m.vertices:
        n=v.normal
        q=n.to_track_quat('Z','Y')
        vis=0.
        for i,s in enumerate(samples):
            ray=q@s
            if two_sided and i%2: ray.negate()
            hit=tree.ray_cast(v.co+ray*.001,ray,reach)[3]
            vis+=1 if hit is None else hit/reach
        occlusion=.38+.62*vis/len(samples)
        attr.data[v.index].color=(occlusion,)*3+(1.,)

# Meter-long limbs and buttress roots. Split UV seam and fluted cambium.
def limb(name,steps,sides,curve):
    verts=[]; faces=[]; uv=[]
    for j in range(steps+1):
        v=j/steps
        for i in range(sides+1):
            u=i/sides; a=tau*u
            r=1+.047*sin(5*a+2*v)+.038*cos(3*a+v)+.027*cos(8*a-4*v)
            if name=='Stem':
                r*=1+.43*(1-v)**5*(1+sin(5*a+v))+.044*sin(6*v+a)
            if name=='Root':
                r*=1+.21*sin(a*3)
            # Final taper and length are set from each actual branch at placement.
            verts.append((r*cos(a)+curve*(sin(v*pi)*.76+.22*sin(3*pi*v)),
                          r*sin(a)+curve*(sin(v*tau)*.47+.1*sin(v*tau*2)),v))
            uv.append((u,3.9*v if name=='Stem' else 2.7*v))
            if i and j:
                k=len(verts)-1
                faces.append((k-sides-2,k-sides-1,k,k-1))
    bake(part(name,verts,faces,uv),.55)
limb('Stem',8,14,.46)
limb('Twig',4,5,1.42)
limb('Root',5,8,.68)

# A rosette of shield-shaped leaves. Each blade has a central ridge,
# drooping shoulders, a sinus at the petiole and an individually bent tip.
verts=[];faces=[];uv=[]
for j in range(6):
    a=j*2.399; rise=rand(.54,1.09); reach=rand(.57,1.02)
    curl=rand(.21,.54); cant=rand(-.13,.13)
    def leaf(x,y,z,u,v):
        verts.append((x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z))
        uv.append((u,v))
    base=len(verts)
    for t in [0,.48,1]:
        for side in [-1,1]:
            leaf(.32*reach*t**1.5,side*.011,rise*t-.045*(1-t),.5+side*.009,.26*t)
    for i in [base,base+2]:faces.append((i,i+1,i+3,i+2))
    for k in range(9):
        t=k/8
        for i in range(5):
            w=(i-2)/2
            x=.32+.74*t-.14*abs(w)*(1-t)**4
            y=w*(.012+.245*(sin(pi*t)**.66+.56*(1-t)**6))*(1-.28*t)
            y*=1+.059*cos(k*2.62+j)
            z=rise+.105*sin(pi*t)-curl*t**1.65-.125*abs(w)**1.3*(1-t)+(.023*sin(k*2.4+j)+cant*t)*w
            leaf(x*reach,y,z,i/4,t)
            if i and k:
                p=len(verts)-1
                faces.append((p-6,p-1,p,p-5))
bake(part('Shield',verts,faces,uv),.43,True)

# Sloping, staggered sprays, not camera-facing billboards.
for name,count in [('Crown',13),('Scrub',8)]:
    verts=[];faces=[];uv=[]
    for j in range(count):
        a=j*2.40+rand(-.29,.29)
        shrub=name=='Scrub'
        z=0 if shrub else rand(-.51,.51)
        span=rand(.64,1.13) if not shrub else rand(.39,.88)
        r=.0 if shrub else rand(-.34,.01)
        height=rand(.42,1.24) if shrub else rand(-.45,.92)
        tilt=rand(-.83,.83)
        # Split sprays curve down around the midrib. Stagger tip heights and
        # tilt the outer branches back down towards the canopy edge.
        arc=rand(.08,.26)
        side_uv=(j%2)*.5
        for k in range(3):
            t=k/2
            for side in [-1,1]:
                x=r+t*span; y=(.49 if shrub else .59)*span*side
                verts.append((x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z+height*t+(tilt+.31*t)*y+arc*sin(t*pi)))
                uv.append((side_uv+.25+.248*side,t))
            if k:
                p=len(verts)-1
                faces.append((p-3,p-1,p,p-2))
    obj=part(name,verts,faces,uv)
    # Keep the edges brighter than the core without baking transparent cards as solid.
    ao=obj.data.color_attributes.new(name='AO',domain='POINT',type='BYTE_COLOR')
    obj.data.color_attributes.active_color=ao
    for v in obj.data.vertices:
        factor=min(1.,(.49+.36*v.co.z+.32*(v.index%6//2)/2))
        ao.data[v.index].color=(max(.23,factor),)*3+(1.,)

# Slender blades in a loose clump, climbing runners and a dry leaf rosette.
# True geometry remains legible from the side and casts no rectangular halos.
for name,count in [('Tuft',13),('Runner',10),('Litter',5)]:
    verts=[];faces=[];uv=[]
    for j in range(count):
        a=j*2.4+rand(-.31,.31)
        h=rand(.52,1.12); reach=rand(.24,.88); bend=rand(.13,.56)
        width=rand(.014,.032)
        if name=='Runner':
            h=rand(.03,.24);reach=rand(.29,.73);width=rand(.079,.15)
        sx=sy=0
        if name=='Litter':
            h=rand(.01,.04);reach=rand(.19,.56);width=rand(.041,.102)
            sx=rand(-.55,.33);sy=rand(-.51,.31)
        elif name=='Tuft':
            sx=rand(-.17,.17);sy=rand(-.17,.17)
        for k in range(4):
            t=k/3
            for sign in (-1,1):
                if name=='Tuft':
                    x=.08+reach*t*t
                    y=width*sign*(1.01-t**3)
                    z=h*t-bend*t**3+.12*sin(t*pi)+sign*width*sin(a+t*4)
                else:
                    x=reach*(t+.17)
                    y=width*sign*(.022+sin(pi*t)**.64)
                    z=h*(sin(t*pi)*.9+.24*t)+.27*y*sin(a+t*2)
                    if name=='Runner':z+=.063*j+.025
                verts.append((sx+x*cos(a)-y*sin(a),sy+x*sin(a)+y*cos(a),z))
                uv.append((.5+sign*(.13 if name=='Tuft' else .44),t))
            if k:
                p=len(verts)-1
                faces.append((p-3,p-1,p,p-2))
    obj=part(name,verts,faces,uv)
    bake(obj,.24,True)
    for v in obj.data.vertices:
        co=obj.data.color_attributes.active_color.data[v.index]
        f=(.26+.74*(v.index%8//2)/3)*rand(.84,1.)
        co.color=tuple(c*f for c in co.color[:3])+(1.,)

# Only import passive glTF meshes, never run scripts from external libraries.
for asset in ['fern_02','rock_moss_set_01']:
    folder=source/asset
    (folder/'textures').mkdir(exist_ok=True)
    for tex in folder.glob('*.jpg'):
        shutil.copyfile(tex,folder/'textures'/tex.name)
    prev=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(folder/(asset+'_1k.gltf')))
    all_parts=sorted(set(bpy.data.objects)-prev,key=lambda obj:obj.name)
    keep=0
    for obj in all_parts:
        if obj.type!='MESH' or keep==2:
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        obj.data.transform(obj.matrix_world)
        obj.matrix_world.identity()
        obj.location=(0,0,0);obj.rotation_euler=(0,0,0);obj.scale=(1,1,1)
        obj.parent=None
        obj.data.materials.clear()
        obj.data.update()
        coords=[v.co.copy() for v in obj.data.vertices]
        lower=Vector([min(v[i] for v in coords) for i in range(3)])
        upper=Vector([max(v[i] for v in coords) for i in range(3)])
        mid=(upper+lower)*.5
        size=upper-lower
        fern=asset=='fern_02'
        if fern:mid.z=lower.z
        for v in obj.data.vertices:v.co=(v.co-mid)*(1.87/max(size.x,size.y))
        obj.name=('Fern' if fern else 'Rock')+str(keep)
        keep+=1
        if not fern:
            mod=obj.modifiers.new('Weathered','DECIMATE')
            mod.ratio=min(1.,310/len(obj.data.polygons))
            bpy.context.view_layer.objects.active=obj
            bpy.ops.object.modifier_apply(modifier=mod.name)
            for p in obj.data.polygons:p.use_smooth=True
        obj.data.update()
        print(obj.name,tuple(size),len(obj.data.polygons))
        bake(obj,.35,fern)
        if fern:
            low=obj.copy()
            low.data=obj.data.copy()
            bpy.context.collection.objects.link(low)
            low.name=obj.name+'Far'
            mod=low.modifiers.new('Reduce leaflet subdivisions','DECIMATE')
            mod.ratio=195/len(obj.data.polygons)
            bpy.context.view_layer.objects.active=low
            bpy.ops.object.modifier_apply(modifier=mod.name)
            print(low.name,len(low.data.polygons))

bpy.ops.wm.save_as_mainfile(filepath=str(root/'children-source.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'kit.glb'),export_format='GLB',export_materials='NONE',
                          export_vertex_color='ACTIVE',export_yup=True,export_animations=False,
                          export_normals=True,export_texcoords=True)
