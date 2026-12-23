# Astro räumt auf – Bergungsschiff Skorpion S8 von innen (Teil 12)
# Aufruf: blender -b -P Astro/werkstatt/skorpion_innen.py -- Astro/modelle/si-s8.glb
# Schiffskoordinaten wie skorpion.py. Hauptdeck y 2,4: Laderaum z −10,2..−4,1, Werkstatt bis 2,7 mit Schleuse rechts (z −2,2..−0,54),
# dann die Treppe zur Brücke auf y 4,9 ab z 5,1. Der Pilotenplatz ist das Cockpit aus cockpit.py (Auge bei 0 / 6,2 / 8,3).
# Wege, Türen und Bildschirme stehen in js/daten/schiffsraeume.js (gleiche Zahlen).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, innenausbau as I
from innenausbau import H, M, D, O, T, WARM, KALT, TUERKIS, BERNSTEIN, feld, flaeche, wandfeld
from mathutils import Matrix, Vector
import random
PI = math.pi; P = 'container_petrol'
HD, BD = 2.4, 4.9                                                # Bodenhöhen: Hauptdeck, Brücke
AUGE = (0, 6.2, 8.3)
LUKE = (-6.3, -3.2, 2.1, 4.72, -2.2, -.54)                       # Türausschnitt in der rechten Flanke (skorpion.py)
def sp(r): return r + [(-x, y) for x, y in reversed(r)]
HECK = sp([(2.5, HD), (3.6, 3.3), (3.6, 4.1), (2.8, 5.3), (1.0, 5.7)])
WAND = sp([(4.0, HD), (4.9, 3.2), (4.9, 4.1), (3.9, 5.5), (1.2, 5.9)])
BRUECKE = sp([(2.2, BD), (2.4, 5.55), (2.4, 6.2), (1.65, 7.3), (.7, 7.55)])
KANZEL = sp([(2.2, BD), (2.58, 5.4), (2.58, 5.98), (1.82, 7.05), (.8, 7.4)])
KAMMER = dict(x0=-4.5, x1=-2.9, z0=-2.2, z1=-.54, y0=HD, y1=4.65, aussen=(-4.6, -5.2))
def kammer(b, fest):
    I.kammer(b, fest, **KAMMER)
    if not fest: return
    for z, s in ((KAMMER['z0'], 1), (KAMMER['z1'], -1)):          # Laibung zwischen Kammer und schräger Schiffshaut
        for Q, m in (([(-4.6, HD), (-4.6, 3.4), (-5.55, 3.4), (-5.55, 3.02)], M), ([(-5.2, 3.4), (-5.2, 4.62), (-5.25, 4.62), (-5.6, 3.95), (-5.6, 3.4)], H)):
            Q = [(x, y, z) for x, y in Q]; n = (Vector(Q[1]) - Vector(Q[0])).cross(Vector(Q[2]) - Vector(Q[0]))
            if n.z * s < 0: Q.reverse()
            b.platte(m, [(x, y) for x, y, _ in Q], .05, (0, 0, z - s * .01), fase=0)
    flaeche(b, M, [(-4.6, 4.65, KAMMER['z0']), (-4.6, 4.65, KAMMER['z1']), (-5.3, 4.65, KAMMER['z1']), (-5.3, 4.65, KAMMER['z0'])])

# Bohrkopf als Werkstück (Spitze nach +y), g = Größe
def bohrkopf(b, pos, g=1.0, dreh=0.0):
    x, y, z = pos
    for i in range(8): r = .3 * g * (1 - i / 8.8); b.zylinder(O if i == 0 else 'metall_dunkel' if i % 2 else 'metall_blank', r, r * .82, .1 * g, (x, y + (.05 + i * .098) * g, z), (-PI / 2, 0, dreh), 9, fase=.008); [b.kasten('metall_blank', (.05 * g, .09 * g, .06 * g), (x + math.sin(a) * r * .95, y + (.05 + i * .098) * g, z + math.cos(a) * r * .95), (0, a, .3), fase=.006) for a in (i * .5 + dreh, i * .5 + dreh + PI)]
