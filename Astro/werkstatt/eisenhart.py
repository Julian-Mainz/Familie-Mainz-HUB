# Astro räumt auf – Modell-Werkstatt, Teil 13: gemeinsame Bausteine von Eisenhart Industrie (Raffinerie, Händlerfigur, Industrieschiffe).
# Look: dicke Stahlplatten mit blank gestoßenen Kanten, Ocker als Hausfarbe, Rostschutz-Rot an Ersatzteilen, Warnstreifen, bernsteinfarbenes Licht.
# Alles kantig und verschraubt, Rohre und Hydraulik liegen außen. Kein Türkis, kein sauberes Weiß: das sind Depot-01 und die Nordstern-Werft.
# Die Farben stehen nur hier. js/ships.js übernimmt unbekannte Materialien samt Farbe aus der GLB, dort ist nichts einzutragen.
import math, random
import bmesh
import bausteine as B, schiffbau as S, innenausbau as I
from mathutils import Matrix, Vector
PI = math.pi
LIEGE = (-PI / 2, 0, 0)                                          # Zylinder und Drehkörper senkrecht stellen
QUER = (0, PI / 2, 0)                                            # Zylinder quer zum Schiff
ST, DU, OK, RO, KA = 'eisen_stahl', 'eisen_dunkel', 'eisen_ocker', 'eisen_rost', 'eisen_kante'
MD, MB, WA, BE, LI, GL = 'metall_dunkel', 'metall_blank', 'warn', 'leucht_bernstein', 'leucht_licht', 'leucht_glut'
B.MATERIALIEN.update({
    'eisen_stahl':  ((0.205, 0.212, 0.210), 0.52, 0.45, None, 0),
    'eisen_dunkel': ((0.034, 0.036, 0.038), 0.60, 0.50, None, 0),
    'eisen_ocker':  ((0.560, 0.265, 0.030), 0.50, 0.12, None, 0),
    'eisen_rost':   ((0.230, 0.048, 0.022), 0.62, 0.15, None, 0),
    'eisen_kante':  ((0.400, 0.390, 0.365), 0.38, 0.75, None, 0),
    'eisen_boden':  ((0.092, 0.095, 0.094), 0.68, 0.30, None, 0),
    'eisen_boden2': ((0.070, 0.072, 0.072), 0.70, 0.30, None, 0),
    'eisen_fels':   ((0.120, 0.105, 0.092), 0.95, 0.00, None, 0),
    'eisen_erz':    ((0.420, 0.170, 0.070), 0.45, 0.60, None, 0),
    'eisen_silber': ((0.520, 0.530, 0.540), 0.34, 0.90, None, 0),         # Barren: Titan und Platin, Kupfer, Gold
    'eisen_kupfer': ((0.480, 0.200, 0.100), 0.36, 0.90, None, 0),
    'eisen_gold':   ((0.620, 0.380, 0.090), 0.34, 0.90, None, 0),
    'eisen_glut':   ((0.300, 0.060, 0.020), 0.70, 0.30, (0.9, 0.12, 0.01), 1.0),
    'stoff_leder':  ((0.130, 0.060, 0.028), 0.85, 0.00, None, 0),
    'leucht_glut':  ((0.0, 0.0, 0.0), 1.0, 0.0, (1.0, 0.27, 0.03), 3.2),
})
# Innenausbau (Wände, Türen, Kojen …) in den Hausfarben: gleiche Bausteine, andere Materialien
def innen_farben():
    I.H, I.M, I.D, I.O, I.T = ST, DU, 'metall_dunkel', OK, BE
    I.H = 'eisen_innen'; I.M = ST; I.D = DU
B.MATERIALIEN['eisen_innen'] = ((0.300, 0.300, 0.285), 0.55, 0.30, None, 0)

