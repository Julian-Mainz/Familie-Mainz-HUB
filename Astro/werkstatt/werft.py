# Astro räumt auf – Nordstern-Werft (Teil 12): zweite Station, ein Stern mit fünf Armen, in der Mitte die Kuppelhalle von Händler Biber.
# Aufruf: NUR=A blender -b -P Astro/werkstatt/werft.py -- Astro/modelle/werft.glb        (Station von außen)
#         NUR=HB blender -b -P Astro/werkstatt/werft.py -- Astro/modelle/werft-halle.glb  (Kuppelhalle und Biber, lädt erst in der Nähe)
# Achsen wie im Spiel, y = 0 ist das Deck. Arm i ist um 72° · i um die Hochachse gedreht und zeigt im eigenen Rahmen nach +z (Schiffsmitte bei z = 62).
# Objekte: AUSSEN_LOD0..2, HALLE (Boden, Tresen, Möbel, Licht in den Eckfarben) und die Teile von Biber (Ursprung im Gelenk, js/werft.js setzt sie zusammen).
# Maße der Arme, Tore und Hindernisse stehen noch einmal in js/daten/werft.js.
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, innenausbau as I, libelle, skorpion, wal
from innenausbau import WARM, KALT, TUERKIS, BERNSTEIN
from nordstern import *
from werftteile import *
C = 'container_mittel'
B.MATERIALIEN['haut_braun'] = ((.17, .075, .03), .5, .12, None, 0)

def gedreht(b, bau, grad, *rest):                    # Teil im Armrahmen bauen und um die Hochachse drehen
    t = B.Bau('t', b.stufe); bau(t, *rest); setzen(b, t, Matrix.Rotation(math.radians(grad), 4, 'Y'))
def decke(b, mat, pts, dick, y, fase=.12): b.platte(mat, [(x, -z) for x, z in pts][::-1], dick, (0, y - dick / 2, 0), LIEGE, fase=fase)
def spiegel(r): return r + [(-x, z) for x, z in reversed(r)]
ARM = [(7.5, 20), (17, 47), (17.5, 74), (9, 101), (2.2, 112)]            # halbe Breite, Abstand von der Mitte
SCHILD = ['BESUCHER', 'DOCK 1  LIBELLE', 'DOCK 2  SKORPION', 'DOCK 3  WAL', 'BAUDOCK']
def rand(t): return [(max(.2, x - t), z - (t if i == len(ARM) - 1 else 0) * 1.4) for i, (x, z) in enumerate(ARM)]
def breit(z):
    for (x0, z0), (x1, z1) in zip(ARM, ARM[1:]):
        if z0 <= z <= z1: return x0 + (x1 - x0) * (z - z0) / (z1 - z0)
    return 0

# ---------- Schiffe im Bau: Spanten, Längsträger, erste Platten und ein Gerüst ----------
def rohbau(b, RUMPF, kanten, schritt, platten, dick, versatz=62):
    if b.stufe: schritt *= 1.6 if b.stufe == 1 else 3; kanten = kanten[::b.stufe]
    F = S.Form([(z + versatz, r) for z, r in RUMPF]); z0, z1 = RUMPF[0][0] + versatz, RUMPF[-1][0] + versatz; n = len(RUMPF[0][1]); ns = max(2, round((z1 - z0) / schritt)); zz = [z0 + (z1 - z0) * i / ns for i in range(ns + 1)]
    for z in zz:
        for k in range(n): b.stab(M, F.punkt(k, z), F.punkt((k + 1) % n, z), dick, 6)
    for k in kanten:
        for a, c in zip(zz, zz[1:]): b.stab(D if k % 2 else M, F.punkt(k, a), F.punkt(k, c), dick * .8, 6)
    for k, a, c, m in platten: S.platte(b, m, F, k, k + 1, a + versatz, c + versatz, dick=.1, luft=.04)
    return F
def geruest(b, x, z0, z1, hoch, felder):
    if b.stufe > 1: return
    for s in (-1, 1):
        for i in range(felder + 1):
            z = z0 + (z1 - z0) * i / felder
            for q in (x, x + 1.5): b.stab(O if i % 2 else 'metall_blank', (s * q, 0, z), (s * q, hoch, z), .07, 6)
            for y in range(3, int(hoch) + 1, 3): b.stab('metall_blank', (s * x, y, z), (s * (x + 1.5), y, z), .05, 6)
        for y in range(3, int(hoch) + 1, 3): b.kasten(C, (1.4, .08, z1 - z0), (s * (x + .75), y, (z0 + z1) / 2), fase=0); b.stab(O, (s * (x + 1.5), y + 1, z0), (s * (x + 1.5), y + 1, z1), .045, 6)
        for i in range(0, felder, 2): a, c = z0 + (z1 - z0) * i / felder, z0 + (z1 - z0) * (i + 1) / felder; b.stab('metall_blank', (s * (x + 1.5), 0, a), (s * (x + 1.5), hoch, c), .045, 6)
