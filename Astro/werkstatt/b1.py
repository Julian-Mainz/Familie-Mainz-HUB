# Astro räumt auf – Bergungsschlepper B1 (Teil 6, Schritt T6-2: neuer Entwurf „Krabbe“)
# Aufruf: blender -b -P Astro/werkstatt/b1.py -- Astro/modelle/b1.glb
# Maße nach Bauplan: 28 m lang, 18,5 m breit, 7,8 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Eigener Entwurf: breiter, gedrungener Panzer, Arbeitsbrücke mit schräger Scheibe, zwei kräftige Greifarme mit Scheren und
# Magnetplatten, Doppeltriebwerke an Stummelflügeln, hinten offenes Schleppdeck mit Winde und Heckgalgen.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, innenausbau as I, b1_innen
from mathutils import Vector

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'

def ring10(w, yb, yk, ys, yt, vor=(0, 0, 0, 0, 0), h=.3):    # Punkte rechts von unten nach oben, dann gespiegelt
    r = [(.62 * w, yb, vor[0]), (w, yk - h, vor[1]), (w, yk + h, vor[2]), (.7 * w, ys, vor[3]), (.32 * w, yt, vor[4])]
    return r + [(-x, y, z) for x, y, z in reversed(r)]
def ring8(x, y, a, h, c, vor=0.0):                            # Achteck; vor = Neigung (oben weiter vorn)
    p = [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
    return [(x + u, y + v, vor * v / h) for u, v in p]

# Greifarm-Gelenke (rechts/links gespiegelt): Schulter, Ellbogen, Handgelenk
SCHULTER, ELLE, HAND = Vector((3.95, 4.0, 6.5)), Vector((4.75, 4.85, 9.9)), Vector((2.5, 4.62, 12.0))

# Bug: die zwei Greifarme (stehen auch im Cockpit vor der Scheibe, cockpit.py)
def bug(b):
    PI = math.pi
    for s in (-1, 1):
        q = lambda v: (s * v[0], v[1], v[2])
        def arm(p0, p1, g):                                     # achteckiger Arm: g = [(Anteil, halbe Breite, halbe Höhe), …]
            return S.Form([((p0.lerp(p1, t)).z, ring8(p0.lerp(p1, t).x, p0.lerp(p1, t).y, a, h, min(a, h) * .45)) for t, a, h in g], spiegel=s < 0)
        kk = lambda a, c: (a, c) if s > 0 else (7 - c, 7 - a)
        def huelle(F, felder):                                  # helle Schalen oben und außen, dunkle Fugen dazwischen
            for z0, z1, mat in felder:
                for k0 in (0.0, 1.0, 2.0, 3.0, 4.0): S.platte(b, mat if k0 < 4 else M, F, *kk(k0, k0 + 1), z0, z1, dick=.06, luft=.02, muster=k0 in (0.0, 2.0))
        # Schultergelenk: stehende Trommel mit Ring
        b.zylinder(D, 1.02, 1.02, 1.7, q(SCHULTER), (PI / 2, 0, 0), seg=32, fase=.06); b.zylinder('metall_blank', .62, .62, 1.94, q(SCHULTER), (PI / 2, 0, 0), seg=28, fase=.04)
        b.zylinder(O, .84, .84, 1.8, q(SCHULTER), (PI / 2, 0, 0), seg=28, fase=.03)
        for i in range(8): a = i / 8 * 2 * PI; b.zylinder(D, .06, .06, .06, (s * SCHULTER.x + math.cos(a) * .72, SCHULTER.y + .92, SCHULTER.z + math.sin(a) * .72), (PI / 2, 0, 0), seg=8)
        # Oberarm
        OA = arm(SCHULTER, ELLE, [(.05, .5, .62), (.24, .72, .8), (.6, .66, .7), (.86, .5, .52), (1.0, .46, .46)]); S.kern(b, D, OA, 14)
        huelle(OA, [(7.35, 8.15, H), (8.15, 8.45, O), (8.45, 9.2, H)])
        S.linie(b, T, OA, 1.0 if s > 0 else 6.0, 7.5, 9.1, .05, .075); S.schrift(b, D, 'B1', .5, OA, .5 if s > 0 else 6.5, 7.75, .066, -s)
        # Hydraulik unter dem Oberarm und zur Hand
        a0, a1 = Vector((3.75, 3.05, 6.9)), Vector((4.6, 4.28, 9.5)); b.stab(D, q(a0), q(a0.lerp(a1, .58)), .17, 14); b.stab('metall_blank', q(a0.lerp(a1, .5)), q(a1), .1, 12)
        for t in (.02, .56): b.stab(M, q(a0.lerp(a1, t)), q(a0.lerp(a1, t + .04)), .21, 14)
        # Ellbogen
        b.zylinder(D, .66, .66, 1.24, q(ELLE), (PI / 2, 0, 0), seg=26, fase=.05); b.zylinder(O, .5, .5, 1.36, q(ELLE), (PI / 2, 0, 0), seg=24, fase=.03); b.zylinder('metall_blank', .26, .26, 1.48, q(ELLE), (PI / 2, 0, 0), seg=18, fase=.03)
        b.zylinder(T, .4, .4, 1.375, q(ELLE), (PI / 2, 0, 0), seg=24)
        # Unterarm
        UA = arm(ELLE, HAND, [(.02, .5, .44), (.3, .74, .56), (.75, .6, .44), (1.0, .42, .32)]); S.kern(b, D, UA, 10)
        huelle(UA, [(10.5, 11.0, H), (11.0, 11.4, H), (11.4, 11.65, 'warn')])
        c0, c1 = Vector((5.05, 4.32, 10.1)), Vector((2.95, 4.18, 11.8)); b.stab(D, q(c0), q(c0.lerp(c1, .6)), .11, 12); b.stab('metall_blank', q(c0.lerp(c1, .5)), q(c1), .065, 10)
        # Handgelenk mit Magnetplatte
        b.zylinder(M, .46, .42, .34, q(HAND + Vector((0, 0, .1))), seg=26, fase=.04); b.zylinder(H, .5, .5, .14, q(HAND + Vector((0, 0, .32))), seg=26, fase=.03)
        b.zylinder('leucht_kern', .27, .27, .03, q(HAND + Vector((0, 0, .41))), seg=24); b.ring('metall_blank', .38, .05, q(HAND + Vector((0, 0, .4))), seg=26, segr=6)
        # Schere: zwei gebogene Backen (außen groß, innen schmal) mit Greifflächen
        for r, gr in ((1, 1.0), (-1, .82)):
            hx, hy, hz = HAND.x, HAND.y, HAND.z
            def r6(x, a, h): return [(x + a, hy - h * .5), (x + a, hy + h * .5), (x + a * .2, hy + h), (x - a, hy + h * .8), (x - a, hy - h * .8), (x + a * .2, hy - h)]
            pf = [(hz + .25, .5, .17, .3), (hz + .7, 1.0, .26, .4), (hz + 1.2, 1.08, .24, .36), (hz + 1.65, .82, .17, .25), (14.0, .42, .07, .11)]
            sp = (r * s) < 0; Z = S.Form([(z, r6(d * gr + (hx if r * s > 0 and s > 0 or r * s < 0 and s < 0 else -hx) * 1, a * gr, h * gr)) for z, d, a, h in pf], spiegel=sp)
            k2 = (lambda a, c: (a, c)) if not sp else (lambda a, c: (5 - c, 5 - a))
            S.kern(b, D, Z, 12)
            for z0, z1, mat in ((hz + .4, hz + 1.02, H), (hz + 1.02, hz + 1.5, O)):
                for k0 in (0.0, 1.0, 2.0): S.platte(b, mat, Z, *k2(k0, k0 + 1), z0, z1, dick=.04, muster=False)
            for i in range(4): zt = hz + .8 + i * .24; p = Z.punkt(k2(3.5, 3.5)[0], zt); b.kasten('metall_blank', (.06, .3 * gr, .1), tuple(p), fase=.015)
            b.zylinder('metall_blank', .15, .15, .86 * gr, (s * hx + r * .5 * gr, hy, hz + .42), (PI / 2, 0, 0), seg=16, fase=.02)
        b.kasten('leucht_licht', (.3, .1, .03), (s * HAND.x, HAND.y - .56, HAND.z + .1), fase=0); b.kasten(D, (.4, .18, .3), (s * HAND.x, HAND.y - .56, HAND.z - .07), fase=.03)

def bauen(b):
    PI = math.pi
    RUMPF = S.Form([(-6.9, ring10(3.2, 1.9, 3.3, 4.7, 5.1)), (-5.4, ring10(4.0, 1.45, 3.2, 5.2, 5.75)), (-2.0, ring10(4.55, 1.2, 3.05, 5.45, 6.15)), (1.6, ring10(4.7, 1.2, 2.95, 5.3, 6.05)),
                    (4.6, ring10(4.35, 1.35, 2.9, 4.85, 5.6)), (6.8, ring10(3.5, 1.6, 2.85, 4.2, 4.6)), (8.6, ring10(2.6, 1.85, 2.8, 3.6, 3.75))])
    S.kern(b, D, RUMPF, 30)
    def beide(mat, k0, k1, z0, z1, sv=0.0, sh=0.0, **o):
        o.setdefault('dick', .08); o.setdefault('luft', .028); o.setdefault('fase', .03)
        S.platte(b, mat, RUMPF, k0, k1, z0, z1, schraeg=(sv, sh), **o)
        S.platte(b, mat, RUMPF, 9 - k1, 9 - k0, z0 + sh, z1 + sv, schraeg=(-sv, -sh), **o)
    # ---------- Panzer: große helle Schalen mit Pfeilfugen ----------
    for z0, z1, mat in [(-6.4, -5.2, M), (-5.2, -3.3, H), (-3.3, -2.8, O), (-2.8, -.7, H), (-.7, 1.4, H), (1.4, 1.9, O), (1.9, 3.7, H)]: beide(mat, 2.05, 3.0, z0, z1, -.5, -.5, muster=mat != O and z0 != -.7)
    for z0, z1, mat in [(-6.3, -4.9, M), (-4.9, -3.0, H), (-3.0, -1.0, H), (-1.0, .9, H), (.9, 2.6, M), (2.6, 4.1, H)]: beide(mat, 3.0, 4.0, z0 - .5, z1 - .5, -.25, -.25)
    for z0, z1, mat in [(4.0, 5.6, H), (5.6, 7.0, H), (7.0, 8.3, M)]: beide(mat, 2.05, 3.0, z0, z1)
    for z0, z1, mat in [(-6.4, -4.8, M), (-4.8, -2.4, M), (1.9, 3.9, H), (3.9, 5.6, H), (5.6, 7.0, M), (7.0, 8.3, M)]: beide(mat, 0.0, .95, z0, z1, .3, .3)
    for z0, z1 in [(-6.2, -3.8), (-3.8, -1.2), (-1.2, 1.4), (1.4, 4.0), (4.0, 6.6)]: S.platte(b, M, RUMPF, 9.0, 10.0, z0, z1, dick=.06, luft=.03)
    # Laderaumtore in der Flanke mit Nummer und Warnkante
    for k, r in ((.5, 1), (8.5, -1)):
        for z0, z1 in ((-2.3, -.3), (-.3, 1.8)): S.platte(b, O, RUMPF, *((.1, .9) if r > 0 else (8.1, 8.9)), z0, z1, dick=.1, luft=.05, fase=.03)
        for z in (-1.9, 1.35): S.aufbau(b, D, RUMPF, k, z, (.8, .3, .13)); S.aufbau(b, 'leucht_bernstein', RUMPF, k, z, (.3, .08, .145))
        S.schrift(b, H, '8.000', .52, RUMPF, k, -1.15, .11, -r); S.schrift(b, H, 'BERGUNG', .36, RUMPF, k, .55, .11, -r)
    # Gürtel: Leitungsgraben mit Lichtlinie
    for k in (1.5, 7.5):
        S.linie(b, T, RUMPF, k, -5.8, 6.2, .07, .03)
        for z in (-5.2, -2.6, .2, 2.8, 5.0): S.aufbau(b, M, RUMPF, k, z, (.46, .6, .13)); S.aufbau(b, D, RUMPF, k, z, (.2, .34, .16))
        for dk in (-.32, .32):
            for z0, z1 in ((-4.8, -3.0), (-2.2, -.2), (.6, 2.4)): S.linie(b, 'metall_blank', RUMPF, k + dk, z0, z1, .05, .05)
    for r, k in ((1, 2.5), (-1, 6.5)):
        S.schrift(b, D, 'B1', 1.25, RUMPF, k, .1, .09, -r); S.schrift(b, D, 'LUXX AEROSPACE', .24, RUMPF, 2.3 if r > 0 else 6.7, -1.9, .09, -r)
        S.lueftung(b, RUMPF, k, -4.45, 1.0, 1.1, 8, hoch=.12); S.aufbau(b, M, RUMPF, k, 2.5, (.9, .7, .12)); S.aufbau(b, D, RUMPF, k, 2.5, (.12, .4, .16))
        S.lueftung(b, RUMPF, 3.5 if r > 0 else 5.5, 1.1, .9, .9, 6, hoch=.1)
        S.aufbau(b, 'leucht_bernstein', RUMPF, 2.2 if r > 0 else 6.8, 6.3, (.1, .4, .1))
        b.steuerduesen((r * 3.35, 5.0, 3.9), [(r, .3, 0), (0, 1, 0)]); b.steuerduesen((r * 3.0, 4.95, -6.3), [(r, .2, 0), (0, 1, 0)])
    # ---------- Rückgrat: Technikkiel, Sensormast, Suchscheinwerfer ----------
    def kr(w, y0, y1): return [(w, y0), (.8 * w, y1), (-.8 * w, y1), (-w, y0)]
    KIEL = S.Form([(-6.6, kr(.7, 4.9, 5.7)), (-4.8, kr(1.0, 5.4, 6.5)), (-1.0, kr(1.15, 5.9, 6.85)), (2.4, kr(1.15, 5.8, 6.75)), (4.3, kr(1.05, 5.5, 6.55))]); S.kern(b, D, KIEL, 12)
    for z0, z1, mat in ((-6.2, -4.7, M), (-4.7, -2.9, H), (-2.9, -2.4, O), (-2.4, -.6, H), (1.2, 3.2, H)): S.platte(b, mat, KIEL, .3, 2.7, z0, z1, dick=.06, luft=.03)
    S.lueftung(b, KIEL, 1.5, .3, 1.5, 1.3, 8, hoch=.08)
    for k in (.35, 2.65): S.linie(b, T, KIEL, k, -.45, 1.05, .06, .03)
    b.zylinder(M, .34, .42, .3, (0, 6.95, -1.5), (-PI / 2, 0, 0), seg=20, fase=.03); b.kasten(D, (.22, .42, .5), (0, 7.2, -1.5), fase=.04); b.kasten(M, (1.7, .26, .34), (0, 7.5, -1.5), fase=.05); b.kasten(T, (1.4, .05, .02), (0, 7.5, -1.32), fase=0)
    b.stab(D, (0, 7.6, -1.5), (0, 7.78, -1.5), .05, 8); b.kasten('leucht_rot', (.12, .06, .12), (0, 7.77, -1.5), fase=0); b.antenne((.7, 6.8, -3.9), .85); b.antenne((-.7, 6.8, -4.2), .55)
    # ---------- Brücke ----------
    def br(w, dz=(0,) * 5, a=0.0):
        r = [(.72 * w, 3.1, dz[0]), (w, 3.75, dz[1]), (w, 4.6, dz[2]), (.84 * w, 6.2 - a, dz[3]), (.62 * w, 6.6 - a, dz[4])]; return r + [(-x, y, z) for x, y, z in reversed(r)]
    VOR = (-.25, .35, .6, -.3, -.75)
    BR = S.Form([(3.9, br(2.3, a=.1)), (6.0, br(2.6)), (8.0, br(2.55)), (9.3, br(2.2, VOR))])
    S.kern(b, D, BR, 16, z1=8.0, deckel=(True, False)); vo = [BR.punkt(k, 9.3) for k in range(10)]; hi = [BR.punkt(k, 8.0) for k in range(10)]
    vorn = (0, .1, 1)
    for i in (0, 1, 8 - 1, 8, 9): S.tafel(b, D, [hi[i], hi[(i + 1) % 10], vo[(i + 1) % 10], vo[i]], (hi[i] + hi[(i + 1) % 10]) / 2 - Vector((0, 4.8, 8.0)), .03, 0)
    for i in (3, 4, 5): S.tafel(b, D, [hi[i], hi[i + 1], vo[i + 1], vo[i]], (0, 1, .1), .03, 0)
    S.tafel(b, D, [vo[0], vo[1], vo[8], vo[9]], (0, -.2, 1), .03, 0); S.tafel(b, D, [vo[1], vo[2], vo[7], vo[8]], vorn, .03, 0); S.tafel(b, D, [vo[3], vo[4], vo[5], vo[6]], vorn, .03, 0)
    S.tafel(b, H, [vo[1], vo[2], vo[7], vo[8]], vorn, .07, .06, .03); S.tafel(b, M, [vo[0], vo[1], vo[8], vo[9]], (0, -.2, 1), .06, .06, .03); S.tafel(b, O, [vo[3], vo[4], vo[5], vo[6]], vorn, .06, .05, .03)
    for i, j in ((3, 4), (5, 6), (4, 5)): S.tafel(b, H if i != 4 else M, [hi[i], hi[j], vo[j], vo[i]], (0, 1, .1), .06, .05, .03)
    for i, j, mat in ((1, 2, H), (7, 8, H), (0, 1, M), (8, 9, M)): S.tafel(b, mat, [hi[i], hi[j], vo[j], vo[i]], (hi[i].x, 0, 0), .06, .05, .03)
    # Scheiben: vorn eine große, seitlich je zwei
    S.tafel(b, 'glas_kanzel', [vo[2], vo[3], vo[6], vo[7]], vorn, .03, .1, .0)
    for i, j in ((2, 3), (6, 7)): S.tafel(b, 'glas_kanzel', [hi[i], hi[j], vo[j], vo[i]], (hi[i].x, 0, 0), .03, .1, .0)
    for a, c, r in ((vo[2], vo[3], .1), (vo[7], vo[6], .1), (hi[2], hi[3], .09), (hi[7], hi[6], .09), (vo[2], vo[7], .08), (vo[3], vo[6], .09), (vo[2], hi[2], .08), (vo[7], hi[7], .08), (vo[3], hi[3], .08), (vo[6], hi[6], .08)): S.traeger(b, D, a, c, (r * 1.7, r * 1.7), quer=(1, 0, 0) if abs((a - c).x) < 1 else (0, 0, 1), fase=.03)
    for kk in ((2.12, 2.88), (6.12, 6.88)): S.platte(b, 'glas_kanzel', BR, *kk, 6.0, 7.85, dick=.03, muster=False)
    for z0, z1, mat in ((4.1, 5.9, H), (5.9, 7.95, H)):
        for k0, mt in ((0.0, M), (1.0, mat), (3.0, mat), (5.0, mat), (7.0, mat), (8.0, M)): S.platte(b, mt, BR, k0, k0 + 1, z0, z1, dick=.06, luft=.026)
        S.platte(b, M, BR, 4.0, 5.0, z0, z1, dick=.06, luft=.026)
    for k0 in (2.0, 6.0): S.platte(b, H, BR, k0, k0 + 1, 4.1, 5.9, dick=.06, luft=.026)
    for k, r in ((1.5, 1), (7.5, -1)): S.linie(b, T, BR, k, 4.4, 7.8, .06, .07)
    # Innenraum hinter dem Glas: Wand, Boden, zwei Sitze, Pult mit Anzeigen
    b.kasten('innen', (4.0, 2.6, .06), (0, 4.9, 7.0), fase=0); b.kasten('innen', (4.2, .06, 2.4), (0, 4.0, 8.2), fase=0)
    for s in (-1, 1):
        b.kasten(D, (.62, .9, .16), (s * .85, 4.95, 7.35), (-.12, 0, 0), fase=.05); b.kasten(O, (.4, .22, .13), (s * .85, 5.5, 7.28), (-.12, 0, 0), fase=.04); b.kasten(D, (.62, .16, .6), (s * .85, 4.5, 7.7), fase=.05)
    b.kasten(M, (3.4, .3, .4), (0, 4.45, 8.85), (.5, 0, 0), fase=.05)
    for x in (-1.2, -.6, 0, .6, 1.2): b.kasten('leucht_anzeige', (.46, .22, .015), (x, 4.72, 8.72), (-.5, 0, 0), fase=0)
    # Lichtleiste über der Scheibe, Scheinwerfer am Kinn
    for x in (-1.0, -.35, .35, 1.0): b.kasten(D, (.5, .22, .3), (x, 6.72, 8.35), fase=.04); b.kasten('leucht_licht', (.38, .12, .02), (x, 6.72, 8.51), fase=0)
    # ---------- Saugmaul und Schneidlaser unter der Brücke ----------
    MAUL = S.Form([(7.6, ring10(2.2, 1.75, 2.3, 2.85, 2.98, h=.2)), (8.6, ring10(2.05, 1.6, 2.25, 2.9, 3.05, h=.2)), (9.7, ring10(2.0, 1.55, 2.2, 2.9, 3.05, (-.2, 0, .05, .3, .36), h=.2))])
    y0 = 2.26
    def innen(z, e): return [Vector((MAUL.punkt(k, 9.7).x * e, y0 + (MAUL.punkt(k, 9.7).y - y0) * e, MAUL.punkt(k, z).z)) for k in range(10)]
    S.maul(b, D, [[MAUL.punkt(k, z) for k in range(10)] for z in (7.6, 8.6, 9.7)], [innen(8.0, .5), innen(9.0, .74), innen(9.62, .86), innen(9.7, .89)])
    for k0, mat in ((2.0, H), (6.0, H), (3.0, H), (5.0, H), (4.0, O), (0.0, M), (8.0, M), (9.0, M)): S.platte(b, mat, MAUL, k0, k0 + 1, 8.15, 9.5, dick=.06, luft=.026)
    S.band(b, 'leucht_kern', innen(9.3, .8), innen(9.58, .87)); S.band(b, 'leucht_kern', innen(8.5, .6), innen(8.58, .63)); b.zylinder(D, .55, .2, .8, (0, y0, 8.45), seg=18)
    for i in range(12): a = (i + .5) / 12 * 2 * PI; b.kasten('metall_blank', (.72, .06, .2), (math.cos(a) * .95, y0 + math.sin(a) * .36, 8.75), (0, 0, math.atan2(math.sin(a) * .5, math.cos(a))), fase=.01)
    b.kasten(D, (.7, .42, 1.6), (0, 1.32, 8.5), fase=.1); b.kasten(O, (.74, .16, .5), (0, 1.36, 8.2), fase=.03); b.zylinder('metall_blank', .15, .12, .7, (0, 1.3, 9.5), seg=16, fase=.02); b.zylinder('leucht_kern', .08, .08, .02, (0, 1.3, 9.86), seg=14)
    for s in (-1, 1): b.kasten(D, (.62, .34, .36), (s * 1.15, 1.5, 9.05), fase=.05); b.kasten('leucht_licht', (.48, .2, .02), (s * 1.15, 1.5, 9.24), fase=0)

    bug(b)
    for s in (-1, 1):
        X = 6.65; kk = lambda a, c: (a, c) if s > 0 else (7 - c, 7 - a)
        # ---------- Schulterpanzer: trägt den Greifarm ----------
        SP = S.Form([(3.4, ring8(3.75, 3.9, .7, .7, .3)), (4.2, ring8(3.95, 3.95, 1.0, 1.0, .42)), (5.4, ring8(4.0, 4.0, 1.05, 1.02, .42)), (6.1, ring8(3.98, 4.0, .92, .72, .34))], spiegel=s < 0); S.kern(b, D, SP, 10)
        for z0, z1, mat in ((3.65, 4.35, M), (4.35, 5.55, H), (5.55, 5.9, O)):
            for k0 in (0.0, 1.0, 2.0, 7.0): S.platte(b, mat if k0 < 7 else M, SP, *(kk(k0, k0 + 1) if k0 < 7 else (kk(6, 7) if s > 0 else (-1.0, 0.0))), z0, z1, dick=.07, luft=.024)
        S.linie(b, T, SP, .5 if s > 0 else 6.5, 3.75, 4.3, .08, .08)
        for y, d in ((4.92, .16), (3.08, -.16)): S.traeger(b, M, (s * 3.95, y, 5.3), (s * 3.95, y + d * .2, 6.9), (1.3, .2), (.9, .16), fase=.05)      # Gabel um die Schultertrommel
        b.kasten(D, (.5, .3, .4), (s * 4.35, 5.2, 5.1), fase=.05); b.kasten('leucht_licht', (.38, .18, .02), (s * 4.35, 5.2, 5.31), fase=0)
        # ---------- Stummelflügel ----------
        fl = (((s * 3.7, 3.3, .2), (s * 3.3, 3.3, -6.2)), ((s * 5.4, 3.55, -2.9), (s * 5.4, 3.55, -8.6)), 1.15, .95, (0, 1, 0)); S.fluegel(b, D, *fl)
        for ti, mat in (((.18, .42), H), ((.43, .5), O), ((.51, .74), H), ((.76, .92), M)): S.fluegel(b, mat, *fl, spanne=(.3, .97), tiefe=ti, auf=.05)
        # ---------- Doppeltriebwerk ----------
        G = S.Form([(-12.3, ring8(X, 3.6, 1.2, 1.65, .5)), (-10.8, ring8(X, 3.6, 1.55, 1.92, .6)), (-8.0, ring8(X, 3.65, 1.72, 2.05, .64)), (-4.8, ring8(X, 3.65, 1.66, 1.95, .6)), (-3.0, ring8(X, 3.6, 1.42, 1.6, .5, .3)), (-1.9, ring8(X, 3.6, 1.25, 1.35, .45, .6))], spiegel=s < 0)
        S.kern(b, D, G, 24, deckel=(True, False)); gp = [G.punkt(k, -1.9) for k in range(8)]; m = Vector((s * X, 3.6, -1.9))
        def ein(e, dz): return [m + (p - m) * e + Vector((0, 0, dz)) for p in gp]
        S.maul(b, D, [ein(1, 0), ein(1.0, .08)], [ein(.7, -1.7), ein(.84, -.05), ein(.9, .08)]); S.band(b, T, ein(.80, -.42), ein(.83, -.3)); S.band(b, 'innen', ein(.72, -1.6))
        b.zylinder('metall_blank', .42, .08, .9, (s * X, 3.6, -3.0), seg=18)
        for i in range(14): a = i / 14 * 2 * PI; b.kasten('metall_blank', (.78, .2, .03), (s * X + math.cos(a) * .6, 3.6 + math.sin(a) * .64, -3.25), (.6 * math.cos(a), .6 * math.sin(a), a), fase=0)
        for z0, z1, mats in ((-11.9, -10.2, (M, M)), (-10.2, -7.5, (H, M)), (-7.5, -6.8, (O, O)), (-6.8, -4.3, (H, M)), (-4.3, -2.1, (H, H))):
            for k0 in (1.0, 2.0, 3.0): S.platte(b, mats[0], G, *kk(k0, k0 + 1), z0, z1, dick=.08, luft=.028, fase=.03)
            S.platte(b, mats[1], G, *kk(0.0, 1.0), z0, z1, dick=.08, luft=.028, fase=.03); S.platte(b, M, G, *((7.0, 8.0) if s > 0 else (-1.0, 0.0)), z0, z1, dick=.08, luft=.028)
            S.platte(b, M, G, *((6.0, 7.0) if s > 0 else (0.0, 1.0)), z0, z1, dick=.08, luft=.028)
            if z1 < -7 or z0 > -4.5: S.platte(b, M, G, *kk(4.0, 5.0), z0, z1, dick=.08, luft=.028)
        S.lueftung(b, G, 2.5 if s > 0 else 4.5, -8.9, 1.3, 1.8, 9, hoch=.12); S.lueftung(b, G, 2.5 if s > 0 else 4.5, -5.6, 1.1, 1.0, 6, hoch=.12)
        S.schrift(b, D, '1' if s > 0 else '2', .95, G, 1.5 if s > 0 else 5.5, -5.0, .09, -s); S.linie(b, T, G, .5 if s > 0 else 6.5, -6.6, -4.6, .08, .09); S.aufbau(b, 'warn', G, .5 if s > 0 else 6.5, -9.6, (.3, .9, .1))
        # zwei kantige Düsen übereinander
        for y in (2.72, 4.48):
            dp = lambda z, a, h, c: [Vector((s * X + u, y + v, z)) for u, v, _ in ring8(0, 0, a, h, c)]
            S.maul(b, 'metall_dunkel', [dp(-12.0, 1.0, .74, .3), dp(-12.55, 1.08, .8, .32), dp(-13.6, .9, .64, .27)], [dp(-12.4, .76, .52, .22), dp(-13.54, .83, .58, .24)])
            for i in range(8):
                p, q = dp(-12.6, 1.12, .84, .34), dp(-13.5, .94, .68, .29); j = (i + 1) % 8
                for t in (.25, .75): b.stab(M, p[i].lerp(p[j], t), q[i].lerp(q[j], t), .055, 6)
            S.band(b, 'leucht_duese', dp(-12.5, .77, .53, .22), nach=(0, 0, -1)); S.band(b, 'leucht_duese', dp(-13.25, .8, .555, .23), dp(-13.37, .815, .57, .235), nach=(0, 0, -1))
        # Seitenflosse außen, oben Kante mit Positionslicht (+x = links in Flugrichtung = rot)
        wl = (((s * 8.3, 3.7, -5.2), (s * 8.3, 3.7, -10.8)), ((s * 9.16, 5.9, -9.2), (s * 9.16, 5.9, -11.8)), .4, .16, (1, -.35 * s, 0)); S.fluegel(b, D, *wl)
        S.fluegel(b, H, *wl, spanne=(.14, .7), tiefe=(.14, .76), auf=.03); S.fluegel(b, O, *wl, spanne=(.74, .98), tiefe=(.05, .94), auf=.03); S.fluegel(b, M, *wl, spanne=(.14, .7), tiefe=(.8, .94), auf=.025)
        b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.14, .12, .8), (s * 9.18, 5.9, -10.3), fase=0)
        # ---------- Beine: vorn abgewinkelt wie bei einer Krabbe ----------
        for hue, knie, fuss in (((3.4, 1.75, 2.6), (5.15, 1.95, 3.0), (5.75, .3, 3.2)), ((2.3, 2.1, -10.4), (3.5, 2.0, -10.6), (4.0, .3, -10.7))):
            q = lambda v: (s * v[0], v[1], v[2]); S.traeger(b, D, q(hue), q(knie), (.7, .6), (.5, .46), quer=(0, 0, 1), fase=.07); S.traeger(b, M, q(knie), q(fuss), (.46, .42), (.26, .24), quer=(0, 0, 1), fase=.05)
            S.traeger(b, O, q(Vector(hue).lerp(Vector(knie), .45) + Vector((0, .3, 0))), q(Vector(hue).lerp(Vector(knie), .85) + Vector((0, .27, 0))), (.4, .08), quer=(0, 0, 1), fase=.02)
            b.zylinder('metall_blank', .24, .24, .62, q(knie), seg=16, fase=.03); b.stab('metall_blank', q(Vector(hue) + Vector((.3, -.3, 0))), q(Vector(knie).lerp(Vector(fuss), .5)), .06, 10)
            b.kasten(D, (.9, .2, 1.5), q((fuss[0], .2, fuss[2])), fase=.07); b.kasten('gummi', (.8, .1, 1.4), q((fuss[0], .05, fuss[2])), fase=0)

    # ---------- Schleppdeck: Wanne, Winde, Heckgalgen ----------
    DECK = S.Form([(-12.9, [(2.2, 2.05), (2.5, 2.75), (-2.5, 2.75), (-2.2, 2.05)]), (-6.4, [(2.6, 1.75), (3.0, 2.85), (-3.0, 2.85), (-2.6, 1.75)])]); S.kern(b, D, DECK, 6)
    for z0, z1 in ((-12.7, -10.8), (-10.8, -8.9), (-8.9, -7.0)):
        for k0 in (0.0, 2.0): S.platte(b, O if z0 == -10.8 else H, DECK, k0 + .05, k0 + .95, z0, z1, dick=.06, luft=.03)
        S.platte(b, M, DECK, 1.0, 2.0, z0, z1, dick=.05, luft=.04); S.platte(b, M, DECK, 3.0, 4.0, z0, z1, dick=.05, luft=.04, muster=False)
    for s in (-1, 1): b.kasten('warn', (.3, .03, 5.4), (s * 2.55, 2.88, -9.9), fase=0); S.linie(b, T, DECK, .97 if s > 0 else 2.03, -12.6, -7.1, .06, .05)
    b.zylinder(D, .72, .72, 2.7, (0, 4.05, -8.5), (0, PI / 2, 0), seg=30)
    for i in range(12 if b.stufe == 0 else 5): b.ring('metall_blank', .8, .1, (-1.21 + i * (.22 if b.stufe == 0 else .6), 4.05, -8.5), (0, PI / 2, 0), seg=20, segr=5)
    for x in (-1.45, 1.45): b.zylinder(O, 1.12, 1.12, .14, (x, 4.05, -8.5), (0, PI / 2, 0), seg=32, fase=.03); b.zylinder(D, .5, .5, .3, (x, 4.05, -8.5), (0, PI / 2, 0), seg=20, fase=.03)
    for s in (-1, 1):
        S.traeger(b, M, (s * 1.85, 2.8, -8.5), (s * 1.85, 4.7, -8.5), (.4, 1.7), (.4, .8), fase=.08); b.kasten(H, (.12, .9, .7), (s * 2.09, 3.7, -8.5), fase=.04)
        # Heckgalgen: zwei schräge Stützen, Streben, Querträger mit Rolle
        S.traeger(b, D, (s * 2.35, 2.8, -10.2), (s * 1.6, 6.9, -12.9), (.42, .7), (.34, .46), fase=.06); S.traeger(b, H, (s * 2.36, 3.7, -10.98), (s * 1.93, 5.6, -12.2), (.5, .52), (.46, .44), fase=.05); S.traeger(b, 'warn', (s * 1.9, 5.7, -12.24), (s * 1.75, 6.25, -12.6), (.44, .46), (.42, .44), fase=.03)
        b.stab(D, (s * 2.3, 2.9, -8.9 - .9), (s * 1.75, 5.9, -12.1), .11, 12); b.stab('metall_blank', (s * 2.25, 3.0, -12.5), (s * 1.8, 5.8, -12.3), .08, 10)
        b.kasten(D, (.3, .24, .24), (s * 1.6, 7.2, -12.75), fase=.04); b.kasten('leucht_licht', (.22, .15, .02), (s * 1.6, 7.2, -12.88), fase=0)
    S.traeger(b, O, (-1.75, 6.95, -12.95), (1.75, 6.95, -12.95), (.5, .42), quer=(0, 1, 0), fase=.07); b.zylinder('metall_blank', .34, .34, .16, (0, 6.5, -13.4), (0, PI / 2, 0), seg=22, fase=.03); b.kasten(D, (.34, .8, .5), (0, 6.75, -13.2), fase=.06)
    b.stab('gummi', (0, 4.75, -8.8), (0, 6.82, -13.3), .05, 8); b.stab('gummi', (0, 6.5, -13.74), (0, 4.75, -13.74), .05, 8)
    b.kasten(O, (.3, .46, .3), (0, 4.6, -13.74), fase=.06); b.ring('metall_blank', .2, .06, (0, 4.2, -13.74), (0, PI / 2, 0), seg=18, segr=6)
    # Rückwand des Panzers: Tor zum Schleppdeck
    b.kasten(M, (3.4, 1.7, .14), (0, 3.75, -6.95), fase=.05); b.kasten(D, (.1, 1.6, .2), (0, 3.75, -6.98), fase=.02)
    for s in (-1, 1): b.kasten('warn', (.18, 1.7, .18), (s * 1.62, 3.75, -6.97), fase=.02); b.kasten('leucht_bernstein', (.3, .1, .06), (s * 1.0, 4.75, -6.98), fase=0)

