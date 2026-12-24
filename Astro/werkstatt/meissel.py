# Astro räumt auf – Bergbauschiff Meißel M5 von Eisenhart Industrie (Teil 13)
# Aufruf: blender -b -P Astro/werkstatt/meissel.py -- Astro/modelle/m5.glb
# Aufbau: Kabine links vorn wie bei einer Tunnelmaschine, rechts daneben der Ausleger mit dem Bohrlaser in Form eines Flachmeißels.
# Dahinter der gepanzerte Arbeitsraum, hinten ein offenes Gestell mit 20 Erzkisten zwischen zwei kantigen Triebwerken.
# Achsen wie im Spiel: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Füße. Innen: meissel_innen.py
# MEISSEL ist ein eigenes Objekt (Ursprung im Drehlager, Zahlen: GELENK), damit das Spiel ihn auf den Asteroiden richten kann.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
import einstieg, meissel_innen

RING = [(-2.5, 1.45), (2.5, 1.45), (3.4, 2.15), (3.4, 4.35), (2.5, 5.2), (-2.5, 5.2), (-3.4, 4.35), (-3.4, 2.15)]   # Querschnitt des Arbeitsraums
KAB = dict(x=1.55, b=1.6, z0=3.3, z1=7.3)                        # Kabine: Mitte, halbe Breite, Länge
GELENK = dict(MEISSEL=(-1.95, 3.1, 4.75))
KISTEN = [(sx * .74, y, -4.75 - i * 1.28) for y in (1.72, 2.96) for i in range(5) for sx in (-1, 1)]        # 20 Kisten im Gestell

# ---------- Ausleger mit Bohrlaser (o = Lage des Drehlagers) ----------
def meissel(b, o=(0, 0, 0)):
    X, Y, Z = o; V = lambda x, y, z: (X + x, Y + y, Z + z); kn = lambda pts: [V(*p) for p in pts]
    b.zylinder(ST, .92, .92, 1.5, V(0, 0, 0), LIEGE, 28, fase=.06); b.zylinder(OK, .97, .97, .3, V(0, 0, 0), LIEGE, 28, fase=.04)
    # Gehäuse: dunkler Kern, darauf Platten, oben die Kühlrippen
    k = achteck(X, Y, .82, .78, .26); block(b, DU, schnitt(k, Z + .5), schnitt(k, Z + 4.1), .05)
    mantel(b, k, [Z + .75, Z + 1.7, Z + 2.9, Z + 3.7], [(ST, DU, ST), (DU,), (OK, OK, ST), (ST,), None, (ST,), (OK, OK, ST), (DU,)], .09)
    for i in range(11): b.kasten(MD if i % 2 else DU, (.94, .34, .07), V(0, .93, .95 + i * .2), fase=.015)
    for s in (-1, 1): b.kasten(OK, (.09, .42, 2.3), V(s * .52, .95, 1.95), fase=.025); b.kasten(BE, (.03, .06, 1.5), V(s * .925, .02, 2.1), fase=0)
    # Spulen vor dem Austritt
    for i in range(3): z = 3.86 + i * .3; q = achteck(X, Y, .98 - i * .05, .9 - i * .07, .32); block(b, MD if i % 2 else ST, schnitt(q, Z + z), schnitt(q, Z + z + .17), .035); q = achteck(X, Y, .8, .72, .28); block(b, GL, schnitt(q, Z + z + .17), schnitt(q, Z + z + .3), 0)
    # Meißel: zwei Keile, oben und unten, dazwischen der Austritt
    for s in (-1, 1):
        hinten = [(-.92, s * .13, 4.72), (.92, s * .13, 4.72), (.92, s * .72, 4.72), (-.92, s * .72, 4.72)]; mitte = [(-1.02, s * .13, 6.1), (1.02, s * .13, 6.1), (1.02, s * .56, 6.1), (-1.02, s * .56, 6.1)]; vorn = [(-1.2, s * .1, 7.5), (1.2, s * .1, 7.5), (1.2, s * .15, 7.5), (-1.2, s * .15, 7.5)]
        block(b, ST, kn(hinten), kn(mitte), .05); block(b, KA, kn(mitte), kn(vorn), .025)
        platte(b, OK, kn([(-.8, s * .74, 4.85), (.8, s * .74, 4.85), (.86, s * .63, 5.5), (-.86, s * .63, 5.5)]), (0, s, .1), .07); warnleiste(b, V(-.96, s * .6, 5.82), V(.96, s * .6, 5.82), .42, (0, s, .12), .03, .27)
        for sx in (-1, 1): hydraulik(b, V(sx * 1.0, s * .42, 2.5), V(sx * 1.1, s * .42, 5.3), .1, .62)
    b.kasten(GL, (1.5, .1, 2.2), V(0, 0, 5.75), fase=0); b.zylinder(MD, .11, .09, 2.4, V(0, 0, 5.9), seg=12)
    b.zylinder('leucht_licht', .07, .07, .05, V(0, 0, 7.13), seg=12)
    for s in (-1, 1): strahler(b, V(s * .62, 1.02, 3.55), (0, -.08, 1), .36, .22)

