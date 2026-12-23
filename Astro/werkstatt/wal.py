# Astro räumt auf – Flaggschiff Wal W56 (Teil 12, Nordstern-Werft)
# Aufruf: blender -b -P Astro/werkstatt/wal.py -- Astro/modelle/w56.glb
# Runder Rumpf mit gläserner Stirn, breites Maul mit Bartenreihe, vier Drohnen auf den Brustflossen, Blasloch als Drohnenluke, Antriebe in der Fluke.
# Achsen wie im Spiel: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Beine. Innen: wal_innen.py
# DROHNE_1 bis _4 sind eigene Objekte (js/walbord.js lässt sie starten), ihr Ursprung ist die Mitte der Drohne auf der Flosse (Zahlen: PLATZ).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, schiffbau as S, einstieg
from nordstern import *
N = 16
def rund(w, y0, y1, e=2.6):              # Überkreis: 16 Punkte, Punkt 0 links knapp unter der Mitte, dann nach oben
    r = []; ym, h = (y0 + y1) / 2, (y1 - y0) / 2
    for i in range(N):
        a = 2 * PI * (i - .5) / N; c, s = math.cos(a), math.sin(a); r.append((w * math.copysign(abs(c) ** (2 / e), c), ym + h * math.copysign(abs(s) ** (2 / e), s)))
    return r
RUMPF = [(-25, rund(1.2, 7.4, 9.6)), (-21, rund(2.4, 6.1, 10.4)), (-14, rund(5.2, 2.9, 12.2)), (-5, rund(7.7, 1.5, 13.5)), (6, rund(8.8, 1.2, 14.2)), (16, rund(8.7, 1.3, 13.9)), (21, rund(8.1, 1.7, 13.0)), (24.5, rund(7.0, 2.3, 11.3)), (26.7, rund(5.9, 2.8, 8.9)), (28, rund(5.0, 3.2, 6.8))]
FORM = S.Form(RUMPF)
STIRN = (18.0, 20.4, 22.7, 24.9, 27.0)                             # Rippen der Glaskuppel
BLASLOCH = (0, 13.75, -1.2)
FLOSSE = lambda s: (((s * 8.0, 4.3, 11.4), (s * 7.8, 4.3, 2.4)), ((s * 13.4, 3.1, 3.6), (s * 13.4, 3.1, -.6)))
def platz(s, t, c): (a, e), (p, q) = FLOSSE(s); a, e, p, q = (Vector(v) for v in (a, e, p, q)); return a.lerp(p, t).lerp(e.lerp(q, t), c) + Vector((0, 1.12, 0))
PLATZ = [platz(1, .4, .5), platz(1, .82, .62), platz(-1, .4, .5), platz(-1, .82, .62)]
def flanke(y, z):                                                  # rechte Bordwand auf der Höhe y (für Luke und Rampe)
    r = [FORM.punkt(k, z) for k in range(8, 14)]
    for p, q in zip(r, r[1:]):
        if min(p.y, q.y) <= y <= max(p.y, q.y): return p.lerp(q, (y - p.y) / (q.y - p.y)).x

# ---------- Sammeldrohne „Kalb“ ----------
def drohne(b, o=(0, 0, 0), fein=True):
    o = Vector(o); V = lambda x, y, z: o + Vector((x, y, z))
    b.kugel(H, .58, V(0, 0, 0), seg=22, scale=(1, .72, 1.25)); b.kasten(P, (1.0, .2, 1.0), V(0, .02, -.1), fase=.08); b.kasten(D, (.5, .26, .5), V(0, -.36, .1), fase=.08); b.zylinder(D, .3, .24, .22, V(0, -.02, .68), seg=20, fase=.03); b.zylinder('leucht_kern', .16, .16, .03, V(0, -.02, .8), seg=16)
    for dx in (-.86, .86):
        for dz in (-.62, .62):
            b.stab(M, V(dx * .45, .02, dz * .5), V(dx, .1, dz), .055, 8); b.ring(O, .33, .05, V(dx, .12, dz), LIEGE, 22, 6); b.zylinder(D, .29, .29, .06, V(dx, .1, dz), LIEGE, 18); b.kasten(M, (.5, .03, .07), V(dx, .16, dz), (0, .6 + dx, 0), fase=.008)
    if b.stufe: return
    for s in (-1, 1): b.kasten(T, (.03, .05, .7), V(s * .5, .12, .02), fase=0); b.stab(M, V(s * .18, -.42, .2), V(s * .3, -.7, .38), .035, 8); b.stab(O, V(s * .3, -.7, .38), V(s * .12, -.84, .5), .03, 8)
    b.stab(D, V(0, .38, -.2), V(0, .72, -.3), .014, 6); b.kugel('leucht_bernstein', .035, V(0, .74, -.3), seg=8); b.kasten('leucht_rot', (.12, .05, .02), V(0, .08, -.73), fase=0)

