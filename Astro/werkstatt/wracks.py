# Astro räumt auf – Wracks und Wracksegmente (Teil 11, eigene Entwürfe)
# Aufruf: blender -b -P Astro/werkstatt/wracks.py -- Astro/modelle/wracks.glb      (NUR=stufe,sat baut nur diese)
# Gebaut wird mit z als Längsachse, gespeichert mit y als Längsachse – gleiche Lage und Größe wie die Code-Modelle in js/wrecks.js,
# damit Trefferkugel, Panzerplatten und Bergung unverändert bleiben. Je Teil drei Detailstufen (<name>_LOD0…2).
import sys, os, math, random
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B
from truemmer import *

sp = lambda x, y, z: (x, z, -y)                                   # Bau-Achsen → Spiel-Achsen (für Rußflecken)
X = lambda a: Matrix.Rotation(a, 4, 'X')
Y = lambda a: Matrix.Rotation(a, 4, 'Y')
Zr = lambda a: Matrix.Rotation(a, 4, 'Z')
T = lambda x, y, z: Matrix.Translation((x, y, z))
def rohrhaut(b, mat, r, z0, z1, feld=None, nu=64, nv=40, innen=E('primer'), dick=.05, biegung=.25, welle=None):
    p = (lambda u, v: zyl(r + (welle(u, z0 + (z1 - z0) * v) if welle else 0), 2 * PI * u, z0 + (z1 - z0) * v))
    haut(b, mat, p, nu, nv, (lambda u, v: feld(p(u, v))) if feld else None, dick, innen, E('blank'), True, biegung, kern=(0, 0, (z0 + z1) / 2))
def kachelplatte(b, mat, r, a0, a1, z0, z1, dick=.06, feld=None, nu=6, nv=5, innen=E('stahl'), biegung=0):    # gebogene Platte auf einem Zylinder
    p = lambda u, v: zyl(r, a0 + (a1 - a0) * u, z0 + (z1 - z0) * v)
    haut(b, mat, p, nu, nv, (lambda u, v: feld(p(u, v))) if feld else None, dick, innen, mat, False, biegung, kern=(0, 0, (z0 + z1) / 2))

# ---------- Raketenstufe: Radius 1,6, z −7,2 (Düse) bis 6,2 (Risskante) ----------
def stufe(b):
    r = random.Random(3); LO = ((1.45, -.75, 1.7), (1.1, 1.1, 1.25))
    feld = lambda q: min(riss(q, 5.55, q.z, .75, 2), loch(q, *LO, .45, 1))
    # Haut in vier Zonen mit eigener Farbe; das Risskantenfeld läuft durch
    rohrhaut(b, L('weiss'), 1.6, -4.7, -.75, feld, 48, 13); rohrhaut(b, L('orange'), 1.6, .75, 1.55, feld, 48, 4); rohrhaut(b, L('weiss'), 1.6, 1.55, 6.3, feld, 56, 22)
    rohrhaut(b, L('hell'), 1.62, -.75, .75, feld, 144 if not b.stufe else 48, 3, biegung=.1, welle=(lambda u, z: .035 * (1 if math.sin(u * 2 * PI * 36) > 0 else -1)) if not b.stufe else None)
    # Schachbrett (Rollmarken) und Schriftzug als Lack auf der Haut
    for i in range(8):
        for k in range(2):
            if (i + k) % 2: kachelplatte(b, L('schwarz'), 1.612, i * PI / 4, (i + 1) * PI / 4, -4.6 + k * .7, -3.9 + k * .7, .008, None, 8, 1)
    for i, c in enumerate('HERMES'): M = radial(1.625, PI * 1.32, -.95 - i * .52 + 0); b.schrift(L('dunkel'), c, .5, tuple(M.translation), tuple(M.col[2].xyz), tuple(-M.col[1].xyz), dicke=.004, fett=True)
    for z in (-4.72, -.78, .78, 4.35): reif(b, E('alu'), 1.625, .035, None, 48, 6, (0, 0, z))
    for z in (-4.2, -3.3, -2.4, -1.5, -.4, .4, 1.3, 2.2, 3.1, 4.0, 4.8): spant(b, E('primer'), 1.55, z, .1, .05)
    if b.stufe < 2:
        for i in range(24): a = 2 * PI * i / 24; o = 4.9 + .5 * rausch(zyl(1.6, a, 5), 1.1, 2); b.kasten(E('primer'), (.09, .04, o + 4.6), zyl(1.5, a, (o - 4.6) / 2), (0, 0, a), .01)
    # innen: Tankböden, Heliumkugeln, Leitungen
    dreh(b, E('alu'), [(1.5, 3.4), (1.38, 3.85), (1.05, 4.2), (.55, 4.4), (.12, 4.45)], None, 40); dreh(b, L('schaum'), [(.12, 4.4), (.55, 4.35), (1.05, 4.15), (1.38, 3.8), (1.5, 3.4)], None, 40)
    rolle(b, E('stahl'), .2, .2, .12, T(0, 0, 4.47), 20, True, .02); schlauch(b, E('alu'), [(0, 0, 4.5), (.1, .1, 5), (.7, .3, 5.3), (1.0, .2, 6.1)], .09, 10, 8)
    dreh(b, L('schaum'), [(1.5, -1.5), (1.3, -1.1), (.8, -.85), (.05, -.75)], None, 32)
    for a, z in ((.0, .35), (-.75, .1), (-1.35, .4), (.75, .1)): b.kugel(E('schwarz'), .42, tuple(zyl(.85, a, z)), seg=20); reif(b, E('stahl'), .43, .025, T(*zyl(.85, a, z)) @ X(PI / 2), 24, 5)
    bueschel(b, r, (1.2, -.6, .7), (1, -.6, .15), 1.5, 7, .024); bueschel(b, r, (-.6, 1.2, 5.2), (-.3, .5, 1), 1.3, 5)
    # außen: Kabelkanal, Leitung mit Halterungen
    b.kasten(L('hell'), (.24, .3, 8.6), zyl(1.68, 2.2, -.35), (0, 0, 2.2), .06)
    for z in (-3.6, -2.2, -.8, .6, 2.0, 3.4): b.kasten(E('stahl'), (.27, .42, .09), zyl(1.68, 2.2, z), (0, 0, 2.2), .02)
    schlauch(b, E('alu'), [zyl(1.78, 3.9, -4.6), zyl(1.8, 3.9, -2), zyl(1.8, 3.9, 1), zyl(1.8, 3.92, 3), zyl(2.2, 4.1, 3.9)], .1, 12, 5)
    for z in (-4, -2.7, -1.4, -.1, 1.2, 2.5): b.kasten(E('dunkel'), (.12, .3, .1), zyl(1.7, 3.9, z), (0, 0, 3.9), .02)
    for k in range(4):                                            # Steuerdüsen am Heck
        M = radial(1.62, k * PI / 2 + .5, -4.35); kiste(b, L('grau'), (.5, .4, .22), M, .06, (0, 0, .08))
        if not b.stufe: duese(b, E('stahl'), .09, .16, M @ T(-.3, 0, .1) @ Y(-PI / 2)); duese(b, E('stahl'), .09, .16, M @ T(0, .24, .12) @ X(-PI / 2)); duese(b, E('stahl'), .09, .16, M @ T(0, -.24, .12) @ X(PI / 2))
    # Heck: Schubgerüst, Turbopumpe, Triebwerk mit Kühlringen
    dreh(b, E('dunkel'), [(1.55, -4.72), (1.4, -4.9), (.6, -5.0), (.05, -5.0)][::-1], None, 40); reif(b, E('stahl'), 1.5, .08, None, 48, 8, (0, 0, -4.88))
    for k in range(8): a = k * PI / 4; b.stab(E('alu'), zyl(1.35, a, -4.85), zyl(.35, a + .2, -5.35), .05, 8)
    dreh(b, E('bronze'), [(.2, -5.0), (.42, -5.15), (.42, -5.5), (.3, -5.72), (.24, -5.8), (.34, -6.0), (.6, -6.35), (.85, -6.75), (1.05, -7.1), (1.2, -7.42)][::-1], None, 40)
    dreh(b, E('schwarz'), [(1.17, -7.42), (1.02, -7.1), (.82, -6.75), (.56, -6.35), (.3, -6.0), (.2, -5.8), (.02, -5.75)][::-1], None, 40); reif(b, E('bronze'), 1.19, .035, None, 40, 6, (0, 0, -7.42))
    for ra, z in ((.47, -6.15), (.66, -6.42), (.83, -6.7), (.98, -6.97)): reif(b, E('stahl'), ra, .03, None, 36, 6, (0, 0, z))
    for a in (.4, 2.4): rolle(b, E('stahl'), .2, .2, .5, T(*zyl(.62, a, -5.35)), 16, True, .04); schlauch(b, E('kupfer'), [zyl(.62, a, -5.1), zyl(.95, a + .3, -5.2), zyl(.9, a + .6, -5.6), zyl(.45, a + .5, -5.75)], .055, 8, 6)
    for a in (1.3, 4.2): b.stab(E('blank'), zyl(1.2, a, -4.95), zyl(.72, a, -6.45), .035, 8); b.stab(E('dunkel'), zyl(1.2, a, -4.95), zyl(.97, a, -5.65), .065, 8)
    einschlaege(b, r, 22, lambda q: (lambda a, z: (zyl(1.602, a, z), zyl(1, a, 0)))(q.uniform(1.0, 5.0), q.uniform(-3.8, 4)))
    if not b.stufe: nietreihe(b, E('hell'), [(zyl(1.602, 2 * PI * i / 60, z), zyl(1, 2 * PI * i / 60, 0)) for z in (-4.6, 1.63, 4.25) for i in range(60)], .014)
