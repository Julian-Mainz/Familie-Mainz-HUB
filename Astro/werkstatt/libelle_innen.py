# Astro räumt auf – Kundschafter Libelle L3 von innen (Teil 12)
# Aufruf: blender -b -P Astro/werkstatt/libelle_innen.py -- Astro/modelle/si-l3.glb
# Ein Deck auf y 1,35: Kabine z −0,85..4,5 mit Schleuse rechts (z 2,42..4,08), davor das Cockpit hinter den Glasaugen.
# Der Pilotenplatz ist das Cockpit aus cockpit.py (Auge bei 0 / 2,66 / 5,5). Wege, Türen und Bildschirme stehen in js/daten/schiffsraeume.js.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, innenausbau as I
from innenausbau import H, M, D, O, T, WARM, KALT, TUERKIS, BERNSTEIN, feld, flaeche
from mathutils import Matrix, Vector
import random
PI = math.pi; P = 'container_petrol'
Y = 1.35
LUKE = (-2.7, -1.2, 1.22, 3.5, 2.42, 4.08)
def sp(r): return r + [(-x, y) for x, y in reversed(r)]
HECK = sp([(1.2, Y), (1.62, 2.1), (1.62, 2.7), (1.15, 3.55), (.5, 3.75)])
WAND = sp([(1.5, Y), (1.98, 2.1), (1.98, 2.7), (1.4, 3.7), (.6, 3.95)])
VORN = sp([(1.42, Y), (1.88, 2.05), (1.88, 2.65), (1.32, 3.55), (.55, 3.8)])
KOPF = sp([(1.1, Y), (1.62, 1.95), (1.62, 2.65), (1.15, 3.55), (.45, 3.76)])
KAMMER = dict(x0=-1.98, x1=-.72, z0=2.42, z1=4.08, y0=Y, y1=3.45, aussen=(-2.02, -2.14))
def kammer(b, fest): I.kammer(b, fest, **KAMMER)
# Wie weit außen die senkrechte Bordwand der Kabine an der Stelle z steht (Vorderkante der Polster und Felder, y 2,1..2,7; Felder von raum() ab −0,85 je 0,8125 lang)
def bordwand(z):
    ecken = [-.85 + .8125 * i for i in range(5)]; wand = lambda z: 1.62 + .36 * min(1, (z + .85) / 1.15)
    for a, c in zip(ecken, ecken[1:]):
        if z <= c + 1e-6: return wand(a) + (wand(c) - wand(a)) * (z - a) / (c - a) - .06

