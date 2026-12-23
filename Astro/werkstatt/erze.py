# Astro räumt auf – Erzbrocken und Erzkiste (Teil 13, T13-3): modelle/erze.glb
# Aufruf: blender -b -P werkstatt/erze.py -- modelle/erze.glb   (oder mit dem Python-Paket bpy: python3 werkstatt/erze.py -- modelle/erze.glb)
# Je Erz drei Brocken (<erz>_0.._2) mit zwei Stufen (_LOD0, _LOD1), etwa 1 m groß, der Fuß steckt bei 0 im Fels, sie wachsen nach oben (im Spiel +y).
#   eisen = nierige Knollen     kupfer = gewachsenes, löchriges Metall     titan = ineinander steckende Tafeln     platin = verwachsene Würfel     helium = lange Eiskristalle
# Dazu geroell_0.._2 (loser Stein am Fuß). Eckfarben: Rot = Verdeckung, Grün = Höhe über dem Fuß (0..1), Blau = Zufall je Kristall. Keine UVs, das Material kommt aus js/felslook.js.
# kiste_LOD0/1 = Erzkiste 1,1 × 0,8 × 0,8 m, offen; Materialien heißen kiste_rahmen, kiste_blech, kiste_dunkel, leucht_kiste
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
R = random.Random(7); V = Vector
def objekt(name, bm): m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def aktiv(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, art, **k):
    m = o.modifiers.new(art, art)
    for a, b in k.items(): setattr(m, a, b)
    aktiv(o); bpy.ops.object.modifier_apply(modifier=m.name)
def dreiecke(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def richtung(neig, dreh): return V((math.sin(neig) * math.cos(dreh), math.sin(neig) * math.sin(dreh), math.cos(neig)))

def farben(o, wuerfel=None, hoch=1.0):                                       # Verdeckung (28 Strahlen je Ecke, mit Boden), Höhe, Zufall je Teil
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); baum = BVHTree.FromBMesh(bm); bm.free(); c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); strahlen = [richtung(math.acos(1 - (i + .5) / 28), i * 2.39996) for i in range(28)]
    teil = list(range(len(me.vertices)))                                     # zusammenhängende Teile
    def w(i):
        while teil[i] != i: teil[i] = teil[teil[i]]; i = teil[i]
        return i
    for e in me.edges: a, b = w(e.vertices[0]), w(e.vertices[1]); teil[a] = b
    rnd = {}; hell = []
    for v in me.vertices:
        n = v.normal; M = n.to_track_quat('Z', 'Y').to_matrix(); p = v.co + n * .012; frei = 0
        for s in strahlen: d = M @ s; t = baum.ray_cast(p, d, .9)[3]; tb = -p.z / d.z if d.z < -.05 and p.z > 0 else None; t = min(x for x in (t, tb, .9) if x is not None); frei += min(1, t / .55)
        hell.append(max(.12, min(1, frei / 28)))
    for l in me.loops: i = l.vertex_index; k = w(i); c.data[l.index].color = (hell[i], max(0, min(1, me.vertices[i].co.z / hoch)), rnd.setdefault(k, R.random()), 1)
def fertig(o, name, viele, wenige):                                          # zwei Stufen
    hoch = max(v.co.z for v in o.data.vertices); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get('erz') or bpy.data.materials.new('erz'))
    for st, ziel in ((0, viele), (1, wenige)):
        q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); q.name = f'{name}_LOD{st}'; q.data.name = q.name
        if dreiecke(q) > ziel: mod(q, 'DECIMATE', ratio=ziel / dreiecke(q))
        farben(q, hoch=hoch); print(q.name, dreiecke(q))
    bpy.data.objects.remove(o)
def verschmelzen(bm, name, fein, glatt=2):
    o = objekt(name, bm); mod(o, 'REMESH', mode='VOXEL', voxel_size=fein); mod(o, 'SMOOTH', factor=.5, iterations=glatt); return o
