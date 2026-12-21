# Astro räumt auf – Station außen, Bauteile (Teil 4, Schritt T4-5)
# Aufruf: blender -b -P Astro/werkstatt/station.py -- Astro/modelle
# Baut die Bauteile der Station als eigene .glb (je drei Detailstufen), Liste TEILE unten; NUR=st-pad,… baut nur diese.
# Jedes Teil liegt in seinem eigenen Rahmen, genau so, wie station.js es setzt (keine Größenanpassung beim Laden):
#   st-kran      Fuß auf dem Dachdeck (y = 0), Ausleger nach +z
#   st-antenne   Fuß auf dem Dachdeck (y = 0), Rahmen wie die Station (Schüssel nach −x, oben, −z)
#   st-triebwerk Mitte des Triebwerksblocks in x und z, y wie die Station (Block y 10 … 37), Düsen nach −x
#   st-knoten    Mitte des Ringknotens: x nach außen, y oben, z entlang des Rings
#   st-modul     Andockmodul im Rahmen des Knotens (Röhre von x = 6 bis 21,75)
#   st-ring      Achtelbogen des großen Rings (0° bis 45°, Mitte des Rings im Ursprung), achtmal gedreht gesetzt
#   st-speiche   Speiche vom Zylinder (Ursprung) nach +z bis zum Ring, 82,46 m lang (station.js streckt auf die echte Länge)
#   st-mast      Solarmast vom Fuß (Ursprung) nach +y, 86 m (der untere Mast wird gespiegelt gesetzt)
#   st-port      Rahmen eines Abgabeports im Port-Rahmen (x zeigt hinaus, ungestreckt; station.js skaliert wie den Port)
#   st-pad       Landepad der Größe 40 (Mitte im Ursprung, Oberkante y = 0), station.js streckt in x und z (T4-6)
#   st-luke      Lukenring des Lifts um die Hubplattform, gleichmäßig skaliert (T4-6)
#   st-container Container 4,6 × 2,6 × 6,2, Boden y = 0, Türen nach +z; Farbe je Stück im Spiel (T4-6)
# Maße und Lage nach dem bisherigen Code-Modell in js/station.js, damit Kollision und Bauplan gleich bleiben.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
import bmesh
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


# ---------- Teil 2: Ring, Speichen, Solarmasten, Ports ----------
RING_R, RB, RD = 118.0, 8.0, 6.0

