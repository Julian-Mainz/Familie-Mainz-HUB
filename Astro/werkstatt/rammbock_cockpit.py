# Astro räumt auf – Cockpit des Bergbauschiffs Rammbock R40 (Teil 13, T13-8)
# Aufruf: blender -b -P Astro/werkstatt/rammbock_cockpit.py -- Astro/modelle/cp-r40.glb
# Achsen wie in cockpit.py: Auge im Ursprung, Blick nach −z, +x rechts. AUGE sagt, wo es im Schiff liegt (rammbock.py). Vor der Scheibe steht das echte Schiff,
# unten sieht man den Deckel des Rammkopfs. Die Bildschirme malt das Spiel (js/r40anzeigen.js, gleiche Zahlen), rechts außen sitzen drei echte Zeiger.
# Eigene Objekte: ZEIGER_0..2 (Ursprung in der Achse, drehen um z) und LASERHEBEL (Ursprung im Gelenk, kippt um x).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
import meissel_cockpit as MC                                       # Zeiger, Hebel und Schrauben sind dieselben wie im Meißel
from cockpit import Feld, balken, flaeche, knueppel, schub
IN = 'eisen_innen'; AUGE = (0, 8.75, 10.3)
# Bildschirme: Mitte, Größe, Neigung, Drehung
R40 = dict(kisten=((-.93, -.47, -.86), (.4, .3), -.42, .66), radar=((-.485, -.48, -1.05), (.33, .27), -.42, .26), erz=((0, -.475, -1.1), (.5, .32), -.42, 0), laser=((.485, -.48, -1.05), (.33, .27), -.42, -.26))
UHREN = ((.93, -.47, -.86), (.4, .3), -.42, -.66)
ZEIGER = [(-.11, .035, .062), (.095, .062, .05), (.1, -.07, .05)]
HEBEL = (.66, -.7, -.68)
def cockpit(b):
    for name, (p, (w, h), rx, ry) in R40.items():
        F = Feld(b, p, rx, ry); F.kasten(OK if name in ('erz', 'kisten') else ST, (w + .09, h + .11, .08), (0, 0, -.065), fase=.016); F.rahmen(w, h, .045, .026); MC.schrauben(b, F, w + .06, h + .07, .008)
        F.kasten(DU, (w + .07, .034, .17), (0, h / 2 + .085, -.02), (.2, 0, 0), fase=.008); F.kasten(BE, (w * .5, .004, .003), (0, h / 2 + .068, .062), fase=0); [F.kasten(DU, (.018, h * .6, .03), (s * (w / 2 + .037), 0, .02), fase=.005) for s in (-1, 1)]
        F.kasten(IN, (w + .09, .12, .045), (0, -h / 2 - .11, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .11, .037))), rx - .2, ry); G.kasten(DU, (w + .03, .088, .004), fase=.002)
        if name == 'kisten': [G.kipp(-.15 + i * .038, .016, i % 3 != 1) for i in range(5)]; G.schutz(.1, .012); G.dreh(.165, .01, .016); G.text('KLAPPEN   KRAN   RECHEN', .013, (-.02, -.03, .003))
        elif name == 'erz': [G.tasten(1, -.2 + i * .052, .014, 0, [(OK, 'leucht_anzeige', ST, BE, ST)[i]], (.038, .027)) for i in range(5)]; [G.dreh(.09 + i * .055, .01, .017) for i in range(3)]; G.text('PROBE   DICHTE   TIEFE', .013, (0, -.03, .003))
        elif name == 'radar': G.tasten(4, -.13, .014, .046, [ST, 'leucht_anzeige', ST, 'leucht_gruen'], (.034, .024)); G.dreh(.1, .01, .016); G.text('PEILUNG   FUNK', .013, (0, -.03, .003))
        else: G.schutz(-.12, .01); G.schutz(-.06, .01); G.tasten(3, .01, .014, .044, [BE, ST, RO], (.034, .024)); G.text('RAMMTOR   ZÜNDUNG   PULS', .013, (0, -.032, .003))
    p, (w, h), rx, ry = UHREN; F = Feld(b, p, rx, ry); F.kasten(ST, (w + .1, h + .11, .08), (0, 0, -.05), fase=.016); F.kasten(IN, (w + .04, h + .05, .014), (0, 0, -.006), fase=.006); MC.schrauben(b, F, w, h + .01, .008)
    for (x, y, r), t in zip(ZEIGER, ('HITZE', 'DRUCK', 'STROM')):
        r *= 1.25; F.rund(DU, r * 1.18, r * 1.1, .03, (x, y, .012), seg=30, fase=.005); F.rund(MB, r * 1.03, r, .012, (x, y, .027), seg=30, fase=.003); F.rund('innen', r * .93, r * .93, .004, (x, y, .033), seg=30, fase=0)
        for i in range(13): a = math.radians(225 - i * 22.5); d = r * (.8 if i % 3 else .74); F.kasten('leucht_rot' if i > 9 else BE, (r * (.1 if i % 3 else .2), r * .035, .001), (x + math.cos(a) * d, y + math.sin(a) * d, .0355), (0, 0, a), fase=0)
        F.text(t, r * .2, (x, y - r * .52, .0355), BE)
    F.kasten(DU, (w + .07, .034, .17), (0, h / 2 + .085, -.02), (.2, 0, 0), fase=.008); F.text('LASERKERN', .019, (-.115, -.12, .002), DU)
    F.kasten(IN, (w + .09, .12, .045), (0, -h / 2 - .11, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .11, .037))), rx - .2, ry); G.kasten(DU, (w + .03, .088, .004), fase=.002); [G.dreh(-.14 + i * .065, .01, .018) for i in range(3)]; G.schutz(.09, .01); G.kipp(.15, .014); G.text('KÜHLUNG   NOTAUS', .013, (0, -.032, .003))
    for s in (-1, 1):
        for x, z, r_ in ((.245, -1.08, .13), (.7, -.965, .45)): Z = Feld(b, (s * x, -.465, z - .015), -.42, -s * r_); Z.kasten(DU, (.055, .38, .05), (0, 0, -.045), fase=.01); [Z.rund((BE, 'leucht_rot', 'leucht_gruen', 'leucht_anzeige')[(i + (s > 0) * 2 + (x > .5)) % 4] if i < 2 else MB, .01, .009, .012, (0, .11 - i * .055, -.016), seg=12) for i in range(4)]
    # ---------- Pultdeck: breite Stahlplatte bis unter die Scheiben ----------
    flaeche(b, DU, [(-1.2, -.35, -.9), (-.62, -.35, -1.18), (.62, -.35, -1.18), (1.2, -.35, -.9), (2.45, -.4, -.95), (2.0, -.42, -1.66), (-2.0, -.42, -1.66), (-2.45, -.4, -.95)], .05, .014)
    flaeche(b, 'gummi', [(-.55, -.34, -1.22), (.55, -.34, -1.22), (.7, -.4, -1.54), (-.7, -.4, -1.54)], .05, .015); b.kasten(OK, (3.8, .055, .045), (0, -.4, -1.65), fase=.008); warnleiste(b, (-1.85, -.4, -1.625), (1.85, -.4, -1.625), .05, (0, .35, 1), .004, .1)
    for s in (-1, 1):
        for x, z in ((.98, -1.3), (1.5, -1.22)): L = Feld(b, (s * x, -.385 - (x - 1) * .04, z), -PI / 2 + .1, -s * .1); L.kasten(ST, (.42, .36, .02), fase=.006); MC.schrauben(b, L, .38, .32, .009); [L.kasten(DU, (.33, .018, .024), (0, -.125 + i * .05, .003), fase=0) for i in range(6)]
        # Seitliche Pulte neben dem Sitz
        F = Feld(b, (s * 1.62, -.5, -.72), -PI / 2 + .34, s * .5); F.kasten(ST, (.62, .52, .08), (0, 0, -.045), fase=.016); F.kasten(DU, (.56, .46, .012), (0, 0, 0), fase=.004); F.kasten(OK, (.56, .02, .006), (0, .215, .006), fase=.002); MC.schrauben(b, F, .57, .47, .009)
        for j in range(3): F.tasten(8, -.22, .13 - j * .075, .062, [(ST, BE, ST, 'leucht_anzeige', OK, ST, 'leucht_gruen', RO)[(i * 3 + j * 5) % 8] for i in range(8)], (.044, .032))
        [F.dreh(-.2 + i * .1, -.11, .024) for i in range(3)]; F.schutz(.12, -.11); F.schutz(.19, -.11); F.text('TANK   LICHT   KLAPPEN' if s < 0 else 'KERN   PUMPEN   TOR', .018, (0, -.19, .007)); b.kasten(DU, (.5, .9, .4), (s * 1.62, -1.03, -.76), (0, s * .5, 0), fase=.02)
    K = Feld(b, (-.36, -.345, -1.3), 0, .35); K.kasten(DU, (.08, .02, .055), fase=.004); K.kasten(DU, (.04, .034, .034), (0, .022, 0), fase=.004); K.kasten(KA, (.125, .027, .048), (0, .05, 0), fase=.004); K.rund(KA, .018, .004, .06, (.09, .052, 0), (0, PI / 2, 0), 12)      # kleiner Amboss
    brocken(b, (.4, -.31, -1.31), .06, 78, 'eisen_fels', 'eisen_gold', 2); b.kasten(DU, (.14, .014, .12), (.4, -.36, -1.31), fase=.004)
    # ---------- Käfig: Stahlrahmen genau hinter den Fenstern des Schiffs ----------
    vorn = lambda x, oben: Vector((x * (2.24 if oben else 2.12), .86 if oben else -.72, -2.12 if oben else -1.66))
    for x in (-1, -.335, .335, 1):
        a, c = vorn(x, 0), vorn(x, 1); br = .17 if abs(x) == 1 else .11; balken(b, ST, a, c, br, .11, .016); balken(b, DU, a * .96, c * .96, br * .45, .03, .008); P, Q = a * .942, c * .942; [b.kugel(MB, .01, tuple(P.lerp(Q, (i + .7) / 8.6)), seg=8) for i in range(8)]
    for s in (-1, 1):
        a, c = Vector((s * 2.78, -.74, -.76)), Vector((s * 2.78, .82, -.78)); balken(b, ST, a, c, .2, .12, .018); balken(b, DU, a * .965, c * .965, .08, .03, .008); [b.kugel(MB, .01, tuple(a.lerp(c, (i + .7) / 8.6) * .95), seg=8) for i in range(8)]
        S.traeger(b, ST, (s * 2.72, -.76, -.72), (s * 2.1, -.76, -1.62), (.22, .16), quer=(0, 1, 0), fase=.02); S.traeger(b, ST, (s * 2.75, .84, -.74), (s * 2.24, .86, -2.1), (.22, .2), quer=(0, 1, 0), fase=.02)
        flaeche(b, ST, [(s * 2.68, -.84, -.72), (s * 2.06, -.84, -1.58), (s * 2.06, -1.62, -1.58), (s * 2.68, -1.62, -.72)], .03, .01); rohr(b, [(s * 2.5, .68, .1), (s * 2.5, .68, -.72), (s * 2.05, .7, -1.95)], .024, RO if s > 0 else MB, .4, 10)
        g, k = Vector((s * 2.6, -.2, -.7)), Vector((s * 2.6, .25, -.7)); b.stab(OK, g, k, .02, 10); [b.stab(DU, v, v + Vector((s * .1, 0, -.03)), .018, 8) for v in (g, k)]
    balken(b, ST, vorn(-1, 0), vorn(1, 0), .15, .12, .016); balken(b, ST, vorn(-1, 1), vorn(1, 1), .19, .15, .02); warnleiste(b, (-2.0, .755, -2.03), (2.0, .755, -2.03), .05, (0, -1, .5), .004, .12)
    # ---------- Dach vorn mit Dachkonsole ----------
    b.kasten(IN, (4.2, .05, 1.35), (0, .9, -1.35), fase=.01); [b.kasten(ST, (.5, .07, 1.3), (s * 2.25, .88, -1.05), fase=.015) for s in (-1, 1)]; [b.kasten(OK, (.12, .12, 1.3), (s * .95, .84, -1.35), fase=.02) for s in (-1, 1)]
    F = Feld(b, (0, .66, -1.72), .5, 0); F.kasten(ST, (1.3, .2, .09), (0, 0, -.05), fase=.016); F.kasten(DU, (1.22, .15, .012), fase=.004); MC.schrauben(b, F, 1.26, .165); [b.kasten(DU, (.05, .26, .05), (s * .5, .8, -1.76), fase=.008) for s in (-1, 1)]
    F.tasten(5, -.55, .026, .056, [BE, ST, ST, 'leucht_anzeige', ST], (.042, .027)); [F.kipp(-.24 + i * .04, .022, i % 2 == 0) for i in range(6)]; [F.schutz(.04 + i * .065, .012) for i in range(3)]; [F.dreh(.27 + i * .075, .014, .021) for i in range(3)]; F.kasten(BE, (.1, .03, .008), (.52, .022, .006), fase=.002); F.text('FÜSSE   STRAHLER   ANDOCKEN   SCHLEUSE   KRAN', .016, (0, -.05, .007))
    # ---------- Hebel ----------
    for s in (-1, 1): b.kasten(ST, (.4, .62, .5), (s * .92, -.9, -.42), fase=.02); F = Feld(b, (s * .92, -.5, -.42), -PI / 2 + .12, 0); F.kasten(ST, (.38, .48, .07), (0, 0, -.04), fase=.014); F.kasten(DU, (.33, .43, .012), fase=.004); F.kasten(OK, (.33, .016, .006), (0, .2, .006), fase=.002); F.tasten(4, -.1, -.1, .05, [ST, BE, ST, 'leucht_anzeige'], (.036, .024)); F.text('RAMMTOR' if s > 0 else 'SCHUB', .018, (0, -.155, .007))
    schub(b, -.92, -.465, -.52); knueppel(b, .92, -.48, -.52, 1); b.kasten(DU, (.16, .05, .2), HEBEL, fase=.012); b.kasten(OK, (.17, .02, .05), (HEBEL[0], HEBEL[1] + .025, HEBEL[2] - .06), fase=.004); b.kasten(ST, (.14, .5, .16), (HEBEL[0], HEBEL[1] - .27, HEBEL[2]), fase=.02)
    b.kasten('innen', (3.9, .03, 1.2), (0, -1.33, -1.1), fase=0); b.kasten('innen', (3.9, 1.0, .03), (0, -.92, -1.4), fase=0)
    for s in (-1, 1): b.kasten(MB, (.13, .02, .22), (s * .16, -1.12, -1.1), (.7, 0, 0), fase=.006); [b.kasten('gummi', (.11, .012, .02), (s * .16, -1.17 + i * .045, -1.055 - i * .038), (.7, 0, 0), fase=0) for i in range(4)]
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '48')); B.leeren(); obs = []
    def neu(name, f, abstand=.22): b = B.Bau(name); f(b); o = b.fertig(); B.uv_wie_spiel(o, .5); B.ao_backen(o, proben=pr, abstand=abstand); obs.append(o); print(name, 'DREIECKE', B.dreiecke(o), 'MATERIALIEN', len(o.data.materials)); return o
    neu('INNEN', cockpit); p, _, rx, ry = UHREN; R = Matrix.Translation(Vector(p)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'); W = B.SPIEL_ZU_BLENDER.to_4x4()
    for i, (x, y, r) in enumerate(ZEIGER): o = neu('ZEIGER_%d' % i, lambda b: MC.zeiger(b, r), .02); o.matrix_world = W @ R @ Matrix.Translation(Vector((x, y, .039))) @ Matrix.Rotation(math.radians(225 - (140, 95, 170)[i]), 4, 'Z') @ W.inverted()
    o = neu('LASERHEBEL', MC.laserhebel, .06); o.location = B.SPIEL_ZU_BLENDER @ Vector((HEBEL[0], HEBEL[1] + .02, HEBEL[2])); o.rotation_euler = (-.35, 0, 0)
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
