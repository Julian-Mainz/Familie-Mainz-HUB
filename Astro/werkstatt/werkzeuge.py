# Astro räumt auf – die neun Werkzeuge in der Hand (Teil 10)
# Aufruf: blender -b -P Astro/werkstatt/werkzeuge.py -- Astro/modelle/werkzeuge.glb      (NUR=net,vac baut nur diese)
# Eigene Entwürfe im Look von Station und Schiffen: dunkler Kern, helle Platten, Signalorange, türkise Lichtlinien.
# Gebaut wird zehnfach vergrößert (1 Einheit = 10 cm), dann passen die Bausteine der Schiffe (Fugen, Fasen, Nähte).
# Achsen wie im Spiel: Mündung nach −z, +y oben, +x rechts. Jedes Werkzeug ist ein Objekt „<id>“, bewegliche und leuchtende
# Teile sind eigene Objekte „<id>__<teil>“ mit Drehpunkt. Was sie tun, steht in js/werkzeug-glb.js.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import bausteine as B, schiffbau as S
from mathutils import Vector, Matrix

B.MATERIALIEN.update({
    'glas_tank': ((0.05, 0.12, 0.14), 0.05, 0.10, None, 0),
    'kupfer':    ((0.62, 0.30, 0.14), 0.30, 1.00, None, 0),
    'schrott':   ((0.34, 0.33, 0.32), 0.45, 0.80, None, 0),
    'schirm':    ((0.0, 0.0, 0.0), 0.3, 0.0, None, 0),
})
H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'
BL, GU, KU = 'metall_blank', 'gummi', 'kupfer'
PI = math.pi
RUECK = (0, -PI / 2, 0)                                          # Umriss (z, y) → Seitenansicht, Dicke entlang x

class Werk:
    """Ein Werkzeug aus mehreren Teilen. teil('kopf', (x, y, z)) = eigenes Objekt mit Drehpunkt."""
    def __init__(self, id, k=1.0): self.id = id; self.t = {}; self.k = k
    def teil(self, name='', um=(0, 0, 0)):
        if name not in self.t: self.t[name] = (B.Bau(self.id + ('__' + name if name else '')), Vector(um), {})
        return self.t[name][0]
    def fertig(self):
        fest = []
        for name, (b, um, _) in self.t.items():
            ob = b.fertig(); schirm = name.startswith('schirm')
            if schirm: schirm_uv(ob)
            else: B.uv_wie_spiel(ob, 1.0); B.ao_backen(ob, proben=int(os.environ.get('AO_PROBEN', '40')), abstand=.9)
            p = Vector((um.x, -um.z, um.y)) * .1 * self.k
            ob.data.transform(Matrix.Translation(-p) @ Matrix.Scale(.1 * self.k, 4)); ob.location = p; fest.append(ob)
        return fest

