# Astro räumt auf – Bergbauschiff Meißel M5 von innen (Teil 13)
# Aufruf: blender -b -P Astro/werkstatt/meissel_innen.py -- Astro/modelle/si-m5.glb
# Schiffskoordinaten wie meissel.py. Ein Deck auf y 2,1: Arbeitsraum z −3,4..3,05 mit Schleuse rechts (z −1,9..−0,24), Fenster nach hinten
# auf die Erzkisten, Prüfbank und Laserkern rechts vorn, links Koje und Küche. Durch die Tür links vorn geht es in die Kabine (Mitte x 1,55).
# Wege, Türen und Bildschirme: js/daten/eisenhart.js (gleiche Zahlen). Der Pilotenplatz kommt aus meissel_cockpit.py (Auge bei 1,55 / 3,7 / 6,15).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
from innenausbau import WARM, KALT, BERNSTEIN, feld, flaeche, wandfeld, kasten_an, text_an, rund_an
HD = 2.1; IN = 'eisen_innen'; GLUT = (1.0, .42, .12)
WAND = [(2.95, HD), (2.95, 4.05), (2.3, 4.72), (-2.3, 4.72), (-2.95, 4.05), (-2.95, HD)]
LUKE = (-3.95, -2.0, 1.8, 4.72, -1.9, -.24)
KAMMER = dict(x0=-3.3, x1=-1.75, z0=-1.9, z1=-.24, y0=HD, y1=4.5, aussen=(-3.42, -3.42))
CX, CW = 1.55, 1.42                                              # Kabine: Mitte, halbe Breite innen
def kammer(b, fest): I.kammer(b, fest, **KAMMER)

# Wandstück quer (Normale s in z): Rechteck x0..x1, y0..y1
def quer(b, art, z, s, x0, x1, y0, y1, rnd, hoch=0.0):
    P = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)] if s > 0 else [(x1, y0, z), (x0, y0, z), (x0, y1, z), (x1, y1, z)]; flaeche(b, DU, P, hoch=-.02); wandfeld(b, art, P, rnd)
def schild(b, text, pos, dreh, w, mat=BE, g=.13):
    K = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'); kasten_an(b, DU, K, (w, g * 1.7, .05), fase=.012); text_an(b, mat, K, text, g, (0, 0, .028))
# Käfiglampe unter der Decke
def kaefig(b, x, y, z, st=1.0, farbe=WARM, weit=4.6, laengs=True):
    g = (.2, .06, .8) if laengs else (.8, .06, .2); b.kasten(DU, (g[0] + .1, .09, g[2] + .1), (x, y - .05, z), fase=.02); b.kasten('leucht_raum', g, (x, y - .12, z), fase=.02)
    for i in range(4): d = -.3 + i * .2; b.kasten(OK, (.28, .1, .018) if laengs else (.018, .1, .28), (x + (0 if laengs else d), y - .13, z + (d if laengs else 0)), fase=.004)
    b.lampe((x, y - .3, z), farbe, st, weit)

