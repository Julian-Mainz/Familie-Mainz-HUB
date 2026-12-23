# Astro räumt auf – Versorgungsfrachter VF-2 „Pelikan“ (Teil 6, Schritt T6-4)
# Aufruf: blender -b -P Astro/werkstatt/pelikan.py -- Astro/modelle/vf2.glb
# Maße: 25 m lang, 9 m breit, 7 m hoch. Bug nach +z, Unterkante y = 0 (Spiel-Achsen).
# Eigener Entwurf nach dem Vogel: langer flacher Schnabel mit Kanzel, darunter der dicke Kehlsack als Frachtraum mit Bugtor,
# sechs Wechselcontainer in den Flanken, vier Schwebetriebwerke an kurzen Knickflügeln, V-Leitwerk.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S
from mathutils import Vector

H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'
PI = math.pi
GONDELN = [(3.5, 4.55, 4.0), (3.5, 5.0, -6.4)]                    # Mitte der Schwebetriebwerke (rechts/links gespiegelt)
BUCHTEN = [(3.3, 'container_signal'), (0.0, 'container_petrol'), (-3.3, 'container_hell')]

def ring10(w, yb, yk, ys, yt, h=.28):                           # rechts von unten nach oben, dann gespiegelt
    r = [(.6 * w, yb), (w, yk - h), (w, yk + h), (.72 * w, ys), (.34 * w, yt)]
    return r + [(-x, y) for x, y in reversed(r)]
