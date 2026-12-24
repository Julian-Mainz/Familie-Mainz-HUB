# Astro räumt auf – Handelsstation über dem Mond (Teil 13, T13-7): ein Handelsschiff, das vor Anker liegt und zum Markt geworden ist.
# Aufruf: NUR=A blender -b -P Astro/werkstatt/handelsstation.py -- Astro/modelle/handel.glb          (Station von außen, drei Detailstufen)
#         NUR=HG blender -b -P Astro/werkstatt/handelsstation.py -- Astro/modelle/handel-halle.glb   (Markthalle von innen und Händler Groschen, lädt erst in der Nähe)
#         ENTWURF=1 baut nur die nahe Stufe mit wenig Schatten.
# Aufbau: Rumpf mit Containern in den Seiten, darauf ein Holzdeck. In der Mitte die Markthalle mit gläsernem Tonnendach, dahinter und daneben drei Masten mit Fächersegeln
# (Solarsegel), am Heck drei Kugeltanks für Helium-3. Vorn liegt der Landeplatz, ein roter Teppich führt in die Halle.
# Achsen wie im Spiel: +z vorn (Landeplatz), +x Bug, y = 0 Oberkante Deck. Maße in Metern, die wichtigsten stehen noch einmal in js/daten/handelsort.js.
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bausteine as B, schiffbau as S, innenausbau as I
from mathutils import Matrix, Vector
from innenausbau import WARM, KALT, BERNSTEIN
from werftteile import setzen, platte, an_wand, wandtafel, kiste, rost, DB, DD
import werftteile; werftteile.KISTENMARKE[0] = 'HM'
PI = math.pi; LIEGE = (-PI / 2, 0, 0); QUER = (0, PI / 2, 0)
CR, WE, MS, D, M = 'haut_creme', 'haut_wein', 'metall_messing', 'haut_dunkel', 'haut_mittel'
SE, SH, HO, HD, TE = 'stoff_segel', 'stoff_segelhell', 'stoff_holz', 'stoff_holzdunkel', 'stoff_teppich'
FE = 'leucht_fenster'; LA, BE, LI, HE, MB = 'leucht_laterne', 'leucht_bernstein', 'leucht_licht', 'leucht_helium', 'metall_blank'
CW, CS, CO, CP, CH = 'container_wein', 'container_senf', 'container_rost', 'container_petrol', 'container_hell'
B.MATERIALIEN.update({
    CR: ((.470, .405, .300), .50, .12, None, 0), WE: ((.120, .011, .017), .46, .12, None, 0), MS: ((.600, .370, .115), .32, .85, None, 0),
    SE: ((.200, .015, .020), .88, 0, None, 0), SH: ((.560, .470, .330), .90, 0, None, 0), HD: ((.075, .040, .022), .60, 0, None, 0), TE: ((.170, .010, .016), .95, 0, None, 0),
    CW: ((.150, .016, .022), .48, .15, None, 0), CS: ((.500, .300, .045), .48, .12, None, 0), CO: ((.420, .130, .040), .50, .15, None, 0),
    'boden_markt': ((.215, .185, .150), .42, .08, None, 0), 'boden_markt_dunkel': ((.060, .045, .040), .38, .10, None, 0),
    'metall_kupfer': ((.560, .235, .110), .34, .85, None, 0), 'metall_titan': ((.360, .390, .470), .32, .85, None, 0), 'metall_platin': ((.740, .750, .770), .24, .90, None, 0), 'metall_eisen': ((.200, .190, .185), .50, .75, None, 0),
    LA: ((0, 0, 0), 1, 0, (1.0, .60, .24), 2.2), 'leucht_fenster': ((0, 0, 0), 1, 0, (1.0, .56, .24), .7), HE: ((0, 0, 0), 1, 0, (.22, .66, 1.0), 2.2),
})
V3 = Vector
# ---------- Umriss ----------
DECK = [(-66, 11), (-60, 19), (-48, 24), (44, 24), (58, 20), (70, 11.5), (80, 1.6)]          # x, halbe Breite
def hw(x):
    for (x0, w0), (x1, w1) in zip(DECK, DECK[1:]):
        if x0 <= x <= x1: return w0 + (w1 - w0) * (x - x0) / (x1 - x0)
    return 0
def tief(x): return 1 - .62 * max(0, (x - 40) / 40) ** 1.5 - .45 * max(0, (-46 - x) / 20) ** 1.5       # Kiel läuft zu Bug und Heck hoch
STUFEN = [(-.5, 1.0), (-4.2, 1.0), (-9.6, .985), (-15.2, .90), (-20, .66), (-24.6, .30), (-26, .04)]
BUCHT = (-46, 42)                                                       # hier stehen die Container in den Seiten
LANDE = (0, 54, 72, 46); GAST = (62, 50, 34, 34)                        # Mitte x, z, Breite, Tiefe
HALLE = dict(w=20, z0=-22, z1=12, wand=6, dach=13)                      # halbe Breite, hinten, vorn, Höhe der Seitenwand, Stich des Bogens
MASTEN = [(-37, -8, 40, 25, -.20, -1), (37, -8, 40, 25, .20, 1), (4, -28.5, 60, 31, 0, 1)]              # x, z, Höhe, Breite des Segels, Drehung, Seite

def netz(b, mat, reihen):
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in reihen]
    for r, q in zip(V, V[1:]):
        for i in range(len(r) - 1):
            if len({r[i], r[i + 1], q[i + 1], q[i]}) == 4: bm.faces.new((r[i], r[i + 1], q[i + 1], q[i]))
    b._rein(mat, bm)
def feld(b, mat, P, dick=.22, luft=.05, fase=.06, raster=3.2):          # Hüllplatte, von außen gegen den Uhrzeigersinn; fern nur eine Fläche
    if b.stufe: I.flaeche(b, mat, P, raster=8 if b.stufe == 1 else 30, hoch=dick * .8)
    else: I.feld(b, mat, P, dick=dick, luft=luft, fase=fase, raster=raster)

