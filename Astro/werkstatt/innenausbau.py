# Astro räumt auf – Modell-Werkstatt, Teil 6 (T6-5): Baukasten für begehbare Schiffsinnenräume.
# Räume entstehen aus einem Querschnitt (Wandlinie von links unten über die Decke nach rechts unten), der längs durchs Schiff läuft.
# Darauf sitzen Wandfelder mit Fuge und Fase, Spanten mit Lichtlinie, Bodenplatten und Einrichtung. Alle Maße in Schiffskoordinaten
# wie beim Außenmodell: +x links in Flugrichtung, +y oben, +z Bug.
# Licht: Jede Lampe kommt in b.lampen. licht_backen() rechnet daraus Helligkeit und Farbe in die Eckfarben, mit Schatten.
# Das Spiel braucht dann keine eigenen Lampen und die Räume sehen an Bord überall gleich aus.
import bmesh, math, random
from mathutils import Matrix, Vector
import bausteine as B

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'
B.MATERIALIEN.update({
    'stoff_petrol': ((0.030, 0.150, 0.165), 0.92, 0.0, None, 0),
    'stoff_grau':   ((0.200, 0.215, 0.235), 0.95, 0.0, None, 0),
    'stoff_sand':   ((0.420, 0.360, 0.290), 0.95, 0.0, None, 0),
    'stoff_gruen':  ((0.050, 0.230, 0.070), 0.90, 0.0, None, 0),
    'stoff_moos':   ((0.130, 0.300, 0.080), 0.90, 0.0, None, 0),
    'stoff_holz':   ((0.170, 0.092, 0.050), 0.70, 0.0, None, 0),
    'leucht_raum':  ((0.0, 0.0, 0.0), 1.0, 0.0, (1.0, 0.95, 0.88), 2.4),
})
WARM, KALT, TUERKIS, BERNSTEIN = (1.0, .82, .62), (.86, .94, 1.0), (.35, 1.0, .95), (1.0, .68, .32)

class Innen(B.Bau):
    """Bau mit Lampenliste. rahmen(M) setzt alles Folgende in einen eigenen Rahmen (für Möbel)."""
    def __init__(self, name): super().__init__(name, 0); self.lampen = []; self.R = None
    def _rein(self, mat, teil, M_=None):
        if self.R is not None: M_ = self.R @ (M_ if M_ is not None else Matrix.Identity(4))
        super()._rein(mat, teil, M_)
    def rahmen(self, pos=None, dreh=0.0): self.R = None if pos is None else Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y')
    def lampe(self, pos, farbe=WARM, staerke=1.0, weit=4.0): p = Vector(pos); self.lampen.append((self.R @ p if self.R is not None else p, farbe, staerke, weit))

# ---------- Flächen ----------
def _punkt(P, u, v): return P[0].lerp(P[1], u).lerp(P[3].lerp(P[2], u), v)
def _nach(P):                                                               # Normale; läuft das Feld in einer Ecke spitz zu, zählen die Diagonalen
    n = (P[1] - P[0]).cross(P[3] - P[0]); return (n if n.length > 1e-5 else (P[2] - P[0]).cross(P[3] - P[1])).normalized()
# Wandfeld: Vieleck aus vier Ecken (unten links, unten rechts, oben rechts, oben links, vom Raum aus gesehen), steht um dick vor
def feld(b, mat, P, dick=.03, luft=.01, fase=.012, raster=.45, hoch=0.0):
    P = [Vector(p) for p in P]; n = _nach(P); w = ((P[1] - P[0]).length + (P[2] - P[3]).length) / 2; h = ((P[3] - P[0]).length + (P[2] - P[1]).length) / 2
    if w < luft * 2 + .02 or h < luft * 2 + .02: return
    f = min(fase, (min(w, h) - 2 * luft) * .3)
    def stufen(L): k = max(1, round((L - 2 * luft - 2 * f) / raster)); return [luft / L] + [(luft + f + (L - 2 * luft - 2 * f) * i / k) / L for i in range(k + 1)] + [1 - luft / L]
    us, vs = stufen(w), stufen(h); bm = bmesh.new(); a, c = len(us), len(vs)
    V = [[bm.verts.new(_punkt(P, u, v) + n * (hoch + (dick - f if i in (0, a - 1) or j in (0, c - 1) else dick))) for i, u in enumerate(us)] for j, v in enumerate(vs)]
    for j in range(c - 1):
        for i in range(a - 1): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    rand = [V[0][i] for i in range(a)] + [V[j][a - 1] for j in range(1, c)] + [V[c - 1][i] for i in range(a - 2, -1, -1)] + [V[j][0] for j in range(c - 2, 0, -1)]
    unten = [bm.verts.new(v.co - n * (dick - f + .004)) for v in rand]
    for i in range(len(rand)): j = (i + 1) % len(rand); bm.faces.new((rand[j], rand[i], unten[i], unten[j]))
    b._rein(mat, bm)
# glatte Fläche ohne Dicke (Rückwand hinter den Fugen, Aufkleber), im Raster geteilt, damit das Licht weich verläuft
def flaeche(b, mat, P, raster=.6, hoch=0.0):
    P = [Vector(p) for p in P]; n = _nach(P); w, h = (P[1] - P[0]).length, (P[3] - P[0]).length; a, c = max(1, round(w / raster)), max(1, round(h / raster)); bm = bmesh.new()
    V = [[bm.verts.new(_punkt(P, i / a, j / c) + n * hoch) for i in range(a + 1)] for j in range(c + 1)]
    for j in range(c):
        for i in range(a): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    b._rein(mat, bm)
def teil(P, u0, u1, v0, v1): P = [Vector(p) for p in P]; return [_punkt(P, u0, v0), _punkt(P, u1, v0), _punkt(P, u1, v1), _punkt(P, u0, v1)]
# Lage auf einem Feld: lokale x-Achse nach rechts, y nach oben, z in den Raum
def lage(P, u, v, hoch=0.0):
    P = [Vector(p) for p in P]; n = _nach(P); x = (P[1] - P[0]).normalized(); y = n.cross(x); p = _punkt(P, u, v) + n * hoch
    return Matrix(((x.x, y.x, n.x, p.x), (x.y, y.y, n.y, p.y), (x.z, y.z, n.z, p.z), (0, 0, 0, 1)))
