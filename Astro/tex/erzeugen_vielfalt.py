#!/usr/bin/env python3
# Astro räumt auf – eigene Texturen für jeden Raum und jede Objektart (nahtlos kachelbar, selbst erzeugt).
# Je Material: <name>.jpg (Farbe), <name>-n.jpg (Normalen, OpenGL), <name>-orm.jpg (R = Verdeckung, G = Rauheit, B = Metall).
# Aufruf: python3 erzeugen_vielfalt.py [name …]   (braucht numpy, Pillow, OpenCV)
import sys, os
import numpy as np
import cv2
from PIL import Image

OUT = os.path.dirname(os.path.abspath(__file__))


# ---------------- Bausteine ----------------
def rauschen(n, skala, okt=5, seed=0, pers=0.5):
    """Nahtloses Wert-Rauschen 0..1 (periodisch)"""
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); amp = 1.0; summe = 0.0
    for o in range(okt):
        g = max(2, int(skala * 2 ** o)); grid = r.random((g, g)).astype(np.float32)
        big = cv2.resize(np.tile(grid, (3, 3)), (3 * n, 3 * n), interpolation=cv2.INTER_CUBIC)[n:2 * n, n:2 * n]
        out += big * amp; summe += amp; amp *= pers
    out /= summe; return (out - out.min()) / (out.max() - out.min() + 1e-6)

def weich(a, s):
    """periodische Gauß-Weichzeichnung"""
    n = a.shape[0]; t = np.tile(a, (3, 3)); t = cv2.GaussianBlur(t, (0, 0), s); return t[n:2 * n, n:2 * n]

def koord(n):
    v, u = np.mgrid[0:n, 0:n].astype(np.float32) / n; return u, v

def kacheln(n, spalten, zeilen, fuge, versatz=0.0, seed=1):
    """Fliesen-/Plattenraster: Fugenmaske (1 = Fuge), Platten-ID, lokale Koordinaten 0..1 in der Platte"""
    u, v = koord(n); zeile = np.floor(v * zeilen); uu = (u + versatz * (zeile % 2) / spalten) % 1.0; spalte = np.floor(uu * spalten)
    lx = uu * spalten - spalte; ly = v * zeilen - zeile; fx = fuge * spalten; fy = fuge * zeilen
    rand = np.minimum(np.minimum(lx, 1 - lx) / fx, np.minimum(ly, 1 - ly) / fy)
    maske = np.clip(1 - rand, 0, 1); ident = (zeile * 131 + spalte * 17 + seed) % 997
    return maske, ident, lx, ly, rand

def je_platte(ident, seed=0):
    r = np.random.default_rng(seed); tab = r.random(1000).astype(np.float32); return tab[ident.astype(int)]

def niete(n, punkte, radius):
    """Nieten/Bolzen als Höhenkuppen an Positionen (u,v) 0..1, periodisch"""
    h = np.zeros((n, n), np.float32); r = int(radius * n) + 2
    for (x, y) in punkte:
        cx, cy = x * n, y * n
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                X, Y = cx + ox, cy + oy
                if X < -r or X > n + r or Y < -r or Y > n + r: continue
                x0, x1, y0, y1 = max(0, int(X - r)), min(n, int(X + r) + 1), max(0, int(Y - r)), min(n, int(Y + r) + 1)
                if x0 >= x1 or y0 >= y1: continue
                yy, xx = np.mgrid[y0:y1, x0:x1]; d = np.sqrt((xx - X) ** 2 + (yy - Y) ** 2) / (radius * n)
                h[y0:y1, x0:x1] = np.maximum(h[y0:y1, x0:x1], np.sqrt(np.clip(1 - d * d, 0, 1)))
    return h

def kratzer(n, anzahl, seed, laenge=0.15, staerke=1.0, breite=1):
    """feine helle Kratzer, periodisch"""
    r = np.random.default_rng(seed); img = np.zeros((n, n), np.float32)
    for _ in range(anzahl):
        x, y = r.random() * n, r.random() * n; w = r.random() * np.pi; l = (0.3 + r.random()) * laenge * n
        x2, y2 = x + np.cos(w) * l, y + np.sin(w) * l; a = (0.3 + 0.7 * r.random()) * staerke
        for ox in (-n, 0, n):
            for oy in (-n, 0, n): cv2.line(img, (int(x + ox), int(y + oy)), (int(x2 + ox), int(y2 + oy)), a, breite, cv2.LINE_AA)
    return img

def schlieren(n, seed, staerke=1.0):
    """senkrechte Schmutzläufe (für Wände)"""
    a = rauschen(n, 3, 4, seed); streifen = cv2.resize(rauschen(n, 6, 3, seed + 1)[:, :1], (n, n), interpolation=cv2.INTER_LINEAR)
    s = weich(np.clip(rauschen(n, 2, 3, seed + 2) * 1.6 - 0.6, 0, 1), 2)
    streifen = np.tile(rauschen(n, 12, 2, seed + 3).mean(0, keepdims=True), (n, 1))
    return np.clip((streifen - 0.45) * 2, 0, 1) * s * staerke

def ao_aus(h, s=6, k=2.5):
    return np.clip(1 - (weich(h, s) - h) * k, 0.35, 1)

def farbe(hexwert):
    return np.array([(hexwert >> 16) & 255, (hexwert >> 8) & 255, hexwert & 255], np.float32) / 255

def mische(a, b, t):
    t = t[..., None] if t.ndim == 2 else t; return a * (1 - t) + b * t

def flaeche(n, c):
    return np.ones((n, n, 3), np.float32) * farbe(c)

