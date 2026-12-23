# Astro räumt auf – Räume der Raffineriestation (Teil 13): Halle von Eisenhart Industrie, Schmelzmeisterei und der Händler Amboss
# Aufruf: blender -b -P Astro/werkstatt/raffinerie_innen.py -- Astro/modelle/raffinerie-halle.glb     (lädt im Spiel erst in der Nähe; NUR=H/M/A baut nur einen Teil)
# Achsen und Maße wie raffinerie.py. Objekte: HALLE und MEISTEREI (Licht in den Eckfarben), AMBOSS_KOERPER, _KOPF, _ARM_L, _ARM_R (Ursprung im Gelenk, siehe amboss.py).
# Die Anzeigen (TAFELN) malt später das Spiel, hier stehen nur die Rahmen. Gleiche Zahlen in js/daten/eisenhart.js.
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
from innenausbau import WARM, KALT, BERNSTEIN
import raffinerie as R, amboss
IN = 'eisen_innen'; GLUT = (1.0, .42, .12); X0, X1 = 27, 80; Z0, Z1 = R.HZ
SOCKEL = (53.5, -4, 13.6, 27)                                    # Platz für das Ausstellungsschiff: Mitte x, z, Breite, Länge
TRESEN = (37.2, 4.0)                                             # Mitte des Tresens; Amboss steht dahinter bei x = 35,2 und schaut nach +x
# Tafeln: Mitte, Drehung um y, Breite, Höhe
TAFELN = {'meissel': ((31.1, 4.0, 7.0), PI / 2, 4.2, 2.5), 'rammbock': ((31.1, 4.0, 1.0), PI / 2, 4.2, 2.5), 'sockel': ((46.2, 1.75, 8.4), .35, 1.9, 1.15), 'schmelze': ((23.55, 2.25, -14.72), 0.0, 3.4, 1.95)}

def wand(b, mat, P, nach, raster=1.5, **k):                       # Feld mit genug Ecken für das gebackene Licht, Vorderseite nach „nach“
    P = [Vector(p) for p in P]; n = (P[1] - P[0]).cross(P[3] - P[0]); P = P if n.dot(Vector(nach)) > 0 else [P[1], P[0], P[3], P[2]]; I.feld(b, mat, P, raster=raster, **k)
def tafelrahmen(b, name, text=None):
    (x, y, z), d, w, h = TAFELN[name]; L = Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(d, 4, 'Y'); I.kasten_an(b, DU, L, (w + .34, h + .34, .16), (0, 0, -.12), fase=.03); I.kasten_an(b, MD, L, (w, h, .02), (0, 0, -.03), fase=0)
    for s in (-1, 1): I.kasten_an(b, ST, L, (.14, h + .5, .24), (s * (w / 2 + .16), 0, -.1), fase=.03); I.kasten_an(b, OK, L, (w + .2, .1, .2), (0, s * (h / 2 + .12), -.08), fase=.02); [I.rund_an(b, MB, L, .03, .04, (s * (w / 2 + .16), v * h * .42, .03), seg=6) for v in (-1, 1)]
    if text: I.kasten_an(b, DU, L, (w * .8, .42, .12), (0, h / 2 + .46, -.06), fase=.02); I.text_an(b, BE, L, text, .26, (0, h / 2 + .46, .006))
def haengelampe(b, x, y, z, st, decke=18.5, weit=17, farbe=WARM):
    b.stab(DU, (x, y, z), (x, decke, z), .05, 6); b.drehkoerper(DU, [(.25, .55), (.45, .5), (1.05, 0), (1.12, 0), (.5, .62), (.2, .68)], (x, y, z), LIEGE, 24); b.zylinder('leucht_licht', .92, .92, .05, (x, y + .08, z), LIEGE, 24)
    for i in range(3): b.kasten(OK, (2.1, .05, .05), (x, y - .02, z), (0, i * PI / 3, 0), fase=.01)
    b.lampe((x, y - .35, z), farbe, st, weit)

