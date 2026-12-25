# Astro räumt auf – Außenposten „Windstille“ auf dem Planeten (Teil 15, T15-6, eigener Entwurf)
# Aufruf: blender -b -P Astro/werkstatt/posten.py -- Astro/modelle/posten.glb      (NUR=AUSSEN,FLORA baut nur diese; AO_PROBEN=8 = schneller Entwurf)
# Achsen wie im Spiel: +x rechts vom Eingang aus gesehen nach Osten, +y oben, +z zum Landeplatz, y = 0 ist der ebene Boden, Ursprung = Mitte des Postens (js/daten/posten.js).
# Wohnhalle (halbe Tonne) mit Windfang, daneben die Glaskuppel mit dem Gewächshaus, eine Schlafkuppel aus Stoff, dahinter Solartafeln, Tanks und Funkmast. Säcke voll Mondstaub halten die Strahlung ab.
# Eigene Objekte: AUSSEN_LOD0 bis 2, INNEN (alles, was man nur von innen sieht), PFLANZEN_0 bis 4 (mit jeder Stufe kommt eine dazu), PLATZ (Landeplatz und Weg, ohne Kollision), KISTE, FLORA_… (die Gärtnerin).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bausteine as B, innenausbau as I
from mathutils import Matrix, Vector
from werftteile import blatt, kreis
PI = math.pi; V3 = Vector; LIEGE = (-PI / 2, 0, 0); QUER = (0, PI / 2, 0)
CR, GR, HE, MI, DU, SI = 'haut_creme', 'haut_moos', 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal'
MB, MD, LI, BE, RA, VI, RO = 'metall_blank', 'metall_dunkel', 'leucht_licht', 'leucht_bernstein', 'leucht_raum', 'leucht_violett', 'leucht_rot'
SACK, SACK2, PL, HO, TO, GL = 'stoff_sack', 'stoff_sack2', 'stoff_plane', 'stoff_holz', 'terrakotta', 'glas_kuppel'
B.MATERIALIEN.update({
    CR: ((.600, .555, .455), .50, .08, None, 0), GR: ((.110, .205, .095), .50, .08, None, 0), 'haut_rot': ((.420, .070, .040), .5, .08, None, 0),
    SACK: ((.205, .195, .180), .95, 0, None, 0), SACK2: ((.155, .148, .140), .95, 0, None, 0), PL: ((.560, .535, .480), .85, 0, None, 0), 'stoff_rot': ((.450, .060, .035), .9, 0, None, 0), 'stoff_weiss': ((.70, .68, .63), .9, 0, None, 0),
    TO: ((.420, .150, .070), .80, 0, None, 0), 'terrakotta_hell': ((.520, .230, .120), .80, 0, None, 0), GL: ((.10, .16, .15), .05, .1, None, 0),
    'boden_posten': ((.235, .225, .205), .62, .1, None, 0), 'boden_holz': ((.230, .125, .062), .62, 0, None, 0), 'boden_erde': ((.150, .088, .050), .95, 0, None, 0), 'leucht_tag': ((0, 0, 0), 1, 0, (.50, .46, .41), .55), 'leucht_fenster': ((0, 0, 0), 1, 0, (1.0, .80, .52), 1.0), 'boden_kies': ((.260, .230, .190), .95, 0, None, 0),
    'tomate': ((.560, .030, .015), .32, 0, None, 0), 'bluete': ((.850, .480, .030), .6, 0, None, 0), 'bluete_rosa': ((.780, .260, .340), .6, 0, None, 0), 'stoff_kern': ((.09, .04, .015), .9, 0, None, 0), 'kohl': ((.230, .400, .120), .55, 0, None, 0),
})
Y0 = .4                                                           # Höhe des Fußbodens
HX, ZM, RB, WAND = 6.4, -20.0, 4.0, 1.0                           # Wohnhalle: halbe Länge, Mitte, Radius des Bogens, Höhe der geraden Wand
KX, KZ, KR, SOCKEL = 17.0, -20.5, 6.9, 1.15                         # Glaskuppel
class Bau(I.Innen):
    def __init__(self, name, stufe=0): B.Bau.__init__(self, name, stufe); self.lampen = []; self.R = None

# ---------- Grundformen ----------
# gewölbte Platte: p(u, v) = Punkt, n(u, v) = Normale, dicke nach außen
def schale(b, mat, p, nu, nv, dick=.05, kante=True):
    if b.stufe: nu = max(1, nu // (2 * b.stufe)); nv = max(1, nv // (2 * b.stufe))
    def nach(u, v): e = 1e-3; a = p(min(1, u + e), v) - p(max(0, u - e), v); c = p(u, min(1, v + e)) - p(u, max(0, v - e)); return a.cross(c).normalized()
    bm = bmesh.new(); f = min(.014, dick * .4) if not b.stufe else 0; A = []
    for i in range(nu + 1):
        A.append([]); 
        for j in range(nv + 1): u, v = i / nu, j / nv; rand = i in (0, nu) or j in (0, nv); A[-1].append(bm.verts.new(p(u, v) + nach(u, v) * (dick - (f if rand else 0))))
    for i in range(nu):
        for j in range(nv): bm.faces.new((A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1]))
    if kante and b.stufe < 2:
        R = [(i, 0) for i in range(nu + 1)] + [(nu, j) for j in range(1, nv + 1)] + [(i, nv) for i in range(nu - 1, -1, -1)] + [(0, j) for j in range(nv - 1, 0, -1)]
        U = [bm.verts.new(p(i / nu, j / nv)) for i, j in R]
        for k in range(len(R)): l = (k + 1) % len(R); bm.faces.new((A[R[l][0]][R[l][1]], A[R[k][0]][R[k][1]], U[k], U[l]))
    b._rein(mat, bm)
def bogen(s, d=0.0):                                              # Querschnitt der Halle: s = 0 vorn unten (+z) bis 1 hinten unten; d = Abstand zur Haut → (z, y)
    L = RB * PI; g = 2 * WAND + L; w = s * g
    if w <= WAND: return ZM + RB + d, Y0 + w
    if w >= WAND + L: return ZM - RB - d, Y0 + g - w
    a = (w - WAND) / RB; return ZM + math.cos(a) * (RB + d), Y0 + WAND + math.sin(a) * (RB + d)
S_ = lambda y: (y - Y0) / (2 * WAND + RB * PI)                    # Anteil am Umfang für eine Höhe an der geraden Wand
def bei_hoehe(y):                                                 # Anteil am Umfang, auf dem der Bogen vorn die Höhe y erreicht
    if y <= Y0 + WAND: return S_(y)
    return (WAND + RB * math.asin(min(1, (y - Y0 - WAND) / RB))) / (2 * WAND + RB * PI)
def sack(b, r, p, dreh, g=(.62, .24, .4)):
    k = 1 + r.uniform(-.1, .1); I.kissen(b, SACK if r.random() < .65 else SACK2, (g[0] * k, g[1] * (1 + r.uniform(-.1, .12)), g[2] * k), p, (r.uniform(-.06, .06), dreh + r.uniform(-.12, .12), r.uniform(-.05, .05)), .55, 8 if not b.stufe else 5)
def wall(b, r, punkte, reihen, tief=1):                           # Wall aus Säcken entlang eines Linienzugs, nach oben schmaler
    for q in range(reihen if b.stufe < 2 else 0):
        for (x0, z0), (x1, z1) in zip(punkte, punkte[1:]):
            l = math.hypot(x1 - x0, z1 - z0); n = max(1, round(l / .58)); a = math.atan2(-(z1 - z0), x1 - x0)
            for i in range(n):
                t = (i + (.5 if q % 2 else .15)) / n
                if t < 1: [sack(b, r, (x0 + (x1 - x0) * t + math.sin(a) * e * .36, .1 + q * .2, z0 + (z1 - z0) * t + math.cos(a) * e * .36), a) for e in range(tief - (1 if q > reihen * .6 and tief > 1 else 0))]
    if b.stufe == 2:
        for (x0, z0), (x1, z1) in zip(punkte, punkte[1:]): b.kasten(SACK, (math.hypot(x1 - x0, z1 - z0), reihen * .2, .7), ((x0 + x1) / 2, reihen * .1, (z0 + z1) / 2), (0, math.atan2(-(z1 - z0), x1 - x0), 0))
def fenster(b, p, dreh, r=.42, innen=False):                      # rundes Bullauge in einer senkrechten Wand
    b.rahmen(p, dreh); b.ring(MI if not innen else DU, r, .07, (0, 0, .03), (0, 0, 0), 36, 10); b.zylinder('leucht_fenster', r - .03, r - .03, .02, (0, 0, .01), (0, 0, 0), 30) if not innen else (b.zylinder(DU, r - .02, r - .02, .02, (0, 0, .03), (0, 0, 0), 30), b.platte('leucht_tag', [(math.cos(q) * (r - .04), math.sin(q) * (r - .04)) for q in [PI * 1.03 + PI * .94 * k / 14 for k in range(15)]], .012, (0, 0, .042), (0, 0, 0), 0))
    if not b.stufe: [b.zylinder(MB, .018, .018, .03, (math.cos(k * PI / 4) * r, math.sin(k * PI / 4) * r, .1), (0, 0, 0), 8) for k in range(8)]
    b.rahmen()
