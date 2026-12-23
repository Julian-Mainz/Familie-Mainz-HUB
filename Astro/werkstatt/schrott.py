# Astro räumt auf – Kleinteile und Schrottklumpen (Teil 11)
# Aufruf: blender -b -P Astro/werkstatt/schrott.py -- Astro/modelle/schrott.glb
# Von jeder Form fliegen Tausende gleichzeitig (js/world.js, Instanzen): Stufe 0 höchstens rund 500 Dreiecke, Stufe 1 rund 100, Stufe 2 bis 20,
# und immer nur EIN Material je Form (Unterschiede stecken in den Eckfarben). Das Spiel färbt jedes Stück zusätzlich ein, deshalb sind die Farben hier hell.
# Gebaut wird zehnfach vergrößert, damit die Bausteine ihre Kleinteile nicht weglassen; gespeichert in Einheitsgröße (längste Seite etwa 1).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from truemmer import *
K = lambda f: 'k.' + f
X, Y, Zr = (lambda a: Matrix.Rotation(a, 4, 'X')), (lambda a: Matrix.Rotation(a, 4, 'Y')), (lambda a: Matrix.Rotation(a, 4, 'Z'))
T = lambda x, y, z: Matrix.Translation((x, y, z))
def roh(b, mat, r1, r2, l, M=None, seg=6, deckel=True, fase=0):   # Zylinder mit genau seg Seiten
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=deckel, segments=seg, radius1=r1, radius2=r2, depth=l)
    if fase and not b.stufe: b.kanten_fasen(bm, fase, 40)
    b._rein(mat, bm, M)
def ring_(b, mat, prof, seg, M=None):                             # Drehkörper mit genau seg Seiten
    bm = bmesh.new(); rr = [[bm.verts.new(zyl(max(r, 1e-3), 2 * PI * i / seg, z)) for i in range(seg)] for r, z in prof]
    for p, q in zip(rr, rr[1:]):
        for i in range(seg): j = (i + 1) % seg; bm.faces.new((p[i], p[j], q[j], q[i]))
    b._rein(mat, bm, M)
def quader(b, mat, g, M=None, fase=0.):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts)
    if fase and not b.stufe: b.kanten_fasen(bm, fase)
    b._rein(mat, bm, M)
def draht(b, mat, pts, r, seg, n):
    s = b.stufe; b.stufe = 0; schlauch(b, mat, pts, r, seg, n); b.stufe = s

def bolzen(b):                                                    # Sechskantschraube mit Gewinde, Scheibe, etwas Rost am Schaft
    s = b.stufe; seg = (9, 6, 4)[s]
    if s == 2: roh(b, K('hell'), 1.9, 1.9, 9, T(0, 0, -.6), 3, False); roh(b, K('hell'), 4.2, 4.2, 2.5, T(0, 0, 4.7), 4); return
    roh(b, K('weiss'), 4.2, 4.2, 2.5, T(0, 0, 4.9), 6, True, .35); 
    if s == 0: roh(b, K('hell'), 5, 5, .5, T(0, 0, 3.4), 10); roh(b, K('dunkel'), 1.8, 1.3, .5, T(0, 0, 6.05), 6)
    n = 6 if s == 0 else 1; prof = [(.2, -5.2), (1.3, -5.2), (1.8, -4.7)]
    if s == 0:
        for i in range(n): z = -4.6 + i * .95; prof += [(2.05, z + .3), (1.65, z + .75)]
    prof += [(1.85, 1.4), (1.85, 3.2)]; ring_(b, K('grau'), prof, seg)
