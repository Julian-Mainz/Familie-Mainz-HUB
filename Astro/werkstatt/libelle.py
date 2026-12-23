# Astro räumt auf – Kundschafter Libelle L3 (Teil 12, Nordstern-Werft)
# Aufruf: blender -b -P Astro/werkstatt/libelle.py -- Astro/modelle/l3.glb
# Zwei Glasaugen am Kopf, vier Flügel mit Solarzellen, schmaler Hinterleib mit Lichtringen, sechs dünne Beine, Saugring unter dem Kopf.
# Achsen wie im Spiel: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Beine. Innen: libelle_innen.py
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, einstieg, libelle_innen
from nordstern import *

RUMPF = [(-9, ring10(.34, 2.6, 2.85, 3.1, 3.15, .08)), (-6, ring10(.55, 2.3, 2.8, 3.25, 3.35, .14)), (-3, ring10(.9, 1.9, 2.65, 3.45, 3.6, .22)), (-1, ring10(1.8, 1.1, 2.45, 3.85, 4.2)), (1.6, ring10(2.2, .85, 2.4, 4.1, 4.5, .36)),
         (4.2, ring10(2.15, .9, 2.35, 4.0, 4.35, .36)), (5.9, ring10(1.7, 1.1, 2.25, 3.55, 3.8, .3)), (7.3, ring10(.95, 1.4, 2.05, 2.9, 3.05, .2))]
AUGE = (1.02, 2.72, 6.25)                                        # Mitte der Glasaugen (links; rechts gespiegelt)