# ---------- Triebwerk (s = Seite) ----------
def triebwerk(b, s):
    x, y = s * 4.35, 3.35; k = achteck(x, y, 1.15, 1.3, .42); z0, z1 = -10.6, -4.9
    block(b, DU, schnitt(k, z0), schnitt(k, z1), .08); block(b, DU, schnitt(k, z1), schnitt(k, z1 + .85, .62), .06)
    aussen = 2 if s > 0 else 6; mats = [(ST,), (ST, DU, ST), (ST, OK, ST), (ST, DU, OK), (ST, ST, DU), (ST, DU, OK), (ST, OK, ST), (ST, DU, ST)]; mats[aussen] = (OK, None, OK)
    mantel(b, k, [z0 + .15, z0 + 1.6, z1 - 1.7, z1 - .15], mats, .11)
    # Kühlgitter außen, Ansaugung vorn, Rohre oben
    xa = x + s * 1.17; b.kasten(MD, (.06, 1.5, 2.2), (xa, y, -8.05 + .15), fase=.01)
    for i in range(9): b.kasten(ST, (.12, .09, 2.2), (xa + s * .05, y - .66 + i * .165, -7.9), (0, 0, s * .5), fase=.012)
    for i in range(4): b.kasten(ST, (1.3, .07, .22), (x, y - .5 + i * .33, z1 + .9), (.5, 0, 0), fase=.015)
    b.kasten(MD, (1.25, 1.35, .06), (x, y, z1 + .82), fase=0)
    kastenduese(b, x, y, z0 - .02, 1.95, 2.2, 1.25)
    rohr(b, [(x - s * .5, y + 1.45, z1 - .3), (x - s * .5, y + 1.55, -8.6), (x - s * .5, y + 1.15, -9.4)], .11, RO); rohr(b, [(x - s * .22, y + 1.42, z1 - .3), (x - s * .22, y + 1.52, -7.4)], .07, MB, 1.1)
    warnleiste(b, (x - .7, y + 1.42, z0 + .35), (x + .7, y + 1.42, z0 + .35), .28, (0, 1, 0))
    b.kasten('leucht_rot' if s > 0 else 'leucht_gruen', (.08, .16, .5), (x + s * 1.3, y + .95, z1 - .5), fase=0); b.kasten(DU, (.16, .26, .62), (x + s * 1.22, y + .95, z1 - .5), fase=.03)
    # Streben zum Gestell
    for z in (-5.6, -9.6):
        for ya, yb in ((2.0, 2.6), (4.9, 4.2)): S.traeger(b, OK if z < -6 else ST, (s * 1.7, ya, z), (s * 3.4, yb, z), (.42, .36), quer=(0, 0, 1)); b.kasten(DU, (.3, .55, .6), (s * 1.78, ya, z), fase=.05)
    hydraulik(b, (s * 1.8, 2.3, -7.6), (s * 3.3, 4.2, -7.6), .11)

