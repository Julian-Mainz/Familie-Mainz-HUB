# Astro räumt auf – Bauteile der Werkstatt für eigene Schiffe (Teil 6, Schritt T6-4)
# Aufruf: blender -b -P Astro/werkstatt/bauteile.py -- Astro/modelle/bauteile.glb
# Eine Zelle = 2 × 2 × 2 m, Mitte im Ursprung, Bug nach +z (Spiel-Achsen). Alle Teile teilen sich eine Linie: der dunkle Gürtel
# mit Lichtband liegt auf y = 0, die hellen Platten enden bündig an der Zelle. So wächst aus einzelnen Blöcken ein Rumpf.
# Je Teil drei Detailstufen (<name>_LOD0…2). js/ships.js fasst sie zum ganzen Schiff zusammen.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'
PI = math.pi
R = .985                                                        # halbe Zelle mit etwas Luft
K = .93                                                         # halber Kern unter den Platten

# Platte auf einer Kernseite. seite = 'l','r','v','h','o','u'; a = quer (bei l/r und o/u: z bzw. x), c = zweite Richtung; von/bis in Metern
def seite(b, mat, s, a0, a1, c0, c1, dick=.055, basis=K, fase=.02):
    l, h, g = a1 - a0, c1 - c0, (a0 + a1) / 2; m = (c0 + c1) / 2; p = basis + dick / 2; f = -1 if s in 'rhu' else 1
    gr, pos = {'l': ((dick, h, l), (f * p, m, g)), 'r': ((dick, h, l), (f * p, m, g)), 'v': ((l, h, dick), (g, m, f * p)), 'h': ((l, h, dick), (g, m, f * p)), 'o': ((l, dick, h), (g, f * p, m)), 'u': ((l, dick, h), (g, f * p, m))}[s]
    b.kasten(mat, gr, pos, fase=fase)
def guertel(b, seiten='lrvh', a0=-R, a1=R, innen=True):         # Graben auf y = 0 mit Lichtband
    for s in seiten:
        seite(b, T, s, a0, a1, -.025, .025, dick=.02, fase=0)
        if innen and not b.stufe: seite(b, M, s, -.14, .14, -.085, .085, dick=.045, fase=.012)
def nieten(b, s, punkte, basis=R, mat=D):
    if b.stufe: return
    for a, c in punkte: seite(b, mat, s, a - .018, a + .018, c - .018, c + .018, dick=.006, basis=basis, fase=0)
ECK = [(x * .86, z * .86) for x in (-1, 1) for z in (-1, 1)]

def rumpf(b):
    b.kasten(D, (2 * K, 2 * K, 2 * K), fase=.05)
    for s in 'lrvh':
        seite(b, H, s, -R, .28, .13, R); seite(b, H, s, .32, R, .13, R); seite(b, M, s, -R, -.32, -R, -.13); seite(b, H, s, -.28, R, -R, -.13)
        nieten(b, s, [(-.9, .22), (-.9, .9), (.2, .9), (.9, .9), (.9, .22), (.9, -.9), (-.2, -.9)])
        if not b.stufe:
            seite(b, D, s, .46, .82, .36, .72, dick=.012, basis=R, fase=0)
            for i in range(4): seite(b, M, s, .49, .79, .4 + i * .08, .44 + i * .08, dick=.02, basis=R, fase=0)
            seite(b, D, s, -.75, -.45, -.62, -.42, dick=.01, basis=R, fase=0)
    guertel(b)
    seite(b, H, 'o', -R, -.36, -R, R); seite(b, H, 'o', .36, R, -R, R); seite(b, M, 'o', -.32, .32, -R, R, dick=.035); nieten(b, 'o', ECK)
    if not b.stufe: [seite(b, D, 'o', -.2, .2, z - .1, z + .1, dick=.03, basis=.965, fase=.008) for z in (-.55, 0, .55)]
    seite(b, M, 'u', -R, -.02, -R, R); seite(b, M, 'u', .02, R, -R, R)