def mutter(b):
    s = b.stufe; seg = 6 if s else 12
    if s == 2: ring_(b, K('hell'), [(5, -1.6), (5, 1.6), (2.4, 1.6), (2.4, -1.6), (5, -1.6)], 3); return
    out = [zyl(5, i * PI / 3, 0) for i in range(6)]; bm = bmesh.new(); f = .5 if s == 0 else 0
    def sechs(r, i): a = 2 * PI * i / seg; k = math.cos(PI / 6) / math.cos((a % (PI / 3)) - PI / 6); return r * k, a
    prof = [(2.5, -1.7, 0), (4.4, -1.7, 1), (5, -1.7 + f, 1), (5, 1.7 - f, 1), (4.4, 1.7, 1), (2.5, 1.7, 0)] if s == 0 else [(2.5, -1.7, 0), (5, -1.7, 1), (5, 1.7, 1), (2.5, 1.7, 0)]
    if s == 0: prof += [(2.15, 1.2, 0), (2.5, .8, 0), (2.15, .4, 0), (2.5, 0, 0), (2.15, -.4, 0), (2.5, -.8, 0), (2.15, -1.2, 0)]
    prof.append(prof[0]); rr = []
    for r, z, h in prof: rr.append([bm.verts.new(zyl(*(sechs(r, i) if h else (r, 2 * PI * i / seg)), z)) for i in range(seg)])
    for p, q in zip(rr, rr[1:]):
        for i in range(seg): j = (i + 1) % seg; bm.faces.new((p[i], p[j], q[j], q[i]))
    b._rein(K('weiss'), bm)
def winkel(b):                                                    # Haltewinkel mit Löchern, Verstärkung und abgebrochener Ecke
    s = b.stufe
    if s == 2: quader(b, K('hell'), (9, 3.4, 1.2), T(0, 0, -3)); quader(b, K('hell'), (1.2, 3.4, 7), T(-4, 0, .5)); return
    quader(b, K('weiss'), (10, 3.8, 1), T(0, 0, -3.6), .22); quader(b, K('weiss'), (1, 3.8, 7.6), T(-4.5, 0, .6), .22)
    b.platte(K('hell'), [(-4, -3.2), (1.6, -3.2), (-4, 2.2)], .5, (0, 0, 0), (PI / 2, 0, 0), .1)
    if s == 0:
        for x in (.8, 3.4): ring_(b, K('schwarz'), [(.75, 0), (.1, .02)], 8, T(x, 0, -3.09)); ring_(b, K('blank'), [(1.1, 0), (1.05, .12), (.75, .1)], 8, T(x, 0, -3.09))
        for z in (1.4, 3.2): ring_(b, K('schwarz'), [(.6, 0), (.1, .02)], 8, T(-3.99, 0, z) @ Y(PI / 2))
        roh(b, K('stahl'), .9, .9, .6, T(3.4, 0, -4.3), 6)
def feder(b):
    s = b.stufe
    if s == 2: roh(b, K('hell'), 2.5, 2.5, 8, None, 4, False); return
    w = 5.5; n = (9, 5)[s] * 6 if s == 0 else 24
    draht(b, K('weiss'), [zyl(2.6 + (.9 * max(0, t - .8) * 5 if t > .8 else 0), t * w * 2 * PI, -4.4 + 8.8 * t) for t in [i / n for i in range(n + 1)]], .48, 4 if s == 0 else 3, 1)
def ventil(b):                                                    # Rohrstück mit Flansch und Handrad
    s = b.stufe
    if s == 2: roh(b, K('hell'), 1.8, 1.8, 9, None, 4); quader(b, K('orange'), (1, 4.5, 4.5), T(4, 0, 0)); return
    seg = (12, 6)[s]; ring_(b, K('hell'), [(1.2, -4.8), (1.6, -4.8), (1.6, -3.6), (2.6, -3.6), (2.6, -2.8), (1.6, -2.8), (2.2, -1.2), (2.4, 0), (2.2, 1.2), (1.6, 2.4), (1.6, 4.2), (1.3, 5)] if s == 0 else [(1.6, -4.8), (1.6, -3), (2.5, 0), (1.6, 2.4), (1.5, 4.8)], seg)
    ring_(b, K('schwarz'), [(1.3, 5), (1.2, 2)] if s == 0 else [(1.5, 4.8), (.1, 4.6)], seg); ring_(b, K('schwarz'), [(.1, -4.4), (1.6, -4.79)], seg)
    draht(b, K('stahl'), [(0, 0, 0), (4.4, 0, 0)], .55, (6, 3)[s], 1); M = T(4.4, 0, 0) @ Y(PI / 2)
    if s == 0: bm = bmesh.new(); draht(b, K('orange'), [M @ zyl(2.6, i * PI / 5, 0) for i in range(11)], .38, 4, 1); [draht(b, K('orange'), [M @ zyl(2.6, k * PI / 3, 0), M @ zyl(-2.6, k * PI / 3, 0)], .22, 3, 1) for k in range(3)]; [roh(b, K('blank'), .32, .32, 1.1, T(*zyl(2.1, k * PI / 2, -3.2)), 5) for k in range(4)]
    else: roh(b, K('orange'), 2.7, 2.7, .6, M, 6)

