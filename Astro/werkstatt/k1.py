# Astro räumt auf – Kehrfix K1 (Teil 6, Schritt T6-1: neuer Entwurf „Hirschkäfer“)
# Aufruf: blender -b -P Astro/werkstatt/k1.py -- Astro/modelle/k1.glb
# Maße nach Bauplan: 12,9 m lang, 8,2 m breit, 4,1 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Eigener Entwurf: flacher Keilrumpf, breites Saugmaul zwischen zwei Magnetzangen, Tropfenkanzel, gepfeilte Flügel mit
# kantigen Triebwerken, schräge Heckflossen, Frachtwanne unten. Dunkler Kern mit hellen Platten wie die Station.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S
from mathutils import Vector

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'

def ring10(w, yb, yk, ys, yt, vor=(0, 0, 0, 0, 0)):          # Punkte rechts von unten nach oben, dann gespiegelt
    r = [(.62 * w, yb, vor[0]), (w, yk - .16, vor[1]), (w, yk + .14, vor[2]), (.68 * w, ys, vor[3]), (.3 * w, yt, vor[4])]
    return r + [(-x, y, z) for x, y, z in reversed(r)]
def ring8(x, y, a, h, c, vor=0.0):                            # Achteck; vor = Neigung (oben weiter vorn)
    p = [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
    return [(x + u, y + v, vor * v / h) for u, v in p]

# Bug: Saugmaul und Magnetzangen (steht auch im Cockpit vor der Scheibe, cockpit.py)
def bug(b):
    PI = math.pi
    # ---------- Saugmaul: breites, flaches Sechseck, Oberlippe weiter vorn ----------
    vor = (-.12, 0, .05, .2, .28)
    MAUL = S.Form([(4.45, ring10(1.36, 1.34, 1.88, 2.26, 2.36)), (5.0, ring10(1.5, 1.22, 1.86, 2.36, 2.46, [v * .3 for v in vor])), (5.7, ring10(1.72, 1.08, 1.84, 2.5, 2.6, [v * .7 for v in vor])), (6.1, ring10(1.76, 1.06, 1.84, 2.52, 2.62, vor))])
    def innen(z, e, y0=1.84): return [Vector((MAUL.punkt(k, 6.1).x * e, y0 + (MAUL.punkt(k, 6.1).y - y0) * e, MAUL.punkt(k, z).z)) for k in range(10)]
    aussen = [[MAUL.punkt(k, z) for k in range(10)] for z in (4.45, 5.0, 5.7, 6.1)]
    S.maul(b, D, aussen, [innen(4.75, .46), innen(5.5, .72), innen(6.02, .87), innen(6.1, .9)])
    for k0, k1, mat in ((2.0, 3.0, H), (3.0, 4.0, H), (4.0, 5.0, O), (0.0, 1.0, M), (9, 10, M)):
        S.platte(b, mat, MAUL, k0, k1, 4.75, 5.98, dick=.05)
        if k0 < 4: S.platte(b, mat, MAUL, 9 - k1, 9 - k0, 4.75, 5.98, dick=.05)
    for k in (1.5, 7.5): S.linie(b, T, MAUL, k, 4.7, 5.95, .05, .015); 
    S.band(b, 'leucht_kern', innen(5.93, .855), innen(5.99, .885)); S.band(b, 'leucht_kern', innen(5.2, .6), innen(5.26, .635))
    S.band(b, 'leucht_kern', innen(4.8, .34)); b.zylinder(D, .3, .1, .5, (0, 1.84, 5.0), seg=16)
    for i in range(12):                                         # Leitbleche im Trichter
        a = (i + .5) / 12 * 2 * PI; b.kasten('metall_blank', (.62, .05, .16), (math.cos(a) * .62, 1.84 + math.sin(a) * .3, 5.12), (0, 0, math.atan2(math.sin(a) * .5, math.cos(a))), fase=.01)
    for x in (-.55, .55): b.kasten(D, (.42, .16, .2), (x, 1.02, 5.85), fase=.04); b.kasten('leucht_licht', (.32, .07, .02), (x, 1.02, 5.96), fase=0)

    for s in (-1, 1):
        # ---------- Magnetzangen links und rechts ----------
        def r6(x, y, a, h): return [(x + a, y - h * .4), (x + a, y + h * .4), (x + a * .3, y + h), (x - a, y + h * .7), (x - a, y - h * .7), (x + a * .3, y - h)]
        Z = S.Form([(1.2, r6(1.55, 2.12, .1, .16)), (2.4, r6(1.78, 2.14, .2, .26)), (4.0, r6(2.14, 2.06, .22, .27)), (5.3, r6(2.28, 1.95, .2, .24)), (6.0, r6(2.2, 1.88, .18, .2)), (6.45, r6(2.02, 1.84, .1, .13))], spiegel=s < 0)
        k_ = lambda a, c: (a, c) if s > 0 else (5 - c, 5 - a)
        S.kern(b, D, Z, 18)
        for z0, z1, mat in ((1.7, 2.75, H), (2.75, 4.0, H), (4.35, 4.75, O), (4.75, 5.55, M)):
            S.platte(b, mat, Z, *k_(1.0, 3.0), z0, z1, dick=.035); S.platte(b, M if mat == H else mat, Z, *k_(0.0, 1.0), z0, z1, dick=.035)
        S.linie(b, T, Z, 2.5, 2.9, 3.9, .04, .05)
        b.kasten('metall_blank', (.12, .3, .5), (s * 1.93, 1.84, 6.1), (0, -s * .3, 0), fase=.03); b.kasten(T, (.03, .2, .34), (s * 1.86, 1.84, 6.12), (0, -s * .3, 0), fase=0)
        b.zylinder(D, .17, .17, .5, (s * 2.14, 2.06, 4.18), (PI / 2, 0, 0), seg=18, fase=.02); b.zylinder('metall_blank', .09, .09, .58, (s * 2.14, 2.06, 4.18), (PI / 2, 0, 0), seg=14)
        b.stab('metall_blank', (s * 1.42, 1.72, 3.2), (s * 2.05, 1.9, 4.9), .045, 10); b.stab(D, (s * 1.36, 1.7, 3.0), (s * 1.74, 1.81, 4.05), .07, 10)


def bauen(b):
    PI = math.pi
    RUMPF = S.Form([(-4.9, ring10(.85, 1.8, 2.2, 2.62, 2.74)), (-3.7, ring10(1.3, 1.55, 2.18, 2.86, 3.04)), (-2.0, ring10(1.62, 1.38, 2.12, 2.98, 3.18)),
                    (0.0, ring10(1.66, 1.32, 2.05, 2.9, 3.08)), (2.0, ring10(1.5, 1.34, 1.98, 2.62, 2.74)), (3.6, ring10(1.34, 1.38, 1.92, 2.34, 2.44)), (4.6, ring10(1.36, 1.34, 1.88, 2.26, 2.36))])
    S.kern(b, D, RUMPF, 26)

    # ---------- Platten auf dem Rumpf ----------
    def beide(mat, k0, k1, z0, z1, sv=0.0, sh=0.0, **o):      # sv/sh = Pfeilung der Enden, auf der linken Seite gespiegelt
        S.platte(b, mat, RUMPF, k0, k1, z0 + 0, z1 + 0, schraeg=(sv, sh), **o)
        S.platte(b, mat, RUMPF, 9 - k1, 9 - k0, z0 + sh, z1 + sv, schraeg=(-sv, -sh), **o)
    # Schulter (hell, Pfeilfugen)
    for z0, z1, mat in [(-4.75, -3.75, M), (-3.75, -2.35, H), (-2.35, -1.95, O), (-1.95, -0.35, H), (-0.35, 1.15, H), (1.15, 1.55, O), (1.55, 3.05, H), (3.05, 4.3, H)]:
        beide(mat, 2.06, 3.0, z0, z1, -.28, -.28, muster=z0 not in (-1.95, 1.55))
    # Rücken
    for z0, z1, mat in [(-4.5, -3.3, M), (-3.3, -1.9, H), (-1.9, -0.75, H)]: beide(mat, 3.0, 4.0, z0 - .28, z1 - .28, -.15, -.15)
    for z0, z1, mat in [(1.4, 2.6, M), (2.6, 3.55, H), (3.55, 4.35, H)]: beide(mat, 3.0, 4.0 if z1 > 4 else 3.75, z0 - .2, z1 - .2, -.12, -.12, dick=.035)
    S.platte(b, M, RUMPF, 4.0, 5.0, 3.62, 4.55, dick=.035)
    # Flanke unten, Bauch
    for z0, z1, mat in [(-4.6, -3.5, M), (-3.5, -1.8, M), (-1.8, 0.2, H), (0.2, 1.9, M), (1.9, 3.3, H), (3.3, 4.35, M)]: beide(mat, 0.0, .94, z0, z1, .22, .22)
    for z0, z1 in [(-4.4, -3.1), (2.1, 3.2), (3.2, 4.3)]: S.platte(b, M, RUMPF, 9.0, 10.0, z0, z1)
    # Leitungsgraben an der Flanke mit Lichtlinie und Kleinteilen
    for k in (1.5, 7.5):
        S.linie(b, T, RUMPF, k, -3.4, 3.9, .035, .02)
        for z in (-3.0, -1.1, .9, 2.6): S.aufbau(b, M, RUMPF, k, z, (.26, .34, .07))
        for dk in (-.3, .3):
            for z0, z1 in ((-2.8, -1.3), (-.9, .7), (1.1, 2.4)): S.linie(b, 'metall_blank', RUMPF, k + dk, z0, z1, .03, .03)
    # Lüftungen, Luken, Schilder
    for k, r in ((2.55, 1), (6.45, -1)):
        S.lueftung(b, RUMPF, k, -2.95, .5, .8, 7, hoch=.075)
        S.schrift(b, D, 'K1', .52, RUMPF, 2.5 if r > 0 else 6.5, 2.2, .05, -r)
        S.schrift(b, D, 'LUXX AEROSPACE', .13, RUMPF, 2.42 if r > 0 else 6.58, -1.1, .05, -r)
        S.aufbau(b, M, RUMPF, k + r * .1, .35, (.34, .5, .075)); S.aufbau(b, D, RUMPF, k + r * .1, .35, (.05, .3, .1))
        S.aufbau(b, 'leucht_bernstein', RUMPF, 2.25 if r > 0 else 6.75, 3.75, (.05, .22, .06))
        S.aufbau(b, 'leucht_licht', RUMPF, .75 if r > 0 else 8.25, 3.9, (.14, .3, .07))
    b.steuerduesen((1.02, 2.62, 3.55), [(1, .3, 0), (0, 1, 0)]); b.steuerduesen((-1.02, 2.62, 3.55), [(-1, .3, 0), (0, 1, 0)])
    # Rückenkiel hinter der Kanzel: Technik, Antenne, Andockring
    KIEL = S.Form([(-4.7, [(.2, 2.6), (.16, 2.9), (-.16, 2.9), (-.2, 2.6)]), (-3.6, [(.34, 2.85), (.24, 3.3), (-.24, 3.3), (-.34, 2.85)]), (-1.6, [(.46, 3.0), (.34, 3.5), (-.34, 3.5), (-.46, 3.0)]), (-0.75, [(.5, 2.95), (.4, 3.48), (-.4, 3.48), (-.5, 2.95)])])
    S.kern(b, D, KIEL, 10)
    for z0, z1, mat in ((-3.7, -2.7, H), (-2.7, -2.4, O), (-2.4, -1.55, H)): S.platte(b, mat, KIEL, 0.45, 2.55, z0, z1, dick=.035)
    S.lueftung(b, KIEL, 1.5, -1.15, .5, .6, 5, 'haut_mittel', .04); S.linie(b, T, KIEL, 1.5, -4.5, -3.85, .05, .015)
    b.antenne((.12, 3.5, -2.1), .5)

    # ---------- Kanzel ----------
    def kr(w, h, y): return [(w, y), (.9 * w, y + .52 * h), (.46 * w, y + h), (-.46 * w, y + h), (-.9 * w, y + .52 * h), (-w, y)]
    KANZEL = S.Form([(-0.95, kr(.52, .5, 2.95)), (-0.2, kr(.74, .66, 2.86)), (0.9, kr(.8, .68, 2.76)), (2.0, kr(.7, .48, 2.58)), (3.0, kr(.5, .2, 2.4)), (3.5, kr(.3, .03, 2.36))])
    S.kern(b, 'glas_kanzel', KANZEL, 14, deckel=(True, False), tief=.02)
    b_ = [-0.2, .25, .9, 1.45, 2.0, 2.5, 3.0, 3.5]
    for k in (2, 3):
        for z0, z1 in zip(b_, b_[1:]): b.stab(D, KANZEL.punkt(k, z0), KANZEL.punkt(k, z1), .026, 6)
    for z in (-.2, 1.1):
        for k0, k1 in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5)): b.stab(D, KANZEL.punkt(k0, z), KANZEL.punkt(k1, z), .04, 6)
    for k in (0.02, 4.98):
        zz = [-.95] + b_
        for z0, z1 in zip(zz, zz[1:]): b.stab(M, KANZEL.punkt(k, z0), KANZEL.punkt(k, z1), .07, 8)
    S.platte(b, H, KANZEL, 0, 5, -.95, -.2, dick=.04)                                   # Haube hinter dem Glas
    b.kasten('innen', (1.1, .05, 2.6), (0, 2.98, .9), (.13, 0, 0), fase=0)
    b.kasten(D, (.46, .5, .14), (0, 3.22, .1), (-.2, 0, 0), fase=.04); b.kasten(O, (.3, .14, .1), (0, 3.4, .02), (-.2, 0, 0), fase=.03); b.kasten(D, (.46, .14, .5), (0, 3.03, .42), fase=.04)
    b.kasten(M, (.9, .18, .3), (0, 2.9, 1.75), (.5, 0, 0), fase=.03)
    for x in (-.28, 0, .28): b.kasten('leucht_anzeige', (.24, .12, .012), (x, 3.0, 1.66), (-.5, 0, 0), fase=0)

    bug(b)
    for s in (-1, 1):
        # ---------- Flügel ----------
        fl = (((s * 1.3, 2.2, 1.5), (s * 1.2, 2.2, -4.1)), ((s * 2.75, 2.12, -1.1), (s * 2.75, 2.12, -4.7)), .34, .24, (0, 1, 0))
        S.fluegel(b, D, *fl)
        for sp, ti, mat in (((.2, .97), (.17, .4), H), ((.2, .97), (.41, .5), O), ((.2, .97), (.51, .76), H), ((.2, .97), (.79, .94), M)): S.fluegel(b, mat, *fl, spanne=sp, tiefe=ti, auf=.03)
        b.stab(T, (s * 1.75, 2.17, .66), (s * 2.42, 2.13, -.54), .022, 6)

        # ---------- Triebwerke ----------
        X, Y = 3.2, 2.1
        G = S.Form([(-5.55, ring8(X, Y, .52, .46, .2)), (-4.7, ring8(X, Y, .7, .62, .24)), (-3.2, ring8(X, Y, .8, .7, .26)), (-1.6, ring8(X, Y, .78, .67, .25)), (-.6, ring8(X, Y, .7, .58, .22, .1)), (.1, ring8(X, Y, .62, .5, .2, .22))], spiegel=s < 0)
        kk = lambda a, c: (a, c) if s > 0 else (7 - c, 7 - a)
        S.kern(b, D, G, 22, deckel=(True, False))
        gp = [G.punkt(k, .1) for k in range(8)]; m = Vector((s * X, Y, .1))
        def ein(e, dz): return [m + (p - m) * e + Vector((0, 0, dz)) for p in gp]
        S.maul(b, D, [ein(1, 0), ein(1.0, .04)], [ein(.7, -.75), ein(.84, -.02), ein(.9, .04)])
        S.band(b, T, ein(.80, -.18), ein(.825, -.12)); S.band(b, 'innen', ein(.72, -.7))
        b.zylinder('metall_blank', .2, .04, .4, (s * X, Y, -.45), seg=16)
        for i in range(12): a = i / 12 * 2 * PI; b.kasten('metall_blank', (.36, .1, .015), (s * X + math.cos(a) * .3, Y + math.sin(a) * .27, -.55), (.6 * math.cos(a), .6 * math.sin(a), a), fase=0)
        for z0, z1, mats in ((-4.95, -4.05, (M, M)), (-4.05, -2.65, (H, M)), (-2.65, -2.25, (O, O)), (-2.25, -1.05, (H, M)), (-1.05, -.05, (H, H))):
            S.platte(b, mats[0], G, *kk(1.0, 2.0), z0, z1); S.platte(b, mats[0], G, *kk(2.0, 3.0), z0, z1); S.platte(b, mats[0], G, *kk(3.0, 4.0), z0, z1)
            S.platte(b, mats[1], G, *kk(0.0, 1.0), z0, z1); S.platte(b, M, G, *kk(6.0, 8.0) if s > 0 else (-1.0, 1.0), z0, z1); S.platte(b, M, G, *kk(4.0, 6.0), z0, z1)
        S.lueftung(b, G, 2.5 if s > 0 else 4.5, -3.35, .6, .9, 7, 'haut_mittel', .075)
        S.schrift(b, H, '1' if s > 0 else '2', .42, G, .5 if s > 0 else 6.5, -1.65, .05, -s)
        # Düse: kantiger Trichter mit Blättern
        dp = lambda z, a, h, c: [Vector((s * X + u, Y + v, z)) for u, v, _ in ring8(0, 0, a, h, c)]
        S.maul(b, 'metall_dunkel', [dp(-5.4, .5, .44, .19), dp(-5.75, .56, .5, .2), dp(-6.4, .47, .41, .17)], [dp(-5.65, .4, .34, .14), dp(-6.36, .43, .37, .15)])
        for i in range(8):
            p, q = dp(-5.78, .585, .525, .21), dp(-6.36, .49, .43, .18); j = (i + 1) % 8
            for t in (.25, .75): b.stab(M, p[i].lerp(p[j], t), q[i].lerp(q[j], t), .035, 6)
        S.band(b, 'leucht_duese', dp(-5.72, .4, .34, .14), nach=(0, 0, -1)); S.band(b, 'leucht_duese', dp(-6.2, .415, .355, .145), dp(-6.27, .425, .365, .15), nach=(0, 0, -1))
        # Winglet außen
        wl = (((s * 3.95, 2.1, -1.7), (s * 3.95, 2.1, -4.4)), ((s * 4.1, 3.0, -4.0), (s * 4.1, 3.0, -5.1)), .16, .08, (1, 0, 0))
        S.fluegel(b, D, *wl); S.fluegel(b, H, *wl, spanne=(.12, .72), tiefe=(.14, .8), auf=.014); S.fluegel(b, O, *wl, spanne=(.75, 1), tiefe=(.05, .95), auf=.012)
        b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.06, .06, .4), (s * 4.06, 2.98, -4.45), fase=0)

        # ---------- Heckflossen ----------
        hf = (((s * .85, 2.7, -2.5), (s * .8, 2.55, -4.75)), ((s * 1.5, 4.05, -4.45), (s * 1.5, 4.05, -5.35)), .17, .08, (1, -.45, 0) if s > 0 else (-1, -.45, 0))
        S.fluegel(b, D, *hf); S.fluegel(b, H, *hf, spanne=(.16, .66), tiefe=(.12, .72), auf=.014); S.fluegel(b, O, *hf, spanne=(.7, .98), tiefe=(.06, .94), auf=.012); S.fluegel(b, M, *hf, spanne=(.16, .66), tiefe=(.75, .95), auf=.012)
        b.stab('leucht_licht', (s * 1.5, 4.05, -5.0), (s * 1.5, 4.05, -5.32), .03, 6)

        # ---------- Fahrwerk ----------
        for z in (-2.7, 1.9):
            b.stab('metall_blank', (s * 1.0, 1.35, z), (s * 1.55, .2, z + .1), .06, 10); b.stab(D, (s * .95, 1.45, z), (s * 1.27, .8, z + .05), .1, 10); b.stab(D, (s * 1.0, .95, z - .5), (s * 1.42, .5, z + .08), .04, 8)
            b.kasten(D, (.42, .1, .8), (s * 1.57, .12, z + .1), fase=.04); b.kasten('gummi', (.36, .07, .7), (s * 1.57, .035, z + .1), fase=0)

    # ---------- Haupttriebwerk am Heck ----------
    hq = lambda z, a, h: [Vector((u, 2.22 + v, z)) for u, v, _ in ring8(0, 0, a, h, h * .5)]
    S.maul(b, 'metall_dunkel', [hq(-4.8, .55, .3), hq(-5.05, .6, .33), hq(-5.4, .52, .26)], [hq(-5.0, .44, .2), hq(-5.38, .48, .22)])
    S.band(b, 'leucht_duese', hq(-5.04, .44, .2), nach=(0, 0, -1))

    # ---------- Frachtwanne ----------
    WANNE = S.Form([(-3.2, [(.8, .75), (.95, 1.35), (-.95, 1.35), (-.8, .75)]), (-2.7, [(.92, .45), (1.1, 1.42), (-1.1, 1.42), (-.92, .45)]), (1.7, [(.92, .45), (1.1, 1.42), (-1.1, 1.42), (-.92, .45)]), (2.3, [(.78, .8), (.9, 1.36), (-.9, 1.36), (-.78, .8)])])
    S.kern(b, D, WANNE, 12)
    for z0, z1 in ((-2.62, -1.6), (-1.6, -.55), (-.55, .5), (.5, 1.6)):
        for k0 in (0.06, 2.06): S.platte(b, O, WANNE, k0, k0 + .82, z0, z1, luft=.05, dick=.05)
        S.platte(b, M, WANNE, 3.05, 3.95, z0, z1, luft=.03)
    for k, r in ((.5, 1), (2.5, -1)):
        S.schrift(b, H, '2.500', .3, WANNE, k, -.02, .055, -r); S.schrift(b, H, 'KEHRFIX', .22, WANNE, k, -1.08, .055, -r)
        for z in (-2.12, 1.05): S.aufbau(b, D, WANNE, k, z, (.5, .4, .07)); S.aufbau(b, 'leucht_bernstein', WANNE, k, z, (.05, .22, .085))

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'k1.glb'
    B.leeren()
    lod0, lod1, lod2 = B.stufen_bauen('K1', bauen, abstand=1.2, proben=int(os.environ.get('AO_PROBEN', '48')))
    ob = lod0
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2])
    print('FERTIG', ziel)
