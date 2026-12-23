#!/usr/bin/env python3
# Astro räumt auf – Formen der Asteroiden (Teil 13, T13-3). Läuft ohne Blender: python3 werkstatt/asteroiden.py [nur eine Form 0..3]   (braucht numpy, scipy, Pillow, OpenCV)
# Jede Form ist ein Abstand vom Mittelpunkt je Blickrichtung r(Richtung), Mittelwert rund 1. Daraus entstehen:
#   modelle/asteroiden.bin    Höhengitter, 4 Formen × 6 Würfelseiten × 129 × 129 Werte (16 Bit, 0..2). js/asteroiden.js baut daraus Netze in 5 Stufen, Kollision und Eigenschatten
#   tex/ast-form<k>-n.jpg     Normalen im Stein (6 Würfelseiten untereinander, 512 Punkte)        tex/ast-form<k>-m.jpg   Rot = Verdeckung, Grün = Erzadern, Blau = Staub
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy.spatial import cKDTree
HIER = os.path.dirname(os.path.abspath(__file__)); AUS = os.path.join(HIER, '..'); G, B = 129, 512
stufe = lambda a, u, o: np.clip((a - u) / (o - u), 0, 1)
weich = lambda t: t * t * (3 - 2 * t)
einheit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)

def seite(k, s, t):                                                          # Würfelseiten wie in OpenGL: +x −x +y −y +z −z, s nach rechts, t nach unten
    e = np.ones_like(s); return einheit(np.stack([(e, -t, -s), (-e, -t, s), (s, e, t), (s, -e, -t), (s, -t, e), (-s, -t, -e)][k], -1))
def gitter(): a = np.tan(np.linspace(-1, 1, G) * np.pi / 4); s, t = np.meshgrid(a, a); return np.stack([seite(k, s, t) for k in range(6)])
def punkte(n): a = (np.arange(n) + .5) / n * 2 - 1; s, t = np.meshgrid(a, a); return np.stack([seite(k, s, t) for k in range(6)])

# ---------- Rauschen im Raum ----------
_P = np.random.default_rng(1).permutation(4096).astype(np.int32); _V = einheit(np.random.default_rng(2).normal(size=(4096, 3))).astype(np.float32)
def rausch(p, seed=0):
    p = p.astype(np.float32) + seed * 17.31; i = np.floor(p).astype(np.int32); f = p - i; u = f * f * f * (f * (f * 6 - 15) + 10); aus = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                h = _P[(_P[(_P[(i[..., 0] + x) & 4095] + i[..., 1] + y) & 4095] + i[..., 2] + z) & 4095]; g = _V[h]
                w = (u[..., 0] if x else 1 - u[..., 0]) * (u[..., 1] if y else 1 - u[..., 1]) * (u[..., 2] if z else 1 - u[..., 2])
                aus = aus + w * (g[..., 0] * (f[..., 0] - x) + g[..., 1] * (f[..., 1] - y) + g[..., 2] * (f[..., 2] - z))
    return aus * 1.6
def fbm(p, okt=5, seed=0, pers=.5): return sum(rausch(p * 2 ** o, seed + o) * pers ** o for o in range(okt))
def grat(p, okt=5, seed=0, pers=.5): return sum((1 - 2 * np.abs(rausch(p * 2 ** o, seed + o))) * pers ** o for o in range(okt))

