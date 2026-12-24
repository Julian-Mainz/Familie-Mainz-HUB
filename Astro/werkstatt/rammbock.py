# Astro räumt auf – schweres Bergbauschiff Rammbock R40 von Eisenhart Industrie (Teil 13, T13-8)
# Aufruf: blender -b -P Astro/werkstatt/rammbock.py -- Astro/modelle/r40.glb
# Aufbau: vorn der massive Rammkopf aus zwei gepanzerten Torhälften, dahinter in der Kammer der schwere Bohrlaser. Zum Bohren schwenken die Hälften auf.
# Mittschiffs zwei Decks mit der Brücke obenauf, hinten das offene Gestell mit 120 Erzkisten links und rechts vom verglasten Kistengang, darüber zwei Triebwerke.
# Achsen wie im Spiel: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Füße. Innen: rammbock_innen.py
# Eigene Objekte (Ursprung im Gelenk, Zahlen: GELENK): RAMMLASER, TOR_L, TOR_R (drehen um y), dazu KISTE_0/1 als Muster für die sichtbare Ladung. Die Muster liegen auf y = 5 im Rumpf: Der Lader stellt das Schiff auf seinen tiefsten Punkt.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
import einstieg, rammbock_innen
SCHRAUBE.update(abstand=2.0, boden=False)                            # großes Schiff, viele Platten: weniger Schrauben

RUMPF = [(-3.7, 1.9), (3.7, 1.9), (4.9, 2.9), (4.9, 6.35), (4.9, 7.6), (3.6, 9.0), (-3.6, 9.0), (-4.9, 7.6), (-4.9, 6.35), (-4.9, 2.9)]      # Querschnitt mittschiffs
VORN = [(-3.7, 1.9), (3.7, 1.9), (4.9, 2.9), (4.9, 6.1), (4.1, 6.9), (-4.1, 6.9), (-4.9, 6.1), (-4.9, 2.9)]                                  # unter der Brücke
KRAGEN = [(-5.4, 1.4), (5.4, 1.4), (6.4, 2.3), (6.4, 6.2), (5.4, 7.1), (-5.4, 7.1), (-6.4, 6.2), (-6.4, 2.3)]
Z0, ZM, ZV, ZK = -4.0, 5.2, 9.4, 12.2                             # Heck des Rumpfs, Stufe zur Brücke, Kragen hinten und vorn
GELENK = dict(RAMMLASER=(0, 4.2, 12.3), TOR_L=(6.05, 4.2, 12.95), TOR_R=(-6.05, 4.2, 12.95))
KISTEN = [(s * x, y, -5.0 - i * 1.28) for i in range(10) for y in (3.0, 4.26, 5.52) for x in (1.95, 3.35) for s in (1, -1)]        # 120 Plätze, von vorn nach hinten gefüllt
FENSTER = [(-3.0, -1.5), (-1.1, .4), (3.2, 4.6)]                  # Fenster im Quartier: z von..bis, y 6.5..7.45