def schirm_uv(ob):                                                 # ein Viereck, Ecken in der Reihenfolge unten links, unten rechts, oben rechts, oben links
    me = ob.data; uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li, c in zip(p.loop_indices, [(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[li].uv = c

def r8(x, y, a, h, c):                                            # Achteck: 0–1 rechte Flanke, 1–2 Schräge, 2–3 oben, 3–4 Schräge, 4–5 linke Flanke, 5–6, 6–7 unten, 7–8
    p = [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]
    return [(x + u, y + v) for u, v in p]
def form8(*s): return S.Form([(z, r8(x, y, a, h, c)) for z, x, y, a, h, c in s])
def felder(b, F, mat, z0, z1, segs, **o):
    o = {'dick': .04, 'luft': .014, 'fase': .016, **o}
    for k in segs: S.platte(b, mat, F, k, k + 1, z0, z1, **o)
def profil(b, mat, umriss, dicke, x=0, fase=.03, dreh=0, pos=(0, 0, 0)):   # Seitenansicht (z, y), Dicke entlang x
    b.platte(mat, umriss, dicke, (pos[0] + x, pos[1], pos[2]), RUECK, fase=fase)
def zyl(b, mat, r, z0, z1, x=0, y=0, seg=24, r2=None, fase=.015): b.zylinder(mat, r, r if r2 is None else r2, z1 - z0, (x, y, (z0 + z1) / 2), seg=seg, fase=fase)
def ring(b, mat, R, r, z, x=0, y=0, seg=36, segr=8): b.ring(mat, R, r, (x, y, z), seg=seg, segr=segr)
def achteck(b, mat, a, z0, z1, x=0, y=0, h=None, fase=.02):        # achteckige Hülse, Flächen oben, unten und seitlich
    b.zylinder(mat, a / math.cos(PI / 8), a / math.cos(PI / 8), z1 - z0, (x, y, (z0 + z1) / 2), (0, 0, PI / 8), seg=8, fase=fase)

# Griff mit Abzug: Mitte der Faust bei (0, y − 1, z). Hinten offen für Daumen und Handballen
def griff(b, y=0, z=0, buegel=True):
    P = lambda *p: [(z + a, y + c) for a, c in p]
    profil(b, D, P((.34, -.2), (-.34, -.2), (-.37, -.5), (-.3, -.62), (-.27, -1.0), (-.12, -1.62), (.4, -1.7), (.34, -1.15), (.2, -.72), (.24, -.48)), .34, fase=.07)
    profil(b, GU, P((.22, -.74), (-.2, -.7), (-.2, -1.0), (-.08, -1.5), (.32, -1.56), (.27, -1.15)), .4, fase=.05)
    for i in range(7):                                             # Griffrillen
        u = i / 6; b.kasten(D, (.42, .025, .44 - .04 * u), (0, y - .82 - u * .62, z + .03 + u * .1), (-.12, 0, 0), fase=0)
    profil(b, M, P((-.16, -1.6), (.44, -1.69), (.47, -1.8), (-.13, -1.74)), .44, fase=.03); b.kasten(O, (.46, .05, .3), (0, y - 1.72, z + .16), (.12, 0, 0), fase=.01)
    if not buegel: return
    profil(b, O, P((-.36, -.42), (-.46, -.42), (-.53, -.62), (-.5, -.82), (-.42, -.82), (-.43, -.62)), .12, fase=.02)          # Abzug
    for a, c in (((-.3, -1.0), (-.8, -.98)), ((-.8, -.98), (-1.0, -.72)), ((-1.0, -.72), (-1.0, -.3))):
        S.traeger(b, M, (0, y + a[1], z + a[0]), (0, y + c[1], z + c[0]), (.16, .06), fase=.02)

def schirm(w, m, breite, hoehe, rechts, oben, rahmen=M, name='schirm'):  # Bildschirm mit Rahmen; m = Mitte, rechts/oben = Richtungen vom Betrachter aus
    b = w.teil(); r = Vector(rechts).normalized(); o = Vector(oben); o = (o - r * o.dot(r)).normalized(); n = r.cross(o); m = Vector(m)
    X = Matrix(((r.x, o.x, n.x, m.x), (r.y, o.y, n.y, m.y), (r.z, o.z, n.z, m.z), (0, 0, 0, 1)))
    def kiste(mat, g, off, f=.02):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts); b.kanten_fasen(bm, f); b._rein(mat, bm, X @ Matrix.Translation(off))
    kiste(rahmen, (breite + .14, hoehe + .14, .14), (0, 0, -.075), .03); kiste(D, (breite + .05, hoehe + .05, .03), (0, 0, -.008), .008)
    kiste(O, (.05, hoehe * .5, .1), (breite / 2 + .06, 0, -.03), .01)
    s = w.teil(name, m); bm = bmesh.new(); vs = [bm.verts.new(X @ Vector((a * breite / 2, c * hoehe / 2, .012))) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bm.faces.new(vs); s._rein('schirm', bm)

def schrauben(b, F, ks, zs, hoch=.045, r=.028):
    for k in ks:
        for z in zs: b._rein(BL, _scheibe(r, .014), F.lage(k, z, hoch))
def _scheibe(r, h, seg=8):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * .8, depth=h); return bm
def kabel(b, mat, pts, r=.05, teile=8, seg=8):                      # weiche Leitung durch Punkte (Catmull-Rom)
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; L = []
    for i in range(1, len(P) - 2):
        for j in range(teile):
            t = j / teile; a, p, q, c = P[i - 1:i + 3]; L.append(.5 * ((2 * p) + (q - a) * t + (2 * a - 5 * p + 4 * q - c) * t * t + (3 * p - a - 3 * q + c) * t ** 3))
    L.append(P[-2]); bm = bmesh.new(); u = None; R = []
    for i, p in enumerate(L):
        d = (L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]).normalized(); u = d.orthogonal() if u is None else (u - d * u.dot(d)); u.normalize(); v = d.cross(u)
        R.append([p + (u * math.cos(k / seg * 2 * PI) + v * math.sin(k / seg * 2 * PI)) * r for k in range(seg)])
    S._netz(bm, R, zu=True); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein(mat, bm)
def flasche(b, mat, r, z0, z1, x, y):                               # Druckflasche längs mit runden Enden, Bändern und Ventil (vorn)
    n = 6; P = [(r * math.sin(i / n * PI / 2), z0 + r * .8 * (1 - math.cos(i / n * PI / 2))) for i in range(1, n + 1)]
    b.drehkoerper(mat, P + [(q, z1 - (z - z0)) for q, z in reversed(P)], (x, y, 0), seg=24, zu_vorne=True, zu_hinten=True)
    for z in (z0 + r * 1.2, z1 - r * 1.2): zyl(b, D, r + .02, z - .06, z + .06, x, y, 24)
    zyl(b, BL, r * .35, z0 - .12, z0 + .05, x, y, 12); zyl(b, D, r * .5, z0 - .2, z0 - .1, x, y, 10)
def heck(b, y, z, a):                                               # Rückseite: Deckel mit Ladebuchse, Schrauben und Lasche (zeigt zum Spieler)
    b.platte(M, r8(0, y, a, a, a * .4), .1, (0, 0, z), fase=.035); b.zylinder(D, a * .5, a * .46, .08, (0, y, z + .06), seg=24, fase=.02); b.ring(T, a * .38, .016, (0, y, z + .105), seg=28, segr=6)
    for i in range(3): w = i / 3 * 2 * PI + PI / 2; b.zylinder(BL, .035, .035, .05, (math.cos(w) * a * .17, y + math.sin(w) * a * .17, z + .1), seg=10)
    for sx in (-1, 1):
        for sy in (-1, 1): b.zylinder(BL, .035, .03, .03, (sx * a * .68, y + sy * a * .68, z + .06), seg=6)
    b.kasten(O, (a * .5, .07, .12), (0, y - a * .76, z + .06), fase=.02)
def leuchte(w, name, mat, g, pos, rot=(0, 0, 0)): w.teil(name, pos).kasten(mat, g, pos, rot, fase=0)

# ---------- 1 Kescher: Teleskoplanze mit Fangring ----------
def net():
    w = Werk('net'); b = w.teil()
    F = form8((-2.3, 0, 0, .26, .26, .1), (-1.7, 0, 0, .4, .42, .16), (-.4, 0, .02, .46, .5, .19), (.8, 0, .02, .44, .47, .18), (1.35, 0, 0, .3, .32, .12))
    S.kern(b, D, F, 16)
    felder(b, F, H, -1.65, -.55, (0, 2, 4)); felder(b, F, O, -.55, -.3, (0, 2, 4), muster=False); felder(b, F, H, -.3, .85, (0, 2, 4)); felder(b, F, M, .85, 1.3, (0, 2, 4), muster=False)
    felder(b, F, M, -1.65, -.75, (5, 6, 7), muster=False); felder(b, F, M, .45, 1.3, (5, 6, 7), muster=False)
    for k in (1.5, 3.5): S.linie(b, T, F, k, -1.5, .6, .045, .02)
    S.schrift(b, D, 'KESCHER', .17, F, 4.5, .27, .043, 1); S.schrift(b, D, 'W-1', .2, F, 4.5, -1.1, .043, 1); S.schrift(b, D, 'W-1', .2, F, .5, -1.1, .043, -1)
    griff(b, 0, 0)
    # Teleskop: drei Stufen mit Klemmen
    achteck(b, D, .2, -7.0, -2.2); achteck(b, BL, .135, -11.6, -7.0, fase=.01); achteck(b, D, .085, -14.7, -11.6, fase=.008)
    for z, a in ((-2.45, .3), (-6.95, .28), (-11.6, .21)):
        achteck(b, H, a, z - .28, z + .28, fase=.05); achteck(b, O, a + .015, z + .1, z + .18, fase=0); achteck(b, T, a * .92, z - .36, z - .28, fase=0); achteck(b, M, a * .84, z - .46, z - .36, fase=.01)
        b.kasten(M, (.1, .16, .34), (-a - .02, 0, z), fase=.03); b.zylinder(BL, .05, .05, .1, (-a - .07, 0, z), (0, PI / 2, 0), 10)
    for z in (-3.6, -4.4, -5.2, -6.0): achteck(b, M, .215, z - .05, z + .05, fase=.01)
    for s in (-1, 1): b.stab(BL, (s * .23, .1, -2.7), (s * .23, .1, -6.7), .02, 6); b.stab(T, (s * .137, 0, -7.6), (s * .137, 0, -11.2), .012, 4)
    # Gabel für den Fangring
    b.kasten(H, (.4, .3, .5), (0, 0, -14.8), fase=.08); b.kasten(O, (.42, .06, .3), (0, .12, -14.8), fase=.015); b.zylinder(BL, .12, .12, .6, (0, 0, -14.95), (0, PI / 2, 0), 14, fase=.02)
    # Fangring: acht Segmente mit Feldköpfen; Öffnung nach −z, unten am Gelenk
    R = 2.35; k = w.teil('kopf', (0, 0, -14.95)); m = Vector((0, R + .22, -14.95))
    for i in range(8):
        a = i / 8 * 2 * PI + PI / 8; p = lambda t, r=R: m + Vector((math.cos(t), math.sin(t), 0)) * r
        p0, p1 = p(a - PI / 8), p(a + PI / 8); mi = (p0 + p1) / 2; ra = Vector((math.cos(a), math.sin(a), 0))
        S.traeger(k, D, p0, p1, (.22, .3), quer=(0, 0, 1), fase=.05)
        S.traeger(k, H, p0.lerp(p1, .2) + ra * .1, p0.lerp(p1, .8) + ra * .1, (.26, .16), quer=(0, 0, 1), fase=.05)
        S.traeger(k, T, p0.lerp(p1, .1) - ra * .16, p0.lerp(p1, .9) - ra * .16, (.07, .035), quer=(0, 0, 1), fase=0)
        c = p(a + PI / 8, R * math.cos(PI / 8) / math.cos(PI / 8)); kk = Matrix.Rotation(a + PI / 8, 3, 'Z')
        k.kasten(O if i % 2 else M, (.34, .3, .4), c, (0, 0, a + PI / 8), fase=.07); k.kasten(T, (.1, .14, .1), c - (kk @ Vector((.18, 0, 0))), (0, 0, a + PI / 8), fase=.02)
        k.zylinder(BL, .06, .06, .5, c, seg=10, fase=.01)
    for s in (-1, 1): S.traeger(k, M, (s * .17, 0, -14.95), (s * .3, .42, -14.95), (.1, .2), fase=.03)
    heck(b, 0, 1.36, .27)
    schirm(w, (0, .67, .9), .74, .46, (1, 0, 0), (0, .8, -.6))
    b.kasten(M, (.34, .2, .34), (0, .5, .8), fase=.04)
    leuchte(w, 'led', T, (.1, .035, .3), (0, .565, .3))
    return w

# ---------- 2 Saugi 3000: Turbine, Glastank, Akkupack ----------
def vac():
    w = Werk('vac'); b = w.teil()
    A = lambda z, a: [Vector((x, y, z)) for x, y in r8(0, 0, a, a * .92, a * .42)]
    # Einlauf
    MA = form8((-8.4, 0, 0, 1.6, 1.47, .67), (-7.6, 0, 0, 1.44, 1.32, .6), (-6.4, 0, 0, 1.06, .98, .44), (-5.6, 0, 0, .98, .9, .4))
    S.maul(b, D, [[MA.punkt(k, z) for k in range(8)] for z in (-5.6, -6.4, -7.0, -7.6, -8.1, -8.4)], [A(-6.3, .72), A(-7.0, .95), A(-7.8, 1.3), A(-8.34, 1.47), A(-8.4, 1.5)])
    felder(b, MA, H, -8.32, -7.35, range(8)); felder(b, MA, O, -7.35, -7.1, range(8), muster=False); felder(b, MA, M, -7.1, -6.0, (0, 2, 4, 6)); felder(b, MA, H, -7.1, -6.0, (1, 3), muster=False)
    for k in (1, 2, 3, 4, 5, 6, 7, 8): S.linie(b, T, MA, k % 8, -8.25, -7.45, .035, .035)
    lp = w.teil('duese', (0, 0, -8.0)); S.band(lp, T, A(-7.95, 1.335), A(-8.12, 1.4), nach=(0, 0, -1)); S.band(lp, T, A(-8.41, 1.49), A(-8.41, 1.55), nach=(0, 0, -1))
    # Rotor
    ro = w.teil('rotor', (0, 0, -6.9)); ro.drehkoerper(H, [(.02, -7.55), (.13, -7.4), (.22, -7.1), (.24, -6.7)], seg=20, zu_vorne=False, zu_hinten=False); zyl(ro, O, .245, -6.72, -6.62)
    for i in range(9): a = i / 9 * 2 * PI; ro.kasten(BL, (.66, .035, .3), (math.cos(a) * .55, math.sin(a) * .55, -6.9), (.65 * math.cos(a), .65 * math.sin(a), a), fase=.012)
    zyl(b, D, .74, -6.35, -6.25, seg=8)
    # Tank: Glasröhre zwischen zwei Deckeln, vier Holme
    for z0, z1 in ((-5.7, -5.15), (-2.35, -1.75)):
        achteck(b, D, 1.08, z0, z1, fase=.06); achteck(b, H, 1.13, z0 + .12, z1 - .22, fase=.05); achteck(b, O, 1.115, z1 - .2, z1 - .1, fase=.01)
    gl = w.teil('glas'); gl.drehkoerper('glas_tank', [(.93, -5.2), (.93, -2.3)], seg=36)
    b.zylinder(T, .16, .16, 2.9, (0, 0, -3.75), seg=12); ring(b, BL, .94, .035, -5.1); ring(b, BL, .94, .035, -2.4); ring(b, D, .945, .03, -3.75)
    for i in range(4):
        a = i / 4 * 2 * PI + PI / 4; c, s = math.cos(a), math.sin(a)
        b.kasten(H if i in (0, 1) else M, (.3, .16, 3.0), (c * 1.04, s * 1.04, -3.75), (0, 0, a - PI / 2), fase=.045); b.kasten(O, (.31, .165, .3), (c * 1.045, s * 1.045, -3.1), (0, 0, a - PI / 2), fase=.03)
        for z in (-4.95, -2.55): b.zylinder(BL, .045, .045, .05, (c * 1.13, s * 1.13, z), (0, 0, 0), 8)
    # Schrott im Tank (dreht sich beim Saugen)
    tr = w.teil('schrott', (0, 0, -3.75)); import random; q = random.Random(7)
    for i in range(26):
        a = q.random() * 2 * PI; r = q.uniform(.36, .76); z = q.uniform(-5.0, -2.5); g = q.uniform(.1, .26)
        tr.kasten(('schrott', 'schrott', O, BL, KU)[i % 5], (g, g * q.uniform(.3, 1), g * q.uniform(.6, 1.5)), (math.cos(a) * r, math.sin(a) * r, z), (q.random() * 3, q.random() * 3, q.random() * 3), fase=.015)
    # Gehäuse hinten mit Lüfter
    F = form8((-1.85, 0, 0, .98, .92, .4), (-1.2, 0, .02, .86, .82, .34), (.3, 0, .06, .72, .7, .28), (1.5, 0, .06, .7, .68, .28), (1.95, 0, .04, .5, .5, .2))
    S.kern(b, D, F, 18)
    felder(b, F, H, -1.6, -.15, (0, 2, 4)); felder(b, F, O, -.15, .1, (0, 1, 2, 3, 4), muster=False); felder(b, F, H, .1, 1.5, (0, 2, 4), muster=False); felder(b, F, M, -1.6, -.15, (1, 3, 5, 7), muster=False); felder(b, F, M, .1, 1.8, (5, 6, 7), muster=False)
    for k in (1.5, 3.5): S.linie(b, T, F, k, .25, 1.6, .05, .02)
    for s in (-1, 1):                                              # Abluft: runder Lüfter an den Flanken
        x = s * .77; b.zylinder(D, .5, .5, .12, (x, .06, .8), (0, PI / 2, 0), 28, fase=.02); b.ring(M, .5, .05, (x + s * .05, .06, .8), (0, PI / 2, 0), 32, 8); b.ring(O, .4, .018, (x + s * .06, .06, .8), (0, PI / 2, 0), 28, 6)
        for i in range(7): a = i / 7 * 2 * PI; b.kasten(BL, (.03, .3, .12), (x + s * .045, .06 + math.sin(a) * .22, .8 + math.cos(a) * .22), (-a + PI / 2, 0, 0), fase=0)
        b.zylinder(H, .1, .08, .1, (x + s * .07, .06, .8), (0, PI / 2, 0), 14, fase=.02)
    S.schrift(b, D, 'SAUGI 3000', .2, F, 4.5, -.87, .043, 1); S.schrift(b, D, 'SAUGI 3000', .2, F, .5, -.87, .043, -1)
    kabel(b, D, [(-.55, -.75, -.7), (-.95, -1.05, -1.4), (-1.05, -1.0, -2.6), (-.95, -.95, -4.8), (-.8, -.95, -5.6)], .1, 8, 10); kabel(b, O, [(-.4, -.8, -.6), (-.72, -1.15, -1.5), (-.8, -1.15, -2.8), (-.7, -1.05, -5.2)], .05, 8, 8)
    griff(b, -.55, .35)
    # Haltebügel vorn unten für die linke Hand
    for z in (-5.3, -3.6): S.traeger(b, D, (0, -1.0, z), (0, -1.75, z + (.25 if z < -5 else -.25)), (.3, .34), (.24, .26), fase=.05)
    b.zylinder(GU, .2, .2, 1.3, (0, -1.8, -4.45), seg=16, fase=.05); 
    for i in range(6): ring(b, D, .2, .018, -4.95 + i * .2, 0, -1.8, 18, 5)
    heck(b, .04, 1.97, .46)
    schirm(w, (-.1, 1.0, .48), .92, .56, (1, 0, 0), (0, .85, -.6)); b.kasten(M, (.5, .24, .4), (-.1, .75, .38), fase=.05)
    for i, x in enumerate((-.46, .46)): leuchte(w, 'lampe%d' % i, 'leucht_bernstein', (.2, .05, .1), (x, .795, -1.0))
    return w

# ---------- 3 Traktorstrahl: drei Greiffinger um einen schwebenden Kern ----------
def beam():
    w = Werk('beam'); b = w.teil()
    F = form8((-3.0, 0, 0, .62, .62, .26), (-2.3, 0, 0, .66, .66, .28), (-1.2, 0, 0, .56, .58, .23), (.4, 0, .02, .48, .52, .2), (1.3, 0, .02, .46, .5, .19), (1.7, 0, 0, .3, .32, .12))
    S.kern(b, D, F, 18)
    felder(b, F, H, -2.7, -1.3, (0, 1, 2, 3, 4)); felder(b, F, O, -1.3, -1.05, (0, 1, 2, 3, 4), muster=False); felder(b, F, H, -1.05, .5, (0, 2, 4)); felder(b, F, M, .5, 1.3, (0, 2, 4), muster=False); felder(b, F, M, -2.7, -1.0, (5, 6, 7))
    felder(b, F, M, .5, 1.6, (5, 6, 7), muster=False)
    for k in (1.5, 3.5): S.linie(b, T, F, k, -.95, 1.1, .045, .02)
    for k in (4.5, .5): S.lueftung(b, F, k, .02, .4, .72, 6, 'haut_mittel', .05)
    S.schrift(b, D, 'TRAKTOR', .17, F, 4.5, -2.0, .043, 1); S.schrift(b, D, 'W-3', .19, F, 2.5, -2.1, .043, 1)
    # Spulenhals: drei Leuchtringe zwischen Kupferwicklungen, vier Holme
    zyl(b, D, .3, -5.0, -2.9, seg=20)
    for i in range(4): zyl(b, KU, .43, -4.86 + i * .52 - .1, -4.86 + i * .52 + .1, seg=28); [ring(b, KU, .435, .02, -4.86 + i * .52 + d, seg=28, segr=5) for d in (-.07, 0, .07)]
    for i in range(3): s = w.teil('spule%d' % i, (0, 0, -4.6 + i * .52)); s.ring(T, .4, .075, (0, 0, -4.6 + i * .52), seg=32, segr=8)
    for i in range(4): a = i / 4 * 2 * PI + PI / 4; b.kasten(M if i > 1 else H, (.2, .13, 2.2), (math.cos(a) * .58, math.sin(a) * .58, -3.95), (0, 0, a - PI / 2), fase=.035)
    # Kopfring mit drei Gelenken
    achteck(b, D, .62, -5.45, -4.95, fase=.06); achteck(b, H, .67, -5.35, -5.12, fase=.04); achteck(b, O, .655, -5.1, -5.03, fase=0); zyl(b, BL, .3, -5.6, -5.4, seg=20); zyl(b, T, .2, -5.63, -5.58, seg=16, fase=0)
    # ein Finger, nach oben gebaut; das Spiel setzt drei davon im Kreis (zange)
    z = w.teil('zange', (0, .5, -5.2)); Q = lambda *p: [(a, c) for a, c in p]
    profil(z, D, Q((-5.0, .42), (-5.35, .4), (-6.1, .86), (-7.1, .98), (-7.95, .52), (-8.05, .3), (-7.95, .74), (-7.2, 1.3), (-6.0, 1.2), (-5.05, .72)), .26, fase=.04)
    profil(z, H, Q((-5.15, .74), (-6.05, 1.19), (-6.95, 1.3), (-6.95, 1.42), (-6.0, 1.33), (-5.1, .88)), .36, fase=.04); profil(z, O, Q((-7.02, 1.28), (-7.25, 1.27), (-7.25, 1.38), (-7.02, 1.4)), .36, fase=.02); profil(z, H, Q((-7.32, 1.23), (-7.98, .74), (-8.02, .84), (-7.34, 1.36)), .32, fase=.03)
    profil(z, T, Q((-6.2, .855), (-7.05, .955), (-7.85, .53), (-7.8, .5), (-7.03, .91), (-6.2, .81)), .08, fase=0)
    z.zylinder(BL, .13, .13, .5, (0, .55, -5.2), (0, PI / 2, 0), 16, fase=.02); z.zylinder(O, .08, .08, .54, (0, .55, -5.2), (0, PI / 2, 0), 12)
    for s in (-1, 1): z.stab(BL, (s * .16, .62, -5.5), (s * .16, 1.05, -6.3), .03, 8)
    profil(z, BL, Q((-7.95, .56), (-8.25, .24), (-8.1, .22), (-7.85, .44)), .16, fase=.02)
    # Kern
    kern = w.teil('kern', (0, 0, -6.75)); kern.kugel(T, .24, (0, 0, -6.75), seg=20)
    kr = w.teil('kernring', (0, 0, -6.75)); kr.ring(BL, .42, .03, (0, 0, -6.75), (0, .5, 0), 32, 8); kr.ring(D, .5, .04, (0, 0, -6.75), (1.2, 0, 0), 32, 8)
    for i in range(6): a = i / 6 * 2 * PI; kr.kasten(O, (.1, .1, .1), (math.cos(a) * .42 * math.cos(.5), math.sin(a) * .42, -6.75 - math.cos(a) * .42 * math.sin(.5)), fase=.02)
    griff(b, 0, 0)
    # Haltegriff links vorn, Schulterstütze
    S.traeger(b, D, (0, -.55, -2.1), (0, -.9, -2.1), (.4, .7), (.34, .5), fase=.06); b.zylinder(GU, .2, .22, 1.25, (0, -1.35, -2.05), (PI / 2 + .1, 0, 0), 16, fase=.05); b.zylinder(O, .23, .23, .08, (0, -1.98, -1.98), (PI / 2 + .1, 0, 0), 16, fase=.02)
    for i in range(5): b.ring(D, .215, .018, (0, -.95 - i * .2, -2.09 + i * .02), (PI / 2 + .1, 0, 0), 18, 5)
    for y in (.18, -.22): b.stab(M, (0, y, 1.6), (0, y * 1.1 - .1, 3.2), .07, 10)
    profil(b, D, [(3.1, .28), (3.4, .3), (3.45, -.75), (3.2, -.8), (3.05, -.4)], .4, fase=.06); profil(b, GU, [(3.4, .32), (3.55, .3), (3.6, -.78), (3.43, -.8)], .42, fase=.04)
    schirm(w, (0, .74, .92), .78, .49, (1, 0, 0), (0, .8, -.6)); b.kasten(M, (.4, .2, .36), (0, .54, .84), fase=.04)
    leuchte(w, 'led', T, (.1, .035, .26), (0, .575, .35))
    return w

# ---------- 4 Netzgranate: Kapsel aus sechs Schalen um einen leuchtenden Kern (Achse y) ----------
def nade():
    w = Werk('nade', .84); b = w.teil(); X = (-PI / 2, 0, 0)               # lokal +z → +y
    b.zylinder(D, .4, .4, 1.6, (0, 0, 0), X, 24); ri = w.teil('ring'); ri.zylinder(T, .425, .425, 1.3, (0, 0, 0), X, 24)
    for i in range(6):
        a = i / 6 * 2 * PI; dr = Matrix.Rotation(a, 4, 'Y')
        def stk(mat, g, p, f=.04, r=(0, 0, 0)):
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts); b.kanten_fasen(bm, f); b._rein(mat, bm, dr @ b.matrix(p, r))
        stk(H, (.12, .5, .42), (.46, .42, 0)); stk(H, (.12, .5, .42), (.46, -.42, 0)); stk(O if i % 2 else M, (.13, .12, .3), (.475, .05, 0), .025); stk(D, (.03, .05, .3), (.52, .5, 0), .008); stk(D, (.03, .05, .3), (.52, .4, 0), .008)
        stk(M, (.2, .16, .26), (.4, .76, 0), .05, (0, 0, .5)); stk(M, (.2, .16, .26), (.4, -.76, 0), .05, (0, 0, -.5)); stk(BL, (.05, .05, .05), (.52, -.52, 0), .015)
    for s in (-1, 1):
        r = (-s * PI / 2, 0, 0); b.zylinder(D, .42, .3, .2, (0, s * .87, 0), r, 6, fase=.03); b.zylinder(O, .27, .24, .08, (0, s * .99, 0), r, 18, fase=.02); b.zylinder(BL, .14, .12, .1, (0, s * 1.03, 0), r, 14, fase=.02)
    b.ring(T, .32, .025, (0, .955, 0), X, 28, 6)
    # Sicherungsring und Bügel
    b.ring(BL, .15, .025, (0, 1.2, 0), (0, .5, 0), 20, 6); b.kasten(M, (.12, .16, .12), (0, 1.09, 0), fase=.02); profil(b, M, [(.1, 1.1), (.52, 1.02), (.66, .84), (.68, .2), (.61, .2), (.59, .78), (.48, .94), (.1, 1.02)], .16, fase=.02)
    leuchte(w, 'led', T, (.07, .02, .07), (.0, 1.05, -.18))
    return w

