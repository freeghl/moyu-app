"""Blender 5.1 asset source. Run with bpy from the repository root. Units: mm, Z up."""
import bpy
import bmesh
from math import sin, cos, pi, tau
from mathutils import Vector, Euler
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils.noise import noise
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path('src/renderer/src/tools/game/pulse-arena/operators.glb').resolve()
scene = bpy.context.scene
mats = {}
for label, rough, metal in [('Canvas',.82,0),('Rubber',.57,.04),('Alloy',.32,.69),('Lens',.12,.45),('Skin',.61,0),('Jade',.19,.32)]:
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(1,1,1,1)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    mats[label] = m

ink, rubber, steel, glass, skin, jade = mats.values()
black, charcoal, rim, brass = 0x14191d, 0x32393e, 0x889399, 0xc69a53
navy, sand, olive, tan = 0x303e59, 0xad976e, 0x505037, 0xb77c58
# Tangent-space herringbone weave, tiled at 12.8 cm.
y,x=np.mgrid[0:256,0:256]
slope=np.where((y//16)%2,1,-1)
thread=np.sin((x+slope*y)*pi/3.2)*.12
grain=np.random.default_rng(19).normal(0,.048,(256,256))
nx=thread+grain
ny=slope*thread+.09*np.sin(y*pi/2)+grain
pixels=np.stack([.5+nx*.5,.5+ny*.5,.5+.5*np.sqrt(1-nx*nx-ny*ny),np.ones_like(nx)],axis=-1)
tile=bpy.data.images.new('Twill',256,256,alpha=False)
tile.colorspace_settings.name='Non-Color'
tile.pixels.foreach_set(pixels.astype('float32').ravel())
tile.pack()
nodes=ink.node_tree.nodes
tex=nodes.new('ShaderNodeTexImage')
tex.image=tile
normal=nodes.new('ShaderNodeNormalMap')
ink.node_tree.links.new(tex.outputs['Color'],normal.inputs['Color'])
ink.node_tree.links.new(normal.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])

def start(name):
    global asset, vertices, faces, groups, colors, slots, bones, shift, owner
    asset = name
    vertices, faces, groups, colors, slots, bones = [], [], [], [], [], {}
    shift, owner = Vector(), None

def joint(name, origin=(0,0,0), parent=None, local=True):
    global shift, owner
    bones[name] = (Vector(origin),parent)
    shift = Vector(origin) if local else Vector()
    owner = name

def surface(v, f, color, mat=ink, weights=None):
    base = len(vertices)
    vertices.extend((Vector(p)+shift)*.001 for p in v)
    groups.extend(weights if weights else [{owner:1}]*len(v))
    rgb = tuple(((color >> i & 255)/255)**2.2 for i in (16,8,0))+(1,)
    colors.extend([rgb]*len(v))
    faces.extend(tuple(base+i for i in face) for face in f)
    slots.extend([list(mats.values()).index(mat)]*len(f))

def finish():
    mesh = bpy.data.meshes.new(asset+'Geo')
    mesh.from_pydata(vertices,[],faces)
    for m in mats.values(): mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',slots)
    attr = mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',[k for c in colors for k in c])
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for e in bm.edges: e.smooth = e.calc_face_angle(0)<.94
    for f in bm.faces: f.smooth=True
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    if 0 in slots:
        uv=mesh.uv_layers.new(name='Weave')
        coords=[]
        for face in mesh.polygons:
            skip=max(range(3),key=lambda j:abs(face.normal[j]))
            for i in face.vertices:
                coords.extend(v/.128 for j,v in enumerate(vertices[i]) if j!=skip)
        uv.data.foreach_set('uv',coords)
    # Bake short-range occlusion in rest pose, retain it during skinning.
    tree=BVHTree.FromPolygons(vertices,faces)
    rays=[Vector((cos(i*2.4),sin(i*2.4),(.25+i%4)*.51)).normalized() for i in range(16)]
    tint=[]
    for v,c in zip(mesh.vertices,colors):
        normal=v.normal
        basis=normal.to_track_quat('Z','Y')
        origin=v.co+normal*.0007
        shade=0
        for ray in rays:
            distance=tree.ray_cast(origin,basis@ray,.047)[3]
            if distance is not None: shade+=1-distance/.047
        factor=(1-.79*shade/len(rays))**1.6*(.94+.17*noise(v.co*33))
        tint.extend([k*factor for k in c[:3]]+[1])
    mesh.color_attributes['Tint'].data.foreach_set('color',tint)
    obj=bpy.data.objects.new(asset+'Mesh' if bones else asset,mesh)
    scene.collection.objects.link(obj)
    if not bones: return
    data=bpy.data.armatures.new(asset)
    arm=bpy.data.objects.new(asset,data)
    scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(p,parent) in bones.items():
        b=data.edit_bones.new(asset+'_'+key)
        b.head=p*.001
        b.tail=b.head+Vector((0,.014,0))
        if parent: b.parent=data.edit_bones[asset+'_'+parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.parent=arm
    obj.modifiers.new('Deform','ARMATURE').object=arm
    vg={k:obj.vertex_groups.new(name=asset+'_'+k) for k in bones}
    for i,row in enumerate(groups):
        for key,w in row.items(): vg[key].add([i],w,'REPLACE')

def rings(rows,c,mat=ink,weights=None):
    n=len(rows[0])
    f=[(i,i+(1 if i%n<n-1 else 1-n),i+(n+1 if i%n<n-1 else 1),i+n)
       for i in range(n*(len(rows)-1))]
    f.extend([tuple(range(n)),tuple(range(n*(len(rows)-1),n*len(rows)))])
    surface([v for row in rows for v in row],f,c,mat,weights)

def form(c,rows,mat=ink,power=.78,fold=0,n=24,at=(0,0,0),rot=(0,0,0)):
    result=[]
    matrix=Euler(rot).to_matrix()
    def curve(v): return (1 if v>0 else -1)*abs(v)**power
    for j,(z,x,y,*d) in enumerate(rows):
        layer=[]
        for i in range(n):
            a=tau*i/n
            k=fold*sin(pi*j/(len(rows)-1))
            r=1+k*(.56*sin(5*a+j*.61)+.44*cos(3*a-j*1.45))
            v=(curve(cos(a))*x*r+(d[0] if d else 0),curve(sin(a))*y*r,z+64*k*sin(2*a+j*.81))
            layer.append(matrix@Vector(v)+Vector(at))
        result.append(layer)
    rings(result,c,mat)

def box(c,p,d,mat=rubber,r=2,rot=(0,0,0)):
    x,y,z=[i/2 for i in d]
    r=min(r,x*.8,y*.8,z*.8)
    m=Euler(rot).to_matrix()
    rows=[]
    for h,b in [(-z,r*.8),(-z+r,0),(z-r,0),(z,r*.8)]:
        rows.append([m@Vector((sx*(x-r+(r-b)*cos(t)),sy*(y-r+(r-b)*sin(t)),h))+Vector(p)
                     for sx,sy,startangle in [(1,1,0),(-1,1,1),(-1,-1,0),(1,-1,1)]
                     for t in ([0,pi/4,pi/2] if not startangle else [pi/2,pi/4,0])])
    rings(rows,c,mat)

def line(c,r,pts,mat=rubber,n=10):
    rows=[]
    prev=None
    for i,p in enumerate(pts):
        axis=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(0,i-1)])).normalized()
        u=(axis.orthogonal() if prev is None else prev-axis*prev.dot(axis)).normalized()
        prev=u
        v=axis.cross(u)
        rows.append([Vector(p)+(u*cos(tau*k/n)+v*sin(tau*k/n))*(r[i] if isinstance(r,list) else r) for k in range(n)])
    rings(rows,c,mat)

