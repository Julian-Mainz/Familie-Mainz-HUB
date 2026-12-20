# Astro räumt auf – Bergungsschlepper B1 (Teil 4, Schritt T4-2)
# Aufruf: blender -b -P Astro/werkstatt/b1.py -- Astro/modelle/b1.glb
# Maße nach Bauplan (konzept/17): 28 m lang, 18,5 m breit, 7,8 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Aufbau: Panzerbrücke mit Suchscheinwerfern vorn, darunter zwei Schwerlast-Greifarme mit Magnetklauen, kantiger Mittelblock
# mit Seitentür, hinten ein Gitterrahmen mit Schleppwinde, Teleskop-Ausleger und zwei Schwerlast-Triebwerken an Auslegern.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from mathutils import Vector

ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'b1.glb'
B.leeren()
def bauen(b):
    PI = math.pi

    def profil(w, oben, unten, c):
        return [(w, unten + c), (w, oben - c), (w - c, oben), (-(w - c), oben), (-w, oben - c), (-w, unten + c), (-(w - c), unten), (w - c, unten)]

    # Balken zwischen zwei Punkten in der y-z-Ebene (Querschnitt breite × hoehe)
    def balken(mat, a, c, breite, hoehe, fase=0.05):
        a, c = Vector(a), Vector(c); d = c - a; L = d.length
        b.kasten(mat, (breite, hoehe, L), tuple((a + c) / 2), (-math.asin(d.y / L), math.atan2(d.x, d.z) if abs(d.x) > 1e-6 else 0, 0), fase=fase)

    # ---------- Mittelblock ----------
    YM = 4.2
    MS = [(-4.6, 3.1, 2.0, 2.0, .7), (-3.9, 3.6, 2.35, 2.2, .85), (-1.5, 3.65, 2.4, 2.2, .85), (1.5, 3.65, 2.4, 2.2, .85), (4.0, 3.6, 2.35, 2.2, .85), (5.0, 3.4, 2.2, 2.1, .8)]
    def block_farbe(m, n):
        if n.y < -0.5 or (abs(n.x) > 0.6 and m.y < YM - 0.9): return 'rumpf_grau'
        if abs(n.x) > 0.3 and n.y > 0.3 and (-3.9 < m.z < -2.4 or 2.6 < m.z < 4.0): return 'lack_gelb'
        return None
    b.rumpf('rumpf_weiss', [(z, [(x, y + YM) for x, y in profil(w, ht, -hb, c)]) for z, w, ht, hb, c in MS], fuge=0.035, tiefe=0.02, fase=0.04, farbe=block_farbe)
    b.kasten('metall_dunkel', (5.2, 0.9, 9.6), (0, 1.75, 0.2), fase=0.15)                     # Kiel
    for z in (-3.0, 0.0, 3.0): b.kasten('rumpf_grau', (5.6, 0.25, 0.3), (0, 1.35, z), fase=0.05)
    # Panzerplatten und Streifen an den Flanken, Seitentür mit Rahmen und Leiter
    for s in (-1, 1):
        X = s * 3.66
        for z0, z1 in ((-3.6, -1.6), (3.0, 4.6)):
            b.kasten('rumpf_grau', (0.14, 2.4, z1 - z0), (X + s * 0.04, YM - 0.1, (z0 + z1) / 2), fase=0.04)
        b.kasten('metall_dunkel', (0.06, 2.7, 2.6), (X, YM - 0.15, 0.9), fase=0.02)                # Tür-Nische
        b.kasten('rumpf_grau', (0.12, 2.4, 2.3), (X + s * 0.02, YM - 0.15, 0.9), fase=0.04)       # Tür
        b.kasten('lack_gelb', (0.1, 2.9, 0.12), (X + s * 0.05, YM - 0.15, -0.45), fase=0.02)
        b.kasten('lack_gelb', (0.1, 2.9, 0.12), (X + s * 0.05, YM - 0.15, 2.25), fase=0.02)
        b.kasten('warn', (0.1, 0.18, 2.8), (X + s * 0.05, YM + 1.32, 0.9), fase=0)
        b.kasten('leucht_bernstein', (0.06, 0.12, 0.3), (X + s * 0.1, YM + 1.1, 0.9), fase=0)
        for y in (1.9, 2.3, 2.7): b.stab('lack_gelb', (X + s * 0.25, y, 0.4), (X + s * 0.25, y, 1.4), 0.03, 6)
        b.stab('lack_gelb', (X + s * 0.25, 1.9, 0.4), (X + s * 0.25, 2.8, 0.4), 0.035, 6); b.stab('lack_gelb', (X + s * 0.25, 1.9, 1.4), (X + s * 0.25, 2.8, 1.4), 0.035, 6)
        b.gitter((X + s * 0.02, YM + 0.6, -2.6), 1.2, 0.6, (s, 0, 0), 6)
        b.schrift('metall_dunkel', 'LUXX', 0.5, (X + s * 0.03, YM + 0.75, 3.7), (s, 0, 0), (0, 0, -s))
        b.schrift('rumpf_weiss', 'BERGUNG', 0.32, (X + s * 0.11, YM - 0.95, 3.8), (s, 0, 0), (0, 0, -s))
        # Wartungsgang oben an der Kante mit Geländer
        for z in (-3.4, -1.4, 0.6, 2.6, 4.2):
            b.stab('lack_gelb', (s * 2.9, YM + 2.4, z), (s * 2.9, YM + 3.0, z), 0.03, 6)
        b.stab('lack_gelb', (s * 2.9, YM + 3.0, -3.4), (s * 2.9, YM + 3.0, 4.2), 0.035, 6)
        b.stab('lack_gelb', (s * 2.9, YM + 2.7, -3.4), (s * 2.9, YM + 2.7, 4.2), 0.025, 6)
    # Oberseite: Luke mit Ring, Kuppel, Lüftung, Steuerdüsen, Antennen
    b.ring('metall_dunkel', 1.0, 0.12, (0, YM + 2.42, 0.4), (PI / 2, 0, 0), seg=40, segr=8)
    b.zylinder('rumpf_grau', 0.95, 0.95, 0.12, (0, YM + 2.45, 0.4), (PI / 2, 0, 0), seg=40)
    b.kugel('metall_dunkel', 0.55, (0, YM + 2.5, 0.4), halb=True, seg=20)
    b.zylinder('metall_dunkel', 0.07, 0.07, 1.3, (0.25, YM + 2.9, 0.75), (0.2, 0, 0), seg=10)
    b.gitter((-1.6, YM + 2.42, -2.8), 1.4, 0.9, (0, 1, 0), 7)
    b.gitter((1.6, YM + 2.42, -2.8), 1.4, 0.9, (0, 1, 0), 7)
    for s in (-1, 1):
        b.steuerduesen((s * 3.3, YM + 2.0, 4.6), [(s, 0, 0), (0, 1, 0)])
        b.steuerduesen((s * 3.3, YM - 1.9, 4.6), [(s, 0, 0), (0, -1, 0)])
        b.steuerduesen((s * 3.0, YM + 1.9, -4.5), [(s, 0, 0), (0, 0, -1)])
        b.steuerduesen((s * 3.0, YM - 1.8, -4.5), [(s, 0, 0), (0, -1, 0)])
    b.antenne((1.8, YM + 2.4, 2.0), 1.1)
    b.antenne((-2.1, YM + 2.4, -1.2), 0.6)
    # Landebeine
    for s in (-1, 1):
        for z in (-3.0, 3.6):
            b.kasten('metall_dunkel', (0.5, 0.5, 0.7), (s * 2.6, 1.55, z), fase=0.08)
            b.stab('metall_blank', (s * 2.6, 1.4, z), (s * 2.9, 0.25, z), 0.12, 10)
            b.kasten('gummi', (1.0, 0.18, 1.3), (s * 2.95, 0.09, z), fase=0.05)

    # ---------- Panzerbrücke ----------
    BS = [(4.6, 2.85, 6.45, 2.4, .55), (7.0, 2.85, 6.45, 2.4, .55), (8.2, 2.65, 5.85, 2.45, .5), (9.3, 2.25, 4.3, 2.65, .42)]
    def bruecke_farbe(m, n):
        if n.y < -0.5: return 'rumpf_grau'
        if abs(n.x) > 0.6 and m.y < 3.4: return 'rumpf_grau'
        return None
    b.rumpf('rumpf_weiss', [(z, profil(w, o, u, c)) for z, w, o, u, c in BS], fuge=0.03, tiefe=0.018, fase=0.04, farbe=bruecke_farbe)
    # Scheiben: dunkle Innenplatte, Glas, Rahmen (untere Frontschräge und obere Dachschräge)
    def scheiben(yc, zc, winkel, breiten, hoehe, abst):
        for x, w in breiten:
            b.platte('innen', [(-w / 2, -hoehe / 2), (w / 2, -hoehe / 2), (w / 2, hoehe / 2), (-w / 2, hoehe / 2)], 0.04, (x, yc, zc), (winkel, 0, 0), fase=0)
            nv = Vector((0, -math.sin(winkel), math.cos(winkel)))
            p = Vector((x, yc, zc)) + nv * 0.06
            b.platte('glas_kanzel', [(-w / 2, -hoehe / 2), (w / 2, -hoehe / 2), (w / 2, hoehe / 2), (-w / 2, hoehe / 2)], 0.03, tuple(p), (winkel, 0, 0), fase=0)
            for dx in (-w / 2 - 0.06, w / 2 + 0.06):
                q = Vector((x + dx, yc, zc)) + nv * 0.08
                b.platte('metall_dunkel', [(-0.07, -hoehe / 2 - 0.08), (0.07, -hoehe / 2 - 0.08), (0.07, hoehe / 2 + 0.08), (-0.07, hoehe / 2 + 0.08)], 0.1, tuple(q), (winkel, 0, 0), fase=0.02)
    scheiben(5.05, 8.78, -math.asin(1.1 / math.hypot(1.1, 1.55)), [(-1.4, 1.2), (0, 1.3), (1.4, 1.2)], 1.05, 0.06)
    scheiben(6.18, 7.62, -math.asin(1.2 / math.hypot(1.2, 0.6)), [(-1.2, 1.1), (0, 1.2), (1.2, 1.1)], 0.7, 0.06)
    for s in (-1, 1):
        for z in (5.4, 6.6):
            b.kasten('innen', (0.04, 0.75, 1.0), (s * 2.86, 5.35, z), fase=0)
            b.kasten('glas_kanzel', (0.03, 0.75, 1.0), (s * 2.9, 5.35, z), fase=0)
        b.kasten('metall_dunkel', (0.1, 0.12, 2.5), (s * 2.9, 5.78, 6.0), fase=0.02)
        b.kasten('metall_dunkel', (0.1, 0.12, 2.5), (s * 2.9, 4.92, 6.0), fase=0.02)
        b.schrift('lack_orange', 'B1', 0.6, (s * 2.86, 3.7, 6.2), (s, 0, 0), (0, 0, -s))
        b.kasten('warn', (0.08, 0.3, 2.4), (s * 2.86, 2.9, 6.0), fase=0)
    # Anzeigen in der Brücke (durch das Glas sichtbar)
    for x in (-1.2, 0, 1.2):
        b.kasten('leucht_anzeige', (0.7, 0.4, 0.02), (x, 4.7, 8.65), (-0.6, 0, 0), fase=0)
    # Suchscheinwerfer: zwei an der Brückenfront unten, zwei auf dem Block
    for s in (-1, 1):
        b.kasten('metall_dunkel', (0.6, 0.5, 0.5), (s * 1.6, 2.95, 9.35), fase=0.08)
        b.zylinder('leucht_licht', 0.18, 0.18, 0.02, (s * 1.6, 2.95, 9.61), seg=18)
        b.ring('metall_dunkel', 0.2, 0.04, (s * 1.6, 2.95, 9.6), seg=20, segr=6)
        b.kasten('metall_dunkel', (0.3, 0.6, 0.3), (s * 3.1, YM + 2.6, 4.3), fase=0.05)
        b.zylinder('rumpf_grau', 0.3, 0.32, 0.6, (s * 3.1, YM + 3.05, 4.4), seg=18)
        b.zylinder('leucht_licht', 0.26, 0.26, 0.02, (s * 3.1, YM + 3.05, 4.71), seg=18)
    b.kugel('metall_dunkel', 0.32, (0, 6.45, 6.2), halb=True, seg=16)
    b.antenne((0.9, 6.45, 5.2), 0.9)
    b.antenne((-0.9, 6.45, 5.4), 0.5)

    # ---------- Greifarme mit Magnetklauen ----------
    for s in (-1, 1):
        x = s * 2.55
        b.kasten('rumpf_grau', (1.2, 1.3, 1.8), (x, 2.55, 7.4), fase=0.12)                    # Schultergehäuse
        b.zylinder('metall_dunkel', 0.55, 0.55, 1.4, (x, 2.4, 8.2), (0, PI / 2, 0), seg=20)
        sch, ell, han = Vector((x, 2.4, 8.2)), Vector((x, 1.25, 11.3)), Vector((x, 1.85, 13.0))
        balken('lack_gelb', sch, ell, 0.75, 0.8, 0.1)
        b.kasten('warn', (0.77, 0.2, 1.4), tuple(sch.lerp(ell, 0.45) + Vector((0, 0.35, 0))), (-math.asin((ell - sch).normalized().y), 0, 0), fase=0)
        b.zylinder('metall_dunkel', 0.45, 0.45, 1.1, tuple(ell), (0, PI / 2, 0), seg=18)
        balken('lack_gelb', ell, han, 0.62, 0.66, 0.08)
        # Hydraulik
        for dx in (-0.25, 0.25):
            a1, a2 = sch + Vector((dx, 0.55, 0.3)), ell + Vector((dx, 0.55, -0.6))
            b.stab('metall_dunkel', tuple(a1), tuple(a1.lerp(a2, 0.55)), 0.09, 10); b.stab('metall_blank', tuple(a1.lerp(a2, 0.5)), tuple(a2), 0.055, 10)
        b.stab('metall_dunkel', tuple(ell + Vector((0, -0.5, 0.2))), tuple(ell.lerp(han, 0.5) + Vector((0, -0.45, 0))), 0.07, 8)
        # Klaue: Nabe, Magnetplatte, drei Finger
        b.zylinder('metall_dunkel', 0.5, 0.55, 0.6, tuple(han + Vector((0, 0, 0.3))), seg=20)
        b.zylinder('leucht_kern', 0.32, 0.32, 0.02, tuple(han + Vector((0, 0, 0.61))), seg=20)
        for f in range(3):
            a = f / 3 * 2 * PI + PI / 2; r = Vector((math.cos(a), math.sin(a), 0))
            p0 = han + Vector((0, 0, 0.5)) + r * 0.42; p1 = p0 + r * 0.35 + Vector((0, 0, 0.6)); p2 = p1 - r * 0.25 + Vector((0, 0, 0.45))
            b.stab('metall_dunkel', tuple(p0), tuple(p1), 0.1, 8); b.stab('metall_dunkel', tuple(p1), tuple(p2), 0.08, 8)
            b.kugel('lack_gelb', 0.12, tuple(p1), seg=10)
            b.kasten('lack_gelb', (0.22, 0.22, 0.12), tuple(p2), fase=0.03)

    # ---------- Gitterrahmen hinten mit Schleppwinde und Teleskop-Ausleger ----------
    Z0, Z1 = -4.4, -11.2
    ecken = [(s * 2.6, y) for s in (-1, 1) for y in (2.4, 6.3)]
    for x, y in ecken: b.kasten('metall_dunkel', (0.36, 0.36, Z0 - Z1), (x, y, (Z0 + Z1) / 2), fase=0.04)
    for z in (Z0, -6.7, -9.0, Z1):
        for y in (2.4, 6.3): b.kasten('metall_dunkel', (5.2, 0.3, 0.3), (0, y, z), fase=0.04)
        for s in (-1, 1): b.kasten('metall_dunkel', (0.3, 3.9, 0.3), (s * 2.6, 4.35, z), fase=0.04)
    for (za, zb) in ((Z0, -6.7), (-6.7, -9.0), (-9.0, Z1)):
        for s in (-1, 1):
            b.stab('metall_blank', (s * 2.6, 2.4, za), (s * 2.6, 6.3, zb), 0.07, 6)
            b.stab('metall_blank', (s * 2.6, 6.3, za), (0, 6.3, zb), 0.06, 6)
    # Schleppwinde: gelbe Trommel quer, Flansche, Seilwicklung, Motor
    b.zylinder('lack_gelb', 1.05, 1.05, 3.4, (0, 4.3, -7.8), (0, PI / 2, 0), seg=32)
    for x in (-1.75, 1.75): b.zylinder('metall_dunkel', 1.4, 1.4, 0.18, (x, 4.3, -7.8), (0, PI / 2, 0), seg=32)
    for i in range(11): b.ring('metall_blank', 1.08, 0.075, (-1.5 + i * 0.3, 4.3, -7.8), (0, PI / 2, 0), seg=28, segr=6)
    b.kasten('rumpf_grau', (1.0, 1.2, 1.4), (2.1, 4.3, -7.8), fase=0.1)
    b.kasten('warn', (1.02, 0.25, 1.42), (2.1, 4.8, -7.8), fase=0)
    # Teleskop-Ausleger oben längs
    for i, (w, z0, z1) in enumerate(((0.75, -3.6, -8.0), (0.58, -7.6, -11.0), (0.44, -10.6, -12.6))):
        b.kasten('lack_gelb' if i < 2 else 'metall_blank', (w, w, z0 - z1), (0, 7.0, (z0 + z1) / 2), fase=0.05)
    b.kasten('metall_dunkel', (0.9, 0.9, 0.5), (0, 7.0, -3.5), fase=0.08)
    b.stab('metall_dunkel', (0, 7.0, -12.6), (0, 6.2, -12.9), 0.06, 6)
    b.ring('metall_dunkel', 0.3, 0.07, (0, 5.95, -12.95), (0, PI / 2, 0), seg=18, segr=6)
    b.stab('metall_blank', (0, 4.3 + 1.1, -7.8), (0, 6.8, -11.6), 0.035, 6)                    # Seil zur Spitze

    # ---------- Schwerlast-Triebwerke an Auslegern ----------
    for s in (-1, 1):
        X, YG, ZG, F = s * 7.15, 4.3, -8.6, 1.9
        prof = [(0.72, -2.1), (0.8, -1.85), (0.88, -1.4), (0.9, -0.6), (0.91, 1.3), (0.9, 1.85), (0.85, 2.3), (0.76, 2.42), (0.7, 2.36), (0.69, 2.05)]
        b.drehkoerper('rumpf_weiss', [(r * F, z * F) for r, z in prof], (X, YG, ZG), seg=40)
        b.drehkoerper('metall_dunkel', [(0.72 * F, -2.1 * F), (0.66 * F, -2.5 * F), (0.7 * F, -2.75 * F), (0.63 * F, -2.8 * F), (0.55 * F, -2.5 * F), (0.5 * F, -2.2 * F)], (X, YG, ZG), seg=36)
        b.zylinder('leucht_duese', 0.54 * F, 0.54 * F, 0.02, (X, YG, ZG - 2.18 * F), seg=32)
        b.ring('leucht_duese', 0.5 * F, 0.04, (X, YG, ZG - 2.62 * F), seg=36, segr=6)
        b.zylinder('metall_dunkel', 0.15, 0.4, 0.6, (X, YG, ZG - 2.35 * F), (PI, 0, 0), seg=16)
        for zz, m in ((-0.9, 'lack_gelb'), (0.2, 'metall_dunkel'), (1.2, 'metall_dunkel')): b.ring(m, 0.915 * F, 0.07, (X, YG, ZG + zz * F), seg=40, segr=6)
        b.kasten('warn', (0.1, 0.4, 2.0), (X + s * 0.92 * F, YG + 0.4, ZG + 0.7 * F), fase=0)
        # Einlass vorn mit blauem Kern (wie Bild 17) und Lüfterrad
        b.zylinder('metall_dunkel', 0.7 * F, 0.7 * F, 0.04, (X, YG, ZG + 1.95 * F), seg=36)
        b.zylinder('leucht_duese', 0.42, 0.42, 0.02, (X, YG, ZG + 2.02 * F), seg=24)
        b.ring('leucht_duese', 0.62 * F, 0.035, (X, YG, ZG + 2.25 * F), seg=36, segr=6)
        for i in range(16):
            a = i / 16 * 2 * PI
            b.kasten('metall_blank', (0.12, 0.75, 0.02), (X + math.cos(a) * 0.82, YG + math.sin(a) * 0.82, ZG + 2.1 * F), (0.45, 0, a + PI / 2), fase=0)
        b.zylinder('metall_blank', 0.45, 0.1, 0.7, (X, YG, ZG + 2.3 * F), seg=16)
        b.gitter((X, YG + 0.92 * F, ZG - 0.3), 0.9, 1.8, (0, 1, 0), 8)
        b.luke((X + s * 0.92 * F, YG - 0.5, ZG - 0.8), 0.8, 0.9, (s, 0, 0))
        # Ausleger (Kastenträger) zum Rahmen
        for zz in (-6.8, -10.0):
            b.kasten('rumpf_grau', (abs(X) - 1.6 - 2.6, 0.7, 0.9), (s * (abs(X) - 1.6 + 2.6) / 2, YG, zz), fase=0.08)
        b.kasten('lack_gelb', (abs(X) - 1.6 - 2.6 - 0.2, 0.06, 0.6), (s * (abs(X) - 1.6 + 2.6) / 2, YG + 0.37, -6.8), fase=0.02)
        b.stab('metall_dunkel', (s * 2.6, 2.4, -5.2), (s * 5.4, YG - 0.6, -7.2), 0.1, 8)
        b.kasten('rumpf_grau', (0.25, 0.3, 0.6), (X + s * 0.93 * F, YG, ZG + 1.6), fase=0.04)
        b.kugel('leucht_gruen' if s > 0 else 'leucht_rot', 0.11, (X + s * (0.93 * F + 0.15), YG, ZG + 1.6), seg=10)
        b.kugel('leucht_licht', 0.08, (X, YG + 0.93 * F + 0.08, ZG - 2.0), seg=8)

lod0, lod1, lod2 = B.stufen_bauen('B1', bauen, abstand=2.0, proben=int(os.environ.get('AO_PROBEN', '48')))
ob = lod0
bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
print('MASSE Blender x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]))
print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2])
print('FERTIG', ziel)