stufe_d = russ([(sp(1.4, -.7, 1.7), 2.3, .85), (sp(0, 0, 6.0), 1.9, .75), (sp(0, 0, -5.2), 1.5, .5), (sp(0, 0, -7.6), 1.4, .7)], .6, 1, .7, .75)

# ---------- Alter Satellit: Kasten 3 × 3,6 × 3, Flügel bis x ±10,3 ----------
def sat(b):
    r = random.Random(5); g = (2.86, 2.86, 3.46)
    kiste(b, E('dunkel'), (2.6, 2.6, 3.2)); folienkasten(b, F('gold'), g, None, 14, .075, 3, 'xYyzZ'); leisten(b, E('alu'), g, None, .1)
    # offene Seite (+x): Elektronik in Fächern, halbe Folie hängt weg
    for i in range(3):
        for k in range(4):
            if (i, k) == (1, 2): continue
            M = T(1.3, -.86 + i * .86, -1.18 + k * .78); kiste(b, L(('grau', 'hell', 'dunkel', 'grau', 'weiss')[(i * 2 + k) % 5]), (.22 + .1 * ((i + k) % 3), .74, .66), M, .03)
            if not b.stufe:
                M2 = M @ T(.12 + .05 * ((i + k) % 3), 0, 0)
                for q in range(3): rolle(b, E('schwarz'), .05, .05, .06, M2 @ T(0, -.22 + q * .22, .2) @ Y(PI / 2), 10)
                kiste(b, L(('gelb', 'rot', 'weiss')[(i + k) % 3]), (.02, .26, .1), M2, .003, (0, 0, -.12))
    for i in (-.43, .43): kiste(b, E('alu'), (.3, .05, 3.3), T(1.32, i, 0))
    p = lambda u, v: Vector((1.5 + .9 * v * v + .12 * rausch((u * 3, v * 3, 1), 2), -1.4 + 2.8 * u, -1.65 + 1.5 * (1 - v) - .3 * v))
    haut(b, F('gold'), p, 12, 8, lambda u, v: 1 - v + .35 * rausch((u * 4, v * 2, 3), 1.5) - .12, .012, F('silber'), F('gold'))
    bueschel(b, r, (1.4, .1, .4), (1, .2, -.2), 1.3, 8, .022)
    # Flügel: links ganz, rechts abgeknickt mit fehlendem Ende
    for s in (-1, 1):
        rolle(b, E('stahl'), .2, .2, .3, T(s * 1.6, 0, 0) @ Y(PI / 2), 18, True, .03); b.stab(E('alu'), (s * 1.6, 0, 0), (s * 3.3, 0, 0), .07, 10)
        for k in (-1, 1): b.stab(E('alu'), (s * 2.2, 0, 0), (s * 3.35, k * 1.05, .33 * k * s), .04, 8)
        M = T(s * 3.35, 0, 0) @ X(.3 * s + PI)                    # Tafeln schauen wie bisher leicht schräg
        for t in range(3):
            if s > 0 and t == 2:                                  # letzte Tafel: nur noch ein Fetzen
                K = M @ T(s * (2 * 2.32 + .02), 0, 0) @ Y(.85); solartafel(b, r, 1.3, 2.3, 4, 7, K @ T(.68, 0, 0), .45); continue
            K = M @ T(s * (t * 2.32 + 1.15), 0, 0) @ (X(.09) if s > 0 and t == 1 else Matrix()); solartafel(b, r, 2.2, 2.4, 7, 8, K, .06 + .05 * t)
            if t: [kiste(b, E('stahl'), (.16, .2, .12), M @ T(s * t * 2.32, k * .8, 0), .02) for k in (-1, 1)]
    # Schüssel oben, Triebwerk unten, Sternsensoren, Stabantennen
    b.stab(E('alu'), (0, -.4, 1.7), (0, -.5, 2.7), .08, 10); rolle(b, E('dunkel'), .2, .2, .3, T(0, -.5, 2.6) @ X(PI / 2), 14, True, .03); schuessel(b, L('weiss'), 1.45, .42, T(0, -.55, 2.75) @ X(.5) @ T(0, 0, .15), 3, 36, .8)
    duese(b, E('bronze'), .5, .75, T(0, 0, -1.95) @ X(PI), 28); reif(b, E('alu'), .95, .06, None, 36, 8, (0, 0, -1.82))
    for x, y in ((-1.1, 1.1), (1.1, 1.1), (-1.1, -1.1)): duese(b, E('stahl'), .1, .18, T(x, y, -1.85) @ X(PI))
    for k in (0, 1): M = T(-.75 + k * .55, .9, 1.85) @ X(-.5 + k * .3); rolle(b, L('weiss'), .16, .2, .5, M, 16, True, .02); rolle(b, E('schwarz'), .15, .15, .02, M @ T(0, 0, .25), 16)
    for x, y, a in ((1.2, 1.2, .5), (-1.2, -1.2, -.4)): b.stab(E('blank'), (x, y, 1.7), (x + a, y + a * .5, 3.0), .02, 5)
    # Radiator mit Lamellen auf +y
    kiste(b, L('weiss'), (1.9, .06, 1.6), T(0, 1.56, -.5), .02)
    if not b.stufe: [kiste(b, L('hell'), (1.8, .1, .02), T(0, 1.62, -1.2 + i * .2), 0) for i in range(8)]
    kiste(b, 'leucht_bernstein', (.1, .1, .1), T(1.38, 1.38, 1.85), .02)
sat_d = russ([(sp(1.6, 0, 0), 1.5, .45), (sp(8, 0, 0), 2, .4)], .4, 4)