def torus(c,p,R,r,mat=steel,angle=0):
    axis=Vector((cos(angle),sin(angle),0))
    side=Vector((-sin(angle),cos(angle),0))
    rows=[]
    for j in range(49):
        t=tau*j/48
        radial=side*cos(t)+Vector((0,0,sin(t)))
        rows.append([Vector(p)+radial*(R+r*cos(k*tau/10))+axis*r*sin(k*tau/10) for k in range(10)])
    rings(rows,c,mat)

lime, moss, bone, hide = 0x87d224, 0x52821e, 0xffefd6, 0x51412f

def digit(key,points,width):
    pts=list(map(Vector,points))
    count=len(pts)-1
    for j in range(count):
        joint(key+str(j),pts[j],'Palm' if j==0 else key+str(j-1),False)
    rows,weights=[],[]
    axis=None
    for j in range(count):
        cap=[(.99,.62),(1.06,.24)]
        if asset=='Claw':
            cap=[(.99,.79),(1.12,.65),(1.22,.42),(1.27,.12)]
        for t,k in [(0,.97),(.14,1),(.48,.95),(.8,.91),(.93,.88)]+(cap if j==count-1 else []):
            p=pts[j].lerp(pts[j+1],t)
            forward=(pts[j+1]-pts[j]).normalized()
            if j and t<.48: forward=forward.lerp((pts[j]-pts[j-1]).normalized(),.5-t).normalized()
            if j<count-1 and t>.5: forward=forward.lerp((pts[j+2]-pts[j+1]).normalized(),t-.5).normalized()
            u=(forward.orthogonal() if axis is None else axis-forward*axis.dot(forward)).normalized()
            axis=u
            v=forward.cross(u)
            radius=width*k*(1-.075*(j+t))
            rows.append([p+radius*(u*cos(a*tau/14)+.94*v*sin(a*tau/14)) for a in range(14)])
            w={key+str(j):1}
            if t<.27:
                blend=.5-t*1.8
                w={key+str(j):1-blend, key+str(j-1) if j else 'Palm':blend}
            if j<count-1 and t>.73:
                blend=(t-.73)*1.85
                w={key+str(j):1-blend,key+str(j+1):blend}
            weights.extend([w]*14)
    rings(rows,lime,ink,weights)
    global owner
    for j in range(3):
        owner=key+str(j)
        if asset=='Claw' and key!='Thumb': continue
        if asset=='Guard' and key!='Thumb': continue
        a,b=pts[j:j+2]
        line(bone if key=="Thumb" and j==1 else lime,[width*(1-.08*j)*r for r in ((.89,.98,.94,.84) if key!="Thumb" else (1.02,1.04,1.01,.92))],
             [a.lerp(b,t) for t in ((.12,.18,.44,.51) if key!="Thumb" else (.02,.17,.72,.89))],ink,14)
        line(moss,width*(.9-.074*j),[a.lerp(b,.72),a.lerp(b,.765)],rubber,14)
    owner='Palm'