def lampe(b, x, z, h=2.2, dreh=0.0):                              # Wegleuchte
    b.zylinder(DU, .16, .12, .1, (x, .05, z), LIEGE, 16, fase=.02); b.stab(MI, (x, .05, z), (x, h, z), .045, 10); b.drehkoerper(CR, [(.02, .22), (.2, .1), (.24, .04), (.22, .03)], (x, h, z), LIEGE, 20); b.kugel(LI, .1, (x, h + .02, z), seg=14)

# ---------- Außen ----------
def halle(b):
    n = 5; w = 2 * HX / n; r = random.Random(3); t = bei_hoehe(3.3)
    for i in range(n):
        x0, x1 = -HX + i * w + .02, -HX + (i + 1) * w - .02; F = [0, .09, .2, .31, .42, .5, .58, .69, .8, .91, 1]
        for k, (s0, s1) in enumerate(zip(F, F[1:])):
            if i == 2 and s0 < t - .01:
                if s1 <= t: continue
                s0 = t
            m = GR if i in (1, 3) and .3 < s0 < .7 else CR if (i + k) % 5 else HE
            schale(b, m, (lambda x0, x1, s0, s1: lambda u, v: (lambda q: V3((x0 + (x1 - x0) * v, q[1], q[0])))(bogen(s0 + .0016 + (s1 - s0 - .0032) * u, .02)))(x0, x1, s0, s1), 6, 3, .06)
    for i in range(n + 1):                                        # Spanten zwischen den Feldern
        x = -HX + i * w; P = [bogen(k / 28, .05) for k in range(29)]
        for (za, ya), (zc, yc) in zip(P, P[1:]):
            if 2 <= i <= 3 and za > ZM + 3 and max(ya, yc) < 3.2 and abs(x) < 1.2: continue
            a, c = V3((x, ya, za)), V3((x, yc, zc)); q = (c - a); b.kasten(MI, (.12, .12, q.length + .03), (a + c) / 2, (math.atan2(-q.y, q.z), 0, 0), fase=.015)
    schale(b, DU, lambda u, v: (lambda q: V3((-HX + 2 * HX * v, q[1], q[0])))(bogen(t + (1 - t) * u, -.03)), 24, 1, .03, False)
    for x0, x1 in ((-HX, -1.3), (1.3, HX)): schale(b, DU, lambda u, v: (lambda q: V3((x0 + (x1 - x0) * v, q[1], q[0])))(bogen(t * u, -.03)), 8, 1, .03, False)
    for s in (-1, 1):                                             # Stirnwände
        x = s * (HX + .02); K = [(-(RB + .02), 0)] + [(-math.cos(a) * (RB + .02), WAND + math.sin(a) * (RB + .02)) for a in [PI * k / 24 for k in range(25)]] + [(RB + .02, 0)]
        def stueck(z0, z1, y0, m):                                # senkrechter Streifen der Stirnwand
            q = [(z0, y0), (z1, y0)] + [(z, WAND + math.sqrt(max(0, (RB + .02) ** 2 - z * z))) for z in [z1 + (z0 - z1) * k / 6 for k in range(7)]]
            b.platte(m, [(-s * a, c) for a, c in (q if s < 0 else q)], .08, (x, Y0, ZM), (0, s * PI / 2, 0), .015)
        for k in range(6):
            z0, z1 = -RB + k * RB / 3 + .02, -RB + (k + 1) * RB / 3 - .02; tunnel = s > 0 and k in (2, 3) or s > 0 and False
            if tunnel: stueck(z0, z1, 2.75, CR)
            else: stueck(max(z0, -RB + .01), min(z1, RB - .01), 0, GR if k in (0, 5) else CR)
        if s < 0: fenster(b, (x - .05, 2.3, ZM + 2), -PI / 2); fenster(b, (x - .05, 2.3, ZM - 2), -PI / 2, .42)
        else: fenster(b, (x + .05, 2.3, ZM + 2.7), PI / 2, .34)
    for x in (-4.6, -2.4, 2.4, 4.6):                                  # Bullaugen vorn, sitzen in einem Kragen
        z = ZM + RB + .02; b.kasten(MI, (1.1, 1.1, .16), (x, Y0 + 1.25, z - .02), fase=.05); fenster(b, (x, Y0 + 1.25, z + .08), 0, .38); 
        if b.stufe < 2: b.kasten(GR, (1.2, .07, .34), (x, Y0 + 1.9, z + .12), (.25, 0, 0), fase=.02)
    # Dach: Lüfter, Rohre, Antenne
    for x in (-3.9, 3.9): b.kasten(MI, (1.0, .3, 1.2), (x, Y0 + WAND + RB + .16, ZM), fase=.05); b.zylinder(DU, .36, .36, .16, (x, Y0 + WAND + RB + .36, ZM), LIEGE, 24, fase=.03); [b.kasten(HE, (.62, .02, .07), (x, Y0 + WAND + RB + .45, ZM), (0, k * PI / 3, 0), fase=0) for k in range(3)]
    b.stab(MB, (0, Y0 + WAND + RB, ZM - .6), (0, Y0 + WAND + RB + 2.4, ZM - .6), .025, 8); b.kugel(RO, .06, (0, Y0 + WAND + RB + 2.42, ZM - .6), seg=10)
    for q in (-.4, 0, .4): P = [bogen(k / 14, .16) for k in range(8, 15)]; [b.stab(MI if q else BE if 0 else MB, (-5.1 + q, p[1], p[0]), (-5.1 + q, c[1], c[0]), .045, 8) for p, c in zip(P, P[1:])]
    if not b.stufe:
        for x in (-4.6, -2.4, 2.4, 4.6): b.stab(MB, (x - .3, Y0 + .3, ZM + RB + .1), (x + .3, Y0 + .3, ZM + RB + .1), .018, 8)
def windfang(b):                                                  # Vorbau mit der offenen Tür, darüber das Namensschild
    z0, z1, h = ZM + RB - .7, -12.7, 2.95; m = (z0 + z1) / 2; l = z1 - z0
    for s in (-1, 1):
        b.kasten(CR, (.14, h - .5, l), (s * 1.42, Y0 + (h - .5) / 2, m), fase=.03); b.kasten(GR, (.16, .3, l + .02), (s * 1.42, Y0 + .6, m), fase=.02); b.kasten(CR, (.62, .14, l), (s * 1.17, Y0 + h - .22, m), (0, 0, -s * .82), fase=.03)
        b.kasten(MI, (.2, h - .4, .22), (s * 1.42, Y0 + (h - .4) / 2, z1), fase=.04); b.kasten(BE, (.03, 1.7, .012), (s * 1.42, Y0 + 1.25, z1 + .115), fase=0)
        for k in range(2): b.kasten(MI, (.07, h - .5, .1), (s * 1.5, Y0 + (h - .5) / 2, z0 + .9 + k * 1.1), fase=.015)
        b.kasten(MI, (.42, 2.45, .16), (s * 1.12, Y0 + 1.22, z1 - .02), fase=.03)
    b.kasten(CR, (1.9, .14, l), (0, Y0 + h, m), fase=.03); b.kasten(MI, (2.3, .5, .2), (0, Y0 + h - .28, z1 - .02), fase=.04); b.kasten(LI, (1.5, .03, .08), (0, Y0 + h - .56, z1 - .03), fase=0)
    b.kasten(DU, (3.5, .66, .1), (0, Y0 + h + .46, z1 - .3), fase=.03); b.kasten(HO, (3.36, .52, .05), (0, Y0 + h + .46, z1 - .24), fase=.02); b.schrift(CR, 'WINDSTILLE', .36, (0, Y0 + h + .46, z1 - .212), (0, 0, 1), (1, 0, 0), fett=True)
    [b.stab(DU, (s * 1.3, Y0 + h, z1 - .4), (s * 1.3, Y0 + h + .3, z1 - .34), .04, 8) for s in (-1, 1)]; [b.kasten(BE, (.12, .05, .16), (s * 1.0, Y0 + h + .86, z1 - .14), fase=.01) or b.stab(DU, (s * 1.0, Y0 + h + .78, z1 - .3), (s * 1.0, Y0 + h + .88, z1 - .16), .02, 6) for s in (-1, 1)]
    # Rampe
    R = V3((0, .2, -11.65)); b.kasten(MI, (2.3, .08, 2.14), (0, .2 - .04, -11.65), (.188, 0, 0), fase=.02); b.kasten(MI, (2.6, Y0 - .02, .5), (0, (Y0 - .02) / 2, -12.75), fase=.02)
    for i in range(9): b.kasten('gummi', (2.0, .02, .09), (0, .385 - i * .044, -12.55 + i * .235), (.188, 0, 0), fase=.004)
    for s in (-1, 1): b.stab(MB, (s * 1.12, .38, -12.6), (s * 1.12, 1.36, -12.6), .028, 10); b.stab(MB, (s * 1.12, .02, -10.8), (s * 1.12, .98, -10.8), .028, 10); b.stab(MB, (s * 1.12, 1.36, -12.6), (s * 1.12, .98, -10.8), .03, 10); b.stab(MB, (s * 1.12, .9, -12.6), (s * 1.12, .52, -10.8), .018, 8)
def boden_halle(b):                                               # Unterbau
    b.kasten(DU, (2 * HX + .1, Y0 - .06, 2 * RB), (0, (Y0 - .06) / 2, ZM), fase=.02); b.kasten(DU, (3.0, Y0 - .06, 3.4), (0, (Y0 - .06) / 2, -14.4), fase=.02); b.kasten(DU, (5.2, Y0 - .06, 2.3), (8.6, (Y0 - .06) / 2, KZ), fase=.02)