def innen(b):
    rnd = random.Random(8)
    # ---------- Laderaum ----------
    L = I.raum(b, [(-10.2, HECK), (-4.15, WAND)], [['m'], ['g', 't', 'l'], ['g', 'm'], ['m', 'g'], ['d'], ['m', 'g'], ['g', 'm'], ['t', 'g', 'l'], ['m']], 1.0, 51)
    for z in (-9.2, -7.2, -5.2): I.spant(b, L(z), licht=None)
    for z in (-10.12, -8.2, -6.2): I.spant(b, L(z))
    I.boden(b, -4.0, 4.0, -10.2, -4.1, HD, 1.6)
    for s in (-1, 1): I.deckenlicht(b, s * .95, 5.66, -7.1, .22, 5.0, KALT, 5.2, 4.8); b.kasten('warn', (.1, .008, 5.6), (s * .95, HD + .001, -7.2), fase=0)
    I.schott(b, -10.2, 1, HECK, (-.001, .001, HD + .01), HD, ('m', 'g', 'g'), rahmen=None, dick=.06)
    # Seilwinde der Harpune: Trommel vor der Rückwand, das Seil läuft durch die Decke in den Schwanz
    for s in (-1, 1): b.kasten(M, (.14, 1.5, 1.0), (s * 1.12, HD + .75, -9.66), fase=.04); b.kasten(O, (.16, .16, 1.02), (s * 1.12, HD + 1.42, -9.66), fase=.03); b.zylinder(D, .62, .62, .08, (s * .98, HD + .95, -9.66), (0, PI / 2, 0), 32, fase=.02); b.zylinder('metall_blank', .14, .14, .2, (s * 1.18, HD + .95, -9.66), (0, PI / 2, 0), 16, fase=.02)
    b.zylinder(D, .36, .36, 1.9, (0, HD + .95, -9.66), (0, PI / 2, 0), 26); [b.zylinder('metall_blank', .47, .47, .07, (-.86 + i * .0785, HD + .95, -9.66), (0, PI / 2, 0), 22, fase=.02) for i in range(23)]
    b.stab('metall_blank', (.3, HD + 1.3, -9.4), (.05, 5.6, -9.55), .045, 10); b.zylinder(O, .2, .2, .16, (.05, 5.6, -9.55), (-PI / 2, 0, 0), 20, fase=.03); b.kasten(M, (1.2, .5, .3), (0, HD + .25, -9.05), fase=.03); [b.kasten(('leucht_gruen', M, 'leucht_bernstein', M, 'leucht_anzeige')[i], (.12, .06, .02), (-.36 + i * .18, HD + .4, -8.895), fase=.004) for i in range(5)]
    b.kasten(D, (2.4, .2, .16), (0, 4.75, -10.1), fase=.03); [b.schrift('leucht_bernstein', t, .14, (x, 4.745, -10.015), (0, 0, 1), (1, 0, 0), fett=True) for t, x in (('HARPUNE', -.6), ('WINDE', .6))]   # links und rechts vom Seil
    for s in (-1, 1):                                                   # Regale für die Schrottwürfel
        for z in (-8.98, -7.34, -5.7, -4.3): b.kasten(D, (.07, 2.55, .07), (s * 1.8, HD + 1.27, z), fase=.012); b.kasten(O, (.075, .12, .075), (s * 1.8, HD + 2.35, z), fase=.012)
        for y in (HD + .06, HD + .88, HD + 1.7): b.kasten(M, (.92, .05, 4.75), (s * 2.24, y - .03, -6.64), fase=.01); b.kasten('leucht_tuerkis' if y > 3.5 else M, (.02, .02, 4.7), (s * 1.755, y - .02, -6.64), fase=0)
    b.kasten('metall_blank', (.14, .12, 5.6), (0, 5.52, -7.2), fase=.02); b.kasten(O, (.5, .24, .6), (0, 5.36, -5.6), fase=.05); b.kasten(D, (.34, .12, .34), (0, 5.2, -5.6), fase=.03); b.kasten('warn', (.42, .08, .42), (0, 5.1, -5.6), fase=.02)
    # ---------- Trennwand mit breiter Tür ----------
    TL = (-.8, .8, HD + 2.3)
    I.schott(b, -4.15, 1, WAND, TL, HD, ('g', 'm', 'g')); I.schott(b, -4.15, -1, WAND, TL, HD, ('m', 'o', 'g'))
    for s, z in ((1, -4.08), (-1, -4.22)):
        K = Matrix.Translation(Vector((0, 4.98, z))) @ Matrix.Rotation(0 if s > 0 else PI, 4, 'Y'); I.kasten_an(b, D, K, (1.8, .24, .05), fase=.012); I.text_an(b, 'leucht_raum', K, 'LADERAUM' if s > 0 else 'WERKSTATT', .15, (0, 0, .028))
    I.schirmrahmen(b, (1.75, HD + 1.55, -4.03), .86, .54, 0)
    # ---------- Werkstatt ----------
    A = [['m'], ['g', 'g', 'l'], ['g'], ['g', 'm'], ['m', 'd'], ['g', 'm'], ['g'], ['g', 'l', 'g'], ['m']]
    L1 = I.raum(b, [(-4.1, WAND), (-2.24, WAND)], A, .93, 61); L2 = I.raum(b, [(-2.24, WAND), (-.5, WAND)], A, .87, 62, auslassen=lambda i, a, c: i > 5); L3 = I.raum(b, [(-.5, WAND), (2.7, WAND)], A, 1.06, 63)
    I.spant(b, L1(-4.02), licht=None); I.spant(b, L2(-1.37), kanten=(0, 1, 2, 3, 4, 5)); I.spant(b, L3(1.1)); I.spant(b, L3(2.62), licht=None); I.boden(b, -4.0, 4.0, -4.15, 2.72, HD, 1.4)
    for x in (-1.0, 1.9):
        for z in (-2.3, 1.1): I.deckenlicht(b, x if z > 0 or x > 0 else -.7, 5.86 if x < 0 else 5.76, z, .4, 1.9, WARM if x < 0 else KALT, 2.6, 5.0)
    # Schleuse: Wand zur Werkstatt und die beiden Stirnseiten
    xw = KAMMER['x1'] + .1; I.wand_x(b, xw, 1, -2.24, -.5, HD, 5.64, (-1.87, -.87, HD + 2.05), rnd); I.tuerrahmen(b, (KAMMER['x1'] + .05, HD, -1.37), 1.0, 2.05, PI / 2, .1, O); kammer(b, False)
    K = Matrix.Translation(Vector((xw + .05, 4.98, -1.37))) @ Matrix.Rotation(PI / 2, 4, 'Y'); I.kasten_an(b, D, K, (1.3, .2, .05), fase=.012); I.text_an(b, 'leucht_bernstein', K, 'SCHLEUSE', .13, (0, 0, .028))
    for z, s in ((-2.24, -1), (-.5, 1)):
        for a, c, u, o, m in ((-4.85, xw, HD, 3.5, M), (-4.85, xw, 3.5, 3.7, O), (-4.5, xw, 3.7, 4.7, H), (-3.9, xw, 4.7, 5.5, H)): V = [(a, u, z), (c, u, z), (c, o, z), (a, o, z)] if s > 0 else [(c, u, z), (a, u, z), (a, o, z), (c, o, z)]; flaeche(b, D, V, hoch=-.02); feld(b, m, V)
    # Links: lange Werkbank, darüber die Werkzeugwand
    b.rahmen((4.32, HD, -2.1), -PI / 2); W = 3.6
    b.kasten(D, (W, .1, .7), (0, .05, .36), fase=0); b.kasten('metall_blank', (W + .06, .06, .86), (0, .93, .43), fase=.015); b.kasten(O, (W + .06, .03, .02), (0, .87, .86), fase=.004)
    for i in range(6):
        x = -W / 2 + (i + .5) * W / 6
        if i in (2, 3): b.kasten(D, (W / 6 - .02, .74, .04), (x, .5, .3), fase=0); b.kasten(M, (.4, .3, .4), (x, .26, .5), fase=.03); b.kasten(P if i == 2 else O, (.42, .08, .42), (x, .42, .5), fase=.02)
        else: b.kasten(M, (W / 6 - .02, .76, .7), (x, .5, .38), fase=.015); [b.kasten(H, (W / 6 - .06, .22, .03), (x, .24 + j * .25, .74), fase=.01) or b.kasten('metall_blank', (.24, .02, .03), (x, .3 + j * .25, .765), fase=.005) for j in range(3)]
    b.kasten(D, (W - .1, .95, .05), (0, 1.62, .1), (-.1, 0, 0), fase=.012); b.kasten('leucht_raum', (W - .3, .02, .06), (0, 2.16, .3), fase=0); b.kasten(M, (W - .2, .05, .2), (0, 2.2, .26), fase=.012); [b.lampe((x, 2.05, .5), KALT, .55, 2.4) for x in (-1.3, 0, 1.3)]
    for i in range(9):                                                  # Schraubenschlüssel, Hämmer, Zangen an der Wand
        x = -1.55 + i * .19; h = .5 - (i % 5) * .05; b.kasten('metall_blank' if i % 3 else O, (.03, h, .02), (x, 1.68, .16), (-.1, 0, 0), fase=.005); b.kasten('metall_blank' if i % 2 else D, (.09 if i % 2 else .16, .07, .035), (x, 1.68 + h / 2, .14), (-.1, 0, 0), fase=.012)
    for i in range(4): x = .4 + i * .3; b.kasten((P, H, O, M)[i], (.26, .18, .16), (x, 1.38, .2), fase=.02); b.kasten((H, P, M, O)[i], (.26, .18, .16), (x, 1.6, .18), fase=.02); b.kasten('leucht_anzeige' if i == 1 else D, (.1, .04, .01), (x, 1.62, .265), fase=0)
    b.kasten(P, (.2, .18, .3), (-1.2, 1.05, .6), fase=.03); b.kasten('metall_blank', (.3, .12, .09), (-1.2, 1.18, .62), fase=.02); b.kasten('metall_blank', (.3, .12, .09), (-1.2, 1.18, .78), fase=.02); b.stab('metall_blank', (-1.2, 1.12, .8), (-1.2, 1.12, 1.0), .02, 8); b.stab(O, (-1.32, 1.12, 1.0), (-1.08, 1.12, 1.0), .014, 8)   # Schraubstock
    bohrkopf(b, (.25, .96, .5), .62); b.kasten(D, (.34, .03, .26), (1.0, .975, .5), (0, .3, 0), fase=.005); b.kasten('leucht_anzeige', (.29, .006, .21), (1.0, .993, .5), (0, .3, 0), fase=0); b.kasten(O, (.4, .2, .22), (1.52, 1.06, .42), fase=.03); b.stab(D, (1.4, 1.2, .42), (1.64, 1.2, .42), .016, 8)
    # Küche und Sitzecke im vorderen Teil
    b.rahmen((4.26, HD, 1.45), -PI / 2); I.kueche(b, 1.9, .62, 1.5); b.rahmen((-4.2, HD, -3.2), PI / 2); I.anzugplatz(b, 1.1); b.rahmen((-4.2, HD, .35), PI / 2); I.bank_tisch(b, 1.35)
    # Rechts vorn: Ersatzköpfe für den Bohrer, darüber zwei Ersatzharpunen
    b.rahmen((-4.25, HD, 1.88), PI / 2); b.kasten(D, (1.2, .5, .72), (0, .25, .4), fase=.03); b.kasten(O, (1.22, .06, .74), (0, .5, .4), fase=.02); b.kasten('warn', (1.1, .05, .01), (0, .4, .765), fase=0)
    for x in (-.3, .3): b.zylinder(D, .3, .3, .06, (x, .55, .42), (-PI / 2, 0, 0), 24); bohrkopf(b, (x, .57, .42), .92, x)
    b.rahmen()
    for y in (4.45, 4.75):                                              # Ersatzharpunen in Haltern an der Schulter
        x = -4.62 + (y - 4.1) * .714 + .22; b.stab('metall_blank', (x, y, -.2), (x, y, 1.9), .045, 12); b.zylinder(O, .11, .01, .4, (x, y, 2.1), seg=6); [b.kasten(D, (.3, .06, .07), (x - .1, y - .03, z), fase=.012) for z in (.1, 1.5)]
    # Werktisch in der Mitte mit zerlegtem Bohrkopf, darüber der Hallenkran
    b.kasten(M, (.8, .78, 1.6), (1.45, HD + .41, -2.0), fase=.03); b.kasten('metall_blank', (1.1, .07, 1.95), (1.45, HD + .86, -2.0), fase=.018); b.kasten(O, (1.11, .025, 1.96), (1.45, HD + .81, -2.0), fase=.004); b.kasten(T, (.012, .02, 1.4), (1.045, HD + .12, -2.0), fase=0); [b.kasten(H, (.03, .5, .48), (1.045, HD + .47, -2.5 + i * .5), fase=.01) for i in range(3)]
    for i in range(6): r = .3 * (1 - i / 7); b.zylinder('metall_dunkel' if i % 2 else 'metall_blank', r, r * .8, .11, (1.45, HD + 1.2, -2.5 + i * .13), seg=9, fase=.01); [b.kasten('metall_blank', (.06, .1, .07), (1.45 - math.sin(a) * r, HD + 1.2 + math.cos(a) * r, -2.5 + i * .13), (0, 0, a), fase=.006) for a in (i * .5, i * .5 + 2.1, i * .5 + 4.2)]
    for z in (-2.45, -2.1): b.kasten(D, (.5, .06, .06), (1.45, HD + .92, z), fase=.01)
    b.zylinder(D, .24, .24, .12, (1.45, HD + 1.2, -2.6), seg=22, fase=.02); b.zylinder('metall_blank', .09, .09, .2, (1.45, HD + 1.2, -2.68), seg=16, fase=.01)
    b.kasten(P, (.3, .16, .22), (1.7, HD + .98, -1.3), (0, .4, 0), fase=.02); b.zylinder('metall_dunkel', .13, .13, .1, (1.2, HD + .95, -1.4), (-PI / 2, 0, 0), 18, fase=.015); b.zylinder('metall_blank', .06, .06, .16, (1.2, HD + .98, -1.4), (-PI / 2, 0, 0), 14)
    b.kasten(O, (.16, .2, 5.4), (.6, 5.62, -.9), fase=.03); b.kasten(D, (.4, .22, .5), (.6, 5.42, -2.9), fase=.04); b.stab('metall_dunkel', (.6, 5.35, -2.9), (.6, 4.75, -2.9), .016, 8); b.ring('metall_blank', .09, .022, (.6, 4.66, -2.9), (0, .6, 0), 18, 8)
    # Stirnwand: links ein Werkzeugschrank, rechts die Übersicht des Schiffs
    b.rahmen((2.35, HD, 2.58), PI); b.kasten(P, (1.5, 1.25, .5), (0, .7, .27), fase=.03); b.kasten(D, (1.5, .1, .46), (0, .05, .25), fase=0); b.kasten('metall_blank', (1.54, .04, .54), (0, 1.345, .27), fase=.012)
    for j in range(4):
        for x in (-.37, .37): b.kasten(H if j else O, (.7, .25, .03), (x, .25 + j * .285, .525), fase=.012); b.kasten('metall_blank', (.4, .025, .03), (x, .32 + j * .285, .55), fase=.006)
    b.kasten(O, (.5, .24, .26), (-.4, 1.49, .27), fase=.03); b.stab(D, (-.58, 1.66, .27), (-.22, 1.66, .27), .016, 8); b.kasten(H, (.3, .2, .24), (.35, 1.47, .28), (0, .2, 0), fase=.03); b.rahmen()
    b.rahmen((-1.95, HD, 2.6), PI); I.schirmrahmen(b, (0, 1.72, .1), 1.5, .86, -.06); b.kasten(M, (1.5, .1, .3), (0, 1.0, .16), fase=.02); b.kasten('leucht_anzeige', (.5, .02, .012), (0, 1.0, .315), fase=0); b.rahmen()
    # ---------- Treppe zur Brücke ----------
    I.schott(b, 2.7, -1, WAND, (-.82, .82, 5.35), HD, ('g', 'm', 'g'))
    zs, st, de = [2.7, 3.5, 4.3, 5.1], [2.45, 3.28, 4.1, 4.86], [5.35, 6.15, 6.95, 7.0]
    for j in range(3):
        za, zb = zs[j], zs[j + 1]
        for s in (-1, 1):
            q = lambda ua, ub, oa, ob: [(.82, ua, za), (.82, ub, zb), (.82, ob, zb), (.82, oa, za)] if s > 0 else [(-.82, ub, zb), (-.82, ua, za), (-.82, oa, za), (-.82, ob, zb)]
            flaeche(b, D, q(st[j] - .4, st[j + 1] - .4, de[j], de[j + 1]), hoch=-.03); m = 1.05
            wandfeld(b, 'mm', q(st[j] - .1, st[j + 1] - .1, st[j] + m, st[j + 1] + m), rnd); wandfeld(b, 'gg', q(st[j] + m, st[j + 1] + m, de[j], de[j + 1]), rnd)
        V = [(.82, de[j], za), (.82, de[j + 1], zb), (-.82, de[j + 1], zb), (-.82, de[j], za)]; flaeche(b, D, V, hoch=-.03); feld(b, D if j == 1 else M, V)
    I.treppe(b, -.8, .8, 2.6, 5.06, HD, BD, 10)
    for s in (-1, 1): I.handlauf(b, [Vector((s * .72, HD + .95, 2.72)), Vector((s * .72, BD + .92, 5.0))], stuetzen=[(Vector((s * .82, y, z)), Vector((s * .72, y, z))) for y, z in ((HD + 1.1, 2.88), (4.62, 3.86), (BD + .8, 4.86))])
    b.lampe((0, 6.4, 4.1), KALT, .6, 3.2); b.lampe((0, 5.0, 3.0), KALT, .3, 2.4); K = Matrix.Translation(Vector((0, 5.52, 2.63))) @ Matrix.Rotation(PI, 4, 'Y'); I.kasten_an(b, D, K, (1.6, .22, .05), fase=.012); I.text_an(b, 'leucht_tuerkis', K, 'BRÜCKE', .14, (0, 0, .028))
    # ---------- Brücke ----------
    L = I.raum(b, [(5.1, BRUECKE), (7.2, BRUECKE), (8.45, KANZEL)], [['m'], ['g', 'g', 'l', 'g'], ['g'], ['g'], ['d', 'm'], ['g'], ['g'], ['g', 'g', 'l', 'g'], ['m']], .84, 71)
    I.spant(b, L(7.35), licht=T); I.spant(b, L(8.38), .18, .1, licht=None); I.schott(b, 5.1, 1, BRUECKE, (-.82, .82, BD + 2.02), BD, ('g', 'o', 'g'), rahmen=None, dick=.06); I.boden(b, -2.25, 2.25, 5.1, 10.0, BD, 1.3); I.tuerrahmen(b, (0, BD, 5.1), 1.5, 2.0, 0, .1, O)
    I.deckenlicht(b, 0, 7.52, 6.2, .5, 1.3, WARM, 1.1, 3.8); [I.deckenlicht(b, s * 1.05, 7.36, 7.75, .12, .8, KALT, .3, 3.0) for s in (-1, 1)]
    for s in (-1, 1):                                                   # Brüstung unter den vorderen Scheiben
        V = [(s * 2.2, BD, 8.45), (s * 1.95, BD, 10.0), (s * 2.36, 5.66, 10.0), (s * 2.6, 5.98, 8.45)]; V = V if s > 0 else [V[1], V[0], V[3], V[2]]
        flaeche(b, D, V, hoch=-.03); feld(b, H, V); b.kasten(T, (.012, .02, 1.4), (s * 2.16, 5.3, 9.2), (0, -s * .16, 0), fase=0)
    V = [(1.98, BD, 10.0), (-1.98, BD, 10.0), (-2.36, 5.7, 10.0), (2.36, 5.7, 10.0)]; flaeche(b, D, V, hoch=-.03); feld(b, M, V)
    # Podest mit Pilotensitz, Seitenkonsolen neben dem Cockpit
    b.kasten(M, (2.7, .32, 1.9), (0, BD + .15, 8.58), fase=.03); b.kasten(T, (2.5, .02, .012), (0, BD + .2, 7.625), fase=0); b.kasten('gummi', (1.5, .012, .5), (0, BD + .312, 7.91), fase=0); b.kasten(D, (1.5, .16, .28), (0, BD + .08, 7.49), fase=.02); b.kasten('warn', (1.5, .01, .05), (0, BD + .162, 7.38), fase=0)
    b.rahmen((0, BD + .31, 8.08)); I.sitz(b, .33); b.rahmen()
    b.kasten(P, (.42, .5, .035), (0, BD + 1.12, 7.7), (-.13, 0, 0), fase=.014); K = Matrix.Translation(Vector((0, BD + 1.17, 7.668))) @ Matrix.Rotation(PI, 4, 'Y'); I.text_an(b, 'leucht_tuerkis', K, 'S8', .17)
    for s in (-1, 1):
        b.kasten(M, (.98, .72, 1.7), (s * 1.83, BD + .36, 8.6), fase=.03); b.kasten(H, (1.0, .06, 1.72), (s * 1.83, BD + .74, 8.6), fase=.018); b.kasten(D, (.8, .012, 1.4), (s * 1.83, BD + .775, 8.6), fase=.003); b.kasten(T, (.9, .014, .012), (s * 1.83, BD + .1, 7.746), fase=0)
        feld(b, H, [(s * 1.83 + .44, BD + .16, 7.75), (s * 1.83 - .44, BD + .16, 7.75), (s * 1.83 - .44, BD + .66, 7.75), (s * 1.83 + .44, BD + .66, 7.75)], dick=.02)
        F = Matrix.Translation(Vector((s * 1.83, BD + .782, 8.45))) @ Matrix.Rotation(-PI / 2, 4, 'X')
        for i in range(8):
            for j in range(4): I.kasten_an(b, (M, 'leucht_anzeige', M, M, 'leucht_bernstein', M, 'leucht_gruen', M, M)[(i * 5 + j * 2) % 9], F, (.05, .03, .014), (-.3 + i * .085, -.42 + j * .055, .006), fase=.004)
        for i in range(4): I.rund_an(b, 'metall_blank', F, .022, .03, (-.24 + i * .16, -.08, .014), seg=16, fase=.004)
        b.lampe((s * 1.6, BD + 1.15, 8.5), TUERKIS, .18, 1.9)
    # hinten: links die Koje, rechts das Bergungspult mit den Bildern von Harpune und Bohrer
    b.rahmen((2.3, BD, 6.28), -PI / 2); I.koje(b, 1.95, .84, (.42,), 2.0); b.rahmen((-2.26, BD, 6.25), PI / 2); I.pult(b, 1.6, 2, .95, .52, (.16, .2)); b.rahmen(); b.lampe((-1.7, BD + 1.35, 6.25), TUERKIS, .25, 1.9)

def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []
    b = I.Innen('INNEN'); innen(b); teile = [b, *(tuer('LADERAUM', 1.6, 2.3, s) for s in (-1, 1)), *(tuer('SCHLEUSE', 1.0, 2.05, s) for s in (-1, 1))]
    for i in range(2): w = I.Innen('WUERFEL_%d' % i); I.wuerfel(w, .72, i + 14); w.lampe((-1.5, 2.2, .3), KALT, 1.6, 4); teile.append(w)
    for t in teile: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
