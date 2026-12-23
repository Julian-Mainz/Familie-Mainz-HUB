# Astro räumt auf – Modell-Werkstatt, Teil 12: gemeinsame Bausteine der Nordstern-Werft und ihrer Schiffe.
# Look der Werft: hellgraue Platten, Orange, türkise Lichtlinien wie auf Depot-01, dazu Petrol als eigene Farbe.
import math
import bmesh
import bausteine as B, schiffbau as S
from mathutils import Matrix, Vector
PI = math.pi
H, M, D, O, T, P = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis', 'container_petrol'
LIEGE = (-PI / 2, 0, 0)                                          # Drehkörper und Zylinder senkrecht stellen

# Rumpfringe: 10 Ecken (halbe Breite, Unterkante, Hüfte, Schulter, Rücken) und 8 Ecken (abgekanteter Kasten)
def ring10(w, yb, yk, ys, yt, h=.3):
    r = [(.62 * w, yb), (w, yk - h), (w, yk + h), (.7 * w, ys), (.32 * w, yt)]
    return r + [(-x, y) for x, y in reversed(r)]
def ring8(x, y, a, h, c): return [(x + u, y + v) for u, v in [(a, -h + c), (a, h - c), (a - c, h), (-(a - c), h), (-a, h - c), (-a, -h + c), (-(a - c), -h), (a - c, -h)]]
# Panzer: mats[k] je Ringfeld (None = frei), Längsschnitte zs; signal = Stücke in Orange
def panzer(b, F, zs, mats, dick=.07, luft=.03, signal=()):
    for i, (z0, z1) in enumerate(zip(zs, zs[1:])):
        for k, m in enumerate(mats):
            if m: S.platte(b, O if i in signal and m == H else m, F, k, k + 1, z0, z1, dick=dick, luft=luft, fase=.025, muster=z1 - z0 > 1.2)
# Düse nach hinten mit Leuchtring; Triebwerksgondel mit offenem Bug
def duese(b, x, y, z, r, lang=1.0):
    b.zylinder('metall_dunkel', r * .86, r, lang, (x, y, z), seg=24, fase=.04); b.zylinder('leucht_duese', r * .68, r * .68, .06, (x, y, z - lang / 2 - .02), seg=24); b.ring(T, r * .8, r * .05, (x, y, z - lang / 2), seg=30, segr=6)
def gondel(b, s, x, y, z0, z1, a, h, mats=(H, M)):
    L = z1 - z0; G = S.Form([(z0, ring8(x, y, a * .72, h * .72, a * .3)), (z0 + L * .2, ring8(x, y, a, h, a * .35)), (z0 + L * .65, ring8(x, y, a * 1.04, h * 1.04, a * .36)), (z1, ring8(x, y, a * .8, h * .8, a * .28))], spiegel=s < 0); S.kern(b, D, G, 16)
    panzer(b, G, [z0 + L * t for t in (.06, .28, .5, .57, .8, .97)], [mats[0], mats[0], mats[0], mats[0], mats[0], M, M, M], signal=(2,)); b.zylinder(T, a * .62, a * .62, .05, (s * x, y, z1 + .02), seg=8); b.zylinder(D, a * .5, a * .5, .1, (s * x, y, z1 + .03), seg=8)
    duese(b, s * x, y, z0 - .1, min(a, h) * .72, max(.5, L * .12))