# ---------- Rückkehrkapsel: Kegel, Radius 2,1 unten (z −0,3) bis 0,7 oben (z 2,2), Hitzeschild bis z −1,1 ----------
def kapsel(b):
    r = random.Random(8); R = lambda z: .72 + (2.1 - .72) * max(0, min(1, (2.1 - z) / 2.35))
    LO = ((-1.2, -1.15, .55), (.75, .7, .6)); kegel = lambda u, v: zyl(R(-.2 + 2.3 * v), 2 * PI * u, -.2 + 2.3 * v)
    haut(b, L('creme'), kegel, 56, 16, lambda u, v: loch(kegel(u, v), *LO, .4, 2), .07, E('primer'), E('blank'), True, .3, .5, (0, 0, .9))
    dreh(b, E('dunkel'), [(.05, 1.5), (1.0, 1.4), (1.75, -.1), (1.7, -.3), (.05, -.35)][::-1], None, 32)   # Druckkabine innen
    # Hitzeschild: Ringe aus Kacheln, einige herausgebrochen, dahinter Trägerplatte
    kug = lambda e: (2.16 * math.sin(e), .62 - 1.0 * (1 - 0) + (1 - math.cos(e)) * .62 - .02)
    dreh(b, E('stahl'), [(2.02 * math.sin(e), -1.03 + (1 - math.cos(e)) * .78) for e in [i * PI / 2 / 9 for i in range(10)]], None, 40)
    ringe = [(0, .2, 1)] + [(.2 + k * .22, .42 + k * .22, 6 + 7 * k) for k in range(6)]
    for q0, q1, n in ringe:
        if b.stufe == 2: n = max(1, n // 4)
        for i in range(n):
            if n > 1 and r.random() < .06 and b.stufe < 2: continue
            hoch = .02 * r.random(); a0, a1 = 2 * PI * (i + .035) / n, 2 * PI * (i + .965) / n; e0, e1 = q0 * 1.02 + .008, min(1.55, q1 * 1.02)
            def p(u, v, a0=a0, a1=a1, e0=e0, e1=e1, h=hoch): e = e0 + (e1 - e0) * v; return zyl((2.13 + h) * math.sin(e), a0 + (a1 - a0) * u, -1.11 - h + (1 - math.cos(e)) * .8)
            haut(b, L('hitze' if r.random() < .75 else 'schwarz'), p, 3 if n > 6 else 8, 2, None, .06 if b.stufe == 0 else 0, L('schwarz'), L('schwarz'), kern=(0, 0, .5))
    reif(b, E('stahl'), 2.12, .07, None, 56, 8, (0, 0, -.27))
    # Fenster, Luke (einen Spalt offen), Fallschirmfach, Steuerdüsen
    def auf(a, z, h=0): n = Vector((math.cos(a), math.sin(a), .587)).normalized(); return lage(zyl(R(z), a, z) + n * h, n, (0, 0, 1))
    for a in (.75, 1.35, 2.75): M = auf(a, 1.05); rolle(b, E('stahl'), .3, .27, .12, M, 24, True, .025); rolle(b, 'w_solar.glas', .2, .2, .02, M @ T(0, 0, .065), 24); reif(b, E('alu'), .22, .025, M, 24, 6, (0, 0, .065))
    M = auf(2.05, .75); kiste(b, E('schwarz'), (1.12, .92, .05), M, .02); K = M @ T(0, .46, .06) @ X(-.5) @ T(0, -.46, 0); kiste(b, L('creme'), (1.08, .88, .1), K, .07); kiste(b, L('orange'), (.5, .1, .06), K, .02, (0, -.25, .06)); rolle(b, E('dunkel'), .12, .12, .04, K @ T(.25, .1, .06), 18)
    for k in (-1, 1): kiste(b, E('stahl'), (.14, .12, .14), M @ T(k * .35, .5, .06), .02)
    for a in (-.45, .15, 3.6):
        M = auf(a, .3, .02); kiste(b, L('grau'), (.34, .5, .1), M, .03)
        for k in (-1, 1): duese(b, E('schwarz'), .085, .1, M @ T(0, k * .12, .05))
    for k in range(3): b.schrift(L('dunkel'), 'K07'[k], .42, tuple(auf(3.2 + .2 * k, .6, .012).translation), tuple(auf(3.2 + .2 * k, .6).col[2].xyz), tuple(-auf(3.2 + .2 * k, .6).col[1].xyz), dicke=.004, fett=True)
    rolle(b, E('alu'), .74, .7, .2, T(0, 0, 2.15), 32, True, .03); reif(b, E('stahl'), .58, .06, None, 32, 8, (0, 0, 2.27)); rolle(b, E('schwarz'), .52, .52, .06, T(0, 0, 2.25), 28)
    for k in range(6): a = k * PI / 3; kiste(b, E('blank'), (.12, .16, .14), T(*zyl(.64, a, 2.3)) @ Zr(a), .02)
    schlauch(b, L('orange'), [(.4, .2, 2.2), (.9, .3, 2.7), (1.6, -.2, 2.6), (2.2, .1, 1.8), (2.6, .4, 1.9)], .035, 6, 7); schlauch(b, L('weiss'), [(.3, -.2, 2.2), (.4, -.9, 2.8), (.1, -1.6, 2.6), (.5, -2.2, 2.0)], .03, 6, 7)
    bueschel(b, r, (-1.3, -1.25, .5), (-1, -1, .3), .9, 6, .02); einschlaege(b, r, 12, lambda q: (lambda M: (M.translation, M.col[2].xyz))(auf(q.uniform(0, 6.2), q.uniform(0, 1.8), .002)))
    kiste(b, 'leucht_bernstein', (.1, .1, .08), auf(.4, 1.75, .04), .02)
def kapsel_d(q, n, g=russ([(sp(-1.2, -1.15, .5), 1.3, .9)], .45, 2, .7, .3)):
    c = g(q, n)
    if 'hitze' in n or q.y > 1.6: return c
    a = math.atan2(q.x, q.z); s = max(0, min(1, (1.5 - q.y) / 1.7 + .75 * noise.noise(Vector((a * 2.6, q.y * .35, 3))))) * 1.0          # Brandstreifen vom Schild nach oben
    return tuple(x * (1 - s) + t * s for x, t in zip(c, (.05, .034, .026)))

# ---------- Treibstofftank: Kugel Radius 2,6, Dämmschaum teils abgeplatzt ----------
def tank(b):
    r = random.Random(4); kug = lambda R: (lambda u, v: Vector((R * math.sin(PI * (.02 + .96 * v)) * math.cos(2 * PI * u), R * math.sin(PI * (.02 + .96 * v)) * math.sin(2 * PI * u), -R * math.cos(PI * (.02 + .96 * v)))))
    k1, k2 = kug(2.47), kug(2.6); LO = ((.9, -1.9, 1.0), (.8, .7, .7))
    haut(b, E('alu'), k1, 40, 20, lambda u, v: loch(k1(u, v), *LO, .45, 5), .05, E('primer'), E('blank'), True, -.35, .5, (0, 0, 0))
    feld = lambda u, v: min(.34 + rausch(k2(u, v), .55, 8) + .35 * rausch(k2(u, v), 1.7, 2) + .12 * rausch(k2(u, v), 5, 2), loch(k2(u, v), LO[0], (1.5, 1.3, 1.3), .6, 7))
    haut(b, L('schaum'), k2, 68, 34, feld, .1, L('creme'), L('creme'), True, 0, kern=(0, 0, 0))
    if not b.stufe:                                               # Gitterrippen auf dem blanken Metall und Schweißnähte
        for k in range(12): a = 2 * PI * k / 12; schlauch(b, E('stahl'), [Vector((2.475 * math.cos(e) * math.cos(a), 2.475 * math.cos(e) * math.sin(a), 2.475 * math.sin(e))) for e in [(-1.35 + 2.7 * i / 10) for i in range(11)]], .022, 4, 2, False)
        for e in (-.9, -.45, .45, .9): reif(b, E('stahl'), 2.475 * math.cos(e), .022, None, 56, 4, (0, 0, 2.475 * math.sin(e)))
    b.kugel(E('dunkel'), 1.3, (0, 0, 0), seg=20)                 # Verdrängerkugel innen
    for i in range(4): spant(b, E('primer'), 2.38 * math.cos(-.75 + i * .5), 2.38 * math.sin(-.75 + i * .5), .12, .05)
    dreh(b, E('stahl'), [(2.58, -.2), (2.78, -.2), (2.78, .2), (2.58, .2)], None, 56)
    for k in range(16): a = 2 * PI * k / 16; kiste(b, E('dunkel'), (.1, .2, .5), T(*zyl(2.8, a, 0)) @ Zr(a), .02); rolle(b, E('blank'), .06, .06, .08, radial(2.85, a, .14), 6); rolle(b, E('blank'), .06, .06, .08, radial(2.85, a, -.14), 6)
    for k in range(5):                                            # abgerissene Streben
        a = .3 + k * 1.25; l = (.9, .5, 1.1, .35, .7)[k]; p = zyl(2.8, a, 0); d = Vector((math.cos(a + .5) * .5, math.sin(a + .5) * .5, -1)).normalized(); b.stab(E('alu'), p, p + d * l, .075, 10); b.stab(E('alu'), p, p + Vector((math.cos(a - .5) * .5, math.sin(a - .5) * .5, -1)).normalized() * l * .7, .075, 10)
    # Mannloch oben, Leitungen, Ventil, Warntafel
    rolle(b, E('stahl'), .62, .62, .16, T(0, 0, 2.6), 28, True, .03); rolle(b, E('alu'), .48, .44, .12, T(0, 0, 2.72), 28, True, .03)
    for k in range(10): a = 2 * PI * k / 10; rolle(b, E('blank'), .05, .05, .08, T(*zyl(.55, a, 2.71)), 6)
    schlauch(b, E('alu'), [(0, 0, 2.7), (0, 0, 3.2), (.15, 0, 3.55), (.6, 0, 3.7), (1.0, .1, 3.9)], .2, 16, 6); reif(b, E('stahl'), .23, .05, T(0, 0, 3.05), 20, 6); reif(b, E('stahl'), .23, .05, T(0, 0, 3.2), 20, 6)
    rolle(b, L('rot'), .3, .3, .05, T(-.45, 0, 3.05) @ Y(PI / 2), 18); reif(b, L('rot'), .3, .035, T(-.48, 0, 3.05) @ Y(PI / 2), 22, 6); b.stab(E('stahl'), (-.48, 0, 3.05), (0, 0, 3.05), .04, 8)
    schlauch(b, E('stahl'), [(1.35, .2, 2.2), (1.7, .3, 2.75), (2.3, .2, 2.7), (2.65, .1, 1.9), (2.95, 0, .9), (2.85, 0, .3)], .1, 12, 6)
    M = lage((-1.62, -1.86, .92), (-1.62, -1.86, .92), (0, 0, 1)); kiste(b, L('gelb'), (.55, .8, .03), M, .01, (0, 0, .06)); b.schrift(L('schwarz'), 'LOX', .3, tuple(M @ Vector((0, 0, .08))), tuple(M.col[2].xyz), tuple(-M.col[1].xyz), dicke=.004, fett=True)
    dreh(b, E('stahl'), [(.3, -2.55), (.3, -2.85), (.45, -2.85), (.45, -2.95), (.22, -2.95), (.05, -2.7)][::-1], None, 20)
tank_d = russ([(sp(.9, -1.9, 1.0), 1.6, .9), (sp(-1, 2, -1.5), 1.7, .6)], .55, 6, .6, .45)

# ---------- Stationsmodul: Radius 2,2, z −4 bis 4, Kuppel bis 4,9, hinten aufgerissen ----------
def modul(b):
    r = random.Random(11); feld = lambda q: min(riss(q, 3.5, -q.z, .8, 4), loch(q, (-1.6, -1.6, 1.3), (1.0, 1.0, .9), .4, 6))
    rohrhaut(b, F('gold2'), 2.06, -4, 3.95, feld, 48, 28, E('hell'), .06, .3)
    # Schutzplatten in vier Ringen, einige fehlen: dahinter schimmert die Folie
    n = 12
    for k in range(4):
        z0, z1 = -3.55 + k * 1.86, -3.55 + (k + 1) * 1.86 - .1
        for i in range(n):
            if r.random() < .13: continue
            a0, a1 = 2 * PI * (i + .03) / n, 2 * PI * (i + .97) / n; h = r.random(); mat = L('orange') if (k == 3 and i % 6 == 2) else L('hell') if h < .25 else L('weiss'); kachelplatte(b, mat, 2.2, a0, a1, z0, z1, .05, lambda q: feld(q) - .12, 5, 5, E('stahl'), .2)
            if not b.stufe:
                am = (a0 + a1) / 2
                if h > .8: M = radial(2.2, am, (z0 + z1) / 2); kiste(b, L('hell'), (.8, .5, .05), M, .015); [kiste(b, E('stahl'), (.1, .06, .06), M @ T(q, .2, .03), .01) for q in (-.25, .25)]
                nietreihe(b, E('stahl'), [(zyl(2.2, a, z), zyl(1, a, 0)) for a in (a0 + .05, a1 - .05) for z in (z0 + .12, z1 - .12) if feld(zyl(2.2, a, z)) > .3], .025)
    for z in (-1.75, .11, 1.97): reif(b, E('alu'), 2.13, .06, None, 56, 6, (0, 0, z))
    for z in (-3.0, -2.1, -1.2, -.3, .6, 1.5, 2.4, 3.2): spant(b, E('alu'), 1.99, z, .12, .06)
    # innen: Boden, Schränke, Lampe, tote Bildschirme – durch Riss und Loch zu sehen
    kiste(b, E('grau'), (3.4, .08, 6.6), T(0, 1.05, .6), .02); kiste(b, L('hell'), (3.0, .08, 6.6), T(0, -1.3, .6), .02)
    for s in (-1, 1):
        for k in range(5):
            z = -2.35 + k * 1.3; kiste(b, L(('weiss', 'hell', 'blau', 'weiss', 'creme')[k]), (.5, 2.1, 1.2), T(s * 1.45, -.12, z), .05)
            if not b.stufe: kiste(b, E('schwarz'), (.04, .6, .8), T(s * 1.19, -.5, z), .01); [kiste(b, L(('orange', 'tuerkis', 'grau')[q]), (.06, .16, .7), T(s * 1.19, .1 + q * .28, z), .01) for q in range(3)]
    dreh(b, L('hell'), [(1.95, 3.7), (.05, 3.75)], None, 32); dreh(b, L('creme'), [(.02, 3.6), (1.95, 3.6)], None, 32)
    # Kopplungsstutzen: Kegel, Ring, Führungsbleche, Luke
    dreh(b, L('weiss'), [(2.14, 3.85), (2.05, 4.1), (1.45, 4.35), (1.15, 4.42), (1.15, 4.72)], None, 48); reif(b, E('stahl'), 1.12, .1, None, 40, 10, (0, 0, 4.74)); rolle(b, E('dunkel'), 1.02, 1.02, .1, T(0, 0, 4.62), 36); rolle(b, L('grau'), .78, .7, .12, T(0, 0, 4.7), 32, True, .03)
    b.stab(E('gelb'), (-.4, 0, 4.82), (.4, 0, 4.82), .04, 8)
    for k in range(3): a = 2 * PI * k / 3 + .3; M = T(*zyl(1.0, a, 4.86)) @ Zr(a) @ Y(-.35); kiste(b, E('alu'), (.07, .62, .34), M, .03)
    for k in range(8): a = 2 * PI * k / 8; kiste(b, E('dunkel'), (.18, .22, .16), T(*zyl(1.24, a, 4.66)) @ Zr(a), .02)
    # Handläufe, Fenster, Rest eines Radiators, Haltezapfen
    for a in (1.35, 3.0, 5.6):
        for z in (-1.2, .8, 2.6): b.stab(E('gelb'), zyl(2.36, a, z - .45), zyl(2.36, a, z + .45), .035, 8); [b.stab(E('gelb'), zyl(2.18, a, z + q), zyl(2.37, a, z + q), .03, 6) for q in (-.42, .42)]
    for a, z in ((.52, 1.0), (.52, -.85), (2.1, 1.0)): M = radial(2.2, a, z); rolle(b, E('stahl'), .42, .38, .14, M, 28, True, .03); rolle(b, 'w_solar.glas', .28, .28, .02, M @ T(0, 0, .075), 28); reif(b, E('alu'), .31, .03, M, 28, 6, (0, 0, .075))
    for a in (4.5,): M = radial(2.25, a, .6); kiste(b, E('stahl'), (.5, .5, .2), M, .04); b.stab(E('alu'), M @ Vector((0, 0, 0)), M @ Vector((0, 0, 1.0)), .07, 10); K = M @ T(0, 0, 1.3) @ X(.5); kiste(b, L('weiss'), (2.2, .07, 1.2), K, .02); [schlauch(b, E('alu'), [K @ Vector((-1, .05, -.5 + i * .2)), K @ Vector((0, .05, -.5 + i * .2)), K @ Vector((1, .05, -.5 + i * .2))], .03, 6, 2) for i in range(6)]
    for a in (0, PI): rolle(b, E('blank'), .12, .12, .5, radial(2.35, a, 2.9), 14, True, .03); rolle(b, E('stahl'), .25, .2, .2, radial(2.25, a, 2.9), 16)
    for i, c in enumerate('DEPOT 03'):
        if c != ' ' and not b.stufe: M = radial(2.215, 2.62, 2.55 - i * .42); b.schrift(L('dunkel'), c, .44, tuple(M.translation), tuple(M.col[2].xyz), tuple(-M.col[1].xyz), dicke=.004, fett=True)
    schlauch(b, L('schwarz'), [(0, -1, -3.2), (.3, -1.3, -4.4), (.5, -1.4, -5.5), (.1, -1, -6.3), (-.3, -.6, -7)], .08, 8, 7); bueschel(b, r, (.6, .8, -3.3), (.2, .3, -1), 2.0, 8, .03); bueschel(b, r, (-1.4, -1.5, 1.2), (-1, -1, 0), 1.2, 6)
    einschlaege(b, r, 24, lambda q: (lambda a, z: (zyl(2.203, a, z), zyl(1, a, 0)))(q.uniform(0, 6.2), q.uniform(-1.8, 3.6)))
    kiste(b, 'leucht_bernstein', (.14, .14, .1), radial(2.24, 1.05, 3.4), .02)
modul_d = russ([(sp(0, 0, -4.3), 2.7, .85), (sp(-1.6, -1.6, 1.3), 2.0, .9)], .5, 9, .6, .6)

# ---------- Funksatellit (GEO): fünf Bausteine, die js/truemmer.js an ihre Plätze setzt. Achsen hier schon wie im Spiel (y oben, z vorn) ----------
def fs_kern(b):
    r = random.Random(21); kiste(b, E('dunkel'), (2.8, 3.2, 2.8)); folienkasten(b, F('gold'), (2.92, 3.3, 2.92), None, 14, .07, 5); leisten(b, E('alu'), (2.92, 3.3, 2.92), None, .11)
    for s in (-1, 1): kiste(b, L('weiss'), (3.1, .2, 3.1), T(0, s * 1.8, 0), .04); [rolle(b, E('stahl'), .06, .06, .06, T(x, s * 1.91, z) @ X(PI / 2), 6) for x in (-1.35, -.45, .45, 1.35) for z in (-1.35, 1.35)]
    duese(b, E('bronze'), .8, 1.25, T(0, -1.95, 0) @ X(PI / 2), 32); reif(b, E('stahl'), 1.05, .07, T(0, -1.93, 0) @ X(PI / 2), 40)
    for x in (-1.2, 1.2):
        for z in (-1.2, 1.2): duese(b, E('stahl'), .13, .25, T(x, -1.95, z) @ X(PI / 2))
    for s in (-1, 1): rolle(b, E('stahl'), .3, .3, .35, T(s * 1.62, 0, 0) @ Y(PI / 2), 20, True, .04); b.stab(E('alu'), (s * 1.6, 0, 0), (s * 2.75, 0, 0), .13, 12); [b.stab(E('alu'), (s * 1.8, 0, 0), (s * 2.7, .12 * q, .8 * q), .05, 8) for q in (-1, 1)]
    for s in (-1, 1): kiste(b, L('hell'), (.8, .5, .3), T(s * .8, -.9, 1.56), .05); kiste(b, L('blau'), (.5, .1, .02), T(s * .8, -.78, 1.72), .004)
    kiste(b, L('weiss'), (1.3, .7, .06), T(0, -.1, 1.55), .02); b.schrift(L('dunkel'), 'GEO 19', .32, (0, -.1, 1.585), (0, 0, 1), (1, 0, 0), dicke=.004, fett=True)
    einschlaege(b, r, 8, lambda q: ((q.uniform(-1.4, 1.4), 1.905, q.uniform(-1.4, 1.4)), (0, 1, 0))); kiste(b, 'leucht_bernstein', (.14, .14, .14), T(1.4, 1.98, 1.4), .03)
def fs_schuessel(b): b.stab(E('stahl'), (0, 0, -1.2), (0, 0, -.1), .11, 12); kiste(b, E('dunkel'), (.42, .42, .4), T(0, 0, -.35), .05); schuessel(b, L('weiss'), 1.7, .54, None, 3, 44, .95); [kiste(b, L('hell'), (.02, 1.45, .012), Zr(k * PI / 4) @ T(0, .92, .2) @ X(.3), 0) for k in range(8)] if not b.stufe else None; schlauch(b, L('schwarz'), [(.1, .1, -.2), (.3, .4, -.5), (.1, .5, -.9), (0, .1, -1.2)], .03, 6)
def fs_paneel(b):
    r = random.Random(23); solartafel(b, r, 3.2, 1.9, 11, 7, X(-PI / 2), .07); b.stab(E('alu'), (-1.72, -.06, 0), (1.72, -.06, 0), .05, 8)
    for s in (-1, 1): [kiste(b, E('stahl'), (.16, .14, .22), T(s * 1.62, 0, q * .6), .02) for q in (-1, 1)]
    if not b.stufe: schlauch(b, L('schwarz'), [(-1.6, -.08, .3), (-.8, -.12, .35), (0, -.08, .28), (.9, -.12, .34), (1.6, -.08, .3)], .025, 5, 4)
def fs_turm(b):
    rolle(b, L('weiss'), .36, .28, 1.5, T(0, 2.7, 0) @ X(-PI / 2), 24, True, .04); [reif(b, E('alu'), .33, .035, T(0, y, 0) @ X(PI / 2), 24, 6) for y in (2.15, 2.7, 3.25)]
    kiste(b, E('dunkel'), (.3, .3, .3), T(0, 3.4, 0), .04); schuessel(b, L('weiss'), .6, .18, T(0, 3.4, .22), 3, 28)
    for k in range(3):
        a = k * 2.1; p = Vector((math.cos(a) * .47, 2.3, math.sin(a) * .47)); M = T(*p) @ X(-PI / 2); b.stab(E('alu'), (0, 2.05, 0), p - Vector((0, .2, 0)), .03, 6); rolle(b, E('stahl'), .06, .2, .5, M, 6, False); rolle(b, E('schwarz'), .05, .18, .48, M, 6, True)
    for a in (.8, 3.9): b.stab(E('blank'), (math.cos(a) * .25, 3.3, math.sin(a) * .25), (math.cos(a) * .5, 4.3, math.sin(a) * .5), .018, 5)
def fs_radiator(b):
    kiste(b, L('weiss'), (2.8, 3, .08), T(0, 0, -1.62), .02); [kiste(b, E('hell'), (.04, 2.86, .5), T(k * .34, 0, -1.88), .008) for k in range(-4, 5)] if b.stufe < 2 else kiste(b, E('hell'), (2.7, 2.8, .4), T(0, 0, -1.86), 0)
    for y in (-1.35, 0, 1.35): schlauch(b, E('kupfer'), [(-1.38, y, -1.8), (0, y, -1.8), (1.38, y, -1.8)], .045, 8, 2)
    for x in (-1.4, 1.4): kiste(b, E('alu'), (.08, 3.05, .5), T(x, 0, -1.86), .015)
fs_d = russ([], .45, 12)

# ---------- Alte Raumsonde: sechseckiger Bus, Schüssel Radius 2,4, zwei Isotopenbatterien, langer Mast als eigenes Teil ----------
def sonde(b):
    r = random.Random(31); ek = lambda k, q=1.5: zyl(q, k * PI / 3, 0)
    for k in range(6):
        p, q = ek(k), ek(k + 1); m = (p + q) / 2; M = lage(m, m, (0, 0, 1))
        if k == 4: [kiste(b, L(('grau', 'weiss', 'hell')[i]), (.9, .42, .2), M @ T(0, -.46 + i * .46, -.1), .03) for i in range(3)]
        else: folienkasten(b, F('gold'), (1.05, 1.45, .1), M @ T(0, 0, -.04), 7, .05, k, 'Z')
        b.stab(E('alu'), p + Vector((0, 0, -.55)), p + Vector((0, 0, .55)), .06, 8); [b.stab(E('alu'), p + Vector((0, 0, s * .55)), q + Vector((0, 0, s * .55)), .06, 8) for s in (-1, 1)]
    rolle(b, E('dunkel'), 1.3, 1.3, 1.0, None, 6)
    for s in (-1, 1): rolle(b, F('gold'), 1.4, 1.4, .06, T(0, 0, s * .54), 6)
    bueschel(b, r, zyl(1.2, 4.5 * PI / 3, 0), zyl(1, 4.5 * PI / 3, 0), .9, 6)
    dreh(b, L('grau'), [(.55, -1.3), (1.15, -.6)], None, 24); duese(b, E('bronze'), .38, .5, T(0, 0, -1.3) @ X(PI), 20); reif(b, E('stahl'), 1.12, .05, None, 32, 6, (0, 0, -.62))
    for k in range(3): a = 2 * PI * k / 3; b.stab(E('alu'), zyl(1.1, a, .55), zyl(1.35, a + .5, .95), .05, 6)
    schuessel(b, L('weiss'), 2.4, .5, T(0, 0, .72), 3, 56, .8); rolle(b, E('alu'), .45, .3, .3, T(0, 0, .75), 20)
    if not b.stufe:
        for i in range(12): a = 2 * PI * i / 12; schlauch(b, L('hell'), [zyl(.5, a, .75), zyl(1.4, a, .9), zyl(2.3, a, 1.19)], .012, 4, 3)
    for k in (0, 1):
        w = k * PI * 2 / 3 + .5; d = Vector((math.cos(w), -math.sin(w), 0)); p = d * 1.4 + Vector((0, 0, -.3)); q = d * 3.35 + Vector((0, 0, -.3)); fachwerk(b, E('alu'), p, q, .3, .025, 5); M = lage(d * 3.9 + Vector((0, 0, -.3)), d)
        rolle(b, L('schwarz'), .27, .27, .95, M, 18, True, .03); [kiste(b, E('grau'), (.32, .025, .86), M @ Zr(f * PI / 4) @ T(.36, 0, 0), .006) for f in range(8)]; rolle(b, L('orange'), .28, .28, .08, M @ T(0, 0, -.36), 18)
    M = lage((-.9, -1.15, .1), (-.9, -1.15, -.2)); b.stab(E('alu'), M @ Vector((0, 0, 0)), M @ Vector((0, 0, 1.1)), .05, 8); kiste(b, L('hell'), (.5, .7, .4), M @ T(0, 0, 1.2), .05); [rolle(b, L('schwarz'), .13, .15, .4, M @ T(0, s * .18, 1.55), 16, True, .02) for s in (-1, 1)]
    einschlaege(b, r, 10, lambda q: (lambda a, s: (Vector((s * math.cos(a), s * math.sin(a), .725 + .5 * (s / 2.4) ** 2)), (-.2 * math.cos(a), -.2 * math.sin(a), 1)))(q.uniform(0, 6.2), q.uniform(.5, 2.2))); kiste(b, 'leucht_bernstein', (.1, .1, .1), T(*ek(1, 1.55)) @ T(0, 0, .6), .02)
def sonde_mast(b): w = 2 * PI * 2 / 3 + .5; d = Vector((math.cos(w), -math.sin(w), 0)); o = Vector((0, 0, -.2)); fachwerk(b, E('alu'), d * 1.45 + o, d * 10.3 + o, .22, .016, 26); kiste(b, L('weiss'), (.3, .3, .35), lage(d * 10.4 + o, d), .04); kiste(b, L('weiss'), (.24, .24, .3), lage(d * 6 + o, d), .04)
sonde_d = russ([], .45, 15)

# ---------- Abgestürzter Lander: achteckige Abstiegsstufe, eingedrückte Kabine, drei Beine (eins geknickt) ----------
def lander(b):
    r = random.Random(41); ek = lambda k, q=1.7: zyl(q, (k + .5) * PI / 4, 0); rolle(b, E('dunkel'), 1.5, 1.5, 1.15, Zr(PI / 8), 8)
    for k in range(8):
        p, q = ek(k), ek(k + 1); m = (p + q) / 2; M = lage(m, m, (0, 0, 1)); 
        if k == 5: kiste(b, L('grau'), (.9, 1.0, .1), M @ T(0, 0, -.2), .03); [b.kugel(E('kupfer' if s > 0 else 'alu'), .3, tuple(M @ Vector((0, s * .3, -.02))), seg=16) for s in (-1, 1)]
        else: folienkasten(b, F(('gold', 'gold2', 'silber', 'gold')[k % 4] if k != 2 else 'gold'), (1.22, 1.24, .1), M @ T(0, 0, -.05), 8, .07, k, 'Z')
        b.stab(E('alu'), p + Vector((0, 0, -.65)), p + Vector((0, 0, .65)), .05, 8); [b.stab(E('alu'), p + Vector((0, 0, s * .65)), q + Vector((0, 0, s * .65)), .05, 8) for s in (-1, 1)]
    rolle(b, F('gold'), 1.62, 1.62, .06, T(0, 0, -.63) @ Zr(PI / 8), 8); rolle(b, E('stahl'), 1.66, 1.66, .08, T(0, 0, .66) @ Zr(PI / 8), 8)
    dreh(b, E('bronze'), [(.35, -.65), (.45, -.95), (.65, -1.35), (.85, -1.75)][::-1], None, 32); dreh(b, E('schwarz'), [(.83, -1.75), (.62, -1.35), (.42, -.95), (.05, -.8)][::-1], None, 32); reif(b, E('bronze'), .84, .03, None, 32, 6, (0, 0, -1.75))
    # Kabine: Vieleck mit eingedrückter Ecke, Dreiecksfenster, Luke
    KAB = T(.1, 0, 1.5) @ X(.08) @ Zr(.2) @ Y(-.12)
    def beule(v): w = max(0, 1 - (v - Vector((-1.0, .9, .7))).length / 1.5); return v + Vector((.75, -.55, -.45)) * w * (1 + .5 * rausch(v, 2.2, 3))
    def kabine(s):
        um = [(-1.1, -.55), (-.75, -.95), (.75, -.95), (1.1, -.55), (1.1, .55), (.75, .95), (-.75, .95), (-1.1, .55)]; p8 = [Vector((x, y, 0)) for x, y in um]; n = 10 if not s.stufe else 5
        for k in range(8):
            p, q = p8[k], p8[(k + 1) % 8]; g = (q - p).length; m = (p + q) / 2; haut(s, L('weiss' if k % 3 else 'hell'), lambda u, v, p=p, q=q: p.lerp(q, .02 + .96 * u) + Vector((0, 0, -.78 + 1.5 * v)), max(2, round(n * g / 1.5)), n, None, .05, E('primer'), E('stahl'), kern=(0, 0, 0))
        for z, h in ((-.8, .06), (.76, .06)): haut(s, L('hell'), lambda u, v, z=z: Vector(((-1.08 + 2.16 * u) * (1 if abs(v - .5) < .29 else .72), -.94 + 1.88 * v, z)), 10, 10, None, h, E('primer'), E('stahl'), kern=(0, 0, 0))
        kiste(s, E('dunkel'), (1.8, 1.5, 1.3), None, .05)
        if not s.stufe:
            for z in (-.4, .05, .45): [s.kasten(L('grau'), (1.3, .015, .015), (0, y, z), fase=0) for y in (-.955, .955)]
    gruppe(b, kabine, KAB, beule)
    for s in (-1, 1): M = KAB @ T(s * .42, -.97, .3) @ X(PI / 2); b.platte; rolle(b, E('stahl'), .3, .28, .08, M @ Zr(PI / 2 if s > 0 else PI / 2), 3, True, .02); rolle(b, 'w_solar.glas', .2, .2, .02, M @ T(0, 0, .045) @ Zr(PI / 2), 3)
    kiste(b, E('schwarz'), (.62, .04, .62), KAB @ T(0, -.96, -.4), .02); kiste(b, L('hell'), (.58, .06, .58), KAB @ T(.33, -1.12, -.4) @ Zr(-.9), .05)
    rolle(b, L('hell'), .45, .45, .85, T(-.9, .4, 1.45) @ Y(.3), 20, True, .05); b.kugel(F('silber'), .38, (1.15, .55, 1.25), seg=18); rolle(b, E('stahl'), .38, .34, .22, KAB @ T(0, .2, .9), 24, True, .03); reif(b, E('stahl'), .33, .04, KAB, 24, 6, (0, .2, 1.02))
    for x, y in ((1.0, -.75), (-1.0, -.75), (1.0, .8)):
        M = KAB @ T(x * 1.2, y * 1.15, .1); kiste(b, L('grau'), (.24, .24, .24), M, .04)
        for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1)): s = Vector((d[0] * (1 if x > 0 else -1), d[1] * (1 if y > 0 else -1), d[2])); duese(b, E('stahl'), .07, .12, M @ lage(s * .13, s))
    b.stab(E('alu'), (.6, -.2, 2.2), (.6, -.2, 2.8), .035, 8); schuessel(b, L('weiss'), .55, .16, T(.6, -.2, 2.9) @ X(.6) @ Y(.3), 3, 28)
    # Beine
    for w, kn in ((0, .4), (2.1, 0), (4.2, 1.1)):
        d = Vector((math.cos(w), -math.sin(w), 0)); a = d * 1.5 + Vector((0, 0, .35)); f = d * 2.9 + Vector((0, 0, -1.6 + kn * .9)); s = Vector((-d.y, d.x, 0))
        if kn > 1: m = a.lerp(f, .5) + s * .45 + Vector((0, 0, .35)); b.stab(E('alu'), a, m, .085, 12); b.stab(E('blank'), m, f, .06, 12); b.kugel(E('dunkel'), .11, tuple(m), seg=10)
        else: m = a.lerp(f, .6); b.stab(F('gold'), a, m, .1, 12); b.stab(E('blank'), m, f, .06, 12)
        for q in (-1, 1): b.stab(E('alu'), d * 1.45 + s * .6 * q + Vector((0, 0, -.55)), a.lerp(f, .55) if kn < 1 else m, .045, 8)
        M = T(*f) @ X(kn * .5) @ Y(kn * .4); dreh(b, F('gold2'), [(.05, -.06), (.36, -.05), (.46, .06), (.4, .06), (.12, 0)], M, 24); b.kugel(E('stahl'), .09, tuple(f + Vector((0, 0, .02))), seg=10)
        if kn == 0 and not b.stufe: [b.stab(E('alu'), a.lerp(f, .1 + i * .13) + s * -.22 + d * .12, a.lerp(f, .1 + i * .13) + s * .22 + d * .12, .022, 6) for i in range(7)]; [b.stab(E('alu'), a.lerp(f, .05) + s * q + d * .12, a.lerp(f, .95) + s * q + d * .12, .025, 6) for q in (-.22, .22)]
    bueschel(b, r, tuple(KAB @ Vector((-.9, .8, .6))), (-1, .8, .5), .9, 6); schlauch(b, L('schwarz'), [(-1.2, .6, .7), (-1.5, .9, 1.2), (-1.1, 1.1, 1.7), (-.8, .8, 1.9)], .04, 6)
    kiste(b, L('rot'), (.5, .02, .3), KAB @ T(.2, .975, .3), .003); kiste(b, L('weiss'), (.5, .022, .1), KAB @ T(.2, .975, .3), .003); kiste(b, 'leucht_bernstein', (.1, .1, .1), KAB @ T(.9, -.6, .85), .02)