# ---------- Einstieg (T6-5): Luke, Kammer und Rampe sind eigene Objekte, js/bord.js bewegt sie ----------
LUKE = b1_innen.LUKE                                             # Ausschnitt in der rechten Flanke (zeigt am Pad zum Steg)
LINIE = [(-3.42, 1.62), (-4.72, 2.62), (-4.74, 3.27), (-3.95, 4.36)]   # Außenkante der Flanke an der Luke
def leiste(b, mat, z, breit, hoch, auf):                          # Leiste entlang der Flanke
    for (x0, y0), (x1, y1) in zip(LINIE, LINIE[1:]):
        w = math.atan2(y1 - y0, x1 - x0); n = (math.sin(w), -math.cos(w)); n = n if n[0] < 0 else (-n[0], -n[1])
        b.kasten(mat, (math.hypot(x1 - x0, y1 - y0) + .03, hoch, breit), ((x0 + x1) / 2 + n[0] * auf, (y0 + y1) / 2 + n[1] * auf, z), (0, 0, w), fase=.015)
def aussen(b):
    b.loch = LUKE; bauen(b); b.loch = None
    if b.stufe < 2:
        for z, s in ((LUKE[4], -1), (LUKE[5], 1)): leiste(b, O, z + s * .07, .1, .1, .1); leiste(b, T, z + s * .15, .025, .05, .12)
        b.kasten(O, (.16, .1, 1.86), (-3.98, 4.36, 1.25), (0, 0, .8), fase=.02); b.kasten('leucht_licht', (.05, .05, 1.2), (-4.07, 4.42, 1.25), (0, 0, .8), fase=0)
