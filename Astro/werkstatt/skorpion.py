# Astro räumt auf – Bergungsschiff Skorpion S8 (Teil 12, Nordstern-Werft)
# Aufruf: blender -b -P Astro/werkstatt/skorpion.py -- Astro/modelle/s8.glb
# Gepanzerter Rücken aus Ringen, Brücke mit sechs Augen, links der Bohrer, rechts die Schere, über allem der Schwanz mit der Harpune.
# Achsen wie im Spiel: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Beine. Innen: skorpion_innen.py
# BOHRER, SCHERE_A/_B und SPEER sind eigene Objekte (js/bergung.js bewegt sie), ihr Ursprung liegt im Gelenk (Zahlen: GELENK).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, einstieg, skorpion_innen
from nordstern import *

RUMPF = [(-13, ring10(2.6, 2.9, 4.0, 5.2, 5.6, .35)), (-10, ring10(4.2, 2.2, 3.8, 6.0, 6.6, .45)), (-4, ring10(5.6, 1.7, 3.6, 6.7, 7.5, .5)), (3, ring10(5.8, 1.7, 3.5, 6.6, 7.3, .5)), (8, ring10(4.8, 1.9, 3.4, 5.6, 6.1, .45)), (11.5, ring10(3.2, 2.3, 3.3, 4.4, 4.7, .3))]
BRUECKE = [(4.6, ring10(2.5, 5.0, 6.0, 7.7, 8.0, .4)), (7.8, ring10(2.9, 4.4, 5.7, 7.5, 7.9, .45)), (9.8, ring10(2.6, 4.1, 5.4, 6.55, 6.85, .4)), (11.5, ring10(1.9, 3.9, 4.7, 5.2, 5.3, .25))]
RINGE = [-12.6, -10.4, -8.0, -5.4, -2.6, .3, 3.2, 5.8]            # Rückenglieder
SCHWANZ = [(0, 6.2, -11.4), (0, 8.6, -15.2), (0, 11.6, -16.0), (0, 14.2, -13.6), (0, 15.4, -9.6), (0, 15.0, -5.6)]
HAND = {1: Vector((6.0, 4.6, 17.0)), -1: Vector((-6.0, 4.6, 17.0))}
NEIG = .22                                                        # Harpune zeigt leicht nach unten
GELENK = dict(BOHRER=(6.0, 4.6, 17.35), SCHERE_A=(-6.7, 4.6, 17.3), SCHERE_B=(-5.3, 4.6, 17.3), SPEER=(0, 13.75, -.7))

# ---------- bewegliche Teile (o = Lage des Ursprungs) ----------
def bohrer(b, o=(0, 0, 0)):
    x, y, z = o; b.zylinder(D, .98, .98, .34, (x, y, z + .1), seg=28, fase=.05); b.zylinder(T, .9, .9, .05, (x, y, z + .3), seg=28)
    for i in range(9): r = 1.05 * (1 - i / 9.6); b.zylinder(O if i in (0, 4) else 'metall_dunkel' if i % 2 else 'metall_blank', r, r * .84, .34, (x, y, z + .5 + i * .325), (0, 0, i * .4), 9, fase=.03)
    if b.stufe: return
    for i in range(8):                                            # Zähne in drei Wendeln
        for h in (0, 2 * PI / 3, 4 * PI / 3): a = i * .45 + h; r = 1.0 * (1 - i / 9.6); b.kasten('metall_blank' if i % 2 else 'metall_dunkel', (.16, .3, .3), (x - math.sin(a) * r, y + math.cos(a) * r, z + .5 + i * .325), (.5, 0, a), fase=.03)
def schere(b, r, o=(0, 0, 0)):                                    # r = -1 außen, +1 innen
    o = Vector(o); p1, p2 = o + Vector((r * .95, 0, 1.75)), o + Vector((-r * .32, 0, 3.7))
    S.traeger(b, H, o, p1, (.6, 1.0), (.8, 1.15), fase=.15); S.traeger(b, H, p1, p2, (.8, 1.15), (.2, .5), fase=.12); S.traeger(b, P, o.lerp(p1, .3), o.lerp(p1, .55), (.72, 1.12), fase=.05); b.zylinder(O, .44, .44, 1.26, p1, (PI / 2, 0, 0), 20, fase=.04); b.zylinder(D, .4, .4, 1.3, o, (PI / 2, 0, 0), 20, fase=.04)
    if b.stufe: return
    for i in range(5): p = p1.lerp(p2, .22 + i * .15); b.kasten('metall_blank', (.2, .42 - i * .05, .2), p + Vector((-r * (.36 - i * .055), 0, 0)), (0, PI / 4, 0), fase=.03)
