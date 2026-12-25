#!/usr/bin/env python3
# Astro räumt auf – Boden des großen Planeten (Teil 14, T14-1). Nahtlos kachelbar, selbst erzeugt.
#   ../modelle/planet-hoehe.bin   dieselben Höhen als Zahlen (T15-1): 1024 × 1024 Int16, 32767 = HOCH Kachelbreiten, erste Zeile oben. js/daten/boden.js macht daraus das Gelände.
#   planet-boden.jpg   Rot/Grün = Neigung, Blau = Helligkeit (Auswurf, frische Krater, Staub). js/planet.js legt die Kachel in vier Größen aus drei Richtungen über die Kugel.
# Aufruf: python3 erzeugen_planet.py   (braucht numpy, scipy, Pillow)
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from erzeugen_vielfalt import OUT, rauschen, weich
N = 1024
r = np.random.default_rng(1414)
h = ((rauschen(N, 4, 6, 1, .52) - .5) * .034 + (rauschen(N, 18, 5, 2, .5) - .5) * .0045).astype(np.float32)   # Hügel und Wellen, Höhe in Kachelbreiten
hell = ((rauschen(N, 5, 6, 3, .55) - .5) * .30 + (rauschen(N, 90, 3, 4) - .5) * .16).astype(np.float32)

def krater(cx, cy, rad, alt):
    """Einschlagkrater: Schüssel, Wall, Auswurf. alt = 0 frisch und scharf, 1 verwittert. Schreibt über den Kachelrand hinweg weiter."""
    global h, hell
    R = int(rad * 3.2) + 2; R = min(R, N // 2 - 1); yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    w = np.arctan2(yy, xx); kant = 1 + sum(a * np.cos(w * k + p) for k, a, p in zip((2, 3, 5, 9), r.normal(0, (.05, .04, .025, .015)), r.random(4) * 6.283))
    d = np.hypot(xx, yy) / (rad * kant); tief = .34 * (1 - .68 * alt) * rad / N; schaerfe = 1 + 1.4 * alt
    schuessel = np.where(d < 1, (d ** (2.6 / schaerfe ** .4) - 1) * tief, 0); wall = tief * .34 * np.exp(-((d - 1) / (.13 * schaerfe)) ** 2) * (d < 1) + tief * .34 * np.exp(-(np.maximum(d - 1, 0) / (.34 * schaerfe))) * (d >= 1)
    if rad > 46: schuessel = np.maximum(schuessel, -tief * .72); schuessel = schuessel + tief * .30 * np.exp(-(d / .16) ** 2)      # große Krater: flacher Boden und Zentralberg
    iy, ix = (np.arange(-R, R + 1) + int(cy)) % N, (np.arange(-R, R + 1) + int(cx)) % N; feld = np.ix_(iy, ix)
    innen = np.clip(1.25 - d, 0, 1); h[feld] = h[feld] * (1 - innen * .75) + h[feld].mean() * innen * .75 + schuessel + wall * np.clip(3.1 - d, 0, 1)      # Wall läuft vor dem Rand des Feldes auf null aus
    zacken = np.interp(w, np.linspace(-np.pi, np.pi, 49), np.append(z := r.random(48) ** 2, z[0])); strahl = max(0, .75 - alt) * np.exp(-np.maximum(d - .9, 0) * (2.6 - 1.7 * zacken)) * .42      # Auswurf: ungleich lange, weiche Zungen
    hell[feld] += strahl * np.clip(3.1 - d, 0, 1) + (d < 1) * (.05 - .12 * alt) * (1 - d)

groessen = np.sort(2.2 * (r.random(3400) + 1e-4) ** (-1 / 1.75))[::-1]; groessen = groessen[groessen < 120]
for rad in groessen: krater(r.random() * N, r.random() * N, rad, np.clip(r.beta(2.2, 1.1), 0, 1))
h += (rauschen(N, 200, 2, 8) - .5).astype(np.float32) * .0009
dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2      # echte Neigung (Höhe je Strecke)
hell -= hell.mean(); print('Neigung', dx.std(), np.abs(dx).max(), 'Helligkeit', hell.std())
a = np.stack([np.clip(dx, -1, 1) * .5 + .5, np.clip(dy, -1, 1) * .5 + .5, np.clip(hell * .8 + .5, 0, 1)], -1)
Image.fromarray((a * 255).round().astype(np.uint8)).save(f'{OUT}/planet-boden.jpg', quality=88, subsampling=0); print('planet-boden', os.path.getsize(f'{OUT}/planet-boden.jpg') // 1024, 'KB', len(groessen), 'Krater')
HOCH = .025; h -= h.mean(); assert np.abs(h).max() < HOCH      # muss zu HOCH in js/daten/boden.js passen
(h / HOCH * 32767).round().astype('<i2').tofile(f'{OUT}/../modelle/planet-hoehe.bin')