class Form:
    def __init__(s, seed, grund): s.r0 = np.random.default_rng(seed); s.seed = seed; s.grund = grund; s.schicht = []
    def __call__(s, d):
        r = s.grund(d)
        for f in s.schicht: r = f(d, r)
        return r
    # Bruchflächen im Raum: jede Zelle bekommt eine gekippte Ebene
    def bruch(s, zahl, kipp, sprung, zerr=.25, maske=None):
        q = s.r0.uniform(-1.7, 1.7, (zahl, 3)); n = s.r0.normal(size=(zahl, 3)) * kipp; o = s.r0.uniform(-.5, .5, zahl) * sprung; b = cKDTree(q); sd = int(s.r0.integers(999)); g = (3.4 ** 3 / zahl) ** (1 / 3)
        def f(d, r):
            p = d * r[..., None]; w = (p + np.stack([fbm(p / g * .8, 3, sd + k * 5) for k in range(3)], -1) * zerr * g).reshape(-1, 3); D, I = b.query(w, k=2); p = p.reshape(-1, 3); ebene = lambda i: ((p - q[i]) * n[i]).sum(-1) + o[i] * g
            i, j = I.T; e = (D[:, 1] ** 2 - D[:, 0] ** 2) / (2 * np.linalg.norm(q[i] - q[j], axis=-1)); m = .5 + .5 * weich(np.clip(e / max(.018, .10 * g), 0, 1))      # Stufen werden steile Hänge, keine senkrechten Wände
            h = (ebene(i) * m + ebene(j) * (1 - m)).reshape(r.shape); return r + h * (1 if maske is None else maske(d))
        s.schicht.append(f); return s
    def rauh(s, skala, hoehe, okt=5, art='fbm', pers=.5, maske=None):
        sd = int(s.r0.integers(999)); F = fbm if art == 'fbm' else grat
        s.schicht.append(lambda d, r: r + F(d * r[..., None] * skala, okt, sd, pers) * hoehe * (1 if maske is None else maske(d))); return s
    # Krater: Schüssel mit Wall, größere mit flachem Boden und Auswurf
    def krater(s, zahl, a0, a1, tief=.22, pot=2.2):
        c = einheit(s.r0.normal(size=(zahl, 3))); a = a0 * (a1 / a0) ** (s.r0.random(zahl) ** pot); t = s.r0.uniform(.6, 1.1, zahl) * tief; sd = int(s.r0.integers(999))
        def f(d, r):
            w = (d + np.stack([fbm(d * 5, 3, sd + k) for k in range(3)], -1) * .035).reshape(-1, 3); h = np.zeros(len(w)); baum = cKDTree(w)
            for j in np.argsort(-a):
                m = np.asarray(baum.query_ball_point(c[j], a[j] * 2.2), int)
                if not len(m): continue
                q = np.linalg.norm(w[m] - c[j], axis=-1) / a[j]; boden = np.maximum(q * q - 1, -.78) / .78
                e = np.where(q < 1, boden * t[j] + .28 * t[j] * q ** 6, .28 * t[j] * np.exp(-(q - 1) * 3.6) * (1 - stufe(q, 1.7, 2.2))) * a[j]; h[m] = h[m] * (1 - .75 * (1 - stufe(q, .7, 1.2))) + e
            h = h.reshape(r.shape)
            return r + h
        s.schicht.append(f); return s
    # Findlinge: kantige Brocken, die halb in der Oberfläche stecken
    def bloecke(s, zahl, b0, b1, pot=3.0, tiefe=.35, maske=None):
        c = einheit(s.r0.normal(size=(zahl * 3, 3)));
        if maske is not None: c = c[maske(c) > s.r0.random(len(c))]
        c = c[:zahl]; b = b0 * (b1 / b0) ** (s.r0.random(len(c)) ** pot); E = [(einheit(s.r0.normal(size=(9, 3))), s.r0.uniform(.72, 1, 9)) for _ in c]; ein = s.r0.uniform(-.2, tiefe, len(c)); vor = list(s.schicht); basis = Form(0, s.grund); basis.schicht = vor
        rc = basis(c)
        def f(d, r):
            flach = d.reshape(-1, 3); aus = r.reshape(-1).copy(); baum = cKDTree(flach)
            for j in range(len(c)):
                C = c[j] * (rc[j] - b[j] * ein[j]); i = np.asarray(baum.query_ball_point(c[j], min(1.2, 1.25 * b[j] / max(.3, rc[j]))), int)
                if not len(i): continue
                D = flach[i]; n, e = E[j]; nd = D @ n.T; nC = (n @ C) + e * b[j]                              # Schnitt des Strahls mit dem Vielflach aus neun Ebenen und einer Kugel
                with np.errstate(divide='ignore', invalid='ignore'): t = nC / nd
                hin = np.where(nd > 1e-6, t, np.inf).min(1); rein = np.where(nd < -1e-6, t, -np.inf).max(1); q = D @ C; w = q * q - C @ C + (b[j] * 1.05) ** 2; ok = (w > 0); ku = np.sqrt(np.maximum(w, 0)); hin = np.minimum(hin, q + ku); rein = np.maximum(rein, q - ku); ok &= hin > rein
                aus[i] = np.where(ok, np.maximum(aus[i], hin), aus[i])
            return aus.reshape(r.shape)
        s.schicht.append(f); return s

def vielflach(zahl, seed, streck, d0, d1, p):                                # abgerundetes Vielflach aus Ebenen
    r = np.random.default_rng(seed); i = np.arange(zahl) + .5; w = np.arccos(1 - 2 * i / zahl); a = np.pi * (1 + 5 ** .5) * i; n = einheit(np.stack([np.sin(w) * np.cos(a), np.cos(w), np.sin(w) * np.sin(a)], -1) + r.normal(0, .22, (zahl, 3))); e = r.uniform(d0, d1, zahl); M = np.array(streck)
    def f(d): q = d / M; return (np.maximum((q[..., None, :] * n).sum(-1) / e, 0) ** p).sum(-1) ** (-1 / p)
    return f
