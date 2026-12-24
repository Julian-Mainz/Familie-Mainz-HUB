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
KISTENMARKE = ['NW']                                                       # Aufdruck, andere Stationen tragen ihren eigenen ein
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
                I.kasten_an(t, H, E, (.38, .2, .012), (0, y * .42, .012), fase=0); I.text_an(t, D, E, KISTENMARKE[0] + ' ' + nr, .085, (0, y * .42, .019))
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
        for r0, r1 in ((21.6, 23.25), (23.3, 24.95)): I.feld(b, DD if (j * 7) % 11 == 0 else DB, [v(r0, j + 1), v(r0, j), v(r1, j), v(r1, j + 1)], dick=.03, luft=.025, fase=.01, raster=4, hoch=.015)

# ---------- Halle: Boden, Tresen, Pflanzen, Bänke, Leuchter ----------
def kreis(r, a, y=0.0): return Vector((math.sin(a) * r, y, math.cos(a) * r))
def hallenboden(b, tore):                                                  # Platten rund 1,3 × 1,5 m, dunkle Wege zu den Toren, heller Ring in der Mitte
    r = 3.7; k = 0
    while r < 20.5:
        r1 = min(20.55, r + 1.3); r1 = 20.55 if 20.55 - r1 < .6 else r1; n = 12 * max(1, round(2 * PI * (r + r1) / 2 / 1.5 / 12))
        for i in range(n):
            a0, a1 = 2 * PI * i / n, 2 * PI * (i + 1) / n; g = math.degrees((a0 + a1) / 2); weg = min(abs((g - t + 180) % 360 - 180) for t in tore) * PI / 180 * r < 1.5
            m = FC if 12.2 < r + .1 and r1 < 14.2 and not weg else FB if weg or (i * 7 + k * 5) % 13 == 0 else FA
            I.feld(b, m, [kreis(r, a1), kreis(r, a0), kreis(r1, a0), kreis(r1, a1)], dick=.03, luft=.012, fase=.006, raster=1.7, hoch=-.005)
        r = r1; k += 1
    for r_, w in ((4.6, .05), (13.9, .06)): b.drehkoerper(D, [(r_ - w - .05, .02), (r_ + w + .05, .02), (r_ + w + .05, .031), (r_ - w - .05, .031)], (0, 0, 0), LIEGE, 90); b.drehkoerper(T, [(r_ - w / 2, .03), (r_ + w / 2, .03), (r_ + w / 2, .036), (r_ - w / 2, .036)], (0, 0, 0), LIEGE, 90)
    for g in tore:
        a = math.radians(g)
        for r_ in (6.2, 8.2, 10.2, 12.0, 15.6, 17.4): b.kasten(D, (.16, .01, 1.1), kreis(r_, a, .028), (0, a, 0), fase=0); b.kasten(T if g != 36 else 'leucht_bernstein', (.06, .008, 1.0), kreis(r_, a, .034), (0, a, 0), fase=0)
        for s in (-1, 1): b.kasten(W, (.03, .008, 13.6), kreis(12.2, a, .025) + Vector((math.cos(a), 0, -math.sin(a))) * s * 1.62, (0, a, 0), fase=0)      # Messingleisten neben den Wegen
