# Astro räumt auf – Bergbau-Boje am Rand des Asteroidenfelds (Teil 13, T13-3): modelle/boje.glb
# Aufruf: python3 werkstatt/boje.py -- modelle/boje.glb   (Python mit dem Modul bpy, 10 s)
# Sprungziel und Ladepunkt: achteckiger Rumpf, Ladering mit vier Haltegriffen, Gittermast mit Schüssel und Leuchtfeuer, zwei Solarflügel, vier Steuerdüsen. Höhe rund 13 m, Mitte des Rumpfs im Ursprung.
# Ein Netz je Stufe (boje_LOD0/1). Materialnamen → js/asteroiden.js: container_boje, haut_hell, metall_boje, haut_dunkel, haut_solar, leucht_amber, leucht_tuerkis. Eckfarbe R = Verdeckung.
import bpy, bmesh, sys, math, os
from mathutils import Vector as V, Matrix as M
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
NAMEN = ('container_boje', 'haut_hell', 'metall_boje', 'haut_dunkel', 'haut_solar', 'leucht_amber', 'leucht_tuerkis'); MAT = {n: bpy.data.materials.new(n) for n in NAMEN}
T = {n: bmesh.new() for n in NAMEN}; PI = math.pi; R = lambda w, a: M.Rotation(w, 4, a); L = lambda *p: M.Translation(V(p))
def kasten(m, lage, x, y, z): bmesh.ops.create_cube(T[m], size=1, matrix=lage @ M.Diagonal((x, y, z, 1)))
def rohr(m, lage, r, l, n=16, r2=None, zu=True): bmesh.ops.create_cone(T[m], cap_ends=zu, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=l, matrix=lage)
def stab(m, a, b, r, n=8): a, b = V(a), V(b); d = b - a; rohr(m, M.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), r, d.length, n)
def ring(m, z, r, dick, n=64, k=12, hoch=1.0):
    bm = T[m]; v = [[bm.verts.new(((r + dick * math.cos(b)) * math.cos(a), (r + dick * math.cos(b)) * math.sin(a), z + dick * hoch * math.sin(b))) for b in [j / k * 2 * PI for j in range(k)]] for a in [i / n * 2 * PI for i in range(n)]]
    for i in range(n):
        for j in range(k): bm.faces.new((v[i][j], v[(i + 1) % n][j], v[(i + 1) % n][(j + 1) % k], v[i][(j + 1) % k]))

# Rumpf: Achteck mit abgesetzten Platten, oben und unten verjüngt
A8 = PI / 8
rohr('haut_dunkel', R(A8, 'Z'), 1.18, 3.0, 8); rohr('container_boje', L(0, 0, 1.72) @ R(A8, 'Z'), 1.24, .5, 8, .82); rohr('container_boje', L(0, 0, -1.72) @ R(A8, 'Z'), .82, .5, 8, 1.24)
for z in (-1.40, 1.40): rohr('metall_boje', L(0, 0, z) @ R(A8, 'Z'), 1.32, .10, 8)
for i in range(8):
    D = R(i * PI / 4, 'Z'); w = 1.18 * math.cos(PI / 8)
    kasten('container_boje' if i % 2 else 'haut_hell', D @ L(w + .035, 0, .62), .09, .82, 1.30); kasten('haut_hell' if i % 2 else 'container_boje', D @ L(w + .035, 0, -.72), .09, .82, 1.18)
    kasten('haut_dunkel', D @ L(w + .085, 0, -.72), .02, .56, .80)
    if i % 2 == 0:
        kasten('leucht_tuerkis', D @ L(w + .10, 0, -.42), .02, .42, .05); [kasten('metall_boje', D @ L(w + .10, -.20 + j * .10, -.82), .03, .045, .42) for j in range(5)]
    else:
        kasten('metall_boje', D @ L(w + .11, 0, -.72), .04, .30, .30); stab('metall_boje', D @ V((w + .2, -.24, -1.05)), D @ V((w + .2, .24, -1.05)), .022); [stab('metall_boje', D @ V((w + .05, y, -1.05)), D @ V((w + .2, y, -1.05)), .022) for y in (-.24, .24)]
    for y in (-.33, .33):
        for z in (.08, 1.16): rohr('metall_boje', D @ L(w + .085, y, z) @ R(PI / 2, 'Y'), .028, .03, 8)
    kasten('haut_dunkel', D @ R(A8, 'Z') @ L(1.20, 0, 0), .10, .14, 2.9)