def ellipse(M, C=(0, 0, 0)):                                                 # Ellipsoid um C, das den Ursprung enthält
    M, C = np.array(M), np.array(C)
    def f(d): q, c = d / M, C / M; a = (q * q).sum(-1); b = (q * c).sum(-1); return (b + np.sqrt(b * b - a * ((c * c).sum() - 1))) / a
    return f
def vereint(f, g, k=14): return lambda d: np.log(np.exp(f(d) * k) + np.exp(g(d) * k)) / k

def formen():
    # 0 Kartoffel: länglich, viele Krater, Staub in den Mulden
    a = Form(10, ellipse((1.3, .88, .98))).rauh(1.1, .16, 3).bruch(22, .14, .14).krater(6, .34, .62, .34, 1).krater(46, .05, .22, .34).rauh(4, .016, 5, 'grat').bruch(700, .12, .07).krater(300, .014, .05, .34).bloecke(170, .012, .07).rauh(26, .004, 4)
    # 1 Splitter: gebrochen, scharfe Kanten, große glatte Flächen
    b = Form(20, vielflach(19, 3, (1.22, .92, .86), .82, 1.12, 26)).bruch(38, .24, .24, .12).bruch(520, .17, .13, .15).rauh(6, .009, 5, 'grat').bruch(6000, .14, .10).krater(16, .03, .14, .22).bloecke(60, .012, .05).rauh(30, .005, 4)
    # 2 Zwilling: zwei Brocken, die aneinander kleben, Geröll im Hals
    hals = lambda d: weich(1 - stufe(np.abs(d[..., 0] + .12), .12, .42))
    c = Form(30, vereint(ellipse((.80, .72, .74), (.52, .05, 0)), ellipse((.66, .58, .60), (-.60, -.06, .05)))).rauh(1.4, .12, 3).bruch(50, .18, .16).krater(22, .06, .30, .34).bruch(800, .14, .10).rauh(5, .012, 5, 'grat').bloecke(420, .012, .09, 2.4, maske=lambda d: .25 + hals(d)).krater(120, .012, .04, .28).rauh(28, .005, 4)
    # 3 Schutthaufen: lauter Findlinge, lose zusammengehalten
    e = Form(40, ellipse((1.0, .84, 1.0))).rauh(1.3, .10, 3).bloecke(46, .16, .42, 1.4, .55).bloecke(260, .05, .18, 1.8, .45).bruch(1500, .12, .08).bloecke(900, .014, .05, 2.0, .3).rauh(9, .007, 5, 'grat').krater(8, .06, .16, .25).rauh(30, .005, 4)
    return [a, b, c, e]

