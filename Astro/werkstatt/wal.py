# Astro räumt auf – Sammelfrachter Wal W56 (Teil 12). Entwurf: Rumpf und Miniatur für die Nordstern-Werft, das begehbare Schiff folgt.
from nordstern import *
N = 16
def rund(w, y0, y1, e=2.6):              # Überkreis: 16 Punkte, Punkt 0 rechts knapp unter der Mitte, dann nach oben
    r = []; ym, h = (y0 + y1) / 2, (y1 - y0) / 2
    for i in range(N):
        a = 2 * PI * (i - .5) / N; c, s = math.cos(a), math.sin(a); r.append((w * math.copysign(abs(c) ** (2 / e), c), ym + h * math.copysign(abs(s) ** (2 / e), s)))
    return r
RUMPF = [(-25, rund(1.2, 7.0, 9.4)), (-21, rund(2.2, 6.0, 10.2)), (-14, rund(4.8, 3.6, 12.0)), (-5, rund(7.6, 1.7, 13.4)), (6, rund(8.8, 1.2, 14.2)), (16, rund(8.7, 1.4, 13.8)), (22, rund(7.8, 2.0, 12.6)), (26, rund(5.9, 3.0, 10.8)), (27.6, rund(4.0, 4.0, 9.2))]
def bauen(b):
    F = S.Form(RUMPF)
    S.kern(b, D, F, 60)
    # Felder: 1..7 oben (1 = rechte Flanke), 8..16 unten/links; hell oben, Petrol an der Flanke, dunkel unten
    oben = {0: P, 1: H, 2: H, 3: H, 4: H, 5: H, 6: H, 7: H, 8: P}
    zs = [-24.5, -21.5, -18.5, -15, -11.5, -7.5, -6.7, -3, 1, 5, 9, 9.8, 13.5]
    for i, (a, c) in enumerate(zip(zs, zs[1:])):
        for k, m in oben.items(): S.platte(b, O if i in (5, 10) else m, F, k, k + 1, a, c, dick=.1, luft=.035, fase=.03, muster=c - a > 1.5 and k in (1, 3, 5, 6))
    for k in oben: S.platte(b, oben[k], F, k, k + 1, 13.5, 17.5, dick=.1, luft=.035, fase=.03)
    # Kopf: Panoramadeck aus Glas rund um die Stirn
    for k in (0, 8): S.platte(b, P, F, k, k + 1, 17.5, 25.6, dick=.1, luft=.035)
    for k in (1, 2, 6, 7):
        S.platte(b, 'glas_kanzel', F, k, k + 1, 17.9, 21.4, dick=.05, luft=.1, muster=False); S.platte(b, 'glas_kanzel', F, k, k + 1, 21.6, 25.2, dick=.05, luft=.1, muster=False)
    for k in (3, 4, 5): S.platte(b, H, F, k, k + 1, 17.5, 20.4, dick=.1, luft=.035); S.platte(b, 'glas_kanzel', F, k, k + 1, 20.8, 25.2, dick=.05, luft=.1, muster=False)
    for k in range(1, 9):
        for a, c in ((17.7, 21.5), (21.5, 25.3)): b.stab(H, F.punkt(k, a), F.punkt(k, c), .14, 8)
    for z in (17.7, 21.5, 25.3):
        for k in range(1, 8): b.stab(H, F.punkt(k, z), F.punkt(k + 1, z), .14, 8)
    for k in (.98, 8.02): S.linie(b, T, F, k, -22, 25, .16, .14)
    for k in range(0, 9): S.platte(b, H if 0 < k < 8 else P, F, k, k + 1, 25.65, 27.5, dick=.1, luft=.03, fase=.03, muster=False)
    for s_ in (-1, 1):
        for y_ in (7.4, 8.1): b.kasten('leucht_licht', (1.5, .3, .2), (s_ * 2.3, y_, 27.62), fase=0)
    b.kasten(H, (8.2, 1.2, .6), (0, 6.6, 27.35), fase=.2); b.kasten(O, (3.0, .5, .3), (0, 7.75, 27.6), fase=.1)
    for x, y, z in [(-3, 8.2, 21), (3, 8.2, 21), (0, 9.4, 19), (-4.6, 8, 18.6), (4.6, 8, 18.6)]: b.kugel('leucht_licht', .42, (x, y, z), seg=10)
    # Kehlfurchen am Bauch
    for i in range(9, 16):
        S.platte(b, M, F, i, i + 1, -4, 17.2, dick=.09, luft=.16, muster=False); S.platte(b, M, F, i, i + 1, -13, -4.4, dick=.08, luft=.1, muster=False)
        if i > 9: S.linie(b, 'leucht_bernstein', F, i, -3.5, 16.8, .07, .02)
    # Maul: breite Bartenreihe mit Sog
    for z, dy in ((26.9, 0),):
        b.kasten(D, (10.6, 2.6, 3.4), (0, 4.4, 25.6), fase=.5); b.kasten('leucht_kern', (9.8, 1.9, .1), (0, 4.4, 27.34), fase=0)
        for i in range(23): b.kasten(H if i % 3 else O, (.16, 2.2, .5), (-4.95 + i * .45, 4.4, 27.42), fase=.04)
        b.kasten(H, (11.2, .5, 2.0), (0, 5.85, 26.8), fase=.2); b.kasten(H, (10.8, .5, 2.6), (0, 2.95, 26.6), fase=.2)
    # Rücken: Blasloch = Drohnenluke
    b.zylinder(D, 2.5, 2.3, .6, (0, 14.3, 4), (-PI / 2, 0, 0), 40, fase=.08); b.ring(T, 2.1, .09, (0, 14.62, 4), (PI / 2, 0, 0), 48, 8); b.zylinder(M, 1.9, 1.9, .1, (0, 14.62, 4), (-PI / 2, 0, 0), 6)
    F2 = (((0, 14.0, -4), (0, 13.4, -10.5)), ((0, 17.6, -9.6), (0, 17.4, -12.2)), .7, .3, (1, 0, 0)); S.fluegel(b, D, *F2); S.fluegel(b, H, *F2, spanne=(.12, .96), tiefe=(.06, .55), auf=.05); S.fluegel(b, O, *F2, spanne=(.12, .96), tiefe=(.6, .92), auf=.05)
    for s in (-1, 1):
        # Brustflossen mit je zwei Drohnen
        fl = (((s * 8.0, 4.2, 11.5), (s * 7.8, 4.2, 3.0)), ((s * 15.2, 2.7, 4.6), (s * 15.2, 2.7, .6)), 1.0, .4, (0, 1, 0)); S.fluegel(b, D, *fl); S.fluegel(b, H, *fl, spanne=(.14, .97), tiefe=(.04, .3), auf=.06); S.fluegel(b, P, *fl, spanne=(.14, .97), tiefe=(.33, .92), auf=.06); b.stab(T, Vector(fl[0][1]).lerp(Vector(fl[1][1]), .15), Vector(fl[0][1]).lerp(Vector(fl[1][1]), .97), .08, 6)
        for t in (.34, .7): p = (Vector(fl[0][0]).lerp(Vector(fl[1][0]), t) + Vector(fl[0][1]).lerp(Vector(fl[1][1]), t)) / 2 + Vector((0, .9, 0)); b.zylinder(D, .95, .95, .14, p - Vector((0, .4, 0)), (-PI / 2, 0, 0), 24); b.kugel(H, .62, p, seg=18, scale=(1, .7, 1.2)); b.kasten(T, (.5, .12, .1), p + Vector((0, .05, .7)), fase=0); [b.zylinder(O, .22, .22, .1, p + Vector((dx, .15, dz)), (-PI / 2, 0, 0), 12) for dx in (-.7, .7) for dz in (-.6, .6)]
        b.kasten('leucht_gruen' if s < 0 else 'leucht_rot', (.1, .16, 1.2), (s * 15.3, 2.7, 2.6), fase=0)
        # Fluke mit zwei Antrieben je Seite
        fk = (((s * .8, 8.2, -20.0), (s * .8, 8.2, -25.4)), ((s * 10.4, 9.2, -25.4), (s * 10.0, 9.2, -28.2)), 1.5, .5, (0, 1, 0)); S.fluegel(b, D, *fk); S.fluegel(b, H, *fk, spanne=(.12, .97), tiefe=(.04, .42), auf=.06); S.fluegel(b, P, *fk, spanne=(.12, .97), tiefe=(.46, .9), auf=.06)
        for t in (.3, .62): p = Vector(fk[0][1]).lerp(Vector(fk[1][1]), t); gondel(b, s, abs(p.x), p.y - .1, p.z - 1.1 + .4, p.z + 4.2, .95 if t < .5 else .75, .9 if t < .5 else .7)
        for z in (15, -3): b.stab(M, (s * 4.6, 2.4, z), (s * 6.4, .9, z), .42, 14); b.kasten(D, (2.2, .5, 3.4), (s * 6.6, .25, z), fase=.12); b.stab('metall_blank', (s * 5.0, 1.9, z + 1), (s * 6.4, .6, z + 1), .16, 12)
    for r, k in ((1, 1.5), (-1, 7.5)): S.schrift(b, D, 'W56', 2.4, F, k, 3.2, .11, -r); S.schrift(b, D, 'NORDSTERN', .7, F, k, -5, .11, -r)
