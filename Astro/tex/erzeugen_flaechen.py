#!/usr/bin/env python3
# Astro räumt auf – Struktur-Texturen für die glatten Lacke, Böden, Stoffe und Metalle (js/kern/oberflaeche.js), nahtlos kachelbar.
# Je Struktur eine Datei s-<name>.jpg: Rot/Grün = Neigung der Fläche (Normale), Blau = Zustand: 0,5 neutral, dunkler = Fuge, Schmutz, stumpf, heller = blank gerieben.
# Die Farbe kommt weiter vom Material. Aufruf: python3 erzeugen_flaechen.py [name …]   (braucht numpy und Pillow)
import os, sys
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.dirname(os.path.abspath(__file__))


def rausch(n, gx, gy=None, okt=4, seed=0, halt=0.5):
    """Nahtloses Rauschen 0..1; gx, gy = Zellen quer und längs (ungleich = gestreckt)"""
    r = np.random.default_rng(seed); gy = gy or gx; out = np.zeros((n, n), np.float32); amp = 1.0; summe = 0.0
    for o in range(okt):
        a, b = gx * 2 ** o, gy * 2 ** o
        if max(a, b) > n: break
        g = r.random((b, a)).astype(np.float32)
        def achse(k): x = np.arange(n) * k / n; i = x.astype(int); f = (x - i).astype(np.float32); return i % k, (i + 1) % k, f * f * (3 - 2 * f)
        x0, x1, fx = achse(a); y0, y1, fy = achse(b); fy = fy[:, None]
        out += amp * ((g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx) * (1 - fy) + (g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx) * fy); summe += amp; amp *= halt
    return out / summe


def weich(a, r):
    """Nahtlos weichzeichnen (Gauß über die Fourier-Ebene), r in Bildpunkten"""
    n = a.shape[0]; f = np.fft.fftfreq(n); g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2)); return np.real(np.fft.ifft2(np.fft.fft2(a) * g)).astype(np.float32)


