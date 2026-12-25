# Astro räumt auf – Absturzstelle auf dem Planeten (Teil 15, T15-3, eigener Entwurf): der alte Frachter „Kormoran“, in drei Teile zerbrochen.
# Aufruf: blender -b -P Astro/werkstatt/absturz.py -- Astro/modelle/absturz.glb      (Rumpf und Teile; NUR=kr_mitte,kr_t_tank baut nur diese)
#         blender -b -P Astro/werkstatt/absturz.py -- Astro/modelle/absturz-funde.glb   (nur die drei Funde, die braucht auch der Schauraum)
# Bau-Achsen: x = rechts, y = längs (Bug nach −y, im Spiel +z), z = oben, z = 0 ist der Boden. Der Rumpf steckt gut einen Meter tief im Staub.
# Die drei Rumpfteile (kr_heck, kr_mitte, kr_bug) bleiben liegen, man kann durch sie hindurchgehen. Die Teile kr_t_… zerlegt Astro, kr_f_… sind Funde für den Schauraum.
# Wo was liegt, steht in js/daten/absturz.js, das Spiel misst Wände und Trittflächen selbst aus diesen Modellen (js/absturz.js).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from truemmer import *

X = lambda a: Matrix.Rotation(a, 4, 'X')
Y = lambda a: Matrix.Rotation(a, 4, 'Y')
Zr = lambda a: Matrix.Rotation(a, 4, 'Z')
T = lambda x, y, z: Matrix.Translation((x, y, z))
sp = lambda x, y, z: (x, z, -y)                                   # Bau-Achsen → Spiel-Achsen (für Rußflecken)
A, H, ZM = 5.6, 4.5, 3.3                                          # halbe Breite, halbe Höhe, Mitte über dem Boden
RUND = 5.0

# ---------- Der Rumpf: Kasten mit runden Kanten ----------
def quer(u, d=0.0, k=1.0):                                        # Punkt auf dem Querschnitt, u von 0 bis 1 (0 = rechts, 0,25 = oben), d = Abstand zur Haut, k = Größe
    a = 2 * PI * u; c, s = math.cos(a), math.sin(a); e = 2 / RUND
    return ((A * k + d) * math.copysign(abs(c) ** e, c), ZM + (H * k + d) * math.copysign(abs(s) ** e, s))
def zug(w): k, f = divmod(w * 4, 1.0); f, g = f ** 2.5, (1 - f) ** 2.5; return (k + f / (f + g)) / 4       # an den vier Seitenmitten läuft der Winkel langsamer, sonst klaffen dort die Platten
def gleich(n=720):                                                # gleich lange Stücke rund um den Rumpf
    P = [quer(zug(i / n)) for i in range(n + 1)]; S = [0.0]
    for p, q in zip(P, P[1:]): S.append(S[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    return [s / S[-1] for s in S]
_S = gleich()
def bei(t):                                                       # Anteil am Umfang → u
    t %= 1.0; lo, hi = 0, len(_S) - 1
    while hi - lo > 1:
        m = (lo + hi) // 2
        if _S[m] <= t: lo = m
        else: hi = m
    return zug((lo + (t - _S[lo]) / max(1e-9, _S[hi] - _S[lo])) / (len(_S) - 1))
def flaeche(t0, t1, y0, y1, d=0.0, form=None):
    def p(u, v):
        y = y0 + (y1 - y0) * v; k, dz = form(y) if form else (1.0, 0.0); x, z = quer(bei(t0 + (t1 - t0) * u), d, k); return Vector((x, y, z + dz))
    return p
FARBE = ('creme', 'creme', 'weiss', 'hell', 'creme', 'weiss')
def rumpf(b, y0, y1, feld, s, form=None, reihen=14, fehlt=.1, streifen=True):
    r = random.Random(s); mitte = (0, (y0 + y1) / 2, ZM); f = lambda p: (lambda u, v: feld(p(u, v)))
    p = flaeche(0, 1, y0, y1, 0, form); haut(b, E('dunkel'), p, 96, max(8, round((y1 - y0) * 2.4)), f(p), .05, E('primer'), E('blank'), True, .3, .5, mitte)
    n = max(1, round((y1 - y0) / 2.4)); L_ = (y1 - y0) / n
    for i in range(reihen):
        t0, t1 = i / reihen + .0012, (i + 1) / reihen - .0012; zm = quer(bei((t0 + t1) / 2))[1]
        if zm < -.9: continue
        k = 0
        while k < n:
            w = 2 if r.random() < .3 and k + 1 < n else 1; ya, yb = y0 + k * L_ + .03, y0 + (k + w) * L_ - .03; k += w
            band = streifen and 3.9 < zm < 5.3
            if r.random() < (fehlt if not band else fehlt * .4): continue
            farbe = 'rot' if band else r.choice(FARBE); d = .05 + r.random() * .02; q = flaeche(t0, t1, ya, yb, d, form)
            haut(b, L(farbe), q, 7, 4 * w, (lambda q: (lambda u, v: feld(q(u, v)) - .12))(q), .035, E('stahl'), E('blank'), False, .45, .6, mitte)
def rippe(b, y, feld, d=.24, t=.1, mat=None, form=None, t0=0.0, t1=1.0, n=72):       # Spant innen an der Haut
    if b.stufe == 2: return
    n = max(12, int(n * (t1 - t0) / (1 if b.stufe == 0 else 3))); k, dz = form(y) if form else (1.0, 0.0); bm = bmesh.new(); vor = None
    for i in range(n + 1):
        u = bei(t0 + (t1 - t0) * i / n) if t1 - t0 < 1 or i < n else 0.0; a, c = quer(u, -.06, k), quer(u, -.06 - d, k); an = feld(Vector((a[0], y, a[1]))) > .1
        q = [bm.verts.new((p[0], yy, p[1] + dz)) for p, yy in ((a, y - t / 2), (a, y + t / 2), (c, y + t / 2), (c, y - t / 2))] if an else None
        if q and vor:
            for j in range(4): l = (j + 1) % 4; bm.faces.new((vor[j], q[j], q[l], vor[l]))
        vor = q
    if bm.faces: bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein(mat or E('primer'), bm)
    else: bm.free()
def laengs(b, t, y0, y1, feld, g=(.1, .16), mat=None, form=None, d=-.2, stueck=1.2):  # Längsträger, bricht an Löchern ab
    if b.stufe == 2: return
    n = max(1, round((y1 - y0) / stueck)); u = bei(t)
    for i in range(n):
        ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; ka, kb = (form(ya), form(yb)) if form else ((1, 0), (1, 0)); a, c = quer(u, d, ka[0]), quer(u, d, kb[0]); p, q = Vector((a[0], ya, a[1] + ka[1])), Vector((c[0], yb, c[1] + kb[1]))
        if feld(p) > .1 and feld(q) > .1: M = lage((p + q) / 2, q - p, (p.x, 0, p.z - ZM)); kiste(b, mat or E('primer'), (g[1], g[0], (q - p).length + .02), M, .01)
def wand(t): u = bei(t); a, c = quer(u), quer(bei(t + .002)); h = Vector((c[0] - a[0], 0, c[1] - a[1])).normalized(); return Vector((a[0], 0, a[1])), Vector((h.z, 0, -h.x)), h      # Punkt, Normale nach außen, Richtung aufwärts
def leuchte(b, pos, l=1.2, M=None):                               # Notlicht an der Decke, längs
    K = (M or Matrix()) @ T(*pos); kiste(b, E('dunkel'), (.26, l + .16, .1), K, .02, (0, 0, .06)); kiste(b, 'leucht_bernstein', (.14, l, .05), K, .015)
def platten(b, r, zahl, ort, g=(.5, 1.6)):                        # lose verbeulte Bleche
    for _ in range(zahl):
        x, y, z, a = ort(r); w, h = r.uniform(*g), r.uniform(*g); s = r.random() * 50; q = lambda u, v, w=w, h=h, s=s: Vector(((u - .5) * w, (v - .5) * h, .16 * rausch((u * 2, v * 2, 0), 1.2, s)))
        bm = bmesh.new(); n = 5 if b.stufe == 0 else 2; G = [[bm.verts.new(q(i / n, j / n)) for j in range(n + 1)] for i in range(n + 1)]; [bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1])) for i in range(n) for j in range(n)]; c = bm.copy(); bmesh.ops.reverse_faces(c, faces=c.faces); bmesh.ops.translate(c, vec=(0, 0, -.02), verts=c.verts)
        M = T(x, y, z) @ Zr(a) @ X(r.uniform(-.35, .35)) @ Y(r.uniform(-.35, .35)); m = L(r.choice(FARBE + ('rot', 'grau'))); b._rein(m, bm, M); b._rein(E('stahl'), c, M)