def kugel(bm, p, r, stufe=3, s=(1, 1, 1)): bmesh.ops.create_icosphere(bm, subdivisions=stufe, radius=1, matrix=Matrix.Translation(p) @ Matrix.Diagonal((r * s[0], r * s[1], r * s[2], 1)))

def eisen(k):
    bm = bmesh.new(); kerne = [(V((0, 0, .18)), .46)] + [(richtung(R.uniform(.2, 1.25), a * 2.1 + R.random()) * R.uniform(.28, .5), R.uniform(.24, .38)) for a in range(5)]
    for p, r in kerne:
        kugel(bm, p, r * .93)
        for i in range(34):                                                  # Knollen auf Knollen, das gibt die Nierenform
            d = richtung(math.acos(1 - 2 * (i + .5) / 34), i * 2.39996 + k); q = r * R.uniform(.20, .38); kugel(bm, p + d * (r - q * .45), q, 2)
    o = verschmelzen(bm, 'e', .024, 2); fertig(o, f'eisen_{k}', 5200, 620)

def kupfer(k):
    bm = bmesh.new(); kugel(bm, V((0, 0, .12)), .36, 3, (1.1, 1, .8))
    for a in range(8):                                                       # Äste, die sich verzweigen
        d = richtung(R.uniform(.1, 1.2), a * .85 + R.random()); p = V((0, 0, .1)); r = R.uniform(.17, .24)
        for i in range(11):
            kugel(bm, p, r, 2); p = p + d * r * .55; d = (d + V((R.gauss(0, .3), R.gauss(0, .3), R.gauss(.06, .25)))).normalized(); r *= .93
            if R.random() < .5: kugel(bm, p + V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() * r, r * .5, 2)
    o = verschmelzen(bm, 'k', .026, 1)
    for v in o.data.vertices: n = v.normal; v.co += n * (noise.noise(v.co * 7 + V((k * 9, 0, 0))) * .045 + noise.noise(v.co * 19) * .02 - max(0, noise.noise(v.co * 11 + V((3, 0, k)))) * .05)
    fertig(o, f'kupfer_{k}', 5600, 700)

def prisma(bm, ecken, r, h, M, spitze=0, kipp=0, unrund=.12):               # Kristall: Vieleck nach oben, wahlweise mit Spitze
    w0 = R.random() * 6; ra = [r * R.uniform(1 - unrund, 1 + unrund) for _ in range(ecken)]; ring = lambda z, f, s: [bm.verts.new(M @ V((math.cos(w0 + i * 2 * math.pi / ecken) * ra[i] * f, math.sin(w0 + i * 2 * math.pi / ecken) * ra[i] * f, z + s * math.cos(w0 + i * 2 * math.pi / ecken)))) for i in range(ecken)]
    a = ring(-.25 * h, 1.0, 0); b = ring(h * (1 - spitze), .97, kipp * r); bm.faces.new(a[::-1])
    for i in range(ecken): bm.faces.new((a[i], a[(i + 1) % ecken], b[(i + 1) % ecken], b[i]))
    if spitze: s = bm.verts.new(M @ V((R.uniform(-.25, .25) * r, R.uniform(-.25, .25) * r, h))); [bm.faces.new((b[i], b[(i + 1) % ecken], s)) for i in range(ecken)]
    else: bm.faces.new(b)
def kristalle(bm, name, fase, wenige):                                       # Kanten gebrochen, Flächen bleiben eben
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = objekt(name, bm); grob = o.copy(); grob.data = o.data.copy(); bpy.context.collection.objects.link(grob); hoch = max(v.co.z for v in o.data.vertices)
    mod(o, 'BEVEL', width=fase, segments=1, limit_method='ANGLE', angle_limit=.5); mat = bpy.data.materials.get('erz') or bpy.data.materials.new('erz')
    for st, q in ((0, o), (1, grob)):
        q.name = q.data.name = f'{name}_LOD{st}'; q.data.materials.append(mat); aktiv(q)
        if st == 0: bpy.ops.object.shade_smooth(); mod(q, 'WEIGHTED_NORMAL', keep_sharp=True, weight=100)
        else: bpy.ops.object.shade_flat()
        farben(q, hoch=hoch); print(q.name, dreiecke(q))
