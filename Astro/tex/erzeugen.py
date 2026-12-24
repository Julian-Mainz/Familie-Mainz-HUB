#!/usr/bin/env python3
# Astro räumt auf – erzeugt die Oberflächen-Texturen (nahtlos kachelbar) für Schrott, Station, Drohnen und Werkzeuge.
# Je Material: <name>.jpg (Farbe), <name>-n.jpg (Normalen), <name>-orm.jpg (R = Verdeckung, G = Rauheit, B = Metall).
# Aufruf: python3 erzeugen.py   (braucht numpy und Pillow)
import numpy as np
from PIL import Image
import os

OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20261214)


def tile_noise(n, scale, octaves=5, seed=0, persistence=0.5):
    """Nahtloses Wert-Rauschen (periodisch), Ergebnis 0..1"""
    r = np.random.default_rng(seed)
    out = np.zeros((n, n), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        g = int(scale * 2 ** o)
        grid = r.random((g, g)).astype(np.float32)
        # bikubisch-ähnlich glatt interpolieren, periodisch
        x = np.arange(n) * g / n
        i0 = np.floor(x).astype(int) % g
        i1 = (i0 + 1) % g
        f = x - np.floor(x)
        f = f * f * (3 - 2 * f)
        a = grid[i0][:, i0] * (1 - f)[None, :] + grid[i0][:, i1] * f[None, :]
        b = grid[i1][:, i0] * (1 - f)[None, :] + grid[i1][:, i1] * f[None, :]
        layer = a * (1 - f)[:, None] + b * f[:, None]
        out += layer * amp
        total += amp
        amp *= persistence
    return out / total


def blur(a, k=1):
    """Periodische Weichzeichnung (Box, mehrfach)"""
    for _ in range(k):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


def normal_from_height(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    nz = np.ones_like(h)
    l = np.sqrt(dx * dx + dy * dy + nz * nz)
    n = np.stack([-dx / l, dy / l, nz / l], -1)      # OpenGL-Normalen (grün nach oben)
    return ((n * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)


def save(name, albedo, height, strength, rough, metal, ao=None, q=90):
    n = albedo.shape[0]
    Image.fromarray((albedo.clip(0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=q, optimize=True)
    Image.fromarray(normal_from_height(height, strength)).save(f'{OUT}/{name}-n.jpg', quality=q, optimize=True)
    if ao is None:
        ao = np.ones((n, n), np.float32)
    orm = np.stack([ao, rough, metal], -1)
    Image.fromarray((orm.clip(0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}-orm.jpg', quality=q, optimize=True)
    print('geschrieben:', name)


def gray3(g):
    return np.stack([g, g, g], -1)


# ---------- 1. Gebürstetes Metall (Schrauben, Rahmen, Gitter, Werkzeuge) ----------
def metall(n=512):
    streak = tile_noise(n, 2, 3, 1)
    lines = np.repeat(rng.random((n, 1)).astype(np.float32), n, 1)            # horizontale Bürstspuren
    lines = blur(np.roll(lines, 0, 0), 1)
    fine = tile_noise(n, 64, 2, 2)
    h = lines * 0.6 + fine * 0.4
    base = 0.62 + (streak - 0.5) * 0.12 + (lines - 0.5) * 0.08
    spots = (tile_noise(n, 8, 4, 3) > 0.68).astype(np.float32) * tile_noise(n, 32, 3, 4)     # Flecken, Anlauffarben
    base -= spots * 0.15
    albedo = gray3(base)
    albedo[..., 2] += 0.02
    rough = 0.3 + streak * 0.2 + spots * 0.25 + (lines - 0.5) * 0.08
    metal = np.ones((n, n), np.float32)
    save('metall', albedo, h, 1.5, rough, metal)


# ---------- 2. Lackiertes Blech (Schrott-Bleche, Hüllenteile) ----------
def lack(n=1024):
    a = np.ones((n, n), np.float32)
    h = tile_noise(n, 3, 4, 10) * 0.8                                     # Dellen
    # Plattenfugen alle 1/4
    y, x = np.mgrid[0:n, 0:n]
    seam = np.minimum(np.abs(((x % (n // 4)) - 0.5)), np.abs(((y % (n // 2)) - 0.5)))
    seam_mask = (seam < 2.5).astype(np.float32)
    h -= seam_mask * 0.6
    # Nieten entlang der Fugen
    riv = np.zeros((n, n), np.float32)
    step = n // 32
    for cx in range(n // 8, n, n // 4):
        for cy in range(step // 2, n, step):
            for dx in (-10, 10):
                xx, yy = (cx + dx - n // 8) % n, cy
                d = np.hypot(x - xx, y - yy)
                riv = np.maximum(riv, np.clip(1 - d / 5, 0, 1))
    h += riv * 0.9
    # Kratzer (Metall darunter)
    scr = np.zeros((n, n), np.float32)
    for _ in range(160):
        x0, y0, ang, ln = rng.random() * n, rng.random() * n, rng.random() * np.pi, 20 + rng.random() * 140
        t = np.linspace(0, 1, int(ln))
        xs = ((x0 + np.cos(ang) * ln * t) % n).astype(int)
        ys = ((y0 + np.sin(ang) * ln * t) % n).astype(int)
        scr[ys, xs] = 1
    scr = np.clip(blur(scr, 1) * 3, 0, 1)
    chip = (tile_noise(n, 12, 5, 11) > 0.72).astype(np.float32)          # abgeplatzter Lack
    bare = np.clip(scr + chip, 0, 1)
    dirt = tile_noise(n, 4, 5, 12)
    burn = np.clip((tile_noise(n, 2, 4, 13) - 0.55) * 3, 0, 1)            # Brandspuren vom Wiedereintritt
    paint = 0.88 - dirt * 0.12 - burn * 0.45 - seam_mask * 0.25
    metalc = 0.55 + tile_noise(n, 64, 2, 14) * 0.1
    g = paint * (1 - bare) + metalc * bare
    albedo = gray3(g)
    albedo[..., 0] += burn * 0.05; albedo[..., 2] -= burn * 0.06
    rough = (0.62 + dirt * 0.15 + burn * 0.2) * (1 - bare) + 0.3 * bare
    metal = bare * 1.0
    ao = 1 - seam_mask * 0.4 - blur(seam_mask, 3) * 0.3
    save('lack', albedo, h, 2.5, rough, metal, ao)


# ---------- 3. Isolierfolie (MLI, zerknittert, gold oder silber über die Instanzfarbe) ----------
def folie(n=512):
    # Knitterfalten: Voronoi-Kanten + Rauschen
    pts = rng.random((90, 2)) * n
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    d1 = np.full((n, n), 1e9, np.float32); d2 = np.full((n, n), 1e9, np.float32)
    for px, py in pts:
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d = np.hypot(x - px - ox, y - py - oy)
                d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    edge = np.clip((d2 - d1) / 18, 0, 1)
    h = edge * 0.7 + tile_noise(n, 16, 4, 21) * 0.5
    shade = 0.78 + (tile_noise(n, 6, 3, 22) - 0.5) * 0.3
    albedo = gray3(shade)
    rough = 0.12 + (1 - edge) * 0.25 + tile_noise(n, 32, 2, 23) * 0.1
    metal = np.ones((n, n), np.float32)
    save('folie', albedo, h, 6.0, rough, metal)


# ---------- 4. Solarzellen ----------
def solar(n=1024):
    y, x = np.mgrid[0:n, 0:n]
    cell = n // 8
    cx, cy = x % cell, y % cell
    gap = ((cx < 4) | (cy < 4)).astype(np.float32)
    crys = tile_noise(n, 40, 2, 31)                                        # polykristallin
    finger = (((cy - 4) % (cell // 16)) < 1).astype(np.float32) * (1 - gap)
    bus = ((np.abs(cx - cell * 0.33) < 2) | (np.abs(cx - cell * 0.66) < 2)).astype(np.float32) * (1 - gap)
    blue = np.stack([0.04 + crys * 0.05, 0.08 + crys * 0.08, 0.22 + crys * 0.14], -1)
    silver = np.ones((n, n, 3), np.float32) * 0.75
    back = np.ones((n, n, 3), np.float32) * np.array([0.82, 0.82, 0.8])
    albedo = blue * (1 - gap)[..., None] + back * gap[..., None]
    met = np.clip(finger * 0.6 + bus, 0, 1)
    albedo = albedo * (1 - met)[..., None] + silver * met[..., None]
    crack = (tile_noise(n, 10, 5, 32) > 0.8).astype(np.float32) * (1 - gap)   # gesprungene Zellen
    albedo = albedo * (1 - crack * 0.25)[..., None]
    h = -gap * 0.6 + bus * 0.3 + finger * 0.1 + crack * 0.2
    rough = 0.08 + crys * 0.06 + gap * 0.7 + bus * 0.2
    metal = met * 0.9 + (1 - gap) * (1 - met) * 0.15
    save('solar', albedo, h, 2.0, rough, metal)


# ---------- 5. Kabelisolierung (über Instanzfarbe eingefärbt) ----------
def kabel(n=256):
    y, x = np.mgrid[0:n, 0:n]
    ridge = (np.sin(y / n * np.pi * 2 * 24) * 0.5 + 0.5).astype(np.float32)
    h = ridge * 0.4 + tile_noise(n, 16, 3, 41) * 0.4
    albedo = gray3(0.85 - tile_noise(n, 8, 3, 42) * 0.15)
    rough = 0.45 + tile_noise(n, 16, 3, 43) * 0.2
    save('kabel', albedo, h, 1.5, rough, np.zeros((n, n), np.float32))


# ---------- 6. Stationshaut (weiße Schutzdecken mit Steppnähten, wie an echten Modulen) ----------
def haut(n=1024):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    q = n / 8
    u, v = (x % q) / q, (y % q) / q
    pillow = np.sin(u * np.pi) * np.sin(v * np.pi)                        # gesteppte Kissen
    seam = ((u < 0.02) | (v < 0.02)).astype(np.float32)
    stitch = (((x + y) % 10) < 2).astype(np.float32) * blur(seam, 2) * 2
    dirt = tile_noise(n, 4, 5, 51)
    big = ((x % (n / 2) < 3) | (y % (n / 2) < 3)).astype(np.float32)      # Plattengrenzen
    h = pillow * 0.8 - seam * 0.4 - big * 0.5 + tile_noise(n, 32, 2, 52) * 0.15
    g = 0.86 - dirt * 0.1 - seam * 0.12 - big * 0.25 + stitch * 0.04
    albedo = gray3(g); albedo[..., 2] -= 0.02; albedo[..., 0] += 0.01
    rough = 0.82 + dirt * 0.1
    ao = 0.9 + pillow * 0.1 - seam * 0.25
    save('haut', albedo, h, 3.0, rough, np.zeros((n, n), np.float32), ao)


# ---------- 7. Kühler (weiße Lamellen) ----------
def kuehler(n=512):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    rib = (np.abs(((x % (n / 16)) / (n / 16)) - 0.5) * 2)
    h = (1 - rib) * 0.6 + tile_noise(n, 8, 3, 61) * 0.2
    albedo = gray3(0.9 - tile_noise(n, 4, 4, 62) * 0.08 - rib * 0.05)
    rough = 0.55 + tile_noise(n, 16, 3, 63) * 0.1
    save('kuehler', albedo, h, 2.0, rough, np.zeros((n, n), np.float32))


# ---------- 8. Netz für den Kescher (Transparenz) ----------
def netz(n=256):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    k = n / 8
    a = np.minimum(np.abs(((x + y) % k) - k / 2), np.abs(((x - y) % k) - k / 2))
    m = (a > k / 2 - 3).astype(np.float32)
    Image.fromarray((m * 255).astype(np.uint8)).save(f'{OUT}/netz.png', optimize=True)
    print('geschrieben: netz')


# ---------- 9. Warnstreifen (Recycler, Hangar) ----------
def warn(n=256):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    s = (((x + y) % (n / 2)) < n / 4).astype(np.float32)
    wear = tile_noise(n, 8, 4, 71)
    yellow = np.stack([0.95, 0.75, 0.08]) * np.ones((n, n, 3))
    black = np.ones((n, n, 3)) * 0.06
    alb = yellow * s[..., None] + black * (1 - s)[..., None]
    alb = alb * (0.85 + wear[..., None] * 0.15)
    save('warn', alb, wear * 0.3, 1.0, 0.6 + wear * 0.2, np.zeros((n, n), np.float32))


# ---------- 10. Bodenplatten (Station innen): Riffelblech-Kacheln mit Fugen und Abrieb ----------
def boden(n=1024):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    t = n / 4
    u, v = (x % t) / t, (y % t) / t
    seam = ((u < 0.012) | (v < 0.012) | (u > 0.988) | (v > 0.988)).astype(np.float32)
    k = n / 64
    a = ((x + y) % (k * 2)) < k * 0.35
    b = ((x - y) % (k * 2)) < k * 0.35
    dots = (((np.floor(x / k) + np.floor(y / k)) % 2) == 0)
    diamond = np.where(dots, a, b).astype(np.float32)
    wear = tile_noise(n, 6, 5, 81)
    walk = np.clip((tile_noise(n, 2, 3, 82) - 0.45) * 3, 0, 1)                # abgelaufene Wege
    h = diamond * 0.5 * (1 - walk * 0.6) - seam * 0.8 + tile_noise(n, 32, 2, 83) * 0.1
    g = 0.24 + wear * 0.08 + walk * 0.1 - seam * 0.12 + diamond * 0.04
    albedo = gray3(g); albedo[..., 2] += 0.015
    rough = 0.55 - walk * 0.25 + wear * 0.1 + seam * 0.3
    metal = np.clip(0.75 - seam, 0, 1)
    ao = 1 - seam * 0.5
    save('boden', albedo, h, 2.0, rough, metal, ao)


# ---------- 11. Wandpaneele (Station innen) ----------
def wand(n=1024):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    pw, ph = n / 2, n / 4
    u, v = (x % pw) / pw, (y % ph) / ph
    seam = ((u < 0.006) | (v < 0.012)).astype(np.float32)
    inset = ((u > 0.08) & (u < 0.92) & (v > 0.18) & (v < 0.82)).astype(np.float32)
    edge = blur(inset, 3)
    vent = ((u > 0.7) & (u < 0.86) & (v > 0.3) & (v < 0.7) & ((y % 8) < 3)).astype(np.float32)
    dirt = tile_noise(n, 4, 5, 91)
    h = edge * 0.5 - seam * 0.8 - vent * 0.6 + tile_noise(n, 48, 2, 92) * 0.08
    g = 0.62 - dirt * 0.1 - seam * 0.3 - vent * 0.35 + (edge - inset) * 0.05
    albedo = gray3(g)
    rough = 0.5 + dirt * 0.2 + seam * 0.3
    metal = np.full((n, n), 0.15, np.float32)
    ao = 1 - seam * 0.5 - vent * 0.4
    save('wand', albedo, h, 2.5, rough, metal, ao)


# ---------- Hilfen für Paneele ----------
def panel_layer(n, rects, bevel_px=6):
    """rects: Liste (x0, y0, x1, y1) in Pixeln. Ergebnis: Höhe (Fase zum Rand), Nut-Maske, Kantenmaske, Index je Pixel"""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    h = np.zeros((n, n), np.float32); seam = np.ones((n, n), np.float32); edge = np.zeros((n, n), np.float32); idx = np.full((n, n), -1, np.int32)
    for i, (x0, y0, x1, y1) in enumerate(rects):
        inside = (x >= x0 + 2) & (x < x1 - 2) & (y >= y0 + 2) & (y < y1 - 2)
        d = np.minimum(np.minimum(x - x0, x1 - 1 - x), np.minimum(y - y0, y1 - 1 - y))
        b = np.clip(d / bevel_px, 0, 1)
        h = np.where(inside, b, h); seam = np.where(inside, 0, seam); idx = np.where(inside, i, idx)
        edge = np.where(inside & (d < bevel_px * 1.6), 1, edge)
    return h, seam, edge, idx


def bolts(n, pts, r=5):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); out = np.zeros((n, n), np.float32)
    for (px, py) in pts:
        d = np.sqrt((x - px) ** 2 + (y - py) ** 2); out = np.maximum(out, np.clip(1 - d / r, 0, 1) ** 0.5)
    return out


def streaks(n, src, seed, length=120):
    """Schmutzläufer: von Kanten (src=1) nach unten auslaufend"""
    r = np.random.default_rng(seed); col = r.random(n).astype(np.float32) ** 3
    out = np.zeros((n, n), np.float32); cur = np.zeros(n, np.float32)
    for yy in range(n):
        cur = np.maximum(cur * (1 - 1.0 / length), src[yy] * col)
        out[yy] = cur
    return blur(out, 2)


# ---------- 12. Wandpaneele wie in großen Raumstationen (Kachel = 4 × 4 m, unten = Boden) ----------
def paneel(n=1024):
    M = n / 4                                         # Pixel je Meter
    Y = lambda m: int(round(n - m * M))               # Höhe in Metern → Bildzeile
    rects = []
    xs_main = [0, 1, 2, 3.2, 4]                        # Hauptfelder (1,35 – 2,9 m)
    for a, b in zip(xs_main[:-1], xs_main[1:]): rects.append((a * M, Y(2.9), b * M, Y(1.35)))
    for a, b in [(0, 2), (2, 4)]: rects.append((a * M, Y(1.3), b * M, Y(0)))           # unten (meist unter dem Sockel)
    for a, b in [(0, 1.2), (1.2, 2.8), (2.8, 4)]: rects.append((a * M, Y(4), b * M, Y(3.25)))   # oben
    h, seam, edge, idx = panel_layer(n, rects, 7)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    # Lüftungsband 2,95 – 3,2 m mit Lamellen
    band = (y >= Y(3.2)) & (y < Y(2.95))
    lam = band & (((y - Y(3.2)) % 9) < 4) & ((x % (M * 2)) > M * 0.15) & ((x % (M * 2)) < M * 1.85)
    h = np.where(band, 0.35, h) - lam * 0.5; seam = np.where(band, 0, seam)
    # eingelassene Innenfelder auf manchen Hauptfeldern
    inset = np.zeros((n, n), np.float32)
    for i in [1, 3]:
        x0, y0, x1, y1 = rects[i]; m = (x > x0 + M * 0.12) & (x < x1 - M * 0.12) & (y > y0 + M * 0.15) & (y < y1 - M * 0.15)
        inset = np.maximum(inset, m)
    inset_edge = blur(inset.astype(np.float32), 2)
    h = h - inset_edge * 0.25
    # Schrauben an den Ecken
    pts = []
    for (x0, y0, x1, y1) in rects:
        for (px, py) in [(x0 + 14, y0 + 14), (x1 - 14, y0 + 14), (x0 + 14, y1 - 14), (x1 - 14, y1 - 14)]: pts.append((px, py))
    bl = bolts(n, pts, 5)
    h = h + bl * 0.4
    # Beschriftungsschilder (dunkle Plättchen mit hellen Strichen)
    lab = np.zeros((n, n), np.float32); txt = np.zeros((n, n), np.float32)
    for (lx, ly, lw, lh) in [(0.15, 2.65, 0.32, 0.12), (2.15, 2.65, 0.45, 0.1), (3.3, 3.85, 0.3, 0.1), (1.35, 1.95, 0.18, 0.18)]:
        x0, x1, y0, y1 = lx * M, (lx + lw) * M, Y(ly), Y(ly - lh)
        m = (x >= x0) & (x < x1) & (y >= y0) & (y < y1); lab = np.maximum(lab, m)
        t = m & (((y - y0) % 7) < 2) & ((x - x0) > 4) & ((x - x0) < (x1 - x0) * (0.4 + 0.5 * ((y - y0) % 13 < 7))); txt = np.maximum(txt, t)
    # Schmutz, Läufer unter Kanten, Abrieb an Kanten
    dirt = tile_noise(n, 3, 5, 201); fine = tile_noise(n, 40, 3, 202)
    srcs = np.zeros((n, n), np.float32); srcs[np.roll(seam, -2, 0) > 0.5] = 1
    st = streaks(n, srcs * (dirt > 0.45), 203, 90)
    worn = edge * (tile_noise(n, 24, 3, 204) > 0.62)
    low = np.clip((y / n - 0.55) * 2.2, 0, 1)            # unten etwas schmutziger
    # Farbe je Feld leicht anders
    var = np.zeros((n, n), np.float32); r = np.random.default_rng(205)
    for i in range(len(rects)): var = np.where(idx == i, r.uniform(-0.04, 0.04), var)
    g = 0.74 + var + fine * 0.05 - dirt * 0.08 - st * 0.18 - low * 0.05 - seam * 0.45 - band * 0.25 - lam * 0.2
    g = g - bl * 0.12
    g = np.where(lab > 0, 0.16 + txt * 0.55, g)
    albedo = gray3(g); albedo[..., 0] += 0.01; albedo[..., 2] -= 0.01
    albedo = np.where(worn[..., None] > 0, albedo * 0.6 + 0.28, albedo)
    rough = 0.42 + dirt * 0.18 + st * 0.2 + seam * 0.4 - worn * 0.15 + lab * 0.1
    metal = 0.08 + worn * 0.75 + bl * 0.6 + band * 0.4
    ao = 1 - seam * 0.6 - lam * 0.4 - (1 - np.clip(h, 0, 1)) * 0.1
    save('paneel', albedo, h + fine * 0.05, 3.0, rough, metal, ao)


# ---------- 13. Sockel (Tritt- und Stoßschutz unten an der Wand, Kachel 2 × 2 m) ----------
def sockel(n=512):
    M = n / 2; y, x = np.mgrid[0:n, 0:n].astype(np.float32); hm = (n - y) / M     # Höhe in m
    ribs = (hm > 0.32) & (hm < 1.0) & (((hm - 0.32) * 100 % 12) < 3)
    rubber = hm < 0.12
    seam = ((x % M) < 3) | (np.abs(hm - 0.3) < 0.008) | (np.abs(hm - 1.04) < 0.01)
    scuff = (tile_noise(n, 30, 3, 211) > 0.7) & (hm < 0.6)
    scr = np.zeros((n, n), np.float32); r = np.random.default_rng(212)
    for _ in range(70):
        x0, y0, L, a = r.uniform(0, n), r.uniform(n * 0.55, n), r.uniform(10, 60), r.uniform(-0.3, 0.3)
        t = np.linspace(0, 1, 80); xx = ((x0 + np.cos(a) * L * t) % n).astype(int); yy = np.clip(y0 + np.sin(a) * L * t, 0, n - 1).astype(int); scr[yy, xx] = 1
    scr = blur(scr, 1) > 0.2
    pts = [(xx, n - 0.2 * M) for xx in np.arange(M * 0.1, n, M * 0.5)] + [(xx, n - 1.0 * M) for xx in np.arange(M * 0.1, n, M * 0.5)]
    bl = bolts(n, pts, 4)
    dirt = tile_noise(n, 4, 4, 213)
    h = ribs * 0.5 - seam * 0.8 + bl * 0.5 + rubber * 0.2
    g = 0.2 + dirt * 0.06 - seam * 0.08 + ribs * 0.04 + scr * 0.1 + scuff * 0.05
    g = np.where(rubber, 0.06 + dirt * 0.03, g)
    albedo = gray3(g); albedo[..., 2] += 0.012
    rough = np.where(rubber, 0.9, 0.5 + dirt * 0.2 - scr * 0.2)
    metal = np.where(rubber, 0, 0.3 + scr * 0.6 + bl * 0.5)
    save('sockel', albedo, h, 2.5, rough, metal, 1 - seam * 0.5)


# ---------- 14. Decke (Kassetten, Träger, Lüftungsgitter, Kachel 4 × 4 m) ----------
def rippen(n=1024):
    M = n / 4; y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    beam = ((x % (M * 2)) < M * 0.18) | ((y % (M * 2)) < M * 0.18)
    sub = ((x % M) < 3) | ((y % M) < 3)
    ventm = ((x % (M * 2)) > M * 0.6) & ((x % (M * 2)) < M * 1.4) & ((y % (M * 2)) > M * 0.75) & ((y % (M * 2)) < M * 1.25)
    vent = ventm & ((x % 8) < 3)
    dirt = tile_noise(n, 3, 4, 221)
    h = beam * 0.8 - sub * 0.3 - vent * 0.6 + ventm * -0.2
    g = 0.34 + dirt * 0.08 - beam * 0.1 - sub * 0.12 - vent * 0.2
    pts = [(xx + M * 0.09, yy + M * 0.09) for xx in np.arange(0, n, M) for yy in np.arange(0, n, M)]
    bl = bolts(n, pts, 5)
    albedo = gray3(g)
    save('rippen', albedo, h + bl * 0.3, 2.5, 0.55 + dirt * 0.2, 0.2 + beam * 0.5 + bl * 0.4, 1 - sub * 0.4 - vent * 0.4)


# ---------- 15. Gitterrost (Laufstege, Kachel 1 × 1 m) ----------
def gitter(n=512):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    barx = (x % 32) < 11; bary = (y % 64) < 8; frame = (x % n < 6) | (y % n < 6) | (x % n > n - 7) | (y % n > n - 7)
    solid = barx | bary | frame
    dirt = tile_noise(n, 6, 4, 231)
    h = solid * 1.0 + barx * ((y % 6) < 2) * 0.2
    g = np.where(solid, 0.36 + dirt * 0.1, 0.02)
    albedo = gray3(g)
    save('gitter', albedo, h, 4.0, np.where(solid, 0.45 + dirt * 0.2, 1), np.where(solid, 0.85, 0), np.where(solid, 1, 0.2))


# ---------- 16. Hangarboden (große Platten, Ölflecken, Reifenspuren, Kachel 4 × 4 m) ----------
def hangarboden(n=1024):
    M = n / 4; y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    seam = (((x % (M * 2)) < 4) | ((y % (M * 2)) < 4)).astype(np.float32)
    pts = [(xx + 18, yy + 18) for xx in np.arange(0, n, M * 2) for yy in np.arange(0, n, M * 2)] + [(xx - 18, yy - 18) for xx in np.arange(M * 2, n + 1, M * 2) for yy in np.arange(M * 2, n + 1, M * 2)]
    bl = bolts(n, pts, 7)
    oil = np.clip((tile_noise(n, 5, 5, 241) - 0.62) * 5, 0, 1)
    tracks = np.zeros((n, n), np.float32)
    for off in [0.3, 0.38, 0.7]:
        c = n * off + np.sin(y / n * np.pi * 2) * 40; tracks = np.maximum(tracks, np.clip(1 - np.abs(x - c) / 10, 0, 1) * tile_noise(n, 20, 3, 242))
    fine = tile_noise(n, 60, 3, 243); dirt = tile_noise(n, 3, 5, 244)
    h = -seam * 0.8 + bl * 0.4 + fine * 0.15
    g = 0.36 + dirt * 0.1 + fine * 0.05 - oil * 0.22 - tracks * 0.12 - seam * 0.15
    albedo = gray3(g); albedo[..., 0] += 0.01
    rough = 0.6 + dirt * 0.15 - oil * 0.45 + seam * 0.2
    metal = 0.35 + bl * 0.5 - oil * 0.2
    save('hangarboden', albedo, h, 2.0, rough, metal, 1 - seam * 0.5)


# ---------- 17. Container-Wellblech (Kachel 2 × 2 m, Rillen senkrecht) ----------
def container(n=512):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    wave = np.sin(x / n * np.pi * 2 * 7) * 0.5 + 0.5
    dents = blur(tile_noise(n, 6, 3, 251), 2)
    rust = np.clip((tile_noise(n, 30, 4, 252) - 0.78) * 5, 0, 1)   # nur kleine Roststellen: große Flecken sehen auf blauem Lack aus wie ein Tarnmuster
    st = streaks(n, (np.abs(y - 6) < 3).astype(np.float32) * (tile_noise(n, 20, 2, 253) > 0.5), 254, 160)
    chip = (tile_noise(n, 40, 3, 255) > 0.8).astype(np.float32)
    h = wave * 0.7 + dents * 0.2 - chip * 0.1
    g = 0.68 + wave * 0.08 - st * 0.14 - rust * 0.15
    albedo = gray3(g)
    albedo[..., 0] = np.where(rust > 0.2, albedo[..., 0] * 0.6 + rust * 0.25, albedo[..., 0])
    albedo[..., 1] = np.where(rust > 0.2, albedo[..., 1] * 0.55 + rust * 0.1, albedo[..., 1])
    albedo[..., 2] = np.where(rust > 0.2, albedo[..., 2] * 0.5, albedo[..., 2])
    albedo = np.where(chip[..., None] > 0, albedo * 0.5 + 0.25, albedo)
    save('container', albedo, h, 3.0, 0.55 + rust * 0.3 + st * 0.1, 0.25 + chip * 0.6, 1 - (1 - wave) * 0.25)


# ---------- 18. Rumpfplatten (Schiffe und Station außen; Kachel 4 × 4 m, nahtlos) ----------
def rumpf(n=1024):
    r = np.random.default_rng(261); rects = []
    def split(x0, y0, x1, y1, d):
        w, h = x1 - x0, y1 - y0
        if d > 3 or (w < n / 5 and h < n / 5) or (d > 1 and r.random() < 0.25): rects.append((x0, y0, x1, y1)); return
        if w >= h: m = x0 + w * r.uniform(0.3, 0.7); split(x0, y0, m, y1, d + 1); split(m, y0, x1, y1, d + 1)
        else: m = y0 + h * r.uniform(0.3, 0.7); split(x0, y0, x1, m, d + 1); split(x0, m, x1, y1, d + 1)
    for gx in range(2):
        for gy in range(2): split(gx * n / 2, gy * n / 2, (gx + 1) * n / 2, (gy + 1) * n / 2, 0)
    h, seam, edge, idx = panel_layer(n, rects, 5)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    pts = []
    for (x0, y0, x1, y1) in rects:
        for t in np.arange(x0 + 10, x1 - 8, 26): pts += [(t, y0 + 7), (t, y1 - 7)]
    bl = bolts(n, pts[::2], 3.5)
    var = np.zeros((n, n), np.float32)
    for i in range(len(rects)): var = np.where(idx == i, r.uniform(-0.05, 0.05), var)
    dirt = tile_noise(n, 3, 5, 262); fine = tile_noise(n, 48, 3, 263)
    st = streaks(n, (np.roll(seam, -2, 0) > 0.5).astype(np.float32) * (dirt > 0.5), 264, 70)
    worn = edge * (tile_noise(n, 28, 3, 265) > 0.6)
    g = 0.78 + var + fine * 0.04 - dirt * 0.09 - st * 0.15 - seam * 0.5 - bl * 0.1
    albedo = gray3(g); albedo = np.where(worn[..., None] > 0, albedo * 0.55 + 0.25, albedo)
    rough = 0.48 + dirt * 0.15 + st * 0.15 + seam * 0.3 - worn * 0.15
    metal = 0.15 + worn * 0.7 + bl * 0.5
    save('rumpf', albedo, h + bl * 0.3 + fine * 0.04, 2.5, rough, metal, 1 - seam * 0.55)


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]
    for f in [metall, lack, folie, solar, kabel, haut, kuehler, netz, warn, boden, wand, paneel, sockel, rippen, gitter, hangarboden, container, rumpf]:
        if not only or f.__name__ in only: f()
