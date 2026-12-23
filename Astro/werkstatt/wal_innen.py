# Astro räumt auf – Flaggschiff Wal W56 von innen (Teil 12)
# Aufruf: blender -b -P Astro/werkstatt/wal_innen.py -- Astro/modelle/si-w56.glb
# Schiffskoordinaten wie wal.py. Unterdeck y 3,0: Maschinenraum z −13,4..−7,1, Laderaum bis 10,1 (500 Plätze für Kisten), Eingangshalle bis 19,4
# mit Schleuse rechts (z 13,3..14,96) und Treppe. Oberdeck y 8,4: Drohnendeck z −6..3,65, Quartier bis 11,1, Panoramadeck unter der Glasstirn.
# Der Pilotenplatz ist das Cockpit aus cockpit.py (Auge bei 0 / 10,0 / 22,4), von dort kommen auch die Rippen der Glasstirn.
# Wege, Türen und Bildschirme stehen in js/daten/schiffsraeume.js (gleiche Zahlen).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bausteine as B, innenausbau as I, wal
from innenausbau import H, M, D, O, T, WARM, KALT, TUERKIS, BERNSTEIN, feld, flaeche, wandfeld
from mathutils import Matrix, Vector
import random
# Böden mit eigenem Namen, damit das Spiel ihnen die passende Struktur gibt (js/kern/oberflaeche.js): glatter Belag, Tränenblech, Holzdielen
B.MATERIALIEN.update({'boden_innen': ((.20, .225, .25), .45, .2, None, 0), 'boden_deck': ((.20, .22, .24), .48, .5, None, 0), 'stoff_holz_hell': ((.215, .122, .068), .66, 0.0, None, 0), 'stoff_holz_dunkel': ((.128, .068, .037), .7, 0.0, None, 0)})
BI, BD, HOLZ = 'boden_innen', 'boden_deck', ('stoff_holz', 'stoff_holz_hell', 'stoff_holz', 'stoff_holz_dunkel')
PI = math.pi; P = 'container_petrol'; LIEGE = (-PI / 2, 0, 0)
I.feld.__defaults__ = (.03, .01, .012, .85, 0.0); I.flaeche.__defaults__ = (1.1, 0.0)          # großes Schiff: Flächen gröber teilen, das hält die Datei klein
UD, OD = 3.0, 8.4                                                 # Bodenhöhen: Unterdeck, Oberdeck
AUGE = (0, 10.0, 22.4)
def sp(r): return r + [(-x, y) for x, y in reversed(r)]
HECK = sp([(2.0, UD), (3.9, 4.6), (4.4, 6.2), (4.0, 7.6), (1.4, 7.9)])
SCHOTT = sp([(4.6, UD), (5.7, 4.6), (6.0, 6.4), (5.4, 7.6), (1.4, 7.9)])
LADE = sp([(5.7, UD), (6.7, 4.6), (6.9, 6.4), (6.2, 7.6), (1.4, 7.9)])
HALLE = sp([(4.5, UD), (4.9, 3.9), (4.9, 6.9), (4.2, 7.6), (1.4, 7.9)])
DROHNEN = sp([(5.6, OD), (6.0, 9.4), (5.8, 10.9), (4.2, 12.3), (2.4, 12.8)])
WOHNEN = sp([(6.5, OD), (7.1, 9.5), (6.9, 10.9), (5.2, 11.9), (1.4, 12.2)])
SCHLEUSE = dict(x0=-6.65, x1=-5.0, z0=13.3, z1=14.96, y0=UD, y1=5.2, aussen=(-6.7, -7.6))
LOCH = (1.9, 3.8, 13.4, 18.1)                                     # Treppenauge im Oberdeck
KISTEN = [(x * s, y, z) for y in (3.08, 3.9, 4.72, 5.54, 6.36) for z in [-3.2 + i * .8 for i in range(17)] for x in (3.5, 4.3, 5.1) for s in (1, -1) if x < 5 or z > -3]      # 500 Plätze, Reihenfolge wie im Spiel

def kammer(b, fest):
    K = SCHLEUSE; I.kammer(b, fest, **K)
    if not fest: return
    for z, s in ((K['z0'], 1), (K['z1'], -1)):                    # Laibung zwischen Kammer und schräger Schiffshaut
        for Q, m in (([(-6.7, UD), (-6.7, 4.0), (-7.85, 4.0), (-7.55, 3.55), (-6.8, UD)], M), ([(-7.6, 4.0), (-7.6, 5.15), (-8.35, 5.15), (-7.85, 4.0)], H)):
            V = [(x, y) for x, y in Q]; n = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(V, V[1:] + V[:1]))
            if n * s < 0: V.reverse()
            b.platte(m, V, .05, (0, 0, z - s * .01), fase=0)
    flaeche(b, M, [(-6.7, 5.2, K['z0']), (-6.7, 5.2, K['z1']), (-8.35, 5.2, K['z1']), (-8.35, 5.2, K['z0'])])

# ---------- Hilfen ----------
def decks(b, x0, x1, z0, z1, y, mat=BI, r=1.15):                   # Bodenplatten ohne Laufbahn
    b.kasten(D, (x1 - x0, .08, z1 - z0), ((x0 + x1) / 2, y - .075, (z0 + z1) / 2), fase=0); n, k = max(1, round((x1 - x0) / r)), max(1, round((z1 - z0) / r))
    for i in range(n):
        for j in range(k): a, c, u, v = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * j / k, z0 + (z1 - z0) * (j + 1) / k; feld(b, mat, [(c, y, u), (a, y, u), (a, y, v), (c, y, v)], dick=.03, hoch=-.035, raster=.6, fase=.008)
def dielen(b, x0, x1, z0, z1, y, rnd, breit=.21):                 # Holzboden: lange Dielen in drei Tönen, Stöße versetzt
    b.kasten(D, (x1 - x0, .08, z1 - z0), ((x0 + x1) / 2, y - .075, (z0 + z1) / 2), fase=0); n = max(1, round((x1 - x0) / breit))
    for i in range(n):
        a, c, z = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0
        while z < z1 - .01:
            e = z + rnd.uniform(1.4, 2.9) * (rnd.uniform(.3, 1) if z == z0 else 1); e = z1 if e > z1 - .5 else e
            feld(b, rnd.choice(HOLZ), [(c, y, z), (a, y, z), (a, y, e), (c, y, e)], dick=.03, luft=.003, hoch=-.035, raster=1.2, fase=.005); z = e
def schild(b, text, pos, dreh, mat='leucht_raum', breit=1.8, g=.15):
    K = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'); I.kasten_an(b, D, K, (breit, .24, .05), fase=.012); I.text_an(b, mat, K, text, g, (0, 0, .028))