def kasten_an(b, mat, L, g, p=(0, 0, 0), rot=(0, 0, 0), fase=.008):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts); b.kanten_fasen(bm, min(fase, min(g) * .42)); b._rein(mat, bm, L @ b.matrix(p, rot))
def rund_an(b, mat, L, r, h, p=(0, 0, 0), rot=(0, 0, 0), seg=16, r2=None, fase=0.0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if fase: b.kanten_fasen(bm, fase, 40)
    b._rein(mat, bm, L @ b.matrix(p, rot))
def punkt_an(b, mat, L, r, p, seg=8):                                    # Schraubenkopf: nur eine kleine Scheibe
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=seg, radius=r); b._rein(mat, bm, L @ b.matrix(p))
def text_an(b, mat, L, t, g, p=(0, 0, 0)):
    N = L.to_3x3(); R = getattr(b, 'R', None); b.R = None
    q = L @ Vector(p); n, x = N.col[2], N.col[0]
    if R is not None: q = R @ q; n = R.to_3x3() @ n; x = R.to_3x3() @ x
    b.schrift(mat, t, g, tuple(q), tuple(n), tuple(x), dicke=.0015, fett=True); b.R = R

# ---------- Wandarten ----------
def wandfeld(b, art, P, rnd):
    P = [Vector(p) for p in P]; w, h = (P[1] - P[0]).length, (P[3] - P[0]).length; mat = {'g': H, 'm': M, 'd': D, 'o': O}.get(art[0], H)
    if art == 'x': return
    if art[0] in 'gmdo':
        feld(b, mat, P)
        if len(art) > 1 or w < .5 or h < .45: return
        L = lage(P, .5, .5, .031); k = rnd.random()                      # feine Fuge, Schrauben, kleine Klappe
        if k < .55: v = rnd.choice((-.22, .2)); kasten_an(b, D, L, (w - .07, .008, .003), (0, h * v, 0), fase=0)
        if k > .35 and w > .7: u = rnd.choice((-.28, .26)); kasten_an(b, D, L, (.008, h * .42, .003), (w * u, h * .22, 0), fase=0)
        for sx in (-1, 1):
            for sy in (-1, 1): punkt_an(b, 'metall_blank', L, .011, (sx * (w / 2 - .06), sy * (h / 2 - .06), .003))
        if k > .72 and w > .6 and h > .5: kasten_an(b, M, L, (.2, .14, .012), (w * .2, -h * .22, .004), fase=.004); kasten_an(b, 'leucht_bernstein', L, (.04, .012, .004), (w * .2 - .06, -h * .22 + .04, .012), fase=0)
    elif art == 'l':                                                      # Lüftung
        feld(b, H, P); L = lage(P, .5, .5, .03); bw, bh = w * .62, h * .5; kasten_an(b, D, L, (bw, bh, .012), fase=0); n = max(3, int(bh / .07))
        for i in range(n): kasten_an(b, M, L, (bw - .03, .034, .008), (0, -bh / 2 + (i + .5) * bh / n, .014), (-.6, 0, 0), fase=0)
    elif art == 'p':                                                      # Polster
        n = max(1, round(h / .34)); [feld(b, 'stoff_petrol' if i % 2 == 0 or n < 3 else 'stoff_petrol', teil(P, 0, 1, i / n, (i + 1) / n), dick=.055, luft=.008, fase=.022) for i in range(n)]
    elif art == 't':                                                      # Technik: dunkle Nische mit Leitungen und Kästen
        L = lage(P, .5, .5, 0); kasten_an(b, D, L, (w - .03, h - .03, .012), (0, 0, .004), fase=0)
        for i in range(4): x = -w * .36 + i * .085; rund_an(b, ('metall_blank', M, O, M)[i], L, .024, h - .04, (x, 0, .05), (math.pi / 2, 0, 0), 10); [kasten_an(b, D, L, (.07, .03, .05), (x, v * h, .05), fase=.006) for v in (-.3, .28)]
        for i, v in enumerate((-.27, .02, .3)):
            kasten_an(b, M if i != 1 else H, L, (w * .42, h * .23, .07), (w * .2, v * h, .045), fase=.012); kasten_an(b, 'leucht_anzeige' if i else 'leucht_gruen', L, (w * .12, .018, .004), (w * .11, v * h + h * .05, .082), fase=0)
            for q in range(3): rund_an(b, 'metall_blank', L, .012, .01, (w * .24 + q * .045, v * h - h * .04, .084), seg=8)
    elif art == 's':                                                      # Spind mit Griff
        n = max(1, round(w / .62))
        for i in range(n):
            Q = teil(P, i / n, (i + 1) / n, 0, 1); feld(b, H if i % 2 == 0 else M, Q, dick=.05); L = lage(Q, .5, .5, .05); q = w / n
            kasten_an(b, D, L, (.05, .24, .02), (q * .32, 0, .004), fase=.008); kasten_an(b, 'metall_blank', L, (.018, .18, .02), (q * .32, 0, .02), fase=.006); [kasten_an(b, D, L, (q * .5, .012, .003), (-q * .05, h * .34 - j * .035, .001), fase=0) for j in range(4)]

# Raum aus Querschnitten: schnitte = [(z, [(x, y), …])], Wandlinie von links unten (+x) über die Decke nach rechts unten (−x).
# arten = je Kante der Wandlinie eine Folge von Wandarten längs z (wird wiederholt), teil_z = Feldlänge
def raum(b, schnitte, arten, teil_z=1.0, seed=1, auslassen=None, rueck=D, tief=.05):
    rnd = random.Random(seed)
    def linie(z):
        for (z0, p0), (z1, p1) in zip(schnitte, schnitte[1:]):
            if z <= z1 + 1e-6: t = (z - z0) / (z1 - z0); return [Vector((a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, z)) for a, c in zip(p0, p1)]
    z0, z1 = schnitte[0][0], schnitte[-1][0]; n = max(1, round((z1 - z0) / teil_z))
    for j in range(n):
        za, zb = z0 + (z1 - z0) * j / n, z0 + (z1 - z0) * (j + 1) / n; A, C = linie(za), linie(zb)
        for i in range(len(A) - 1):
            P = [A[i], C[i], C[i + 1], A[i + 1]]                          # von innen gesehen
            if auslassen and auslassen(i, za, zb): continue
            nn = _nach(P); R = [p - nn * tief for p in P]
            for q in ((0, 1) if i == 0 else (3, 2) if i == len(A) - 2 else ()): R[q] = R[q] - Vector((0, .09, 0))      # Rückwand bis unter den Boden, sonst sieht man am Rand durch einen Spalt nach draußen
            flaeche(b, rueck, R)
            art = arten[i][j % len(arten[i])] if arten[i] else 'x'; hh = (P[3] - P[0]).length
            wandfeld(b, art, P, rnd)
    return linie
