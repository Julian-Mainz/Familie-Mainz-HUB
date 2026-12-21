# Astro räumt auf – Station außen, Bauteile (Teil 4, Schritt T4-5)
# Aufruf: blender -b -P Astro/werkstatt/station.py -- Astro/modelle
# Baut fünf Teile als eigene .glb (je drei Detailstufen): st-kran, st-antenne, st-triebwerk, st-knoten, st-modul.
# Jedes Teil liegt in seinem eigenen Rahmen, genau so, wie station.js es setzt (keine Größenanpassung beim Laden):
#   st-kran      Fuß auf dem Dachdeck (y = 0), Ausleger nach +z
#   st-antenne   Fuß auf dem Dachdeck (y = 0), Rahmen wie die Station (Schüssel nach −x, oben, −z)
#   st-triebwerk Mitte des Triebwerksblocks in x und z, y wie die Station (Block y 10 … 37), Düsen nach −x
#   st-knoten    Mitte des Ringknotens: x nach außen, y oben, z entlang des Rings
#   st-modul     Andockmodul im Rahmen des Knotens (Röhre von x = 6 bis 21,75)
# Maße und Lage nach dem bisherigen Code-Modell in js/station.js, damit Kollision und Bauplan gleich bleiben.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from mathutils import Vector

ordner = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
PI = math.pi
AX_X, AX_Y = (0, PI / 2, 0), (-PI / 2, 0, 0)          # Drehung: lokale +z-Achse zeigt nach +x bzw. +y

