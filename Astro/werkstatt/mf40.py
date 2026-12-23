# Astro räumt auf – Müllfrachter MF-40 (Teil 6, Schritt T6-3: neuer Entwurf „Güterzug“)
# Aufruf: blender -b -P Astro/werkstatt/mf40.py -- Astro/modelle/mf40.glb
# Maße nach Bauplan: 56 m lang, 16,4 m breit, 11,2 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Eigener Entwurf: flacher Lokbug mit breitem Fensterband und Saugmaul, 24 Container (6 × 2 × 2) in einem Rahmen aus kräftigen
# Spanten, zwei Portalkräne auf Schienen, hinten der Antriebsblock mit vier Triebwerken und der Kommandobrücke obendrauf.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, einstieg, mf40_innen
from mathutils import Vector

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'

def ring10(w, yb, yk, ys, yt, h=1.0, vor=(0, 0, 0, 0, 0)):   # Punkte rechts von unten nach oben, dann gespiegelt; h = halbe Höhe der Flanke
    r = [(.7 * w, yb, vor[0]), (w, yk - h, vor[1]), (w, yk + h, vor[2]), (.72 * w, ys, vor[3]), (.4 * w, yt, vor[4])]
    return r + [(-x, y, z) for x, y, z in reversed(r)]
def ring8(x, y, a, h, c, vor=0.0):                            # Achteck; vor = Neigung (oben weiter vorn)
    p = [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
    return [(x + u, y + v, vor * v / h) for u, v in p]

SPANT = [15.3 - 5.1 * i for i in range(7)]                    # Spanten des Containerrahmens
FARBEN = {'s': 'container_signal', 'h': 'container_hell', 'p': 'container_petrol', 'm': 'container_mittel'}; PLAN = 'shpmhspshmphpshsmhspphsm'

BUG = S.Form([(15.7, ring10(4.5, 1.8, 4.4, 7.7, 8.1)), (18.5, ring10(5.0, 1.55, 4.4, 7.9, 8.4)), (22.0, ring10(5.0, 1.65, 4.4, 7.6, 8.15)), (24.8, ring10(4.6, 2.1, 4.3, 6.5, 6.95, .85)), (27.2, ring10(3.7, 3.0, 4.15, 5.0, 5.2, .5))])
# Licht hinter den Scheiben: eigenes Objekt, das Spiel blendet es aus, solange Astro an Bord ist
def fensterlicht():
    b = B.Bau('FENSTERLICHT')
    for k0, k1 in ((2.3, 2.92), (6.08, 6.7)):
        for z0 in (18.4, 20.2, 22.0, 23.7):
            for i in range(3): S.aufbau(b, 'leucht_anzeige', BUG, k0 + (k1 - k0) * (.3 + .15 * (i % 2)), z0 + .45 + i * .42, (.05, .26, .012), .01, fase=0)
    for k in (3.3, 3.7, 4.2, 4.5, 4.8, 5.3, 5.7): S.aufbau(b, 'leucht_anzeige', BUG, k, 24.9, (.34, .1, .012), .01, fase=0)
    for x in (-2.2, -1.5, -.7, 0, .7, 1.5, 2.2): b.kasten('leucht_anzeige', (.5, .1, .02), (x, 9.25, -16.52), (-.28, 0, 0), fase=0)
    return b
# Einstieg am rechten Andockring (zeigt am Pad zum Steg): js/bord.js bewegt Luke und Rampe
EINSTIEG = dict(luke=mf40_innen.LUKE, linie=[(-4.72, 3.22), (-4.8, 3.42), (-4.8, 5.42), (-4.68, 5.66)], schraeg=.18, tief=.2, gelenk=(-4.78, 3.34), laenge=6.05, winkel=.597, kammer=mf40_innen.kammer)

def bauen(b):
    PI = math.pi
    gross = dict(dick=.09, luft=.032, fase=.035)
    def beide(mat, F, k0, k1, z0, z1, sv=0.0, sh=0.0, **o):   # Platte rechts und gespiegelt links (Formen mit zehn Ringpunkten)
        o = {**gross, **o}
        S.platte(b, mat, F, k0, k1, z0, z1, schraeg=(sv, sh), **o); S.platte(b, mat, F, 9 - k1, 9 - k0, z0 + sh, z1 + sv, schraeg=(-sv, -sh), **o)

    # ---------- Lokbug ----------
    S.kern(b, D, BUG, 26)
    for z0, z1, mat in [(15.9, 17.5, M), (17.5, 19.6, H), (19.6, 20.2, O), (20.2, 22.1, H), (22.1, 23.4, H)]: beide(mat, BUG, 3.0, 4.0, z0, z1, -.4, -.4, muster=mat != O); S.platte(b, M if mat == H else mat, BUG, 4.0, 5.0, z0 - .4, z1 - .4, **gross)
    for z0, z1, mat in [(15.9, 17.4, H), (17.4, 18.2, O)]: beide(mat, BUG, 2.0, 3.0, z0, z1)
    # Fensterband: läuft an beiden Seiten nach vorn und über die ganze Stirn
    for k0, k1 in ((2.3, 2.92), (6.08, 6.7)):
        for z0, z1 in ((18.4, 20.2), (20.2, 22.0), (22.0, 23.7), (23.7, 25.5)):
            S.platte(b, 'glas_kanzel', BUG, k0, k1, z0, z1, dick=.05, luft=.05, muster=False)
    for k0, k1 in ((3.0, 4.0), (4.0, 5.0), (5.0, 6.0)): S.platte(b, 'glas_kanzel', BUG, k0 + .02, k1 - .02, 23.3, 25.7, dick=.05, luft=.05, muster=False)
    beide(H, BUG, 2.0, 2.27, 18.2, 25.6, muster=False); beide(H, BUG, 2.05, 3.0, 25.75, 27.0, muster=False)
    for k0 in (3.0, 5.0): S.platte(b, H, BUG, k0, k0 + 1, 25.85, 27.05, **gross)
    S.platte(b, O, BUG, 4.0, 5.0, 25.85, 27.05, **gross)
    # Flanke und Bauch
    for z0, z1, mat in [(15.9, 18.6, M), (18.6, 21.6, H), (21.6, 24.2, H), (24.2, 26.9, H)]: beide(mat, BUG, 1.0, 2.0, z0, z1, muster=False)
    for z0, z1, mat in [(15.9, 18.6, M), (18.6, 21.6, M), (21.6, 24.2, H), (24.2, 26.9, M)]: beide(mat, BUG, 0.0, 1.0, z0, z1, muster=False); S.platte(b, M, BUG, 9.0, 10.0, z0, z1, **gross)
    S.tafel(b, M, [BUG.punkt(k, 27.2) for k in (1, 2, 7, 8)], (0, 0, 1), .08, .1); S.tafel(b, H, [BUG.punkt(k, 27.2) for k in (2, 3, 6, 7)], (0, 0, 1), .1, .1); b.kasten(T, (4.6, .07, .04), (0, 4.62, 27.33), fase=0)
    for r, k in ((1, 1.5), (-1, 7.5)):
        S.schrift(b, D, 'MF-40', 1.15, BUG, k, 20.1, .1, -r); S.schrift(b, D, 'LUXX HEAVY CARGO', .3, BUG, 1.5 if r > 0 else 7.5, 22.95, .1, -r)
        S.linie(b, T, BUG, 1.96 if r > 0 else 7.04, 18.7, 26.6, .08, .11); S.aufbau(b, 'leucht_bernstein', BUG, 1.2 if r > 0 else 7.8, 25.6, (.12, .5, .12))
        # Andockring mit Kragen
        X = r * 4.75
        b.zylinder(D, 1.25, 1.25, .5, (X, 4.4, 17.25), (0, PI / 2, 0), seg=32, fase=.05); b.ring(O, 1.12, .09, (X + r * .27, 4.4, 17.25), (0, PI / 2, 0), seg=32, segr=6); b.zylinder(M, .86, .86, .56, (X, 4.4, 17.25), (0, PI / 2, 0), seg=28, fase=.04); b.kasten(D, (.6, .07, 1.5), (X, 4.4, 17.25), fase=0)
        b.steuerduesen((r * 3.7, 7.6, 21.4), [(r, .3, 0), (0, 1, 0)]); b.steuerduesen((r * 3.9, 2.35, 25.2), [(r, 0, 0), (0, -1, 0)])
        # Schulterkasten mit Lüftung und Scheinwerfer
        SK = S.Form([(19.2, ring8(5.15, 2.75, .5, .6, .22)), (20.2, ring8(5.35, 2.7, .85, .95, .34)), (23.2, ring8(5.25, 2.75, .8, .9, .32)), (24.6, ring8(4.95, 2.9, .5, .6, .22))], spiegel=r < 0); S.kern(b, D, SK, 10)
        for k0 in range(0, 4):
            kk = (k0, k0 + 1) if r > 0 else (6 - k0, 7 - k0)
            for z0, z1, mat in ((20.0, 21.9, H), (21.9, 23.4, H)): S.platte(b, mat if k0 in (0, 1) else M, SK, *map(float, kk), z0, z1, dick=.07, luft=.026)
        S.lueftung(b, SK, .5 if r > 0 else 6.5, 20.95, .85, 1.3, 7, hoch=.11); b.kasten('leucht_licht', (.7, .34, .03), (r * 4.95, 2.95, 24.66), fase=0)
    S.lueftung(b, BUG, 4.5, 18.6, 2.2, 1.5, 9, hoch=.13)
    b.zylinder(M, .6, .7, .3, (0, 8.6, 21.2), (-PI / 2, 0, 0), seg=22, fase=.04); b.kugel(D, .5, (0, 8.7, 21.2), halb=True, seg=16); b.antenne((-1.6, 8.35, 20.4), 1.3); b.antenne((1.7, 8.35, 19.6), .8)
    # Saugmaul: breit wie der Bug, Oberlippe weiter vorn
    MAUL = S.Form([(23.2, ring10(3.5, 1.3, 2.0, 2.75, 2.95, .3)), (25.6, ring10(3.7, 1.0, 1.95, 2.85, 3.05, .35)), (27.65, ring10(3.75, .95, 1.95, 2.9, 3.1, .35, (-.25, 0, .05, .3, .35)))]); y0 = 2.0
    def innen(z, e): return [Vector((MAUL.punkt(k, 27.65).x * e, y0 + (MAUL.punkt(k, 27.65).y - y0) * e, MAUL.punkt(k, z).z)) for k in range(10)]
    S.maul(b, D, [[MAUL.punkt(k, z) for k in range(10)] for z in (23.2, 25.6, 27.65)], [innen(24.4, .5), innen(26.2, .74), innen(27.5, .87), innen(27.65, .9)])
    for k0, mat in ((2.0, H), (6.0, H), (3.0, H), (5.0, H), (4.0, O), (0.0, M), (8.0, M), (9.0, M), (1.0, M), (7.0, M)): S.platte(b, mat, MAUL, k0, k0 + 1, 24.6, 27.4, **gross, muster=False)
    S.band(b, 'leucht_kern', innen(27.0, .81), innen(27.3, .85)); S.band(b, 'leucht_kern', innen(25.3, .62), innen(25.45, .65))
    for x in (-1.3, 0, 1.3):                                    # drei Lüfterräder im Trichter
        b.zylinder(D, .34, .1, .7, (x, y0, 25.3), seg=16); b.ring('metall_blank', .66, .05, (x, y0, 25.2), seg=24, segr=5)
        for i in range(9): a = i / 9 * 2 * PI; b.kasten('metall_blank', (.5, .15, .03), (x + math.cos(a) * .4, y0 + math.sin(a) * .4, 25.15), (.5 * math.cos(a), .5 * math.sin(a), a), fase=0)
    for x in (-2.6, -1.9, 1.9, 2.6): b.kasten(D, (.55, .3, .3), (x, 3.35, 27.25), fase=.05); b.kasten('leucht_licht', (.42, .17, .02), (x, 3.35, 27.41), fase=0)

    # ---------- Rückgrat und Containerrahmen ----------
    ZA, ZE = 15.9, -16.2; ZM, ZL = (ZA + ZE) / 2, ZA - ZE
    b.kasten(D, (1.5, 5.7, ZL), (0, 4.85, ZM), fase=.1); b.kasten(D, (8.6, .5, ZL), (0, 1.6, ZM), fase=.1)
    for i, z in enumerate(SPANT[:-1]):                          # Laufsteg oben: helle Platten, Lichtlinien, Klappen
        for z0 in (z - 2.5, z - 4.95): b.kasten(H if i % 2 else M, (1.05, .1, 2.35), (0, 7.76, z0 + 1.15), fase=.03)
        for x in (-.66, .66): b.kasten(T, (.06, .06, 4.5), (x, 7.74, z - 2.55), fase=0)
        b.kasten(D, (.5, .06, .7), (0, 7.83, z - 1.4), fase=.02); b.kasten(M, (4.0, .08, 4.3), (0, 1.33, z - 2.55), fase=.03)
    for s in (-1, 1):
        b.kasten('metall_blank', (.22, .16, ZL), (s * 4.75, 8.38, ZM), fase=.03); b.kasten(D, (.5, .4, ZL), (s * 4.75, 8.1, ZM), fase=.06); b.kasten(D, (.5, .6, ZL), (s * 4.7, 1.75, ZM), fase=.08)
        for i, z in enumerate(SPANT[:-1]): b.kasten(H if i != 2 else O, (.12, .42, 4.3), (s * 4.98, 1.77, z - 2.55), fase=.03); b.kasten(T, (.03, .05, 4.0), (s * 5.02, 8.02, z - 2.55), fase=0)
        for i, z in enumerate(SPANT):
            S.traeger(b, D, (s * 4.75, 1.5, z), (s * 4.75, 8.2, z), (.62, .5), quer=(0, 0, 1), fase=.06)
            S.traeger(b, H if 0 < i < 6 else M, (s * 5.02, 2.5, z), (s * 5.02, 4.75, z), (.5, .16), quer=(0, 0, 1), fase=.04); S.traeger(b, H if 0 < i < 6 else M, (s * 5.02, 5.05, z), (s * 5.02, 7.5, z), (.5, .16), quer=(0, 0, 1), fase=.04)
            S.traeger(b, O, (s * 4.75, 7.7, z), (s * 3.9, 8.25, z), (.52, .3), quer=(0, 0, 1), fase=.04); S.traeger(b, D, (s * 4.7, 8.05, z), (0, 7.95, z), (.44, .34), quer=(0, 0, 1), fase=.05)
            b.kasten('leucht_bernstein', (.04, .3, .16), (s * 5.12, 4.9, z), fase=0); S.traeger(b, D, (s * 4.7, 1.6, z), (s * .7, 1.6, z), (.6, .66), quer=(0, 0, 1), fase=.05)
    # 24 Container: glatte Kästen mit Rippen, Eckbeschlägen und Türen
    n = 0
    for i, z0 in enumerate(SPANT[:-1]):
        z = z0 - 2.55
        for s in (-1, 1):
            for ly, y in enumerate((3.35, 6.18)):
                x, mat = s * 2.8, FARBEN[PLAN[n]]; n += 1
                b.kasten(mat, (3.7, 2.66, 4.4), (x, y, z), fase=.06)
                for j in range(7):
                    zz = z - 1.86 + j * .62; b.kasten(mat, (.1, 2.1, .26), (s * 4.68, y, zz), fase=0)
                    if ly: b.kasten(mat, (3.1, .1, .26), (x, 7.54, zz), fase=0)
                for e in (-1, 1):
                    for v in (-1, 1): b.kasten(D, (.24, .24, 4.46), (x + e * 1.76, y + v * 1.24, z), fase=0)
                b.kasten(D, (.14, .6, 1.7), (s * 4.69, y + .5, z), fase=0)
                if b.stufe == 0: b.schrift(H, 'D1-%02d' % n, .46, (s * 4.765, y + .5, z), (s, 0, 0), (0, 0, -s), fett=True)
    # Zwei Portalkräne auf den Schienen
    for z, tx in ((12.7, 2.4), (2.6, -2.2)):
        for s in (-1, 1):
            b.kasten(D, (.6, .34, 2.3), (s * 4.75, 8.62, z), fase=.06); [b.zylinder('metall_blank', .17, .17, .2, (s * 4.75, 8.5, z + dz), (0, PI / 2, 0), seg=12) for dz in (-.85, .85)]
            for dz in (-1, 1): S.traeger(b, O, (s * 4.75, 8.7, z + dz * .85), (s * 4.45, 9.35, z + dz * .4), (.36, .3), quer=(0, 0, 1), fase=.04)
            b.kasten('leucht_bernstein', (.16, .14, .16), (s * 4.45, 9.72, z), fase=0); b.kasten('warn', (.05, .2, 1.6), (s * 5.06, 8.62, z), fase=0)
        for dz in (-.42, .42): b.kasten(O, (9.6, .42, .26), (0, 9.42, z + dz), fase=.05); b.kasten('metall_blank', (9.2, .05, .1), (0, 9.65, z + dz), fase=0)
        b.kasten(H, (1.3, .34, 1.2), (tx, 9.8, z), fase=.06); b.kasten(D, (.7, .5, .7), (tx, 9.35, z), fase=.06); b.kasten(T, (.9, .05, .03), (tx, 9.8, z + .61), fase=0)
        for dx in (-.35, .35): b.stab(D, (tx + dx, 9.2, z), (tx + dx, 8.35, z), .03, 6)
        b.kasten(D, (1.5, .16, 1.9), (tx, 8.25, z), fase=.04); b.kasten('warn', (1.52, .08, .3), (tx, 8.25, z), fase=0)
    # Beine
    for z in (-12.7, 2.6, 12.8):
        for s in (-1, 1):
            q = lambda x, y, dz=0: (s * x, y, z + dz)
            S.traeger(b, D, q(3.5, 1.5), q(4.9, 1.0), (.9, .6), (.7, .5), quer=(0, 0, 1), fase=.07); S.traeger(b, M, q(4.85, 1.15), q(5.2, .25), (.6, .5), (.4, .34), quer=(0, 0, 1), fase=.05); b.zylinder('metall_blank', .24, .24, .8, q(4.88, 1.05), seg=14, fase=.03)
            b.kasten(D, (1.1, .2, 1.8), q(5.2, .2), fase=.07); b.kasten('gummi', (1.0, .1, 1.7), q(5.2, .05), fase=0)

    # ---------- Antriebsblock ----------
    HECK = S.Form([(-25.4, ring10(2.9, 2.2, 5.2, 7.7, 8.0, 1.7)), (-24.0, ring10(3.6, 1.7, 5.2, 8.2, 8.55, 1.9)), (-18.0, ring10(3.9, 1.5, 5.2, 8.35, 8.7, 2.0)), (-16.0, ring10(4.5, 1.6, 5.0, 7.95, 8.3, 1.9))]); S.kern(b, D, HECK, 16)
    for z0, z1, mat in [(-25.1, -23.2, M), (-23.2, -21.4, H), (-21.4, -20.8, O), (-20.8, -18.6, H), (-18.6, -16.3, H)]: beide(mat, HECK, 2.0, 3.0, z0, z1, muster=False); beide(mat, HECK, 3.0, 4.0, z0, z1, muster=False); beide(M, HECK, 0.0, 1.0, z0, z1, muster=False)
    for z0, z1 in ((-25.1, -21.0), (-21.0, -16.3)): S.platte(b, M, HECK, 9.0, 10.0, z0, z1, **gross, muster=False); beide(M, HECK, 1.0, 2.0, z0, z1, muster=False)
    b.zylinder(D, 1.5, 1.5, .5, (0, 5.0, -25.5), seg=32, fase=.05); b.ring(O, 1.36, .1, (0, 5.0, -25.76), seg=32, segr=6); b.zylinder(M, 1.05, 1.05, .56, (0, 5.0, -25.55), seg=28, fase=.04)
    for y in (2.9, 7.1): b.kasten(T, (3.0, .08, .04), (0, y, -25.42), fase=0)
    b.kasten('warn', (3.4, .3, .06), (0, 6.75, -25.42), fase=0)
    for s in (-1, 1):
        X = 5.98; kk = lambda a, c: (a, c) if s > 0 else (7 - c, 7 - a)
        for Y, dd in ((3.05, 0), (7.15, 1)):
            S.traeger(b, D, (s * 3.2, Y, -20.6), (s * 4.6, Y, -20.6), (5.2, 1.3), quer=(0, 0, 1), fase=.08); b.kasten(O, (.7, .1, 3.4), (s * 4.05, Y + .7, -20.6), fase=.02)
            G = S.Form([(-26.3, ring8(X, Y, 1.35, 1.25, .48)), (-24.9, ring8(X, Y, 1.75, 1.6, .58)), (-21.6, ring8(X, Y, 1.98, 1.82, .66)), (-18.6, ring8(X, Y, 1.92, 1.76, .64)), (-17.0, ring8(X, Y, 1.7, 1.52, .55, .2)), (-16.3, ring8(X, Y, 1.55, 1.36, .5, .4))], spiegel=s < 0)
            S.kern(b, D, G, 20, deckel=(True, False)); gp = [G.punkt(k, -16.3) for k in range(8)]; m = Vector((s * X, Y, -16.3))
            def ein(e, dz): return [m + (p - m) * e + Vector((0, 0, dz)) for p in gp]
            S.maul(b, D, [ein(1, 0), ein(1.0, .08)], [ein(.7, -1.5), ein(.84, -.05), ein(.9, .08)]); S.band(b, T, ein(.80, -.42), ein(.83, -.3)); S.band(b, 'innen', ein(.72, -1.4))
            b.zylinder('metall_blank', .46, .1, .9, (s * X, Y, -17.3), seg=16)
            for i in range(12): a = i / 12 * 2 * PI; b.kasten('metall_blank', (.8, .22, .03), (s * X + math.cos(a) * .68, Y + math.sin(a) * .62, -17.5), (.6 * math.cos(a), .6 * math.sin(a), a), fase=0)
            for z0, z1, mats in ((-26.0, -24.4, (M, M)), (-24.4, -21.7, (H, M)), (-21.7, -21.0, (O, O)), (-21.0, -18.5, (H, M)), (-18.5, -16.5, (H, H))):
                ob_ = (1.0, 2.0, 3.0) if dd else (0.0, 1.0)
                for k0 in ob_: S.platte(b, mats[0], G, *kk(k0, k0 + 1), z0, z1, **gross, muster=k0 == 1.0)
                if not dd: S.platte(b, M, G, *kk(2.0, 3.0), z0, z1, **gross, muster=False)
                else: S.platte(b, mats[1], G, *kk(0.0, 1.0), z0, z1, **gross, muster=False)
                S.platte(b, M, G, *((6.0, 7.0) if s > 0 else (0.0, 1.0)), z0, z1, **gross, muster=False); S.platte(b, M, G, *((7.0, 8.0) if s > 0 else (-1.0, 0.0)), z0, z1, **gross, muster=False)
            if dd: S.lueftung(b, G, 2.5 if s > 0 else 4.5, -23.0, 1.5, 1.7, 8, hoch=.13)
            S.schrift(b, D, str((1 if s > 0 else 2) + 2 * dd), 1.0, G, (1.5 if dd else .5) if s > 0 else (5.5 if dd else 6.5), -19.7, .1, -s); S.linie(b, T, G, .97 if s > 0 else 6.03, -20.8, -18.7, .08, .1)
            # kantige Düse mit Blättern
            dp = lambda z, a, h, c: [Vector((s * X + u, Y + v, z)) for u, v, _ in ring8(0, 0, a, h, c)]
            S.maul(b, 'metall_dunkel', [dp(-26.0, 1.25, 1.15, .45), dp(-26.6, 1.42, 1.3, .5), dp(-28.0, 1.15, 1.05, .42)], [dp(-26.5, 1.02, .92, .36), dp(-27.92, 1.06, .96, .38)])
            for i in range(8):
                p, q = dp(-26.65, 1.47, 1.35, .52), dp(-27.9, 1.2, 1.1, .44); j = (i + 1) % 8
                for t in (.2, .5, .8): b.stab(M, p[i].lerp(p[j], t), q[i].lerp(q[j], t), .07, 6)
            S.band(b, 'leucht_duese', dp(-26.6, 1.03, .93, .37), nach=(0, 0, -1)); S.band(b, 'leucht_duese', dp(-27.5, 1.04, .94, .37), dp(-27.66, 1.05, .95, .375), nach=(0, 0, -1))
        # Außenkante mit Positionslicht (+x = links in Flugrichtung = rot)
        b.kasten(D, (.12, .5, 3.4), (s * 8.05, 7.15, -22.4), fase=.03); b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.14, .16, 1.2), (s * 8.13, 7.15, -22.4), fase=0)

    # ---------- Kommandobrücke auf dem Antriebsblock ----------
    def br(w, y0, y1, dz=(0, 0, 0)):
        r = [(w * .86, y0, dz[0]), (w, y0 + .75, dz[1]), (w * .9, y1, dz[2])]; return r + [(-x, y, z) for x, y, z in reversed(r)]
    TURM = S.Form([(-24.2, br(2.2, 8.0, 9.7)), (-22.0, br(2.7, 8.2, 10.55)), (-17.8, br(3.1, 8.2, 10.7)), (-16.6, br(3.2, 8.2, 10.7, (-.5, -.1, .5)))]); S.kern(b, D, TURM, 14)
    for z0, z1, mat in ((-23.9, -22.0, M), (-22.0, -20.6, H), (-20.6, -20.2, O), (-20.2, -17.6, H)):
        for k0 in (0.0, 1.0, 2.0, 3.0, 4.0):
            if k0 in (1.0, 3.0) and z0 > -20.3: continue
            S.platte(b, M if mat == H and k0 == 2.0 else mat, TURM, k0, k0 + 1, z0, z1, **gross, muster=mat == H and k0 != 2.0)
    for k0 in (1.0, 3.0):
        for z0, z1 in ((-20.2, -18.5), (-18.5, -16.8)): S.platte(b, 'glas_kanzel', TURM, k0 + .12, k0 + .88, z0, z1, dick=.05, luft=.05, muster=False)
    tv = [TURM.punkt(k, -16.6) for k in range(6)]; vorn = (0, 0, 1)
    S.tafel(b, H, [tv[0], tv[1], tv[4], tv[5]], vorn, .08, .06); S.tafel(b, 'glas_kanzel', [tv[1], tv[2], tv[3], tv[4]], vorn, .05, .12); S.platte(b, H, TURM, 2.0, 3.0, -17.6, -16.75, **gross, muster=False)
    for a, c in ((tv[1], tv[2]), (tv[4], tv[3])): S.traeger(b, D, a, c, (.22, .22), fase=.04)
    for a, c in ((tv[1], tv[4]), (tv[2], tv[3])): S.traeger(b, D, a, c, (.18, .18), quer=(0, 0, 1), fase=.04)
    for t in (.25, .5, .75): S.traeger(b, D, tv[1].lerp(tv[4], t), tv[2].lerp(tv[3], t), (.12, .14), fase=.02)
    for k, r in ((.5, 1), (4.5, -1)): S.linie(b, T, TURM, k, -21.8, -17.8, .07, .1)
    b.kasten(M, (2.8, .16, .4), (0, 11.02, -20.4), fase=.04); b.zylinder(D, .2, .3, .4, (0, 10.8, -20.4), (-PI / 2, 0, 0), seg=16); b.kasten(T, (2.4, .04, .02), (0, 11.02, -20.19), fase=0); b.kasten('leucht_rot', (.12, .1, .12), (0, 11.15, -20.4), fase=0)
    for x in (-2.0, 2.0): b.kasten(D, (.5, .22, .34), (x, 10.86, -17.4), fase=.04); b.kasten('leucht_licht', (.38, .13, .02), (x, 10.86, -17.22), fase=0)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mf40.glb'
    proben = int(os.environ.get('AO_PROBEN', '40')); B.leeren()
    lod0, lod1, lod2 = B.stufen_bauen('MF40', einstieg.mit_ausschnitt(bauen, EINSTIEG), abstand=2.5, proben=proben)
    ob = lod0
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
    q = fensterlicht().fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=4, abstand=.1); extra = [*einstieg.objekte(bauen, EINSTIEG, proben, True), q]
    for q in extra: print(q.name, B.dreiecke(q))
    B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2, *extra], True)
    print('FERTIG', ziel)
