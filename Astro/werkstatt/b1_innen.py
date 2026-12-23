# Astro räumt auf – Bergungsschlepper B1 von innen (Teil 6, Schritt T6-5: begehbare Schiffe)
# Aufruf: blender -b -P Astro/werkstatt/b1_innen.py -- Astro/modelle/si-b1.glb
# Schiffskoordinaten wie b1.py. Hauptdeck y 2,0: Laderaum z −6,1..−2,2, Kabine bis 2,15, Treppe, Brücke y 4,15 ab z 4,2.
# Der Pilotenplatz selbst ist das Cockpit aus cockpit.py (Auge bei 0 / 5,46 / 7,84). Türen sind eigene Objekte TUER_<name>_A/_B, die Schrottwürfel
# WUERFEL_0/_1 stellt das Spiel nach dem Füllstand auf. Wege, Türen und Bildschirme stehen in js/daten/schiffsraeume.js (gleiche Zahlen).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, innenausbau as I
from innenausbau import H, M, D, O, T, WARM, KALT, TUERKIS, BERNSTEIN, feld, flaeche, wandfeld
from mathutils import Matrix, Vector
import random
PI = math.pi
HD, BD = 2.0, 4.15                                               # Bodenhöhen: Hauptdeck, Brückendeck
AUGE = (0, 5.46, 7.84)
LUKE = (-5.4, -2.6, 1.72, 4.25, .42, 2.08)                       # Türausschnitt in der rechten Flanke (b1.py)

def spiegeln(r): return r + [(-x, y) for x, y in reversed(r)]
WAND = spiegeln([(2.95, HD), (3.5, 3.05), (3.3, 3.95), (2.35, 4.75), (.8, 4.75)])
HECK = spiegeln([(2.35, HD), (2.95, 3.0), (2.8, 3.8), (2.0, 4.6), (.8, 4.6)])
BRUECKE = spiegeln([(2.25, BD), (2.38, 4.85), (2.02, 6.0), (1.5, 6.42), (.55, 6.42)])

# Schleusenkammer: steht im Außenmodell (b1.py) und hier; fest = innere Tür als geschlossenes Teil einbauen
def kammer(b, fest):
    x0, x1, z0, z1, yo = -3.95, -2.35, .42, 2.08, 4.25; rnd = random.Random(5)
    b.kasten(D, (x1 - x0 + .1, .1, z1 - z0), ((x0 + x1) / 2 + .05, HD - .06, (z0 + z1) / 2), fase=0)
    for i in range(2): za, zb = z0 + (z1 - z0) * i / 2, z0 + (z1 - z0) * (i + 1) / 2; feld(b, M, [(x1, HD, za), (x0, HD, za), (x0, HD, zb), (x1, HD, zb)], hoch=-.03)
    for i in range(9): b.kasten('gummi', (.05, .01, 1.3), (x0 + .16 + i * .17, HD + .002, 1.25), fase=0)
    b.kasten('warn', (.12, .012, z1 - z0 - .04), (x0 + .07, HD + .004, 1.25), fase=0)
    for z, s in ((z0, 1), (z1, -1)):
        for y0, y1, art in ((HD, 3.0, 'm'), (3.0, yo, 'g')):
            a, c = ((-4.35 if y0 < 3 else -4.6), x1) if s > 0 else (x1, (-4.35 if y0 < 3 else -4.6)); P = [(a, y0, z), (c, y0, z), (c, y1, z), (a, y1, z)]
            flaeche(b, D, P, hoch=-.03); wandfeld(b, art, P, rnd)
        b.kasten(T, (1.3, .025, .012), (-3.2, 3.0, z + s * .036), fase=0)
        b.stab('warn', (-3.7, 2.95, z + s * .1), (-3.7, 3.55, z + s * .1), .018, 10); [b.stab(D, (-3.7, y, z), (-3.7, y, z + s * .1), .014, 8) for y in (2.95, 3.55)]
    P = [(x1, yo, z0), (x1, yo, z1), (-4.35, yo, z1), (-4.35, yo, z0)]; flaeche(b, D, P, hoch=.02); feld(b, M, P)
    b.kasten('leucht_raum', (.9, .012, .16), (-3.0, yo - .036, 1.25), fase=0); b.lampe((-3.0, yo - .15, 1.25), KALT, .75, 2.6)
    wand_x(b, x1, -1, z0, z1, HD, yo, (.75, 1.75, HD + 2.05), rnd)
    b.kasten(D, (.05, .3, .2), (-2.42, 3.25, 1.98), fase=.012); b.kasten('leucht_bernstein', (.012, .06, .1), (-2.448, 3.32, 1.98), fase=0); b.kasten('leucht_gruen', (.012, .03, .1), (-2.448, 3.22, 1.98), fase=0)
    if fest:
        b.rahmen((-2.3, HD, 1.25), PI / 2); [I.tuerfluegel(b, 1.0, 2.05, s) for s in (-1, 1)]; b.rahmen(); I.tuerrahmen(b, (-2.3, HD, 1.25), 1.0, 2.05, PI / 2, .1, O)