# ---------- 5 Schneidlaser: offene Schienenlanze ----------
def laser():
    w = Werk('laser'); b = w.teil()
    F = form8((-4.1, 0, 0, .4, .46, .16), (-3.4, 0, 0, .5, .58, .2), (-1.2, 0, .02, .54, .62, .22), (.5, 0, .02, .46, .54, .19), (1.2, 0, 0, .34, .4, .14))
    S.kern(b, D, F, 18)
    felder(b, F, H, -3.9, -2.4, (0, 4)); felder(b, F, H, -3.9, -1.3, (2,)); felder(b, F, H, -1.45, .45, (0, 4)); felder(b, F, O, -1.3, -1.05, (2,), muster=False); felder(b, F, M, -1.05, .1, (2,)); felder(b, F, M, -3.9, -1.0, (5, 6, 7)); felder(b, F, M, .45, 1.1, (0, 4), muster=False)
    felder(b, F, O, -2.4, -2.2, (0, 4), muster=False)
    for k in (.5, 4.5): S.lueftung(b, F, k, -1.83, .5, .62, 5, 'haut_mittel', .04)
    for k in (1.5, 3.5): S.linie(b, T, F, k, -3.7, .9, .045, .02)
    S.schrift(b, D, 'LUXX L-5', .2, F, 4.5, -.5, .043, 1); S.schrift(b, D, 'LUXX L-5', .2, F, .5, -.5, .043, -1); S.schrift(b, O, 'HEISS', .15, F, 4.5, -3.2, .044, 1)
    # Schienen oben und unten, dazwischen der offene Strahlkanal
    for s in (1, -1):
        P = lambda *p: [(a, c * s) for a, c in p] if s > 0 else [(a, c * s) for a, c in reversed(p)]
        profil(b, D, P((-3.9, .24), (-9.0, .24), (-9.5, .2), (-9.6, .34), (-8.6, .5), (-3.9, .5)), .34, fase=.04)
        for z0, z1, mt in ((-5.6, -4.15, H), (-7.1, -5.7, H), (-7.4, -7.18, O), (-8.6, -7.48, H)): profil(b, mt, P((z0, .47), (z1, .47), (z1 - .04, .6), (z0 + .06, .58)), .4, fase=.035)
        for x in (-1, 1): S.traeger(b, T, (x * .172, s * .33, -8.7), (x * .172, s * .33, -4.3), (.012, .04), fase=0)
    # Kühlrippen (glühen beim Schneiden) und Strahlkern
    hi = w.teil('hitze', (0, 0, -6))
    for i in range(12): zz = -4.45 - i * .34; hi.kasten('leucht_kern', (.3, .42, .05), (0, 0, zz), fase=0); b.kasten(BL, (.42, .4, .035), (0, 0, zz - .1), fase=.01)
    pl = w.teil('plasma', (0, 0, -6.6)); pl.zylinder(T, .075, .075, 5.2, (0, 0, -6.6), seg=12)
    # Fokuskopf
    achteck(b, D, .3, -9.25, -8.55, fase=.04); achteck(b, M, .34, -9.1, -8.95, fase=.03); achteck(b, O, .335, -8.9, -8.82, fase=0); zyl(b, BL, .2, -9.4, -9.2, seg=20)
    li = w.teil('linse', (0, 0, -9.4)); li.kugel(T, .15, (0, 0, -9.38), seg=16)
    for i in range(4): a = i / 4 * 2 * PI + PI / 4; S.traeger(b, BL, (math.cos(a) * .3, math.sin(a) * .3, -9.1), (math.cos(a) * .2, math.sin(a) * .2, -9.85), (.09, .09), (.04, .04), fase=.01)
    # Kühlmittelflaschen links und rechts, Leitungen
    for s in (-1, 1): flasche(b, O, .17, -4.0, -2.45, s * .62, -.42); kabel(b, D, [(s * .62, -.42, -4.1), (s * .6, -.38, -4.5), (s * .32, -.3, -4.8), (s * .2, -.36, -5.4)], .045, 6, 8)
    # Tragschiene oben, Haltegriff links, Schulterstütze
    for z in (-3.6, -1.5): S.traeger(b, D, (0, .6, z), (0, .95, z), (.18, .3), fase=.03)
    b.kasten(M, (.22, .12, 2.7), (0, 1.0, -2.55), fase=.03); b.kasten(T, (.05, .02, 1.9), (0, 1.068, -2.7), fase=0)
    S.traeger(b, D, (0, -.55, -3.0), (0, -.85, -3.0), (.38, .66), (.32, .46), fase=.05); b.zylinder(GU, .19, .22, 1.2, (0, -1.32, -2.95), (PI / 2 + .1, 0, 0), 16, fase=.05); b.zylinder(O, .23, .23, .08, (0, -1.93, -2.88), (PI / 2 + .1, 0, 0), 16, fase=.02)
    for i in range(5): b.ring(D, .21, .018, (0, -.95 - i * .19, -2.99 + i * .02), (PI / 2 + .1, 0, 0), 18, 5)
    griff(b, 0, 0)
    profil(b, D, [(1.1, .3), (2.9, .22), (3.1, .22), (3.15, -.95), (2.85, -.95), (2.6, -.2), (1.1, -.08)], .24, fase=.05); profil(b, H, [(1.35, .24), (2.75, .17), (2.65, -.08), (1.35, .02)], .3, fase=.03); profil(b, GU, [(3.08, .28), (3.24, .26), (3.3, -1.0), (3.12, -1.0)], .36, fase=.04)
    schirm(w, (-.14, .83, .6), .78, .49, (1, 0, 0), (0, .8, -.6)); b.kasten(M, (.4, .24, .36), (-.12, .62, .5), fase=.04)
    return w