def kasten_container(b, farbe, M, g=(2.4, 5.0, 2.5), feld=None, text=None):         # Frachtcontainer mit Rippen, Rahmen und Türen am Ende −y. Unterkante z = 0
    w, l, h = g; K = M @ T(0, 0, h / 2)
    if feld is None: kiste(b, L(farbe), (w - .16, l - .16, h - .16), K, .02)
    n = 14
    for sx in (-1, 1):
        if b.stufe < 2:
            for i in range(n): kiste(b, L(farbe), (.07, (l - .3) / n * .55, h - .34), K, .012, (sx * (w / 2 - .07), -l / 2 + .15 + (i + .5) * (l - .3) / n, 0))
    if b.stufe < 2:
        for i in range(n): kiste(b, L(farbe), (w - .34, (l - .3) / n * .5, .05), K, .01, (0, -l / 2 + .15 + (i + .5) * (l - .3) / n, h / 2 - .07))
    leisten(b, E('stahl'), (w - .08, l - .08, h - .08), K, .13, .02)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): kiste(b, E('dunkel'), (.24, .24, .2), K, .03, (sx * (w / 2 - .06), sy * (l / 2 - .06), sz * (h / 2 - .06)))
    if feld is None:                                              # Türen: zwei Flügel, Stangen, Griffe
        for sx in (-1, 1):
            kiste(b, L(farbe), (w / 2 - .16, .08, h - .3), K, .02, (sx * (w / 4 - .02), -l / 2 + .04, 0))
            for q in (.25, .75): b.stab(E('alu'), K @ Vector((sx * w / 2 * q, -l / 2 - .05, -h / 2 + .2)), K @ Vector((sx * w / 2 * q, -l / 2 - .05, h / 2 - .2)), .025, 6); kiste(b, E('stahl'), (.2, .05, .05), K, .01, (sx * w / 2 * q + .08 * sx, -l / 2 - .08, -.1))
    if text and b.stufe < 2:
        for sx in (-1, 1): P = K @ Vector((sx * (w / 2 + .012), 0, h * .18)); b.schrift(L('weiss'), text, .62, tuple(P), tuple((K.to_3x3() @ Vector((sx, 0, 0)))), tuple((K.to_3x3() @ Vector((0, sx, 0)))), dicke=.01, fett=True)