def riss_blech(b, s_, w, h, bieg, dreh_, nietenreihe=True, rippe=True, farbe='weiss'):   # aufgerissenes Blech mit Nieten, Rippe hinten, umgeknickter Ecke
    s = b.stufe
    def p(u, v): x, y = (u - .5) * 2 * w, (v - .5) * 2 * h; z = bieg * (x / w) ** 2 * 2 + dreh_ * x * y / 14 + .35 * rausch((x, y, 0), .35, s_); k = max(0, x / w + y / h - 1.05); return Vector((x - k * 2.5, y - k * 2, z + k * 7))
    f = lambda u, v: min(u, 1 - u, v, 1 - v) * 3.4 - .28 + .5 * rausch((u * 3, v * 3, s_), 1.3, s_) + .24 * rausch((u * 3, v * 3, s_), 3.7, s_)
    if s == 2: pts = [p(u, v) for u, v in ((.12, .1), (.9, .16), (.84, .86), (.16, .92))]; bm = bmesh.new(); vs = [bm.verts.new(q) for q in pts]; bm.faces.new((vs[0], vs[1], vs[2])); bm.faces.new((vs[0], vs[2], vs[3])); u = bm.copy(); bmesh.ops.reverse_faces(u, faces=u.faces); b._rein(K('hell'), bm); b._rein(K('grau'), u); return
    b.stufe = 0; haut(b, K(farbe), p, (9, 5)[s], (7, 4)[s], f, .22 if s == 0 else .15, K('primer'), K('blank'), False, .5, .35, (0, 0, -40)); b.stufe = s
    if s == 0:
        if rippe: [quader(b, K('primer'), (w * .95, .5, .9), T(-w * .1, y, -.3 + bieg * .3), 0) for y in (-h * .35, h * .3)]
        if nietenreihe:
            for i in range(7):
                for v in (.3, .68): q = p(.2 + i * .095, v); roh(b, K('dunkel'), .2, .12, .2, T(q.x, q.y, q.z + .1), 4)
        q = p(.42, .5); roh(b, K('schwarz'), .75, .75, .06, T(q.x, q.y, q.z + .05), 7)
def blech_a(b): riss_blech(b, 1, 6, 4.3, 1.2, .5)
def blech_b(b): riss_blech(b, 5, 6.2, 4.0, -1.4, -.8, True, False)
def schale(b):                                                    # Stück Rumpfschale mit Spanten
    s = b.stufe; R = 10.5; w = .52; p = lambda u, v: zyl(R, (u - .5) * 2 * w, (v - .5) * 8.6) - Vector((R * .93, 0, 0)); f = lambda u, v: min(u, 1 - u, v, 1 - v) * 3.6 - .22 + .42 * rausch((u * 3, v * 3, 2), 1.4, 3) + .2 * rausch((u * 3, v * 3, 2), 4, 3)
    if s == 2: bm = bmesh.new(); vs = [[bm.verts.new(p(u, v)) for v in (.1, .9)] for u in (.1, .5, .9)]; [bm.faces.new((vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1])) for i in (0, 1)]; u = bm.copy(); bmesh.ops.reverse_faces(u, faces=u.faces); b._rein(K('hell'), bm); b._rein(K('primer'), u); return
    b.stufe = 0; haut(b, K('weiss'), p, (9, 5)[s], (7, 3)[s], f, .3 if s == 0 else .2, K('primer'), K('blank'), False, .6, .35, (-20, 0, 0)); b.stufe = s
    if s == 0:
        for z in (-2.4, 0, 2.4): draht(b, K('gelb' if z == 0 else 'primer'), [zyl(R - .6, a, z) - Vector((R * .93, 0, 0)) for a in (-.4, -.2, 0, .2, .4)], .38, 4, 1)
        quader(b, K('orange'), (.12, 5.6, 1.1), T(.78, 0, 1.2) , 0)
def folie(b, s_, sk):                                             # zerknüllte Isolierfolie: scharfe Knicke, flach gedrückt
    s = b.stufe; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=(3, 2, 1)[s], radius=1)
    for v in bm.verts: d = v.co.normalized(); c = noise.voronoi(d * 1.9 + Vector((s_, 0, 0)))[0]; h = .74 + .42 * (c[1] - c[0]) + .4 * rausch(d, 1.6, s_); v.co = Vector((d.x * sk[0], d.y * sk[1], d.z * sk[2])) * h * 5
    b._rein(K('weiss'), bm)
