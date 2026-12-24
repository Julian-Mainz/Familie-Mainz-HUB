# Astro räumt auf – Bergbauschiff Rammbock R40 von innen (Teil 13, T13-8)
# Aufruf: blender -b -P Astro/werkstatt/rammbock_innen.py -- Astro/modelle/si-r40.glb
# Schiffskoordinaten wie rammbock.py. Unterdeck y 2,9: Arbeitsdeck z −3,9..5,1 mit Schleuse rechts (z 2,4..4,06), hinten der Kistengang bis z −16,7
# zwischen den 120 Erzkisten, vorn der Laserraum bis z 9,3. Treppe links hinauf ins Quartier (y 5,9), von dort sechs Stufen auf die Brücke (y 7,1).
# Wege, Türen und Bildschirme: js/daten/rammbock.js (gleiche Zahlen). Der Pilotenplatz kommt aus rammbock_cockpit.py (Auge bei 0 / 8,75 / 10,3).
# INNEN_U und INNEN_O sind die beiden Decks, WUERFEL_0/1 die Erzkisten der Ladung.
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
from innenausbau import WARM, KALT, BERNSTEIN, feld, flaeche, wandfeld, kasten_an, text_an, rund_an
from meissel_innen import quer, schild, kaefig, GLUT
I.feld.__defaults__ = (.03, .01, .012, .7, 0.0); I.flaeche.__defaults__ = (.9, 0.0)          # großes Schiff: Flächen gröber teilen, das hält die Datei klein
HD, OD, BD = 2.9, 5.9, 7.1; PO = BD + .3; IN = 'eisen_innen'
def sp(r): return r + [(-x, y) for x, y in reversed(r)]
UNTEN = sp([(4.4, HD), (4.4, 3.95), (4.4, 4.85), (3.9, 5.4)]); LASER = sp([(4.4, HD), (4.4, 3.95), (4.4, 5.3), (3.7, 6.3)]); OBEN = sp([(4.4, OD), (4.4, 6.42), (4.4, 7.5), (3.45, 8.6)])
LUKE = (-5.6, -3.4, 2.6, 5.4, 2.4, 4.06)
KAMMER = dict(x0=-4.7, x1=-3.15, z0=2.4, z1=4.06, y0=HD, y1=5.3, aussen=(-4.84, -4.84))
TREPPE = (2.5, 3.9, -2.9, 2.3); LOCH = (2.36, 4.04, -2.1, 2.36)    # Treppe zum Quartier, Öffnung im Oberdeck
FENSTER = [(-3.0, -1.5), (-1.1, .4)]; GANG = (-4.1, -16.7, .95)
def kammer(b, fest): I.kammer(b, fest, **KAMMER)
def wand(b, x, s, z0, z1, y0, y1, rnd, arten='gm', teile=None):    # Wand längs, Normale s in x
    n = teile or max(1, round((z1 - z0) / 1.0))
    for i in range(n):
        a, c = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; P = [(x, y0, c), (x, y0, a), (x, y1, a), (x, y1, c)] if s > 0 else [(x, y0, a), (x, y0, c), (x, y1, c), (x, y1, a)]
        flaeche(b, DU, P, hoch=-.02); wandfeld(b, arten[i % len(arten)], P, rnd)
def gelaender(b, pts, y, h=1.0, mat=OK):
    V = [Vector((x, y, z)) for x, z in pts]
    for p, q in zip(V, V[1:]):
        for u, r in ((h, .034), (h * .52, .022)): b.stab(mat, p + Vector((0, u, 0)), q + Vector((0, u, 0)), r, 10)
        n = max(1, round((q - p).length / 1.2)); [b.stab(DU, p.lerp(q, i / n), p.lerp(q, i / n) + Vector((0, h, 0)), .028, 8) for i in range(n + 1)]
def schubladen(b, w, mats, griff=MB):                              # Werkbank im Rahmen: Rückseite z = 0, Mitte x = 0
    n = len(mats); b.kasten(DU, (w, .1, .66), (0, .05, .34), fase=0); b.kasten(KA, (w + .06, .07, .84), (0, .92, .42), fase=.02)
    for i, m in enumerate(mats): x = -w / 2 + (i + .5) * w / n; b.kasten(ST, (w / n - .02, .78, .64), (x, .5, .34), fase=.02); [b.kasten(m, (w / n - .07, .3, .03), (x, .3 + j * .35, .67), fase=.012) or b.kasten(griff, (.2, .02, .04), (x, .4 + j * .35, .7), fase=.006) for j in range(2)]
def strebe(b, x0, x1, y, z): b.kasten(OK, (x1 - x0, .2, .2), ((x0 + x1) / 2, y, z), fase=.03)