# ---------- 6 Sprengladung: Haftmine mit vier Magnetfüßen (Oberseite +y, Tragegriff hinten) ----------
def charge():
    w = Werk('charge'); b = w.teil()
    def eck(a, h, c): return [(a - c, -h), (a, -h + c), (a, h - c), (a - c, h), (-a + c, h), (-a, h - c), (-a, -h + c), (-a + c, -h)]
    LG = (-PI / 2, 0, 0)                                             # Umriss (x, −z), Dicke nach oben
    b.platte(D, eck(1.5, 1.15, .4), .9, (0, 0, 0), LG, fase=.08); b.platte(M, eck(1.36, 1.02, .36), .16, (0, .48, 0), LG, fase=.04)
    rl = w.teil('leds0'); rl.platte('leucht_bernstein', eck(1.53, 1.18, .41), .07, (0, .2, 0), LG, fase=0)
    # Ecken: gepanzerte Magnetfüße
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 1.28, sz * .93; a = math.atan2(sz, sx)
            b.kasten(H, (.62, .8, .62), (x, .02, z), (0, PI / 4, 0), fase=.12); b.kasten(O, (.64, .1, .64), (x, .2, z), (0, PI / 4, 0), fase=.03); b.zylinder(D, .3, .36, .24, (x, -.5, z), (PI / 2, 0, 0), 18, fase=.03); b.zylinder(BL, .3, .3, .06, (x, -.64, z), (PI / 2, 0, 0), 18, fase=.01); b.ring(T, .22, .02, (x, .425, z), (PI / 2, 0, 0), 20, 5); b.zylinder(BL, .09, .09, .06, (x, .44, z), (PI / 2, 0, 0), 6, fase=.01)
    # Sprengkammer: Kuppel mit Leuchtspalten, Warnfelder
    for x in (-1, 1): b.kasten('warn', (.03, .36, .9), (x * 1.5, -.08, 0), fase=0); b.kasten(M, (.08, .5, 1.05), (x * 1.47, -.08, 0), fase=.02)
    b.kasten('warn', (1.3, .3, .03), (0, -.1, -1.165), fase=0)
    b.zylinder(D, .5, .44, .2, (-.62, .62, 0), (-PI / 2, 0, 0), 8, fase=.03); b.zylinder(O, .36, .3, .14, (-.62, .74, 0), (-PI / 2, 0, 0), 8, fase=.03); b.zylinder(BL, .12, .12, .1, (-.62, .82, 0), (-PI / 2, 0, 0), 12, fase=.015)
    for i in range(4): a = i / 4 * 2 * PI + PI / 4; b.kasten(BL, (.09, .1, .2), (-.62 + math.cos(a) * .42, .66, math.sin(a) * .42), (0, -a, 0), fase=.02)
    schirm(w, (.42, .7, .1), .95, .56, (1, 0, 0), (0, .5, -1), H); b.kasten(M, (.9, .2, .5), (.42, .55, .05), fase=.04)
    for i in range(3): leuchte(w, 'leds%d' % (i + 1), 'leucht_rot', (.16, .05, .07), (.16 + i * .26, .575, -.42))
    # Tragegriff hinten (quer)
    for x in (-.78, .78): S.traeger(b, D, (x, 0, 1.05), (x * .92, .05, 1.75), (.26, .4), (.2, .28), fase=.05)
    b.zylinder(GU, .19, .19, 1.3, (0, .05, 1.78), (0, PI / 2, 0), 16, fase=.04); [b.zylinder(H, .23, .23, .16, (x, .05, 1.78), (0, PI / 2, 0), 16, fase=.03) for x in (-.72, .72)]
    return w