# ---------- Rumpf ----------
def rumpf(b):
    xs = [-66, -60, -54, -48, -46] + [-46 + 88 * i / 8 for i in range(1, 9)] + [48, 54, 60, 66, 72, 80]
    Q = lambda x, k, s, ein=0: V3((x, STUFEN[k][0] * tief(x) if k > 1 else STUFEN[k][0] * (1 if x < 70 else 1), s * max(.05, hw(x) * STUFEN[k][1] - ein)))
    for s in (-1, 1):
        # dunkler Kern hinter den Platten; in der Bucht 5 m tiefer
        for x0, x1 in zip(xs, xs[1:]):
            bucht = BUCHT[0] <= x0 and x1 <= BUCHT[1]
            for k in range(6):
                e = 5.2 if bucht and k in (1, 2) else 0; netz(b, D, [[Q(x0, k, s, e), Q(x1, k, s, e)], [Q(x0, k + 1, s, e), Q(x1, k + 1, s, e)]])
        for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
            bucht = BUCHT[0] <= x0 and x1 <= BUCHT[1]
            for k in range(6):
                if bucht and k in (1, 2): continue
                n = 1 if x1 - x0 < 7 or b.stufe else 2
                for j in range(n):
                    a, c = x0 + (x1 - x0) * j / n, x0 + (x1 - x0) * (j + 1) / n; m = WE if k == 0 else CR if (i * 3 + k * 5 + j) % 7 else M
                    P = [Q(a, k + 1, s), Q(c, k + 1, s), Q(c, k, s), Q(a, k, s)]; feld(b, m, P if s > 0 else [P[1], P[0], P[3], P[2]])
            p, q = Q(x0, 0, s), Q(x1, 0, s)
            for y, r, m in ((.12, .16, MS), (-3.9, .13, MS)): b.stab(m, p + V3((0, y, s * .2)), q + V3((0, y, s * .2)), r, 8)
            b.stab(BE, p + V3((0, -.55, s * .3)), q + V3((0, -.55, s * .3)), .05 if not b.stufe else .09, 6)
        # Boden und Decke der Containerbucht
        for y, dy in ((-4.4, .5), (-15.0, .6)): b.kasten(D, (BUCHT[1] - BUCHT[0], dy, 5.6), ((BUCHT[0] + BUCHT[1]) / 2, y, s * 21), fase=.05)
        container_bucht(b, s)
        # Schriftzug am Bug, Bullaugen in den Endstücken
        for x in (-63, -60, -57, -54, -51, 46, 49.5, 53, 56.5, 60, 63.5):
            n = V3((-(hw(x + 1) - hw(x - 1)) / 2, 0, s)).normalized(); c = V3((x, -7.2, s * (hw(x) * .99 + .22))); q = V3((0, 0, 1)).rotation_difference(n).to_euler()
            b.zylinder(MS, .75, .75, .18, c, q, 20, fase=.04); b.zylinder(LA, .55, .55, .2, c + n * .03, q, 18)
    # Heck geschlossen, Bugsteven mit Laterne
    netz(b, D, [[Q(-66, k, -1), Q(-66, k, 1)] for k in range(7)]); [feld(b, CR if k else WE, [Q(-66, k + 1, -1), Q(-66, k + 1, 1), Q(-66, k, 1), Q(-66, k, -1)]) for k in range(6)]
    for i in range(3 if b.stufe < 2 else 0): b.zylinder('metall_dunkel', 1.9, 2.5, 3, (-67.4, -7.5, (i - 1) * 6), (0, -PI / 2, 0), 28, fase=.1); b.ring(MS, 2.5, .14, (-68.9, -7.5, (i - 1) * 6), QUER, 32, 8); b.zylinder(LA, 1.4, 1.4, .1, (-68.6, -7.5, (i - 1) * 6), QUER, 22)
    st = [V3((79, -10, 0)), V3((82.5, -4, 0)), V3((84.5, 2, 0)), V3((84, 8, 0)), V3((80.5, 11.5, 0)), V3((77.5, 10.6, 0))]
    for i, (p, q) in enumerate(zip(st, st[1:])): S.traeger(b, WE, p, q, (2.2 - i * .28, 1.7 - i * .2), (1.92 - i * .28, 1.5 - i * .2), quer=(0, 0, 1), fase=.12); b.kasten(MS, (1.9 - i * .15, .22, 2.4 - i * .28), q, (0, 0, -.5 + i * .55), fase=.04)
    laterne(b, (77.4, 8.2, 0), 1.25)
    S.traeger(b, MS, (-44, -26.2, 0), (44, -26.2, 0), (1.4, .7), fase=.1)
    for x in (-30, 0, 30):                                              # Anker: hängende Masten unter dem Kiel mit Antennen und Radiatoren
        b.zylinder(D, .7, .45, 12 if x else 20, (x, -32 if x else -36, 0), LIEGE, 14); b.kugel(LA if not x else 'leucht_rot', .5, (x, -38.2 if x else -46.2, 0), seg=12)
        if not x:
            for a in range(4): w = a * PI / 2 + PI / 4; d = V3((math.sin(w), 0, math.cos(w))); q = V3((d.z, 0, -d.x)); S.traeger(b, CR, d * 1.4 + V3((0, -39, 0)), d * 13 + V3((0, -37.5, 0)), (.14, 6), (.14, 3.4), quer=q, fase=.02); [b.stab(MS if k % 2 else BE, d * (1.4 + k * 1.45) + V3((0, -41.8 + k * .32, 0)) + q * .12, d * (1.4 + k * 1.45) + V3((0, -36.2 - k * .06, 0)) + q * .12, .07, 6) for k in range(9)]; b.stab(MS, d * .4 + V3((0, -42, 0)), d * 13 + V3((0, -39.2, 0)), .12, 8)