# ---------- Arbeitsdeck ----------
def arbeitsdeck(b, rnd):
    A = [['g', 'm', 'g'], ['m', 'g', 'l'], ['g'], ['m', 'g', 'm', 'g', 'm'], ['g', 'l'], ['g', 'm', 'g'], ['m', 'g', 'g']]
    L1 = I.raum(b, [(-3.9, UNTEN), (2.36, UNTEN)], A, .9, 21); I.raum(b, [(2.36, UNTEN), (4.16, UNTEN)], A, .9, 22, auslassen=lambda i, a, c: i >= 4); L3 = I.raum(b, [(4.16, UNTEN), (5.1, UNTEN)], A, .94, 23)
    for L, z, m in ((L1, -3.8, OK), (L1, -1.0, ST), (L1, 1.6, OK), (L3, 5.0, ST)): I.spant(b, L(z), licht=None, breit=.24, tief=.16, mat=m)
    I.boden(b, -4.4, 4.4, -3.9, 5.1, HD, 1.7, licht=None, mats=(ST, DU)); [b.kasten(WA, (.12, .008, 8.9), (s * .92, HD + .001, .6), fase=0) for s in (-1, 1)]
    for x, z in ((0, -2.9), (0, -.2), (0, 2.6), (0, 4.4)): kaefig(b, x, 5.4, z, 2.1, WARM, 5.2)
    kaefig(b, -3.0, 5.4, -2.2, 1.2); kaefig(b, -3.0, 5.4, .8, 1.2); kaefig(b, 3.1, 5.4, 3.7, 1.1)
    # Förderrohre und Kabelbahn unter der Decke
    for x, r, m in ((1.75, .15, DU), (1.38, .07, RO), (-1.6, .1, OK), (-1.84, .05, MB)): rohr(b, [(x, 5.12, -3.85), (x, 5.12, 5.05)], r, m, 1.2)
    b.kasten(DU, (.4, .05, 8.9), (-2.4, 5.26, .6), fase=.01); [b.stab(('gummi', RO, 'gummi', DU)[i], (-2.52 + i * .08, 5.31, -3.8), (-2.52 + i * .08, 5.31, 5.0), .028, 8) for i in range(4)]
    # Rückwand: Tür zum Kistengang, links und rechts Panzerfenster zu den Kisten
    z = -3.9
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((.62, 1.45, HD, 3.95, 'm'), (.62, 1.45, 3.95, 5.4, 'g'), (1.45, 3.6, HD, 3.5, 'm'), (1.45, 3.6, 4.92, 5.4, 'o'), (3.6, 4.4, HD, 3.95, 'm'), (3.6, 4.4, 3.95, 4.85, 'g')): a, c = sorted((s * x0, s * x1)); quer(b, art, z, 1, a, c, y0, y1, rnd)
        for g, p in (((2.4, .14, .3), (s * 2.52, 3.5, z)), ((2.4, .14, .3), (s * 2.52, 4.9, z)), ((.14, 1.5, .3), (s * 1.45, 4.2, z)), ((.14, 1.5, .3), (s * 3.6, 4.2, z)), ((.08, 1.3, .22), (s * 2.52, 4.2, z))): b.kasten(ST, g, p, fase=.03)
        b.kasten('glas_kanzel', (2.05, 1.3, .02), (s * 2.52, 4.2, z - .06), fase=0); b.lampe((s * 2.5, 4.2, z + .8), BERNSTEIN, .5, 2.4)
    quer(b, 'm', z, 1, -.62, .62, HD + 2.05, 5.4, rnd); I.tuerrahmen(b, (0, HD, z - .06), 1.1, 2.05, 0, .12, OK); schild(b, 'ERZKISTEN  120', (0, 5.22, z + .14), 0, 1.9)
    b.rahmen((-2.52, HD, -3.78)); I.pult(b, 1.9, 0, .92, .5); b.rahmen()
    for s in (-1, 1): b.zylinder(DU, .05, .06, .05, (-2.52 + s * .6, HD + .93, -3.5), LIEGE, 14); b.stab(MB, (-2.52 + s * .6, HD + .93, -3.5), (-2.52 + s * .6, HD + 1.1, -3.46), .014, 8); b.kugel(OK, .036, (-2.52 + s * .6, HD + 1.12, -3.46), seg=12)
    # Treppe ins Quartier, darunter Schränke
    x0, x1, z0, z1 = TREPPE; I.treppe(b, x0, x1, z0, z1, HD, OD, 15, licht=BE); xm = (x0 + x1) / 2
    for x in (x0 - .05, x1 + .05): S.traeger(b, OK, (x, HD - .02, z0 - .12), (x, OD - .12, z1 + .02), (.09, .3), fase=.02)
    n = 5; P = [Vector((x0 - .05, HD + (OD - HD) * i / n, z0 + (z1 - z0) * i / n)) for i in range(n + 1)]; [b.stab(DU, p, p + Vector((0, 1.0, 0)), .026, 8) for p in P[:-1]]; b.stab(OK, P[0] + Vector((0, 1, 0)), P[-1] + Vector((0, 1, 0)), .034, 10); b.stab(OK, P[0] + Vector((0, .5, 0)), P[-1] + Vector((0, .5, 0)), .022, 8)
    b.kasten(DU, (1.4, 1.5, 1.6), (xm, HD + .75, 1.45), fase=.03); wandfeld(b, 's', [(x0 - .02, HD + .06, .68), (x0 - .02, HD + .06, 2.22), (x0 - .02, HD + 1.46, 2.22), (x0 - .02, HD + 1.46, .68)], rnd); b.kasten(DU, (1.3, .7, 1.2), (xm, HD + .35, 0), fase=.03); b.kasten(OK, (.03, .5, 1.0), (x0 + .04, HD + .35, 0), fase=.012)
    # Links vorn zwei Anzugplätze, rechts Werkbank und Prüfbank
    b.rahmen((4.36, HD, 3.05), -PI / 2); I.anzugplatz(b, 1.0, 2.05); b.rahmen((4.36, HD, 4.2), -PI / 2); I.anzugplatz(b, 1.0, 2.05); b.rahmen()
    b.rahmen((-4.36, HD, -2.05), PI / 2); schubladen(b, 2.4, (OK, IN, IN, RO)); b.kasten(DU, (2.3, .95, .05), (0, 1.5, .03), fase=.01)      # Werkbank mit Lochwand
    for i in range(9): x = -1.0 + i * .25; h = .22 + (i * 5 % 4) * .07; b.kasten((MB, RO, OK, KA)[i % 4], (.05, h, .03), (x, 1.62 - h / 2 + .2, .075), fase=.008); b.kasten(DU, (.09, .07, .045), (x, 1.84, .08), fase=.01)
    b.kasten(DU, (.34, .16, .3), (.75, 1.03, .5), fase=.03); b.kasten(KA, (.12, .14, .34), (.65, 1.18, .5), fase=.02); b.kasten(KA, (.08, .14, .34), (.83, 1.18, .5), fase=.02); b.stab(MB, (.95, 1.12, .5), (1.12, 1.12, .5), .014, 8)      # Schraubstock
    b.zylinder(MB, .13, .13, .34, (-.35, 1.1, .45), QUER, 20, fase=.02); b.zylinder(GL, .07, .07, .36, (-.35, 1.1, .45), QUER, 14); b.kasten(ST, (.3, .06, .34), (-.35, .98, .45), fase=.01); b.lampe((-.2, 1.7, .7), WARM, .7, 2.4); b.kasten('leucht_raum', (2.0, .02, .05), (0, 2.02, .1), fase=0); b.rahmen()
    schild(b, 'WERKBANK', (-4.3, 4.72, -2.05), PI / 2, 1.0, g=.1)
    b.rahmen((-4.36, HD, .85), PI / 2); schubladen(b, 2.3, (IN, OK, OK, IN))                                                                     # Prüfbank für Erzproben
    for i, (m, a) in enumerate((('eisen_fels', 'eisen_erz'), ('eisen_fels', 'eisen_kupfer'), ('eisen_dunkel', 'eisen_silber'), ('eisen_fels', 'eisen_gold'), (IN, 'leucht_anzeige'))): x = -.95 + i * .3; b.kasten(DU, (.24, .03, .24), (x, .97, .3), fase=.008); brocken(b, (x, 1.07, .3), .1, 170 + i, m, a, 2); b.kasten('leucht_anzeige' if i == 4 else BE, (.1, .025, .006), (x, .985, .424), fase=0)
    b.kasten(ST, (.5, .06, .44), (.8, .985, .42), fase=.015); b.stab(MB, (1.0, 1.0, .25), (1.0, 1.62, .25), .025, 10); b.kasten(OK, (.16, .2, .4), (.92, 1.6, .36), fase=.03); b.kasten(GL, (.08, .02, .08), (.82, 1.49, .44), fase=0); brocken(b, (.8, 1.14, .42), .15, 191, 'eisen_fels', GL, 2); b.lampe((.78, 1.42, .75), GLUT, .5, 1.7)
    for j in range(2): b.kasten(DU, (1.6, .05, .24), (-.25, 1.45 + j * .3, .14), fase=.01); [b.zylinder((RO, 'eisen_fels', KA, OK, MB, 'eisen_fels', IN, RO)[(i + j * 3) % 8], .045, .045, .2, (-.93 + i * .19, 1.58 + j * .3, .14), LIEGE, 12, fase=.008) for i in range(8)]
    b.lampe((-.3, 1.35, .55), WARM, .6, 2.4); b.rahmen(); schild(b, 'ERZPROBEN', (-4.3, 4.72, .85), PI / 2, 1.05, g=.1)
    # Schleuse
    x1 = KAMMER['x1'] + .1; I.wand_x(b, x1, 1, 2.36, 4.16, HD, 5.4, (2.73, 3.73, HD + 2.05), rnd); I.tuerrahmen(b, (KAMMER['x1'] + .05, HD, 3.23), 1.0, 2.05, PI / 2, .1, OK); kammer(b, False); schild(b, 'SCHLEUSE', (x1 + .08, 5.16, 3.23), PI / 2, 1.0, g=.11)
    for z, s in ((2.36, -1), (4.16, 1)):
        for a, c, y0, y1, art in ((-4.4, x1, HD, 3.95, 'm'), (-4.4, x1, 3.95, 4.85, 'g'), (-3.9, x1, 4.85, 5.4, 'g')): quer(b, art, z, s, a, c, y0, y1, rnd)
    # Stirnwand mit Tür zum Laserraum
    z = 5.1
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((.66, 2.5, HD, 3.95, 'm'), (.66, 2.5, 3.95, 5.4, 'g'), (2.5, 4.4, HD, 3.95, 'g'), (2.5, 4.4, 3.95, 4.85, 'l'), (2.5, 3.9, 4.85, 5.4, 'm')): a, c = sorted((s * x0, s * x1)); quer(b, art, z, -1, a, c, y0, y1, rnd)
    quer(b, 'o', z, -1, -.66, .66, HD + 2.05, 5.4, rnd); I.tuerrahmen(b, (0, HD, z + .06), 1.2, 2.05, 0, .12, OK); schild(b, 'LASERRAUM', (0, 5.2, z - .12), PI, 1.5)
    warnleiste(b, (-.8, HD + .004, 4.7), (.8, HD + .004, 4.7), .26, (0, 1, 0), .004)

