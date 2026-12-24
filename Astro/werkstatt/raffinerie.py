# Astro räumt auf – Raffineriestation mit der Halle von Eisenhart Industrie (Teil 13)
# Aufruf: blender -b -P Astro/werkstatt/raffinerie.py -- Astro/modelle/raffinerie.glb
# Eine Industrieplattform, mit sechs Klauen auf einem Asteroiden verankert. Weg des Erzes: Erzannahme → Trichter → Förderband → Schmelztürme →
# Gießbett → Barrenlager → Verladung. Rechts die Halle von Eisenhart, in der Mitte der Leitstand mit der Schmelzmeisterei.
# Achsen: +z ist die Vorderseite mit den Landeplätzen, +x rechts (von vorn gesehen links … rechts ist −x … +x), y = 0 Oberkante Deck. Maße in Metern.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
from mathutils import noise
IN = 'eisen_innen'
DECK = [(-56, -30), (-50, -36), (78, -36), (84, -30), (84, 24), (78, 30), (-50, 30), (-56, 24)]
PADS = {'VERLADUNG': (-93, -3, 72, 46), 'ERZANNAHME': (-22, 54, 42, 46), 'EISENHART': (53, 54, 46, 46)}      # Mitte x, z, Breite x, Tiefe z
# Übergänge vom Deck auf die Landeplätze: Stahlplatten über den Spalt [x0, z0, x1, z1]
UEBERGAENGE = [(-39, 29.2, -29, 31.8), (-15, 29.2, -5, 31.8), (36, 29.2, 46, 31.8), (60, 29.2, 70, 31.8), (-57.8, -19, -55.2, -9), (-57.8, 5, -55.2, 15)]
TUERME = [(-27, -17), (-7, -17), (13, -17)]
HALLE = [(27, 0), (27, 13.5), (34, 20.5), (73, 20.5), (80, 13.5), (80, 0)]; HZ = (-31, 16)
MEISTEREI = dict(x0=20.8, x1=26.3, z0=-15.2, z1=-6.0, h=4.6, fenster=(-13.2, -7.6, 1.0, 3.9), tuer=(21.9, 25.1, 3.1))      # Raum im Fuß des Leitstands: Innenmaße, Fenster (z, z, y, y), Eingang (x, x, Höhe)
def eck(x, z, r, n=6, d=0.0, k=1.0): return [(x + math.sin(2 * PI * (i + d) / n) * r * k, z + math.cos(2 * PI * (i + d) / n) * r * k) for i in range(n)]
def flach(pts, y): return [(x, y, z) for x, z in pts]

# ---------- Asteroid ----------
def fels(b):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5 if b.stufe < 2 else 4, radius=1.0); M_ = Vector((3.1, 7.7, 1.3))
    krater = [(Vector(v).normalized(), r, t) for v, r, t in (((.8, -.1, .7), .34, .16), ((-.5, -.5, .8), .42, .17), ((.1, -.8, .7), .3, .12), ((-.95, -.1, .2), .3, .14), ((.4, -.3, -.9), .4, .15), ((.95, -.5, -.1), .28, .1), ((-.2, -.2, .97), .2, .09), ((.45, -.55, .72), .16, .07))]
    for v in bm.verts:
        d = v.co.normalized(); k = 1 + .26 * noise.noise(d * 1.5 + M_) + .13 * noise.noise(d * 3.4 + M_) + .055 * noise.noise(d * 8 + M_) + .025 * noise.noise(d * 19 + M_)
        for m, r, t in krater: a = d.angle(m) / r; k += -t * (1 - a * a) + t * .3 if a < 1 else t * .3 * max(0, 1 - (a - 1) * 3)
        q = Vector([math.copysign(abs(c) ** .8, c) for c in d]); p = Vector((q.x * 86, q.y * 40, q.z * 50)) * k + Vector((6, -42, -4)); p.y = min(p.y, -5 + .8 * noise.noise(d * 9)); v.co = p
    bm.normal_update(); e = bm.copy(); w = lambda f: abs(noise.noise(f.calc_center_median() * .035 + M_)) < .022 and noise.noise(f.calc_center_median() * .09) > -.1
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if w(f)], context='FACES'); bmesh.ops.delete(e, geom=[f for f in e.faces if not w(f)], context='FACES'); b._rein('eisen_fels', bm); b._rein('eisen_erz', e)