def speer(b, o=(0, 0, 0)):
    o = Vector(o); v = Vector((0, -math.sin(NEIG), math.cos(NEIG))); w = (NEIG, 0, 0)
    b.zylinder('metall_blank', .16, .16, 2.4, o, w, 16); b.zylinder(O, .42, .02, 1.3, o + v * 1.65, w, 6); b.ring(T, .2, .04, o + v * .95, w, 20, 6)
    if b.stufe: return
    for i in range(3): a = i * 2 * PI / 3 + .5; q = Vector((math.sin(a), math.cos(a), 0)); q = Vector((q.x, q.y * math.cos(NEIG), q.y * math.sin(NEIG))); S.traeger(b, H, o + v * 1.3 + q * .3, o + v * .55 + q * .62, (.1, .2), (.05, .1), quer=q.cross(v), fase=.02)

# ---------- Rumpf ----------
def rumpf(b):
    F = S.Form(RUMPF); S.kern(b, D, F, 36)
    # Rückenglieder: Panzerringe, nach hinten überlappend
    for i, (a, c) in enumerate(zip(RINGE, RINGE[1:])):
        for k in (2, 3, 4, 5, 6): S.platte(b, H, F, k, k + 1, a + .22, c, dick=.2, luft=.03, fase=.05); S.platte(b, O if i in (1, 4) else P, F, k, k + 1, a - .02, a + .3, dick=.1, luft=.02, fase=.02, muster=False)
        for k in (0, 8, 9): S.platte(b, M, F, k, k + 1, a + .1, c, dick=.08, luft=.03)
        for k in (1, 7): S.platte(b, M, F, k + .04, k + .3, a + .14, c - .04, dick=.09, luft=.02, muster=False); S.platte(b, M, F, k + .7, k + .96, a + .14, c - .04, dick=.09, luft=.02, muster=False)
        if i != 4:
            for k in (1.5, 7.5): S.aufbau(b, M, F, k, (a + c) / 2 + .6, (.3, .9, .14))
    panzer(b, F, [5.8, 7.6, 9.4, 11.2], [M, None, H, None, None, None, H, None, M, M], .1)
    for k in (1.5, 7.5): S.linie(b, T, F, k, -12, 10.6, .1, .05)
    for k in (3.5, 5.5): S.lueftung(b, F, k, -9.2, .7, 1.1, 7, hoch=.24); S.lueftung(b, F, k, -6.7, .8, 1.3, 8, hoch=.24)
    # Brücke mit sechs „Augen“
    R = S.Form(BRUECKE); S.kern(b, D, R, 16)
    panzer(b, R, [4.8, 6.4, 8.2], [M, H, H, H, H, H, H, H, M, None], .08); panzer(b, R, [8.2, 9.8, 11.3], [M, M, None, None, None, None, None, M, M, None], .06)
    for k0, k1 in ((2.07, 2.94), (3.08, 3.95), (5.05, 5.92), (6.06, 6.93)): S.platte(b, 'glas_kanzel', R, k0, k1, 8.42, 11.2, dick=.07, muster=False)
    for z0, z1 in ((8.42, 9.72), (9.9, 11.2)): S.platte(b, 'glas_kanzel', R, 4.06, 4.94, z0, z1, dick=.07, muster=False)
    for k in range(2, 8): S.traeger(b, H, R.punkt(k, 8.2), R.punkt(k, 9.8), (.12, .2)); S.traeger(b, H, R.punkt(k, 9.8), R.punkt(k, 11.4), (.12, .2))
    S.traeger(b, H, R.punkt(4, 9.81), R.punkt(5, 9.81), (.16, .16), quer=(0, 0, 1))
    for k in range(2, 7): S.platte(b, O, R, k, k + 1, 8.16, 8.4, dick=.13, luft=.01, muster=False)
    for k in (3.0, 6.0): S.linie(b, 'leucht_licht', R, k, 6.6, 7.9, .2, .1)
    b.antenne((1.2, 8.0, 5.4), 1.3); b.antenne((-1.0, 8.0, 5.1), .9); b.zylinder(M, .5, .4, .2, (0, 8.12, 5.9), LIEGE, 22, fase=.03); b.kugel('leucht_kern', .26, (0, 8.24, 5.9), True, 16)
    # Schwanz
    br = [2.5, 2.2, 1.9, 1.6, 1.35, 1.1]; pk = SCHWANZ
    for i in range(5):
        p, q = Vector(pk[i]), Vector(pk[i + 1]); a, e = p.lerp(q, .1), p.lerp(q, .9); S.traeger(b, D, p, q, (br[i] * .7, br[i] * .6), (br[i + 1] * .7, br[i + 1] * .6)); S.traeger(b, H, a, e, (br[i], br[i] * .82), (br[i + 1], br[i + 1] * .82), fase=.18); S.traeger(b, P if i != 3 else O, p.lerp(q, .42), p.lerp(q, .56), (br[i] * 1.03, br[i] * .86), fase=.05)
        for s in (-1, 1): b.stab(T, p.lerp(q, .14) + Vector((s * br[i] * .52, 0, 0)), p.lerp(q, .38) + Vector((s * br[i] * .51, 0, 0)), .05, 6); b.stab('metall_dunkel', p.lerp(q, .02) + Vector((s * br[i] * .42, 0, 0)), p.lerp(q, .98) + Vector((s * br[i] * .4, 0, 0)), .09, 8)
    for p, r in zip(pk[:-1], br): b.zylinder(O, r * .42, r * .42, r * 1.08, p, (0, PI / 2, 0), 26, fase=.05); b.zylinder('metall_blank', r * .22, r * .22, r * 1.2, p, (0, PI / 2, 0), 20, fase=.03)
    b.kasten(H, (1.5, 1.5, 2.6), (0, 14.7, -4.6), (NEIG, 0, 0), fase=.25); b.kasten(P, (1.54, 1.54, .5), (0, 14.62, -4.2), (NEIG, 0, 0), fase=.1); b.zylinder(D, .5, .42, 2.4, (0, 14.2, -2.6), (NEIG, 0, 0), 24, fase=.05); b.ring(T, .52, .05, (0, 14.0, -1.6), (NEIG, 0, 0), 28, 6)
    for s in (-1, 1): b.zylinder(O, .55, .55, .2, (s * .82, 14.75, -4.8), (0, PI / 2, 0), 24, fase=.04); b.kasten('leucht_licht', (.3, .16, .06), (s * .45, 15.28, -3.32), (NEIG, 0, 0), fase=0)     # Seiltrommel, Strahler
    for s in (-1, 1):
        # Arme: links Bohrer, rechts Schere
        A, E, W = Vector((s * 4.6, 3.9, 8.6)), Vector((s * 8.6, 5.5, 12.4)), HAND[s]
        b.zylinder(D, 1.3, 1.3, 2.0, A, (PI / 2, 0, 0), 30, fase=.08); b.zylinder(O, 1.0, 1.0, 2.16, A, (PI / 2, 0, 0), 28, fase=.05); b.zylinder('metall_blank', .45, .45, 2.3, A, (PI / 2, 0, 0), 20, fase=.04)
        S.traeger(b, D, A, E, (1.2, 1.1), (1.0, .9)); S.traeger(b, H, A.lerp(E, .2), A.lerp(E, .84), (1.7, 1.5), (1.45, 1.25), fase=.22); S.traeger(b, P, A.lerp(E, .3), A.lerp(E, .42), (1.72, 1.5), fase=.05); S.traeger(b, D, E, W, (.9, .9), (.9, .9)); S.traeger(b, H, E.lerp(W, .2), E.lerp(W, .78), (1.6, 1.4), (1.9, 1.6), fase=.22); S.traeger(b, O, E.lerp(W, .5), E.lerp(W, .58), (1.84, 1.6), fase=.05)
        b.zylinder(D, .85, .85, 1.7, E, (PI / 2, 0, 0), 28, fase=.06); b.zylinder(T, .5, .5, 1.76, E, (PI / 2, 0, 0), 24); b.zylinder('metall_blank', .32, .32, 1.86, E, (PI / 2, 0, 0), 20, fase=.03)
        for h in (-.35, .35): b.stab('metall_blank', A.lerp(E, .3) + Vector((0, .85, h)), A.lerp(E, .9) + Vector((0, .75, h * .6)), .09, 10)          # Zylinder für den Arm
        b.zylinder(D, 1.15, 1.05, .7, (W.x, W.y, W.z), seg=30, fase=.08); b.ring(O, 1.1, .07, (W.x, W.y, W.z + .2), seg=30, segr=6)
        if s < 0: b.zylinder('leucht_kern', .42, .42, .06, (W.x, W.y, W.z + .38), seg=24); b.ring(H, .5, .08, (W.x, W.y, W.z + .38), seg=26, segr=6)       # Schneidlaser in der Schere
        b.kasten(D, (.5, .3, .3), (s * 7.3, 6.0, 14.6), (0, 0, 0), fase=.05); b.kasten('leucht_licht', (.4, .2, .04), (s * 7.3, 6.0, 14.76), fase=0)
        # Triebwerke und Beine
        S.traeger(b, D, (s * 4.4, 4.4, -8), (s * 7.6, 4.6, -8.6), (3.4, .8), (2.6, .7)); gondel(b, s, 7.9, 4.6, -13.6, -4.0, 1.5, 1.35); b.kasten('leucht_gruen' if s < 0 else 'leucht_rot', (.08, .16, .7), (s * 9.5, 4.6, -7.4), fase=0)
        for z0, z1 in ((6.0, 8.0), (.8, 1.2), (-6.0, -7.4)): k, f = Vector((s * 7.4, 3.0, (z0 + z1) / 2)), Vector((s * 8.1, .3, z1)); S.traeger(b, M, (s * 4.8, 2.6, z0), k, (.7, .6), (.5, .45)); S.traeger(b, D, k, f, (.45, .45), (.3, .3)); b.zylinder(O, .4, .4, .7, k, (0, 0, 0), 18, fase=.04); b.zylinder(D, .85, .6, .3, (s * 8.1, .15, z1), LIEGE, 22, fase=.04); b.stab('metall_blank', (s * 5.2, 2.2, z0), k.lerp(f, .35), .08, 8)
        duese(b, s * 1.15, 4.1, -13.2, .72, .8); b.steuerduesen((s * 3.9, 2.5, 9.6), [(s, 0, 0), (0, -1, 0)]); b.steuerduesen((s * 3.4, 2.6, -11), [(s, 0, 0), (0, -1, 0)])
        b.kasten(D, (.7, .34, .3), (s * 2.35, 3.95, 11.45), (0, s * .1, 0), fase=.05); b.kasten('leucht_licht', (.56, .2, .05), (s * 2.35, 3.95, 11.62), (0, s * .1, 0), fase=0)
    # Saugdüse im Bug
    b.zylinder(D, 1.02, 1.25, 1.1, (0, 3.3, 11.75), seg=34, fase=.05); b.ring(H, 1.2, .13, (0, 3.3, 12.28), seg=40, segr=8); b.ring('leucht_kern', .92, .08, (0, 3.3, 12.32), seg=36, segr=8); b.ring(O, 1.26, .06, (0, 3.3, 11.85), seg=40, segr=6)
    for i in range(8): a = i / 8 * 2 * PI; b.kasten(M, (.22, .16, .6), (math.sin(a) * 1.32, 3.3 + math.cos(a) * 1.32, 12.0), (0, 0, -a), fase=.03); b.kasten('metall_dunkel', (.05, .8, .16), (math.sin(a) * .42, 3.3 + math.cos(a) * .42, 12.24), (0, .5, -a), fase=0)
    for r, k in ((1, 2.5), (-1, 6.5)): S.schrift(b, D, 'S8', 1.5, F, k, 1.8, .22, -r); S.schrift(b, D, 'NORDSTERN', .36, F, k, -1.0 if r > 0 else 4.5, .22, -r)