def bein(b, s, x, z, an):                                        # Hydraulikbein mit Kastenfuß; an = Aufhängung (x, y)
    k = Vector((s * x, 1.55, z)); S.traeger(b, DU, (s * an[0], an[1], z), k + Vector((0, .25, 0)), (.75, .5), (.6, .42), quer=(0, 0, 1), fase=.06); b.kasten(ST, (.55, 1.0, .62), k + Vector((0, .1, 0)), fase=.07); b.stab(MB, k, (s * x, .3, z), .17, 16)
    b.kasten(DU, (1.05, .26, 1.45), (s * x, .15, z), fase=.08); b.kasten(OK, (.8, .14, .9), (s * x, .33, z), fase=.04); hydraulik(b, (s * an[0], an[1] - .35, z + .42), (s * x, .5, z + .42), .08); warnleiste(b, (s * (x + .285), 1.2, z - .3), (s * (x + .285), 1.2, z + .3), .5, (s, 0, 0), .02, .2)

# ---------- Rumpf ----------
def rumpf(b):
    block(b, DU, schnitt(RING, -3.75), schnitt(RING, 3.3), .06, 'vh')
    if not b.nur:                                                # Stirnseiten: hinten mit Fenster zu den Erzkisten, vorn offen zur Kabine
        alt = b.loch
        for z, loch in ((-3.72, (-1.24, 1.24, 3.08, 4.2, -4, -3)), (3.27, (.14, 2.96, 2.02, 4.44, 3, 3.6))): b.loch = loch; block(b, DU, schnitt(RING, z - .04, .995), schnitt(RING, z + .04, .995), 0)
        b.loch = alt; b.kasten('glas_kanzel', (2.5, 1.14, .03), (0, 3.64, -3.72), fase=0)
        for g, p in (((2.8, .16, .16), (0, 3.0, -3.8)), ((2.8, .16, .16), (0, 4.28, -3.8)), ((.16, 1.3, .16), (-1.32, 3.64, -3.8)), ((.16, 1.3, .16), (1.32, 3.64, -3.8))): b.kasten(OK, g, p, fase=.03)
    zs = [-3.7, -2.05, -.05, 1.6, 3.25]
    mantel(b, RING, zs, [(DU, ST), (ST,), (ST, ST, OK, ST), (ST, ST, DU, ST), (ST, DU, ST, ST), (ST, ST, ST, ST), (ST, ST, OK, ST), (ST, DU, ST, ST)], .12)
    # Dicke Zusatzpanzerung auf den Flanken, unten Rammleisten
    for s in (-1, 1):
        z0, z1 = (1.7, 3.1) if s < 0 else (-1.6, 1.4); platte(b, OK, [(s * 3.52, 2.45, z0), (s * 3.52, 2.45, z1), (s * 3.52, 4.0, z1 - .35), (s * 3.52, 4.0, z0 + .1)], (s, 0, 0), .13, .02, .05)
        S.traeger(b, MD, (s * 3.42, 2.12, -3.6), (s * 3.42, 2.12, 3.2), (.24, .34), fase=.06)
        rohr(b, [(s * 3.0, 4.98, -3.5), (s * 3.0, 4.98, 2.9)], .1, RO if s > 0 else MB, 1.3)
    # Dach: Lüfter, Rohre, Antennen
    for z in (-2.7, 2.35): b.kasten(DU, (1.9, .22, 1.2), (-.9, 5.38, z), fase=.05); b.zylinder(MD, .48, .48, .1, (-1.35, 5.5, z), LIEGE, 24); b.zylinder(MD, .48, .48, .1, (-.4, 5.5, z), LIEGE, 24); [b.kasten(ST, (.9, .04, .09), (x, 5.56, z), (0, i * PI / 3 + .3, 0), fase=.01) for x in (-1.35, -.4) for i in range(3)]
    rohr(b, [(1.0, 5.42, 3.1), (1.0, 5.42, -.3), (1.6, 5.42, -.9), (1.6, 5.42, -3.4), (1.6, 4.9, -4.1)], .15, OK, 1.2); rohr(b, [(.62, 5.38, 3.1), (.62, 5.38, -.4), (1.2, 5.38, -1.1), (1.2, 5.38, -3.4), (1.2, 4.9, -4.1)], .09, MB, .9)
    b.kasten(DU, (.7, .3, 1.1), (2.0, 5.42, .6), fase=.06); b.antenne((2.1, 5.55, .9), 1.7); b.antenne((1.9, 5.55, .3), 1.1); b.zylinder(OK, .16, .16, .22, (2.35, 5.42, -2.9), LIEGE, 16, fase=.02); b.kugel(BE, .17, (2.35, 5.56, -2.9), True, 14)
    # Front rechts: Schild mit Lagerbock für den Ausleger
    gx, gy, gz = GELENK['MEISSEL']
    for s in (-1, 1):
        S.traeger(b, ST, (gx, gy + s * 1.02, 3.2), (gx, gy + s * .98, gz + .3), (2.1, .46), (1.5, .4), fase=.07); b.zylinder(DU, .78, .78, .56, (gx, gy + s * 1.0, gz), LIEGE, 28, fase=.05); b.zylinder(MB, .3, .3, .7, (gx, gy + s * 1.0, gz), LIEGE, 18, fase=.04)
        for i in range(8): a = i / 8 * 2 * PI; b.zylinder(MB, .05, .05, .62, (gx + math.cos(a) * .58, gy + s * 1.0, gz + math.sin(a) * .58), LIEGE, 6)
        hydraulik(b, (gx + s * 1.1, 2.35, 3.35), (gx + s * .8, 2.6, 5.6), .1)
    warnleiste(b, (gx - .9, 4.36, 3.75), (gx + .9, 4.36, 3.75), .4, (0, 1, 0)); strahler(b, (-3.0, 4.75, 3.42), (0, 0, 1), .5, .3)
    kabine(b); gestell(b)
    for s in (-1, 1): triebwerk(b, s); bein(b, s, 3.75, 1.55, (2.5, 1.95)); bein(b, s, 3.6, -8.4, (1.7, 2.1)); b.steuerduesen((s * 3.55, 1.75, 2.95), [(s, 0, 0), (0, -1, 0)]); b.steuerduesen((s * 3.0, 5.35, -3.4), [(s, 0, 0), (0, 1, 0)])
    # Aufschriften
    b.schrift(DU, 'SERIE 017', .2, (3.66, 2.42, -.1), (1, 0, 0), (0, 0, -1), fett=True); b.schrift(DU, 'TRAGKRAFT 20 KISTEN', .19, (1.1, 1.98, -11.33), (0, 0, -1), (-1, 0, 0), fett=True); b.schrift(DU, 'ABSTAND 20 m', .19, (-1.1, 1.98, -11.33), (0, 0, -1), (-1, 0, 0), fett=True)
    b.schrift(OK, 'M5', 1.05, (3.545, 2.75, -2.9), (1, 0, 0), (0, 0, -1), fett=True); b.schrift(OK, 'M5', 1.05, (-3.545, 2.75, .8), (-1, 0, 0), (0, 0, 1), fett=True)
    b.schrift(DU, 'EISENHART', .5, (3.66, 3.05, -.1), (1, 0, 0), (0, 0, -1), fett=True); b.schrift(DU, 'INDUSTRIE', .26, (3.66, 2.68, -.1), (1, 0, 0), (0, 0, -1), fett=True)

