# Astro räumt auf – Handelsstation von innen (Teil 13, T13-7): Markthalle mit Tresen, Regalwand, Marktständen und Teeecke, dazu Händler Groschen.
# Wird von handelsstation.py aufgerufen (NUR=H Halle, NUR=G Groschen). Die Außenwände, Rippen und das Glasdach kommen aus handelsstation.py.
# Hindernisse und Lampen stehen noch einmal in js/daten/handelsort.js.
import random
from handelsstation import *
from werftteile import beet, blatt
W, ZH, ZV = 19.7, -21.6, 11.6
TRESEN = (0, -11.6, 12.0, 1.05)                                          # Mitte x, z, Breite, Tiefe
TAFELN = {'auftraege': (-9.8, 2.0, -8.6, .35, 3.6, 2.2), 'ankauf': (9.8, 2.0, -8.6, -.35, 3.6, 2.2)}      # x, y, z, Drehung, Breite, Höhe
STAENDE = [(-15.6, 6.4, PI / 2, 'barren', 1), (-15.6, .2, PI / 2, 'kram', 2), (-15.6, -6.0, PI / 2, 'tee', 3), (15.6, 6.4, -PI / 2, 'pflanzen', 4), (15.6, .2, -PI / 2, 'flaschen', 1), (15.6, -6.0, -PI / 2, 'stoffe', 2)]
LAMPEN = [(x, 8.2 + (abs(x) < 9) * 2.0 + (i * 5 + j * 3) % 4 * .35, 8.0 - j * 6.6) for j in range(5) for i, x in enumerate((-12.5, -6.2, 0, 6.2, 12.5)) if not (j == 4 and abs(x) < 9)]

def ware_tee(b, nr):
    r = random.Random(nr)
    for i in range(8): p = V3((-1.6 + i * .46, 1.0, -.38)); b.zylinder(['metall_kupfer', CP, CW, CS][i % 4], .15, .15, .34, p + V3((0, .17, 0)), LIEGE, 18, fase=.02); b.zylinder(MS, .155, .155, .05, p + V3((0, .33, 0)), LIEGE, 18, fase=.01); b.kasten(SH, (.16, .14, .01), p + V3((0, .16, .15)), fase=0)
    p = V3((-1.2, 1.0, .25)); b.kugel('metall_kupfer', .19, p + V3((0, .2, 0)), seg=20, scale=(1, .9, 1)); b.zylinder(MS, .08, .06, .05, p + V3((0, .38, 0)), LIEGE, 14); b.kugel(MS, .03, p + V3((0, .43, 0)), seg=10); b.stab('metall_kupfer', p + V3((.15, .16, 0)), p + V3((.33, .33, 0)), .028, 8); b.ring(MS, .14, .016, p + V3((0, .4, 0)), (0, 0, 0), 20, 6)
    for i in range(5): q = V3((-.4 + i * .42, 1.0, .3 + (i % 2) * .16)); b.zylinder(CR, .05, .065, .09, q + V3((0, .05, 0)), LIEGE, 14, fase=.008); b.zylinder(HD, .056, .056, .004, q + V3((0, .088, 0)), LIEGE, 12)
def ware_stoffe(b, nr):
    M_ = [SE, SH, 'stoff_petrol', 'stoff_sand', 'stoff_senf', TE]
    for i in range(7):
        for j in range(2 if i % 3 else 3): b.zylinder(M_[(i + j * 2) % 6], .13, .13, 1.1, (-1.55 + i * .5 + (j % 2) * .1, 1.12 + j * .22, 0), (0, 0, 0), 18); b.zylinder(HO, .035, .035, 1.2, (-1.55 + i * .5 + (j % 2) * .1, 1.12 + j * .22, 0), (0, 0, 0), 10)
B.MATERIALIEN['stoff_senf'] = ((.46, .27, .04), .92, 0, None, 0)
WAREN = {'barren': ware_barren, 'kram': ware_kram, 'tee': ware_tee, 'pflanzen': ware_pflanzen, 'flaschen': ware_flaschen, 'stoffe': ware_stoffe}
SCHILDER = {'barren': 'BARREN', 'kram': 'FUNDSTÜCKE', 'tee': 'TEE', 'pflanzen': 'GRÜNZEUG', 'flaschen': 'GASE', 'stoffe': 'STOFFE'}