def lander_d(q, n, g=russ([(sp(-1.0, .9, 2.2), 1.2, .6), (sp(0, 0, -1.6), 1.5, .7)], .5, 17)):     # unten Mondstaub
    c = g(q, n); s = max(0, min(.75, (-.35 - q.y) * .9 + .35 * rausch(q, 1.5, 2))); return tuple(x * (1 - s) + t * s for x, t in zip(c, (.42, .40, .37)))

# ---------- Mondbrocken: Kern (Kugelmaß 3, im Spiel gestreckt) und Gesteinsader mit Kristallen (Ursprung an der Oberfläche, +y nach außen) ----------
def fels(b, mat, R, n, amp, s, krater=(), M=None, skal=(1, 1, 1)):
    n = n if b.stufe == 0 else n - 1 if b.stufe == 1 else n - 2; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1)
    for v in bm.verts:
        d = v.co.normalized(); h = 1 + amp * (1.1 * rausch(d, 1.1, s) + .55 * rausch(d, 2.6, s + 3) + .22 * rausch(d, 6, s + 5) + (.16 * (.3 - abs(rausch(d, 9, s + 6))) + .07 * rausch(d, 22, s) if n > 4 else 0) - .25 * max(0, .16 - abs(rausch(d, 1.9, s + 8)))); kant = noise.cell(d * 2.1 + Vector((s, s, s))); h += amp * .35 * (kant - .5) * .4
        for m, w, t in krater:
            e = math.acos(max(-1, min(1, d.dot(Vector(m).normalized())))) / w; h += (-t * (1 - e * e) if e < 1 else 0) + t * .45 * math.exp(-((e - 1.08) / .16) ** 2)
        v.co = Vector((d.x * skal[0], d.y * skal[1], d.z * skal[2])) * R * h
    b._rein(mat, bm, M)