def bauen(b):                                                     # alles zusammen (Miniatur in der Halle der Werft)
    rumpf(b); bohrer(b, GELENK['BOHRER']); schere(b, -1, GELENK['SCHERE_A']); schere(b, 1, GELENK['SCHERE_B']); speer(b, GELENK['SPEER'])

# Einstieg in der rechten Flanke zwischen Triebwerk und mittlerem Bein
EINSTIEG = dict(luke=skorpion_innen.LUKE, linie=[(-4.3, 2.1), (-5.78, 3.05), (-5.78, 4.06), (-5.42, 4.72)], gelenk=(-4.5, 2.35), laenge=4.5, winkel=.545, kammer=skorpion_innen.kammer, tief=.3)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren()
    lod = B.stufen_bauen('S8', einstieg.mit_ausschnitt(rumpf, EINSTIEG), abstand=1.8, proben=proben)
    extra = einstieg.objekte(rumpf, EINSTIEG, proben)
    for name, f in (('BOHRER', bohrer), ('SCHERE_A', lambda b: schere(b, -1)), ('SCHERE_B', lambda b: schere(b, 1)), ('SPEER', speer)):
        t = B.Bau(name); f(t); q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=1.0); q.location = B.SPIEL_ZU_BLENDER @ Vector(GELENK[name]); extra.append(q)
    import bpy; bpy.context.view_layer.update()
    bb = [o.matrix_world @ Vector(c) for o in (lod[0], *extra[3:]) for c in o.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]; print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', [B.dreiecke(o) for o in lod], 'MATERIALIEN', len(lod[0].data.materials)); print([(q.name, B.dreiecke(q)) for q in extra])
    B.exportieren(os.path.abspath(ziel), [*lod, *extra], True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