def tresen(b):
    n = 24; w = 2 * PI * 3.1 / n
    for i in range(n):
        g = 360 * (i + .5) / n
        if abs(g - 180) < 22: continue
        a = math.radians(g); V = Matrix.Translation(kreis(3.4, a, .56)) @ Matrix.Rotation(a, 4, 'Y'); quer = Vector((math.cos(a), 0, -math.sin(a)))
        b.kasten(D, (w * 1.09, .94, .46), kreis(3.15, a, .49), (0, a, 0), fase=.02); m = [P, H, H][i % 3]; k = w * 1.09
        I.kasten_an(b, m, V, (k - .02, .6, .05), (0, 0, 0), fase=.02); I.kasten_an(b, D, V, (k - .2, .4, .008), (0, 0, .024), fase=0); I.kasten_an(b, 'stoff_holz' if i % 3 else m, V, (k - .23, .37, .02), (0, 0, .026), fase=.008)
        for sx in (-1, 1): [I.punkt_an(b, W, V, .011, (sx * (k / 2 - .055), sy * .245, .027), 8) for sy in (-1, 1)]
        I.kasten_an(b, T, V, (k, .018, .02), (0, .35, .01), fase=0); I.kasten_an(b, M, V, (k, .12, .04), (0, -.46, -.02), fase=.01)
        b.kasten(D, (w * 1.18, .05, .84), kreis(3.12, a, .99), (0, a, 0), fase=.015); b.kasten('stoff_holz', (w * 1.15, .035, .78), kreis(3.12, a, 1.03), (0, a, 0), fase=.012); b.kasten(W, (w * 1.2, .05, .025), kreis(3.535, a, 1.02), (0, a, 0), fase=.008)
        b.stab(W, kreis(3.56, a, .17) - quer * k * .54, kreis(3.56, a, .17) + quer * k * .54, .022, 10); b.stab(D, kreis(3.4, a, .17), kreis(3.56, a, .17), .014, 6)
        if i % 4 == 1: L = Matrix.Translation(kreis(2.86, a, 1.27)) @ Matrix.Rotation(a + PI, 4, 'Y') @ Matrix.Rotation(-.25, 4, 'X'); I.kasten_an(b, D, L, (.52, .34, .03), fase=.012); I.kasten_an(b, 'leucht_anzeige', L, (.47, .29, .006), (0, 0, .015), fase=0); b.stab(W, kreis(2.9, a, 1.05), kreis(2.9, a, 1.2), .018, 8); b.kasten(M, (.2, .02, .16), kreis(2.95, a, 1.06), (0, a, 0), fase=.006); b.kasten(M, (.38, .018, .13), kreis(2.8, a, 1.056), (0, a, 0), fase=.006)
    # Was auf dem Tresen steht: Becher, Bauplan-Rollen, Werkzeugkasten, Holzklötze, Klingel
    auf = lambda g, r=3.15, y=1.048: kreis(r, math.radians(g), y)
    for g, m in ((18, O), (100, P), (262, H)): p = auf(g); b.zylinder(m, .042, .038, .1, p + Vector((0, .05, 0)), LIEGE, 18, fase=.004); b.zylinder(D, .035, .035, .004, p + Vector((0, .1, 0)), LIEGE, 14); b.ring(m, .028, .007, p + Vector((.052, .05, 0)), (0, 0, 0), 14, 6)
    for j, g in enumerate((40, 41.5, 43)): a = math.radians(g + 45); b.stab(H, auf(g) + Vector((-math.sin(a) * .22, .03, -math.cos(a) * .22)), auf(g) + Vector((math.sin(a) * .22, .03, math.cos(a) * .22)), .026, 14)
    p = auf(318); b.kasten(O, (.42, .18, .2), p + Vector((0, .1, 0)), (0, 5.5, 0), fase=.02); b.kasten(D, (.43, .02, .21), p + Vector((0, .15, 0)), (0, 5.5, 0), fase=.004); b.ring(W, .07, .012, p + Vector((0, .2, 0)), (0, 5.5, 0), 18, 8)
    for x, y, z, d in ((0, 0, 0, .3), (.13, 0, .05, 1.1), (.05, .1, .03, .6)): b.kasten('stoff_holz', (.11, .1, .11), auf(292) + Vector((x, y + .05, z)), (0, d, 0), fase=.008)
    p = auf(8, 3.35); b.zylinder(D, .05, .055, .015, p + Vector((0, .008, 0)), LIEGE, 20); b.kugel(W, .042, p + Vector((0, .015, 0)), True, 18); b.zylinder(O, .008, .008, .02, p + Vector((0, .062, 0)), LIEGE, 8)
    b.zylinder(M, 1.15, 1.25, .1, (0, .05, 0), LIEGE, 48, fase=.03); b.ring(T, 1.1, .012, (0, .1, 0), LIEGE, 48, 6); b.zylinder(D, .9, .9, .02, (0, .105, 0), LIEGE, 40); [b.zylinder(W, .02, .02, .012, kreis(1.0, j * PI / 6, .104), LIEGE, 8) for j in range(12)]
# Blatt mit Schwung: steigt auf, neigt sich nach außen, in der Mitte gefaltet
def blatt(b, m, p, a, lang, breit, steil, fall):
    bm = bmesh.new(); n = 7; q = Vector(p); w = steil; R = Vector((math.cos(a), 0, -math.sin(a))); reihen = []
    for i in range(n + 1):
        t = i / n; vor = Vector((math.sin(a) * math.cos(w), math.sin(w), math.cos(a) * math.cos(w))); hoch = R.cross(vor); hoch = hoch if hoch.y > 0 else -hoch; k = breit * (max(0, math.sin(PI * min(1, .08 + t * .92))) ** .75) * .5 + .004
        reihen.append([bm.verts.new(q + R * s * k + hoch * abs(s) * k * .35) for s in (-1, 0, 1)]); q = q + vor * lang / n; w -= fall / n
    for u, v in zip(reihen, reihen[1:]):
        for j in (0, 1): bm.faces.new((u[j], u[j + 1], v[j + 1], v[j]))
    b._rein(m, bm)