# ---------- Kistengang: Glas links und rechts, dahinter stehen die Erzkisten im Flutlicht ----------
def kistengang(b, rnd):
    z0, z1, w = GANG; L = z0 - z1; zm = (z0 + z1) / 2; I.boden(b, -w, w, z1, z0 + .1, HD, 1.2, licht=None, mats=(ST, DU)); y0, y1 = 3.32, 5.0
    zs = [-4.36 - i * 1.28 for i in range(10)] + [z1]
    for s in (-1, 1):
        for a, c in zip(zs, zs[1:]):
            P = [(s * w, HD, c), (s * w, HD, a), (s * w, y0, a), (s * w, y0, c)]; P = P if s < 0 else [P[1], P[0], P[3], P[2]]; P = [P[1], P[0], P[3], P[2]]; flaeche(b, DU, P, hoch=-.03); feld(b, IN, P)
        b.kasten(ST, (.14, .1, L), (s * w, y0, zm), fase=.025); b.kasten(BE, (.02, .025, L - .3), (s * (w - .06), HD + .1, zm), fase=0); b.kasten(ST, (.16, .3, L), (s * w, y1 + .1, zm), fase=.03)
        b.stab(OK, (s * (w - .08), y0 + .62, z0), (s * (w - .08), y0 + .62, z1), .024, 10)
        for i, z in enumerate(zs[:-1]):
            b.kasten(OK if i % 5 == 0 else ST, (.2, 2.3, .16), (s * w, HD + 1.15, z), fase=.03)
            if i < 10: K = Matrix.Translation(Vector((s * (w - .106), 4.86, z))) @ Matrix.Rotation(-s * PI / 2, 4, 'Y'); text_an(b, DU if i % 5 == 0 else BE, K, '%d' % (i + 1), .11)
    b.kasten(IN, (2 * w + .1, .06, L), (0, 5.26, zm), fase=0); rohr(b, [(.5, 5.12, z0), (.5, 5.12, z1)], .07, RO, 1.28); rohr(b, [(.68, 5.14, z0), (.68, 5.14, z1)], .045, MB, 1.28)
    for i in range(5): z = -5.0 - i * 2.56; kaefig(b, -.25, 5.24, z, 2.2, WARM, 3.8)
    [strebe(b, -w, w, 5.16, z) for z in (zs[0], zs[5], zs[9])]
    z = z1
    for x0, x1, y_0, y_1, art in ((-w, 0, HD, 4.0, 'm'), (0, w, HD, 4.0, 'm'), (-w, w, 4.0, 5.24, 'g')): quer(b, art, z, 1, x0, x1, y_0, y_1, rnd)
    b.rahmen((0, HD, z + .02)); I.pult(b, 1.3, 1, .95, .46); b.rahmen(); schild(b, 'KRAN', (0, 5.06, z + .1), 0, .7, g=.11); b.lampe((0, 4.3, z + .9), BERNSTEIN, .5, 2.2)
    for z in (-3.98, z0 + .045): quer(b, 'g', z, -1, -w, w, HD + 2.1, 5.26, rnd) if z < -4 else None

