# Astro räumt auf – Modell-Werkstatt, Teil 6: moderne Schiffsrümpfe.
# Form = glatter Körper aus Querschnitten. Darauf sitzen Panzerplatten mit Fuge und Fase, Lichtlinien und Kleinteile,
# die der Oberfläche folgen. So entsteht ein dunkler Kern mit hellen Platten wie an der Außenhaut der Station.
import bmesh, math, random
from mathutils import Matrix, Vector

class Form:
    """schnitte = [(z, [(x, y), …] oder [(x, y, dz), …]), …]; alle Ringe gleich viele Punkte, gegen den Uhrzeigersinn (Blick von vorn auf den Bug).
    Zwischen den Schnitten wird weich überblendet. k = Stelle im Ring (Kommazahl, 2.5 = Mitte zwischen Punkt 2 und 3)."""
    def __init__(self, schnitte, pos=(0, 0, 0), spiegel=False):
        self.z = [s[0] for s in schnitte]; o = Vector(pos); self.r = []
        for z, pts in schnitte:
            r = [Vector((p[0], p[1], z + (p[2] if len(p) > 2 else 0))) for p in pts]
            if spiegel: r = [Vector((-p.x, p.y, p.z)) for p in reversed(r)]
            self.r.append([p + o for p in r])
        self.n = len(self.r[0]); self.spiegel = spiegel; self.oz = o.z

    def _ecke(self, i, z):
        Z = self.z; z = min(max(z, Z[0]), Z[-1]); j = 0
        while j < len(Z) - 2 and z > Z[j + 1]: j += 1
        h = Z[j + 1] - Z[j]; t = (z - Z[j]) / h; P = lambda a: self.r[a][i]
        def tang(a):
            if a == 0: return (P(1) - P(0)) / (Z[1] - Z[0])
            if a == len(Z) - 1: return (P(a) - P(a - 1)) / (Z[a] - Z[a - 1])
            return (P(a + 1) - P(a - 1)) / (Z[a + 1] - Z[a - 1])
        t2, t3 = t * t, t * t * t
        return P(j) * (2 * t3 - 3 * t2 + 1) + tang(j) * h * (t3 - 2 * t2 + t) + P(j + 1) * (3 * t2 - 2 * t3) + tang(j + 1) * h * (t3 - t2)

    def punkt(self, k, z):
        if self.spiegel: k = self.n - 1 - k
        i = math.floor(k + 1e-9); f = max(0.0, k - i); a = self._ecke(i % self.n, z)
        return a if f < 1e-6 else a.lerp(self._ecke((i + 1) % self.n, z), f)

    def normale(self, k, z, seite=0):
        e = 0.02; s = -1 if self.spiegel else 1
        dz = self.punkt(k, min(z + 0.03, self.z[-1])) - self.punkt(k, max(z - 0.03, self.z[0]))
        def n1(ka, kb):
            n = (self.punkt(kb, z) - self.punkt(ka, z)) * s; n = n.cross(dz); return n.normalized() if n.length > 1e-9 else Vector((0, 1, 0))
        if seite > 0: return n1(k, k + e)
        if seite < 0: return n1(k - e, k)
        a, b = n1(k - e, k), n1(k, k + e); m = a + b
        return m / max(0.6, m.length_squared / 2) if m.length > 1e-6 else a        # Gehrung: Platte bleibt auch an der Kante gleich dick

    def laenge(self, k0, k1, z): return max(1e-4, (self.punkt(k0, z) - self.punkt(k1, z)).length)

    # Lage auf der Fläche: lokale x-Achse läuft um den Rumpf, y nach vorn, z nach außen
    def lage(self, k, z, hoch=0.0):
        n = self.normale(k, z).normalized(); v = (self.punkt(k, z + 0.05) - self.punkt(k, z - 0.05)); v = (v - n * v.dot(n)).normalized(); u = v.cross(n)
        p = self.punkt(k, z) + n * hoch
        return Matrix(((u.x, v.x, n.x, p.x), (u.y, v.y, n.y, p.y), (u.z, v.z, n.z, p.z), (0, 0, 0, 1)))