# ---------- 7 Reparaturgerät: Schweißpistole mit Drahtspule ----------
def rep():
    w = Werk('rep'); b = w.teil()
    F = form8((-3.6, 0, 0, .3, .32, .12), (-3.0, 0, 0, .44, .48, .18), (-1.4, 0, .04, .54, .58, .22), (.3, 0, .06, .5, .56, .21), (1.05, 0, .04, .36, .42, .15))
    S.kern(b, D, F, 16)
    felder(b, F, H, -3.1, -1.75, (0, 2, 4)); felder(b, F, O, -1.75, -1.5, (0, 1, 2, 3, 4), muster=False); felder(b, F, H, -1.5, .5, (0, 2)); felder(b, F, M, -1.5, -1.3, (4,), muster=False); felder(b, F, M, .5, 1.0, (0, 2, 4), muster=False); felder(b, F, M, -3.1, -.9, (5, 6, 7))
    for k in (1.5, 3.5): S.linie(b, T, F, k, -1.35, .8, .045, .02)
    S.schrift(b, D, 'FLICKER', .19, F, 4.5, -2.42, .043, 1); S.schrift(b, D, 'FLICKER R-7', .19, F, .5, -.6, .043, -1)
    # Drahtspule links hinter Glas
    x = -.62; b.zylinder(D, .62, .62, .3, (x, .06, -.45), (0, PI / 2, 0), 32, fase=.04); b.ring(H, .6, .07, (x - .14, .06, -.45), (0, PI / 2, 0), 36, 10)
    sp = w.teil('spule', (x - .1, .06, -.45)); sp.zylinder(KU, .42, .42, .2, (x - .1, .06, -.45), (0, PI / 2, 0), 32)
    for i in range(5): sp.ring('leucht_kern' if i == 4 else KU, .22 + i * .055, .02, (x - .21, .06, -.45), (0, PI / 2, 0), 30, 5)
    sp.zylinder(O, .16, .14, .16, (x - .16, .06, -.45), (0, PI / 2, 0), 16, fase=.02)
    for i in range(3): a = i / 3 * 2 * PI; sp.kasten(BL, (.05, .3, .07), (x - .22, .06 + math.sin(a) * .26, -.45 + math.cos(a) * .26), (-a + PI / 2, 0, 0), fase=.01)
    gl = w.teil('glas'); gl.zylinder('glas_tank', .54, .5, .05, (x - .29, .06, -.45), (0, PI / 2, 0), 32)
    kabel(b, KU, [(x - .05, .5, -.8), (-.5, .55, -1.5), (-.3, .52, -2.3), (-.12, .4, -3.0), (0, .3, -3.5)], .03, 8, 6)
    # Brennerhals mit Keramikringen, Spitze aus drei Fingern
    zyl(b, D, .27, -4.4, -3.5, seg=20)
    for i in range(4): zyl(b, H if i % 2 == 0 else M, .33, -3.72 - i * .2 - .07, -3.72 - i * .2 + .07, seg=24, fase=.02)
    b.zylinder(BL, .15, .23, 1.1, (0, 0, -4.95), seg=20); zyl(b, O, .235, -4.62, -4.52, seg=20); ring(b, T, .235, .025, -4.72, seg=24, segr=6)
    for i in range(3):
        a = i / 3 * 2 * PI + PI / 2; c, s = math.cos(a), math.sin(a)
        S.traeger(b, D, (c * .3, s * .3, -4.5), (c * .36, s * .36, -5.2), (.12, .1), (.1, .08), quer=(-s, c, 0), fase=.02); S.traeger(b, BL, (c * .36, s * .36, -5.2), (c * .14, s * .14, -6.0), (.09, .07), (.04, .04), quer=(-s, c, 0), fase=.01)
    b.stab(KU, (0, 0, -5.4), (0, 0, -5.95), .03, 8)
    li = w.teil('linse', (0, 0, -5.55)); li.kugel('leucht_kern', .1, (0, 0, -5.55), seg=14)
    flasche(b, O, .2, -3.3, -1.55, 0, -.72); S.traeger(b, D, (0, -.5, -2.4), (0, -.72, -2.4), (.2, .3), fase=.02); kabel(b, D, [(0, -.72, -3.4), (0, -.66, -3.75), (0, -.4, -3.95), (0, -.25, -4.1)], .05, 6, 8)
    griff(b, 0, .1)
    heck(b, .04, 1.07, .33)
    schirm(w, (.02, .8, .47), .78, .49, (1, 0, 0), (0, .8, -.6)); b.kasten(M, (.4, .2, .36), (.02, .6, .4), fase=.04)
    leuchte(w, 'led', T, (.1, .035, .26), (0, .66, -.35))
    return w