KRATER = [((1, .4, -.5), .42, .10), ((-.6, 1, .3), .3, .08), ((.2, -.5, 1), .5, .11), ((-1, -.3, -.2), .34, .09), ((.5, 1, .8), .2, .06), ((-.4, .2, -1), .38, .1), ((.8, -1, .1), .24, .07), ((-.7, -.8, .8), .22, .06), ((.1, .9, -.6), .16, .05), ((1, -.1, .5), .15, .05)]
def bk_kern(b): fels(b, 'w_fels.fels', 3, 6, .16, 4, KRATER)
def bk_ader(b):
    r = random.Random(51)
    for i in range(5): p = Vector((r.uniform(-.6, .6), r.uniform(-.15, .15), r.uniform(-.6, .6))); fels(b, 'w_fels.ader', r.uniform(.36, .62), 4, .3, i * 3, (), T(*p) @ B.Bau.matrix((0, 0, 0), (r.uniform(0, 3), r.uniform(0, 3), 0), (1, .75, 1)))
    for i in range(9):                                            # Kristalle: sechseckige Säulen mit Spitze
        a = r.uniform(0, 2 * PI); k = r.uniform(0, .75); n = Vector((math.cos(a) * k, 1, math.sin(a) * k)).normalized(); p = Vector((math.cos(a) * k * .75, .22, math.sin(a) * k * .75)); h = r.uniform(.35, .85) * (1.25 - k * .6); w = h * .17; bm = bmesh.new()
        rr = [[bm.verts.new((q * w * math.cos(e * PI / 3), q * w * math.sin(e * PI / 3), z)) for e in range(6)] for q, z in ((.8, -.1), (1, h * .7))]; sp_ = bm.verts.new((w * .15, 0, h))
        for e in range(6): f = (e + 1) % 6; bm.faces.new((rr[0][e], rr[0][f], rr[1][f], rr[1][e])); bm.faces.new((rr[1][e], rr[1][f], sp_))
        b._rein('leucht_kern', bm, lage(p, n))
