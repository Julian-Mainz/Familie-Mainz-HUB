# Astro räumt auf – Modell-Werkstatt, Teil 12: feine Teile der Nordstern-Werft (Decksplatten, Roste, Kisten, Wandtafeln, Masten, Tore, Hallenwand).
# Maßstab: Fugen alle 1 bis 2,5 m, Kleinteile an jeder Fläche, Lichtlinien 2 bis 7 cm breit. Farben stehen hier, die Struktur rechnet js/kern/oberflaeche.js
# nach dem Materialnamen (boden_deck = Tränenblech, boden_halle = geschliffener Kunststein).
import bmesh, math, random
from mathutils import Matrix, Vector
import bausteine as B, innenausbau as I
from nordstern import *

DB, DD, FA, FB, FC, W = 'boden_deck', 'boden_deck_dunkel', 'boden_halle', 'boden_halle_dunkel', 'boden_halle_hell', 'metall_blank'
B.MATERIALIEN.update({DB: ((.150, .165, .180), .60, .30, None, 0), DD: ((.070, .080, .092), .58, .35, None, 0), FA: ((.115, .128, .142), .40, .12, None, 0),
                      FB: ((.040, .047, .056), .36, .15, None, 0), FC: ((.300, .320, .335), .42, .10, None, 0)})

def setzen(b, t, L, farben=None):
    for m, bm in t.bm.items(): b._rein((farben or {}).get(m, m), bm, L)
# Platte, von der man nur die Oberseite sieht: Deckfläche mit Fase ringsum, ohne Unterseite (10 statt 44 Dreiecke)
def platte(b, m, w, l, x, z, oben=.02, fase=.016):
    if b.stufe: b.kasten(m, (w, .07, l), (x, oben - .035, z), fase=0); return
    bm = bmesh.new(); V = [[bm.verts.new((x + sx * (w / 2 - e), oben - e * 1.5, z + sz * (l / 2 - e))) for sx, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))] for e in (fase, 0)]
    for v in V[1]: v.co.y = oben - fase * 1.2
    for v in V[0]: v.co.y = oben
    bm.faces.new(V[0])
    for i in range(4): j = (i + 1) % 4; bm.faces.new((V[1][i], V[1][j], V[0][j], V[0][i]))
    b._rein(m, bm)
def an_wand(x, y, z, dreh): return Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(dreh, 4, 'Y')

# Wandtafel für eine senkrechte Fläche: Felder mit Fuge, Schrauben, dazu l = Lüftung, k = Klappe, r = Rillen. L = Lage (z zeigt aus der Wand), w × h = Größe
def wandtafel(b, L, w, h, m=H, art='g', dick=.05):
    n = max(1, round(h / .95)); hh = h / n
    for i in range(n):
        y = -h / 2 + (i + .5) * hh; I.kasten_an(b, m, L, (w - .03, hh - .03, dick), (0, y, dick / 2), fase=.018 if not b.stufe else 0)
        if b.stufe: continue
        for sx in (-1, 1):
            for sy in (-1, 1): I.punkt_an(b, W, L, .017, (sx * (w / 2 - .075), y + sy * (hh / 2 - .075), dick + .003), 6)
        if art == 'l' and i == n - 1:
            I.kasten_an(b, D, L, (w * .6, hh * .5, .012), (0, y, dick), fase=0); k = max(3, int(hh * .5 / .075))
            for j in range(k): I.kasten_an(b, M, L, (w * .6 - .05, .042, .01), (0, y - hh * .25 + (j + .5) * hh * .5 / k, dick + .014), (-.6, 0, 0), fase=0)
        elif art == 'k' and i == 0:
            I.kasten_an(b, M, L, (min(.5, w * .5), min(.4, hh * .5), .022), (0, y, dick + .006), fase=0); I.kasten_an(b, W, L, (.13, .02, .02), (0, y + .05, dick + .026), fase=0); I.kasten_an(b, O, L, (.05, .02, .01), (min(.18, w * .18), y - .1, dick + .02), fase=0)
        elif art == 'r' and i == n // 2: [I.kasten_an(b, D, L, (w - .22, .018, .006), (0, y + v, dick), fase=0) for v in (-.12, .0, .12)]