def backen(k, f):
    cv2.setNumThreads(1); d = punkte(B); r = f(d); hoch = np.where(np.abs(d[..., 1:2]) < .9, np.array([0, 1., 0]), np.array([1., 0, 0])); t1 = einheit(np.cross(hoch, d)); t2 = np.cross(d, t1); eps = 1.5 / B
    P = d * r[..., None]; D1, D2 = einheit(d + t1 * eps), einheit(d + t2 * eps); P1, P2 = D1 * f(D1)[..., None], D2 * f(D2)[..., None]; n = einheit(np.cross(P1 - P, P2 - P)); n *= np.sign((n * d).sum(-1, keepdims=True))
    # Verdeckung: von jedem Punkt aus in 40 Richtungen nachsehen, ob Stein im Weg ist
    q = 192; dk = punkte(q); rk = f(dk).astype(np.float32); karte = [np.pad(x, 1, 'edge') for x in rk]
    def wert(v):
        x, y, z = np.moveaxis(v, -1, 0); A = np.abs(v); ax = A.argmax(-1); aus = np.empty(ax.shape, np.float32)
        for s_ in range(6):
            achse = s_ // 2; m = (ax == achse) & ((v[..., achse] >= 0) == (s_ % 2 == 0)); X, Y, Z = x[m], y[m], z[m]
            if not len(X): continue
            w = A[..., achse][m]; s, t = [(-Z, -Y), (Z, -Y), (X, Z), (X, -Z), (X, -Y), (-X, -Y)][s_]; mx, my = (s / w * .5 + .5) * q + .5, (t / w * .5 + .5) * q + .5
            aus[m] = np.concatenate([cv2.remap(karte[s_], mx[i:i + 32000].astype(np.float32).reshape(-1, 1), my[i:i + 32000].astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR).ravel() for i in range(0, len(X), 32000)])
        return aus
    klein = lambda a: np.stack([cv2.resize(x, (q, q), interpolation=cv2.INTER_AREA) for x in a]); nk = einheit(klein(n)); pk = dk * rk[..., None] + nk * .012; frei = np.zeros((6, q, q), np.float32); i = np.arange(40) + .5; w = np.arccos(1 - 2 * i / 40); a = np.pi * (1 + 5 ** .5) * i; summe = 0
    for v in np.stack([np.sin(w) * np.cos(a), np.cos(w), np.sin(w) * np.sin(a)], -1):
        c = np.clip((nk * v).sum(-1), 0, 1); hell = np.ones_like(frei)
        for l in (.03, .07, .13, .22, .36, .55, .8): x = pk + v * l; R = np.linalg.norm(x, axis=-1); hell = np.minimum(hell, stufe(R - wert(x), -.05 * l - .01, .02 * l))
        frei += c * hell; summe = summe + c
    ao = np.stack([cv2.resize(x, (B, B), interpolation=cv2.INTER_CUBIC) for x in frei / summe]); eng = np.stack([cv2.GaussianBlur(x, (0, 0), 3) for x in r.astype(np.float32)]); weit = np.stack([cv2.GaussianBlur(x, (0, 0), 14) for x in r.astype(np.float32)]); fein = np.clip(1 + (r - eng) * 60 / 1.5, .55, 1.15); ao = np.clip(ao * fein, 0, 1)
    ader = np.maximum(stufe(1 - np.abs(rausch(P * 2.3 + fbm(P * 3, 3, 71)[..., None] * .5, 72)) * 2, .90, .985), stufe(1 - np.abs(rausch(P * 5.5 + fbm(P * 6, 3, 73)[..., None] * .4, 74)) * 2, .90, .99) * .75) * weich(stufe(fbm(P * 1.7, 3, 75), -.12, .28))
    steil = 1 - stufe((n * d).sum(-1), .72, .93); staub = np.clip(weich(stufe(weit - r, -.012, .022)) * .8 + weich(stufe(fbm(P * 2.6, 4, 76), .0, .5)) * .5 - steil * 1.1 - (1 - ao) * .15, 0, 1)
    bild = lambda a: (np.clip(a, 0, 1) * 255).astype(np.uint8).reshape(6 * B, B, 3); Image.fromarray(bild(n * .5 + .5)).save(f'{AUS}/tex/ast-form{k}-n.jpg', quality=78, subsampling=0); Image.fromarray(bild(np.stack([ao, ader, staub], -1))).save(f'{AUS}/tex/ast-form{k}-m.jpg', quality=74, subsampling=0)
    print(f'Form {k}: r {r.min():.2f} bis {r.max():.2f}, Mittel {r.mean():.2f}, Verdeckung {ao.mean():.2f}, Adern {ader.mean():.3f}, Staub {staub.mean():.2f}', [os.path.getsize(f'{AUS}/tex/ast-form{k}-{x}.jpg') // 1024 for x in 'nm'], 'KB')

def hang(d, r, steil=1.9):                                                   # Steilwände zu Hängen abrutschen lassen: das Netz kann keine senkrechten Stufen zeigen
    p, h = d.reshape(-1, 3), r.reshape(-1).copy(); D, I = cKDTree(p).query(p, k=14)
    for _ in range(40): h = np.minimum(h, (h[I] + D * steil * h[I]).min(1))
    return h.reshape(r.shape)
def eine(k): f = formen()[k]; g = gitter(); r = hang(g, f(g)); backen(k, f); return (np.clip(r, 0, 2) / 2 * 65535).round().astype('<u2')

if __name__ == '__main__':
    from multiprocessing import Pool
    nur = [int(x) for x in sys.argv[1:]] or [0, 1, 2, 3]; ziel = f'{AUS}/modelle/asteroiden.bin'; alles = np.fromfile(ziel, '<u2').reshape(4, 6, G, G).copy() if os.path.exists(ziel) else np.zeros((4, 6, G, G), '<u2')
    with Pool(min(4, os.cpu_count())) as pool: alles[nur] = pool.map(eine, nur, 1)                 # je Form ein Rechenkern, zusammen etwa zwei Minuten
    alles.tofile(ziel); print(ziel, os.path.getsize(ziel) // 1024, 'KB')