def innen(b):
    rnd = random.Random(5)
    # ---------- Arbeitsraum ----------
    A = [['g', 'm', 'g'], ['g', 'l', 'm'], ['m', 'd', 'm', 'g'], ['g', 'm', 'l'], ['m', 'g', 'g']]
    schleuse = lambda i, a, c: i >= 3 and a > -1.95 and c < -.1
    L1 = I.raum(b, [(-3.4, WAND), (-1.9, WAND)], A, .75, 11); L2 = I.raum(b, [(-1.9, WAND), (-.14, WAND)], A, .88, 12, auslassen=lambda i, a, c: i >= 3); L3 = I.raum(b, [(-.14, WAND), (3.05, WAND)], A, .8, 13)
    for L, z, k in ((L1, -3.32, None), (L2, -1.0, (0, 1, 2)), (L3, .75, None), (L3, 2.97, None)): I.spant(b, L(z), licht=None, breit=.2, tief=.15, mat=OK if z < 0 else ST, kanten=k)
    I.boden(b, -2.95, 2.95, -3.4, 3.05, HD, 1.5, licht=None, mats=(ST, DU))
    for x in (-.8, .8): b.kasten(WA, (.1, .008, 6.3), (x, HD + .001, -.18), fase=0)
    for x, z in ((-.2, -2.6), (.3, -.6), (-.9, 1.5), (1.2, 2.1)): kaefig(b, x, 4.72, z, 1.9)
    # Rohre und Kabelbahn unter der Decke
    rohr(b, [(1.75, 4.56, -3.35), (1.75, 4.56, 3.0)], .07, RO, 1.0); rohr(b, [(1.95, 4.5, -3.35), (1.95, 4.5, 3.0)], .045, MB, .8); rohr(b, [(-1.6, 4.55, .05), (-1.6, 4.55, 2.3), (-1.6, 3.9, 2.75)], .09, OK, .8)
    b.kasten(DU, (.34, .05, 6.4), (.85, 4.55, -.18), fase=.01); [b.stab(('gummi', RO, 'gummi', DU)[i], (.74 + i * .075, 4.6, -3.3), (.74 + i * .075, 4.6, 3.0), .028, 8) for i in range(4)]
    # Rückwand mit Panzerfenster zu den Erzkisten, davor das Kranpult
    z = -3.4
    for x0, x1, y0, y1, art in ((-2.95, -1.25, HD, 3.05, 'm'), (-1.25, 0, HD, 3.05, 'g'), (0, 1.25, HD, 3.05, 'g'), (1.25, 2.95, HD, 3.05, 'm'), (-2.95, -1.25, 3.05, 4.1, 'g'), (1.25, 2.95, 3.05, 4.1, 'g'), (-2.35, -1.25, 4.1, 4.72, 'm'), (1.25, 2.35, 4.1, 4.72, 'm'), (-1.25, 1.25, 4.2, 4.72, 'o')): quer(b, art, z, 1, x0, x1, y0, y1, rnd)
    for g, p in (((2.7, .14, .3), (0, 3.07, z)), ((2.7, .14, .3), (0, 4.22, z)), ((.14, 1.2, .3), (-1.28, 3.64, z)), ((.14, 1.2, .3), (1.28, 3.64, z)), ((.09, 1.1, .24), (0, 3.64, z))): b.kasten(ST, g, p, fase=.03)
    b.kasten('glas_kanzel', (2.5, 1.1, .02), (0, 3.64, z - .06), fase=0); schild(b, 'ERZKISTEN  20', (0, 4.45, z + .06), 0, 1.7); b.lampe((0, 3.5, z + .7), BERNSTEIN, .5, 2.4)
    b.rahmen((0, HD, -3.28)); I.pult(b, 1.7, 0, .92, .5); b.rahmen()
    for s in (-1, 1): b.zylinder(DU, .05, .06, .05, (s * .55, HD + .93, -2.98), LIEGE, 14); b.stab(MB, (s * .55, HD + .93, -2.98), (s * .55, HD + 1.1, -2.95), .014, 8); b.kugel(OK, .036, (s * .55, HD + 1.12, -2.95), seg=12)      # Kranhebel
    # Links: Anzugplatz, Koje, Küche; rechts hinten Spinde
    b.rahmen((2.92, HD, -2.72), -PI / 2); I.anzugplatz(b, .95, 2.1); b.rahmen((2.92, HD, -1.02), -PI / 2); I.koje(b, 1.95, .82, (.45,), 1.9); b.rahmen((2.92, HD, 1.35), -PI / 2); I.kueche(b, 1.75, .58, 1.4)
    b.rahmen((-2.92, HD, -2.68), PI / 2); b.kasten(DU, (1.2, 2.0, .5), (0, 1.0, .25), fase=.02); wandfeld(b, 's', [(-.6, .06, .5), (.6, .06, .5), (.6, 1.96, .5), (-.6, 1.96, .5)], rnd); b.kasten(OK, (.5, .32, .36), (-.25, 2.17, .24), fase=.04); b.kasten(RO, (.4, .24, .34), (.3, 2.13, .24), fase=.04); b.rahmen()
    # ---------- Schleuse ----------
    I.wand_x(b, KAMMER['x1'] + .1, 1, -1.94, -.14, HD, 4.72, (-1.57, -.57, HD + 2.05), rnd); I.tuerrahmen(b, (KAMMER['x1'] + .05, HD, -1.07), 1.0, 2.05, PI / 2, .1, OK); kammer(b, False); schild(b, 'SCHLEUSE', (KAMMER['x1'] + .16, 4.44, -1.07), PI / 2, 1.0, g=.11)
    for z, s in ((-1.94, -1), (-.14, 1)):
        for x0, x1, y0, y1, art in ((-2.95, -1.65, HD, 3.2, 'm'), (-2.95, -1.65, 3.2, 4.05, 'g'), (-2.45, -1.65, 4.05, 4.72, 'g')): quer(b, art, z, s, x0, x1, y0, y1, rnd)
    # ---------- Prüfbank rechts: Erzproben, Bohrkerne, Waage ----------
    b.rahmen((-2.92, HD, 1.12), PI / 2); W = 2.1
    b.kasten(DU, (W, .1, .66), (0, .05, .34), fase=0); b.kasten(KA, (W + .06, .07, .82), (0, .92, .41), fase=.02); [b.kasten(ST, (W / 4 - .02, .78, .64), (-W / 2 + (i + .5) * W / 4, .5, .34), fase=.02) or b.kasten(OK if i in (0, 3) else IN, (W / 4 - .07, .66, .03), (-W / 2 + (i + .5) * W / 4, .5, .67), fase=.012) or b.kasten(MB, (.2, .02, .04), (-W / 2 + (i + .5) * W / 4, .74, .7), fase=.006) for i in range(4)]
    for i, (m, a) in enumerate((('eisen_fels', 'eisen_erz'), ('eisen_dunkel', MB), ('eisen_fels', OK), ('eisen_rost', KA), (IN, 'leucht_anzeige'))): x = -.86 + i * .3; b.kasten(DU, (.24, .03, .24), (x, .97, .3), fase=.008); brocken(b, (x, 1.07, .3), .1, 70 + i, m, a, 2); b.kasten('leucht_anzeige' if i == 4 else BE, (.1, .025, .006), (x, .985, .424), fase=0)
    b.kasten(ST, (.5, .06, .44), (.78, .985, .42), fase=.015); b.stab(MB, (.98, 1.0, .25), (.98, 1.62, .25), .025, 10); b.kasten(OK, (.16, .2, .4), (.9, 1.6, .36), fase=.03); b.kasten(GL, (.08, .02, .08), (.8, 1.49, .44), fase=0); brocken(b, (.78, 1.14, .42), .15, 91, 'eisen_fels', GL, 2); b.lampe((.75, 1.42, .75), GLUT, .5, 1.7)       # Glühprobe unter dem Strahl
    for j in range(2):
        b.kasten(DU, (1.55, .05, .24), (-.22, 1.5 + j * .3, .14), fase=.01); b.kasten('leucht_raum' if j == 0 else DU, (1.4, .012, .04), (-.22, 1.468 + j * .3, .22), fase=0)
        for i in range(8): b.zylinder((RO, 'eisen_fels', KA, OK, MB, 'eisen_fels', IN, RO)[(i + j * 3) % 8], .045, .045, .2, (-.88 + i * .19, 1.63 + j * .3, .14), LIEGE, 12, fase=.008)
    b.lampe((-.3, 1.4, .55), WARM, .6, 2.4); b.rahmen(); schild(b, 'ERZPROBEN', (-2.86, 4.18, 1.12), PI / 2, 1.0, g=.1)
    # ---------- Stirnwand: rechts der Laserkern, links die Tür zur Kabine ----------
    z = 3.05
    for x0, x1, y0, y1, art in ((2.3, 2.95, HD, 4.05, 'g'), (-.35, .8, HD, 3.1, 'm'), (-.35, .8, 3.1, 4.72, 'g'), (.8, 2.3, HD + 2.05, 4.72, 'm'), (-2.95, -.35, HD, 2.45, 'm'), (-2.35, -.35, 4.3, 4.72, 'm')): quer(b, art, z, -1, x0, x1, y0, y1, rnd)
    I.tuerrahmen(b, (CX, HD, z + .02), 1.2, 2.05, 0, .1, OK); schild(b, 'KABINE', (CX, 4.46, z - .06), PI, .9, g=.11)
    F = Matrix.Translation(Vector((-1.62, 3.32, z - .05))) @ Matrix.Rotation(PI, 4, 'Y'); kasten_an(b, DU, F, (2.55, 2.0, .1), (0, 0, -.04), fase=.03)
    rund_an(b, ST, F, .94, .3, (0, 0, .1), seg=36, fase=.04); rund_an(b, DU, F, .74, .34, (0, 0, .1), seg=32, fase=.02); rund_an(b, GL, F, .6, .06, (0, 0, .26), seg=32); rund_an(b, MD, F, .3, .3, (0, 0, .2), seg=24, fase=.03); rund_an(b, 'leucht_licht', F, .1, .02, (0, 0, .36), seg=18)
    for i in range(10): a = i / 10 * 2 * PI; rund_an(b, MB, F, .05, .06, (.84 * math.cos(a), .84 * math.sin(a), .26), seg=6)
    for i in range(6): a = i / 6 * 2 * PI + .3; kasten_an(b, DU, F, (.42, .07, .07), (.45 * math.cos(a), .45 * math.sin(a), .31), (0, 0, a), fase=.012)
    for s in (-1, 1): [rund_an(b, OK if s > 0 else RO, F, .1, .9, (s * 1.12, 0 + (j - .5) * .02, .1), (PI / 2, 0, 0), 16, fase=.02) for j in (0, 1)]; kasten_an(b, BE, F, (.06, .5, .02), (s * 1.12, 0, .205), fase=0)
    b.lampe((-1.62, 3.32, 2.2), GLUT, 1.6, 3.2); schild(b, 'LASERKERN', (-1.62, 4.5, z - .06), PI, 1.2, g=.11)
    for x in (-2.75, -.5): b.stab(OK, (x, HD, 2.25), (x, HD + 1.0, 2.25), .035, 10)
    b.stab(OK, (-2.75, HD + 1.0, 2.25), (-.5, HD + 1.0, 2.25), .035, 10); b.stab(OK, (-2.75, HD + .55, 2.25), (-.5, HD + .55, 2.25), .025, 10); warnleiste(b, (-2.8, HD + .004, 2.12), (-.45, HD + .004, 2.12), .2, (0, 1, 0), .004)
    kabine(b, rnd); ausblick(b)

