# Astro räumt auf – Müllfrachter MF-40 (Teil 4, Schritt T4-3)
# Aufruf: blender -b -P Astro/werkstatt/mf40.py -- Astro/modelle/mf40.glb
# Maße nach Bauplan (konzept/18): 56 m lang, 16,4 m breit, 11,2 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Aufbau: Kommando-Sektion vorn mit Saugdüse darunter, Kiel mit 24 Containern (6 × 2 × 2) in Magnet-Halteschienen,
# Gittermast-Träger oben mit zwei Gitterkränen, Heckblock mit vier Schwerlast-Triebwerken, Docking-Schleuse an der Seite.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from mathutils import Vector

ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mf40.glb'
B.leeren()
def bauen(b):
    PI = math.pi

    def profil(w, oben, unten, c):
        return [(w, unten + c), (w, oben - c), (w - c, oben), (-(w - c), oben), (-w, oben - c), (-w, unten + c), (-(w - c), unten), (w - c, unten)]

    def scheiben(yc, zc, winkel, breiten, hoehe):
        nv = Vector((0, -math.sin(winkel), math.cos(winkel)))
        for x, w in breiten:
            r = [(-w / 2, -hoehe / 2), (w / 2, -hoehe / 2), (w / 2, hoehe / 2), (-w / 2, hoehe / 2)]
            b.platte('innen', r, 0.04, (x, yc, zc), (winkel, 0, 0), fase=0)
            b.platte('glas_kanzel', r, 0.03, tuple(Vector((x, yc, zc)) + nv * 0.06), (winkel, 0, 0), fase=0)
            for dx in (-w / 2 - 0.07, w / 2 + 0.07):
                b.platte('metall_dunkel', [(-0.08, -hoehe / 2 - 0.1), (0.08, -hoehe / 2 - 0.1), (0.08, hoehe / 2 + 0.1), (-0.08, hoehe / 2 + 0.1)], 0.12, tuple(Vector((x + dx, yc, zc)) + nv * 0.08), (winkel, 0, 0), fase=0.02)

    # ---------- Kommando-Sektion ----------
    KS = [(16.4, 3.9, 8.5, 1.5, .95), (22.4, 3.9, 8.5, 1.5, .95), (24.4, 3.7, 7.9, 1.65, .9), (26.3, 3.15, 6.2, 2.0, .8), (27.3, 2.6, 4.9, 2.4, .6)]
    def kommando_farbe(m, n):
        if n.y < -0.5 or (abs(n.x) > 0.6 and m.y < 3.4): return 'rumpf_grau'
        if abs(n.x) > 0.3 and n.y > 0.3 and 17.0 < m.z < 19.5: return 'lack_gelb'
        return None
    b.rumpf('rumpf_weiss', [(z, profil(w, o, u, c)) for z, w, o, u, c in KS], fuge=0.04, tiefe=0.025, fase=0.05, farbe=kommando_farbe)
    scheiben(7.05, 25.35, -math.asin(1.7 / math.hypot(1.7, 1.9)), [(-1.6, 1.4), (0, 1.5), (1.6, 1.4)], 1.4)
    scheiben(8.22, 23.4, -math.asin(2.0 / math.hypot(2.0, 0.6)), [(-1.3, 1.2), (1.3, 1.2)], 1.1)
    for x in (-1.6, 0, 1.6): b.kasten('leucht_anzeige', (0.9, 0.5, 0.02), (x, 6.3, 25.3), (-0.75, 0, 0), fase=0)
    for s in (-1, 1):
        X = s * 3.92
        for z in (20.2, 21.6): b.kasten('innen', (0.04, 0.8, 1.1), (X, 6.9, z), fase=0); b.kasten('glas_kanzel', (0.03, 0.8, 1.1), (X + s * 0.04, 6.9, z), fase=0)
        b.kasten('metall_dunkel', (0.1, 0.12, 3.0), (X + s * 0.05, 7.38, 20.9), fase=0.02); b.kasten('metall_dunkel', (0.1, 0.12, 3.0), (X + s * 0.05, 6.42, 20.9), fase=0.02)
        b.schrift('lack_orange', 'MF-40', 0.75, (X + s * 0.02, 5.2, 21.0), (s, 0, 0), (0, 0, -s))
        b.schrift('metall_dunkel', 'LUXX', 0.45, (X + s * 0.02, 4.2, 21.0), (s, 0, 0), (0, 0, -s))
        b.kasten('warn', (0.08, 0.3, 5.8), (X + s * 0.02, 2.95, 19.6), fase=0)
        # Seitengondeln unten, Docking-Schleuse
        b.kasten('rumpf_grau', (1.1, 2.4, 4.6), (s * 4.4, 3.3, 22.0), fase=0.15)
        b.gitter((s * 4.96, 3.4, 22.0), 2.4, 1.2, (s, 0, 0), 6)
        b.ring('metall_dunkel', 1.0, 0.16, (X + s * 0.15, 5.3, 17.6), (0, PI / 2, 0), seg=32, segr=8)
        b.ring('lack_gelb', 1.18, 0.06, (X + s * 0.2, 5.3, 17.6), (0, PI / 2, 0), seg=32, segr=6)
        b.zylinder('rumpf_grau', 0.9, 0.9, 0.1, (X + s * 0.08, 5.3, 17.6), (0, PI / 2, 0), seg=32)
        b.kasten('leucht_gruen', (0.05, 0.12, 0.5), (X + s * 0.25, 6.6, 17.6), fase=0)
        b.steuerduesen((s * 3.5, 8.2, 26.0), [(s, 0, 0), (0, 1, 0)])
        b.steuerduesen((s * 3.5, 1.9, 26.0), [(s, 0, 0), (0, -1, 0)])
    b.kasten('rumpf_grau', (5.4, 0.35, 5.0), (0, 8.62, 19.8), fase=0.1)
    b.gitter((0, 8.82, 19.4), 2.2, 2.0, (0, 1, 0), 8)
    b.kugel('metall_dunkel', 0.45, (1.8, 8.5, 21.6), halb=True, seg=18)
    b.antenne((-1.8, 8.5, 21.2), 1.4)
    b.antenne((2.6, 8.5, 18.0), 0.8)
    b.zylinder('metall_dunkel', 0.05, 0.05, 2.2, (-2.6, 9.3, 18.4), (PI / 2, 0, 0), seg=8)
    # Saugdüse unter dem Bug
    YD = 2.55
    b.drehkoerper('rumpf_grau', [(1.2, 25.6), (1.35, 26.2), (1.65, 27.0), (1.85, 27.7), (1.86, 27.95), (1.72, 28.0), (1.62, 27.6), (1.35, 26.9), (1.05, 26.3)], (0, YD, 0), seg=44)
    b.ring('metall_dunkel', 1.9, 0.14, (0, YD, 27.8), seg=48, segr=10)
    for i in range(10):
        a = (i + 0.5) / 10 * 2 * PI
        b.kasten('lack_gelb', (0.35, 0.28, 0.6), (math.cos(a) * 2.05, YD + math.sin(a) * 2.05, 27.5), (0, 0, a), fase=0.05)
    b.zylinder('leucht_kern', 1.05, 1.05, 0.02, (0, YD, 26.35), seg=36)
    b.ring('leucht_kern', 1.45, 0.04, (0, YD, 27.4), seg=44, segr=6)
    b.drehkoerper('warn', [(1.36, 25.55), (1.38, 25.8)], (0, YD, 0), seg=44)
    for s in (-1, 1):
        b.kasten('metall_dunkel', (0.6, 0.5, 0.5), (s * 2.0, 4.4, 27.35), fase=0.08)
        b.zylinder('leucht_licht', 0.2, 0.2, 0.02, (s * 2.0, 4.4, 27.61), seg=18)

    # ---------- Kiel, Container, Halteschienen ----------
    Z0, Z1 = -18.6, 17.0
    b.kasten('metall_dunkel', (5.0, 1.0, Z1 - Z0), (0, 1.95, (Z0 + Z1) / 2), fase=0.12)
    for z in range(-18, 17, 3): b.kasten('rumpf_grau', (5.4, 0.3, 0.35), (0, 1.5, z), fase=0.05)
    for s in (-1, 1):
        for y in (2.45, 7.85): b.kasten('lack_gelb', (0.3, 0.32, Z1 - Z0), (s * 2.95, y, (Z0 + Z1) / 2), fase=0.05)
        for z in range(-17, 17, 4): b.kasten('metall_dunkel', (0.22, 5.6, 0.25), (s * 3.0, 5.15, z + 0.5), fase=0.03)
    FARBEN = ['container_blau', 'container_orange', 'container_weiss', 'container_grau', 'container_orange', 'container_blau']
    i = 0
    for seg in range(6):
        z = -15.55 + seg * 6.1
        for s in (-1, 1):
            for ly in (0, 1):
                x, y = s * 1.45, 3.8 + ly * 2.7
                m = FARBEN[(i + seg) % len(FARBEN)]; i += 1
                b.kasten(m, (2.7, 2.6, 5.9), (x, y, z), fase=0.04)
                for dx in (-1.3, 1.3):
                    for dz in (-2.9, 2.9): b.kasten('metall_dunkel', (0.14, 2.66, 0.14), (x + dx, y, z + dz), fase=0.02)
                for dy in (-1.25, 1.25): b.kasten('metall_dunkel', (2.72, 0.12, 5.92), (x, y + dy, z), fase=0.02)
                for dx in (-0.5, 0.5): b.kasten('metall_blank', (0.05, 2.2, 0.05), (x + dx, y, z + 2.97), fase=0)
    # Gittermast-Träger oben
    TY0, TY1 = 8.25, 9.95
    for s in (-1, 1):
        for y in (TY0, TY1): b.kasten('metall_dunkel', (0.32, 0.32, Z1 - Z0 + 0.6), (s * 1.3, y, (Z0 + Z1) / 2), fase=0.04)
    zs = [Z0 + k * (Z1 - Z0) / 14 for k in range(15)]
    for k, z in enumerate(zs):
        for s in (-1, 1): b.kasten('metall_dunkel', (0.22, TY1 - TY0, 0.22), (s * 1.3, (TY0 + TY1) / 2, z), fase=0.02)
        b.kasten('metall_dunkel', (2.8, 0.2, 0.2), (0, TY1, z), fase=0.02)
        if k < 14:
            zn = zs[k + 1]
            for s in (-1, 1): b.stab('metall_blank', (s * 1.3, TY0, z), (s * 1.3, TY1, zn), 0.07, 6)
            b.stab('metall_blank', (-1.3, TY1, z), (1.3, TY1, zn), 0.06, 6); b.stab('metall_blank', (1.3, TY1, z), (-1.3, TY1, zn), 0.06, 6)
    # Gitterkräne
    def kran(z, s):
        x0 = s * 1.3
        b.zylinder('lack_gelb', 0.55, 0.55, 0.35, (x0, TY1 + 0.28, z), (PI / 2, 0, 0), seg=20)
        b.kasten('lack_gelb', (0.7, 0.6, 0.8), (x0, TY1 + 0.75, z), fase=0.08)
        b.kasten('innen', (0.5, 0.3, 0.05), (x0, TY1 + 0.85, z + 0.42), fase=0)
        top = Vector((x0, 11.05, z)); spitze = Vector((s * 6.8, 10.7, z + 2.2))
        for dz in (-0.18, 0.18):
            b.stab('lack_gelb', (x0, TY1 + 1.0, z + dz), (spitze.x, spitze.y - 0.15, spitze.z + dz), 0.07, 6)
            b.stab('lack_gelb', (x0, 11.05, z + dz), (spitze.x, spitze.y + 0.1, spitze.z + dz), 0.06, 6)
        for k in range(6):
            t0, t1 = k / 6, (k + 1) / 6
            a = Vector((x0, TY1 + 1.0, z)).lerp(Vector((spitze.x, spitze.y - 0.15, spitze.z)), t0); c = top.lerp(spitze, t1)
            b.stab('lack_gelb', tuple(a), tuple(c), 0.04, 5)
        b.stab('metall_blank', tuple(spitze), tuple(spitze - Vector((0, 2.6, 0))), 0.025, 5)
        b.kasten('lack_gelb', (0.3, 0.35, 0.3), tuple(spitze - Vector((0, 2.75, 0))), fase=0.04)
        b.kugel('leucht_bernstein', 0.09, tuple(spitze + Vector((0, 0.18, 0))), seg=8)
    kran(8.5, 1); kran(-7.0, -1)
    # Fahrwerk
    for z in (-14.0, 0.0, 13.0):
        for s in (-1, 1):
            b.kasten('metall_dunkel', (0.6, 0.5, 0.8), (s * 2.0, 1.25, z), fase=0.08)
            b.stab('metall_blank', (s * 2.0, 1.2, z), (s * 2.4, 0.2, z), 0.14, 10)
            b.kasten('gummi', (1.2, 0.2, 1.5), (s * 2.45, 0.1, z), fase=0.05)

    # ---------- Heckblock und vier Schwerlast-Triebwerke ----------
    HS = [(-24.0, 3.3, 8.4, 2.2, .9), (-23.3, 3.6, 8.8, 1.8, 1.0), (-19.2, 3.6, 8.8, 1.8, 1.0), (-18.4, 3.4, 8.5, 2.0, .9)]
    b.rumpf('rumpf_weiss', [(z, profil(w, o, u, c)) for z, w, o, u, c in HS], fuge=0.04, tiefe=0.025, fase=0.05,
            farbe=lambda m, n: 'rumpf_grau' if (n.y < -0.5 or abs(n.z) > 0.7) else ('lack_gelb' if n.y > 0.9 else None))
    b.ring('metall_dunkel', 1.3, 0.15, (0, 5.3, -24.05), seg=40, segr=8)
    b.zylinder('rumpf_grau', 1.2, 1.2, 0.12, (0, 5.3, -24.05), seg=40)
    b.kasten('warn', (7.3, 0.3, 0.1), (0, 7.5, -24.0), fase=0)
    b.gitter((0, 8.82, -21.2), 3.0, 2.6, (0, 1, 0), 9)
    for s in (-1, 1):
        for ly, YG in enumerate((3.2, 7.6)):
            X, ZG, F = s * 6.35, -22.75, 1.95
            prof = [(0.72, -2.1), (0.8, -1.85), (0.88, -1.4), (0.9, -0.6), (0.91, 1.3), (0.9, 1.85), (0.85, 2.3), (0.76, 2.42), (0.7, 2.36), (0.69, 2.05)]
            b.drehkoerper('rumpf_weiss', [(r * F, z * F) for r, z in prof], (X, YG, ZG), seg=40)
            b.drehkoerper('metall_dunkel', [(0.72 * F, -2.1 * F), (0.66 * F, -2.4 * F), (0.7 * F, -2.6 * F), (0.63 * F, -2.65 * F), (0.55 * F, -2.4 * F), (0.5 * F, -2.2 * F)], (X, YG, ZG), seg=36)
            b.zylinder('leucht_duese', 0.54 * F, 0.54 * F, 0.02, (X, YG, ZG - 2.18 * F), seg=32)
            b.ring('leucht_duese', 0.5 * F, 0.04, (X, YG, ZG - 2.55 * F), seg=36, segr=6)
            b.zylinder('metall_dunkel', 0.15, 0.4, 0.6, (X, YG, ZG - 2.35 * F), (PI, 0, 0), seg=16)
            for zz, m in ((-0.9, 'lack_gelb'), (0.2, 'metall_dunkel'), (1.2, 'metall_dunkel')): b.ring(m, 0.915 * F, 0.07, (X, YG, ZG + zz * F), seg=40, segr=6)
            b.zylinder('metall_dunkel', 0.7 * F, 0.7 * F, 0.04, (X, YG, ZG + 1.95 * F), seg=36)
            b.zylinder('metall_blank', 0.45, 0.1, 0.7, (X, YG, ZG + 2.3 * F), seg=16)
            for k in range(16):
                a = k / 16 * 2 * PI
                b.kasten('metall_blank', (0.12, 0.75, 0.02), (X + math.cos(a) * 0.82, YG + math.sin(a) * 0.82, ZG + 2.1 * F), (0.45, 0, a + PI / 2), fase=0)
            b.luke((X + s * 0.92 * F, YG, ZG - 0.4), 0.8, 0.9, (s, 0, 0))
            b.kasten('rumpf_grau', (abs(X) - 1.6 - 3.4, 1.0, 2.2), (s * (abs(X) - 1.6 + 3.4) / 2, YG, ZG + 0.6), fase=0.1)
            b.kasten('warn', (abs(X) - 1.6 - 3.4, 0.25, 2.22), (s * (abs(X) - 1.6 + 3.4) / 2, YG + 0.4, ZG + 0.6), fase=0)
            if ly == 0: b.kugel('leucht_gruen' if s > 0 else 'leucht_rot', 0.14, (X + s * (0.93 * F + 0.1), YG, ZG + 1.6), seg=10)
            else: b.kugel('leucht_licht', 0.1, (X, YG + 0.93 * F + 0.08, ZG - 2.4), seg=8)

lod0, lod1, lod2 = B.stufen_bauen('MF40', bauen, abstand=2.5, proben=int(os.environ.get('AO_PROBEN', '40')))
ob = lod0
bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
print('MASSE Blender x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[1], mx[1], mn[2], mx[2]))
print('DREIECKE', B.dreiecke(ob), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(ob.data.materials))
B.exportieren(os.path.abspath(ziel), [ob, lod1, lod2])
print('FERTIG', ziel)