# ---------- Rammkopf: Torhälfte s (+1 = links) aus vier Riegeln, Ursprung o im Scharnier ----------
def tor(b, s, o=(0, 0, 0)):
    gx, gy, gz = GELENK['TOR_L' if s > 0 else 'TOR_R']; ox, oy, oz = o; V = lambda x, y, z: (s * x - gx + ox, y - gy + oy, z - gz + oz)
    def schleife(y, d, inn, dick=0.0):                            # Grundriss in Höhe y, um d zurückgesetzt
        return [V(x, y, z) for x, z in ((inn, 19.75 - d), (1.35, 19.75 - d), (6.95 - d * .45, 15.0 - d * .6), (6.95 - d * .45, 13.5), (5.75 + dick, 13.5), (5.75 + dick, 14.3), (1.05, 17.95 + dick), (inn, 17.95 + dick))]
    block(b, DU, schleife(1.62, .38, .34, .1), schleife(6.82, .38, .34, .1), .05)
    ys = [(1.4, 2.72, .95, .12), (2.84, 4.14, .02, .0), (4.26, 5.56, .0, .02), (5.68, 7.0, .12, .95)]; farbe = (ST, OK, ST, ST) if s > 0 else (ST, OK, ST, ST)
    for i, (y0, y1, d0, d1) in enumerate(ys):
        inn = .04 + (.3 if (i + (s > 0)) % 2 else -.24); block(b, farbe[i], schleife(y0, d0, inn), schleife(y1, d1, inn), .09)
        # Stirn aus geschmiedetem Stahl, davor versenkte Bolzen
        n = lambda y, d: [V(x, y, z) for x, z in ((inn + .02, 19.3 - d), (1.5, 19.3 - d), (1.12, 20.05 - d), (inn + .02, 20.05 - d))]; t = lambda k: d0 + (d1 - d0) * k; block(b, KA, n(y0 + .16, t(.12)), n(y1 - .16, t(.88)), .07)
        ym = (y0 + y1) / 2; dm = (d0 + d1) / 2; nn = Vector((s * 4.75, 0, 5.6)).normalized()
        for k in (.09, .91) if i == 1 else (.09, .3, .5, .7, .91):    # Bolzen auf der schrägen Flanke
            p = Vector(V(1.35 + 5.6 * k, ym, 19.75 - 4.75 * k)) - nn * dm * .85; b.stab(MD, p - nn * .05, p + nn * .05, .2, 8); b.stab(MB, p, p + nn * .11, .12, 6)
        for j in range(1): p = V(6.95 - dm * .45, ym, 14.2); b.stab(MD, p, (p[0] + s * .05, p[1], p[2]), .18, 8); b.stab(MB, p, (p[0] + s * .11, p[1], p[2]), .11, 6)
    # Warnstreifen und Schrift auf der Flanke
    q0, q1 = Vector(V(1.35, 4.2, 19.75)), Vector(V(6.95, 4.2, 15.0)); nn = Vector((s * 4.75, 0, 5.6)).normalized()
    b.schrift(DU, 'R40', .92, tuple(q0.lerp(q1, .5) + Vector((0, -.71, 0)) + nn * .02), tuple(nn), tuple((q1 - q0).normalized() * s), fett=True)
    for k in (.2, .8):                                           # Rippen aus Schmiedestahl über alle vier Riegel, wie die Bänder an einem Rammbaum
        for y0, y1, d0, d1 in ys[1:3]: c = q0.lerp(q1, k); u = (q1 - q0).normalized(); e = lambda y, w, h: Vector((c.x, V(0, y, 0)[1], c.z)) + u * w + nn * h; block(b, KA, [e(y0 + .06, -.24, -.05), e(y0 + .06, .24, -.05), e(y0 + .06, .15, .3), e(y0 + .06, -.15, .3)], [e(y1 - .06, -.24, -.05), e(y1 - .06, .24, -.05), e(y1 - .06, .15, .3), e(y1 - .06, -.15, .3)], .035)
    # Deckel oben und unten: Kammer ist nur nach vorn offen
    for y, n, m in ((6.62, 1, ST), (1.78, -1, DU)):
        F = [(.34, 13.15), (4.9, 13.15), (5.7, 14.3), (1.05, 18.05), (.34, 18.05)]; block(b, DU, [V(x, y - .08, z) for x, z in F], [V(x, y + .08, z) for x, z in F], .02)
        for (xa, za), (xb, zb), (xc, zc), (xd, zd), w in (((.4, 13.25), (2.4, 13.25), (2.4, 15.0), (.4, 15.0), m), ((2.5, 13.25), (4.85, 13.25), (5.45, 14.3), (2.5, 16.6), OK if n > 0 else DU), ((.4, 15.1), (2.4, 15.1), (2.4, 16.75), (.4, 18.0), m)): platte(b, w, [V(xa, y + n * .08, za), V(xb, y + n * .08, zb), V(xc, y + n * .08, zc), V(xd, y + n * .08, zd)], (0, n, 0), .1, .03)
        if n > 0: warnleiste(b, V(.75, y + .18, 13.4), V(.75, y + .18, 17.3), .36, (0, 1, 0), .02, .36); strahler(b, V(3.7, y + .3, 15.1), (s * .3, 0, 1), .7, .26)
    # Innenseite: Kühlrippen und Glutkanten am Spalt
    for i in range(4): y = 2.06 + i * 1.42; b.kasten(GL, (.05, .22, .8), V(.36, y, 18.3), fase=0)
    m0, m1 = Vector(V(1.2, 0, 17.75)), Vector(V(5.6, 0, 14.3))
    for i in range(7): k = m0.lerp(m1, (i + .5) / 7); b.kasten(MD, (.16, 4.7, .5), (k.x, V(0, 4.2, 0)[1], k.z), (0, s * .67, 0), fase=.03)
    for y in (2.3, 6.1): b.stab(OK, Vector(V(1.1, y, 17.55)), Vector(V(5.4, y, 14.0)), .11, 10)
    # Kamm auf jeder Hälfte: vom Pilotensitz aus sieht man daran, wie weit das Tor offen ist
    u, w = .32, 1.3; block(b, DU, [V(u, 6.7, 13.5), V(w, 6.7, 13.5), V(w, 6.7, 18.2), V(u, 6.7, 18.75)], [V(u + .12, 7.35, 13.9), V(w - .2, 7.35, 13.9), V(w - .2, 7.95, 17.5), V(u + .12, 7.95, 18.0)], .07)
    platte(b, OK, [V(u + .16, 7.36, 14.0), V(w - .24, 7.36, 14.0), V(w - .24, 7.92, 17.3), V(u + .16, 7.92, 17.3)], (0, 1, -.1), .07, .02);
    b.kasten(ST, (.8, .34, .3), V(.82, 7.92, 17.55), fase=.05); strahler(b, V(.82, 7.95, 17.74), (0, -.05, 1), .6, .22); b.kasten(BE, (.5, .06, .03), V(.82, 7.98, 17.39), fase=0)
    # Scharnier: Augen des Tors um den Bolzen
    for y0, y1 in ((1.75, 2.75), (3.75, 4.65), (5.65, 6.65)): b.zylinder(OK, .56, .56, y1 - y0, V(6.05, (y0 + y1) / 2, 12.95), LIEGE, 22, fase=.05); b.kasten(ST, (1.0, y1 - y0 - .1, 1.0), V(6.25, (y0 + y1) / 2, 13.45), fase=.06)
    # Innerer Zylinder, der das Tor bewegt (am Tor fest, taucht in den Kragen)
    hydraulik(b, V(4.9, 5.0, 11.4), V(5.35, 5.0, 14.6), .17, .5); hydraulik(b, V(4.9, 3.4, 11.4), V(5.35, 3.4, 14.6), .17, .5)