# Bau mit blanken Kanten: jede Fase an einer eisen_-Platte wird zu eisen_kante (abgestoßener Lack)
class _Kanten:
    blank = True
    def kanten_fasen(self, bm, breite, winkel=30, segmente=1):
        if breite <= 0: return
        bm.edges.ensure_lookup_table(); kanten = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(winkel)]
        if kanten: bmesh.ops.bevel(bm, geom=kanten, offset=breite, segments=segmente, profile=.5, affect='EDGES', clamp_overlap=True, material=1)
    def _rein(self, mat, teil, *a):
        mat = {'stoff_petrol': 'stoff_leder', 'leucht_tuerkis': BE}.get(mat, mat)     # Türkis gibt es bei Eisenhart nicht
        if self.blank and mat in (ST, OK, RO, 'eisen_innen') and any(f.material_index == 1 for f in teil.faces):
            k = teil.copy(); bmesh.ops.delete(k, geom=[f for f in k.faces if f.material_index != 1], context='FACES'); bmesh.ops.delete(teil, geom=[f for f in teil.faces if f.material_index == 1], context='FACES')
            for f in k.faces: f.material_index = 0
            super()._rein(KA, k, *a)
        for f in teil.faces: f.material_index = 0
        super()._rein(mat, teil, *a)
class Bau(_Kanten, B.Bau): R = None                               # R: Rahmen, den die Bausteine aus innenausbau.py erwarten
class Innen(_Kanten, I.Innen): pass

# ---------- Bausteine ----------
# Schrauben der Panzerplatten: Abstand in Metern, boden = auch die Unterseite bauen. Große Schiffe setzen weniger davon (rammbock.py)
SCHRAUBE = dict(abstand=.95, boden=True)
# Panzerplatte aus Eckpunkten (eben), mit Schrauben entlang des Rands. nach = Außenrichtung
def platte(b, mat, pts, nach, dick=.1, ein=.03, fase=.03, schrauben=True, hoch=0.0):
    S.tafel(b, mat, pts, nach, dick, ein, hoch, fase)
    if not schrauben or b.stufe: return
    P = [Vector(p) for p in pts]; n = (P[1] - P[0]).cross(P[2] - P[0]).normalized(); n = n if n.dot(Vector(nach)) > 0 else -n; m = sum(P, Vector()) / len(P)
    for i, p in enumerate(P):
        q = P[(i + 1) % len(P)]; lang = (q - p).length; k = max(1, round(lang / SCHRAUBE['abstand']))
        for j in range(k):
            r = p.lerp(q, (j + .16) / k if k > 1 else .5); r = r + (m - r).normalized() * .15 + n * (hoch + dick)
            u = (q - p).normalized(); v = n.cross(u); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.034, radius2=.028, depth=.03)
            if not SCHRAUBE['boden']: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.9], context='FACES')
            b._rein(MB, bm, Matrix(((u.x, v.x, n.x, r.x), (u.y, v.y, n.y, r.y), (u.z, v.z, n.z, r.z), (0, 0, 0, 1))))
# Viereckfläche in Platten teilen: P = vier Ecken (umlaufend), nu × nv Felder, mats wiederholt sich; aus = Felder, die frei bleiben
def felder(b, P, nach, nu, nv, mats, dick=.1, luft=.035, aus=(), schrauben=True, fase=.03):
    P = [Vector(p) for p in P]; q = lambda u, v: P[0].lerp(P[1], u).lerp(P[3].lerp(P[2], u), v); us = nu if isinstance(nu, (list, tuple)) else [i / nu for i in range(nu + 1)]; vs = nv if isinstance(nv, (list, tuple)) else [i / nv for i in range(nv + 1)]
    n = 0
    for j, (v0, v1) in enumerate(zip(vs, vs[1:])):
        for i, (u0, u1) in enumerate(zip(us, us[1:])):
            m = mats[n % len(mats)]; n += 1
            if m and (i, j) not in aus: platte(b, m, [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)], nach, dick, luft, fase, schrauben)
# Vielkant aus zwei Schnitten: a, c = gleich lange Punktlisten (3D); geschlossen
def block(b, mat, a, c, fase=.06, ohne=''):
    if b._weg(mat, max((Vector(a[0]) - Vector(p)).length for p in [*a, *c])): return
    bm = bmesh.new(); vs = S._netz(bm, [[Vector(p) for p in a], [Vector(p) for p in c]], zu=True); bm.faces.new(vs[0]); bm.faces.new(vs[1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not b.stufe: b.kanten_fasen(bm, fase)
    if ohne: bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if ('o' in ohne and f.normal.y > .9) or ('v' in ohne and f.normal.z > .9) or ('h' in ohne and f.normal.z < -.9)], context='FACES')     # offene Seiten: oben, vorn, hinten
    b._rein(mat, bm)