def fels_d(q, n): v = .82 + .5 * rausch(q, .8, 3) + .25 * rausch(q, 3.7, 1); v = max(.35, min(1.15, v)); return (v, v * .985, v * .96)

# ---------- Segmente (Laser): passend zur Wrackart, längste Seite etwa 1,7 bei Größe 1 ----------
def seg_schale(b, mat, innen, r=1.5, w=.62, h=.75, s=0, rippen=True, extra=None, dick=.045):
    p = lambda u, v: zyl(r, (u - .5) * 2 * w * .75, (v - .5) * 2 * h) - Vector((r * .93, 0, 0)); rand = lambda u, v: min(u, 1 - u, v, 1 - v) * 3.2 - .3 + .42 * rausch((u * 3, v * 3, s), 1.5, s) + .22 * rausch((u * 3, v * 3, s), 4.3, s)
    haut(b, mat, p, 30, 26, rand, dick, innen, E('blank'), False, .1, .5, (-1, 0, 0))
    if rippen and b.stufe < 2:
        for k in (-.45, 0, .45): schlauch(b, E('primer'), [zyl(r - .09, (u - .5) * 2 * w * .75, k * h * 1.1) - Vector((r * .93, 0, 0)) for u in (.24, .4, .6, .76)], .035, 4, 3)
        for u in (.35, .62): b.stab(E('alu'), zyl(r - .1, (u - .5) * 2 * w * .75, -.5 * h) - Vector((r * .93, 0, 0)), zyl(r - .1, (u - .5) * 2 * w * .75, .55 * h) - Vector((r * .93, 0, 0)), .025, 5)
    if extra: extra(b)