FARBEN = [CW, CP, CS, CH, CO, CR, CP, CW, CH, CO]
def container(b, m, x, y, z, s, nr, frei=False):                        # 6,3 × 2,9 × 4,6 m, Längsseite nach außen; frei = steht an Deck: auch Rückseite und Enden sind gerippt
    L, H, T = 6.2, 2.85, 4.6; b.kasten(m, (L - .2, H - .2, T - .1), (x, y, z), fase=.03)
    if b.stufe > 1: return
    a = z + s * T / 2
    for sx in (-1, 1): b.kasten(D if b.stufe else m, (.2, H, .22), (x + sx * (L / 2 - .1), y, a), fase=.03)
    for sy in (-1, 1): b.kasten(m, (L, .2, .22), (x, y + sy * (H / 2 - .1), a), fase=.03)
    if b.stufe: return
    for i in range(13): b.kasten(m, (.2, H - .5, .13), (x - L / 2 + .45 + i * .442, y, a - .02), fase=0)
    if frei:
        h = z - s * T / 2
        for sy in (-1, 1): b.kasten(m, (L, .2, .22), (x, y + sy * (H / 2 - .1), h), fase=.03); [b.kasten(m, (.22, .2, T), (x + sx * L / 2, y + sy * (H / 2 - .1), z), fase=.03) for sx in (-1, 1)]
        for sx in (-1, 1): b.kasten(D, (.2, H, .22), (x + sx * (L / 2 - .1), y, h), fase=.03)
        for i in range(13): b.kasten(m, (.2, H - .5, .13), (x - L / 2 + .45 + i * .442, y, h + s * .02), fase=0)
        for i in range(9): [b.kasten(m, (.13, H - .5, .2), (x + sx * (L / 2 - .08), y, z + (i - 4) * .47), fase=0) for sx in (-1, 1)]
    for sx in (-1, 1):
        for sy in (-1, 1): b.kasten(MB, (.26, .26, .28), (x + sx * (L / 2 - .13), y + sy * (H / 2 - .13), a), fase=.05)
    if nr % 3 == 0: b.kasten(D, (2.3, .8, .06), (x + .8, y + .5, a + .06), fase=.01); b.schrift(SH, ['ERZ', 'BARREN', 'HE-3', 'TEE', 'TEILE', 'GLAS'][nr // 3 % 6], .55, (x + .8, y + .5, a + .1), (0, 0, s), (s, 0, 0), fett=True)
def container_bucht(b, s):
    r = random.Random(5 + s); n = 13; dx = (BUCHT[1] - BUCHT[0]) / n
    for i in range(n):
        x = BUCHT[0] + (i + .5) * dx
        for j in range(3):
            nr = i * 3 + j
            if r.random() < .09:                                        # leerer Platz mit Licht
                b.kasten(LA, (2.2, .12, .2), (x, -5.4 - j * 3.3 + .9, s * 19.4), fase=0); continue
            container(b, FARBEN[(i * 7 + j * 3 + (2 if s > 0 else 5) + r.randint(0, 1)) % 10], x, -6.35 - j * 3.3, s * (20.8 - (.35 if j == 2 else 0)), s, nr + (1 if s > 0 else 0))
    for i in range(n + 1):
        x = BUCHT[0] + i * dx
        if b.stufe < 2: S.traeger(b, D, (x, -4.4, s * 23.4), (x, -15.2, s * 22.4), (.34, .5), quer=(1, 0, 0), fase=.05)
        if i % 3 == 0: S.traeger(b, WE, (x, -4.0, s * 24.0), (x, -15.6, s * 22.6), (.9, .7), quer=(1, 0, 0), fase=.1); b.kasten(BE, (.12, 7, .08), (x, -9.8, s * 23.75), (s * .12, 0, 0), fase=0)
    if not b.stufe:
        for j in (1, 2): b.stab(MB, (BUCHT[0], -4.75 - j * 3.3 + .1, s * 23.35), (BUCHT[1], -4.75 - j * 3.3 + .1, s * 23.35), .06, 6)

# ---------- Laterne: Glut im Messingkäfig ----------
def laterne(b, p, r=.5, kette=0.0):
    p = V3(p); n = 6 if r < .8 else 8
    b.kugel(LA, r * .74, p, seg=14, scale=(1, 1.12, 1))
    if b.stufe > 1: return
    b.zylinder(MS, r * .62, r * .3, r * .28, p + V3((0, r * .98, 0)), LIEGE, 12, fase=.01); b.zylinder(MS, r * .3, r * .6, r * .24, p - V3((0, r * .94, 0)), LIEGE, 12, fase=.01)
    if b.stufe: return
    for i in range(n):
        a = 2 * PI * i / n; q = [p + V3((math.sin(a) * r * k, r * y, math.cos(a) * r * k)) for y, k in ((.86, .5), (.45, .9), (0, 1.0), (-.45, .9), (-.86, .5))]; [b.stab(MS, u, v, r * .035, 5) for u, v in zip(q, q[1:])]
    b.ring(MS, r * 1.0, r * .035, p, LIEGE, 24, 5); b.kugel(MS, r * .12, p - V3((0, r * 1.12, 0)), seg=8)
    if kette: b.stab(D, p + V3((0, r * 1.1, 0)), p + V3((0, r * 1.1 + kette, 0)), .018, 5)

# ---------- Fächersegel ----------
def segel(b, x, z, hoch, breit, gier, seite):
    L = Matrix.Translation(V3((x, 0, z))) @ Matrix.Rotation(gier, 4, 'Y'); n = 7; y0 = 9 if hoch < 50 else 21; ob = hoch - 3; P = []
    for i in range(n + 1):                                              # Latten: unten fast waagerecht, oben steil wie ein Fächer
        t = i / n; w = .04 + .92 * t ** 1.25; l = breit * (1.0 - .10 * t ** 2); a = V3((0, y0 + (ob - y0) * t * .66, 0)); d = V3((seite * math.cos(w), math.sin(w), 0)); P.append((a - d * breit * .17 * (1 - t * .6), a + d * l, d))
    bauch = breit * .05
    for i in range(n):
        (a0, c0, _), (a1, c1, _) = P[i], P[i + 1]; nu, nv = ((14, 5), (8, 2), (4, 1))[b.stufe]; m = SH if i in (2,) else SE
        reihen = [[L @ (a0.lerp(c0, u / nu).lerp(a1.lerp(c1, u / nu), v / nv) + V3((0, 0, bauch * (.35 + .65 * math.sin(PI * (.1 + .75 * u / nu))) * math.sin(PI * v / nv) + math.sin(u * 1.9 + i) * .05))) for u in range(nu + 1)] for v in range(nv + 1)]; netz(b, m, reihen)
        if not b.stufe:                                                 # Solarstreifen und Naht
            for u in (.24, .5, .76): q = [L @ (a0.lerp(c0, u).lerp(a1.lerp(c1, u), v / 5) + V3((0, 0, bauch * (.35 + .65 * math.sin(PI * (.1 + .75 * u))) * math.sin(PI * v / 5) + .07))) for v in range(6)]; [b.stab(MS, e, f, .035, 5) for e, f in zip(q, q[1:])]
    for i, (a, c, d) in enumerate(P):
        b.stab(MS if i % 2 == 0 else HD, L @ a, L @ c, .24 if i in (0, n) else .17, 10); o = V3((0, 0, .26)); b.stab(BE, L @ (a.lerp(c, .06) + o), L @ (a.lerp(c, .97) + o), .05 if not b.stufe else .09, 6)
        if i % 2 == 0: laterne(b, L @ (c + d * .5 - V3((0, 1.0, 0))), .62)
        if i < n and not b.stufe: b.stab(D, L @ (c + V3((0, 0, .1))), L @ V3((seite * 2.0, 1.6, .8)), .028, 5)
    r = .95 if hoch > 50 else .75
    b.drehkoerper(WE, [(r * 1.5, 0), (r * 1.5, 1.6), (r * 1.05, 2.4), (r, hoch * .5), (r * .66, hoch - 1), (r * .3, hoch)], (x, 0, z), LIEGE, 24, True)
    for k in range(1, 7): q = r * (1.06 - .36 * max(0, k / 6 - .4)); b.zylinder(MS, q, q, .45, (x, k * hoch / 6.6, z), LIEGE, 22, fase=.06)
    b.zylinder(MS, r * 1.75, r * 1.65, .5, (x, .25, z), LIEGE, 24, fase=.08); b.zylinder(D, r * 1.7, r * 1.7, .5, (x, y0 - 1.2, z), LIEGE, 18, fase=.08); laterne(b, (x, hoch + 1.5, z), 1.3 if hoch > 50 else 1.0); b.stab(MS, (x, hoch + 2.6, z), (x, hoch + 6.5, z), .07, 6); b.kugel('leucht_rot', .22, (x, hoch + 6.6, z), seg=10)

# ---------- Deck: Planken, Teppich, Reling, Landeplätze ----------
def planke(b, x, z, w, l, k):
    if b.stufe: return
    platte(b, HO if k % 5 else HD, l, w, x, z, .02, .012)
def deck(b):
    b.platte(D, [(x, -w) for x, w in DECK] + [(x, w) for x, w in reversed(DECK)], .5, (0, -.28, 0), LIEGE, fase=.05)
    r = random.Random(3); h = HALLE
    if b.stufe:
        b.platte(HO, [(x, -w + 1.0) for x, w in DECK[:-1]] + [(x, w - 1.0) for x, w in reversed(DECK[:-1])], .08, (0, -.02, 0), LIEGE, fase=0)
    z = -23.4
    while z < 23.4 and not b.stufe:
        x = -65 + r.random() * 3
        while x < 76:
            l = 3.2 + r.random() * 2.2; e = max(abs(z), 0) + .9
            if hw(x) > e and hw(x + l) > e and not (x > -h['w'] and x + l < h['w'] and h['z0'] < z < h['z1']): planke(b, x + l / 2, z, .43, l - .03, r.randint(0, 99))
            x += l
        z += .46
    # Reling: Messing und dunkles Holz, vorn offen zu den Stegen
    for s in (-1, 1):
        for (x0, w0), (x1, w1) in zip(DECK, DECK[1:]):
            n = max(1, round((x1 - x0) / 3))
            for i in range(n):
                a, c = (x0 + (x1 - x0) * k / n for k in (i, i + 1)); p, q = V3((a, 0, s * (hw(a) - .55))), V3((c, 0, s * (hw(c) - .55)))
                if s > 0 and (-9.2 < (a + c) / 2 < 9.2 or 47 < (a + c) / 2 < 55): continue
                b.stab(HO, p + V3((0, 1.1, 0)), q + V3((0, 1.1, 0)), .07, 10); [b.stab(MS, p + V3((0, y, 0)), q + V3((0, y, 0)), .025, 6) for y in (.35, .7)]
                if not b.stufe: b.zylinder(MS, .07, .05, 1.08, p + V3((0, .54, 0)), LIEGE, 10); b.kugel(MS, .09, p + V3((0, 1.17, 0)), seg=10)
    teppich(b, 0, 11.8, 32, 5.0)
    # Laternenpfähle am Teppich und auf dem Deck
    for x, z in [(s * 4.4, q) for s in (-1, 1) for q in (17.5, 24.4)] + [(-30, 19), (30, 19), (-52, 14), (52, 14), (-52, -14), (54, -12), (66, 0)]: pfahl(b, x, z)
def teppich(b, x, z0, z1, w):
    b.kasten(TE, (w, .03, z1 - z0), (x, .045, (z0 + z1) / 2), fase=.01)
    for s in (-1, 1): b.kasten(MS, (.12, .035, z1 - z0), (x + s * (w / 2 - .28), .047, (z0 + z1) / 2), fase=0); b.kasten(SH, (.05, .034, z1 - z0), (x + s * (w / 2 - .5), .047, (z0 + z1) / 2), fase=0)
def pfahl(b, x, z, h=4.4):
    s = -1 if x > 0 else 1
    b.zylinder(MS, .24, .18, .3, (x, .15, z), LIEGE, 16, fase=.03); b.zylinder(HD, .085, .07, h, (x, h / 2, z), LIEGE, 12); [b.zylinder(MS, .11, .11, .12, (x, y, z), LIEGE, 12, fase=.02) for y in (1.1, h - .7)]
    q = [V3((x, h, z)), V3((x + s * .3, h + .42, z)), V3((x + s * .75, h + .5, z)), V3((x + s * 1.05, h + .25, z))]; [b.stab(MS, a, c, .045, 8) for a, c in zip(q, q[1:])]; laterne(b, q[-1] - V3((0, .62, 0)), .36, .22)
def lande(b, x, z, w, t, name, gross):
    e = 6; R = [(x - w / 2, z - t / 2 + e), (x - w / 2 + e, z - t / 2), (x + w / 2 - e, z - t / 2), (x + w / 2, z - t / 2 + e), (x + w / 2, z + t / 2 - e), (x + w / 2 - e, z + t / 2), (x - w / 2 + e, z + t / 2), (x - w / 2, z + t / 2 - e)]
    um = [(a, -c) for a, c in R]; b.platte(D, um, 1.9, (0, -.98, 0), LIEGE, fase=.2); m = V3((x, 0, z))
    for (xa, za), (xc, zc) in zip(R, R[1:] + R[:1]):
        p, q = V3((xa, 0, za)), V3((xc, 0, zc)); n = V3((q.z - p.z, 0, p.x - q.x)).normalized(); n = n if n.dot((p + q) / 2 - m) > 0 else -n; k = max(1, round((q - p).length / 6)) if not b.stufe else 1
        for i in range(k): a, c = p.lerp(q, i / k), p.lerp(q, (i + 1) / k); S.tafel(b, WE if (i + int(xa)) % 3 else CR, [a + V3((0, -1.8, 0)), c + V3((0, -1.8, 0)), c + V3((0, -.22, 0)), a + V3((0, -.22, 0))], n, .22, .04, 0, .05)
        b.stab(MS, p + n * .15 + V3((0, -.05, 0)), q + n * .15 + V3((0, -.05, 0)), .12, 8); b.stab(BE, p - n * .9 + V3((0, .05, 0)), q - n * .9 + V3((0, .05, 0)), .05 if not b.stufe else .1, 6)
        if not b.stufe:
            for i in range(k): c = p.lerp(q, (i + .5) / k) - n * .9; b.kasten(D, (.5, .1, .5), c + V3((0, .04, 0)), (0, math.atan2(n.x, n.z), 0), fase=.03); b.kasten(LA, (.24, .08, .24), c + V3((0, .09, 0)), (0, math.atan2(n.x, n.z), 0), fase=0)
    if b.stufe < 2:                                                     # Stahlplatten
        nx, nz = round(w / 3), round(t / 3); ax, az = w / nx, t / nz
        for i in range(nx):
            for j in range(nz):
                cx, cz = x - w / 2 + (i + .5) * ax, z - t / 2 + (j + .5) * az
                if abs(cx - x) / (w / 2) * (w / 2) + abs(cz - z) > w / 2 + t / 2 - e - 1.8 or abs(cx - x) > w / 2 - 1.2 or abs(cz - z) > t / 2 - 1.2: continue
                platte(b, DD if (i * 5 + j * 3) % 7 == 0 else DB, ax - .05, az - .05, cx, cz)
    # Unterseite: Rost aus Trägern, vorn hochgezogene Konsolen, Lichtband
    for i in range(1, round(w / 9)): b.kasten(M if i % 2 else WE, (.9, 1.5, t - 3), (x - w / 2 + i * w / round(w / 9), -2.5, z), fase=.12)
    for i in range(1, round(t / 11) + 1): b.kasten(D, (w - 4, 1.0, .8), (x, -2.3, z - t / 2 + (i - .5) * t / round(t / 11)), fase=.08)
    S.traeger(b, WE, (x, -8.5 if gross else -5, z - t / 2 - 4), (x, -2.8, z + t * .25), (6, 2.2), (2.6, 1.0), fase=.25); S.traeger(b, MS, (x, -9.7 if gross else -6.2, z - t / 2 - 4), (x, -3.4, z + t * .25), (1.0, .35), fase=.06)
    # Zeichen: Ring aus zwei Linien, Waage in der Mitte, Name
    k = 13 if gross else 9.5
    for r_, wd, mt in ((k, .35, MS), (k - .9, .12, SH)): b.drehkoerper(mt, [(r_ - wd / 2, 0), (r_ + wd / 2, 0), (r_ + wd / 2, .02), (r_ - wd / 2, .02)], (x, .028, z), LIEGE, 96)
    if not b.stufe:
        for a in range(8): g = a * PI / 4 + PI / 8; b.kasten(WE, (.5, .02, 2.2), (x + math.sin(g) * (k + 1.7), .032, z + math.cos(g) * (k + 1.7)), (0, g, 0), fase=0)
        waage(b, Matrix.Translation(V3((x, .035, z))) @ Matrix.Rotation(-PI / 2, 4, 'X'), k * .5, SH, .02)
    b.schrift(SH, name, 2.4 if gross else 1.7, (x, .045, z + t / 2 - (3.6 if gross else 2.6)), (0, 1, 0), (1, 0, 0), fett=True)
    for sx in (-1, 1):
        for sz in (-1, 1): scheinwerfer(b, x + sx * (w / 2 - 1.7), z + sz * (t / 2 - 7.4), V3((x, 0, z)))
def scheinwerfer(b, x, z, ziel):
    p = V3((x, 0, z)); d = (ziel - p).normalized(); g = math.atan2(d.x, d.z)
    b.zylinder(MS, .5, .4, .5, (x, .25, z), LIEGE, 16, fase=.05); b.zylinder(WE, .2, .14, 6.4, (x, 3.6, z), LIEGE, 12); [b.zylinder(MS, .22, .22, .2, (x, y, z), LIEGE, 12, fase=.03) for y in (2.2, 5.0)]
    for q in (-.55, .55): c = p + V3((d.z * q, 6.8, -d.x * q)); b.kasten(D, (.8, .55, .5), c, (.7, g, 0), fase=.06); b.kasten(LI, (.66, .42, .06), c + d * .2 + V3((0, -.17, 0)), (.7, g, 0), fase=0)
    b.kugel('leucht_rot', .15, (x, 7.4, z), seg=8)
def steg(b, x, z0, z1, w):                                              # Brücke vom Deck zum Landeplatz
    b.kasten(D, (w, .6, z1 - z0), (x, -.34, (z0 + z1) / 2), fase=.06); [platte(b, HO if j % 4 else HD, w - .1, .43, x, z0 + (j + .5) * .46, .02, .012) for j in range(int((z1 - z0) / .46))] if not b.stufe else b.kasten(HO, (w, .05, z1 - z0), (x, 0, (z0 + z1) / 2), fase=0)
    for s in (-1, 1):
        a, c = V3((x + s * (w / 2 - .15), 0, z0 - .4)), V3((x + s * (w / 2 - .15), 0, z1 + .4)); b.stab(HO, a + V3((0, 1.1, 0)), c + V3((0, 1.1, 0)), .07, 10); [b.stab(MS, a + V3((0, y, 0)), c + V3((0, y, 0)), .025, 6) for y in (.35, .7)]; [b.zylinder(MS, .08, .06, 1.1, a.lerp(c, k / 3) + V3((0, .55, 0)), LIEGE, 10) for k in range(4)]
        S.traeger(b, WE, (x + s * w * .4, -3.4, z0 - 1), (x + s * w * .4, -.7, z1 + 2), (.7, .9), fase=.1)

# Waage: Zeichen der Station. L = Lage (x quer, y hoch), g = halbe Breite; flach = Dicke der Linien auf dem Boden, sonst plastisch
def waage(b, L, g, mat=MS, flach=0.0):
    t = flach or g * .09; k = lambda w, h, x, y, dr=0.0: I.kasten_an(b, mat, L, (w, h, t), (x, y, 0), (0, 0, dr), fase=0 if flach else .03)
    k(g * .1, g * 1.5, 0, -.05 * g); k(g * .75, g * .1, 0, -g * .8); k(g * 1.9, g * .09, 0, g * .62, .06)
    for s in (-1, 1):
        y = g * (.62 + s * .058); x = s * g * .92; [k(g * .035, g * .62, x + q * g * .15, y - g * .3, q * .5) for q in (-1, 1)]; k(g * .78, g * .07, x, y - g * .60); k(g * .56, g * .06, x, y - g * .66); k(g * .3, g * .05, x, y - g * .715)
    if flach: k(g * .2, g * .2, 0, g * .78, PI / 4)
    else: b.kugel(LA, g * .12, L @ V3((0, g * .8, 0)), seg=14)

# ---------- Markthalle von außen ----------
def bogen(w, wand, dach, n, z, um=0.0):                                 # Bogenpunkte von rechts (+x) nach links
    return [V3((math.cos(PI * i / n) * (w + um), wand + math.sin(PI * i / n) * (dach + um), z)) for i in range(n + 1)]
def markthalle(b):
    h = HALLE; w, z0, z1, hw_, da = h['w'], h['z0'], h['z1'], h['wand'], h['dach']; n = 20 if b.stufe < 2 else 10; rip = 7; zs = [z0 + (z1 - z0) * i / (rip - 1) for i in range(rip)]
    b.kasten(D, (2 * w + 1.6, .5, z1 - z0 + 1.6), (0, -.27, (z0 + z1) / 2), fase=.05); [b.kasten(MS, (.5, .1, z1 - z0 + 1.7), (q * (w + .6), .0, (z0 + z1) / 2), fase=.03) for q in (-1, 1)]; b.kasten(MS, (2 * w + 1.7, .1, .5), (0, .0, z1 + .55), fase=.03)
    # Rippen und Dachfelder: unten Creme, darüber Glas, am First ein Laufband aus Messing
    for i, z in enumerate(zs):
        P = bogen(w, hw_, da, n, z, .2)
        for p, q in zip(P, P[1:]): S.traeger(b, WE, p, q, (.62, .75), quer=(0, 0, 1), fase=.06)
        for p, q in zip(P, P[1:]): b.stab(MS, p + (p - V3((0, hw_, z))).normalized() * .42, q + (q - V3((0, hw_, z))).normalized() * .42, .07, 6)
        for s in (-1, 1): b.kasten(WE, (.8, hw_, .7), (s * (w + .2), hw_ / 2, z), fase=.06); b.kasten(MS, (1.0, .3, .9), (s * (w + .2), hw_ - .1, z), fase=.05); b.kasten(MS, (1.0, .4, .9), (s * (w + .2), .2, z), fase=.05)
    for za, zc in zip(zs, zs[1:]):
        A, C = bogen(w, hw_, da, n, za + .32), bogen(w, hw_, da, n, zc - .32); un = 3 if n == 20 else 2
        for i in range(n):
            P = [C[i], A[i], A[i + 1], C[i + 1]]
            if i < un or i >= n - un: feld(b, CR if (i + int(za)) % 4 else WE, P, .12, .03, .03, 4)
            else: netz(b, 'glas_kanzel', [[P[0], P[1]], [P[3], P[2]]]); b.stab(MS, P[0], P[1], .055, 6) if b.stufe < 2 else None
        for s in (-1, 1):                                               # Seitenwand: Sockel, hohes Fenster mit warmem Licht, Tafeln
            m = (za + zc) / 2; l = zc - za - .7; x = s * w
            b.kasten(D, (.3, hw_, l), (x, hw_ / 2, m), fase=0); L = an_wand(x + s * .15, 0, m, s * PI / 2)
            I.kasten_an(b, WE, L, (l - .06, 1.3, .14), (0, .72, .07), fase=.03); I.kasten_an(b, MS, L, (l, .1, .22), (0, 1.42, .1), fase=.02); I.kasten_an(b, CR, L, (l - .06, .8, .14), (0, hw_ - .5, .07), fase=.03)
            I.kasten_an(b, FE, L, (l - 1.2, 3.1, .04), (0, 3.25, .02), fase=0)
            if not b.stufe:
                for q in (-1, 1): I.kasten_an(b, CR, L, (.55, 3.6, .16), (q * (l / 2 - .3), 3.27, .08), fase=.03)
                for q in range(1, 4): I.kasten_an(b, MS, L, (.07, 3.2, .09), (-l / 2 + .6 + q * (l - 1.2) / 4, 3.25, .07), fase=0)
                for y in (2.6, 3.9): I.kasten_an(b, MS, L, (l - 1.2, .06, .09), (0, y, .07), fase=0)
    b.kasten(MS, (1.7, .35, z1 - z0 + .6), (0, hw_ + da + .55, (z0 + z1) / 2), fase=.06)
    [b.kasten(D, (1.5, .9, 1.5), (0, hw_ + da + 1.0, z), fase=.08) for z in zs[1:-1:2]]; [b.kasten(BE, (1.55, .16, 1.55), (0, hw_ + da + 1.0, z), fase=0) for z in zs[1:-1:2]]
    # Rückwand
    R = bogen(w, hw_, da, n, z0); netz(b, D, [[p, V3((p.x, 0, z0))] for p in R])
    for i in range(8 if b.stufe < 2 else 0): x = -w + (i + .5) * w / 4; o = hw_ + da * math.sqrt(max(0, 1 - ((abs(x) + w / 8) / w) ** 2)); I.feld(b, CR if i % 3 else WE, [(x + w / 8, .2, z0 - .02), (x - w / 8, .2, z0 - .02), (x - w / 8, o, z0 - .02), (x + w / 8, o, z0 - .02)], .14, .04, .04, 4)
    giebel(b, w, hw_, da, z1, n)
def giebel(b, w, hw_, da, z, n):
    # Fächerfenster: Speichen aus Messing vom Portal zum Bogen, dazwischen Glas mit warmem Schein
    m = V3((0, hw_, z)); sp = 14; r0 = (8.6, 4.6); E = lambda i, k: V3((math.cos(PI * i / sp) * (r0[0] + (w - r0[0]) * k), hw_ + math.sin(PI * i / sp) * (r0[1] + (da - r0[1]) * k), z))
    for i in range(sp):
        netz(b, 'glas_kanzel', [[E(i, 0), E(i, .5), E(i, 1)], [E(i + 1, 0), E(i + 1, .5), E(i + 1, 1)]])
        for k, r in ((0, .16), (.5, .08), (1, .1)): b.stab(MS, E(i, k), E(i + 1, k), r, 8)
        if 0 < i: b.stab(MS, E(i, 0), E(i, 1), .1, 8)
    # Band unter dem Fenster, Portal, Schaufenster links und rechts mit Markisen
    b.kasten(WE, (2 * w, .7, .7), (0, hw_ - .2, z), fase=.06); b.kasten(MS, (2 * w + .4, .14, .9), (0, hw_ + .18, z), fase=.03); b.kasten(MS, (2 * w + .4, .1, .85), (0, hw_ - .58, z), fase=.02)
    for s in (-1, 1):
        for x, br in ((4.9, 1.1), (10.6, .7), (15.2, .7)): b.kasten(CR, (br, hw_ - .5, .8), (s * x, (hw_ - .5) / 2, z), fase=.06); b.kasten(MS, (br + .14, .35, .94), (s * x, .18, z), fase=.04); b.kasten(MS, (br + .1, .22, .9), (s * x, hw_ - .75, z), fase=.03)
        for x, l in ((7.75, 5.0), (12.9, 3.9), (17.6, 4.1)):
            b.kasten(WE, (l, 1.0, .5), (s * x, .5, z), fase=.04); b.kasten(MS, (l, .08, .62), (s * x, 1.04, z), fase=.02); b.kasten('glas_kanzel', (l, 3.6, .06), (s * x, 2.85, z), fase=0); [b.kasten(MS, (.07, 3.6, .12), (s * x - l / 2 + l * q / 3, 2.85, z), fase=0) for q in (1, 2)]; b.kasten(MS, (l, .07, .12), (s * x, 3.9, z), fase=0)
            markise(b, s * x, 4.5, z + .4, l + .2, 2.3)
        pilaster = V3((s * 5.2, 0, z + .55)); laterne(b, pilaster + V3((0, 3.6, .55)), .42); b.stab(MS, pilaster + V3((0, 4.3, 0)), pilaster + V3((0, 4.3, .55)), .04, 6)
    # Portal: 8,6 m breit, 5 m hoch
    b.kasten(MS, (10.2, .5, 1.3), (0, 5.55, z + .1), fase=.08); b.kasten(LA, (8.4, .06, .3), (0, 5.27, z + .3), fase=0)
    # Kurstafel über dem Portal (der Bildschirm kommt aus dem Spiel), Schriftzug, Waage auf dem First
    b.kasten(D, (15.4, 4.0, .5), (0, 8.35, z + .35), fase=.1); [b.kasten(MS, (15.8, .22, .7), (0, 8.35 + q * 2.05, z + .35), fase=.05) for q in (-1, 1)]; [b.kasten(MS, (.22, 4.3, .7), (q * 7.8, 8.35, z + .35), fase=.05) for q in (-1, 1)]; b.kasten('leucht_anzeige' if b.stufe else D, (14.8, 3.5, .06), (0, 8.35, z + .6), fase=0)
    b.kasten(WE, (17, 2.1, .6), (0, 12.1, z + .5), fase=.1); [b.kasten(MS, (17.3, .14, .8), (0, 12.1 + q * 1.1, z + .5), fase=.03) for q in (-1, 1)]; b.schrift(LA, 'SILBERHAFEN', 1.35, (0, 12.1, z + .82), (0, 0, 1), (1, 0, 0), fett=True)
    b.kasten(WE, (4.6, 1.2, 1.4), (0, hw_ + da + .9, z), fase=.12); b.kasten(MS, (5.0, .2, 1.7), (0, hw_ + da + 1.55, z), fase=.05); waage(b, Matrix.Translation(V3((0, hw_ + da + 5.6, z))), 4.4)
def markise(b, x, y, z, l, t, neig=.42, mats=(SE, SH)):                 # Stoffdach mit Streifen und Volant
    n = max(3, round(l / .62)); d = l / n; y1 = y - math.tan(neig) * t
    if b.stufe > 1: netz(b, SE, [[V3((x - l / 2, y, z)), V3((x + l / 2, y, z))], [V3((x - l / 2, y1, z + t)), V3((x + l / 2, y1, z + t))]]); return
    for i in range(n):
        xa, xc = x - l / 2 + i * d, x - l / 2 + (i + 1) * d; m = mats[i % 2]; f = lambda u, v: V3((xa + d * u, y + (y1 - y) * v - .14 * math.sin(PI * v), z + t * v)); nv = 5 if not b.stufe else 1
        netz(b, m, [[f(u, v / nv) for u in (0, 1)] for v in range(nv + 1)]); k = 6 if not b.stufe else 1
        netz(b, m, [[V3((xa + d * u / k, y1, z + t)) for u in range(k + 1)], [V3((xa + d * u / k, y1 - .22 - .14 * math.sin(PI * u / k), z + t + .02)) for u in range(k + 1)]])
    b.stab(MS, (x - l / 2, y1, z + t), (x + l / 2, y1, z + t), .035, 8); [b.stab(MS, (x + s * l / 2, y - 1.1, z), (x + s * l / 2, y1, z + t), .025, 6) for s in (-1, 1)]

# ---------- Aufbauten: Kugeltanks, Kran, Containerstapel, Marktbuden ----------
def tanks(b):
    for i, (x, z, r) in enumerate(((-55, 0, 6.2), (-44, -13, 5.0), (-44, 12.6, 5.0))):
        y = r + 1.2; b.kugel('haut_hell', r, (x, y, z), seg=48); b.kugel(D, r * .985, (x, y, z), seg=24)
        b.ring(HE, r + .03, .09, (x, y, z), LIEGE, 72, 8); [b.ring(MS, math.sqrt(r * r - q * q) + .05, .16, (x, y + q, z), LIEGE, 56, 8) for q in (-r * .42, r * .42)]
        for k in range(8 if b.stufe < 2 else 4): a = 2 * PI * k / (8 if b.stufe < 2 else 4); d = V3((math.sin(a), 0, math.cos(a))); S.traeger(b, WE, V3((x, 0, z)) + d * (r * .9), V3((x, y - .3, z)) + d * (r + .3), (.5, .6), (.35, .4), quer=(d.z, 0, -d.x), fase=.05)
        b.drehkoerper(WE, [(r * .95, 0), (r * 1.0, .5), (r * .86, 1.2), (r * .6, 1.5)], (x, 0, z), LIEGE, 36); b.zylinder(MS, .9, .7, .9, (x, y + r + .3, z), LIEGE, 20, fase=.08); b.kugel(HE, .4, (x, y + r + 1.1, z), seg=12)
        if not b.stufe:
            for k in range(3): a = 2 * PI * k / 3 + .5; c = V3((x + math.sin(a) * (r + .06), y + r * .0, z + math.cos(a) * (r + .06)))
            for q in (.25, -.25): n = V3((q, .35, 1)).normalized()
            b.schrift(D, 'HELIUM-3', r * .26, (x, y + .9, z + r * 1.0), (0, .12, 1), (1, 0, 0), fett=True)
            for k in range(14): a = -1.1 + 2.6 * k / 14; q0, q1 = (V3((x + r * .55 * 0 + (r + .45) * math.cos(t_) * -.0 - (r + .4) * math.cos(t_), y + (r + .4) * math.sin(t_), z)) for t_ in (a * .55, a * .55 + .1)); b.stab(MS, q0 + V3((0, 0, -.35)), q0 + V3((0, 0, .35)), .03, 5)
    for (x0, z0), (x1, z1) in (((-55, 0), (-44, -13)), ((-55, 0), (-44, 12.6))): p, q = V3((x0, 1.0, z0)), V3((x1, 1.0, z1)); b.stab(MS, p, q, .3, 12); b.stab(HE, p + V3((0, .5, 0)), q + V3((0, .5, 0)), .07, 6)
def stapel(b):
    r = random.Random(21)
    for x, z, h, dr in ((30.5, -14, 2, 0), (30.5, -19.2, 3, 0), (49, -9.5, 2, .5), (-29.5, -18.5, 2, 0), (57, 7, 1, -.35)):
        for j in range(h): t = B.Bau('t', b.stufe); container(t, FARBEN[r.randint(0, 9)], 0, 0, 0, 1, r.randint(0, 20), True); setzen(b, t, Matrix.Translation(V3((x, 1.45 + j * 2.9, z))) @ Matrix.Rotation(dr, 4, 'Y'))
    # Ladekran am Bug: Säule, Ausleger, hängender Container
    b.zylinder(D, 1.6, 1.4, 1.2, (47, .6, 2), LIEGE, 24, fase=.1); b.zylinder(WE, .9, .75, 15, (47, 8.4, 2), LIEGE, 20); [b.zylinder(MS, 1.0, 1.0, .35, (47, y, 2), LIEGE, 20, fase=.05) for y in (4, 9, 14)]
    a, c = V3((44, 16, 3.5)), V3((60, 19, 24)); d = (c - a).normalized(); u = d.cross(V3((0, 1, 0))).normalized(); S.traeger(b, WE, a, c, (1.2, 1.4), (.6, .7), quer=tuple(u), fase=.1); b.stab(MS, V3((47, 19.5, 2)), a.lerp(c, .8) + V3((0, .4, 0)), .07, 6); b.stab(MS, V3((47, 19.5, 2)), a, .07, 6); b.zylinder(MS, .3, .2, 4, (47, 17.7, 2), LIEGE, 12); b.kasten(CR, (2.2, 2.2, 2.4), (47, 14.6, 3.6), (0, .62, 0), fase=.15); b.kasten(LA, (1.8, .9, .1), (47.7, 14.9, 4.6), (0, .62, 0), fase=0)
    p = a.lerp(c, .92); [b.stab(MB, p, p + V3((sx * 2.4, -5.6, 0)), .04, 5) for sx in (-1, 1)]; t = B.Bau('t', b.stufe); container(t, CP, 0, 0, 0, 1, 3, True); setzen(b, t, Matrix.Translation(p + V3((0, -7.2, 0))) @ Matrix.Rotation(.2, 4, 'Y')); laterne(b, c + V3((0, -.9, 0)), .4)
def bude(b, x, z, dreh, ware, nr):                                      # Marktstand: Tisch, Pfosten, Stoffdach, Ware
    t = B.Bau('t', b.stufe); w = 4.0
    if b.stufe < 2:
        t.kasten(HO, (w, .1, 1.5), (0, .95, 0), fase=.02); t.kasten(HD, (w - .2, .8, 1.2), (0, .5, 0), fase=.02); [t.kasten(HO, (.06, .74, .04), (-w / 2 + .3 + i * .42, .5, .62), fase=0) for i in range(9)] if not b.stufe else None; t.kasten(MS, (w + .04, .05, .04), (0, .92, .76), fase=0)
        for sx in (-1, 1): [t.stab(HD, (sx * (w / 2 - .06), 0, sz * .7), (sx * (w / 2 - .06), 3.1 if sz < 0 else 2.5, sz * .7), .05, 8) for sz in (-1, 1)]
        ware(t, nr)
    markise(t, 0, 3.15, -.85, w + .4, 2.3, .3, (SE, SH) if nr % 2 else ('stoff_petrol', SH)); laterne(t, (0, 2.25, .3), .24, .3); setzen(b, t, Matrix.Translation(V3((x, 0, z))) @ Matrix.Rotation(dreh, 4, 'Y'))
def barren(b, m, p, dreh=0.0, k=1.0):
    bm = bmesh.new(); V = [bm.verts.new((x * (.19 - .035 * o) * k, o * .1 * k, y * (.08 - .025 * o) * k)) for o in (0, 1) for x, y in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
    bm.faces.new(V[4:]); [bm.faces.new((V[i], V[(i + 1) % 4], V[4 + (i + 1) % 4], V[4 + i])) for i in range(4)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b.kanten_fasen(bm, .008 * k, 30); b._rein(m, bm, Matrix.Translation(V3(p)) @ Matrix.Rotation(dreh, 4, 'Y'))
def ware_barren(b, nr):
    if b.stufe: return
    for i, m in enumerate(('metall_eisen', 'metall_kupfer', 'metall_titan', 'metall_platin')):
        x = -1.45 + i * .97
        for y, n in ((0, 3), (1, 2), (2, 1)): [barren(b, m, (x, 1.0 + y * .102, -.05 + (j - (n - 1) / 2) * .19), 0, 1) for j in range(n)]
        b.kasten(D, (.44, .2, .02), (x, 1.12, .5), (-.4, 0, 0), fase=.004); b.schrift(LA, ('EISEN', 'KUPFER', 'TITAN', 'PLATIN')[i], .075, (x, 1.12, .512), (0, .38, 1), (1, 0, 0), fett=True)
def ware_flaschen(b, nr):
    if b.stufe: return
    for i in range(6):
        for j in range(2): p = V3((-1.5 + i * .6, 1.0, -.3 + j * .5)); b.zylinder(CH, .13, .13, .5, p + V3((0, .27, 0)), LIEGE, 16, fase=.03); b.zylinder(HE, .134, .134, .07, p + V3((0, .3, 0)), LIEGE, 16); b.zylinder(MS, .05, .04, .1, p + V3((0, .56, 0)), LIEGE, 10); b.ring(MS, .06, .014, p + V3((0, .63, 0)), (0, 0, 0), 12, 6)
def ware_pflanzen(b, nr):
    from werftteile import blatt
    if b.stufe: return
    r = random.Random(nr)
    for i in range(7): p = V3((-1.55 + i * .52, 1.0, r.uniform(-.3, .25))); b.zylinder(CO if i % 2 else CR, .1, .14, .22, p + V3((0, .11, 0)), LIEGE, 14, fase=.01); [blatt(b, 'blatt' if k % 2 else 'blatt_hell', p + V3((0, .2, 0)), k * 1.05 + r.random(), r.uniform(.28, .5), .09, 1.35, 1.2) for k in range(6)]
def ware_kram(b, nr):
    if b.stufe: return
    r = random.Random(nr)
    for i in range(10):
        p = V3((-1.6 + (i % 5) * .78, 1.0, -.3 + (i // 5) * .55)); m = [MS, MB, CO, CP, 'metall_kupfer', CH][r.randint(0, 5)]; k = i % 4
        if k == 0: b.zylinder(m, .13, .13, .16, p + V3((0, .08, 0)), LIEGE, 16, fase=.02); b.ring(MB, .1, .02, p + V3((0, .18, 0)), LIEGE, 16, 6)
        elif k == 1: b.kasten(m, (.34, .2, .24), p + V3((0, .1, 0)), (0, r.random(), 0), fase=.02); b.kasten('leucht_anzeige', (.16, .02, .1), p + V3((0, .205, 0)), (0, r.random(), 0), fase=0)
        elif k == 2: b.ring(m, .14, .045, p + V3((0, .05, 0)), LIEGE, 22, 8); b.ring(MS, .1, .03, p + V3((.06, .13, .02)), (-1.2, .3, 0), 18, 8)
        else: laterne(b, p + V3((0, .19, 0)), .16)
BUDEN = [(-25.5, 7, PI / 2 * 0 + .25, ware_kram, 1), (-31.5, 5.0, .45, ware_pflanzen, 2), (25.5, 7, -.25, ware_flaschen, 3), (31.5, 5.0, -.45, ware_barren, 4)]
def aussen(b):
    rumpf(b); deck(b); markthalle(b); [segel(b, *m) for m in MASTEN]; tanks(b); stapel(b); [bude(b, *q) for q in BUDEN]
    lande(b, *LANDE, 'LIEFERUNGEN', True); lande(b, *GAST, 'GÄSTE', False); steg(b, 0, 23.6, 31.4, 9); steg(b, 51, 21.6, 34, 4.4)
    for x, z, k in ((-14, 21, 3), (16, 20.6, 5), (-22, 20.5, 2)):       # Kisten an Deck
        if b.stufe < 2: [kiste(b, FARBEN[(k + i * 3) % 10], (w := 1.2 + .18 * ((k + i) % 3), w * .78, w), (x + (i % 2) * 1.8, 0 if i < 3 else 1.0, z - (i // 2) * 1.7 + (1.7 if i == 3 else 0)), .1 * i) for i in range(4)]

B.MATERIALIEN.setdefault('stoff_senf', ((.46, .27, .04), .92, 0, None, 0))
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '40')); nur = os.environ.get('NUR', 'A'); entwurf = os.environ.get('ENTWURF'); B.leeren(); obs = []
    if 'A' in nur:
        if entwurf: b = B.Bau('AUSSEN_LOD0', 0); aussen(b); o = b.fertig(); B.uv_wie_spiel(o); B.ao_backen(o, proben=8, abstand=3.0); obs.append(o)
        else: obs += B.stufen_bauen('AUSSEN', aussen, abstand=3.0, proben=pr)
    if 'H' in nur or 'G' in nur:
        import handelsstation_innen as HI
        if 'H' in nur: b = I.Innen('HALLE'); HI.halle(b); lampen = b.lampen; o = b.fertig(); B.uv_wie_spiel(o, 1.0); I.licht_backen(o, lampen, umgebung=(.19, .165, .14), proben=max(8, pr // 3)); obs.append(o)
        if 'G' in nur:
            for b in HI.groschen(): o = b.fertig(); B.uv_wie_spiel(o, 1.0); B.ao_backen(o, proben=pr, abstand=.35); obs.append(o)
    for o in obs: print(o.name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