# Hydraulikzylinder zwischen zwei Punkten: Rohr, blanke Stange, Augen
def hydraulik(b, p, q, r=.12, anteil=.58, mat=DU):
    p, q = Vector(p), Vector(q); m = p.lerp(q, anteil); b.stab(mat, p, m, r, 14); b.stab(OK, p.lerp(q, anteil - .07), p.lerp(q, anteil + .01), r * 1.18, 14); b.stab(MB, m, q, r * .55, 12)
    for e in (p, q): b.kugel(MD, r * 1.15, tuple(e), seg=12)
# Rohr mit Kugelbögen und Schellen
def rohr(b, pts, r=.1, mat=ST, schellen=1.6, seg=12):
    pts = [Vector(p) for p in pts]
    for p, q in zip(pts, pts[1:]):
        b.stab(mat, p, q, r, seg); L = (q - p).length
        if schellen and not b.stufe:
            for i in range(int(L / schellen)): m = p.lerp(q, (i + .5) / int(L / schellen)); d = (q - p).normalized() * r * .35; b.stab(DU, m - d, m + d, r * 1.22, seg)
    for p in pts[1:-1]: b.kugel(mat, r * 1.12, tuple(p), seg=max(10, seg))
# Fachwerk: vier Gurte zwischen zwei Rechtecken, dazwischen Streben. ra/rb = vier Ecken
def fachwerk(b, ra, rb, n, r=.12, mat=DU, strebe=None, seiten=(0, 1, 2, 3), st_mat=None):
    A, C = [Vector(p) for p in ra], [Vector(p) for p in rb]; strebe = strebe or r * .6; st_mat = st_mat or mat
    for p, q in zip(A, C): b.stab(mat, p, q, r, 6)
    for i in range(n + 1):
        R = [p.lerp(q, i / n) for p, q in zip(A, C)]
        for k in seiten: b.stab(st_mat, R[k], R[(k + 1) % 4], strebe, 6)
        if i < n:
            Q = [p.lerp(q, (i + 1) / n) for p, q in zip(A, C)]
            for k in seiten: (b.stab(st_mat, R[k], Q[(k + 1) % 4], strebe, 6) if (i + k) % 2 else b.stab(st_mat, R[(k + 1) % 4], Q[k], strebe, 6))
# Warnstreifen: schräge Balken auf einer Leiste (p → q, breit quer dazu, n = Normale)
def warnleiste(b, p, q, breit, n, dick=.03, feld=.32):
    p, q, n = Vector(p), Vector(q), Vector(n).normalized(); d = (q - p); L = d.length; d.normalize(); v = n.cross(d); k = max(2, round(L / feld)); s = L / k
    if b.stufe == 2: return
    S.traeger(b, DU, p + n * dick / 2, q + n * dick / 2, (breit, dick), quer=tuple(v), fase=0)
    for i in range(k):
        a = p + d * (i * s); h = breit / 2; e = [a - v * h, a + d * s * .5 - v * h, a + d * min(s, s * 1.0) + v * h, a + d * s * .5 + v * h]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new(x + n * (dick + .004)) for x in e]); f.normal_update()
        if f.normal.dot(n) < 0: f.normal_flip()
        b._rein('eisen_ocker', bm)