# Spant: kräftiger Rahmen entlang der Wandlinie, innen eine Lichtlinie
def spant(b, L, breit=.16, tief=.12, mat=D, licht=T, kanten=None, dicke_licht=.02):
    m = sum(L, Vector()) / len(L)
    for i in range(len(L) - 1):
        if kanten is not None and i not in kanten: continue
        p, q = L[i], L[i + 1]; d = (q - p).normalized(); n = Vector((0, 0, 1)).cross(d); n = n if n.dot(m - (p + q) / 2) > 0 else -n
        e = .05; R = Matrix(((d.x, 0, n.x, 0), (d.y, 0, n.y, 0), (d.z, 1, n.z, 0), (0, 0, 0, 1))); c = (p + q) / 2 + n * tief / 2; lang = (q - p).length + e
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(lang, breit, tief), verts=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b.kanten_fasen(bm, .025)
        T_ = Matrix.Translation(c) @ R
        if R.to_3x3().determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        b._rein(mat, bm, T_)
        if licht and lang > .5: bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(lang - .3, dicke_licht, .012), verts=bm.verts); (bmesh.ops.reverse_faces(bm, faces=bm.faces) if R.to_3x3().determinant() < 0 else None); b._rein(licht, bm, Matrix.Translation(c + n * (tief / 2 + .002)) @ R)
# Boden: Laufbahn aus Gummiplatten in der Mitte, helle Randplatten, Lichtlinien dazwischen
def boden(b, x0, x1, z0, z1, y, bahn=.9, teil_z=1.0, licht=T, mats=(M, D)):
    P = lambda xa, xb, za, zb: [(xb, y, za), (xa, y, za), (xa, y, zb), (xb, y, zb)]
    b.kasten(D, (x1 - x0, .08, z1 - z0), ((x0 + x1) / 2, y - .075, (z0 + z1) / 2), fase=0); n = max(1, round((z1 - z0) / teil_z)); m = (x0 + x1) / 2
    for j in range(n):
        za, zb = z0 + (z1 - z0) * j / n, z0 + (z1 - z0) * (j + 1) / n; a, c = m - bahn / 2, m + bahn / 2
        def f(mat, xa, xb, dick=.03): feld(b, mat, P(xa, xb, za, zb), dick=dick, hoch=-.035, raster=.4, fase=.008)
        if x1 - x0 <= bahn + .1: f(mats[1], x0, x1); a, c = x0 + .06, x1 - .06
        else:
            f(mats[1], a, c)
            for xa, xb in ((x0, a - .06), (c + .06, x1)):
                k = max(1, round((xb - xa) / 1.1)); [f(mats[0], xa + (xb - xa) * i / k, xa + (xb - xa) * (i + 1) / k) for i in range(k)]
        nr = max(2, int((zb - za) / .16))                                  # Querrippen gegen Rutschen
        for i in range(nr): b.kasten('gummi', (c - a - .16, .008, .05), ((a + c) / 2, y - .002, za + (i + .5) * (zb - za) / nr), fase=0)
    if licht and x1 - x0 > bahn + .1:
        for x in (m - bahn / 2 - .03, m + bahn / 2 + .03): b.kasten(licht, (.022, .012, z1 - z0 - .1), (x, y - .01, (z0 + z1) / 2), fase=0)
# Lichtfeld in der Decke mit Rahmen; leuchtet nach unten
def deckenlicht(b, x, y, z, breit, lang, farbe=WARM, staerke=1.0, weit=4.0, mat='leucht_raum', stueck=.7):
    b.kasten(D, (breit + .1, .07, lang + .1), (x, y - .03, z), fase=.015); b.kasten(mat, (breit, .012, lang), (x, y - .068, z), fase=0); n = max(1, round(lang / stueck))
    for i in range(n): b.lampe((x, y - .16, z - lang / 2 + (i + .5) * lang / n), farbe, staerke / n, weit)