def kuppel(b):                                                    # Glaskuppel: Sockelring, Streben, Scheiben
    b.drehkoerper(CR, [(KR - .22, 0), (KR + .5, 0), (KR + .42, .5), (KR + .16, Y0 + SOCKEL - .12), (KR + .1, Y0 + SOCKEL), (KR - .22, Y0 + SOCKEL)], (KX, 0, KZ), LIEGE, 64); b.ring(MI, KR + .02, .11, (KX, Y0 + SOCKEL + .03, KZ), LIEGE, 72, 10); b.ring(VI, KR + .33, .022, (KX, .86, KZ), LIEGE, 72, 6)
    if not b.stufe:
        for k in range(24): a = k * PI / 12; b.kasten(DU, (.02, 1.0, .03), (KX + math.sin(a) * (KR + .32), .72, KZ + math.cos(a) * (KR + .32)), (-.24, a, 0), fase=0)
        for k in range(12): a = k * PI / 6 + .13; b.kasten(MI, (.6, .34, .06), (KX + math.sin(a) * (KR + .4), .62, KZ + math.cos(a) * (KR + .4)), (-.24, a, 0), fase=.012)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3 if b.stufe < 2 else 2, radius=KR); bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(-PI / 2, 3, 'X'), verts=bm.verts)
    bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), dist=1e-4, plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True)
    M = Matrix.Translation((KX, Y0 + SOCKEL, KZ)); K = [(M @ e.verts[0].co, M @ e.verts[1].co) for e in bm.edges if max(e.verts[0].co.y, e.verts[1].co.y) > .02]; E_ = [M @ v.co for v in bm.verts if v.co.y > .02]
    for p, q in K: b.stab(HE, p, q, .05 if b.stufe < 2 else .13, 8)
    for p in E_: b.kugel(MI, .105, tuple(p), seg=12) if b.stufe < 1 else None
    b._rein(GL, bm, M)
    b.zylinder(MI, .7, .55, .3, (KX, Y0 + SOCKEL + KR + .12, KZ), LIEGE, 24, fase=.04); b.zylinder(DU, .4, .4, .2, (KX, Y0 + SOCKEL + KR + .34, KZ), LIEGE, 20, fase=.03)
def gang(b):                                                      # Verbindung zur Kuppel
    x0, x1 = HX - .1, KX - KR + .75; m, l = (x0 + x1) / 2, x1 - x0
    for s in (-1, 1): b.kasten(CR, (l, 2.1, .12), (m, Y0 + 1.05, KZ + s * 1.16), fase=.03); b.kasten(CR, (l, .12, .6), (m, Y0 + 2.3, KZ + s * .95), (s * .8, 0, 0), fase=.03); b.kasten(GR, (l, .24, .14), (m, Y0 + .5, KZ + s * 1.17), fase=.02)
    b.kasten(CR, (l, .12, 1.5), (m, Y0 + 2.5, KZ), fase=.03)
    for x in (x0 + .5, m, x1 - .2):
        for s in (-1, 1): b.kasten(MI, (.16, 2.2, .1), (x, Y0 + 1.1, KZ + s * 1.24), fase=.02)
        b.kasten(MI, (.16, .1, 1.7), (x, Y0 + 2.6, KZ), fase=.02)
def schlafkuppel(b):                                              # aufgeblasene Stoffkuppel mit Gurten
    c = V3((-14.6, 0, -21)); R, H = 4.3, 4.3; n = 12
    for k in range(n):
        a0, a1 = k * 2 * PI / n, (k + 1) * 2 * PI / n
        def p(u, v):
            a = a0 + (a1 - a0) * u; w = v * PI / 2 * .97; bauch = 1 + .035 * math.sin(PI * u) * math.cos(w) ** .5; r = R * math.cos(w) ** .62 * bauch; return c + V3((math.sin(a) * r, .25 + H * math.sin(w) ** .9, math.cos(a) * r))
        schale(b, PL if k % 3 else CR if 0 else PL, p, 6, 14, .02, False)
        if b.stufe < 2: P = [p(0, j / 12) for j in range(13)]; [b.stab(GR if k % 2 else MI, u + (u - c).normalized() * .02, v + (v - c).normalized() * .02, .055, 6) for u, v in zip(P, P[1:])]
    b.drehkoerper(DU, [(R - .4, 0), (R + .25, 0), (R + .22, .3), (R - .1, .34)], tuple(c), LIEGE, 48); b.zylinder(MI, .8, .6, .3, tuple(c + V3((0, H + .28, 0))), LIEGE, 24, fase=.05); b.kugel(BE, .1, tuple(c + V3((0, H + .5, 0))), seg=12)
    for a in (.3, 1.3): fenster(b, c + V3((math.sin(a) * (R - .02), 2.0, math.cos(a) * (R - .02))), a, .34)
    b.zylinder(CR, 1.25, 1.25, 4.4, (-8.6, 1.5, -21), QUER, 28, fase=.03); [b.ring(MI, 1.27, .07, (x, 1.5, -21), QUER, 32, 8) for x in (-10.1, -8.9, -7.7, -6.6)]; b.kasten(DU, (3.8, .5, 1.8), (-8.6, .25, -21), fase=.03)
def mast(b):                                                      # Funkmast mit Schüssel
    x, z, H = -25, -12, 14.5; e = [(math.sin(k * 2 * PI / 3) * 1.1, math.cos(k * 2 * PI / 3) * 1.1) for k in range(3)]; n = 9
    for k, (u, v) in enumerate(e):
        b.zylinder(DU, .34, .3, .24, (x + u, .12, z + v), LIEGE, 16, fase=.03); P = lambda t, u=u, v=v: V3((x + u * (1 - .78 * t), .2 + (H - .2) * t, z + v * (1 - .78 * t))); u2, v2 = e[(k + 1) % 3]; Q = lambda t, u=u2, v=v2: V3((x + u * (1 - .78 * t), .2 + (H - .2) * t, z + v * (1 - .78 * t)))
        b.stab(MI if b.stufe < 2 else HE, P(0), P(1), .07 if b.stufe < 2 else .13, 8)
        for i in range(n): b.stab(HE, P(i / n), Q((i + 1) / n), .03, 6); b.stab(HE, P((i + 1) / n), Q((i + 1) / n), .03, 6)
    for y, m in ((5.2, 'haut_rot'), (9.6, 'haut_rot')): b.zylinder(m, .82 - y * .035, .8 - y * .035, .5, (x, y, z), LIEGE, 6, False)
    b.zylinder(MI, .34, .34, .5, (x, H + .1, z), LIEGE, 18, fase=.04); b.stab(MB, (x, H, z), (x, H + 2.6, z), .04, 8); b.kugel(RO, .16, (x, H + 2.7, z), seg=14)
    b.rahmen((x + .3, 10.9, z + .5), .5); b.drehkoerper(HE, [(.05, 0), (.6, .1), (1.15, .36), (1.5, .72), (1.55, .74), (1.16, .32), (.6, .05), (.05, -.05)], (0, 0, .3), (-.62, 0, 0), 36); b.kasten(DU, (.4, .4, .5), (0, -.05, .1), (-.62, 0, 0), fase=.05); f = V3((0, .72, 1.3)); b.kugel(DU, .1, tuple(f), seg=12); [b.stab(MB, f, V3((math.sin(a) * 1.2, .24 + math.cos(a) * .98 + .1, .75 + -math.cos(a) * .68 + .1)), .02, 6) for a in (0, 2.1, 4.2)]; b.rahmen()
    b.rahmen((x - .2, 7.6, z + .6), -.7); b.drehkoerper(CR, [(.04, 0), (.4, .07), (.75, .24), (.78, .25), (.42, .03), (.04, -.04)], (0, 0, .3), (-.2, 0, 0), 28); b.kasten(DU, (.24, .24, .4), (0, 0, .15), fase=.03); b.rahmen()
    b.kasten(GR, (1.2, 1.3, .8), (x + 2.1, .75, z + .4), fase=.05); b.kasten(DU, (1.3, .16, .9), (x + 2.1, .08, z + .4), fase=.02); b.gitter((x + 2.1, .85, z + .81), .7, .5, (0, 0, 1), 6, MI, MD); b.kasten('leucht_gruen', (.05, .05, .02), (x + 1.65, 1.25, z + .81), fase=0); b.stab('gummi', (x + 1.5, .1, z + .3), (x + .5, .12, z), .05, 8)