# ---------- Plattform, Klauen, Landeplätze ----------
def slab(b, mat, pts, y0, y1, fase=.15): block(b, mat, flach(pts, y0), flach(pts, y1), fase)
def plattform(b):
    slab(b, DU, DECK, -3.6, -.12); m = (14, -3); innen = [(m[0] + (x - m[0]) * .93, m[1] + (z - m[1]) * .9) for x, z in DECK]; slab(b, ST, innen, -5.6, -3.4, .3)
    for i in range(22):                                          # Deckplatten
        for j in range(10):
            x0, z0 = -54 + i * 6.2, -34 + j * 6.3; r = (i * 7 + j * 13) % 11
            if (x0 < -50 or x0 > 76) and (j in (0, 9)): continue
            b.kasten('eisen_boden' if r > 2 else ST if r == 0 else 'eisen_boden2', (6.05, .16, 6.15), (x0 + 3.1, -.08, z0 + 3.15), fase=.04)
    for (xa, za), (xc, zc) in zip(DECK, DECK[1:] + DECK[:1]):       # Rand: dicke Platten, Warnstreifen, Lichtband
        p, q = Vector((xa, 0, za)), Vector((xc, 0, zc)); n = Vector((q.z - p.z, 0, p.x - q.x)).normalized(); n = n if n.dot((p + q) / 2 - Vector((14, 0, -3))) > 0 else -n; k = max(1, round((q - p).length / 9))
        for i in range(k): a, c = p.lerp(q, i / k), p.lerp(q, (i + 1) / k); platte(b, OK if i % 4 == 1 else ST, [a + Vector((0, -3.4, 0)), c + Vector((0, -3.4, 0)), c + Vector((0, -.9, 0)), a + Vector((0, -.9, 0))], n, .45, .12, .12, False)
        warnleiste(b, p + Vector((0, -.42, 0)), q + Vector((0, -.42, 0)), .7, n, .12, 1.3)
    for x in range(-44, 80, 12): S.traeger(b, DU, (x, -6.2, -30), (x, -6.2, 24), (1.2, 1.6), fase=.15)
    for x in (-38, 14, 60):                                      # Klauen im Fels
        for s in (-1, 1):
            z = -3 + s * 32; a, c, d, e = Vector((x, -3.2, z - s * 4)), Vector((x, -8, z + s * 13)), Vector((x, -25, z + s * 16)), Vector((x, -37, z + s * 4))
            S.traeger(b, DU, a, c, (6, 4.4), (5.2, 4)); S.traeger(b, ST, a.lerp(c, .2), a.lerp(c, .8), (6.8, 5.2), (6.2, 4.8), fase=.4); S.traeger(b, DU, c, d, (4.4, 3.6), (4, 3)); S.traeger(b, OK, c.lerp(d, .22), c.lerp(d, .72), (5.6, 4.6), (5, 4), fase=.35); S.traeger(b, ST, d, e, (4.2, 3.4), (1.0, .8), fase=.3)
            for g in (c, d): b.zylinder(DU, 2.7, 2.7, 7.2, g, QUER, 24, fase=.2); b.zylinder(OK, 1.7, 1.7, 7.7, g, QUER, 20, fase=.15); b.zylinder(MB, .7, .7, 8, g, QUER, 14, fase=.08)
            for q in (-1, 1): hydraulik(b, a + Vector((q * 2.2, 2.4, s * 3)), c.lerp(d, .5) + Vector((q * 2.2, 0, s * 2.2)), .55, .55, ST)
            b.kasten(BE, (3, .3, .3), c.lerp(d, .5) + Vector((0, .5, s * 2.6)), fase=0)
def pad(b, name, x, z, w, t):
    e = 5; R = [(x - w / 2, z - t / 2 + e), (x - w / 2 + e, z - t / 2), (x + w / 2 - e, z - t / 2), (x + w / 2, z - t / 2 + e), (x + w / 2, z + t / 2 - e), (x + w / 2 - e, z + t / 2), (x - w / 2 + e, z + t / 2), (x - w / 2, z + t / 2 - e)]
    slab(b, DU, R, -2.6, -.12); nx, nz = round(w / 6), round(t / 6); ax, az = w / nx, t / nz
    for i in range(nx):
        for j in range(nz):
            if i in (0, nx - 1) and j in (0, nz - 1): continue
            b.kasten('eisen_boden' if (i * 5 + j * 3) % 7 > 1 else 'eisen_boden2', (ax - .14, .16, az - .14), (x - w / 2 + (i + .5) * ax, -.08, z - t / 2 + (j + .5) * az), fase=.04)
    for (xa, za), (xc, zc) in zip(R, R[1:] + R[:1]):
        p, q = Vector((xa, 0, za)), Vector((xc, 0, zc)); n = Vector((q.z - p.z, 0, p.x - q.x)).normalized(); n = n if n.dot((p + q) / 2 - Vector((x, 0, z))) > 0 else -n
        platte(b, ST, [p + Vector((0, -2.5, 0)), q + Vector((0, -2.5, 0)), q + Vector((0, -.8, 0)), p + Vector((0, -.8, 0))], n, .4, .1, .1, False); warnleiste(b, p + Vector((0, -.4, 0)), q + Vector((0, -.4, 0)), .66, n, .12, 1.2); k = p - n * 1.0, q - n * 1.0; b.stab(BE, k[0] + Vector((0, .06, 0)), k[1] + Vector((0, .06, 0)), .06, 6)
    # Markierung: Rahmen mit offenen Ecken, Mittellinie, Name
    a, c = min(w * .36, 24), t * .34
    for s in (-1, 1): [b.kasten(OK, g, p, fase=0) for g, p in (((a * 1.3, .04, .5), (x, .02, z + s * c)), ((.5, .04, c * 1.3), (x + s * a, .02, z)))]; b.kasten(OK, (3, .04, .5), (x + s * (a - 1.5), .02, z - s * c), fase=0)
    b.schrift(OK, name, 2.6, (x, .05, z + t / 2 - 4.4), (0, 1, 0), (1, 0, 0), fett=True)
    for sx in (-1, 1):
        for sz in (-1, 1):
            px, pz = x + sx * (w / 2 - 1.6), z + sz * (t / 2 - 6.4); b.kasten(DU, (1.1, 1.2, 1.1), (px, .6, pz), fase=.12); b.stab(ST, (px, 1.2, pz), (px, 7.5, pz), .22, 8); strahler(b, (px - sx * .4, 7.6, pz), (-sx, -.9, -sz * .4), 1.5, .8); b.kugel('leucht_rot', .22, (px, 8.1, pz), seg=10)
    # Stützen schräg zum Deck
    mx, mz = max(-52, min(80, x)), max(-32, min(26, z)); r = Vector((mx - x, 0, mz - z)).normalized()
    for s in (-1, 1): v = Vector((r.z, 0, -r.x)) * s * min(w, t) * .33; p = Vector((x, -2.6, z)) + v - r * 6; q = Vector((mx, -14, mz)) + v + r * 5; S.traeger(b, DU, p, q, (1.8, 1.8), fase=.15); S.traeger(b, OK, p.lerp(q, .4), p.lerp(q, .6), (2.3, 2.3), fase=.15)