# Trennwand quer zum Schiff (Blick nach −z oder +z) aus Außenlinie und Türöffnung (x0, x1, y0, y1)
def schott(b, z, seite, linie, tuer, y0, arten=('g', 'm', 'g'), rahmen=O, dick=.1, raster=1.0):
    L = [(p[0], p[1]) for p in linie]; tx0, tx1, ty1 = tuer; s = seite
    def an_x(x, unten):                                                    # Höhe der Wandlinie an der Stelle x
        ys = []
        for (xa, ya), (xb, yb) in zip(L, L[1:]):
            if min(xa, xb) - 1e-6 <= x <= max(xa, xb) + 1e-6 and abs(xa - xb) > 1e-6: ys.append(ya + (yb - ya) * (x - xa) / (xb - xa))
        return max(ys) if ys else y0
    xs = sorted({round(p[0], 3) for p in L} | {tx0, tx1}); breit = max(p[0] for p in L); fein = [xs[0]]
    for a, c in zip(xs, xs[1:]): k = max(1, round((c - a) / raster)); fein += [a + (c - a) * i / k for i in range(1, k + 1)]
    zz = z + s * dick / 2; rnd = random.Random(int(z * 77) + s)
    Q = lambda a, c, u0, u1, o0, o1: [(c, u1, zz), (a, u0, zz), (a, o0, zz), (c, o1, zz)] if s < 0 else [(a, u0, zz), (c, u1, zz), (c, o1, zz), (a, o0, zz)]
    unten = lambda x: next((ya + (yb - ya) * (x - xa) / (xb - xa) for (xa, ya), (xb, yb) in [(L[0], L[1]), (L[-1], L[-2])] if abs(xb - xa) > .02 and min(xa, xb) <= x <= max(xa, xb) and abs(x) > min(abs(xa), abs(xb))), y0)
    for a, c in zip(fein, fein[1:]):
        m = (a + c) / 2; ua, uc = max(y0, unten(a)), max(y0, unten(c)); oa, oc = an_x(a, 0), an_x(c, 0)
        if tx0 - 1e-4 < m < tx1 + 1e-4: ua = uc = ty1
        hoehe = min(oa - ua, oc - uc); mitte = max(oa - ua, oc - uc)
        if mitte < .05: continue
        flaeche(b, D, Q(a, c, *(u - .09 if u < y0 + .001 else u for u in (ua, uc)), oa, oc), hoch=-.02)
        if hoehe > 1.5: wandfeld(b, arten[0], Q(a, c, ua, uc, ua + .95, uc + .95), rnd); wandfeld(b, arten[1], Q(a, c, ua + .95, uc + .95, ua + 1.12, uc + 1.12), rnd); wandfeld(b, arten[2], Q(a, c, ua + 1.12, uc + 1.12, oa, oc), rnd)
        else: wandfeld(b, arten[2], Q(a, c, ua, uc, oa, oc), rnd)
    if rahmen and s > 0: tuerrahmen(b, ((tx0 + tx1) / 2, y0, z), tx1 - tx0, ty1 - y0, 0.0, dick, rahmen)
# Türrahmen um eine Öffnung, dreh = Drehung um die Hochachse (0 = Tür quer zum Schiff)
def tuerrahmen(b, pos, w, h, dreh=0.0, dick=.1, mat=O, schrift=None):
    R0 = b.R; b.R = (R0 or Matrix.Identity(4)) @ Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'); t = dick + .12
    for s in (-1, 1): b.kasten(D, (.16, h + .16, t), (s * (w / 2 + .07), h / 2 + .06, 0), fase=.03); [b.kasten(T, (.02, h - .3, .012), (s * (w / 2 + .07), h / 2, e * (t / 2 + .002)), fase=0) for e in (-1, 1)]; b.kasten(mat, (.03, h - .1, t * .7), (s * (w / 2 - .005), h / 2, 0), fase=.006)
    b.kasten(D, (w + .3, .18, t + .02), (0, h + .08, 0), fase=.03); b.kasten(mat, (w * .6, .07, t + .05), (0, h + .09, 0), fase=.012); b.kasten(M, (w, .02, t), (0, .002, 0), fase=.004); b.R = R0
# Türflügel (eigenes Objekt je Hälfte, Mitte der Tür im Ursprung): s = -1/+1, das Spiel schiebt sie auseinander
def tuerfluegel(b, w, h, s, dick=.06, mat=H, text=None):
    x = s * w / 4; b.kasten(D, (w / 2 - .004, h - .01, dick * .7), (x, h / 2, 0), fase=.01)
    for e in (-1, 1):
        for y0, y1, m in ((.03, .62, M), (.66, 1.02, mat), (1.42, h - .03, mat)):
            P = [(x - s * 0 - (w / 4 - .02), y0, e * dick * .35), (x + (w / 4 - .02), y0, e * dick * .35), (x + (w / 4 - .02), y1, e * dick * .35), (x - (w / 4 - .02), y1, e * dick * .35)]
            if e < 0: P = [P[1], P[0], P[3], P[2]]
            feld(b, m, P, dick=.02, luft=.004, fase=.008)
        b.kasten('glas_kanzel', (w / 2 - .12, .3, .012), (x + s * .01, 1.22, e * dick * .4), fase=0); b.kasten('leucht_bernstein', (.012, h - .5, .008), (s * .03, h / 2, e * (dick * .35 + .022)), fase=0)
def treppe(b, x0, x1, z0, z1, y0, y1, n, licht=T):
    dz, dy = (z1 - z0) / n, (y1 - y0) / n; m, w = (x0 + x1) / 2, x1 - x0
    for i in range(n):
        y = y0 + (i + 1) * dy; z = z0 + (i + .5) * dz; b.kasten(M, (w, .05, dz + .03), (m, y - .025, z), fase=.008); b.kasten(D, (w, dy, .02), (m, y - dy / 2 - .02, z0 + i * dz + .012), fase=0)
        b.kasten('gummi', (w - .16, .008, dz * .5), (m, y + .001, z), fase=0); b.kasten(licht, (w - .1, .014, .012), (m, y - .055, z0 + i * dz - .004), fase=0)
def handlauf(b, punkte, r=.022, stuetzen=None, mat='metall_blank'):
    for p, q in zip(punkte, punkte[1:]): b.stab(mat, p, q, r, 10)
    for p in punkte: b.kugel(mat, r, tuple(p), seg=10)
    for p, q in stuetzen or []: b.stab(D, p, q, r * .8, 8)

def kissen(b, mat, g, pos=(0, 0, 0), rot=(0, 0, 0), rund=.5, seg=22):      # weiches Polster: bauchiger Quader ohne harte Kanten, Mitte in pos
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    for v in bm.verts: v.co = Vector([math.copysign(abs(c) ** rund, c) * w / 2 for c, w in zip((v.co.x, v.co.z, -v.co.y), g)])
    b._rein(mat, bm, b.matrix(pos, rot))