def kran(b, z, x_, hoch=17, last=9.4):
    if not b.stufe: kranteile(b, z, x_, hoch, last)
    for s in (-1, 1): S.traeger(b, O, (s * 15.6, 0, z), (s * 13.5, hoch, z), (1.2, 1.6), (1.0, 1.2), quer=(0, 0, 1)); b.kasten(D, (2.4, 1.0, 3), (s * 15.6, .5, z), fase=.15)
    S.traeger(b, O, (-14, hoch, z), (14, hoch, z), (1.4, 1.8), quer=(0, 0, 1)); b.kasten(D, (2.2, 1.6, 2.4), (x_, hoch - 1.4, z), fase=.2); b.stab('metall_blank', (x_, hoch - 2, z), (x_, last, z), .1, 6); b.kasten('leucht_bernstein', (.5, .3, .5), (0, hoch + 1.1, z), fase=0); b.kasten(D, (.8, .5, .8), (x_, last, z), fase=.08)

# ---------- Arm mit Dock ----------
def arm(b, i):
    decke(b, D, spiegel(ARM), .9, 0); decke(b, M, spiegel(rand(.7)), 1.3, -.9, .2)
    b.platte(H, [(20, -1.5), (108, -1.5), (108, -2.4), (60, -5.5), (24, -13), (20, -13)], 2.2, (0, 0, 0), (0, -PI / 2, 0), fase=.25)     # Unterkiel
    for z, w, h in ((34, 11, 6), (47, 15.5, 4.8), (61, 15.8, 4.0), (75, 15.6, 3.2), (89, 11.5, 2.4)): b.platte(P if z in (47, 75) else M, spiegel([(1, -2 - h), (w, -2.1)]), 1.2, (0, 0, z), fase=.12)
    for s in (-1, 1):
        q = [Vector((s * x, 0, z)) for x, z in ARM]
        for a, c in zip(q, q[1:]):
            n = max(2, int((c - a).length / 6.5)); b.stab(T, a + Vector((s * .3, -.12, 0)), c + Vector((s * .3, -.12, 0)), .035 if not b.stufe else .08, 6)
            if b.stufe > 1: n = 2
            if not b.stufe: kabelkanal(b, a, c, s)
            for j in range(n): S.traeger(b, [H, H, P][j % 3], a.lerp(c, (j + .04) / n) + Vector((0, -.75, 0)), a.lerp(c, (j + .96) / n) + Vector((0, -.75, 0)), (1.9, .55), quer=(0, 1, 0), fase=.1); kantenlicht(b, a.lerp(c, (j + .5) / n) + Vector((-s * .98, 0, 0)))
        # Geländer am schmalen Hals des Arms
        g = [(s * (breit(z) - .9), z) for z in (25.6, 30, 34.5, 39, 43.5)]
        if b.stufe: g = []
        for (x0, z0), (x1, z1) in zip(g, g[1:]):
            for y in (.55, 1.08): b.stab(H if y > 1 else M, (x0, y, z0), (x1, y, z1), .05 if y > 1 else .03, 8)
            b.stab(T, (x0, 1.0, z0), (x1, 1.0, z1), .018, 6)
        for x, z in g: b.zylinder(M, .07, .05, 1.08, (x, .54, z), LIEGE, 10)
    if b.stufe < 2: decksplatten(b, breit, lambda x, z: not 13.3 < math.hypot(x, z - 62) < 17.2)
    if not b.stufe: padzeichen(b)
    b.drehkoerper(D, [(15.36, 0), (15.76, 0), (15.76, .032), (15.36, .032)], (0, .015, 62), LIEGE, 90); b.drehkoerper(T, [(15.5, 0), (15.62, 0), (15.62, .04), (15.5, .04)], (0, .015, 62), LIEGE, 90)
    for j in range(24 if b.stufe < 2 else 0): a = j / 24 * 2 * PI; b.kasten('warn' if j % 2 else O, (.5, .04, 1.7), (math.sin(a) * 14.4, .03, 62 + math.cos(a) * 14.4), (0, a + PI / 2, 0), fase=0)
    for z in range(27, 46, 3): leitlinie(b, T, 0, z, 1.5)
    b.schrift(H, SCHILD[i].split('  ')[-1] if i else 'BESUCHER', 3.0, (0, .05, 86), (0, 1, 0), (-1, 0, 0), fett=True)
    b.zylinder(H, .5, .35, 7, (0, 3.5, 109), LIEGE, 14); leuchtfeuer(b, 109)
    for s in (-1, 1):
        for z in (44, 80): x = 16.4 if z < 60 else 14.4; b.zylinder(D, .16, .1, 6, (s * x, 3, z), LIEGE, 10); mast(b, s, x, z)
    if i < 4:                            # Tafel am Dock (der Bildschirm kommt aus dem Spiel), Blick zum Tor
        for s in (-1, 1): b.kasten(M, (.16, 1.1, .3), (-5.5 + s * 1.2, .55, 40), fase=.03)
        b.kasten(D, (3.3, 2.1, .22), (-5.5, 1.95, 40.1), fase=.05); b.kasten(H, (3.5, .16, .4), (-5.5, 3.06, 40.05), fase=.04); b.kasten(T, (3.0, .03, .03), (-5.5, 2.965, 39.88), fase=0); b.kasten(M, (3.5, .1, .4), (-5.5, .92, 40.05), fase=.03); b.kasten(O, (.5, .11, .41), (-6.9, .92, 40.05), fase=.02)
        if not b.stufe: wandtafel(b, an_wand(-5.5, 1.95, 40.21, 0), 3.1, 1.9, M, 'l')
    if i == 0: kisten(b, 9.5, 41, 3)
    if i == 1:
        for s in (-1, 1): b.kasten(M, (1.4, .8, 2.6), (s * 13.2, .4, 52), fase=.08); b.kasten('leucht_licht', (.9, .1, 2.0), (s * 12.9, .86, 52), (0, 0, s * .5), fase=0)      # Bodenstrahler
    if i == 2:
        for x, z in ((15.2, 59.5), (-15.2, 65)): s = 1 if x > 0 else -1; b.kasten(M, (1.4, .8, 2.6), (x, .4, z), fase=.08); b.kasten('leucht_licht', (.9, .1, 2.0), (x - s * .3, .86, z), (0, 0, s * .5), fase=0)      # Bodenstrahler
        kisten(b, -12.5, 45, 1); kisten(b, 9.8, 47, 5)
    if i == 3:                           # Wal im Bau: ein riesiges Gerippe
        rohbau(b, wal.RUMPF, (0, 2, 4, 6, 8, 10, 12, 14), 3.1, [(1, -8, -2, H), (2, -8, 4, H), (3, -5, 4, H), (4, -8, 1, H), (5, -5, 1, H), (0, -8, 7, P), (8, -2, 10, P), (7, 4, 10, H), (6, 7, 13, H), (12, -12, 16, M), (11, -8, 16, M)], .24)
        for s in (-1, 1): fk = (((s * .8, 8.2, 42), (s * .8, 8.2, 36.6)), ((s * 9.6, 9.2, 36.6), (s * 9.2, 9.2, 33.8)), 1.5, .5, (0, 1, 0)); S.fluegel(b, M, *fk); S.fluegel(b, H, *fk, spanne=(.12, .5), tiefe=(.04, .42), auf=.06)
        geruest(b, 9.9, 50, 84, 12, 8); kisten(b, -13, 45, 2)
        for z in (52, 66, 80): b.kasten(D, (9, 1.5, 1.4), (0, .75, z), fase=.12)
        kran(b, 58, 3.5, 19, 15.4); 
    if i == 4:                           # Baudock: Kiel eines neuen Tiers unter Planen, Ersatzteile, zwei Portalkräne
        kran(b, 50, 4); kran(b, 74, -3)
        S.traeger(b, M, (0, 1.6, 46), (0, 1.6, 80), (1.2, .9), quer=(1, 0, 0), fase=.08)
        for z in range(48, 80, 6): b.kasten(D, (4, 1.1, .8), (0, .55, z), fase=.08); [b.stab(M, (s * .5, 1.6, z), (s * 3.6, 4.2, z), .2, 6) for s in (-1, 1)]; [b.stab(M, (s * 3.6, 4.2, z), (s * 2.6, 7.4, z), .16, 6) for s in (-1, 1)]
        for q, z, m in ((-9.5, 58, H), (-9.5, 61, P), (-9.5, 64, H), (9.5, 60, O), (9.5, 64, H)): [b.kasten(m if j % 2 else M, (4.4, .22, 2.4), (q, .3 + j * .34, z), (0, .03 * j, 0), fase=.03) for j in range(4)]
        kisten(b, 8.5, 45, 4); b.drehkoerper(H, [(1.7, 0), (1.9, .4), (1.9, 2.2), (1.2, 2.9), (1.0, 2.9), (1.5, 0)], (-10, .1, 71), LIEGE, 28); b.drehkoerper(H, [(1.7, 0), (1.9, .4), (1.9, 2.2), (1.2, 2.9), (1.0, 2.9), (1.5, 0)], (-10, .1, 75.4), LIEGE, 28)