def bauen(b):
    F = S.Form(RUMPF); S.kern(b, D, F, 36)
    # Panzer am Rumpf, unten dunkler, Petrol an der Schulter
    m = [M, None, H, H, M, H, H, None, M, M]; panzer(b, F, [-.9, .55, .95, 2.42, 4.08, 5.3], m, .05, signal=(1,))
    for k in (1, 7): panzer(b, F, [-.9, .55, 2.42, 4.08, 5.3], [P if i == k else None for i in range(10)], .035, .05)
    # Hinterleib: Glieder mit Lichtringen
    zs = [-8.85, -7.95, -7.0, -6.0, -4.95, -3.85, -2.7, -1.6]
    for i, (a, c) in enumerate(zip(zs, zs[1:])): panzer(b, F, [a + .06, c - .06], [M, H, H, H, H, H, H, H, M, M] if i % 3 else [M, P, P, P, P, P, P, P, M, M], .045, .01)
    for z in zs[1:]:
        for k in range(10): b.stab(T, F.punkt(k, z), F.punkt((k + 1) % 10, z), .024, 6)
    for k in (1.5, 7.5): S.linie(b, T, F, k, -.8, 5.5, .05, .05)
    b.zylinder('leucht_licht', .17, .17, .05, (0, 2.88, -9.02), seg=16); b.zylinder(D, .24, .24, .3, (0, 2.88, -8.92), seg=16, fase=.03)
    for s in (-1, 1):
        # Augen: große Glaskuppeln in einem hellen Ring, dahinter Pult und Lichtlinie
        x, y, z = s * AUGE[0], AUGE[1], AUGE[2]
        b.kugel(D, 1.12, (x, y - .02, z - .06), seg=30, scale=(.95, 1, 1.2)); b.kugel('glas_kanzel', 1.26, (x, y, z), seg=36, scale=(.95, 1.02, 1.24)); b.ring(H, 1.2, .1, (x * .96, y, z - .62), (0, s * .3, 0), 44, 8); b.ring(T, 1.1, .035, (x * .98, y, z - .5), (0, s * .3, 0), 44, 6); b.ring(O, 1.3, .035, (x * .955, y, z - .7), (0, s * .3, 0), 44, 6)
        for a in (-.5, .1, .7): b.kasten('leucht_anzeige', (.3, .14, .03), (x + s * .52 * math.sin(a), y - .38, z + .9 * math.cos(a)), (-.5, s * a, 0), fase=0)
        if b.stufe < 2: b.stab(D, (x * .86, 3.75, 5.9), (x * 1.15, 4.7, 6.9), .035, 8); b.kugel(O, .07, (x * 1.15, 4.7, 6.9), seg=10)      # Fühler
        # Flügel: zwei Paare, helle Vorderkante, Felder aus Solarzellen, am Rand eine Lichtlinie
        for wu, sp in ((((s * 1.6, 3.98, 4.0), (s * 1.6, 3.93, 1.7)), ((s * 8.4, 4.85, 5.3), (s * 8.4, 4.8, 3.8))), (((s * 1.55, 3.9, 1.2), (s * 1.45, 3.85, -1.2)), ((s * 7.8, 4.5, -2.5), (s * 7.8, 4.45, -4.1)))):
            fl = (wu, sp, .26, .12, (0, 1, 0)); S.fluegel(b, D, *fl); S.fluegel(b, H, *fl, spanne=(.12, .99), tiefe=(.03, .24), auf=.03); S.fluegel(b, O, *fl, spanne=(.8, .86), tiefe=(.26, .9), auf=.028)
            for i in range(5): S.fluegel(b, 'haut_solar', *fl, spanne=(.13 + i * .13, .245 + i * .13), tiefe=(.28, .86), auf=.022)
            S.fluegel(b, M, *fl, spanne=(.88, .99), tiefe=(.28, .9), auf=.024)
            b.stab(T, Vector(wu[1]).lerp(Vector(sp[1]), .12), Vector(wu[1]).lerp(Vector(sp[1]), .98), .04, 6); b.kasten('leucht_gruen' if s < 0 else 'leucht_rot', (.08, .1, .5), tuple((Vector(sp[0]) + Vector(sp[1])) / 2 + Vector((s * .06, 0, 0))), fase=0)
            w = (Vector(wu[0]) + Vector(wu[1])) / 2; b.zylinder(M, .34, .28, 1.5, tuple(w + Vector((s * .1, -.05, 0))), seg=16, fase=.05); b.zylinder(O, .36, .36, .16, tuple(w + Vector((s * .1, -.05, .3))), seg=16, fase=.02)     # Flügelgelenk
        gondel(b, s, 2.62, 3.05, -3.1, 1.75, .6, .6); S.traeger(b, D, (s * 1.7, 2.9, -.8), (s * 2.3, 3.0, -.8), (.9, .5), quer=(0, 0, 1), fase=.05)
        # sechs dünne Beine
        for z, zf in ((4.6, 6.0), (1.9, 1.7), (-.2, -1.9)):
            k, f = Vector((s * 2.95, 1.75, (z + zf) / 2)), Vector((s * 3.35, .12, zf)); b.stab(M, (s * 1.3, 1.45, z), k, .1, 10); b.stab('metall_blank', k, f, .07, 10); b.kugel(O, .16, k, seg=12); b.zylinder(D, .36, .25, .14, (s * 3.35, .07, zf), LIEGE, 18, fase=.02); b.stab(D, (s * 1.45, 1.9, z), tuple(Vector((s * 1.3, 1.45, z)).lerp(k, .6)), .045, 8)
        S.lueftung(b, F, 3.5 if s > 0 else 5.5, .1, .5, .7, 6)
        for z in (-.2, 3.0): b.steuerduesen((s * 1.25, 1.02, z), [(s, 0, 0), (0, -1, 0)])
        b.kasten('leucht_licht', (.34, .1, .05), (s * .5, 1.55, 7.1), (0, s * .3, 0), fase=0)
    # Saugring unter dem Kopf, Scannerauge und Antennen auf dem Rücken, Schrift
    b.zylinder(D, .66, .84, 1.0, (0, 1.32, 7.0), (.1, 0, 0), 30, fase=.04); b.ring('leucht_kern', .64, .06, (0, 1.27, 7.52), (.1, 0, 0), 32, 8); b.ring(H, .82, .09, (0, 1.28, 7.46), (.1, 0, 0), 34, 8); b.ring(O, .8, .05, (0, 1.32, 7.15), (.1, 0, 0), 34, 6)
    for i in range(6): a = i / 6 * 2 * PI + .3; b.kasten(M, (.16, .12, .4), (math.sin(a) * .92, 1.28 + math.cos(a) * .92, 7.36), (0, 0, -a), fase=.03)
    b.zylinder(M, .95, .8, .16, (0, 4.5, 1.8), LIEGE, 30, fase=.04); b.zylinder(H, .72, .5, .38, (0, 4.72, 1.8), LIEGE, 28, fase=.05); b.kugel('leucht_kern', .36, (0, 4.9, 1.8), True, 20); b.antenne((.35, 4.3, -.1), .8); b.antenne((-.3, 4.3, -.3), .55)
    for r, k in ((1, 2.5), (-1, 6.5)): S.schrift(b, D, 'L3', .8, F, k, 3.25 if r > 0 else 1.72, .06, -r); S.schrift(b, D, 'NORDSTERN', .2, F, k, 1.95 if r > 0 else .15, .06, -r)

# Einstieg in der rechten Flanke zwischen Flügelwurzel und Bein
EINSTIEG = dict(luke=libelle_innen.LUKE, linie=[(-1.62, 1.2), (-2.2, 2.0), (-2.2, 2.73), (-1.72, 3.55)], gelenk=(-1.98, 1.3), laenge=2.9, winkel=.476, kammer=libelle_innen.kammer, tief=.2)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren()
    lod = B.stufen_bauen('L3', einstieg.mit_ausschnitt(bauen, EINSTIEG), abstand=1.4, proben=proben); bb = [lod[0].matrix_world @ Vector(c) for c in lod[0].bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]; print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', [B.dreiecke(o) for o in lod], 'MATERIALIEN', len(lod[0].data.materials)); extra = einstieg.objekte(bauen, EINSTIEG, proben); print([(q.name, B.dreiecke(q)) for q in extra])
    B.exportieren(os.path.abspath(ziel), [*lod, *extra], True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