def beet(b, c, rnd):                                                       # rundes Beet: Rand mit Fugen und Lichtlinie, Erde, große Blätter, Farn, Steine
    b.drehkoerper(H, [(1.5, .0), (1.72, .1), (1.75, .46), (1.72, .5), (1.5, .5), (1.46, .46), (1.45, .2), (.1, .2)], c, LIEGE, 48); b.drehkoerper(D, [(1.42, .0), (1.6, .0), (1.6, .06), (1.42, .06)], c, LIEGE, 40); b.drehkoerper('erde', [(1.46, .4), (1.0, .45), (.5, .49), (.02, .5)], c, LIEGE, 36); b.ring(T, 1.7, .012, tuple(c + Vector((0, .075, 0))), LIEGE, 60, 6)
    for j in range(12): a = j * PI / 6; b.kasten(D, (.02, .4, .012), c + kreis(1.742, a, .29), (0, a, 0), fase=0)
    for j in range(16): a, r = rnd.random() * 6.28, .3 + rnd.random() * 1.0; s = .05 + rnd.random() * .07; b.kugel(M, s, c + kreis(r, a, .46), seg=8, scale=(1.3, .7, 1))
    for j in range(6):                                                     # große Pflanzen
        p = c + kreis(.12 + .17 * j, j * 2.4, .44)
        for k in range(6): a = j * 1.1 + k * 1.05 + rnd.random() * .5; blatt(b, 'blatt' if (j + k) % 3 else 'blatt_hell', p, a, 1.15 + rnd.random() * .75, .2 + rnd.random() * .1, 1.45 - rnd.random() * .3, .9 + rnd.random() * .9)
    for j in range(13):                                                    # Farn und Gras am Rand
        p = c + kreis(1.12 + rnd.random() * .18, j * .4833 + rnd.random() * .2, .42)
        for k in range(9): blatt(b, 'blatt_hell' if j % 2 else 'blatt', p, k * .698 + rnd.random() * .4, .32 + rnd.random() * .22, .045, 1.25, 1.4 + rnd.random() * .6)
def bank(b, c, a):                                                         # gebogene Bank am Beet: Gestell, Holzleiste, Polster mit Naht und Knopf
    for j in range(10):
        g = a + PI + (j - 4.5) * .3; L = Matrix.Translation(c + kreis(2.35, g)) @ Matrix.Rotation(g, 4, 'Y'); m = 'stoff_petrol' if j % 3 else 'stoff_sand'
        I.kasten_an(b, D, L, (.7, .1, .4), (0, .05, 0), fase=.015); I.kasten_an(b, M, L, (.735, .2, .54), (0, .22, 0), fase=.015); I.kasten_an(b, 'stoff_holz', L, (.72, .07, .02), (0, .27, .275), fase=.006); I.kasten_an(b, T, L, (.7, .012, .012), (0, .115, .262), fase=0)
        I.kasten_an(b, m, L, (.715, .13, .58), (0, .395, 0), fase=.045); I.kasten_an(b, D, L, (.722, .008, .586), (0, .385, 0), fase=0); I.rund_an(b, m, L, .022, .012, (0, .461, 0), (PI / 2, 0, 0), 12)
def leuchter(b):                                                           # Ring mit fünf Strahlen: Segmente mit Fuge, Halter, Kühlrippen, Seile
    b.ring(H, 7.0, .2, (0, 10.62, 0), LIEGE, 80, 10); b.ring('leucht_licht', 7.0, .075, (0, 10.45, 0), LIEGE, 80, 6)
    for j in range(20): a = j * PI / 10; b.kasten(D, (.1, .46, .5), kreis(7, a, 10.62), (0, a, 0), fase=.03); b.kasten(M, (1.3, .06, .26), kreis(7, a + PI / 20, 10.83), (0, a + PI / 20, 0), fase=.015)
    for i in range(5):
        a = 2 * PI * i / 5; b.stab(W, kreis(7, a, 10.8), kreis(3.6, a, 17.9), .035, 8); b.kasten(H, (.46, .14, 3.9), kreis(9.2, a, 10.6), (0, a, 0), fase=.03); b.kasten('leucht_licht', (.18, .05, 3.6), kreis(9.2, a, 10.51), (0, a, 0), fase=0); b.kasten(D, (.5, .2, .1), kreis(7.35, a, 10.6), (0, a, 0), fase=.02); b.kasten(D, (.5, .2, .1), kreis(11.1, a, 10.6), (0, a, 0), fase=.02)
B.MATERIALIEN.update({'erde': ((.035, .026, .02), .95, 0, None, 0), 'blatt': ((.03, .125, .045), .5, 0, None, 0), 'blatt_hell': ((.075, .21, .06), .5, 0, None, 0)})