def normale(h, staerke):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * staerke; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * staerke
    l = np.sqrt(dx * dx + dy * dy + 1); nm = np.stack([-dx / l, dy / l, 1 / l], -1)
    return ((nm * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)

def speichern(name, albedo, hoehe, staerke, rau, metall, ao=None, q=86):
    n = albedo.shape[0]; ao = ao_aus(hoehe) if ao is None else ao
    Image.fromarray((albedo.clip(0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=q)
    Image.fromarray(normale(hoehe, staerke)).save(f'{OUT}/{name}-n.jpg', quality=q - 4)
    orm = np.stack([ao, np.broadcast_to(rau, (n, n)), np.broadcast_to(metall, (n, n))], -1)
    Image.fromarray((orm.clip(0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}-orm.jpg', quality=q - 8)
    print('geschrieben:', name)


TEX = {}
def textur(f): TEX[f.__name__.replace('_', '-')] = f; return f

# ================= Wände (1024, eine Kachel = 4 m) =================
@textur
def w_schleuse(n=1024):
    """schwere genietete Stahlplatten, Gebrauchsspuren"""
    m, ident, lx, ly, rand = kacheln(n, 2, 4, 0.006, 0.5, 3); p = je_platte(ident, 1)
    pkt = [(((i + 0.5 * (j % 2)) / 2 + 0.02 + k * 0.0575) % 1, (j + o) / 4) for i in range(2) for j in range(4) for k in range(8) for o in (0.06, 0.94)]
    h = 0.6 - m * 0.6 + niete(n, pkt, 0.008) * 0.5 + rauschen(n, 16, 4, 5) * 0.08
    base = mische(flaeche(n, 0x7f878f), flaeche(n, 0x9aa1a8), p) * (0.9 + 0.1 * rauschen(n, 6, 5, 7))[..., None]
    base = mische(base, flaeche(n, 0x3b3f44), m * 0.8); base = mische(base, flaeche(n, 0x55402e), schlieren(n, 11, 0.5))
    base = mische(base, flaeche(n, 0xb7bdc4), niete(n, pkt, 0.008) * 0.8); base += kratzer(n, 160, 12, 0.05, 0.25)[..., None]
    speichern('w-schleuse', base, h, 6, 0.55 - 0.2 * kratzer(n, 80, 13), 0.8)

@textur
def w_gang(n=1024):
    """senkrecht geripptes Wellblech mit Querstoß"""
    u, v = koord(n); rippe = 0.5 + 0.5 * np.cos(u * np.pi * 2 * 20); stoss = np.clip(1 - np.abs(v - 0.5) * 120, 0, 1)
    h = rippe * 0.7 - stoss * 0.8 + rauschen(n, 10, 4, 21) * 0.05
    base = flaeche(n, 0xc4c9cf) * (0.82 + 0.18 * rippe)[..., None]; base = mische(base, flaeche(n, 0x6b7179), stoss)
    base = mische(base, flaeche(n, 0x7a6a55), schlieren(n, 22, 0.35)) * (0.94 + 0.06 * rauschen(n, 4, 5, 23))[..., None]
    speichern('w-gang', base, h, 5, 0.45 + 0.1 * rippe, 0.85)

@textur
def w_atrium(n=1024):
    """große helle Verbundplatten mit Schattenfugen und Lüftungsschlitzen"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.004, 0.0, 5); p = je_platte(ident, 2)
    schlitz = ((ly > 0.78) & (ly < 0.9) & (np.abs(lx - 0.5) < 0.3)) * (0.5 + 0.5 * np.sign(np.sin(lx * np.pi * 2 * 22)))
    h = 0.7 - m * 0.7 - schlitz * 0.4 + rauschen(n, 8, 4, 31) * 0.03
    base = mische(flaeche(n, 0xe7e3da), flaeche(n, 0xd9d4c9), p) * (0.96 + 0.04 * rauschen(n, 3, 5, 32))[..., None]
    base = mische(base, flaeche(n, 0x5d5a55), m * 0.85); base = mische(base, flaeche(n, 0x2a2c30), schlitz * 0.8)
    speichern('w-atrium', base, h, 4, 0.55, 0.05)

@textur
def w_lochblech(n=512):
    """Lochblech (Werners Laden), Raster 25 mm"""
    u, v = koord(n); k = 48; fx, fy = (u * k) % 1 - 0.5, (v * k) % 1 - 0.5; loch = np.clip(1 - (np.sqrt(fx * fx + fy * fy) - 0.2) * 12, 0, 1)
    m, ident, lx, ly, rand = kacheln(n, 1, 2, 0.004, 0, 7)
    h = 0.6 - loch * 0.6 - m * 0.5 + rauschen(n, 12, 4, 41) * 0.04
    base = flaeche(n, 0xbfc4c9) * (0.9 + 0.1 * rauschen(n, 5, 5, 42))[..., None]; base = mische(base, flaeche(n, 0x15171a), loch * 0.9)
    base = mische(base, flaeche(n, 0x5a5f66), m); base += kratzer(n, 120, 43, 0.06, 0.15)[..., None]
    speichern('w-lochblech', base, h, 5, 0.5, 0.9)

@textur
def w_rost(n=1024):
    """geflickte, rostige Stahlplatten (Rumms)"""
    m, ident, lx, ly, rand = kacheln(n, 3, 3, 0.005, 0.33, 9); p = je_platte(ident, 3)
    rost = np.clip(rauschen(n, 5, 6, 51) * 2.2 - 1.15 + (p - 0.5) * 0.4, 0, 1) * (0.6 + 0.4 * rauschen(n, 24, 3, 54))
    pkt = [((i + 0.04) / 3 + (s * (1 / 3 - 0.08)) , (j + t) / 3) for i in range(3) for j in range(3) for s in (0, 1) for t in np.linspace(0.08, 0.92, 6)]
    h = 0.6 - m * 0.6 + niete(n, pkt, 0.006) * 0.4 + rost * 0.15 * rauschen(n, 40, 3, 52)
    base = mische(flaeche(n, 0x6d6862), flaeche(n, 0x8a8580), p); base = mische(base, flaeche(n, 0x6a3c22), rost * 0.75)
    base = mische(base, flaeche(n, 0x8a4f2c), rost * rauschen(n, 30, 3, 53) * 0.4); base = mische(base, flaeche(n, 0x2c2a28), m * 0.8)
    speichern('w-rost', base, h, 6, 0.55 + 0.35 * rost, 0.75 - 0.6 * rost)

@textur
def w_schauraum(n=1024):
    """anthrazitfarbene, gebürstete Paneele mit feinen Goldfugen"""
    m, ident, lx, ly, rand = kacheln(n, 4, 2, 0.003, 0, 11); p = je_platte(ident, 4)
    buerste = weich(np.random.default_rng(61).random((n, n)).astype(np.float32), 0.6); buerste = cv2.blur(np.tile(buerste, (1, 3)), (41, 1))[:, n:2 * n]
    h = 0.6 - m * 0.6 + buerste * 0.04
    base = mische(flaeche(n, 0x2c2f35), flaeche(n, 0x363a41), p) * (0.85 + 0.3 * buerste)[..., None]; base = mische(base, flaeche(n, 0xb08d4a), np.clip(m * 1.4 - 0.2, 0, 1))
    speichern('w-schauraum', base, h, 3, 0.32 + 0.1 * buerste, 0.85)

@textur
def w_akustik(n=1024):
    """gesteppte Akustikpaneele (Leitstelle)"""
    u, v = koord(n); k = 8; a = (u * k + v * k) % 1; b = (u * k - v * k) % 1; naht = np.clip(1 - np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)) * 30, 0, 1)
    kissen = np.sin(a * np.pi) * np.sin(b * np.pi); m, ident, lx, ly, rand = kacheln(n, 1, 1, 0.006, 0, 13)
    stoff = rauschen(n, 128, 2, 71) * 0.5 + 0.5 * (0.5 + 0.5 * np.sin(u * n * 0.9) * np.sin(v * n * 0.9))
    h = kissen * 0.6 - naht * 0.3 - m * 0.4 + stoff * 0.03
    base = flaeche(n, 0x3f4a5c) * (0.8 + 0.25 * kissen)[..., None] * (0.92 + 0.08 * stoff)[..., None]; base = mische(base, flaeche(n, 0x232a35), naht * 0.7)
    speichern('w-akustik', base, h, 5, 0.9, 0.0)

@textur
def w_holz(n=1024):
    """senkrechte Holzlatten (Aussichtsdeck, Café)"""
    u, v = koord(n); latten = 10; idx = np.floor(u * latten); lx = u * latten - idx; p = je_platte(idx, 5)
    maser = np.sin((v * 3 + p * 7) * np.pi * 2 * (6 + p * 4) + rauschen(n, 4, 4, 81) * 9) * 0.5 + 0.5; fuge = np.clip(1 - np.minimum(lx, 1 - lx) * 40, 0, 1)
    h = 0.7 - fuge * 0.7 + maser * 0.05
    holz = mische(flaeche(n, 0x7a4a2a), flaeche(n, 0xa86e3e), maser * 0.6 + p[..., None][..., 0] * 0.4 if False else maser * 0.6 + p * 0.4)
    holz = holz * (0.9 + 0.1 * rauschen(n, 64, 2, 82))[..., None]; holz = mische(holz, flaeche(n, 0x1f140c), fuge)
    speichern('w-holz', holz, h, 4, 0.6 - 0.15 * maser, 0.0)

@textur
def w_stoff(n=1024):
    """weiche Stoffpaneele mit Nähten (Quartier)"""
    m, ident, lx, ly, rand = kacheln(n, 2, 3, 0.008, 0, 15); p = je_platte(ident, 6); u, v = koord(n)
    gewebe = 0.5 + 0.25 * np.sin(u * n * 1.6) + 0.25 * np.sin(v * n * 1.6); polster = np.clip(rand * 2, 0, 1) ** 0.5
    h = polster * 0.6 + gewebe * 0.02
    base = mische(flaeche(n, 0xcdbfa6), flaeche(n, 0xbfae92), p) * (0.9 + 0.08 * gewebe + 0.06 * rauschen(n, 8, 4, 91))[..., None] * (0.7 + 0.3 * polster)[..., None]
    speichern('w-stoff', base, h, 5, 0.95, 0.0)

@textur
def w_hangar(n=1024):
    """Industrie-Wellblech mit Stoßleisten, Nieten und Schmutzläufen"""
    u, v = koord(n); welle = np.abs(((u * 12) % 1) - 0.5) * 2; stoss = np.clip(1 - np.abs((v * 2) % 1 - 0.5) * 2 * 1.0 / 0.04 + 24, 0, 1)
    band = (np.abs(((v * 2) % 1) - 0.5) > 0.47).astype(np.float32); pkt = [((i + 0.5) / 24, (j + 0.03) / 2) for i in range(24) for j in range(2)] + [((i + 0.5) / 24, (j + 0.97) / 2) for i in range(24) for j in range(2)]
    h = welle * 0.6 + band * 0.4 + niete(n, pkt, 0.005) * 0.3 + rauschen(n, 16, 4, 101) * 0.05
    base = flaeche(n, 0xaeb7b3) * (0.85 + 0.15 * welle)[..., None]; base = mische(base, flaeche(n, 0x6f7774), band)
    base = mische(base, flaeche(n, 0x4c4a3f), schlieren(n, 102, 0.6)) * (0.92 + 0.08 * rauschen(n, 3, 5, 103))[..., None]
    speichern('w-hangar', base, h, 5, 0.6, 0.7)

@textur
def w_laminat(n=1024):
    """helle Laminatpaneele mit Zierleiste (Wohnring)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 1, 0.003, 0, 17); p = je_platte(ident, 7); u, v = koord(n)
    leiste = ((np.abs(v - 0.55) < 0.012)).astype(np.float32)
    h = 0.6 - m * 0.5 + leiste * 0.3 + rauschen(n, 6, 4, 111) * 0.02
    base = mische(flaeche(n, 0xd8cfbe), flaeche(n, 0xcbc1ad), p) * (0.95 + 0.05 * rauschen(n, 4, 5, 112))[..., None]
    base = mische(base, flaeche(n, 0x7c6e5a), m * 0.7); base = mische(base, flaeche(n, 0x9aa3ad), leiste)
    speichern('w-laminat', base, h, 3, 0.6, 0.05)

@textur
def w_fliesen(n=1024):
    """weiße Wandfliesen 20 × 20 cm (Krankenstation)"""
    m, ident, lx, ly, rand = kacheln(n, 20, 20, 0.0022, 0, 19); p = je_platte(ident, 8)
    wolbung = np.clip(rand * 3, 0, 1) ** 0.4
    h = wolbung * 0.6 + rauschen(n, 40, 3, 121) * 0.02
    base = mische(flaeche(n, 0xf2f4f6), flaeche(n, 0xe4e9ee), p * 0.6) ; base = mische(base, flaeche(n, 0x9aa5b0), m * 0.85)
    base = mische(base, flaeche(n, 0x8fd8e8), (p > 0.93) * (1 - m) * 0.55)
    speichern('w-fliesen', base, h, 4, 0.18 + 0.6 * m, 0.0)

@textur
def w_beton(n=1024):
    """Betonsteine im Verband (Lager)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 8, 0.012, 0.5, 21); p = je_platte(ident, 9)
    poren = np.clip(rauschen(n, 90, 2, 131) * 2.2 - 1.6, 0, 1); kanten = np.clip(rauschen(n, 30, 3, 132) * 0.6, 0, 1)
    h = 0.7 - m * 0.6 * (0.8 + kanten * 0.4) - poren * 0.2 + rauschen(n, 20, 5, 133) * 0.1
    base = mische(flaeche(n, 0xa9a69f), flaeche(n, 0x9b978e), p) * (0.86 + 0.14 * rauschen(n, 12, 5, 134))[..., None]
    base = mische(base, flaeche(n, 0x6c6962), m * 0.8); base = mische(base, flaeche(n, 0x55524c), poren * 0.6)
    speichern('w-beton', base, h, 6, 0.92, 0.0)

@textur
def w_werkstatt(n=1024):
    """lackierte Stahlwand mit Bohrlöchern, Ölspuren, abgeplatztem Lack"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.005, 0, 23); p = je_platte(ident, 10)
    ab = np.clip(rauschen(n, 10, 6, 141) * 2.4 - 1.65, 0, 1); oel = schlieren(n, 142, 0.8)
    loecher = niete(n, [(0.1 + 0.8 * x, 0.1 + 0.8 * y) for x, y in np.random.default_rng(143).random((30, 2))], 0.004)
    h = 0.6 - m * 0.6 - ab * 0.06 - loecher * 0.4 + rauschen(n, 30, 3, 144) * 0.02
    base = mische(flaeche(n, 0x6f8f86), flaeche(n, 0x66857c), p); base = mische(base, flaeche(n, 0x9aa0a4), ab); base = mische(base, flaeche(n, 0x2f2a22), oel * 0.6)
    base = mische(base, flaeche(n, 0x14171a), loecher); base = mische(base, flaeche(n, 0x2e3438), m * 0.8)
    speichern('w-werkstatt', base, h, 5, 0.6 - 0.25 * ab, 0.25 + 0.6 * ab)

# ================= Böden (1024) =================
@textur
def b_riffel(n=1024):
    """Riffelblech (Tränenblech) – Atrium, Werkstatt"""
    u, v = koord(n); k = 24; cu, cv = (u * k) % 1, (v * k) % 1; zeile = np.floor(v * k) % 2
    a = (cu - 0.5) * np.cos(0.8) + (cv - 0.5) * np.sin(0.8); b = -(cu - 0.5) * np.sin(0.8) + (cv - 0.5) * np.cos(0.8)
    w = np.where(zeile == 0, 0.8, -0.8); a2 = (cu - 0.5) * np.cos(w) + (cv - 0.5) * np.sin(w); b2 = -(cu - 0.5) * np.sin(w) + (cv - 0.5) * np.cos(w)
    traene = np.clip(1 - (a2 * a2 / 0.09 + b2 * b2 / 0.006), 0, 1) ** 0.5
    m, ident, lx, ly, rand = kacheln(n, 1, 1, 0.003, 0, 25)
    abn = rauschen(n, 8, 5, 151); h = traene * 0.5 - m * 0.5 + rauschen(n, 40, 3, 152) * 0.03
    base = flaeche(n, 0x9ba2aa) * (0.85 + 0.2 * traene)[..., None] * (0.9 + 0.12 * abn)[..., None]; base += kratzer(n, 220, 153, 0.05, 0.12)[..., None]
    base = mische(base, flaeche(n, 0x3d4146), m)
    speichern('b-riffel', base, h, 6, 0.42 - 0.12 * traene, 0.9)

@textur
def b_gummi(n=1024):
    """Gummiboden mit runden Noppen (Gang)"""
    u, v = koord(n); k = 20; cu, cv = (u * k) % 1 - 0.5, (v * k) % 1 - 0.5; noppe = np.clip(1 - (np.sqrt(cu * cu + cv * cv) - 0.22) * 14, 0, 1)
    h = noppe * 0.5 + rauschen(n, 60, 2, 161) * 0.03
    base = flaeche(n, 0x2c2f33) * (0.85 + 0.25 * noppe)[..., None] * (0.92 + 0.08 * rauschen(n, 5, 5, 162))[..., None]; base = mische(base, flaeche(n, 0x55585c), weich(np.clip(rauschen(n, 3, 4, 163) - 0.6, 0, 1) * 2, 4) * 0.4)
    speichern('b-gummi', base, h, 4, 0.85, 0.0)

@textur
def b_werkstatt(n=1024):
    """abgenutzter Industrieestrich mit Fugen, Ölflecken und Reifenspuren"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.004, 0, 27); p = je_platte(ident, 11)
    flecken = weich(np.clip(rauschen(n, 4, 5, 171) * 2 - 1.2, 0, 1), 3); u, v = koord(n)
    spur = np.clip(1 - np.abs(((u + 0.03 * np.sin(v * np.pi * 2)) * 2) % 1 - 0.5) * 16, 0, 1) * 0.18 * rauschen(n, 6, 3, 174)
    h = 0.6 - m * 0.6 + rauschen(n, 50, 3, 172) * 0.06
    base = mische(flaeche(n, 0x8d9094), flaeche(n, 0x82858a), p) * (0.86 + 0.14 * rauschen(n, 10, 5, 173))[..., None]
    base = mische(base, flaeche(n, 0x2b2924), flecken * 0.7); base = mische(base, flaeche(n, 0x3a3a3a), spur); base = mische(base, flaeche(n, 0x3d4146), m)
    speichern('b-werkstatt', base, h, 4, 0.75 - 0.4 * flecken, 0.0)

@textur
def b_epoxy(n=1024):
    """glänzender dunkler Showroom-Boden mit Glimmer"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.002, 0, 29); glimmer = (np.random.default_rng(181).random((n, n)) > 0.997).astype(np.float32)
    h = 0.6 - m * 0.5 + rauschen(n, 3, 4, 182) * 0.02
    base = flaeche(n, 0x1d2026) * (0.9 + 0.12 * rauschen(n, 3, 5, 183))[..., None]; base = mische(base, flaeche(n, 0x9aa3b8), glimmer * 0.7); base = mische(base, flaeche(n, 0x0c0d10), m)
    speichern('b-epoxy', base, h, 2, 0.32 + 0.12 * rauschen(n, 4, 4, 184), 0.1)

@textur
def b_teppich(n=1024):
    """Teppichfliesen, abwechselnd verlegt (Leitstelle)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 4, 0.004, 0, 31); p = je_platte(ident, 12); u, v = koord(n)
    flor = rauschen(n, 256, 1, 191) * 0.6 + rauschen(n, 64, 2, 192) * 0.4; richtung = np.where((np.floor(u * 4) + np.floor(v * 4)) % 2 == 0, np.sin(u * n * 0.8), np.sin(v * n * 0.8)) * 0.5 + 0.5
    h = flor * 0.3 + richtung * 0.1 - m * 0.3
    base = mische(flaeche(n, 0x2b3445), flaeche(n, 0x323c4f), p) * (0.75 + 0.3 * flor + 0.1 * richtung)[..., None]
    speichern('b-teppich', base, h, 4, 0.98, 0.0)

@textur
def b_holzdeck(n=1024):
    """Holzdielen mit Fugen und Schraubenköpfen (Aussichtsdeck)"""
    u, v = koord(n); dielen = 8; idx = np.floor(v * dielen); ly = v * dielen - idx; versatz = je_platte(idx, 13); uu = (u + versatz) % 1
    stoss = np.floor(uu * 2); lx = uu * 2 - stoss; p = je_platte(idx * 3 + stoss, 14)
    # Maserung läuft längs der Diele (quer dazu sah der Boden aus der Nähe wellig aus)
    maser = np.sin((ly * (3 + p * 3) + p * 9) * np.pi * 2 + rauschen(n, 3, 3, 201) * 9) * 0.5 + 0.5; maser = maser * 0.7 + 0.3 * rauschen(n, 90, 2, 203)
    fuge = np.clip(1 - np.minimum(ly, 1 - ly) * 50, 0, 1); fuge2 = np.clip(1 - np.minimum(lx, 1 - lx) * 120, 0, 1); fuge = np.maximum(fuge, fuge2)
    h = 0.7 - fuge * 0.7 + maser * 0.02
    holz = mische(flaeche(n, 0x6b4428), flaeche(n, 0x9c6a3f), np.clip(maser * 0.35 + p * 0.6, 0, 1)) * (0.88 + 0.12 * rauschen(n, 80, 2, 202))[..., None]
    holz = mische(holz, flaeche(n, 0x1a120b), fuge)
    speichern('b-holzdeck', holz, h, 1.6, 0.56 - 0.05 * maser, 0.0)

@textur
def b_laminat(n=1024):
    """warmes Laminat in Dielen (Quartier)"""
    u, v = koord(n); dielen = 6; idx = np.floor(u * dielen); lx = u * dielen - idx; vv = (v + je_platte(idx, 15)) % 1; st = np.floor(vv * 1.5); ly = vv * 1.5 - st
    p = je_platte(idx * 5 + st, 16); maser = np.sin((vv * 4 + p * 9) * np.pi * 2 * 2.5 + rauschen(n, 6, 4, 211) * 6) * 0.5 + 0.5
    fuge = np.maximum(np.clip(1 - np.minimum(lx, 1 - lx) * 80, 0, 1), np.clip(1 - np.minimum(ly, 1 - ly) * 160, 0, 1)); h = 0.6 - fuge * 0.5 + maser * 0.03
    holz = mische(flaeche(n, 0x8a6a4c), flaeche(n, 0xb08a62), np.clip(maser * 0.4 + p * 0.6, 0, 1)); holz = mische(holz, flaeche(n, 0x3a2a1a), fuge * 0.8)
    speichern('b-laminat', holz, h, 3, 0.45, 0.0)

@textur
def b_vinyl(n=1024):
    """Vinylfliesen, zwei Grautöne versetzt (Wohnring)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 4, 0.003, 0, 33); u, v = koord(n); schach = (np.floor(u * 4) + np.floor(v * 4)) % 2
    sprenkel = np.clip(rauschen(n, 200, 1, 221) * 3 - 2.2, 0, 1); h = 0.5 - m * 0.4 + rauschen(n, 30, 3, 222) * 0.02
    base = mische(flaeche(n, 0x74797f), flaeche(n, 0x5f646a), schach) * (0.93 + 0.07 * rauschen(n, 6, 5, 223))[..., None]; base = mische(base, flaeche(n, 0xd6d9dc), sprenkel * 0.5)
    base = mische(base, flaeche(n, 0x34373b), m)
    speichern('b-vinyl', base, h, 2, 0.5, 0.0)

@textur
def b_medboden(n=1024):
    """heller Linoleumboden mit Hohlkehle und Leitlinie (Krankenstation)"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.002, 0, 35); u, v = koord(n); linie = (np.abs(v - 0.5) < 0.008).astype(np.float32)
    sprenkel = np.clip(rauschen(n, 160, 1, 231) * 3 - 2.1, 0, 1); h = 0.5 - m * 0.3 + rauschen(n, 20, 3, 232) * 0.015
    base = flaeche(n, 0xd3dde4) * (0.95 + 0.05 * rauschen(n, 5, 5, 233))[..., None]; base = mische(base, flaeche(n, 0x9fb4c2), sprenkel * 0.5); base = mische(base, flaeche(n, 0x38bdf8), linie * 0.8)
    base = mische(base, flaeche(n, 0x93a2ae), m)
    speichern('b-medboden', base, h, 2, 0.35, 0.0)

@textur
def b_beton(n=1024):
    """gegossener Beton mit Rissen und Fugenschnitt (Lager)"""
    m, ident, lx, ly, rand = kacheln(n, 1, 1, 0.003, 0, 37); r = np.random.default_rng(241); riss = np.zeros((n, n), np.float32)
    for _ in range(9):
        x, y = r.random() * n, r.random() * n; w = r.random() * 6.3
        for k in range(40):
            w += (r.random() - 0.5) * 0.9; x2, y2 = x + np.cos(w) * 9, y + np.sin(w) * 9
            for ox in (-n, 0, n):
                for oy in (-n, 0, n): cv2.line(riss, (int(x + ox), int(y + oy)), (int(x2 + ox), int(y2 + oy)), 1.0, 1, cv2.LINE_AA)
            x, y = x2, y2
    h = 0.6 - m * 0.5 - riss * 0.4 + rauschen(n, 40, 4, 242) * 0.08
    base = flaeche(n, 0x9c9a95) * (0.82 + 0.2 * rauschen(n, 8, 6, 243))[..., None]; base = mische(base, flaeche(n, 0x55534f), riss * 0.8); base = mische(base, flaeche(n, 0x6d6b66), m)
    base = mische(base, flaeche(n, 0x4a4740), weich(np.clip(rauschen(n, 3, 4, 244) * 2 - 1.3, 0, 1), 4) * 0.5)
    speichern('b-beton', base, h, 4, 0.9, 0.0)

@textur
def b_stahl(n=1024):
    """schwere Stahlplatten mit Schweißnähten und Rost (Rumms)"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.006, 0.5, 49); p = je_platte(ident, 19); rost = np.clip(rauschen(n, 6, 6, 361) * 2.2 - 1.5, 0, 1); naht = np.clip(1 - rand * 3, 0, 1) * rauschen(n, 150, 2, 362)
    h = 0.6 - m * 0.5 + naht * 0.25 + rauschen(n, 20, 4, 363) * 0.05
    base = mische(flaeche(n, 0x5d6166), flaeche(n, 0x6a6e73), p); base = mische(base, flaeche(n, 0x5e3c26), rost * 0.6); base = mische(base, flaeche(n, 0x8f8578), naht * 0.5); base = mische(base, flaeche(n, 0x2a2b2d), m)
    base += kratzer(n, 200, 364, 0.06, 0.2)[..., None]
    speichern('b-stahl', base, h, 6, 0.55 + 0.3 * rost, 0.85 - 0.6 * rost)

@textur
def b_terrazzo(n=1024):
    """große Terrazzoplatten mit Steinsplittern (Atrium)"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.002, 0, 51); p = je_platte(ident, 20); r = np.random.default_rng(371)
    splitt = np.zeros((n, n, 3), np.float32); maske = np.zeros((n, n), np.float32); farben = [0x6b6f75, 0x9a8f80, 0x3f444b, 0xc9c2b4, 0x7d8a8f]
    for _ in range(2600):
        x, y = r.random() * n, r.random() * n; rad = 1.5 + r.random() ** 3 * 7; c = farbe(farben[r.integers(len(farben))]); pts = []
        for k in range(6): w = k / 6 * 6.283 + r.random() * 0.8; rr = rad * (0.6 + 0.4 * r.random()); pts.append([x + np.cos(w) * rr, y + np.sin(w) * rr])
        poly = np.array(pts, np.int32)
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                q = poly + [ox, oy]
                if q[:, 0].max() < 0 or q[:, 0].min() > n or q[:, 1].max() < 0 or q[:, 1].min() > n: continue
                cv2.fillPoly(splitt, [q], tuple(float(v) for v in c), cv2.LINE_AA); cv2.fillPoly(maske, [q], 1.0, cv2.LINE_AA)
    h = 0.5 - m * 0.4 + rauschen(n, 6, 3, 372) * 0.01
    base = mische(flaeche(n, 0xd9d4ca), flaeche(n, 0xcfcac0), p) * (0.96 + 0.04 * rauschen(n, 4, 5, 373))[..., None]; base = mische(base, splitt, maske * 0.9); base = mische(base, flaeche(n, 0x8f8b84), m)
    speichern('b-terrazzo', base, h, 2, 0.28, 0.0)

# ================= Decke =================
@textur
def d_platten(n=512):
    """Akustik-Deckenplatten im Raster"""
    m, ident, lx, ly, rand = kacheln(n, 2, 2, 0.02, 0, 39); poren = (np.random.default_rng(251).random((n, n)) > 0.985).astype(np.float32)
    h = 0.6 - m * 0.6 - poren * 0.2
    base = flaeche(n, 0x8a9099) * (0.95 + 0.05 * rauschen(n, 6, 4, 252))[..., None]; base = mische(base, flaeche(n, 0x40454c), poren * 0.5); base = mische(base, flaeche(n, 0x2b2f35), m)
    speichern('d-platten', base, h, 3, 0.9, 0.2 + 0.6 * m)

# ================= Objekte (512) =================
@textur
def holz(n=512):
    """Holz mit Maserung (Möbel, Theken)"""
    u, v = koord(n); faser = cv2.blur(np.tile(rauschen(n, 128, 2, 264), (3, 3)), (1, 61))[n:2 * n, n:2 * n]
    maser = np.sin((u * 6 + rauschen(n, 2, 3, 261) * 1.2) * np.pi * 2) * 0.5 + 0.5; maser = np.clip(maser * 0.7 + (faser - 0.5) * 1.6 + 0.15, 0, 1); poren = np.clip(rauschen(n, 128, 1, 262) * 3 - 2, 0, 1)
    h = maser * 0.06 - poren * 0.05
    base = mische(flaeche(n, 0x6e4529), flaeche(n, 0x9a6638), maser * 0.7) * (0.9 + 0.1 * rauschen(n, 32, 3, 263))[..., None]; base = mische(base, flaeche(n, 0x3a2414), poren * 0.4)
    speichern('holz', base, h, 3, 0.5 - 0.1 * maser, 0.0)

@textur
def stoff(n=512):
    """grobes Polstergewebe (Sitze, Sofas)"""
    u, v = koord(n); k = 90; ku, kv = (u * k) % 1, (v * k) % 1; kette = np.sin(ku * np.pi) * ((np.floor(v * k) + np.floor(u * k)) % 2); schuss = np.sin(kv * np.pi) * (1 - (np.floor(v * k) + np.floor(u * k)) % 2)
    h = (kette + schuss) * 0.5 + rauschen(n, 50, 2, 271) * 0.1
    base = flaeche(n, 0xd0d0d0) * (0.75 + 0.25 * (kette + schuss))[..., None] * (0.92 + 0.08 * rauschen(n, 6, 4, 272))[..., None]
    speichern('stoff', base, h, 5, 0.97, 0.0)

@textur
def leder(n=512):
    """genarbtes Leder (Sessel im Schauraum)"""
    zell = rauschen(n, 80, 2, 281); narben = np.clip(1 - np.abs(zell - 0.5) * 14, 0, 1)
    h = -narben * 0.4 + rauschen(n, 6, 3, 282) * 0.1
    base = flaeche(n, 0xd8d8d8) * (0.88 + 0.12 * rauschen(n, 8, 4, 283))[..., None] * (1 - 0.2 * narben)[..., None]
    speichern('leder', base, h, 4, 0.55 + 0.2 * narben, 0.0)

@textur
def robolack(n=512):
    """Roboter- und Drohnenlack mit abgestoßenen Kanten, Paneelfugen, Kratzern"""
    m, ident, lx, ly, rand = kacheln(n, 3, 3, 0.004, 0.3, 41); ab = np.clip(rauschen(n, 14, 6, 291) * 2.6 - 1.9, 0, 1)
    h = 0.6 - m * 0.6 - ab * 0.05 + rauschen(n, 30, 3, 292) * 0.02
    base = flaeche(n, 0xe8e8e8) * (0.93 + 0.07 * rauschen(n, 6, 5, 293))[..., None]; base = mische(base, flaeche(n, 0x6f757c), ab); base = mische(base, flaeche(n, 0x4c5056), m * 0.7)
    base += kratzer(n, 90, 294, 0.04, 0.15)[..., None]
    speichern('robolack', base, h, 4, 0.4 + 0.3 * ab, 0.05 + 0.8 * ab)

@textur
def moebellack(n=1024):
    """Pulverlack auf Möbeln, Theken und Geräten: feine Narbung, ein paar Schrammen und kleine Abplatzer bis zur Grundierung (kein blankes Metall, das spiegelt im Dunkeln schwarz)"""
    narb = rauschen(n, 200, 2, 321); wolke = rauschen(n, 4, 4, 322); ab = np.clip(rauschen(n, 26, 4, 323) * 5 - 4.15, 0, 1); kr = np.clip(kratzer(n, 46, 324, 0.05, 0.5) + kratzer(n, 9, 325, 0.16, 0.6), 0, 1)
    h = narb * 0.10 + weich(wolke, 8) * 0.05 - ab * 0.12 - kr * 0.05
    base = flaeche(n, 0xe6e6e4) * (0.93 + 0.07 * wolke)[..., None]; base = mische(base, flaeche(n, 0x9a9da0), ab * 0.75); base = mische(base, flaeche(n, 0xc3c4c4), kr * 0.55)
    speichern('moebellack', base, h, 3, 0.42 + 0.14 * wolke + 0.2 * ab + 0.12 * kr, 0.0)

@textur
def werkzeug(n=512):
    """Kunststoff-Gehäuse mit feiner Strukturnarbung (Werkzeuge)"""
    narb = rauschen(n, 160, 2, 301); h = narb * 0.2 + rauschen(n, 10, 3, 302) * 0.05
    base = flaeche(n, 0xe4e4e4) * (0.94 + 0.06 * narb)[..., None]; base += kratzer(n, 40, 303, 0.05, 0.12)[..., None]
    speichern('werkzeug', base, h, 3, 0.55 + 0.1 * narb, 0.0)

@textur
def gummi(n=512):
    """gerändelter Gummigriff"""
    u, v = koord(n); k = 40; a = np.abs(((u + v) * k) % 1 - 0.5); b = np.abs(((u - v) * k) % 1 - 0.5); rand = np.minimum(a, b)
    h = np.clip(rand * 4, 0, 1); base = flaeche(n, 0x26282b) * (0.8 + 0.3 * h)[..., None]
    speichern('gummi', base, h, 5, 0.9, 0.0)

@textur
def wrack(n=512):
    """verbrannter, verbeulter Wrack-Rumpf mit Rußspuren"""
    m, ident, lx, ly, rand = kacheln(n, 3, 2, 0.006, 0.4, 43); russ = np.clip(rauschen(n, 5, 6, 311) * 2 - 0.8, 0, 1); beule = weich(rauschen(n, 6, 3, 312), 6)
    ab = np.clip(rauschen(n, 16, 5, 313) * 2.4 - 1.6, 0, 1)
    h = beule * 0.5 - m * 0.4 + rauschen(n, 40, 3, 314) * 0.05
    base = flaeche(n, 0xdedcd6) * (0.9 + 0.1 * rauschen(n, 8, 4, 315))[..., None]; base = mische(base, flaeche(n, 0x8a8f96), ab); base = mische(base, flaeche(n, 0x1d1b19), russ * 0.85)
    base = mische(base, flaeche(n, 0x3d3a37), m * 0.7); base += kratzer(n, 70, 316, 0.06, 0.18)[..., None]
    speichern('wrack', base, h, 5, 0.6 + 0.3 * russ, 0.2 + 0.6 * ab)

@textur
def rumpf_b1(n=1024):
    """B1: schwere Panzerplatten mit Schweißnähten"""
    m, ident, lx, ly, rand = kacheln(n, 3, 4, 0.005, 0.5, 45); p = je_platte(ident, 17); naht = np.clip(1 - rand * 4, 0, 1) * rauschen(n, 120, 2, 321)
    h = 0.6 - m * 0.4 + naht * 0.2 + rauschen(n, 10, 4, 322) * 0.06
    base = mische(flaeche(n, 0xd7d6d0), flaeche(n, 0xc8c7c0), p); base = mische(base, flaeche(n, 0x5b5f64), m * 0.8); base = mische(base, flaeche(n, 0x8a7a66), naht * 0.4)
    base = mische(base, flaeche(n, 0x4b4740), schlieren(n, 323, 0.4)); base += kratzer(n, 120, 324, 0.05, 0.15)[..., None]
    speichern('rumpf-b1', base, h, 6, 0.55, 0.3)

@textur
def rumpf_mf40(n=1024):
    """MF-40: verschmutzte Industrie-Außenhaut mit Laufspuren"""
    m, ident, lx, ly, rand = kacheln(n, 2, 3, 0.004, 0.25, 47); p = je_platte(ident, 18); dreck = schlieren(n, 331, 0.9) + weich(np.clip(rauschen(n, 4, 5, 332) * 2 - 1.1, 0, 1), 3) * 0.5
    pkt = [((i + 0.5) / 16, (j + 0.02) / 3) for i in range(16) for j in range(3)]
    h = 0.6 - m * 0.5 + niete(n, pkt, 0.005) * 0.3 + rauschen(n, 20, 4, 333) * 0.05
    base = mische(flaeche(n, 0xc9c8c1), flaeche(n, 0xb9b8b0), p); base = mische(base, flaeche(n, 0x4e4a40), np.clip(dreck, 0, 1) * 0.7); base = mische(base, flaeche(n, 0x55595e), m * 0.8)
    speichern('rumpf-mf40', base, h, 5, 0.7, 0.25)

@textur
def bauteil(n=512):
    """Eigenbau-Modul: Platte mit Eckbolzen und Wartungsklappe"""
    u, v = koord(n); rand = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); fase = np.clip(rand * 30, 0, 1)
    klappe = ((np.abs(u - 0.5) < 0.18) & (np.abs(v - 0.55) < 0.12)).astype(np.float32); kl_rand = np.clip(1 - np.abs(np.maximum(np.abs(u - 0.5) / 0.18, np.abs(v - 0.55) / 0.12) - 1) * 60, 0, 1)
    bolzen = niete(n, [(0.07, 0.07), (0.93, 0.07), (0.07, 0.93), (0.93, 0.93)], 0.03)
    h = fase * 0.6 - kl_rand * 0.3 + bolzen * 0.4 + rauschen(n, 20, 3, 341) * 0.03
    base = flaeche(n, 0xe6e6e2) * (0.9 + 0.1 * rauschen(n, 6, 4, 342))[..., None]; base = mische(base, flaeche(n, 0x3c4045), 1 - fase); base = mische(base, flaeche(n, 0x2b2f34), kl_rand * 0.8)
    base = mische(base, flaeche(n, 0x9aa0a6), bolzen); base += kratzer(n, 40, 343, 0.06, 0.12)[..., None]
    speichern('bauteil', base, h, 5, 0.5, 0.25)

@textur
def mli(n=512):
    """gesteppte Isolierdecke (MLI) für die Außenhaut der Station"""
    u, v = koord(n); k = 6; a, b = (u * k) % 1, (v * k) % 1; naht = np.clip(1 - np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)) * 25, 0, 1)
    knitter = weich(rauschen(n, 40, 3, 351), 1); kissen = np.sin(a * np.pi) * np.sin(b * np.pi)
    h = kissen * 0.5 + knitter * 0.2 - naht * 0.3
    base = flaeche(n, 0xe6e8ea) * (0.82 + 0.15 * kissen + 0.1 * knitter)[..., None]; base = mische(base, flaeche(n, 0x8f959c), naht * 0.6)
    speichern('mli', base, h, 5, 0.6 - 0.25 * knitter, 0.5)


# ================= Teil 3 (T3-7): Innen-Look im Stil von Port Olisar / Star Citizen =================
@textur
def w_olisar(n=1024):
    """helle Verbundpaneele 2 × 1,33 m mit Fasenkanten, schmalen Schattenfugen, Wartungsklappen und Lüftungsgittern (eine Kachel = 4 m)"""
    olisar_wand('w-olisar', n, 0xeceae4, 0xdcdad3, 0xc9c7c0, 0x34373c, 0x55595f, 0xa9a7a1, 0.42, 0.12)

@textur
def w_olisar_d(n=1024):
    """dieselben Paneele dunkel und metallisch – Werkstatt, Lager, Maschinenraum, Schleusen"""
    olisar_wand('w-olisar-d', n, 0x6a7078, 0x5c6168, 0x4b5057, 0x1c1e21, 0x8a9098, 0x7c828a, 0.5, 0.55)

def olisar_wand(name, n, hell, mittel, kante, fuge, klappe_c, rille_c, rau, metall):
    m, ident, lx, ly, rand = kacheln(n, 2, 3, 0.0035, 0.0, 41); p = je_platte(ident, 7); q = je_platte(ident, 9)
    fase = np.clip(rand * 6, 0, 1)                                                  # Paneelkante fällt zur Fuge hin ab
    klappe = ((q > 0.72) & (np.abs(lx - 0.5) < 0.16) & (np.abs(ly - 0.55) < 0.12)).astype(np.float32)
    kr = ((q > 0.72) & (np.abs(np.abs(lx - 0.5) - 0.16) < 0.006) & (np.abs(ly - 0.55) < 0.12)) | ((q > 0.72) & (np.abs(np.abs(ly - 0.55) - 0.12) < 0.008) & (np.abs(lx - 0.5) < 0.16))
    gitter = ((q < 0.12) & (np.abs(lx - 0.5) < 0.28) & (ly > 0.78) & (ly < 0.88)) * (0.5 + 0.5 * np.sign(np.sin(lx * np.pi * 2 * 40)))
    rille = ((np.abs(ly - 0.18) < 0.004) | (np.abs(ly - 0.82) < 0.004)) & (p > 0.5)
    h = fase * 0.8 - m * 0.4 - kr * 0.3 - gitter * 0.35 - rille * 0.15 + rauschen(n, 10, 4, 42) * 0.02
    base = mische(flaeche(n, hell), flaeche(n, mittel), p * 0.8) * (0.97 + 0.03 * rauschen(n, 4, 5, 43))[..., None]
    base = mische(base, flaeche(n, kante), (1 - fase) * 0.6); base = mische(base, flaeche(n, fuge), m * 0.9)
    base = mische(base, flaeche(n, klappe_c), kr.astype(np.float32) * 0.9); base = mische(base, flaeche(n, 0x2a2d31), gitter * 0.85); base = mische(base, flaeche(n, rille_c), rille.astype(np.float32) * 0.7)
    base = mische(base, flaeche(n, 0x8a8478), schlieren(n, 44, 0.12 if metall < 0.3 else 0.3))
    if metall >= 0.3: base += kratzer(n, 140, 46, 0.05, 0.18)[..., None]
    speichern(name, base, h, 5, rau + 0.08 * rauschen(n, 6, 4, 45), metall)

@textur
def d_olisar(n=1024):
    """Deckenkassetten 1 × 1 m, mittelgrau, jede vierte mit Lochblech (eine Kachel = 4 m)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 4, 0.006, 0.0, 51); p = je_platte(ident, 3); u, v = koord(n)
    loch = ((p > 0.75) & ((np.sin(u * np.pi * 2 * 160) > 0.6) & (np.sin(v * np.pi * 2 * 160) > 0.6))).astype(np.float32)
    h = np.clip(rand * 4, 0, 1) * 0.7 - m * 0.5 - loch * 0.3
    base = mische(flaeche(n, 0x9aa0a6), flaeche(n, 0x8c9298), p) * (0.95 + 0.05 * rauschen(n, 5, 4, 52))[..., None]
    base = mische(base, flaeche(n, 0x2b2e33), m * 0.9); base = mische(base, flaeche(n, 0x3a3e44), loch * 0.8)
    speichern('d-olisar', base, h, 4, 0.6, 0.2)

@textur
def b_olisar(n=1024):
    """Boden: Graphitplatten 1 × 1 m mit hellen Einlagen alle 2 m und feiner Rutschstruktur (eine Kachel = 4 m)"""
    m, ident, lx, ly, rand = kacheln(n, 4, 4, 0.003, 0.0, 61); p = je_platte(ident, 5); u, v = koord(n)
    band = (((np.abs((u * 2) % 1 - 0.5) > 0.493) | (np.abs((v * 2) % 1 - 0.5) > 0.493))).astype(np.float32)
    korn = (np.sin(u * np.pi * 2 * 220) * np.sin(v * np.pi * 2 * 220) > 0.7).astype(np.float32) * (p > 0.4)
    h = 0.6 - m * 0.6 + korn * 0.12 - band * 0.2 + rauschen(n, 14, 4, 62) * 0.03
    base = mische(flaeche(n, 0x34383d), flaeche(n, 0x2c3035), p) * (0.94 + 0.06 * rauschen(n, 5, 5, 63))[..., None]
    base = mische(base, flaeche(n, 0x15171a), m * 0.9); base = mische(base, flaeche(n, 0xb9bdc2), band * 0.85)
    base += kratzer(n, 220, 64, 0.04, 0.12)[..., None]
    speichern('b-olisar', base, h, 4, 0.38 + 0.15 * rauschen(n, 6, 4, 65), 0.35)


if __name__ == '__main__':
    namen = sys.argv[1:] or list(TEX)
    for name in namen: TEX[name]()