# ---------- Laserraum: der Kern des Bohrlasers liegt auf der Achse, man geht links und rechts daran entlang ----------
def laserraum(b, rnd):
    A = [['g', 'm'], ['t', 'g', 'l', 'g'], ['g', 'g', 'm'], ['m', 'g'], ['g', 'm', 'g'], ['g', 't', 'g', 'l'], ['m', 'g']]
    L = I.raum(b, [(5.2, LASER), (9.3, LASER)], A, 1.02, 31); [I.spant(b, L(z), licht=None, breit=.26, tief=.18, mat=m) for z, m in ((5.32, ST), (7.25, OK), (9.18, ST))]
    I.boden(b, -4.4, 4.4, 5.2, 9.3, HD, 1.6, licht=None, mats=(ST, 'eisen_boden2')); X, Y = 0, 4.2
    z = 5.2
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((.66, 2.5, HD, 3.95, 'm'), (.66, 2.5, 3.95, 5.3, 'g'), (2.5, 4.4, HD, 3.95, 'g'), (2.5, 4.4, 3.95, 5.3, 'l'), (0, 3.7, 5.3, 6.3, 'g')): a, c = sorted((s * x0, s * x1)); quer(b, art, z, 1, a, c, y0, y1, rnd)
    quer(b, 'o', z, 1, -.66, .66, HD + 2.05, 5.3, rnd); schild(b, 'ARBEITSDECK', (0, 5.24, z + .14), 0, 1.5)
    z = 9.3; F = lambda x0, x1, y0, y1, art: quer(b, art, z, -1, x0, x1, y0, y1, rnd)
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((1.3, 2.8, HD, 3.95, 'm'), (2.8, 4.4, HD, 3.95, 'd'), (1.3, 2.8, 3.95, 5.3, 'g'), (2.8, 4.4, 3.95, 5.3, 't'), (0, 3.7, 5.3, 6.3, 'm')): a, c = sorted((s * x0, s * x1)); F(a, c, y0, y1, art)
    F(-1.3, 1.3, HD, 5.3, 'x')
    # Kern: Gehäuse mit Glutfenstern zwischen den Spulen, hinten die Irisblende
    b.zylinder(DU, 1.0, 1.0, 2.9, (X, Y, 7.95), seg=40, fase=.05)
    for i in range(5): q = 6.75 + i * .6; b.zylinder((ST, OK, ST, OK, ST)[i], 1.17, 1.17, .3, (X, Y, q), seg=40, fase=.05); b.zylinder(GL, 1.03, 1.03, .1, (X, Y, q + .3), seg=40) if i < 4 else None; [b.kasten(MB, (.12, .09, .34), (X + math.cos(a) * 1.18, Y + math.sin(a) * 1.18, q), (0, 0, a), fase=.015) for a in (j * PI / 4 + .2 for j in range(8))]
    M_ = Matrix.Translation(Vector((X, Y, 6.5))) @ Matrix.Rotation(PI, 4, 'Y'); rund_an(b, ST, M_, 1.08, .3, (0, 0, 0), seg=40, fase=.05); rund_an(b, DU, M_, .86, .2, (0, 0, .1), seg=36, fase=.02); rund_an(b, GL, M_, .68, .05, (0, 0, .2), seg=36); rund_an(b, MD, M_, .3, .3, (0, 0, .2), seg=24, fase=.03); rund_an(b, 'leucht_licht', M_, .11, .02, (0, 0, .36), seg=18)
    for i in range(12): a = i / 12 * 2 * PI; rund_an(b, MB, M_, .055, .07, (.96 * math.cos(a), .96 * math.sin(a), .16), seg=6)
    for i in range(8): a = i / 8 * 2 * PI + .2; kasten_an(b, DU, M_, (.5, .08, .08), (.5 * math.cos(a), .5 * math.sin(a), .25), (0, 0, a + .35), fase=.012)
    for s in (-1, 1):                                             # Wiege, Leitungen, Geländer
        S.traeger(b, OK, (s * 1.1, HD, 6.6), (s * 1.1, HD, 9.2), (.26, .5), fase=.04)
        for q in (6.75, 7.95, 9.0): S.traeger(b, DU, (s * 1.12, HD, q), (s * .86, 3.6, q), (.27, .26), quer=(0, 0, 1), fase=.03)
        rohr(b, [(s * .75, 5.05, 7.05), (s * 1.0, 5.95, 7.05), (s * 3.3, 5.95, 7.05)], .13, RO if s > 0 else MB, .7, 14); rohr(b, [(s * .75, 5.05, 8.25), (s * 1.0, 5.75, 8.25), (s * 3.6, 5.75, 8.25)], .1, OK, .7, 12)
        gelaender(b, [(s * 1.62, 6.05), (s * 1.62, 9.1)], HD); b.lampe((s * 1.9, 4.3, 7.0), GLUT, 1.5, 3.4); b.lampe((s * 1.9, 4.3, 8.5), GLUT, 1.2, 3.2); kaefig(b, s * 2.7, 6.3, 6.3, 2.0, WARM, 4.8); kaefig(b, s * 2.7, 6.3, 8.3, 1.6, WARM, 4.8)
    gelaender(b, [(-1.62, 6.05), (1.62, 6.05)], HD); warnleiste(b, (-1.7, HD + .004, 5.9), (1.7, HD + .004, 5.9), .2, (0, 1, 0), .004); b.lampe((0, 4.2, 5.75), GLUT, 1.8, 3.4)
    L_ = Matrix.Translation(Vector((0, 5.78, 6.42))) @ Matrix.Rotation(PI, 4, 'Y'); kasten_an(b, DU, L_, (1.9, .32, .1), fase=.015); text_an(b, GL, L_, 'BOHRLASER 400 kW', .15, (0, 0, .054)); [b.stab(DU, (s * .8, 5.9, 6.42), (s * .8, 6.3, 6.42), .02, 6) for s in (-1, 1)]
    # Links der Leitstand mit zwei Bildschirmen, rechts die Kondensatoren
    b.rahmen((4.34, HD, 7.3), -PI / 2); I.pult(b, 1.9, 2, .95, .55, (.14, -.05)); b.rahmen(); schild(b, 'LASERLEITSTAND', (4.3, 5.14, 7.3), -PI / 2, 1.5, g=.1); b.lampe((3.5, 4.4, 7.3), BERNSTEIN, .6, 2.4)
    for i in range(4):
        z = 6.05 + i * .82; b.kasten(DU, (.95, .3, .74), (-3.86, HD + .15, z), fase=.03); b.zylinder(ST, .3, .3, 1.35, (-3.86, HD + .98, z), LIEGE, 24, fase=.04); [b.zylinder(OK if j == 1 else DU, .325, .325, .09, (-3.86, HD + .5 + j * .45, z), LIEGE, 24, fase=.015) for j in range(3)]; b.zylinder(MB, .1, .14, .16, (-3.86, HD + 1.72, z), LIEGE, 14); b.kasten(BE if i % 3 else 'leucht_gruen', (.012, .5, .05), (-3.55, HD + .98, z), fase=0)
        b.stab(RO, (-3.86, HD + 1.8, z), (-3.86, HD + 1.8, z + .82) if i < 3 else (-3.86, HD + 1.8, z + .4), .04, 10)
    schild(b, 'KONDENSATOREN', (-4.3, 5.14, 7.3), PI / 2, 1.4, g=.1)

