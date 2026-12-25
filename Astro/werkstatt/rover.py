# Astro räumt auf – Geländerover „Steinbock G6“ von Eisenhart Industrie (Teil 15, T15-5)
# Aufruf: blender -b -P Astro/werkstatt/rover.py -- Astro/modelle/rover.glb
# Sechs Räder an einzelnen Schwingen, vorn eine offene Kabine mit Überrollkäfig für zwei, hinten die Ladefläche für zwölf Erzkisten.
# Achsen wie im Spiel: +x links in Fahrtrichtung, +y oben, +z vorn, y = 0 Boden unter den Rädern. Maße und Lagen für das Spiel stehen auch in js/daten/rover.js.
# Eigene Objekte: RAD (Mitte der Nabe, Achse x), ARM (Schwinge ab ihrem Lager nach +x), LENKRAD (Mitte, Säule nach +z), FAHRER (Astro am Steuer, nur von außen zu sehen).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
ACHSEN = (2.1, -.8, -2.4); SPUR = 1.38; RADIUS = .62; ANLENKUNG = (.66, .9)       # z der Achsen, halbe Spur, Rad, Lager der Schwinge (x, y)
SITZ = (.5, 1.34, .72); RAD_LENK = (.5, 1.7, 1.36); PRITSCHE = (-3.2, -.32, 1.5)     # Pritsche: z hinten, z vorn, Höhe
SW = 'stoff_grau'

def fahrgestell(b):
    for s in (-1, 1):
        S.traeger(b, DU, (s * .5, .9, -3.05), (s * .5, .9, 2.75), (.17, .24), fase=.03); b.kasten(OK, (.19, .1, .5), (s * .5, 1.0, 2.5), fase=.02)
        for z in ACHSEN:                                          # Lagerböcke, Federbeine
            b.kasten(ST, (.2, .34, .42), (s * .6, .92, z), fase=.03); b.zylinder(MD, .09, .09, .5, (s * .66, .9, z), seg=16, fase=.015); b.zylinder(OK, .1, .1, .08, (s * .66, .9, z + .27), seg=16, fase=.012)
            hydraulik(b, (s * .72, 1.34, z + .16), (s * 1.0, .8, z + .16), .055, .5)
            if not b.stufe:
                for i in range(6): t = .3 + i * .09; b.ring(KA, .085, .016, (s * (.72 + .28 * t), 1.34 - .54 * t, z + .16), (PI / 2 - .0, 0, 0), 14, 5)
        rohr(b, [(s * .36, .98, 2.2), (s * .36, 1.04, .4), (s * .3, 1.04, -2.7)], .035, MB, .7, 8); rohr(b, [(s * .3, .9, 2.1), (s * .3, .92, -2.8)], .025, RO, .9, 8)
    for z in (-2.95, -1.6, -.1, 1.2, 2.6): b.kasten(DU, (1.0, .16, .16), (0, .9, z), fase=.025)
    # Unterfahrschutz, Batterien in der Mitte
    platte(b, ST, [(-.5, .76, -3.0), (.5, .76, -3.0), (.5, .76, 2.3), (-.5, .76, 2.3)], (0, -1, 0), .05); platte(b, ST, [(-.5, .76, 2.3), (.5, .76, 2.3), (.44, 1.02, 3.02), (-.44, 1.02, 3.02)], (0, -.9, .4), .05)
    for i in range(4): z = -2.5 + i * .62; b.kasten(OK if i % 2 else ST, (.72, .3, .54), (0, 1.12, z), fase=.03); b.kasten(BE, (.18, .03, .3), (0, 1.275, z), fase=0)