def uebergaenge(b):
    for x0, z0, x1, z1 in UEBERGAENGE:
        x, z, w, t = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0; quer_ = w > t; b.kasten('eisen_boden', (w, .1, t), (x, .02, z), fase=.03); b.kasten(DU, (w - .3, .7, t - .5), (x, -.42, z), fase=.08)
        for s in (-1, 1):
            p, q = ((x + s * (w / 2 + .12), 0, z0), (x + s * (w / 2 + .12), 0, z1)) if quer_ else ((x0, 0, z + s * (t / 2 + .12)), (x1, 0, z + s * (t / 2 + .12))); P, Q = Vector(p), Vector(q)
            b.kasten(OK, (.24, .3, t) if quer_ else (w, .3, .24), (P + Q) / 2 + Vector((0, .05, 0)), fase=.04); [b.stab(OK, P + Vector((0, y, 0)), Q + Vector((0, y, 0)), .05, 6) for y in (.62, 1.15)]; [b.stab(DU, P.lerp(Q, k), P.lerp(Q, k) + Vector((0, 1.15, 0)), .06, 6) for k in (.04, .5, .96)]

# ---------- Schmelzwerk ----------
def turm(b, x, z, h, nr):
    r = 7.6; stufen = [(0, 1.12), (3, 1.12), (4.2, 1.0), (h * .62, 1.0), (h * .74, .84), (h, .84), (h + 2.4, .58)]
    for (y0, k0), (y1, k1) in zip(stufen, stufen[1:]): block(b, DU, flach(eck(x, z, r, 6, .5, k0), y0), flach(eck(x, z, r, 6, .5, k1), y1), .12)
    for i in range(6):
        P = lambda y, k, u: Vector((*eck(x, z, r, 6, .5, k)[i], 0)).xzy.lerp(Vector((*eck(x, z, r, 6, .5, k)[(i + 1) % 6], 0)).xzy, u) + Vector((0, y, 0)); a = 2 * PI * (i + 1) / 6; n = (math.sin(a), 0, math.cos(a)); vorn = i in (5, 0, 4)
        for (y0, k0), (y1, k1), m in ((stufen[0], stufen[1], OK if vorn else ST), (stufen[4], stufen[5], ST)): felder(b, [P(y0, k0, 0), P(y0, k0, 1), P(y1, k1, 1), P(y1, k1, 0)], n, 2, 1, (m,), .3, .1, schrauben=False, fase=.08)
        # Mittelteil: Platten mit glühendem Schlitz dazwischen
        y0, y1 = 4.4, h * .62; t = (y1 - y0) / 3
        for j in range(3):
            for u0, u1 in ((0, .36), (.64, 1)): platte(b, (ST, ST, RO if (nr + i + j) % 5 == 0 else ST, OK)[(i + j * 2 + nr) % 4], [P(y0 + j * t, 1, u0), P(y0 + j * t, 1, u1), P(y0 + (j + 1) * t, 1, u1), P(y0 + (j + 1) * t, 1, u0)], n, .42, .1, .1, False)
            q = P(y0 + (j + .5) * t, 1, .5) + Vector(n) * .12; b.kasten(GL, (1.7, t - .9, .1), q, (0, a, 0), fase=0); [b.kasten(DU, (2.2, .3, .34), q + Vector((0, d, 0)), (0, a, 0), fase=.05) for d in (-t * .24, 0, t * .24)]
        platte(b, OK if i % 2 else ST, [P(stufen[3][0], 1, 0), P(stufen[3][0], 1, 1), P(stufen[4][0], .84, 1), P(stufen[4][0], .84, 0)], (n[0], .8, n[2]), .3, .12, .1, False)
        rohr(b, [P(3.4, 1.18, 0), P(h * .6, 1.08, 0), P(h * .75, .92, 0), P(h + .6, .9, 0)], .34, (MB, RO, ST)[i % 3], 4.8, 8)
    for y, k in ((h * .62, 1.08), (h, .92)): [b.stab(DU, (*p, 0), (*q, 0), .3, 6) for p, q in []]; block(b, OK, flach(eck(x, z, r, 6, .5, k), y - .5), flach(eck(x, z, r, 6, .5, k), y + .5), .12)
    b.zylinder(GL, 2.6, 2.6, .2, (x, h + 2.5, z), LIEGE, 20); b.ring(ST, 3.1, .5, (x, h + 2.6, z), LIEGE, 24, 6); [b.kasten(DU, (.35, .8, 6), (x, h + 2.9, z), (0, i * PI / 3, 0), fase=.05) for i in range(3)]
    b.schrift(BE, 'OFEN %d' % nr, 1.5, (x, 1.6, z + r * 1.12 * math.cos(PI / 6) + .4), (0, 0, 1), (1, 0, 0), fett=True)