# Fachwerk: vier Gurte von a nach b (Breite w), Querstäbe und Diagonalen auf allen vier Seiten
def fachwerk(b, a, e, w, mat, r=0.12, rd=0.06, schritt=None):
    a, e = Vector(a), Vector(e); d = e - a; L = d.length; d.normalize()
    u = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized(); v = d.cross(u).normalized()
    ecken = [u * sx * w / 2 + v * sy * w / 2 for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for c in ecken: b.stab(mat, a + c, e + c, r, 8)
    n = max(1, round(L / (schritt or w)))
    for i in range(n + 1):
        p = a + d * (L * i / n)
        for k in range(4): b.stab(mat, p + ecken[k], p + ecken[(k + 1) % 4], rd, 6)
        if i < n:
            q = a + d * (L * (i + 1) / n)
            for k in range(4):
                c0, c1 = (ecken[k], ecken[(k + 1) % 4]) if i % 2 == 0 else (ecken[(k + 1) % 4], ecken[k])
                b.stab(mat, p + c0, q + c1, rd, 6)

def gelaender(b, punkte, hoehe=1.1, mat='lack_gelb'):
    punkte = [Vector(p) for p in punkte]
    for p in punkte: b.stab(mat, p, p + Vector((0, hoehe, 0)), 0.04, 6)
    for p, q in zip(punkte, punkte[1:]):
        for h in (hoehe, hoehe * 0.5): b.stab(mat, p + Vector((0, h, 0)), q + Vector((0, h, 0)), 0.03, 6)

def bolzen(b, mitte, normale, breite, hoehe, n=4, mat='metall_dunkel'):
    if b.stufe: return
    nv = Vector(normale).normalized(); q = Vector((0, 0, 1)).rotation_difference(nv).to_euler('XYZ')
    u = Vector((0, 1, 0)).cross(nv); u = u.normalized() if u.length > 0.1 else Vector((1, 0, 0))
    for i in range(n):
        for s in (-1, 1):
            p = Vector(mitte) + u * (-breite / 2 + breite * (i + 0.5) / n) + Vector((0, s * hoehe / 2, 0))
            b.zylinder(mat, 0.07, 0.07, 0.06, tuple(p), tuple(q), seg=8)

# ---------- Kran auf dem Dachdeck ----------
def kran(b):
    b.kasten('metall_dunkel', (3, 1, 3), (0, 0.5, 0), fase=0.12)
    for sx in (-1, 1):
        for sz in (-1, 1): b.zylinder('metall_blank', 0.12, 0.12, 0.12, (sx * 1.2, 1.05, sz * 1.2), AX_Y, seg=8)
    b.kasten('warn', (3.02, 0.25, 3.02), (0, 0.75, 0), fase=0)
    fachwerk(b, (0, 1, 0), (0, 12.8, 0), 1.4, 'lack_gelb', 0.13, 0.055, 1.4)
    b.zylinder('lack_gelb', 0.42, 0.42, 11.8, (0, 6.9, 0), AX_Y, seg=16)                                # Kernrohr im Turm
    for y in (4.5, 8.5): b.kasten('metall_dunkel', (1.9, 0.12, 1.9), (0, y, 0), fase=0.02)              # Ruhebühnen
    for y in [1.2 + 0.35 * i for i in range(33)]: b.stab('metall_blank', (-0.25, y, 0.72), (0.25, y, 0.72), 0.025, 4)   # Leiter
    b.zylinder('metall_dunkel', 1.4, 1.4, 0.5, (0, 13.05, 0), AX_Y, seg=32, fase=0.05)                  # Drehkranz
    b.ring('lack_gelb', 1.4, 0.08, (0, 13.3, 0), AX_Y, seg=32, segr=6)
    b.kasten('metall_dunkel', (3.2, 0.14, 3.2), (0, 12.85, 0), fase=0.03)
    gelaender(b, [(-1.55, 12.92, -1.55), (1.55, 12.92, -1.55), (1.55, 12.92, 1.55), (-1.55, 12.92, 1.55), (-1.55, 12.92, -1.55)], 1.0)
    # Führerhaus seitlich am Turmkopf, Fenster zum Ausleger
    b.kasten('rumpf_grau', (2.2, 2.0, 2.2), (0, 14.3, 0), fase=0.15)
    b.kasten('lack_gelb', (2.24, 0.3, 2.24), (0, 13.45, 0), fase=0.04)
    b.platte('glas_kanzel', [(-0.85, -0.55), (0.85, -0.55), (0.85, 0.55), (-0.85, 0.55)], 0.06, (0, 14.45, 1.12), (0, 0, 0), fase=0)
    for s in (-1, 1): b.platte('glas_kanzel', [(-0.6, -0.4), (0.6, -0.4), (0.6, 0.4), (-0.6, 0.4)], 0.06, (s * 1.12, 14.5, 0.3), (0, s * PI / 2, 0), fase=0)
    b.kasten('leucht_licht', (0.5, 0.12, 0.3), (0, 15.36, 0.8), fase=0)
    b.kasten('leucht_licht', (0.5, 0.12, 0.3), (0, 15.36, -0.8), fase=0)
    # Ausleger und Gegenausleger
    fachwerk(b, (0, 13.9, 0.6), (0, 15.5, 16), 1.2, 'lack_gelb', 0.12, 0.05, 1.3)
    fachwerk(b, (0, 13.9, -0.6), (0, 13.6, -5), 1.2, 'lack_gelb', 0.12, 0.05, 1.2)
    b.kasten('metall_dunkel', (2.6, 2.0, 2.6), (0, 13.5, -5), fase=0.1)                                 # Gegengewicht
    for y in (12.9, 14.1): b.kasten('warn', (2.62, 0.3, 2.62), (0, y, -5), fase=0)
    b.kasten('rumpf_grau', (1.0, 0.8, 1.4), (0, 14.6, -3.2), fase=0.06)                                 # Hubwerk
    b.zylinder('metall_blank', 0.32, 0.32, 1.0, (0, 14.6, -2.3), AX_X, seg=16)
    # Turmspitze mit Abspannung
    for s in (-1, 1): b.stab('lack_gelb', (s * 0.5, 15.3, 0), (0, 18.6, 0), 0.1, 8)
    b.kasten('lack_gelb', (0.5, 0.5, 0.5), (0, 18.6, 0), fase=0.05)
    b.kugel('leucht_bernstein', 0.2, (0, 19.0, 0), seg=10)
    for s in (-1, 1): b.stab('metall_blank', (0, 18.6, 0), (s * 0.55, 16.0, 15.2), 0.045, 5)
    for s in (-1, 1): b.stab('metall_blank', (0, 18.6, 0), (s * 0.55, 14.1, -4.8), 0.045, 5)
    # Laufkatze, Seil und Haken an der Spitze
    b.kasten('metall_dunkel', (1.0, 0.45, 1.2), (0, 14.95, 15.4), fase=0.05)
    for s in (-1, 1): b.stab('metall_blank', (s * 0.15, 14.7, 15.4), (s * 0.15, 8.9, 15.4), 0.035, 4)
    b.kasten('lack_gelb', (1.2, 0.6, 1.2), (0, 8.7, 15.4), fase=0.1)
    b.kasten('warn', (1.22, 0.15, 1.22), (0, 8.55, 15.4), fase=0)
    b.ring('metall_dunkel', 0.32, 0.08, (0, 8.0, 15.4), (0, PI / 2, 0), seg=16, segr=6)

# ---------- Antenne mit Parabolschüssel ----------
def antenne(b):
    b.kasten('rumpf_grau', (5, 2, 5), (0, 1, 0), fase=0.2)
    b.gitter((2.52, 1.0, 0), 2.4, 1.1, (1, 0, 0), 7); b.luke((0, 1.0, 2.52), 1.2, 1.4, (0, 0, 1))
    b.kasten('warn', (5.04, 0.25, 5.04), (0, 1.9, 0), fase=0)
    fachwerk(b, (0, 2, 0), (0, 20, 0), 1.6, 'metall_dunkel', 0.13, 0.06, 1.6)
    b.kasten('metall_dunkel', (3.4, 0.25, 3.4), (0, 20.1, 0), fase=0.04)
    gelaender(b, [(-1.65, 20.2, -1.65), (1.65, 20.2, -1.65), (1.65, 20.2, 1.65), (-1.65, 20.2, 1.65), (-1.65, 20.2, -1.65)], 1.0)
    b.kasten('rumpf_grau', (1.2, 1.0, 0.9), (0.8, 20.75, 0.9), fase=0.08); b.kasten('leucht_anzeige', (0.4, 0.25, 0.02), (0.8, 20.85, 1.36), fase=0)
    n = Vector((-0.55, 0.6, -0.58)).normalized(); c = Vector((-3, 22, 0))
    rot = Vector((0, 0, 1)).rotation_difference(n).to_euler('XYZ')
    prof = [(0.05, 0.02), (1.5, 0.16), (3.0, 0.58), (4.3, 1.17), (5.0, 1.58), (5.12, 1.52), (4.3, 1.02), (3.0, 0.42), (1.5, -0.02), (0.05, -0.16)]
    b.drehkoerper('rumpf_weiss', prof, tuple(c), tuple(rot), seg=48)
    b.ring('metall_dunkel', 5.05, 0.09, tuple(c + n * 1.56), tuple(rot), seg=48, segr=6)
    q = Vector((0, 0, 1)).rotation_difference(n)
    for k in range(4):                                      # Speisearme zum Brennpunkt
        a = 2 * PI * k / 4 + PI / 4; rp = c + q @ Vector((math.cos(a) * 4.6, math.sin(a) * 4.6, 1.4))
        b.stab('metall_dunkel', tuple(rp), tuple(c + n * 3.9), 0.06, 6)
    for k in range(8):                                      # Rippen auf der Rückseite
        a = 2 * PI * k / 8; rp = c + q @ Vector((math.cos(a) * 4.8, math.sin(a) * 4.8, 1.3))
        b.stab('metall_dunkel', tuple(c - n * 0.15), tuple(rp - n * 0.2), 0.07, 5)
    b.zylinder('rumpf_grau', 0.35, 0.25, 0.8, tuple(c + n * 4.1), tuple(rot), seg=16)
    b.kugel('leucht_rot', 0.08, tuple(c + n * 4.55), seg=8)
    b.stab('metall_dunkel', (0, 20.3, 0), tuple(c - n * 0.2), 0.3, 12)
    b.zylinder('rumpf_grau', 0.6, 0.6, 0.8, tuple(c - n * 0.7), tuple(rot), seg=16)
    # Mast mit Querantennen
    b.stab('metall_blank', (0, 20.2, 0), (0, 31, 0), 0.18, 10)
    for y, l in ((24, 2.4), (27, 1.8), (29.5, 1.2)):
        b.stab('metall_blank', (-l, y, 0), (l, y, 0), 0.05, 5); b.stab('metall_blank', (0, y, -l * 0.6), (0, y, l * 0.6), 0.05, 5)
    for x in (-1, 1): b.kasten('rumpf_grau', (0.5, 0.3, 0.6), (x * 1.6, 20.4, -1.0), fase=0.04)

# ---------- Triebwerksblock ----------
def triebwerk(b):
    W, H0, H1, D = 22, 10, 37, 42
    def farbe(m, nrm):
        if abs(nrm.y) > 0.7 and m.y > 30: return 'rumpf_grau'
        if abs(m.z) > 15 and abs(nrm.z) < 0.5 and 26 < m.y < 28.5: return 'lack_gelb'
        return None
    c = 1.3
    prof = [(W / 2, H0 + c), (W / 2, H1 - c), (W / 2 - c, H1), (-(W / 2 - c), H1), (-W / 2, H1 - c), (-W / 2, H0 + c), (-(W / 2 - c), H0), (W / 2 - c, H0)]
    schnitte = [(z, [(x, y) for x, y in prof]) for z in (-D / 2, -D / 2 + 1.2, -12, -3, 6, 15, D / 2 - 1.2, D / 2)]
    # rumpf läuft entlang z; der Block ist 42 m lang in z
    b.rumpf('rumpf_weiss', schnitte, fuge=0.08, tiefe=0.05, fase=0.12, farbe=farbe)
    for x in (-7, 1): b.kasten('rumpf_grau', (1.6, H1 - H0 + 0.6, D + 0.6), (x + 0.8, (H0 + H1) / 2, 0), fase=0.15)   # Bänder
    for x in (-7, 1):
        for y in (12, 35): b.kasten('warn', (1.62, 0.5, D + 0.62), (x + 0.8, y, 0), fase=0)
    # Düsen nach −x
    for y, z in ((17, -10), (17, 10), (30, -10), (30, 10)):
        b.zylinder('rumpf_grau', 5.9, 5.9, 2.0, (-11.5, y, z), (0, -PI / 2, 0), seg=40, fase=0.08)
        b.ring('metall_dunkel', 5.9, 0.15, (-12.5, y, z), AX_X, seg=40, segr=6)
        prof = [(3.3, 0), (3.6, 1.0), (4.3, 3.0), (5.2, 6.0), (5.35, 6.1), (5.15, 6.15), (4.1, 3.0), (3.45, 1.0), (3.15, 0.05)]
        b.drehkoerper('metall_dunkel', prof, (-12.5, y, z), (0, -PI / 2, 0), seg=40)
        for zz in (1.5, 3.8): b.ring('metall_blank', 3.6 + zz * 0.27, 0.07, (-12.5 - zz, y, z), AX_X, seg=40, segr=5)
        b.ring('leucht_duese', 3.25, 0.06, (-12.6, y, z), AX_X, seg=40, segr=5)
        for a in (0.4, 2.0, 3.6, 5.2):                       # Schwenkzylinder
            p0 = Vector((-12.0, y + math.cos(a) * 5.0, z + math.sin(a) * 5.0)); p1 = Vector((-15.0, y + math.cos(a) * 4.45, z + math.sin(a) * 4.45))
            b.stab('metall_blank', tuple(p0), tuple(p1), 0.14, 8)
    # Lüftungsgitter, Luken, Leitungen an den Seiten
    for s in (-1, 1):
        for x in (-4.5, 5.5):
            b.gitter((x, 21, s * 21.05), 3.0, 2.0, (0, 0, s), 8); b.gitter((x, 31, s * 21.05), 3.0, 2.0, (0, 0, s), 8)
        b.luke((-2.5, 14, s * 21.05), 1.6, 2.0, (0, 0, s)); b.luke((7.5, 14, s * 21.05), 1.6, 2.0, (0, 0, s))
        for y in (24.5, 25.2):
            b.stab('metall_blank', (-10.0, y, s * 21.3), (10.0, y, s * 21.3), 0.16, 8)
        for x in (-9.5, 9.5): b.kasten('rumpf_grau', (0.8, 1.6, 0.4), (x, 24.85, s * 21.25), fase=0.05)
        b.kugel('leucht_bernstein', 0.22, (-10.6, 36.4, s * 20.4), seg=10)
    # Dach: flache Kühlplatten und Wartungsluken (nicht höher als 0,5 m, damit die Kollision stimmt)
    for z in (-14, -7, 0, 7, 14):
        b.kasten('metall_dunkel', (14, 0.3, 4.5), (0, 37.15, z), fase=0.05)
        for x in range(-6, 7, 2): b.kasten('metall_blank', (0.12, 0.35, 4.3), (x, 37.3, z), fase=0)
    for x, z in ((-8.5, -17), (8.5, 17)): b.luke((x, 37.02, z), 1.4, 1.4, (0, 1, 0))
    # Hinterseite (+x) mit Leitungsanschluss
    b.gitter((11.05, 30, 0), 6, 3, (1, 0, 0), 10)
    for z in (-12, 12): b.zylinder('rumpf_grau', 1.2, 1.2, 1.2, (11.6, 20, z), AX_X, seg=20, fase=0.05)
    # Träger unten
    b.kasten('metall_dunkel', (3, 3, 30), (9.5, 8.5, 0), fase=0.12)
    for z in (-13, 13):
        b.stab('metall_dunkel', (9.5, 10, z), (9.5, -0.2, z), 0.7, 12)
        b.zylinder('rumpf_grau', 1.0, 1.0, 0.6, (9.5, 0.1, z), AX_Y, seg=16)
    for z in range(-12, 13, 4): b.kasten('warn', (3.02, 0.3, 0.8), (9.5, 7.2, z), fase=0)

# ---------- Ringknoten ----------
def knoten(b):
    b.kasten('lack_gelb', (12, 10, 11), (0, 0, 0), fase=0.7)
    for s in (-1, 1):
        b.kasten('rumpf_grau', (12.2, 8, 1), (0, 0, s * 5.6), fase=0.15)            # Kragen, wo der Ring eintritt
        bolzen(b, (0, 0, s * 6.12), (0, 0, s), 10, 7, 8)
        b.kasten('warn', (12.25, 0.5, 1.02), (0, 3.4, s * 5.6), fase=0)
    b.kasten('metall_dunkel', (12.3, 0.6, 11.3), (0, 0.9, 0), fase=0.05)          # Laufband ringsum
    b.kasten('metall_dunkel', (8, 0.25, 7), (0, 5.12, 0), fase=0.05)              # Deck oben
    gelaender(b, [(-4, 5.25, -3.5), (4, 5.25, -3.5), (4, 5.25, 3.5), (-4, 5.25, 3.5), (-4, 5.25, -3.5)], 1.0)
    b.luke((0, 5.26, 0), 1.6, 1.6, (0, 1, 0))
    b.gitter((6.02, -2.4, -2.5), 2.4, 1.4, (1, 0, 0), 7); b.gitter((6.02, -2.4, 2.5), 2.4, 1.4, (1, 0, 0), 7)
    b.luke((6.02, 2.0, 0), 1.4, 1.8, (1, 0, 0))
    b.gitter((-6.02, -2.4, 0), 3.0, 1.4, (-1, 0, 0), 7)
    for x, z in ((-5.6, -5), (5.6, -5), (-5.6, 5), (5.6, 5)): b.kugel('leucht_bernstein', 0.16, (x, 4.95, z), seg=10)
    for s in (-1, 1): b.steuerduesen((s * 6.2, 4.4, 4.6), [(s, 0, 0), (0, 0, 1)]); b.steuerduesen((s * 6.2, 4.4, -4.6), [(s, 0, 0), (0, 0, -1)])
    b.kasten('rumpf_grau', (2.2, 1.0, 1.6), (-3, 5.6, 2.0), fase=0.08); b.antenne((-3, 6.1, 2.0), 1.8)
    for z in (-3, 0, 3): b.stab('metall_blank', (-6.2, 3.5, z), (-6.2, -3.5, z), 0.1, 8)   # Leitungen innen

# ---------- Andockmodul (am Knoten, nach außen) ----------
def modul(b):
    b.zylinder('rumpf_weiss', 3.6, 3.6, 14, (13, 0, 0), AX_X, seg=40)
    for x in (9.5, 13, 16.5): b.ring('rumpf_grau', 3.62, 0.1, (x, 0, 0), AX_X, seg=40, segr=6)
    for x0 in (7.0, 17.4): b.zylinder('rumpf_grau', 4.1, 4.1, 1.6, (x0 + 0.8, 0, 0), AX_X, seg=40, fase=0.1)
    b.zylinder('metall_dunkel', 2.4, 2.4, 1.6, (20.8, 0, 0), AX_X, seg=32, fase=0.05)
    b.zylinder('leucht_kern', 2.5, 2.5, 0.15, (21.675, 0, 0), AX_X, seg=32)
    b.ring('metall_blank', 2.1, 0.12, (21.65, 0, 0), AX_X, seg=32, segr=6)
    for k in range(4):                                       # Andockklammern
        a = PI / 4 + k * PI / 2; y, z = math.cos(a) * 2.9, math.sin(a) * 2.9
        b.kasten('lack_gelb', (1.4, 0.7, 0.7), (20.6, y, z), (a, 0, 0), fase=0.08)
        b.kasten('warn', (0.3, 0.72, 0.72), (21.2, y, z), (a, 0, 0), fase=0)
    for w in range(4): b.kasten('leucht_licht', (0.9, 0.1, 0.5), (11 + w * 2.2, 3.55, 0), fase=0)
    for s in (-1, 1):
        for x in (10, 13, 16): b.zylinder('glas_kanzel', 0.38, 0.38, 0.1, (x, 0.6, s * 3.58), (0, 0, 0) if s > 0 else (PI, 0, 0), seg=16); b.ring('rumpf_grau', 0.4, 0.06, (x, 0.6, s * 3.6), (0, 0, 0), seg=16, segr=5)
        b.stab('lack_gelb', (8.6, 2.6, s * 2.7), (17.2, 2.6, s * 2.7), 0.05, 6)
        for x in (8.6, 12.9, 17.2): b.stab('lack_gelb', (x, 2.55, s * 2.6), (x, 2.75, s * 2.85), 0.04, 5)
        b.steuerduesen((18.5, 0, s * 4.35), [(0, 0, s), (0, 1, 0), (0, -1, 0)])
    b.kasten('rumpf_grau', (1.8, 0.8, 1.2), (14, -3.75, 0), fase=0.08)
    b.antenne((15.5, 3.6, 1.2), 1.4)

TEILE = [('KRAN', 'st-kran', kran, 0.6), ('ANTENNE', 'st-antenne', antenne, 0.8), ('TRIEBWERK', 'st-triebwerk', triebwerk, 3.0),
         ('KNOTEN', 'st-knoten', knoten, 2.5), ('MODUL', 'st-modul', modul, 2.0)]
nur = os.environ.get('NUR')
B.leeren()
for name, datei, fn, abstand in TEILE:
    if nur and datei not in nur.split(','): continue
    l0, l1, l2 = B.stufen_bauen(name, fn, abstand=abstand, proben=int(os.environ.get('AO_PROBEN', '32')))
    print('DREIECKE', datei, B.dreiecke(l0), B.dreiecke(l1), B.dreiecke(l2), 'MATERIALIEN', len(l0.data.materials))
    B.exportieren(os.path.join(os.path.abspath(ordner), datei + '.glb'), [l0, l1, l2])
print('FERTIG')
