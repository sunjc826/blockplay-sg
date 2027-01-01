"""Original visual game meshes. Run with Blender --background --python this_file."""
import bpy, math, json, random, sys, shutil, numpy as np
from pathlib import Path
from mathutils import Matrix, Vector

BASE = Path(__file__).resolve().parents[1]
random.seed(21)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for d in list(bpy.data.materials): bpy.data.materials.remove(d)

def mat(name, color, metal=0, rough=.6):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    # Subtle, original surface variation packed into the GLB; no external textures.
    rng=np.random.default_rng(sum(ord(c) for c in name)); n=256
    grain=rng.normal(1,.026,(n,n,1))
    pixels=np.ones((n,n,4),dtype=np.float32)
    linear=np.clip(np.array(color)[None,None,:]*grain,0,1)
    pixels[:,:,:3]=np.where(linear<=.0031308,12.92*linear,1.055*linear**(1/2.4)-.055)
    img=bpy.data.images.new(name+' surface',width=n,height=n); img.pixels.foreach_set(pixels.ravel()); img.pack()
    tex=m.node_tree.nodes.new('ShaderNodeTexImage'); tex.image=img; m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
    return m
olive=mat('Olive polymer',(.115,.145,.073),0,.68)
black=mat('Black polymer',(.020,.022,.022),0,.62)
black['grain']=.4 # On broad flat furniture held near the eye, the game's full pebble grain reads as leather (weapon-surface.ts).
olive2=mat('Olive raised panels',(.16,.185,.10),0,.64)
steel=mat('Parkerized steel',(.045,.054,.058),.72,.38)
edge=mat('Machined edges',(.16,.18,.18),.8,.32)
rubber=mat('Black rubber',(.016,.020,.018),0,.87)
glass=mat('Coated optic glass',(.025,.15,.17),.7,.16)
sand=mat('Canvas khaki',(.32,.275,.17),0,.95)
sand2=mat('Canvas alternate',(.26,.24,.16),0,.95)
concrete=mat('Concrete',(.36,.38,.35),0,.96)
white=mat('Off white paint',(.74,.75,.67),0,.8)
orange=mat('Traffic orange',(.65,.115,.018),0,.58)
red=mat('Oxide red paint',(.39,.037,.025),0,.8)
paper=mat('Target backing',(.49,.40,.26),0,.95)
ROOT=None; PART='body'; objects=[]; catalog=[]

# Modeling coordinates: longitudinal, lateral, height. Export: right +X, up +Y, forward -Z.
def v(p): return Vector((p[1],p[0],p[2]))
def finish(o,name,m,bevel=0):
    o.name=name; o.data.materials.append(m); o.parent=ROOT; o['part']=PART; objects.append(o)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Soft manufactured edges','BEVEL'); mod.width=bevel; mod.segments=3
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=mod.name)
        for f in o.data.polygons:f.use_smooth=True
        normal=o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL'); normal.keep_sharp=True; normal.weight=50
        bpy.ops.object.modifier_apply(modifier=normal.name)
    return o
def box(name,p,size,m,bevel=.002):
    bpy.ops.mesh.primitive_cube_add(size=1,location=v(p)); o=bpy.context.object
    o.dimensions=(size[1],size[0],size[2]); return finish(o,name,m,bevel)
def cyl(name,p,r,length,m,axis='l',verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=length,location=v(p))
    o=bpy.context.object
    if axis=='l': o.rotation_euler[0]=math.pi/2
    elif axis=='w': o.rotation_euler[1]=math.pi/2
    o=finish(o,name,m,.0007)
    for f in o.data.polygons: f.use_smooth=len(f.vertices)==4
    return o
def profile(name,points,width,m,side=0,bevel=.002):
    n=len(points); vertices=[(side+s*width/2,l,h) for s in [-1,1] for l,h in points]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return finish(o,name,m,bevel)