def keil(b):
    Y = lambda z, r=R: r - (z + r) / (2 * r) * 1.6 * r          # Oberkante der Schräge
    def prisma(mat, x0, x1, pts, fase=.02):                     # Umriss in (z, y), Dicke entlang x
        b.platte(mat, [(-z, y) for z, y in pts], x1 - x0, ((x0 + x1) / 2, 0, 0), (0, PI / 2, 0), fase=fase)
    prisma(D, -K, K, [(-K, -K), (K, -K), (K, Y(K) - .06), (-K, Y(-K) - .06)], .03)
    z0 = -R + 2 * R / 1.6                                       # hier trifft die Schräge auf y = 0
    ob = [(-R, .13), (z0 - .22, .13), (-R, Y(-R) - .08)]; un = [(-R, -R), (R, -R), (R, Y(R) - .07), (z0 + .12, -.13), (-R, -.13)]
    for s in (-1, 1):
        x0, x1 = sorted((s * K, s * R)); prisma(H, x0, x1, ob); prisma(M, x0, x1, un)
        b.kasten(T, (.02, .05, z0 - .08 + R), (s * (K + .015), 0, (z0 - .08 - R) / 2), fase=0)
        if not b.stufe: b.kasten(M, (.05, .17, .28), (s * (K + .03), 0, -.5), fase=.012)
    w = math.atan2(1.6 * R, 2 * R); L = math.hypot(2 * R, 1.6 * R)
    def dach(mat, x0, x1, a0, a1, dick=.055, hoch=0.0, fase=.02):   # auf der Schräge: a = Weg von oben hinten nach vorn unten
        a = (a0 + a1) / 2; z = -R + a * math.cos(w); y = R - a * math.sin(w); n = dick / 2 + hoch - .06
        b.kasten(mat, (x1 - x0, dick, a1 - a0), ((x0 + x1) / 2, y + n * math.cos(w), z + n * math.sin(w)), (w, 0, 0), fase=fase)
    for s in (-1, 1):
        x = sorted((s * .36, s * R)); dach(H, *x, .03, 1.12); dach(O, *x, 1.15, 1.32); dach(H, *x, 1.35, L - .05)
        if not b.stufe: dach(D, s * .62 - .16, s * .62 + .16, .5, .8, dick=.012, hoch=.055, fase=0)
    dach(M, -.32, .32, .03, L - .05, dick=.035)
    if not b.stufe: [dach(D, -.22, .22, .3 + i * .14, .39 + i * .14, dick=.05, hoch=.01, fase=.01) for i in range(5)]
    seite(b, M, 'v', -R, R, -R, Y(R) - .07); b.kasten('leucht_kern', (1.5, .035, .02), (0, -.76, R), fase=0)
    seite(b, M, 'h', -R, R, -R, R, dick=.03); seite(b, M, 'u', -R, R, -R, R)