def _netz(bm, reihen, zu=False):
    vs = [[bm.verts.new(p) for p in r] for r in reihen]
    for a, b in zip(vs, vs[1:]):
        m = len(a)
        for i in range(m if zu else m - 1):
            j = (i + 1) % m
            try: bm.faces.new((a[i], a[j], b[j], b[i]))
            except ValueError: pass
    return vs

# Kern: die ganze Form als geschlossener Körper
def kern(b, mat, F, teile=24, z0=None, z1=None, deckel=(True, True), tief=0.0):
    z0 = F.z[0] if z0 is None else z0; z1 = F.z[-1] if z1 is None else z1; m = max(2, teile // (1 if b.stufe == 0 else 2 if b.stufe == 1 else 5))
    bm = bmesh.new(); vs = _netz(bm, [[F.punkt(k, z0 + (z1 - z0) * i / m) - F.normale(k, z0 + (z1 - z0) * i / m) * tief for k in range(F.n)] for i in range(m + 1)], zu=True)
    if deckel[0]: bm.faces.new(vs[0])
    if deckel[1]: bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein(mat, bm)

# Platte auf der Form: Ringstelle k0..k1, Länge z0..z1. schraeg = (vorn, hinten): Versatz der Enden über die Breite in Metern
def platte(b, mat, F, k0, k1, z0, z1, dick=0.045, luft=0.014, fase=0.018, schraeg=(0, 0), klein=False, muster=True):
    if b.stufe == 2 and (klein or z1 - z0 < 0.8): return
    if b.stufe == 1 and klein: return
    zm = (z0 + z1) / 2; e0 = luft / F.laenge(k0, k0 + 1, zm); e1 = luft / F.laenge(k1 - 1, k1, zm)
    f0 = fase / F.laenge(k0, k0 + 1, zm); f1 = fase / F.laenge(k1 - 1, k1, zm)
    ks = [k0 + e0] + [k for k in range(math.floor(k0 + 1e-6) + 1, math.ceil(k1 - 1e-6))] + [k1 - e1]
    nz = max(1, int(math.ceil((z1 - z0) / (0.35 if b.stufe == 0 else 0.9 if b.stufe == 1 else 2.5))))
    def reihe(i, hoch, ein):
        r = []
        for j, k in enumerate(ks):
            q = (k - k0) / (k1 - k0); a = z0 + luft + schraeg[1] * q + ein; c = z1 - luft + schraeg[0] * q - ein; z = a + (c - a) * i / nz
            kk = k + (f0 * ein / fase if j == 0 and fase else 0) - (f1 * ein / fase if j == len(ks) - 1 and fase else 0)
            r.append(F.punkt(kk, z) + F.normale(kk, z, 1 if j == 0 else -1 if j == len(ks) - 1 else 0) * hoch)
        return r
    bm = bmesh.new(); f = fase if b.stufe == 0 else 0.0
    oben = _netz(bm, [reihe(i, dick, f) for i in range(nz + 1)])
    if b.stufe < 2:
        rand = lambda g: g[0] + [r[-1] for r in g[1:-1]] + list(reversed(g[-1])) + [r[0] for r in reversed(g[1:-1])]
        ro = rand(oben); lagen = []
        if f: lagen.append(rand([[bm.verts.new(p) for p in reihe(i, dick - f, 0)] for i in range(nz + 1)]))
        lagen.append(rand([[bm.verts.new(p) for p in reihe(i, -0.01, 0)] for i in range(nz + 1)]))
        for neu in lagen:
            for i in range(len(ro)):
                j = (i + 1) % len(ro); bm.faces.new((ro[i], ro[j], neu[j], neu[i]))
            ro = neu
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # offene Schale: Außenseite muss nach außen zeigen
    m = oben[len(oben) // 2][len(ks) // 2]; n = F.normale((k0 + k1) / 2, zm)
    if m.link_faces and m.link_faces[0].normal.dot(n) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    b._rein(mat, bm)
    if muster and b.stufe == 0: naehte(b, mat, F, k0, k1, z0, z1, dick, schraeg)

# feine Nähte, Nieten und Wartungsklappen auf einer Platte (fest gewürfelt aus der Lage, bei jedem Bau gleich)
def naehte(b, mat, F, k0, k1, z0, z1, dick, schraeg):
    rnd = random.Random(int((k0 * 37 + z0 * 101 + F.r[0][0].x * 13) * 100)); tief = 'haut_dunkel' if mat != 'haut_dunkel' else 'haut_mittel'
    for seg in range(math.floor(k0 + .01), math.ceil(k1 - .01)):
        a, c = max(k0, seg), min(k1, seg + 1); zm = (z0 + z1) / 2; br = F.laenge(a, c, zm); lg = z1 - z0 - abs(schraeg[0] - schraeg[1])
        if br < .3 or lg < .45: continue
        kq = lambda u: a + (c - a) * u; zq = lambda u, v: z0 + schraeg[1] * (kq(u) - k0) / (k1 - k0) + lg * v
        def strich(u, v, quer, laengs): aufbau(b, tief, F, kq(u), zq(u, v), (quer, laengs, .004), dick - .001, fase=0)
        u = rnd.uniform(.3, .7); v = rnd.uniform(.3, .7); w = rnd.random()
        if w < .7: strich(u, v / 2 + .03, .009, lg * (v - .1)); strich((u + .92) / 2, v, br * (.92 - u), .009)
        if .35 < w: q, l = min(.2, br * .3), min(.26, lg * .25); aufbau(b, 'haut_mittel' if mat == 'haut_hell' else tief, F, kq(rnd.uniform(.28, .72)), zq(.5, rnd.uniform(.72, .8)), (q, l, .012), dick - .002, fase=0)
        for uu in (.09, .91):
            for vv in (.09, .91): aufbau(b, tief, F, kq(uu), zq(uu, vv), (.022, .022, .005), dick - .001, fase=0)

# Kasten auf der Fläche: groesse = (quer, längs, hoch)
def aufbau(b, mat, F, k, z, groesse, hoch=0.0, dreh=0.0, fase=0.015):
    if b._weg(mat, max(groesse)): return
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(groesse), verts=bm.verts)
    if not b.stufe: b.kanten_fasen(bm, min(fase, min(groesse) * 0.4))
    if groesse[2] < .006: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < .5], context='FACES')          # Nieten und Nähte: nur die Oberseite
    b._rein(mat, bm, F.lage(k, z, hoch) @ Matrix.Rotation(dreh, 4, 'Z') @ Matrix.Translation((0, 0, groesse[2] / 2)))