# ---------- Bohrlaser: Kugellager, Gehäuse, Spulen, vier Zinken um den Austritt ----------
def rammlaser(b, o=(0, 0, 0)):
    X, Y, Z = o; V = lambda x, y, z: (X + x, Y + y, Z + z)
    b.kugel(MD, 1.72, V(0, 0, 0), seg=30); b.zylinder(OK, 1.78, 1.78, .34, V(0, 0, 0), QUER, 34, fase=.05); b.zylinder(ST, 1.0, 1.0, 3.9, V(0, 0, 0), QUER, 26, fase=.06)
    k = achteck(X, Y, 1.3, 1.3, .42); block(b, DU, schnitt(k, Z + .7), schnitt(k, Z + 3.0), .05); mantel(b, k, [Z + 1.0, Z + 1.75, Z + 2.85], [(ST, OK), (DU, ST), (ST, DU), (DU, ST)], .1)
    for s in (-1, 1): b.kasten(BE, (.03, .08, 1.5), V(s * 1.43, 0, 1.95), fase=0); b.kasten(BE, (.08, .03, 1.5), V(0, s * 1.43, 1.95), fase=0)
    for i in range(4):
        r = 1.62 - i * .13; z = Z + 3.02 + i * .36; q = achteck(X, Y, r, r, r * .36); block(b, MD if i % 2 else ST, schnitt(q, z), schnitt(q, z + .2), .04); q = achteck(X, Y, r * .84, r * .84, r * .3); block(b, GL, schnitt(q, z + .2), schnitt(q, z + .36), 0)
    for i in range(4):                                           # Zinken
        a = PI / 4 + i * PI / 2; u, v = math.cos(a), math.sin(a); n = Vector((u, v, 0)); t = Vector((-v, u, 0)); c = Vector(V(0, 0, 0)); e = lambda r, w, z: c + n * r + t * w + Vector((0, 0, z))
        block(b, ST, [e(.55, -.34, 4.4), e(.55, .34, 4.4), e(1.18, .28, 4.4), e(1.18, -.28, 4.4)], [e(.42, -.3, 5.0), e(.42, .3, 5.0), e(.95, .24, 5.0), e(.95, -.24, 5.0)], .035); block(b, KA, [e(.42, -.3, 5.0), e(.42, .3, 5.0), e(.95, .24, 5.0), e(.95, -.24, 5.0)], [e(.16, -.1, 5.6), e(.16, .1, 5.6), e(.3, .08, 5.6), e(.3, -.08, 5.6)], .02)
        rohr(b, [e(1.52, 0, .9), e(1.62, 0, 2.6), e(1.2, 0, 3.4), e(1.02, 0, 4.5)], .09, (RO, MB)[i % 2], .8, 10)
    b.zylinder(GL, .4, .2, 1.1, V(0, 0, 4.85), seg=20); b.zylinder(LI, .13, .09, .3, V(0, 0, 5.45), seg=14)

# ---------- Kragen mit offener Kammer: hier sitzt der Laser, links und rechts saugen zwei Rechen das Erz ein ----------
def kragen(b):
    k2 = [(x * .9, 4.25 + (y - 4.25) * .88) for x, y in KRAGEN]; block(b, DU, schnitt(VORN, 8.6), schnitt(KRAGEN, ZV + .1), .06, 'v') if not b.nur else None
    S.maul(b, DU, [schnitt(KRAGEN, ZV + .1), schnitt(KRAGEN, ZK)], [schnitt(k2, 10.7), schnitt(k2, ZK)])
    b.kasten(DU, (11.2, 4.9, .12), (0, 4.25, 10.75), fase=0)
    mantel(b, KRAGEN, [ZV + .2, 10.75, ZK - .02], [(DU,), (DU, ST), (ST, ST), (DU, ST), (DU, ST), (DU, ST), (ST, ST), (DU, ST)], .15)
    for i in range(8): p, q = KRAGEN[i], KRAGEN[(i + 1) % 8]; k = .955; S.traeger(b, KA, (p[0] * k, 4.25 + (p[1] - 4.25) * k, ZK + .08), (q[0] * k, 4.25 + (q[1] - 4.25) * k, ZK + .08), (.42, .24), quer=(0, 0, 1), fase=.05)
    for s in (-1, 1):
        # Rechen
        x = s * 3.55; b.kasten(MD, (2.5, 3.5, .1), (x, 4.2, 10.9), fase=0); b.kasten(GL, (2.1, 3.1, .04), (x, 4.2, 10.97), fase=0)
        for i in range(6): b.kasten(ST, (.16, 3.6, .5), (x - 1.15 + i * .46, 4.2, 11.2), (0, s * .25, 0), fase=.03)
        for y in (2.35, 6.05): b.kasten(OK, (2.9, .3, .7), (x, y, 11.2), fase=.05); strahler(b, (x, y + (.42 if y < 4 else -.42), 11.7), (0, 0, 1), .8, .24)
        # Scharnieraugen am Kragen
        for y0, y1 in ((1.3, 1.72), (2.78, 3.72), (4.68, 5.62), (6.68, 7.1)): b.zylinder(DU, .62, .62, y1 - y0, (s * 6.05, (y0 + y1) / 2, 12.95), LIEGE, 22, fase=.05); b.kasten(ST, (1.2, y1 - y0, 1.3), (s * 5.9, (y0 + y1) / 2, 12.35), fase=.06)
        b.zylinder(MB, .26, .26, 6.2, (s * 6.05, 4.2, 12.95), LIEGE, 18, fase=.04)
        hydraulik(b, (s * 5.2, 5.3, 7.4), (s * 6.0, 5.6, 9.7), .2); hydraulik(b, (s * 5.2, 3.0, 7.4), (s * 6.0, 2.9, 9.7), .2)
    warnleiste(b, (-4.9, 7.28, 11.6), (4.9, 7.28, 11.6), .45, (0, 1, 0), .03, .42)
    for s in (-1, 1): b.kasten(DU, (1.7, .4, .5), (s * 4.0, 7.42, 10.5), fase=.05); [strahler(b, (s * (4.0 + d), 7.46, 10.78), (0, -.06, 1), .62, .28) for d in (-.4, .4)]