for name in ['Claw','Guard','Support','Trigger']:
    start(name)
    joint('Palm')
    if name=='Claw':
        # Cross sections from wrist to metacarpals. The index curls through the ring on X.
        sections=[(-122,30,-58,24,26),(-108,28,-56,31,35),(-89,20,-54,36,42),
                  (-68,14,-50,40,48),(-48,10,-46,39,50),(-35,5,-42,34,50),
                  (-26,0,-44,26,49),(-17,0,-43,17,47)]
        def section(row,a,h=0):
            x,y,z,ry,rz=row
            def shape(v):return np.sign(v)*abs(v)**.72
            return Vector((x,y+(ry+h)*shape(cos(a)),z+(rz+h)*shape(sin(a))))
        rings([[section(row,i*tau/40) for i in range(40)] for row in sections],lime,ink)
        # Contoured leather back and contrast piping
        for lo,hi in [(-.3,.42),(.46,1.04)]:
            rows=[]
            for row in sections[:6]:
                rows.append([section(row,lo+(hi-lo)*i/10,h) for h in (3,-2) for i in (range(11) if h>0 else reversed(range(11)))])
            rings(rows,hide,ink)
            for a in (lo,hi):
                line(bone,1.3,[section(row,a,3.4) for row in sections[:6]],ink)
            for i in range(1,5):
                for t in (.2,.6):
                    a,b=sections[i-1:i+1]
                    line(0xb2986d,1.1,[section([u+(v-u)*(t+dt) for u,v in zip(a,b)],angle,3.9)
                         for dt,angle in [(0,lo+.09),(.19,(lo+hi)/2),(0,hi-.09)]],ink)
        for a in (1.12,1.64):
            line(moss,1.3,[section(row,a,1) for row in sections[:6]],rubber)
        for i in range(1,6):
            a,b=sections[i-1:i+1]
            for t in (.14,.56):
                line(0x6caf20,1.3,[section([u+(v-u)*(t+dt) for u,v in zip(a,b)],angle,1.5)
                     for dt,angle in [(0,1.17),(.21,1.34),(0,1.55)]])
        digit('Index',[(-30,0,-6),(-12,0,0),(17,0,0),(25,-13,-9),(14,-24,-16)],10.6)
        # Knuckles on the leather back (+Y), fingertips closing toward the thumb (-Y).
        digit('Middle',[(-33,12,-35),(-12,26,-36),(18,24,-37),(24,-6,-38),(0,-25,-39)],11.6)
        digit('Ring',[(-33,12,-56),(-11,26,-56),(18,24,-57),(24,-6,-57),(-1,-25,-56)],11.2)
        digit('Little',[(-35,10,-77),(-12,25,-76),(15,23,-76),(22,-5,-75),(2,-23,-74)],10.2)
        line(lime,[19,21,15],[(-91,-1,-44),(-69,-18,-32),(-54,-26,-21)],ink,18)
        digit('Thumb',[(-64,-24,-24),(-42,-32,-14),(-17,-39,-22),(5,-43,-36)],13)
    elif name=='Guard':
        palm=[(-78,-16,-50,27,24),(-58,-11,-35,33,26),(-30,-6,-14,39,24),(-6,-2,-1,41,21),
              (14,0,5,40,18),(29,0,8,38,13),(38,0,8,35,9)]
        def shell(row,a,h=0):
            x,y,z,w,d=row
            return Vector((x,y+(w+h)*sin(a),z+(d+h)*cos(a)))
        rings([[shell(row,i*tau/40) for i in range(40)] for row in palm],lime,ink)
        for lo,hi,c in [(-.96,-.21,hide),(-.19,.52,hide),(.55,.73,bone),(.76,1.43,lime)]:
            rows=[[shell(row,lo+(hi-lo)*i/10,h) for h in (3,-2) for i in (range(11) if h>0 else reversed(range(11)))] for row in palm[:6]]
            rings(rows,c,ink)
            line(bone if c==hide else moss,1,[shell(row,lo,3) for row in palm[:6]],ink)
            if c==bone:continue
            for i in range(1,6):
                a,b=palm[i-1:i+1]
                for t in (.17,.61):
                    line(0xb2986d if c==hide else 0x659b22,.95,[shell([u+(v-u)*(t+dt) for u,v in zip(a,b)],angle,3.4)
                         for dt,angle in [(0,lo+.09),(.21,(lo+hi)/2),(0,hi-.09)]],ink)
        line(lime,[20,18,14],[(-41,9,-28),(-22,26,-24),(-9,38,-24)],ink,18)
        for i,key in enumerate(['Index','Middle','Ring','Little']):
            y=29-i*19
            line(lime,[14,12,10],[(-32,y*.62,-13),(9,y*.85,3),(33,y,9-i)])
            line(hide,[6,8,6],[(1,y*.85,14),(21,y,17),(34,y,15)],rubber)
            x=[100,108,100,85][i]
            digit(key,[(31,y,9-i),(x-37,y*1.08,17-2*i),(x-14,y*1.16,13-3*i),(x,y*1.21,5-3*i)],9.4-i*.55)
        digit('Thumb',[(-27,12,-17),(-10,39,-31),(17,52,-36),(44,57,-30)],12)
    elif name=='Support':
        line(charcoal,[26,22,20],[(-73,-64,-35),(-45,-53,-19),(-14,-51,-8)])
        for i,key in enumerate(['Index','Middle','Ring','Little']):
            x=32-i*20
            line(0x414541,[16,11,10],[(-35,-53,-17),(x,-47,-5),(x,-31,1)])
            line(0x676253,[6,8,6],[(x,-58,-12),(x,-55,-3),(x,-45,6)])
            digit(key,[(x,-36,2),(x,2,4),(x,36,7),(x,46,34-i*3)],9.6-i*.55)
        digit('Thumb',[(-64,-55,-17),(-52,-50,27),(-26,-48,59),(7,-33,73)],12.5)
    else:
        line(charcoal,[27,23,20],[(-71,60,-34),(-47,39,-12),(-23,35,0)])
        for i,key in enumerate(['Index','Middle','Ring','Little']):
            z=34-i*19
            line(0x404343,[15,12,10],[(-42,37,z*.6),(-16,33,z),(15,30,z)])
            digit(key,[(15,30,z),(35,24,z),(45,11,z),(44,-7,z)] if not i else
                 [(15,30,z),(32,11,z),(29,-17,z),(3,-29,z)],9.6-i*.54)
        digit('Thumb',[(-47,40,3),(-46,8,23),(-37,-20,26),(-14,-30,28)],12)
    finish()