# Lichtlinie längs (fester Ringpunkt) auf der Fläche
def linie(b, mat, F, k, z0, z1, breite=0.03, hoch=0.012):
    n = max(1, int((z1 - z0) / (0.4 if b.stufe == 0 else 1.5))); bm = bmesh.new(); reihen = []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n; M = F.lage(k, z, hoch); reihen.append([M @ Vector((-breite / 2, 0, 0)), M @ Vector((breite / 2, 0, 0))])
    _netz(bm, reihen); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(F.normale(k, (z0 + z1) / 2)) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    b._rein(mat, bm)

# Lüftung: dunkle Wanne mit schrägen Lamellen
def lueftung(b, F, k, z, quer, laengs, zahl=6, mat='haut_mittel', hoch=0.05):
    if b.stufe == 2: return
    aufbau(b, 'haut_dunkel', F, k, z, (quer, laengs, hoch))
    if b.stufe: return
    M = F.lage(k, z, hoch + 0.012)
    for i in range(zahl):
        y = -laengs / 2 + (i + 0.5) * laengs / zahl; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(quer * 0.88, laengs / zahl * 0.62, 0.014), verts=bm.verts); b._rein(mat, bm, M @ Matrix.Translation((0, y, 0)) @ Matrix.Rotation(0.5, 4, 'X'))

def schrift(b, mat, text, groesse, F, k, z, hoch=0.05, richtung=1):
    M = F.lage(k, z, hoch); b.schrift(mat, text, groesse, tuple(M.translation), tuple(M.col[2].xyz), tuple(M.col[1].xyz * richtung), dicke=0.008, fett=True)