# ---------- Mittelteil: der Laderaum, vorn und hinten abgerissen, Loch im Dach und in der rechten Wand. y −13 bis 13 ----------
def f_mitte(q): return min(riss(q, 11.6, q.y, 1.7, 3), riss(q, 11.2, -q.y, 2.0, 8), loch(q, (1.8, 2.5, 7.8), (3.0, 3.6, 2.4), .5, 1), loch(q, (5.6, -4.5, 2.6), (2.2, 2.5, 3.1), .45, 5), loch(q, (-5.7, 6.5, 5.6), (1.6, 1.5, 1.2), .6, 6))
def kr_mitte(b):
    r = random.Random(4); rumpf(b, -13, 13, f_mitte, 11)
    for i in range(12): rippe(b, -12.1 + i * 2.2, f_mitte, .3 if i % 3 == 0 else .2, .12)
    for t in (.03, .1, .17, .21, .25, .29, .33, .4, .47, .97, .53): laengs(b, t, -12, 12, f_mitte)
    # Innenwand: helle Verkleidung zwischen den Spanten, halb abgefallen
    for i in range(11):
        for t0 in (.36, .43, .49, .985, .055, .12):
            if r.random() < .38: continue
            q = flaeche(t0 + .004, t0 + .062, -12.0 + i * 2.2, -10.0 + i * 2.2, -.3); haut(b, L(r.choice(('hell', 'creme', 'grau', 'hell'))), q, 4, 3, (lambda q: (lambda u, v: f_mitte(q(u, v)) - .25))(q), .03, E('stahl'), E('blank'), False, -.2, .5, (0, 0, ZM + 30))
    # Laufschienen und Kran an der Decke, Laufgang links oben
    for x in (-2.6, 2.6): laengs(b, .25 - x * .0305, -11.5, 11.5, f_mitte, (.16, .3), E('gelb'), None, -.45)
    kiste(b, E('gelb'), (5.6, .5, .42), T(0, -7.2, 6.75) @ Y(.05), .05); kiste(b, L('dunkel'), (.9, .9, .6), T(-.8, -7.2, 6.4), .06); schlauch(b, E('schwarz'), [(-.8, -7.2, 6.2), (-.7, -7.1, 5.0), (-.75, -7.2, 4.1)], .035, 6, 6); reif(b, E('gelb'), .2, .06, T(-.75, -7.2, 3.85) @ X(PI / 2), 18, 6)
    for y in (-9.6, -4.8, 0.2, 5.0): kiste(b, E('stahl'), (1.3, 4.6, .06), T(-4.45, y, 4.35) @ X(.02 * ((y * 3) % 2 - .5)), .01); [b.stab(E('gelb'), (-3.85, y + k, 4.35), (-3.85, y + k, 5.35), .03, 6) for k in (-2.2, 0, 2.2)]; b.stab(E('gelb'), (-3.85, y - 2.3, 5.35), (-3.85, y + 2.3, 5.33), .035, 6); b.stab(E('gelb'), (-3.85, y - 2.3, 4.85), (-3.85, y + 2.3, 4.85), .025, 6)
    for y in (-9.6, -4.8, 0.2, 5.0): b.stab(E('stahl'), (-5.1, y, 4.3), (-3.9, y, 4.3), .06, 6); b.stab(E('stahl'), (-5.2, y, 3.2), (-3.95, y, 4.25), .05, 6)
    # festgezurrte Container, einer verrutscht
    kasten_container(b, 'orange', T(-3.55, -3.2, -.35), (2.5, 5.2, 2.6), text='17'); kasten_container(b, 'blau', T(-3.5, 2.9, -.3) @ Zr(.05), (2.5, 5.2, 2.6), text='08'); kasten_container(b, 'hell', T(3.3, 7.6, -.5) @ Zr(-.32) @ Y(.12), (2.4, 5.0, 2.5), text='23')
    for y in (-5.0, -1.2, 1.0, 4.8): schlauch(b, L('gelb'), [(-4.95, y, 2.9), (-3.6, y, 2.36), (-2.28, y, 2.2), (-2.25, y, .6), (-2.24, y, -.2)], .035, 5, 5)
    # Leitungen an der Decke, Kabel hängen herunter
    for i, (x, c) in enumerate(((-3.4, 'kupfer'), (-3.15, 'alu'), (3.6, 'alu'))): schlauch(b, E(c), [(x, -11.6, 7.1 - .12 * i), (x, -4, 7.2 - .12 * i), (x, 3, 7.15 - .12 * i), (x + .3 * (1 if x > 0 else -1), 10.8, 6.9)], .08, 8, 6)
    for p, n, l, z in (((1.0, -1.0, 7.2), (.2, .1, -1), 2.4, 7), ((3.6, 4.6, 7.0), (.1, -.2, -1), 2.0, 6), ((5.1, -2.6, 4.6), (-.6, .2, -.6), 1.6, 6), ((-1.4, 10.6, 7.2), (.1, .6, -1), 1.8, 6), ((2.2, -11.0, 7.0), (0, -.4, -1), 1.7, 6)): bueschel(b, r, p, n, l, z, .028)
    leuchte(b, (0, -9.6, 7.35)); leuchte(b, (0, -3.0, 7.35)); leuchte(b, (-1.6, 8.4, 7.3), 1.2, T(-1.6, 8.4, 7.3) @ Y(.5) @ T(1.6, -8.4, -7.3))
    # Außen: Rampe der Ladeluke rechts, Griffe, Schriftzug, Dachkram
    for t in (.0, .5):
        for i, c in enumerate('KORMORAN'):
            y = -8.4 + i * 1.75; y = -y if t else y; P, n, h = wand(t + (.045 if not t else -.045)); P = P + n * .1 + Vector((0, y, 0))
            if f_mitte(P) > .4: b.schrift(L('weiss'), c, 1.75, tuple(P), tuple(n), tuple(Vector((0, 0, 1)).cross(n)), dicke=.012, fett=True)
    for x, y, g in ((-3.2, -6.5, (1.6, 2.2, .5)), (-2.6, -1.6, (1.0, 1.4, .7)), (3.2, -8.2, (1.8, 1.2, .45)), (-2.2, 9.4, (1.4, 1.8, .4))): kiste(b, L('hell'), g, T(x, y, ZM + H + g[2] / 2 - .02), .06); [kiste(b, E('dunkel'), (g[0] * .8, .05, .05), T(x, y - g[1] * .35 + k * g[1] * .14, ZM + H + g[2] + .02), .01) for k in range(6)]
    schlauch(b, E('stahl'), [(-4.2, -10.5, 7.75), (-4.2, -3, 7.9), (-4.2, 5, 7.85), (-4.1, 10.2, 7.8)], .1, 8, 5)
    platten(b, r, 9, lambda q: (q.uniform(-2, 4.5), q.uniform(-10, 10), .06, q.random() * 6)); einschlaege(b, r, 40, lambda q: (lambda t, y: (wand(t)[0] + Vector((0, y, 0)) + wand(t)[1] * .085, wand(t)[1]))(q.choice((.02, .06, .44, .5, .2, .3)), q.uniform(-10, 10)))
mitte_d = russ([(sp(1.8, 2.5, 7.8), 4.2, .8), (sp(5.6, -4.5, 2.6), 3.6, .75), (sp(0, 12.5, 3), 6.0, .7), (sp(0, -12.5, 3), 6.0, .72), (sp(-5.7, 6.5, 5.6), 2.2, .8)], .6, 4, .35)