# ---------- Rumpf mittschiffs ----------
# Außenhaut aus dunklen Tafeln mit rechteckigen Löchern (z0, z1, y0, y1) in den senkrechten Seiten
def schale(b, ring, z0, z1, loecher):
    if b.nur and not (b.nur[4] < z1 and b.nur[5] > z0): return
    for p, q in zip(ring, ring[1:] + ring[:1]):
        senk = abs(p[0] - q[0]) < 1e-6; ya, yb = min(p[1], q[1]), max(p[1], q[1]); L = [l for l in loecher if senk and l[2] >= ya - .3 and l[3] <= yb + .3] if senk else []
        zs = sorted({z0, z1, *[v for l in L for v in l[:2]]}); ts = sorted({0.0, 1.0, *[(max(ya, min(yb, v)) - p[1]) / (q[1] - p[1]) for l in L for v in l[2:]]}); m = Vector((sum(r[0] for r in ring) / len(ring), sum(r[1] for r in ring) / len(ring), 0))
        for za, zb in zip(zs, zs[1:]):
            for ta, tb in zip(ts, ts[1:]):
                a, c = Vector((*p, 0)).lerp(Vector((*q, 0)), ta), Vector((*p, 0)).lerp(Vector((*q, 0)), tb)
                if any(l[0] - 1e-6 <= za and zb <= l[1] + 1e-6 and l[2] - .01 <= (a.y + c.y) / 2 <= l[3] + .01 for l in L): continue
                n = (c - a).cross(Vector((0, 0, 1))); n = n if n.dot((a + c) / 2 - m) > 0 else -n; S.tafel(b, DU, [(a.x, a.y, za), (c.x, c.y, za), (c.x, c.y, zb), (a.x, a.y, zb)], n, .05, 0, -.05, 0)
def rumpf(b):
    if b.stufe < 2: schale(b, RUMPF, Z0, ZM, [(a, c, 6.5, 7.45) for a, c in FENSTER])
    schale(b, VORN, ZM, 8.65, [])
    if not b.nur:
        # Heckwand: Öffnung für den Kistengang und zwei Fenster zu den Kisten; Stirn über dem Vorschiff hinter der Brücke
        K = [(-4.88, -3.55, 2.0, 8.9), (3.55, 4.88, 2.0, 8.9), (-3.55, 3.55, 5.35, 8.95), (-3.55, 3.55, 1.95, 2.8), (-1.5, -1.0, 2.8, 5.35), (1.0, 1.5, 2.8, 5.35), (-3.55, -1.5, 2.8, 3.55), (1.5, 3.55, 2.8, 3.55), (-3.55, -1.5, 4.85, 5.35), (1.5, 3.55, 4.85, 5.35)]
        for x0, x1, y0, y1 in K: b.kasten(DU, (x1 - x0, y1 - y0, .1), ((x0 + x1) / 2, (y0 + y1) / 2, Z0 + .03), fase=0)
        for s in (-1, 1): b.kasten('glas_kanzel', (2.05, 1.3, .03), (s * 2.52, 4.2, Z0), fase=0); [b.kasten(OK, g, p, fase=.03) for g, p in (((2.35, .15, .16), (s * 2.52, 3.5, Z0 - .06)), ((2.35, .15, .16), (s * 2.52, 4.9, Z0 - .06)), ((.15, 1.5, .16), (s * 1.42, 4.2, Z0 - .06)), ((.15, 1.5, .16), (s * 3.62, 4.2, Z0 - .06)))]
        for s in (-1, 1): b.kasten(DU, (1.75, 2.1, .1), (s * 3.95, 7.9, ZM - .05), fase=0)
    # Panzerplatten; Fensterfelder bleiben frei
    zs = [Z0 + .08, -3.05, -1.45, -1.15, .45, 1.75, 3.15, 4.65, ZM - .02]
    seite = [(ST, ST, ST, ST, ST, ST, ST, ST), (ST, None, ST, None, ST, OK, None, ST), (DU, DU, DU, DU, DU, OK, DU, DU)]
    platten = [(DU, ST), (DU,), seite[0], seite[1], seite[2], (ST, DU, DU, ST, ST, DU, OK, ST), seite[2], seite[1], seite[0], (DU,)]
    if b.stufe == 2: zs = [zs[0], zs[4], zs[8]]; platten = [tuple(p[j % len(p)] or ST for j in (0, 5)) for p in platten]      # von weitem reichen zwei Felder je Seite
    mantel(b, RUMPF, zs, platten, .14); mantel(b, VORN, [ZM + .06, 6.4, 7.6, 8.55], [(DU, ST), (ST,), (ST, OK, ST), (DU, ST), None, (DU, ST), (ST, OK, ST), (ST,)], .14)
    for s in (-1, 1):
        for za, zb in FENSTER:
            zm = (za + zb) / 2; b.kasten('glas_kanzel', (.04, .95, zb - za), (s * 4.86, 6.97, zm), fase=0)
            for g, p in (((.2, .16, zb - za + .3), (s * 5.0, 6.44, zm)), ((.2, .16, zb - za + .3), (s * 5.0, 7.5, zm)), ((.2, 1.2, .16), (s * 5.0, 6.97, za - .07)), ((.2, 1.2, .16), (s * 5.0, 6.97, zb + .07))): b.kasten(OK if zm > 1 else ST, g, p, fase=.035)
            b.stab(DU, (s * 5.06, 6.97, za), (s * 5.06, 6.97, zb), .04, 8)
        # Zusatzpanzer auf den Flanken, Rammleiste, Rohre
        for z0, z1, m in (((-3.5, -.3, OK), (.1, 1.9, ST)) if s < 0 else ((-3.5, .6, OK), (1.0, 3.0, ST))): platte(b, m, [(s * 5.06, 3.5, z0), (s * 5.06, 3.5, z1), (s * 5.06, 5.7, z1 - (.45 if m == OK else 0)), (s * 5.06, 5.7, z0 + .1)], (s, 0, 0), .16, .02, .06)
        b.schrift(DU, 'EISENHART', .56, (s * 5.24, 4.8, -1.75 if s < 0 else -1.4), (s, 0, 0), (0, 0, -s), fett=True); b.schrift(DU, 'INDUSTRIE', .26, (s * 5.24, 4.22, -1.75 if s < 0 else -1.4), (s, 0, 0), (0, 0, -s), fett=True)
        for za, zb in (((Z0 + .1, 2.2), (4.3, 8.4)) if s < 0 else ((Z0 + .1, 8.4),)): S.traeger(b, MD, (s * 5.0, 2.72, za), (s * 5.0, 2.72, zb), (.3, .42), fase=.07)
        rohr(b, [(s * 4.55, 8.32, Z0 + .3), (s * 4.55, 8.32, 4.2), (s * 4.75, 7.0, 5.6), (s * 4.75, 6.9, 8.4)], .13, RO if s > 0 else MB, 1.4); rohr(b, [(s * 4.28, 8.62, Z0 + .3), (s * 4.28, 8.62, 4.3)], .08, OK, 1.2)
        b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.08, .2, .6), (s * 6.62, 6.0, 10.4), fase=0); b.kasten(DU, (.2, .34, .76), (s * 6.54, 6.0, 10.4), fase=.03)
        b.gitter((s * 5.05, 4.6, 6.98), 1.6, 1.1, (s, 0, 0), 7, ST, MD)
    # Dach: Kühler, Rohrbündel, Antennen, Kran der Mannschaft
    for x in (-2.2, 2.2):
        b.kasten(DU, (2.2, .3, 3.4), (x, 9.25, -1.9), fase=.06); [b.kasten(ST, (1.9, .22, .08), (x, 9.45, -3.35 + i * .26), (.45, 0, 0), fase=.015) for i in range(12) if b.stufe < 2]; [b.kasten(OK, (.12, .4, 3.5), (x + u * 1.1, 9.3, -1.9), fase=.03) for u in (-1, 1)]
    b.kasten(DU, (1.4, .34, 1.4), (-2.3, 9.25, 1.6), fase=.06); b.zylinder(MD, .55, .55, .12, (-2.3, 9.46, 1.6), LIEGE, 26); [b.kasten(ST, (1.02, .05, .1), (-2.3, 9.54, 1.6), (0, i * PI / 3, 0), fase=.01) for i in range(3)]
    rohr(b, [(.35, 9.2, 3.2), (.35, 9.2, -4.0), (.35, 7.6, -5.0)], .2, OK, 1.3, 14); rohr(b, [(-.2, 9.16, 3.2), (-.2, 9.16, -4.0), (-.2, 7.6, -4.8)], .12, MB, 1.0); rohr(b, [(-.55, 9.14, 3.2), (-.55, 9.14, -3.9), (-.55, 7.7, -4.7)], .08, RO, .9)
    b.kasten(DU, (.9, .4, 1.2), (2.4, 9.3, 1.7), fase=.06); b.antenne((2.2, 9.5, 1.3), 2.0); b.antenne((2.55, 9.5, 2.0), 1.3); b.zylinder(ST, .1, .14, .7, (3.2, 9.6, 2.9), LIEGE, 14); b.kasten(OK, (1.5, .36, .1), (3.2, 10.05, 2.9), (0, .5, 0), fase=.04)
    b.zylinder(OK, .2, .2, .26, (-3.1, 9.12, 2.8), LIEGE, 18, fase=.02); b.kugel(BE, .21, (-3.1, 9.28, 2.8), True, 16)
    kragen(b); bruecke(b); gestell(b)
    for s in (-1, 1):
        triebwerk(b, s); bein(b, s, 5.95, 7.0, (4.7, 3.2)); bein(b, s, 5.55, -8.3, (4.4, 3.1)); bein(b, s, 5.55, -15.6, (4.4, 3.1))
        b.steuerduesen((s * 6.75, 3.0, 10.4), [(s, 0, 0), (0, -1, 0), (0, 1, 0)]); b.steuerduesen((s * 4.7, 2.0, -17.0), [(s, 0, 0), (0, -1, 0)])

