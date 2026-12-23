#!/usr/bin/env python3
# Astro räumt auf – Oberflächen der Asteroiden und Erze (Teil 13, T13-3). Nahtlos kachelbar, selbst erzeugt.
# Je Familie <name>.jpg (Farbe) und <name>-n.jpg (Rot/Grün = Neigung, Blau = Höhe). js/felslook.js legt sie aus drei Richtungen über den Stein und mischt nach der Höhe.
#   ast-fels  gebrochener Fels mit Kanten und Rissen     ast-staub  Staub und Geröll in Mulden und auf Hängen     ast-erz  Körner und Kristallflächen (Rot = Korn, Grün = Belag, Blau = Glanz)
# Aufruf: python3 erzeugen_asteroid.py   (braucht numpy, scipy, Pillow, OpenCV)
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from PIL import Image
from scipy.spatial import cKDTree
from erzeugen_vielfalt import OUT, rauschen, weich, farbe, mische, flaeche
N = 1024
stufe = lambda a, u, o: np.clip((a - u) / (o - u), 0, 1)
norm = lambda a: (a - a.min()) / (a.max() - a.min() + 1e-6)

def zellen(anzahl, seed, zerr=0.0, zseed=0):
    """Zufallszellen, periodisch: Nummer, Abstand zur Mitte, Abstand zum Rand, Versatz zur Mitte (0..1-Einheiten)"""
    r = np.random.default_rng(seed); p = r.random((anzahl, 2)); q = np.concatenate([p + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); nr = np.tile(np.arange(anzahl), 9)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    if zerr: x = x + (rauschen(N, 6, 4, zseed) - .5) * zerr; y = y + (rauschen(N, 6, 4, zseed + 1) - .5) * zerr
    d, i = cKDTree(q).query(np.stack([x.ravel(), y.ravel()], 1), k=2, workers=-1); d = d.reshape(N, N, 2); i = i.reshape(N, N, 2)
    a, b = q[i[..., 0]], q[i[..., 1]]; rand = (d[..., 1] ** 2 - d[..., 0] ** 2) / (2 * np.linalg.norm(b - a, axis=-1) + 1e-9)
    return nr[i[..., 0]], d[..., 0], rand, x - a[..., 0], y - a[..., 1]

def bruch(anzahl, seed, kipp, sprung, zerr=.05):
    """Bruchflächen: jede Zelle ist eine gekippte Ebene, das gibt Kanten wie an gespaltenem Stein"""
    nr, d, rand, dx, dy = zellen(anzahl, seed, zerr, seed + 50); r = np.random.default_rng(seed + 9); g = np.sqrt(anzahl)
    kx, ky, hs = r.normal(0, kipp, anzahl) * g, r.normal(0, kipp, anzahl) * g, r.random(anzahl) * sprung
    return (dx * kx[nr] + dy * ky[nr] + hs[nr]).astype(np.float32), (rand * g).astype(np.float32), r.random(anzahl).astype(np.float32)[nr]

def karte(name, h, staerke, q=88):
    h = norm(h).astype(np.float32); dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * staerke; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * staerke; l = np.sqrt(dx * dx + dy * dy + 1)
    Image.fromarray((np.stack([-dx / l * .5 + .5, -dy / l * .5 + .5, h], -1) * 255).clip(0, 255).astype(np.uint8)).save(f'{OUT}/{name}-n.jpg', quality=q, subsampling=0); print(name + '-n', os.path.getsize(f'{OUT}/{name}-n.jpg') // 1024, 'KB')
def bild(name, a, q=88): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=q); print(name, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')
def verdeckt(h, paare=((2, 3.), (7, 2.2), (24, 1.4))): return np.clip(1 - sum(np.clip(weich(h, s) - h, 0, 1) * k for s, k in paare), .25, 1)
def kanten(h, s=1.6): return np.clip((h - weich(h, s)) * 14, 0, 1)

# ---------- Fels ----------
g, gr, gt = bruch(16, 3, .32, .55, .10); m, mr, mt = bruch(90, 5, .30, .50, .05); k, kr, kt = bruch(620, 7, .28, .45, .02)
schichten = rauschen(N, 3, 5, 11); f1, f2 = rauschen(N, 24, 5, 12, .6), rauschen(N, 130, 3, 13)
riss = lambda s, sk, b: 1 - stufe(np.abs(rauschen(N, sk, 6, s) - .5), 0, b)
R = np.maximum(riss(21, 3, .010), riss(22, 6, .008) * .7) * stufe(rauschen(N, 4, 3, 23), .35, .6)
rau = stufe(rauschen(N, 5, 4, 24), .35, .65)                             # mal glatte Bruchflächen, mal bröselig
h = norm(g) * .95 + norm(m) * .42 * (.45 + .55 * rau) + norm(k) * .15 * rau + schichten * .30 + (f1 - .5) * .16 + (f2 - .5) * .055 - R * .22
h = norm(h).astype(np.float32); ao = verdeckt(h); ka = kanten(h)
a = mische(flaeche(N, 0x7d756b), flaeche(N, 0x5b554f), stufe(gt * .5 + mt * .3 + f1 * .4, .3, .85)); a = mische(a, flaeche(N, 0x8f7c68), stufe(rauschen(N, 4, 5, 31), .55, .85) * .45); a = mische(a, flaeche(N, 0x4b4d52), stufe(rauschen(N, 5, 5, 32), .55, .8) * .5)
korn = stufe(rauschen(N, 230, 2, 33), .70, .80); a = mische(a, flaeche(N, 0x2d2b2a), korn * .55); a = mische(a, flaeche(N, 0xb9b2a6), stufe(rauschen(N, 210, 2, 34), .74, .84) * .5)
a = a * (.55 + .45 * ao)[..., None] * (.88 + .24 * f2)[..., None]; a = mische(a, flaeche(N, 0xa79d90), ka * .42); a = mische(a, flaeche(N, 0x191715), R * .7); a = mische(a, flaeche(N, 0x9a9084), stufe(.42 - h, 0, .25) * .30 * rau)
bild('ast-fels', a); karte('ast-fels', h, 26)

# ---------- Staub mit Geröll ----------
def steine(anzahl, seed, r0, r1, kant=.35):
    """eingesunkene Steine: Höhe, Maske, Ton. Kantig, mit gekippter Oberseite"""
    r = np.random.default_rng(seed); H = np.zeros((N, N), np.float32); T = np.zeros((N, N), np.float32)
    for _ in range(anzahl):
        rad = r0 * (r1 / r0) ** (r.random() ** 2.6) * N; cx, cy = r.random(2) * N; R_ = int(rad * 1.5) + 2; yy, xx = np.mgrid[-R_:R_ + 1, -R_:R_ + 1].astype(np.float32); d = np.zeros_like(xx)
        for w in r.random(r.integers(5, 9)) * 6.283: d = np.maximum(d, (xx * np.cos(w) + yy * np.sin(w)) / r.uniform(.72, 1.0))
        d = np.maximum(d, np.hypot(xx, yy) * .92) / rad; kx, ky = r.normal(0, .22, 2); hh = np.clip((1 - d) * 2.6, 0, 1) ** .6 * (.75 + (xx * kx + yy * ky) / rad) * rad / (r1 * N); ton = r.random()
        iy, ix = (np.arange(-R_, R_ + 1) + int(cy)) % N, (np.arange(-R_, R_ + 1) + int(cx)) % N; alt = H[np.ix_(iy, ix)]; neu = np.maximum(alt, hh); T[np.ix_(iy, ix)] = np.where(hh > alt, ton, T[np.ix_(iy, ix)]); H[np.ix_(iy, ix)] = neu
    return H, (H > .004).astype(np.float32), T
S1, M1, T1 = steine(260, 41, .004, .05); S2, M2, T2 = steine(5200, 42, .0014, .006)
wellen = rauschen(N, 5, 5, 43); sand = rauschen(N, 300, 2, 44); h = wellen * .35 + S1 * .75 + S2 * .10 + (sand - .5) * .05 + (rauschen(N, 60, 3, 45) - .5) * .06 - np.clip(weich(M1, 5) - M1, 0, 1) * .05
h = norm(h).astype(np.float32); ao = verdeckt(h); a = mische(flaeche(N, 0x877d71), flaeche(N, 0x6d655c), stufe(rauschen(N, 4, 5, 46), .3, .75)); a = a * (.86 + .28 * sand)[..., None]
sf = mische(flaeche(N, 0x5a544d), flaeche(N, 0x978c7f), T1) * (.85 + .3 * f1)[..., None]; a = mische(a, sf, M1 * .9); a = mische(a, mische(flaeche(N, 0x4a4641), flaeche(N, 0xa79c8e), T2), M2 * (1 - M1) * .7); a = a * (.5 + .5 * ao)[..., None]; a = mische(a, flaeche(N, 0xb1a698), kanten(h) * .25 * M1)
bild('ast-staub', a); karte('ast-staub', h, 22)

# ---------- Erz: Korn, Belag, Glanz (Farben kommen je Erz aus js/daten/erz.js) ----------
g, gr, gt = bruch(70, 61, .35, .5, .03); k, kr, kt = bruch(900, 63, .35, .5, .012); f3 = rauschen(N, 12, 6, 64, .6)
h = norm(g) * .62 + norm(k) * .30 + (f1 - .5) * .22 + (f2 - .5) * .07 - stufe(.05 - gr, 0, .05) * .10; h = norm(h).astype(np.float32); ao = verdeckt(h)
kornbild = np.clip(.28 + .34 * kt + .24 * gt + .22 * kanten(h) - .35 * (1 - ao) + (f2 - .5) * .16, 0, 1); belag = np.clip(stufe(f3 + (1 - h) * .35 - ao * .12, .50, .66), 0, 1); glanz = np.clip(.15 + .75 * stufe(kt, .45, .95) * (1 - belag * .8) + .2 * f2, 0, 1)
bild('ast-erz', np.stack([kornbild, belag, glanz], -1), 90); karte('ast-erz', h, 20)