def lage(p, d, w=0): return Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(w, 4, 'Z')

def titan(k):                                                                # Tafeln: flach, sechseckig, wie ein Buch gestapelt und gekreuzt
    bm = bmesh.new()
    for a in range(7):
        d = richtung(R.uniform(.9, 1.5), a * 2.4 + R.random()); r = R.uniform(.30, .56); p = V((R.gauss(0, .17), R.gauss(0, .17), R.uniform(.05, .42)))
        for i in range(R.randint(2, 4)): prisma(bm, 6, r * R.uniform(.72, 1.05), R.uniform(.045, .10), lage(p + d * i * .085 + V((R.gauss(0, .035), R.gauss(0, .035), R.gauss(0, .035))), d, R.uniform(-.15, .15)), 0, 0, .16)
    kristalle(bm, f'titan_{k}', .010, 300)
def platin(k):                                                               # Würfel in Würfeln, mit Stufen
    bm = bmesh.new()
    for a in range(15):
        s = R.uniform(.15, .46) * (1 if a > 3 else 1.25); p = richtung(R.uniform(0, 1.35), a * 2.4) * R.uniform(.05, .45); M = lage(p + V((0, 0, .12)), richtung(R.uniform(0, .9), R.random() * 6), R.random() * 6)
        bmesh.ops.create_cube(bm, size=1, matrix=M @ Matrix.Diagonal((s, s * R.uniform(.85, 1.1), s * R.uniform(.85, 1.15), 1)))
        for q in range(2): e = s * R.uniform(.3, .62); bmesh.ops.create_cube(bm, size=1, matrix=M @ Matrix.Translation(V([R.choice((-1, 1)) * (s - e * .72) / 2 if i != q else (s * .5 + e * .02) for i in range(3)])) @ Matrix.Diagonal((e, e, e, 1)))
    kristalle(bm, f'platin_{k}', .012, 300)
def helium(k):                                                               # lange Säulen, die auseinanderstreben
    bm = bmesh.new()
    for a in range(17):
        n = a / 17; d = richtung(.08 + n * 1.15 + R.uniform(-.1, .1), a * 2.39996 + R.random() * .5); l = (1.25 - n * .75) * R.uniform(.75, 1.1); prisma(bm, 6, R.uniform(.055, .13) * (1.25 - n * .5), l, lage(V((d.x * .16, d.y * .16, 0)), d, R.random()), R.uniform(.14, .26), .3, .2)
    kristalle(bm, f'helium_{k}', .006, 260)
def geroell(k):
    bm = bmesh.new()
    for a in range(13):
        w = a * 2.39996 + R.random(); q = R.uniform(.5, .95); s = R.uniform(.10, .30); pts = [(V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() * R.uniform(.7, 1)) for _ in range(16)]; M = Matrix.Translation(V((math.cos(w) * q, math.sin(w) * q, s * .15))) @ Matrix.Diagonal((s, s * R.uniform(.7, 1.1), s * R.uniform(.55, .9), 1))
        vs = [bm.verts.new(M @ p) for p in pts]; aus = bmesh.ops.convex_hull(bm, input=vs); bmesh.ops.delete(bm, geom=[v for v in vs if v.is_valid and not v.link_faces], context='VERTS')
    kristalle(bm, f'geroell_{k}', .012, 200)

for k in range(3): eisen(k); kupfer(k); titan(k); platin(k); helium(k); geroell(k)