# Eckige Düse nach hinten: Trichter aus vier dicken Platten, innen Glut und heller Kern
def kastenduese(b, x, y, z, w, h, lang=1.2, seg=0):
    R = lambda k, zz: [(x + sx * w / 2 * k, y + sy * h / 2 * k, zz) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    S.maul(b, ST, [R(.84, z), R(1.0, z - lang)], [R(.72, z - .1), R(.88, z - lang)]); b.kasten(DU, (w * .8, h * .8, .2), (x, y, z - .05), fase=0)
    b.kasten('leucht_duese', (w * .7, h * .68, .06), (x, y, z - .3), fase=0)
    for i in range(2): b.kasten(DU, (w * .76, .07, lang * .5), (x, y + (i - .5) * h * .3, z - .1 - lang * .4), fase=.01)
    for i in (0, 1): k = .88 + i * .08; q = z - lang * (.25 + .45 * i); [b.kasten(DU, g, p, fase=.02) for g, p in (((w * k + .12, .08, .16), (x, y + h * k / 2 + .03, q)), ((w * k + .12, .08, .16), (x, y - h * k / 2 - .03, q)), ((.08, h * k + .12, .16), (x + w * k / 2 + .03, y, q)), ((.08, h * k + .12, .16), (x - w * k / 2 - .03, y, q)))]
# Strahler im Schutzkorb: Kasten mit Leuchtfläche, Blick entlang n
def strahler(b, pos, n=(0, 0, 1), w=.5, h=.26, mat=LI):
    p, n = Vector(pos), Vector(n).normalized(); M_ = Matrix.Translation(p) @ Vector((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
    def k(m, g, o): bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=g, verts=bm.verts); b._rein(m, bm, M_ @ Matrix.Translation(o))
    k(DU, (w + .1, h + .1, .2), (0, 0, -.1)); k(mat, (w, h, .03), (0, 0, .012))
    if not b.stufe:
        for i in range(3): k(DU, (.022, h + .08, .025), (-w / 2 + (i + .5) * w / 3 , 0, .05))
# Bildschirm (nur im Entwurf mit Inhalt, im Spiel liegt dort eine lebende Anzeige): L = Lage der Mitte, z zum Betrachter
def schirm(b, L, w, h, titel, mat=BE, seed=0):
    r = random.Random(seed); I.kasten_an(b, DU, L, (w + .07, h + .07, .05), (0, 0, -.03), fase=.014); I.kasten_an(b, MD, L, (w, h, .008), fase=0); g = h * .13
    I.text_an(b, mat, L, titel, g, (0, h * .34, .008)); I.kasten_an(b, mat, L, (w * .86, .005, .004), (0, h * .23, .006), fase=0)
    for i in range(9): q = r.uniform(.08, .5) * h; I.kasten_an(b, mat if i % 3 else OK, L, (w * .05, q, .004), (-w * .38 + i * w * .055, -h * .4 + q / 2, .006), fase=0)
    I.kasten_an(b, ST, L, (w * .26, h * .1, .004), (w * .28, h * .06, .006), fase=0); I.kasten_an(b, mat, L, (w * .15, h * .1, .005), (w * .225, h * .06, .007), fase=0)
    for i in range(3): I.kasten_an(b, mat, L, (w * r.uniform(.14, .26), h * .035, .004), (w * .28, -h * (.12 + i * .1), .006), fase=0)
# Erzbrocken: verbeulte Kugel; adern = Material der Metalladern
def brocken(b, pos, r, seed=0, mat='eisen_fels', ader='eisen_erz', teile=2):
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=teile, radius=1.0); w = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() for _ in range(9)]
    for v in bm.verts:
        d = v.co.normalized(); k = 1.0
        for i, a in enumerate(w): k -= max(0, d.dot(a) - .72) * (1.1 if i < 6 else -.7)
        v.co = d * r * k * rnd.uniform(.95, 1.04)
    e = bm.copy(); weg = set(); bm.faces.ensure_lookup_table()
    for f in bm.faces:
        if ader and rnd.random() < .13: weg.add(f.index)
    e.faces.ensure_lookup_table(); bmesh.ops.delete(e, geom=[f for f in e.faces if f.index not in weg], context='FACES'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index in weg], context='FACES')
    M_ = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(rnd.uniform(0, 6), 4, 'Y'); b._rein(mat, bm, M_); (b._rein(ader, e, M_) if weg else e.free())
# Erzkiste der Eisenhart-Norm (1 Kiste = 500 Teile), Mitte im Ursprung, offen mit Erz oder zu
def kiste(b, pos, g=(1.3, 1.15, 1.5), offen=True, mat=ST, seed=0):
    x, y, z = pos; w, h, l = g; b.kasten(mat, (w - .1, h - .12, l - .1), (x, y, z), fase=.03)
    for sx in (-1, 1):
        for sz in (-1, 1): b.kasten(DU, (.13, h, .13), (x + sx * (w / 2 - .065), y, z + sz * (l / 2 - .065)), fase=.02)
    for sy in (-1, 1):
        for sx in (-1, 1): b.kasten(OK if sy > 0 else DU, (.12, .12, l - .2), (x + sx * (w / 2 - .06), y + sy * (h / 2 - .06), z), fase=.02)
        for sz in (-1, 1): b.kasten(OK if sy > 0 else DU, (w - .2, .12, .12), (x, y + sy * (h / 2 - .06), z + sz * (l / 2 - .06)), fase=.02)
    if offen and not b.stufe:
        rnd = random.Random(seed); [brocken(b, (x + rnd.uniform(-.32, .32) * w, y + h / 2 - .08, z + rnd.uniform(-.34, .34) * l), rnd.uniform(.16, .3), seed * 31 + i, teile=1) for i in range(9)]