def gelaender(b, pts, y, h=1.0):                                  # Geländer mit Glasfeld: pts = [(x, z), …]
    V = [Vector((x, y, z)) for x, z in pts]; I.handlauf(b, [v + Vector((0, h, 0)) for v in V], .028)
    for p, q in zip(V, V[1:]):
        n = max(1, round((q - p).length / 1.3)); [b.stab(D, p.lerp(q, i / n), p.lerp(q, i / n) + Vector((0, h, 0)), .024, 8) for i in range(n + 1)]; b.stab(T, p + Vector((0, .06, 0)), q + Vector((0, .06, 0)), .012, 6)
        for u in (.35, .68): b.stab('metall_blank', p + Vector((0, h * u, 0)), q + Vector((0, h * u, 0)), .012, 6)
def blatt(b, mat, p, m, z, q):                                    # vier Ecken, in der Mitte geknickt, zeigt nach vorn
    bm = bmesh.new(); a, c, d, e = (bm.verts.new(v) for v in (p, m + q - Vector((0, 0, .02)), z, m - q - Vector((0, 0, .02)))); f = [bm.faces.new((a, d, c)), bm.faces.new((a, e, d))]; bm.normal_update()
    for x in f:
        if x.normal.z < 0: x.normal_flip()
    b._rein(mat, bm)
def pflanzwand(b, w, h, rnd):                                     # im Rahmen: Rückseite z = 0
    b.kasten(D, (w, h, .1), (0, h / 2, .05), fase=.02); b.kasten('stoff_holz', (w + .1, .12, .3), (0, .06, .15), fase=.02); b.kasten('stoff_holz', (w + .1, .08, .22), (0, h, .11), fase=.02); b.kasten('leucht_raum', (w - .2, .014, .05), (0, h - .05, .18), fase=0); b.lampe((0, h - .3, .5), WARM, .45, 2.4)
    b.kasten(D, (w - .16, h - .3, .03), (0, h / 2 + .02, .105), fase=0)
    for i in range(int(w * h * 150)):                              # Blätter: gefaltete Rauten, nach unten hängend
        x, y, g, a, k = rnd.uniform(-w / 2 + .1, w / 2 - .1), rnd.uniform(.22, h - .1), rnd.uniform(.05, .11), rnd.uniform(-.7, .7), rnd.uniform(.25, .75); v = Vector((x, y, .13 + rnd.uniform(0, .09))); d = Vector((math.sin(a), -math.cos(a), k)).normalized(); q = Vector((math.cos(a), math.sin(a), 0)) * g * .42; blatt(b, ('stoff_gruen', 'stoff_moos')[rnd.random() < .45], v, v + d * g * .9, v + d * g * 2, q)
def kiste(b, g=.72, i=0):                                         # Transportkiste (500 Teile): Mitte unten im Ursprung
    m = (H, P)[i]; b.kasten(m, (g, g * .92, g), (0, g * .5, 0), fase=.03); b.kasten(D, (g * .9, .05, g * .9), (0, .025, 0), fase=0)
    for s in (-1, 1): b.kasten(D, (.07, g * .94, g + .015), (s * g * .33, g * .5, 0), fase=0); b.kasten(O if i == 0 else H, (g * .4, g * .26, g + .012), (0, g * .64, 0), fase=0) if s > 0 else None
    b.kasten('leucht_anzeige' if i else 'leucht_gruen', (.12, .03, g + .02), (0, g * .3, 0), fase=0)
def drohne(b, pos, dreh=0.0):
    R0 = b.R; b.R = (R0 or Matrix.Identity(4)) @ Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'); wal.drohne(b); b.R = R0
def stirnrand(z): p = wal.FORM.punkt(1, z) - wal.FORM.normale(1, z).normalized() * .2; return p
def bodenrand(z):                                                 # halbe Bodenbreite unter der Glasstirn
    z = min(z, 25.3); r = [wal.FORM.punkt(k, z) for k in range(0, 5)]
    for p, q in zip(r, r[1:]):
        if min(p.y, q.y) <= OD <= max(p.y, q.y): return p.lerp(q, (OD - p.y) / (q.y - p.y)).x - .42