# ---------- Brücke: breite Kanzel mit fünf Frontscheiben, nach vorn geneigt ----------
BW, BZ0, BZ1 = 2.95, 3.3, 11.1                                    # halbe Breite, hinten, vorn (Ecke)
def bruecke(b):
    if b.nur: return
    P = lambda s, y, z: (s * BW, y, z)
    unten = lambda z, y0, k: [P(-k, y0 + .3, z), P(-k * .86, y0, z), P(k * .86, y0, z), P(k, y0 + .3, z), P(k, 7.98, z), P(-k, 7.98, z)]
    block(b, DU, unten(BZ0, 6.7, 1), unten(BZ1, 6.75, 1), .05, 'ovh'); block(b, DU, unten(BZ1, 6.75, 1), unten(12.0, 7.1, .72), .05, 'oh')
    for s in (-1, 1):
        felder(b, [P(s, 7.0, 5.3), P(s, 7.0, BZ1 - .1), P(s, 7.94, BZ1 - .1), P(s, 7.94, 5.3)], (s, 0, 0), 4, 1, (ST, OK, ST, ST) if s > 0 else (ST, ST, OK, ST), .12)
        platte(b, OK, [P(s, 7.08, BZ1 + .02), P(s * .73, 7.4, 11.98), P(s * .73, 7.94, 11.98), P(s, 7.94, BZ1 + .02)], (s, 0, 1), .12)
        for za, zb in ((6.0, 7.9), (8.15, 9.65), (9.85, BZ1 - .1)): S.tafel(b, 'glas_kanzel', [P(s, 8.02, za), P(s, 8.02, zb), P(s, 9.6, zb), P(s, 9.6, za)], (s, 0, 0), .05, .02)
        b.kasten(ST, (.24, 1.75, 1.0), P(s * .98, 8.8, 5.5), fase=.05); b.kasten(ST, (.2, 1.2, 1.7), P(s * .985, 9.1, 4.2), fase=.05); [b.kasten(ST, (.24, 1.75, .22), P(s * .98, 8.8, z), fase=.04) for z in (8.02, 9.75)]
        S.traeger(b, ST, P(s * .99, 7.95, BZ1), P(s * .99, 9.68, BZ1 + .06), (.28, .28), fase=.05); S.traeger(b, ST, P(s * .72, 7.95, 12.0), P(s * .76, 9.68, 12.5), (.24, .28), fase=.05)
        S.tafel(b, 'glas_kanzel', [P(s * .98, 8.02, BZ1 + .08), P(s * .75, 8.02, 11.94), P(s * .79, 9.62, 12.42), P(s * .98, 9.62, BZ1 + .14)], (s, 0, 1), .05, .02)
        rohr(b, [P(s * 1.1, 7.6, 5.5), P(s * 1.1, 7.6, BZ1 - .3)], .06, OK, 0); [b.stab(DU, P(s, 7.6, z), P(s * 1.1, 7.6, z), .045) for z in (5.8, 7.8, BZ1 - .7)]
        b.kasten(DU, (.5, 1.1, 1.8), (s * 3.3, 7.0, 6.2), fase=.08); b.kasten(ST, (.9, .3, 3.4), (s * 3.5, 6.92, 7.6), fase=.06)      # Schultern zum Vorschiff
    for a, c in ((-.72, -.26), (-.22, .22), (.26, .72)): S.tafel(b, 'glas_kanzel', [P(a, 8.02, 12.02), P(c, 8.02, 12.02), P(c * 1.05, 9.62, 12.5), P(a * 1.05, 9.62, 12.5)], (0, -.3, 1), .05, .02)
    for s in (-1, 1): S.traeger(b, ST, P(s * .24, 7.95, 12.04), P(s * .252, 9.68, 12.54), (.16, .18), fase=.03)
    b.kasten(ST, (2 * BW * .74, .18, .2), (0, 7.98, 12.0), fase=.04); felder(b, [P(-.72, 7.42, 12.02), P(.72, 7.42, 12.02), P(.72, 7.92, 12.02), P(-.72, 7.92, 12.02)], (0, 0, 1), 4, 1, (ST, OK, OK, ST), .1)
    dach = lambda y, k, d: [P(-1.04 * k, y, BZ0 - .1), P(1.04 * k, y, BZ0 - .1), P(1.04 * k, y, BZ1 + .2), P(.82 * k, y, 12.62 + d), P(-.82 * k, y, 12.62 + d), P(-1.04 * k, y, BZ1 + .2)]
    block(b, DU, dach(9.64, 1, 0), dach(9.86, 1, .06), .03); block(b, ST, dach(9.86, 1.03, .12), dach(10.24, .9, -.2), .06)
    platte(b, OK, [P(-.5, 10.24, 6.2), P(.5, 10.24, 6.2), P(.5, 10.24, 9.6), P(-.5, 10.24, 9.6)], (0, 1, 0), .1); b.kasten(DU, (2 * BW * .8, .12, .4), (0, 10.28, 11.7), fase=.03); [strahler(b, (-1.95 + i * .78, 10.46, 11.9), (0, -.12, 1), .66, .3) for i in range(6)]
    b.schrift(DU, 'R40', 1.0, (0, 10.35, 7.9), (0, 1, 0), (-1, 0, 0), fett=True); [b.kasten(DU, (.5, .24, 1.6), (s * 2.1, 10.34, 7.4), fase=.05) for s in (-1, 1)]
    b.zylinder(DU, .34, .34, .16, (1.6, 10.36, 10.3), LIEGE, 20, fase=.02); b.kugel('glas_kanzel', .3, (1.6, 10.46, 10.3), True, 18); b.antenne((-1.7, 10.2, 4.4), 1.6)
    warnleiste(b, (-2.1, 7.28, 12.2), (2.1, 7.28, 12.2), .2, (0, 0, 1), .03, .25)