# ---------- Heck: Maschinenraum, zwei Triebwerke (das rechte ist herausgerissen). y 0 (Riss) bis 20 ----------
def form_heck(y): k = 1 - .16 * stufig(y, 11, 20); return k, (1 - k) * 1.2
def f_heck(q): return min(riss(q, .9, -q.y + 2.4, 1.9, 13), loch(q, (3.4, 6.5, 7.6), (2.0, 2.4, 1.5), .55, 4), loch(q, (4.6, 18.6, 3.4), (3.2, 3.4, 3.4), .4, 9))
def kr_heck(b):
    r = random.Random(9); rumpf(b, 0, 18.2, f_heck, 21, form_heck, fehlt=.08)
    for i in range(8): rippe(b, 1.9 + i * 2.2, f_heck, .3 if i % 3 == 0 else .2, .12, None, form_heck)
    for t in (.03, .1, .17, .25, .33, .4, .47, .97, .53): laengs(b, t, 1.6, 17, f_heck, form=form_heck)
    # Schott mit offener Tür bei y = 9, davor Maschinen
    q = lambda u, v: Vector(((u - .5) * 10.4, 9.0, -1 + v * 8.4)); haut(b, L('grau'), q, 40, 32, lambda u, v: min(-max(abs((u - .5) * 10.4) - 5.15, abs(v * 8.4 - 4.3) - 4.2), max(abs((u - .5) * 10.4 + 1.6) - .8, abs(v * 8.4 - 1.95) - 1.35)) * 3, .1, L('dunkel'), E('stahl'), False)
    for x in (-2.48, -.72): kiste(b, E('gelb'), (.12, .3, 2.75), T(x, 9, 1.1), .02)
    kiste(b, E('gelb'), (1.9, .3, .12), T(-1.6, 9, 2.5), .02); kiste(b, L('rot'), (1.5, .1, 2.6), T(-3.05, 8.2, 1.0) @ Zr(1.1), .03)
    for x, y, g, c in ((3.6, 4.6, (2.0, 3.0, 2.6), 'grau'), (-4.1, 4.2, (1.5, 3.8, 2.2), 'hell'), (3.9, 7.6, (1.6, 1.6, 3.4), 'dunkel')):
        kiste(b, L(c), g, T(x, y, g[2] / 2 - .3), .08); [kiste(b, E('dunkel'), (.04, g[1] * .8, .08), T(x - math.copysign(g[0] / 2 + .01, x), y, .3 + k * .28), .01) for k in range(int(g[2] / .32))]; kiste(b, 'leucht_bernstein', (.04, .25, .12), T(x - math.copysign(g[0] / 2 + .02, x), y - g[1] * .3, g[2] - .55), .01)
    rolle(b, L('schaum'), 1.15, 1.15, 4.4, T(-.2, 13.5, 1.2) @ X(PI / 2), 32, True, .12); [reif(b, E('stahl'), 1.17, .06, T(-.2, 11.9 + k * 1.05, 1.2) @ X(PI / 2), 32, 6) for k in range(4)]
    for i, (x, c) in enumerate(((-4.0, 'kupfer'), (-3.7, 'alu'), (-3.4, 'alu'), (2.9, 'kupfer'))): schlauch(b, E(c), [(x, 2.4, 6.9 - .1 * i), (x, 6, 7.0 - .1 * i), (x * .8, 9, 6.6), (x * .5, 12, 4.2), (x * .3, 13, 2.4)], .1, 10, 7)
    for p, n, l, z in (((1.8, 3.4, 7.1), (0, -.3, -1), 2.2, 7), ((-2.4, 2.6, 7.0), (.2, -.5, -1), 1.8, 6), ((3.4, 8.6, 6.4), (-.4, -.4, -1), 1.6, 6)): bueschel(b, r, p, n, l, z, .028)
    leuchte(b, (0, 4.6, 7.3)); leuchte(b, (-2.5, 13, 6.6))
    # Rückwand und Triebwerk links
    k, dz = form_heck(18.2); q = lambda u, v: (lambda c: Vector((c[0] * v, 18.2 + .25 * (1 - v), ZM + dz + (c[1] - ZM) * v)))(quer(u, 0, k)); haut(b, E('dunkel'), q, 72, 8, lambda u, v: f_heck(q(u, v)), .1, E('schwarz'), E('blank'), True, .3)
    triebwerk(b, T(-2.55, 19.2, 3.2) @ X(PI / 2), 1.0)
    reif(b, E('stahl'), 1.9, .16, T(2.5, 18.35, 3.2) @ X(PI / 2), 40, 8); [b.stab(E('alu'), Vector((2.5 + 1.75 * math.cos(a), 18.2, 3.2 + 1.75 * math.sin(a))), Vector((2.5 + 1.1 * math.cos(a + .3), 19.0 + .5 * r.random(), 3.2 + 1.1 * math.sin(a + .3))), .07, 6) for a in (0.3, 1.2, 2.2, 3.4, 4.6)]
    bueschel(b, r, (2.5, 18.3, 3.0), (.1, 1, -.3), 1.8, 9, .035); bueschel(b, r, (3.4, 18.2, 4.2), (.2, 1, .2), 1.4, 6, .03)
    # Aufbau mit Brücke hinten, Schornsteine, Leitwerke
    kiste(b, L('creme'), (6.2, 6.4, 2.4), T(-.6, 12.4, 8.75), .3); kiste(b, L('rot'), (6.24, 6.44, .4), T(-.6, 12.4, 8.6), .05); kiste(b, L('hell'), (4.6, 4.0, 1.5), T(-.8, 12.8, 10.6), .25)
    for i in range(5): kiste(b, 'w_solar.glas', (.74, .06, .7), T(-2.5 + i * .86, 10.78, 10.7), .02); kiste(b, E('stahl'), (.08, .1, .9), T(-2.93 + i * .86, 10.76, 10.7), .01)
    for sx in (-1, 1):
        for i in range(4): kiste(b, 'w_solar.glas', (.06, .8, .6), T(-.6 + sx * 3.12, 10.4 + i * 1.3, 9.3), .02); kiste(b, E('stahl'), (.1, .98, .78), T(-.6 + sx * 3.09, 10.4 + i * 1.3, 9.3), .03)
    for x, y, h, a in ((-2.6, 15.2, 2.6, .06), (.9, 15.4, 1.5, .45)): rolle(b, L('rot'), .55, .5, h, T(x, y, 9.9 + h / 2) @ X(-a), 24, False); rolle(b, E('schwarz'), .47, .43, h * .98, T(x, y, 9.9 + h / 2) @ X(-a), 24, True); reif(b, E('stahl'), .53, .05, T(x, y, 9.9 + h / 2) @ X(-a) @ T(0, 0, h / 2), 24, 6)
    fluegel(b, r, -1); b.stab(E('stahl'), (1.4, 13.6, 11.2), (1.7, 13.9, 13.4), .06, 8); b.stab(E('stahl'), (1.35, 14.6, 11.2), (2.6, 15.2, 12.3), .04, 6)
    platten(b, r, 7, lambda q: (q.uniform(-2, 2.4), q.uniform(1, 8), .06, q.random() * 6)); einschlaege(b, r, 30, lambda q: (lambda t, y: (wand(t)[0] + Vector((0, y, 0)) + wand(t)[1] * .085, wand(t)[1]))(q.choice((.02, .06, .44, .5)), q.uniform(3, 10)))
    for t in (.0, .5): P, n, h = wand(t); b.schrift(L('weiss'), 'F-17', 1.5, tuple(P + n * .1 + Vector((0, 6.5, .9))), tuple(n), tuple(Vector((0, 0, 1)).cross(n)), dicke=.012, fett=True)