def luke():
    b = B.Bau('LUKE'); b.nur = LUKE; bauen(b); b.nur = None; zm, zw = (LUKE[4] + LUKE[5]) / 2, LUKE[5] - LUKE[4]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(LINIE, LINIE[1:])):   # Innenverkleidung
        w = math.atan2(y1 - y0, x1 - x0); b.kasten((M, H, M)[i], (math.hypot(x1 - x0, y1 - y0) - .2, .05, zw - .08), ((x0 + x1) / 2 + .32, (y0 + y1) / 2, zm), (0, 0, w), fase=.012)
    b.kasten(O, (.05, .1, zw - .3), (-4.33, 2.95, zm), fase=.012); b.kasten(T, (.012, .02, zw - .3), (-4.3, 3.08, zm), fase=0)
    for z in (LUKE[4] + .14, LUKE[5] - .14): b.stab('metall_blank', (-4.3, 2.75, z), (-3.9, 4.0, z), .035, 10)
    return b
def rampe():
    b = B.Bau('RAMPE'); x1, x0, y = -3.93, -8.08, 1.94; m = (x0 + x1) / 2; L = x1 - x0; zm = 1.25
    b.kasten(D, (L, .09, 1.5), (m, y - .055, zm), fase=.02)
    for s in (-1, 1): b.kasten(O, (L, .13, .07), (m, y - .045, zm + s * .74), fase=.02); b.kasten(T, (L - .3, .014, .02), (m, y + .024, zm + s * .74), fase=0)
    n = 6
    for i in range(n): b.kasten(M, (L / n - .03, .02, 1.36), (x0 + (i + .5) * L / n, y - .008, zm), fase=.005)
    for i in range(24): b.kasten('gummi', (.05, .012, 1.2), (x0 + .2 + i * (L - .3) / 24, y + .006, zm), fase=0)
    b.kasten('warn', (.16, .012, 1.36), (x0 + .1, y + .008, zm), fase=0); b.zylinder('metall_blank', .05, .05, 1.5, (x1, y - .05, zm), seg=14)
    return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'b1.glb'
    proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren()
    lod0, lod1, lod2 = B.stufen_bauen('B1', aussen, abstand=2.0, proben=proben)
    ob = lod0
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
    extra = []
    for t in (luke(), rampe()): q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=1.0); extra.append(q)
    k = I.Innen('KAMMER'); b1_innen.kammer(k, True); q = k.fertig(); B.uv_wie_spiel(q, 1.0); I.licht_backen(q, k.lampen, proben=proben // 2); extra.append(q)
    for q in extra: print(q.name, B.dreiecke(q))
    B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2, *extra])
    print('FERTIG', ziel)
