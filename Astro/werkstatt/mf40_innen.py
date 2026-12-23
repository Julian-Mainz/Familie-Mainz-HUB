# Astro räumt auf – Müllfrachter MF-40 von innen (Teil 6, Schritt T6-5: begehbare Schiffe)
# Aufruf: blender -b -P Astro/werkstatt/mf40_innen.py -- Astro/modelle/si-mf40.glb
# Schiffskoordinaten wie mf40.py. Eingangsdeck y 3,4: Eingangshalle z 15,9..19,6 (Schleuse rechts), Ladegang zwischen den Containern bis z −16,
# Maschinenraum bis −24,4 mit Treppe zur Brücke (y 8,1). Mannschaftsdeck y 4,7 im Bug ab z 19,6 mit Fensterband.
# Der Pilotenplatz ist das Cockpit aus cockpit.py (Auge bei 0 / 9,45 / −18). Wege, Türen und Bildschirme: js/daten/schiffsraeume.js (gleiche Zahlen).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, innenausbau as I
from innenausbau import H, M, D, O, T, WARM, KALT, TUERKIS, BERNSTEIN, feld, flaeche, wandfeld
from mathutils import Matrix, Vector
PI = math.pi
ED, MD, BD = 3.4, 4.7, 8.1                                       # Eingangsdeck, Mannschaftsdeck, Brücke
AUGE = (0, 9.45, -18.0)
LUKE = (-5.6, -3.3, 3.3, 5.62, 16.42, 18.08)                     # Türausschnitt in der rechten Flanke am Andockring (mf40.py)
KAMMER = dict(x0=-4.7, x1=-3.1, z0=16.42, z1=18.08, y0=ED, y1=5.62, aussen=(-4.78, -4.72))
def kammer(b, fest): I.kammer(b, fest, **KAMMER)
SPANT = [15.3 - 5.1 * i for i in range(7)]                       # Containerrahmen (mf40.py)
FARBEN = {'s': 'container_signal', 'h': 'container_hell', 'p': 'container_petrol', 'm': 'container_mittel'}; PLAN = 'shpmhspshmphpshsmhspphsm'

def spiegeln(r): return r + [(-x, y) for x, y in reversed(r)]
# Bug: Wandlinie folgt der Außenhaut (Zahlen der Form BUG in mf40.py), 16 cm nach innen
BUG = [(15.7, 4.5, 7.7, 8.1), (18.5, 5.0, 7.9, 8.4), (22.0, 5.0, 7.6, 8.15), (24.8, 4.6, 6.5, 6.95), (27.2, 3.7, 5.0, 5.2)]
def bug(z, boden):
    for a, c in zip(BUG, BUG[1:]):
        if z <= c[0] + 1e-6: t = (z - a[0]) / (c[0] - a[0]); w, ys, yt = (a[i] + (c[i] - a[i]) * t for i in (1, 2, 3)); break
    p2, p3 = Vector((w - .2, 5.3)), Vector((.72 * w - .14, ys - .2)); q = p2.lerp(p3, .28)
    return spiegeln([(w - .2 if boden > 4 else w - .3, boden), tuple(p2), tuple(q), tuple(p3), (.4 * w, yt - .28)])
GANG = spiegeln([(.64, ED), (.74, ED + .7), (.74, ED + 1.85), (.46, ED + 2.4)])
MASCH = spiegeln([(3.0, ED), (3.3, 4.4), (3.3, 6.3), (2.5, 7.55), (.9, 7.55)])
def turm(z): t = max(0, min(1, (z + 24.2) / 7.4)); w = 2.15 + .8 * t; return spiegeln([(w * .88, BD), (w, BD + .82), (w * .9, BD + 2.12), (w * .62, BD + 2.32)])

# Gang- und Treppenschild über einer Tür
def schild(b, text, pos, dreh, breit=1.4, farbe='leucht_raum', g=.12):
    L = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'); I.kasten_an(b, D, L, (breit, g + .08, .05), fase=.012); I.text_an(b, farbe, L, text, g, (0, 0, .028))