# ---------- Einrichtung (im eigenen Rahmen: Rückseite z = 0, Vorderseite +z, Mitte x = 0, Boden y = 0) ----------
# wand: Die Koje hat keine eigene Rückwand, dahinter liegt die Bordwand (schräg oder im Bug schmaler). wand(x) sagt, wie weit sie an der Stelle x vorsteht;
# Lampe, Bildschirm und Regal sitzen dann darauf. orte = x von Lampe, Bildschirm, Regal. Eine Rückwand vor einer schrägen Bordwand gibt Flackern!
def koje(b, lang=2.05, tief=.86, etagen=(.42, 1.72), hoehe=2.5, wand=None, orte=None):
    xl, xb, xr = orte or (lang / 2 - .3, 0, -lang / 2 + .4); w = wand or (lambda x: 0.0); wr = max(w(xr - .25), w(xr + .25))
    for s in (-1, 1): b.kasten(H, (.07, hoehe, tief), (s * (lang / 2 + .035), hoehe / 2, tief / 2), fase=.02); b.kasten(T, (.012, hoehe - .5, .012), (s * (lang / 2 + .035), hoehe / 2, tief + .004), fase=0)
    b.kasten(H, (lang, .06, tief), (0, hoehe - .03, tief / 2), fase=.015)
    for i, y in enumerate(etagen):
        b.kasten(M, (lang, .1, tief), (0, y - .1, tief / 2), fase=.015); b.kasten(O, (lang - .1, .03, .012), (0, y - .1, tief + .002), fase=0)
        b.kasten('stoff_grau', (lang - .06, .15, tief - .06), (0, y + .025, tief / 2), fase=.045); b.kasten('stoff_petrol', (lang * .62, .05, tief - .02), (-lang * .17, y + .11, tief / 2 + .01), fase=.02); kissen(b, 'stoff_sand', (.38, .15, tief * .66), (lang / 2 - .26, y + .165, tief / 2), (0, 0, .1))
        b.kasten('stoff_grau', (.32, .055, tief - .015), (lang * .1, y + .125, tief / 2 + .01), fase=.02)
        if not wand: flaeche(b, 'stoff_grau', [(-lang / 2, y + .1, .01), (lang / 2, y + .1, .01), (lang / 2, y + 1.0, .01), (-lang / 2, y + 1.0, .01)])
        b.kasten(D, (.3, .1, .06), (xl, y + .78, .04 + w(xl)), fase=.015); b.kasten('leucht_raum', (.24, .03, .012), (xl, y + .75, .072 + w(xl)), fase=0); b.lampe((xl, y + .66, .24 + w(xl)), WARM, .16, 1.5)
        b.kasten(M, (.5, .04, .16), (xr, y + .72, .09 + wr), fase=.01); [b.kasten((O, H, 'stoff_petrol')[k], (.04, .18 - k * .02, .12), (xr - .12 + k * .055, y + .83 - k * .01, .09 + wr), (0, 0, .06 * k), fase=.004) for k in range(3)]
        b.kasten('leucht_anzeige', (.22, .13, .012), (xb, y + .74, .02 + max(w(xb - .13), w(xb + .13))), fase=0); b.kasten(D, (.27, .18, .01 if not wand else .05), (xb, y + .74, .015 - (.02 if wand else 0) + max(w(xb - .13), w(xb + .13))), fase=.004)
    if len(etagen) > 1:
        x = -lang / 2 + .3
        for dx in (-.16, .16): b.stab('metall_blank', (x + dx, .05, tief + .06), (x + dx, etagen[1] + .3, tief + .06), .018, 10)
        for i in range(5): b.stab('metall_blank', (x - .16, .32 + i * .3, tief + .06), (x + .16, .32 + i * .3, tief + .06), .015, 8)
    b.kasten(D, (lang - .1, .24, .02), (0, .17, tief - .1), fase=0); [b.kasten(M, (lang / 2 - .1, .2, .03), (s * lang / 4, .17, tief - .08), fase=.01) or b.kasten('metall_blank', (.16, .02, .02), (s * lang / 4, .22, tief - .055), fase=.005) for s in (-1, 1)]
def kueche(b, w=1.6, tief=.6, ober=1.45, schrank=True, wand=None):         # schrank=False: ohne Oberschränke (unter Fenstern); wand = Rückwand als Linie [(x, z), …] vor einer Bordwand, die nicht gerade ist
    b.kasten(D, (w, .1, tief - .08), (0, .05, tief / 2 - .04), fase=0); n = max(2, round(w / .52)); q = w / n
    b.kasten(D, (w, .8, tief - .04), (0, .5, tief / 2 - .02), fase=0)
    for i in range(n): x = -w / 2 + (i + .5) * q; b.kasten(H if i % 2 == 0 else M, (q - .012, .76, .03), (x, .49, tief - .03), fase=.01); b.kasten('metall_blank', (q * .5, .018, .03), (x, .8, tief - .005), fase=.006)
    b.kasten(M, (w + .02, .045, tief + .03), (0, .92, tief / 2), fase=.012); b.kasten('metall_blank', (.42, .012, .32), (-w * .24, .945, tief / 2), fase=.004); b.kasten(D, (.36, .012, .26), (-w * .24, .95, tief / 2), fase=0); b.stab('metall_blank', (-w * .24, .94, .1), (-w * .24, 1.18, .1), .014, 8); b.stab('metall_blank', (-w * .24, 1.18, .1), (-w * .24, 1.15, .26), .012, 8)
    W = wand or [(-w / 2, .012), (w / 2, .012)]; [flaeche(b, M, [(xa, .94, za), (xc, .94, zc), (xc, ober, zc), (xa, ober, za)], raster=.3) for (xa, za), (xc, zc) in zip(W, W[1:])]; b.kasten('leucht_raum', (w - .1, .014, .03), (0, ober - .012, .28), fase=0); [b.lampe((x * w, ober - .1, .36), WARM, .2, 1.6) for x in (-.25, .25)]
    if schrank: b.kasten(D, (w, .52, .33), (0, ober + .26, .165), fase=0)
    for i in range(n if schrank else 0): x = -w / 2 + (i + .5) * q; b.kasten(H if i != 1 else O, (q - .012, .5, .03), (x, ober + .26, .34), fase=.01); b.kasten(D, (.1, .02, .02), (x, ober + .06, .36), fase=.004)
    x = w * .22                                                           # Kaffeemaschine mit zwei Bechern
    b.kasten(D, (.3, .34, .26), (x, 1.11, .2), fase=.03); b.kasten(M, (.26, .07, .12), (x, 1.24, .35), fase=.015); b.kasten('leucht_gruen', (.05, .015, .004), (x - .07, 1.25, .412), fase=0); b.kasten('leucht_anzeige', (.08, .03, .004), (x + .05, 1.25, .412), fase=0); b.kasten('metall_blank', (.24, .015, .14), (x, .955, .37), fase=.004)
    for dx, m in ((-.05, O), (.06, H)): b.zylinder(m, .034, .038, .085, (x + dx, 1.005, .37), (-math.pi / 2, 0, 0), 16, fase=.004)
    b.kasten('stoff_sand', (.13, .2, .1), (w * .42, 1.04, .16), fase=.02); b.kasten(O, (.132, .06, .102), (w * .42, 1.05, .16), fase=.01)