# ---------- Quartier ----------
def quartier(b, rnd):
    A = [['m', 'g'], ['g', 'm', 'g'], ['g', 'l', 'g'], ['m', 'g', 'm', 'g', 'm'], ['g', 'g', 'l'], ['g', 'g', 'm'], ['m', 'g']]; zs = [-3.9, -3.0, -1.5, -1.1, .4, 1.4, 2.45, 3.5]
    for j, (z0, z1) in enumerate(zip(zs, zs[1:])):
        fe = (z0, z1) in FENSTER; L = I.raum(b, [(z0, OBEN), (z1, OBEN)], [[a[j % len(a)]] for a in A], z1 - z0, 41 + j, auslassen=lambda i, a, c, fe=fe: (fe and i in (1, 5)))
        if j in (0, 3, 5): I.spant(b, L((z0 + z1) / 2 if j == 3 else z0 + .12 if j == 0 else z1), licht=None, breit=.22, tief=.14, mat=OK if j == 3 else ST)
        if fe:
            zm = (z0 + z1) / 2
            for s in (-1, 1): b.kasten('glas_kanzel', (.02, 1.05, z1 - z0), (s * 4.44, 6.97, zm), fase=0); [b.kasten(ST, g, p, fase=.025) for g, p in (((.34, .1, z1 - z0 + .1), (s * 4.5, 6.45, zm)), ((.34, .1, z1 - z0 + .1), (s * 4.5, 7.49, zm)), ((.34, 1.05, .1), (s * 4.5, 6.97, z0)), ((.34, 1.05, .1), (s * 4.5, 6.97, z1)))]
    a, c, u, v = LOCH; I.boden(b, -1.4, 1.4, -3.9, 3.5, OD, 1.4, licht=None, mats=(ST, DU))
    def platten(x0, x1, z0, z1):
        n, k = max(1, round((x1 - x0) / 1.05)), max(1, round((z1 - z0) / 1.05)); b.kasten(DU, (x1 - x0, .08, z1 - z0), ((x0 + x1) / 2, OD - .075, (z0 + z1) / 2), fase=0)
        for i in range(n):
            for j in range(k): p, q, r, t = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * j / k, z0 + (z1 - z0) * (j + 1) / k; feld(b, ST, [(q, OD, r), (p, OD, r), (p, OD, t), (q, OD, t)], dick=.03, hoch=-.035, fase=.008)
    platten(-4.4, -1.4, -3.9, 3.5); platten(1.4, a, -3.9, 3.5); platten(a, 4.4, -3.9, u); platten(a, 4.4, v, 3.5); platten(c, 4.4, u, v)
    for x, s in ((a, 1), (c, -1)): wand(b, x, s, u, v, 5.35, OD - .02, rnd, 'm', 3)                                                             # Laibung des Treppenlochs
    quer(b, 'm', u, 1, a, c, 5.35, OD - .02, rnd); quer(b, 'm', v, -1, a, c, 5.35, OD - .02, rnd); gelaender(b, [(a - .06, v + .02), (a - .06, u - .08), (c, u - .08)], OD); warnleiste(b, (a, OD + .004, v + .1), (c, OD + .004, v + .1), .14, (0, 1, 0), .004)
    # Rückwand mit vier Kojen und Spinden
    z = -3.9
    for i in range(8): x0, x1 = -4.4 + i * 1.1, -3.3 + i * 1.1; [quer(b, art, z, 1, x0, x1, y0, y1, rnd) for y0, y1, art in ((OD, 6.42, 'm'), (6.42, 7.5, 'g'))]
    [quer(b, 'mgdgm'[i], z, 1, -3.45 + i * 1.38, -2.07 + i * 1.38, 7.5, 8.6, rnd) for i in range(5)]
    for x in (-3.02, -.76): b.rahmen((x, OD, z + .03)); I.koje(b, 2.05, .86, (.45, 1.6), 2.42); b.rahmen()
    b.rahmen((1.42, OD, z + .03)); b.kasten(DU, (1.9, 2.1, .5), (0, 1.05, .25), fase=.02); wandfeld(b, 's', [(-.95, .06, .5), (.95, .06, .5), (.95, 2.06, .5), (-.95, 2.06, .5)], rnd); b.kasten(RO, (.5, .3, .36), (-.5, 2.26, .24), fase=.04); b.kasten(OK, (.62, .22, .34), (.3, 2.22, .24), fase=.04); b.rahmen()
    # Rechts Essplatz unter den Fenstern, davor Küche
    b.rahmen((-4.36, OD, -1.15), PI / 2); b.kasten(ST, (2.7, .4, .46), (0, .2, .25), fase=.02); b.kasten('stoff_leder', (2.66, .12, .52), (0, .46, .28), fase=.045); b.kasten('stoff_leder', (2.66, .1, .1), (0, .56, .07), fase=.03)
    b.zylinder(DU, .06, .06, .7, (0, .36, 1.02), LIEGE, 14); b.zylinder(DU, .24, .2, .04, (0, .02, 1.02), LIEGE, 20, fase=.008); b.kasten(KA, (1.7, .05, .72), (0, .73, 1.02), fase=.015); b.kasten(OK, (1.72, .02, .74), (0, .7, 1.02), fase=.005)
    for x, m in ((-.5, RO), (.32, OK), (.62, IN)): b.zylinder(m, .04, .044, .1, (x, .805, .9 + abs(x) * .3), LIEGE, 16, fase=.004)
    b.kasten(DU, (.3, .014, .2), (-.1, .762, 1.1), (0, .3, 0), fase=.004); b.kasten(BE, (.26, .004, .16), (-.1, .77, 1.1), (0, .3, 0), fase=0); b.rahmen()
    for z in (-1.7, -.6): b.zylinder(DU, .2, .24, .05, (-2.55, OD + .025, z), LIEGE, 18, fase=.01); b.zylinder(MB, .04, .04, .42, (-2.55, OD + .24, z), LIEGE, 12); b.zylinder('stoff_leder', .2, .2, .08, (-2.55, OD + .48, z), LIEGE, 22, fase=.02)
    kaefig(b, -3.1, 8.6, -1.15, 1.3, WARM, 3.6)
    b.rahmen((-4.36, OD, 2.05), PI / 2); I.kueche(b, 2.2, .6, 1.42); b.rahmen()
    for z in (-2.6, .2, 2.5): kaefig(b, .3, 8.6, z, 2.2, WARM, 5.0)
    kaefig(b, 3.2, 8.45, 0, 1.4, WARM, 4.4); rohr(b, [(1.9, 8.38, -3.85), (1.9, 8.38, 3.45)], .09, OK, 1.1); rohr(b, [(2.12, 8.36, -3.85), (2.12, 8.36, 3.45)], .05, RO, 1.1)
    # Stirnwand mit dem Aufgang zur Brücke
    z = 3.5
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((1.12, 2.7, OD, 6.95, 'm'), (2.7, 4.4, OD, 6.95, 'g'), (1.12, 2.7, 6.95, 8.6, 'g'), (2.7, 4.4, 6.95, 7.5, 'g'), (2.7, 3.6, 7.5, 8.4, 'm')): a, c = sorted((s * x0, s * x1)); quer(b, art, z, -1, a, c, y0, y1, rnd)
        b.kasten(OK, (.2, 2.7, .26), (s * 1.12, OD + 1.35, z), fase=.04)
    b.kasten(OK, (2.44, .2, .26), (0, 8.52, z), fase=.04); schild(b, 'BRÜCKE', (0, 8.28, z - .06), PI, 1.1)
    b.rahmen((-2.0, OD, 3.47), PI); b.kasten(DU, (1.3, .04, .3), (0, 1.35, .15), fase=.01); b.kasten(DU, (1.3, .04, .3), (0, 1.75, .15), fase=.01); [b.kasten((OK, RO, IN, 'stoff_leder', DU)[i % 5], (.06, .24 + (i % 3) * .03, .2), (-.5 + i * .075, 1.5, .15), fase=.006) for i in range(9)]; brocken(b, (.4, 1.47, .16), .1, 55, 'eisen_fels', 'eisen_gold', 2); b.kasten(DU, (.3, .2, .16), (-.3, 1.87, .15), fase=.02); [b.zylinder(MD, .06, .06, .02, (-.3 + s * .07, 1.87, .235), seg=16) for s in (-1, 1)]; b.rahmen()