def boden(b):
    b.kasten(D, (2 * W + .4, .2, ZV - ZH + .6), (0, -.13, (ZH + ZV) / 2), fase=0); n, m = 32, 27; ax, az = 2 * W / n, (ZV - ZH) / m
    for i in range(n):
        for j in range(m):
            x, z = -W + (i + .5) * ax, ZH + (j + .5) * az
            if abs(x) < 2.4 and z > -8.6: continue                       # hier liegt der Teppich
            rand = i in (1, n - 2) or j in (1, m - 2); P = [(x - ax / 2, 0, z + az / 2), (x + ax / 2, 0, z + az / 2), (x + ax / 2, 0, z - az / 2), (x - ax / 2, 0, z - az / 2)]
            I.feld(b, 'boden_markt_dunkel' if rand or (i + j) % 2 == 0 and (i // 2 + j // 2) % 3 == 0 else 'boden_markt', P, dick=.03, luft=.008, fase=.006, raster=1.3, hoch=-.01)
    b.kasten(TE, (4.7, .03, 20.2), (0, .012, 1.5), fase=.01)
    for s in (-1, 1): b.kasten(MS, (.1, .034, 20.2), (s * 2.12, .013, 1.5), fase=0); b.kasten(SH, (.045, .034, 20.2), (s * 1.92, .013, 1.5), fase=0)
    for k in range(9): I.flaeche(b, SE, [(-.55, .031, 10.6 - k * 2.2), (0, .031, 11.15 - k * 2.2), (.55, .031, 10.6 - k * 2.2), (0, .031, 10.05 - k * 2.2)], .6); b.kasten(MS, (.5, .008, .04), (0, .03, 10.6 - k * 2.2), fase=0)
def waende(b):
    zs = [ZH + .1 + i * (ZV - ZH) / 6 for i in range(7)]
    for s in (-1, 1):
        for za, zc in zip(zs, zs[1:]):
            m, l = (za + zc) / 2, zc - za - .5; L = an_wand(s * (W + .06), 0, m, -s * PI / 2)
            I.kasten_an(b, HD, L, (l, 1.4, .06), (0, .7, .0), fase=0)
            for q in range(4): u = -l / 2 + (q + .5) * l / 4; I.kasten_an(b, HO, L, (l / 4 - .05, 1.24, .05), (u, .7, .045), fase=.015); I.kasten_an(b, HD, L, (l / 4 - .3, .9, .012), (u, .7, .072), fase=0); I.kasten_an(b, HO, L, (l / 4 - .36, .84, .02), (u, .7, .08), fase=.01)
            I.kasten_an(b, MS, L, (l, .07, .16), (0, 1.44, .05), fase=.015); I.kasten_an(b, HD, L, (l, .12, .12), (0, .06, .06), fase=.01)
            I.kasten_an(b, FE, L, (l - 1.2, 3.1, .03), (0, 3.25, .0), fase=0)
            for q in (-1, 1): I.kasten_an(b, CR, L, (.56, 4.5, .12), (q * (l / 2 - .28), 3.72, .06), fase=.025)
            for q in range(6): I.kasten_an(b, MS, L, (.05, 3.2, .07), (-l / 2 + .6 + q * (l - 1.2) / 5, 3.25, .05), fase=0)
            for y in (1.72, 2.5, 3.25, 4.0, 4.8): I.kasten_an(b, MS, L, (l - 1.2, .05, .07), (0, y, .05), fase=0)
            I.kasten_an(b, CR, L, (l, .95, .12), (0, 5.42, .06), fase=.03); I.kasten_an(b, MS, L, (l + .4, .1, .3), (0, 5.95, .12), fase=.02); I.kasten_an(b, BE, L, (l, .03, .03), (0, 5.02, .13), fase=0)
        for z in zs: b.kasten(WE, (.5, 5.9, .5), (s * (W - .12), 2.95, z), fase=.04); b.kasten(MS, (.62, .3, .62), (s * (W - .12), .15, z), fase=.03); b.kasten(MS, (.62, .2, .62), (s * (W - .12), 5.8, z), fase=.03); laterne(b, (s * (W - .75), 4.3, z), .2); b.stab(MS, (s * (W - .3), 4.62, z), (s * (W - .75), 4.55, z), .02, 6)
    # Stirnwand hinten über dem Regal: Vertäfelung bis zum Bogen
    n = 16
    for i in range(n):
        x0, x1 = -W + 2 * W * i / n, -W + 2 * W * (i + 1) / n; o = lambda x: 6 + 13 * math.sqrt(max(0, 1 - (x / 20) ** 2)) - .15; a, c = o(x0), o(x1); u = 0 if abs((x0 + x1) / 2) > 13.2 else 6.9
        for y0, y1 in ((u, u + 2.8), (u + 2.8, 99)):
            if min(a, c) - y0 < .3: continue
            I.feld(b, CR if y1 < 99 else [HO, HO, HD][i % 3], [(x0, y0, ZH), (x1, y0, ZH), (x1, min(c, y1), ZH), (x0, min(a, y1), ZH)], .06, .02, .02, 1.6)
def regal(b):                                                           # Regalwand hinter dem Tresen: 12 × 5 Fächer voller Ware, Rollleiter
    r = random.Random(8); x0, dx, y0, dy, z = -12.6, 2.1, .3, 1.25, -20.9; b.kasten(HD, (25.6, 6.5, .08), (0, 3.3, ZH + .1), fase=0)
    for i in range(13): b.kasten(HO, (.1, 6.4, 1.1), (x0 + i * dx, 3.25, z), fase=.015); b.kasten(MS, (.05, 6.4, .03), (x0 + i * dx, 3.25, z + .56), fase=0)
    for j in range(6): b.kasten(HO, (25.3, .08, 1.12), (0, y0 + j * dy, z), fase=.015); b.kasten(MS, (25.3, .03, .03), (0, y0 + j * dy, z + .56), fase=0)
    b.kasten(HD, (25.6, .3, 1.2), (0, .15, z), fase=.02); b.kasten(HO, (25.9, .3, 1.35), (0, 6.68, z), fase=.04); b.kasten(MS, (25.9, .06, 1.4), (0, 6.86, z), fase=.01); b.kasten(BE, (25.2, .03, .04), (0, 6.5, z + .5), fase=0)
    for i in range(12):
        for j in range(5):
            x, y = x0 + (i + .5) * dx, y0 + j * dy + .045; k = r.randint(0, 7)
            if j == 0:                                                   # unten Schubladen
                for q in (-.5, .5): b.kasten(HO, (.96, .98, .06), (x + q * .99, y + .57, z + .5), fase=.015); b.kasten(MS, (.26, .05, .05), (x + q * .99, y + .66, z + .55), fase=.012); b.kasten(SH, (.3, .12, .01), (x + q * .99, y + .86, z + .535), fase=0)
                continue
            if k == 0: [barren(b, m, (x - .55 + q * .38, y + h * .165, z + .1), PI / 2 * 0 + .0, 1.55) for h in range(3) for q in range(3 - h) for m in [('metall_kupfer', 'metall_titan', 'metall_platin', 'metall_eisen')[(i + j) % 4]]]
            elif k == 1: [(b.zylinder(CH, .14, .14, .62, (x - .72 + q * .36, y + .34, z + .1), LIEGE, 16, fase=.03), b.zylinder(HE, .144, .144, .07, (x - .72 + q * .36, y + .4, z + .1), LIEGE, 16), b.zylinder(MS, .05, .04, .1, (x - .72 + q * .36, y + .7, z + .1), LIEGE, 10)) for q in range(5)]
            elif k == 2: [(b.kasten([CO, CP, CS, CW][(q + i) % 4], (.52, .4, .5), (x - .6 + q * .6, y + .21, z + .12), (0, r.uniform(-.1, .1), 0), fase=.02), b.kasten(D, (.3, .05, .02), (x - .6 + q * .6, y + .28, z + .38), fase=0)) for q in range(3)]; b.kasten(CH, (.6, .38, .5), (x - .2, y + .61, z + .1), (0, .1, 0), fase=.02)
            elif k == 3: [b.zylinder([SE, SH, 'stoff_petrol', 'stoff_senf', TE][(q + h + j) % 5], .12, .12, .9, (x - .8 + q * .25 + h * .125, y + .13 + h * .21, z + .08), (0, 0, 0), 16) for h in range(4) for q in range(7 - h)]
            elif k == 4: [(b.zylinder(['metall_kupfer', CP, CW, CS, CR][(q * 2 + i) % 5], .13, .13, .4 + .08 * (q % 3), (x - .78 + q * .31, y + .2 + .04 * (q % 3), z + .15), LIEGE, 16, fase=.015), b.zylinder(MS, .135, .135, .05, (x - .78 + q * .31, y + .4 + .08 * (q % 3), z + .15), LIEGE, 16, fase=.008)) for q in range(6)]
            elif k == 5: [b.kasten([WE, HD, 'stoff_petrol', CO, HO, 'polster'][(q * 5 + i) % 6], (.09 + .03 * (q % 3), .62 + .07 * (q * 3 % 4), .5), (x - .88 + q * .137, y + .31 + .035 * (q * 3 % 4), z + .12), (0, 0, .0 if q < 11 else .14), fase=.008) for q in range(13)]
            elif k == 6: laterne(b, (x - .5, y + .4, z + .1), .3); laterne(b, (x + .35, y + .3, z + .15), .22); b.kugel('metall_kupfer', .2, (x + .75, y + .2, z + .1), seg=18)
            else: b.zylinder(CO, .19, .24, .36, (x, y + .18, z + .1), LIEGE, 18, fase=.015); [blatt(b, 'blatt' if q % 2 else 'blatt_hell', (x, y + .34, z + .1), q * .8, r.uniform(.45, .7), .11, 1.3, 1.5) for q in range(8)]; b.kasten(CS, (.4, .34, .4), (x + .65, y + .18, z + .1), fase=.02)
            if (i + j) % 3 == 0: b.kasten(LA, (1.5, .025, .05), (x, y + dy - .11, z + .45), fase=0)
    # Rollleiter an einer Messingstange
    b.stab(MS, (-12.6, 6.1, -20.1), (12.6, 6.1, -20.1), .035, 10); a, c = V3((6.4, .06, -18.7)), V3((6.4, 6.1, -20.05))
    for q in (-.26, .26): b.stab(HO, a + V3((q, 0, 0)), c + V3((q, .15, 0)), .035, 8); b.zylinder(MS, .07, .07, .05, a + V3((q, .02, 0)), QUER, 14)
    for k in range(1, 18): p = a.lerp(c, k / 18); b.stab(HO, p - V3((.26, 0, 0)), p + V3((.26, 0, 0)), .02, 6)
    # Rahmen der großen Kurstafel über dem Regal
    b.kasten(HD, (16.6, 4.9, .3), (0, 9.75, ZH + .35), fase=.05); [b.kasten(MS, (17.0, .22, .5), (0, 9.75 + q * 2.5, ZH + .4), fase=.04) for q in (-1, 1)]; [b.kasten(MS, (.22, 5.2, .5), (q * 8.4, 9.75, ZH + .4), fase=.04) for q in (-1, 1)]
    waage(b, Matrix.Translation(V3((0, 14.5, ZH + .5))), 1.7)
    for x in (-6, -2, 2, 6): b.kasten(MS, (.9, .1, .16), (x, 12.45, ZH + 1.0), fase=.02); b.kasten(LI, (.8, .03, .1), (x, 12.39, ZH + 1.0), fase=0); b.stab(MS, (x, 12.4, ZH + .5), (x, 12.45, ZH + 1.0), .03, 6)
def tresen(b):
    x, z, w, t = TRESEN; n = 10; f = w / n
    b.kasten(HD, (w - .1, .98, t - .16), (x, .5, z), fase=.02); b.kasten(HO, (w + .24, .07, t + .2), (x, 1.03, z), fase=.02); b.kasten(MS, (w + .28, .035, .03), (x, 1.03, z + t / 2 + .11), fase=.008); b.kasten(BE, (w, .02, .02), (x, .96, z + t / 2 + .02), fase=0)
    for i in range(n):
        u = -w / 2 + (i + .5) * f; b.kasten([WE, HO][i % 2], (f - .05, .8, .05), (u, .52, z + t / 2 - .06), fase=.015); b.kasten(MS, (f - .28, .56, .012), (u, .53, z + t / 2 - .034), fase=0); b.kasten([WE, HO][i % 2], (f - .32, .52, .02), (u, .53, z + t / 2 - .028), fase=.01)
        b.kasten(MS, (.05, .9, .05), (u - f / 2, .5, z + t / 2 - .03), fase=.01)
        if i % 2: L = Matrix.Translation(V3((u, .54, z + t / 2 - .012))); waage(b, L, .16)
    b.stab(MS, (-w / 2, .17, z + t / 2 + .13), (w / 2, .17, z + t / 2 + .13), .03, 10); [b.stab(MS, (-w / 2 + k * w / 5, .17, z + t / 2), (-w / 2 + k * w / 5, .17, z + t / 2 + .13), .018, 6) for k in range(6)]
    for s in (-1, 1): b.kasten(HD, (t - .1, .98, 4.0), (s * (w / 2 - t / 2), .5, z - 2.4), fase=.02); b.kasten(HO, (t + .12, .07, 4.1), (s * (w / 2 - t / 2), 1.031, z - 2.4), fase=.02)
    y = 1.065
    # große Waage links, Barrenwaage und Kasse rechts, Rechenbrett, Kontobuch, Münzen, Glocke
    p = V3((-3.6, y, z)); b.kasten(HO, (.9, .1, .4), p + V3((0, .05, 0)), fase=.02); waage(b, Matrix.Translation(p + V3((0, .84, 0))), .78); barren(b, 'metall_platin', p + V3((.72, .37, 0)), .1, .8); [b.zylinder(MS, .05 - .008 * k, .05 - .008 * k, .08, p + V3((-.86 + k * .12, .32, 0)), LIEGE, 14, fase=.008) for k in range(4)]
    p = V3((-1.55, y, z + .12)); L = Matrix.Translation(p + V3((0, .06, 0))) @ Matrix.Rotation(-1.25, 4, 'X'); I.kasten_an(b, WE, L, (.72, .5, .03), fase=.008); [I.kasten_an(b, 'stoff_papier', L, (.33, .45, .03), (s * .172, 0, .022), (0, s * .05, 0), fase=.006) for s in (-1, 1)]; [I.kasten_an(b, D, L, (.26, .008, .002), (s * .172, .17 - k * .045, .041), fase=0) for s in (-1, 1) for k in range(7)]; b.stab(MS, p + V3((.42, .02, .05)), p + V3((.5, .02, -.2)), .008, 6)
    p = V3((1.55, y, z + .05)); b.kasten(HO, (.62, .05, .34), p + V3((0, .025, 0)), fase=.01); [b.kasten(HO, (.04, .3, .04), p + V3((s * .3, .17, 0)), fase=.006) for s in (-1, 1)]
    for k in range(4): h = .1 + k * .065; b.stab(MS, p + V3((-.3, h, 0)), p + V3((.3, h, 0)), .006, 6); [b.kugel([WE, CS, CP, HO][k], .026, p + V3((-.25 + q * .055 + (.12 if q > 4 + k % 3 else 0), h, 0)), seg=10, scale=(.8, 1, 1)) for q in range(8)]
    for k, h in enumerate((9, 6, 11, 4)): [b.zylinder(MS if k % 2 else 'metall_platin', .045, .045, .012, V3((.55 + k * .13, y + .007 + q * .0135, z + .28 + (k % 2) * .06)), LIEGE, 16) for q in range(h)]
    p = V3((3.7, y, z)); b.kasten(MS, (.66, .42, .5), p + V3((0, .21, 0)), fase=.05); b.kasten(HO, (.7, .06, .54), p + V3((0, .03, 0)), fase=.015); b.kasten(MS, (.6, .26, .12), p + V3((0, .55, -.14)), fase=.04); b.kasten(LA, (.48, .14, .01), p + V3((0, .55, -.075)), fase=0); [b.zylinder(CR, .03, .03, .03, p + V3((-.2 + (q % 5) * .1, .36 - (q // 5) * .09, .26 + .0 * q)), (0, 0, 0), 12) for q in range(15)]; b.stab(MS, p + V3((.34, .3, 0)), p + V3((.48, .3, 0)), .018, 8); b.stab(MS, p + V3((.48, .3, 0)), p + V3((.48, .52, .1)), .018, 8); b.kugel(WE, .035, p + V3((.48, .54, .11)), seg=12)
    p = V3((5.1, y, z + .2)); b.zylinder(HO, .1, .1, .03, p + V3((0, .015, 0)), LIEGE, 20, fase=.006); b.kugel(MS, .075, p + V3((0, .03, 0)), True, 20); b.zylinder(MS, .012, .012, .03, p + V3((0, .115, 0)), LIEGE, 10)
    for s in (-1, 1): q = V3((s * 5.6, y, z)); b.zylinder(MS, .1, .07, .08, q + V3((0, .04, 0)), LIEGE, 16, fase=.01); b.stab(MS, q, q + V3((0, .5, 0)), .018, 8); laterne(b, q + V3((0, .72, 0)), .2)
    b.kasten(TE, (13.5, .02, 1.7), (0, .012, z + 1.75), fase=0)
    # Baldachin über dem Tresen: vier Pfosten, gestreiftes Dach, Schild
    for s in (-1, 1): [b.zylinder(HD, .09, .075, 4.4, (s * 6.4, 2.2, zz), LIEGE, 14) for zz in (z + .75, z - 4.6)]; [b.zylinder(MS, .12, .12, .14, (s * 6.4, yy, z + .75), LIEGE, 14, fase=.02) for yy in (.1, 1.2, 4.3)]
    [b.stab(MS, (-6.4, 4.4, zz), (6.4, 4.4, zz), .05, 10) for zz in (z + .75, z - 4.6)]
    n = 20
    for i in range(n):
        xa, xc = -6.6 + i * .66, -6.6 + (i + 1) * .66; g = lambda x_, v: V3((x_, 4.42 + 1.25 * math.sin(PI * v) ** .8, z + .95 - 5.7 * v)); netz(b, [SE, SH][i % 2], [[g(x_, v / 10) for x_ in (xa, xc)] for v in range(11)]); netz(b, [SE, SH][i % 2], [[V3((xa + .66 * u / 6, 4.42, z + .95)) for u in range(7)], [V3((xa + .66 * u / 6, 4.1 - .16 * math.sin(PI * u / 6), z + .97)) for u in range(7)]])
    b.kasten(WE, (6.6, .85, .12), (0, 4.9, z + 1.2), fase=.03); [b.kasten(MS, (6.8, .07, .16), (0, 4.9 + q * .45, z + 1.2), fase=.015) for q in (-1, 1)]; b.schrift(LA, 'AN- UND VERKAUF', .46, (0, 4.95, z + 1.27), (0, 0, 1), (1, 0, 0), fett=True)
def tafelstaender(b):
    for name, (x, y, z, d, w, h) in TAFELN.items():
        L = an_wand(x, y, z, d); I.kasten_an(b, HD, L, (w + .1, h + .1, .12), (0, 0, -.08), fase=.02); [I.kasten_an(b, [HO, WE][q % 2], L, (w / 6 - .05, h - .1, .03), (-w / 2 + (q + .5) * w / 6, 0, -.155), fase=.01) for q in range(6)]
        for s in (-1, 1): I.kasten_an(b, HO, L, (w + .5, .16, .2), (0, s * (h / 2 + .1), -.04), fase=.03); I.kasten_an(b, HO, L, (.16, h + .3, .2), (s * (w / 2 + .1), 0, -.04), fase=.03); I.kasten_an(b, HD, L, (.12, y + h / 2 + .1, .12), (s * (w / 2 - .3), -y + (y + h / 2 + .1) / 2, -.2), fase=.02); I.kasten_an(b, HD, L, (.16, .1, 1.1), (s * (w / 2 - .3), -y + .05, -.2), fase=.02); [I.kasten_an(b, MS, L, (.22, .22, .24), (s * (w / 2 + .1), q * (h / 2 + .1), -.04), fase=.03) for q in (-1, 1)]
        I.kasten_an(b, WE, L, (w * .62, .42, .14), (0, h / 2 + .42, -.04), fase=.03); I.kasten_an(b, MS, L, (w * .66, .05, .18), (0, h / 2 + .65, -.04), fase=.012); I.text_an(b, LA, L, {'auftraege': 'AUFTRÄGE', 'ankauf': 'ANKAUF'}[name], .25, (0, h / 2 + .42, .032))
        p = L @ V3((0, h / 2 + .9, .75)); I.kasten_an(b, LI, L, (w * .7, .025, .06), (0, h / 2 + .13, .14), fase=0); b.lampe(tuple(L @ V3((0, .6, 1.4))), WARM, 1.1, 4)
def stand(b, x, z, dreh, art, nr):
    bude(b, x, z, dreh, WAREN[art], nr); L = an_wand(x, 0, z, dreh); I.kasten_an(b, HD, L, (1.9, .34, .05), (0, 2.72, 1.52), fase=.012); I.text_an(b, LA, L, SCHILDER[art], .2, (0, 2.72, 1.547)); [b.stab(MS, L @ V3((s * .8, 2.88, 1.5)), L @ V3((s * .8, 2.5, 1.44)), .008, 5) for s in (-1, 1)]
    b.lampe(tuple(L @ V3((0, 2.1, .5))), WARM, 1.5, 4); r = random.Random(nr * 7 + int(z))
    for k in range(2): kiste(b, FARBEN[r.randint(0, 9)], (.8, .62, .8), tuple(L @ V3((-1.4 + k * .95, 0, -1.55))), dreh + r.uniform(-.2, .2))
def teeecke(b):                                                          # Teppich, niedriger Tisch, Sitzkissen, Samowar
    c = V3((-15.6, 0, -13.4)); b.drehkoerper(TE, [(.05, .03), (2.7, .03), (2.72, 0), (.05, 0)], c, LIEGE, 48); [b.drehkoerper(m, [(r0, .034), (r0 + d, .034), (r0 + d, .03), (r0, .03)], c, LIEGE, 48) for r0, d, m in ((2.35, .1, MS), (1.9, .06, SH), (1.2, .06, SH))]
    b.zylinder(HO, .78, .78, .06, c + V3((0, .44, 0)), LIEGE, 36, fase=.02); b.ring(MS, .78, .018, c + V3((0, .44, 0)), LIEGE, 40, 6); b.zylinder(HD, .3, .12, .42, c + V3((0, .22, 0)), LIEGE, 20)
    for k in range(5): a = k * 1.2566 + .3; p = c + V3((math.sin(a) * 1.62, .17, math.cos(a) * 1.62)); I.kissen(b, [SE, 'stoff_petrol', 'stoff_senf', SH, SE][k], (.82, .3, .82), tuple(p), (0, a, 0), rund=.6, seg=16); b.kugel(MS, .035, p + V3((0, .15, 0)), seg=10)
    p = c + V3((0, .47, 0)); b.drehkoerper('metall_kupfer', [(.02, 0), (.16, 0), (.16, .04), (.08, .1), (.19, .22), (.2, .38), (.12, .5), (.05, .54), (.02, .54)], p, LIEGE, 28); b.ring(MS, .2, .012, p + V3((0, .3, 0)), LIEGE, 26, 6); b.stab(MS, p + V3((0, .2, .17)), p + V3((0, .2, .3)), .018, 8); b.kugel(MS, .035, p + V3((0, .58, 0)), seg=10)
    for k in range(4): a = k * 1.57 + .7; q = p + V3((math.sin(a) * .52, 0, math.cos(a) * .52)); b.zylinder(CR, .04, .055, .09, q + V3((0, .045, 0)), LIEGE, 14, fase=.006); b.zylinder(MS, .08, .08, .01, q + V3((0, .005, 0)), LIEGE, 16)
    b.lampe(tuple(c + V3((0, 2.4, 0))), WARM, 1.6, 5); laterne(b, c + V3((0, 3.1, 0)), .42, 5.5)
    beet(b, V3((-17.0, 0, -18.2)), random.Random(4))
def lager(b):                                                            # Gegenseite: Fässer, Kisten, Helium-Flaschen im Gestell
    c = V3((15.6, 0, -13.6))
    for k, (x, z, y) in enumerate(((0, 0, 0), (1.25, .1, 0), (2.5, -.1, 0), (.62, .05, 1.15), (1.87, .05, 1.15))):
        p = c + V3((x - 1.0, .6 + y, z)); b.zylinder([CW, CP, CS][k % 3], .52, .52, 1.5, p, (0, 0, 0), 26, fase=.05); [b.ring(MS, .53, .03, p + V3((0, 0, q)), (0, 0, 0), 28, 6) for q in (-.55, 0, .55)]; b.zylinder(D, .4, .4, .02, p + V3((0, 0, .75)), (0, 0, 0), 22); b.zylinder(MS, .07, .07, .06, p + V3((0, .2, .77)), (0, 0, 0), 12)
    b.kasten(HD, (4.2, .1, 1.7), c + V3((.2, .05, 0)), fase=.02); r = random.Random(2)
    for k, (x, z, y, s) in enumerate(((-1.2, -3.6, 0, 1.3), (.4, -3.9, 0, 1.2), (1.9, -3.5, 0, 1.35), (-.4, -3.8, 1.02, 1.0), (1.2, -3.7, .95, 1.0))): kiste(b, FARBEN[(k * 3 + 1) % 10], (s, s * .76, s), tuple(c + V3((x, y, z))), r.uniform(-.15, .15))
    b.lampe(tuple(c + V3((0, 3.2, -1))), WARM, 1.6, 6); laterne(b, c + V3((.4, 4.0, -1.2)), .42, 4.4)
def himmel(b):                                                           # Laternen an Ketten, Wimpelketten, Hängepflanzen
    for i, (x, y, z) in enumerate(LAMPEN):
        r = .62 if abs(x) < 9 else .46; o = 6 + 13 * math.sqrt(1 - (x / 20) ** 2) - .3; laterne(b, (x, y, z), r, o - y - r * 1.1); b.lampe((x, y - .3, z), WARM, 6.0 if r > .5 else 4.0, 13)
    rnd = random.Random(6); M_ = [SE, SH, 'stoff_petrol', 'stoff_senf']
    for z in (9.8, 4.7, -1.9):                                             # weiter hinten hingen sie vor der Kurstafel
        n = 44; q = [V3((-17.8 + 35.6 * k / n, 7.6 - 1.5 * math.sin(PI * ((k / n * 2) % 1)), z)) for k in range(n + 1)]; [b.stab(D, u, v, .012, 5) for u, v in zip(q, q[1:])]
        for k in range(n):
            u, v = q[k].lerp(q[k + 1], .12), q[k].lerp(q[k + 1], .88); w = rnd.uniform(-.1, .1); netz(b, M_[k % 4], [[u, v], [u.lerp(v, .3) - V3((0, .34, -w * .6)), u.lerp(v, .7) - V3((0, .34, -w * .6))], [u.lerp(v, .49) - V3((0, .56, -w)), u.lerp(v, .51) - V3((0, .56, -w))]])
    for s in (-1, 1):
        for z in (3.4, -3.0, -9.6): p = V3((s * 17.6, 6.6, z)); b.drehkoerper('metall_kupfer', [(.05, 0), (.3, .08), (.42, .34), (.44, .38), (.38, .38), (.05, .32)], p, LIEGE, 22); [b.stab(MS, p + V3((math.sin(a) * .42, .37, math.cos(a) * .42)), p + V3((0, 1.6, 0)), .01, 5) for a in (0, 2.09, 4.19)]; [blatt(b, 'blatt' if k % 2 else 'blatt_hell', p + V3((math.sin(k * .7) * .2, .34, math.cos(k * .7) * .2)), k * .7, rnd.uniform(.8, 1.3), .15, .9, 2.4) for k in range(12)]
def halle(b):
    boden(b); waende(b); regal(b); tresen(b); tafelstaender(b); [stand(b, *q) for q in STAENDE]; teeecke(b); lager(b); himmel(b)
    for x in (-3.4, 3.4): b.lampe((x, 3.6, -11.2), WARM, 2.4, 6)
    for x in (-8, 0, 8): b.lampe((x, 5.6, -18.2), WARM, 3.2, 8); b.lampe((x, 11.5, -17), WARM, 2.0, 9)
B.MATERIALIEN['stoff_papier'] = ((.72, .66, .52), .9, 0, None, 0)

# ---------- Groschen: runder Messingroboter mit Weste, Schirmmütze und Monokel, im Kopf ein Schlitz wie bei einer Spardose ----------
def groschen():
    teile = []
    def neu(n): b = I.Innen(n); teile.append(b); return b
    b = neu('GROSCHEN_KOERPER')                                          # Ursprung auf dem Boden, Blick +z
    b.drehkoerper(D, [(.04, .02), (.24, .02), (.27, .07), (.25, .15), (.1, .17), (.04, .17)], (0, 0, 0), LIEGE, 28); b.ring('gummi', .25, .05, (0, .07, 0), LIEGE, 30, 10); b.zylinder(MS, .09, .07, .2, (0, .25, 0), LIEGE, 16)
    b.drehkoerper(WE, [(.05, .3), (.2, .32), (.36, .44), (.43, .62), (.42, .8), (.34, .95), (.2, 1.03), (.05, 1.04)], (0, 0, 0), LIEGE, 40)
    b.drehkoerper(CR, [(.445, .64), (.436, .8), (.352, .95), (.21, 1.035)], (0, 0, 0), LIEGE, 40) if 0 else None
    def an(w, y, auf=.0): r = [(.32, .2), (.44, .36), (.62, .43), (.8, .42), (.95, .34), (1.03, .2)]; k = next((i for i in range(5) if y <= r[i + 1][0]), 4); t = (y - r[k][0]) / (r[k + 1][0] - r[k][0]); R = r[k][1] + (r[k + 1][1] - r[k][1]) * t; return V3((math.sin(w) * (R + auf), y, math.cos(w) * (R + auf)))
    for s in (-1, 1): netz(b, CR, [[an(s * (.05 + .30 * u / 3) * (v / 4), .74 + .27 * v / 4, .008) for u in range(4)] for v in range(5)])                                           # Hemd im Ausschnitt
    for s in (-1, 1): [b.stab(MS, an(s * .36 * v / 6, .72 + .29 * v / 6, .012), an(s * .36 * (v + 1) / 6, .72 + .29 * (v + 1) / 6, .012), .009, 6) for v in range(6)]
    for y in (.46, .54, .62, .7): b.kugel(MS, .02, an(0, y, .008), seg=12, scale=(1, 1, .6))
    b.kasten(SE, (.1, .07, .04), an(.13, .98, .03), (-.5, 0, .25), fase=.02); b.kasten(SE, (.1, .07, .04), an(-.13, .98, .03), (-.5, 0, -.25), fase=.02); b.kugel(TE, .026, an(0, .98, .04), seg=12)                      # Fliege
    q = [an(.12 + k * .09, .6 - .055 * math.sin(PI * k / 6), .02) for k in range(7)]; [b.stab(MS, u, v, .006, 6) for u, v in zip(q, q[1:])]; b.kasten(HD, (.12, .015, .02), an(.68, .605, .01), (0, .68, 0), fase=.004)     # Uhrkette
    for w in (.62, -.62): b.kasten(MS, (.13, .012, .015), an(w, .56, .006), (0, w, 0), fase=.003)
    b.ring(MS, .432, .012, (0, .625, 0), LIEGE, 44, 8) if 0 else None; b.kasten(WE, (.2, .035, .03), an(PI, .66, .01), fase=.008); b.kasten(MS, (.05, .05, .02), an(PI, .66, .028), fase=.008)
    for s in (-1, 1): b.zylinder(MS, .085, .085, .06, (s * .36, .9, 0), QUER, 22, fase=.015)
    b = neu('GROSCHEN_KOPF')                                             # Ursprung im Hals
    b.zylinder(D, .1, .1, .08, (0, .02, 0), LIEGE, 18); b.ring(MS, .11, .018, (0, .06, 0), LIEGE, 24, 8); b.kugel(MS, .255, (0, .27, 0), seg=36, scale=(1.08, .94, 1.0)); b.kasten(D, (.2, .02, .035), (0, .508, -.02), fase=.006); b.ring('metall_kupfer', .254, .011, (0, .27, 0), (0, PI / 2, 0), 44, 6)
    for s in (-1, 1): b.kugel(D, .07, (s * .1, .29, .215), seg=20, scale=(1, 1, .5)); b.kugel(LA, .04, (s * .1, .29, .243), seg=16, scale=(1, 1, .45)); b.zylinder('metall_kupfer', .055, .045, .05, (s * .275, .26, 0), (0, s * PI / 2, 0), 20, fase=.01); b.kasten(HD, (.1, .02, .03), (s * .1, .39, .232), (-.2, 0, s * -.16), fase=.006)
    b.ring(MS, .078, .012, (.1, .29, .256), (0, 0, 0), 28, 8); b.stab(MS, (.175, .27, .25), (.21, .05, .14), .004, 5)                                                                                       # Monokel
    for s in (-1, 1):                                                    # Schnurrbart aus Bürstenhaar
        for k in range(9): u = k / 8; b.stab(HD, (s * (.012 + u * .02), .19, .262 - u * .01), (s * (.03 + u * .14), .15 + .05 * u ** 2, .262 - u * .07), .012 * (1 - u * .4), 6)
    b.drehkoerper('leucht_schirm', [(.262, .36), (.40, .345)], (0, 0, 0), LIEGE, 40) if 0 else None
    bm_ = [[V3((math.sin(w) * (.268 + u * .15), .385 - u * .035 - .02 * math.cos(w * 1.6), math.cos(w) * (.25 + u * .16))) for w in [-.95 + 1.9 * k / 14 for k in range(15)]] for u in (0, .5, 1)]; netz(b, 'schirm_gruen', bm_); [b.stab(MS, p, q, .007, 6) for p, q in zip(bm_[2], bm_[2][1:])]; b.ring(HD, .262, .02, (0, .39, 0), LIEGE, 40, 8)
    for s, n in ((1, 'L'), (-1, 'R')):                                   # Arme: Ursprung in der Schulter
        b = neu('GROSCHEN_ARM_' + n); b.kugel(MS, .075, (0, 0, 0), seg=18); b.stab(CR, (0, -.02, 0), (s * .07, -.24, .04), .056, 16); b.ring(MS, .06, .012, (s * .035, -.13, .02), (PI / 2 - .15, 0, s * .28), 20, 6); b.kugel('metall_kupfer', .055, (s * .07, -.25, .045), seg=16); b.stab(CR, (s * .07, -.26, .05), (s * .03, -.36, .2), .048, 14); b.zylinder(MS, .054, .054, .03, (s * .03, -.36, .2), (PI / 4, 0, 0), 16, fase=.006); b.kugel(D, .05, (s * .025, -.375, .235), seg=14); [b.stab(MS, (s * .025 + q, -.38, .255), (s * .025 + q * 1.2, -.385, .315), .013, 8) for q in (-.03, 0, .03)]
    b = neu('GROSCHEN_MUENZE'); b.zylinder(MS, .055, .055, .012, (0, 0, 0), (0, 0, 0), 28, fase=.003); [b.ring(MS, .047, .004, (0, 0, s * .006), (0, 0, 0), 28, 6) for s in (-1, 1)]; b.schrift(HD, '★' if 0 else 'G', .05, (0, 0, .007), (0, 0, 1), (1, 0, 0), dicke=.0005, fett=True)
    return teile
B.MATERIALIEN['schirm_gruen'] = ((.02, .16, .06), .25, 0, None, 0)