def anzugplatz(b, w=1.0, h=2.25):
    b.kasten(D, (w - .06, h, .06), (0, h / 2, .03), fase=.01)
    for s in (-1, 1): b.kasten(H, (.1, h, .42), (s * (w / 2 - .05), h / 2, .21), fase=.025); b.kasten(T, (.016, h - .4, .012), (s * (w / 2 - .05), h / 2, .424), fase=0)
    b.kasten(H, (w, .12, .5), (0, h - .06, .25), fase=.03); b.kasten('leucht_raum', (w - .3, .012, .2), (0, h - .126, .26), fase=0); b.lampe((0, h - .3, .42), KALT, .4, 2.0); b.kasten(M, (w - .03, .1, .5), (0, .05, .25), fase=.02); b.kasten('warn', (w - .2, .006, .06), (0, .102, .44), fase=0)
    # Anzug: Stiefel, Beine, Rumpf, Arme, Helm
    for s in (-1, 1):
        b.kasten(D, (.13, .12, .26), (s * .11, .16, .26), fase=.03); b.zylinder(H, .085, .1, .42, (s * .11, .46, .22), (-math.pi / 2, 0, 0), 14, fase=.02); b.zylinder(O, .106, .106, .05, (s * .11, .56, .22), (-math.pi / 2, 0, 0), 14); b.zylinder(H, .1, .12, .32, (s * .1, .84, .21), (-math.pi / 2, 0, 0), 14, fase=.02)
        b.kugel(M, .1, (s * .29, 1.4, .2), seg=14); b.stab(H, (s * .31, 1.38, .2), (s * .35, 1.1, .22), .075, 12); b.zylinder(O, .08, .08, .05, (s * .34, 1.16, .216), (-math.pi / 2 + .05, 0, 0), 14); b.stab(H, (s * .35, 1.1, .22), (s * .34, .86, .28), .064, 12); b.kugel(D, .07, (s * .34, .8, .29), seg=12)
    b.kasten(H, (.42, .5, .26), (0, 1.2, .2), fase=.08); b.kasten(M, (.24, .2, .06), (0, 1.24, .345), fase=.02); b.kasten('leucht_tuerkis', (.1, .02, .006), (-.04, 1.29, .378), fase=0); b.kasten('leucht_bernstein', (.03, .02, .006), (.06, 1.29, .378), fase=0); b.kasten(D, (.44, .07, .28), (0, .98, .2), fase=.02)
    b.zylinder(M, .15, .15, .06, (0, 1.49, .2), (-math.pi / 2, 0, 0), 20, fase=.01); b.kugel(H, .175, (0, 1.64, .19), seg=22); b.kugel('glas_kanzel', .15, (0, 1.645, .235), seg=18, scale=(1, .86, 1)); [b.zylinder(O, .04, .04, .03, (s * .172, 1.64, .19), (0, math.pi / 2, 0), 12) for s in (-1, 1)]
    b.stab('gummi', (.2, 1.3, .1), (.38, 1.75, .08), .016, 8); b.kasten('leucht_gruen', (.05, .05, .012), (.38, 1.8, .07), fase=0)
def bank_tisch(b, w=1.5, tisch=True):
    b.kasten(M, (w, .38, .44), (0, .19, .24), fase=.02); b.kasten('stoff_petrol', (w - .02, .12, .5), (0, .44, .27), fase=.045); b.kasten('stoff_petrol', (w - .02, .5, .12), (0, .76, .07), (-.12, 0, 0), fase=.045); b.kasten(T, (w - .1, .014, .012), (0, .06, .464), fase=0)
    if tisch:
        b.zylinder(D, .05, .05, .68, (0, .36, .95), (-math.pi / 2, 0, 0), 14); b.zylinder(D, .2, .16, .04, (0, .02, .95), (-math.pi / 2, 0, 0), 20, fase=.008); b.kasten(M, (w * .72, .035, .56), (0, .72, .95), fase=.012); b.kasten(O, (w * .72 + .01, .012, .57), (0, .715, .95), fase=.003)
        b.zylinder(H, .036, .04, .09, (-.2, .785, .85), (-math.pi / 2, 0, 0), 16, fase=.004); b.kasten(D, (.26, .012, .18), (.12, .745, .98), (0, .3, 0), fase=.004); b.kasten('leucht_anzeige', (.23, .004, .15), (.12, .752, .98), (0, .3, 0), fase=0)
def sitz(b, sitzhoehe=.5, arm=True):                                       # Pilotensitz auf Schiene, Blick +z, Mitte über der Säule
    b.kasten(D, (.34, .06, .9), (0, .03, 0), fase=.015); b.zylinder(D, .11, .09, sitzhoehe - .2, (0, .06 + (sitzhoehe - .2) / 2, 0), (-math.pi / 2, 0, 0), 18); b.kasten(M, (.5, .08, .5), (0, sitzhoehe - .12, 0), fase=.02)
    b.kasten('polster', (.5, .13, .52), (0, sitzhoehe - .02, .03), (-.06, 0, 0), fase=.05); b.kasten(O, (.06, .135, .5), (0, sitzhoehe - .018, .03), (-.06, 0, 0), fase=.02)
    b.kasten(H, (.52, .82, .09), (0, sitzhoehe + .42, -.33), (-.16, 0, 0), fase=.035); b.kasten('polster', (.46, .74, .1), (0, sitzhoehe + .42, -.265), (-.16, 0, 0), fase=.045); b.kasten(H, (.32, .26, .1), (0, sitzhoehe + .95, -.42), (-.1, 0, 0), fase=.035); b.kasten('polster', (.27, .2, .08), (0, sitzhoehe + .95, -.36), (-.1, 0, 0), fase=.035)
    for s in (-1, 1): b.kasten('polster', (.09, .6, .15), (s * .25, sitzhoehe + .4, -.24), (-.16, 0, 0), fase=.035); b.kasten(O, (.045, .62, .02), (s * .13, sitzhoehe + .42, -.205), (-.16, 0, 0), fase=.006)
    if arm:
        for s in (-1, 1): b.kasten(M, (.08, .05, .4), (s * .34, sitzhoehe + .2, -.02), fase=.015); b.kasten('polster', (.09, .035, .34), (s * .34, sitzhoehe + .24, -.02), fase=.015); b.stab(D, (s * .3, sitzhoehe - .1, -.12), (s * .34, sitzhoehe + .18, -.12), .02, 8)
    b.kasten(D, (.4, .16, .02), (0, sitzhoehe + .52, -.385), (-.16, 0, 0), fase=.006); b.kasten('leucht_tuerkis', (.24, .014, .006), (0, sitzhoehe + .56, -.4), (-.16, 0, 0), fase=0)