# ---------- Erzkiste ----------
def kiste():
    M = {n: bpy.data.materials.new(n) for n in ('kiste_rahmen', 'kiste_blech', 'kiste_dunkel', 'leucht_kiste')}; X, Y, Z = 1.1, .8, .8; teile = {n: bmesh.new() for n in M}
    def q(m, x, y, z, w, d, h, rot=None): T = Matrix.Translation(V((x, y, z))); teile[m] and bmesh.ops.create_cube(teile[m], size=1, matrix=(T @ rot if rot else T) @ Matrix.Diagonal((w, d, h, 1)))
    def zyl(m, x, y, z, r, l, achse, n=14): bmesh.ops.create_cone(teile[m], cap_ends=True, segments=n, radius1=r, radius2=r, depth=l, matrix=Matrix.Translation(V((x, y, z))) @ (Matrix.Rotation(math.pi / 2, 4, {'x': 'Y', 'y': 'X'}[achse]) if achse != 'z' else Matrix.Identity(4)))
    for sx in (-1, 1):
        for sy in (-1, 1): q('kiste_rahmen', sx * (X / 2 - .035), sy * (Y / 2 - .035), Z / 2, .07, .07, Z); [q('kiste_dunkel', sx * (X / 2 - .045), sy * (Y / 2 - .045), z, .13, .13, .10) for z in (.05, Z - .05)]
        for z in (.045, Z - .035): q('kiste_rahmen', sx * (X / 2 - .035), 0, z, .06, Y - .1, .06)
        q('kiste_blech', sx * (X / 2 - .05), 0, Z / 2, .022, Y - .12, Z - .1); [q('kiste_blech', sx * (X / 2 - .036), y, Z / 2, .022, .05, Z - .16) for y in (-.2, 0, .2)]
        zyl('kiste_dunkel', sx * (X / 2 + .045), 0, .56, .016, .30, 'y'); [q('kiste_dunkel', sx * (X / 2 + .015), y, .56, .07, .03, .05) for y in (-.15, .15)]
    for sy in (-1, 1):
        for z in (.045, Z - .035): q('kiste_rahmen', 0, sy * (Y / 2 - .035), z, X - .1, .06, .06)
        q('kiste_blech', 0, sy * (Y / 2 - .05), Z / 2, X - .12, .022, Z - .1); [q('kiste_blech', x, sy * (Y / 2 - .036), Z / 2, .055, .022, Z - .16) for x in (-.38, .38)]
        q('kiste_dunkel', 0, sy * (Y / 2 - .032), .42, .50, .03, .30); q('leucht_kiste', 0, sy * (Y / 2 - .014), .31, .40, .008, .035)
        for x in (-.21, .21): zyl('kiste_rahmen', x, sy * (Y / 2 - .014), .53, .012, .012, 'y', 8)
    q('kiste_blech', 0, 0, .05, X - .1, Y - .1, .03)
    for x in (-.32, .32): q('kiste_dunkel', x, 0, -.005, .12, Y - .2, .05); zyl('kiste_dunkel', x, 0, -.035, .075, .05, 'z'); zyl('leucht_kiste', x, 0, -.06, .05, .012, 'z')
    for st in (0, 1):
        for n, bm in teile.items():
            b = bm.copy(); o = objekt(f'kiste-{n}_{st}', b); o.data.materials.append(M[n])
            if st == 0 and not n.startswith('leucht'): mod(o, 'BEVEL', width=.007, segments=2, limit_method='ANGLE', angle_limit=.6); aktiv(o); bpy.ops.object.shade_smooth(); mod(o, 'WEIGHTED_NORMAL', keep_sharp=True, weight=100)
        l = [o for o in bpy.data.objects if o.name.startswith('kiste-') and o.name.endswith(f'_{st}')]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = f'kiste_LOD{st}'; farben(o, hoch=Z); print(o.name, dreiecke(o))
kiste()
ziel = sys.argv[sys.argv.index('--') + 1]
for o in bpy.data.objects: o.data.color_attributes.active_color_index = 0; o.data.color_attributes.render_color_index = 0
bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', export_yup=True, export_apply=False, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
import os; print(ziel, os.path.getsize(ziel) // 1024, 'KB')
