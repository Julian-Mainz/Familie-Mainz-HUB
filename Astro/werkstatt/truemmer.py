# Astro räumt auf – Modell-Werkstatt, Teil 11: gemeinsame Bausteine für Schrott und Wracks.
# Aufgerissene Häute (glatte Risskante aus einem Störfeld), zerknitterte Goldfolie, Solarzellen, Schläuche, Ruß in den Eckfarben.
# Materialnamen: '<art>.<farbe>', z. B. 'w_lack.weiss'. Die Farbe wandert in die Eckfarben, im Spiel bleibt je Art nur ein Material
# (w_lack, w_metall, w_folie, w_solar, w_fels) – so kostet ein ganzes Wrack nur vier bis fünf Zeichenaufrufe.
import bpy, bmesh, math, random
from mathutils import Matrix, Vector, noise
import bausteine as B

PI = math.pi
def _lin(h): return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255))
FARBEN = {k: _lin(v) for k, v in dict(weiss=0xe6e5de, creme=0xd9d1bd, hell=0xb9bfc4, grau=0x858c94, dunkel=0x343a41, schwarz=0x1a1c20, orange=0xdc6a1c, rot=0xb23a28, blau=0x2f5b9c, gelb=0xe9b426, tuerkis=0x2ba39a,
    gold=0xf0b64a, gold2=0xd99a34, silber=0xd9dde2, kupfer=0xc27a45, alu=0xb4bac0, stahl=0x767d86, blank=0xe2e6ea, primer=0x8f9a4c, schaum=0xd07a2e, hitze=0x4a352a, bronze=0x8c6a48, anlauf=0x5a6a94,
    zelle1=0x1c2f5e, zelle2=0x243a6e, zelle3=0x15233f, zelle4=0x2f2a55, fels=0x9a958d, fels2=0x7d7871, ader=0xe6dfcf, glas=0x0d1620).items()}
ARTEN = {'k': (.5, .3), 'w_lack': (.55, .1), 'w_metall': (.4, .65), 'w_folie': (.35, .75), 'w_solar': (.22, .4), 'w_fels': (.95, 0)}
for a, (rau, met) in ARTEN.items():
    B.MATERIALIEN[a] = ((1, 1, 1), rau, met, None, 0)
    for f, c in FARBEN.items(): B.MATERIALIEN[a + '.' + f] = (c, rau, met, None, 0)
L = lambda f: 'w_lack.' + f
E = lambda f: 'w_metall.' + f
F = lambda f: 'w_folie.' + f
Z_NACH_Y = Matrix.Rotation(-PI / 2, 4, 'X')                       # gebaut wird mit z als Längsachse, im Spiel steht das Wrack auf y

def rausch(p, f=1.0, s=0.0): return noise.noise(Vector((p[0] * f + s, p[1] * f - s * 1.7, p[2] * f + s * .6)))
def zyl(r, a, z): return Vector((r * math.cos(a), r * math.sin(a), z))
def lage(pos, z=(0, 0, 1), x=None):                               # Rahmen: lokales z zeigt nach z, lokales x möglichst nach x
    n = Vector(z).normalized(); h = Vector(x) if x else (Vector((0, 0, 1)) if abs(n.z) < .9 else Vector((1, 0, 0)))
    u = (h - n * h.dot(n)).normalized(); v = n.cross(u); p = Vector(pos)
    return Matrix(((u.x, v.x, n.x, p.x), (u.y, v.y, n.y, p.y), (u.z, v.z, n.z, p.z), (0, 0, 0, 1)))
def radial(r, a, z): return lage(zyl(r, a, z), zyl(1, a, 0), (0, 0, 1))   # auf dem Zylinder: x = längs, y = um den Umfang, z = nach außen

# Unterbau: fn(sub) baut in ein eigenes Bau-Objekt, danach verbiegen und an die Stelle M setzen
def gruppe(b, fn, M=None, biegen=None):
    s = B.Bau('t', b.stufe); fn(s)
    for mat, bm in s.bm.items():
        if biegen:
            for v in bm.verts: v.co = biegen(v.co.copy())
        b._rein(mat, bm, M)