def seg_stufe(b): seg_schale(b, L('weiss'), E('primer'), s=1, extra=lambda b: (kiste(b, L('orange'), (.02, .9, .22), T(.115, 0, .1), .002), bueschel(b, random.Random(1), (-.1, .2, -.5), (-.4, .2, -1), .6, 4, .018)))
def seg_tank(b): seg_schale(b, L('schaum'), E('alu'), 1.9, .5, .72, 5, dick=.09, extra=lambda b: (schlauch(b, E('stahl'), [(-.1, -.5, .2), (.22, -.3, .25), (.25, .2, .2), (0, .6, .3)], .055, 8), rolle(b, E('stahl'), .16, .16, .08, T(.13, .1, -.25) @ Y(PI / 2), 16, True, .02)))
def seg_modul(b): seg_schale(b, L('weiss'), F('gold2'), 1.8, .52, .74, 9, extra=lambda b: (b.stab(E('gelb'), (.27, -.25, -.4), (.27, -.25, .4), .03, 8), [b.stab(E('gelb'), (.08, -.25, z), (.28, -.25, z), .025, 6) for z in (-.38, .38)], rolle(b, E('stahl'), .22, .2, .1, T(.15, .22, 0) @ Y(PI / 2), 22, True, .02), rolle(b, 'w_solar.glas', .14, .14, .02, T(.205, .22, 0) @ Y(PI / 2), 20)))
def seg_kapsel(b):
    r = random.Random(6); seg_schale(b, E('stahl'), E('primer'), 2.0, .46, .72, 3, dick=.05)
    for i in range(5):
        for k in range(5):
            if max(abs(i - 2), abs(k - 2)) == 2 and r.random() < .6 or r.random() < .1: continue
            a = (i - 2) * .125; kiste(b, L('hitze' if r.random() < .7 else 'schwarz'), (.09, .235, .235), T(*(zyl(2.06, a, (k - 2) * .25) - Vector((1.86, 0, 0)))) @ Zr(a), .02)