# Tanks und Steuerdüsen unten
rohr('haut_dunkel', L(0, 0, -2.35), .70, .9, 16); rohr('metall_boje', L(0, 0, -2.86), .86, .12, 16)
for i in range(4):
    D = R(i * PI / 2 + PI / 4, 'Z'); rohr('haut_hell', D @ L(.86, 0, -2.40), .30, 1.0, 20); [bmesh.ops.create_uvsphere(T['haut_hell'], u_segments=20, v_segments=10, radius=.30, matrix=D @ L(.86, 0, z)) for z in (-2.9, -1.9)]; rohr('metall_boje', D @ L(.86, 0, -2.40), .315, .08, 20)
    rohr('metall_boje', D @ L(.45, 0, -3.18), .24, .42, 18, .12, False); rohr('haut_dunkel', D @ L(.45, 0, -3.12), .20, .30, 18, .10)
stab('metall_boje', (0, 0, -2.9), (0, 0, -4.4), .07); kasten('haut_dunkel', L(0, 0, -4.45), .22, .22, .30); kasten('leucht_amber', L(0, 0, -4.64), .12, .12, .08)
# Ladering mit Speichen, Griffen und Leuchtband
RR = 3.3; ring('haut_dunkel', 0, RR, .17, 72, 12); ring('container_boje', 0, RR + .10, .15, 72, 10, .8); ring('leucht_tuerkis', .17, RR - .05, .035, 72, 6); ring('leucht_tuerkis', -.17, RR - .05, .035, 72, 6)
for i in range(12): D = R(i * PI / 6 + PI / 12, 'Z'); kasten('metall_boje', D @ L(RR + .04, 0, 0), .44, .16, .42)
for i in range(4):
    D = R(i * PI / 2 + PI / 4, 'Z'); [stab('metall_boje', D @ V((1.1, y, z)), D @ V((RR - .1, y * .45, 0)), .05, 10) for y, z in ((0, .75), (-.3, -.55), (.3, -.55))]; stab('haut_dunkel', D @ V((1.1, .12, .3)), D @ V((RR - .2, .10, .06)), .03)
    kasten('container_boje', D @ L(RR + .42, 0, 0), .46, .95, .60); kasten('haut_dunkel', D @ L(RR + .66, 0, .02), .05, .72, .38); kasten('leucht_amber', D @ L(RR + .69, 0, .13), .02, .50, .05); [stab('metall_boje', D @ V((RR + .80, y, -.10)), D @ V((RR + .60, y, -.10)), .02) for y in (-.26, .26)]; stab('metall_boje', D @ V((RR + .80, -.30, -.10)), D @ V((RR + .80, .30, -.10)), .028)
# Gittermast, Schüssel, Leuchtfeuer
def e(k, z, r): return (r * math.cos(k * 2 * PI / 3 + .4), r * math.sin(k * 2 * PI / 3 + .4), z)
for s in range(6):
    z0, z1 = 1.95 + s * .85, 2.80 + s * .85; r0, r1 = .55 - s * .055, .55 - (s + 1) * .055
    for k in range(3): stab('metall_boje', e(k, z0, r0), e(k, z1, r1), .045); stab('metall_boje', e(k, z1, r1), e(k + 1, z1, r1), .028); stab('metall_boje', e(k, z0, r0), e(k + 1, z1, r1), .024)
rohr('haut_dunkel', L(0, 0, 7.15), .30, .18, 16); rohr('leucht_amber', L(0, 0, 7.42), .15, .36, 16); [stab('metall_boje', (.24 * math.cos(a), .24 * math.sin(a), 7.2), (.24 * math.cos(a), .24 * math.sin(a), 7.72), .018) for a in [k * PI / 3 for k in range(6)]]; rohr('container_boje', L(0, 0, 7.78), .30, .10, 16, .20)
SCH = L(.45, 0, 4.7) @ R(1.15, 'Y'); prof = [(1.15 * i / 9, .36 * (i / 9) ** 2) for i in range(10)]
for m, dz, um in (('haut_hell', 0, 1), ('haut_dunkel', -.03, -1)):
    bm = T[m]; v = [[bm.verts.new(SCH @ V((r * math.cos(a), r * math.sin(a), z + dz))) for a in [j / 36 * 2 * PI for j in range(36)]] for r, z in prof[1:]]; c = bm.verts.new(SCH @ V((0, 0, dz)))
    for j in range(36):
        f = (c, v[0][j], v[0][(j + 1) % 36]); bm.faces.new(f[::um])
        for i in range(8): f = (v[i][j], v[i + 1][j], v[i + 1][(j + 1) % 36], v[i][(j + 1) % 36]); bm.faces.new(f[::um])