# ---------- 8 Harpune: offene Schiene mit Speer, Seiltrommel links ----------
def speer(b, z=0):                                                  # Spitze nach −z, Ende bei z = 0
    achteck(b, BL, .075, z - 5.2, z, fase=0); achteck(b, D, .1, z - .5, z - .1, fase=.01); ring(b, O, .1, .03, z - .05, seg=16, segr=6); achteck(b, O, .095, z - 4.4, z - 4.15, fase=0); achteck(b, T, .09, z - 4.12, z - 4.05, fase=0)
    b.drehkoerper(H, [(.004, z - 6.2), (.17, z - 5.5), (.12, z - 5.2), (.07, z - 5.1)], seg=6)
    for i in range(3):
        a = i / 3 * 2 * PI + PI / 2; c, s = math.cos(a), math.sin(a); S.traeger(b, D, (c * .1, s * .1, z - 5.5), (c * .34, s * .34, z - 4.95), (.05, .12), (.03, .05), quer=(-s, c, 0), fase=.01)
def harp():
    w = Werk('harp'); b = w.teil()
    F = form8((-3.4, 0, -.12, .36, .36, .13), (-2.7, 0, -.1, .48, .5, .18), (-.8, 0, -.04, .52, .56, .2), (.5, 0, 0, .46, .52, .18), (1.2, 0, 0, .34, .4, .14))
    S.kern(b, D, F, 16)
    felder(b, F, H, -3.1, -1.7, (0,)); felder(b, F, H, -1.6, .5, (0,)); felder(b, F, H, -.35, .5, (4,), muster=False); felder(b, F, O, .5, .72, (0, 2, 4), muster=False); felder(b, F, M, -3.1, -.9, (5, 6, 7)); felder(b, F, M, .72, 1.15, (0, 2, 4), muster=False); felder(b, F, H, -.2, .5, (2,), muster=False)
    S.schrift(b, D, 'HARPUNE', .19, F, .5, -2.4, .043, -1)
    # Schiene: zwei Wangen, dazwischen liegt der Speer
    for s in (-1, 1):
        P = [(-.3, .28), (-8.0, .2), (-8.4, .3), (-8.0, .62), (-3.0, .66), (-.3, .6)]
        profil(b, D, P, .12, x=s * .24, fase=.03)
        for z0, z1, mt in ((-2.4, -.45, H), (-4.4, -2.5, H), (-4.72, -4.48, O), (-6.9, -4.8, H), (-7.9, -7.0, M)): b.kasten(mt, (.07, .3, z1 - z0), (s * .325, .44 - .012 * (z0 + z1) / -4, (z0 + z1) / 2), (.005, 0, 0), fase=.025)
        S.traeger(b, T, (s * .3, .625, -7.6), (s * .3, .67, -.6), (.03, .02), fase=0)
        b.kasten(O, (.13, .5, .3), (s * .27, .42, -8.05), fase=.05); b.kasten(BL, (.05, .1, .2), (s * .15, .42, -8.0), fase=.01)
        flasche(b, O, .19, -6.2, -3.9, s * .26, -.12); 
    for z in (-2.0, -4.0, -6.0, -7.7): b.kasten(M, (.6, .1, .24), (0, .2, z), fase=.02); 
    b.kasten(D, (.5, .3, 5.0), (0, .02, -5.4), fase=.05); b.kasten(M, (.7, .14, .3), (0, -.12, -4.4), fase=.03); b.kasten(M, (.7, .14, .3), (0, -.12, -5.7), fase=.03)
    for s in (-1, 1): kabel(b, D, [(s * .26, -.12, -3.8), (s * .3, -.14, -3.5), (s * .3, -.2, -3.1)], .05, 6, 8)
    # Speer
    sp = w.teil('speer', (0, .44, -3.0)); speer_an(sp, .44, -2.6)
    # Trommel links mit Seil
    x, y, z = -.86, .02, -1.55; b.zylinder(D, .2, .2, .7, (-.65, y, z), (0, PI / 2, 0), 18)
    t = w.teil('trommel', (x, y, z)); t.zylinder(KU, .5, .5, .4, (x, y, z), (0, PI / 2, 0), 28)
    for i in range(7): t.ring('kupfer', .5, .032, (x - .18 + i * .06, y, z), (0, PI / 2, 0), 30, 5)
    for s in (-1, 1):
        t.zylinder(H, .7, .7, .07, (x + s * .25, y, z), (0, PI / 2, 0), 32, fase=.02); t.ring(D, .69, .035, (x + s * .25, y, z), (0, PI / 2, 0), 36, 6)
        for i in range(6): a = i / 6 * 2 * PI; t.zylinder(D, .11, .11, .09, (x + s * .25, y + math.sin(a) * .43, z + math.cos(a) * .43), (0, PI / 2, 0), 12)
    t.zylinder(O, .2, .17, .14, (x - .33, y, z), (0, PI / 2, 0), 6, fase=.02); t.zylinder(BL, .08, .08, .18, (x - .36, y, z), (0, PI / 2, 0), 10)
    S.traeger(b, M, (-.45, y - .5, z), (-1.0, y - .84, z), (.5, .12), (.4, .1), quer=(0, 0, 1), fase=.03); S.traeger(b, M, (-.45, y + .3, z - .75), (-.95, y + .55, z - .66), (.3, .1), (.24, .08), quer=(0, 0, 1), fase=.02)
    kabel(b, KU, [(x, y + .5, z), (x + .05, y + .52, z - .7), (-.45, .5, -3.4), (-.4, .5, -7.2), (-.2, .46, -7.9)], .03, 8, 6)
    # Visier, Haltegriff, Schulterstütze
    b.kasten(M, (.5, .06, .3), (0, .72, -7.4), fase=.02); b.ring(T, .16, .02, (0, .92, -7.4), seg=20, segr=6); b.ring(D, .2, .03, (0, .92, -7.4), seg=20, segr=6)
    S.traeger(b, D, (0, -.5, -2.6), (0, -.85, -2.6), (.38, .66), (.32, .46), fase=.05); b.zylinder(GU, .19, .22, 1.2, (0, -1.32, -2.55), (PI / 2 + .1, 0, 0), 16, fase=.05); b.zylinder(O, .23, .23, .08, (0, -1.93, -2.48), (PI / 2 + .1, 0, 0), 16, fase=.02)
    griff(b, 0, 0)
    for yy in (.16, -.2): b.stab(M, (0, yy, 1.1), (0, yy - .08, 2.7), .07, 10)
    profil(b, D, [(2.6, .25), (2.85, .27), (2.95, -.85), (2.68, -.88), (2.55, -.4)], .36, fase=.05); profil(b, GU, [(2.86, .3), (3.0, .28), (3.08, -.88), (2.93, -.9)], .4, fase=.04)
    schirm(w, (0, .8, .67), .78, .49, (1, 0, 0), (0, .8, -.6)); b.kasten(M, (.4, .24, .36), (0, .58, .6), fase=.04)
    leuchte(w, 'led', T, (.1, .035, .3), (0, .585, .1))
    return w