heck_d = russ([(sp(0, 0, 3), 5.0, .7), (sp(4.6, 18.6, 3.4), 4.6, .85), (sp(3.4, 6.5, 7.6), 3.0, .8), (sp(-2.5, 21, 3.2), 2.6, .5)], .6, 8, .35)
def fluegel(b, r, s):                                             # Leitwerk mit Kühlrippen, schräg nach oben, Spitze abgerissen
    M = T(s * 4.6, 14.6, 6.4) @ Y(-s * .95); kiste(b, L('creme'), (.34, 4.6, 4.4), M, .1, (0, 0, 2.4)); kiste(b, L('rot'), (.37, 4.62, .7), M, .05, (0, 0, 3.4)); kiste(b, E('dunkel'), (.7, 5.0, .5), M, .1, (0, 0, .2))
    for i in range(9): kiste(b, E('alu'), (.5, .05, 3.0), M, .01, (0, -1.9 + i * .47, 1.75))
def triebwerk(b, M, s=1.0):                                       # Triebwerk entlang lokalem z, Düse nach −z
    S = lambda *p: [(a * s, z * s) for a, z in p]
    dreh(b, E('bronze'), S((2.05, -3.4), (1.86, -2.9), (1.6, -2.2), (1.25, -1.4), (.95, -.8), (.8, -.4), (.9, -.1), (1.5, .15)), M, 48); dreh(b, E('schwarz'), S((.02, -.5), (.72, -.6), (.9, -.95), (1.18, -1.5), (1.52, -2.25), (1.78, -2.95), (2.0, -3.4)), M, 48); reif(b, E('bronze'), 2.03 * s, .06 * s, M, 48, 6, (0, 0, -3.4 * s))
    for a, z in ((1.9, -3.0), (1.74, -2.55), (1.56, -2.1), (1.36, -1.65), (1.15, -1.2)): reif(b, E('stahl'), a * s, .05 * s, M, 44, 6, (0, 0, z * s))
    rolle(b, L('grau'), 1.55 * s, 1.7 * s, .5 * s, M, 40, True, .05, (0, 0, .4 * s)); rolle(b, E('stahl'), 1.2 * s, 1.0 * s, .9 * s, M, 32, True, .08, (0, 0, 1.05 * s))
    for k in range(8): a = k * PI / 4; schlauch(b, E(('kupfer', 'alu')[k % 2]), [M @ zyl(1.4 * s, a, .6 * s), M @ zyl(1.75 * s, a + .12, -.1 * s), M @ zyl(1.45 * s, a + .2, -.7 * s), M @ zyl(1.24 * s, a + .2, -1.25 * s)], .06 * s, 7, 5)
    for a in (.4, 2.5, 4.6): rolle(b, L('hell'), .26 * s, .26 * s, .9 * s, M @ T(*zyl(1.5 * s, a, .75 * s)), 16, True, .05); b.stab(E('blank'), M @ zyl(1.7 * s, a + .5, .2 * s), M @ zyl(1.72 * s, a + .5, -2.3 * s), .05 * s, 8)

# ---------- Bug: Brücke mit zerbrochenen Scheiben, Nase im Staub. y −15 (Nase) bis 4 (Riss) ----------
def form_bug(y): t = stufig(-y, 5.5, 15.5); k = max(.12, 1 - .62 * t ** 1.25 - .2 * stufig(-y, 13, 15.6)); return k, -(1 - k) * 2.2
def f_bug(q): return min(riss(q, 2.4, q.y, 1.8, 17), loch(q, (0, -10.2, 6.0), (2.9, 1.7, 1.15), .12, 2), loch(q, (-5.0, -3.0, 6.0), (1.6, 1.8, 1.5), .55, 3))
def kr_bug(b):
    r = random.Random(14); rumpf(b, -15.4, 4, f_bug, 31, form_bug, fehlt=.07)
    for i in range(7): rippe(b, -12.4 + i * 2.2, f_bug, .3 if i % 3 == 0 else .2, .12, None, form_bug)
    for t in (.03, .1, .17, .25, .33, .4, .47, .97, .53): laengs(b, t, -13, 2.6, f_bug, form=form_bug)
    # Fensterrahmen mit Scherben, Dach darüber
    for i in range(6): x = -2.7 + i * 1.08; b.stab(E('stahl'), (x * 1.02, -8.7, 6.95), (x * .92, -11.6, 4.75), .07, 8)
    for y, z, w in ((-8.65, 7.0, 2.95), (-10.2, 5.95, 2.8), (-11.65, 4.75, 2.6)): b.stab(E('stahl'), (-w, y, z), (w, y, z), .08, 8)
    for i, (u, s) in enumerate(((0, .9), (2, .35), (3, .6), (4, .95))): x = -2.16 + u * 1.08; kiste(b, 'w_solar.glas', (1.0, .03, 1.75 * s), T(x, -11.4 + 1.3 * s * .8, 4.95 + .95 * s * .8) @ X(-.97), .004)
    # Brücke: Boden, Pult, zwei Sessel, Schirme, dahinter Gang mit Kojen und Spinden
    kiste(b, E('stahl'), (7.2, 5.4, .12), T(0, -7.6, .35), .02); kiste(b, L('dunkel'), (5.6, 1.0, .9), T(0, -9.9, .95) @ X(.2), .1)
    for i in range(5): kiste(b, L('grau'), (.95, .5, .7), T(-2.2 + i * 1.1, -10.1, 1.75) @ X(-.35), .05); kiste(b, 'w_solar.glas', (.8, .03, .52), T(-2.2 + i * 1.1, -9.84, 1.76) @ X(-.35), .01); [rolle(b, E(('gelb', 'blank')[k % 2]), .035, .03, .05, T(-2.5 + i * 1.1 + k * .14, -9.55, 1.42) @ X(.2), 8) for k in range(5)]
    for x, a in ((-1.3, .15), (1.4, -.7)): S = T(x, -8.3, .4) @ Zr(a); rolle(b, E('stahl'), .12, .2, .5, S @ T(0, 0, .25), 14, True, .02); kiste(b, L('rot'), (.72, .72, .2), S @ T(0, 0, .58), .08); kiste(b, L('rot'), (.7, .2, 1.1), S @ T(0, .4, 1.15) @ X(-.15), .08); [kiste(b, L('dunkel'), (.12, .55, .1), S @ T(q * .42, .02, .88), .03) for q in (-1, 1)]
    q = lambda u, v: Vector(((u - .5) * 10.0, -4.4, -1 + v * 8.2)); haut(b, L('hell'), q, 36, 28, lambda u, v: min(-max(abs((u - .5) * 10) - 4.95, abs(v * 8.2 - 4.2) - 3.95), max(abs((u - .5) * 10 - .2) - .85, abs(v * 8.2 - 2.0) - 1.4)) * 3, .1, L('creme'), E('stahl'), False)
    for x in (-.72, 1.12): kiste(b, E('gelb'), (.12, .3, 2.8), T(x, -4.4, 1.1), .02)
    kiste(b, E('gelb'), (1.96, .3, .12), T(.2, -4.4, 2.5), .02)
    for y in (-2.9, -.4): kiste(b, L('grau'), (1.5, 2.2, .16), T(4.2, y, .55), .04); kiste(b, L('blau'), (1.3, 2.0, .18), T(4.2, y, .7), .07); kiste(b, L('grau'), (1.5, 2.2, .16), T(4.2, y, 2.3), .04); kiste(b, L('hell'), (1.3, 2.0, .18), T(4.2, y, 2.45), .07); [kiste(b, E('stahl'), (.1, .1, 2.7), T(3.5, y + q, 1.2), .02) for q in (-1.05, 1.05)]
    for i in range(4): kiste(b, L(('hell', 'grau')[i % 2]), (.9, .75, 2.3), T(-4.3, -3.4 + i * .82, .9) @ Y(-.04 * i), .04); kiste(b, E('dunkel'), (.03, .5, .3), T(-3.84, -3.4 + i * .82, 1.7) @ Y(-.04 * i), .01)
    for p, n, l, z in (((1.2, 1.4, 7.0), (0, .5, -1), 1.9, 7), ((-2.2, -1.2, 7.1), (.2, .3, -1), 1.7, 6), ((.6, -8.0, 6.4), (0, .2, -1), 1.3, 6)): bueschel(b, r, p, n, l, z, .026)
    leuchte(b, (0, -.8, 7.3)); leuchte(b, (1.8, -6.6, 6.9), .8)
    k, dz = form_bug(-15.4); q = lambda u, v: (lambda c: Vector((c[0] * v, -15.4 - .5 * (1 - v * v) + .5 * rausch((c[0] * v, 0, c[1] * v), .9, 3) * (1 - v), ZM + dz + (c[1] - ZM) * v)))(quer(bei(u), .05, k)); haut(b, L('rot'), q, 40, 6, None, .05, E('primer'), None, True, 0, .3, (0, -8, ZM))
    # Nase: Ankerklüse, Positionslichter, Sensormast, Stoßleiste
    for sx in (-1, 1): rolle(b, E('dunkel'), .5, .5, .3, T(sx * 4.2, -8.8, 1.9) @ Y(PI / 2), 24, True, .05); reif(b, E('stahl'), .52, .09, T(sx * 4.4, -8.8, 1.9) @ Y(PI / 2), 24, 6); kiste(b, L('hell'), (.5, 1.1, .35), T(sx * 4.75, -4.2, 6.7) @ Y(sx * .7), .06)
    rolle(b, L('grau'), .45, .35, .5, T(-1.6, -5.4, ZM + H + .15), 20, True, .05); b.stab(E('stahl'), (-1.6, -5.4, 8.2), (-1.0, -6.0, 11.4), .07, 8); b.stab(E('stahl'), (-1.32, -5.7, 9.8), (-.2, -5.2, 10.3), .04, 6); kiste(b, 'leucht_rot', (.2, .2, .28), T(-1.0, -6.0, 11.5), .05); kiste(b, L('hell'), (2.2, 1.6, .5), T(1.6, -3.4, ZM + H + .2), .08)
    schuessel(b, L('weiss'), .8, .22, T(2.0, -6.4, 7.9) @ X(.5) @ Y(.6), 3, 28)
    for t in (.0, .5): P, n, h = wand(t); b.schrift(L('weiss'), 'KR-2', 1.3, tuple(P + n * .1 + Vector((0, -1.6, .9))), tuple(n), tuple(Vector((0, 0, 1)).cross(n)), dicke=.012, fett=True)
    platten(b, r, 7, lambda q: (q.uniform(-2.6, 2.6), q.uniform(-3.6, 2.6), .06, q.random() * 6))
