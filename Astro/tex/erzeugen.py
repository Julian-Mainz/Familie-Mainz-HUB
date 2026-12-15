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


if __name__ == '__main__':
    import sys
    only = sys.argv[1:]
    for f in [metall, lack, folie, solar, kabel, haut, kuehler, netz, warn, boden, wand]:
        if not only or f.__name__ in only: f()
