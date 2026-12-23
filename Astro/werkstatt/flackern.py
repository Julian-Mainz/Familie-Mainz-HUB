# Astro räumt auf – Modell-Werkstatt: sucht im Innenraum eines Schiffs Flächen verschiedener Farbe, die in derselben Ebene liegen (sie flackern im Spiel)
# Aufruf: blender -b -P Astro/werkstatt/flackern.py -- Astro/modelle/si-l3.glb raum.json      raum.json = {"boeden": …, "fest": …} aus js/daten/schiffsraeume.js
# Geprüft wird nur, was man aus Augenhöhe von den begehbaren Flächen aus sieht. Einzelne Treffer an Fugen und Kanten sind normal, Häufungen nicht.
import bpy,sys,json,math,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:];name=a[0];D=json.load(open(a[1]));tol=float(a[2]) if len(a)>2 else .0008
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=name)
V=[];F=[];M=[]
for o in bpy.data.objects:
    if o.type!='MESH' or 'WUERFEL' in o.name or 'TUER_' in o.name: continue
    m=o.data;w=o.matrix_world;k=len(V)
    for v in m.vertices: p=w@v.co;V.append(Vector((p.x,p.z,-p.y)))   # zurück auf y oben
    for f in m.polygons: F.append([k+i for i in f.vertices]);M.append(m.materials[f.material_index].name.split('.')[0])
T=BVHTree.FromPolygons(V,F);eyes=[]
for B in D['boeden']:
    r=B['r'];nx=max(1,round((r[2]-r[0])/.9));nz=max(1,round((r[3]-r[1])/.9))
    for i in range(nx):
        for j in range(nz):
            x=r[0]+(i+.5)*(r[2]-r[0])/nx;tz=(j+.5)/nz;z=r[1]+tz*(r[3]-r[1]);y=B['y'] if not isinstance(B['y'],list) else B['y'][0]+(B['y'][1]-B['y'][0])*tz
            if any(f[0]<=x<=f[2] and f[1]<=z<=f[3] and f[4]-.2<=y<f[5] for f in D['fest']): continue
            eyes.append(Vector((x,y+1.62,z)))
C={};t=time.time()
S=1.1
for e in eyes:
    p=-80
    while p<=80:
        cp,sp=math.cos(math.radians(p)),math.sin(math.radians(p));n=int(360*cp/S)
        for k in range(n):
            w=2*math.pi*k/n;d=Vector((math.cos(w)*cp,sp,math.sin(w)*cp));h,no,i,s=T.ray_cast(e,d)
            if h is None: continue
            if no.dot(d)>-.12: continue
            for h2,n2,i2,s2 in T.find_nearest_range(h,tol):
                if M[i2]==M[i] or n2.dot(no)<.98: continue
                key=(round(h.x*4)/4,round(h.y*4)/4,round(h.z*4)/4,*sorted((M[i],M[i2])));C[key]=C.get(key,0)+1;break
        p+=S
print('AUGEN',len(eyes),'ZEIT',round(time.time()-t))
for k,v in sorted(C.items(),key=lambda q:-q[1])[:25]: print('FLACKERT',v,k)
print('SUMME',name,sum(C.values()),len(C))