def nase(b):
    # Haube: schräg nach vorn, dazwischen Kühlrippen
    h = .76; hinten = [(-h, 1.02, 1.62), (h, 1.02, 1.62), (h, 1.66, 1.62), (-h, 1.66, 1.62)]; vorn = [(-.62, 1.0, 2.94), (.62, 1.0, 2.94), (.62, 1.32, 2.94), (-.62, 1.32, 2.94)]; block(b, DU, hinten, vorn, .04)
    q = lambda x, t, o=0: (x * (h + (.62 - h) * t), 1.66 - .34 * t + o, 1.62 + 1.32 * t)
    for a, c, m in ((-1, -.36, OK), (.36, 1, OK)): platte(b, m, [q(a, .05), q(c, .05), q(c, .62), q(a, .62)], (0, 1, .25), .05); platte(b, ST, [q(a, .66), q(c, .66), q(c, .97), q(a, .97)], (0, 1, .25), .05)
    for i in range(12): t = .08 + i * .075; b.kasten(MD if i % 2 else ST, (.46, .05, .06), (0, 1.685 - .34 * t, 1.62 + 1.32 * t), (.25, 0, 0), fase=.012)
    for s in (-1, 1):
        platte(b, ST, [(s * .77, 1.06, 1.7), (s * .66, 1.06, 2.84), (s * .66, 1.27, 2.84), (s * .77, 1.56, 1.7)], (s, 0, .1), .045)
        b.kasten(DU, (.1, .1, .5), (s * .74, 1.3, 2.1), (0, s * -.1, 0), fase=.02); b.kasten(BE, (.012, .035, .34), (s * .8, 1.3, 2.1), (0, s * -.1, 0), fase=0)
    # Stoßstange mit Seilwinde, Scheinwerfer im Korb
    S.traeger(b, ST, (-1.0, .98, 3.08), (1.0, .98, 3.08), (.2, .3), fase=.05); warnleiste(b, (-.96, .98, 3.18), (.96, .98, 3.18), .2, (0, 0, 1), .02, .22); [b.kasten(DU, (.16, .4, .3), (s * 1.0, .98, 2.98), fase=.05) for s in (-1, 1)]
    b.zylinder(MD, .085, .085, .5, (0, 1.24, 3.06), QUER, 18); [b.zylinder(OK, .14, .14, .05, (s * .27, 1.24, 3.06), QUER, 18, fase=.012) for s in (-1, 1)]; b.kasten(DU, (.72, .1, .3), (0, 1.12, 3.02), fase=.02)
    if not b.stufe: [b.ring(MB, .088, .012, (-.2 + i * .045, 1.24, 3.06), QUER, 18, 5) for i in range(10)]
    for s in (-1, 1): strahler(b, (s * .66, 1.27, 3.05), (s * .08, -.06, 1), .3, .2); b.ring(DU, .05, .018, (s * .5, .83, 3.16), (0, 0, 0), 14, 6)

def kotfluegel(b):
    for s in (-1, 1):
        for i, z in enumerate(ACHSEN):
            P = [(-.72, 1.16), (-.5, 1.42), (.5, 1.42), (.72, 1.16)]; x0, x1 = s * 1.13, s * 1.72
            if i == 2: P = [(-.86, 1.0), (-.5, 1.42), (.5, 1.42), (.78, 1.42)]
            if i == 1: P = [(-.72, 1.42), (-.5, 1.42), (.5, 1.42), (.74, 1.1)]
            for k, (p, q) in enumerate(zip(P, P[1:])):
                if abs(p[0] - q[0]) < .24 and p[1] == q[1] and i == 1: continue
                n = (0, q[0] - p[0], p[1] - q[1]); platte(b, OK if k == 1 else ST, [(x0, p[1], z + p[0]), (x1, p[1], z + p[0]), (x1, q[1], z + q[0]), (x0, q[1], z + q[0])], n, .035, .012, .012, k == 1)
            S.traeger(b, DU, (s * .58, 1.2, z), (s * 1.6, 1.4, z), (.08, .08), fase=.012)
            b.kasten(DU, (.03, .1, .98), (s * 1.735, 1.41, z), fase=.01)
        b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.03, .05, .16), (s * 1.755, 1.41, 2.2), fase=0)