# ---------- Rumpf ----------
def bauen(b, drohnen=True):                                        # auch Miniatur in der Halle der Werft
    F = FORM; S.kern(b, D, F, 64, z1=27.4, deckel=(True, False))
    oben = {0: P, 1: H, 2: H, 3: H, 4: H, 5: H, 6: H, 7: H, 8: P}; mu = b.stufe == 0
    zs = [-24.5, -21.5, -18.5, -15.2, -11.8, -7.8, -7.0, -3.4, 1.0, 5.2, 9.2, 10.0, 13.9, 17.6]
    for i, (a, c) in enumerate(zip(zs, zs[1:])):
        for k, m in oben.items():
            if k == 4 and i in (6, 7): S.platte(b, m, F, k, k + 1, (-7.0, 1.6)[i - 6], (-4.1, 5.2)[i - 6], dick=.12, luft=.035, fase=.035); continue        # Blasloch frei lassen
            S.platte(b, O if i in (5, 10) and k not in (0, 8) else m, F, k, k + 1, a, c, dick=.12, luft=.035, fase=.035, muster=mu and c - a > 1.5 and k in (0, 1, 3, 5, 7, 8))
    # Bauch: Kehlfurchen, nach hinten glatt
    for k in range(9, 16):
        for a, c in ((-24, -18.6), (-18.6, -13.2)): S.platte(b, M, F, k, k + 1, a, c, dick=.09, luft=.05, muster=False)
        for a, c in ((-13, -4.4), (-4.2, 6.4), (6.6, 17.3), (17.5, 26.2)):
            for q in (0, .5): S.platte(b, H if 10 <= k < 15 else M, F, k + q, k + q + .5, a, c, dick=.13, luft=.09, fase=.05, muster=False)
    for k in (.985, 8.015): S.linie(b, T, F, k, -22, 26, .15, .16)
    for k in (9.0, 16.0): S.linie(b, 'leucht_bernstein', F, k, -4, 12.8 if k < 10 else 16.8, .06, .03)
    # Stirn aus Glas: Panoramadeck
    Z = STIRN
    for k in (0, 8):
        for a, c in ((17.6, 21.6), (21.7, 26.4)): S.platte(b, P, F, k, k + 1, a, c, dick=.12, luft=.035, fase=.035, muster=mu)
    for k in range(1, 8):
        for a, c in zip(Z, Z[1:]): S.platte(b, 'glas_kanzel', F, k, k + 1, a + .02, c - .02, dick=.06, luft=.1, fase=0, muster=False)
    for k in range(1, 9):
        for a, c in zip((17.6, *Z), Z): n = 3 if b.stufe == 0 else 1; [b.stab(H, F.punkt(k, a + (c - a) * i / n), F.punkt(k, a + (c - a) * (i + 1) / n), .15, 8) for i in range(n)]
    for z in Z:
        for k in range(1, 8): b.stab(H, F.punkt(k, z), F.punkt(k + 1, z), .15 if z != Z[-1] else .22, 8)
    for k in range(1, 8): S.linie(b, T, F, k + .5, 17.55, 17.75, F.laenge(k, k + 1, 17.6) * .7, .15)
    for k in (2.5, 6.5): S.linie(b, 'leucht_raum', F, k, 18.5, 20, .1, -.6)
    # Maul: Lippen, Höhle, Barten
    r0 = [F.punkt(k, 28) for k in range(N)]; mm = sum(r0, Vector()) / N; ein = lambda q, z, dy=0: [Vector((mm.x + (p.x - mm.x) * q, mm.y + (p.y - mm.y) * q + dy, z)) for p in r0]
    S.maul(b, H, [[F.punkt(k, 26.8) + F.normale(k, 26.8) * .16 for k in range(N)], ein(1.08, 27.65), ein(1.0, 28.0)], [ein(.86, 27.9), ein(.84, 27.25)]); S.maul(b, D, [ein(.87, 27.65), ein(.8, 25.85)], [ein(.86, 27.65), ein(.78, 25.85)])
    S.band(b, D, ein(.8, 25.9)); [S.band(b, 'leucht_tuerkis', ein(q, 25.95 + q * .1), ein(q - .045, 25.95 + q * .1)) for q in (.74, .52, .3)]; b.zylinder('leucht_kern', .5, .5, .1, (0, mm.y, 25.97), seg=24); S.maul(b, O, [ein(1.1, 27.37), ein(1.12, 27.51)], [ein(1.02, 27.51), ein(1.02, 27.37)])
    halb = lambda x: 1.56 * max(0.0, 1 - (abs(x) / 4.3) ** 2.6) ** (1 / 2.6); n = 33 if b.stufe == 0 else 17
    for i in range(n):                                              # Barten: oben breit, unten schmal, zur Mitte hin länger
        x = -4.1 + 8.2 * i / (n - 1); h = halb(x); lang = h * 1.62; S.traeger(b, O if i % 8 == 4 else H if i % 2 else 'metall_blank', (x, mm.y + h + .05, 27.55), (x * .985, mm.y + h - lang, 27.27), (.15, .52), (.07, .2), fase=.02)
    b.stab(D, (-3.6, mm.y + .95, 27.63), (3.6, mm.y + .95, 27.63), .07, 8)
    for s in (-1, 1): b.stab(T, (s * 3.7, mm.y - 1.1, 27.4), (0, mm.y - 1.5, 27.4), .05, 6)
    # Seepocken: Sensorkuppeln am Kinn und rund um die Stirn
    if b.stufe < 2:
        for k, z, r in ((9.4, 24.6, .3), (9.8, 25.4, .2), (10.4, 24.9, .24), (15.6, 24.6, .3), (15.2, 25.4, .2), (14.6, 24.9, .24), (8.4, 23.8, .2), (.6, 23.8, .2), (3.2, 16.6, .22), (5.8, 16.6, .22), (3.6, 15.2, .16)): p = F.punkt(k, z) + F.normale(k, z) * .1; b.kugel(M, r, p, seg=12); b.kugel(T if r < .22 else D, r * .5, p + F.normale(k, z) * r * .72, seg=10)
    # Rücken: Blasloch = Drohnenluke, Rückenfinne, Lüftung
    x, y, z = BLASLOCH; b.zylinder(D, 2.35, 2.6, 1.0, (x, y - .22, z), LIEGE, 40, fase=.06); b.ring(H, 2.42, .2, (x, y + .28, z), LIEGE, 48, 10); b.ring(T, 2.1, .06, (x, y + .32, z), LIEGE, 48, 6)
    for i in range(8): a = i * PI / 4; b.platte(M if i % 2 else P, [(math.sin(a + u) * r, math.cos(a + u) * r) for u, r in ((-.37, .35), (.37, .35), (.37, 2.0), (-.37, 2.0))], .1, (x, y + .28, z), (-PI / 2, 0, 0), fase=.03)
    b.zylinder(O, .34, .34, .16, (x, y + .3, z), LIEGE, 20, fase=.03)
    f = (((0, 13.7, -5.2), (0, 12.8, -12.0)), ((0, 17.6, -11.4), (0, 17.2, -14.0)), .8, .3, (1, 0, 0)); S.fluegel(b, D, *f); S.fluegel(b, H, *f, spanne=(.1, .96), tiefe=(.05, .55), auf=.06); S.fluegel(b, O, *f, spanne=(.1, .96), tiefe=(.6, .92), auf=.06); b.kasten('leucht_rot', (.12, .3, .12), (0, 17.7, -12.6), fase=0)
    for k in (3.4, 5.6): S.lueftung(b, F, k, -9.6, 1.3, 2.2, 9, hoch=.2); S.lueftung(b, F, k, -13.4, 1.0, 1.8, 7, hoch=.2)
    for k in (3.4, 5.6): S.aufbau(b, M, F, k, 7.2, (1.1, 2.0, .28)); S.aufbau(b, 'leucht_tuerkis', F, k, 7.2, (.5, .06, .3))
    b.antenne((1.1, 14.1, 11.4), 1.6); b.antenne((-.9, 14.1, 12.2), 1.1); b.zylinder(M, .7, .55, .3, (0, 14.2, 8.4), LIEGE, 24, fase=.04); b.kugel(H, .5, (0, 14.3, 8.4), True, 18)
    # Fensterband des Quartiers
    for k0, r in ((1, 1), (7, -1)):
        for z in (5.6, 6.9, 8.2): S.platte(b, D, F, k0 + .3, k0 + .74, z - .5, z + .5, dick=.17, luft=.02, fase=.02, muster=False); S.platte(b, 'glas_kanzel', F, k0 + .36, k0 + .68, z - .4, z + .4, dick=.2, luft=.02, fase=.02, muster=False)
    for s in (-1, 1):
        # Augen
        k = .55 if s > 0 else 8.45; L_ = F.lage(k, 20.2, .1); p = L_.translation; n = Vector(L_.col[2].xyz); q = (0, math.atan2(n.x, n.z), 0); b.zylinder(D, .62, .62, .16, p, q, 28, fase=.04); b.ring(H, .6, .09, p + n * .09, q, 30, 8); b.zylinder('leucht_licht', .28, .28, .06, p + n * .1, q, 20); b.ring(O, .38, .035, p + n * .11, q, 26, 6)
        # Brustflossen mit Höckern an der Vorderkante und zwei Startplätzen
        fl = (*FLOSSE(s), 1.1, .42, (0, 1, 0)); S.fluegel(b, D, *fl); S.fluegel(b, H, *fl, spanne=(.02, .97), tiefe=(.03, .24), auf=.07); S.fluegel(b, P, *fl, spanne=(.02, .97), tiefe=(.27, .93), auf=.06); (r0_, h0), (r1, h1) = FLOSSE(s); r0_, h0, r1, h1 = (Vector(v) for v in (r0_, h0, r1, h1))
        b.stab(T, h0.lerp(h1, .1), h0.lerp(h1, .97), .07, 6)
        for i in range(6): t = .16 + i * .155; b.kugel(H, .5 - i * .05, r0_.lerp(r1, t) + Vector((0, 0, -.12)), seg=14, scale=(1, .62, 1))
        S.traeger(b, D, (s * 7.4, 4.0, 9.6), (s * 7.4, 4.0, 3.6), (1.6, 1.7), fase=.3)
        for p in PLATZ[:2] if s > 0 else PLATZ[2:]:
            u = p - Vector((0, .5, 0)); b.zylinder(D, 1.16, 1.2, .16, u, LIEGE, 32, fase=.03); b.ring(O, 1.12, .045, u + Vector((0, .09, 0)), LIEGE, 34, 6); b.zylinder(M, .3, .3, .3, u + Vector((0, .08, 0)), LIEGE, 16, fase=.03); [b.kasten('leucht_bernstein', (.16, .03, .05), u + Vector((math.sin(a) * .9, .09, math.cos(a) * .9)), (0, a, 0), fase=0) for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)]
        b.kasten('leucht_gruen' if s < 0 else 'leucht_rot', (.1, .18, 1.6), (s * 13.46, 3.1, 1.4), fase=0)
        # Fluke mit zwei Antrieben je Seite
        fk = (((s * .8, 8.5, -18.8), (s * .8, 8.5, -24.2)), ((s * 11.4, 10.1, -25.9), (s * 10.6, 10.0, -28.0)), 1.6, .4, (0, 1, 0)); S.fluegel(b, D, *fk); S.fluegel(b, H, *fk, spanne=(.1, .97), tiefe=(.03, .4), auf=.07); S.fluegel(b, P, *fk, spanne=(.1, .97), tiefe=(.44, .9), auf=.07); b.stab(T, Vector(fk[0][1]).lerp(Vector(fk[1][1]), .74), Vector(fk[0][1]).lerp(Vector(fk[1][1]), .97), .07, 6)
        for t, a in ((.27, 1.12), (.58, .86)): p = Vector(fk[0][1]).lerp(Vector(fk[1][1]), t); gondel(b, s, abs(p.x), p.y - .05, p.z - .9, p.z + 5.0, a, a * .94)
        b.kasten('leucht_gruen' if s < 0 else 'leucht_rot', (.1, .14, .8), (s * 11.1, 10.05, -26.8), fase=0)
        # Landebeine
        for z in (18.6, -2.4): b.stab(M, (s * 4.4, 2.3, z), (s * 6.4, .9, z), .46, 16); b.kasten(D, (2.4, .5, 3.6), (s * 6.6, .25, z), fase=.12); b.kasten(O, (2.44, .1, 3.0), (s * 6.6, .4, z), fase=.02); b.stab('metall_blank', (s * 4.6, 1.9, z + 1.1), (s * 6.4, .6, z + 1.1), .18, 12); b.stab('metall_blank', (s * 4.6, 1.9, z - 1.1), (s * 6.4, .6, z - 1.1), .18, 12)
        b.steuerduesen(FORM.punkt(.5 if s > 0 else 8.5, 16.6) + Vector((s * .15, 0, 0)), [(s, 0, 0)]); b.steuerduesen(FORM.punkt(.5 if s > 0 else 8.5, -14.4) + Vector((s * .15, 0, 0)), [(s, 0, 0)])
    duese(b, 0, 8.5, -25.0, .95, 1.0)
    for r, k in ((1, 1.42), (-1, 7.58)): S.schrift(b, D, 'W56', 2.5, F, k, 13.8, .13, -r); S.schrift(b, D, 'NORDSTERN', 1.0, F, k, -11.4, .13, -r)
    if drohnen: [drohne(b, p) for p in PLATZ]