def kiste(b, mat, g, M=None, fase=.02, pos=(0, 0, 0)):
    if b._weg(mat, max(g)): return
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts)
    if not b.stufe: b.kanten_fasen(bm, min(fase, min(g) * .4))
    b._rein(mat, bm, (M or Matrix()) @ Matrix.Translation(Vector(pos)))
def rolle(b, mat, r1, r2, l, M=None, seg=20, deckel=True, fase=0, pos=(0, 0, 0)):
    if b._weg(mat, max(2 * r1, 2 * r2, l)): return
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=deckel, segments=B._seg(seg, b.stufe), radius1=r1, radius2=r2, depth=l)
    if fase and not b.stufe: b.kanten_fasen(bm, fase, 40)
    b._rein(mat, bm, (M or Matrix()) @ Matrix.Translation(Vector(pos)))
def dreh(b, mat, profil, M=None, seg=32):                         # Drehkörper um lokales z, offen
    if b._weg(mat, 2 * max(r for r, _ in profil)): return
    seg = B._seg(seg, b.stufe, 8); bm = bmesh.new(); rr = [[bm.verts.new(zyl(max(r, 1e-3), 2 * PI * i / seg, z)) for i in range(seg)] for r, z in profil]
    for p, q in zip(rr, rr[1:]):
        for i in range(seg): j = (i + 1) % seg; bm.faces.new((p[i], p[j], q[j], q[i]))
    b._rein(mat, bm, M)
def reif(b, mat, R, r, M=None, seg=40, segr=8, pos=(0, 0, 0)):
    if b._weg(mat, 2 * R if b.stufe == 1 else 8 * r): return
    seg = B._seg(seg, b.stufe, 10); segr = B._seg(segr, b.stufe, 4); bm = bmesh.new()
    rr = [[bm.verts.new(zyl(R + r * math.cos(2 * PI * k / segr), 2 * PI * i / seg, r * math.sin(2 * PI * k / segr))) for k in range(segr)] for i in range(seg)]
    for i in range(seg):
        for k in range(segr): l = (k + 1) % segr; p, q = rr[i], rr[(i + 1) % seg]; bm.faces.new((p[k], q[k], q[l], p[l]))
    b._rein(mat, bm, (M or Matrix()) @ Matrix.Translation(Vector(pos)))