bug_d = russ([(sp(0, 3.5, 3), 5.0, .72), (sp(0, -15, 1), 5.0, .55), (sp(-5, -3, 6), 2.6, .8)], .6, 12, .35)

# ---------- Teile zum Zerlegen, Unterkante leicht im Staub ----------
def kr_t_triebwerk(b): r = random.Random(1); triebwerk(b, T(0, .2, 1.55) @ X(-PI / 2 + .12) @ Zr(.4), 1.0); [b.stab(E('alu'), (1.1 * math.cos(a), 1.6, 1.5 + 1.1 * math.sin(a)), (1.5 * math.cos(a), 2.6 + r.random() * .6, 1.5 + 1.5 * math.sin(a)), .07, 6) for a in (.4, 1.3, 2.4, 3.3)]; bueschel(b, r, (0, 1.7, 1.6), (0, 1, .2), 1.6, 8, .035)
def kr_t_tank(b):
    M = T(0, 0, 1.35) @ X(PI / 2) @ Zr(.5); r = 1.75; dreh(b, L('schaum'), [(.05, 2.9), (.7, 2.82), (1.25, 2.5), (1.62, 2.0), (r, 1.5), (r, -1.5), (1.62, -2.0), (1.25, -2.5), (.7, -2.82), (.05, -2.9)][::-1], M, 48)
    for z in (-1.5, -.5, .5, 1.5): reif(b, E('stahl'), r + .02, .07, M, 48, 6, (0, 0, z))
    for a in (0, PI / 2, PI, 3 * PI / 2): b.stab(E('dunkel'), M @ zyl(r + .1, a, -1.7), M @ zyl(r + .1, a, 1.7), .07, 6)
    rolle(b, E('stahl'), .3, .3, .4, M, 20, True, .04, (0, 0, 2.95)); schlauch(b, E('kupfer'), [M @ Vector((0, 0, 3.0)), M @ Vector((.5, .1, 3.3)), M @ Vector((1.0, .1, 3.1)), M @ Vector((1.9, .1, 2.4))], .09, 9, 7); b.stufe or [b.schrift(L('dunkel'), 'O2', .8, tuple(M @ zyl(r + .012, a, .0)), tuple(M.to_3x3() @ zyl(1, a, 0)), tuple(M.to_3x3() @ Vector((0, 0, 1))), dicke=.008, fett=True) for a in (PI * .75, PI * 1.75)]