def folie_a(b): folie(b, 3, (1.15, .85, .5))
def folie_b(b): folie(b, 8, (.9, 1.2, .62))

def kabel(b, s_, art):                                            # aufgewickeltes Kabel mit losem Ende, Kabelbinder und Stecker
    s = b.stufe; r = random.Random(s_)
    if s == 2: bm = bmesh.new(); q = [zyl(3.6, i * PI / 2 + .3, (-1) ** i * .8) for i in range(4)]; [b._rein(K('hell'), x) for x in ()]; draht(b, K('hell'), q + [q[0]], .5, 3, 1); return
    n = (30, 12)[s]; w = 2.6 if art != 2 else 1.6; pts = []
    for i in range(n + 1):
        t = i / n; a = t * w * 2 * PI; R = 3.2 + .7 * math.sin(a * .37 + s_) + r.uniform(-.15, .15); q = zyl(R, a, -1 + 2.2 * math.sin(a * .41 + s_)); k = max(0, (t - .82) / .18); pts.append(q + Vector((3.2 * k, 2.2 * k * k, 2.8 * k)))
    draht(b, K('weiss'), pts, .4, (5, 3)[s], 1)
    if s == 0:
        if art: draht(b, K('grau'), [q * .93 + Vector((0, 0, .75)) for q in pts[:20]], .3, 4, 1)
        e, d = pts[-1], (pts[-1] - pts[-2]).normalized(); M = lage(e + d * .7, d); roh(b, K('schwarz'), .62, .85, 1.7, M, 8); roh(b, K('gold'), .5, .5, .5, M @ T(0, 0, 1.0), 6)
        quader(b, K('schwarz'), (1.5, .5, 1.6), lage(pts[8], (pts[9] - pts[7]).normalized())); e, d = pts[0], (pts[0] - pts[1]).normalized(); [draht(b, K(c), [e, e + d * .8 + Vector((x, y, .3)), e + d * 1.5 + Vector((x * 2.4, y * 2.4, .2))], .13, 3, 1) for c, x, y in (('rot', .3, .2), ('gelb', -.3, .1), ('tuerkis', 0, -.35))]
def kabel_a(b): kabel(b, 1, 0)
def kabel_b(b): kabel(b, 4, 1)
def kabel_c(b): kabel(b, 9, 2)