def schmelzwerk(b):
    for i, (x, z) in enumerate(TUERME): turm(b, x, z, (31, 36, 31)[i], i + 1)
    # Brücke zwischen den Öfen mit Schriftzug
    Q = lambda x: [(x, 19.4, -10.6), (x, 19.4, -6.6), (x, 23.4, -6.6), (x, 23.4, -10.6)]; fachwerk(b, Q(-33), Q(19), 14, .3, DU, .18); b.kasten(DU, (40, 5.0, .7), (-7, 26.4, -6.4), fase=.15); [b.kasten(OK, (.7, 5.8, 1.1), (x, 26.4, -6.4), fase=.1) for x in (-27, 13)]
    b.schrift(BE, "NYRA'S HOCHOFEN", 4.6, (-7, 26.4, -6.0), (0, 0, 1), (1, 0, 0), fett=True); b.kasten(ST, (40.6, .5, 1.2), (-7, 29.1, -6.4), fase=.1); b.kasten(ST, (40.6, .5, 1.2), (-7, 23.7, -6.4), fase=.1)
    # Kühlfinnen als Fächer hinter den Öfen
    for i in range(9):
        w = (i - 4) * .2; c = Vector((-7 + (i - 4) * 5.6, 6, -31.5)); d = Vector((math.sin(w), math.cos(w), 0)); u = Vector((d.y, -d.x, 0)); L = 46 - abs(i - 4) * 3.2
        for k0, k1, m in ((0, .16, DU), (.17, .92, ST), (.93, 1, OK)): S.traeger(b, m, c + d * L * k0, c + d * L * k1, (5.0, .5 if m != OK else .8), quer=tuple(u), fase=.08)
        for s in (-1, 1): S.traeger(b, ST, c + u * s * 2.55, c + d * L + u * s * 2.55, (.4, .9), quer=tuple(u), fase=.06)
        for j in range(8): q = c + d * L * (.2 + j * .09); S.traeger(b, GL if j < 4 else RO if j < 6 else DU, q - u * 2.2 + Vector((0, 0, .33)), q + u * 2.2 + Vector((0, 0, .33)), (.42 - j * .03, .12), quer=tuple(d), fase=0)
    b.kasten(ST, (54, 5, 3.6), (-7, 4.2, -31.8), fase=.3); b.kasten(OK, (54.4, .8, 4), (-7, 6.6, -31.8), fase=.15)
    # Gießbett: Rinnen mit flüssigem Metall, Kokillen, die nach vorn abkühlen
    b.kasten(DU, (52, 1.2, 19), (-7, .6, 1.5), fase=.2)
    for x, _ in TUERME:
        S.traeger(b, ST, (x, 3.2, -9.6), (x, 1.7, -5.2), (3.2, 1.0), fase=.1); S.traeger(b, GL, (x, 3.8, -9.4), (x, 2.2, -5.0), (1.9, .14), fase=0); b.kasten(GL, (15, .12, 1.2), (x, 1.34, -4.6), fase=0); b.kasten(GL, (3.4, .12, 1.4), (x, 1.36, -5.4), fase=0)
        for s in (-1, 1): b.kasten(ST, (15.6, .6, .4), (x, 1.4, -4.6 + s * .85), fase=.08)
        for i in range(8):
            for j in range(7): barrenstein(b, ST, 1.7, .5, 1.8, (x - 6.65 + i * 1.9, 1.35, -2.4 + j * 1.95)); b.kasten(GL if j < 3 else 'eisen_glut' if j < 5 else KA, (1.0, .1, 1.1), (x - 6.65 + i * 1.9, 1.6, -2.4 + j * 1.95), fase=0)