def kr_t_container(b): kasten_container(b, 'orange', T(0, 0, -.25) @ Y(.07) @ X(.04), text='31')
def kr_t_blau(b): kasten_container(b, 'blau', T(0, 0, -.2) @ Y(-.1), text='12')
def kr_t_offen(b):                                                # aufgeplatzter Container: Wände aus gerissener Haut, Fracht fällt heraus
    r = random.Random(3); w, l, h = 2.4, 5.0, 2.5; M = T(0, 0, -.2) @ Y(.09); kasten_container(b, 'rot', M, (w, l, h), feld=1)
    F_ = lambda q: min(loch(q, (1.2, -1.0, 1.7), (1.4, 1.9, 1.5), .5, 2), riss(q, 1.9, -q.y, .5, 4))
    for p in ((lambda u, v: Vector((1.12, (u - .5) * 4.8, .08 + v * 2.3))), (lambda u, v: Vector((-1.12, (.5 - u) * 4.8, .08 + v * 2.3))), (lambda u, v: Vector(((u - .5) * 2.2, (v - .5) * 4.8, 2.38))), (lambda u, v: Vector(((u - .5) * 2.2, 2.42, .08 + v * 2.3)))): haut(b, L('rot'), lambda u, v, p=p: M @ p(u, v), 26, 20, lambda u, v, p=p: F_(p(u, v)), .04, E('primer'), E('blank'), False, .35, .5, (0, 0, 1.2))
    kiste(b, E('stahl'), (2.2, 4.8, .1), M @ T(0, 0, .1), .02)
    for x, y, z, c, a in ((-.4, .9, .5, 'creme', .1), (.4, 1.5, .5, 'hell', -.2), (-.3, 1.4, 1.2, 'blau', .3), (.2, -.2, .45, 'gelb', .4), (.9, -2.4, .2, 'creme', .8), (1.9, -1.4, .2, 'hell', 1.2), (.1, -3.1, .15, 'gelb', .2)): kiste(b, L(c), (.72, .72, .62), T(x, y, z) @ Zr(a) @ X(a * .2), .05); kiste(b, L('dunkel'), (.74, .1, .64), T(x, y, z) @ Zr(a) @ X(a * .2), .01)
def kr_t_tresor(b):                                               # gepanzerter Wertcontainer
    w, l, h = 2.3, 3.2, 2.2; M = T(0, 0, -.2) @ X(.09) @ Y(-.06); kiste(b, L('dunkel'), (w, l, h), M, .16, (0, 0, h / 2)); leisten(b, E('stahl'), (w, l, h), M @ T(0, 0, h / 2), .2, .04)
    for sx in (-1, 1):
        for y in (-.95, 0, .95): kiste(b, E('stahl'), (.1, .7, 1.4), M, .04, (sx * (w / 2 + .02), y, h / 2))
    kiste(b, L('grau'), (1.5, .16, 1.6), M, .06, (0, -l / 2 - .03, h / 2)); D = M @ T(0, -l / 2 - .14, h / 2) @ X(PI / 2); reif(b, E('blank'), .42, .05, D, 28, 8); [b.stab(E('blank'), D @ zyl(.0, a, 0), D @ zyl(.42, a, 0), .035, 6) for a in (0, PI / 3, 2 * PI / 3, PI, 4 * PI / 3, 5 * PI / 3)]; rolle(b, E('stahl'), .14, .12, .16, D, 18, True, .02)
    for i in range(8): b.platte(L('gelb' if i % 2 else 'schwarz'), [(-1.0 + i * .25, -.1), (-.75 + i * .25, -.1), (-.65 + i * .25 if i < 7 else 1.0, .1), (-.9 + i * .25 if i else -1.0, .1)], .02, tuple((M @ Vector((0, -l / 2 - .125, h - .3)))), (PI / 2, 0, 0), fase=0)
def kr_t_platte(b):                                               # großes Rumpfstück, steckt schräg im Boden
    r = random.Random(12); K = T(0, 0, 1.2) @ X(.55) @ Zr(.2); F_ = lambda q: min(riss(q, 2.6, q.x, .7, 3), riss(q, 2.6, -q.x, .7, 6), riss(q, 2.0, q.y, .6, 9), riss(q, 2.2, -q.y, .6, 1)); g = lambda u, v, d=0: Vector(((u - .5) * 6.4, (v - .5) * 5.0, d + .5 - .055 * ((u - .5) * 6.4) ** 2 + .1 * rausch((u * 3, v * 3, 0), 1, 4)))
    haut(b, E('dunkel'), lambda u, v: K @ g(u, v), 40, 30, lambda u, v: F_(g(u, v)), .05, E('primer'), E('blank'), False, .3, .5, tuple(K @ Vector((0, 0, -9))))
    for i in range(4):
        for k in range(3): u0, v0 = i / 4 + .008, k / 3 + .008; c = r.choice(FARBE) if k != 1 else 'rot'; haut(b, L(c), lambda u, v, u0=u0, v0=v0: K @ g(u0 + u * .234, v0 + v * .317, .06), 9, 9, lambda u, v, u0=u0, v0=v0: F_(g(u0 + u * .234, v0 + v * .317)) - .12, .035, E('stahl'), E('blank'), False, .4, .5, tuple(K @ Vector((0, 0, -9))))
    for x in (-1.8, -.6, .6, 1.8): b.stab(E('primer'), K @ Vector((x, -1.7, .28 - .055 * x * x)), K @ Vector((x, 1.6, .28 - .055 * x * x)), .09, 6)
    for y in (-1.2, 0, 1.2): b.stab(E('primer'), K @ Vector((-2.1, y, .0)), K @ Vector((2.1, y, .0)), .07, 6)
    bueschel(b, r, K @ Vector((1.6, 1.4, .1)), (.3, .2, -.6), 1.4, 6, .026)
def kr_t_kran(b):                                                 # abgeknickter Ladekran
    r = random.Random(5); rolle(b, L('gelb'), .95, .8, 1.0, T(0, 0, .3), 28, True, .08); kiste(b, L('gelb'), (1.5, 1.7, 1.3), T(0, 0, 1.3) @ Zr(.3), .14); kiste(b, 'w_solar.glas', (.05, .9, .6), T(.72, .22, 1.5) @ Zr(.3), .02)
    fachwerk(b, E('gelb'), (0, -.4, 1.6), (.6, -3.6, 2.7), .8, .06, 6); fachwerk(b, E('gelb'), (.65, -3.7, 2.7), (2.0, -5.0, .3), .6, .05, 5); schlauch(b, E('schwarz'), [(.2, -.6, 2.2), (.6, -2.6, 2.9), (1.4, -3.9, 2.4), (2.1, -4.6, 1.0), (2.3, -4.7, .1)], .04, 6, 7)
    rolle(b, E('dunkel'), .35, .35, .8, T(-.2, .5, 2.1) @ Y(PI / 2), 20, True, .05); b.stab(E('blank'), (.0, -.7, 1.2), (.35, -2.2, 1.95), .1, 10); b.stab(E('dunkel'), (.0, -.7, 1.2), (.2, -1.5, 1.6), .15, 10); bueschel(b, r, (-.6, .6, 1.2), (-1, .4, -.2), 1.2, 6, .026)