def solar(b):                                                     # vier Tafeln hinter dem Haus, zur Sonne gekippt
    for i, x in enumerate((-13.5, -4.5, 4.5, 13.5)):
        z = -38; b.zylinder(DU, .7, .5, .3, (x, .15, z), LIEGE, 20, fase=.05); b.stab(MI, (x, .2, z), (x, 2.6, z), .16, 14); b.rahmen((x, 2.8, z), -.55); K = (-.0 + 1.02, 0, 0); q = Matrix.Rotation(1.02, 4, 'X')
        b.kasten(MI, (.3, .3, 1.2), (0, -.1, 0), fase=.05); b.kasten(MI, (6.6, .14, .16), (0, 0, 0), fase=.03); b.kasten(HE, (7.3, 3.7, .06), q @ V3((0, 0, .1)), (0, 0, 0) if 0 else tuple((Matrix.Rotation(1.02 - PI / 2, 4, 'X')).to_euler()), fase=.012)
        L = Matrix.Translation((0, .14, .06)) @ Matrix.Rotation(1.02 - PI / 2, 4, 'X')
        for u in range(6):
            for v in range(3): I.kasten_an(b, 'haut_solar', L, (1.14, 1.14, .03), (-3.0 + u * 1.2, -1.2 + v * 1.2, .1), fase=.006) if b.stufe < 2 else None
        if b.stufe == 2: I.kasten_an(b, 'haut_solar', L, (7.1, 3.5, .03), (0, 0, .1), fase=0)
        b.rahmen(); [b.stab(DU, (x + s * .1, .9, z - .1), (x + s * 2.2, 2.5, z - .8), .05, 8) for s in (-1, 1)]
def tanks(b):
    for x, m, t in ((-3.4, HE, 'O2'), (-.6, CR, 'H2O'), (2.2, HE, 'O2')):
        z = -28.6; b.zylinder(m, .95, .95, 2.6, (x, 1.9, z), LIEGE, 32); b.kugel(m, .95, (x, 3.2, z), seg=32, scale=(1, .5, 1)); b.kugel(m, .95, (x, .6, z), seg=32, scale=(1, .4, 1)); [b.ring(MI, .96, .05, (x, y, z), LIEGE, 36, 8) for y in (.9, 2.9)]; b.zylinder(GR, .965, .965, .34, (x, 2.3, z), LIEGE, 32, False)
        for k in range(4): a = k * PI / 2 + .78; b.stab(MI, (x + math.sin(a) * .8, .05, z + math.cos(a) * .8), (x + math.sin(a) * .8, 1.2, z + math.cos(a) * .8), .06, 8); b.zylinder(DU, .16, .16, .06, (x + math.sin(a) * .8, .03, z + math.cos(a) * .8), LIEGE, 12)
        b.schrift(CR if m == HE else DU, t, .42, (x, 1.6, z - .952), (0, 0, -1), (-1, 0, 0), fett=True); b.stab(MB, (x, 3.6, z), (x, 3.85, z), .06, 8); b.stab(MB, (x, 3.85, z), (x, 3.85, z + 3.4), .045, 8); b.stab(MB, (x, 3.85, z + 3.4), (x, 3.4, z + 4.0), .045, 8)
def windsack(b):                                                  # Hier weht nie ein Wind: Der Windsack hängt schlaff herunter
    x, z, H = 14.5, 0.5, 6.4; b.zylinder(DU, .34, .26, .16, (x, .08, z), LIEGE, 18, fase=.03); b.stab(HE, (x, .1, z), (x, H, z), .06, 12); b.kugel(RO, .09, (x, H + .12, z), seg=12); b.stab(MB, (x, H - .15, z), (x + .5, H - .15, z), .03, 8); b.ring(MB, .27, .022, (x + .5, H - .2, z), LIEGE, 24, 6)
    P = [(.26, 0), (.25, -.3), (.2, -.62), (.21, -.95), (.15, -1.28), (.16, -1.6), (.1, -1.92), (.11, -2.2)]
    for k, ((ra, ya), (rc, yc)) in enumerate(zip(P, P[1:])): b.drehkoerper('stoff_rot' if k % 2 == 0 else 'stoff_weiss', [(ra, ya), ((ra + rc) / 2 + .015, (ya + yc) / 2), (rc, yc)], (x + .5 - k * .02, H - .2, z + .015 * k), LIEGE, 14)
def kistenplatz(b):                                               # hier stellt Astro die Lieferungen ab; dazu alte Kisten und ein Handkarren
    r = random.Random(5); b.kasten('boden_posten', (6.2, .06, 4.2), (-15, .03, -8), fase=.01); [b.kasten('warn', (6.2 if k < 2 else .1, .01, .1 if k < 2 else 4.2), (-15 + (0, 0, -3.05, 3.05)[k], .065, -8 + (2.05, -2.05, 0, 0)[k]), fase=0) for k in range(4)]
    b.rahmen((6.8, 0, -9.6), .5); b.kasten(HO, (1.5, .08, .9), (0, .5, 0), fase=.015); [b.kasten(GR, (1.5, .26, .05), (0, .66, s * .44), fase=.012) for s in (-1, 1)]; [b.kasten(GR, (.05, .26, .9), (s * .74, .66, 0), fase=.012) for s in (-1, 1)]; [b.zylinder('gummi', .26, .26, .1, (sx * .45, .26, sz * .52), (0, 0, 0), 22, fase=.02) or b.zylinder(MB, .1, .1, .12, (sx * .45, .26, sz * .52), (0, 0, 0), 12) for sx in (-1, 1) for sz in (-1, 1)]; b.stab(MB, (.75, .5, 0), (1.5, .9, 0), .025, 8); b.stab(MB, (1.5, .9, -.2), (1.5, .9, .2), .022, 8); [sack(b, r, (-.3 + k * .32, .66 + (k % 2) * .02, 0), PI / 2, (.7, .24, .34)) for k in range(3)]; b.rahmen()
def topf(b, p, r=.16, art=0):                                     # Blumentopf, art 1 = mit Pflanze
    p = V3(p); b.drehkoerper(TO, [(.01, 0), (r * .72, 0), (r * .98, r * 1.5), (r * 1.1, r * 1.5), (r * 1.1, r * 1.85), (r * .95, r * 1.85), (r * .9, r * 1.6), (.01, r * 1.6)], tuple(p), LIEGE, 20)
    if art: q = random.Random(int(p.x * 91 + p.z * 37)); [blatt(b, 'blatt' if k % 2 else 'blatt_hell', p + V3((0, r * 1.5, 0)), k * 2.4 + q.random(), r * q.uniform(1.6, 2.6), r * .6, 1.35 - .05 * k, 1.1) for k in range(8)]
def aussen(b):
    r = random.Random(11); boden_halle(b); halle(b); windfang(b)
    b.loch = (HX - .5, KX - KR + 1.1, Y0 - .02, Y0 + 2.45, KZ - 1.12, KZ + 1.12); kuppel(b); b.loch = None; gang(b); schlafkuppel(b); mast(b); solar(b); tanks(b); windsack(b); kistenplatz(b)
    zv, zh = ZM + RB + .34, ZM - RB - .4
    wall(b, r, [(-6.7, zv), (-1.8, zv)], 4); wall(b, r, [(1.8, zv), (6.7, zv)], 4); wall(b, r, [(6.6, zh), (-6.7, zh)], 11, 2); wall(b, r, [(-6.95, zh), (-6.95, -22.8)], 9, 1); wall(b, r, [(-6.95, -19.3), (-6.95, zv)], 6, 1); wall(b, r, [(7.0, -18.6), (7.0, zv)], 5, 1); wall(b, r, [(7.0, zh), (7.0, -22.3)], 9, 1)
    wall(b, r, [(-14.6 + math.sin(a) * 4.85, -21 + math.cos(a) * 4.85) for a in [1.95 + k * .42 for k in range(7)]], 7, 2); wall(b, r, [(KX + math.sin(a) * 7.75, KZ + math.cos(a) * 7.75) for a in [1.7 + k * .3 for k in range(9)]], 3, 1)
    for x, z in ((-3.2, -10.2), (3.2, -10.2), (-3.2, -4.4), (3.2, -4.4), (-11.4, -10.6), (11.5, -11.4)): lampe(b, x, z)
    if not b.stufe: [topf(b, (s * 1.95, 0, -12.3), .24, 0) for s in (-1, 1)]; [b.kugel('bluete' if s < 0 else 'bluete_rosa', .07, (s * 1.95 + math.sin(k * 2.1) * .13, .72 + .05 * (k % 2), -12.3 + math.cos(k * 2.1) * .13), seg=10) or b.stab('blatt', (s * 1.95, .4, -12.3), (s * 1.95 + math.sin(k * 2.1) * .13, .7, -12.3 + math.cos(k * 2.1) * .13), .012, 5) for s in (-1, 1) for k in range(5)]