def glatt(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Bild:
    """Graustufenbild, in dem Formen über den Rand hinaus nahtlos weiterlaufen (doppelte Auflösung)"""
    def __init__(self, n, grund=0): self.n = n; self.b = Image.new('L', (2 * n, 2 * n), grund); self.d = ImageDraw.Draw(self.b)
    def _je(self, f, x0, y0, x1, y1):
        N = 2 * self.n
        for dx in (-N, 0, N):
            for dy in (-N, 0, N):
                q = [2 * x0 + dx, 2 * y0 + dy, 2 * x1 + dx, 2 * y1 + dy]
                if q[2] >= 0 and q[0] <= N and q[3] >= 0 and q[1] <= N: f(q)
    def eck(self, x0, y0, x1, y1, w, r=0): self._je(lambda q: self.d.rounded_rectangle(q, 2 * r, fill=w), x0, y0, x1, y1)
    def rahmen(self, x0, y0, x1, y1, w, dick, r=0): self._je(lambda q: self.d.rounded_rectangle(q, 2 * r, outline=w, width=int(2 * dick)), x0, y0, x1, y1)
    def rund(self, x, y, r, w): self._je(lambda q: self.d.ellipse(q, fill=w), x - r, y - r, x + r, y + r)
    def strich(self, x0, y0, x1, y1, w, dick=1):
        N = 2 * self.n
        for dx in (-N, 0, N):
            for dy in (-N, 0, N): self.d.line([2 * x0 + dx, 2 * y0 + dy, 2 * x1 + dx, 2 * y1 + dy], fill=w, width=dick)
    def feld(self): return np.asarray(self.b.resize((self.n, self.n), Image.BOX), np.float32) / 255


def speichern(name, hoehe, zustand, staerke, q=90):
    """hoehe in Bildpunkten (Steigung 1 = 45 Grad bei staerke 1)"""
    dx = (np.roll(hoehe, -1, 1) - np.roll(hoehe, 1, 1)) * 0.5 * staerke; dy = (np.roll(hoehe, 1, 0) - np.roll(hoehe, -1, 0)) * 0.5 * staerke; l = np.sqrt(dx * dx + dy * dy + 1)
    b = np.stack([0.5 - 0.5 * dx / l, 0.5 - 0.5 * dy / l, zustand], -1); p = f'{OUT}/s-{name}.jpg'
    Image.fromarray((b.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(p, quality=q, subsampling=0, optimize=True); print(name, os.path.getsize(p) // 1024, 'KB', 'Zustand', round(float(zustand.mean()), 3))


# ---------- Außenhaut: feine zweite Teilung zwischen den gebauten Platten, 4,8 m je Kachel (213 Punkte je Meter) ----------
def platte(n=1024):
    r = np.random.default_rng(7); fuge, tief, niet, ton, matt = Bild(n), Bild(n), Bild(n), Bild(n, 128), Bild(n); e = n / 16            # e = 30 cm
    y = 0
    for h in (3, 2, 4, 1, 3, 3):
        x = r.integers(0, 16) * 1.0; ende = x + 16
        while x < ende - 0.01:
            b = float(r.choice([2, 3, 4, 5, 6])); b = ende - x if ende - x - b < 2 else b; X0, Y0, X1, Y1 = x * e, y * e, (x + b) * e, (y + h) * e; x += b
            ton.eck(X0, Y0, X1, Y1, int(128 + r.normal(0, 13))); fuge.rahmen(X0 - 1.5, Y0 - 1.5, X1 + 1.5, Y1 + 1.5, 255, 3); w = r.random(); m = 0.24 * e
            for px in (X0 + m, X1 - m):
                for py in (Y0 + m, Y1 - m): niet.rund(px, py, 3.2, 255)
            if w < 0.34:                                                          # Nietenreihe an der langen Kante
                k = int((X1 - X0) / (e * 0.42))
                for i in range(1, k): niet.rund(X0 + (X1 - X0) * i / k, Y0 + m, 2.3, 255)
            elif w < 0.52 and h > 1 and b > 2:                                    # eingelassene Klappe mit Verschlüssen
                a = X0 + e * (0.6 + r.random() * (b - 2.2)); c = Y0 + e * 0.55; q = [a, c, a + e * 1.15, c + e * 0.95]; fuge.rahmen(*q, 235, 2.2, 7); ton.eck(*q, 112, 7); [niet.rund(a + e * 1.15 * t, c + e * 0.12, 2.6, 255) for t in (0.14, 0.86)]
            elif w < 0.62 and h > 1 and b > 2:                                    # Schlitze
                a = X0 + e * 0.7; c = Y0 + e * 0.7; [tief.eck(a, c + i * e * 0.17, a + e * 1.2, c + i * e * 0.17 + e * 0.08, 255, 2) for i in range(4)]
            elif w < 0.76 and b > 3: tief.eck(X0 + m * 2, (Y0 + Y1) / 2 - 1.2, X1 - m * 2, (Y0 + Y1) / 2 + 1.2, 130)   # Sicke
            elif w < 0.86: matt.eck(X0 + 6, Y0 + 6, X1 - 6, Y1 - 6, 255, 3)       # frisch überlackiertes Feld
        y += h
    F, T, N, tn, mt = fuge.feld(), tief.feld(), niet.feld(), ton.feld(), matt.feld(); rand = weich(F + T, 7); lauf = rausch(n, 40, 3, 4, 3)
    H = -2.6 * weich(F, 0.8) - 2.2 * weich(T, 0.8) + 1.6 * weich(N, 0.9) + 1.6 * rausch(n, 6, okt=2, seed=5)
    Z = 0.5 + (tn - 0.502) * 0.9 - 0.34 * weich(F, 0.7) - 0.3 * weich(T, 0.7) - 0.16 * np.clip(rand * 2, 0, 1) * glatt(rausch(n, 9, seed=8), 0.4, 0.7) - 0.1 * glatt(lauf, 0.56, 0.78) + 0.05 * mt + 0.07 * (rausch(n, 5, seed=11) - 0.5) + 0.22 * np.clip(weich(F, 2.4) - F, 0, 1) * glatt(rausch(n, 24, seed=12), 0.52, 0.68)
    speichern('platte', H, Z, 0.55)


# ---------- Lack aus der Nähe: Lackierung wie auf einem Auto, Staub, feine Kratzer; 0,75 m je Kachel (683 Punkte je Meter) ----------
def lack(n=512):
    r = np.random.default_rng(3); k = Bild(n)
    for i in range(46): x, y, w, l = r.random() * n, r.random() * n, r.random() * 6.3, 12 + r.random() ** 3 * 150; k.strich(x, y, x + np.cos(w) * l, y + np.sin(w) * l, int(50 + r.random() * 150), 1)
    K = weich(k.feld(), 0.45); peel = weich(rausch(n, 64, okt=2, seed=1), 1.2); staub = glatt(rausch(n, 128, okt=2, seed=2), 0.74, 0.86)
    speichern('lack', 2.2 * peel - 0.5 * K, 0.5 + 0.10 * (rausch(n, 8, seed=4) - 0.5) + 0.10 * K - 0.10 * staub, 0.5)


# ---------- Gebrauch innen: Wischspuren, Fingerabdrücke, matte Stellen; 2 m je Kachel (512 Punkte je Meter) ----------
def gebrauch(n=1024):
    r = np.random.default_rng(5); k, s = Bild(n), Bild(n)
    for i in range(60): x, y, w, l = r.random() * n, r.random() * n, r.normal(0, 0.5) + (np.pi / 2 if r.random() < 0.3 else 0), 20 + r.random() ** 2 * 190; k.strich(x, y, x + np.cos(w) * l, y + np.sin(w) * l, int(60 + r.random() * 170), 1 + int(r.random() * 2))
    for i in range(26): x, y = r.random(2) * n; [s.strich(x + j * 5, y, x + j * 5 + r.normal(30, 20), y + r.normal(0, 60), int(40 + r.random() * 70), 6) for j in range(5)]
    K, S = weich(k.feld(), 0.5), weich(s.feld(), 6); W = rausch(n, 4, seed=1); F = glatt(rausch(n, 10, okt=5, seed=2), 0.5, 0.74)
    speichern('gebrauch', 1.8 * rausch(n, 5, okt=2, seed=6) - 0.7 * K, 0.5 + 0.13 * (W - 0.5) + 0.13 * K - 0.13 * F + 0.22 * S, 0.5)


# ---------- Deck draußen: Tränenblech mit Laufspuren, Reifenabrieb und Flecken; 2,4 m je Kachel (427 Punkte je Meter) ----------
def deck(n=1024):
    r = np.random.default_rng(9); m, k = Bild(n), Bild(n); q = 32; e = n / q                         # Tränen über Kreuz, 7,5 cm Raster
    for i in range(q):
        for j in range(q):
            x, y = (i + 0.5) * e, (j + 0.5) * e; s = 1 if (i + j) % 2 else -1
            for t, br in ((-1, .55), (-.66, .85), (-.33, 1), (0, 1), (.33, 1), (.66, .85), (1, .55)): m.rund(x + t * e * 0.27, y + s * t * e * 0.27, 3.5 * br, 255)
    for i in range(40): x, y, w, l = r.random() * n, r.random() * n, r.random() * 6.3, 30 + r.random() ** 2 * 260; k.strich(x, y, x + np.cos(w) * l, y + np.sin(w) * l, int(60 + r.random() * 150), 2)
    M, K = m.feld(), weich(k.feld(), 0.6); ab = glatt(rausch(n, 4, okt=4, seed=2), 0.38, 0.66); fl = glatt(rausch(n, 6, okt=5, seed=3), 0.58, 0.72); fein = rausch(n, 128, okt=2, seed=5)
    H = 2.3 * weich(M, 1.0) * (0.45 + 0.55 * ab) + 0.7 * fein - 0.8 * K
    speichern('deck', H, 0.45 + 0.17 * weich(M, 0.6) * (1 - ab * 0.6) + 0.1 * (rausch(n, 5, seed=6) - 0.5) - 0.17 * fl + 0.1 * K + 0.07 * (fein - 0.5) - 0.05 * weich(M, 5), 0.5, 88)


# ---------- Hallenboden: geschliffener Kunststein mit Splitt, Wischspuren und feinen Kratzern; 2,4 m je Kachel ----------
def boden(n=1024):
    r = np.random.default_rng(13); k, p = Bild(n), Bild(n, 128)
    for i in range(2600): p.rund(*(r.random(2) * n), 0.7 + r.random() ** 3 * 2.1, int(128 + r.choice([-1, 1, 1]) * (30 + r.random() * 95)))
    for i in range(70): x, y, w, l = r.random() * n, r.random() * n, r.random() * 6.3, 20 + r.random() ** 2 * 260; k.strich(x, y, x + np.cos(w) * l, y + np.sin(w) * l, int(40 + r.random() * 130), 1)
    K, P = weich(k.feld(), 0.5), p.feld() - 0.502; W = rausch(n, 3, 5, seed=2); F = glatt(rausch(n, 7, okt=5, seed=3), 0.52, 0.72)
    speichern('boden', 0.35 * rausch(n, 90, okt=2, seed=4) + 1.2 * rausch(n, 4, okt=2, seed=9) - 0.5 * K, 0.5 + 0.36 * P + 0.15 * (W - 0.5) - 0.12 * F + 0.08 * K, 0.5)


# ---------- Dunkles Tragmetall: Guss mit feinem Korn, blanke und stumpfe Stellen; 1,5 m je Kachel ----------
def guss(n=512):
    k = Bild(n); r = np.random.default_rng(21)
    for i in range(40): x, y, w, l = r.random() * n, r.random() * n, r.random() * 6.3, 10 + r.random() ** 2 * 120; k.strich(x, y, x + np.cos(w) * l, y + np.sin(w) * l, int(90 + r.random() * 150), 1)
    K = weich(k.feld(), 0.4); korn = weich(rausch(n, 128, okt=2, seed=1), 0.6)
    speichern('guss', 1.7 * korn + 1.4 * rausch(n, 10, okt=3, seed=2) - 0.7 * K, 0.5 + 0.22 * (rausch(n, 6, okt=5, seed=3) - 0.5) + 0.26 * K + 0.08 * (korn - 0.5), 0.5)


# ---------- Gebürstetes Blech; 1 m je Kachel ----------
def buerste(n=512):
    a = rausch(n, 2, 256, 2, 1); b = rausch(n, 5, 128, 2, 2); s = a * 0.6 + b * 0.4
    speichern('buerste', 0.9 * s, 0.5 + 0.3 * (s - 0.5) + 0.14 * (rausch(n, 5, seed=3) - 0.5), 0.5)


# ---------- Stoff: Gewebe aus Kette und Schuss; 0,2 m je Kachel (2.560 Punkte je Meter) ----------
def stoff(n=512):
    q = 32; g = np.arange(n) * q / n; x, y = np.meshgrid(g, g); i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j; oben = (i + j) % 2 == 0
    faden = lambda quer, laengs: np.sqrt(np.clip(1 - (2 * quer - 1) ** 2, 0, 1)) * (0.45 + 0.55 * np.sin(np.pi * laengs))
    h = np.where(oben, faden(fx, fy), faden(fy, fx)); h = weich(h.astype(np.float32), 0.7) + 0.35 * rausch(n, 128, okt=2, seed=2)
    speichern('stoff', 4.5 * h, 0.36 + 0.24 * weich(h, 0.6) + 0.16 * (rausch(n, 5, okt=4, seed=4) - 0.5), 0.5, 86)


# ---------- Kunstleder: Narben mit Falten; 0,4 m je Kachel ----------
def leder(n=512):
    r = np.random.default_rng(31); q = 44; p = (np.stack(np.meshgrid(np.arange(q), np.arange(q)), -1).reshape(-1, 2) + r.random((q * q, 2))) * n / q; g = p.reshape(q, q, 2)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); cx, cy = (x * q / n).astype(int), (y * q / n).astype(int); d1 = np.full((n, n), 1e9, np.float32); d2 = d1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            u, v = cx + a, cy + b; c = g[v % q, u % q]; X = c[..., 0] + (u // q) * n - x; Y = c[..., 1] + (v // q) * n - y; d = np.sqrt(X * X + Y * Y); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    narbe = glatt(d2 - d1, 0, 4.2)
    speichern('leder', 2.0 * weich(narbe.astype(np.float32), 0.8) + 1.5 * rausch(n, 5, okt=2, seed=2), 0.42 + 0.1 * narbe + 0.14 * (rausch(n, 4, seed=3) - 0.5), 0.5)


# ---------- Gummi: kleine Noppen; 0,32 m je Kachel ----------
def gummi(n=512):
    m = Bild(n); q = 16; e = n / q
    for i in range(q):
        for j in range(q): m.rund((i + 0.5 + (j % 2) * 0.5) * e, (j + 0.5) * e, e * 0.27, 255)
    M = m.feld(); korn = rausch(n, 128, okt=2, seed=1); speichern('gummi', 4.5 * weich(M, 1.6) + 0.8 * korn, 0.42 + 0.12 * weich(M, 1.2) + 0.1 * (rausch(n, 4, seed=2) - 0.5) + 0.06 * (korn - 0.5), 0.5)


# ---------- Solarzellen: Zellraster mit Leiterbahnen; 1,2 m je Kachel ----------
def zelle(n=512):
    r = np.random.default_rng(41); t, f, l = Bild(n, 128), Bild(n), Bild(n); q = 8; e = n / q
    for i in range(q):
        for j in range(q): t.eck(i * e, j * e, (i + 1) * e, (j + 1) * e, int(128 + r.normal(0, 16))); f.rahmen(i * e - 1.6, j * e - 1.6, (i + 1) * e + 1.6, (j + 1) * e + 1.6, 255, 3.2); [l.eck(i * e + e * k, j * e, i * e + e * k + 1.4, (j + 1) * e, 255) for k in (.3, .7)]
    F, L = f.feld(), l.feld(); speichern('zelle', -1.5 * weich(F, 0.8), 0.5 + (t.feld() - 0.502) * 0.9 - 0.3 * F + 0.4 * L * (1 - F) + 0.06 * (rausch(n, 4, seed=2) - 0.5), 0.5)


ALLE = dict(zelle=zelle, platte=platte, lack=lack, gebrauch=gebrauch, deck=deck, boden=boden, guss=guss, buerste=buerste, stoff=stoff, leder=leder, gummi=gummi)
if __name__ == '__main__':
    for name in sys.argv[1:] or ALLE: ALLE[name]()