# ---------- Kisten ----------
# Transportkiste: Rahmen mit Eckbeschlägen, eingelassene Seiten mit Rippen, Griffe, Verschlüsse, Aufkleber; Mitte unten bei pos
def kiste(b, m, g, pos, dreh=0.0):
    x, y, z = g; t = B.Bau('t', b.stufe); k = .1; t.kasten(m, (x - .1, y - .16, z - .1), (0, y / 2 + .03, 0), fase=.02); nr = str(int(abs(pos[0] * 37 + pos[2] * 91)) % 900 + 100)
    if not b.stufe:
        for sx in (-1, 1):
            t.kasten(D, (.12, .08, z * .9), (sx * x * .3, .04, 0), fase=.02)
            for sz in (-1, 1):
                t.kasten(M, (k, y - .1, k), (sx * (x / 2 - k / 2), y / 2 + .04, sz * (z / 2 - k / 2)), fase=.018)
                for v in (.12, y - .04): t.kasten(D, (k + .03, k + .03, k + .03), (sx * (x / 2 - k / 2), v, sz * (z / 2 - k / 2)), fase=.025)
        for v in (.11, y - .04):
            for q in (-1, 1): t.kasten(M, (x - 2 * k, .08, .08), (0, v, q * (z / 2 - k / 2)), fase=.016); t.kasten(M, (.08, .08, z - 2 * k), (q * (x / 2 - k / 2), v, 0), fase=.016)
        for q, tief, R in ((x, z, 0), (z, x, PI / 2)):                    # q = Breite der Seite, tief = Maß quer dazu
            for e in (0, PI):
                E = Matrix.Rotation(R + e, 4, 'Y') @ Matrix.Translation(Vector((0, 0, tief / 2 - .05))); n = max(2, round((q - .4) / .3))
                for i in range(n):
                    u = -q / 2 + .2 + (i + .5) * (q - .4) / n
                    if abs(u) > .25: I.kasten_an(t, m, E, (.1, y * .56, .05), (u, y * .5 + .02, .005), fase=0)
                I.kasten_an(t, D, E, (.34, .1, .03), (0, y * .7, .012), fase=0); t.stab(W, E @ Vector((-.12, y * .7, .05)), E @ Vector((.12, y * .7, .05)), .014, 8)
                I.kasten_an(t, H, E, (.38, .2, .012), (0, y * .42, .012), fase=0); I.text_an(t, D, E, 'NW ' + nr, .085, (0, y * .42, .019))
                for u in (-.32, .32): I.kasten_an(t, W, E, (.09, .15, .04), (u * q, y - .14, .055), fase=0); I.kasten_an(t, O, E, (.05, .05, .02), (u * q, y - .17, .078), fase=0)
        t.kasten(D, (x - .34, .02, z - .34), (0, y - .045, 0), fase=0); t.kasten('warn', (x * .5, .008, .08), (0, y - .034, z * .3), fase=0)
    setzen(b, t, Matrix.Translation(Vector(pos)) @ Matrix.Rotation(dreh, 4, 'Y'))