# ---------- Innen ----------
def innen(b):
    r = random.Random(8); I.H, I.M, I.D, I.O, I.T = CR, MI, DU, GR, BE; t = bei_hoehe(3.25)
    # Verkleidung: Holz unten, helle Felder oben, dunkle Fugen
    n = 5; w = 2 * HX / n; F = [0, .11, .25, .39, .5, .61, .75, .89, 1]
    schale(b, DU, lambda u, v: (lambda q: V3((HX - 2 * HX * v, q[1], q[0])))(bogen(t + (1 - t) * u, -.1)), 24, 5, .0, False)
    for x0, x1 in ((-HX, -1.28), (1.28, HX)): schale(b, DU, lambda u, v: (lambda q: V3((x1 - (x1 - x0) * v, q[1], q[0])))(bogen(t * u, -.1)), 10, 3, .0, False)
    for i in range(n):
        x0, x1 = -HX + i * w + .05, -HX + (i + 1) * w - .05
        for k, (s0, s1) in enumerate(zip(F, F[1:])):
            if i == 2 and s0 < t:
                if s1 <= t + .02: continue
                s0 = t + .004
            m = HO if k in (0, 7) else CR; schale(b, m, (lambda x0, x1, s0, s1: lambda u, v: (lambda q: V3((x1 - (x1 - x0) * v, q[1], q[0])))(bogen(s0 + .002 + (s1 - s0 - .004) * u, -.1)))(x0, x1, s0, s1), 6, 4, .035)
    for i in range(n + 1):
        x = max(-HX + .08, min(HX - .08, -HX + i * w)); P = [bogen(k / 26, -.17) for k in range(27)]
        for (za, ya), (zc, yc) in zip(P, P[1:]):
            if i in (2, 3) and za > ZM + 3 and min(ya, yc) < 3.0 and za > ZM and abs(x) < 1.2: continue
            a, c = V3((x, ya, za)), V3((x, yc, zc)); q = c - a; b.kasten(GR, (.09, .08, q.length + .03), (a + c) / 2, (math.atan2(-q.y, q.z), 0, 0), fase=.012)
    # Stirnwände: Holzbretter
    for s in (-1, 1):
        for k in range(16):
            z0, z1 = -RB + k * .5 + .008, -RB + (k + 1) * .5 - .008; y0 = 2.55 if s > 0 and abs((z0 + z1) / 2 + ZM - KZ) < 1.4 else 0; q = [(z0, y0), (z1, y0)] + [(z, max(y0, WAND + math.sqrt(max(0, (RB - .11) ** 2 - z * z)))) for z in [z1 + (z0 - z1) * e / 4 for e in range(5)]]
            for m, t, d, w in ((HO, .05, .07, 0), (DU, .02, .03, .012)): b.platte(m, [(-s * (a + (w if a > (z0 + z1) / 2 else -w)), c) for a, c in q], t, (s * (HX - d), Y0, ZM), (0, s * PI / 2, 0), .01 if not w else 0)
        if s > 0: [b.kasten(HO, (.5, 2.6, .5), (HX - .02, Y0 + 1.3, KZ + e * 1.33), fase=.03) for e in (-1, 1)]; b.kasten(HO, (.5, .3, 3.16), (HX - .02, Y0 + 2.58, KZ), fase=.03)          # Rahmen um den Gang zur Kuppel
        fenster(b, (s * (HX - .1), 2.3, ZM + (2.7 if s > 0 else 2)), -s * PI / 2, .34 if s > 0 else .42, True); 
        if s < 0: fenster(b, (-HX + .1, 2.3, ZM - 2), PI / 2, .42, True); b.rahmen((-HX + .12, Y0, -21), PI / 2); b.kasten(MI, (1.3, 2.2, .06), (0, 1.1, 0), fase=.03); b.zylinder(GR, .55, .55, .06, (0, 1.15, .05), (0, 0, 0), 32, fase=.02); b.ring(MB, .2, .02, (0, 1.15, .13), (0, 0, 0), 24, 8); [b.stab(MB, (math.sin(q) * -.2, 1.15 - math.cos(q) * .2, .13), (math.sin(q) * .2, 1.15 + math.cos(q) * .2, .13), .014, 6) for q in (.4, .4 + PI / 2)]; b.zylinder(MB, .05, .05, .08, (0, 1.15, .1), (0, 0, 0), 16, fase=.01); b.rahmen()
    for x in (-4.6, -2.4, 2.4, 4.6): b.kasten(HO, (1.24, 1.24, .12), (x, Y0 + 1.25, ZM + RB - .13), fase=.02); fenster(b, (x, Y0 + 1.25, ZM + RB - .18), PI, .38, True)
    # Dielen, Teppich
    for k in range(17):
        z = ZM - RB + .28 + k * .46
        if z > ZM + RB - .2: continue
        for q in range(9): x = -HX + .1 + (q + (.5 if k % 2 else .1)) * 1.6; x0, x1 = max(-HX + .08, x - .795), min(HX - .08, x + .795); x1 - x0 > .05 and b.kasten('boden_holz', (x1 - x0, .05, .45), ((x0 + x1) / 2, Y0 - .025, z), fase=.006)
    b.kasten(DU, (2 * HX, .04, 2 * RB), (0, Y0 - .07, ZM), fase=0)
    for s in (-1, 1): b.kasten(HO, (.36, 2.72, .8), (s * 1.5, Y0 + 1.36, ZM + RB - .4), fase=.03); b.kasten(GR, (.1, 2.72, .06), (s * 1.36, Y0 + 1.36, ZM + RB - .82), fase=.015)      # Portal zum Windfang
    b.kasten(HO, (3.36, .4, .8), (0, Y0 + 2.9, ZM + RB - .4), fase=.03); b.kasten(GR, (2.82, .1, .06), (0, Y0 + 2.76, ZM + RB - .82), fase=.015); b.schrift(CR, 'SCHUHE ABKLOPFEN', .13, (0, Y0 + 2.93, ZM + RB - .812), (0, 0, -1), (-1, 0, 0), fett=True)
    b.drehkoerper('stoff_rot', [(.01, .012), (1.25, .012), (1.27, 0)], (-2.4, Y0, -19.6), LIEGE, 48); b.drehkoerper('stoff_sand', [(.01, .016), (1.02, .016)], (-2.4, Y0, -19.6), LIEGE, 48); b.drehkoerper(GR if 0 else 'stoff_petrol', [(.01, .02), (.75, .02)], (-2.4, Y0, -19.6), LIEGE, 40); b.drehkoerper('stoff_sand', [(.01, .024), (.3, .024)], (-2.4, Y0, -19.6), LIEGE, 32)
    # Windfang innen: Wände, Boden, Haken mit Schürze und Gießkanne
    z0, z1 = ZM + RB - .1, -12.75; m, l = (z0 + z1) / 2, z1 - z0
    for s in (-1, 1): b.kasten(HO, (.04, 1.05, l), (s * 1.33, Y0 + .53, m), fase=.01); b.kasten(CR, (.04, 1.25, l), (s * 1.33, Y0 + 1.72, m), fase=.01); b.kasten(MB, (.05, .03, l), (s * 1.32, Y0 + 1.08, m), fase=.006); b.kasten(CR, (.6, .04, l), (s * 1.1, Y0 + 2.62, m), (0, 0, -s * .82), fase=.01)
    b.kasten(CR, (1.8, .04, l), (0, Y0 + 2.86, m), fase=.01); b.kasten('boden_posten', (2.62, .05, l + .3), (0, Y0 - .025, m), fase=.01); b.kasten('gummi', (1.5, .02, 1.0), (0, Y0 + .01, m + .5), fase=.006); I.deckenlicht(b, 0, Y0 + 2.86, m, .3, 1.2, I.WARM, 1.2, 4)
    for k, c in enumerate((GR, 'stoff_rot', 'stoff_sand')): z = -15.2 + k * .55; b.stab(MB, (1.3, Y0 + 1.75, z), (1.2, Y0 + 1.78, z), .015, 6); I.kissen(b, c if c != GR else 'stoff_moos', (.1, .8 - .12 * k, .34), (1.22, Y0 + 1.36 + .06 * k, z), (0, 0, 0), .6, 14)
    # Küche hinten links, Tisch vor dem Fenster, Auftragstafel daneben, Pflanztisch rechts, Regale
    zr = lambda y: ZM - math.sqrt(max(0, (RB - .15) ** 2 - max(0, y - Y0 - WAND) ** 2))
    b.rahmen((-5.0, Y0, -23.75), 0); I.kueche(b, 2.0, .62, 1.42, False); b.rahmen()
    b.rahmen((-5.9, Y0, -17.9), PI / 2); I.bank_tisch(b, 1.7, False); b.rahmen(); b.zylinder(HO, .55, .55, .05, (-4.55, Y0 + .74, -17.9), LIEGE, 32, fase=.012); b.stab(DU, (-4.55, Y0, -17.9), (-4.55, Y0 + .72, -17.9), .05, 12); b.zylinder(DU, .28, .24, .04, (-4.55, Y0 + .02, -17.9), LIEGE, 20); b.drehkoerper(CR, [(.01, .77), (.05, .77), (.055, .86), (.045, .86), (.04, .78), (.01, .78)], (-4.8, Y0, -17.75), LIEGE, 18); topf(b, (-4.4, Y0 + .77, -18.1), .08, 1)
    b.zylinder(HO, .22, .2, .06, (-3.6, Y0 + .48, -17.6), LIEGE, 24, fase=.015); [b.stab(HO, (-3.6 + math.sin(k * 2.1) * .1, Y0 + .46, -17.6 + math.cos(k * 2.1) * .1), (-3.6 + math.sin(k * 2.1) * .2, Y0, -17.6 + math.cos(k * 2.1) * .2), .02, 8) for k in range(3)]
    x, z = -2.56, -23.72; b.kasten(DU, (2.0, 1.45, .06), (x, 1.95, z), fase=.02); b.kasten(HO, (2.14, .1, .1), (x, 2.7, z + .02), fase=.02); b.kasten(HO, (2.14, .1, .1), (x, 1.2, z + .02), fase=.02); [b.kasten(HO, (.1, 1.6, .1), (x + s * 1.02, 1.95, z + .02), fase=.02) for s in (-1, 1)]; b.kasten(RA, (1.4, .03, .05), (x, 2.8, z + .14), fase=0); b.lampe((x, 2.75, z + .4), I.WARM, .5, 2.5)
    b.rahmen((2.3, Y0, -23.55), 0); b.kasten(HO, (3.4, .07, .8), (0, .9, .4), fase=.015); [b.kasten(HO, (.1, .88, .1), (sx * 1.6, .44, .1 + sz * .6), fase=.012) for sx in (-1, 1) for sz in (0, 1)]; b.kasten(HO, (3.2, .05, .66), (0, .28, .4), fase=.012); [topf(b, (-1.45 + k * .36, .94, .28 + (k % 2) * .2), .09 + .02 * (k % 3), k % 4 != 3) for k in range(9)]; [topf(b, (-1.3 + k * .5, .31, .4), .13, 0) for k in range(4)]; [sack(b, r, (.9 + k * .4, .42, .4), PI / 2, (.5, .24, .34)) for k in range(2)]
    b.drehkoerper(GR, [(.01, 0), (.13, 0), (.13, .24), (.1, .28), (.01, .28)], (1.42, .935, .5), LIEGE, 22); b.stab(GR, (1.32, 1.0, .5), (1.05, 1.24, .5), .02, 8); b.kasten(RA, (2.6, .03, .05), (0, 1.9, .3), fase=0); b.kasten(DU, (2.7, .05, .1), (0, 1.93, .3), fase=.01); [b.stab(DU, (s * 1.2, 1.95, .3), (s * 1.2, 2.5, .3), .012, 6) for s in (-1, 1)]; [b.lampe((q, 1.8, .4), I.WARM, .5, 2.6) for q in (-.9, .9)]; b.rahmen()
    b.rahmen((4.3, Y0, -16.3), PI); [b.kasten(HO, (2.6, .05, .34), (0, y, .2), fase=.01) for y in (.3, .75)]; [b.kasten(HO, (.06, .95, .34), (s * 1.3, .47, .2), fase=.01) for s in (-1, 0, 1)]; [b.kasten(r.choice([GR, 'haut_rot', CR, MI, 'stoff_petrol']), (.05, .26, .2), (-1.15 + k * .062, .46, .2), (0, 0, r.uniform(-.06, .06)), fase=.004) for k in range(17)]; [topf(b, (.35 + k * .34, .775, .2), .1, 1) for k in range(3)]; [b.drehkoerper(('terrakotta_hell', CR, GR)[k % 3], [(.01, 0), (.07, 0), (.09, .1), (.05, .18), (.06, .2), (.01, .2)], (-1.05 + k * .24, .775, .2), LIEGE, 16) for k in range(5)]; b.rahmen()
    b.kissen = None; I.kissen(b, 'stoff_senf2', (.9, .5, .9), (4.9, Y0 + .24, -18.4), (0, .3, 0), .7, 24); I.kissen(b, 'stoff_senf2', (.86, .6, .3), (5.2, Y0 + .52, -18.15), (-.35, .9, 0), .7, 22)
    # Lampen: drei Körbe an Kabeln
    for x in (-3.6, 0, 3.6): b.stab(DU, (x, Y0 + 2.75, ZM), (x, Y0 + WAND + RB - .1, ZM), .012, 6); b.drehkoerper('stoff_korb', [(.05, .34), (.2, .3), (.36, .12), (.38, 0)], (x, Y0 + 2.45, ZM), LIEGE, 26); b.kugel(RA, .13, (x, Y0 + 2.52, ZM), seg=16); b.lampe((x, Y0 + 2.3, ZM), I.WARM, 2.6, 6)
    # Girlande am Dach
    for k in range(40): x = -HX + .3 + k * .32; y = Y0 + 3.85 - .16 * abs(math.sin(k * .392)); b.kugel(BE if k % 2 else RA, .032, (x, y, ZM + 2.35), seg=8)
    gewaechshaus(b, r)
    # Gang innen
    x0, x1 = HX - .1, KX - KR + .8; m, l = (x0 + x1) / 2, x1 - x0; b.kasten('boden_holz', (l + .3, .05, 2.24), (m, Y0 - .025, KZ), fase=.008)
    for s in (-1, 1): b.kasten(CR, (l, 2.05, .04), (m, Y0 + 1.03, KZ + s * 1.08), fase=.01); b.kasten(HO, (l, .1, .06), (m, Y0 + .95, KZ + s * 1.06), fase=.01); b.kasten(CR, (l, .04, .56), (m, Y0 + 2.24, KZ + s * .9), (s * .8, 0, 0), fase=.01)
    b.kasten(CR, (l, .04, 1.44), (m, Y0 + 2.42, KZ), fase=.01); I.deckenlicht(b, m, Y0 + 2.4, KZ, 1.8, .22, I.WARM, 3, 6)
    for x in (x0 + .06, x1 - .04):
        for s in (-1, 1): b.kasten(GR, (.14, 2.3, .12), (x, Y0 + 1.15, KZ + s * 1.06), fase=.02)
        b.kasten(GR, (.14, .14, 2.1), (x, Y0 + 2.38, KZ), fase=.02)