def pult(b, w=1.4, schirme=2, hoehe=1.0, tief=.55, schirm=(.1, -.08)):    # schirm = Abstand von der Rückwand, Neigung                        # Stehpult an der Wand mit geneigtem Bedienfeld; Bildschirmrahmen, der Inhalt kommt aus dem Spiel
    b.kasten(D, (w, .1, tief - .1), (0, .05, tief / 2 - .05), fase=0); b.kasten(M, (w, hoehe - .2, tief - .08), (0, .1 + (hoehe - .2) / 2, tief / 2 - .04), fase=.02); b.kasten(H, (w + .04, .05, tief), (0, hoehe - .08, tief / 2), (.14, 0, 0), fase=.015); b.kasten(T, (w - .1, .012, .01), (0, .16, tief - .072), fase=0)
    L = Matrix.Translation(Vector((0, hoehe - .05, tief / 2))) @ Matrix.Rotation(-math.pi / 2 + .14, 4, 'X')
    kasten_an(b, D, L, (w - .08, tief - .16, .01), fase=.003); f = [M, 'leucht_anzeige', M, 'leucht_bernstein', M, M, 'leucht_gruen', M]
    for i in range(int((w - .2) / .07)): kasten_an(b, f[i % 8], L, (.045, .028, .014), (-w / 2 + .14 + i * .07, .08, .008), fase=.004); (kasten_an(b, f[(i * 3 + 2) % 8], L, (.045, .028, .014), (-w / 2 + .14 + i * .07, .03, .008), fase=.004) if i % 4 else rund_an(b, 'metall_blank', L, .018, .02, (-w / 2 + .14 + i * .07, .02, .012), seg=14))
    for i in range(schirme): x = (i - (schirme - 1) / 2) * (w / schirme); schirmrahmen(b, (x, hoehe + .42, schirm[0]), w / schirme - .1, .44, schirm[1])
def schirmrahmen(b, pos, w, h, neig=-.08):
    L = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(neig, 4, 'X'); kasten_an(b, D, L, (w + .07, h + .07, .05), (0, 0, -.03), fase=.014); kasten_an(b, M, L, (w * .3, h * .5, .06), (0, 0, -.07), fase=.01)
def wuerfel(b, g=.72, seed=0):                                             # gepresster Schrottwürfel: Mitte unten im Ursprung
    r = random.Random(seed); b.kasten(D, (g * .93, g * .9, g * .93), (0, g / 2, 0), fase=.02); f = [M, H, 'metall_dunkel', 'metall_blank', O, M, 'container_petrol', H]
    for ax in range(3):
        for s in (-1, 1):
            if ax == 1 and s < 0: continue
            for i in range(11):
                u, v = r.uniform(-.34, .34) * g, r.uniform(-.34, .34) * g; a, c, d = r.uniform(.1, .34) * g, r.uniform(.06, .22) * g, r.uniform(.03, .09); e = s * g * .465; rot = [r.uniform(-.16, .16) for _ in range(3)]
                p, q = [(e, u, v), (u, e, v), (u, v, e)][ax], [(d, a, c), (a, d, c), (a, c, d)][ax]; b.kasten(r.choice(f), q, (p[0], p[1] + g / 2, p[2]), rot, fase=.006)
    for x in (-.24, .24): b.kasten('metall_blank', (.05, g + .01, g + .01), (x * g / .72, g / 2, 0), fase=.004)
    b.kasten('leucht_anzeige', (.12, .06, .006), (0, g * .75, g / 2 + .008), fase=0); b.kasten(D, (.18, .1, .01), (0, g * .75, g / 2 + .002), fase=.003)

# ---------- Licht in die Eckfarben ----------
def licht_backen(ob, lampen, umgebung=(.2, .215, .235), proben=20, abstand=.7, hell=1.0):
    from mathutils.bvhtree import BVHTree
    me = ob.data; me.calc_normals_split(); ohne = {i for i, m in enumerate(me.materials) if m.name.startswith(('glas', 'leucht'))}; bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in ohne], context='FACES'); baum = BVHTree.FromBMesh(bm); bm.free()
    richt = [Vector((math.sqrt((i + .5) / proben) * math.cos(6.2832 * ((i * .618034) % 1)), math.sqrt((i + .5) / proben) * math.sin(6.2832 * ((i * .618034) % 1)), math.sqrt(1 - (i + .5) / proben))) for i in range(proben)]
    L = [(B.SPIEL_ZU_BLENDER @ Vector(p), f, s, w) for p, f, s, w in lampen]
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
    ca = me.color_attributes['ao']; me.color_attributes.active_color = ca; cache = {}
    for l in me.loops:
        n = Vector(l.normal); key = (l.vertex_index, round(n.x, 2), round(n.y, 2), round(n.z, 2)); c = cache.get(key)
        if c is None:
            p = me.vertices[l.vertex_index].co + n * .01; q = Vector((0, 0, 1)).rotation_difference(n); dunkel = 0.0
            for d in richt:
                t = baum.ray_cast(p, q @ d, abstand)
                if t[0] is not None: dunkel += 1 - (t[3] / abstand) ** .7
            ao = max(.12, 1 - dunkel / proben); E = [u * ao for u in umgebung]
            for lp, f, s, w in L:
                v = lp - p; a = v.length
                if a > w * 2.2: continue
                k = v.dot(n) / max(a, 1e-4); k = (k * .82 + .18)             # weiches Streulicht um die Kante
                if k <= 0: continue
                g = s * k * 2.6 / (a * a + .55) * max(0.0, 1 - (a / (w * 2.2)) ** 2)
                if g < .004: continue
                if baum.ray_cast(p, v / a, a - .05)[0] is not None: g *= .1
                for i in range(3): E[i] += g * f[i] * (.55 + .45 * ao)
            c = cache[key] = tuple(1 - math.exp(-e * hell * 1.25) for e in E) + (1.0,)
        ca.data[l.index].color = c