def speer_an(b, y, z):
    q = B.Bau('q'); speer(q, z)
    for mat, bm in q.bm.items(): bmesh.ops.translate(bm, vec=(0, y, 0), verts=bm.verts); b._rein(mat, bm)

# ---------- 9 Bohrer: Kernbohrer für Mondgestein ----------
def bohr():
    w = Werk('bohr'); b = w.teil()
    F = form8((-3.5, 0, 0, .62, .62, .26), (-2.8, 0, 0, .8, .8, .33), (-1.0, 0, 0, .8, .8, .33), (.2, 0, .02, .64, .66, .26), (1.1, 0, .02, .5, .54, .2), (1.45, 0, 0, .34, .38, .14))
    S.kern(b, D, F, 18)
    felder(b, F, O, -2.75, -1.15, range(5)); felder(b, F, H, -3.35, -2.8, range(8), muster=False); felder(b, F, H, -1.1, .4, (0, 2, 4)); felder(b, F, M, -2.75, -1.0, (5, 6, 7)); felder(b, F, M, .4, 1.35, (0, 2, 4), muster=False)
    for k in (1.5, 3.5): S.linie(b, T, F, k, -1.0, 1.1, .05, .02)
    for k in (.5, 4.5): S.lueftung(b, F, k, -.2, .6, .6, 5, 'haut_mittel', .05)
    S.schrift(b, H, 'B-9', .42, F, 2.5, -1.95, .043, 1); S.schrift(b, H, 'B-9', .42, F, .5, -1.95, .043, -1); S.schrift(b, H, 'MONDGESTEIN', .11, F, 3.5, -1.95, .043, 1)
    # Getriebe und Futter
    for i, (z0, z1, r, mt) in enumerate(((-4.0, -3.45, .62, D), (-4.35, -4.0, .55, M), (-4.95, -4.35, .46, D))): zyl(b, mt, r, z0, z1, seg=32, fase=.05)
    for i in range(12): a = i / 12 * 2 * PI; b.kasten(BL, (.1, .12, .42), (math.cos(a) * .62, math.sin(a) * .62, -3.72), (0, 0, a), fase=.025)
    ring(b, T, .555, .025, -4.17, seg=36, segr=6); zyl(b, O, .475, -4.62, -4.5, seg=32)
    # Bohrkopf: Schnecke mit Hartmetallzähnen
    k = w.teil('kopf', (0, 0, -5.0)); zyl(k, BL, .36, -5.35, -4.96, seg=6, fase=.04); zyl(k, D, .2, -8.6, -5.3, seg=18); zyl(k, M, .26, -5.6, -5.35, seg=24, fase=.03)
    n = 88; bm = bmesh.new(); R = []
    for i in range(n + 1):
        t = i / n; z = -5.55 - 3.1 * t; a = t * 4.5 * 2 * PI; ro = (.52 - .06 * t) * min(1, t * 8 + .45); c, s = math.cos(a), math.sin(a)
        R.append([Vector((c * r, s * r, z + d)) for r, d in ((.16, .07), (ro - .04, .05), (ro, .02), (ro, -.03), (.16, -.07))])
    S._netz(bm, R, zu=True); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); k._rein(BL, bm)
    for i in range(14): t = (i + .8) / 14.5; a = t * 4.5 * 2 * PI; k.kasten(O, (.13, .1, .1), (math.cos(a) * (.5 - .05 * t), math.sin(a) * (.5 - .05 * t), -5.56 - 3.1 * t), (0, 0, a), fase=.02)
    k.drehkoerper(D, [(.02, -9.15), (.2, -8.85), (.34, -8.55), (.2, -8.4)], seg=20)
    for i in range(3):
        a = i / 3 * 2 * PI; c, s = math.cos(a), math.sin(a); S.traeger(k, H, (c * .36, s * .36, -8.5), (c * .05, s * .05, -9.3), (.09, .16), (.05, .07), quer=(-s, c, 0), fase=.015); k.kasten('leucht_kern', (.05, .05, .05), (c * .3, s * .3, -8.82), fase=0)
    # Seitengriff links, Staubabsaugung
    b.zylinder(D, .26, .26, .3, (-.92, 0, -2.0), (0, PI / 2, 0), 20, fase=.04); b.zylinder(GU, .2, .2, 1.25, (-1.68, 0, -2.0), (0, PI / 2, 0), 16, fase=.05); b.zylinder(O, .25, .25, .1, (-2.33, 0, -2.0), (0, PI / 2, 0), 16, fase=.03)
    for i in range(5): b.ring(D, .2, .018, (-1.25 - i * .2, 0, -2.0), (0, PI / 2, 0), 18, 5)
    kabel(b, D, [(.5, -.75, -.6), (.75, -1.0, -1.6), (.7, -.85, -3.0), (.45, -.62, -3.9)], .11, 8, 10)
    griff(b, -.1, 0)
    heck(b, 0, 1.46, .33)
    schirm(w, (0, .92, .6), .88, .55, (1, 0, 0), (0, .8, -.6)); b.kasten(M, (.5, .26, .4), (0, .68, .5), fase=.05)
    leuchte(w, 'led', T, (.12, .035, .3), (0, .74, -.1))
    return w

ALLE = dict(net=net, vac=vac, beam=beam, nade=nade, laser=laser, charge=charge, rep=rep, harp=harp, bohr=bohr)
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'werkzeuge.glb'; nur = os.environ.get('NUR')
    B.leeren(); alle = []
    for id, bau in ALLE.items():
        if nur and id not in nur.split(','): continue
        obs = bau().fertig(); alle += obs; print('WERKZEUG', id, 'Dreiecke', sum(B.dreiecke(o) for o in obs), 'Teile', len(obs))
    B.exportieren(os.path.abspath(ziel), alle); print('FERTIG', ziel, round(os.path.getsize(ziel) / 1e6, 2), 'MB')