start('Blade')
for R,r,c in [(19,4.1,0x20d877),(15,1.1,0x8fffb3),(23,1.1,0x009270)]: torus(c,(0,0,0),R,r,jade)
form(black,[(-106,9,16),(-96,10,15),(-81,10,16),(-69,10,14),(-58,10,16),
            (-48,10,14),(-37,10,16),(-26,9,14),(-17,7,10)],rubber,.68)
for s in [-1,1]:
    box(0x39444b,(s*9,0,-64),(5,22,74),rubber,2)
    for i in range(8): box(black,(s*11.5,0,-43-i*6),(1.5,18,2),rubber,.6,(.32,0,0))
    for z in (-94,-33): line(brass,2.8,[(s*11,0,z),(s*12.5,0,z)],steel,10)
# Low-profile bolster just below the little finger.
form(charcoal,[(-119,6,18),(-115,9,20),(-109,11,22),(-105,11,21),(-100,9,15)],steel,.74)
form(0x20d877,[(-113,10.5,21.2),(-111,11,22)],jade,.74)
# Raised spine, hollow grind, swept cutting edge
bands=[(21,1.6),(19,4.2),(10,4.7),(8,4.7),(3,3.8),(-13,1.8),(-21,.14)]
for s in [-1,1]:
    for i,c in enumerate([0x93ffcf,0x008e76,0x00cd93,0x49ff92,0x8aff98,0xd1ffd7]):
        verts=[]
        for j in range(49):
            t=j/48
            for offset,x in bands[i:i+2]:
                R=102+offset*(1-t*t)*(.78+.22*min(1,t*4))
                verts.append((s*x*(1-.97*t*t),102-R*cos(t*1.65),-116-R*sin(t*1.65)))
        f=[(j,j+1,j+3,j+2) for j in range(0,96,2)]
        surface(verts,f if s==-1 else [q[::-1] for q in f],c,jade)