# Wand quer zur Schiffsachse x (Blick auf sie aus Richtung seite) mit Türöffnung (z0, z1, Oberkante)
def wand_x(b, x, seite, z0, z1, y0, y1, tuer, rnd, arten=('g', 'g')):
    def q(a, c, u, o): return [(x, u, c), (x, u, a), (x, o, a), (x, o, c)] if seite > 0 else [(x, u, a), (x, u, c), (x, o, c), (x, o, a)]
    for a, c, u, o in ((z0, tuer[0], y0, y1), (tuer[1], z1, y0, y1), (tuer[0], tuer[1], tuer[2], y1)):
        if c - a > .06 and o - u > .06: flaeche(b, D, q(a, c, u, o), hoch=-.025); wandfeld(b, arten[0], q(a, c, u, o), rnd)

def innen(b):
    rnd = random.Random(3)
    # ---------- Laderaum ----------
    lad = [(-6.1, HECK), (-4.7, WAND), (-2.25, WAND)]
    L = I.raum(b, lad, [['m'], ['t', 'l', 'g', 't'], ['g', 'm'], ['m', 'g'], ['d'], ['m', 'g'], ['g', 'm'], ['l', 't', 'g', 't'], ['m']], .96, 11)
    for z in (-5.14, -4.18, -3.21): I.spant(b, L(z), licht=None)
    I.spant(b, L(-6.02)); I.boden(b, -3.0, 3.0, -6.1, -2.2, HD, 1.5)
    for s in (-1, 1): I.deckenlicht(b, s * 1.25, 4.72, -4.1, .22, 3.3, KALT, 3.4, 4.5); b.kasten('warn', (.1, .008, 3.5), (s * .86, HD + .001, -4.1), fase=0)
    I.schott(b, -6.1, 1, HECK, (-1.35, 1.35, 4.05), HD, rahmen=None, dick=.06)
    for s in (-1, 1):                                                   # Hecktor: zwei schwere Flügel mit Warnkante, dahinter das Schleppdeck
        for y0, y1, m in ((HD, 2.62, D), (2.64, 3.4, O), (3.42, 4.05, H)): feld(b, m, [(min(0, s * 1.33), y0, -6.09), (max(0, s * 1.33), y0, -6.09), (max(0, s * 1.33), y1, -6.09), (min(0, s * 1.33), y1, -6.09)], dick=.07, luft=.014, fase=.02)
        b.kasten('warn', (.1, 2.0, .1), (s * .07, 3.03, -6.02), fase=.01); b.kasten(D, (.12, 2.2, .2), (s * 1.42, 3.05, -6.03), fase=.03); b.kasten('leucht_bernstein', (.02, 1.6, .012), (s * 1.42, 3.05, -5.925), fase=0); b.kasten(D, (.34, .1, .08), (s * .5, 3.0, -5.99), fase=.02)
    b.kasten(D, (3.0, .2, .24), (0, 4.16, -6.02), fase=.04); b.schrift('leucht_bernstein', 'SCHLEPPDECK', .13, (0, 4.115, -5.898), (0, 0, 1), (1, 0, 0), fett=True)
    for s in (-1, 1):                                                   # Regale für die Schrottwürfel: Schienen, Stützen, Gurte
        for z in (-5.72, -4.9, -4.08, -3.26, -2.5): b.kasten(D, (.07, 2.5, .07), (s * 1.78, HD + 1.25, z), fase=.012); b.kasten(O, (.075, .12, .075), (s * 1.78, HD + 2.3, z), fase=.012)
        for y in (HD + .06, HD + .88, HD + 1.7): b.kasten(M, (.9, .05, 3.3), (s * 2.2, y - .03, -4.1), fase=.01); b.kasten('leucht_tuerkis' if y > 3 else M, (.02, .02, 3.2), (s * 1.735, y - .02, -4.1), fase=0)
    b.kasten('metall_blank', (.12, .1, 3.6), (0, 4.62, -4.1), fase=.02); b.kasten(O, (.44, .2, .5), (0, 4.5, -3.3), fase=.05); b.kasten(D, (.3, .1, .3), (0, 4.36, -3.3), fase=.03); b.kasten('warn', (.36, .07, .36), (0, 4.28, -3.3), fase=.02)
    # ---------- Trennwand mit breiter Tür ----------
    TL = (-.65, .65, HD + 2.15)
    I.schott(b, -2.2, 1, WAND, TL, HD, ('g', 'm', 'g')); I.schott(b, -2.2, -1, WAND, TL, HD, ('m', 'o', 'g'))
    for s, z in ((1, -2.13), (-1, -2.27)):
        L_ = Matrix.Translation(Vector((0, 4.42, z))) @ Matrix.Rotation(0 if s > 0 else PI, 4, 'Y'); I.kasten_an(b, D, L_, (1.5, .2, .05), fase=.012); I.text_an(b, 'leucht_raum', L_, 'LADERAUM' if s > 0 else 'KABINE', .12, (0, 0, .028))
    I.schirmrahmen(b, (1.45, HD + 1.55, -2.09), .74, .5, 0)
    # ---------- Kabine ----------
    L = I.raum(b, [(-2.15, WAND), (.35, WAND)], [['p', 'm', 'm'], ['p', 'g', 'g'], ['g'], ['g'], ['m', 'd'], ['g'], ['s'], ['g', 's', 'p'], ['m', 'm', 'p']], .83, 21)
    L2 = I.raum(b, [(.35, WAND), (2.15, WAND)], [['m'], ['g'], ['g'], ['g'], ['d', 'm'], ['g'], ['x'], ['x'], ['x']], .9, 22, auslassen=lambda i, a, c: i > 5)
    I.spant(b, L(-2.06), licht=None); I.spant(b, L(.35), kanten=(0, 1, 2, 3, 4, 5)); I.boden(b, -3.0, 3.0, -2.2, 2.2, HD, 1.2)
    for z in (-.95, 1.2): I.deckenlicht(b, 0, 4.75, z, .5, 1.3, WARM, 1.9, 4.5)
    for P in ([(-2.25, HD, .35), (-2.95, HD, .35), (-3.5, 3.05, .35), (-2.25, 3.05, .35)], [(-2.25, 3.05, .35), (-3.5, 3.05, .35), (-3.3, 3.95, .35), (-2.25, 4.75, .35)]): flaeche(b, D, P, hoch=-.03); feld(b, H, P)
    wand_x(b, -2.25, 1, .35, 2.15, HD, 4.75, (.75, 1.75, HD + 2.05), rnd); I.tuerrahmen(b, (-2.3, HD, 1.25), 1.0, 2.05, PI / 2, .1, O)
    L_ = Matrix.Translation(Vector((-2.2, 4.42, 1.25))) @ Matrix.Rotation(PI / 2, 4, 'Y'); I.kasten_an(b, D, L_, (1.1, .18, .05), fase=.012); I.text_an(b, 'leucht_bernstein', L_, 'SCHLEUSE', .11, (0, 0, .028)); kammer(b, False)
    b.rahmen((3.22, HD, -1.03), -PI / 2); I.koje(b); b.rahmen((3.12, HD, 1.22), -PI / 2); I.kueche(b, 1.62, .62)
    b.rahmen((-3.18, HD, -1.5), PI / 2); I.anzugplatz(b, 1.05); b.rahmen((-3.05, HD, -.32), PI / 2); I.bank_tisch(b, 1.15); b.rahmen()
    # ---------- Treppe zur Brücke ----------
    I.schott(b, 2.15, -1, [p for p in WAND if p[0] > 0] + [(-.8, 4.75), (-2.25, 4.75), (-2.2501, HD)], (-.74, .74, 4.55), HD, ('g', 'm', 'g'))
    zs, st, de = [2.15, 2.82, 3.48, 4.2], [2.05, 2.72, 3.42, 4.12], [4.55, 5.4, 6.2, 6.3]
    for j in range(3):
        za, zb = zs[j], zs[j + 1]
        for s in (-1, 1):
            q = lambda ua, ub, oa, ob: [(.74, ua, za), (.74, ub, zb), (.74, ob, zb), (.74, oa, za)] if s > 0 else [(-.74, ub, zb), (-.74, ua, za), (-.74, oa, za), (-.74, ob, zb)]
            flaeche(b, D, q(st[j] - .4, st[j + 1] - .4, de[j], de[j + 1]), hoch=-.03); m = 1.05
            wandfeld(b, 'mm', q(st[j] - .1, st[j + 1] - .1, st[j] + m, st[j + 1] + m), rnd); wandfeld(b, 'gg', q(st[j] + m, st[j + 1] + m, de[j], de[j + 1]), rnd)
        P = [(.74, de[j], za), (.74, de[j + 1], zb), (-.74, de[j + 1], zb), (-.74, de[j], za)]; flaeche(b, D, P, hoch=-.03); feld(b, D if j == 1 else M, P)
    I.treppe(b, -.72, .72, 2.0, 4.16, HD, BD, 9)
    for s in (-1, 1): I.handlauf(b, [Vector((s * .64, HD + .95, 2.2)), Vector((s * .64, BD + .92, 4.1))], stuetzen=[(Vector((s * .74, y, z)), Vector((s * .64, y, z))) for y, z in ((HD + 1.1, 2.35), (4.05, 3.15), (BD + .8, 3.98))])
    b.lampe((0, 5.6, 3.3), KALT, .5, 3.0); b.kasten('leucht_raum', (.5, .05, .02), (0, 5.02, 2.55), (.9, 0, 0), fase=0); L_ = Matrix.Translation(Vector((0, 4.63, 2.08))) @ Matrix.Rotation(PI, 4, 'Y'); I.kasten_an(b, D, L_, (1.5, .16, .05), fase=.012); I.text_an(b, 'leucht_tuerkis', L_, 'BRÜCKE', .11, (0, 0, .028))
    # ---------- Brücke ----------
    L = I.raum(b, [(4.2, BRUECKE), (6.0, BRUECKE)], [['m'], ['g', 'l'], ['g'], ['g'], ['d'], ['g'], ['g'], ['l', 'g'], ['m']], .9, 31)
    L = I.raum(b, [(6.0, BRUECKE), (8.85, BRUECKE)], [['m'], ['x'], ['g'], ['g'], ['d', 'm', 'd'], ['g'], ['g'], ['x'], ['m']], .95, 32, auslassen=lambda i, a, c: i in (1, 7))
    I.spant(b, L(6.05), licht=T); I.spant(b, L(7.6), .12, .09, licht=None); I.spant(b, L(8.8), .16, .1, licht=None)
    for s in (-1, 1):
        for (x0, y0), (x1, y1) in (((2.36, 4.87), (2.36, 4.87)), ((2.04, 5.97), (2.04, 5.97))): b.kasten(D, (.12, .09, 2.8), (s * x0, y0, 7.42), fase=.02)
        b.kasten(T, (.012, .02, 2.6), (s * 2.27, 4.85, 7.42), fase=0); b.stab(D, (s * 2.38, 4.85, 8.86), (s * 2.02, 6.02, 8.86), .07, 10)
    I.schott(b, 4.2, 1, BRUECKE, (-.74, .74, 6.2), BD, ('g', 'o', 'g'), rahmen=None, dick=.06); I.boden(b, -2.3, 2.3, 4.2, 9.0, BD, 1.3)
    I.tuerrahmen(b, (0, BD, 4.2), 1.36, 1.98, 0, .1, O)
    I.deckenlicht(b, 0, 6.42, 5.1, .5, 1.1, WARM, .9, 3.5); [I.deckenlicht(b, s * 1.02, 6.42, 6.85, .12, 1.1, KALT, .28, 3.0) for s in (-1, 1)]
    # Podest mit Pilotensitz, Seitenkonsolen neben dem Cockpit, Sturz über der Scheibe
    b.kasten(M, (2.7, .32, 1.9), (0, BD + .15, 8.12), fase=.03); b.kasten(T, (2.5, .02, .012), (0, BD + .2, 7.165), fase=0); b.kasten('gummi', (1.5, .012, .5), (0, BD + .312, 7.45), fase=0); b.kasten(D, (1.5, .16, .28), (0, BD + .08, 7.03), fase=.02); b.kasten('warn', (1.5, .01, .05), (0, BD + .162, 6.92), fase=0)
    b.rahmen((0, BD + .31, 7.62)); I.sitz(b, .34); b.rahmen()
    for s in (-1, 1):
        b.kasten(M, (.98, .72, 1.7), (s * 1.83, BD + .36, 8.15), fase=.03); b.kasten(H, (1.0, .06, 1.72), (s * 1.83, BD + .74, 8.15), fase=.018); b.kasten(D, (.8, .012, 1.4), (s * 1.83, BD + .775, 8.15), fase=.003); b.kasten(T, (.9, .014, .012), (s * 1.83, BD + .1, 7.296), fase=0)
        feld(b, H, [(s * 1.83 + .44, BD + .16, 7.3), (s * 1.83 - .44, BD + .16, 7.3), (s * 1.83 - .44, BD + .66, 7.3), (s * 1.83 + .44, BD + .66, 7.3)], dick=.02)
        F = Matrix.Translation(Vector((s * 1.83, BD + .782, 8.0))) @ Matrix.Rotation(-PI / 2, 4, 'X')
        for i in range(8):
            for j in range(4): I.kasten_an(b, (M, 'leucht_anzeige', M, M, 'leucht_bernstein', M, 'leucht_gruen', M, M)[(i * 5 + j * 2) % 9], F, (.05, .03, .014), (-.3 + i * .085, -.42 + j * .055, .006), fase=.004)
        for i in range(4): I.rund_an(b, 'metall_blank', F, .022, .03, (-.24 + i * .16, -.08, .014), seg=16, fase=.004)
        b.lampe((s * 1.6, BD + 1.15, 8.0), TUERKIS, .16, 1.8); b.stab(D, (s * 2.3, 4.85, 8.95), (s * 1.42, 6.36, 8.86), .06, 10)
    P = [(1.5, 6.42, 8.82), (1.35, 6.27, 9.0), (-1.35, 6.27, 9.0), (-1.5, 6.42, 8.82)]; flaeche(b, D, P, hoch=-.03); feld(b, H, P)
    # hinten auf der Brücke: Funk- und Bergungspult, darüber Bildschirme
    b.rahmen((2.24, BD, 5.12), -PI / 2); I.pult(b, 1.5, 2, .95, .52, (.18, .3)); b.rahmen((-2.24, BD, 5.12), PI / 2); I.pult(b, 1.5, 2, .95, .52, (.18, .3)); b.rahmen()
    for s in (-1, 1): b.lampe((s * 1.7, BD + 1.35, 5.1), TUERKIS, .2, 1.8)

def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []
    b = I.Innen('INNEN'); innen(b); teile = [b, *(tuer('LADERAUM', 1.3, 2.15, s) for s in (-1, 1)), *(tuer('SCHLEUSE', 1.0, 2.05, s) for s in (-1, 1))]
    for i in range(2): w = I.Innen('WUERFEL_%d' % i); I.wuerfel(w, .72, i + 4); w.lampe((-1.5, 2.2, .3), KALT, 1.6, 4); teile.append(w)
    for t in teile: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