# ---------- Gestell für 120 Erzkisten mit Kistengang, Portalrahmen und Kran ----------
def portale(): return [-4.45 - i * 2.56 for i in range(6)]        # Portale stehen zwischen je zwei Kistenreihen
def gestell(b):
    if b.nur: return
    zr = -17.45; a = 4.55; b.kasten(DU, (9.0, .3, 13.3), (0, 2.2, -10.75), fase=.04)
    for s in (-1, 1):
        S.traeger(b, OK, (s * a, 2.2, Z0), (s * a, 2.2, zr), (.34, .5), fase=.06); S.traeger(b, ST, (s * a, 6.62, Z0), (s * a, 6.62, zr), (.3, .36), fase=.05)
        for x in (1.28, 2.65, 4.02) if b.stufe < 2 else (): b.kasten(MD, (.09, .1, 12.9), (s * x, 2.38, -10.8), fase=.01)
        for z in portale():
            b.kasten(ST if z > -5 or z < -16 else OK, (.32, 4.5, .3), (s * a, 4.42, z), fase=.05); S.traeger(b, DU, (s * a, 5.7, z), (s * 3.5, 6.75, z), (.22, .26), quer=(0, 0, 1), fase=.03)
        for z, w in zip(portale(), portale()[1:]) if b.stufe < 2 else (): b.stab(DU, (s * (a + .02), 2.5, z - .15), (s * (a + .02), 6.4, w + .15), .055, 8)
        for y in (3.68, 4.94) if b.stufe < 2 else (): S.traeger(b, MD, (s * (a - .02), y, Z0 - .4), (s * (a - .02), y, zr + .2), (.08, .1), fase=.01)
        warnleiste(b, (s * (a + .18), 2.2, Z0 - .3), (s * (a + .18), 2.2, zr + .2), .3, (s, 0, 0), .02, .4)
        for z in (-6.9, -12.0): strahler(b, (s * 3.0, 6.75, z), (0, -1, 0), .8, .3)
    for z in portale(): S.traeger(b, ST, (-a, 6.86, z), (a, 6.86, z), (.34, .4), quer=(0, 0, 1), fase=.05)
    # Kistengang: verglaster Tunnel, innen begehbar (rammbock_innen.py)
    zg0, zg1 = Z0, -16.9; zm = (zg0 + zg1) / 2; L = zg0 - zg1; b.kasten(DU, (2.2, .16, L), (0, 2.74, zm), fase=.02); b.kasten(ST, (2.2, .16, L), (0, 5.36, zm), fase=.03)
    for s in (-1, 1):
        b.kasten(ST, (.08, .42, L), (s * 1.06, 3.02, zm), fase=.02); b.kasten('glas_kanzel', (.03, 1.96, L), (s * 1.06, 4.2, zm), fase=0); b.kasten(ST, (.1, .16, L), (s * 1.06, 5.22, zm), fase=.02)
        for i in range(11) if b.stufe < 2 else (): b.kasten(OK if i % 5 == 0 else ST, (.12, 2.5, .14), (s * 1.08, 4.05, -4.36 - i * 1.28), fase=.02)
    # Kran über dem Gang: Schienen, Katze, Greifer
    for s in (-1, 1): b.kasten(ST, (.22, .3, 12.4), (s * 1.6, 7.2, -10.9), fase=.04); b.kasten(MB, (.1, .06, 12.3), (s * 1.6, 7.38, -10.9), fase=0)
    b.kasten(OK, (3.9, .55, 1.3), (0, 7.68, -8.9), fase=.08); b.kasten(DU, (1.2, .5, 1.6), (.5, 8.1, -8.9), fase=.06); b.zylinder(MD, .3, .3, 1.5, (-.9, 8.05, -8.9), QUER, 20, fase=.03); warnleiste(b, (-1.9, 7.68, -8.24), (1.9, 7.68, -8.24), .36, (0, 0, 1), .02)
    # Förderrohr vom Rechen zu den Kisten
    for s in (-1, 1): rohr(b, [(s * 2.6, 7.35, Z0 + .1), (s * 2.6, 7.35, -15.6)], .26, DU, 1.28, 14); [b.kasten(OK, (.5, .5, .4), (s * 2.6, 7.2, -5.6 - i * 2.56), fase=.05) for i in range(4) if b.stufe < 2]
    # Heckplatte
    b.kasten(DU, (9.5, 4.9, .32), (0, 4.35, zr), fase=.08); felder(b, [(-4.6, 2.0, zr - .16), (4.6, 2.0, zr - .16), (4.6, 6.75, zr - .16), (-4.6, 6.75, zr - .16)], (0, 0, -1), (0, .2, .4, .6, .8, 1), (0, .28, .68, 1), (DU, DU, DU, DU, DU, ST, OK, OK, OK, ST, ST, ST, ST, ST, ST), .14)
    b.schrift(DU, 'R40', 1.35, (0, 4.27, zr - .33), (0, 0, -1), (-1, 0, 0), fett=True); warnleiste(b, (-4.6, 1.78, zr - .1), (4.6, 1.78, zr - .1), .36, (0, 0, -1), .04, .42)
    for s in (-1, 1): b.kasten(DU, (1.1, .36, .4), (s * 3.9, 7.0, zr), fase=.04); b.kasten('leucht_rot', (.9, .2, .06), (s * 3.9, 7.0, zr - .2), fase=0); hydraulik(b, (s * 2.75, 2.4, zr - .3), (s * 2.75, 5.9, zr - .3), .12)