# ---------- Brücke ----------
BB = 2.72
def bruecke(b, rnd):
    I.treppe(b, -1.0, 1.0, 3.5, 5.1, OD, BD, 6, licht=BE); [wand(b, s * 1.1, -s, 3.5, 5.1, OD, 7.2, rnd, 'mg') or wand(b, s * 1.1, -s, 3.5, 5.1, 7.2, 9.5, rnd, 'gm') for s in (-1, 1)]
    for s in (-1, 1): b.stab(OK, (s * 1.02, OD + .95, 3.55), (s * 1.02, BD + .95, 5.05), .03, 10)
    quer(b, 'm', 3.52, 1, -1.1, 1.1, 8.55, 9.5, rnd); I.boden(b, -BB, BB, 5.1, 11.9, BD, 1.5, licht=None, mats=(ST, DU)); z = 5.1
    for s in (-1, 1):
        for x0, x1, y0, y1, art in ((1.1, BB, BD, 8.05, 'm'), (1.1, BB, 8.05, 9.5, 'g')): a, c = sorted((s * x0, s * x1)); quer(b, art, z, 1, a, c, y0, y1, rnd)
        b.kasten(OK, (.18, 2.4, .2), (s * 1.12, BD + 1.2, z), fase=.03)
        b.rahmen((s * 1.92, BD, z + .03)); I.pult(b, 1.45, 2, .95, .5, (.14, -.05)); b.rahmen(); b.lampe((s * 1.9, 8.5, z + .9), BERNSTEIN, .5, 2.2); schild(b, 'BOHRWARTE' if s > 0 else 'LADUNG', (s * 1.92, 9.3, z + .05), 0, 1.0, g=.1)
        # Brüstung und Fenster (z 6,0..11,0)
        wand(b, s * BB, -s, 5.1, 11.0, BD, 7.96, rnd, 'gmg', 5); wand(b, s * BB, -s, 5.1, 5.98, 7.96, 9.5, rnd, 'g', 1); b.kasten(ST, (.24, .12, 5.0), (s * (BB + .02), 7.98, 8.5), fase=.03); b.kasten('stoff_leder', (.2, .05, 4.2), (s * (BB - .02), 8.06, 8.2), fase=.02)
        for q, br in ((6.0, .16), (8.02, .26), (9.75, .24)): b.kasten(ST, (.2, 1.6, br), (s * (BB + .06), 8.76, q), fase=.03)
        for a, c in ((6.0, 8.0), (8.0, 9.75), (9.75, 11.0)): b.kasten('glas_kanzel', (.02, 1.56, c - a), (s * (BB + .12), 8.76, (a + c) / 2), fase=0)
        rohr(b, [(s * 2.5, 9.36, 5.15), (s * 2.5, 9.36, 10.4)], .055, RO if s > 0 else MB, .9); b.kasten(BE, (.012, .02, 5.0), (s * (BB - .04), 7.86, 8.4), fase=0)
        # Plätze der Bohrmeister links und rechts
        b.rahmen((s * 1.95, BD, 8.35)); I.sitz(b, .5); b.rahmen(); b.kasten(DU, (.9, .8, .5), (s * 2.0, BD + .4, 9.55), fase=.04); F = Matrix.Translation(Vector((s * 2.0, BD + .92, 9.42))) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.75, 4, 'X'); kasten_an(b, ST, F, (.94, .5, .07), (0, 0, -.02), fase=.015); kasten_an(b, DU, F, (.84, .4, .02), (0, 0, .02), fase=.005)
        for i in range(8): kasten_an(b, (BE, ST, 'leucht_anzeige', ST, OK, ST, 'leucht_gruen', ST)[i], F, (.07, .045, .02), (-.34 + i * .097, -.12, .034), fase=.005); rund_an(b, MB, F, .02, .03, (-.34 + i * .097, -.03, .04), seg=14)
        kasten_an(b, BE, F, (.6, .012, .006), (0, .1, .032), fase=0)
    # Decke
    P = lambda x0, x1, z0, z1, m: (flaeche(b, DU, [(x1, 9.52, z0), (x1, 9.52, z1), (x0, 9.52, z1), (x0, 9.52, z0)]), feld(b, m, [(x1, 9.5, z0), (x1, 9.5, z1), (x0, 9.5, z1), (x0, 9.5, z0)]))
    P(-1.1, 1.1, 3.5, 5.1, IN)
    for i, (a, c) in enumerate(((5.1, 6.4), (6.4, 7.7), (7.7, 9.0), (9.0, 10.3), (10.3, 11.3))): [P(x0, x1, a, c, (IN, ST)[(i + j) % 2]) for j, (x0, x1) in enumerate(((-BB, -.9), (-.9, .9), (.9, BB)))]
    for z in (6.4, 9.0): strebe(b, -BB, BB, 9.42, z)
    kaefig(b, 0, 9.5, 4.3, 1.4, WARM, 4.0); [kaefig(b, x, 9.5, z, 1.4, WARM, 4.4) for x in (-1.5, 1.5) for z in (5.8, 7.7)]; b.lampe((0, 9.1, 10.0), KALT, .8, 3.4)
    # Podest mit Pilotensitz
    b.kasten(ST, (2.3, .3, 2.6), (0, BD + .14, 10.4), fase=.03); b.kasten('gummi', (2.1, .012, 2.3), (0, PO - .008, 10.35), fase=0); b.kasten(DU, (1.5, .15, .28), (0, BD + .075, 8.96), fase=.02); warnleiste(b, (-.74, BD + .15, 8.88), (.74, BD + .15, 8.88), .06, (0, 1, 0), .004, .1); b.kasten(BE, (2.0, .02, .012), (0, BD + .2, 9.094), fase=0)
    b.rahmen((0, PO, 10.08)); I.sitz(b, .38); b.rahmen(); K = Matrix.Translation(Vector((0, PO + .9, 9.665))) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(.14, 4, 'X'); kasten_an(b, OK, K, (.46, .5, .035), (0, 0, -.02), fase=.014); text_an(b, DU, K, 'R40', .17, (0, 0, .002))

def unterdeck(b): rnd = random.Random(7); arbeitsdeck(b, rnd); kistengang(b, rnd); laserraum(b, rnd)
def oberdeck(b): rnd = random.Random(8); quartier(b, rnd); bruecke(b, rnd)
def tuer(name, w, h, seite): b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b
def wuerfel(i):                                                   # Erzkiste im Licht der Strahler, einen Hauch größer als draußen
    import rammbock; b = I.Innen('WUERFEL_%d' % i); rammbock.musterkiste(b, i, .02); [b.lampe(p, WARM, st, 5) for p, st in (((-1.5, .9, .5), 3.2), ((1.5, .9, -.5), 3.2), ((0, 1.6, 1.4), 2.0), ((0, 1.6, -1.4), 2.0))]; return b
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []; teile = []
    for n, f in (('INNEN_U', unterdeck), ('INNEN_O', oberdeck)): b = I.Innen(n); f(b); teile.append(b)
    teile += [wuerfel(0), wuerfel(1)]
    if not os.environ.get('ENTWURF'): teile += [tuer(n, w, 2.05, s) for n, w in (('SCHLEUSE', 1.0), ('GANG', 1.1), ('LASER', 1.2)) for s in (-1, 1)]
    for t in teile: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