def cockpit(b):
    b.kasten(D, (2 * K, .98, 2 * K), (0, -.44, 0), fase=.05)
    for s in 'lr':
        seite(b, H, s, -R, -.02, -R, -.13); seite(b, H, s, .02, R, -R, -.13); nieten(b, s, [(-.9, -.9), (-.12, -.9), (.12, -.9), (.9, -.9)])
        f = 1 if s == 'l' else -1; b.kasten('leucht_rot' if f > 0 else 'leucht_gruen', (.03, .07, .26), (f * (R + .005), -.5, .5), fase=0); b.kasten(D, (.04, .15, .36), (f * (R - .012), -.5, .5), fase=.01)
    seite(b, H, 'v', -R, R, -.52, -.13); seite(b, O, 'v', -R, R, -.66, -.55); seite(b, M, 'v', -R, R, -R, -.69); seite(b, M, 'h', -R, R, -R, -.13); seite(b, M, 'u', -R, R, -R, R)
    guertel(b, innen=False)
    for x in (-.62, .62): b.kasten('leucht_licht', (.34, .09, .02), (x, -.33, R + .01), fase=0)
    # Süll und flache Kanzel mit Rahmen: Punkte rechts, dann gespiegelt
    for s in (-1, 1): b.kasten(H, (.17, .1, 2 * R), (s * .9, .1, 0), fase=.03)
    b.kasten(H, (1.64, .1, .16), (0, .1, R - .08), fase=.03)
    P = {'vu': (.76, .14, .9), 'vo': (.5, .82, .12), 'ho': (.5, .9, -.45), 'hu': (.78, .14, -.62)}
    q = lambda n, s: (s * P[n][0], P[n][1], P[n][2])
    S.tafel(b, 'glas_kanzel', [q('vu', 1), q('vo', 1), q('vo', -1), q('vu', -1)], (0, .5, 1), .02, .02); S.tafel(b, 'glas_kanzel', [q('vo', 1), q('ho', 1), q('ho', -1), q('vo', -1)], (0, 1, 0), .02, .02)
    for s in (-1, 1): S.tafel(b, 'glas_kanzel', [q('vu', s), q('vo', s), q('ho', s), q('hu', s)], (s, .3, 0), .02, .02)
    for a, c in (('vu', 'vo'), ('vo', 'ho'), ('hu', 'ho')):
        for s in (-1, 1): S.traeger(b, D, q(a, s), q(c, s), (.075, .075), fase=.015)
    S.traeger(b, D, q('vo', 1), q('vo', -1), (.08, .08), quer=(0, 0, 1), fase=.015)
    # Rücken hinter der Kanzel
    S.tafel(b, D, [q('ho', 1), q('hu', 1), q('hu', -1), q('ho', -1)], (0, 0, 1), .03, 0)
    F = S.Form([(-R, [(.74, .1), (.62, .62), (.4, .74), (-.4, .74), (-.62, .62), (-.74, .1)]), (-.46, [(.8, .1), (.62, .8), (.44, .93), (-.44, .93), (-.62, .8), (-.8, .1)])]); S.kern(b, D, F, 2)
    for k, mat in ((0, H), (1, H), (2, O), (3, H), (4, H)): S.platte(b, mat, F, float(k), k + 1.0, -R, -.46, dick=.045, luft=.02, muster=False)
    # Sitz und Pult
    b.kasten('innen', (1.4, .04, 1.4), (0, .08, .15), fase=0); b.kasten(D, (.5, .62, .13), (0, .42, -.36), (-.15, 0, 0), fase=.04); b.kasten(O, (.3, .14, .1), (0, .72, -.38), (-.15, 0, 0), fase=.03); b.kasten(D, (.5, .13, .46), (0, .17, -.08), fase=.04)
    b.kasten(M, (1.15, .16, .24), (0, .2, .55), (.4, 0, 0), fase=.03); [b.kasten('leucht_anzeige', (.3, .13, .01), (x, .33, .5), (-.6, 0, 0), fase=0) for x in (-.36, 0, .36)]