# Mantel aus ebenen Platten: ring = [(x, y), …] umlaufend, zs = Schnitte längs; mats[k][i] Material je Seite und Abschnitt (None = frei)
def mantel(b, ring, zs, mats, dick=.1, luft=.035, versatz=(0, 0), schrauben=True, fase=.035):
    mx, my = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring); ox, oy = versatz
    for k, (p, q) in enumerate(zip(ring, ring[1:] + ring[:1])):
        m = mats[k % len(mats)]
        if not m: continue
        n = Vector((q[1] - p[1], p[0] - q[0], 0)); n = n if n.x * ((p[0] + q[0]) / 2 - mx) + n.y * ((p[1] + q[1]) / 2 - my) > 0 else -n
        for i, (z0, z1) in enumerate(zip(zs, zs[1:])):
            w = m if isinstance(m, str) else m[i % len(m)]
            if w: platte(b, w, [(p[0] + ox, p[1] + oy, z0), (q[0] + ox, q[1] + oy, z0), (q[0] + ox, q[1] + oy, z1), (p[0] + ox, p[1] + oy, z1)], n, dick, luft, fase, schrauben)
def schnitt(ring, z, k=1.0, um=None):                           # Ring als 3D-Punkte, um den Faktor k um „um“ geschrumpft
    c = um or (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)); return [(c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, z) for x, y in ring]
def achteck(x, y, a, h, c): return [(x + u, y + v) for u, v in ((-a + c, -h), (a - c, -h), (a, -h + c), (a, h - c), (a - c, h), (-a + c, h), (-a, h - c), (-a, -h + c))]
B.Bau = Bau; I.Innen = Innen; innen_farben()                     # Einstieg und Innenausbau bauen damit auch im Eisenhart-Look

# ---------- Texturen (js/eisenlook.js): jede Platte bekommt einen eigenen Ausschnitt der Textur und einen eigenen Ton ----------
B.MIT_TEXTUR = (*B.MIT_TEXTUR, 'eisen_', 'stoff_', 'gummi', 'polster')
def inseln(me):                                                  # Nummer der zusammenhängenden Teile je Schleife und eine Zufallszahl 0..1 daraus (aus der Lage, in allen Detailstufen gleich)
    import numpy as np
    n = len(me.vertices); e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); l = np.arange(n)
    while True:
        m = np.minimum(l[e[:, 0]], l[e[:, 1]]); k = l.copy(); np.minimum.at(k, e[:, 0], m); np.minimum.at(k, e[:, 1], m); k = k[k]
        if (k == l).all(): break
        l = k
    co = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); z = np.bincount(l, minlength=n).clip(1); mitte = np.stack([np.bincount(l, co[:, i], n) / z for i in range(3)], -1)
    h = np.abs(np.sin(np.round(mitte, 1) @ np.array([12.9898, 78.233, 37.719])) * 43758.5453) % 1; v = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v); return h[l[v]]
_uv, _ao, _licht = B.uv_wie_spiel, B.ao_backen, I.licht_backen
def uv_je_platte(ob, kachel=2.0):
    import numpy as np
    _uv(ob, kachel); me = ob.data; h = inseln(me); lay = me.uv_layers.active.data; u = np.zeros(len(me.loops) * 2, np.float32); lay.foreach_get('uv', u); u = u.reshape(-1, 2); u[:, 0] += np.floor(h * 97) / 8; u[:, 1] += np.floor((h * 53.7 % 1) * 89) / 8; i = np.unique(h, return_inverse=True)[1]; lo = np.full((i.max() + 1, 2), 1e9); np.minimum.at(lo, i, u); u -= np.floor(lo[i]); lay.foreach_set('uv', u.astype(np.float32).ravel())