def spant(b, mat, r, z, h=.09, t=.05, a0=0, a1=2 * PI, seg=40):   # Ringspant: rechteckiger Querschnitt, innen an der Haut
    if b.stufe == 2: return
    voll = a1 - a0 > 6.2; n = B._seg(seg, b.stufe, 10); bm = bmesh.new(); rr = []
    for i in range(n if voll else n + 1): a = a0 + (a1 - a0) * i / n; rr.append([bm.verts.new(zyl(q, a, w)) for q, w in ((r, z - t / 2), (r, z + t / 2), (r - h, z + t / 2), (r - h, z - t / 2))])
    for i in range(n):
        p, q = rr[i], rr[(i + 1) % len(rr)]
        for k in range(4): l = (k + 1) % 4; bm.faces.new((p[k], q[k], q[l], p[l]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein(mat, bm)

# Fläche aus einer Formel p(u, v) mit Riss: bleibt nur, wo feld(u, v) > 0. Dicke nach innen, Risskante blank, Rand nach außen gebogen.
def haut(b, mat, p, nu, nv, feld=None, dick=.03, innen=None, kante=None, rund=False, biegung=0.0, breite=.35, kern=None):
    f = 1 if b.stufe == 0 else 2 if b.stufe == 1 else 4; nu = max(8 if rund else 1, round(nu / f)); nv = max(1, round(nv / f)); bm = bmesh.new(); V = {}; W = {}
    e = 1e-3
    def ort(u, v):
        q = p(u, v)
        if feld and biegung:
            w = feld(u, v); k = max(0.0, 1 - w / breite)
            if k > 0: n = (p(u + e, v) - q).cross(p(u, v + e) - q); n = n.normalized() if n.length > 1e-12 else Vector(); q = q + n * biegung * k * k * (.55 + .9 * rausch(q, 1.7, 5))
        return q
    def ecke(i, j):
        i2 = i % nu if rund else i
        if (i2, j) not in V: u, v = i2 / nu, j / nv; W[i2, j] = feld(u, v) if feld else 1.0; V[i2, j] = [None, u, v]
        return (i2, j)
    def punkt(k):
        if V[k][0] is None: V[k][0] = bm.verts.new(ort(V[k][1], V[k][2]))
        return V[k][0]
    S = {}
    def schnitt(a, c, ua, uc):
        k = (a, c) if a < c else (c, a)
        if k not in S:
            t = W[a] / (W[a] - W[c]); S[k] = bm.verts.new(ort(ua[0] + (uc[0] - ua[0]) * t, ua[1] + (uc[1] - ua[1]) * t))
        return S[k]
    for i in range(nu):
        for j in range(nv):
            q = [ecke(i, j), ecke(i + 1, j), ecke(i + 1, j + 1), ecke(i, j + 1)]; uv = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]; aus = []
            for k in range(4):
                a, c = q[k], q[(k + 1) % 4]
                if W[a] > 0: aus.append(punkt(a))
                if (W[a] > 0) != (W[c] > 0): aus.append(schnitt(a, c, uv[k], uv[(k + 1) % 4]))
            aus = [x for n, x in enumerate(aus) if x is not aus[n - 1]]
            if len(aus) > 2 and len(set(aus)) == len(aus):
                try: bm.faces.new(aus)
                except ValueError: pass
    if not bm.faces: bm.free(); return
    bm.normal_update()
    if kern is not None:                                          # Außenseite zeigt weg vom Kern
        s = sum((x.normal.dot(x.calc_center_median() - Vector(kern)) * x.calc_area() for x in bm.faces))
        if s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.normal_update()
    if dick and b.stufe < 2:
        i_bm, k_bm = bmesh.new(), bmesh.new(); inn = {v: i_bm.verts.new(v.co - v.normal * dick) for v in bm.verts}
        for x in bm.faces: i_bm.faces.new([inn[v] for v in reversed(x.verts)])
        for ed in bm.edges:
            if len(ed.link_faces) == 1:
                x = ed.link_faces[0]; vs = list(x.verts); a, c = ed.verts
                if vs[(vs.index(a) + 1) % len(vs)] is not c: a, c = c, a
                k_bm.faces.new([k_bm.verts.new(w) for w in (c.co, a.co, inn[a].co, inn[c].co)])
        b._rein(innen or mat, i_bm); b._rein(kante or mat, k_bm)
    elif dick:                                                    # fern: Innenseite nur gespiegelt
        i_bm = bm.copy(); bmesh.ops.reverse_faces(i_bm, faces=i_bm.faces); b._rein(innen or mat, i_bm)
    b._rein(mat, bm)

# Störfelder für haut(): Loch (Mitte, Halbmaße) und Risskante; zusammen mit min()
def loch(q, m, r, zack=.4, s=0): d = Vector(q) - Vector(m); return math.sqrt(sum((d[i] / r[i]) ** 2 for i in range(3))) - 1 + zack * (rausch(q, 1.6, s) + .5 * rausch(q, 4.1, s + 3))
def riss(q, hoehe, wert, zack=.6, s=0): return hoehe - wert + zack * (rausch(q, 1.1, s) + .6 * rausch(q, 3.3, s + 7))

# Schlauch, Rohr oder Kabel durch Punkte (weiche Kurve)
def schlauch(b, mat, pts, r=.05, seg=8, n=8, enden=True):
    if b.stufe and r < (.03 if b.stufe == 1 else .1): return
    P = [Vector(p) for p in pts]; C = []; n = max(1, n if b.stufe == 0 else n // 2 if b.stufe == 1 else n // 4); seg = B._seg(seg, b.stufe, 3)
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; C.append(((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3) * .5)
    C.append(P[-1]); bm = bmesh.new(); x = None; rr = []
    for i, c in enumerate(C):
        d = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized(); x = x or (Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))); x = (x - d * x.dot(d)).normalized(); y = d.cross(x)
        rr.append([bm.verts.new(c + (x * math.cos(2 * PI * k / seg) + y * math.sin(2 * PI * k / seg)) * r) for k in range(seg)])
    for p, q in zip(rr, rr[1:]):
        for k in range(seg): l = (k + 1) % seg; bm.faces.new((p[k], p[l], q[l], q[k]))
    if enden: bm.faces.new(list(reversed(rr[0]))); bm.faces.new(rr[-1])
    b._rein(mat, bm)

# Kabelbüschel, das aus einer Stelle heraushängt
def bueschel(b, rnd, pos, richt, laenge=1.2, zahl=5, r=.022, farben=('rot', 'blau', 'gelb', 'schwarz', 'weiss')):
    n = Vector(richt).normalized()
    for i in range(zahl):
        l = laenge * rnd.uniform(.5, 1.1); q = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * .35 * l; w = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * .3 * l
        p = Vector(pos) + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * .06
        schlauch(b, L(farben[i % len(farben)]), [p - n * .15, p + n * l * .3, p + n * l * .65 + q, p + n * l * .9 + q * 1.3 + w], r * rnd.uniform(.8, 1.4), 5, 6)

# Zerknitterte Isolierfolie über einem Kasten: gewölbte Kissen, Rand eingezogen
def folienkasten(b, mat, g, M=None, n=9, amp=.05, s=0, seiten='xXyYzZ'):
    f = 1 if b.stufe == 0 else 2 if b.stufe == 1 else 5; n = max(1, n // f); gx, gy, gz = (x / 2 for x in g)
    R = {'X': ((gx, 0, 0), (0, gy, 0), (0, 0, gz)), 'x': ((-gx, 0, 0), (0, 0, gz), (0, gy, 0)), 'Y': ((0, gy, 0), (0, 0, gz), (gx, 0, 0)), 'y': ((0, -gy, 0), (gx, 0, 0), (0, 0, gz)), 'Z': ((0, 0, gz), (gx, 0, 0), (0, gy, 0)), 'z': ((0, 0, -gz), (0, gy, 0), (gx, 0, 0))}
    for q in seiten:
        m, u, v = (Vector(x) for x in R[q]); nn = m.normalized(); bm = bmesh.new(); gr = []
        for i in range(n + 1):
            z = []
            for j in range(n + 1):
                a, c = 2 * i / n - 1, 2 * j / n - 1; p = m + u * a + v * c; rand = min(1, (1 - max(abs(a), abs(c))) * 4)
                z.append(bm.verts.new(p + nn * amp * (rand * (.6 + 1.1 * rausch(p, 2.3, s) + .8 * rausch(p, 5.1, s + 2)))))
            gr.append(z)
        for i in range(n):
            for j in range(n): bm.faces.new((gr[i][j], gr[i + 1][j], gr[i + 1][j + 1], gr[i][j + 1]))
        b._rein(mat, bm, M)
def leisten(b, mat, g, M=None, t=.07, fase=.015):                 # Kantenrahmen eines Kastens
    x, y, z = (v / 2 for v in g); M = M or Matrix()
    for a in (-1, 1):
        for c in (-1, 1):
            kiste(b, mat, (g[0] + t, t, t), M, fase, (0, a * y, c * z)); kiste(b, mat, (t, g[1] + t, t), M, fase, (a * x, 0, c * z)); kiste(b, mat, (t, t, g[2] + t), M, fase, (a * x, c * y, 0))

# Solartafel in x/y (Mitte im Ursprung, Zellen nach +z): Träger, Rahmen, einzelne Zellen, einige fehlen oder stehen hoch
def solartafel(b, rnd, w, h, nx, ny, M=None, fehl=.08, rahmen='alu', rand=.05):
    M = M or Matrix(); kiste(b, E('dunkel'), (w, h, .03), M, .005); st = b.stufe
    for s in (-1, 1): kiste(b, E(rahmen), (w + rand, rand, .08), M, .01, (0, s * h / 2, 0)); kiste(b, E(rahmen), (rand, h + rand, .08), M, .01, (s * w / 2, 0, 0))
    if st < 2:
        for i in range(1, 4): kiste(b, E(rahmen), (.05, h, .05), M, .01, (-w / 2 + i * w / 4, 0, -.035))
    if st: nx, ny = max(1, nx // (2 if st == 1 else 6)), max(1, ny // (2 if st == 1 else 6)); fehl *= .5 if st == 1 else 0
    cw, ch = (w - rand) / nx, (h - rand) / ny
    for i in range(nx):
        for j in range(ny):
            q = rnd.random(); c = ('zelle1', 'zelle1', 'zelle2', 'zelle3', 'zelle2', 'zelle4')[int(rnd.random() * 6)]
            if q < fehl: continue
            bm = bmesh.new(); x, y = cw / 2 - .012, ch / 2 - .012; ec = .16 * min(cw, ch) if not st else 0
            pts = [(-x + ec, -y), (x - ec, -y), (x, -y + ec), (x, y - ec), (x - ec, y), (-x + ec, y), (-x, y - ec), (-x, -y + ec)] if ec else [(-x, -y), (x, -y), (x, y), (-x, y)]
            bm.faces.new([bm.verts.new((*p, 0)) for p in pts]); K = Matrix.Translation((-w / 2 + rand / 2 + (i + .5) * cw, -h / 2 + rand / 2 + (j + .5) * ch, .02))
            if q < fehl * 1.6: K = K @ Matrix.Rotation(rnd.uniform(-.35, .35), 4, 'X') @ Matrix.Rotation(rnd.uniform(-.35, .35), 4, 'Y') @ Matrix.Translation((0, 0, .05))
            b._rein('w_solar.' + c, bm, M @ K)

# Fachwerk zwischen zwei Punkten
def fachwerk(b, mat, p, q, breite=.35, r=.028, felder=6):
    p, q = Vector(p), Vector(q); M = lage(p, q - p); l = (q - p).length; e = [Vector((breite / 2 * math.cos(a), breite / 2 * math.sin(a), 0)) for a in (PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3)]
    for k in range(3): b.stab(mat, M @ e[k], M @ (e[k] + Vector((0, 0, l))), r if b.stufe == 0 else max(r, .06), 6)
    if b.stufe: return
    for i in range(felder):
        for k in range(3): b.stab(mat, M @ (e[k] + Vector((0, 0, l * i / felder))), M @ (e[(k + 1) % 3] + Vector((0, 0, l * (i + 1) / felder))), r * .6, 5)
def schuessel(b, mat, R, tiefe, M=None, arme=3, seg=36, brennweite=.95, hinten='grau'):
    pr = [(R * t, tiefe * t * t) for t in (.04, .2, .4, .6, .8, 1)]; dreh(b, mat, list(reversed(pr)), M, seg); dreh(b, L(hinten), [(max(r, .02) + .0, z - .045) for r, z in pr], M, seg); reif(b, E('alu'), R, .04, M, seg, 6, (0, 0, tiefe - .02)); M = M or Matrix()
    f = Vector((0, 0, R * brennweite))
    for k in range(arme): a = 2 * PI * k / arme + .4; b.stab(E('stahl'), M @ zyl(R * .82, a, tiefe * .68), M @ f, .025, 6)
    rolle(b, E('dunkel'), .15 * R ** .5, .09 * R ** .5, .28, M, 14, True, .02, f); rolle(b, E('stahl'), .16 * R, .22 * R, .25, M, 16, True, .02, (0, 0, -.12))
    if b.stufe == 0:
        for k in range(8): a = 2 * PI * k / 8; b.stab(E('stahl'), M @ zyl(R * .12, a, -.06), M @ zyl(R * .8, a, tiefe * .64 - .06), .02, 4)
def duese(b, mat, r, l, M=None, seg=16):                          # kleine Steuerdüse
    dreh(b, E('schwarz'), [(r * .92, l), (r * .5, 0)], M, seg); dreh(b, mat, [(r, l), (r * .92, l)], M, seg); dreh(b, mat, [(0, -l * .35), (r * .8, -l * .35), (r * .62, 0), (r, l)], M, seg)
def einschlaege(b, rnd, zahl, ort):                               # kleine Einschläge: dunkler Punkt mit blankem Kraterrand; ort(rnd) → (Punkt, Normale)
    if b.stufe: return
    for _ in range(zahl):
        p, n = ort(rnd); r = rnd.uniform(.02, .07); M = lage(p, n); dreh(b, E('blank'), [(r * 1.5, .001), (r * 1.1, .014), (r * .8, .004)], M, 9); rolle(b, E('schwarz'), r * .85, r * .85, .004, M, 9)
def nietreihe(b, mat, punkte, r=.018):
    if b.stufe: return
    for p, n in punkte:
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=r, radius2=r * .6, depth=r); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.5], context='FACES'); b._rein(mat, bm, lage(p, n) @ Matrix.Translation((0, 0, r / 2)))