# ---------- Triebwerk auf den Schultern des Gestells: je zwei Kastendüsen ----------
def triebwerk(b, s):
    if b.nur: return
    x, y = s * 5.75, 8.55; k = achteck(x, y, 1.75, 1.65, .6); z0, z1 = -17.7, -5.9; block(b, DU, schnitt(k, z0), schnitt(k, z1), .09); block(b, DU, schnitt(k, z1), schnitt(k, z1 + 1.3, .68), .07)
    aussen = 2 if s > 0 else 6; mats = [(DU,), (DU,), (ST,), (ST, ST, ST, ST), (ST, DU, DU, OK), (ST, ST, ST, ST), (ST,), (DU,)]; mats[aussen] = (OK, None, ST, OK)
    if b.stufe == 2: mantel(b, k, [z0 + .2, -8.3, z1 - .15], [(m[0], m[-1]) for m in mats], .15)
    else: mantel(b, k, [z0 + .2, z0 + 2.2, -11.6, -8.3, z1 - .15], mats, .15)
    xa = x + s * 1.78; b.kasten(MD, (.06, 1.9, 3.7), (xa, y, -13.55), fase=.01); [b.kasten(ST, (.14, .1, 3.7), (xa + s * .06, y - .86 + i * .19, -13.55), (0, 0, s * .5), fase=.015) for i in range(10) if b.stufe < 2]
    b.schrift(DU, 'R40', .85, (x + s * 1.95, y, -9.95), (s, 0, 0), (0, 0, -s), fett=True)
    b.kasten(MD, (2.1, 1.95, .06), (x, y, z1 + 1.27), fase=0); [b.kasten(ST, (2.2, .09, .3), (x, y - .8 + i * .32, z1 + 1.36), (.5, 0, 0), fase=.02) for i in range(6) if b.stufe < 2]; [b.kasten(OK, (.12, 2.1, .3), (x + u * 1.1, y, z1 + 1.34), fase=.03) for u in (-1, 1)]
    for u in (-1, 1): kastenduese(b, x + u * .82, y, z0 - .02, 1.5, 2.7, 1.95)
    b.kasten(ST, (.24, 3.0, 1.0), (x, y, z0 - .5), fase=.05)
    rohr(b, [(x - s * .75, y + 1.82, z1 - .4), (x - s * .75, y + 1.95, -13.8), (x - s * .75, y + 1.5, -15.0)], .16, RO, 1.5, 14); rohr(b, [(x - s * .3, y + 1.8, z1 - .4), (x - s * .3, y + 1.92, -11.5)], .1, MB, 1.2)
    warnleiste(b, (x - 1.1, y + 1.82, z0 + .5), (x + 1.1, y + 1.82, z0 + .5), .4, (0, 1, 0)); b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.08, .24, .7), (x + s * 1.95, y + 1.1, z1 - .9), fase=0); b.kasten(DU, (.2, .38, .86), (x + s * 1.86, y + 1.1, z1 - .9), fase=.03)
    for z in (-7.01, -12.13, -16.6): S.traeger(b, OK if z > -8 else ST, (s * 4.5, 6.4, z), (s * 5.4, 7.1, z), (.7, .6), quer=(0, 0, 1), fase=.07)
    for z in (-9.0, -14.6): hydraulik(b, (s * 4.7, 4.6, z), (s * 6.2, 6.95, z), .13)