# ---------- Halle ----------
def huelle(b):
    rnd = random.Random(8); r = [(x + (.35 if x < 53 else -.35) * (y < 20), y - (.4 if y > 13 else 0)) for x, y in R.HALLE]; m = Vector((53.5, 8, 0))
    for k, ((xa, ya), (xc, yc)) in enumerate(zip(r, r[1:])):        # Wände und Dach: Felder zwischen den Trägern
        n = m - Vector(((xa + xc) / 2, (ya + yc) / 2, 0)); teile = max(1, round(math.hypot(xc - xa, yc - ya) / 3.4))
        for i in range(12):
            za, zb = Z0 + 1 + (Z1 - Z0 - 1.2) * i / 12, Z0 + 1 + (Z1 - Z0 - 1.2) * (i + 1) / 12
            for j in range(teile):
                p = lambda u: (xa + (xc - xa) * u, ya + (yc - ya) * u); (px, py), (qx, qy) = p(j / teile), p((j + 1) / teile); art = (i * 5 + j * 3 + k) % 9
                mat = ST if k in (1, 2, 3) else OK if j == 0 else IN; wand(b, mat, [(px, py, za), (px, py, zb), (qx, qy, zb), (qx, qy, za)], n, dick=.08, luft=.03, fase=.02)
    for i in range(7):                                           # Träger mit Fußplatten
        z = Z0 + 1 + i * (Z1 - Z0 - 1.2) / 6; k = lambda p: Vector((53.5 + (p[0] - 53.5) * .975, p[1] - (.3 if p[1] > 13 else 0), z))
        for p, q in zip(r, r[1:]): S.traeger(b, OK if i % 2 else ST, k(p), k(q), (.7, .9), quer=(0, 0, 1), fase=.06)
        for x in (28.0, 79.0): b.kasten(DU, (1.1, .5, 1.2), (x, .25, z), fase=.06); [b.zylinder(MB, .07, .07, .1, (x + a * .4, .52, z + c * .42), LIEGE, 6) for a in (-1, 1) for c in (-1, 1)]
        if 0 < i < 6: fachwerk(b, [(35, 16.4, z - .35), (35, 16.4, z + .35), (35, 18, z + .35), (35, 18, z - .35)], [(72, 16.4, z - .35), (72, 16.4, z + .35), (72, 18, z + .35), (72, 18, z - .35)], 14, .09, DU, .055)
    b.kasten(DU, (52, .1, Z1 - Z0), (53.5, -.06, (Z0 + Z1) / 2), fase=0)
    for i in range(16):                                          # Boden: Stahlplatten, auf den Laufwegen Tränenblech
        for j in range(14):
            xa, za = 27.6 + i * 3.24, Z0 + .8 + j * 3.29; mitte = 46 < xa + 1.6 < 61; I.feld(b, 'eisen_boden' if i in (3, 11) or j == 13 else 'eisen_boden2', [(xa, 0, za + 3.29), (xa + 3.24, 0, za + 3.29), (xa + 3.24, 0, za), (xa, 0, za)], dick=.05, luft=.025, fase=.012, raster=1.1, hoch=-.03)
    for s in (-1, 1): warnleiste(b, (53.5 + s * 8.2, .02, -18), (53.5 + s * 8.2, .02, 15.4), .5, (0, 1, 0), .012, .8)
    # Rückwand
    for i in range(12):
        for j in range(5):
            xa, ya = 28.4 + i * 4.2, .2 + j * 3.4
            if ya + 3.4 > 13.8 and i in (0, 11): continue
            wand(b, OK if j == 0 else DU if j == 3 else ST if i % 4 == 1 else IN, [(xa, ya, Z0 + .8), (xa + 4.2, ya, Z0 + .8), (xa + 4.2, ya + 3.4, Z0 + .8), (xa, ya + 3.4, Z0 + .8)], (0, 0, 1), dick=.08, luft=.04, fase=.02)
    for x in (42.5, 53.5, 64.5):
        for z in (-25, -15.5, -6, 3.5, 12): haengelampe(b, x, 14.6 if x != 53.5 else 15.6, z, 46 if x != 53.5 else 40)
    for z in (-26, -12, 2, 12): [b.lampe((x, 5.5, z), WARM, 6, 9) for x in (31, 76)]
    for x, s in ((27.9, 1), (79.1, -1)):                          # Rohre und Lichtleisten an den Längswänden
        for y, rr, m_ in ((8.2, .22, RO), (8.8, .14, MB), (9.25, .1, OK)): rohr(b, [(x, y, Z0 + 1.5), (x, y, Z1 - 1)], rr, m_, 3.2)
        for i in range(6): z = Z0 + 5 + i * 7.3; b.kasten(DU, (.3, .3, 3.4), (x + s * .1, 6.9, z), fase=.04); b.kasten(BE, (.08, .14, 3.1), (x + s * .27, 6.9, z), fase=0)