# ---------- Fertigstellen: Texturkoordinaten, Schatten, Farbe und Ruß in die Eckfarben, Materialien zusammenlegen ----------
def farbig(ob, dreck=None, stark=1.0):
    me = ob.data; ca = me.color_attributes['ao']; namen = [m.name for m in me.materials]; basis = []; idx = []
    for n in namen:
        k = n.split('.')[0]
        if k not in basis: basis.append(k)
        idx.append(basis.index(k))
    for p in me.polygons:
        n = namen[p.material_index]; t = n.split('.'); c = FARBEN.get(t[1], (1, 1, 1)) if len(t) > 1 else (1, 1, 1)
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co; q = Vector((co.x, co.z, -co.y)); v = ca.data[li].color[0]; v = 1 - (1 - v) * stark
            w = dreck(q, n) if dreck else (1, 1, 1); w = (w, w, w) if isinstance(w, (int, float)) else w
            ca.data[li].color = (min(1, c[0] * v * w[0]), min(1, c[1] * v * w[1]), min(1, c[2] * v * w[2]), 1)
    ids = [idx[p.material_index] for p in me.polygons]; me.materials.clear()
    for k in basis: me.materials.append(B.material(k))
    me.polygons.foreach_set('material_index', ids)

# Ruß: allgemeiner Schmutz aus Rauschen plus Brandflecken [(Punkt, Radius, Stärke), …] in Spiel-Achsen
def stufig(x, a, b): t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def russ(flecken=(), schmutz=.35, s=0, f=.7, streifen=.0):         # streifen: Schlieren längs der y-Achse
    def d(q, name):
        n = rausch(q, f, s) + .55 * rausch(q, f * 2.9, s + 9) + .25 * rausch(q, f * 7, s + 2); g = 1 - schmutz * stufig(n, -.05, .65); x = 0.0
        if streifen: g *= 1 - streifen * stufig(rausch((q.x * 1, q.y * .16, q.z * 1), 2.6, s + 6) + .4 * rausch(q, 1.3, s), .02, .5)
        for p, r, k in flecken: e = (q - Vector(p)).length / r; x = max(x, k * stufig(1.05 - e * (.75 + .5 * rausch(q, 1.4, s + 4) + .35 * rausch(q, 4.5, s + 1)), 0, .75))
        return (g * (1 - x) + .016 * x, (g * .985 + .0) * (1 - x * 1.02) + .013 * x, (.06 + g * .94 if g > .99 else g * (.93 + .07 * g)) * (1 - x * 1.04) + .012 * x)
    return d