def achteck(a, h, c): return [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
def ringe(F, z, zz, e): return [(F.punkt(k, z).x * e, F.punkt(k, z).y * e, zz) for k in range(8)]

def triebwerk(b):
    b.kasten(D, (2 * K, 2 * K, .5), (0, 0, .7), fase=.05)
    for s in 'lr': seite(b, H, s, .46, R, .13, R); seite(b, M, s, .46, R, -R, -.13); f = 1 if s == 'l' else -1; b.kasten(T, (.02, .05, .5), (f * (K + .015), 0, .72), fase=0)
    seite(b, H, 'o', -R, R, .46, R); seite(b, M, 'u', -R, R, .46, R); seite(b, M, 'v', -R, R, -R, R, dick=.03)
    G = S.Form([(-.55, achteck(.74, .74, .3)), (-.1, achteck(.9, .9, .38)), (.5, achteck(.92, .92, .32))]); S.kern(b, D, G, 5, deckel=(False, True))
    for k in range(8):
        hell = k in (0, 1, 2, 3, 4)
        S.platte(b, H if hell else M, G, float(k), k + 1.0, -.06, .42, dick=.05, luft=.018, fase=.016, muster=False); S.platte(b, O if k in (1, 2, 3) else M, G, float(k), k + 1.0, -.24, -.08, dick=.045, luft=.016, fase=.014, muster=False); S.platte(b, M, G, float(k), k + 1.0, -.5, -.26, dick=.04, luft=.016, fase=.014, muster=False)
    b.drehkoerper('metall_dunkel', [(.7, -.5), (.68, -.72), (.58, -.96), (.52, -.96), (.55, -.6)], seg=28); b.ring('metall_blank', .69, .03, (0, 0, -.66), seg=28, segr=6)
    b.zylinder('leucht_duese', .55, .55, .02, (0, 0, -.7), seg=24); b.zylinder(D, .06, .2, .24, (0, 0, -.8), seg=14)
    for i in range(8): a = (i + .5) / 8 * 2 * PI; b.kasten(M, (.22, .05, .34), (math.cos(a) * .66, math.sin(a) * .66, -.8), (0, 0, a + PI / 2), fase=.012)

def tank(b):
    # Käfig aus vier Kantenträgern, darin der orange Druckkörper
    for x in (-1, 1):
        for y in (-1, 1): b.kasten(D, (.2, .2, 2 * R), (x * .87, y * .87, 0), fase=.04); b.kasten(H if y > 0 else M, (.05, .15, 1.2), (x * (R - .01), y * .87, 0), fase=.015)
    for z in (-R + .09, R - .09):
        for x in (-1, 1): b.kasten(D, (.16, 1.6, .18), (x * .88, 0, z), fase=.03); b.kasten(D, (1.6, .16, .18), (0, x * .88, z), fase=.03); b.kasten('leucht_bernstein', (.02, .22, .06), (x * (R - .015), 0, z), fase=0)
    b.drehkoerper(D, [(.3, -R + .02), (.56, -.9), (.8, -.68), (.8, .68), (.56, .9), (.3, R - .02)], seg=32, zu_vorne=True, zu_hinten=True)
    for z0, z1 in ((-.66, -.26), (-.2, .2), (.26, .66)): b.drehkoerper(O, [(.8, z0), (.855, z0 + .03), (.855, z1 - .03), (.8, z1)], seg=32)
    for z in (-1, 1): b.zylinder(M, .5, .5, .1, (0, 0, z * .9), seg=28, fase=.025); b.zylinder(O, .3, .3, .1, (0, 0, z * .925), seg=24, fase=.02); b.zylinder('metall_blank', .12, .12, .1, (0, 0, z * .935), seg=16, fase=.015)
    for z in (-.23, .23): b.ring('metall_blank', .82, .025, (0, 0, z), seg=32, segr=6)
    for s in (-1, 1): b.kasten(T, (.02, .04, 1.2), (s * .865, 0, 0), fase=0)
    if not b.stufe:
        b.schrift(H, 'H2', .3, (.86, .24, 0), (1, 0, 0), (0, 0, -1), fett=True); b.schrift(H, 'H2', .3, (-.86, .24, 0), (-1, 0, 0), (0, 0, 1), fett=True)
        for x in (-.4, .4): b.stab('metall_blank', (x, .9, -.8), (x, .9, .8), .035, 8)

def container(b, mat):
    b.kasten(mat, (1.84, 1.84, 1.9), fase=.04)
    for x in (-1, 1):
        for y in (-1, 1): b.kasten(D, (.2, .2, 2 * R), (x * .885, y * .885, 0), fase=.03)
        for z in (-1, 1): b.kasten(D, (.16, 1.7, .16), (x * .905, 0, z * .905), fase=.02); b.kasten(D, (1.7, .16, .16), (0, x * .905, z * .905), fase=.02)
        for i in range(5):
            z = -.62 + i * .31; b.kasten(mat, (.07, 1.5, .15), (x * .935, 0, z), fase=.02); b.kasten(mat, (1.5, .07, .15), (0, x * .935, z), fase=.02)
            if i < 4: b.kasten(mat, (.15, 1.5, .07), (z + .155, 0, x * .935), fase=.02)
        b.kasten(D, (.035, .42, 1.1), (x * .965, .3, 0), fase=.01); b.kasten(T, (.012, .04, .9), (x * R, .16, 0), fase=0)
        if not b.stufe: b.schrift(H, 'LUXX', .24, (x * .984, .33, 0), (x, 0, 0), (0, 0, -x), fett=True)

def duese(b):
    b.kasten(D, (2 * K, 2 * K, .5), (0, 0, -.72), fase=.05)
    for s in 'lr': seite(b, H, s, -R, -.46, .13, R); seite(b, M, s, -R, -.46, -R, -.13); f = 1 if s == 'l' else -1; b.kasten(T, (.02, .05, .5), (f * (K + .015), 0, -.72), fase=0)
    seite(b, H, 'o', -R, R, -R, -.46); seite(b, M, 'u', -R, R, -R, -.46); seite(b, M, 'h', -R, R, -R, R, dick=.03)
    F = S.Form([(-.52, achteck(.62, .6, .24)), (.1, achteck(.72, .68, .28)), (.94, achteck(.93, .88, .36))])
    S.maul(b, D, [[F.punkt(k, z) for k in range(8)] for z in (-.52, .1, .94)], [ringe(F, .94, -.35, .5), ringe(F, .94, .45, .74), ringe(F, .94, .97, .9)]); S.band(b, D, ringe(F, .94, -.34, .52))
    for k in range(8): S.platte(b, H if k in (0, 1, 2, 3, 4) else M, F, float(k), k + 1.0, -.44, .56, dick=.05, luft=.018, fase=.016, muster=False); S.platte(b, O if k in (1, 2, 3, 6) else M, F, float(k), k + 1.0, .6, .9, dick=.05, luft=.018, fase=.016, muster=False)
    S.band(b, 'leucht_kern', ringe(F, .94, .8, .8), ringe(F, .94, .86, .85)); S.band(b, 'leucht_kern', ringe(F, .94, .05, .56), ringe(F, .94, .1, .6))
    b.zylinder('metall_blank', .2, .05, .4, (0, 0, .0), seg=16)
    for i in range(9): a = i / 9 * 2 * PI; b.kasten('metall_blank', (.42, .15, .025), (math.cos(a) * .33, math.sin(a) * .33, -.1), (.5 * math.cos(a), .5 * math.sin(a), a), fase=0)

def sockel(b, w=.82, h=.2, mat=M):                              # Fuß für Aufbauten: sitzt auf dem Teil darunter
    b.kasten(D, (2 * w, h, 2 * w), (0, -1 + h / 2, 0), fase=.05); b.kasten(mat, (2 * w - .3, .08, 2 * w - .3), (0, -1 + h + .03, 0), fase=.025)
    if not b.stufe: [b.zylinder('metall_blank', .045, .045, .04, (x * (w - .09), -1 + h + .01, z * (w - .09)), (PI / 2, 0, 0), seg=8) for x in (-1, 1) for z in (-1, 1)]

def laser(b):
    sockel(b); b.zylinder(M, .56, .5, .24, (0, -.62, 0), (-PI / 2, 0, 0), seg=28, fase=.03); b.ring('leucht_bernstein', .53, .02, (0, -.56, 0), (PI / 2, 0, 0), seg=28, segr=4)
    for s in (-1, 1): S.traeger(b, H, (s * .5, -.52, -.12), (s * .5, .2, -.05), (.62, .15), (.46, .15), quer=(0, 0, 1), fase=.04); b.zylinder(O, .17, .17, .1, (s * .6, .08, -.05), (0, PI / 2, 0), seg=20, fase=.02)
    F = S.Form([(-.72, achteck(.26, .2, .1)), (-.45, achteck(.38, .32, .13)), (.15, achteck(.38, .32, .13)), (.5, achteck(.24, .2, .09))]); F.r = [[p + S.Vector((0, .1, 0)) for p in r] for r in F.r]
    S.kern(b, D, F, 6)
    for k in range(8): S.platte(b, H if k in (1, 2, 3) else M, F, float(k), k + 1.0, -.44, .12, dick=.045, luft=.016, fase=.014, muster=False)
    S.platte(b, O, F, 2.0, 3.0, .15, .46, dick=.045, luft=.016, fase=.014, muster=False)
    b.zylinder(D, .14, .12, .5, (0, .1, .66), seg=18, fase=.015); b.zylinder('metall_blank', .085, .07, .2, (0, .1, .88), seg=16)
    for z in (.5, .62, .74): b.ring('metall_blank', .145, .02, (0, .1, z), seg=20, segr=5)
    b.zylinder('leucht_bernstein', .055, .055, .02, (0, .1, .985), seg=14); b.ring('leucht_bernstein', .14, .018, (0, .1, .9), seg=20, segr=5)

def greifer(b):
    sockel(b, .62); b.zylinder(M, .42, .36, .3, (0, -.6, -.3), (-PI / 2, 0, 0), seg=26, fase=.03)
    for s in (-1, 1): b.kasten(H, (.1, .5, .42), (s * .26, -.28, -.35), fase=.04)
    b.zylinder(O, .2, .2, .64, (0, -.15, -.35), (0, PI / 2, 0), seg=22, fase=.02)
    S.traeger(b, D, (0, -.15, -.35), (0, .55, .12), (.28, .26), (.22, .2), fase=.03); S.traeger(b, H, (0, -.0, -.31), (0, .42, -.02), (.34, .3), (.3, .26), fase=.035)
    b.zylinder(O, .16, .16, .42, (0, .55, .12), (0, PI / 2, 0), seg=20, fase=.02); b.zylinder('metall_blank', .08, .08, .48, (0, .55, .12), (0, PI / 2, 0), seg=14)
    S.traeger(b, D, (0, .55, .12), (0, .2, .62), (.2, .19), (.17, .16), fase=.02); S.traeger(b, H, (0, .48, .22), (0, .29, .49), (.26, .24), (.22, .2), fase=.03)
    b.stab('metall_blank', (0, -.42, -.05), (0, .3, .1), .04, 10); b.stab(D, (0, -.42, -.05), (0, -.05, .025), .07, 10)
    b.kugel(D, .14, (0, .2, .64), seg=14); b.zylinder('leucht_kern', .1, .1, .03, (0, .15, .74), (.5, 0, 0), seg=16)
    for s in (-1, 1): S.traeger(b, O, (s * .1, .18, .66), (s * .27, .1, .8), (.09, .16), (.09, .16), quer=(1, 0, 0), fase=.02); S.traeger(b, D, (s * .27, .1, .8), (s * .1, .0, .98), (.08, .16), (.04, .08), quer=(1, 0, 0), fase=.015)

def solar(b):
    b.kasten(D, (2 * R, .2, .34), fase=.05); b.kasten(M, (.5, .26, .44), fase=.05)
    for s in (-1, 1): b.kasten(T, (.5, .03, .02), (s * .65, 0, .172), fase=0); b.kasten(T, (.5, .03, .02), (s * .65, 0, -.172), fase=0)
    for s in (-1, 1):
        b.kasten('haut_solar', (2 * R - .08, .03, .7), (0, .03, s * .56), fase=0); b.kasten(M, (2 * R - .04, .03, .74), (0, 0, s * .56), fase=0)
        b.kasten(H, (2 * R, .09, .06), (0, .02, s * .945), fase=.02); [b.kasten(H, (.05, .09, .74), (x * (R - .025), .02, s * .56), fase=.015) for x in (-1, 1)]
        if not b.stufe: [b.kasten('metall_blank', (.012, .006, .7), (x, .048, s * .56), fase=0) for x in (-.6, -.3, 0, .3, .6)]; [b.kasten('metall_blank', (1.86, .006, .012), (0, .048, s * z), fase=0) for z in (.4, .56, .73)]

def schild(b):
    sockel(b); b.drehkoerper(M, [(.62, -.76), (.62, -.6), (.46, -.42), (.46, -.1), (.56, .02), (.56, .12)], (0, 0, 0), (-PI / 2, 0, 0), seg=30)
    for r, y in ((.52, -.32), (.52, -.2)): b.ring('metall_blank', r - .02, .035, (0, y, 0), (PI / 2, 0, 0), seg=28, segr=6)
    b.ring('leucht_violett', .6, .045, (0, .12, 0), (PI / 2, 0, 0), seg=36, segr=8); b.kugel(D, .53, (0, .12, 0), halb=True, seg=24)
    for i in range(6): a = i / 6 * 2 * PI; S.traeger(b, H, (math.cos(a) * .53, .16, math.sin(a) * .53), (math.cos(a) * .3, .56, math.sin(a) * .3), (.3, .05), (.16, .05), quer=(-math.sin(a), 0, math.cos(a)), fase=.015)
    b.zylinder('leucht_violett', .16, .12, .08, (0, .68, 0), (-PI / 2, 0, 0), seg=20); b.zylinder(D, .24, .2, .1, (0, .63, 0), (-PI / 2, 0, 0), seg=20, fase=.02)
    for x in (-1, 1):
        for z in (-1, 1): S.traeger(b, O, (x * .66, -.8, z * .66), (x * .6, -.12, z * .6), (.17, .17), (.11, .11), fase=.03); b.kasten('leucht_violett', (.09, .03, .09), (x * .6, -.1, z * .6), fase=0)

def licht(b):
    b.kasten(D, (.5, .14, .5), (0, -.93, .3), fase=.03); S.traeger(b, M, (0, -.88, .3), (0, -.45, .42), (.3, .24), (.24, .2), fase=.03)
    b.kasten(H, (1.24, .36, .5), (0, -.3, .46), fase=.07); b.kasten(O, (.24, .38, .52), (0, -.3, .46), fase=.06); b.kasten(D, (1.12, .26, .06), (0, -.3, .71), fase=.02)
    for x in (-.33, .33): b.kasten('leucht_licht', (.38, .16, .02), (x, -.3, .745), fase=0)
    if not b.stufe: [b.kasten(D, (.4, .02, .3), (s * .36, -.11 + .02, .42), fase=0) for s in (-1, 1)]

TEILE = {'cockpit': cockpit, 'rumpf': rumpf, 'keil': keil, 'triebwerk': triebwerk, 'tank': tank, 'container': lambda b: container(b, 'container_signal'), 'container2': lambda b: container(b, 'container_petrol'),
         'duese': duese, 'laser': laser, 'greifer': greifer, 'solar': solar, 'schild': schild, 'licht': licht}

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'bauteile.glb'
    B.leeren(); alle = []
    for name, f in TEILE.items():
        lods = B.stufen_bauen(name, f, abstand=.6, proben=int(os.environ.get('AO_PROBEN', '48'))); alle += lods
        bb = lods[0].bound_box; m = [max(abs(c[i]) for c in bb) for i in range(3)]
        print('TEIL %-10s' % name, [B.dreiecke(o) for o in lods], 'halb x=%.3f y=%.3f z=%.3f' % (m[0], m[2], m[1]))
    B.exportieren(os.path.abspath(ziel), alle)
    print('FERTIG', ziel)