finish()

def sleeve(police):
    if police:
        form(navy,[(0,53,55),(24,62,60),(57,68,67),(83,57,59),(107,66,64),(131,58,56),
          (181,54,51),(204,56,54),(224,47,45),(237,52,51),(263,43,43),(281,39,39)],ink,.89,.104)
        line(0x222b3b,2,[(0,-58,23),(4,-63,74),(5,-58,130),(8,-51,210),(6,-44,259)],ink)
    else:
        form(tan,[(0,46,44),(35,56,53),(84,59,56,4),(123,55,51,5),(193,43,40,4),
          (245,36,33),(281,36,32)],skin,.92,.014)
    form(black,[(251,43,43),(256,47,47),(285,44,43),(294,39,38),(301,41,40),(314,34,33),(325,29,28)],rubber,.77)
    form(0x45494a,[(257,47,47),(260,49,49),(276,48,47),(280,46,46)],ink,.77)
    for h,r in [(252,46),(282,45),(293,40),(301,42),(310,38)]:
        form(0x22282a,[(h-2,r,r),(h,r+1,r+1),(h+2,r,r)],rubber,.79)
    for s in [-1,1]:
        box(0x262b30,(s*46,0,269),(8,39,27),rubber,3)
        for i in range(4): box(0x545149,(s*50,0,260+i*6),(3,32,2),ink,.6)
    box(charcoal,(0,-43,272),(58,10,28),ink,4)
    for i in range(8): box(0xb19d78,(-20+i*6,-49,281),(3,1,1),ink)
    box(0x998661,(0,-50,270),(25,2,7),rubber)