def kabine(b):
    # Wanne: Boden mit Riffelblech, Seitenschweller, Trittstufe
    b.kasten(DU, (1.52, .1, 1.5), (0, 1.02, 1.0), fase=.02); b.kasten(DU, (2.12, .1, 1.62), (0, 1.02, .52), fase=.02); b.kasten('eisen_boden2', (1.48, .02, 1.3), (0, 1.08, .95), fase=0)
    for s in (-1, 1):
        platte(b, OK, [(s * 1.06, .98, -.24), (s * 1.06, .98, 1.32), (s * 1.06, 1.36, 1.32), (s * 1.06, 1.5, -.24)], (s, 0, 0), .06); b.kasten(DU, (.12, .07, 1.6), (s * 1.06, 1.44, .53), (.09, 0, 0), fase=.02)
        b.kasten('eisen_boden', (.34, .05, .7), (s * 1.3, .7, .55), fase=.015); [S.traeger(b, DU, (s * 1.02, .98, z), (s * 1.3, .72, z), (.05, .05), fase=.008) for z in (.3, .8)]
        b.schrift(DU, 'G6', .3, (s * 1.122, 1.2, .2), (s, 0, 0), (0, 0, -s), fett=True); b.schrift(DU, 'STEINBOCK', .11, (s * 1.122, 1.13, .82), (s, 0, 0), (0, 0, -s), fett=True)
    # Sitze mit Gurten
    for s in (-1, 1):
        x = s * .5; b.kasten(DU, (.5, .2, .46), (x, 1.16, .72), fase=.03); b.kasten('stoff_leder', (.52, .13, .52), (x, 1.32, .74), (-.06, 0, 0), fase=.04); b.kasten(DU, (.56, .82, .07), (x, 1.68, .4), (-.16, 0, 0), fase=.03)
        b.kasten('stoff_leder', (.46, .62, .1), (x, 1.68, .475), (-.16, 0, 0), fase=.04); b.kasten('stoff_leder', (.3, .17, .1), (x, 2.13, .39), (-.16, 0, 0), fase=.035); [b.kasten('stoff_leder', (.07, .46, .14), (x + q * .235, 1.62, .5), (-.16, 0, 0), fase=.025) for q in (-1, 1)]
        for q in (-1, 1): S.traeger(b, SW, (x + q * .09, 2.0, .45), (x + q * .13, 1.42, .6), (.045, .014), fase=0)
        b.kasten(MB, (.09, .06, .03), (x, 1.44, .62), fase=.008)
    # Mittelkonsole mit Hebeln
    b.kasten(ST, (.26, .34, .9), (0, 1.24, 1.02), fase=.03); [(b.stab(MB, (dx, 1.4, z), (dx, 1.6, z + .05), .011, 8), b.kugel(OK if dx < 0 else MD, .032, (dx, 1.62, z + .055), seg=12)) for dx, z in ((-.06, 1.0), (.05, 1.0), (0, 1.2))]
    for i in range(6): b.kasten(BE if i % 3 == 0 else MB, (.035, .015, .025), (-.07 + i % 3 * .07, 1.415, .72 + i // 3 * .07), fase=0)
    # Armaturenbrett, Schirm (die Anzeige legt das Spiel darauf), Lenksäule
    block(b, DU, [(-.78, 1.3, 1.64), (.78, 1.3, 1.64), (.78, 1.72, 1.64), (-.78, 1.72, 1.64)], [(-.74, 1.44, 1.44), (.74, 1.44, 1.44), (.74, 1.62, 1.44), (-.74, 1.62, 1.44)], .03); b.kasten(OK, (1.56, .035, .1), (0, 1.735, 1.66), fase=.012)
    K = Matrix.Translation(Vector((-.02, 1.83, 1.6))) @ Matrix.Rotation(PI, 4, 'Y') @ Matrix.Rotation(-.42, 4, 'X'); I.kasten_an(b, DU, K, (.5, .32, .06), (0, 0, -.035), fase=.02); I.kasten_an(b, MD, K, (.44, .26, .008), (0, 0, 0), fase=0); b.stab(MB, (-.02, 1.66, 1.62), (-.02, 1.76, 1.63), .03, 10)
    for i in range(3): G = Matrix.Translation(Vector((-.62 + i * .16, 1.545, 1.425))) @ Matrix.Rotation(PI, 4, 'Y'); I.rund_an(b, KA, G, .062, .03, seg=20, fase=.008); I.rund_an(b, MD, G, .05, .034, seg=20); I.kasten_an(b, BE, G, (.006, .04, .004), (.008, .012, .019), fase=0)
    b.stab(DU, (.5, 1.5, 1.6), RAD_LENK, .035, 12)
    # Überrollkäfig, Dach, Lichtleiste
    V = Vector; r = .042
    for s in (-1, 1):
        A, D, H, F = V((s * .84, 1.66, 1.62)), V((s * .86, 2.82, 1.2)), V((s * .92, 2.86, .0)), V((s * 1.0, 1.42, -.2)); [b.stab(OK, p, q, r, 12) for p, q in ((A, D), (D, H), (H, F))]; [b.kugel(OK, r * 1.05, tuple(p), seg=12) for p in (A, D, H)]
        b.stab(DU, H.lerp(F, .45), D.lerp(H, .4), .028, 10); b.kasten(DU, (.13, .05, .16), (s * .84, 1.67, 1.62), fase=.015); b.stab(MB, A.lerp(D, .25) + V((-s * .06, 0, -.02)), A.lerp(D, .62) + V((-s * .06, 0, -.02)), .016, 8)
    for p, q in (((.86, 2.82, 1.2), (-.86, 2.82, 1.2)), ((.92, 2.86, 0), (-.92, 2.86, 0)), ((.96, 2.14, -.1), (-.96, 2.14, -.1))): b.stab(OK, p, q, r * .9, 12)
    felder(b, [(-.84, 2.87, 1.14), (.84, 2.87, 1.14), (.88, 2.91, .06), (-.88, 2.91, .06)], (0, 1, 0), 2, 1, (ST, ST), .035)
    b.kasten(DU, (1.5, .08, .1), (0, 2.93, 1.2), fase=.02); [strahler(b, (-.54 + i * .36, 3.02, 1.27), (0, -.1, 1), .24, .13) for i in range(4)]; strahler(b, (0, 2.8, -.06), (0, -.6, -1), .3, .1)
    b.kasten('glas_kanzel', (1.5, .3, .012), (0, 1.9, 1.56), (-.35, 0, 0), fase=0); b.stab(DU, (-.76, 2.04, 1.51), (.76, 2.04, 1.51), .014, 8)
    b.antenne((-.78, 2.92, .1), 1.3); b.zylinder(ST, .09, .11, .12, (.6, 2.97, .3), LIEGE, 18, fase=.015); b.kugel(KA, .12, (.6, 3.02, .3), True, 18)
    # Rückwand: Sauerstoff, Strom, Werkzeugkasten
    b.kasten(DU, (1.9, .5, .08), (0, 1.62, -.16), fase=.02)
    for s in (-1, 1): b.zylinder(MB if s > 0 else OK, .12, .12, .62, (s * .78, 1.74, .06), LIEGE, 18, fase=.04); b.zylinder(DU, .127, .127, .05, (s * .78, 1.86, .06), LIEGE, 18); b.zylinder(DU, .127, .127, .05, (s * .78, 1.6, .06), LIEGE, 18); b.stab(MB, (s * .78, 2.04, .06), (s * .78, 2.12, .06), .025, 8)

def pritsche(b):
    z0, z1, y = PRITSCHE; w = 1.3; b.kasten(DU, (2 * w, .08, z1 - z0), (0, y - .05, (z0 + z1) / 2), fase=.02); b.kasten('eisen_boden', (2 * w - .1, .02, z1 - z0 - .08), (0, y, (z0 + z1) / 2), fase=0)
    for i in range(5): b.kasten(ST, (2 * w, .1, .1), (0, y - .13, z0 + .15 + i * (z1 - z0 - .3) / 4), fase=.02)
    for s in (-1, 1):
        for i in range(5): z = z0 + .06 + i * (z1 - z0 - .12) / 4; b.kasten(OK, (.08, .62, .1), (s * w, y + .26, z), fase=.02)
        for h, r in ((.2, .024), (.4, .024), (.58, .034)): b.stab(OK if r > .03 else DU, (s * w, y + h, z0 + .05), (s * w, y + h, z1 - .05), r, 10)
        b.kasten(ST, (.05, .2, z1 - z0 - .1), (s * (w + .03), y - .06, (z0 + z1) / 2), fase=.015); [b.ring(MB, .035, .01, (s * (w + .06), y - .06, z0 + .4 + i * .7), QUER, 12, 5) for i in range(4)]
        b.kasten(DU, (.3, .18, .08), (s * .95, 1.1, z0 - .03), fase=.02); b.kasten('leucht_rot', (.2, .09, .03), (s * .95, 1.1, z0 - .08), fase=0)
    # Heckklappe
    platte(b, ST, [(-w, y - .02, z0), (w, y - .02, z0), (w, y + .52, z0), (-w, y + .52, z0)], (0, 0, -1), .05); warnleiste(b, (-w + .06, y + .12, z0 - .05), (w - .06, y + .12, z0 - .05), .18, (0, 0, -1), .02, .24); b.schrift(DU, 'EISENHART', .22, (0, y + .37, z0 - .055), (0, 0, -1), (-1, 0, 0), fett=True)
    for s in (-1, 1): b.stab(MB, (s * .9, y + .6, z0 - .03), (s * .6, y + .6, z0 - .03), .018, 8)
    b.kasten(DU, (.3, .16, .3), (0, .92, z0 - .02), fase=.03); b.ring(MB, .06, .02, (0, .9, z0 - .22), (PI / 2, 0, 0), 16, 6)

def bauen(b): fahrgestell(b); nase(b); kotfluegel(b); kabine(b); pritsche(b)

def rad(b):                                                       # Ballonreifen mit Stollen, Stahlfelge; Achse x
    R = RADIUS; p = [(R - .2, -.24), (R - .06, -.255), (R - .02, -.19), (R - .01, 0), (R - .02, .19), (R - .06, .255), (R - .2, .24)]; b.drehkoerper('gummi', p, (0, 0, 0), QUER, 44)
    n = 26 if not b.stufe else 13
    for i in range(n):
        a = i / n * 2 * PI
        for s in (-1, 1): aa = a + (s * .06); b.kasten('gummi', (.24, .05, .075), (s * .115, math.cos(aa) * (R - .008), math.sin(aa) * (R - .008)), (aa, 0, 0), fase=.012); (b.kasten('gummi', (.05, .13, .06), (s * .245, math.cos(aa) * (R - .085), math.sin(aa) * (R - .085)), (aa, 0, 0), fase=.012) if not b.stufe else None)
    for s in (-1, 1): b.drehkoerper(ST, [(R - .19, .235), (R - .215, .25), (R - .25, .235), (R - .27, .1), (.12, .1)], (0, 0, 0), (0, s * PI / 2, 0), 36); b.ring(KA, R - .2, .014, (s * .243, 0, 0), QUER, 40, 6)
    b.zylinder(DU, .15, .13, .12, (.16, 0, 0), QUER, 24, fase=.02); b.zylinder(OK, .1, .1, .06, (.235, 0, 0), QUER, 20, fase=.015); b.zylinder(DU, .16, .16, .2, (-.18, 0, 0), QUER, 20, fase=.02)
    for i in range(6): a = i / 6 * 2 * PI; b.kasten(OK if i % 2 else ST, (.05, .24, .09), (.12, math.cos(a) * .245, math.sin(a) * .245), (a, 0, 0), fase=.015); b.zylinder(MB, .018, .018, .03, (.235, math.cos(a + .5) * .125, math.sin(a + .5) * .125), QUER, 8)
def arm(b):                                                       # vom Lager (0, 0) zur Nabe (.46, −.28)
    e = (SPUR - .24 - ANLENKUNG[0], RADIUS - ANLENKUNG[1], 0); [S.traeger(b, OK, (0, 0, z), (e[0], e[1], z * .5), (.1, .09), (.08, .08), fase=.018) for z in (-.17, .17)]; b.zylinder(DU, .085, .085, .46, (0, 0, 0), seg=16, fase=.012); b.zylinder(ST, .1, .1, .3, e, seg=18, fase=.02)
def lenkrad(b):
    b.ring('stoff_leder', .185, .018, (0, 0, 0), (0, 0, 0), 36, 10); b.zylinder(DU, .06, .05, .04, (0, 0, 0), seg=20, fase=.01); b.zylinder(OK, .035, .035, .046, (0, 0, -.004), seg=16, fase=.006)
    for a in (0, 2.2, -2.2): b.kasten(MB, (.03, .16, .014), (math.sin(a) * .1, -math.cos(a) * .1, 0), (0, 0, a), fase=.004)
# Astro am Steuer: Anzug, Helm, Rucksack, Hände am Lenkrad
def fahrer(b):
    H, G_, O_, X = 'haut_hell', 'haut_mittel', 'haut_signal', SITZ[0]; V = lambda x, y, z: Vector((X + x, y, z)); rund = lambda m, p, q, r, k=16: (b.stab(m, p, q, r, k), b.kugel(m, r, tuple(p), seg=k), b.kugel(m, r, tuple(q), seg=k))
    b.kugel(H, .23, tuple(V(0, 1.72, .72)), seg=22, scale=(1.02, 1.35, .78)); b.kugel(H, .2, tuple(V(0, 1.5, .74)), seg=20, scale=(1.08, .8, .95)); b.kasten(G_, (.26, .2, .07), V(0, 1.78, .885), (.1, 0, 0), fase=.025); b.kasten('leucht_tuerkis', (.1, .025, .012), V(.05, 1.82, .925), (.1, 0, 0), fase=0); b.kasten(O_, (.09, .05, .012), V(-.07, 1.76, .927), (.1, 0, 0), fase=.004)
    b.ring(G_, .135, .03, tuple(V(0, 1.99, .74)), LIEGE, 26, 8); b.kugel(H, .185, tuple(V(0, 2.16, .75)), seg=28, scale=(1, 1.06, 1.08)); b.kugel('glas_visier', .165, tuple(V(0, 2.16, .8)), seg=26, scale=(1.0, .86, 1.08)); b.ring(O_, .15, .016, tuple(V(0, 2.16, .83)), (0, 0, 0), 28, 7)
    [b.zylinder(G_, .055, .055, .04, V(s * .185, 2.16, .74), QUER, 16, fase=.01) for s in (-1, 1)]; b.kasten(H, (.36, .46, .12), V(0, 1.78, .54), (-.16, 0, 0), fase=.04)
    for s in (-1, 1):
        rund(H, V(s * .12, 1.47, .82), V(s * .15, 1.5, 1.2), .095); rund(H, V(s * .15, 1.5, 1.2), V(s * .13, 1.2, 1.38), .075); b.ring(O_, .082, .016, tuple(V(s * .14, 1.36, 1.285)), (1.05, 0, 0), 18, 6); b.kasten(G_, (.13, .11, .28), V(s * .13, 1.14, 1.42), fase=.035); b.kugel(G_, .085, tuple(V(s * .15, 1.52, 1.21)), seg=14)
        E_ = V(s * .3, 1.62, .98); hand = V(s * .17, 1.76, 1.29); rund(H, V(s * .235, 1.88, .74), E_, .072); rund(H, E_, hand, .058); b.kugel(H, .095, tuple(V(s * .23, 1.88, .74)), seg=16); b.ring(O_, .064, .015, tuple(E_.lerp(hand, .62)), tuple(Vector((0, 0, 1)).rotation_difference(hand - E_).to_euler()), 18, 6); b.kugel(G_, .062, tuple(hand + Vector((0, .01, .03))), seg=16, scale=(.95, 1.1, 1.1))
B.MATERIALIEN['glas_visier'] = ((.02, .05, .08), .05, .9, None, 0)

if __name__ == '__main__':
    import bpy
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '40')); B.leeren(); obs = []
    def ab(name, f, pos, abstand, stufe=0): b = B.Bau(name, stufe); f(b); o = b.fertig(); B.uv_wie_spiel(o); B.ao_backen(o, proben=proben if not stufe else 20, abstand=abstand); o.location = B.SPIEL_ZU_BLENDER @ Vector(pos); obs.append(o); print(name, 'DREIECKE', B.dreiecke(o))
    ab('ROVER_LOD0', bauen, (0, 0, 0), .9); ab('ROVER_LOD1', bauen, (0, 0, 0), .9, 1); ab('RAD_LOD0', rad, (0, 0, 0), .3); ab('RAD_LOD1', rad, (0, 0, 0), .3, 1); ab('ARM', arm, (0, 0, 0), .3); ab('LENKRAD', lenkrad, (0, 0, 0), .2); ab('FAHRER', fahrer, (0, 0, 0), .4)
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