BEETE = [(-1.12, .62), (.98, 2.16), (2.52, 3.72)]                      # Winkel der drei Ringbeete, gemessen ab +z über +x; bei −x (270°) kommt der Gang herein
BEETE = [(-1.05, .72), (.98, 2.16), (2.42, 4.19)]
RI, RA_ = 3.7, 5.9                                                    # Ringbeete: innen, außen
def ringbeet(b, a0, a1, y0, y1):
    P = lambda a, r, y: V3((KX + math.sin(a) * r, y, KZ + math.cos(a) * r)); n = max(2, round((a1 - a0) * 8))
    schale(b, HO, lambda u, v: P(a1 - (a1 - a0) * u, RI, y0 + (y1 - y0) * v), n, 1, .05); schale(b, HO, lambda u, v: P(a0 + (a1 - a0) * u, RA_, y0 + (y1 - y0) * v), n, 1, .05)
    for a, s in ((a0, 1), (a1, -1)): c = P(a, (RI + RA_) / 2, (y0 + y1) / 2); b.kasten(HO, (.07, y1 - y0, RA_ - RI), c, (0, a, 0), fase=.012)
    schale(b, 'boden_erde', lambda u, v: P(a0 + .01 + (a1 - a0 - .02) * u, RI + .04 + (RA_ - RI - .08) * v, y1 - .08 + .03 * math.sin(u * 23 + v * 7)), n * 3, 6, .0, False)
    for k in range(n + 1): a = a0 + (a1 - a0) * k / n; b.kasten(GR, (.08, y1 - y0 + .02, .05), P(a, RI - .05, (y0 + y1) / 2), (0, a, 0), fase=.01)
    schale(b, GR, lambda u, v: P(a0 + (a1 - a0) * u, RI - .1 + .24 * v, y1), n * 2, 1, .035)
def gewaechshaus(b, r):
    b.drehkoerper('boden_kies', [(.01, Y0 - .02), (KR - .2, Y0 - .02)], (KX, 0, KZ), LIEGE, 48); P = lambda a, q, y=Y0: V3((KX + math.sin(a) * q, y, KZ + math.cos(a) * q)); b.loch = (HX - .5, KX - KR + 1.1, Y0 - .02, Y0 + 2.45, KZ - 1.12, KZ + 1.12); b.drehkoerper(CR, [(KR - .24, Y0), (KR - .24, Y0 + SOCKEL)], (KX, 0, KZ), LIEGE, 64); b.loch = None
    for q, w in ((2.05, .5), (2.65, .55), (3.25, .5)):                   # Trittplatten rundherum
        n = round(2 * PI * q / .62)
        for k in range(n): a = k * 2 * PI / n + q; b.kasten('terrakotta_hell' if r.random() < .3 else TO, (.57, .03, w), P(a, q, Y0 - .012 + r.random() * .008), (0, a, 0), fase=.008)
    for k in range(6): b.kasten(HO, (.42, .05, 1.8), (KX - 6.35 + k * .5 + (0), Y0 - .01, KZ), fase=.008)
    for a0, a1 in BEETE: ringbeet(b, a0, a1, Y0, Y0 + .82)
    b.drehkoerper(HO, [(1.4, 0), (1.62, 0), (1.62, .8), (1.68, .8), (1.68, .86), (1.42, .86), (1.42, .7)], (KX, Y0, KZ), LIEGE, 40); [b.ring(MB, 1.625, .014, (KX, Y0 + y, KZ), LIEGE, 44, 6) for y in (.16, .64)]; b.drehkoerper('boden_erde', [(1.44, .72), (.8, .78), (.01, .8)], (KX, Y0, KZ), LIEGE, 32)
    # Lichtring mit violetten Pflanzenlampen, hängt an den Streben
    b.ring(MI, 4.3, .07, (KX, 5.0, KZ), LIEGE, 60, 8)
    for k in range(12): a = k * PI / 6 + .26; b.kasten(DU, (.9, .09, .3), P(a, 4.55, 4.94), (0, a, 0), fase=.02); b.kasten(VI if k % 3 else RA, (.8, .015, .2), P(a, 4.55, 4.89), (0, a, 0), fase=0); b.lampe(P(a, 4.5, 4.7), (.72, .5, 1.0) if k % 3 else I.WARM, 1.5, 6.5)
    for k in range(6): a = k * PI / 3; b.stab(MB, P(a, 4.3, 5.0), P(a, 3.9, 7.0), .015, 6)
    for a0, a1 in BEETE:                                                  # Bewässerung
        n = 10; Q = [P(a0 + .06 + (a1 - a0 - .12) * k / n, 4.8, Y0 + 1.0) for k in range(n + 1)]; [b.stab('gummi', u, v, .018, 8) for u, v in zip(Q, Q[1:])]; [b.stab(MB, P(a0 + .06 + (a1 - a0 - .12) * k / 5, 4.8, Y0 + .7), P(a0 + .06 + (a1 - a0 - .12) * k / 5, 4.8, Y0 + 1.02), .012, 6) for k in range(6)]
    b.drehkoerper(GR, [(.01, 0), (.3, 0), (.34, .9), (.3, .95), (.01, .95)], tuple(P(-1.32, 5.0)), LIEGE, 26); b.ring(MB, .33, .015, tuple(P(-1.32, 5.0, Y0 + .7)), LIEGE, 26, 6); [topf(b, P(-1.28 - .001 * k, 4.1 - k * .32, Y0), .12, 0) for k in range(1)]