# ---------- Unterdeck ----------
def unterdeck(b, rnd):
    # Maschinenraum: zwei Schwungräder für die Fluke, hinten der Reaktor
    ART = [['m', 't'], ['g', 't'], ['t', 'g', 'l'], ['m', 'd'], ['d', 'm'], ['m', 'd'], ['l', 'g', 't'], ['t', 'g'], ['t', 'm']]
    L = I.raum(b, [(-13.4, HECK), (-7.15, SCHOTT)], ART, 1.05, 31); [I.spant(b, L(z), .2, .14) for z in (-11.4, -9.3)]; I.spant(b, L(-13.3), licht=None); I.spant(b, L(-7.3), licht=None)
    I.schott(b, -13.4, 1, HECK, (-.001, .001, UD + .01), UD, ('m', 'd', 'g'), rahmen=None, dick=.06); I.boden(b, -2.0, 2.0, -13.4, -7.1, UD, 1.7, mats=(BD, D)); [decks(b, *((2.0, 4.0) if s > 0 else (-4.0, -2.0)), -11.2, -7.1, UD - .02, BD) for s in (-1, 1)]
    for s in (-1, 1):
        x, y = s * 2.75, UD + 1.45; b.kasten(M, (1.9, .5, 4.2), (x, UD + .22, -9.5), fase=.05); b.zylinder(D, 1.12, 1.12, 3.9, (x, y, -9.5), seg=40, fase=.05); [b.ring(H, 1.14, .1, (x, y, z), seg=44, segr=8) for z in (-11.2, -9.9, -8.6, -7.8)]; [b.ring('leucht_kern', 1.13, .045, (x, y, z), seg=44, segr=6) for z in (-10.55, -9.25)]
        for i in range(14): a = i * 2 * PI / 14; b.kasten(P if i % 2 else M, (.3, .12, 1.0), (x + math.sin(a) * 1.13, y + math.cos(a) * 1.13, -9.24 if i % 2 else -10.55), (0, 0, -a), fase=.02)
        b.zylinder('metall_blank', .3, .3, 1.7, (x * .93, y, -12.0), seg=24, fase=.04); b.zylinder(O, .5, .5, .3, (x * .95, y, -11.7), seg=24, fase=.04); b.zylinder('metall_blank', .42, .42, .2, (x, y, -7.5), seg=28, fase=.03); b.zylinder('leucht_bernstein', .16, .16, .04, (x, y, -7.38), seg=18)
        I.handlauf(b, [Vector((s * 1.35, UD + 1.0, -11.5)), Vector((s * 1.35, UD + 1.0, -7.7))], stuetzen=[(Vector((s * 1.35, UD, z)), Vector((s * 1.35, UD + 1.0, z))) for z in (-11.4, -10.2, -9.0, -7.8)]); b.stab(O, (s * 1.35, UD + .5, -11.5), (s * 1.35, UD + .5, -7.7), .016, 8)
        for k, (yy, r, m) in enumerate(((7.15, .13, 'metall_blank'), (7.42, .09, O), (6.85, .09, M))): b.stab(m, (s * (3.4 - k * .25), yy, -13.3), (s * (3.9 - k * .25), yy, -7.3), r, 12)
        I.deckenlicht(b, s * .85, 7.86, -10.2, .2, 5.2, KALT, 4.6, 4.6); b.lampe((s * 1.55, UD + 1.6, -9.9), TUERKIS, .5, 2.6)
    b.zylinder(D, .85, 1.0, .5, (0, UD + .25, -12.55), LIEGE, 36, fase=.05); b.zylinder('leucht_kern', .42, .42, 3.4, (0, UD + 2.2, -12.55), LIEGE, 28); b.zylinder(D, 1.0, .85, .9, (0, 7.45, -12.55), LIEGE, 36, fase=.05)
    for i in range(5): b.ring(H if i % 2 == 0 else O, .62, .07, (0, UD + .95 + i * .62, -12.55), LIEGE, 36, 8)
    for i in range(6): a = i * PI / 3 + PI / 6; b.stab('metall_blank', (math.sin(a) * .72, UD + .4, -12.55 + math.cos(a) * .72), (math.sin(a) * .72, 7.1, -12.55 + math.cos(a) * .72), .045, 10)
    [b.lampe((0, y, -11.4), TUERKIS, .55, 3.4) for y in (4.0, 5.6)]; b.kasten(M, (1.5, 1.0, .35), (0, UD + .5, -11.45), fase=.04); F = Matrix.Translation(Vector((0, UD + 1.04, -11.4))) @ Matrix.Rotation(-PI / 2 + .5, 4, 'X'); I.kasten_an(b, D, F, (1.4, .36, .03), fase=.006); [I.kasten_an(b, (M, 'leucht_anzeige', 'leucht_gruen', M, 'leucht_bernstein')[i % 5], F, (.07, .05, .02), (-.6 + (i % 13) * .1, .08 - (i // 13) * .12, .02), fase=.005) for i in range(26)]
    # Trennwand Maschinenraum – Laderaum
    TL = (-.7, .7, UD + 2.3)
    I.schott(b, -7.1, -1, SCHOTT, TL, UD, ('m', 'o', 'd')); I.schott(b, -7.1, 1, SCHOTT, TL, UD, ('g', 'm', 'g')); schild(b, 'MASCHINENRAUM', (0, 5.75, -7.02), 0, breit=2.1); schild(b, 'LADERAUM', (0, 5.75, -7.18), PI)
    # Laderaum
    ART = [['m'], ['g', 'm', 'g', 't'], ['g', 'g', 'l'], ['m', 'g'], ['d', 'm'], ['m', 'g'], ['g', 'g', 'l'], ['g', 't', 'g', 'm'], ['m']]
    L = I.raum(b, [(-7.05, SCHOTT), (-1.2, LADE), (10.05, LADE)], ART, 1.2, 32); [I.spant(b, L(z), .2, .16) for z in (-4.0, -1.0, 2.0, 5.0, 8.0)]; I.spant(b, L(9.95), licht=None); I.spant(b, L(-6.95), licht=None)
    I.boden(b, -2.95, 2.95, -7.1, 10.1, UD, 2.6, 1.2, mats=(BD, D)); [decks(b, *((2.95, 5.7) if s > 0 else (-5.7, -2.95)), -4.0, 10.1, UD, BD, 1.4) for s in (-1, 1)]; [decks(b, *((2.95, 4.7) if s > 0 else (-4.7, -2.95)), -7.1, -4.0, UD, BD, 1.4) for s in (-1, 1)]
    for s in (-1, 1):
        I.deckenlicht(b, s * 2.35, 7.82, 1.6, .3, 15.4, KALT, 15, 6.4, stueck=1.5); b.kasten('warn', (.12, .008, 13.4), (s * 2.8, UD + .002, 3.2), fase=0)
        for z in [-3.62 + i * 1.6 for i in range(9)] + [9.98]:                      # Regale: 5 Lagen, 3 Kisten tief
            for x in (3.06, 5.52): b.kasten(D, (.09, 4.35, .07), (s * x, UD + 2.18, z), fase=.012)
            b.kasten(O, (.1, .3, .08), (s * 3.055, UD + .16, z), fase=.012)
        for j in range(5):
            y = UD + .05 + j * .82; b.kasten(M, (.08, .07, 13.6), (s * 3.05, y - .01, 3.18), fase=.012); b.kasten(M, (2.4, .025, 13.6), (s * 4.3, y, 3.18), fase=0); b.kasten(T if j in (1, 3) else H, (.012, .03, 13.4), (s * 3.004, y, 3.18), fase=0)
            for i in range(17): b.kasten('leucht_anzeige' if (i + j) % 4 else 'leucht_bernstein', (.01, .025, .1), (s * 3.0, y - .035, -3.2 + i * .8), fase=0) if j % 2 == 0 else None
        b.kasten(D, (2.5, .12, 13.7), (s * 4.3, UD + 4.36, 3.18), fase=.02); b.kasten(P, (.1, .34, 13.7), (s * 3.05, UD + 4.45, 3.18), fase=.03)
        for i, t in enumerate(('A', 'B', 'C')): K = Matrix.Translation(Vector((s * 2.99, UD + 4.45, -.8 + i * 4.2))) @ Matrix.Rotation(-s * PI / 2, 4, 'Y'); I.text_an(b, 'leucht_raum', K, 'WAL-LAGER %s%d' % (t, 1 if s > 0 else 2), .2, (0, 0, .004))
    # Förderband vom Maul, darunter Recycler (links) und Kistenpacker (rechts)
    b.kasten(D, (1.1, .16, 14.6), (0, 7.12, 2.6), fase=.03); [b.kasten(O, (.08, .3, 14.6), (s * .58, 7.2, 2.6), fase=.02) for s in (-1, 1)]; [b.zylinder('metall_blank', .06, .06, 1.0, (0, 7.24, -4.5 + i * .5), (0, PI / 2, 0), 10) for i in range(29)]; [b.kasten(M, (.12, .7, .12), (s * .62, 7.5, z), fase=.02) for s in (-1, 1) for z in (-3.6, 0, 3.6, 7.2)]
    for i in range(16): g = rnd.uniform(.14, .3); b.kasten(rnd.choice((M, H, 'metall_blank', O, P)), (g, g * .7, g * 1.2), (rnd.uniform(-.3, .3), 7.36 + g * .3, -4.2 + i * .86), (rnd.uniform(-.5, .5), rnd.uniform(0, 3), rnd.uniform(-.5, .5)), fase=.02)
    for s, name in ((1, 'RECYCLER'), (-1, 'KISTENPACKER')):
        S0 = Vector((0, 7.05, -4.6)); b.kasten(D, (1.5, .5, 1.3), (s * .55, 7.0, -4.9), fase=.05); b.stab(M, (s * .9, 6.95, -4.9), (s * 2.5, 6.15, -5.4), .42, 16); b.ring(O, .43, .05, (s * 1.7, 6.55, -5.15), (0, -s * 1.25, 0), 26, 6)
        m = P if s > 0 else H; b.kasten(D, (2.5, .2, 2.7), (s * 3.05, UD + .1, -5.45), fase=.03); b.kasten(m, (2.3, 2.1, 2.5), (s * 3.05, UD + 1.25, -5.45), fase=.12); b.kasten(M, (2.33, .3, 2.53), (s * 3.05, UD + 2.02, -5.45), fase=.05); b.kasten(D, (1.5, .7, 1.5), (s * 2.9, UD + 2.65, -5.45), fase=.08); b.kasten('warn', (.02, .1, 2.2), (s * 1.89, UD + .3, -5.45), fase=0)
        F = Matrix.Translation(Vector((s * 1.9, UD + 1.25, -5.45))) @ Matrix.Rotation(-s * PI / 2, 4, 'Y')
        I.kasten_an(b, D, F, (1.0, .74, .06), (-s * .62, .34, .0), fase=.02); I.kasten_an(b, D, F, (.95, .9, .05), (s * .62, .1, 0), fase=.03); I.text_an(b, 'leucht_raum', F, name, .15, (0, .95, .02)); I.kasten_an(b, M, F, (1.0, .12, .3), (-s * .62, -.18, .12), (.4, 0, 0), fase=.02); [I.kasten_an(b, ('leucht_gruen', M, 'leucht_bernstein', M, 'leucht_anzeige', M)[i], F, (.08, .04, .03), (-s * .62 - .35 + i * .14, -.1, .24), (.4, 0, 0), fase=.006) for i in range(6)]
        if s > 0: I.rund_an(b, 'leucht_bernstein', F, .3, .03, (.62, .12, .02), seg=28); [I.kasten_an(b, D, F, (.05, .8, .05), (.62 + (i - 2) * .13, .12, .05), fase=.01) for i in range(5)]; b.lampe((s * 1.5, UD + 1.4, -4.9), BERNSTEIN, .45, 2.4)       # Blick in die Presse
        else:
            I.kasten_an(b, 'leucht_anzeige', F, (.8, .72, .01), (-.62, .1, .026), fase=0); b.lampe((s * 1.5, UD + 1.4, -4.9), KALT, .35, 2.2); [b.zylinder('metall_blank', .05, .05, .9, (s * 1.45, UD + .2, -6.1 + .0 + i * .16), (0, PI / 2, 0), 10) for i in range(8)]
    b.rahmen((-1.45, UD + .26, -5.5)); kiste(b, .72, 1); b.rahmen()
    # Trennwand zur Eingangshalle mit breiter Tür
    TL = (-1.1, 1.1, UD + 2.6)
    I.schott(b, 10.1, -1, LADE, TL, UD, ('m', 'o', 'g')); I.schott(b, 10.1, 1, HALLE, TL, UD, ('g', 'm', 'g')); schild(b, 'LADERAUM', (0, 6.05, 10.18), 0, breit=2.0, g=.18); schild(b, 'EINGANG', (0, 6.05, 10.02), PI, breit=2.0, g=.18); I.schirmrahmen(b, (-2.6, UD + 1.6, 10.22), .95, .6, 0)
    # Eingangshalle
    ART = [['m'], ['g', 'g', 'm', 'g'], ['g', 'l'], ['m', 'g'], ['d'], ['m', 'g'], ['g', 'l'], ['g', 'g', 'm', 'g'], ['m']]; lz = LOCH[2:]
    n = 0
    for z0, z1 in ((10.15, 13.25), (13.25, 15.01), (15.01, 19.4)):
        n += 1; L = I.raum(b, [(z0, HALLE), (z1, HALLE)], ART, 1.0 if n != 2 else .88, 32 + n, auslassen=lambda i, a, c, n=n: (n == 2 and i > 6) or (i == 3 and (a + c) / 2 > lz[0] - .1 and (a + c) / 2 < lz[1])); [I.spant(b, L(z), kanten=(0, 1, 2, 4, 5, 6, 7, 8) if z > 13 else None, licht=T) for z in {1: (10.3, 13.1), 2: (), 3: (15.15, 17.2)}[n]]
    I.spant(b, L(19.3), licht=None); I.boden(b, -4.5, 4.5, 10.1, 19.4, UD, 2.0, 1.1, mats=(BI, D)); x1 = SCHLEUSE['x1'] + .1; Z0, Z1 = SCHLEUSE['z0'] - .05, SCHLEUSE['z1'] + .05
    I.wand_x(b, x1, 1, Z0, Z1, UD, 6.9, (13.63, 14.63, UD + 2.05), rnd); I.tuerrahmen(b, (SCHLEUSE['x1'] + .05, UD, 14.13), 1.0, 2.05, PI / 2, .1, O); kammer(b, False); schild(b, 'SCHLEUSE', (x1 + .05, 5.55, 14.13), PI / 2, 'leucht_bernstein', 1.4)
    for z in (Z0, Z1): b.kasten(D, (.44, .95, .06), (-4.7, UD + .47, z), fase=.01)
    [I.deckenlicht(b, x, 7.86, z, .5, 2.0, WARM, 2.8, 4.6) for x, z in ((-1.2, 11.8), (-1.2, 15.0), (-1.2, 18.0), (1.0, 11.8))]
    b.rahmen((-4.62, UD, 11.7), PI / 2); I.anzugplatz(b, 1.15); b.rahmen(); b.rahmen((-4.6, UD, 16.9), PI / 2); I.bank_tisch(b, 1.8, False); b.rahmen()
    # Stirnwand: Wal als Relief
    I.schott(b, 19.4, -1, HALLE, (-.001, .001, UD + .01), UD, ('m', 'o', 'g'), rahmen=None, dick=.06); K = Matrix.Translation(Vector((-1.2, 5.5, 19.3))) @ Matrix.Rotation(PI, 4, 'Y'); walbild(b, K, 3.6); I.text_an(b, 'leucht_raum', K, 'WAL W56', .3, (0, -1.15, .02)); I.text_an(b, 'leucht_tuerkis', K, 'NORDSTERN-WERFT', .13, (0, -1.45, .02))
    # Treppe zum Panoramadeck
    zs, n = (10.9, 18.1), 18; x0, x1 = 2.0, 3.7; I.treppe(b, x0, x1, *zs, UD, OD, n)
    for x in (x0 - .04, x1 + .04): b.traeger_(D, (x, UD - .1, 10.75), (x, OD - .12, 18.1)); I.handlauf(b, [Vector((x, UD + 1.0, 10.95)), Vector((x, OD + 1.0, 18.05))], .028, [(Vector((x, UD + (OD - UD) * t, 10.9 + 7.2 * t)), Vector((x, UD + 1.0 + (OD - UD) * t, 10.95 + 7.1 * t))) for t in (.02, .2, .4, .6, .8)])
    V = [(x0 - .02, UD, 18.05), (x0 - .02, UD, 12.0), (x0 - .02, UD + .75, 12.0), (x0 - .02, OD - .5, 18.05)]                # Verkleidung unter der Treppe
    flaeche(b, D, [V[1], V[0], V[3], V[2]], hoch=-.012)
    for i in range(6):
        a, c = 12.0 + i * 1.0, 12.96 + i * 1.0; h = lambda z: UD + .62 + (z - 12.0) * .75 - .35; feld(b, (H, P, H, H, P, H)[i], [(x0 - .02, UD + .08, a), (x0 - .02, UD + .08, c), (x0 - .02, h(c), c), (x0 - .02, max(UD + .3, h(a)), a)], dick=.04); b.kasten('metall_blank', (.03, .03, .3), (x0 - .08, UD + .3 + i * .02, (a + c) / 2), fase=.008)
    b.lampe((2.85, 6.6, 14), WARM, .8, 3.6); b.kasten(T, (.012, .02, 6.0), (x0 - .07, UD + .06, 15.0), fase=0)
    for (xa, xb) in ((x0 - .02, 1.4), (4.2, 3.78)): flaeche(b, D, [(min(xa, xb), 7.88 if xb < 3 else 7.62, lz[0]), (min(xa, xb), 7.88 if xb < 3 else 7.62, lz[1]), (max(xa, xb), 7.84 if xb < 3 else 7.6, lz[1]), (max(xa, xb), 7.84 if xb < 3 else 7.6, lz[0])][::-1])
    LX0, LX1, LZ0, LZ1 = LOCH                                       # Laibung im Treppenauge
    for a, c in (((LX0, LZ0), (LX0, LZ1)), ((LX1, LZ1), (LX1, LZ0)), ((LX1, LZ0), (LX0, LZ0)), ((LX0, LZ1), (LX1, LZ1))): V = [(c[0], 7.55, c[1]), (a[0], 7.55, a[1]), (a[0], OD - .02, a[1]), (c[0], OD - .02, c[1])]; m = Vector(((LX0 + LX1) / 2, 8, (LZ0 + LZ1) / 2)); n_ = (Vector(V[1]) - Vector(V[0])).cross(Vector(V[3]) - Vector(V[0])); V = V if n_.dot(m - Vector(V[0])) > 0 else [V[1], V[0], V[3], V[2]]; feld(b, H, V, dick=.02)

def walbild(b, K, w):                                             # flaches Relief eines Wals, Breite w
    o = [(-1, .05), (-.9, .17), (-.7, .27), (-.4, .32), (-.05, .3), (.3, .2), (.6, .08), (.8, .1), (1, .3), (1.02, .22), (.9, .02), (1.0, -.16), (.96, -.2), (.76, -.02), (.55, -.08), (.2, -.16), (-.1, -.2), (-.5, -.2), (-.85, -.12)]
    import bmesh; bm = bmesh.new(); s = w / 2; f = bm.faces.new([bm.verts.new((x * s, y * s, .02)) for x, y in reversed(o)]); b._rein(P, bm, K); fl = [(-.42, -.18), (-.12, -.46), (-.04, -.44), (-.14, -.18)]; bm = bmesh.new(); bm.faces.new([bm.verts.new((x * s, y * s, .03)) for x, y in fl]); b._rein(H, bm, K)
    for i in range(4): I.kasten_an(b, H, K, (.5 * s, .012 * s, .01), (-.62 * s + i * .03 * s, (-.02 - i * .035) * s, .026), (0, 0, -.12), fase=0)
    I.rund_an(b, 'leucht_raum', K, .022 * s, .01, (-.72 * s, .06 * s, .03), seg=14); [I.kasten_an(b, T, K, (.012 * s, .14 * s, .01), ((-.42 + dx) * s, .42 * s, .02), (0, 0, -dx * 5), fase=0) for dx in (-.07, 0, .07)]

# ---------- Oberdeck ----------
def oberdeck(b, rnd):
    # Drohnendeck
    ART = [['m'], ['g', 'g', 't', 'g'], ['g', 'l', 'g'], ['m', 'g'], ['d', 'm'], ['m', 'g'], ['g', 'l', 'g'], ['g', 't', 'g', 'g'], ['m']]
    L = I.raum(b, [(-6.0, DROHNEN), (3.6, DROHNEN)], ART, 1.2, 41, auslassen=lambda i, a, c: i == 4 and a > -3.7 and c < 1.3); [I.spant(b, L(z), .2, .16, kanten=None if abs(z + 1.2) > 2.6 else (0, 1, 2, 3, 5, 6, 7, 8)) for z in (-4.4, -2.0, .4, 2.6)]; I.spant(b, L(-5.9), licht=None); I.spant(b, L(3.5), licht=None)
    I.boden(b, -5.6, 5.6, -6.0, 3.65, OD, 2.0, 1.2, mats=(BI, D)); I.schott(b, -6.0, 1, DROHNEN, (-.001, .001, OD + .01), OD, ('m', 'o', 'g'), rahmen=None, dick=.06)
    x, y, z = 0, OD, wal.BLASLOCH[2]                                # Aufzug unter dem Blasloch
    flaeche(b, D, [(2.4, 13.5, -3.6), (-2.4, 13.5, -3.6), (-2.4, 13.5, 1.2), (2.4, 13.5, 1.2)][::-1]); [flaeche(b, D, V) for V in ([(2.4, 12.8, -3.6), (2.4, 12.8, 1.2), (2.4, 13.5, 1.2), (2.4, 13.5, -3.6)], [(-2.4, 12.8, 1.2), (-2.4, 12.8, -3.6), (-2.4, 13.5, -3.6), (-2.4, 13.5, 1.2)], [(-2.4, 12.8, -3.6), (2.4, 12.8, -3.6), (2.4, 13.5, -3.6), (-2.4, 13.5, -3.6)], [(2.4, 12.8, 1.2), (-2.4, 12.8, 1.2), (-2.4, 13.5, 1.2), (2.4, 13.5, 1.2)])]
    b.ring(H, 2.15, .16, (0, 12.9, z), LIEGE, 48, 10); b.ring('leucht_raum', 1.95, .035, (0, 12.82, z), LIEGE, 48, 6); b.zylinder(M, 1.9, 1.9, .1, (0, 13.3, z), LIEGE, 40, fase=.02); [b.kasten(P if i % 2 else D, (.5, .06, 1.2), (math.sin(i * PI / 4) * 1.15, 13.22, z + math.cos(i * PI / 4) * 1.15), (0, i * PI / 4, 0), fase=.02) for i in range(8)]; [b.lampe((math.sin(i * PI / 2) * 1.5, 12.5, z + math.cos(i * PI / 2) * 1.5), KALT, 1.3, 5) for i in range(4)]
    b.zylinder(D, 2.0, 2.05, .3, (0, OD + .13, z), LIEGE, 44, fase=.04); b.ring('warn', 1.9, .05, (0, OD + .29, z), LIEGE, 44, 6); b.zylinder(M, 1.55, 1.55, .06, (0, OD + .3, z), LIEGE, 40, fase=.01); b.ring(T, 2.03, .02, (0, OD + .2, z), LIEGE, 44, 6); b.zylinder('metall_blank', .3, .3, .4, (0, OD + .5, z), LIEGE, 22, fase=.03); b.zylinder(O, .5, .42, .12, (0, OD + .72, z), LIEGE, 24, fase=.02); drohne(b, (0, OD + 1.5, z), .6)
    for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4): q = Vector((math.sin(a) * 2.02, 0, math.cos(a) * 2.02 + z)); b.stab('metall_blank', q + Vector((0, OD, 0)), q + Vector((0, 12.9, 0)), .06, 12); b.kasten(O, (.2, .3, .2), q + Vector((0, OD + .4, 0)), (0, a, 0), fase=.03)
    for s in (-1, 1):                                               # Startluken zu den Flossen
        for i, zz in enumerate((1.75, -4.15)):
            K = Matrix.Translation(Vector((s * 5.88, 10.0, zz))) @ Matrix.Rotation(-s * PI / 2, 4, 'Y'); I.rund_an(b, D, K, .78, .12, seg=36, fase=.03); I.rund_an(b, H, K, .66, .14, (0, 0, .02), seg=36, fase=.03); I.rund_an(b, P, K, .5, .14, (0, 0, .04), seg=36, fase=.02); [I.kasten_an(b, 'metall_blank', K, (.07, .24, .06), (math.sin(w) * .62, math.cos(w) * .62, .1), (0, 0, -w), fase=.012) for w in [k * PI / 3 for k in range(6)]]; I.kasten_an(b, O, K, (.5, .09, .08), (0, 0, .14), fase=.02); I.text_an(b, 'leucht_tuerkis', K, 'START %d' % (1 + i + (0 if s > 0 else 2)), .16, (0, .95, .06)); I.kasten_an(b, 'leucht_gruen', K, (.3, .03, .02), (0, -.92, .05), fase=0)
    I.deckenlicht(b, 3.4, 12.42, -1.2, .3, 7.4, KALT, 6, 5.4, stueck=1.2); I.deckenlicht(b, -3.4, 12.42, -1.2, .3, 7.4, KALT, 6, 5.4, stueck=1.2)
    b.rahmen((5.5, OD, -1.3), -PI / 2); W = 3.2; b.kasten(D, (W, .1, .7), (0, .05, .4), fase=0); b.kasten('metall_blank', (W + .06, .06, .95), (0, .93, .48), fase=.015); b.kasten(O, (W + .06, .03, .02), (0, .87, .96), fase=.004)      # Werkbank mit offener Drohne
    for i in range(5): x = -W / 2 + (i + .5) * W / 5; b.kasten(M if i % 2 else P, (W / 5 - .02, .76, .8), (x, .5, .44), fase=.015); [b.kasten('metall_blank', (.26, .02, .03), (x, .28 + j * .25, .85), fase=.005) for j in range(3)]
    b.kasten(D, (W - .1, .9, .05), (0, 1.62, .12), (-.1, 0, 0), fase=.012); [b.kasten('metall_blank' if i % 3 else O, (.03, .5 - (i % 4) * .07, .02), (-1.3 + i * .17, 1.66, .19), (-.1, 0, 0), fase=.005) for i in range(8)]; [b.kasten((P, H, O)[i % 3], (.24, .17, .16), (.35 + (i % 4) * .28, 1.4 + (i // 4) * .24, .24), fase=.02) for i in range(8)]; [b.lampe((x, 2.1, .7), KALT, .5, 2.4) for x in (-1, .1, 1.1)]
    b.kugel(H, .4, (-.5, 1.28, .5), seg=20, scale=(1, .7, 1.2)); b.kasten(D, (.4, .16, .4), (-.5, 1.42, .5), fase=.03); [b.kasten('leucht_anzeige' if i % 2 else 'leucht_gruen', (.06, .02, .06), (-.62 + i * .08, 1.51, .5), fase=0) for i in range(4)]; b.ring(O, .3, .045, (.45, 1.02, .5), LIEGE, 24, 6); b.ring(O, .3, .045, (1.05, 1.02, .55), LIEGE, 24, 6); b.zylinder(D, .1, .1, .1, (.45, 1.0, .5), LIEGE, 16); b.rahmen()
    b.rahmen((-5.5, OD, -1.2), PI / 2); I.pult(b, 3.0, 3, 1.0, .6, (.2, .12)); b.rahmen(); b.lampe((-4.6, OD + 1.5, -1.2), TUERKIS, .5, 2.6); schild(b, 'DROHNEN-LEITSTAND', (-5.62, 11.15, -1.2), PI / 2, 'leucht_tuerkis', 2.3)
    b.rahmen((0, OD, -5.9)); b.kasten(M, (4.4, 2.3, .5), (0, 1.2, .27), fase=.04)                       # Akku-Regal
    for i in range(5):
        for j in range(3): b.kasten(D, (.76, .62, .06), (-1.68 + i * .84, .5 + j * .72, .53), fase=.015); b.kasten((P, H, P, H, O)[(i + j) % 5], (.62, .46, .2), (-1.68 + i * .84, .5 + j * .72, .5), fase=.03); b.kasten('leucht_gruen' if (i * 2 + j) % 5 else 'leucht_bernstein', (.3, .03, .02), (-1.68 + i * .84, .62 + j * .72, .6), fase=0)
    b.rahmen(); schild(b, 'LADESTATION', (0, 11.1, -5.88), 0, 'leucht_bernstein', 1.8)
    TL = (-.8, .8, OD + 2.3)
    I.schott(b, 3.65, -1, DROHNEN, TL, OD, ('m', 'o', 'g')); I.schott(b, 3.65, 1, WOHNEN, TL, OD, ('g', 'm', 'g')); schild(b, 'QUARTIER', (0, 11.1, 3.57), PI); schild(b, 'DROHNENDECK', (0, 11.1, 3.73), 0, breit=2.0)
    # Quartier: ein Zuhause zum Mitnehmen
    WZ = ((5.1, 6.1), (6.4, 7.4), (7.7, 8.7)); ART = [['m', 'g'], ['g', 'g', 'm'], ['g'], ['g', 'm'], ['d', 'm'], ['g', 'm'], ['g'], ['g'], ['m', 'g']]
    I.raum(b, [(3.7, WOHNEN), (4.9, WOHNEN)], ART, 1.2, 42); L = I.raum(b, [(4.9, WOHNEN), (8.9, WOHNEN)], ART, 1.0, 43, auslassen=lambda i, a, c: i == 7); L2 = I.raum(b, [(8.9, WOHNEN), (11.1, WOHNEN)], ART, 1.1, 44); I.spant(b, L(4.95), licht=T); I.spant(b, L(8.85), licht=T)
    A, C = Vector((-6.9, 10.9, 0)), Vector((-7.1, 9.5, 0))                                               # Fensterwand rechts: drei Scheiben
    for za, zb in ((4.9, 5.2), (6.1, 6.5), (7.4, 7.8), (8.7, 8.9)): b.kasten(H, (.14, 1.46, zb - za), (-7.03, 10.2, (za + zb) / 2), (0, 0, -.14), fase=.03)
    [b.kasten(D, (.3, .1, 4.0), (x, y, 6.9), fase=.02) for x, y in ((-7.0, 9.53), (-6.86, 10.9))]; b.kasten('leucht_raum', (.03, .02, 3.8), (-6.72, 10.84, 6.9), fase=0); b.lampe((-6.2, 10.6, 5.9), KALT, .4, 2.4); b.lampe((-6.2, 10.6, 7.9), KALT, .4, 2.4)
    I.boden(b, -.8, .8, 3.65, 11.1, OD, 1.6, 1.2); [b.kasten(T, (.022, .012, 7.35), (s * .83, OD - .01, 7.375), fase=0) for s in (-1, 1)]; [dielen(b, *((.86, 6.5) if s > 0 else (-6.5, -.86)), 3.65, 11.1, OD, rnd) for s in (-1, 1)]; [b.kasten(D, (.06, .06, 7.45), (s * .83, OD - .05, 7.375), fase=0) for s in (-1, 1)]
    [I.deckenlicht(b, x, 12.0 if abs(x) > 1 else 12.16, 7.3, .4, 5.6, WARM, 5.4, 4.8, stueck=1.4) for x in (-3.3, 0, 3.3)]
    for z in (5.0, 7.4): b.rahmen((6.45, OD, z), -PI / 2); I.koje(b, 2.05, 1.0, (.45, 1.75), 2.7); b.rahmen()          # Kojen links
    b.rahmen((6.45, OD, 9.75), -PI / 2); [b.kasten(H if i % 2 else P, (.6, 2.4, .6), (-.62 + i * .62, 1.22, .32), fase=.03) or b.kasten('metall_blank', (.03, .3, .04), (-.42 + i * .62, 1.2, .64), fase=.008) for i in range(3)]; b.rahmen()        # Spinde
    b.rahmen((2.9, OD, 9.3), PI); I.bank_tisch(b, 2.6, False); b.rahmen()
    b.rahmen((-6.3, OD, 5.3), PI / 2); I.kueche(b, 2.6, .7, 1.05, False); b.rahmen()       # Küchenzeile unter den Fenstern
    b.rahmen((-6.3, OD, 8.6), PI / 2); I.bank_tisch(b, 2.4); b.rahmen()
    b.rahmen((-4.1, OD, 11.0), PI); pflanzwand(b, 2.6, 2.5, rnd); b.rahmen(); b.rahmen((3.4, OD, 11.02), PI); K = Matrix.Translation(Vector((0, 1.75, .04))); I.kasten_an(b, D, K, (2.4, 1.3, .05), fase=.02); walbild(b, K @ Matrix.Translation(Vector((0, 0, .012))), 2.0); b.kasten('stoff_holz', (2.4, .5, .5), (0, .3, .27), fase=.03); [b.kasten((O, H, P)[k % 3], (.06, .26 - (k % 3) * .03, .2), (-1.0 + k * .07, .69, .25), fase=.006) for k in range(9)]; b.kugel(O, .13, (.7, .69, .27), seg=16); b.rahmen()
    b.kasten('stoff_petrol', (3.0, .02, 2.6), (3.6, OD + .012, 7.6), fase=.004); b.rahmen((3.1, OD, 6.2)); b.zylinder('stoff_holz', .55, .55, .06, (.4, .42, .6), LIEGE, 28, fase=.015); b.zylinder(D, .06, .2, .4, (.4, .2, .6), LIEGE, 16); [I.kissen(b, 'stoff_sand', (.66, .42, .66), (dx, .21, dz), (0, .5, 0), .55, 28) for dx, dz in ((-.55, .1), (1.4, .2))]; b.rahmen()
    # Panoramadeck
    TL = (-.9, .9, OD + 2.3)
    I.schott(b, 11.15, -1, WOHNEN, TL, OD, ('m', 'o', 'g')); I.schott(b, 11.15, 1, WOHNEN, TL, OD, ('g', 'm', 'g')); schild(b, 'PANORAMADECK', (0, 11.1, 11.07), PI, 'leucht_tuerkis', 2.1); schild(b, 'QUARTIER', (0, 11.1, 11.23), 0)
    L = I.raum(b, [(11.2, WOHNEN), (17.4, WOHNEN)], [['m', 'g'], ['g', 'g', 'm'], ['g', 'l'], ['g', 'm'], ['d', 'm'], ['g', 'm'], ['g', 'l'], ['g', 'g', 'm'], ['m', 'g']], 1.24, 45); [I.spant(b, L(z), .2, .16) for z in (13.2, 15.3)]; I.spant(b, L(17.3), .26, .2)
    X0, X1, Z0, Z1 = LOCH; I.boden(b, -1.6, 1.6, 11.15, 20.68, OD, 1.5, 1.2, mats=(BI, D)); decks(b, -6.5, -1.6, 11.15, 17.6, OD, BI); decks(b, 1.6, X0, Z0, Z1, OD, BI); decks(b, 1.6, 6.5, 11.15, Z0, OD, BI); decks(b, X1, 6.5, Z0, Z1, OD, BI)
    gelaender(b, [(X0 - .06, Z1), (X0 - .06, Z0 - .06), (X1 + .06, Z0 - .06), (X1 + .06, Z1)], OD); [I.deckenlicht(b, x, 12.02 if abs(x) > 1 else 12.16, 14.2, .3, 4.6, WARM, 3.4, 4.8, stueck=1.5) for x in (-3.2, 3.2)]
    # Boden unter der Glasstirn, Brüstung bis zum Glas
    zs = [17.6 + i * .77 for i in range(11)]
    for za, zb in zip(zs, zs[1:]):
        xa, xb = bodenrand(za), bodenrand(zb)
        for s in (-1, 1):
            n = 4; i0 = 1.6 if zb < 21.1 else 0; q = lambda t, z, x: (s * (i0 + (x - i0) * t), OD, z)
            for i in range(n): V = [q((i + 1) / n, za, xa), q(i / n, za, xa), q(i / n, zb, xb), q((i + 1) / n, zb, xb)]; V = V if s > 0 else [V[1], V[0], V[3], V[2]]; flaeche(b, D, V, hoch=-.035); feld(b, BI, V, dick=.03, hoch=-.035, raster=.6, fase=.008)
            pa, pb = stirnrand(za), stirnrand(zb); V = [(s * xa, OD, za), (s * xb, OD, zb), (s * pb.x, pb.y, zb), (s * pa.x, pa.y, za)]; V = V if s > 0 else [V[1], V[0], V[3], V[2]]; flaeche(b, D, V, hoch=-.03); feld(b, H if za < 23 else M, V)
            b.stab(T, Vector((s * (xa - .04), OD + .05, za)), Vector((s * (xb - .04), OD + .05, zb)), .012, 6)
    for za, zb in ((25.3, 26.2), (26.2, 27.0)):                     # vor dem Boden läuft die Brüstung zum Maul hinunter
        for s in (-1, 1): pa, pb = stirnrand(za), stirnrand(zb); t0, t1 = (za - 25.3) / 1.7, (zb - 25.3) / 1.7; x = bodenrand(25.3); V = [(s * x * (1 - t0 * .3), OD - t0 * 1.5, za), (s * x * (1 - t1 * .3), OD - t1 * 1.5, zb), (s * pb.x, pb.y, zb), (s * pa.x, pa.y, za)]; V = V if s > 0 else [V[1], V[0], V[3], V[2]]; flaeche(b, M, V)
    x = bodenrand(25.3); flaeche(b, D, [(x, OD, 25.3), (-x, OD, 25.3), (-x * .7, OD - 1.5, 27.0), (x * .7, OD - 1.5, 27.0)]); r = [wal.FORM.punkt(k, 27.0) - wal.FORM.normale(k, 27.0).normalized() * .15 for k in range(1, 9)]
    for p, q in zip(r, r[1:]): V = [(p.x, OD - 1.55, 27.0), (q.x, OD - 1.55, 27.0), tuple(q), tuple(p)]; (flaeche(b, M, V) if min(p.y, q.y) > OD - 1.5 else None)
    n = 9                                                           # Kragen zwischen Decke und Glasstirn
    for i in range(9):
        a, c = Vector((*WOHNEN[i], 17.4)), Vector((*WOHNEN[i + 1], 17.4)); k = lambda p: next((lambda u: u)(wal.FORM.punkt(8 - j / 40 * 7 if p.x < 0 else 1 + j / 40 * 7, 17.75)) for j in range(0, 41) if math.atan2(wal.FORM.punkt(8 - j / 40 * 7 if p.x < 0 else 1 + j / 40 * 7, 17.75).y - OD, abs(wal.FORM.punkt(8 - j / 40 * 7 if p.x < 0 else 1 + j / 40 * 7, 17.75).x)) >= math.atan2(p.y - OD, abs(p.x)) - 1e-6)
        u, v = k(a), k(c); u, v = (Vector((8.2 * (1 if q.x > 0 else -1), OD, 17.75)) if q.y <= OD + .01 else w for q, w in ((a, u), (c, v))); flaeche(b, H if i % 2 else P, [tuple(a), tuple(u), tuple(v), tuple(c)])
    # Sitzplätze am Glas, Fernrohr, Sofa, Leitstand rechts
    for s, z in ((1, 19.6), (-1, 19.6)): b.rahmen((s * 5.6, OD, z), s * PI / 2.3); I.sitz(b, .46); b.rahmen()
    b.rahmen((-6.35, OD, 13.4), PI / 2); I.bank_tisch(b, 3.0); b.rahmen(); b.rahmen((-6.35, OD, 16.2), PI / 2); I.pult(b, 1.9, 2, 1.0, .58, (.18, .14)); b.rahmen(); b.lampe((-5.4, OD + 1.5, 16.2), TUERKIS, .4, 2.4)
    b.rahmen((6.4, OD, 15.2), -PI / 2); I.kueche(b, 2.2, .62, 1.5); b.rahmen(); b.rahmen((6.35, OD, 12.2), -PI / 2); pflanzwand(b, 1.7, 2.3, rnd); b.rahmen()
    b.kasten(D, (.4, .08, .4), (4.9, OD + .04, 21.4), fase=.02); b.stab(M, (4.9, OD, 21.4), (4.9, OD + 1.25, 21.4), .05, 12); b.zylinder('metall_blank', .09, .12, .9, (4.95, OD + 1.36, 21.5), (-.25, .5, 0), 18, fase=.01); b.zylinder(O, .125, .125, .08, (5.1, OD + 1.45, 21.75), (-.25, .5, 0), 18)
    for z in (18.6, 20.4, 22.4): [b.lampe((s * 5.2, OD + 2.2, z), KALT, 1.0, 5) for s in (-1, 1)]; b.lampe((0, OD + 2.6, 18.6), KALT, 1.3, 5.5); [b.lampe((s * 2.9, OD + 1.5, 19.8), WARM, .8, 4.2) for s in (-1, 1)]
    # Podest mit Pilotensitz und Konsolen
    ax, ay, az = AUGE; Y = ay - .99; b.kasten(M, (3.4, Y - OD, 2.2), (0, (Y + OD) / 2, az + .15), fase=.03); [b.kasten(D, (1.9, .2, .34), (0, OD + .1 + i * .2, az - 1.42 + i * .3), fase=.02) or b.kasten(T, (1.7, .014, .012), (0, OD + .14 + i * .2, az - 1.595 + i * .3), fase=0) for i in range(2)]; b.kasten(T, (3.2, .02, .012), (0, OD + .06, az - .955), fase=0)
    b.rahmen((0, Y, az - .22)); I.sitz(b, .33); b.rahmen(); b.kasten(P, (.42, .5, .035), (0, Y + .81, az - .6), (-.13, 0, 0), fase=.014); K = Matrix.Translation(Vector((0, Y + .86, az - .632))) @ Matrix.Rotation(PI, 4, 'Y'); I.text_an(b, 'leucht_tuerkis', K, 'W56', .15)
    for s in (-1, 1):
        x, z = s * 1.83, az + .3; b.kasten(M, (.98, .41 + Y - OD, 1.7), (x, (OD + Y + .41) / 2, z), fase=.03); b.kasten(H, (1.0, .06, 1.72), (x, Y + .43, z), fase=.018); b.kasten(D, (.8, .012, 1.4), (x, Y + .465, z), fase=.003); b.kasten(T, (.9, .014, .012), (x, OD + .1, z - .856), fase=0); F = Matrix.Translation(Vector((x, Y + .472, z - .15))) @ Matrix.Rotation(-PI / 2, 4, 'X')
        for i in range(8):
            for j in range(4): I.kasten_an(b, (M, 'leucht_anzeige', M, M, 'leucht_bernstein', M, 'leucht_gruen', M, M)[(i * 5 + j * 2) % 9], F, (.05, .03, .014), (-.3 + i * .085, -.42 + j * .055, .006), fase=.004)
        for i in range(4): I.rund_an(b, 'metall_blank', F, .022, .03, (-.24 + i * .16, -.08, .014), seg=16, fase=.004)
        b.lampe((s * 1.7, Y + .9, z), TUERKIS, .2, 1.9)
def innen(u, o):                                                  # zwei Objekte: Das Spiel blendet das Deck aus, das man gerade nicht sieht
    for b, deck, saat in ((u, unterdeck, 8), (o, oberdeck, 9)): b.traeger_ = lambda m, p, q, b=b: wal.S.traeger(b, m, p, q, (.07, .34), fase=.02); deck(b, random.Random(saat))

def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []; print('KISTEN', len(KISTEN))
    decks_ = [I.Innen('INNEN_U'), I.Innen('INNEN_O')]; innen(*decks_); teile = [*decks_, *(tuer(n, w, h, s) for n, w, h in (('MASCHINE', 1.4, 2.3), ('LADERAUM', 2.2, 2.6), ('SCHLEUSE', 1.0, 2.05), ('DROHNEN', 1.6, 2.3), ('PANORAMA', 1.8, 2.3)) for s in (-1, 1))]
    for i in range(2): w = I.Innen('WUERFEL_%d' % i); kiste(w, .72, i); w.lampe((-1.5, 2.2, .3), KALT, 1.6, 4); w.lampe((1.5, 2.2, .3), KALT, 1.2, 4); teile.append(w)
    for t in teile: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials), 'LAMPEN', len(lampen), flush=True)
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
