# Astro räumt auf – Cockpit des Bergbauschiffs Meißel M5 (Teil 13)
# Aufruf: blender -b -P Astro/werkstatt/meissel_cockpit.py -- Astro/modelle/cp-m5.glb
# Achsen wie in cockpit.py: Auge im Ursprung, Blick nach −z, +x rechts. AUGE sagt, wo es im Schiff liegt (meissel.py). Vor der Scheibe steht das echte Schiff,
# rechts sieht man den Bohrlaser. Die Bildschirme malt das Spiel (js/m5anzeigen.js, gleiche Zahlen), rechts außen sitzen drei echte Zeiger.
# Eigene Objekte: ZEIGER_0..2 (Ursprung in der Achse, drehen um z) und LASERHEBEL (Ursprung im Gelenk, kippt um x).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
import cockpit as C
C.H, C.M, C.D, C.O, C.T = 'eisen_innen', ST, DU, OK, BE           # Bausteine aus cockpit.py in den Hausfarben
from cockpit import Feld, balken, flaeche, knueppel, schub
IN = 'eisen_innen'; AUGE = (1.55, 3.7, 6.15)
def q(x, y, z): return Vector((-(x - AUGE[0]), y - AUGE[1], -(z - AUGE[2])))
# Bildschirme: Mitte, Größe, Neigung, Drehung
M5 = dict(kisten=((-.77, -.405, -.82), (.35, .26), -.42, .62), radar=((-.4, -.415, -.97), (.29, .24), -.42, .22), erz=((0, -.41, -1.0), (.44, .29), -.42, 0), laser=((.4, -.415, -.97), (.29, .24), -.42, -.22))
UHREN = ((.77, -.405, -.82), (.35, .26), -.42, -.62)               # Platz der drei Zeigeruhren
ZEIGER = [(-.1, .035, .056), (.085, .055, .045), (.09, -.065, .045)]  # Mitte im Feld, Radius
HEBEL = (.585, -.68, -.66)

def schrauben(b, F, w, h, r=.007, n=3):
    for sx in (-1, 1):
        for sy in (-1, 1): F.rund(MB, r, r * .8, .006, (sx * w / 2, sy * h / 2, .003), seg=6, fase=0)