# Querschnitt (dr, y) entlang eines Kreisbogens um die y-Achse fegen; Winkel t von t0 bis t1 (x = r·cos t, z = r·sin t)
def bogen(b, mat, profil, R, t0, t1, n, fuge=0.0, tiefe=0.0, zu=True):
    if b.stufe: fuge = 0
    n = max(2, int(n if b.stufe == 0 else n * (0.5 if b.stufe == 1 else 0.25)))
    bm = bmesh.new(); ringe = []
    for i in range(n + 1):
        t = t0 + (t1 - t0) * i / n; c, s_ = math.cos(t), math.sin(t)
        ringe.append([bm.verts.new(((R + dr) * c, y, (R + dr) * s_)) for dr, y in profil])
    m = len(profil); last = m if zu else m - 1
    for a, c in zip(ringe, ringe[1:]):
        for k in range(last):
            l = (k + 1) % m; bm.faces.new((a[k], a[l], c[l], c[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if fuge:
        gross = [f for f in bm.faces if f.calc_area() > 2.0]
        bmesh.ops.inset_individual(bm, faces=gross, thickness=fuge, depth=-tiefe, use_even_offset=True)
    b._rein(mat, bm)

def ringstueck(b):
    T = PI / 4; R = RING_R
    pro = [(4, -2.6), (4, 2.6), (3.6, 3), (-3.6, 3), (-4, 2.6), (-4, -2.6), (-3.6, -3), (3.6, -3)]
    bogen(b, 'rumpf_weiss', pro, R, 0, T, 30, fuge=0.08, tiefe=0.05)
    bogen(b, 'rumpf_grau', [(3.7, -3.05), (3.7, -3.25), (-3.7, -3.25), (-3.7, -3.05)], R, 0, T, 30)          # Unterseite
    for sy in (-1, 1):                                                                                           # Schienen außen
        bogen(b, 'metall_dunkel', [(4.05, sy * 2.75 - 0.25), (4.4, sy * 2.75 - 0.25), (4.4, sy * 2.75 + 0.25), (4.05, sy * 2.75 + 0.25)], R, 0, T, 30)
    bogen(b, 'leucht_kern', [(-4.02, 0.45), (-4.2, 0.45), (-4.2, 0.75), (-4.02, 0.75)], R, 0, T, 30)             # Lichtband innen
    bogen(b, 'metall_dunkel', [(-4.02, -1.2), (-4.6, -1.2), (-4.6, -1.9), (-4.02, -1.9)], R, 0, T, 30)          # Kabelkanal innen
    bogen(b, 'warn', [(4.02, 1.4), (4.12, 1.4), (4.12, 1.9), (4.02, 1.9)], R, 0, T, 30)                         # Warnband außen
    for sx in (-1, 1):                                                                                           # Geländer oben
        for h in (1.0, 0.5): bogen(b, 'lack_gelb', [(sx * 3.3 - 0.04, 3 + h - 0.04), (sx * 3.3 + 0.04, 3 + h - 0.04), (sx * 3.3 + 0.04, 3 + h + 0.04), (sx * 3.3 - 0.04, 3 + h + 0.04)], R, 0.06, T - 0.06, 24)
    for i in range(1, 6):                                                                                        # gelbe Klötze unten, alle 7,5°
        t = T * i / 6; c, s_ = math.cos(t), math.sin(t)
        b.kasten('lack_gelb', (RB + 0.5, 0.5, 1.2), (R * c, -RD / 2 - 0.25, R * s_), (0, -t, 0), fase=0.06)
    for i in range(1, 12):
        t = T * i / 12; c, s_ = math.cos(t), math.sin(t)
        for sx in (-1, 1): b.stab('lack_gelb', ((R + sx * 3.3) * c, 3.0, (R + sx * 3.3) * s_), ((R + sx * 3.3) * c, 4.05, (R + sx * 3.3) * s_), 0.05, 6)
        if i % 3 == 0:
            b.luke((R * c, 3.02, R * s_), 1.6, 1.6, (0, 1, 0))
            b.kugel('leucht_bernstein', 0.14, ((R + 3.8) * c, 3.1, (R + 3.8) * s_), seg=8)
            b.gitter(((R + 4.02) * c, -0.6, (R + 4.02) * s_), 2.2, 1.2, (c, 0, s_), 6)

L_SPEICHE = 82.46
def speiche(b):
    L = L_SPEICHE
    fachwerk(b, (0, 0, 0), (0, 0, L), 3.4, 'lack_gelb', 0.2, 0.09, 3.4)
    b.zylinder('rumpf_weiss', 1.1, 1.1, L, (0, 0, L / 2), seg=24)
    for z in range(8, int(L) - 4, 10):
        b.zylinder('rumpf_grau', 1.35, 1.35, 0.8, (0, 0, z), seg=24, fase=0.05)
        b.kasten('leucht_licht', (0.4, 0.12, 0.5), (0, 1.36, z + 1.2), fase=0)
    for sx in (-1, 1): b.stab('metall_blank', (sx * 1.05, -0.75, 3), (sx * 1.05, -0.75, L - 3), 0.22, 10)   # Leitungen
    for z in (0, L):
        b.kasten('rumpf_grau', (5, 5, 5), (0, 0, z), fase=0.6)
        for sx in (-1, 1): b.gitter((sx * 2.52, 0, z), 2.6, 1.8, (sx, 0, 0), 6)
        b.kasten('warn', (5.04, 0.5, 5.04), (0, 2.1, z), fase=0)
    for z in (4.5, L - 4.5): b.zylinder('warn', 1.16, 1.16, 1.0, (0, 0, z), seg=24)

def mast(b):
    L = 86.0
    b.kasten('rumpf_grau', (6, 3, 6), (0, 1.5, 0), fase=0.3)
    for sx in (-1, 1): b.gitter((sx * 3.02, 1.5, 0), 3.0, 1.6, (sx, 0, 0), 7)
    b.luke((0, 1.5, 3.02), 1.4, 1.8, (0, 0, 1))
    b.kasten('warn', (6.04, 0.4, 6.04), (0, 2.8, 0), fase=0)
    fachwerk(b, (0, 3, 0), (0, L, 0), 4.6, 'metall_dunkel', 0.22, 0.1, 4.6)
    for y in (30, 52, 74):                                                    # Drehgelenke der Flügel
        b.kasten('rumpf_grau', (5.4, 1.4, 5.4), (0, y - 1.6, 0), fase=0.15)
        b.zylinder('metall_blank', 0.9, 0.9, 1.0, (0, y - 1.6, 2.9), seg=20, fase=0.05)
        b.zylinder('metall_blank', 0.9, 0.9, 1.0, (0, y - 1.6, -2.9), seg=20, fase=0.05)
        b.kugel('leucht_bernstein', 0.16, (2.75, y - 0.8, 2.75), seg=8)
    b.stab('metall_blank', (1.6, 3, -1.6), (1.6, L, -1.6), 0.25, 10)              # Leitung im Mast
    b.kasten('metall_dunkel', (0.6, L - 4, 0.4), (-1.5, L / 2 + 1.5, 1.8), fase=0.03)   # Kabelkanal
    for y in range(6, int(L), 12): b.kasten('leucht_licht', (0.3, 0.3, 0.12), (0, y, 2.36), fase=0)
    b.kasten('rumpf_grau', (3.2, 1.6, 3.2), (0, L + 0.8, 0), fase=0.2)

# Abgabeport: achteckiger Kragen, Stirnring mit Warnfeldern, Klammern, Bolzen
def achteck(b, mat, profil, x0=0.0, versatz=PI / 8):
    seg = 8; bm = bmesh.new(); ringe = []
    for r, x in profil:
        ringe.append([bm.verts.new((x + x0, r * math.cos(2 * PI * i / seg + versatz), r * math.sin(2 * PI * i / seg + versatz))) for i in range(seg)])
    for a, c in zip(ringe, ringe[1:]):
        for i in range(seg):
            j = (i + 1) % seg; bm.faces.new((a[i], a[j], c[j], c[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    b._rein(mat, bm)

def port(b):
    achteck(b, 'rumpf_grau', [(7.6, -1.1), (7.6, 2.9), (7.35, 3.3), (5.75, 3.3), (5.7, 3.0)])
    achteck(b, 'metall_dunkel', [(7.25, 3.3), (7.45, 3.85), (6.95, 4.15), (6.35, 3.85), (6.55, 3.3)])   # Stirnwulst
    for i in range(16 if b.stufe < 2 else 0):                                               # Warnfelder
        a = 2 * PI * i / 16 + PI / 16
        b.kasten('warn' if i % 2 == 0 else 'metall_dunkel', (0.12, 1.2, 1.6), (3.33, 6.65 * math.cos(a), 6.65 * math.sin(a)), (a, 0, 0), fase=0)
    for i in range(8):                                                                      # Klammern an den Ecken
        a = 2 * PI * i / 8 + PI / 8; cy, cz = math.cos(a), math.sin(a)
        b.kasten('lack_gelb', (2.2, 1.0, 1.1), (2.4, 7.85 * cy, 7.85 * cz), (a, 0, 0), fase=0.12)
        b.kasten('metall_dunkel', (0.8, 0.6, 1.2), (3.5, 7.95 * cy, 7.95 * cz), (a, 0, 0), fase=0.06)
        b.kugel('leucht_gruen', 0.16, (4.0, 7.3 * cy, 7.3 * cz), seg=8)
        for k in range(3):
            aa = a + PI / 8 * (k - 1) * 0.55
            b.zylinder('metall_blank', 0.09, 0.09, 0.1, (3.36, 7.0 * math.cos(aa), 7.0 * math.sin(aa)), AX_X, seg=8)

# ---------- Teil T4-6: Pads, Lukenring, Container ----------
# Pad-Plattform für ein Pad der Größe 40 (s = 20); station.js streckt in x und z auf die echte Größe (s / 20).
# Oberkante y = 0 (dort liegt im Spiel die Markierung als Bild), Unterkante −1,6, Pfeiler bis −5,6.
def eckig(hx, hz, r, n=4):
    pts = []
    for cx, cz, a0 in ((hx - r, hz - r, 0), (-hx + r, hz - r, PI / 2), (-hx + r, -hz + r, PI), (hx - r, -hz + r, 1.5 * PI)):
        for i in range(n + 1):
            a = a0 + PI / 2 * i / n; pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts

def pad(b):
    S = 20.0
    b.platte('metall_dunkel', eckig(S, S, 3), 0.9, (0, -0.47, 0), (PI / 2, 0, 0), fase=0.3)            # Deckplatte, Kante abgeschrägt
    # Schürze: Paneele mit Fugen rundum
    for seite in range(4):
        rot = (0, PI / 2 * seite, 0); n = 8; L = 2 * (S - 3.2) / n
        for i in range(n):
            t = -S + 3.2 + L * (i + 0.5); x, z = (t, S - 0.75) if seite % 2 == 0 else (S - 0.75, t)
            if seite >= 2: x, z = -x, -z
            b.kasten('rumpf_grau', (L - 0.18, 0.62, 0.3) if seite % 2 == 0 else (0.3, 0.62, L - 0.18), (x, -1.25, z), fase=0.05)
            if i % 2 == 0:
                gx, gz = (x, S - 0.58) if seite % 2 == 0 else (S - 0.58, z)
                if seite >= 2: gx, gz = (x, -S + 0.58) if seite % 2 == 0 else (-S + 0.58, z)
                b.kasten('metall_dunkel', (1.2, 0.3, 0.06) if seite % 2 == 0 else (0.06, 0.3, 1.2), (gx, -1.25, gz), fase=0)   # Lüftungsgitter
    b.kasten('rumpf_grau', (2 * S - 2.2, 0.62, 2 * S - 2.2), (0, -1.25, 0), fase=0.05)                  # Schürze innen (zu)
    # Randrahmen um die Markierung (Fugen alle 4 m)
    for i in range(10):
        t = -S + 1.0 + (2 * S - 2.0) * (i + 0.5) / 10; L = (2 * S - 2.0) / 10 - 0.12
        for x, z, gx, gz in ((t, S - 0.32, L, 0.62), (t, -S + 0.32, L, 0.62), (S - 0.32, t, 0.62, L), (-S + 0.32, t, 0.62, L)):
            b.kasten('rumpf_grau', (gx, 0.05, gz), (x, 0.0, z), fase=0.02)
    # Kantenleuchten in Gehäusen (bündig, damit nichts im Weg steht)
    for t in range(-15, 16, 5):
        for x, z in ((t, S - 0.5), (t, -S + 0.5), (S - 0.5, t), (-S + 0.5, t)):
            b.kasten('metall_dunkel', (0.8, 0.05, 0.8), (x, 0.015, z), fase=0.02)
            b.kasten('leucht_bernstein', (0.5, 0.1, 0.5), (x, 0.03, z), fase=0)
    # Seitenleuchten an der Schürze
    for x, z in ((S - 0.58, 0), (-S + 0.58, 0), (0, S - 0.58), (0, -S + 0.58)):
        b.kasten('leucht_bernstein', (0.12 if abs(x) > 1 else 2.0, 0.12, 2.0 if abs(x) > 1 else 0.12), (x, -1.45, z), fase=0)
    # vier flache Halteklammern auf den Diagonalen
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 10.2, sz * 10.2; a = math.atan2(sx, sz)
            b.kasten('metall_dunkel', (2.4, 0.05, 3.6), (x, 0.02, z), (0, a, 0), fase=0.03)
            b.kasten('lack_gelb', (1.8, 0.09, 2.6), (x, 0.07, z), (0, a, 0), fase=0.04)
            for q in (-0.5, 0.5):
                b.kasten('metall_dunkel', (0.35, 0.11, 0.9), (x + q * math.cos(a), 0.08, z - q * math.sin(a)), (0, a, 0), fase=0.03)   # Haltebacken
            b.kasten('leucht_bernstein', (0.2, 0.1, 0.2), (x - sx * 1.2 * math.cos(PI / 4), 0.07, z - sz * 1.2 * math.cos(PI / 4)), fase=0)
    # Träger unter der Platte (Gitter) und Pfeiler mit Streben und Leitungen
    for t in (-12, -4, 4, 12):
        b.kasten('metall_dunkel', (2 * S - 4, 0.5, 0.5), (0, -1.85, t), fase=0.05)
        b.kasten('metall_dunkel', (0.5, 0.5, 2 * S - 4), (t, -1.85, 0), fase=0.05)
    b.zylinder('rumpf_grau', 1.4, 1.4, 4.0, (0, -3.6, 0), AX_Y, seg=24, fase=0.05)
    for y in (-2.3, -3.6, -4.9): b.ring('metall_dunkel', 1.42, 0.09, (0, y, 0), AX_Y, seg=24, segr=6)
    b.zylinder('metall_dunkel', 1.4, 2.2, 1.2, (0, -4.6, 0), AX_Y, seg=24)
    b.zylinder('metall_dunkel', 2.2, 2.2, 0.15, (0, -5.27, 0), AX_Y, seg=24)
    for i in range(4):
        a = PI / 4 + PI / 2 * i; c, s_ = math.cos(a), math.sin(a)
        b.stab('metall_dunkel', (c * 1.3, -4.2, s_ * 1.3), (c * 9.0, -2.1, s_ * 9.0), 0.22, 8)
        b.stab('metall_dunkel', (c * 1.3, -2.0, s_ * 1.3), (c * 4.0, -2.1, s_ * 4.0), 0.18, 8)
    for i in range(3):
        a = PI / 3 + 2 * PI / 3 * i
        b.stab('lack_gelb', (math.cos(a) * 1.62, -1.6, math.sin(a) * 1.62), (math.cos(a) * 1.62, -4.4, math.sin(a) * 1.62), 0.11, 8)   # Leitungen
    b.kugel('leucht_bernstein', 0.18, (1.45, -5.0, 0), seg=8)

# Lukenring des Lifts: Rahmen um die Hubplattform (halbe Breite 6,21 wie bei Pads der Größe 40), station.js skaliert gleichmäßig
def luke(b):
    H = 6.208; w = 0.8; m = H + 0.55
    for seite in range(4):
        rot = (0, PI / 2 * seite, 0); c, s_ = math.cos(PI / 2 * seite), math.sin(PI / 2 * seite)
        p = (s_ * m, 0.03, c * m)
        b.kasten('metall_dunkel', (2 * m + w, 0.06, w), p, rot, fase=0.02)
        p2 = (s_ * (H + 0.17), 0.045, c * (H + 0.17))
        b.kasten('warn', (2 * H + 0.3, 0.05, 0.22), p2, rot, fase=0)
        for t in (-0.62, 0.0, 0.62):                                                                 # Scharniere und Zylinder
            q = (s_ * (m + 0.05) + c * t * H, 0.07, c * (m + 0.05) - s_ * t * H)
            b.kasten('metall_dunkel', (1.2, 0.12, 0.5), q, rot, fase=0.03)
    for sx in (-1, 1):
        for sz in (-1, 1): b.kasten('warn', (1.0, 0.08, 1.0), (sx * m, 0.04, sz * m), fase=0.03)

# Container 4,6 × 2,6 × 6,2 (x, y, z), Boden bei y = 0; die Farbe setzt station.js je Stück
def container(b):
    W, H, L = 4.6, 2.6, 6.2
    b.kasten('container_weiss', (W - 0.16, H - 0.16, L - 0.16), (0, H / 2, 0), fase=0.02)
    n = 12
    for i in range(n):                                                                               # Sicken an den Längsseiten
        z = -L / 2 + 0.45 + (L - 0.9) * (i + 0.5) / n
        for sx in (-1, 1): b.kasten('container_weiss', (0.08, H - 0.42, 0.2), (sx * (W / 2 - 0.08), H / 2, z), fase=0)
    for i in range(6): b.kasten('container_weiss', (W - 0.5, 0.05, 0.4), (0, H - 0.07, -L / 2 + 0.7 + i * (L - 1.4) / 5), fase=0)
    # Rahmen und Eckbeschläge
    for sx in (-1, 1):
        for sy in (0, 1): b.kasten('metall_dunkel', (0.16, 0.16, L), (sx * (W / 2 - 0.08), 0.08 + sy * (H - 0.16), 0), fase=0)
        for sz in (-1, 1): b.kasten('metall_dunkel', (0.16, H, 0.16), (sx * (W / 2 - 0.08), H / 2, sz * (L / 2 - 0.08)), fase=0)
    for sz in (-1, 1):
        for sy in (0, 1): b.kasten('metall_dunkel', (W, 0.16, 0.16), (0, 0.08 + sy * (H - 0.16), sz * (L / 2 - 0.08)), fase=0)
    for sx in (-1, 1):
        for sy in (0, 1):
            for sz in (-1, 1): b.kasten('metall_dunkel', (0.24, 0.24, 0.24), (sx * (W / 2 - 0.1), 0.1 + sy * (H - 0.2), sz * (L / 2 - 0.1)), fase=0)
    # Türen an der Stirnseite (+z): zwei Flügel, Verriegelungsstangen, Griffe
    for sx in (-1, 1):
        b.kasten('container_weiss', (W / 2 - 0.22, H - 0.4, 0.06), (sx * (W / 4 - 0.02), H / 2, L / 2 - 0.04), fase=0.02)
        for k in (0.3, 0.75):
            x = sx * W / 2 * k
            b.zylinder('metall_dunkel', 0.035, 0.035, H - 0.5, (x, H / 2, L / 2 + 0.03), AX_Y, seg=5, deckel=False)
            b.kasten('metall_dunkel', (0.2, 0.06, 0.08), (x + 0.1, H * 0.45, L / 2 + 0.06), fase=0)
        for y in (0.6, H - 0.6): b.kasten('metall_dunkel', (0.3, 0.12, 0.06), (sx * 0.12, y, L / 2 + 0.03), fase=0)   # Scharniere
    b.kasten('metall_dunkel', (0.05, H - 0.4, 0.04), (0, H / 2, L / 2), fase=0)                                               # Mittelfuge
    b.kasten('metall_dunkel', (W - 0.3, 0.06, 0.9), (0, H - 0.02, -L / 2 + 0.6), fase=0.02)                                    # Ladeluke oben

TEILE = [('KRAN', 'st-kran', kran, 0.6), ('ANTENNE', 'st-antenne', antenne, 0.8), ('TRIEBWERK', 'st-triebwerk', triebwerk, 3.0),
         ('KNOTEN', 'st-knoten', knoten, 2.5), ('MODUL', 'st-modul', modul, 2.0),
         ('RING', 'st-ring', ringstueck, 2.0), ('SPEICHE', 'st-speiche', speiche, 1.2), ('MAST', 'st-mast', mast, 1.2), ('PORT', 'st-port', port, 1.5),
         ('PAD', 'st-pad', pad, 2.0), ('LUKE', 'st-luke', luke, 0.6), ('CONTAINER', 'st-container', container, 0.8)]
nur = os.environ.get('NUR')
B.leeren()
for name, datei, fn, abstand in TEILE:
    if nur and datei not in nur.split(','): continue
    l0, l1, l2 = B.stufen_bauen(name, fn, abstand=abstand, proben=int(os.environ.get('AO_PROBEN', '32')))
    print('DREIECKE', datei, B.dreiecke(l0), B.dreiecke(l1), B.dreiecke(l2), 'MATERIALIEN', len(l0.data.materials))
    B.exportieren(os.path.join(os.path.abspath(ordner), datei + '.glb'), [l0, l1, l2])
print('FERTIG')