def bauen_stufen(name, fn, dreck=None, abstand=1.0, proben=40, hoch=True, stufen=(0, 1, 2), kachel=2.0, winkel=35, skal=1.0):
    out = []
    for st in stufen:
        random.seed(7); b = B.Bau('%s_LOD%d' % (name, st), st); fn(b)
        if hoch:
            for bm in b.bm.values(): bmesh.ops.transform(bm, matrix=Z_NACH_Y, verts=bm.verts)
        if skal != 1:
            for bm in b.bm.values(): bmesh.ops.scale(bm, vec=(skal,) * 3, verts=bm.verts)
        ob = b.fertig(winkel); B.uv_wie_spiel(ob, kachel); B.ao_backen(ob, proben=proben if st == 0 else 16, abstand=abstand); farbig(ob, dreck); out.append(ob)
    bb = [ob.data.vertices for ob in out[:1]][0]; lo = [min(v.co[i] for v in bb) for i in range(3)]; hi = [max(v.co[i] for v in bb) for i in range(3)]
    print('%-14s Dreiecke %s  x %.2f..%.2f  y %.2f..%.2f  z %.2f..%.2f  Materialien %d' % (name, ' / '.join(str(B.dreiecke(o)) for o in out), lo[0], hi[0], lo[2], hi[2], -hi[1], -lo[1], len(out[0].data.materials)))
    return out