def cockpit(b):
    for name, (p, (w, h), rx, ry) in M5.items():
        F = Feld(b, p, rx, ry); gross = name == 'erz'
        F.kasten(OK if gross else ST, (w + .08, h + .1, .07), (0, 0, -.06), fase=.014); F.rahmen(w, h, .045, .024); schrauben(b, F, w + .05, h + .06)
        F.kasten(DU, (w + .06, .03, .15), (0, h / 2 + .078, -.02), (.2, 0, 0), fase=.008); F.kasten(BE, (w * .5, .004, .003), (0, h / 2 + .062, .054), fase=0)
        for s in (-1, 1): F.kasten(DU, (.016, h * .6, .03), (s * (w / 2 + .034), 0, .02), fase=.005)                # Schutzbügel seitlich
        F.kasten(IN, (w + .08, .11, .04), (0, -h / 2 - .1, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .1, .034))), rx - .2, ry); G.kasten(DU, (w + .02, .08, .004), fase=.002)
        if name == 'kisten': [G.kipp(-.13 + i * .036, .016, i % 3 != 1) for i in range(5)]; G.schutz(.09, .012); G.dreh(.145, .01, .015); G.text('KLAPPE   KRAN   SAUGMAUL', .012, (-.03, -.028, .003))
        elif name == 'erz': [G.tasten(1, -.17 + i * .05, .014, 0, [(OK, 'leucht_anzeige', ST, BE)[i]], (.036, .026)) for i in range(4)]; [G.dreh(.06 + i * .055, .01, .016) for i in range(3)]; G.text('PROBE   DICHTE   TIEFE', .012, (0, -.028, .003))
        elif name == 'radar': G.tasten(4, -.11, .014, .044, [ST, 'leucht_anzeige', ST, 'leucht_gruen'], (.032, .022)); G.dreh(.09, .01, .015); G.text('PEILUNG   FUNK', .012, (0, -.028, .003))
        else: G.schutz(-.1, .01); G.schutz(-.045, .01); G.tasten(3, .01, .014, .042, [BE, ST, RO], (.032, .022)); G.text('ZÜNDUNG   PULS', .012, (0, -.03, .003))
    # Rechts außen: drei Zeigeruhren auf einer dicken Platte
    p, (w, h), rx, ry = UHREN; F = Feld(b, p, rx, ry); F.kasten(ST, (w + .09, h + .1, .07), (0, 0, -.045), fase=.014); F.kasten(IN, (w + .03, h + .04, .014), (0, 0, -.006), fase=.006); schrauben(b, F, w - .005, h + .005)
    for (x, y, r), t in zip(ZEIGER, ('HITZE', 'DRUCK', 'STROM')):
        r *= 1.25; F.rund(DU, r * 1.18, r * 1.1, .03, (x, y, .012), seg=30, fase=.005); F.rund(MB, r * 1.03, r * 1.0, .012, (x, y, .027), seg=30, fase=.003); F.rund('innen', r * .93, r * .93, .004, (x, y, .033), seg=30, fase=0)
        for i in range(13):
            a = math.radians(225 - i * 22.5); d = r * (.8 if i % 3 else .74); F.kasten('leucht_rot' if i > 9 else BE, (r * (.1 if i % 3 else .2), r * .035, .001), (x + math.cos(a) * d, y + math.sin(a) * d, .0355), (0, 0, a), fase=0)
        F.text(t, r * .2, (x, y - r * .52, .0355), BE)
    F.kasten(DU, (w + .06, .03, .15), (0, h / 2 + .078, -.02), (.2, 0, 0), fase=.008); F.text('LASERKERN', .017, (-.1, -.105, .002), DU)
    F.kasten(IN, (w + .08, .11, .04), (0, -h / 2 - .1, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .1, .034))), rx - .2, ry); G.kasten(DU, (w + .02, .08, .004), fase=.002); [G.dreh(-.12 + i * .06, .01, .017) for i in range(3)]; G.schutz(.08, .01); G.kipp(.135, .014); G.text('KÜHLUNG   NOTAUS', .012, (0, -.03, .003))
    # Warnlampen zwischen den Bildschirmen
    for s in (-1, 1):
        for x, z, r_ in ((.205, -.985, .11), (.585, -.9, .42)):
            Z = Feld(b, (s * x, -.4, z - .015), -.42, -s * r_); Z.kasten(DU, (.05, .34, .05), (0, 0, -.045), fase=.01); [Z.rund((BE, 'leucht_rot', 'leucht_gruen', 'leucht_anzeige')[(i + (s > 0) * 2 + (x > .5)) % 4] if i < 2 else MB, .009, .008, .012, (0, .1 - i * .05, -.016), seg=12) for i in range(4)]

    # ---------- Pultdeck: Stahlplatten, vorn Warnkante, Matte ----------
    flaeche(b, DU, [(-1.02, -.285, -.86), (-.58, -.285, -1.1), (.58, -.285, -1.1), (1.02, -.285, -.86), (1.46, -.36, -1.12), (1.16, -.37, -1.62), (-1.16, -.37, -1.62), (-1.46, -.36, -1.12)], .05, .014)
    flaeche(b, 'gummi', [(-.5, -.272, -1.14), (.5, -.272, -1.14), (.62, -.322, -1.48), (-.62, -.322, -1.48)], .05, .015)
    b.kasten(OK, (2.2, .05, .04), (0, -.345, -1.6), fase=.008); warnleiste(b, (-1.08, -.355, -1.578), (1.08, -.355, -1.578), .05, (0, .35, 1), .004, .09)
    for s in (-1, 1):
        L = Feld(b, (s * .86, -.312, -1.2), -math.pi / 2 + .12, -s * .1); L.kasten(ST, (.34, .3, .02), fase=.006); schrauben(b, L, .3, .26, .008); [L.kasten(DU, (.27, .016, .024), (0, -.1 + i * .04, .003), fase=0) for i in range(6)]
    # Kleiner Amboss als Briefbeschwerer, Erzprobe, Blechbecher
    K = Feld(b, (-.32, -.283, -1.22), 0, .35); K.kasten(DU, (.07, .018, .05), (0, 0, 0), fase=.004); K.kasten(DU, (.034, .03, .03), (0, .02, 0), fase=.004); K.kasten(KA, (.11, .024, .042), (0, .044, 0), fase=.004); K.rund(KA, .016, .004, .05, (.078, .046, 0), (0, PI / 2, 0), 12)
    brocken(b, (.36, -.245, -1.24), .055, 77, 'eisen_fels', 'eisen_erz', 2); b.kasten(DU, (.13, .014, .11), (.36, -.292, -1.24), fase=.004); b.kasten(BE, (.06, .01, .003), (.36, -.29, -1.183), fase=0)
    T = Feld(b, (-1.0, -.26, -1.02), -PI / 2, 0); T.rund(RO, .04, .038, .09, seg=20, fase=.004); T.rund(MB, .041, .041, .008, (0, 0, .043), seg=20, fase=.002); T.rund('innen', .035, .035, .002, (0, 0, .048), seg=20, fase=0)
    for g, p_ in (((.034, .01, .012), (-.055, 0, .022)), ((.034, .01, .012), (-.055, 0, -.022)), ((.01, .01, .056), (-.071, 0, 0))): T.kasten(RO, g, p_, fase=.003)

    # ---------- Käfig: schwere Stahlrahmen genau hinter den Fenstern des Schiffs ----------
    vorn = lambda x, oben: Vector((x * (1.27 if oben else 1.17), .73 if oben else -.66, -2.0 if oben else -1.63))
    for x in (-1, -.42, .42, 1):                                      # Pfosten der Frontscheibe
        a, c = vorn(x, 0), vorn(x, 1); br = .15 if abs(x) == 1 else .1; balken(b, ST, a, c, br, .1, .016); balken(b, DU, a * .955, c * .955, br * .45, .03, .008); P, Q = a * .935, c * .935
        for i in range(7): b.kugel(MB, .0085, tuple(P.lerp(Q, (i + .7) / 7.6)), seg=8)
    for s in (-1, 1):
        # Eckpfosten und Seitenscheibe bis hinter den Sitz
        for (x0, z0), br in (((1.5, -1.13), .17), ((1.5, .72), .16)):
            a, c = Vector((s * x0, -.7, z0)), Vector((s * x0, .75, z0)); balken(b, ST, a, c, br, .1, .016) if z0 < 0 else b.kasten(ST, (.12, 1.46, .2), (s * 1.5, .02, z0), fase=.02)
            if z0 < 0: balken(b, DU, a * .96, c * .96, .07, .03, .008); [b.kugel(MB, .0085, tuple(a.lerp(c, (i + .7) / 7.6) * .945), seg=8) for i in range(7)]
        b.kasten(ST, (.2, .13, 1.5), (s * 1.44, -.7, -.36), fase=.02); b.kasten('stoff_leder', (.17, .05, 1.25), (s * 1.42, -.62, -.4), fase=.02); b.kasten(BE, (.008, .016, 1.2), (s * 1.335, -.71, -.4), fase=0)       # Brüstung mit Lederauflage
        S.traeger(b, ST, (s * 1.44, -.7, -1.08), (s * 1.16, -.7, -1.58), (.18, .13), quer=(0, 1, 0), fase=.02); S.traeger(b, ST, (s * 1.48, .74, -1.12), (s * 1.27, .74, -1.98), (.2, .16), quer=(0, 1, 0), fase=.02); b.kasten(ST, (.2, .18, 1.75), (s * 1.44, .74, -.27), fase=.02)
        # Wand unter der Brüstung
        flaeche(b, ST, [(s * 1.42, -.76, -1.1), (s * 1.42, -.76, .1), (s * 1.42, -1.6, .1), (s * 1.42, -1.6, -1.1)], .03, .01); flaeche(b, DU, [(s * 1.42, -.76, -1.1), (s * 1.12, -.76, -1.57), (s * 1.12, -1.6, -1.57), (s * 1.42, -1.6, -1.1)], .03, .01)
        # Haltegriff, Leitung, Strahlerkasten in der Ecke
        g, k = Vector((s * 1.36, -.2, -1.05)), Vector((s * 1.36, .2, -1.05)); b.stab(OK, g, k, .018, 10); [b.stab(DU, v, v + Vector((s * .1, 0, -.02)), .016, 8) for v in (g, k)]
        rohr(b, [(s * 1.33, .62, .4), (s * 1.33, .62, -1.02), (s * 1.16, .62, -1.82)], .02, RO if s > 0 else MB, .35, 10); rohr(b, [(s * 1.29, .66, .4), (s * 1.29, .66, -1.0), (s * 1.1, .66, -1.8)], .012, 'gummi', 0, 8)
        # Seitenkonsole mit Tasten
        F = Feld(b, (s * .84, -.47, -.42), -PI / 2 + .12, 0); F.kasten(ST, (.36, .48, .07), (0, 0, -.04), fase=.014); F.kasten(DU, (.31, .43, .012), (0, 0, 0), fase=.004); F.kasten(OK, (.31, .016, .006), (0, .2, .006), fase=.002); schrauben(b, F, .33, .45, .008)
        F.tasten(4, -.1, -.1, .047, [ST, BE, ST, 'leucht_anzeige'], (.034, .022)); F.dreh(.1, -.1, .018); F.text('MEISSEL' if s > 0 else 'SCHUB', .018, (0, -.155, .007))
        b.kasten(ST, (.4, .62, .5), (s * .86, -.85, -.42), fase=.02)
    balken(b, ST, vorn(-1, 0), vorn(1, 0), .13, .11, .016); balken(b, ST, vorn(-1, 1), vorn(1, 1), .17, .14, .02)
    # ---------- Dach mit Steinschlagfenster: vier Stahlstäbe schützen das Glas ----------
    b.kasten(IN, (2.8, .05, .95), (0, .77, -.02), fase=.01); b.kasten(DU, (2.7, .16, .16), (0, .72, -.5), fase=.02); b.kasten(ST, (2.5, .12, .55), (0, .78, -1.66), fase=.02)
    for s in (-1, 1): b.kasten(ST, (.42, .1, .95), (s * 1.17, .78, -.95), fase=.02); b.kasten(OK, (.05, .09, .84), (s * .95, .76, -.95), fase=.01)
    for i in range(4): x = -.57 + i * .38; b.stab(OK, (x, .84, -.5), (x, .84, -1.42), .022, 10)
    b.kasten(OK, (1.9, .07, .05), (0, .745, -1.39), fase=.01); warnleiste(b, (-.92, .708, -1.4), (.92, .708, -1.4), .05, (0, -1, .3), .004, .1)
    F = Feld(b, (0, .57, -1.6), .5, 0); F.kasten(ST, (1.0, .17, .08), (0, 0, -.045), fase=.014); F.kasten(DU, (.94, .13, .012), (0, 0, 0), fase=.004); schrauben(b, F, .97, .14)           # Dachkonsole
    F.tasten(4, -.41, .024, .052, [BE, ST, ST, 'leucht_anzeige'], (.038, .024)); [F.kipp(-.18 + i * .038, .02, i % 2 == 0) for i in range(5)]; F.schutz(.05, .01); F.schutz(.11, .01); F.dreh(.2, .012, .02); F.dreh(.27, .012, .02); F.kasten(BE, (.1, .03, .008), (.38, .02, .006), fase=.002); F.text('FÜSSE   STRAHLER   ANDOCKEN   SCHLEUSE', .014, (0, -.043, .007))
    for s in (-1, 1): [b.stab(DU, (s * .4, .62 + i * .02, -1.64), (s * .4, .76, -1.68), .018, 8) for i in (0,)]

    # ---------- Hebel: links Schub, rechts Knüppel für den Bohrlaser ----------
    schub(b, -.84, -.435, -.52); knueppel(b, .84, -.45, -.52, 1)
    b.kasten(DU, (.16, .05, .2), (HEBEL[0], HEBEL[1], HEBEL[2]), fase=.012); b.kasten(OK, (.17, .02, .05), (HEBEL[0], HEBEL[1] + .025, HEBEL[2] - .06), fase=.004); b.kasten(ST, (.14, .5, .16), (HEBEL[0], HEBEL[1] - .27, HEBEL[2]), fase=.02)
    # Fußraum unter dem Pult
    b.kasten('innen', (2.7, .03, 1.5), (0, -1.33, -.85), fase=0); b.kasten('innen', (2.7, 1.0, .03), (0, -.86, -1.3), fase=0)
    for s in (-1, 1): b.kasten(MB, (.13, .02, .22), (s * .16, -1.12, -1.02), (.7, 0, 0), fase=.006); [b.kasten('gummi', (.11, .012, .02), (s * .16, -1.17 + i * .045, -.975 - i * .038), (.7, 0, 0), fase=0) for i in range(4)]