def kisten(b, x, z, seed):
    if b.stufe > 1: return
    r = random.Random(seed)
    for i in range(4): w = r.uniform(1.15, 1.7); kiste(b, [P, O, H, 'container_mittel'][(i + seed) % 4], (w, w * .78, w), (x + (i % 2) * 2.1, 0 if i < 3 else 1.3, z + (i // 2) * 2.2 - (2.2 if i == 3 else 0)), r.uniform(-.12, .12))

# ---------- Deck ----------
def leitlinie(b, m, x, z, lang, breit=.07): b.kasten(D, (breit + .12, .03, lang + .12), (x, .018, z), fase=0); b.kasten(m, (breit, .008, lang), (x, .036, z), fase=0)
def kantenlicht(b, p):                                                     # flache Leuchte mit Schutzbügeln
    if b.stufe: b.kasten('leucht_bernstein', (.3, .1, .5), p + Vector((0, .05, 0)), fase=0); return
    b.kasten(D, (.34, .09, .62), p + Vector((0, .045, 0)), fase=.03); b.kasten('leucht_bernstein', (.14, .05, .4), p + Vector((0, .1, 0)), fase=0)
    for q in (-.13, .13): b.stab(W, p + Vector((-.13, .15, q)), p + Vector((.13, .15, q)), .012, 6)
def rost(b, x, z, w, l):                                                   # Gitterrost über einem Schacht
    b.kasten('gummi', (w, .02, l), (x, -.03, z), fase=0); n = int(l / .15)
    for s in (-1, 1): b.kasten(W, (.05, .05, l), (x + s * (w / 2 - .025), .005, z), fase=0)
    for i in range(n): b.kasten(M, (w - .1, .035, .028), (x, .005, z - l / 2 + (i + .5) * l / n), fase=0)
def decksplatten(b, breit, frei):                                          # breit(z) = halbe Breite des Arms, frei(x, z) = hier darf ein Rost liegen
    rnd = random.Random(12); z = 25.6; dz = 2.55 if not b.stufe else 5.1; k = 0
    while z < 102.5:
        w = min(breit(z), breit(z + dz)) - 1.95; n = max(1, round(2 * w / (dz * 1.12))); L = 2 * w / n
        for j in range(n):
            x, m = -w + (j + .5) * L, z + dz / 2; t = rnd.random()
            if not b.stufe and t < .085 and abs(x) > 2 and frei(x, m): rost(b, x, m, L - .05, dz - .05); continue
            platte(b, DD if (j * 5 + k * 3) % 7 == 0 else DB, L - .05, dz - .05, x, m)
            if b.stufe: continue
            if .1 < t < .2 and abs(x) > 1.5: b.kasten(M, (.9, .02, .7), (x, .022, m), fase=0); [b.kasten(W, (.16, .016, .05), (x + q, .036, m), fase=0) for q in (-.3, .3)]       # Wartungsklappe
            elif t > .93: b.zylinder(D, .13, .13, .02, (x + L * .3, .024, m), LIEGE, 14); b.ring(W, .08, .016, (x + L * .3, .036, m), LIEGE, 14, 6)                                    # Zurröse
        z += dz; k += 1
def kabelkanal(b, a, c, s):                                                # Leitungen innen an der Deckkante, a → c = Kante, s = Seite
    w = (c - a).normalized(); e = Vector((-s * .5, 0, 0)); L = (c - a).length; k = int(L / 2.4)
    for q, m, r in ((0, W, .05), (.13, O, .03), (.22, M, .04)): p = e + Vector((-s * q, .07, 0)); b.stab(m, a + p + w * .3, c + p - w * .3, r, 6)
    for i in range(k): b.kasten(D, (.42, .06, .09), a + w * (i + .5) * L / k + e + Vector((-s * .11, .09, 0)), fase=0)
def padzeichen(b):                                                         # Landekreuz, Haltelinien, Poller mit Bügel
    for a in range(4): g = a * PI / 2 + PI / 4; b.kasten(H, (.18, .012, 3.2), (math.sin(g) * 11.6, .028, 62 + math.cos(g) * 11.6), (0, g, 0), fase=0); b.kasten(H, (1.3, .012, .18), (math.sin(g) * 10, .028, 62 + math.cos(g) * 10), (0, g, 0), fase=0)
    b.drehkoerper(H, [(12.7, 0), (12.8, 0), (12.8, .012), (12.7, .012)], (0, .022, 62), LIEGE, 90)
    for s in (-1, 1): b.kasten('warn', (.35, .012, 12), (s * 5.2, .03, 32), fase=0)
def mast(b, s, x, z):                                                      # Lichtmast: Fußplatte, Schaltkasten, Ausleger mit zwei Strahlern
    if b.stufe: b.kasten('leucht_licht', (1.1, .16, .5), (s * (x - .8), 6, z), fase=0); return
    b.zylinder(D, .34, .3, .08, (s * x, .06, z), LIEGE, 16, fase=.02); [b.zylinder(W, .03, .03, .05, (s * x + .24 * math.sin(q), .12, z + .24 * math.cos(q)), LIEGE, 6) for q in (0, 1.57, 3.14, 4.71)]
    b.kasten(H, (.3, .6, .34), (s * x, 1.3, z), fase=.03); b.kasten('leucht_gruen', (.02, .03, .08), (s * (x - .16), 1.42, z), fase=0); b.kasten('warn', (.31, .1, .35), (s * x, 1.02, z), fase=0)
    b.stab(D, (s * x, 5.95, z), (s * (x - 1.5), 6.15, z), .07, 10); b.stab(M, (s * x, 5.2, z), (s * (x - .8), 6.05, z), .035, 8)
    for q in (.75, 1.45): b.kasten(M, (.5, .16, .62), (s * (x - q), 6.0, z), (0, 0, s * -.2), fase=.04); b.kasten('leucht_licht', (.4, .02, .5), (s * (x - q - .02), 5.91, z), (0, 0, s * -.2), fase=0); [b.kasten(D, (.44, .07, .02), (s * (x - q), 6.1, z + v), (0, 0, s * -.2), fase=0) for v in (-.24, -.12, 0, .12, .24)]
def leuchtfeuer(b, z):                                                     # am Ende des Arms: Lampe zwischen zwei Tellern, Schutzstäbe
    b.zylinder(D, .5, .5, .16, (0, 7.05, z), LIEGE, 18, fase=.03); b.zylinder('leucht_licht', .3, .3, .55, (0, 7.4, z), LIEGE, 16); b.zylinder(D, .5, .4, .16, (0, 7.76, z), LIEGE, 18, fase=.03)
    for q in (0, 1.257, 2.513, 3.77, 5.027): b.stab(W, (.44 * math.sin(q), 7.1, z + .44 * math.cos(q)), (.44 * math.sin(q), 7.7, z + .44 * math.cos(q)), .025, 6)
def kranteile(b, z, x_, hoch, last):                                       # Leitern, Warnfelder, Fachwerk mit Laufsteg, Kabine
    for s in (-1, 1):
        fuss, kopf, R = Vector((s * 15.6, 0, z)), Vector((s * 13.5, hoch, z)), (0, 0, s * .123)
        for i in range(1, 9): b.kasten(D, (1.3 - i * .02, .16, 1.75 - i * .03), fuss.lerp(kopf, i / 9), R, fase=.03)
        b.kasten('warn', (1.26, 1.1, 1.66), fuss.lerp(kopf, .1), R, fase=.02)
        for q in (-.22, .22): b.stab(W, fuss + Vector((q, 1.2, 1.05)), kopf + Vector((q, 0, .95)), .025, 6)
        for i in range(28): p = fuss.lerp(kopf, .07 + i * .033) + Vector((0, .2, 1.02 - i * .003)); b.stab(W, p + Vector((-.22, 0, 0)), p + Vector((.22, 0, 0)), .016, 6)
    n = 18; X = lambda i: -13.4 + 26.8 * i / n
    for q in (-.8, .8):
        b.stab(M, (-13.4, hoch + 1.7, z + q), (13.4, hoch + 1.7, z + q), .06, 8)
        for i in range(n): b.stab(M, (X(i), hoch + .8, z + q), (X(i), hoch + 1.7, z + q), .04, 6); b.stab(M, (X(i), hoch + (.8 if i % 2 else 1.7), z + q), (X(i + 1), hoch + (1.7 if i % 2 else .8), z + q), .03, 6)
    b.kasten(H, (1.7, 1.1, 1.5), (x_, hoch - 1.5, z + 1.7), fase=.12); b.kasten('glas_kanzel', (1.4, .55, .05), (x_, hoch - 1.4, z + 2.46), fase=0); b.kasten('leucht_licht', (.5, .06, .16), (x_, hoch - 2.25, z), fase=0)
    for q in (-.18, .18): b.stab(D, (x_ + q, hoch - 2, z), (x_ + q, last + .5, z), .03, 6)
    b.ring(O, .34, .07, (x_, last - .5, z), (0, 0, 0), 20, 8)

# ---------- Halle: Tor, Wand, Ring aus Platten ----------
def tor(b, text):
    for s in (-1, 1):
        b.kasten(D, (1.5, 3.7, 3.2), (s * 3.45, 1.85, 21.4), fase=.12)
        for z, dr in ((19.8, PI), (23.0, 0)):                             # Pfeiler innen und außen
            for q, ar in ((s * 3.13, 'k' if s > 0 else 'g'), (s * 3.8, 'g' if s > 0 else 'l')): wandtafel(b, an_wand(q, 1.95, z, dr), .62, 2.9, H, ar)
            b.kasten(M, (1.4, .3, .12), (s * 3.46, .26, z), fase=.04); b.kasten('warn', (1.3, .1, .13), (s * 3.46, .28, z), fase=0); b.kasten(T, (.03, 3.3, .04), (s * 2.77, 1.85, z), fase=0)
        for i in range(3): wandtafel(b, an_wand(s * 2.7, 1.9, 20.45 + i * .95, -s * PI / 2), .9, 2.5, M if i == 1 else H, 'krg'[i], .03)
        b.kasten('leucht_licht', (.03, .05, 2.5), (s * 2.66, 3.38, 21.4), fase=0)
        if b.stufe: continue
        b.stab(W, (s * 2.6, 1.0, 20.2), (s * 2.6, 1.0, 22.6), .028, 10); [b.stab(D, (s * 2.6, 1.0, z), (s * 2.68, 1.0, z), .02, 6) for z in (20.4, 21.4, 22.4)]
        for z, e in ((23.06, 1), (19.74, -1)): b.kasten(D, (.24, .34, .06), (s * 3.13, 1.35, z), fase=.015); b.kasten('leucht_anzeige', (.17, .1, .01), (s * 3.13, 1.43, z + e * .032), fase=0); [b.kasten(M, (.04, .04, .02), (s * 3.13 + (i % 3 - 1) * .055, 1.32 - (i // 3) * .055, z + e * .032), fase=0) for i in range(6)]
    b.kasten(D, (8.4, 1.9, 3.2), (0, 4.65, 21.4), fase=.25); b.kasten(M, (8.8, .42, 3.6), (0, 5.6, 21.4), fase=.12); [b.kasten(O, (8.5, .08, .05), (0, 5.6, 21.4 + e * 1.8), fase=0) for e in (-1, 1)]
    if not b.stufe:
        for x in (-2.6, 0, 2.6): b.kasten(H, (1.9, .2, 2.0), (x, 5.86, 21.4), fase=.05); [b.kasten(D, (1.5, .03, .12), (x, 5.965, 20.8 + i * .3), fase=0) for i in range(5)]
        for z, e in ((23.0, 1), (19.8, -1)):                              # Schildkasten mit zwei Strahlern, daneben Lüftung
            b.kasten(M, (6.3, 1.0, .07), (0, 4.45, z), fase=.03); b.kasten(D, (6.0, .82, .03), (0, 4.45, z + e * .035), fase=0)
            for q in (-3.72, 3.72): wandtafel(b, an_wand(q, 4.6, z, 0 if e > 0 else PI), .86, 1.3, H, 'l')
            for q in (-2.2, 2.2): b.kasten(D, (.7, .1, .3), (q, 5.12, z + e * .18), fase=.03); b.kasten('leucht_licht', (.6, .02, .14), (q, 5.065, z + e * .2), fase=0)
    b.kasten(T, (5.4, .035, .04), (0, 3.74, 23.02), fase=0); b.kasten(T, (5.4, .035, .04), (0, 3.74, 19.78), fase=0); b.kasten('gummi', (5.2, .03, 3.0), (0, .015, 21.4), fase=0)
    b.schrift('leucht_licht', text, .56, (0, 4.45, 23.06), (0, 0, 1), (1, 0, 0), fett=True); b.schrift('leucht_licht', text, .56, (0, 4.45, 19.74), (0, 0, -1), (-1, 0, 0), fett=True)
def wandstueck(b, j):                                                      # Hallenwand, 6° breit: Brüstung mit Tafeln, Glas, Pfosten, Handlauf
    a = math.radians(6 * j + 3); L = 2 * PI * 21 / 60; q = lambda r, y=0.0, w=a: Vector((math.sin(w) * r, y, math.cos(w) * r)); quer = Vector((math.cos(a), 0, -math.sin(a))) * L * .48
    b.kasten(D, (L * .99, .84, .8), q(21.0, .43), (0, a, 0), fase=.03); b.kasten(H, (L * .99, .07, 1.0), q(21.0, .88), (0, a, 0), fase=.022)
    for e in (-1, 1): wandtafel(b, Matrix.Translation(q(21.0 + e * .4, .5)) @ Matrix.Rotation(a + (0 if e > 0 else PI), 4, 'Y'), L * .98, .66, [H, H, P][j % 3], 'lgkg'[j % 4], .045); b.kasten(M, (L * .98, .14, .1), q(21.0 + e * .42, .09), (0, a, 0), fase=.02)
    b.kasten('glas_kanzel', (L * 1.02, 2.1, .06), q(21.0, 1.97), (0, a, 0), fase=0); b.kasten(D, (L * 1.02, .08, .16), q(21.0, 2.98), (0, a, 0), fase=.015)
    b.kasten(M, (.12, 2.2, .34), q(21, 1.95, a + PI / 60), (0, a + PI / 60, 0), fase=.03); b.kasten(T, (L * .94, .025, .03), q(21.5, .84), (0, a, 0), fase=0)
    if not b.stufe: b.stab(W, q(20.36, 1.02) - quer, q(20.36, 1.02) + quer, .028, 10); b.stab(D, q(20.36, 1.02), q(20.55, .9), .018, 6)
def wandring(b):                                                           # Tafeln und Halter auf dem Ring über dem Glas, Platten rund um die Halle
    for j in range(60 if not b.stufe else 0): a = j * PI / 30; b.kasten([H, M][j % 2], (2.1, .44, .06), (math.sin(a) * 21.71, 3.25, math.cos(a) * 21.71), (0, a, 0), fase=.02); a += PI / 60; b.kasten(D, (.1, .9, 1.42), (math.sin(a) * 21.05, 3.5, math.cos(a) * 21.05), (0, a, 0), fase=.02)
    n = 60 if not b.stufe else 30; v = lambda r, i: Vector((math.sin(2 * PI * i / n) * r, -.02, math.cos(2 * PI * i / n) * r))
    b.drehkoerper(D, [(21.0, -.02), (25.0, -.02), (25.0, -.4), (21.0, -.4)], (0, 0, 0), LIEGE, 72)
    for j in range(n):
        for r0, r1 in ((21.6, 23.25), (23.3, 24.95)): I.feld(b, DD if (j * 7) % 11 == 0 else DB, [v(r0, j), v(r0, j + 1), v(r1, j + 1), v(r1, j)][::1], dick=.03, luft=.025, fase=0, raster=4)