def seg_sat(b): r = random.Random(7); kiste(b, E('dunkel'), (.9, .75, .7), T(-.2, 0, 0), .03); folienkasten(b, F('gold'), (.98, .83, .78), T(-.2, 0, 0), 9, .04, 2, 'xyYzZ'); leisten(b, E('alu'), (.98, .83, .78), T(-.2, 0, 0), .05); [kiste(b, L(('grau', 'weiss')[i]), (.12, .34, .3), T(.3, -.19 + i * .38, .1), .02) for i in range(2)]; solartafel(b, r, .85, .62, 5, 4, T(.62, .1, -.3) @ Y(.45) @ X(.2), .2); bueschel(b, r, (.3, 0, -.1), (1, .3, .3), .6, 5, .016)
def seg_block(b):
    r = random.Random(8); kiste(b, E('stahl'), (1.0, .8, .12), T(0, 0, -.35), .03); rolle(b, L('hell'), .26, .26, .75, T(-.2, .12, 0) @ X(PI / 2), 20, True, .06); b.kugel(E('schwarz'), .25, (.32, -.12, -.03), seg=18); reif(b, E('blank'), .255, .02, T(.32, -.12, -.03), 24, 5); kiste(b, L('orange'), (.32, .28, .3), T(.3, .25, -.14), .03)
    schlauch(b, E('kupfer'), [(-.2, -.25, .1), (0, -.42, .3), (.3, -.35, .35), (.32, -.12, .2)], .035, 8); schlauch(b, E('alu'), [(-.45, .1, .1), (-.62, 0, .3), (-.3, -.3, .45), (.1, .1, .5), (.55, .3, .35)], .045, 8); [b.stab(E('alu'), (x, y, -.4), (x * 1.05, y * 1.1, .1 + .25 * r.random()), .03, 6) for x in (-.45, .45) for y in (-.35, .35)]; bueschel(b, r, (.45, .3, 0), (1, .3, .4), .6, 5, .016)
def seg_rohr(b): p = lambda u, v: zyl(.42, 2 * PI * u, -.8 + 1.6 * v); f = lambda u, v: min(riss(p(u, v), .62, p(u, v).z, .4, 2), riss(p(u, v), .62, -p(u, v).z, .4, 5)); haut(b, L('hell'), p, 40, 28, f, .035, E('primer'), E('blank'), True, .12, .4, (0, 0, 0)); [reif(b, E('alu'), .435, .035, None, 32, 6, (0, 0, z)) for z in (-.25, .25)]; rolle(b, E('stahl'), .13, .13, 1.7, T(.05, 0, .05), 14, True, .02); bueschel(b, random.Random(3), (0, .1, .7), (.2, .2, 1), .6, 5, .018)
def seg_traeger(b): fachwerk(b, E('alu'), (0, 0, -.85), (.05, .1, .8), .5, .035, 5); kiste(b, L('weiss'), (.45, .35, .03), T(.1, .2, .1) @ X(1.3), .008); bueschel(b, random.Random(4), (0, 0, .5), (.3, 1, .3), .6, 4, .016)
seg_d = russ([((0, .8, 0), .8, .85), ((.1, -.7, .2), .7, .8)], .55, 21, 1.6)

# ---------- Panzerplatte (Tank, Modul): 1 × 1 × 0,22, im Spiel auf Maß gestreckt ----------
def panzerplatte(b):
    kiste(b, L('dunkel'), (1, 1, .16), None, .05); kiste(b, E('stahl'), (.86, .52, .06), T(0, -.1, .08), .03)
    for i in range(6): b.platte(L('gelb' if i % 2 else 'schwarz'), [(-.45 + i * .15, -.055), (-.45 + (i + 1) * .15, -.055), (-.45 + (i + 1) * .15 + (.05 if i < 5 else 0), .055), (-.45 + i * .15 + (.05 if i else 0), .055)], .012, (0, .36, .088), fase=0)
    for x in (-.42, .42):
        for y in (-.42, .22): rolle(b, E('blank'), .045, .045, .06, T(x, y, .1), 6, True, .008)
    kiste(b, E('dunkel'), (.3, .06, .08), T(0, -.1, .13), .02)
def netz(b):                                                      # Netz der Netzgranate: Seile entlang eines Kugelgitters, oben zusammengezogen
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); 
    for v in bm.verts:
        z = v.co.z; v.co *= .96 + .09 * rausch(v.co, 1.7, 3)
        if z > .75: v.co.x *= 1 - (z - .75) * 2.6; v.co.y *= 1 - (z - .75) * 2.6; v.co.z *= 1.08
    for e in bm.edges: b.stab('w_lack.weiss', e.verts[0].co, e.verts[1].co, .0085, 3)
    for v in bm.verts: s = bmesh.new(); bmesh.ops.create_icosphere(s, subdivisions=1, radius=.02); b._rein('w_lack.weiss', s, Matrix.Translation(v.co))
    bm.free(); b.stufe or reif(b, 'w_lack.weiss', .14, .03, T(0, 0, 1.07), 16, 6)
def bake(b): rolle(b, L('dunkel'), .1, .09, .05, None, 16, True, .012); reif(b, L('orange'), .095, .014, None, 18, 5); rolle(b, E('stahl'), .05, .04, .06, T(0, 0, .05), 12, True, .01); rolle(b, 'leucht_tuerkis', .034, .03, .05, T(0, 0, .1), 10, True, .008); [kiste(b, E('stahl'), (.16, .025, .02), Zr(k * PI / 2 + .4) @ T(.1, 0, -.02), .004) for k in range(4)]

TEILE = [('stufe', stufe, stufe_d, {}), ('sat', sat, sat_d, {}), ('kapsel', kapsel, kapsel_d, {}), ('tank', tank, tank_d, {}), ('modul', modul, modul_d, dict(abstand=1.4)),
    ('fs_kern', fs_kern, fs_d, dict(hoch=False)), ('fs_schuessel', fs_schuessel, fs_d, dict(hoch=False)), ('fs_paneel', fs_paneel, fs_d, dict(hoch=False)), ('fs_turm', fs_turm, fs_d, dict(hoch=False)), ('fs_radiator', fs_radiator, fs_d, dict(hoch=False)),
    ('sonde', sonde, sonde_d, {}), ('sonde_mast', sonde_mast, sonde_d, {}), ('lander', lander, lander_d, {}), ('bk_kern', bk_kern, fels_d, dict(hoch=False, winkel=50)), ('bk_ader', bk_ader, fels_d, dict(hoch=False, winkel=30)),
    ('seg_stufe', seg_stufe, seg_d, {}), ('seg_tank', seg_tank, seg_d, {}), ('seg_modul', seg_modul, seg_d, {}), ('seg_kapsel', seg_kapsel, seg_d, {}), ('seg_sat', seg_sat, seg_d, {}), ('seg_block', seg_block, seg_d, {}), ('seg_rohr', seg_rohr, seg_d, {}), ('seg_traeger', seg_traeger, seg_d, {}),
    ('panzerplatte', panzerplatte, None, dict(hoch=False, stufen=(0,))), ('netz', netz, None, dict(hoch=True, stufen=(0,))), ('bake', bake, None, dict(hoch=True, stufen=(0,)))]
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; nur = [x for x in os.environ.get('NUR', '').split(',') if x]; B.leeren(); alle = []
    for name, fn, d, opt in TEILE:
        if nur and name not in nur: continue
        alle += bauen_stufen(name, fn, d, **opt)
    B.exportieren(ziel, alle); packen(ziel); print('Datei %.2f MB' % (os.path.getsize(ziel) / 1e6))