def shell(name,points,width,rim,inset,m,bevel=.002):
    """A side profile whose edges are cut back: `width` thick on its flats, `rim` round the outline. Points run clockwise from the rear foot."""
    n=len(points); inner=[]
    for i in range(n):
        a,b,c=[Vector(points[(i+k)%n]) for k in (-1,0,1)]; u=(b-a).normalized(); w=(c-b).normalized(); p,q=Vector((u.y,-u.x)),Vector((w.y,-w.x)); d=(p+q).normalized()
        inner.append(b+d*inset/max(.5,d.dot(p)))
    rings=[[(s*wide/2,l,h) for l,h in ring] for s,wide,ring in [(-1,width,inner),(-1,rim,points),(1,rim,points),(1,width,inner)]]
    faces=[tuple(range(n-1,-1,-1)),tuple(range(3*n,4*n))]+[(r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i) for r in range(3) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata([p for ring in rings for p in ring],[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return finish(o,name,m,bevel)
def loft(name,sections,shape,m):
    """A body rounded across: `shape` is its half cross-section, (share of half-width, share of height) from top to bottom, and each section gives (forward, top, bottom, half-width)."""
    pts=[Vector(p) for p in shape]; curve=[]
    for i in range(len(pts)-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]
        for t in (0,1/3,2/3):curve.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    curve.append(pts[-1]); half=[(min(1,p.x),p.y) for p in curve]; n=2*len(half)
    rings=[[(w*x,l,top-(top-low)*h) for x,h in half]+[(-w*x,l,top-(top-low)*h) for x,h in reversed(half)] for l,top,low,w in sections]
    faces=[tuple(range(n)),tuple((len(rings)-1)*n+i for i in range(n))]+[(r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i) for r in range(len(rings)-1) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata([p for ring in rings for p in ring],[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return finish(o,name,m,.0016)
def peep(name,eye,hole,half,foot,top,faces_at,m):
    """An upright plate with a round hole at height `eye`, its top corners rounded. `faces_at(h)` gives its front and rear faces at a height."""
    n=48; rim=[]; bore=[]
    for i in range(n):
        t=2*math.pi*i/n; c,s=math.cos(t),math.sin(t); bore.append((c*hole,eye+s*hole))
        # Out from the hole's centre to the plate's edge, then in round the two top corners.
        k=min(half/abs(c) if abs(c)>1e-6 else 9,((top-eye) if s>0 else (eye-foot))/abs(s) if abs(s)>1e-6 else 9); x,h=c*k,eye+s*k
        r=.0030; cx,ch=half-r,top-r
        if abs(x)>cx and h>ch:
            # Where the ray meets the corner's arc.
            px=cx*(1 if c>0 else -1); b=c*px+s*(ch-eye); q=px*px+(ch-eye)**2-r*r; k=b+math.sqrt(max(0,b*b-q)); x,h=c*k,eye+s*k
        rim.append((x,h))
    rings=[[(x,faces_at(h)[side],h) for x,h in ring] for side,ring in [(0,bore),(0,rim),(1,rim),(1,bore)]]
    faces=[(r*n+i,r*n+(i+1)%n,((r+1)%4)*n+(i+1)%n,((r+1)%4)*n+i) for r in range(4) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata([p for ring in rings for p in ring],[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return finish(o,name,m,.0005)
def pill(name,p,size,tilt,side,m):
    """A round-ended slot on a flank that leans in at the top by `tilt` degrees, standing a hair proud of it."""
    r=size[1]/2; run=size[0]/2-r; ends=[(run*(1 if i<9 else -1)+math.sin(math.pi*(i%9)/8)*r*(1 if i<9 else -1),math.cos(math.pi*(i%9)/8)*r*(1 if i<9 else -1)) for i in range(18)]
    o=profile(name,ends,.0030,m,bevel=.0004); o.location=v(p); o.rotation_euler[1]=-side*math.radians(tilt); return o
def rod(name,a,b,r,m):
    d=v(b)-v(a); o=cyl(name,tuple((a[i]+b[i])/2 for i in range(3)),r,d.length,m,axis='z',verts=12)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def socket(name,p):
    o=bpy.data.objects.new(ROOT.name+'__'+name,None); bpy.context.collection.objects.link(o); o.parent=ROOT; o.location=v(p); o.empty_display_size=.025
    o['socket']=True; objects.append(o)
def begin(id):
    global ROOT,objects,PART
    objects=[]; PART='body'; ROOT=bpy.data.objects.new(id,None); bpy.context.collection.objects.link(ROOT)
    ROOT['asset_id']=id; ROOT['units']='meters'; ROOT['forward']='-Z in glTF'
def screws(points,width):
    for i,(l,h) in enumerate(points):
        for s in [-1,1]:
            cyl('Fastener', (l,s*width/2,h),.004,.002,edge,'w',12)
            box('Fastener recess',(l,s*(width/2+.0011),h),(.004,.0005,.001),rubber,.0001)
def end(id,title,category,description):
    # Merge only within detachable parts; retain multiple PBR material slots.
    for part in sorted(set(o.get('part') for o in objects if o.type=='MESH')):
        group=[o for o in ROOT.children if o.type=='MESH' and o.get('part')==part]
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:o.select_set(True)
        bpy.context.view_layer.objects.active=group[0]; bpy.ops.object.join(); group[0].name=ROOT.name+'__'+part
        # Upgrades grow and move parts along the gun's own axes, so none keeps the turn it was built with.
        bpy.ops.object.transform_apply(location=False,rotation=True,scale=False)
        bpy.context.scene.cursor.location=(0,0,0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        # UVs supplied for future texturing; shipped appearance uses PBR factors.
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=.015); bpy.ops.object.mode_set(mode='OBJECT')
        tri=group[0].modifiers.new('Export triangulation','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=tri.name)
    children=list(ROOT.children)
    meshes=[o for o in children if o.type=='MESH']
    corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
    lo=[min(c[i] for c in corners) for i in range(3)]; hi=[max(c[i] for c in corners) for i in range(3)]
    bpy.ops.object.select_all(action='DESELECT'); ROOT.select_set(True)
    for o in children:o.select_set(True)
    out=BASE/'public/models'/f'{id}.glb'
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_extras=True,export_yup=True,export_animations=False)
    catalog.append(dict(id=id,title=title,category=category,description=description,file=f'/models/{id}.glb',triangles=sum(len(o.data.polygons) for o in meshes),bytes=out.stat().st_size,dimensions=[round(hi[0]-lo[0],3),round(hi[2]-lo[2],3),round(hi[1]-lo[1],3)],sockets=[o.name for o in children if o.type=='EMPTY'],root=ROOT.name))
    return ROOT

# The SAR 21, measured off a side photo scaled to its published 805 mm; widths off a head-on photo (docs/ARMORY.md, "The SAR 21's
# shape"). The hands, sights and add-ons in src/game sit on these numbers: move one and move its number there too.
begin('sar21-inspired')
GUARD=[(.40,0),(.58,.06),(.80,.25),(.97,.46),(1,.60),(.96,.78),(.80,.91),(.45,1)]
SLAB=[(.74,0),(.95,.08),(1,.18),(1,.80),(.95,.92),(.74,1)]
STOCK=[(.34,0),(.66,.05),(.89,.17),(1,.40),(1,.75),(.97,1)]
loft('Handguard',[(.2545,.213,.160,.0285),(.2505,.217,.156,.0315),(.1815,.2380,.155,.0335),(.090,.2380,.155,.0335),(.074,.2378,.157,.0328),(.056,.2365,.166,.0290),(.050,.2350,.171,.0245)],GUARD,olive)
loft('Handguard face',[(.2565,.207,.166,.0245),(.2535,.211,.162,.0272)],GUARD,rubber)
loft('Receiver',[(.056,.2326,.172,.0222),(-.150,.2326,.172,.0222)],SLAB,olive)
loft('Butt',[(-.134,.2330,.174,.0222),(-.156,.2382,.174,.0240),(-.250,.2385,.174,.0250),(-.396,.2378,.174,.0250)],STOCK,olive)
shell('Magazine well and stock',[(-.388,.0985),(-.3955,.180),(-.138,.180),(-.150,.144),(-.222,.1045),(-.233,.1045),(-.2405,.130),(-.322,.139),(-.338,.118),(-.352,.0985)],.043,.035,.005,olive,.0025)
profile('Butt pad',[(-.3835,.0965),(-.3930,.180),(-.3930,.2380),(-.4045,.2368),(-.4035,.205),(-.3995,.160),(-.3885,.0985),(-.3855,.0955)],.046,rubber,bevel=.003)
box('Stock seam',(-.319,0,.1755),(.150,.0508,.0016),rubber,.0004)
box('Cheek cover',(-.264,-.0232,.2145),(.150,.006,.026),olive2,.0028)
box('Ejection port',(-.236,.0236,.2005),(.044,.0045,.018),rubber,.0015)
box('Case deflector',(-.207,.0245,.2005),(.012,.007,.022),olive2,.0028)
profile('Receiver rail',[(.050,.2135),(.050,.2405),(-.112,.2405),(-.119,.2135)],.0454,steel,bevel=.0025)
profile('Rear hinge',[(-.108,.228),(-.110,.2405),(-.1165,.2492),(-.1245,.2505),(-.152,.2405),(-.152,.228)],.034,steel,bevel=.002)
cyl('Hinge pin',(-.1245,0,.2415),.0042,.037,edge,'w',16)
profile('Pistol grip',[(-.040,.176),(-.0535,.1472),(-.0655,.117),(-.0640,.0901),(-.0606,.0686),(-.0600,.0570),(-.0842,.0565),(-.0976,.0598),(-.1057,.080),(-.1015,.117),(-.0810,.1506),(-.0785,.176)],.031,olive,bevel=.0065)
profile('Trigger guard',[(.0557,.174),(.047,.168),(-.0189,.072),(-.0304,.0565),(-.066,.0565),(-.066,.0686),(-.0337,.0686),(-.027,.0747),(.0201,.1608),(.0201,.174)],.020,olive,bevel=.0025)
profile('Trigger',[(-.0105,.176),(-.030,.176),(-.026,.156),(-.021,.1445),(-.0145,.146),(-.0125,.158)],.008,steel,bevel=.001)
for s in [-1,1]:
    for i in range(5):pill('Handguard vent',(.173-i*.0228,s*.0247,.2205),(.0168,.0076),25,s,rubber)
    for i in range(4):pill('Rail slot',(.012-i*.0315,s*.0227,.2255),(.024,.0075),0,s,rubber)
    pill('Laser switch',(.166,s*.0334,.184),(.026,.0070),0,s,rubber)
    cyl('Stock catch',(-.3048,s*.0215,.1570),.0092,.0024,rubber,'w',24); cyl('Stock catch rim',(-.3048,s*.0212,.1570),.0110,.0016,olive2,'w',24)
cyl('Barrel',(.302,0,.197),.0076,.114,steel)
cyl('Barrel collar',(.350,0,.197),.0090,.012,steel)
cyl('Flash hider',(.3775,0,.197),.0111,.045,steel)
cyl('Muzzle dark face',(.3998,0,.197),.0070,.001,rubber)
for a in range(6):
    t=a*math.pi/3+math.pi/6; o=box('Flash hider slot',(.381,math.cos(t)*.0109,.197+math.sin(t)*.0109),(.024,.0014,.0030),rubber,.0004); o.rotation_euler[1]=-t
cyl('Gas regulator',(.266,0,.1815),.0080,.026,steel); cyl('Gas regulator cap',(.2805,0,.1815),.0060,.004,edge)
box('Sling post',(.262,0,.2085),(.010,.006,.012),steel,.0015)
bpy.ops.mesh.primitive_torus_add(major_radius=.0062,minor_radius=.0019,major_segments=20,minor_segments=8,location=v((.262,0,.2185)),rotation=(0,math.pi/2,0)); finish(bpy.context.object,'Sling ring',steel)
screws([(-.3815,.208)],.0508); screws([(-.367,.165),(-.234,.139)],.0438); screws([(.046,.180)],.0446)
# The carry-handle sight: a thin tube running into a thicker one, on two raked legs, with the cocking lever under it.
PART='optic'
profile('Sight front leg',[(.1090,.2370),(.0860,.2370),(.0455,.2830),(.0660,.2830)],.015,steel,bevel=.0018)
profile('Sight foot',[(.1120,.2360),(.1090,.2425),(.0800,.2425),(.0760,.2360)],.022,steel,bevel=.0015)
profile('Sight rear leg',[(-.1090,.2400),(-.1235,.2480),(-.1428,.2800),(-.1230,.2800),(-.1115,.2560)],.016,steel,bevel=.0018)
cyl('Sight front tube',(.0295,0,.2890),.0120,.076,steel)
cyl('Sight objective rim',(.0660,0,.2890),.0129,.004,rubber)
cyl('Sight rear tube',(-.0610,0,.2890),.0174,.106,steel,'l',40)
cyl('Sight eyepiece',(-.1288,0,.2890),.0168,.0295,rubber,'l',40)
cyl('Optic lens',(.0683,0,.2890),.0104,.001,glass); cyl('Optic lens',(-.1436,0,.2890),.0148,.001,glass)
cyl('Sight drum',(.0030,0,.3030),.0072,.010,steel,'z',20); cyl('Sight side drum',(.0030,-.0140,.2890),.0068,.012,steel,'w',20)
# The open sights on top of it, for when the scope will not do. Heights and the front block are off a side photo; the rear plate is
# closed across the top with its face cut back, so it is a peep, but no photo shows the hole: its size is an estimate.
# `IRON_SIGHT` in src/game/weapon-optics.ts puts the eye on this line.
IRONS=.3140
profile('Front sight block',[(.0290,.2990),(.0288,.3030),(.0268,.3064),(.0236,.3086),(.0140,.3086),(.0137,.2990)],.0076,steel,bevel=.0008)
cyl('Front sight collar',(.0188,0,.3096),.0022,.0030,steel,'z',16); cyl('Front sight post',(.0188,0,(.3100+IRONS)/2),.0014,IRONS-.3100,rubber,'z',12)
peep('Rear sight',IRONS,.0044,.0062,.3030,.3198,lambda h:(-.1238-(h-.3030)*.12,-.1322+(h-.3030)*.10),steel)
PART='magazine'
front=lambda h:-.1246-(h-.036)*.2404+.045*max(0,h-.036)*(.150-h); rear=lambda h:front(h+.0178)-.0690
profile('Magazine',[(front(h),h) for h in (.150,.12,.09,.06,.036)]+[(rear(h),h) for h in (.014,.04,.07,.10,.150)],.026,steel,bevel=.002)
for h in (.1165,.0835,.0560):
    f,b=front(h),rear(h-.0215); profile('Magazine rib',[(f+.0012,h),(f+.0012,h-.0042),(b-.0012,h-.0257),(b-.0012,h-.0215)],.0282,rubber,bevel=.0008)
profile('Magazine base',[(-.1210,.0385),(-.1220,.0315),(-.1945,.0075),(-.1965,.0150)],.031,rubber,bevel=.0015)
PART='body'; socket('socket_muzzle',(.400,0,.197)); socket('socket_grip',(-.0755,0,.117)); socket('socket_support',(.155,0,.155)); socket('socket_sight',(-.143,0,.289)); socket('socket_eject',(-.236,.028,.2005))
sar=end('sar21-inspired','SAR 21 / Bullpup','Weapon','SAR 21-inspired silhouette with elevated optic, olive polymer and detachable rear magazine.')

# Fast, reproducible optic update without rebuilding the other assets or studio renders.
if '--sar-only' in sys.argv:
    shutil.copy2(BASE/'public/models/sar21-inspired.glb', BASE.parent/'public/models/field-kit/sar21-inspired.glb')
    for manifest in [BASE/'public/models/manifest.json', BASE.parent/'public/models/field-kit/manifest.json']:
        if manifest.exists():
            entries=json.loads(manifest.read_text())
            if isinstance(entries, list):
                entries=[catalog[0] if entry['id']=='sar21-inspired' else entry for entry in entries]
                manifest.write_text(json.dumps(entries,indent=2))
    sys.exit(0)

# The Ultimax 100 Mk III, measured off the maker's own side drawing scaled to its published 1024 mm; widths off photographs
# (docs/ARMORY.md, "The Ultimax's shape"). U turns a point of that drawing, in pixels, into modelling coordinates.
begin('ultimax-inspired')
U=lambda x,y:((x-961)*.0005314,.198+(880-y)*.0005314)
drawn=lambda *points:[U(x,y) for x,y in points]
ROUND=[(.42,0),(.78,.05),(.97,.20),(1,.50),(.97,.80),(.78,.95),(.42,1)]
def upright(name,rows,m):
    """A grip: rounded front to back. Each row is a height in the drawing, its rear and front edges there, and the half-width."""
    rings=[]
    for y,x0,x1,w in rows:
        a,h=U(x0,y); b,_=U(x1,y); mid,half=(a+b)/2,(b-a)/2
        rings.append([(math.copysign(abs(math.cos(t))**.75,math.cos(t))*w,mid+math.copysign(abs(math.sin(t))**.75,math.sin(t))*half,h) for t in [i*math.pi/10 for i in range(20)]])
    n=20; faces=[tuple(range(n)),tuple((len(rings)-1)*n+i for i in range(n))]+[(r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i) for r in range(len(rings)-1) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata([p for ring in rings for p in ring],[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return finish(o,name,m,.0016)
# Stock: a hollow plastic shell, thickest at the butt, with the hooked cut under it for the left hand.
profile('Stock',drawn((103,1073),(103,866),(155,866),(185,877),(410,877),(445,864),(475,846),(498,836),(504,836),(504,946),(350,946),(315,953),(290,972),(279,998),(287,1022),(240,1026),(200,1040),(150,1063),(122,1073)),.0395,black,bevel=.0065)
profile('Butt pad',drawn((103,1074),(85,1074),(76,1064),(74,1050),(74,880),(78,868),(88,865),(103,865)),.041,rubber,bevel=.004)
cyl('Sling stud',(U(125,935)[0],0,U(125,935)[1]),.0052,.043,edge,'w',20)
# Receiver: a pressed-steel box with two long ribs down each side.
box('Receiver',((U(505,0)[0]+U(966,0)[0])/2,0,(U(0,832)[1]+U(0,946)[1])/2),((966-505)*.0005314,.040,(946-832)*.0005314),steel,.004)
box('End plate',(U(505,0)[0],0,U(0,892)[1]),(.009,.046,(958-826)*.0005314),steel,.0025)
for s in [-1,1]:
    for y in (853,874):pill('Receiver rib',(U(600,0)[0],s*.0200,U(0,y)[1]),(.090,.0062),0,s,edge)
    pill('Cocking slot',(U(790,0)[0],s*.0201,U(0,867)[1]),(.120,.0052),0,s,rubber)
    box('Trigger housing',(U(700,0)[0],s*.0165,U(0,930)[1]),(.150,.010,.020),steel,.003)
cyl('Selector',(U(700,0)[0],-.0225,U(0,925)[1]),.0070,.006,edge,'w',20); box('Selector arm',(U(716,0)[0],-.0262,U(0,922)[1]),(.020,.003,.006),edge,.001)
box('Ejection port',(U(905,0)[0],.0202,U(0,868)[1]),(.058,.002,.019),rubber,.0006)
box('Case deflector',(U(838,0)[0],.0225,U(0,868)[1]),(.008,.007,.024),steel,.002)
# The cocking handle, on the left, is the game's: it moves (fps-viewmodel.ts).
screws([U(530,925),U(655,918),U(825,905)],.0405)
# The upper tube, over the barrel, holds the long return spring; the lower rail carries the front grip. Between them the barrel shows.
box('Spring housing',((U(645,0)[0]+U(1312,0)[0])/2,0,U(0,842)[1]),((1312-645)*.0005314,.030,.0180),steel,.0040)
box('Top seam',(U(980,0)[0],0,U(0,824)[1]),(.300,.012,.0020),edge,.0006)
profile('Lower rail',drawn((966,898),(1412,903),(1412,928),(1385,938),(1000,938),(966,915)),.034,steel,bevel=.0025)
for s in [-1,1]:
    pill('Rail groove',(U(1180,0)[0],s*.0168,U(0,920)[1]),(.170,.0058),0,s,rubber)
box('Barrel block',(U(985,0)[0],0,U(0,880)[1]),(.026,.036,.052),steel,.003)
box('Front plate',(U(1318,0)[0],0,U(0,878)[1]),(.008,.038,.062),steel,.002)
# Barrel: bare for half its length, thick to the sight block and then tapering, with a bayonet lug and a slotted flash hider.
cyl('Barrel',(U(1190,0)[0],0,.198),.0098,(1420-966)*.0005314,steel)
for x0,x1,r in ((1420,1610,.0090),(1610,1770,.0083),(1770,1915,.0076)):cyl('Barrel',((U(x0,0)[0]+U(x1,0)[0])/2,0,.198),r,(x1-x0)*.0005314+.0004,steel)
cyl('Barrel collar',(U(1412,0)[0],0,.198),.0145,.020,steel)
cyl('Lug band',(U(1766,0)[0],0,.198),.0098,.013,steel); box('Bayonet lug',(U(1766,0)[0],0,U(0,905)[1]),(.013,.008,.014),steel,.0015)
cyl('Flash hider collar',(U(1926,0)[0],0,.198),.0098,.013,steel); cyl('Flash hider',(U(1968,0)[0],0,.198),.0112,.034,steel)
cyl('Muzzle dark face',(U(2001,0)[0]+.0002,0,.198),.0072,.001,rubber)
for a in range(6):
    t=a*math.pi/3+math.pi/6; o=box('Flash hider slot',(U(1970,0)[0],math.cos(t)*.0110,.198+math.sin(t)*.0110),(.022,.0016,.0032),rubber,.0004); o.rotation_euler[1]=-t
# Gas block: the regulator pokes forward over the barrel, with the front sight between two raked ears.
profile('Gas block',drawn((1340,900),(1340,828),(1430,828),(1430,900)),.026,steel,bevel=.003)
cyl('Gas tube',(U(1400,0)[0],0,U(0,845)[1]),.0082,.062,steel); cyl('Gas regulator',(U(1470,0)[0],0,U(0,845)[1]),.0092,.024,steel); cyl('Regulator face',(U(1494,0)[0],0,U(0,845)[1]),.0050,.001,rubber)
for s in [-1,1]:
    profile('Front sight ear',drawn((1345,830),(1392,790),(1400,783),(1418,783),(1429,795),(1429,830)),.0030,steel,side=s*.0095,bevel=.0009)
cyl('Front post',(U(1407,0)[0],0,U(0,806)[1]),.0014,.016,steel,'z',12)
# Rear sight: an aperture on a leaf, folded along the receiver between two guards.
box('Rear sight base',(U(575,0)[0],0,U(0,824)[1]),(.072,.026,.007),steel,.0015)
for s in [-1,1]:
    profile('Rear sight guard',drawn((505,828),(506,800),(513,789),(526,787),(531,795),(531,828)),.0035,steel,side=s*.0125,bevel=.001)
    profile('Rear leaf guard',drawn((612,828),(612,803),(622,795),(634,797),(639,806),(639,828)),.0030,steel,side=s*.0100,bevel=.001)
cyl('Elevation drum',(U(556,0)[0],.0170,U(0,812)[1]),.0062,.007,edge,'w',20)
# Grips and trigger.
upright('Grip',[(948,652,742,.0135),(965,658,742,.0140),(985,656,745,.0148),(1010,644,740,.0156),(1040,628,724,.0160),(1075,609,708,.0162),(1100,597,696,.0164),(1116,592,688,.0166),(1128,597,682,.0160)],black)
profile('Guard',drawn((742,1012),(742,1006),(832,1006),(832,942),(838,942),(838,1012)),.011,steel,bevel=.001)
profile('Trigger',drawn((758,944),(778,944),(772,962),(770,978),(777,994),(770,997),(760,980),(757,962)),.007,steel,bevel=.001)
upright('Front grip',[(934,1138,1252,.0125),(950,1147,1246,.0140),(968,1147,1240,.0148),(980,1143,1226,.0148),(996,1136,1234,.0150),(1012,1128,1222,.0150),(1028,1124,1212,.0150),(1042,1123,1222,.0148),(1056,1132,1212,.0140),(1066,1152,1190,.0110)],black)
# Carry handle: a ribbed barrel of a grip on a bent arm hinged at the sight block, laid back over the drum.
def slanted(name,a,b,ra,rb,m,verts=24):
    p,q=U(*a),U(*b); d=v((q[0],0,q[1]))-v((p[0],0,p[1]))
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=ra,radius2=rb,depth=d.length,location=v(((p[0]+q[0])/2,0,(p[1]+q[1])/2))); o=bpy.context.object
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o=finish(o,name,m,.0006)
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
slanted('Carry handle',(1054,691),(1140,704),.0112,.0142,black); slanted('Carry handle',(1140,704),(1234,720),.0142,.0104,black)
for i in range(9):
    t=i/8; x=1064+t*160; y=692.5+t*25.5; r=.0148-.0034*abs(t-.47)/.53
    slanted('Handle rib',(x-2.4,y-.4),(x+2.4,y+.4),r,r,rubber)
slanted('Handle shaft',(1234,720),(1284,729),.0060,.0060,steel)
rod('Handle arm',(U(1252,0)[0],0,U(0,724)[1]),(U(1352,0)[0],0,U(0,820)[1]),.0052,steel)
# It swings about the barrel; laid over to the right it is out of the sights and out of the player's picture.
hinge=v((0,0,.231)); turn=Matrix.Translation(hinge)@Matrix.Rotation(math.radians(58),4,'Y')@Matrix.Translation(-hinge)
for o in objects:
    if o.type=='MESH' and o.name.startswith(('Carry handle','Handle')): bpy.context.view_layer.update(); o.matrix_world=turn@o.matrix_world
cyl('Handle hinge',(U(1350,0)[0],0,U(0,820)[1]),.0068,.028,steel,'w',20)
# Drum: across the gun, 136 mm, its thick rear plate and winding hub, stepped at the front.
PART='magazine'
dl,dh=U(908,1040)
cyl('Drum plate',(U(851,0)[0],0,dh),.0680,.0085,steel,'l',56)
cyl('Drum body',(U(900,0)[0],0,dh),.0665,.0440,steel,'l',56)
cyl('Drum front',(U(956,0)[0],0,dh),.0635,.0160,steel,'l',56)
for x,r in ((872,.0676),(893,.0676)):cyl('Drum band',(U(x,0)[0],0,dh),r,.0030,edge,'l',56)
cyl('Drum face ring',(U(971,0)[0],0,dh),.0400,.0020,edge,'l',44); cyl('Drum face',(U(971.5,0)[0],0,dh),.0360,.0024,rubber,'l',44)
cyl('Drum hub',(U(974,0)[0],0,dh),.0150,.0050,steel,'l',28); cyl('Drum hub bore',(U(979.5,0)[0],0,dh),.0060,.0010,rubber)
box('Drum neck',(dl,0,U(0,925)[1]),(.052,.026,.040),steel,.003)
for a in (.6,2.2,3.9,5.4):box('Drum latch',(U(866,0)[0],math.cos(a)*.0672,dh+math.sin(a)*.0672),(.012,.008,.008),edge,.0015)
PART='body'; socket('socket_muzzle',(U(2001,0)[0],0,.198)); socket('socket_grip',(U(680,0)[0],0,U(0,1040)[1])); socket('socket_support',(U(1180,0)[0],0,U(0,1000)[1])); socket('socket_sight',(U(518,0)[0],0,U(0,800)[1])); socket('socket_eject',(U(905,0)[0],.026,U(0,868)[1]))
ult=end('ultimax-inspired','Ultimax / Support','Weapon','Ultimax-inspired support weapon with drum magazine, carry handle and front grip.')
if '--ultimax-only' in sys.argv:
    shutil.copy2(BASE/'public/models/ultimax-inspired.glb', BASE.parent/'public/models/field-kit/ultimax-inspired.glb')
    for manifest in [BASE/'public/models/manifest.json', BASE.parent/'public/models/field-kit/manifest.json']:
        if manifest.exists():
            entries=json.loads(manifest.read_text())
            if isinstance(entries, list):
                entries=[catalog[1] if entry['id']=='ultimax-inspired' else entry for entry in entries]
                manifest.write_text(json.dumps(entries,indent=2))
    sys.exit(0)

begin('supply-crate')
box('Case',(0,0,.225),(.48,.72,.41),olive,.018); box('Lid',(0,0,.455),(.50,.74,.07),olive2,.012)
for w in [-.31,.31]:
    for l in [-.20,.20]:box('Corner bumper',(l,w,.25),(.065,.06,.44),rubber,.008)
for w in [-.22,.22]:
    box('Lid reinforcement',(0,w,.497),(.44,.035,.025),olive,.006)
    for l in [-.251,.251]:box('Latch',(l,w,.386),(.018,.045,.068),edge)
for w in [-.373,.373]:
    for l in [-.08,.08]:box('Handle mount',(l,w,.29),(.032,.018,.045),steel)
    rod('Handle',(-.08,w,.275),(.08,w,.275),.009,rubber)
box('Inventory plate',(-.245,0,.255),(.003,.18,.075),rubber,.001)
for i in range(9):box('Inventory marking',(-.247,-.069+i*.017,.255),(.001,.006,.038 if i%3 else .05),white,.0001)
crate=end('supply-crate','Equipment case','Prop','Stackable olive transit case with reinforced corners, latches and inventory plate.')

begin('jersey-barrier')
# Cross section along depth, extrusion along width.
profile('Cast concrete',[(-.29,0),(.29,0),(.29,.13),(.12,.47),(.10,.85),(-.10,.85),(-.12,.47),(-.29,.13)],1.8,concrete,bevel=.012)
for w in [-.70,.70]:
    box('Reflector housing',(-.107,w,.72),(.018,.13,.095),rubber)
    box('Reflector',(-.118,w,.72),(.003,.105,.064),orange)
    cyl('Lift recess',(0,w,.852),.031,.003,rubber,'z')
for w in [-.56,0,.56]:box('Warning panel',(-.118,w,.52),(.016,.27,.16),white,.002)
bar=end('jersey-barrier','Concrete barrier','Prop','Road-scale concrete cover with inset lift points and reflective orange markers.')

begin('sandbag-wall')
for row in range(3):
    for i in range(4 if row%2==0 else 3):
        w=(i-(3 if row%2==0 else 2)/2)*.46
        o=box('Filled canvas bag',(random.uniform(-.018,.018),w,.11+row*.183),(.36,.48,.215),sand if (row+i)%2 else sand2,.075)
        o.rotation_euler[2]=random.uniform(-.05,.05)
        # Raised, understated sewn edge.
        box('Bag seam',(-.17,w,.11+row*.183),(.008,.35,.008),sand2,.003)
bags=end('sandbag-wall','Sandbag cover','Prop','Three staggered courses of rounded canvas sandbags; a single placeable cover module.')

begin('range-target')
for w in [-.23,.23]:
    box('Steel upright',(0,w,.70),(.032,.032,1.4),steel)
    box('Foot',(0,w,.024),(.58,.065,.048),steel,.004)
box('Target board',(0,0,1.29),(.035,.62,.82),paper,.005)
for radius,m in [(.245,white),(.195,rubber),(.148,white),(.10,rubber),(.052,red)]:
    cyl('Target ring',(-.019-(.245-radius)*.022,0,1.30),radius,.001,m,'l',64)
for w in [-.285,.285]:
    for h in [.91,1.67]:cyl('Board bolt',(-.02,w,h),.008,.004,edge,'l',12)
target=end('range-target','Range target','Prop','Freestanding circular scoring target with steel feet and replaceable board.')

begin('traffic-cone')
box('Weighted base',(0,0,.033),(.37,.37,.066),rubber,.02)
# Each frustum shares exact radius at its boundary.
for a,b,m in [(0,.18,orange),(.18,.30,white),(.30,.43,orange),(.43,.50,white),(.50,.57,orange)]:
    r=lambda z:.14-(.112*z/.57)
    bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=r(a),radius2=r(b),depth=b-a,location=v((0,0,.065+(a+b)/2)))
    finish(bpy.context.object,'Cone band',m)
cyl('Top inset',(0,0,.636),.019,.002,rubber,'z')
cone=end('traffic-cone','Traffic cone','Prop','Weighted road cone with two reflective bands for Singapore street dressing.')

(BASE/'public/models/manifest.json').write_text(json.dumps(catalog,indent=2))

# Save clean, editable asset library with named collections and no baked transforms.
for root in [sar,ult,crate,bar,bags,target,cone]:
    c=bpy.data.collections.new(root.name); bpy.context.scene.collection.children.link(c)
    for o in [root]+list(root.children):
        for old in list(o.users_collection):old.objects.unlink(o)
        c.objects.link(o)
    root.hide_render=True
    for o in root.children:o.hide_render=True
bpy.context.scene.unit_settings.system='METRIC'
bpy.context.scene.render.engine='CYCLES'; bpy.context.scene.cycles.samples=32
bpy.context.scene.world.color=(.16,.16,.16)
bpy.context.scene.view_settings.view_transform='AgX'
# Spread editable sources across the Blender workspace for immediate inspection.
for i,root in enumerate([sar,ult,crate,bar,bags,target,cone]):root.location.x=i*2.2
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=3
            area.spaces.active.region_3d.view_location=(0,0,.1)
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'blender/sg-field-kit.blend'))
for root in [sar,ult,crate,bar,bags,target,cone]:root.location.x=0

# Individual studio renders, also used by the Three.js asset browser.
studio=bpy.data.collections.new('Studio'); bpy.context.scene.collection.children.link(studio)
ROOT=None; PART='studio'; objects=[]
floor=box('Studio floor',(0,0,-.03),(200,200,.05),mat('Studio slate',(.045,.06,.067)),0)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size in [((3,-4,5),650,4),((-3,1,3),500,3),((0,4,4),700,3)]:
    bpy.ops.object.light_add(type='AREA',location=pos); light=bpy.context.object; light.data.energy=power; light.data.shape='DISK'; light.data.size=size; aim(light,(0,0,.3))
bpy.ops.object.camera_add(); cam=bpy.context.object; bpy.context.scene.camera=cam; cam.data.type='ORTHO'
bpy.context.scene.render.resolution_x=1400; bpy.context.scene.render.resolution_y=1000; bpy.context.scene.render.resolution_percentage=100
for asset,root in zip(catalog,[sar,ult,crate,bar,bags,target,cone]):
    root.hide_render=False
    for o in root.children:o.hide_render=False
    if asset['category']=='Weapon':
        floor.hide_render=True; cam.location=(1.15,.8,.64); center=(0,0,.13); cam.data.ortho_scale=1.18 if root==sar else 1.5
    else:
        floor.hide_render=False; center=(0,0,asset['dimensions'][1]/2); cam.location=(2.6,-3.4,2.3); cam.data.ortho_scale=max(asset['dimensions'])*1.65
    aim(cam,center); bpy.context.scene.render.filepath=str(BASE/'renders'/f"{asset['id']}.png"); bpy.ops.render.render(write_still=True)
    root.hide_render=True
    for o in root.children:o.hide_render=True
print('ASSET PACK COMPLETE',json.dumps(catalog))
