# Astro räumt auf – Kehrfix K1 (Teil 4, Schritt T4-1)
# Aufruf: blender -b -P Astro/werkstatt/k1.py -- Astro/modelle/k1.glb
# Maße nach Bauplan: 12,9 m lang, 8,2 m breit, 4,1 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Aufbau nach konzept/06 und 07: kantiger Hauptrumpf, Kanzel mit Streben, Saugdüse mit Magnetring vorn,
# zwei Triebwerksgondeln an Stummelflügeln, Frachtbehälter unten, zwei schräge Heckflossen.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from mathutils import Vector

ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'k1.glb'
B.leeren()
def bauen(b):
    PI = math.pi
    Y0 = 2.3                      # Mittellinie des Rumpfs

    # ---------- Hauptrumpf aus Querschnitten (kantig, mit Rückengrat) ----------
    def profil(w, ht, hb, c, grat):
        return [(w, -hb + c), (w, ht - c), (w - c, ht), (0.32 * w, ht + grat), (-0.32 * w, ht + grat), (-(w - c), ht), (-w, ht - c), (-w, -hb + c), (-(w - c), -hb), (w - c, -hb)]
    SCHNITTE = [(-4.7, .72, .68, .62, .24, .04), (-4.35, 1.02, .98, .88, .34, .09), (-3.6, 1.18, 1.1, .97, .38, .13), (-2.7, 1.27, 1.16, 1.02, .41, .16),
                (-1.7, 1.32, 1.2, 1.05, .42, .18), (-0.6, 1.33, 1.2, 1.05, .42, .18), (0.5, 1.32, 1.18, 1.05, .42, .17), (1.5, 1.27, 1.1, 1.04, .41, .13),
                (2.5, 1.18, 1.0, 1.0, .39, .09), (3.4, 1.06, .88, .96, .37, .05), (4.15, .96, .78, .92, .34, .02), (4.5, .9, .72, .88, .32, .0)]
    def oben_bei(z):                       # Oberkante des Rumpfs (Grat) an Stelle z
        for (z0, w0, h0, _, _, g0), (z1, w1, h1, _, _, g1) in zip(SCHNITTE, SCHNITTE[1:]):
            if z0 <= z <= z1:
                t = (z - z0) / (z1 - z0); return Y0 + h0 + g0 + t * (h1 + g1 - h0 - g0)
        return Y0 + 1
    def breite_bei(z):
        for (z0, w0, *_), (z1, w1, *_) in zip(SCHNITTE, SCHNITTE[1:]):
            if z0 <= z <= z1: return w0 + (z - z0) / (z1 - z0) * (w1 - w0)
        return 1
    # Farbflächen wie auf Bild 06: Unterseite und untere Flanken dunkelgrau, gelbe Akzentpaneele an den oberen Kanten
    def rumpf_farbe(m, n):
        if n.y < -0.45 or (abs(n.x) > 0.6 and m.y < Y0 - 0.45): return 'rumpf_grau'
        if abs(n.x) > 0.3 and n.y > 0.3 and (-2.75 < m.z < -1.7 or 1.5 < m.z < 2.5): return 'lack_gelb'
        if n.y > 0.9 and -4.4 < m.z < -3.6: return 'rumpf_grau'
        return None
    b.rumpf('rumpf_weiss', [(z, [(x, y + Y0) for x, y in profil(w, ht, hb, c, g)]) for z, w, ht, hb, c, g in SCHNITTE], fuge=0.022, tiefe=0.014, fase=0.025, farbe=rumpf_farbe)

    # Heckabschluss mit kleinem Haupttriebwerk
    b.drehkoerper('rumpf_grau', [(0.62, -4.68), (0.6, -4.8), (0.5, -4.95), (0.44, -5.0)], (0, Y0, 0), seg=24, zu_hinten=True)
    b.drehkoerper('metall_dunkel', [(0.42, -4.9), (0.46, -5.25), (0.4, -5.3), (0.33, -5.0)], (0, Y0, 0), seg=24)
    b.zylinder('leucht_duese', 0.33, 0.33, 0.02, (0, Y0, -5.08), seg=24)

    # Bänder und Streifen
    for z in (-3.6, -0.6, 2.5):
        w = breite_bei(z); b.kasten('rumpf_grau', (2 * w + 0.06, 0.06, 0.1), (0, oben_bei(z) - 0.03, z), fase=0.02)
    for s in (-1, 1):
        b.kasten('lack_gelb', (0.025, 0.12, 3.6), (s * 1.325, Y0 + 0.72, -0.4), fase=0.008)
        b.kasten('lack_gelb', (0.025, 0.05, 2.4), (s * 1.325, Y0 + 0.55, -0.9), fase=0.008)

    # ---------- Kanzel: Glas mit Streben, Cockpit innen ----------
    KS = [(0.35, .5, .04), (0.9, .82, .5), (1.8, .88, .62), (2.7, .76, .44), (3.45, .5, .16), (3.75, .32, .02)]
    def kpunkte(w, h):
        return [(w, -0.12), (w, 0.0), (w * 0.82, h * 0.68), (w * 0.38, h), (-w * 0.38, h), (-w * 0.82, h * 0.68), (-w, 0.0), (-w, -0.12)]
    kring = []
    for z, w, h in KS:
        base = oben_bei(z) - 0.02; kring.append([(x, y + base, z) for x, y in kpunkte(w, h)])
    b.rumpf('glas_kanzel', [(z, [(x, y) for x, y, _ in pts]) for (z, *_), pts in zip(KS, kring)], fuge=0, fase=0)
    # Streben: zwei längs oben, zwei Bögen quer
    for i in (3, 4):
        for a, c in zip(kring, kring[1:]): b.stab('metall_dunkel', a[i], c[i], 0.028, 6)
    for pts in (kring[2], kring[3]):
        for a, c in zip(pts[1:6], pts[2:7]): b.stab('metall_dunkel', a, c, 0.032, 6)
    for s in (-1, 1):
        for a, c in zip(kring, kring[1:]): b.stab('rumpf_grau', (s * abs(a[1][0]), a[1][1], a[1][2]), (s * abs(c[1][0]), c[1][1], c[1][2]), 0.05, 6)
    # Cockpit innen (durch das Glas sichtbar)
    yb = oben_bei(1.8) - 0.02
    b.kasten('innen', (1.5, 0.04, 2.6), (0, yb + 0.02, 1.9), fase=0.01)
    b.kasten('innen', (0.5, 0.35, 0.5), (0, yb + 0.2, 1.4), fase=0.06)          # Sitz
    b.kasten('innen', (0.5, 0.55, 0.12), (0, yb + 0.42, 1.12), (-0.25, 0, 0), fase=0.04)   # Lehne
    b.kasten('innen', (1.1, 0.22, 0.3), (0, yb + 0.15, 2.65), (0.5, 0, 0), fase=0.03)      # Pult
    for x in (-0.33, 0, 0.33):
        b.kasten('leucht_anzeige', (0.26, 0.15, 0.01), (x, yb + 0.27, 2.57), (0.5 - PI / 2 + 1.05, 0, 0), fase=0)
    b.kasten('leucht_bernstein', (0.1, 0.04, 0.06), (0.45, yb + 0.25, 2.5), fase=0)
    # Haltegriffe neben der Kanzel
    for s in (-1, 1):
        pts = [(s * 0.95, oben_bei(z) - 0.17 + 0.08, z) for z in (0.4, 0.7, 1.0)]
        b.stab('lack_gelb', (pts[0][0], pts[0][1] - 0.08, 0.4), pts[0], 0.025, 6); b.stab('lack_gelb', pts[0], pts[2], 0.025, 6); b.stab('lack_gelb', pts[2], (pts[2][0], pts[2][1] - 0.08, 1.0), 0.025, 6)

    # ---------- Saugdüse vorn: Trichter mit Lippe, Magnetring, Klammern, Leuchtkern ----------
    YD = 2.1
    b.ring('metall_dunkel', 0.95, 0.07, (0, YD, 4.5), seg=40, segr=8)
    b.drehkoerper('rumpf_grau', [(0.8, 4.4), (0.92, 4.85), (1.14, 5.6), (1.29, 6.1), (1.3, 6.24), (1.2, 6.3), (1.12, 6.08), (0.93, 5.5), (0.72, 4.95)], (0, YD, 0), seg=40)
    b.ring('metall_dunkel', 1.33, 0.1, (0, YD, 6.2), seg=48, segr=10)
    for i in range(8):
        a = (i + 0.5) / 8 * 2 * PI; c, s_ = math.cos(a), math.sin(a)
        b.kasten('lack_gelb', (0.3, 0.22, 0.48), (c * 1.44, YD + s_ * 1.44, 6.0), (0, 0, a), fase=0.04)
        b.kasten('metall_dunkel', (0.12, 0.1, 0.5), (c * 1.58, YD + s_ * 1.58, 6.0), (0, 0, a), fase=0.02)
        b.kasten('metall_blank', (0.06, 0.6, 0.04), (c * 0.62, YD + s_ * 0.62, 5.25), (0, 0, a + PI / 2), fase=0)    # Leitbleche innen
    b.zylinder('leucht_kern', 0.72, 0.72, 0.02, (0, YD, 4.96), seg=32)
    b.ring('leucht_kern', 1.02, 0.03, (0, YD, 5.95), seg=40, segr=6)
    b.zylinder('metall_dunkel', 0.18, 0.06, 0.35, (0, YD, 5.12), seg=16)
    # Scheinwerfer am Düsenkragen
    for s in (-1, 1):
        b.kasten('metall_dunkel', (0.34, 0.26, 0.4), (s * 0.78, YD + 0.98, 4.55), fase=0.05)
        b.zylinder('leucht_licht', 0.1, 0.1, 0.02, (s * 0.78, YD + 0.98, 4.76), seg=16)
        b.zylinder('leucht_licht', 0.09, 0.09, 0.02, (s * 0.55, 1.32, 4.15), (0.5, 0, 0), seg=14)   # Landescheinwerfer
    # Warnstreifen am Hals
    b.drehkoerper('warn', [(0.93, 4.3), (0.95, 4.42)], (0, YD, 0), seg=40)

    # ---------- Triebwerksgondeln mit Stummelflügeln ----------
    for s in (-1, 1):
        X, YG, ZG = s * 3.15, 2.45, -3.4
        b.drehkoerper('rumpf_weiss', [(0.72, -2.1), (0.8, -1.85), (0.88, -1.4), (0.9, -0.6), (0.91, 1.3), (0.9, 1.85), (0.85, 2.3), (0.76, 2.42), (0.7, 2.36), (0.69, 2.05)], (X, YG, ZG), seg=36)
        b.drehkoerper('metall_dunkel', [(0.72, -2.1), (0.66, -2.55), (0.7, -2.9), (0.63, -2.96), (0.55, -2.6), (0.5, -2.2)], (X, YG, ZG), seg=32)
        b.zylinder('leucht_duese', 0.54, 0.54, 0.02, (X, YG, ZG - 2.18), seg=28)
        b.ring('leucht_duese', 0.5, 0.025, (X, YG, ZG - 2.75), seg=32, segr=6)
        b.zylinder('metall_dunkel', 0.08, 0.2, 0.3, (X, YG, ZG - 2.35), (PI, 0, 0), seg=16)
        b.ring('lack_gelb', 0.915, 0.05, (X, YG, ZG - 0.9), seg=36, segr=6)
        b.ring('metall_dunkel', 0.915, 0.04, (X, YG, ZG + 1.2), seg=36, segr=6)
        b.ring('metall_dunkel', 0.915, 0.04, (X, YG, ZG + 0.2), seg=36, segr=6)
        # Einlass mit Lüfterrad
        b.zylinder('metall_dunkel', 0.7, 0.7, 0.04, (X, YG, ZG + 1.95), seg=32)
        b.zylinder('metall_blank', 0.26, 0.05, 0.4, (X, YG, ZG + 2.2), seg=16)
        for i in range(14):
            a = i / 14 * 2 * PI
            b.kasten('metall_blank', (0.07, 0.42, 0.012), (X + math.cos(a) * 0.45, YG + math.sin(a) * 0.45, ZG + 2.05), (0.45, 0, a + PI / 2), fase=0)
        # Lüftung und Luke auf der Gondel
        b.gitter((X, YG + 0.9, ZG - 0.3), 0.5, 1.0, (0, 1, 0), 7)
        b.luke((X + s * 0.9, YG, ZG + 0.6), 0.45, 0.6, (s, 0, 0))
        # Stummelflügel (flach, gepfeilt) und Streben
        b.platte('rumpf_grau', [(s * 1.05, -4.6), (s * 2.4, -4.7), (s * 2.4, -2.4), (s * 1.05, -1.3)], 0.2, (0, 2.42, 0), (PI / 2, 0, 0), fase=0.04)
        b.platte('rumpf_weiss', [(s * 1.05, -4.45), (s * 2.35, -4.55), (s * 2.35, -2.6), (s * 1.05, -1.55)], 0.05, (0, 2.55, 0), (PI / 2, 0, 0), fase=0.015)
        b.stab('metall_dunkel', (s * 1.2, 1.85, -2.3), (s * 2.4, 2.05, -3.0), 0.07, 8)
        b.stab('metall_dunkel', (s * 1.2, 1.85, -3.9), (s * 2.4, 2.05, -3.6), 0.07, 8)
        b.kasten('lack_gelb', (0.6, 0.03, 0.15), (s * 1.8, 2.59, -3.6), fase=0.01)
        # Positionslicht außen an der Gondel, Steuerdüsen
        b.kasten('rumpf_grau', (0.14, 0.18, 0.4), (X + s * 0.92, YG, ZG + 1.0), fase=0.03)
        b.kugel('leucht_gruen' if s > 0 else 'leucht_rot', 0.075, (X + s * 1.0, YG, ZG + 1.0), seg=10)
        b.steuerduesen((s * 1.05, Y0 + 0.85, 3.7), [(s, 0, 0), (0, 1, 0)])
        b.steuerduesen((s * 1.05, Y0 - 0.8, 3.7), [(s, 0, 0), (0, -1, 0)])
        b.steuerduesen((s * 1.0, Y0 + 0.9, -4.1), [(s, 0, 0), (0, 1, 0), (0, 0, -1)])

    # ---------- Rumpf-Details ----------
    for s in (-1, 1):
        b.gitter((s * 1.335, Y0 + 0.2, -2.3), 0.9, 0.38, (s, 0, 0), 5)
        b.luke((s * 1.335, Y0 - 0.25, 0.7), 0.8, 0.55, (s, 0, 0))
        b.schrift('metall_dunkel', 'LUXX', 0.3, (s * 1.333, Y0 + 0.25, 0.9), (s, 0, 0), (0, 0, -s))
        b.schrift('lack_orange', 'K1', 0.36, (s * 1.333, Y0 + 0.28, 2.3), (s, 0, 0), (0, 0, -s))
        # Leitungen unten an der Seite
        b.stab('metall_blank', (s * 1.18, Y0 - 0.78, -3.6), (s * 1.18, Y0 - 0.78, 3.1), 0.045, 8)
        b.stab('metall_dunkel', (s * 1.06, Y0 - 0.84, -3.4), (s * 1.06, Y0 - 0.84, 2.6), 0.035, 8)
        for z in (-2.8, -1.0, 0.8, 2.4): b.kasten('metall_dunkel', (0.16, 0.14, 0.08), (s * 1.14, Y0 - 0.8, z), fase=0.02)
    b.kugel('metall_dunkel', 0.2, (0, oben_bei(-2.3), -2.3), halb=True, seg=16)
    b.ring('lack_gelb', 0.2, 0.02, (0, oben_bei(-2.3) + 0.01, -2.3), (PI / 2, 0, 0), seg=24, segr=5)
    b.antenne((0.3, oben_bei(-1.4) - 0.03, -1.4), 0.75)
    b.antenne((-0.32, oben_bei(-3.1) - 0.03, -3.1), 0.45)
    b.luke((0, oben_bei(-0.3) + 0.0, -0.3), 0.6, 0.8, (0, 1, 0))

    # ---------- Heckflossen ----------
    for s in (-1, 1):
        um = [(-4.75, 0), (-2.9, 0), (-3.95, 0.85), (-4.55, 0.88)]
        b.platte('rumpf_weiss', um, 0.1, (s * 0.45, oben_bei(-3.6) - 0.1, 0), (0, -PI / 2, -s * 0.38), fase=0.03)
        b.platte('lack_orange', [(-4.58, 0.62), (-3.83, 0.62), (-3.95, 0.86), (-4.56, 0.89)], 0.12, (s * 0.45, oben_bei(-3.6) - 0.1, 0), (0, -PI / 2, -s * 0.38), fase=0.02)
        tip = Vector((s * 0.45, oben_bei(-3.6) - 0.1, -4.25)) + Vector((s * math.sin(0.38) * 0.9, math.cos(0.38) * 0.9, 0))
        b.kugel('leucht_licht', 0.05, tuple(tip), seg=8)

    # ---------- Frachtbehälter unten mit Rippen, Klammern, Warnband ----------
    b.kasten('container_orange', (2.3, 1.0, 4.0), (0, 1.05, -0.3), fase=0.1)
    for z in (-2.05, -0.9, 0.3, 1.5):
        b.kasten('metall_dunkel', (2.42, 1.1, 0.12), (0, 1.05, z), fase=0.03)
    b.kasten('warn', (2.33, 0.16, 4.02), (0, 0.64, -0.3), fase=0.01)
    for s in (-1, 1):
        for z in (-1.5, 0.9):
            b.kasten('lack_gelb', (0.24, 0.46, 0.42), (s * 1.25, 1.36, z), fase=0.04)
            b.kasten('metall_dunkel', (0.1, 0.2, 0.2), (s * 1.39, 1.36, z), fase=0.02)
        b.schrift('rumpf_weiss', 'KEHRFIX', 0.26, (s * 1.152, 1.08, -0.3), (s, 0, 0), (0, 0, -s))
        b.schrift('rumpf_weiss', '2.500', 0.16, (s * 1.152, 0.86, -0.3), (s, 0, 0), (0, 0, -s))
    # Kufen
    for s in (-1, 1):
        x = s * 1.0
        b.stab('metall_dunkel', (x, 0.08, -2.5), (x, 0.08, 2.2), 0.07, 10)
        b.stab('metall_dunkel', (x, 0.08, 2.2), (x, 0.3, 2.7), 0.07, 10)
        b.stab('metall_dunkel', (x, 0.08, -2.5), (x, 0.25, -2.85), 0.07, 10)
        for z in (-1.7, 1.3):
            b.stab('metall_blank', (x, 0.1, z), (s * 0.8, 0.56, z + 0.1), 0.055, 8)
            b.kasten('gummi', (0.22, 0.06, 0.5), (x, 0.03, z), fase=0.02)

lod0, lod1, lod2 = B.stufen_bauen('K1', bauen, abstand=1.2, proben=int(os.environ.get('AO_PROBEN', '48')))
ob = lod0
bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
print('MASSE Blender x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]))
print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2])
print('FERTIG', ziel)