def bein(b, s, x, z, an):                                        # schweres Hydraulikbein mit Kastenfuß
    if b.nur: return
    k = Vector((s * x, 2.3, z)); S.traeger(b, DU, (s * an[0], an[1], z), k + Vector((0, .5, 0)), (1.15, .8), (.95, .7), quer=(0, 0, 1), fase=.08); b.kasten(ST, (.85, 1.7, .95), k + Vector((0, .1, 0)), fase=.09); b.stab(MB, k, (s * x, .45, z), .27, 20)
    b.kasten(DU, (1.6, .34, 2.2), (s * x, .19, z), fase=.1); b.kasten(OK, (1.2, .2, 1.4), (s * x, .45, z), fase=.05); [hydraulik(b, (s * (an[0] + .1), an[1] - .45, z + u * .62), (s * x, .6, z + u * .62), .11) for u in (-1, 1) if b.stufe < 2]; warnleiste(b, (s * (x + .435), 2.45, z - .44), (s * (x + .435), 2.45, z + .44), .95, (s, 0, 0), .02, .28)

# ---------- Muster der Erzkisten (Mitte im Ursprung), sparsam gebaut: das Spiel stellt bis zu 120 davon auf ----------
def musterkiste(b, art, auf=0.0):
    w, h, l = 1.32 + auf, 1.16 + auf, 1.2 + auf; mat = (OK, RO)[art]; b.kasten(mat, (w - .1, h - .16, l - .1), (0, -.03, 0), fase=0)
    for sx in (-1, 1):
        for sz in (-1, 1): b.kasten(DU, (.12, h, .12), (sx * (w / 2 - .06), 0, sz * (l / 2 - .06)), fase=0)
        for sy in (-1, 1): b.kasten(ST, (.1, .12, l - .22), (sx * (w / 2 - .055), sy * (h / 2 - .06), 0), fase=0)
        b.kasten(DU, (w + .01, .3, .34), (0, 0, 0), fase=0) if sx > 0 else None
    for sz in (-1, 1):
        for sy in (-1, 1): b.kasten(ST, (w - .22, .12, .1), (0, sy * (h / 2 - .06), sz * (l / 2 - .055)), fase=0)
    rnd = random.Random(art * 7 + 3); [brocken(b, (rnd.uniform(-.34, .34), h / 2 - .1, rnd.uniform(-.32, .32)), rnd.uniform(.2, .32), art * 31 + i, teile=1, ader=('eisen_erz', 'eisen_kupfer')[art]) for i in range(5)]
def kisten_voll(b):
    for i, p in enumerate(KISTEN): kiste(b, p, (1.32, 1.16, 1.2), p[1] > 5, (RO, 'eisen_innen', OK, RO, ST)[i * 3 % 5], i)

def bauen(b):
    offen = float(os.environ.get('OFFEN', '0')); rumpf(b); kisten_voll(b); rammlaser(b, GELENK['RAMMLASER']); alt = b._rein
    for s, n in ((1, 'TOR_L'), (-1, 'TOR_R')):
        W = Matrix.Translation(Vector(GELENK[n])) @ Matrix.Rotation(s * offen, 4, 'Y')
        b._rein = lambda mat, teil, M_=None, W=W: alt(mat, teil, W @ (M_ if M_ is not None else Matrix.Identity(4))); tor(b, s)
    b._rein = alt

EINSTIEG = dict(luke=rammbock_innen.LUKE, linie=[(-4.5, 2.6), (-5.02, 2.95), (-5.02, 5.4)], gelenk=(-4.75, 2.85), laenge=5.0, winkel=.605, kammer=rammbock_innen.kammer, tief=.3)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren(); extra = []
    if os.environ.get('ENTWURF'): b = B.Bau('R40', 0); bauen(b); lod = [b.fertig()]; B.uv_wie_spiel(lod[0]); B.ao_backen(lod[0], proben=proben, abstand=1.6)
    else:
        lod = B.stufen_bauen('R40', einstieg.mit_ausschnitt(rumpf, EINSTIEG), abstand=1.6, proben=proben); extra = einstieg.objekte(rumpf, EINSTIEG, proben)
        for name, f in (('RAMMLASER', rammlaser), ('TOR_L', lambda b: tor(b, 1)), ('TOR_R', lambda b: tor(b, -1)), ('KISTE_0', lambda b: musterkiste(b, 0)), ('KISTE_1', lambda b: musterkiste(b, 1))):
            t = B.Bau(name); f(t); q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=1.2); q.location = B.SPIEL_ZU_BLENDER @ Vector(GELENK.get(name, (0, 5, 0))); extra.append(q)
    import bpy; bpy.context.view_layer.update()
    bb = [o.matrix_world @ Vector(c) for o in (lod[0], *extra[3:6]) for c in o.bound_box]; mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1])); print('DREIECKE', [B.dreiecke(o) for o in lod], [(q.name, B.dreiecke(q)) for q in extra], 'MATERIALIEN', len(lod[0].data.materials))
    B.exportieren(os.path.abspath(ziel), [*lod, *extra], True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
