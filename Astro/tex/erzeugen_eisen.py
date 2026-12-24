#!/usr/bin/env python3
# Astro räumt auf – Oberflächen von Eisenhart Industrie (Teil 13): Raffinerie, Meißel, Händler Amboss. Nahtlos kachelbar, selbst erzeugt, 2 m je Kachel (512 Pixel je Meter).
# Je Familie <name>.jpg, <name>-n.jpg, <name>-orm.jpg wie in erzeugen_vielfalt.py. Die Lacke teilen sich eine Normalen- und eine ORM-Karte (eisen-lack-n, eisen-lack-orm),
# weil Kratzer und Abplatzer überall gleich liegen; js/eisenlook.js verschiebt sie je Platte. Aufruf: python3 erzeugen_eisen.py   (braucht numpy, Pillow, OpenCV)
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from PIL import Image
from erzeugen_vielfalt import OUT, rauschen, weich, koord, kratzer, farbe, mische, flaeche, normale, ao_aus
N = 1024
stufe = lambda a, u, o: np.clip((a - u) / (o - u), 0, 1)
def jpg(name, a, q=88): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8) if a.dtype != np.uint8 else a).save(f'{OUT}/{name}.jpg', quality=q); print(name, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')
def orm(name, ao, rau, met): jpg(name + '-orm', np.stack([np.broadcast_to(x, (N, N)) for x in (ao, rau, met)], -1).astype(np.float32), 82)
def laeufe(m, halt=.985):                                         # Schmutz läuft von m aus nach unten, periodisch
    s = np.zeros(N, np.float32); aus = np.zeros((N, N), np.float32)
    for runde in range(2):
        for y in range(N): s = np.maximum(s * halt, m[y]); aus[y] = s
    return weich(aus, 1.2)
def beulen(anzahl, seed, r0, r1):                                  # flache Dellen, periodisch
    r = np.random.default_rng(seed); h = np.zeros((N, N), np.float32); y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    for _ in range(anzahl):
        cx, cy, q = r.random() * N, r.random() * N, r.uniform(r0, r1) * N; dx = np.abs(x - cx); dx = np.minimum(dx, N - dx); dy = np.abs(y - cy); dy = np.minimum(dy, N - dy); h -= np.exp(-(dx * dx + dy * dy) / (q * q)) * r.uniform(.3, 1)
    return h

# ---------- Lack auf Stahlplatte: Abplatzer mit Grundierung, Kratzer, Rostläufer, Schmutz ----------
fein, grob = rauschen(N, 90, 4, 3), rauschen(N, 4, 5, 1)
feld = rauschen(N, 17, 5, 11, .6); dicht = rauschen(N, 3, 3, 12)
platz = stufe(feld + dicht * .22, .945, .962); rand = stufe(feld + dicht * .22, .918, .94)       # Stahl, Grundierung
punkte = stufe(rauschen(N, 70, 2, 14), .93, .95) * stufe(dicht, .35, .7); platz = np.maximum(platz, punkte); rand = np.maximum(rand, stufe(weich(punkte, 1.4), .12, .4))
kr = np.clip(kratzer(N, 90, 21, .09, .8) + kratzer(N, 26, 22, .22, 1.0), 0, 1); tief = np.clip(kratzer(N, 9, 23, .2, 1.0, 2), 0, 1); platz = np.maximum(platz, tief * stufe(fein, .35, .55))
rost = laeufe(weich(platz, 3) * stufe(dicht, .4, .8) * 1.1, .984) * stufe(rauschen(N, 24, 3, 31), .25, .7); schmutz = stufe(rauschen(N, 3, 6, 41), .42, .95); wisch = stufe(np.tile(rauschen(N, 26, 3, 42).mean(0, keepdims=True), (N, 1)), .45, .8) * stufe(rauschen(N, 3, 3, 43), .4, .9)
h_lack = (fein - .5) * .05 + (rauschen(N, 30, 3, 5) - .5) * .06 + beulen(34, 6, .03, .09) * .3 - rand * .10 - platz * .16 - kr * .05 - tief * .12
jpg('eisen-lack-n', normale(h_lack, 7), 88)
orm('eisen-lack', ao_aus(h_lack, 5, 1.4), .50 + .10 * grob + .16 * schmutz + .12 * rand * (1 - platz) - .16 * platz - .10 * kr + .22 * rost, .04 + .86 * platz * (1 - rost * .7))
nurklein = 1 - stufe(weich(rand, 9), .22, .42)
def lack(name, c, c2, k_schmutz=.5, sauber=0):
    a = mische(flaeche(N, c), flaeche(N, c2), grob * .8); a *= (.95 + .1 * fein)[..., None]; a = mische(a, flaeche(N, 0x1b1917), schmutz * .34 * k_schmutz); a = mische(a, flaeche(N, 0x241f1a), wisch * .22 * k_schmutz)
    pl, ra, ro = (platz, rand, rost) if not sauber else (platz * .75 * nurklein, rand * nurklein, rost * .35)     # innen: nur kleine Abplatzer
    a = mische(a, np.clip(a * 1.5 + .05, 0, 1), kr * .55); a = mische(a, flaeche(N, 0x4a2618), ra * .85); st = flaeche(N, 0x9a9b98) * (.7 + .5 * fein)[..., None]; a = mische(a, st, pl); a = mische(a, flaeche(N, 0x5e2d14), ro * .62); jpg(name, a)
lack('eisen-stahl', 0x767b7c, 0x62676a, .8); lack('eisen-ocker', 0xc98a22, 0xb4741a, .7); lack('eisen-rost', 0x82341f, 0x6b2818, .7); lack('eisen-innen', 0xa3a298, 0x8f8f87, .5, sauber=1)

# ---------- Guss: dunkles, sandgestrahltes Eisen, geölt ----------
k = rauschen(N, 180, 2, 51); w = rauschen(N, 6, 5, 52); oel = stufe(rauschen(N, 4, 4, 53), .55, .85); kr2 = kratzer(N, 70, 54, .07, .8); h = (k - .5) * .22 + (rauschen(N, 50, 3, 55) - .5) * .12 + beulen(18, 56, .01, .04) * .3 - kr2 * .06
a = mische(flaeche(N, 0x33363a), flaeche(N, 0x25282b), w) * (.85 + .3 * k)[..., None]; a = mische(a, flaeche(N, 0x4a3324), stufe(rauschen(N, 12, 5, 57), .68, .9) * .45); a = mische(a, flaeche(N, 0x141516), oel * .5); a = mische(a, flaeche(N, 0x8c8d8b), kr2 * .5)
jpg('eisen-guss', a); jpg('eisen-guss-n', normale(h, 5)); orm('eisen-guss', ao_aus(h, 4, 1.5), .62 + .16 * k - .12 * oel - .12 * kr2, .55 + .1 * w)

# ---------- Blankes Metall: abgestoßene Kanten, Stangen, geschliffene Flächen ----------
strich = np.tile(rauschen(N, 200, 2, 61)[:, :1], (1, N)) * .6 + cv2.blur(np.tile(np.random.default_rng(62).random((N, N)).astype(np.float32), (1, 3)), (61, 1))[:, N:2 * N] * 1.4; strich = (strich - strich.min()) / (strich.max() - strich.min()); kr3 = kratzer(N, 150, 63, .06, .9); an = stufe(rauschen(N, 8, 5, 64), .5, 1.0) * .6
a = mische(flaeche(N, 0xa7a49b), flaeche(N, 0x87857e), strich); a = mische(a, flaeche(N, 0x54463a), an * .55); a += kr3[..., None] * .16; h = (strich - .5) * .10 - kr3 * .08 + beulen(40, 65, .004, .015) * .3
jpg('eisen-blank', a); jpg('eisen-blank-n', normale(h, 4)); orm('eisen-blank', 1 - .15 * an, .30 + .16 * strich + .28 * an - .06 * kr3, .95 - .45 * an)

# ---------- Boden: Tränenblech, Kuppen blank gelaufen, Dreck in den Tiefen ----------
u, v = koord(N); T = 20; X, Y = u * T, v * T; art = (np.floor(X) + np.floor(Y)) % 2; lx, ly = X % 1 - .5, Y % 1 - .5; p = np.where(art > .5, lx + ly, lx - ly) * .7071; q = np.where(art > .5, lx - ly, lx + ly) * .7071
traene = np.clip(1 - (p / .42) ** 2 - (q / .105) ** 2, 0, 1) ** .5; tr = weich(stufe(traene, 0, .55), 1.0); lauf = stufe(rauschen(N, 3, 4, 71), .3, .75); dreck = stufe(rauschen(N, 5, 6, 72), .3, .85); kr4 = kratzer(N, 160, 73, .06, .8)
h = tr * .55 + (fein - .5) * .06 - kr4 * .04 + beulen(14, 74, .02, .05) * .25; a = mische(flaeche(N, 0x4b4f51), flaeche(N, 0x3d4143), grob) * (.9 + .2 * fein)[..., None]; a = mische(a, flaeche(N, 0x211d19), dreck * (1 - tr) * .7); a = mische(a, flaeche(N, 0xa3a29c), tr * lauf * .62); a = mische(a, flaeche(N, 0x8a8a86), kr4 * .4); a = mische(a, flaeche(N, 0x4d2c1b), stufe(rauschen(N, 11, 5, 75), .72, .92) * .4)
jpg('eisen-boden', a); jpg('eisen-boden-n', normale(h, 5), 86); orm('eisen-boden', ao_aus(h, 5, 1.0), .66 + .16 * dreck - .28 * tr * lauf, .45 + .45 * tr * lauf)
# glatte Bodenplatte: gewalzter Stahl mit Schleifspuren
h = (fein - .5) * .07 + (rauschen(N, 40, 3, 81) - .5) * .06 + beulen(30, 82, .01, .05) * .3 - kr4 * .07; roll = kratzer(N, 46, 83, .35, .8, 2); a = mische(flaeche(N, 0x6a6d6d), flaeche(N, 0x545859), rauschen(N, 5, 6, 84)) * (.92 + .16 * fein)[..., None]; a = mische(a, flaeche(N, 0x2a2622), stufe(rauschen(N, 4, 6, 85), .45, .95) * .38); a = mische(a, flaeche(N, 0x1d1b1a), roll * .35); a = mische(a, flaeche(N, 0xa09f9a), kr4 * .45); a = mische(a, flaeche(N, 0x57301c), stufe(rauschen(N, 14, 5, 86), .74, .9) * .4)
jpg('eisen-platte', a); jpg('eisen-platte-n', normale(h, 5)); orm('eisen-platte', ao_aus(h, 5, 1.2), .50 + .20 * stufe(rauschen(N, 4, 6, 85), .45, .95) - .12 * kr4 + .1 * roll, .70)

# ---------- Fels: gebrochen, mit Rissen und Staub; dazu die Erzader ----------
def riss(seed, skala): n = rauschen(N, skala, 5, seed); return 1 - stufe(np.abs(n - .5), 0, .035)
g1, g2, g3 = rauschen(N, 4, 7, 91, .58), rauschen(N, 14, 5, 92, .6), rauschen(N, 60, 3, 93); kante = np.abs(rauschen(N, 6, 5, 94) * 2 - 1); R1, R2 = riss(95, 4), riss(96, 9) * .6; ri = np.maximum(R1, R2)
h = g1 * 1.5 + kante * .8 + g2 * .55 + g3 * .12 - ri * .35; h /= 2.2; a = mische(flaeche(N, 0x6d6258), flaeche(N, 0x4b443e), stufe(g1 * .6 + g2 * .4, .3, .7)); a = mische(a, flaeche(N, 0x8d8172), stufe(h, .55, .9) * .55); a = mische(a, flaeche(N, 0x201c19), ri * .75); a *= (.86 + .28 * g3)[..., None]; a = mische(a, flaeche(N, 0x6f4a35), stufe(rauschen(N, 5, 5, 97), .62, .85) * .4)
jpg('eisen-fels', a); jpg('eisen-fels-n', normale(h, 13), 84); orm('eisen-fels', ao_aus(h, 10, 2.2), .93 - .08 * g2, 0)
kr5 = stufe(rauschen(N, 34, 4, 101, .6), .5, .62); ad = stufe(rauschen(N, 10, 6, 102, .6), .52, .66); a = mische(a, flaeche(N, 0xb8652f), ad * .85); a = mische(a, flaeche(N, 0xf0b070), kr5 * ad * .8); h2 = h + ad * .05 + kr5 * ad * .10
jpg('eisen-erz', a); jpg('eisen-erz-n', normale(h2, 13), 84); orm('eisen-erz', ao_aus(h2, 10, 2.0), .85 - .55 * ad * (.6 + .4 * kr5), ad * .85)