# Mitte: flacher Sockel mit dem Ausstellungsschiff, Kran darüber
def sockel(b):
    x, z, w, l = SOCKEL
    for s in (-1, 1): b.kasten(DU, (.5, .1, l), (x + s * w / 2, .05, z), fase=.03); b.kasten(BE, (.05, .03, l - 1), (x + s * w / 2, .11, z), fase=0); b.kasten(DU, (w, .1, .5), (x, .05, z + s * l / 2), fase=.03); b.kasten(BE, (w - 1, .03, .05), (x, .11, z + s * l / 2), fase=0)
    for sx in (-1, 1):
        for sz in (-1, 1): b.kasten(OK, (1.2, .24, 1.2), (x + sx * w / 2, .12, z + sz * l / 2), fase=.05); strahler(b, (x + sx * w / 2, .5, z + sz * l / 2), (-sx, .7, -sz * .6), .8, .42); b.lampe((x + sx * (w / 2 - 1), 1.0, z + sz * (l / 2 - 1)), WARM, 1.6, 6)
    tafelrahmen(b, 'sockel'); (tx, ty, tz), d, _, _ = TAFELN['sockel']; b.kasten(DU, (.3, 1.2, .3), (tx - .1, .6, tz - .2), (0, d, 0), fase=.03); b.kasten(ST, (1.3, .1, .8), (tx - .1, .05, tz - .2), (0, d, 0), fase=.02)
    for x_ in (36.2, 70.8): b.kasten(OK, (.6, .8, 44), (x_, 13.4, -8), fase=.08); [b.kasten(DU, (.5, 1.6, .6), (x_ + (-.6 if x_ < 50 else .6), 13.8, zz), fase=.05) for zz in (-28, -18, -8, 2, 12)]
    b.kasten(OK, (35.4, 1.1, 1.2), (53.5, 14.3, -21), fase=.1); b.schrift(DU, 'TRAGKRAFT 60 t', .62, (53.5, 14.3, -20.37), (0, 0, 1), (1, 0, 0), fett=True); b.kasten(DU, (2.6, 1.6, 2.0), (66, 13.6, -21), fase=.12); [b.stab(MB, (66 + s * .4, 13, -21), (66 + s * .1, 6.2, -21), .045, 6) for s in (-1, 1)]; b.kasten(OK, (.8, .8, .5), (66, 6.0, -21), fase=.08); b.ring(MB, .3, .08, (66, 5.4, -21), (0, 0, 0), 18, 8)