B.MATERIALIEN.update({'stoff_senf2': ((.46, .27, .04), .92, 0, None, 0), 'stoff_korb': ((.36, .22, .10), .9, 0, None, 0)})
P_ = lambda a, q, y=Y0 + .76: V3((KX + math.sin(a) * q, y, KZ + math.cos(a) * q))
def salat(b, p, r, s=.2):
    [blatt(b, 'kohl' if k % 3 else 'blatt_hell', p, k * 2.4 + r.random(), s * r.uniform(.8, 1.15), s * .85, 1.35 - .85 * k / 12, .6) for k in range(12)]
def pflanzen(b, st):                                              # 0 Setzlinge, 1 Salat, 2 Tomaten, 3 Sonnenblumen und Kräuter, 4 blühender Baum und Ranken
    r = random.Random(40 + st); reihe = lambda i, n, q0, q1, m: [(BEETE[i][0] + .12 + (BEETE[i][1] - BEETE[i][0] - .24) * (k + .5) / n, q0 + (q1 - q0) * j / max(1, m - 1)) for k in range(n) for j in range(m)]
    if st == 0:
        for i in range(3):
            for a, q in reihe(i, 9, 4.05, 5.55, 3): p = P_(a + r.uniform(-.02, .02), q + r.uniform(-.05, .05)); [blatt(b, 'blatt_hell', p, k * 2.1 + r.random(), r.uniform(.07, .13), .045, 1.2, .5) for k in range(3)]
        for k in range(7): a = k * .9; p = V3((KX + math.sin(a) * (.5 + .5 * (k % 2)), Y0 + .78, KZ + math.cos(a) * (.5 + .5 * (k % 2)))); [blatt(b, 'blatt', p, j * 1.05 + a, r.uniform(.25, .4), .08, 1.25, 1.3) for j in range(6)]
    if st == 1:
        for a, q in reihe(0, 7, 4.05, 5.5, 3): salat(b, P_(a, q), r, r.uniform(.2, .27))
    if st == 2:
        for a, q in reihe(1, 5, 4.25, 5.35, 2):
            p = P_(a, q); H = r.uniform(1.5, 1.9); b.stab(HO, p, p + V3((0, H + .15, 0)), .013, 6); b.stab('blatt', p, p + V3((.02, H, .02)), .016, 6)
            for k in range(13): y = .2 + (H - .25) * k / 13; blatt(b, 'blatt' if k % 3 else 'blatt_hell', p + V3((0, y, 0)), k * 2.4, r.uniform(.24, .4), .15, .5, 1.1)
            for k in range(8): w = k * 1.9 + a; y = .35 + r.random() * (H - .55); b.kugel('tomate' if k % 4 else 'bluete', r.uniform(.04, .06), tuple(p + V3((math.sin(w) * .11, y, math.cos(w) * .11))), seg=10)
    if st == 3:
        for a, q in reihe(2, 7, 5.45, 5.45, 1):
            p = P_(a, q); H = r.uniform(1.3, 1.9); c = p + V3((0, H, 0)); b.stab('blatt', p, c, .02, 7); [blatt(b, 'blatt', p + V3((0, .25 + k * .2, 0)), k * 2.4, .36, .2, .5, 1.0) for k in range(6)]; d = a + PI; n = V3((math.sin(d), .35, math.cos(d))).normalized(); M = V3((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
            for k in range(16):
                w = k * PI / 8; bm = bmesh.new(); vs = [bm.verts.new(v) for v in ((.09, -.028, .02), (.2, -.038, .035), (.27, 0, .02), (.2, .038, .035), (.09, .028, .02))]; bm.faces.new(vs); b._rein('bluete', bm, Matrix.Translation(c) @ M @ Matrix.Rotation(w, 4, 'Z'))
            b.kugel('stoff_kern', .105, tuple(c), seg=16, scale=(1, 1, 1)) 
        for a, q in reihe(2, 11, 3.95, 4.65, 2): p = P_(a, q); m = r.choice(['blatt', 'blatt_hell', 'kohl']); [blatt(b, m, p, k * 1.3 + r.random(), r.uniform(.16, .3), .035, 1.4, .8) for k in range(9)]; r.random() < .4 and b.kugel('bluete_rosa', .03, tuple(p + V3((0, .27, 0))), seg=8)
    if st == 4:
        c = V3((KX, Y0 + .78, KZ)); Q = [c, c + V3((.06, .7, .03)), c + V3((-.05, 1.35, .08)), c + V3((.05, 1.95, 0))]; [b.stab(HO, u, v, .1 - k * .02, 12) for k, (u, v) in enumerate(zip(Q, Q[1:]))]; [b.kugel(HO, .098 - k * .02, tuple(q), seg=10) for k, q in enumerate(Q)]
        for k in range(11):
            w = k * 2.4; h = 1.1 + k * .11; s = Q[2] if k < 5 else Q[3]; e = c + V3((math.sin(w) * (1.15 - k * .04), h + .75, math.cos(w) * (1.15 - k * .04))); b.stab(HO, s, e, .03, 8)
            for j in range(44): d = V3((r.gauss(0, .32), r.gauss(0, .24), r.gauss(0, .32))); blatt(b, 'blatt' if j % 3 else 'blatt_hell', e + d, r.random() * 6.28, r.uniform(.2, .32), .15, r.uniform(-.3, 1.2), .9)
            for j in range(9): d = V3((r.gauss(0, .34), r.gauss(.05, .24), r.gauss(0, .34))); b.kugel('bluete_rosa', r.uniform(.03, .05), tuple(e + d), seg=7)
        for k in range(18):                                        # Ranken vom Lichtring
            a = k * PI / 9 + r.uniform(-.1, .1); p = P_(a, 4.3, 5.0); n = r.randint(4, 9); [blatt(b, 'blatt' if j % 2 else 'blatt_hell', p - V3((r.uniform(-.05, .05), j * .16, r.uniform(-.05, .05))), j * 2.2 + a, .2, .13, -.3, .8) for j in range(n)]; b.stab('blatt', p, p - V3((0, n * .16, 0)), .008, 5)

# ---------- Landeplatz und Weg: flache Platten, ohne Kollision ----------
def platz(b):
    c = V3((0, 0, 29)); P = lambda a, q, y=0: V3((math.sin(a) * q, y, c.z + math.cos(a) * q)); n = 48; r = random.Random(2)
    for k in range(n):
        a = (k + .5) * 2 * PI / n; b.kasten(CR if k % 4 == 0 else 'boden_posten', (3.42, .05, 1.1), P(a, 27.4, .02), (0, a, 0), fase=.012)
        if k % 4 == 0: b.zylinder(DU, .2, .17, .09, tuple(P(a, 28.7, .06)), LIEGE, 14, fase=.015); b.kugel(BE if k % 8 else 'leucht_gruen', .1, tuple(P(a, 28.7, .12)), seg=12)
    for k in range(20): a = (k + .5) * PI / 10; b.kasten('boden_posten' if k % 2 else CR, (2.05, .05, .7), P(a, 6.9, .02), (0, a, 0), fase=.012)
    for s in (-1, 1): b.kasten(GR, (.95, .05, 6.4), (s * 2.1, .02, c.z), fase=.012); b.kasten(GR, (.95, .05, 6.4), (s * .0 + (s * .0), .02, c.z), fase=.012) if 0 else None
    b.kasten(GR, (3.3, .05, .95), (0, .02, c.z), fase=.012)                          # das H in der Mitte
    for k in range(10): z = -9.9 + k * 1.15; b.kasten('boden_posten', (2.3, .05, 1.08), (r.uniform(-.03, .03), .015, z), (0, r.uniform(-.02, .02), 0), fase=.015); [b.kasten(BE, (.05, .015, .4), (s * 1.02, .045, z), fase=0) for s in (-1, 1)]
    for k in range(6): b.kasten('boden_posten', (1.1, .05, 1.6), (-2.2 - k * 1.7, .015, -8.0), (0, r.uniform(-.04, .04), 0), fase=.015)
def lieferkiste(b):
    b.kasten(HO, (1.0, .72, .8), (0, .4, 0), fase=.02); [b.kasten(MI, (1.05, .08, .85), (0, y, 0), fase=.015) for y in (.06, .74)]; [b.kasten(MI, (.08, .76, .08), (sx * .49, .4, sz * .39), fase=.015) for sx in (-1, 1) for sz in (-1, 1)]
    for s in (-1, 1): [b.kasten('boden_holz', (.86, .15, .02), (0, .2 + k * .19, s * .405), fase=.006) for k in range(3)]; b.kasten(GR, (.34, .26, .012), (0, .4, s * .42), fase=.004); b.kasten(MB, (.02, .05, .16), (s * .52, .52, 0), fase=.006)

# ---------- Flora: Gärtnerin aus einem großen Blumentopf, im Glaskopf wächst ihre eigene Pflanze ----------
def flora():
    teile = []
    def neu(n): b = Bau(n); teile.append(b); return b
    b = neu('FLORA_KOERPER')                                         # Ursprung auf dem Boden, Blick +z
    for k in range(3): a = k * 2 * PI / 3; e = V3((math.sin(a) * .23, .07, math.cos(a) * .23)); b.zylinder('gummi', .075, .075, .06, tuple(e), (0, a + PI / 2, 0), 20, fase=.015); b.zylinder(MB, .03, .03, .07, tuple(e), (0, a + PI / 2, 0), 12); b.stab(MI, e + V3((0, .02, 0)), (0, .24, 0), .026, 10)
    b.zylinder(MI, .12, .16, .1, (0, .24, 0), LIEGE, 24, fase=.02)
    b.drehkoerper(TO, [(.02, .28), (.24, .28), (.255, .31), (.36, .86), (.36, .88), (.02, .88)], (0, 0, 0), LIEGE, 48); b.drehkoerper('terrakotta_hell', [(.35, .85), (.405, .86), (.415, .9), (.415, 1.0), (.4, 1.03), (.34, 1.03), (.33, .98)], (0, 0, 0), LIEGE, 48); b.drehkoerper('boden_erde', [(.335, .99), (.1, 1.02), (.02, 1.02)], (0, 0, 0), LIEGE, 28)
    rr = lambda y: .255 + (y - .31) * .105 / .55
    schale(b, 'stoff_moos', lambda u, v: (lambda a, y: V3((math.sin(a) * (rr(y) + .006), y, math.cos(a) * (rr(y) + .006))))(-.85 + 1.7 * u, .36 + .44 * v), 16, 5, .012)                # Schürze
    schale(b, 'stoff_sand', lambda u, v: (lambda a, y: V3((math.sin(a) * (rr(y) + .02), y, math.cos(a) * (rr(y) + .02))))(-.42 + .84 * u, .44 + .16 * v), 10, 3, .012); b.ring('stoff_sand', rr(.81) + .012, .012, (0, .81, 0), LIEGE, 44, 6)
    for k, (m, h) in enumerate(((HO, .16), ('haut_rot', .13), (MB, .15))): a = -.24 + k * .2; b.stab(m, (math.sin(a) * .325, .56, math.cos(a) * .325), (math.sin(a) * .34, .56 + h, math.cos(a) * .34), .012, 8)
    for a, m in ((.95, 'bluete'), (1.25, 'bluete_rosa')): c = V3((math.sin(a) * .36, 1.05, math.cos(a) * .36)); [b.kugel(m, .02, tuple(c + V3((math.sin(q) * .025, .02 + math.cos(q) * .025, 0))), seg=8) for q in (0, 1.26, 2.5, 3.77, 5.0)]; b.kugel('stoff_kern', .016, tuple(c + V3((0, .02, .01))), seg=8)
    for s in (-1, 1): b.zylinder(MI, .07, .07, .08, (s * .36, .86, 0), QUER, 22, fase=.015)
    b = neu('FLORA_KOPF')                                            # Ursprung im Hals
    b.zylinder(MI, .1, .13, .08, (0, .03, 0), LIEGE, 24, fase=.015); b.drehkoerper(CR, [(.02, .06), (.2, .06), (.25, .1), (.262, .2), (.25, .3), (.235, .32), (.02, .32)], (0, 0, 0), LIEGE, 44)
    schale(b, DU, lambda u, v: (lambda a: V3((math.sin(a) * .262, .125 + .15 * v, math.cos(a) * .262)))(-.8 + 1.6 * u), 18, 3, .014)
    for s in (-1, 1): a = s * .34; b.kugel('leucht_gruen2', .036, (math.sin(a) * .272, .205, math.cos(a) * .272), seg=18, scale=(1, 1.25, .5)); b.kugel('bluete_rosa', .022, (math.sin(a * 1.75) * .276, .148, math.cos(a * 1.75) * .276), seg=10, scale=(1, .6, .4))
    Q = [V3((math.sin(q) * .28, .155 - .018 * math.cos(q * 9), math.cos(q) * .28)) for q in [-.13 + .26 * k / 6 for k in range(7)]]; [b.stab('leucht_gruen2', u, v, .006, 6) for u, v in zip(Q, Q[1:])]
    b.ring(MB, .238, .014, (0, .325, 0), LIEGE, 44, 8); b.kugel('glas_kuppel', .232, (0, .33, 0), True, 32, (1, 1, 1.25)); b.drehkoerper('boden_erde', [(.215, .325), (.02, .35)], (0, 0, 0), LIEGE, 24)
    r = random.Random(9); [blatt(b, 'blatt' if k % 3 else 'blatt_hell', V3((0, .335, 0)), k * 2.4, r.uniform(.14, .24), .075, 1.45 - .06 * k, .8) for k in range(12)]; b.stab('blatt', (0, .33, 0), (.01, .5, .02), .007, 6); [b.kugel('bluete_rosa', .021, (.01 + math.sin(q) * .028, .51 + .004, .02 + math.cos(q) * .028), seg=10) for q in (0, 1.26, 2.5, 3.77, 5.0)]; b.kugel('bluete', .018, (.01, .52, .02), seg=10)
    for s in (-1, 1): b.zylinder(GR, .055, .045, .04, (s * .268, .2, 0), QUER, 20, fase=.01)
    for s, n in ((1, 'L'), (-1, 'R')):                               # Arme: Ursprung in der Schulter
        b = neu('FLORA_ARM_' + n); e, h = V3((s * .07, -.22, .05)), V3((s * .02, -.32, .24)); b.kugel(MI, .062, (0, 0, 0), seg=18); b.stab(CR, (0, 0, 0), e, .042, 16); b.kugel(MI, .05, tuple(e), seg=16); b.stab(CR, e, h, .038, 16); b.ring('stoff_moos', .05, .016, tuple(e.lerp(h, .72)), tuple(V3((0, 0, 1)).rotation_difference(h - e).to_euler()), 20, 8)
        b.kugel('stoff_moos', .058, tuple(h + V3((0, -.01, .03))), seg=16, scale=(.9, .8, 1.15)); [b.stab('stoff_moos', h + V3((x, -.02, .06)), h + V3((x * 1.05, -.06, .11)), .016, 8) for x in (-.03, 0, .03)]; b.stab('stoff_moos', h + V3((-s * .045, 0, .02)), h + V3((-s * .07, .02, .07)), .016, 8)
        if s < 0:                                                    # Gießkanne in der rechten Hand
            c = h + V3((0, -.2, .1)); b.drehkoerper(GR, [(.01, -.1), (.1, -.1), (.1, .06), (.075, .1), (.01, .1)], tuple(c), LIEGE, 28); b.ring(MB, .102, .006, tuple(c + V3((0, -.06, 0))), LIEGE, 28, 6); b.stab(GR, c + V3((0, -.04, .08)), c + V3((0, .1, .28)), .017, 10); b.drehkoerper(MB, [(.012, 0), (.045, .03), (.04, .036), (.01, .036)], tuple(c + V3((0, .1, .28))), (-.6, 0, 0), 18)
            Q = [c + V3((0, .09 + .1 * math.sin(q), .075 * math.cos(q))) for q in [PI * k / 8 for k in range(9)]]; [b.stab(GR, u, v, .012, 8) for u, v in zip(Q, Q[1:])]
    return teile
B.MATERIALIEN['leucht_gruen2'] = ((0, 0, 0), 1, 0, (.55, 1.0, .5), 2.2)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '32')); nur = [q for q in os.environ.get('NUR', '').split(',') if q]; B.leeren(); obs = []; will = lambda n: not nur or any(n.startswith(q) for q in nur)
    def ab(b, abstand, proben, licht=None):
        o = b.fertig()
        if o.name.startswith(('PLATZ', 'AUSSEN')):                     # der Boden krümmt sich mit dem Planeten (Halbmesser 24 km)
            for v in o.data.vertices: v.co.z -= (v.co.x ** 2 + v.co.y ** 2) / 48000
        B.uv_wie_spiel(o)
        if licht: I.licht_backen(o, licht, umgebung=(.3, .285, .26), proben=proben)
        else: B.ao_backen(o, proben=proben, abstand=abstand)
        obs.append(o); print(o.name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials), flush=True)
    for st in (0, 1, 2):
        if will('AUSSEN'): b = Bau('AUSSEN_LOD%d' % st, st); aussen(b); ab(b, 1.6, pr if not st else min(pr, 16))
    if will('INNEN'): b = Bau('INNEN'); innen(b); ab(b, 1.2, max(6, pr // 3), b.lampen)
    for st in range(5):
        if will('PFLANZEN'): b = Bau('PFLANZEN_%d' % st); pflanzen(b, st); ab(b, .5, pr // 2)
    if will('PLATZ'): b = Bau('PLATZ'); platz(b); ab(b, .5, pr // 2)
    if will('KISTE'): b = Bau('KISTE'); lieferkiste(b); ab(b, .4, pr)
    if will('FLORA'): [ab(b, .35, pr) for b in flora()]
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