for police in [True,False]:
    start('Cuff' if police else 'Bare')
    if police:
        sleeve(True)
    else:
        form(0xd99d70,[(0,49,46),(95,54,51,3),(180,44,41,4),(238,35,32),(291,31,28)],skin,.93,.01)
        form(lime,[(264,36,34),(275,38,35),(301,34,32),(326,28,25)],ink,.92)
        for z,r,c in [(261,37,bone),(265,38,bone),(269,38,hide),(292,37,bone),(295,35,moss)]:
            form(c,[(z-2,r-1,r-3),(z,r,r-2),(z+2,r-1,r-3)],rubber,.92)
        form(hide,[(271,38,36),(281,39,37),(291,37,35)],ink,.92)
        for i in range(40):
            a=i*tau/40
            line(0xc6ad89,.84,[(39*cos(a),37*sin(a),273),(39*cos(a+.112),37*sin(a+.112),280),(38*cos(a),36*sin(a),288)],ink,6)
    finish()
    start('Patrol' if police else 'Raider')
    joint('Spine')
    cloth=navy if police else 0xb99280
    vest=0x6c654e if police else sand
    tape=0x918365 if police else 0x9f875d
    pants=0x273449 if police else olive
    form(cloth,[(-694,129,158,-31),(-633,146,172,-25),(-598,142,174,-19),(-551,134,168,-18),
        (-455,136,181),(-358,148,193),(-292,146,224),(-255,129,213),(-213,104,147),(-177,81,94)],ink,.81,.071)
    form(pants,[(-843,89,149,-49),(-802,131,176,-44),(-754,143,183,-37),(-692,136,162,-31),
        (-654,129,157,-25)],ink,.72,.069)
    form(vest,[(-607,143,168,-14),(-586,156,191,-11),(-451,162,194,-5),(-337,159,164),
        (-265,138,138),(-242,107,112)],ink,.56,.018)
    form(black,[(-704,149,181,-29),(-690,158,190,-28),(-640,155,181,-26)],rubber,.61)
    box(charcoal,(133,0,-671),(19,96,51))
    box(rim,(145,0,-670),(8,56,34),steel)
    box(black,(150,0,-670),(6,39,19))
    box(0x38382d,(-172,0,-427),(93,281,331),ink,18)
    box(vest,(-213,0,-428),(63,253,278),ink,16)
    for i in range(5):
        box(tape,(-244,0,-339-i*44),(11,229,19),ink)
        box(tape,(159,0,-305-i*38),(9,207,17),ink)
    for s in [-1,1]:
        box(vest,(13,s*136,-233),(215,71,68),ink,21)
        box(tape,(133,s*128,-301),(44,61,154),ink,12,(0,-.29,0))
        box(black,(152,s*128,-302),(19,67,37))
        box(tape,(161,s*128,-302),(13,43,24),ink)
        line(tape,3,[(129,s*93,-247),(161,s*111,-351),(153,s*152,-465),(133,s*146,-583)],ink)
        for i in range(4): box(tape,(0,s*192,-407-i*49),(184,12,22),ink)
        box(vest,(-90,s*175,-671),(105,86,144),ink,12,(0,0,-s*.45))
        box(black,(62,s*158,-666),(76,54,81),rubber,7,(0,0,s*.34))
        if police: box(0x53543a,(102,s*106,-763),(24,53,192),ink,6,(s*.52,.14,0))
    for i in range(-1,2):
        z,h=(-488+i*15,187) if police else (-558,94)
        y=i*103
        box(black,(172,y,z),(66,89,h),rubber,8)
        box(vest,(197,y,z-13),(72,94,h),ink,11)
        box(tape,(231,y,z+h*.19),(18,93,h*.45),ink,7)
        box(vest,(241,y,z),(7,34,h*.63),ink)
        line(0x38352c,6,[(244,y,z-16),(248,y,z-16)],steel)
        for s in [-1,1]:
            box(tape,(231,y+s*38,z-36),(6,4,h*.49),ink)
    if police:
        box(charcoal,(116,-186,-342),(65,49,147))
        line(black,5,[(111,-185,-292),(108,-186,-137)])
        line(black,6,[(122,-179,-264),(174,-117,-316),(184,-42,-340),(183,13,-314),(132,32,-191)])
    else:
        form(0xead5ba,[(-239,112,138),(-220,118,128),(-189,93,107),(-179,84,96)],ink,.9,.07)
        box(0x796947,(164,-66,-344),(11,78,38),ink)
    for s in [-1,1]:
        # Bound shoulder edges and load-bearing webbing
        line(tape,6,[(-86,s*142,-223),(-21,s*145,-193),(57,s*145,-194),(112,s*140,-216),(143,s*133,-263)],ink)
        box(vest,(135,s*135,-342),(32,45,109),ink,6,(0,-.16,0))
        for j in range(5):
            box(0x534931,(160,s*135,-324-j*12),(7,39,5),ink)
        for j in range(6):
            box(tape,(-83+j*30,s*196,-459),(16,6,81),ink)
    form(cloth,[(-241,127,158),(-216,127,142),(-196,114,124),(-181,104,112),(-160,98,108)],ink,.87,.09)
    form(0x242c37 if police else 0x8f7560,[(-179,103,113),(-170,106,114),(-162,101,109)],ink,.83,.046)
    joint('Head',(0,0,0),'Spine')
    hood=0x32363e if police else 0x353620
    form(hood,[(-231,81,85,-23),(-185,83,88,-17),(-164,74,76,-9),(-151,82,79,6),(-139,79,76,16),(-126,86,79,18),
         (-114,90,82,18),(-93,96,87,14),(-78,94,86,14),(-65,99,89,12),(-51,103,91,7),(-25,105,93,6),(18,108,94,2),(49,112,95,-5),
         (87,105,89,-10),(117,84,72,-12),(134,54,46,-15),(141,19,18,-15)],ink,.86,.027,32)
    if not police:
        for j in range(4):
            line(0x48452c,2,[(20,-88,-65-j*14),(77,-68,-83-j*13),(106,-35,-100-j*10),
                 (109,18,-104-j*10),(95,54,-91-j*12),(47,83,-78-j*13)],ink)
        for j in range(3):
            line(0x292b1b,1.8,[(78,-76,31+j*12),(103,-42,38+j*12),(113,0,35+j*12),
                 (103,45,43+j*12),(77,75,39+j*12)],ink)
    for s in [-1,1]:
        line(black if police else 0x353520,11 if police else 2,
          [(99,s*52,31),(76,s*56,92),(31,s*53,127),(-22,s*47,132),(-87,s*39,103),(-109,s*42,59)],ink)
        if police:
            box(charcoal,(46,s*56,128),(53,34,19),rubber,4,(0,.48,0))
            line(black,11,[(95,s*75,18),(16,s*97,34),(-62,s*87,42),(-106,s*48,41)])
            box(rim,(12,s*108,36),(28,6,19),steel)
            a=.32*s
            def lens(x): return (100+x*cos(a),48*s+x*sin(a),4)
            line(black,[53,52,46],[lens(-23),lens(16),lens(34)],rubber,36)
            torus(charcoal,lens(33),44,5,steel,a)
            torus(black,lens(37),39,3,rubber,a)
            line(0x305273,[39,37,31,21,6],[lens(j) for j in (32,39,43,46,48)],glass,40)
        else:
            line(0x262516,[17,15,13],[(108,s*18,0),(108,s*38,0),(99,s*57,1)])
            line(tan,[10,12,8],[(115,s*19,0),(114,s*38,0),(108,s*56,0)],skin)
            line(0x42271e,[3,6,2],[(123,s*21,0),(125,s*36,0),(117,s*53,1)],skin)
            line(0xd4bfa0,[1,4,1],[(125,s*24,-1),(128,s*36,-1),(121,s*48,0)],skin)
            line(black,4,[(127,s*35,0),(132,s*35,0)],glass)
            line(0x45432c,3,[(113,s*7,2),(113,s*24,14),(109,s*47,17),(98,s*68,6)],ink)
    if police:
        form(0x252930,[(-139,44,54,67),(-116,62,75,69),(-72,72,86,69),(-32,65,94,62),
            (2,58,94,52),(54,37,74,55)],rubber)
        line(black,[52,47,43],[(106,0,-82),(159,0,-82),(177,0,-82)],rubber,32)
        for r in [41,31,20]: torus(charcoal,(177,0,-82),r,3)
        for j in range(-2,3): box(0x080a0e,(179,j*8,-82),(4,4,28))
        for a,b,r,c in [(64,105,38,black),(100,152,62,charcoal),(152,161,64,0x44759d),(161,171,60,black),(171,175,46,charcoal)]:
            line(c,r,[(72,a,-85),(72,b,-85)],steel,32)
        for i in range(32):
            x,z=72+62*cos(i*tau/32),-85+62*sin(i*tau/32)
            line(black,2,[(x,106,z),(x,149,z)])
    else:
        form(hood,[(-61,10,15,105),(-49,15,20,110),(-40,17,16,112),(-8,11,12,103)],ink)
        line(0x24251a,[8,15,8],[(110,-26,-86),(111,0,-86),(110,26,-86)])
        line(0x9a6043,[5,10,5],[(118,-22,-86),(118,0,-86),(118,22,-86)],skin)
        line(0x572f25,2,[(125,-22,-86),(129,0,-85),(125,22,-86)],skin)

    for s,side in [(-1,'L'),(1,'R')]:
        joint('Thigh'+side,(-35,s*100,-735),'Spine')
        form(pants,[(-437,62,61),(-405,77,72),(-364,88,79),(-338,78,73),(-310,91,82),
          (-277,84,77),(-198,99,88),(-75,110,97),(-16,111,96),(32,89,82)],ink,.87,.085)
        for h in [-279,-320,-356]:
            line(pants,4,[(14,-78,h),(73,-48,h-11),(89,0,h-17),(61,59,h-4),(8,78,h+8)],ink)
        form(black,[(-274,98,90),(-242,100,92)],rubber)
        box(vest,(8,s*83,-186),(131,57,154),ink,14)
        box(tape,(8,s*108,-147),(135,25,53),ink,8)
        joint('Shin'+side,(-35,s*100,-1140),'Thigh'+side)
        form(pants,[(-396,61,57),(-339,73,67),(-316,60,61),(-285,76,70),(-249,71,68),
          (-214,85,73,-9),(-149,82,73),(-62,76,74),(7,77,74),(43,58,53)],ink,.87,.1)
        for h in [-19,-105]: form(black,[(h-12,83,80),(h+12,84,81)],rubber)
        for h in [-191,-245,-293]:
            line(pants,4,[(-16,-66,h),(52,-41,h+7),(70,0,h+17),(46,53,h+7),(0,66,h)],ink)
        box(vest,(64,0,-54),(77,145,161),ink,28)
        box(0x3b3d38,(104,0,-54),(34,109,118),rubber,14)
        for j in range(3): box(black,(121,0,-28-j*22),(6,77,6))
        joint('Boot'+side,(-35,s*100,-1503),'Shin'+side)
        form(0x232429,[(25,73,67,-9),(52,75,69,-10),(69,78,71,-10),(77,74,69,-8)],rubber)
        box(black,(42,0,-90),(265,141,41),rubber,14)
        form(0x302e2b,[(-81,131,68,44),(-49,128,65,42),(-29,114,66,33),(-5,91,62,12),
           (51,69,62,-6),(84,68,66,-9)],rubber,.73,.028)
        for j in range(7): box(0x0e1215,(-68+36*j,0,-107),(22,143,20),rubber,4)
        for j in range(5):
            for t in (-1,1):
                line(0x514c43,3,[(87-j*5,37*t,1+j*13),(84-j*5,-37*t,14+j*13)])
                line(black,5,[(67-j*4,37*t,1+j*13),(87-j*5,37*t,1+j*13)],steel)
        joint('Upper'+side,(6,s*202,-265),'Spine')
        form(cloth,[(-340,54,56),(-302,67,62),(-263,74,68),(-244,66,64),(-218,80,75),
          (-190,74,67),(-114,81,76),(-44,88,86),(10,84,83),(47,69,66),(76,37,41)],ink,.88,.084)
        if police:
            box(0x1a2232,(0,s*81,-103),(82,19,83),ink,8)
            for a in [-.63,.63]: box(0xc4bba4,(0,s*91,-103),(81,5,9),ink,2,(0,a,0))
            box(0x846047,(0,s*95,-103),(17,3,74),ink)
        else:
            form(0xead3b7,[(-293,73,72),(-275,83,81),(-247,80,78)],ink,.85,.054)
        joint('Fore'+side,(6,s*202,-580),'Upper'+side)
        base=len(vertices)
        sleeve(police)
        for v in vertices[base:]:
            v.y=2*shift.y*.001-v.y
            v.z=2*shift.z*.001-v.z
    finish()