def zeiger(b, r): r *= 1.25; b.kasten('leucht_licht', (r * .82, r * .05, .003), (r * .3, 0, 0), fase=0); b.zylinder(MB, r * .12, r * .1, .008, (0, 0, .002), seg=14)
def laserhebel(b):
    for s in (-1, 1): b.kasten(MB, (.012, .2, .03), (s * .045, .1, 0), fase=.003)
    b.stab(RO, (-.075, .215, 0), (.075, .215, 0), .021, 14); b.kasten(DU, (.06, .05, .05), (0, .215, 0), fase=.01); b.kasten(BE, (.02, .01, .02), (0, .243, 0), fase=0)

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '48')); B.leeren(); obs = []
    def neu(name, f, abstand=.22):
        b = B.Bau(name); f(b); o = b.fertig(); B.uv_wie_spiel(o, .5); B.ao_backen(o, proben=pr, abstand=abstand); obs.append(o); print(name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials)); return o
    neu('INNEN', cockpit); p, _, rx, ry = UHREN; R = Matrix.Translation(Vector(p)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'); W = B.SPIEL_ZU_BLENDER.to_4x4()
    for i, (x, y, r) in enumerate(ZEIGER): o = neu('ZEIGER_%d' % i, lambda b: zeiger(b, r), .02); o.matrix_world = W @ R @ Matrix.Translation(Vector((x, y, .039))) @ Matrix.Rotation(math.radians(225 - (140, 95, 170)[i]), 4, 'Z') @ W.inverted()
    o = neu('LASERHEBEL', laserhebel, .06); o.location = B.SPIEL_ZU_BLENDER @ Vector((HEBEL[0], HEBEL[1] + .02, HEBEL[2])); o.rotation_euler = (-.35, 0, 0)
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