# ---------- Nabe, Hallenwand, Kuppel ----------
R_KUPPEL, HOCH = 20.8, .72
def kp(e, a): return Vector((math.cos(e) * math.sin(a) * R_KUPPEL, 3.7 + math.sin(e) * R_KUPPEL * HOCH, math.cos(e) * math.cos(a) * R_KUPPEL))
ES = [PI / 2 * t / 14 for t in range(13)]
# Tore: fünf zu den Armen, eins zum Fährdock zwischen Arm 0 und 1; halbe lichte Breite 2,7 m, Höhe 3,7 m
TORE = [0, 36, 72, 144, 216, 288]
def feld_rund(b, m, r0, y0, r1, y1, n, luft=.05, auf=.18):
    p = lambda r, y, a: Vector((math.sin(a) * (r + auf * .8), y, math.cos(a) * (r + auf * .8)))
    for j in range(n):
        a0, a1 = 2 * PI * (j + luft) / n, 2 * PI * (j + 1 - luft) / n; bm = bmesh.new(); S._netz(bm, [[p(r0 + (r1 - r0) * t, y0 + (y1 - y0) * t, a0 + (a1 - a0) * i / 3) for i in range(4)] for t in (.03, .97)]); r = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)) if b.stufe < 2 else dict(geom=[])
        for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]: v.co -= Vector((v.co.x, 0, v.co.z)).normalized() * auf * 2
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); (b.kanten_fasen(bm, .05, 40) if not b.stufe else None); b._rein(m[j % len(m)], bm)
def bauen(b):
    b.drehkoerper(D, [(24, 0), (25.2, 0), (25.2, -3.2), (27.4, -4.2), (27.4, -9), (24.5, -11.5), (24.5, -13), (19, -18), (13, -23), (9.5, -30), (9.5, -33), (7, -36), (5, -50), (2.2, -66), (.3, -78)], (0, 0, 0), LIEGE, 80, False, True)
    feld_rund(b, [H, H, H, P], 27.4, -4.4, 27.4, -8.8, 40); feld_rund(b, [M, H, M], 24.5, -13, 19, -18, 30); feld_rund(b, [H, P, H], 19, -18, 13, -23, 24); feld_rund(b, [H, H, O, H], 9.5, -30, 9.5, -33, 16); feld_rund(b, [H, P], 7, -36, 5, -50, 10, .06); feld_rund(b, [P, H], 5, -50, 2.2, -66, 8, .07); feld_rund(b, [H], 2.2, -66, .5, -77, 6, .08)
    for r, y in ((25.3, -1.9), (24.7, -12.2), (9.7, -29.6), (7.2, -35.6)): b.ring(T, r, .13, (0, y, 0), LIEGE, 90, 6)
    for j in range(60):                  # Fensterband
        a = 2 * PI * (j + .5) / 60
        if j % 6 != 5: b.kasten('leucht_licht' if j % 4 else 'leucht_bernstein', (1.7, .8, .1), (math.sin(a) * 25.25, -2.75, math.cos(a) * 25.25), (0, a, 0), fase=0)
    # Hallenwand: Sockel, Glasband, Ring darüber (zwischen den Toren)
    for j in range(60):
        g = 6 * j + 3; d = min(abs((g - t + 180) % 360 - 180) for t in TORE)
        if d < 11.5 or b.stufe > 1: continue
        wandstueck(b, j)
    if b.stufe < 2: wandring(b)
    b.drehkoerper(H, [(20.4, 3.0), (21.7, 3.0), (21.7, 3.5), (21.1, 4.0), (20.4, 4.0), (20.4, 3.0)], (0, 0, 0), LIEGE, 80); b.ring(T, 20.38, .022, (0, 3.12, 0), LIEGE, 90, 6)
    for g in TORE if b.stufe < 2 else (): gedreht(b, tor, g, 'FÄHRE  DEPOT-01' if g == 36 else SCHILD[g // 72])
    b.drehkoerper('glas_kanzel', [(math.cos(e) * R_KUPPEL, 3.7 + math.sin(e) * R_KUPPEL * HOCH) for e in ES], (0, 0, 0), LIEGE, 60)
    for j in range(0, 20, 1 if b.stufe < 2 else 4):
        a = 2 * PI * j / 20
        for e0, e1 in zip(ES, ES[1:]): b.stab(H if j % 4 == 0 else M, kp(e0, a), kp(e1, a), .3 if j % 4 == 0 else .13, 8)
        for e in (ES[4], ES[8]) if b.stufe < 2 else (): b.stab(M, kp(e, a), kp(e, a + 2 * PI / 20), .13, 6)
    yk = kp(ES[-1], 0).y; b.zylinder(H, 5.4, 4.2, 1.4, (0, yk + .5, 0), LIEGE, 40, fase=.2); b.ring(T, 5.0, .12, (0, yk + .3, 0), LIEGE, 48, 6)
    # Leuchtfeuer: Mast mit dem Nordstern
    b.zylinder(D, 1.1, .6, 9, (0, yk + 5.5, 0), LIEGE, 20, fase=.1); b.zylinder(O, 1.3, 1.3, .7, (0, yk + 3.2, 0), LIEGE, 24, fase=.08)
    st = [((4.6 if j % 2 == 0 else 1.75) * math.sin(j * PI / 5), (4.6 if j % 2 == 0 else 1.75) * math.cos(j * PI / 5)) for j in range(10)]
    b.platte(H, st, .9, (0, yk + 13.6, 0), (0, 0, 0), fase=.12); b.platte('leucht_licht', [(x * .8, y * .8) for x, y in st], 1.0, (0, yk + 13.6, 0), (0, 0, 0), fase=0)
    # Schriftband an der Nabe, Fährdock, Solarblätter unten an der Nadel
    for i in range(5):
        a = math.radians(72 * i + 36); n = Vector((math.sin(a), 0, math.cos(a))); r = Vector((math.cos(a), 0, -math.sin(a)))
        b.kasten(D, (22, 3.6, .8), n * 27.6 + Vector((0, -6.6, 0)), (0, a, 0), fase=.15); b.schrift('leucht_licht', 'NORDSTERN-WERFT', 2.0, n * 28.05 + Vector((0, -6.6, 0)), n, r, fett=True); b.kasten(T, (21, .12, .12), n * 28.05 + Vector((0, -8.1, 0)), (0, a, 0), fase=0); b.kasten(O, (.9, 3.0, .5), n * 27.8 - r * 10.9 + Vector((0, -6.6, 0)), (0, a, 0), fase=.08)
        p = n * 8; b.stab(D, p + Vector((0, -31.5, 0)), n * 44 + Vector((0, -31.5, 0)), .4, 10)
        for j in range(4): c = n * (17 + j * 8) + Vector((0, -31.5, 0)); b.kasten(M, (13, .3, 7.2), c, (0, a, 0), fase=.08); [b.kasten('haut_solar', (5.9, .1, 6.6), c + r * s * 3.2 + Vector((0, .16, 0)), (0, a, 0), fase=0) for s in (-1, 1)]
    def faehrdock(t):
        t.kasten(D, (9, .7, 11.4), (0, -.35, 30.2), fase=.12); t.kasten(M, (8, .05, 10.4), (0, 0, 30.2), fase=.02); t.kasten('warn', (8.6, .03, .5), (0, .02, 35.5), fase=0); t.kasten(T, (.2, .04, 9), (0, .03, 30), fase=0)
        for s in (-1, 1): t.stab(H, (s * 4.3, 1.08, 25.4), (s * 4.3, 1.08, 35.6), .05, 8); t.stab(M, (s * 4.3, .55, 25.4), (s * 4.3, .55, 35.6), .03, 8); [t.zylinder(M, .07, .05, 1.08, (s * 4.3, .54, z), LIEGE, 10) for z in (25.4, 28.8, 32.2, 35.6)]; t.zylinder(O, .16, .16, 3.4, (s * 4.3, 1.7, 35.7), LIEGE, 14); t.kugel('leucht_bernstein', .22, (s * 4.3, 3.5, 35.7), seg=12)
    t = B.Bau('t', b.stufe); faehrdock(t); setzen(b, t, Matrix.Rotation(math.radians(36), 4, 'Y'))
    for i in range(5): gedreht(b, arm, 72 * i, i)

# ---------- Kuppelhalle von innen ----------
def halle(b):
    q = lambda r, a, y=0.0: Vector((math.sin(a) * r, y, math.cos(a) * r)); rnd = random.Random(4)
    b.drehkoerper(D, [(.1, -.03), (21.2, -.03), (21.2, -.3), (.1, -.3)], (0, 0, 0), LIEGE, 72)
    hallenboden(b, TORE)
    b.drehkoerper(FB, [(.1, .025), (3.7, .025), (3.7, -.005), (.1, -.005)], (0, 0, 0), LIEGE, 48)
    # Tresen: Ring mit Öffnung nach hinten (zwischen Arm 2 und 3, Richtung 180°), Platte, Lichtkante, Projektor in der Mitte
    tresen(b)
    # Projektor: sechs Arme halten den Ring, in dem das Schiff schwebt
    for i in range(6): a = 2 * PI * (i + .5) / 6; b.stab(M, q(3.15, a, 1.05) if i not in (2, 3) else q(3.3, a, 0), q(3.6, a, 3.3), .06, 10); b.stab(M, q(3.6, a, 3.3), q(3.0, a, 3.7), .06, 10)
    b.ring(H, 3.0, .14, (0, 3.72, 0), LIEGE, 48, 10); b.ring(T, 2.84, .04, (0, 3.74, 0), LIEGE, 48, 6); b.ring(D, 3.0, .15, (0, 3.6, 0), LIEGE, 48, 8)
    for g in (0, 72, 288): a = math.radians(g); L = Matrix.Translation(q(3.34, a, 3.18)) @ Matrix.Rotation(a, 4, 'Y'); I.kasten_an(b, D, L, (3.4, .62, .1), fase=.03); I.text_an(b, 'leucht_licht', L, 'BIBERS TIERSCHIFFE', .24, (0, .08, .056)); I.text_an(b, 'leucht_tuerkis', L, 'NACH DER NATUR GEBAUT', .11, (0, -.17, .056))
    # Leuchter unter der Kuppel: Ring mit fünf Strahlen
    leuchter(b)
    b.lampe((0, 9.2, 0), WARM, 7.5, 16)
    for i in range(10): a = 2 * PI * i / 10; b.lampe(q(8.5, a, 9.4), WARM if i % 2 else KALT, 5.2, 13)
    for i in range(6): a = 2 * PI * i / 6; b.lampe(q(1.7, a, 3.2), WARM, .5, 3.0)
    # Wandring: Lichtkehle und Sockelverkleidung
    for g in TORE: a = math.radians(g); b.lampe(q(18.6, a, 3.4), KALT, .8, 5)
    # Sitzgruppen mit Pflanzen zwischen den Armen (nicht am Fährtor), runde Bank mit Blick zu den Docks
    for i in range(1, 5):
        a = math.radians(72 * i + 36); c = q(13.2, a); beet(b, c, rnd); bank(b, c, a)
        b.lampe(tuple(c + Vector((0, 3.4, 0))), WARM, 1.2, 5)
    # Drei Sockel mit kleinen Modellen der Tierschiffe neben den Toren der Docks
    farben = {'glas_kanzel': 'leucht_anzeige', 'leucht_kern': T, 'leucht_duese': T, 'leucht_rot': T, 'leucht_gruen': T, 'warn': O, 'metall_blank': M, 'metall_dunkel': D, 'haut_solar': P, 'rumpf_grau': M, 'leucht_licht': 'leucht_anzeige'}
    for g, bau, k, name in ((72, libelle.bauen, .13, 'LIBELLE'), (144, skorpion.bauen, .062, 'SKORPION'), (216, wal.bauen, .042, 'WAL')):
        a = math.radians(g - 17); c = q(16.2, a); b.drehkoerper(H, [(.1, .95), (.95, .95), (1.0, .9), (.8, .12), (1.0, 0), (.1, 0)], c, LIEGE, 30); b.ring(T, .97, .018, tuple(c + Vector((0, .93, 0))), LIEGE, 36, 6); b.stab(M, c + Vector((0, .9, 0)), c + Vector((0, 1.3, 0)), .05, 8)
        t = B.Bau('t', 1); bau(t); setzen(b, t, Matrix.Translation(c + Vector((0, 1.22, 0))) @ Matrix.Rotation(a + PI + .5, 4, 'Y') @ Matrix.Scale(k, 4), farben)
        L = Matrix.Translation(c + Vector((-math.sin(a) * .93, .66, -math.cos(a) * .93))) @ Matrix.Rotation(a + PI, 4, 'Y') @ Matrix.Rotation(-.12, 4, 'X'); I.kasten_an(b, D, L, (.9, .22, .03), fase=.01); I.text_an(b, 'leucht_tuerkis', L, name, .12, (0, 0, .017)); b.lampe(tuple(c + Vector((0, 3.0, 0))), KALT, .8, 3.2)


# ---------- Biber: Werftroboter mit Bauhelm, Nagezähnen und Plattschwanz ----------
BR, BL = 'haut_braun', 'container_hell'
def biber():
    teile = []
    def neu(name): b = I.Innen(name); teile.append(b); return b
    b = neu('BIBER_KOERPER')                                             # Ursprung auf dem Boden, Blick +z
    for s in (-1, 1): b.kasten(O, (.24, .1, .44), (s * .2, .05, .08), fase=.04); [b.kasten(D, (.05, .06, .1), (s * .2 + (j - 1) * .08, .035, .31), fase=.02) for j in range(3)]; b.zylinder(D, .1, .12, .2, (s * .19, .18, 0), LIEGE, 16)
    b.drehkoerper(P, [(.05, .24), (.27, .24), (.37, .36), (.4, .55), (.375, .72)], (0, 0, 0), LIEGE, 32); b.drehkoerper(BR, [(.375, .72), (.35, .86), (.27, 1.0), (.17, 1.06), (.05, 1.06)], (0, 0, 0), LIEGE, 32); b.ring(D, .388, .03, (0, .7, 0), LIEGE, 36, 8)
    b.ring(O, .4, .035, (0, .42, 0), LIEGE, 36, 8); b.kasten(P, (.36, .24, .06), (0, .82, .32), (-.18, 0, 0), fase=.02); b.kasten(BL, (.2, .1, .02), (0, .83, .357), (-.18, 0, 0), fase=.006); L = Matrix.Translation(Vector((0, .83, .369))) @ Matrix.Rotation(-.18, 4, 'X'); I.text_an(b, D, L, 'BIBER', .045)
    for s in (-1, 1): b.stab(P, (s * .15, .92, .29), (s * .17, 1.05, .1), .026, 8); b.kugel(O, .025, (s * .15, .92, .305), seg=10); b.zylinder(D, .11, .11, .1, (s * .33, .93, 0), (0, PI / 2, 0), 20, fase=.02)
    for w, m in ((.9, H), (1.3, M), (-1.1, H)): b.kasten(m, (.1, .18, .06), (math.sin(w) * .42, .36, math.cos(w) * .42), (0, w, 0), fase=.015)
    for y, r_ in ((.3, .322), (.56, .4), (.86, .351), (1.0, .271)): b.ring(D, r_, .005, (0, y, 0), LIEGE, 40, 6)                    # Nähte
    for j in range(10): a = (j + .5) * PI / 5; b.kugel('metall_blank', .011, (math.sin(a) * .392, .64, math.cos(a) * .392), seg=8)
    b.kasten('metall_blank', (.11, .085, .02), (0, .42, .428), fase=.012); b.kasten(D, (.07, .045, .012), (0, .42, .438), fase=.006)                                    # Gürtelschnalle
    for w in (.5, -.5, 2.2, -2.0): n = Vector((math.sin(w), 0, math.cos(w))); b.kasten('polster', (.13, .13, .06), n * .43 + Vector((0, .36, 0)), (0, w, 0), fase=.02); b.kasten('polster', (.135, .05, .068), n * .432 + Vector((0, .41, 0)), (0, w, 0), fase=.012); b.kugel('metall_blank', .009, n * .467 + Vector((0, .4, 0)), seg=8)
    for s in (-1, 1): b.ring('metall_blank', .112, .008, (s * .37, .93, 0), (0, PI / 2, 0), 24, 6); b.ring('gummi', .108, .016, (s * .19, .12, 0), LIEGE, 20, 8); b.ring('gummi', .104, .014, (s * .19, .17, 0), LIEGE, 20, 8); b.ring('gummi', .101, .014, (s * .19, .215, 0), LIEGE, 20, 8)
    b.kasten(D, (.3, .3, .1), (0, .72, -.35), (.12, 0, 0), fase=.03); [b.kasten(M, (.24, .02, .02), (0, .63 + j * .045, -.408 + j * .006), fase=.006) for j in range(5)]; b.kasten(T, (.05, .02, .01), (.08, .85, -.385), fase=0)       # Rückenkasten mit Lüftung
    b = neu('BIBER_KOPF')                                                # Ursprung im Hals
    b.kugel(BR, .33, (0, .24, 0), seg=30, scale=(1.05, .92, 1)); b.kugel(BL, .19, (0, .13, .25), seg=24, scale=(1.15, .8, .85)); b.kugel(D, .062, (0, .23, .405), seg=16, scale=(1.25, .8, .8)); b.kasten(D, (.16, .03, .03), (0, .055, .39), fase=.01)
    for s in (-1, 1):
        b.kasten('zahn', (.062, .13, .028), (s * .034, -.005, .402), fase=.01); b.kugel(D, .085, (s * .14, .31, .255), seg=18, scale=(1, 1.1, .6)); b.kugel(T, .05, (s * .14, .315, .3), seg=16, scale=(1, 1.1, .6)); b.kasten(BR, (.15, .035, .05), (s * .145, .425, .275), (0, 0, s * .22), fase=.012)
        b.kugel(BR, .085, (s * .29, .44, -.02), seg=16, scale=(.6, 1, 1)); b.kugel(D, .05, (s * .325, .44, .0), seg=12, scale=(.6, 1, 1)); [b.stab('metall_blank', (s * .15, .13 + j * .03, .36), (s * .4, .1 + j * .07, .36), .005, 5) for j in range(3)]
    for s in (-1, 1): b.ring('metall_blank', .062, .009, (s * .14, .314, .318), (0, 0, 0), 24, 8); b.kugel('leucht_licht', .011, (s * .14 + .018, .34, .336), seg=8); b.kugel('metall_blank', .014, (s * .335, .2, .06), seg=10); b.stab(D, (s * .2, .05, .28), (s * .29, .25, .2), .004, 5)
    b.ring(D, .342, .004, (0, .24, 0), LIEGE, 44, 6); b.ring('polster', .315, .014, (0, .385, .0), LIEGE, 36, 8); [b.kugel('metall_blank', .009, (s * .31 * math.sin(w), .43, -.02 + .31 * math.cos(w)), seg=8) for s in (-1, 1) for w in (.7, 1.57, 2.4)]
    for x in (-.11, .11): b.stab(D, (x, .655, -.2), (x, .655, .16), .006, 6)
    b.kugel(O, .3, (0, .4, -.02), True, 28); b.zylinder(O, .36, .345, .03, (0, .405, .02), LIEGE, 32, fase=.01); b.kasten(O, (.07, .05, .5), (0, .685, -.02), fase=.02); b.zylinder(D, .055, .055, .08, (0, .52, .28), seg=16, fase=.01); b.zylinder('leucht_licht', .042, .042, .01, (0, .52, .325), seg=16); b.ring(D, .12, .05, (0, .01, 0), LIEGE, 20, 8)
    b = neu('BIBER_SCHWANZ')                                             # Ursprung an der Hüfte, liegt nach hinten (−z)
    b.zylinder(D, .09, .11, .16, (0, 0, -.06), seg=16); b.kugel(BR, 1, (0, 0, -.52), seg=30, scale=(.25, .045, .42))
    for j in range(-3, 4): x = j * .07; h = .4 * math.sqrt(max(0, 1 - (x / .25) ** 2)); b.stab(D, (x, .042 * math.sqrt(max(.05, 1 - (x / .25) ** 2)), -.52 - h * .9), (x, .042 * math.sqrt(max(.05, 1 - (x / .25) ** 2)), -.52 + h * .9), .006, 5)
    for j in range(-5, 6): z = j * .07; h = .24 * math.sqrt(max(0, 1 - (z / .42) ** 2)); b.stab(D, (-h * .9, .04 * math.sqrt(max(.05, 1 - (z / .42) ** 2)), -.52 + z), (h * .9, .04 * math.sqrt(max(.05, 1 - (z / .42) ** 2)), -.52 + z), .006, 5)
    for s, name in ((1, 'L'), (-1, 'R')):                                # Arme: Ursprung in der Schulter, hängen nach unten
        b = neu('BIBER_ARM_' + name); b.kugel(BR, .1, (0, 0, 0), seg=18); b.stab(BR, (0, -.03, 0), (s * .05, -.26, .03), .065, 14); b.kugel(D, .07, (s * .05, -.27, .03), seg=16); b.stab(M, (s * .05, -.28, .04), (s * .02, -.42, .19), .055, 14); b.zylinder(O, .075, .075, .05, (s * .024, -.4, .17), (PI / 4 + .4, 0, 0), 16, fase=.01); b.kugel(D, .068, (s * .015, -.45, .23), seg=14)
        for y, x in ((-.09, .017), (-.17, .032)): b.ring(D, .067, .004, (s * x, y, .01), (PI / 2, 0, 0), 20, 6)
        b.kugel('metall_blank', .022, (s * .1, 0, 0), seg=12); b.ring('gummi', .058, .01, (s * .043, -.31, .075), (PI / 4 + .4, 0, 0), 18, 8); [b.stab(D, (s * .015 + q, -.46, .27), (s * .015 + q, -.5, .3), .018, 8) for q in (-.04, 0, .04)]
        if s < 0: b.stab('metall_blank', (-.015, -.45, .2), (-.015, -.3, .52), .02, 8); b.ring('metall_blank', .055, .02, (-.015, -.275, .57), (.4, 0, 0), 14, 6)
        else: b.kasten(D, (.26, .02, .34), (-.02, -.4, .36), (.35, 0, 0), fase=.008); b.kasten('leucht_anzeige', (.22, .004, .28), (-.02, -.387, .364), (.35, 0, 0), fase=0)
    return teile
B.MATERIALIEN['zahn'] = ((.85, .83, .72), .3, 0, None, 0)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '40')); nur = os.environ.get('NUR', ''); B.leeren(); obs = []
    if not nur or 'A' in nur: obs += B.stufen_bauen('AUSSEN', bauen, abstand=3.0, proben=pr)
    if not nur or 'H' in nur: b = I.Innen('HALLE'); halle(b); lampen = b.lampen; ob = b.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, umgebung=(.17, .19, .22), proben=max(8, pr // 3)); obs.append(ob)
    if not nur or 'B' in nur:
        for b in biber(): ob = b.fertig(); B.uv_wie_spiel(ob, 1.0); B.ao_backen(ob, proben=pr, abstand=.35); obs.append(ob)
    for o in obs: print(o.name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