def innen(b):
    rnd = random.Random(12)
    # ---------- Kabine: rechts läuft die Wand bis zur Schleuse ----------
    L = I.raum(b, [(-.85, HECK), (.3, WAND), (2.4, WAND)], [['p'], ['p'], ['g'], ['g', 'l', 'g'], ['m', 'd'], ['g', 'l', 'g'], ['g'], ['g'], ['m']], .82, 41)
    L2 = I.raum(b, [(2.4, WAND), (4.5, VORN)], [['m'], ['g', 'm'], ['g'], ['g'], ['d', 'm'], ['g'], ['x'], ['x'], ['x']], .84, 42, auslassen=lambda i, a, c: i > 5)
    I.spant(b, L(-.78), licht=None); I.spant(b, L(1.42)); I.spant(b, L2(2.42), kanten=(0, 1, 2, 3, 4, 5)); I.spant(b, L2(4.44)); I.boden(b, -1.55, 1.55, -.85, 4.5, Y, .95)
    for z, y in ((.2, 3.86), (2.0, 3.95), (3.55, 3.83)): I.deckenlicht(b, .1 if z > 3 else 0, y, z, .42, .95, WARM, 1.25, 4.2)
    # Rückwand mit Scannerkern: runde Klappe mit Leuchtring, dahinter der Hinterleib
    I.schott(b, -.85, 1, HECK, (-.001, .001, Y + .01), Y, ('m', 'o', 'g'), rahmen=None, dick=.06); F = Matrix.Translation(Vector((0, 2.5, -.77)))
    I.rund_an(b, D, F, .72, .06, seg=40, fase=.015); I.rund_an(b, H, F, .58, .1, seg=40, fase=.02); I.rund_an(b, T, F, .64, .066, seg=40); I.rund_an(b, D, F, .34, .12, seg=32, fase=.01); I.rund_an(b, 'leucht_kern', F, .24, .13, seg=28); b.lampe((0, 2.5, -.35), TUERKIS, .55, 2.6)
    for i in range(8): a = i / 8 * 2 * PI; I.rund_an(b, 'metall_blank', F, .02, .02, (.5 * math.cos(a), .5 * math.sin(a), .055), seg=8)
    K = Matrix.Translation(Vector((0, 3.36, -.76))); I.kasten_an(b, D, K, (.95, .15, .05), fase=.012); I.text_an(b, 'leucht_tuerkis', K, 'SCANNERKERN', .095, (0, 0, .028))
    # links Koje und Funkplatz, rechts Küche und Anzug
    b.rahmen((1.96, Y, .34), -PI / 2); I.koje(b, 2.0, .84, (.42,), 2.1, wand=lambda x: 1.96 - bordwand(.34 + x), orte=(.68, .33, -.12)); b.rahmen()
    b.rahmen((1.9, Y, 2.55), -PI / 2); I.pult(b, 1.5, 2, .95, .5, (.12, .1)); b.rahmen(); b.lampe((1.2, Y + 1.4, 2.55), TUERKIS, .25, 1.8)
    b.rahmen((-1.9, Y, .1), PI / 2); I.kueche(b, 1.4, .52, 1.35, False, wand=[(x, 1.9 - bordwand(.1 - x) + .012) for x in (-.7, -.675, .1375, .7)]); b.rahmen((-1.92, Y, 1.5), PI / 2); I.anzugplatz(b, .95, 2.1); b.rahmen()
    for m, g, h, x, z in ((P, .19, .27, -1.5, -.49), (O, .12, .2, -1.72, .73)): b.kasten(m, (g, h, g), (x, Y + .942 + h / 2, z), fase=.025)      # Vorratsdosen auf der Arbeitsplatte
    # ---------- Schleuse ----------
    I.wand_x(b, KAMMER['x1'] + .1, 1, 2.4, 4.1, Y, 3.93, (2.75, 3.75, Y + 2.05), rnd); I.tuerrahmen(b, (KAMMER['x1'] + .05, Y, 3.25), 1.0, 2.05, PI / 2, .1, O); kammer(b, False)
    K = Matrix.Translation(Vector((KAMMER['x1'] + .15, 3.66, 3.25))) @ Matrix.Rotation(PI / 2, 4, 'Y'); I.kasten_an(b, D, K, (1.0, .16, .05), fase=.012); I.text_an(b, 'leucht_bernstein', K, 'SCHLEUSE', .1, (0, 0, .028))
    for z, s in ((2.4, -1), (4.1, 1)):                                   # Stirnseiten der Schleuse zur Kabine und zum Cockpit
        Q = [(-.62, Y), (-1.5, Y), (-1.96, 2.1), (-1.96, 2.7), (-1.4, 3.68), (-.62, 3.92)]; p = lambda i: (Q[i][0], Q[i][1], z)
        for a, c, u, o, m in ((-1.9, -.62, Y, 2.35, M), (-1.9, -.62, 2.35, 2.55, O), (-1.7, -.62, 2.55, 3.6, H)): V = [(a, u, z), (c, u, z), (c, o, z), (a, o, z)] if s > 0 else [(c, u, z), (a, u, z), (a, o, z), (c, o, z)]; flaeche(b, D, V, hoch=-.02); feld(b, m, V)
    # ---------- Cockpit ----------
    L3 = I.raum(b, [(4.5, VORN), (6.45, KOPF)], [['m'], ['g', 'p', 'm'], ['m', 'g', 'g'], ['g'], ['d', 'm', 'd'], ['g'], ['m', 'g', 'g'], ['g', 'p', 'm'], ['m']], .65, 43)
    Z = I.raum(b, [(4.08, WAND), (4.5, VORN)], [['x'], ['x'], ['x'], ['x'], ['x'], ['x'], ['g'], ['g'], ['m']], .5, 44, auslassen=lambda i, a, c: i < 6)
    I.spant(b, L3(5.15), licht=T); I.boden(b, -1.45, 1.45, 4.5, 6.9, Y, .95); [I.deckenlicht(b, s * .62, 3.72, 5.0, .1, .7, KALT, .3, 3.0) for s in (-1, 1)]
    b.kasten(M, (1.5, .14, 1.5), (0, Y + .07, 5.75), fase=.03); b.kasten(T, (1.3, .02, .012), (0, Y + .08, 4.995), fase=0); b.kasten('warn', (1.0, .008, .05), (0, Y + .143, 5.03), fase=0)
    b.rahmen((0, Y + .13, 5.35)); I.sitz(b, .36); b.rahmen()
    b.kasten(P, (.4, .56, .035), (0, Y + 1.0, 5.0), (-.1, 0, 0), fase=.014); K = Matrix.Translation(Vector((0, Y + 1.08, 4.968))) @ Matrix.Rotation(PI, 4, 'Y'); I.text_an(b, 'leucht_tuerkis', K, 'L3', .16)       # Rückenlehne mit Schriftzug
    for s in (-1, 1): b.lampe((s * 1.0, Y + 1.15, 5.9), TUERKIS, .16, 1.8); b.kasten(M, (.5, .6, 1.2), (s * 1.22, Y + .3, 5.85), fase=.03); b.kasten(H, (.52, .05, 1.22), (s * 1.22, Y + .62, 5.85), fase=.018); b.kasten(T, (.42, .014, .012), (s * 1.22, Y + .1, 5.245), fase=0)
def tuer(name, w, h, seite):
    b = I.Innen('TUER_%s_%s' % (name, 'A' if seite < 0 else 'B')); I.tuerfluegel(b, w, h, seite); b.lampe((0, h, 1.2), WARM, .8); b.lampe((0, h, -1.2), KALT, .8); return b

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '20')); B.leeren(); obs = []; b = I.Innen('INNEN'); innen(b)
    for t in [b, *(tuer('SCHLEUSE', 1.0, 2.05, s) for s in (-1, 1))]: lampen = t.lampen; ob = t.fertig(); B.uv_wie_spiel(ob, 1.0); I.licht_backen(ob, lampen, proben=pr); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