def gelaender(b, p, q, n=3):                                     # Handlauf mit Mittelholm und Pfosten zwischen zwei Punkten am Boden
    p, q = Vector(p), Vector(q); up = Vector((0, 1, 0))
    b.stab(O, p + up * 1.0, q + up * 1.0, .026, 10); b.stab('metall_blank', p + up * .55, q + up * .55, .014, 8)
    for i in range(n + 1): r = p.lerp(q, i / n); b.stab(D, r, r + up * 1.0, .02, 8)

def innen(b):
    rnd = random.Random(4)
    # ---------- Eingangshalle ----------
    ZH = 19.6
    L = I.raum(b, [(15.95, bug(15.95, ED)), (18.5, bug(18.5, ED)), (ZH, bug(ZH, ED))], [['m', 'g', 'm'], ['g'], ['g', 'l', 'g', 'g'], ['m', 'g'], ['d', 'm'], ['m', 'g'], ['g', 'l', 'g', 'g'], ['g'], ['m', 'g', 'm']], .92, 41, auslassen=lambda i, a, c: i in (7, 8) and a < 18.0)
    I.spant(b, L(16.05), licht=None, kanten=(1, 2, 3, 4, 5, 6)); I.spant(b, L(18.3), kanten=(1, 2, 3, 4, 5, 6)); I.boden(b, -4.4, 4.4, 15.9, ZH, ED, 1.5)
    I.schott(b, 15.95, 1, bug(15.95, ED), (-.52, .52, ED + 2.1), ED, ('g', 'o', 'g')); schild(b, 'LADEGANG', (0, ED + 2.42, 16.02), 0)
    for s in (-1, 1): I.deckenlicht(b, s * 1.25, 7.72, 17.3, .3, 1.7, KALT, 2.6, 5.5)
    b.lampe((2.6, 5.6, 17.6), WARM, .7, 3.5); b.lampe((0, 5.9, 17.2), WARM, .8, 4.0)
    # Schleusenblock rechts
    I.wand_x(b, -3.0, 1, 15.95, 18.3, ED, 5.72, (16.75, 17.75, ED + 2.05), rnd); I.tuerrahmen(b, (-3.05, ED, 17.25), 1.0, 2.05, PI / 2, .1, O); schild(b, 'SCHLEUSE', (-2.955, ED + 2.2 + .02, 17.25), PI / 2, .9, 'leucht_bernstein', .09)
    P = [(-4.8, ED, 18.3), (-3.0, ED, 18.3), (-3.0, 5.72, 18.3), (-4.8, 5.72, 18.3)]; flaeche(b, D, P, hoch=-.03); wandfeld(b, 'g', P, rnd)
    for i, za in ((7, 15.95), (8, 18.3)): A, C = L(za), L(18.72); P = [A[i], C[i], C[i + 1], A[i + 1]]; flaeche(b, D, P, hoch=-.05); feld(b, H if i == 7 else M, P)          # Bordwand neben und über der Schleuse
    b.kasten(M, (1.75, .08, 2.4), (-3.86, 5.74, 17.12), fase=.02); kammer(b, False)
    b.rahmen((3.1, ED, 16.0)); I.anzugplatz(b, 1.05); b.rahmen((2.1, ED, 16.0)); I.anzugplatz(b, .9); b.rahmen()                    # Anzüge an der Rückwand links
    for i in range(3): b.kasten((M, O, H)[i], (.8, .62, .7), (3.75 - (i == 2) * .1, ED + .31 + (i == 2) * .63, 17.75 + (i == 1) * .82 + (i == 2) * .3), (0, .06 * i, 0), fase=.05); b.kasten(D, (.82, .06, .1), (3.75 - (i == 2) * .1, ED + .45 + (i == 2) * .63, 17.75 + (i == 1) * .82 + (i == 2) * .3), (0, .06 * i, 0), fase=.01)
    # Stirn unter dem Mannschaftsdeck, Stufen und Geländer
    for xa, xc in ((.98, 2.7), (2.7, 4.55), (-2.7, -.98), (-4.55, -2.7)): P = [(xc, ED, ZH), (xa, ED, ZH), (xa, MD - .1, ZH), (xc, MD - .1, ZH)]; flaeche(b, D, P, hoch=-.03); wandfeld(b, 't' if abs(xa) > 1 and abs(xc) < 3 or xa == .98 else 'm', P, rnd)
    for s in (-1, 1): b.kasten(D, (3.75, .14, .14), (s * 2.82, MD - .05, ZH), fase=.03); b.kasten(T, (3.5, .02, .012), (s * 2.82, MD - .05, ZH - .073), fase=0); gelaender(b, (s * 1.0, MD, ZH + .1), (s * 4.5, MD, ZH + .1), 4)
    I.treppe(b, -.9, .9, 17.9, ZH, ED, MD, 7)
    for s in (-1, 1): I.handlauf(b, [Vector((s * .95, ED + .95, 17.95)), Vector((s * .95, MD + 1.0, ZH + .1))], mat=O, stuetzen=[(Vector((s * .95, ED, 17.95)), Vector((s * .95, ED + .95, 17.95)))]); b.kasten(M, (.06, .28, 2.1), (s * .93, ED + .62, 18.75), (-.653, 0, 0), fase=.015)
    # ---------- Mannschaftsdeck im Bug ----------
    zs = [ZH, 22.0, 24.8, 25.5]; vorn = lambda i, a, c: (i in (2, 6) and a > 19.7) or (i in (3, 4, 5) and a > 23.1)
    L = I.raum(b, [(z, bug(z, MD)) for z in zs], [['m', 'g'], ['g'], ['g'], ['m', 'g'], ['d', 'm'], ['m', 'g'], ['g'], ['g'], ['m', 'g']], .84, 43, auslassen=vorn)
    for z in (20.4, 22.35): I.spant(b, L(z), .14, .1, licht=T if z < 21 else None, kanten=(1, 2, 3, 4, 5, 6, 7))
    I.spant(b, L(23.45), .16, .1, kanten=(1, 2, 3, 4, 5, 6, 7)); I.spant(b, L(25.42), .16, .12, licht=None)
    for s in (-1, 1):                                              # Fensterrahmen längs
        for za, zb in ((20.4, 22.0), (22.0, 23.5), (23.5, 25.4)):
            for k in (2, 3): p, q = L(za)[k if s > 0 else 9 - k], L(zb)[k if s > 0 else 9 - k]; b.stab(D, p, q, .06, 8)
        b.stab(D, L(23.45)[4 if s > 0 else 5], L(25.42)[4 if s > 0 else 5], .05, 8)
    I.schott(b, 25.45, -1, bug(25.45, MD), (0, 0, 9), MD, ('g', 'g', 'g'), rahmen=None, dick=.05); I.boden(b, -4.75, 4.75, ZH, 25.5, MD, 1.6)
    I.deckenlicht(b, 0, 7.72, 20.9, .7, 1.8, WARM, 3.2, 5.0); [I.deckenlicht(b, s * 1.4, 7.6, 22.4, .16, 1.2, WARM, .7, 3.5) for s in (-1, 1)]; b.lampe((0, 6.1, 24.2), TUERKIS, .35, 3.0)
    for z in (20.85, 23.0): b.rahmen((4.72, MD, z), -PI / 2); I.koje(b, etagen=(.42,), hoehe=1.32)                                     # zwei Kojen unter dem linken Fensterband
    b.rahmen((-4.7, MD, 21.1), PI / 2); I.kueche(b, 2.1, .62, 1.3, False); b.rahmen((-4.7, MD, 23.1), PI / 2); I.bank_tisch(b, 1.5); b.rahmen()
    for s in (-1, 1): b.rahmen((s * 1.05, MD, 23.0)); I.bank_tisch(b, 1.6, False)
    b.rahmen(); b.zylinder(D, .32, .26, .3, (0, MD + .15, 24.35), (-PI / 2, 0, 0), 24, fase=.02); b.zylinder(M, .52, .52, .04, (0, MD + .33, 24.35), (-PI / 2, 0, 0), 28, fase=.01); b.ring(T, .46, .008, (0, MD + .352, 24.35), (PI / 2, 0, 0), seg=30, segr=5)      # niedriger Tisch vor der Stirnscheibe
    # ---------- Ladegang zwischen den Containern ----------
    G = I.raum(b, [(-15.95, GANG), (15.85, GANG)], [['m'], ['x'], ['g', 'g', 'l'], ['m', 'd'], ['g', 'l', 'g'], ['x'], ['m']], 1.275, 45)
    I.boden(b, -.7, .7, -15.98, 15.92, ED, 1.7)
    for x in (-.52, .52): b.kasten(T, (.02, .012, 31.4), (x, ED + .004, -.05), fase=0)
    for i, z in enumerate(SPANT):
        I.spant(b, G(max(-15.75, min(15.7, z))), .2, .07, licht=None); b.kasten(O, (.34, .05, .24), (0, ED + 2.3, max(-15.7, z)), fase=.01)
    n = 0
    for i, z0 in enumerate(SPANT[:-1]):
        z = z0 - 2.55; I.deckenlicht(b, 0, ED + 2.41, z, .22, 2.6, KALT, 1.5, 3.2)
        for s in (-1, 1):
            q = lambda za, zb, ya, yb: [(s * .74, ya, zb), (s * .74, ya, za), (s * .74, yb, za), (s * .74, yb, zb)] if s < 0 else [(s * .74, ya, za), (s * .74, ya, zb), (s * .74, yb, zb), (s * .74, yb, za)]
            for za, zb in ((z0 - 5.02, z - 1.42), (z + 1.42, z0 - .08)): wandfeld(b, 't' if (i + (za > z)) % 2 else 'g', q(za, zb, ED + .7, ED + 1.85), rnd)
            for e, (ya, yb) in ((0, (ED + .7, ED + 1.26)), (1, (ED + 1.28, ED + 1.85))):                                                # unten und oben je eine Ladeklappe in der Farbe des Containers
                n += 1; mat = FARBEN[PLAN[n - 1]]; P = q(z - 1.4, z + 1.4, ya, yb); feld(b, mat, P, dick=.045, fase=.016); L_ = I.lage(P, .5, .5, .045)
                I.text_an(b, D if mat != 'container_mittel' else H, L_, 'D1-%02d' % n, .2, (-.62, 0, .003)); I.kasten_an(b, D, L_, (.36, .1, .03), (.25, 0, .01), fase=.01); I.kasten_an(b, 'metall_blank', L_, (.26, .025, .02), (.25, 0, .035), fase=.006)
                I.kasten_an(b, D, L_, (.44, .13, .02), (.92, 0, .004), fase=.006); [I.kasten_an(b, 'warn', L_, (.05, .5, .004), (x, 0, 0), fase=0) for x in (-1.33, 1.33)]
    b.stab('metall_blank', (.38, ED + 2.28, -15.8), (.38, ED + 2.28, 15.8), .03, 8); b.stab(O, (-.38, ED + 2.28, -15.8), (-.38, ED + 2.28, 15.8), .03, 8)
    I.schott(b, 15.9, -1, GANG, (-.52, .52, ED + 2.1), ED, ('d', 'd', 'd')); I.schott(b, -16.0, 1, GANG, (-.52, .52, ED + 2.1), ED, ('d', 'd', 'd'))
    # ---------- Maschinenraum ----------
    L = I.raum(b, [(-24.4, MASCH), (-16.05, MASCH)], [['m'], ['t', 'l', 'g', 't'], ['g', 'm'], ['d', 'm'], ['x'], ['m', 'd'], ['m', 'g'], ['t', 'g', 'l', 't'], ['m']], 1.05, 47)
    for z in (-23.35, -21.25, -19.15, -17.05): I.spant(b, L(z), .2, .14, licht=T if z in (-23.35, -17.05) else None, kanten=(0, 1, 2, 3, 5, 6, 7, 8))
    I.boden(b, -3.1, 3.1, -24.4, -16.0, ED, 1.5); I.schott(b, -16.05, -1, MASCH, (-.52, .52, ED + 2.1), ED, ('g', 'o', 'g')); schild(b, 'LADEGANG', (0, ED + 2.42, -16.12), PI); schild(b, 'MASCHINENRAUM', (0, ED + 2.42 - .22, -15.93), 0, .95, 'leucht_bernstein', .075)
    I.schott(b, -24.4, 1, MASCH, (0, 0, 9), ED, ('m', 'o', 'g'), rahmen=None)
    # Decke mit Treppenausschnitt (x ,65..1,75 / z −22,9..−20,3)
    for xa, xc, za, zb in ((-.9, .62, -24.4, -16.05), (.62, .9, -20.25, -16.05), (.62, .9, -24.4, -22.95)): P = [(xc, 7.55, za), (xc, 7.55, zb), (xa, 7.55, zb), (xa, 7.55, za)]; flaeche(b, D, P, hoch=-.05); [feld(b, (M, D)[j % 2], I.teil(P, j / 5, (j + 1) / 5, 0, 1)) for j in range(5)] if xc - xa > 1 else feld(b, M, P)
    # Reaktor: stehender Kern mit Leuchtringen, Rohre zu den vier Triebwerken
    rx, rz = -1.35, -21.2
    b.zylinder(D, .98, .9, .5, (rx, ED + .25, rz), (-PI / 2, 0, 0), 36, fase=.05); b.zylinder(M, .8, .8, .4, (rx, ED + .7, rz), (-PI / 2, 0, 0), 32, fase=.04); b.zylinder('leucht_kern', .5, .5, 2.0, (rx, ED + 1.9, rz), (-PI / 2, 0, 0), 28); b.zylinder(M, .8, .8, .4, (rx, ED + 3.1, rz), (-PI / 2, 0, 0), 32, fase=.04); b.zylinder(D, .9, .98, .8, (rx, ED + 3.7, rz), (-PI / 2, 0, 0), 36, fase=.05)
    for i in range(8): a = i / 8 * 2 * PI; p = Vector((rx + math.cos(a) * .7, ED + .85, rz + math.sin(a) * .7)); b.stab(H if i % 2 else D, p, p + Vector((0, 2.1, 0)), .055, 10)
    for y in (1.35, 1.9, 2.45): b.ring(O if y == 1.9 else 'metall_blank', .72, .045, (rx, ED + y, rz), (PI / 2, 0, 0), seg=32, segr=8)
    b.ring('warn', 1.12, .03, (rx, ED + .012, rz), (PI / 2, 0, 0), seg=36, segr=4)
    for y in (1.0, 1.9, 2.8): b.lampe((rx + .95, ED + y, rz + .4), TUERKIS, .8, 3.8); b.lampe((rx - .9, ED + y, rz - .4), TUERKIS, .5, 3.0)
    for s in (-1, 1):
        for y, dz in ((ED + .55, -.5), (ED + 3.35, .5)):
            p, q = Vector((s * 3.2, y, -21.0 + dz)), Vector((rx + s * .6, y, -21.0 + dz))
            if s < 0 or y > 6: b.stab(M, p, q, .15, 16); [b.stab(O, p.lerp(q, t), p.lerp(q, t + .05), .19, 16) for t in (.12, .7)]
        for y in (4.3, 5.5): b.zylinder(D, .5, .5, .2, (s * 3.18, y, -19.2 - (y > 5) * 3), (0, PI / 2, 0), 24, fase=.03); b.zylinder('metall_blank', .3, .3, .26, (s * 3.16, y, -19.2 - (y > 5) * 3), (0, PI / 2, 0), 20, fase=.02)
    b.rahmen((-1.2, ED, -24.3)); I.pult(b, 1.7, 2, .95, .52); b.rahmen(); b.lampe((-1.2, ED + 1.5, -23.3), KALT, .5, 2.5)
    for z in (-23.2, -18.2): b.lampe((-.6, 7.2, z), KALT, 1.1, 5.0); b.kasten('leucht_raum', (.9, .02, .22), (-.3, 7.5, z), fase=0)
    b.lampe((2.4, 6.4, -18.6), WARM, .7, 3.5)
    # Treppe zur Brücke
    b.rahmen((1.2, 0, -17.2), PI); I.treppe(b, -.55, .55, 0, 5.7, ED, BD, 24)
    for s in (-1, 1):
        b.kasten(M, (.05, .32, 7.35), (s * .59, (ED + BD) / 2 - .02, 2.86), (-math.atan2(BD - ED, 5.7), 0, 0), fase=.015); I.handlauf(b, [Vector((s * .6, ED + 1.0, .1)), Vector((s * .6, BD + 1.0, 5.75))], mat=O, stuetzen=[(Vector((s * .6, ED + (BD - ED) * t, 5.7 * t + .05)), Vector((s * .6, ED + (BD - ED) * t + 1.0, 5.7 * t + .1))) for t in (.02, .25, .5, .75)])
    b.rahmen(); schild(b, 'BRÜCKE', (1.2, 7.4, -20.17), 0, 1.0, 'leucht_tuerkis', .1)
    for x in (.62, 1.78): P = [(x, 7.5, -22.95), (x, 7.5, -20.2), (x, BD - .02, -20.2), (x, BD - .02, -22.95)]; b.kasten(D, (.05, .7, 2.75), (x - .03 if x < 1 else x + .03, 7.75, -21.57), fase=0)
    b.kasten(D, (1.2, .7, .05), (1.2, 7.75, -20.2), fase=0)
    # ---------- Brücke auf dem Antriebsblock ----------
    zt = [-23.95, -20.3, -16.75]
    I.raum(b, [(zt[0], turm(zt[0])), (zt[1], turm(zt[1]))], [['m'], ['g', 'l', 'g'], ['g'], ['d', 'm'], ['g'], ['g', 'g', 'l'], ['m']], .92, 51)
    L = I.raum(b, [(zt[1], turm(zt[1])), (zt[2], turm(zt[2]))], [['m'], ['x'], ['g'], ['m', 'd'], ['g'], ['x'], ['m']], .9, 52, auslassen=lambda i, a, c: i in (1, 5))
    for z, li in ((-20.25, T), (-18.5, None), (-16.8, None)): I.spant(b, L(z), .14, .1, licht=li)
    I.spant(b, [Vector((*p, -23.85)) for p in turm(-23.85)], .14, .1, licht=T)
    for s in (-1, 1):
        for k in (1, 2): b.stab(D, L(-20.25)[k if s > 0 else 7 - k], L(-16.8)[k if s > 0 else 7 - k], .06, 8)
    I.schott(b, -23.95, 1, turm(-23.95), (0, 0, 19), BD, ('g', 'o', 'g'), rahmen=None)
    for xa, xc, za, zb in ((-2.5, .62, -23.95, -20.2), (.62, 1.78, -23.95, -22.9), (1.78, 2.4, -23.95, -20.2)): I.boden(b, xa, xc, za, zb, BD, 1.0 if xc - xa > 2 else 3.0)
    I.boden(b, -2.75, 2.75, -20.2, -16.7, BD, 1.4)
    gelaender(b, (.62, BD, -22.9), (.62, BD, -20.2), 3); gelaender(b, (.62, BD, -20.2), (1.78, BD, -20.2), 1)
    I.deckenlicht(b, 0, BD + 2.32, -19.6, .5, 1.0, WARM, .9, 3.5); I.deckenlicht(b, -.6, BD + 2.32, -22.2, .4, 1.6, WARM, 1.3, 3.8); [I.deckenlicht(b, s * 1.0, BD + 2.32, -17.8, .12, 1.1, KALT, .28, 3.0) for s in (-1, 1)]
    # Podest mit Pilotensitz, Seitenkonsolen unter den Fenstern (Maße wie beim B1, um das Auge gelegt)
    ez = AUGE[2]
    b.kasten(M, (2.7, .32, 1.9), (0, BD + .15, ez + .28), fase=.03); b.kasten(T, (2.5, .02, .012), (0, BD + .2, ez - .675), fase=0); b.kasten('gummi', (1.5, .012, .5), (0, BD + .312, ez - .39), fase=0); b.kasten(D, (1.5, .16, .28), (0, BD + .08, ez - .81), fase=.02); b.kasten('warn', (1.5, .01, .05), (0, BD + .162, ez - .92), fase=0)
    b.rahmen((0, BD + .31, ez - .22)); I.sitz(b, .34); b.rahmen()
    for s in (-1, 1):
        b.kasten(M, (1.4, .72, 1.8), (s * 2.05, BD + .36, ez + .26), fase=.03); b.kasten(H, (1.42, .06, 1.82), (s * 2.05, BD + .74, ez + .26), fase=.018); b.kasten(D, (1.15, .012, 1.5), (s * 2.02, BD + .775, ez + .26), fase=.003); b.kasten(T, (1.3, .014, .012), (s * 2.05, BD + .1, ez - .645), fase=0)
        for i in range(2): x0 = s * 2.05 + (.34 - i * .68); feld(b, H, [(x0 + .3, BD + .16, ez - .64), (x0 - .3, BD + .16, ez - .64), (x0 - .3, BD + .66, ez - .64), (x0 + .3, BD + .66, ez - .64)], dick=.02)
        F = Matrix.Translation(Vector((s * 2.02, BD + .782, ez + .15))) @ Matrix.Rotation(-PI / 2, 4, 'X')
        for i in range(12):
            for j in range(4): I.kasten_an(b, (M, 'leucht_anzeige', M, M, 'leucht_bernstein', M, 'leucht_gruen', M, M)[(i * 5 + j * 2) % 9], F, (.05, .03, .014), (-.47 + i * .085, -.42 + j * .055, .006), fase=.004)
        for i in range(5): I.rund_an(b, 'metall_blank', F, .022, .03, (-.32 + i * .16, -.08, .014), seg=16, fase=.004)
        b.lampe((s * 1.7, BD + 1.15, ez + .1), TUERKIS, .16, 1.8)
    # hinten: Ladeleitstand rechts, Funkplatz vorn links, Notleiter
    b.rahmen((-2.28, BD, -21.4), PI / 2); I.pult(b, 1.7, 2, .95, .52, (.16, .1)); b.rahmen((-2.62, BD, -19.4), PI / 2); I.pult(b, 1.2, 0, .82, .5); b.rahmen((2.62, BD, -19.4), -PI / 2); I.pult(b, 1.2, 0, .82, .5); b.rahmen(); b.lampe((-1.7, BD + 1.35, -21.4), TUERKIS, .22, 1.9)
    b.kasten(D, (.9, .05, .9), (-1.3, BD + .01, -23.35), fase=.02); b.kasten('warn', (.94, .03, .94), (-1.3, BD + .005, -23.35), fase=0); b.kasten('metall_blank', (.3, .04, .05), (-1.3, BD + .05, -23.1), fase=.012); schild(b, 'NOTAUSSTIEG', (-1.3, BD + 1.75, -23.87), 0, .95, 'leucht_gruen', .085)
    for x in (-1.52, -1.08): b.stab('metall_blank', (x, BD + .02, -23.8), (x, BD + 1.5, -23.8), .02, 10)
    for i in range(5): b.stab('metall_blank', (-1.52, BD + .25 + i * .28, -23.8), (-1.08, BD + .25 + i * .28, -23.8), .016, 8)

def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), KALT, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []
    b = I.Innen('INNEN'); innen(b); teile = [b, *(tuer('LADEGANG', 1.04, 2.1, s) for s in (-1, 1)), *(tuer('MASCHINE', 1.04, 2.1, s) for s in (-1, 1)), *(tuer('SCHLEUSE', 1.0, 2.05, s) for s in (-1, 1))]
    for i in range(2):                                              # Füllanzeige an den Ladeklappen: leuchtet je vollem Container
        w = I.Innen('WUERFEL_%d' % i)
        for k in range(5): w.kasten('leucht_gruen', (.012, .08, .055), (0, 0, -.15 + k * .075), fase=.002)
        teile.append(w)
    for t in teile: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