def kr_t_mast(b):                                                 # Funkmast mit Schüssel, umgestürzt
    r = random.Random(6); fachwerk(b, E('alu'), (0, 3.0, .35), (.4, -3.0, 1.0), .7, .05, 9); schuessel(b, L('weiss'), 1.5, .42, T(.6, -2.6, 1.3) @ X(.9) @ Y(.35), 3, 40); kiste(b, L('hell'), (1.0, 1.3, .8), T(-.1, 2.9, .4) @ Zr(.2), .08); kiste(b, L('orange'), (.6, .6, .5), T(-.7, .4, .2) @ Zr(.7), .05); b.stab(E('stahl'), (.2, .6, .9), (1.3, .2, 2.0), .05, 6); bueschel(b, r, (-.1, 3.5, .6), (0, 1, .1), 1.3, 7, .026)
teil_d = russ([((0, 0, 3.4), 2.6, .5), ((1.0, 2.2, 0), 1.6, .55)], .62, 31, .7)

# ---------- Funde ----------
def kr_f_schreiber(b):                                            # Flugschreiber: 0,62 breit
    kiste(b, L('orange'), (.62, .36, .3), T(0, 0, .17), .035); rolle(b, L('orange'), .13, .13, .3, T(.16, 0, .4), 24, True, .025); kiste(b, L('schwarz'), (.625, .365, .05), T(0, 0, .1), .005)
    for x in (-.24, -.02): b.stab(E('stahl'), (x, 0, .32), (x, 0, .42), .012, 6)
    b.stab(E('stahl'), (-.24, 0, .42), (-.02, 0, .42), .016, 6); kiste(b, 'leucht_rot', (.05, .05, .05), T(-.27, -.12, .34), .01); b.schrift(L('weiss'), 'KORMORAN', .075, (0, -.185, .2), (0, -1, 0), (1, 0, 0), dicke=.003, fett=True)
    for x in (-.29, .29):
        for z in (.05, .29): b.kugel(E('blank'), .014, (x, -.18, z), seg=8)
def kr_f_glocke(b):                                               # Schiffsglocke am Halter: 0,5 hoch
    dreh(b, E('gold'), [(.215, .0), (.2, .02), (.165, .08), (.14, .16), (.13, .25), (.11, .31), (.05, .34), (.005, .345)], T(0, 0, .1), 40); dreh(b, E('gold2'), [(.005, .33), (.1, .3), (.12, .24), (.13, .16), (.155, .08), (.205, .0)], T(0, 0, .1), 40); reif(b, E('gold'), .16, .008, T(0, 0, .2), 40, 6); reif(b, E('gold'), .142, .006, T(0, 0, .27), 40, 6)
    b.kugel(E('dunkel'), .035, (0, 0, .11), seg=12); b.stab(E('dunkel'), (0, 0, .12), (0, 0, .4), .01, 6); reif(b, E('gold'), .03, .01, T(0, 0, .47) @ X(PI / 2), 16, 6)
    kiste(b, L('hitze'), (.56, .16, .05), T(0, 0, .025), .012); [b.stab(E('bronze'), (s * .25, 0, .03), (s * .25, 0, .5), .018, 8) for s in (-1, 1)]; b.stab(E('bronze'), (-.27, 0, .5), (.27, 0, .5), .02, 8)
def kr_f_katze(b):                                                # goldene Winkekatze: 0,5 hoch, schaut nach −y
    g, w, d = E('gold'), L('weiss'), L('schwarz'); b.kugel(g, .17, (0, 0, .17), seg=28, scale=(1, .86, 1.05)); b.kugel(g, .145, (0, -.02, .4), seg=28, scale=(1.12, .9, .92)); rolle(b, L('rot'), .15, .15, .035, T(0, 0, .03), 28, True, .01)
    for s in (-1, 1): M = T(s * .095, -.01, .5) @ Y(s * .3); rolle(b, g, .055, .004, .11, M, 14, True); rolle(b, L('rot'), .03, .002, .07, M @ T(0, -.03, -.005), 10, True); b.kugel(d, .017, (s * .055, -.142, .42), seg=10, scale=(1, .5, 1.3)); b.kugel(g, .05, (s * .09, -.1, .06), seg=14, scale=(1, 1.3, .8)); [b.stab(d, (s * .06, -.143, .385 - k * .014), (s * .15, -.13, .39 - k * .022), .0025, 4) for k in range(3)]
    b.kugel(w, .05, (0, -.115, .375), seg=14, scale=(1.2, .6, .8)); b.kugel(L('rot'), .012, (0, -.148, .392), seg=8); reif(b, L('rot'), .12, .016, T(0, -.01, .3), 28, 6); b.kugel(E('gold2'), .03, (0, -.135, .285), seg=14)
    b.kugel(g, .05, (.13, -.08, .2), seg=14, scale=(.8, 1, 1.5)); rolle(b, E('gold2'), .06, .06, .012, T(-.01, -.155, .17) @ X(PI / 2), 22, True, .003)
def kr_f_pfote(b): b.stab(E('gold'), (0, 0, 0), (0, -.02, .15), .036, 14); b.kugel(E('gold'), .046, (0, -.03, .17), seg=16); [b.kugel(L('rot'), .011, (x, -.074, .185 + abs(x) * -.3), seg=8) for x in (-.02, 0, .02)]
fund_d = russ([], .3, 3, 2.0)

GROSS = dict(abstand=1.8, proben=36); KLEIN = dict(stufen=(0,), abstand=.12)
TEILE = [('kr_mitte', kr_mitte, mitte_d, GROSS), ('kr_heck', kr_heck, heck_d, GROSS), ('kr_bug', kr_bug, bug_d, GROSS)] + [(n, f, teil_d, {}) for n, f in (('kr_t_triebwerk', kr_t_triebwerk), ('kr_t_tank', kr_t_tank), ('kr_t_container', kr_t_container), ('kr_t_blau', kr_t_blau), ('kr_t_offen', kr_t_offen), ('kr_t_tresor', kr_t_tresor), ('kr_t_platte', kr_t_platte), ('kr_t_kran', kr_t_kran), ('kr_t_mast', kr_t_mast))] + [(n, f, fund_d, KLEIN) for n, f in (('kr_f_schreiber', kr_f_schreiber), ('kr_f_glocke', kr_f_glocke), ('kr_f_katze', kr_f_katze), ('kr_f_pfote', kr_f_pfote))]
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; nur = [x for x in os.environ.get('NUR', '').split(',') if x]; B.leeren(); alle = []
    for name, fn, d, opt in TEILE:
        if name not in nur if nur else name.startswith('kr_f_') != ('funde' in os.path.basename(ziel)): continue
        alle += bauen_stufen(name, fn, d, **opt)
    B.exportieren(ziel, alle); packen(ziel); print('Datei %.2f MB' % (os.path.getsize(ziel) / 1e6))