def ring8(x, y, a, h, c):                                       # Achteck: 0–1 rechte Flanke, 2–3 oben, 4–5 linke Flanke, 6–7 unten
    p = [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
    return [(x + u, y + v) for u, v in p]

def bauen(b):
    gross = dict(dick=.07, luft=.026, fase=.028)
    # ---------- Kehlsack: der Frachtraum ----------
    SACK = S.Form([(-11.4, ring8(0, 4.2, 1.1, .4, .18)), (-8.6, ring8(0, 3.15, 2.1, 1.15, .42)), (-6.0, ring8(0, 2.3, 2.62, 1.45, .5)), (4.6, ring8(0, 2.2, 2.7, 1.5, .5)),
                   (7.6, ring8(0, 2.25, 2.55, 1.42, .55)), (9.6, ring8(0, 2.5, 1.95, 1.0, .45)), (10.7, ring8(0, 2.8, 1.25, .5, .25))])
    S.kern(b, D, SACK, 30)
    def sack(mat, z0, z1, teile='fou', **o):                    # f = Flanke, o = obere, u = untere Schräge, b = Bauch
        o = {**gross, **o}
        for t in teile:
            for k in {'f': (0.0, 4.0), 'o': (1.0, 3.0), 'u': (7.0, 5.0), 'b': (6.0,)}[t]: S.platte(b, mat, SACK, k, k + 1, z0, z1, **o)
    for z0, z1 in ((-11.0, -8.8), (-8.8, -6.4), (-6.4, -5.2)): sack(H if z0 > -8.9 else M, z0, z1, 'fo'); sack(M, z0, z1, 'ub', muster=False)
    for z0 in (-5.2, -1.9, 1.4): sack(M, z0, z0 + 3.3, 'ub', muster=False)
    # Schnabelkiel und Bugtor: helle Lippe, Warnkante, orange Fuge
    for z0, z1, mat in ((5.0, 6.7, H), (7.1, 8.6, H), (8.6, 10.4, H)): sack(mat, z0, z1, 'f'); sack(M, z0, z1, 'ub', muster=False)
    sack(O, 6.7, 7.1, 'fub', muster=False)
    S.tafel(b, 'warn', [SACK.punkt(k, 10.7) for k in (0, 1, 4, 5)], (0, 0, 1), .06, .08); b.kasten(D, (.08, .9, .12), (0, 2.8, 10.74), fase=0)
    for s in (-1, 1): b.kasten(D, (.44, .34, .4), (s * .82, 2.42, 10.72), fase=.05); b.kasten('leucht_licht', (.34, .22, .03), (s * .82, 2.42, 10.93), fase=0)
    # Sechs Wechselcontainer in den Flanken, dazwischen Spanten mit Verriegelung
    n = 0
    for zc, mat in BUCHTEN:
        for s in (-1, 1):
            n += 1; b.kasten(D, (.24, 2.5, 3.2), (s * 2.68, 2.2, zc), fase=.05); b.kasten(mat, (.5, 2.1, 2.76), (s * 2.72, 2.2, zc), fase=.05)
            for j in range(5):
                if j != 2 or b.stufe: b.kasten(mat, (.08, 1.7, .22), (s * 3.0, 2.2, zc - 1.04 + j * .52), fase=0)
            for v in (-1, 1): b.kasten(D, (.56, .2, 2.84), (s * 2.73, 2.2 + v * 1.0, zc), fase=.02)
            b.kasten(D, (.1, .56, 1.5), (s * 3.02, 2.55, zc), fase=.02)
            if b.stufe == 0: b.schrift(H, 'VF2-%d' % n, .4, (s * 3.075, 2.55, zc), (s, 0, 0), (0, 0, -s), fett=True)
    for z in (4.95, 1.65, -1.65, -4.95):
        for s in (-1, 1):
            S.traeger(b, H if abs(z) > 2 else M, (s * 2.86, 1.05, z), (s * 2.86, 3.4, z), (.42, .46), quer=(0, 0, 1), fase=.05); S.traeger(b, O, (s * 2.88, 3.05, z), (s * 2.3, 3.72, z), (.36, .4), quer=(0, 0, 1), fase=.04)
            b.kasten('leucht_bernstein', (.04, .28, .1), (s * 3.1, 2.2, z), fase=0)
    # ---------- Rücken, Kanzel und Schnabel ----------
    R = S.Form([(-11.6, ring10(.85, 4.35, 4.75, 5.15, 5.3, .15)), (-8.4, ring10(1.75, 3.6, 4.6, 5.45, 5.8)), (-2.0, ring10(2.2, 3.1, 4.45, 5.55, 6.0)), (4.0, ring10(2.3, 3.0, 4.35, 5.6, 6.1)),
                (6.6, ring10(2.25, 2.95, 4.2, 5.55, 6.05)), (9.0, ring10(1.95, 3.0, 3.95, 4.55, 4.75, .22)), (12.4, ring10(.95, 3.3, 3.55, 3.75, 3.82, .1))])
    S.kern(b, D, R, 30)
    def beide(mat, k0, k1, z0, z1, sv=0.0, sh=0.0, **o):
        o = {**gross, **o}; S.platte(b, mat, R, k0, k1, z0, z1, schraeg=(sv, sh), **o); S.platte(b, mat, R, 9 - k1, 9 - k0, z0 + sh, z1 + sv, schraeg=(-sv, -sh), **o)
    for z0, z1, mat in ((-11.2, -9.2, M), (-9.2, -7.0, H), (-7.0, -6.5, O), (-6.5, -4.2, H), (-4.2, -1.6, H), (-1.6, 1.0, H), (1.0, 3.4, H), (3.4, 5.7, H)): beide(mat, 2.05, 3.0, z0, z1, -.35, -.35, muster=mat != O and z0 != -1.6)
    for z0, z1, mat in ((-10.8, -8.6, M), (-8.6, -5.6, H), (-5.6, -2.8, H), (-2.8, -2.3, O), (-2.3, .4, H), (3.2, 5.9, H)): beide(mat, 3.0, 4.0, z0, z1, -.25, -.25, muster=mat != O)
    for z0, z1, mat in ((-10.8, -8.0, M), (-8.0, -5.0, M), (-5.0, -2.2, H), (3.0, 5.6, H)): S.platte(b, mat, R, 4.0, 5.0, z0, z1, **gross)
    for z0, z1 in ((5.2, 7.6), (7.6, 9.6), (9.6, 12.1)): beide(M if z0 < 9 else H, 0.0, .95, z0, z1, muster=False)
    # Oberdeck: Technikwanne mit Lüftung, Sensorbuckel
    S.lueftung(b, R, 4.5, -.9, 1.2, 1.9, 9, hoch=.12); S.lueftung(b, R, 4.5, 1.5, 1.2, 1.7, 8, hoch=.12); [S.lueftung(b, R, k, 1.75, .8, 2.0, 8, hoch=.1) for k in (3.5, 5.5)]
    b.zylinder(M, .5, .62, .3, (0, 6.2, 4.3), (-PI / 2, 0, 0), seg=22, fase=.04); b.kugel(D, .42, (0, 6.32, 4.3), halb=True, seg=16); b.antenne((.8, 5.95, 3.4), .75); b.antenne((-.8, 5.95, 3.2), .55)
    # Gürtel mit Lichtlinie
    for k, r in ((1.5, 1), (7.5, -1)):
        S.linie(b, T, R, k, -10.8, 11.9, .07, .03)
        for z in (-9.4, -3.2, -.4, 6.2, 9.6): S.aufbau(b, M, R, k, z, (.36, .5, .1)); S.aufbau(b, D, R, k, z, (.16, .28, .13))
        S.schrift(b, D, 'PELIKAN', .8, R, 2.5 if r > 0 else 6.5, -.35, .08, -r); S.schrift(b, D, 'VF-2', .7, SACK, .5 if r > 0 else 4.5, 5.85, .08, -r); S.schrift(b, D, 'LUXX VERSORGUNG', .22, R, 2.42 if r > 0 else 6.58, -3.15, .08, -r)
    # Kanzel: dreiteilige Scheibe und Seitenfenster, darunter Rahmen und Anzeigen
    for k0 in (3.0, 4.0, 5.0): S.platte(b, 'glas_kanzel', R, k0 + .03, k0 + .97, 6.45, 8.85, dick=.05, luft=.04, muster=False)
    for k0, k1 in ((2.22, 2.92), (6.08, 6.78)):
        for z0, z1 in ((5.95, 7.25), (7.25, 8.7)): S.platte(b, 'glas_kanzel', R, k0, k1, z0, z1, dick=.05, luft=.04, muster=False)
    beide(O, 3.0, 4.0, 5.95, 6.4, muster=False); S.platte(b, O, R, 4.0, 5.0, 5.95, 6.4, **gross, muster=False)
    for k in (3.35, 3.7, 4.25, 4.5, 4.75, 5.3, 5.65): S.aufbau(b, 'leucht_anzeige', R, k, 8.25, (.24, .08, .012), .01, fase=0)
    for k in (2.6, 6.4): [S.aufbau(b, 'leucht_anzeige', R, k, z, (.05, .22, .012), .01, fase=0) for z in (6.4, 6.9, 7.7)]
    # Schnabel: lange helle Schalen, orange Spitze, dunkler Nasenrücken
    for z0, z1, mat in ((8.95, 10.5, H), (10.5, 11.55, H), (11.55, 12.25, O)):
        beide(mat, 2.05, 3.0, z0, z1, muster=False); beide(mat, 3.0, 4.0, z0, z1, muster=False); S.platte(b, M if mat == H else O, R, 4.0, 5.0, z0, z1, **gross, muster=False)
    S.tafel(b, O, [R.punkt(k, 12.4) for k in (0, 1, 2, 3, 6, 7, 8, 9)], (0, 0, 1), .08, .04); b.kasten('leucht_kern', (.9, .06, .04), (0, 3.55, 12.48), fase=0)
    for s in (-1, 1): b.steuerduesen((s * 1.55, 4.4, 9.7), [(s, .3, 0), (0, 1, 0)]); b.steuerduesen((s * 1.25, 5.35, -9.6), [(s, .3, 0), (0, 1, 0)])
    # ---------- Vier Schwebetriebwerke an Knickflügeln ----------
    for i, (X, Y, Z) in enumerate(GONDELN):
        for s in (-1, 1):
            q = lambda x, y, z: (s * x, y, z); l = 1.5
            S.fluegel(b, D, (q(1.7, 4.9, Z + 1.35), q(1.7, 4.9, Z - 1.35)), (q(X - .4, Y + .1, Z + .85), q(X - .4, Y + .1, Z - .95)), .5, .36, (0, 1, 0))
            S.fluegel(b, H, (q(1.7, 4.9, Z + 1.35), q(1.7, 4.9, Z - 1.35)), (q(X - .4, Y + .1, Z + .85), q(X - .4, Y + .1, Z - .95)), .5, .36, (0, 1, 0), spanne=(.3, .95), tiefe=(.12, .62), auf=.05)
            G = S.Form([(Z - 1.75, ring8(s * X, Y, .62, .62, .27)), (Z - 1.0, ring8(s * X, Y, .84, .84, .36)), (Z + .7, ring8(s * X, Y, .94, .92, .4)), (Z + 1.75, ring8(s * X, Y, .82, .82, .36))])
            S.kern(b, D, G, 12, deckel=(True, False))
            for z0, z1, mat in ((-1.6, -.75, M), (-.75, -.45, O), (-.45, .75, H), (.75, 1.65, H)):
                for k in range(8): S.platte(b, mat if k in (0, 1, 2, 3, 4) or mat == O else M, G, float(k), k + 1.0, Z + z0, Z + z1, dick=.05, luft=.02, fase=.02, muster=k in (0, 2, 4) and mat == H)
            for k in (.5, 4.5): S.linie(b, T, G, k, Z - .35, Z + .65, .06, .06)
            # Einlass mit Lüfterrad
            vorn = [G.punkt(k, Z + 1.75) for k in range(8)]; c = Vector((s * X, Y, 0))
            inn = lambda z, e: [Vector((c.x + (p.x - c.x) * e, c.y + (p.y - c.y) * e, z)) for p in vorn]
            S.maul(b, M, [vorn, inn(Z + 1.86, .95)], [inn(Z + 1.1, .72), inn(Z + 1.8, .86)]); S.band(b, D, inn(Z + 1.12, .73)); S.band(b, 'leucht_kern', inn(Z + 1.62, .8), inn(Z + 1.68, .82))
            b.zylinder('metall_blank', .2, .05, .42, (s * X, Y, Z + 1.3), seg=16)
            for j in range(9): a = j / 9 * 2 * PI; b.kasten('metall_blank', (.4, .14, .025), (s * X + math.cos(a) * .37, Y + math.sin(a) * .37, Z + 1.2), (.5 * math.cos(a), .5 * math.sin(a), a), fase=0)
            # Düse
            b.drehkoerper('metall_dunkel', [(.6, 0), (.58, -.22), (.5, -.5), (.44, -.5), (.46, -.1)], (s * X, Y, Z - 1.72), seg=28); b.ring('metall_blank', .57, .035, (s * X, Y, Z - 1.86), seg=28, segr=6)
            b.zylinder('leucht_duese', .45, .45, .02, (s * X, Y, Z - 1.86), seg=24)
            for j in range(8): a = (j + .5) / 8 * 2 * PI; b.kasten(M, (.17, .05, .36), (s * X + math.cos(a) * .56, Y + math.sin(a) * .56, Z - 1.98), (0, 0, a + PI / 2), fase=.01)
            b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.05, .12, .3), (s * 4.47, Y, Z + .2), fase=0)
            b.kasten(D, (.12, .3, .5), (s * 4.43, Y, Z + .2), fase=.02)
    # ---------- V-Leitwerk ----------
    for s in (-1, 1):
        w, e = ((s * .75, 5.1, -7.6), (s * .75, 5.0, -11.2)), ((s * 2.35, 6.98, -10.7), (s * 2.35, 6.98, -12.4)); hoch = (s * .76, -.65, 0)
        S.fluegel(b, D, w, e, .32, .14, hoch); S.fluegel(b, H, w, e, .32, .14, hoch, spanne=(.12, .52), tiefe=(.1, .66), auf=.035); S.fluegel(b, O, w, e, .32, .14, hoch, spanne=(.55, .68), tiefe=(.1, .66), auf=.035); S.fluegel(b, H, w, e, .32, .14, hoch, spanne=(.71, .97), tiefe=(.1, .66), auf=.035); S.fluegel(b, M, w, e, .32, .14, hoch, spanne=(.14, .95), tiefe=(.72, .97), auf=.02)
    # Heckrampe
    b.kasten(M, (1.7, .7, .12), (0, 4.62, -11.62), fase=.04); b.kasten('warn', (1.75, .12, .14), (0, 4.3, -11.62), fase=0)
    for s in (-1, 1): b.kasten('leucht_rot', (.3, .1, .04), (s * .55, 4.75, -11.7), fase=0)
    # ---------- Landebeine ----------
    for z in (5.6, -5.9):
        for s in (-1, 1):
            S.traeger(b, M, (s * 1.9, 1.5, z), (s * 2.5, .45, z), (.5, .4), (.34, .28), quer=(0, 0, 1), fase=.05); b.stab('metall_blank', (s * 1.6, 1.0, z - .45), (s * 2.45, .35, z), .07, 10)
            b.kasten(D, (.85, .16, 1.5), (s * 2.55, .08, z), fase=.05); b.kasten(O, (.4, .14, .6), (s * 2.55, .22, z), fase=.04)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'vf2.glb'
    B.leeren()
    lod0, lod1, lod2 = B.stufen_bauen('VF2', bauen, abstand=1.6, proben=int(os.environ.get('AO_PROBEN', '48')))
    bb = [lod0.matrix_world @ Vector(c) for c in lod0.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', B.dreiecke(lod0), B.dreiecke(lod1), B.dreiecke(lod2), 'MATERIALIEN', len(lod0.data.materials))
    B.exportieren(os.path.abspath(ziel), [lod0, lod1, lod2])
    print('FERTIG', ziel)