for k in range(3): a = k * 2 * PI / 3; stab('metall_boje', SCH @ V((1.02 * math.cos(a), 1.02 * math.sin(a), .29)), SCH @ V((0, 0, .95)), .016)
rohr('haut_dunkel', SCH @ L(0, 0, .95), .10, .20, 12); stab('metall_boje', (.1, 0, 4.6), SCH @ V((0, 0, -.05)), .07); kasten('haut_dunkel', L(-.42, 0, 3.6), .34, .5, .7); kasten('leucht_tuerkis', L(-.60, 0, 3.78), .02, .28, .05)
for x, y in ((.3, .3), (-.3, .28)): stab('metall_boje', (x * .4, y * .4, 6.4), (x * 2.2, y * 2.2, 7.7), .014)
# Solarflügel: je zwei Felder mit Rahmen und Streben
for s in (-1, 1):
    stab('metall_boje', (0, s * 1.05, 1.15), (0, s * 7.1, 1.15), .07, 12); rohr('haut_dunkel', L(0, s * 1.45, 1.15) @ R(PI / 2, 'X'), .17, .46, 16)
    N = L(0, 0, 1.15) @ R(.62, 'Y')
    for k in range(2):
        y = s * (3.05 + k * 2.75); kasten('haut_solar', N @ L(0, y, .06), 2.3, 2.5, .03); kasten('haut_dunkel', N @ L(0, y, .025), 2.36, 2.56, .035)
        for x in (-1.18, 1.18): kasten('metall_boje', N @ L(x, y, .05), .06, 2.62, .09)
        for q in (-1.28, 1.28): kasten('metall_boje', N @ L(0, y + q, .05), 2.42, .06, .09)
        for x in (-.6, .6): stab('metall_boje', N @ V((x, y - 1.2, -.02)), N @ V((x * .1, y, -.12)), .02); stab('metall_boje', N @ V((x, y + 1.2, -.02)), N @ V((x * .1, y, -.12)), .02)

# zwei Stufen: LOD0 mit gebrochenen Kanten, LOD1 roh
def bauen(stufe):
    obj = []
    for n, bm in T.items():
        b = bm.copy(); me = bpy.data.meshes.new(n); b.normal_update(); b.to_mesh(me); b.free(); o = bpy.data.objects.new(f'{n}-{stufe}', me); bpy.context.collection.objects.link(o); me.materials.append(MAT[n]); obj.append(o)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        if stufe == 0 and not n.startswith('leucht'):
            k = o.modifiers.new('k', 'BEVEL'); k.width = .014; k.segments = 1; k.limit_method = 'ANGLE'; k.angle_limit = .7; bpy.ops.object.shade_smooth(); g = o.modifiers.new('g', 'WEIGHTED_NORMAL'); g.keep_sharp = True; [bpy.ops.object.modifier_apply(modifier=x) for x in ('k', 'g')]
        else: bpy.ops.object.shade_smooth_by_angle(angle=.6)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obj]; bpy.context.view_layer.objects.active = obj[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = f'boje_LOD{stufe}'; return o
def verdeckung(o, n=26):
    me = o.data; baum = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [p.vertices[:] for p in me.polygons]); f = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); ri = [V((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i in range(n) for z in [1 - 2 * (i + .5) / n]]
    for v in me.vertices:
        t = s = 0
        for d in ri:
            c = d.dot(v.normal)
            if c <= .05: continue
            s += c; h = baum.ray_cast(v.co + v.normal * .012, d, 1.6)
            if h[0]: t += c * (1 - h[3] / 1.6) ** .5
        a = 1 - .85 * t / max(s, 1e-3); f.data[v.index].color = (a, a, a, 1)
for s in (0, 1): o = bauen(s); verdeckung(o); print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'Dreiecke')
ziel = sys.argv[sys.argv.index('--') + 1]
for o in bpy.data.objects: o.data.color_attributes.active_color_index = 0; o.data.color_attributes.render_color_index = 0
bpy.ops.export_scene.gltf(filepath=ziel, export_format='GLB', export_yup=True, export_apply=False, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False); print(ziel, os.path.getsize(ziel) // 1024, 'KB')