def barrenstein(b, mat, w, h, t, ort, dreh=0.0):                 # gegossener Barren: oben schmaler als unten, ohne Unterseite
    M_ = Matrix.Translation(Vector(ort)) @ Matrix.Rotation(dreh, 4, 'Y'); f = min(w, t) * .16; block(b, mat, [M_ @ Vector((x * w / 2, -h / 2, z * t / 2)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [M_ @ Vector((x * (w / 2 - f), h / 2, z * (t / 2 - f))) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0)
def barren(b, x, z, nx, ny, nz, mat, dreh=0.0):
    b.kasten(DU, (nx * 1.5 + .4, .35, nz * .8 + .4), (x, .18, z), (0, dreh, 0), fase=.05)
    if b.stufe: return barrenstein(b, mat, nx * 1.45, ny * .5, nz * .8, (x, .35 + ny * .25, z), dreh)      # aus der Ferne ein Block
    for j in range(ny):
        for i in range(nx - j // 2):
            for k in range(nz):
                if j < ny - 2 and 0 < i < nx - j // 2 - 1 and 0 < k < nz - 1: continue                     # innen sieht man nichts
                v = Matrix.Rotation(dreh, 4, 'Y') @ Vector((-nx * .75 + (i + .5 + (j // 2) * .5) * 1.5, .6 + j * .52, -nz * .4 + (k + .5) * .8)); barrenstein(b, mat, 1.38, .5, .72, v + Vector((x, 0, z)), dreh)
def erzweg(b):
    # Trichter an der Erzannahme, Förderband zum ersten Ofen
    x, z = -46, 14; o, u = [(x - 6, z - 6), (x + 6, z - 6), (x + 6, z + 6), (x - 6, z + 6)], [(x - 2.4, z - 2.4), (x + 2.4, z - 2.4), (x + 2.4, z + 2.4), (x - 2.4, z + 2.4)]
    block(b, ST, flach(u, 3.6), flach(o, 9), .15, 'o'); block(b, OK, flach(o, 9), flach(o, 10.2), .15, 'o'); [S.traeger(b, DU, (x + sx * 5.4, 0, z + sz * 5.4), (x + sx * 5.4, 9.4, z + sz * 5.4), (.9, .9), fase=.1) for sx in (-1, 1) for sz in (-1, 1)]; b.kasten(DU, (4, 3.6, 4), (x, 1.8, z), fase=.2)
    for i in range(16): r = random.Random(i); brocken(b, (x + r.uniform(-4.4, 4.4), 8.6 + r.uniform(0, .9), z + r.uniform(-4.4, 4.4)), r.uniform(1.1, 2.0), 300 + i)
    p, q = Vector((x + 1, 3.4, z - 3)), Vector((-29.5, 30.5, -14)); d = (q - p).normalized(); v = Vector((0, 1, 0)).cross(d).normalized(); h = d.cross(v); R = lambda c: [c - v * 1.8 - h * .4, c + v * 1.8 - h * .4, c + v * 1.8 - h * 3.0, c - v * 1.8 - h * 3.0]
    fachwerk(b, R(p), R(q), 9, .24, ST, .14); S.traeger(b, 'gummi', p, q, (2.8, .3), quer=tuple(v), fase=0); [S.traeger(b, OK, p + v * s * 1.8 + h * .3, q + v * s * 1.8 + h * .3, (.24, .7), quer=tuple(v), fase=.05) for s in (-1, 1)]
    for i in range(18): brocken(b, p.lerp(q, (i + .5) / 18) + h * .55, .62 + (i * 7 % 5) * .08, 400 + i, teile=1)
    S.traeger(b, DU, (-38, 0, -1), p.lerp(q, .48) - h * 3, (1.6, 1.6), (1.1, 1.1), fase=.1)
    # Silos
    for i, (sx, sz, n) in enumerate(((-50, -28, 'FE'), (-39.6, -28, 'CU'), (-50, -17, 'TI'), (-39.6, -17, 'PT'))):
        b.zylinder(ST, 4.4, 4.4, 15, (sx, 9, sz), LIEGE, 20, fase=.1); b.zylinder(DU, 4.7, 4.7, 1.6, (sx, .8, sz), LIEGE, 20, fase=.15); b.zylinder(DU, 4.4, 1.6, 2.4, (sx, 17.7, sz), LIEGE, 20); [b.zylinder(OK if j == 1 else DU, 4.56, 4.56, 1.5 if j == 1 else .5, (sx, 4 + j * 5, sz), LIEGE, 20, fase=.06) for j in range(3)]; b.schrift(BE, n, 1.9, (sx, 12.2, sz + 4.55), (0, 0, 1), (1, 0, 0), fett=True)
    rohr(b, [(-50, 18.6, -28), (-50, 20.6, -28), (-39.6, 20.6, -28), (-36, 20.6, -24), (-33, 20.6, -20)], .4, OK, 2.4); rohr(b, [(-50, 18.6, -17), (-50, 19.8, -17), (-39.6, 19.8, -17), (-34, 19.8, -17)], .4, RO, 2.4)
    # Barrenlager und Portalkran
    for i, (bx, m) in enumerate(((-28, KA), (-20.5, 'eisen_kupfer'), (-13, KA), (-4, 'eisen_kupfer'), (4, 'eisen_silber'), (12, 'eisen_gold'))): barren(b, bx, 21.5, 4, 4 if i % 2 else 5, 5, m)
    for kx in (-34, 19):
        for kz in (14, 26): S.traeger(b, OK, (kx, 0, kz), (kx, 11.5, 20 + (kz - 20) * .35), (1.3, 1.3), fase=.12)
        b.kasten(DU, (2.2, 1.3, 15), (kx, .65, 20), fase=.2); warnleiste(b, (kx, 1.32, 13.4), (kx, 1.32, 26.6), 1.2, (0, 1, 0), .05, 1.0); b.kasten(OK, (1.6, 1.4, 6), (kx, 11.6, 20), fase=.15)
    for s in (-1, 1): fachwerk(b, [(-35, 12, 20 + s * 1.6 - .7), (-35, 12, 20 + s * 1.6 + .7), (-35, 14.4, 20 + s * 1.6 + .7), (-35, 14.4, 20 + s * 1.6 - .7)], [(20, 12, 20 + s * 1.6 - .7), (20, 12, 20 + s * 1.6 + .7), (20, 14.4, 20 + s * 1.6 + .7), (20, 14.4, 20 + s * 1.6 - .7)], 18, .2, OK, .12)
    b.kasten(DU, (5, 2, 5.4), (-9, 15.2, 20), fase=.25); b.kasten(ST, (3, 1.4, 3.4), (-9, 11.4, 20), fase=.2); [b.stab(MB, (-9 + sx * 1.1, 11, 20 + sz * 1.1), (-9 + sx * 1.1, 3.6, 20 + sz * 1.1), .07, 6) for sx in (-1, 1) for sz in (-1, 1)]; b.kasten(OK, (3.4, .6, 3.4), (-9, 3.4, 20), fase=.12)
    for i in range(3):
        for k in range(4): b.kasten(GL if i == 1 and k == 2 else 'eisen_kupfer', (.9, .5, .66), (-10 + i, 2.8, 18.8 + k * .8), fase=.08)
    b.kasten(BE, (.7, .5, .7), (-9, 16.5, 20), fase=0)
# ---------- Leitstand: kantiger Turm mit überhängender Kanzel wie die Kabine des Meißels ----------
def leitstand(b):
    x0, x1, z0, z1 = 20.5, 26.6, -30, -6; K = lambda k, y: [(x0 - k, y, z0), (x1 + k, y, z0), (x1 + k, y, z1 + k), (x0 - k, y, z1 + k)]
    m0, m1, mh = MEISTEREI['z0'], MEISTEREI['z1'], 4.9; tx = 23.5
    block(b, DU, K(0, mh), K(0, 25), .15); block(b, DU, [(x0, 0, z0), (x1, 0, z0), (x1, 0, m0 - .3), (x0, 0, m0 - .3)], [(x0, mh, z0), (x1, mh, z0), (x1, mh, m0 - .3), (x0, mh, m0 - .3)], .1)
    b.kasten(DU, (.3, mh, m1 - m0 + .3), (x1 - .15, mh / 2, (m0 + m1) / 2), fase=.03); a, c, u, o = MEISTEREI['fenster']              # rechte Wand; links das Fenster zu den Öfen
    for za, zb, ya, yb in ((m0 - .3, a, 0, mh), (c, m1, 0, mh), (a, c, 0, u), (a, c, o, mh)): b.kasten(DU, (.3, yb - ya, zb - za), (x0 + .15, (ya + yb) / 2, (za + zb) / 2), fase=.02)
    b.kasten('glas_kanzel', (.05, o - u, c - a), (x0 + .15, (u + o) / 2, (a + c) / 2), fase=0); [b.kasten(OK, (.5, o - u + .3, .2), (x0 + .1, (u + o) / 2, z), fase=.04) for z in (a, (a + c) / 2, c)]; [b.kasten(OK, (.5, .2, c - a + .2), (x0 + .1, y, (a + c) / 2), fase=.04) for y in (u, o)]
    felder(b, [(x0, 0, z1), (x1, 0, z1), (x1, 24, z1), (x0, 24, z1)], (0, 0, 1), 2, 6, (ST, ST, OK, ST, ST, DU, ST), .3, .08, aus=((0, 0), (1, 0)), schrauben=False, fase=.08)
    for s in (-1, 1): b.kasten(DU, (1.45, 4, .6), (tx + s * 2.33, 2, z1 + .2), fase=.1); b.kasten(BE, (.1, 2.7, .1), (tx + s * 1.68, 1.5, z1 + .52), fase=0)          # Eingang, 3,2 m breit
    b.kasten(DU, (3.4, .9, .6), (tx, 3.55, z1 + .2), fase=.08); warnleiste(b, (tx - 1.6, .02, z1 + .8), (tx + 1.6, .02, z1 + .8), .3, (0, 1, 0), .02, .4); b.kasten(DU, (6, 1.3, .5), (23.5, 4.9, z1 + .5), fase=.1); b.schrift(BE, 'SCHMELZMEISTEREI', .5, (23.5, 4.9, z1 + .77), (0, 0, 1), (1, 0, 0), fett=True)
    for j in range(4): [b.kasten('leucht_licht' if (j + i) % 3 else BE, (1.3, .7, .12), (22.2 + i * 2.6, 9 + j * 3.6, z1 + .36), fase=0) for i in range(2)]
    block(b, DU, K(0, 25), K(2.6, 28), .15); block(b, ST, K(2.7, 27.8), K(2.9, 29.4), .15)
    k0, k1 = K(2.6, 29.4), K(3.8, 34); block(b, DU, [(23.5 + (p[0] - 23.5) * .9, p[1], p[2] - .5) for p in k0], [(23.5 + (p[0] - 23.5) * .92, p[1], p[2] - .7) for p in k1], .1)
    for i, n in ((2, (0, -.2, 1)), (1, (1, -.2, 0)), (3, (-1, -.2, 0))):
        A, C, E, F = (Vector(p) for p in (k0[i], k0[(i + 1) % 4], k1[(i + 1) % 4], k1[i])); m = 3 if i == 2 else 5
        for j in range(m): u0, u1 = j / m + .015, (j + 1) / m - .015; S.tafel(b, BE, [A.lerp(C, u0), A.lerp(C, u1), F.lerp(E, u1), F.lerp(E, u0)], n, .06, .14, -.32, 0); S.tafel(b, 'glas_kanzel', [A.lerp(C, u0), A.lerp(C, u1), F.lerp(E, u1), F.lerp(E, u0)], n, .08, .05)
        for j in range(m + 1): S.traeger(b, ST, A.lerp(C, j / m), F.lerp(E, j / m), (.36, .36), fase=.05)
    block(b, ST, K(4.2, 34), K(4.0, 35), .15); block(b, OK, K(3.0, 35), K(1.6, 36.6), .15); fachwerk(b, [(22.6, 36.6, -20), (24.4, 36.6, -20), (24.4, 36.6, -18.2), (22.6, 36.6, -18.2)], [(23.2, 52, -19.4), (23.8, 52, -19.4), (23.8, 52, -18.8), (23.2, 52, -18.8)], 9, .14, ST, .09); b.kugel('leucht_rot', .5, (23.5, 52.4, -19.1), seg=12)
    b.drehkoerper(ST, [(.3, 0), (2.4, .5), (3.6, 1.5), (3.4, 1.6), (2.2, .8), (.2, .3)], (23.5, 39, -10), (-.5, .3, 0), 28); b.stab(DU, (23.5, 36.5, -10.6), (23.5, 39, -10), .35, 8)
# ---------- Halle von Eisenhart Industrie ----------
def halle(b):
    z0, z1 = HZ; R = HALLE; TOR = (33, 74, 14.5)
    for (xa, ya), (xc, yc) in zip(R, R[1:]):                      # Wände und Dach
        m = Vector(((xa + xc) / 2 - 53.5, (ya + yc) / 2 - 8, 0)); n = Vector((yc - ya, xa - xc, 0)).normalized(); n = n if n.dot(m) > 0 else -n; P = [Vector((xa, ya, z0)), Vector((xc, yc, z0)), Vector((xc, yc, z1)), Vector((xa, ya, z1))]
        S.tafel(b, DU, P, tuple(-n), .22, 0, 0, 0); quer_ = max(1, round((Vector((xc, yc)) - Vector((xa, ya))).length / 6.5)); felder(b, P, tuple(n), quer_, 7, (ST, ST, DU, ST, OK if ya != yc else ST, ST, ST, ST, RO if xa == 34 else ST), .34, .1, schrauben=False, fase=.08)
    for i in range(8):                                           # Rippen außen und Träger innen
        z = z0 + 1 + i * (z1 - z0 - 2) / 7
        for (xa, ya), (xc, yc) in zip(R, R[1:]): p, q = Vector((xa, ya, z)), Vector((xc, yc, z)); S.traeger(b, OK if i in (0, 7) else DU, p, q, (1.3, 1.1 if z < -6 and max(xa, xc) < 28 else 1.5), quer=(0, 0, 1), fase=.15)      # neben dem Leitstand flacher, sonst steht die Rippe in der Schmelzmeisterei
    b.kasten(DU, (52, 20, .6), (53.5, 10, z0 + .1), fase=0); b.kasten(DU, (52, .12, z1 - z0), (53.5, -.06, (z0 + z1) / 2), fase=0)
    if b.stufe:                                                  # aus der Ferne: Licht in der Halle, der Innenausbau (raffinerie_innen.py) lädt erst in der Nähe
        for i in range(6): [b.kasten('leucht_licht', (9, .2, .5), (x, 17.4, z0 + 5 + i * 7.4), fase=0) for x in (45, 62)]
    # Stirnseite mit Tor und Schriftzug
    x0, x1, yt = TOR; platte(b, ST, [(27, 0, z1), (x0, 0, z1), (x0, yt, z1), (28, yt, z1), (27, 13.5, z1)], (0, 0, 1), .8, .05, .15, False); platte(b, ST, [(x1, 0, z1), (80, 0, z1), (80, 13.5, z1), (79, yt, z1), (x1, yt, z1)], (0, 0, 1), .8, .05, .15, False); platte(b, OK, [(28, yt, z1), (79, yt, z1), (73, 20.5, z1), (34, 20.5, z1)], (0, 0, 1), .9, .05, .15, False)
    for x, s in ((x0, 1), (x1, -1)): b.kasten(DU, (1.2, yt, 1.8), (x, yt / 2, z1 + .4), fase=.15); b.kasten(BE, (.2, yt - 2, .2), (x + s * .5, yt / 2, z1 + 1.35), fase=0); warnleiste(b, (x - s * 2.6, .6, z1 + .82), (x - s * 2.6, 9, z1 + .82), 1.6, (0, 0, 1), .05, 1.4)
    b.kasten(DU, (x1 - x0 + 1.2, 1.2, 2), ((x0 + x1) / 2, yt, z1 + .4), fase=.15); b.schrift(DU, 'EISENHART', 4.0, (53.5, 17.9, z1 + .95), (0, 0, 1), (1, 0, 0), fett=True); b.schrift('leucht_licht', 'INDUSTRIESCHIFFE', .95, (53.5, yt, z1 + 1.43), (0, 0, 1), (1, 0, 0), fett=True)
    # großes Firmenzeichen auf dem Dach: Amboss
    A = [(-9, 0), (9, 0), (7, 2), (3.4, 3.2), (3.4, 5.4), (6, 7), (14, 9.2), (14, 10.4), (-9, 10.4), (-9, 8), (-5, 7), (-3.4, 5.4), (-3.4, 3.2), (-7, 2)]; b.platte(OK, [(x * .8, y * .8) for x, y in A], 1.2, (52, 23, 10), fase=.15); b.platte(DU, [(x * .86, y * .86 - .3) for x, y in A], .8, (52, 23, 9.6), fase=.1); [S.traeger(b, DU, (52 + s * 5, 20.5, 6), (52 + s * 5, 26, 9.2), (.6, .6), fase=.05) for s in (-1, 1)]; b.kasten(ST, (18, 2.4, 2), (52, 21.8, 9.8), fase=.2)
    for i in range(3): b.kasten(DU, (7, 1.6, 5), (42 + i * 11.5, 21.4, -20), fase=.2); [b.zylinder(MD, 1.7, 1.7, .3, (40.4 + i * 11.5 + j * 3.4, 22.3, -20), LIEGE, 20) for j in range(2)]
def rest(b):
    for x, z, h in ((-54, 28, 14), (22, 28, 14), (82, 28, 14), (-54, -34, 22), (82, -34, 24)):
        b.kasten(DU, (2, 1.6, 2), (x, .8, z), fase=.2); fachwerk(b, [(x - .7, 1, z - .7), (x + .7, 1, z - .7), (x + .7, 1, z + .7), (x - .7, 1, z + .7)], [(x - .5, h, z - .5), (x + .5, h, z - .5), (x + .5, h, z + .5), (x - .5, h, z + .5)], int(h / 2), .12, ST, .07); d = Vector((14 - x, 0, -z)).normalized(); [strahler(b, (x + d.z * q * 1.1, h + .6, z - d.x * q * 1.1), (d.x, -.7, d.z), 1.7, .9) for q in (-1, 1)]; b.kugel('leucht_rot', .3, (x, h + 1.6, z), seg=10)
    rohr(b, [(20, 11, -24), (17, 11, -28), (17, 11, -33), (40, 11, -34), (40, 4, -34)], .5, OK, 3); rohr(b, [(-34, 2.2, -31.8), (-54, 2.2, -31.8)], .6, ST, 3)
    for i, (x, z) in enumerate(((-47.4, 25.4), (-44.4, 25.9), (-41.2, 25.3), (-54, 2), (-54, 5), (18, -2))): kiste(b, (x, .75, z), (2.2, 1.5, 2.6), True, (OK, RO, ST)[i % 3], 50 + i)
    for (xa, za), (xc, zc) in (((-56, 24), (-50, 30)), ((-50, 30), (-44, 30)), ((0, 30), (29, 30)), ((77, 30), (84, 24)), ((84, 24), (84, -30)), ((78, -36), (-50, -36))):      # Geländer
        p, q = Vector((xa, 0, za)), Vector((xc, 0, zc)); n = max(1, round((q - p).length / 3)); m = (Vector((14, 0, -3)) - (p + q) / 2).normalized() * .5; p += m; q += m; [b.stab(OK, p + Vector((0, y, 0)), q + Vector((0, y, 0)), .06, 6) for y in (.6, 1.15)]; [b.stab(DU, p.lerp(q, i / n), p.lerp(q, i / n) + Vector((0, 1.15, 0)), .07, 6) for i in range(n + 1)]
def bauen(b):
    fels(b); plattform(b); [pad(b, n, *p) for n, p in PADS.items()]; uebergaenge(b); schmelzwerk(b); erzweg(b); leitstand(b); halle(b); rest(b)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '40')); B.leeren()
    if os.environ.get('ENTWURF'): b = B.Bau('RAFFINERIE', 0); bauen(b); obs = [b.fertig()]; B.uv_wie_spiel(obs[0]); B.ao_backen(obs[0], proben=pr, abstand=3.5)
    else:                                                        # zwei Detailstufen genügen: nah und fern
        obs = []
        for name, stufe in (('RAFFINERIE_LOD0', 0), ('RAFFINERIE_LOD1', 2)): b = B.Bau(name, stufe); bauen(b); o = b.fertig(); B.uv_wie_spiel(o); B.ao_backen(o, proben=pr if stufe == 0 else 20, abstand=3.5); obs.append(o)
    for o in obs: print(o.name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); packen(ziel); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
