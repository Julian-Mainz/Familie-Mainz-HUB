# Astro räumt auf – Bergungsschiff Skorpion S8 (Teil 12). Entwurf: Rumpf und Miniatur für die Nordstern-Werft, das begehbare Schiff folgt.
from nordstern import *
RUMPF = [(-13, ring10(2.6, 2.9, 4.0, 5.2, 5.6, .35)), (-10, ring10(4.2, 2.2, 3.8, 6.0, 6.6, .45)), (-4, ring10(5.6, 1.7, 3.6, 6.7, 7.5, .5)), (3, ring10(5.8, 1.7, 3.5, 6.6, 7.3, .5)), (8, ring10(4.8, 1.9, 3.4, 5.6, 6.1, .45)), (11.5, ring10(3.2, 2.3, 3.3, 4.4, 4.7, .3))]
def bauen(b):
    F = S.Form(RUMPF)
    S.kern(b, D, F, 36)
    # Rückenglieder: sechs Panzerringe, nach hinten überlappend
    zs = [-12.6, -10.4, -8.0, -5.4, -2.6, .3, 3.2, 5.8]
    for i, (a, c) in enumerate(zip(zs, zs[1:])):
        for k, m in ((2, H), (3, H), (4, H), (5, H), (6, H)): S.platte(b, m, F, k, k + 1, a + .22, c, dick=.2, luft=.03, fase=.05)
        for k in (2, 3, 4, 5, 6): S.platte(b, O if i in (1, 4) else P, F, k, k + 1, a - .02, a + .3, dick=.1, luft=.02, fase=.02, muster=False)
        for k in (0, 8, 9): S.platte(b, M, F, k, k + 1, a + .1, c, dick=.08, luft=.03)
        for k in (1.5, 7.5): S.aufbau(b, M, F, k, (a + c) / 2, (.6, .9, .18))
    panzer(b, F, [5.8, 7.6, 9.4, 11.2], [M, None, H, None, None, None, H, None, M, M], .1)
    for k in (1.5, 7.5): S.linie(b, T, F, k, -12, 10.6, .1, .03)
    # Brücke mit sechs „Augen“
    BR = S.Form([(4.6, ring10(2.5, 5.0, 6.0, 7.7, 8.0, .4)), (7.6, ring10(2.9, 4.4, 5.6, 7.3, 7.7, .45)), (10.4, ring10(2.3, 4.0, 4.8, 5.8, 6.0, .3))]); S.kern(b, D, BR, 14)
    panzer(b, BR, [4.8, 6.2, 7.4], [M, H, H, H, H, H, H, H, M, None], .08); S.platte(b, H, BR, 4, 5, 7.4, 8.1, dick=.08)
    for k0, k1 in ((1.1, 1.95), (2.06, 2.95), (3.06, 3.95), (4.06, 4.94), (5.05, 5.94), (6.05, 6.94), (7.05, 7.9)): S.platte(b, 'glas_kanzel', BR, k0, k1, 8.2 if 3 < k0 < 6 else 7.6, 10.1, dick=.05, muster=False)
    S.linie(b, 'leucht_licht', BR, 3.0, 7.45, 8.1, .2, .1); S.linie(b, 'leucht_licht', BR, 6.0, 7.45, 8.1, .2, .1)
    # Schwanz mit Harpune
    pk = [(0, 6.2, -11.4), (0, 8.6, -15.2), (0, 11.6, -16.0), (0, 14.2, -13.6), (0, 15.4, -9.6), (0, 15.0, -5.6)]; br = [2.5, 2.2, 1.9, 1.6, 1.35, 1.1]
    for i in range(5):
        p, q = Vector(pk[i]), Vector(pk[i + 1]); a, e = p.lerp(q, .1), p.lerp(q, .9); S.traeger(b, D, p, q, (br[i] * .7, br[i] * .6), (br[i + 1] * .7, br[i + 1] * .6)); S.traeger(b, H, a, e, (br[i], br[i] * .82), (br[i + 1], br[i + 1] * .82), fase=.18); S.traeger(b, P, p.lerp(q, .42), p.lerp(q, .56), (br[i] * 1.03, br[i] * .86), fase=.05)
        for s in (-1, 1): b.stab(T, p.lerp(q, .14) + Vector((s * br[i] * .52, 0, 0)), p.lerp(q, .38) + Vector((s * br[i] * .51, 0, 0)), .05, 6)
    for p, r in zip(pk[:-1], br): b.zylinder(O, r * .42, r * .42, r * 1.08, p, (0, PI / 2, 0), 26, fase=.05); b.zylinder('metall_blank', r * .22, r * .22, r * 1.2, p, (0, PI / 2, 0), 20, fase=.03)
    b.kasten(H, (1.5, 1.5, 2.6), (0, 14.7, -4.6), (.22, 0, 0), fase=.25); b.zylinder(D, .5, .42, 2.4, (0, 14.2, -2.6), (.22, 0, 0), 24, fase=.05); b.ring(T, .52, .05, (0, 14.0, -1.6), (.22, 0, 0), 28, 6); b.zylinder('metall_blank', .16, .16, 2.4, (0, 13.75, -.7), (.22, 0, 0), 16); b.zylinder(O, .42, .02, 1.3, (0, 13.4, .9), (.22, 0, 0), 6)
    for s in (-1, 1):
        # Scheren: links Bohrer, rechts Greifer
        A, E, W = Vector((s * 4.6, 3.9, 8.6)), Vector((s * 8.6, 4.9, 12.4)), Vector((s * 6.0, 4.0, 17.0))
        b.zylinder(D, 1.3, 1.3, 2.0, A, (PI / 2, 0, 0), 30, fase=.08); b.zylinder(O, 1.0, 1.0, 2.16, A, (PI / 2, 0, 0), 28, fase=.05)
        S.traeger(b, D, A, E, (1.2, 1.1), (1.0, .9)); S.traeger(b, H, A.lerp(E, .2), A.lerp(E, .84), (1.7, 1.5), (1.45, 1.25), fase=.22); S.traeger(b, D, E, W, (.9, .9), (.9, .9)); S.traeger(b, H, E.lerp(W, .2), E.lerp(W, .78), (1.6, 1.4), (1.9, 1.6), fase=.22); S.traeger(b, O, E.lerp(W, .5), E.lerp(W, .58), (1.84, 1.6), fase=.05)
        b.zylinder(D, .85, .85, 1.7, E, (PI / 2, 0, 0), 28, fase=.06); b.zylinder(T, .5, .5, 1.76, E, (PI / 2, 0, 0), 24); b.zylinder('metall_blank', .32, .32, 1.86, E, (PI / 2, 0, 0), 20, fase=.03)
        if s > 0:
            z = 17.0; b.zylinder(D, 1.15, 1.05, .8, (W.x, W.y, z), seg=30, fase=.08)
            for i in range(9): r = 1.05 * (1 - i / 9.6); b.zylinder('metall_blank' if i % 2 else O, r, r * .86, .34, (W.x, W.y, z + .55 + i * .33), (0, 0, i * .4), 9, fase=.03)
        else:
            b.zylinder(D, .95, .9, .9, (W.x, W.y, W.z), seg=28, fase=.08); b.zylinder('leucht_kern', .5, .5, .05, (W.x, W.y, W.z + .48), seg=24)
            for r in (-1, 1): p0, p1, p2 = W + Vector((r * .7, 0, .3)), W + Vector((r * 1.6, 0, 2.0)), W + Vector((r * .35, 0, 4.0)); S.traeger(b, H, p0, p1, (.6, 1.0), (.75, 1.1), fase=.15); S.traeger(b, H, p1, p2, (.75, 1.1), (.2, .5), fase=.12); b.zylinder(O, .42, .42, 1.2, p1, (PI / 2, 0, 0), 20, fase=.04)
        # Triebwerke und Beine
        S.traeger(b, D, (s * 4.4, 4.4, -8), (s * 7.6, 4.6, -8.6), (3.4, .8), (2.6, .7)); gondel(b, s, 7.9, 4.6, -13.6, -4.0, 1.5, 1.35)
        for z0, z1 in ((6.0, 8.0), (.8, 1.2), (-6.0, -7.4)): k, f = Vector((s * 7.4, 3.0, (z0 + z1) / 2)), Vector((s * 8.1, .3, z1)); S.traeger(b, M, (s * 4.8, 2.6, z0), k, (.7, .6), (.5, .45)); S.traeger(b, D, k, f, (.45, .45), (.3, .3)); b.zylinder(O, .4, .4, .7, k, (0, 0, 0), 18, fase=.04); b.zylinder(D, .85, .6, .3, (s * 8.1, .15, z1), (-PI / 2, 0, 0), 22, fase=.04)
    for r, k in ((1, 2.5), (-1, 6.5)): S.schrift(b, D, 'S8', 1.5, F, k, 1.8, .22, -r); S.schrift(b, D, 'NORDSTERN', .36, F, k, -1.0, .22, -r)