def toenen(ob):                                                  # Platten verschieden stark verwittert
    import numpy as np
    me = ob.data; h = inseln(me); name = [m.name for m in me.materials]; stark = np.array([.26 if n in (ST, OK, RO, 'eisen_dunkel') else .16 if n.startswith('eisen_') and 'fels' not in n else 0 for n in name]); pm = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', pm); pl = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', pl)
    k = 1 - stark[np.repeat(pm, pl)] * h; ca = me.color_attributes['ao'].data; c = np.zeros(len(me.loops) * 4, np.float32); ca.foreach_get('color', c); c = c.reshape(-1, 4); c[:, :3] *= k[:, None]; ca.foreach_set('color', c.ravel())
def ao_je_platte(ob, *a, **k): _ao(ob, *a, **k); toenen(ob)
def licht_je_platte(ob, *a, **k): _licht(ob, *a, **k); toenen(ob)
B.uv_wie_spiel, B.ao_backen, I.licht_backen = uv_je_platte, ao_je_platte, licht_je_platte

# Datei der Station noch einmal um ein Drittel kleiner: Lage und Texturkoordinaten mit 16 Bit (KHR_mesh_quantization). Die Lage rechnet der Knoten zurück (Maßstab und Ort),
# die Texturkoordinaten js/eisenlook.js (extras.uvMass). Nur für Teile, die sich nicht drehen: Der Ursprung wandert in die Mitte. Kleine Teile (Händlerfigur) bleiben, wie sie sind.
def packen(pfad, ab=20000):
    import json, struct
    import numpy as np
    d = open(pfad, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); bin_ = d[28 + n:]; neu, views, acc, fertig = bytearray(), [], [], {}; T = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def roh(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return a, bin_[o:o + a['count'] * (v.get('byteStride') or T[a['componentType']] * K[a['type']])], v
    def ablegen(a, b, v): v = {k: w for k, w in v.items() if k in ('target', 'byteStride')}; v.update(buffer=0, byteOffset=len(neu), byteLength=len(b)); neu.extend(b); neu.extend(b'\0' * (-len(neu) % 4)); a = dict(a, bufferView=len(views)); a.pop('byteOffset', None); views.append(v); acc.append(a); return len(acc) - 1
    f32 = lambda i, k: np.frombuffer(roh(i)[1], np.float32).reshape(-1, k)
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        P = j['meshes'][nd['mesh']]['primitives']; gross = sum(j['accessors'][p['indices']]['count'] for p in P) // 3 > ab; assert not gross or not ({'translation', 'rotation', 'scale'} & nd.keys())
        if gross: lo = np.min([f32(p['attributes']['POSITION'], 3).min(0) for p in P], 0); hi = np.max([f32(p['attributes']['POSITION'], 3).max(0) for p in P], 0); m = (lo + hi) / 2; s = float((hi - lo).max() / 2); nd.update(translation=[float(x) for x in m], scale=[s] * 3)
        for p in P:
            A = p['attributes']
            for k, i in list(A.items()):
                a, b, v = roh(i)
                if gross and k == 'POSITION': q = np.clip(np.round((f32(i, 3) - m) / s * 32767), -32767, 32767).astype(np.int16); a = dict(a, componentType=5122, normalized=True, min=[int(x) for x in q.min(0)], max=[int(x) for x in q.max(0)]); b = np.pad(q, ((0, 0), (0, 1))).tobytes(); v = dict(v, byteStride=8)
                elif gross and k == 'TEXCOORD_0': q = f32(i, 2); g = float(max(1, np.ceil(np.abs(q).max()))); p.setdefault('extras', {})['uvMass'] = g; a = dict(a, componentType=5122, normalized=True); a.pop('min', None); a.pop('max', None); b = np.round(q / g * 32767).astype(np.int16).tobytes(); v = dict(v, byteStride=4)
                A[k] = ablegen(a, b, v)
            p['indices'] = ablegen(*roh(p['indices']))
    j.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(neu)}]); [j.__setitem__(k, sorted({*j.get(k, []), 'KHR_mesh_quantization'})) for k in ('extensionsUsed', 'extensionsRequired')]
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(pfad, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(neu)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(neu), 0x004E4942) + bytes(neu))