def rumpf(b): bauen(b, False)

# Einstieg in der rechten Flanke vor der Brustflosse
LUKE = (-9.3, -5.4, 2.7, 5.25, 13.3, 14.96); _z = (LUKE[4] + LUKE[5]) / 2
_knick = FORM.punkt(10, _z)
LINIE = [(flanke(2.7, _z) - .05, 2.65), (_knick.x - .06, _knick.y - .03), (flanke(5.25, _z) - .07, 5.23)]        # knapp vor den Platten
if __name__ == '__main__':
    import wal_innen
    EINSTIEG = dict(luke=LUKE, linie=LINIE, gelenk=(-6.6, 2.95), laenge=5.1, winkel=.62, kammer=wal_innen.kammer, tief=.37); print('LINIE', [(round(x, 2), round(y, 2)) for x, y in LINIE])
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren()
    lod = B.stufen_bauen('W56', einstieg.mit_ausschnitt(rumpf, EINSTIEG), abstand=2.2, proben=proben); extra = einstieg.objekte(rumpf, EINSTIEG, proben)
    for i, p in enumerate(PLATZ): t = B.Bau('DROHNE_%d' % (i + 1)); drohne(t); q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=.8); q.location = B.SPIEL_ZU_BLENDER @ p; extra.append(q)
    import bpy; bpy.context.view_layer.update()
    bb = [o.matrix_world @ Vector(c) for o in (lod[0], *extra[3:]) for c in o.bound_box]; mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]; print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1]))
    print('DREIECKE', [B.dreiecke(o) for o in lod], 'MATERIALIEN', len(lod[0].data.materials)); print([(q.name, B.dreiecke(q)) for q in extra]); print('DROHNEN', [tuple(round(v, 2) for v in p) for p in PLATZ])
    B.exportieren(os.path.abspath(ziel), [*lod, *extra], True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