# Datei verkleinern: Normalen als Bytes, Farben mit 8 Bit, Texturkoordinaten nur dort, wo eine Textur liegt (KHR_mesh_quantization, kann der Lader von three.js)
def packen(pfad, mit_uv=('w_lack', 'w_folie', 'k')):
    import json, struct, numpy as np
    d = open(pfad, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); roh = d[28 + n:]; BV = J['bufferViews']; AC = J['accessors']; neu_ac, teile = [], []; pos = 0; views = []
    TYP = {5120: 'i1', 5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; ANZ = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def lies(i): a = AC[i]; v = BV[a['bufferView']]; k = ANZ[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(roh, TYP[a['componentType']], a['count'] * k, o).reshape(-1, k)
    def rein(arr, ct, typ, ziel, norm=False, extra=None):
        nonlocal pos
        b = arr.tobytes(); b += b'\0' * (-len(b) % 4); views.append(dict(buffer=0, byteOffset=pos, byteLength=len(b), target=ziel)); schritt = arr.dtype.itemsize * arr.shape[1]
        a = dict(bufferView=len(views) - 1, componentType=ct, count=len(arr), type=typ)
        if ziel == 34962 and typ == 'VEC3' and ct == 5120: views[-1]['byteStride'] = 4; a['count'] = len(arr)
        if norm: a['normalized'] = True
        a.update(extra or {}); neu_ac.append(a); teile.append(b); pos += len(b); return len(neu_ac) - 1
    for m in J['meshes']:
        for p in m['primitives']:
            A = p['attributes']; name = J['materials'][p['material']]['name']; P = lies(A['POSITION']); neu = {'POSITION': rein(P, 5126, 'VEC3', 34962, False, dict(min=P.min(0).tolist(), max=P.max(0).tolist()))}
            N = np.zeros((len(P), 4), 'i1'); N[:, :3] = np.round(np.clip(lies(A['NORMAL']), -1, 1) * 127); neu['NORMAL'] = rein(N, 5120, 'VEC3', 34962, True)
            if 'COLOR_0' in A and not name.startswith('leucht'): C = lies(A['COLOR_0']); f = 65535 if C.dtype.itemsize == 2 else 1; C = np.round(np.clip(C.astype('f8') / f, 0, 1) * 255).astype('u1'); C[:, 3:] = 255; neu['COLOR_0'] = rein(C, 5121, 'VEC4', 34962, True)
            if 'TEXCOORD_0' in A and name in mit_uv: neu['TEXCOORD_0'] = rein(lies(A['TEXCOORD_0']), 5126, 'VEC2', 34962)
            I = lies(p['indices']); p['indices'] = rein(I.astype('<u2') if len(P) < 65536 else I, 5123 if len(P) < 65536 else 5125, 'SCALAR', 34963); p['attributes'] = neu
    J['bufferViews'], J['accessors'], J['buffers'] = views, neu_ac, [dict(byteLength=pos)]; J['extensionsUsed'] = J['extensionsRequired'] = ['KHR_mesh_quantization']
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(pfad, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + pos) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', pos, 0x004E4942) + b''.join(teile))