def solar(b, s_, w, h, nx, ny):                                   # zerbrochene Solartafel: einzelne Zellen, Rahmenrest, Bruchkante
    s = b.stufe; r = random.Random(s_); kn = lambda x: 1.0 * (x / w) ** 2
    if s == 2: quader(b, K('zelle2'), (w * 1.9, h * 1.8, .35)); return
    grenze = lambda x: h * (.55 + .5 * rausch((x, 0, 0), .32, s_) + .2 * rausch((x, 3, 0), 1.1, s_))
    um = [(-w, -h), (w, -h)] + [(x, min(h, grenze(x))) for x in [w - 2 * w * i / (7 if s == 0 else 3) for i in range((8 if s == 0 else 4))]]
    b.platte(K('dunkel'), um, .3, (0, 0, 0), fase=0)
    if s: 
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x * .95, y * .94, .17)) for x, y in um]); b._rein(K('zelle2'), bm); return
    cw, ch = 2 * w / nx, 2 * h / ny
    for i in range(nx):
        for j in range(ny):
            x, y = -w + (i + .5) * cw, -h + (j + .5) * ch
            if y + ch * .3 > min(h, grenze(x)) or r.random() < .1: continue
            bm = bmesh.new(); bm.faces.new([bm.verts.new((a * (cw / 2 - .12), c * (ch / 2 - .12), 0)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); b._rein(K(('zelle1', 'zelle2', 'zelle3', 'zelle2', 'zelle4')[int(r.random() * 5)]), bm, T(x, y, .18) @ (X(r.uniform(-.2, .2)) @ T(0, 0, .15) if r.random() < .12 else Matrix()))
    quader(b, K('alu'), (2 * w + .5, .55, .8), T(0, -h, 0), .1); quader(b, K('alu'), (.55, h * 1.5, .8), T(-w, -h * .25, 0), .1); quader(b, K('alu'), (.4, h * 1.6, .5), T(0, -h * .2, -.35)); draht(b, K('rot'), [(w * .4, h * .3, -.2), (w * .7, h * .8, .5), (w * .6, h * 1.25, .2)], .14, 3, 3)
def solar_a(b): solar(b, 1, 6.5, 4.2, 7, 5)
def solar_b(b): solar(b, 6, 5.6, 4.4, 6, 5)
def minisat(b):                                                   # Würfelsatellit mit zwei Flügeln, einer geknickt
    s = b.stufe; r = random.Random(2)
    if s == 2: quader(b, K('gold'), (5, 5, 6)); quader(b, K('zelle2'), (22, 4.6, .3)); return
    quader(b, K('gold'), (5, 5, 6.6), None, .3)
    for sx in (-1, 1):
        M = T(sx * 2.7, 0, 0) @ Y(-.35 if sx > 0 else .12); quader(b, K('zelle1'), (8.6, 4.8, .22), M @ T(sx * 5.2, 0, 0))
        if s == 0:
            [quader(b, K(('zelle2', 'zelle3', 'zelle4')[(i + j) % 3]), (1.9, 2.1, .06), M @ T(sx * (2.1 + i * 2.1), -1.15 + j * 2.3, .14)) for i in range(4) for j in range(2) if r.random() > .1]; [quader(b, K('alu'), (8.8, .22, .4), M @ T(sx * 5.2, y, 0)) for y in (-2.45, 2.45)]; quader(b, K('stahl'), (1.4, .4, .4), M @ T(sx * .4, 0, 0))
    if s == 0:
        for x in (-2.55, 2.55):
            for y in (-2.55, 2.55): quader(b, K('alu'), (.4, .4, 7), T(x, y, 0))
        ring_(b, K('weiss'), [(1.9, 4.9), (1.2, 4.0), (.3, 3.6)], 12); ring_(b, K('grau'), [(.3, 3.4), (1.25, 3.85), (1.9, 4.9)], 12); draht(b, K('stahl'), [(0, 0, 3.4), (0, 0, 5.3)], .15, 4, 1); draht(b, K('blank'), [(1.8, 1.8, 3.3), (2.6, 2.4, 7)], .1, 3, 1)
        quader(b, K('weiss'), (3, .2, 2.6), T(0, -2.58, .8)); quader(b, K('tuerkis'), (2, .1, .5), T(0, -2.7, 1.2)); quader(b, K('schwarz'), (1.6, .3, 1.6), T(0, 2.6, 0))
    else: ring_(b, K('weiss'), [(1.9, 4.9), (.2, 3.4)], 6)

def klumpen(b, s_):                                               # zusammengepresster Ballen: Blechpaket, Rohre, Folie, Kabel, Solarrest
    s = b.stufe; r = random.Random(s_); zu = lambda: r.uniform(-1, 1)
    if s == 2:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=4.6)
        for v in bm.verts: v.co *= .8 + .5 * abs(rausch(v.co, .23, s_))
        for k, f in enumerate(('hell', 'grau')):
            t = bm.copy(); t.faces.ensure_lookup_table(); bmesh.ops.delete(t, geom=[x for i, x in enumerate(t.faces) if (i * 7 + s_) % 3 % 2 != k], context='FACES'); b._rein(K(f), t)
        bm.free(); return
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2 if s == 0 else 1, radius=1)
    for v in bm.verts: d = v.co.normalized(); c = noise.voronoi(d * 1.7 + Vector((s_, s_, 0)))[0]; v.co = d * (2.9 + 1.5 * (c[1] - c[0]))
    b._rein(K('grau'), bm); farben = ['weiss', 'orange', 'hell', 'primer', 'weiss', 'creme', 'blau', 'hell', 'gold']; r.shuffle(farben)
    for i in range((9, 5)[s]):                                    # verbeulte Bleche rundherum
        d = Vector((zu(), zu(), zu())).normalized(); M = lage(d * r.uniform(2.6, 3.5), (d + Vector((zu(), zu(), zu())) * .45).normalized()) @ Zr(r.uniform(0, 6)); w, h = r.uniform(1.8, 3.0), r.uniform(1.4, 2.4); bm = bmesh.new(); n = 2 if s == 0 else 1; k = r.uniform(-.9, .3); z = [[None] * (n + 1) for _ in range(n + 1)]
        for a in range(n + 1):
            for c in range(n + 1): x, y = (2 * a / n - 1), (2 * c / n - 1); z[a][c] = Vector((x * w * r.uniform(.8, 1.1), y * h * r.uniform(.75, 1.1), k * (x * x + y * y) + r.uniform(-.25, .25)))
        o = [[bm.verts.new(q) for q in l] for l in z]; u = [[bm.verts.new(q - Vector((0, 0, .28))) for q in l] for l in z]
        for a in range(n):
            for c in range(n): bm.faces.new((o[a][c], o[a + 1][c], o[a + 1][c + 1], o[a][c + 1])); s or bm.faces.new((u[a][c], u[a][c + 1], u[a + 1][c + 1], u[a + 1][c]))
        for a in range(n):
            for g, h_ in (((a, 0), (a + 1, 0)), ((n, a), (n, a + 1)), ((a + 1, n), (a, n)), ((0, a + 1), (0, a))): bm.faces.new((o[h_[0]][h_[1]], o[g[0]][g[1]], u[g[0]][g[1]], u[h_[0]][h_[1]]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if s == 0 else None; b._rein(K(farben[i]), bm, M)
    for i in range((3, 1)[s]): d = Vector((zu(), zu(), zu())).normalized(); q = d.cross(Vector((zu(), zu(), zu()))).normalized(); m = d * 3.1; ring_(b, K(('alu', 'kupfer', 'stahl')[i]), [(.6, -4 + i), (.6, 4 - i * .5)], (8, 4)[s], lage(m, q)); ring_(b, K('schwarz'), [(.6, 4 - i * .5), (.05, 3.6 - i * .5)], (8, 4)[s], lage(m, q))
    d = Vector((zu(), zu(), zu())).normalized(); M = lage(d * 3.6, d) @ X(.3); quader(b, K('zelle1'), (4.4, 3.4, .3), M)
    if s == 0:
        [quader(b, K(('zelle2', 'zelle3', 'zelle4', 'zelle2')[(i + j) % 4]), (.95, .95, .08), M @ T(-1.6 + i * 1.07, -1.05 + j * 1.07, .18)) for i in range(4) for j in range(3) if r.random() > .15]; quader(b, K('alu'), (4.6, .3, .5), M @ T(0, -1.75, 0))
        for i, f in enumerate(('rot', 'gelb', 'blau')): a = Vector((zu(), zu(), zu())).normalized() * 3.9; c = Vector((zu(), zu(), zu())).normalized() * 4.1; draht(b, K(f), [a * .7, a, (a + c).normalized() * 4.6, c, c * 1.25 + Vector((zu(), zu(), zu()))], .2, 3, 3)
        a = Vector((zu(), zu(), zu())).normalized(); draht(b, K('stahl'), [(Matrix.Rotation(i * PI / 5, 3, a) @ a.orthogonal().normalized()) * 4.0 for i in range(11)], .22, 3, 1)      # Spannband
def rost(s, k=.45): return russ((), k, s, 2.2)
TEILE = [(n, f, rost(i + 1), dict(winkel=w)) for i, (n, f, w) in enumerate([('bolzen', bolzen, 35), ('mutter', mutter, 35), ('winkel', winkel, 35), ('feder', feder, 60), ('ventil', ventil, 40), ('blech_a', blech_a, 40), ('blech_b', blech_b, 40), ('schale', schale, 40), ('folie_a', folie_a, 20), ('folie_b', folie_b, 20),
    ('kabel_a', kabel_a, 60), ('kabel_b', kabel_b, 60), ('kabel_c', kabel_c, 60), ('solar_a', solar_a, 30), ('solar_b', solar_b, 30), ('minisat', minisat, 35)] + [('klumpen_' + 'abcd'[k], (lambda b, k=k: klumpen(b, 11 + k * 7)), 25) for k in range(4)])]
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; B.leeren(); alle = []
    for name, fn, d, opt in TEILE: alle += bauen_stufen(name, fn, d, abstand=.35, proben=32, kachel=1.0, skal=.1, **opt)
    B.exportieren(ziel, alle); packen(ziel); print('Datei %.2f MB' % (os.path.getsize(ziel) / 1e6))