# Ringprofil (Rahmen) aus zwei Formen: außen und innen, vorn verbunden (Saugmaul, Einlass, Düse)
def maul(b, mat, aussen, innen, teile=1):
    bm = bmesh.new()
    def wand(ringe): return _netz(bm, [[Vector(p) for p in r] for r in ringe], zu=True)
    wand(aussen + list(reversed(innen))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    b._rein(mat, bm)

# Leuchtband oder Scheibe zwischen zwei Ringen gleicher Punktzahl; b=None füllt die Fläche
def band(b, mat, r0, r1=None, nach=(0, 0, 1)):
    bm = bmesh.new()
    if r1 is None: bm.faces.new([bm.verts.new(p) for p in r0])
    else: _netz(bm, [[Vector(p) for p in r0], [Vector(p) for p in r1]], zu=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); s = Vector((0, 0, 0))
    for f in bm.faces: s += f.normal * f.calc_area()
    if s.dot(Vector(nach)) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    b._rein(mat, bm)

# Flügel, Leitwerk, Ausleger: sechseckiges Profil zwischen Wurzel und Spitze. wurzel/spitze = (Vorderkante, Hinterkante) als Punkte,
# spanne = (von, bis) und tiefe = (von, bis) als Anteile, auf = Aufschlag auf die halbe Dicke (für aufgesetzte Platten)
def fluegel(b, mat, wurzel, spitze, d0, d1, hoch, spanne=(0, 1), tiefe=(0, 1), auf=0.0, spitz=0.16):
    W, S = [Vector(p) for p in wurzel], [Vector(p) for p in spitze]; n = Vector(hoch).normalized(); ringe = []
    if b._weg(mat, (W[0] - W[1]).length * (tiefe[1] - tiefe[0])): return
    for t in spanne:
        v, h = W[0].lerp(S[0], t), W[1].lerp(S[1], t); d = (d0 + (d1 - d0) * t) / 2
        def dick(c): return d * min(1.0, c / spitz, (1 - c) / (spitz * 1.4)) + auf
        a, e = tiefe; cs = [a] + [c for c in (spitz, 1 - spitz * 1.4) if a < c < e] + [e]; q = lambda c: v.lerp(h, c)
        ringe.append([q(c) + n * max(0.004, dick(c)) for c in cs] + [q(c) - n * max(0.004, dick(c)) for c in reversed(cs)])
    bm = bmesh.new(); vs = _netz(bm, ringe, zu=True); bm.faces.new(vs[0]); bm.faces.new(vs[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not b.stufe and auf: b.kanten_fasen(bm, 0.008, 50)
    b._rein(mat, bm)

# Träger zwischen zwei Punkten, zu den Enden hin veränderlich: g0/g1 = (breit, hoch), quer = Richtung der Breite
def traeger(b, mat, p, q, g0, g1=None, quer=(1, 0, 0), fase=0.05):
    p, q = Vector(p), Vector(q); g1 = g1 or g0; d = (q - p).normalized(); u = Vector(quer); u = (u - d * u.dot(d)).normalized(); v = d.cross(u)
    if b._weg(mat, (q - p).length): return
    bm = bmesh.new(); vs = _netz(bm, [[c + u * x * g[0] / 2 + v * y * g[1] / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for c, g in ((p, g0), (q, g1))], zu=True)
    bm.faces.new(vs[0]); bm.faces.new(vs[1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not b.stufe: b.kanten_fasen(bm, min(fase, min(*g0, *g1) * .3))
    b._rein(mat, bm)

# Ebene Tafel aus Eckpunkten, liegt um hoch vor der Fläche; nach = Außenrichtung, ein = Rand nach innen
def tafel(b, mat, pts, nach, dick=0.05, ein=0.03, hoch=0.0, fase=0.018):
    P = [Vector(p) for p in pts]; n = (P[1] - P[0]).cross(P[2] - P[0]).normalized(); m = sum(P, Vector()) / len(P)
    if n.dot(Vector(nach)) < 0: n = -n; P.reverse()
    Q = []
    for i, p in enumerate(P):                                   # jede Kante um ein nach innen schieben
        a, c = (p - P[i - 1]).normalized(), (P[(i + 1) % len(P)] - p).normalized(); r = n.cross(a) + n.cross(c); Q.append(p + r * ein / max(.3, r.length_squared / 2) + n * hoch)
    bm = bmesh.new(); vs = _netz(bm, [Q, [p + n * dick for p in Q]], zu=True); bm.faces.new(vs[0]); bm.faces.new(vs[1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not b.stufe and fase: b.kanten_fasen(bm, min(fase, dick * .4))
    b._rein(mat, bm)
