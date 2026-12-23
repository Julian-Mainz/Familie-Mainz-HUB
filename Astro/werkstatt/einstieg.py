# Astro räumt auf – Einstieg begehbarer Schiffe (Teil 6, T6-5): Türausschnitt in der rechten Flanke, Luke, Rampe und Schleusenkammer.
# LUKE, RAMPE und KAMMER sind eigene Objekte im Außenmodell, js/bord.js bewegt sie (Zahlen dazu in js/daten/schiffsraeume.js).
# e = dict(luke=(x0, x1, y0, y1, z0, z1) Ausschnitt, linie=[(x, y), …] Außenkante der Flanke von unten nach oben, schraeg=dx je Meter in z,
#          gelenk=(x, y) der Rampe, laenge, winkel, kammer=Funktion(b, fest))
import math, os
import bausteine as B, innenausbau as I
from innenausbau import H, M, D, O, T

def _leiste(b, e, mat, z, breit, hoch, auf):                      # Leiste entlang der Flanke
    zm = (e['luke'][4] + e['luke'][5]) / 2; dx = -e.get('schraeg', 0) * (z - zm)
    for (x0, y0), (x1, y1) in zip(e['linie'], e['linie'][1:]):
        w = math.atan2(y1 - y0, x1 - x0); n = (math.sin(w), -math.cos(w)); n = n if n[0] < 0 else (-n[0], -n[1])
        b.kasten(mat, (math.hypot(x1 - x0, y1 - y0) + .03, hoch, breit), ((x0 + x1) / 2 + n[0] * auf + dx, (y0 + y1) / 2 + n[1] * auf, z), (0, 0, w), fase=.015)
# Rumpf mit Ausschnitt und Rahmen drumherum (für B.stufen_bauen)
def mit_ausschnitt(bauen, e):
    x0, x1, y0, y1, z0, z1 = e['luke']; (xo, yo) = e['linie'][-1]
    def neu(b):
        b.loch = e['luke']; bauen(b); b.loch = None
        if b.stufe < 2:
            for z, s in ((z0, -1), (z1, 1)): _leiste(b, e, O, z + s * .07, .1, .1, .1); _leiste(b, e, T, z + s * .15, .025, .05, .12)
            b.kasten(O, (.16, .1, z1 - z0 + .2), (xo - .03, yo, (z0 + z1) / 2), (0, e.get('schraeg', 0), .8), fase=.02); b.kasten('leucht_licht', (.05, .05, 1.2), (xo - .12, yo + .06, (z0 + z1) / 2), (0, e.get('schraeg', 0), .8), fase=0)
    return neu
def luke(bauen, e):
    x0, x1, y0, y1, z0, z1 = e['luke']; b = B.Bau('LUKE'); b.nur = e['luke']; bauen(b); b.nur = None; zm, zw = (z0 + z1) / 2, z1 - z0; L = e['linie']; tief = e.get('tief', .32)
    for i, ((xa, ya), (xb, yb)) in enumerate(zip(L, L[1:])):       # Innenverkleidung
        w = math.atan2(yb - ya, xb - xa); lang = math.hypot(xb - xa, yb - ya) - .2
        if lang > .1: b.kasten((M, H, M)[i], (lang, .05, zw - .08), ((xa + xb) / 2 + tief, (ya + yb) / 2, zm), (0, 0, w), fase=.012)
    xm = min(p[0] for p in L) + tief + .08; ym = (y0 + y1) / 2 - .05; b.kasten(O, (.05, .1, zw - .3), (xm, ym, zm), fase=.012); b.kasten(T, (.012, .02, zw - .3), (xm + .03, ym + .13, zm), fase=0)
    for z in (z0 + .14, z1 - .14): b.stab('metall_blank', (xm + .03, ym - .2, z), (L[-1][0] + tief - .1, y1 - .25, z), .035, 10)
    return b
# Rampe, eingefahren (liegt unter dem Boden); stufen = mit Trittstufen, die ausgeklappt waagerecht liegen
def rampe(e, stufen=False):
    b = B.Bau('RAMPE'); (gx, y), Lg = e['gelenk'], e['laenge']; zm = (e['luke'][4] + e['luke'][5]) / 2; x0, x1 = gx, gx + Lg; m = (x0 + x1) / 2
    b.kasten(D, (Lg, .09, 1.5), (m, y - .055, zm), fase=.02)
    for s in (-1, 1): b.kasten(O, (Lg, .13, .07), (m, y - .045, zm + s * .74), fase=.02); b.kasten(T, (Lg - .3, .014, .02), (m, y + .024, zm + s * .74), fase=0)
    if stufen:
        n = round(Lg * math.cos(e['winkel']) / .3)
        for i in range(n): x = x0 + (i + .5) * Lg / n; b.kasten(M, (.27, .035, 1.36), (x, y + .02, zm), (0, 0, -e['winkel']), fase=.006); b.kasten('gummi', (.05, .012, 1.3), (x - .09, y + .02 + .02 + .05, zm), (0, 0, -e['winkel']), fase=0)
    else:
        n = round(Lg / .69)
        for i in range(n): b.kasten(M, (Lg / n - .03, .02, 1.36), (x0 + (i + .5) * Lg / n, y - .008, zm), fase=.005)
        k = round(Lg / .173); [b.kasten('gummi', (.05, .012, 1.2), (x0 + .2 + i * (Lg - .3) / k, y + .006, zm), fase=0) for i in range(k)]
    b.kasten('warn', (.16, .012, 1.36), (x0 + .1, y + .008, zm), fase=0); b.zylinder('metall_blank', .05, .05, 1.5, (x1, y - .05, zm), seg=14)
    return b
# fertige Zusatzobjekte mit eingerechnetem Licht
def objekte(bauen, e, proben, stufen=False):
    aus = []
    for t in (luke(bauen, e), rampe(e, stufen)): q = t.fertig(); B.uv_wie_spiel(q); B.ao_backen(q, proben=proben // 2, abstand=1.0); aus.append(q)
    k = I.Innen('KAMMER'); e['kammer'](k, True); q = k.fertig(); B.uv_wie_spiel(q, 1.0); I.licht_backen(q, k.lampen, proben=proben // 2); aus.append(q); return aus