start('Carbine')
box(charcoal,(0,0,0),(287,62,104),steel,9)
line(0x47525d,39,[(-147,0,31),(155,0,31)],steel,12)
box(black,(-228,0,4),(176,54,67),rubber,10)
box(charcoal,(-312,0,-24),(52,63,144),rubber,9)
box(black,(-68,0,-91),(54,42,121),rubber,7,(0,.19,0))
box(black,(-14,0,-86),(68,14,8))
box(black,(16,0,-66),(8,14,42))
line(rim,4,[(-22,0,-49),(-17,0,-69),(-8,0,-75)],steel)
line(0x49555e,16,[(135,0,21),(581,0,21)],steel,18)
line(black,23,[(534,0,21),(611,0,21)],steel,16)
box(0x78654b,(285,0,13),(293,73,83),steel,11)
for x in [144,422]: box(black,(x,0,16),(21,79,94),steel,6)
box(black,(132,0,74),(571,37,14),steel)
for i in range(32): box(0x46515a,(-139+i*17.5,0,85),(11,44,10),steel)
box(black,(404,0,99),(17,10,54),steel)
box(black,(-106,0,98),(45,52,34),steel,6)
box(brass,(-98,0,115),(9,18,7),steel)
for s in [-1,1]:
    box(black,(-61,s*33,24),(86,9,28),steel)
    box(rim,(-51,s*46,17),(43,23,14),steel)
    box(black,(52,s*34,-16),(62,6,23))
    box(brass,(52,s*38,-16),(43,4,5),steel)
    for j in range(8):
        for z in [-3,30]: box(black,(179+j*30,s*36,z),(20,6,13),steel)
    for x in [-124,18,104,155,416]: line(rim,6,[(x,s*32,5),(x,s*43,5)],steel,8)
    for j in range(4): box(0x49545b,(546+j*16,s*21,21),(7,6,20),steel)
finish()
start('Magazine')
box(black,(0,0,-93),(84,55,190),rubber,7)
for s in [-1,1]:
    for j in range(3): box(charcoal,(-26+j*26,s*28,-107),(12,6,136),steel)
box(charcoal,(0,0,-188),(95,60,19))
box(brass,(0,0,-150),(89,59,18),steel)
finish()
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=False,
    export_vertex_color='ACTIVE',export_animations=False,export_skins=True,export_cameras=False)