# ---------- Kabine: hinten Zusatzpult und Klappsitz, vorn das Podest. Pult, Fenster und Dach ab z 6,05 kommen aus meissel_cockpit.py ----------
def kabine(b, rnd):
    X = lambda u: CX + u; z0, z1 = 3.15, 6.06; PO = HD + .3
    I.boden(b, X(-CW), X(CW), z0 - .1, 7.6, HD, 1.0, licht=None, mats=(ST, DU))
    for s in (-1, 1):
        P = lambda ya, yb, za, zb: [(X(s * CW), ya, za), (X(s * CW), ya, zb), (X(s * CW), yb, zb), (X(s * CW), yb, za)][::1 if s > 0 else -1]
        def W(art, ya, yb, za, zb): q = P(ya, yb, za, zb); q = q if s > 0 else [q[3], q[2], q[1], q[0]]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; flaeche(b, DU, q, hoch=-.02); wandfeld(b, art, q, rnd)
        W('g', HD, 2.98, z0, 4.4); W('m', HD, 2.98, 4.4, 5.4); W('g', HD, 2.98, 5.4, z1); W('g', 2.98, 4.44, z0, 3.72); b.kasten(ST, (.12, .1, 2.9), (X(s * (CW - .02)), 3.0, 4.6), fase=.025)
        for z, br in ((3.8, .22), (5.45, .2)): b.kasten(ST, (.14, 1.46, br), (X(s * (CW + .02)), 3.72, z), fase=.03)
        if s > 0: b.kasten('glas_kanzel', (.02, 1.4, 1.42), (X(s * (CW + .08)), 3.74, 4.63), fase=0)
        else: W('m', 2.98, 3.7, 3.72, 5.4); W('l', 3.7, 4.44, 3.72, 4.56); W('g', 3.7, 4.44, 4.56, 5.4)      # rechts sitzt draußen das Drehlager, dort ist Wand
        b.kasten('glas_kanzel', (.02, 1.4, .5), (X(s * (CW + .08)), 3.74, 5.8), fase=0)
    # Rechts das Zusatzpult: zwei lebende Bildschirme (Erzprobe und Laser), darüber Rohre
    b.rahmen((X(-CW) + .04, HD, 4.5), PI / 2); I.pult(b, 1.6, 2, .95, .5, (.14, -.05)); b.rahmen(); b.lampe((X(-CW) + .75, 3.45, 4.5), BERNSTEIN, .4, 2.0); schild(b, 'BOHRWARTE', (X(-CW) + .1, 3.98, 4.5), PI / 2, .9, g=.1)
    rohr(b, [(X(-CW) + .12, 4.3, 3.2), (X(-CW) + .12, 4.3, 5.7)], .05, RO, .8); rohr(b, [(X(-CW) + .24, 4.34, 3.2), (X(-CW) + .24, 4.34, 5.7)], .035, MB, .8)
    # Links ein Klappsitz unter dem Fenster, Feuerlöscher, Werkzeugkiste
    b.rahmen((X(CW) - .03, HD, 4.55), -PI / 2); b.kasten(DU, (.62, .1, .1), (0, .4, .05), fase=.02); b.kasten('stoff_leder', (.56, .09, .46), (0, .46, .28), fase=.03); b.kasten(ST, (.6, .04, .5), (0, .4, .27), fase=.01); b.kasten('stoff_leder', (.56, .34, .07), (0, .66, .06), fase=.03); [b.stab(MB, (s * .24, .1, .06), (s * .24, .38, .42), .016, 8) for s in (-1, 1)]; b.rahmen()
    b.zylinder(RO, .075, .075, .42, (X(1.24), HD + .36, 3.4), LIEGE, 16, fase=.02); b.zylinder(DU, .03, .03, .1, (X(1.24), HD + .62, 3.4), LIEGE, 10); b.kasten(DU, (.05, .06, .22), (X(1.32), HD + .4, 3.4), fase=.01)
    b.kasten(OK, (.3, .3, .55), (X(1.2), HD + .16, 5.12), fase=.03); b.stab(DU, (X(1.2), HD + .36, 4.96), (X(1.2), HD + .36, 5.28), .016, 8); b.kasten(MB, (.02, .05, .06), (X(1.04), HD + .22, 5.12), fase=.006)
    # Decke
    P = [(X(CW + .05), 4.44, z0), (X(CW + .05), 4.44, 5.8), (X(-CW - .05), 4.44, 5.8), (X(-CW - .05), 4.44, z0)]; flaeche(b, DU, P); [feld(b, m, [(X(CW), 4.44, za), (X(CW), 4.44, zb), (X(-CW), 4.44, zb), (X(-CW), 4.44, za)]) for m, za, zb in ((IN, z0, 4.2), (ST, 4.2, 5.1), (IN, 5.1, 5.78))]
    kaefig(b, CX, 4.42, 4.45, 1.3, WARM, 3.8); b.lampe((CX, 4.2, 6.1), KALT, .5, 2.6)
    # Podest mit Pilotensitz
    b.kasten(ST, (2.0, .3, 1.75), (CX, HD + .14, 6.35), fase=.03); b.kasten('gummi', (1.8, .012, 1.5), (CX, HD + .292, 6.35), fase=0); b.kasten(DU, (1.3, .15, .26), (CX, HD + .075, 5.35), fase=.02); warnleiste(b, (X(-.64), HD + .15, 5.26), (X(.64), HD + .15, 5.26), .06, (0, 1, 0), .004, .1); b.kasten(BE, (1.7, .02, .012), (CX, HD + .2, 5.468), fase=0)
    b.rahmen((CX, PO, 5.93)); I.sitz(b, .33); b.rahmen(); b.kasten(OK, (.42, .5, .035), (CX, PO + .82, 5.55), (-.14, 0, 0), fase=.014); K = Matrix.Translation(Vector((CX, PO + .87, 5.522))) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(.14, 4, 'X'); text_an(b, DU, K, 'M5', .2, (0, 0, .012))
# Blick aus dem Heckfenster: die ersten Reihen der Erzkisten noch einmal, einen Hauch größer als draußen und mit eingerechnetem Licht der Strahler
def ausblick(b):
    import meissel; meissel.kistenladung(b, 3, .03); b.kasten(ST, (3.0, .03, 5.0), (0, 1.13, -6.3), fase=0)
    for x in (-1.25, 1.25): b.kasten(DU, (.5, .3, .2), (x, 4.62, -3.95), fase=.02); b.kasten('leucht_licht', (.4, .2, .03), (x, 4.6, -4.06), (.5, 0, 0), fase=0); b.lampe((x * .9, 4.7, -4.5), WARM, 3.0, 7); b.lampe((x * .7, 4.95, -6.6), WARM, 2.6, 6)
    b.lampe((0, 3.9, -3.95), WARM, 1.6, 3); b.lampe((0, 2.4, -3.95), WARM, 1.0, 3)
def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []; b = I.Innen('INNEN'); innen(b)
    for t in [b] if os.environ.get('ENTWURF') else [b, *(tuer(n, w, 2.05, s) for n, w in (('SCHLEUSE', 1.0), ('KABINE', 1.2)) for s in (-1, 1))]: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