# Links vorn: Tresen, dahinter Esse und Werkzeugwand, zwei große Tafeln
def tresen(b):
    x, z = TRESEN; L = 7.2
    for j in range(3):                                           # aus Barren gestapelt, darauf eine dicke Stahlplatte
        for i in range(6): b.kasten((KA, 'eisen_kupfer', 'eisen_silber', KA, 'eisen_gold', 'eisen_kupfer', KA)[(i * 2 + j * 3) % 7], (1.1, .27, 1.12), (x, .2 + j * .29, z - L / 2 + .6 + i * 1.2 + (j % 2) * .06), fase=.05)
    b.kasten(DU, (1.3, .08, L + .1), (x, .04, z), fase=.02); b.kasten(ST, (1.6, .14, L + .4), (x, 1.03, z), fase=.03); b.kasten(BE, (.03, .03, L - .2), (x + .62, .92, z), fase=0); warnleiste(b, (x + .8, 1.03, z - L / 2 - .1), (x + .8, 1.03, z + L / 2 + .1), .1, (1, 0, 0), .008, .16)
    b.kasten(DU, (.05, .5, 2.6), (x + .6, .56, z), fase=.01); b.schrift(BE, 'EISENHART', .34, (x + .64, .56, z), (1, 0, 0), (0, 0, -1), fett=True)
    # auf dem Tresen: Amboss, Barrenproben, Modell eines Bohrkopfs, Kasse
    a = Vector((x + .1, 1.1, z - 2.5)); b.kasten(DU, (.5, .1, .4), a + Vector((0, .05, 0)), fase=.02); b.kasten(DU, (.26, .2, .24), a + Vector((0, .2, 0)), fase=.03); b.kasten(KA, (.72, .15, .3), a + Vector((0, .37, 0)), fase=.03); b.zylinder(KA, .1, .02, .34, a + Vector((.52, .38, 0)), QUER, 14); b.stab('stoff_leder', a + Vector((-.3, .47, .05)), a + Vector((.2, .5, -.1)), .022, 8); b.kasten(MD, (.12, .12, .22), a + Vector((.22, .51, -.1)), fase=.02)
    for i, m in enumerate(('eisen_silber', 'eisen_kupfer', KA, 'eisen_gold', KA)): b.kasten(m, (.16, .1, .34), (x + .35, 1.16, z + .9 + i * .24), fase=.02)
    b.kasten(DU, (.4, .34, .5), (x - .2, 1.27, z + 2.6), (0, 0, 0), fase=.03); I.kasten_an(b, 'leucht_anzeige', Matrix.Translation(Vector((x - .41, 1.3, z + 2.6))) @ Matrix.Rotation(-PI / 2, 4, 'Y'), (.38, .22, .01), fase=0); b.lampe((x + 1.8, 3.6, z), WARM, 4.5, 6); b.lampe((x - 1.6, 3.6, z), WARM, 3.5, 6)
    for s in (-1, 1): b.stab(DU, (x - .3, 1.1, z + s * 3.3), (x - .3, 3.4, z + s * 3.3), .05, 8); b.stab(DU, (x - .3, 3.4, z + s * 3.3), (x + .2, 3.7, z + s * 3.3), .04, 8); b.drehkoerper(OK, [(.06, .3), (.3, 0), (.33, 0), (.1, .34)], (x + .25, 3.4, z + s * 3.3), LIEGE, 18); b.kugel('leucht_licht', .1, (x + .25, 3.5, z + s * 3.3), seg=12)
    # Trennwand hinter Amboss mit den Tafeln
    b.kasten(DU, (.6, 6.6, 12.6), (30.6, 3.3, 4), fase=.08); [wand(b, IN if j else OK, [(30.92, .1 + j * 1.7, 10 - i * 2.0), (30.92, .1 + j * 1.7, 8 - i * 2.0), (30.92, 1.75 + j * 1.7, 8 - i * 2.0), (30.92, 1.75 + j * 1.7, 10 - i * 2.0)], (1, 0, 0), raster=.8, dick=.04) for i in range(6) for j in range(4)]
    tafelrahmen(b, 'meissel', 'MEISSEL M5'); tafelrahmen(b, 'rammbock', 'RAMMBOCK R40')
    for zz in (7, 1): strahler(b, (32.4, 6.9, zz), (-.7, -.8, 0), 1.0, .3); b.stab(DU, (30.9, 7.0, zz), (32.3, 7.0, zz), .05, 8); b.lampe((32.6, 6.4, zz), WARM, 3.4, 6)
    # Esse links neben dem Tresen: gemauerter Ofen mit Haube
    f = Vector((31.4, 0, -5.6)); b.kasten(DU, (3.2, 1.1, 3.6), f + Vector((0, .55, 0)), fase=.08); b.kasten(ST, (3.4, .16, 3.8), f + Vector((0, 1.16, 0)), fase=.04); b.kasten(GL, (1.7, .08, 2.0), f + Vector((.3, 1.24, 0)), fase=0)
    for i in range(26): r = random.Random(i); brocken(b, f + Vector((.3 + r.uniform(-.8, .8), 1.28, r.uniform(-.95, .95))), r.uniform(.09, .17), 600 + i, DU, GL, 1)
    for s in (-1, 1): b.kasten(ST, (.3, 1.9, .3), f + Vector((1.4, 2.1, s * 1.6)), fase=.03); b.kasten(ST, (.3, 1.9, .3), f + Vector((-1.4, 2.1, s * 1.6)), fase=.03)
    H = lambda k, y: [f + Vector((sx * 1.8 * k - .6 * (1 - k), y, sz * 2.0 * k)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; block(b, OK, H(1, 3.0), H(1, 3.3), .04); block(b, DU, H(1, 3.3), H(.35, 5.2), .05); b.zylinder(DU, .6, .6, 9.6, f + Vector((-.4, 10, 0)), LIEGE, 20); [b.zylinder(OK, .66, .66, .2, f + Vector((-.4, y, 0)), LIEGE, 20) for y in (6, 9, 12)]
    b.lampe(f + Vector((.4, 2.1, 0)), GLUT, 5, 6); b.kasten('stoff_leder', (.9, .5, .7), f + Vector((.2, .6, 2.3)), fase=.1)
    for i in range(7): z_ = f.z - 1.5 + i * .5; b.stab(MB, f + Vector((1.78, .35, z_ - f.z)), f + Vector((1.9, 1.5, z_ - f.z)), .025, 6); b.kasten((KA, DU, KA)[i % 3], (.08, .16 + (i % 3) * .07, .18), f + Vector((1.9, 1.5, z_ - f.z)), fase=.015)
    # Sitzecke für Kunden: Bank aus einem Stahlträger, Tisch aus einer Kabelrolle
    b.rahmen((31.0, 0, 12.9), PI / 2); I.kueche(b, 2.6, .7, 1.5); b.rahmen()
    for zz in (11.9, 14.3): S.traeger(b, OK, (33.4, .28, zz), (36.6, .28, zz), (.1, .5), fase=.02); [b.kasten(OK, (3.2, .06, .4), (35, y, zz), fase=.015) for y in (.05, .5)]; b.kasten('stoff_leder', (3.0, .1, .42), (35, .57, zz), fase=.03)
    b.zylinder(DU, .75, .75, .08, (35, .74, 13.1), LIEGE, 26, fase=.02); b.zylinder(ST, .28, .28, .66, (35, .37, 13.1), LIEGE, 18); b.zylinder(DU, .6, .6, .06, (35, .05, 13.1), LIEGE, 24, fase=.02); [b.zylinder(RO, .05, .045, .12, (35 + s * .3, .84, 13 + s * .2), LIEGE, 14, fase=.006) for s in (-1, 1)]; b.lampe((34.6, 3.2, 13.1), WARM, 2.6, 5)
# Rechts: Werkstatt mit Werkbänken, Ersatztriebwerk, Bohrköpfen, Kisten
def werkstatt(b):
    for i in range(4):
        z = -26 + i * 8; b.kasten(DU, (1.5, .12, 5.6), (77.9, .08, z), fase=.02); [b.kasten(OK if (i + j) % 3 == 0 else ST, (1.3, .84, 1.32), (77.9, .56, z - 2.05 + j * 1.37), fase=.03) or b.kasten(MB, (.05, .04, .5), (77.22, .82, z - 2.05 + j * 1.37), fase=.01) for j in range(4)]; b.kasten(KA, (1.7, .12, 5.8), (77.8, 1.04, z), fase=.03)
        b.kasten(DU, (.14, 1.9, 5.4), (78.6, 2.5, z), fase=.03); b.kasten(DU, (.5, .1, 5.2), (78.4, 3.55, z), fase=.02); b.kasten('leucht_raum', (.2, .04, 4.8), (78.35, 3.48, z), fase=0); b.lampe((77.4, 3.2, z), WARM, 3.2, 5); r = random.Random(i)
        for j in range(13): h = r.uniform(.4, 1.0); b.kasten((MB, OK, KA, RO)[j % 4], (.05, h, .07), (78.5, 2.9 - h / 2 + .2, z - 2.4 + j * .4), fase=.01); b.kasten((KA, MD)[j % 2], (.08, .14, .2), (78.48, 2.2 if j % 2 else 3.0, z - 2.4 + j * .4), fase=.02)
        for j in range(4): zz = z - 2.1 + j * 1.4; k = (i + j) % 4; (b.zylinder(MD, .3, .3, .3, (77.7, 1.26, zz), LIEGE, 18, fase=.04), b.zylinder(MB, .12, .12, .5, (77.7, 1.36, zz), LIEGE, 12)) if k == 0 else (b.kasten(OK, (.6, .4, .7), (77.7, 1.3, zz), fase=.04), b.stab(DU, (77.7, 1.58, zz - .25), (77.7, 1.58, zz + .25), .03, 8)) if k == 1 else (b.kasten(RO, (.4, .3, .6), (77.6, 1.26, zz), (0, .3, 0), fase=.04), b.kasten(MB, (.5, .14, .2), (77.6, 1.48, zz), fase=.02)) if k == 2 else [b.zylinder(KA, .1, .02, .5, (77.6 + (q % 2) * .26, 1.36, zz - .2 + q * .16), LIEGE, 8) for q in range(4)]
    # Triebwerk des Meißels auf einem Montagebock, Verkleidung ab
    c = Vector((70.2, 2.4, -9)); q = achteck(c.x, c.y, 1.05, 1.15, .4); block(b, DU, schnitt(q, c.z - 2.8), schnitt(q, c.z + 2.6), .06); mantel(b, q, [c.z - 2.7, c.z - 1.2, c.z + .6, c.z + 2.4], [(ST,), (ST, None, OK), (None, ST, ST), (OK, ST, None), (ST,), (ST, None, ST), (None, OK, ST), (ST, ST, None)], .1); kastenduese(b, c.x, c.y, c.z - 2.8, 1.8, 2.0, 1.1)
    for i in range(9): b.kasten((RO, MB, OK)[i % 3], (2.0, 2.2, .1), (c.x, c.y, c.z - 1.0 + i * .18), fase=.02)
    for s in (-1, 1): [S.traeger(b, OK, (c.x + s * 1.3, .1, c.z + zz), (c.x + s * .7, 1.5, c.z + zz), (.26, .3), fase=.03) for zz in (-1.9, 1.9)]; b.kasten(DU, (.4, .2, 5.2), (c.x + s * 1.3, .12, c.z), fase=.03)
    b.lampe((c.x - 2.4, 4.2, c.z), KALT, 4.0, 6); strahler(b, (c.x - 3.0, 3.3, c.z + 2.6), (.8, -.3, -.7), .7, .4); [b.stab(DU, (c.x - 3.0, 3.1, c.z + 2.6), (c.x - 3.0 + math.sin(a) * .7, 0, c.z + 2.6 + math.cos(a) * .7), .04, 6) for a in (0, 2.1, 4.2)]
    # Meißelspitzen im Ständer, Erzkisten
    for i in range(3):
        z = 2.6 + i * 1.7; m = (ST, OK, RO)[i]; kn = lambda k, y, d: [(70.4 - .7 * k, y, z - d), (70.4 + .7 * k, y, z - d), (70.4 + .7 * k, y, z + d), (70.4 - .7 * k, y, z + d)]
        b.kasten(DU, (1.9, .16, 1.2), (70.4, .08, z), fase=.03); [b.kasten(OK, (.12, .7, .9), (70.4 + s * .86, .45, z), fase=.02) for s in (-1, 1)]; b.zylinder(MB, .2, .2, .5, (70.4, .4, z), LIEGE, 18, fase=.02); b.zylinder(DU, .34, .34, .16, (70.4, .62, z), LIEGE, 18, fase=.02)
        block(b, m, kn(.72, .68, .3), kn(1.0, 1.25, .34), .035); block(b, DU, kn(.96, 1.25, .27), kn(.96, 1.36, .27), .01); block(b, KA, kn(1.0, 1.36, .3), kn(1.12, 2.15, .03), .015); b.kasten(BE if i == 1 else MD, (.9, .1, .02), (70.4, 1.0, z + .335), (-.07, 0, 0), fase=0)
        for s in (-1, 1): [b.zylinder(MB, .05, .05, .06, (70.4 + s * .5, y, z + .325), (0, 0, 0), 6) for y in (.85, 1.12)]; b.stab(MB, (70.4 + s * .4, 1.36, z + .3), (70.4 + s * .44, 1.95, z + .12), .02, 6)
    b.lampe((68.6, 4.4, 4.5), WARM, 3.4, 6); [kiste(b, (69.4 + (i % 3) * 1.6, .66 + (i // 6) * 1.2, 11.2 + (i // 3 % 2) * 1.7), offen=i > 5 or i in (2,), mat=(OK, ST, RO, IN)[i % 4], seed=i + 5) for i in range(9) if i != 7]
# Hinten: der Rammbock im Bau, nur Bug und Spanten im Gerüst
def rohbau(b):
    y0, z = 1.4, -24.6; P = lambda k, zz, h=1.0: [(53.5 + u * k, y0 + v * h, zz) for u, v in ((-7.2, 1.6), (-5.4, 0), (5.4, 0), (7.2, 1.6), (7.2, 6.4), (5.2, 8.2), (-5.2, 8.2), (-7.2, 6.4))]
    block(b, DU, P(1, z), P(.94, z + 1.6), .12, 'h')
    for i in range(4):                                           # Rammplatte aus schweren Riegeln
        ya = y0 + .7 + i * 1.75; w = (6.0, 7.0, 7.0, 6.0)[i]; block(b, (ST, OK, ST, ST)[i], [(53.5 - w, ya, z + 1.5), (53.5 + w, ya, z + 1.5), (53.5 + w, ya + 1.5, z + 1.5), (53.5 - w, ya + 1.5, z + 1.5)], [(53.5 - w * .96, ya + .2, z + 2.9), (53.5 + w * .96, ya + .2, z + 2.9), (53.5 + w * .96, ya + 1.3, z + 2.9), (53.5 - w * .96, ya + 1.3, z + 2.9)], .1); [b.zylinder(MB, .16, .16, .16, (53.5 - w * .85 + j * w * .34, ya + .75, z + 2.95), seg=8, fase=.03) for j in range(6)]
    b.schrift(DU, 'R40', 1.1, (53.5, y0 + 3.2, z + 2.93), (0, 0, 1), (1, 0, 0), fett=True)
    for i in range(3):                                           # nackte Spanten dahinter
        q = [Vector(p) for p in P(.98 - i * .02, z - .8 - i * 1.7)]; [S.traeger(b, RO if i % 2 else ST, a, c, (.35, .5), quer=(0, 0, 1), fase=.04) for a, c in zip(q, q[1:] + q[:1])]
    for s in (-1, 1):                                            # Gerüst mit Laufbrettern, Schweißlicht
        g = lambda x, zz: [(x - .7, .1, zz - .7), (x + .7, .1, zz - .7), (x + .7, .1, zz + .7), (x - .7, .1, zz + .7)]; x = 53.5 + s * 9.2
        for zz in (z - 2.5, z + 1.2): fachwerk(b, g(x, zz), [(u, 10.6, w) for u, _, w in g(x, zz)], 6, .06, OK, .035)
        for y in (3.4, 7.0, 10.4): b.kasten(DU, (1.7, .1, 5.6), (x, y, z - .6), fase=.02); [b.stab(OK, (x + s * .8, y + h, z - 3.3), (x + s * .8, y + h, z + 2.1), .03, 6) for h in (.5, 1.0)]
        b.kasten(DU, (1.0, .9, .7), (x, .5, z + 2.9), fase=.05); b.kasten(BE, (.5, .1, .02), (x, .7, z + 3.26), fase=0); rohr(b, [(x, .9, z + 2.9), (x - s * 1.0, 1.3, z + 3.0), (x - s * 2.2, 3.0, z + 2.4)], .04, 'gummi', 0, 8); S.traeger(b, DU, (53.5 + s * 4.6, 0, z + .4), (53.5 + s * 4.6, y0 + .1, z + .4), (1.0, 1.4), fase=.06)
    b.lampe((53.5, 9.5, z + 6.5), WARM, 16, 12); b.lampe((46, 3.5, z + 5), KALT, 4, 6); b.lampe((61, 3.5, z + 5), KALT, 4, 6)
    L = Matrix.Translation(Vector((53.5, 11.6, z + 1.8))); I.kasten_an(b, DU, L, (9.6, 1.3, .25), fase=.05); I.text_an(b, BE, L, 'RAMMBOCK  IM BAU', .74, (0, 0, .13)); [b.stab(DU, (53.5 + s * 4, 12.2, z + 1.8), (53.5 + s * 4, 16.4, z + 1.8), .05, 6) for s in (-1, 1)]
def halle(b): huelle(b); sockel(b); tresen(b); werkstatt(b); rohbau(b)

# ---------- Schmelzmeisterei: Raum im Fuß des Leitstands ----------
def meisterei(b):
    M_ = R.MEISTEREI; x0, x1, z0, z1, h = (M_[k] for k in ('x0', 'x1', 'z0', 'z1', 'h')); a, c, u, o = M_['fenster']; ta, tb, th = M_['tuer']; zf = z1 - .13; rnd = random.Random(3)
    def W(art, P, nach): P = [Vector(p) for p in P]; P = P if (P[1] - P[0]).cross(P[3] - P[0]).dot(Vector(nach)) > 0 else [P[1], P[0], P[3], P[2]]; I.flaeche(b, DU, P, hoch=-.03); I.wandfeld(b, art, P, rnd)
    I.boden(b, x0, x1, z0, z1 + .6, .06, 1.8, licht=None, mats=(ST, DU)); [b.kasten(WA, (.1, .01, 8.8), (x, .067, -10.6), fase=0) for x in (22.6, 24.4)]
    n = 5; zs = [z0 + (z1 - z0) * i / n for i in range(n + 1)]
    for i, (za, zb) in enumerate(zip(zs, zs[1:])):
        for ya, yb, art in ((.06, 1.5, 'm'), (1.5, 3.1, 'g'), (3.1, h, 'g')): W(art if i != 2 or art == 'm' else 'l', [(x1, ya, zb), (x1, ya, za), (x1, yb, za), (x1, yb, zb)], (-1, 0, 0))
        W(('g', 'm')[i % 2], [(x0, h, za), (x1, h, za), (x1, h, zb), (x0, h, zb)], (0, -1, 0))
    for za, zb, ya, yb, art in ((z0, a, .06, 1.6, 'm'), (z0, a, 1.6, h, 'g'), (c, z1, .06, 1.6, 'm'), (c, z1, 1.6, h, 'g'), (a, (a + c) / 2, .06, u, 'm'), ((a + c) / 2, c, .06, u, 'm'), (a, (a + c) / 2, o, h, 'g'), ((a + c) / 2, c, o, h, 'g')): W(art, [(x0, ya, za), (x0, ya, zb), (x0, yb, zb), (x0, yb, za)], (1, 0, 0))
    for xa, xb, ya, yb, art in ((x0, 21.7, .06, h, 'm'), (25.4, x1, .06, h, 'm'), (21.7, 25.4, 3.55, h, 'o')): W(art, [(xa, ya, z0), (xb, ya, z0), (xb, yb, z0), (xa, yb, z0)], (0, 0, 1))
    W('d', [(21.7, .06, z0), (25.4, .06, z0), (25.4, 3.55, z0), (21.7, 3.55, z0)], (0, 0, 1))
    for xa, xb, ya, yb in ((x0, ta, .06, h), (tb, x1, .06, h), (ta, tb, th, h)): W('g', [(xa, ya, zf), (xb, ya, zf), (xb, yb, zf), (xa, yb, zf)], (0, 0, -1))
    b.kasten(ST, (.4, .16, c - a + .2), (x0 + .16, u, (a + c) / 2), fase=.03); b.kasten('stoff_leder', (.3, .05, c - a), (x0 + .2, u + .1, (a + c) / 2), fase=.02); [b.kasten(ST, (.2, o - u, .14), (x0 + .06, (u + o) / 2, z), fase=.03) for z in (a, (a + c) / 2, c)]
    # Anzeigetafel für die Schmelzaufträge mit Bedienpult davor
    tafelrahmen(b, 'schmelze'); b.kasten(DU, (3.8, .34, .3), (23.55, 3.62, z0 + .2), fase=.03); K = Matrix.Translation(Vector((23.55, 3.62, z0 + .352))); I.text_an(b, BE, K, 'SCHMELZAUFTRÄGE', .2)
    b.kasten(DU, (3.2, .12, .8), (23.55, .12, z0 + 1.2), fase=.02); b.kasten(ST, (3.0, .8, .6), (23.55, .52, z0 + 1.15), fase=.03); L = Matrix.Translation(Vector((23.55, .98, z0 + 1.2))) @ Matrix.Rotation(-PI / 2 + .3, 4, 'X'); I.kasten_an(b, IN, L, (3.3, .8, .08), fase=.02); I.kasten_an(b, DU, L, (3.0, .6, .02), (0, 0, .045), fase=.005)
    for i in range(18): I.kasten_an(b, (BE, ST, 'leucht_anzeige', OK, ST, 'leucht_gruen', ST)[(i * 3) % 7], L, (.09, .06, .03), (-1.25 + (i % 9) * .16, .15 - (i // 9) * .12, .06), fase=.008)
    for i in range(3): I.rund_an(b, DU, L, .09, .05, (.45 + i * .28, .05, .06), seg=20, fase=.01); I.rund_an(b, OK, L, .06, .1, (.45 + i * .28, .05, .08), seg=16, fase=.01)
    # Rechts: Waage für eine Erzkiste, Regal mit den Metallproben, Tiegel mit Glut
    b.kasten(DU, (2.0, .16, 2.0), (25.1, .12, -9.4), fase=.03); warnleiste(b, (24.12, .205, -10.35), (24.12, .205, -8.45), .14, (0, 1, 0), .006, .22); b.kasten(KA, (1.6, .04, 1.6), (25.15, .22, -9.4), fase=.01); kiste(b, (25.2, .78, -9.4), (1.2, 1.05, 1.2), True, OK, 91); b.kasten(DU, (.2, .42, .6), (26.12, 1.9, -9.4), fase=.03); L = Matrix.Translation(Vector((26.0, 1.9, -9.4))) @ Matrix.Rotation(-PI / 2, 4, 'Y'); I.text_an(b, BE, L, '512 kg', .13, (0, 0, .012))
    for j in range(3):
        b.kasten(ST, (.5, .06, 3.0), (26.02, 1.0 + j * .62, -12.6), fase=.015); b.kasten('leucht_raum', (.03, .02, 2.8), (25.8, .96 + j * .62, -12.6), fase=0) if j else None
        for i in range(6): m = ('eisen_silber', 'eisen_kupfer', KA, 'eisen_gold', KA, 'eisen_erz')[(i + j * 2) % 6]; (b.kasten(m, (.26, .13, .38), (26.02, 1.1 + j * .62, -13.8 + i * .48), fase=.025) if (i + j) % 3 else brocken(b, (26.0, 1.15 + j * .62, -13.8 + i * .48), .14, 40 + i + j * 7, 'eisen_fels', m, 2))
    b.kasten(ST, (.5, .9, 3.0), (26.02, .5, -12.6), fase=.03); b.lampe((25.4, 2.6, -12.6), WARM, 1.2, 3); schild_ = Matrix.Translation(Vector((26.16, 3.05, -12.6))) @ Matrix.Rotation(-PI / 2, 4, 'Y'); I.kasten_an(b, DU, schild_, (1.9, .3, .06), fase=.012); I.text_an(b, BE, schild_, 'METALLPROBEN', .16, (0, 0, .034))
    t = Vector((21.7, 0, -14.1)); b.drehkoerper(DU, [(.1, .1), (.42, .12), (.5, .5), (.5, .95), (.42, .95), (.4, .8), (.1, .8)], t + Vector((0, .1, 0)), LIEGE, 24); b.zylinder(GL, .4, .4, .03, t + Vector((0, .93, 0)), LIEGE, 24); b.ring(OK, .5, .05, t + Vector((0, 1.0, 0)), LIEGE, 28, 8); [b.stab(ST, t + Vector((math.sin(q) * .5, .6, math.cos(q) * .5)), t + Vector((math.sin(q) * .75, .06, math.cos(q) * .75)), .05, 8) for q in (0, 1.57, 3.14, 4.71)]; b.lampe(t + Vector((.1, 1.4, .1)), GLUT, 1.6, 3)
    # Links unter dem Fenster eine Bank, vorn der Hitzeanzug
    b.kasten(ST, (.5, .4, 3.4), (21.15, .26, -10.4), fase=.03); b.kasten('stoff_leder', (.52, .1, 3.3), (21.16, .5, -10.4), fase=.035); b.rahmen((x1 - .04, .06, -7.0), -PI / 2); I.anzugplatz(b, 1.1, 2.4); b.rahmen()
    for z in (-13, -10.2, -7.4): b.kasten(DU, (1.6, .14, .5), (23.5, h - .08, z), fase=.03); b.kasten('leucht_raum', (1.4, .05, .3), (23.5, h - .17, z), fase=0); [b.kasten(OK, (.05, .1, .46), (23.5 + (i - 1.5) * .4, h - .2, z), fase=.01) for i in range(4)]; b.lampe((23.5, h - .5, z), WARM, 3.4, 5)
    b.lampe((21.6, 2.4, -10.4), GLUT, 1.6, 3.4); rohr(b, [(x1 - .25, 4.25, z0 + .2), (x1 - .25, 4.25, z1 - .2)], .09, RO, 1.4); rohr(b, [(x1 - .48, 4.32, z0 + .2), (x1 - .48, 4.32, z1 - .2)], .05, MB, 1.2)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); nur = os.environ.get('NUR', 'HMA'); B.leeren(); obs = []
    for k, name, f in (('H', 'HALLE', halle), ('M', 'MEISTEREI', meisterei)):
        if k in nur: b = I.Innen(name); f(b); o = b.fertig(); B.uv_wie_spiel(o, 1.0); I.licht_backen(o, b.lampen, umgebung=(.16, .15, .14) if k == 'H' else (.3, .285, .27), proben=pr, abstand=1.2 if k == 'H' else .7); obs.append(o)
    if 'A' in nur:
        for b in amboss.teile(): o = b.fertig(); B.uv_wie_spiel(o, 1.0); B.ao_backen(o, proben=pr * 2, abstand=.3); o.location = B.SPIEL_ZU_BLENDER @ Vector(amboss.LAGE[b.name]); obs.append(o)
    for o in obs: print(o.name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); packen(ziel); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