# Kabine: kantiger Kasten mit überhängender Frontscheibe, Dachträger mit Strahlern, darunter das Saugmaul
def kabine(b):
    x, w, z0, z1 = KAB['x'], KAB['b'], KAB['z0'], KAB['z1']; P = lambda s, y, z, k=1.0: (x + s * w * k, y, z)
    # Wanne unter den Scheiben, Dach, Säulen. Scheibenband y 3,05..4,45
    unten = lambda z, y0, k: [P(-1, y0 + .35, z, k), P(-.7, y0, z, k), P(.7, y0, z, k), P(1, y0 + .35, z, k), P(1, 3.0, z, k), P(-1, 3.0, z, k)]
    block(b, DU, unten(z0, 1.6, 1), unten(z1 - .1, 1.75, 1), .05, 'ovh'); block(b, DU, unten(z1 - .1, 1.75, 1), unten(z1 + .55, 2.1, .78), .05, 'oh')
    for s in (-1, 1):
        felder(b, [P(s, 2.0, z0 + .1), P(s, 2.1, z1 - .15), P(s, 2.98, z1 - .15), P(s, 2.98, z0 + .1)], (s, 0, 0), 2, 1, (ST, OK) if s > 0 else (ST, ST), .1)
        platte(b, OK, [P(s, 2.12, z1 - .1), P(s * .78, 2.42, z1 + .52), P(s * .78, 2.98, z1 + .52), P(s, 2.98, z1 - .1)], (s, 0, .6), .1)
        # Seitenscheiben und Säulen
        for za, zb in ((z0 + .55, z0 + 2.05), (z0 + 2.25, z1 - .05)): S.tafel(b, 'glas_kanzel', [P(s, 3.05, za), P(s, 3.05, zb), P(s, 4.42, zb), P(s, 4.42, za)], (s, 0, 0), .05, .02)
        for z, br in ((z0 + .28, .5), (z0 + 2.15, .2)): b.kasten(ST, (.2, 1.5, br), P(s * .98, 3.74, z), fase=.04)
        S.traeger(b, ST, P(s * .99, 3.0, z1), P(s * .99, 4.5, z1 + .02), (.22, .24), fase=.04); S.traeger(b, ST, P(s * .77, 3.0, z1 + .55), P(s * .84, 4.5, z1 + .95), (.2, .24), fase=.04)
        S.tafel(b, 'glas_kanzel', [P(s * .98, 3.05, z1 + .06), P(s * .8, 3.05, z1 + .5), P(s * .86, 4.45, z1 + .88), P(s * .98, 4.45, z1 + .1)], (s, 0, .6), .05, .02)
        # Schutzbügel außen
        rohr(b, [P(s * 1.14, 2.6, z0 + .3), P(s * 1.14, 2.6, z1 - .4)], .055, OK, 0); b.stab(DU, P(s * 1.0, 2.6, z0 + .6), P(s * 1.14, 2.6, z0 + .6), .04); b.stab(DU, P(s * 1.0, 2.6, z1 - .7), P(s * 1.14, 2.6, z1 - .7), .04)
    # Frontscheibe dreigeteilt (Mitte frei zum Zielen), unten schmal, oben nach vorn geneigt
    for a, c in ((-.75, -.35), (-.29, .29), (.35, .75)): S.tafel(b, 'glas_kanzel', [P(a, 3.05, z1 + .56), P(c, 3.05, z1 + .56), P(c * 1.08, 4.45, z1 + .96), P(a * 1.08, 4.45, z1 + .96)], (0, -.2, 1), .05, .02)
    for s in (-1, 1): S.traeger(b, ST, P(s * .32, 3.0, z1 + .58), P(s * .345, 4.5, z1 + .99), (.14, .16), fase=.03)
    b.kasten(ST, (2 * w * .8, .16, .18), P(0, 3.02, z1 + .55), fase=.04)
    felder(b, [P(-.78, 2.42, z1 + .56), P(.78, 2.42, z1 + .56), P(.78, 2.95, z1 + .56), P(-.78, 2.95, z1 + .56)], (0, 0, 1), 3, 1, (ST, OK, ST), .09)
    # Dach mit Überstand und Strahlern
    dach = lambda y, k, d: [P(-1.03 * k, y, z0 - .02), P(1.03 * k, y, z0 - .02), P(1.03 * k, y, z1 + .05), P(.9 * k, y, z1 + 1.02 + d), P(-.9 * k, y, z1 + 1.02 + d), P(-1.03 * k, y, z1 + .05)]
    alt = b.loch; b.loch = alt if b.nur else (x - .95, x + .95, 4.3, 5.2, z1 - .6, z1 + .2)                      # Ausschnitt für das Steinschlagfenster
    block(b, DU, dach(4.46, 1, 0), dach(4.66, 1.0, .05), .03); block(b, ST, dach(4.66, 1.03, .1), dach(4.95, .9, -.12), .05); b.loch = alt
    b.kasten('glas_kanzel', (1.9, .03, .8), (x, 4.72, z1 - .2), fase=0); [b.kasten(OK, g, p, fase=.02) for g, p in (((2.1, .5, .1), (x, 4.75, z1 - .63)), ((2.1, .5, .1), (x, 4.75, z1 + .23)), ((.1, .5, .9), (x - .98, 4.75, z1 - .2)), ((.1, .5, .9), (x + .98, 4.75, z1 - .2)))]; [b.stab(DU, (x - .57 + i * .38, 4.97, z1 - .62), (x - .57 + i * .38, 4.97, z1 + .22), .035, 10) for i in range(4)]
    platte(b, OK, [P(-.55, 4.95, z0 + .5), P(.55, 4.95, z0 + .5), P(.55, 4.95, z1 - .75), P(-.55, 4.95, z1 - .75)], (0, 1, 0), .09)
    for i in range(4): strahler(b, P(-.72 + i * .48, 5.13, z1 + .5), (0, -.12, 1), .46, .24)
    b.kasten(DU, (2 * w * .92, .1, .3), P(0, 4.98, z1 + .38), fase=.03)
    # Saugmaul unter der Kabine mit Zähnen, Schlauch zum Erzgestell
    mx, my = x, 1.45; R = lambda k, z, h: [(mx + u * 1.15 * k, my + v * h, z) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    S.maul(b, ST, [R(.8, z1 - 1.5, .42), R(1.05, z1 + .55, .55)], [R(.7, z1 - 1.5, .34), R(.93, z1 + .55, .44)]); b.kasten(MD, (1.7, .7, .1), (mx, my, z1 - 1.3), fase=0); b.kasten(GL, (1.5, .5, .04), (mx, my, z1 - 1.2), fase=0)
    for i in range(5): b.kasten(DU, (.07, 1.0, .07), (mx - .8 + i * .4, my, z1 + .3), fase=.015)
    for i in range(6): xx = mx - 1.0 + i * .4; block(b, MB, [(xx - .15, .92, z1 + .5), (xx + .15, .92, z1 + .5), (xx + .15, 1.06, z1 + .5), (xx - .15, 1.06, z1 + .5)], [(xx - .05, .88, z1 + .98), (xx + .05, .88, z1 + .98), (xx + .05, .93, z1 + .98), (xx - .05, .93, z1 + .98)], .015)
    warnleiste(b, (mx - 1.1, my + .59, z1 + .35), (mx + 1.1, my + .59, z1 + .35), .24, (0, 1, 0)); b.kasten(ST, (2.0, .7, 2.6), (mx, 1.42, z1 - 2.7), fase=.08); rohr(b, [(mx, 1.3, z1 - 3.8), (mx, 1.25, -3.6), (.3, 1.5, -4.4)], .3, DU, .8, 16)

def kistenladung(b, reihen=5, auf=0.0):                         # auch in meissel_innen.py: dort etwas größer und mit Licht, für den Blick aus dem Heckfenster
    for i, (x, y, z) in enumerate(KISTEN):
        if -z < 4.8 + 1.28 * (reihen - .5): kiste(b, (x, y, z), (1.34 + auf, 1.18 + auf, 1.2 + auf), y > 2 and i % 7 != 3, (RO, 'eisen_innen', OK, RO, ST)[i * 3 % 5], i)
# Offenes Gestell für 20 Erzkisten: Fachwerk mit Portalrahmen, hinten die Heckplatte mit Klappe
def gestell(b):
    a, u, o = 1.62, .95, 4.7; Q = lambda z: [(-a, u, z), (a, u, z), (a, o, z), (-a, o, z)]
    fachwerk(b, Q(-3.8), Q(-10.9), 5, .13, DU, .075, seiten=(0, 1, 3)); b.kasten(DU, (3.1, .12, 7.1), (0, 1.05, -7.35), fase=.02)
    for i in range(6): z = -4.05 - i * 1.33; [b.kasten(OK, (.24, o - u + .3, .24), (s * a, (u + o) / 2, z), fase=.04) for s in (-1, 1)]; (b.kasten(OK, (2 * a + .24, .24, .24), (0, o + .1, z), fase=.04) if i in (0, 5) else None)
    kistenladung(b)
    for s in (-1, 1): strahler(b, (s * 1.25, 4.62, -4.0), (0, -.6, -1), .4, .2); strahler(b, (s * 1.25, 4.62, -10.75), (0, -.6, 1), .4, .2)     # Strahler über den Kisten
    # Krankatze, Heckplatte
    b.kasten(ST, (.2, .2, 6.6), (0, 5.06, -7.35), fase=.04); b.kasten(OK, (.9, .5, .9), (0, 5.2, -6.3), fase=.08); b.kasten(DU, (1.2, .16, .3), (0, 5.5, -6.3), fase=.03); b.stab(MB, (0, 4.95, -6.3), (0, 4.6, -6.3), .05)
    b.kasten(DU, (3.7, 4.2, .3), (0, 2.8, -11.05), fase=.08); felder(b, [(-1.75, .92, -11.2), (1.75, .92, -11.2), (1.75, 4.75, -11.2), (-1.75, 4.75, -11.2)], (0, 0, -1), 2, (0, .3, .72, 1), (ST, ST, OK, OK, ST, ST), .1)
    warnleiste(b, (-1.7, .76, -11.2), (1.7, .76, -11.2), .3, (0, 0, -1)); b.schrift(DU, 'M5', .8, (0, 3.0, -11.33), (0, 0, -1), (-1, 0, 0), fett=True)
    for s in (-1, 1): b.kasten('leucht_rot', (.5, .16, .06), (s * 1.35, 4.95, -11.2), fase=0); b.kasten(DU, (.62, .28, .3), (s * 1.35, 4.95, -11.05), fase=.03)

def bauen(b): rumpf(b); meissel(b, GELENK['MEISSEL'])

# Einstieg in der rechten Flanke hinter dem vorderen Bein
EINSTIEG = dict(luke=meissel_innen.LUKE, linie=[(-3.0, 1.75), (-3.52, 2.15), (-3.52, 4.35), (-3.1, 4.72)], gelenk=(-3.2, 2.05), laenge=3.7, winkel=.545, kammer=meissel_innen.kammer, tief=.3)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; proben = int(os.environ.get('AO_PROBEN', '48')); B.leeren()
    if os.environ.get('ENTWURF'):
        b = B.Bau('M5', 0); bauen(b); lod = [b.fertig()]; B.uv_wie_spiel(lod[0]); B.ao_backen(lod[0], proben=proben, abstand=1.4); extra = []
    else:
        lod = B.stufen_bauen('M5', einstieg.mit_ausschnitt(rumpf, EINSTIEG), abstand=1.4, proben=proben); extra = einstieg.objekte(rumpf, EINSTIEG, proben)
        t = B.Bau('MEISSEL'); meissel(t); q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=1.0); q.location = B.SPIEL_ZU_BLENDER @ Vector(GELENK['MEISSEL']); extra.append(q)
    import bpy; bpy.context.view_layer.update()
    bb = [o.matrix_world @ Vector(c) for o in (lod[0], *extra[3:]) for c in o.bound_box]; mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    print('MASSE Spiel x=%.2f..%.2f y=%.2f..%.2f z=%.2f..%.2f' % (mn[0], mx[0], mn[2], mx[2], -mx[1], -mn[1])); print('DREIECKE', [B.dreiecke(o) for o in lod], [(q.name, B.dreiecke(q)) for q in extra], 'MATERIALIEN', len(lod[0].data.materials))
    B.exportieren(os.path.abspath(ziel), [*lod, *extra], True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