# ---------- Schleuse ----------
# Wand quer zur Schiffsachse x (Blick auf sie aus Richtung seite) mit Türöffnung (z0, z1, Oberkante)
def wand_x(b, x, seite, z0, z1, y0, y1, tuer, rnd, arten=('g', 'g')):
    def q(a, c, u, o): return [(x, u, c), (x, u, a), (x, o, a), (x, o, c)] if seite > 0 else [(x, u, a), (x, u, c), (x, o, c), (x, o, a)]
    for a, c, u, o in ((z0, tuer[0], y0, y1), (tuer[1], z1, y0, y1), (tuer[0], tuer[1], tuer[2], y1)):
        if c - a > .06 and o - u > .06: flaeche(b, D, q(a, c, u, o), hoch=-.025); wandfeld(b, arten[0], q(a, c, u, o), rnd)
# Kammer hinter der Luke in der rechten Flanke: x0 außen, x1 innere Wand, aussen = Reichweite der Seitenwände bis zur Schiffshaut (unten, oben).
# Steht im Außenmodell und im Innenmodell; fest = innere Tür als geschlossenes Teil einbauen
def kammer(b, fest, x0, x1, z0, z1, y0, y1, aussen):
    rnd = random.Random(5); zm, xm = (z0 + z1) / 2, (x0 + x1) / 2; P = [(x1, y1, z0), (x1, y1, z1), (aussen[0], y1, z1), (aussen[0], y1, z0)]
    b.kasten(D, (x1 - x0 + .1, .1, z1 - z0), (xm + .05, y0 - .06, zm), fase=0)
    for i in range(2): za, zb = z0 + (z1 - z0) * i / 2, z0 + (z1 - z0) * (i + 1) / 2; feld(b, M, [(x1, y0, za), (x0, y0, za), (x0, y0, zb), (x1, y0, zb)], hoch=-.03)
    for i in range(9): b.kasten('gummi', (.05, .01, 1.3), (x0 + .16 + i * .17, y0 + .002, zm), fase=0)
    b.kasten('warn', (.12, .012, z1 - z0 - .04), (x0 + .07, y0 + .004, zm), fase=0)
    for z, s in ((z0, 1), (z1, -1)):
        for ya, yb, art, xa in ((y0, y0 + 1, 'm', aussen[0]), (y0 + 1, y1, 'g', aussen[1])):
            a, c = (xa, x1) if s > 0 else (x1, xa); Q = [(a, ya, z), (c, ya, z), (c, yb, z), (a, yb, z)]; flaeche(b, D, Q, hoch=-.03); wandfeld(b, art, Q, rnd)
        b.kasten(T, (1.3, .025, .012), (xm - .05, y0 + 1, z + s * .036), fase=0)
        b.stab('warn', (x0 + .25, y0 + .95, z + s * .1), (x0 + .25, y0 + 1.55, z + s * .1), .018, 10); [b.stab(D, (x0 + .25, y0 + y, z), (x0 + .25, y0 + y, z + s * .1), .014, 8) for y in (.95, 1.55)]
    flaeche(b, D, P, hoch=.02); feld(b, M, P)
    b.kasten('leucht_raum', (.9, .012, .16), (xm + .15, y1 - .036, zm), fase=0); b.lampe((xm + .15, y1 - .15, zm), KALT, .75, 2.6)
    wand_x(b, x1, -1, z0, z1, y0, y1, (zm - .5, zm + .5, y0 + 2.05), rnd)
    b.kasten(D, (.05, .3, .2), (x1 - .07, y0 + 1.25, z1 - .1), fase=.012); b.kasten('leucht_bernstein', (.012, .06, .1), (x1 - .098, y0 + 1.32, z1 - .1), fase=0); b.kasten('leucht_gruen', (.012, .03, .1), (x1 - .098, y0 + 1.22, z1 - .1), fase=0)
    if not fest:                                                          # von innen: geschlossene Luke (außen ist sie ein eigenes, bewegliches Objekt)
        for ya, yb, m in ((y0, y0 + .62, M), (y0 + .62, y0 + 1.5, H), (y0 + 1.5, y1, M)): P = [(x0, ya, z1), (x0, ya, z0), (x0, yb, z0), (x0, yb, z1)]; flaeche(b, D, P, hoch=-.03); feld(b, m, P, dick=.05, fase=.018)
        b.kasten(O, (.06, .1, z1 - z0 - .3), (x0 + .08, y0 + 1.05, zm), fase=.014); b.kasten(T, (.012, .02, z1 - z0 - .3), (x0 + .056, y0 + 1.22, zm), fase=0); L = Matrix.Translation(Vector((x0 + .053, y0 + 1.72, zm))) @ Matrix.Rotation(math.pi / 2, 4, 'Y'); text_an(b, 'leucht_bernstein', L, 'AUSSENLUKE', .1)
        for s in (-1, 1): b.kasten('warn', (.02, y1 - y0 - .1, .08), (x0 + .055, (y0 + y1) / 2, zm + s * ((z1 - z0) / 2 - .06)), fase=0)
    if fest: b.rahmen((x1 + .05, y0, zm), math.pi / 2); [tuerfluegel(b, 1.0, 2.05, s) for s in (-1, 1)]; b.rahmen(); tuerrahmen(b, (x1 + .05, y0, zm), 1.0, 2.05, math.pi / 2, .1, O)
