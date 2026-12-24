# Astro räumt auf – Leben auf der Nordstern-Werft (Teil 12, T12-6): Bibers Lehrlinge (kleine Werftroboter), ihr Werkzeug und die Laufkatze der Portalkräne.
# Aufruf: blender -b -P Astro/werkstatt/leben.py -- Astro/modelle/werft-leben.glb
# js/werftleben.js setzt die Teile zusammen und zeichnet jedes Teil für alle Lehrlinge auf einmal. LEHR_HELM und LEHR_LATZ sind fast weiß, die Farbe kommt je Lehrling aus dem Spiel.
# Ursprung: Körper auf dem Boden, Kopf und Helm im Hals (y 0,6), Schwanz an der Hüfte, Arme in der Schulter, Werkzeug in der Hand (Griff zeigt nach vorn, +z).
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B, innenausbau as I
from nordstern import *
import werft                                          # legt die Farben von Biber an (haut_braun, zahn)
from werftteile import kiste
BR, BL, W, BUNT = 'haut_braun', 'container_hell', 'metall_blank', 'container_hell'

def bauen():
    teile = []
    def neu(name): b = I.Innen(name); teile.append(b); return b
    b = neu('LEHR_KOERPER')
    for s in (-1, 1):
        b.kasten('gummi', (.16, .07, .29), (s * .115, .035, .05), fase=.028); b.kasten(D, (.13, .05, .12), (s * .115, .085, .08), fase=.02); b.zylinder(D, .062, .075, .13, (s * .11, .13, 0), LIEGE, 14); b.ring('gummi', .068, .01, (s * .11, .13, 0), LIEGE, 16, 6)
    b.drehkoerper(BR, [(.03, .14), (.17, .15), (.235, .24), (.255, .36), (.225, .48), (.15, .57), (.1, .6), (.03, .6)], (0, 0, 0), LIEGE, 26)
    b.ring(D, .255, .016, (0, .37, 0), LIEGE, 28, 7); b.kasten(W, (.07, .052, .014), (0, .37, .268), fase=.008); b.ring(D, .1, .028, (0, .595, 0), LIEGE, 18, 7)
    for w in (.75, -.75, 2.3, -2.3): n = Vector((math.sin(w), 0, math.cos(w))); b.kasten('polster', (.085, .09, .045), n * .272 + Vector((0, .325, 0)), (0, w, 0), fase=.014)
    for s in (-1, 1): b.zylinder(D, .07, .07, .06, (s * .215, .5, 0), (0, PI / 2, 0), 16, fase=.012)
    b.kasten(D, (.21, .22, .08), (0, .46, -.225), (.1, 0, 0), fase=.02); [b.kasten(M, (.16, .014, .014), (0, .4 + j * .034, -.27), fase=0) for j in range(4)]; b.kasten(T, (.04, .016, .01), (.055, .55, -.262), (.1, 0, 0), fase=0)
    b = neu('LEHR_LATZ')
    b.drehkoerper(BUNT, [(.18, .15), (.243, .235), (.263, .35)], (0, 0, 0), LIEGE, 26); b.kasten(BUNT, (.22, .16, .034), (0, .455, .222), (-.27, 0, 0), fase=.014); b.kasten(D, (.12, .055, .012), (0, .455, .243), (-.27, 0, 0), fase=.005)
    for s in (-1, 1): b.stab(BUNT, (s * .09, .52, .2), (s * .115, .6, .06), .017, 7); b.stab(BUNT, (s * .115, .6, .06), (s * .1, .52, -.17), .017, 7); b.kugel(W, .015, (s * .085, .515, .21), seg=8)
    b = neu('LEHR_KOPF')
    b.kugel(BR, .235, (0, .19, 0), seg=24, scale=(1.05, .93, 1)); b.kugel(BL, .135, (0, .105, .175), seg=18, scale=(1.15, .8, .85)); b.kugel(D, .047, (0, .175, .285), seg=12, scale=(1.25, .8, .8)); b.kasten(D, (.1, .02, .02), (0, .052, .275), fase=0); b.ring(D, .245, .003, (0, .19, 0), LIEGE, 30, 5)
    for s in (-1, 1):
        b.kasten('zahn', (.044, .085, .02), (s * .024, .012, .283), fase=.007); b.kugel(D, .07, (s * .105, .24, .17), seg=16, scale=(1, 1.1, .6)); b.kugel(T, .046, (s * .105, .243, .203), seg=14, scale=(1, 1.15, .6)); b.ring(W, .053, .007, (s * .105, .243, .214), (0, 0, 0), 20, 6)
        b.kugel(BR, .064, (s * .205, .33, -.02), seg=14, scale=(.6, 1, 1)); b.kugel(D, .037, (s * .23, .33, 0), seg=10, scale=(.6, 1, 1)); [b.stab(W, (s * .1, .1 + j * .024, .255), (s * .27, .08 + j * .055, .25), .0035, 4) for j in range(2)]
    b = neu('LEHR_HELM')
    b.kugel(BUNT, .22, (0, .285, -.015), True, 24); b.zylinder(BUNT, .262, .25, .022, (0, .29, .015), LIEGE, 26, fase=.007); b.kasten(BUNT, (.052, .035, .36), (0, .492, -.015), fase=.014)
    b.zylinder(D, .042, .042, .055, (0, .375, .205), seg=14, fase=.007); b.zylinder('leucht_licht', .032, .032, .008, (0, .375, .235), seg=14); [b.stab(D, (x, .478, -.13), (x, .478, .1), .004, 5) for x in (-.075, .075)]
    b = neu('LEHR_SCHWANZ')
    b.zylinder(D, .06, .075, .1, (0, 0, -.03), seg=14); b.kugel(BR, 1, (0, 0, -.31), seg=24, scale=(.15, .03, .25))
    for j in range(-2, 3): x = j * .055; h = .24 * math.sqrt(max(0, 1 - (x / .15) ** 2)); y = .028 * math.sqrt(max(.05, 1 - (x / .15) ** 2)); b.stab(D, (x, y, -.31 - h * .85), (x, y, -.31 + h * .85), .0045, 4)
    for j in range(-3, 4): z = j * .065; h = .145 * math.sqrt(max(0, 1 - (z / .25) ** 2)); y = .027 * math.sqrt(max(.05, 1 - (z / .25) ** 2)); b.stab(D, (-h * .85, y, -.31 + z), (h * .85, y, -.31 + z), .0045, 4)
    for s, name in ((1, 'L'), (-1, 'R')):                                # hängt nach unten, Hand bei (s · 0,02 | −0,3 | 0,1)
        b = neu('LEHR_ARM_' + name); b.kugel(BR, .068, (0, 0, 0), seg=14); b.stab(BR, (0, -.02, 0), (s * .03, -.16, .015), .045, 12); b.kugel(D, .048, (s * .03, -.17, .015), seg=12); b.stab(M, (s * .03, -.18, .02), (s * .022, -.26, .08), .036, 12); b.kugel('polster', .052, (s * .02, -.29, .1), seg=14, scale=(1, 1, 1.1)); b.ring(O, .046, .011, (s * .023, -.25, .072), (PI / 4 + .4, 0, 0), 16, 6); b.kugel(W, .015, (s * .065, 0, 0), seg=8)
        [b.stab('polster', (s * .02 + q, -.3, .13), (s * .02 + q, -.325, .16), .014, 7) for q in (-.028, 0, .028)]
    # ---- Werkzeug ----
    b = neu('WZ_BRENNER'); b.stab(D, (0, 0, -.08), (0, 0, .1), .022, 10); b.stab(W, (0, 0, .1), (0, -.03, .26), .012, 8); b.zylinder(O, .026, .02, .05, (0, 0, .11), seg=12, fase=.004); b.stab(D, (0, 0, -.08), (0, .12, -.2), .01, 6); b.kasten(M, (.03, .06, .03), (0, -.035, .03), fase=.006)
    b = neu('WZ_HAMMER'); b.stab('stoff_holz', (0, 0, -.06), (0, 0, .3), .014, 8); b.zylinder(D, .042, .042, .14, (0, 0, .31), LIEGE, 14, fase=.01); b.ring(O, .042, .006, (0, .05, .31), LIEGE, 14, 5)
    b = neu('WZ_STAB'); b.stab(D, (0, 0, -.06), (0, 0, .08), .022, 10); b.stab('leucht_bernstein', (0, 0, .08), (0, 0, .42), .026, 10); b.zylinder(D, .027, .027, .02, (0, 0, .43), seg=10)
    b = neu('WZ_POLIERER'); b.stab(D, (0, 0, -.07), (0, 0, .1), .024, 10); b.zylinder(O, .045, .055, .07, (0, 0, .13), seg=16, fase=.01); b.zylinder(H, .095, .095, .025, (0, 0, .19), seg=20, fase=.008); b.ring(D, .095, .008, (0, 0, .182), (0, 0, 0), 20, 5)
    b = neu('WZ_KANNE'); b.drehkoerper(P, [(.02, -.17), (.1, -.17), (.1, .02), (.07, .05), (.02, .05)], (0, -.06, .1), LIEGE, 20); b.ring(D, .101, .008, (0, -.18, .1), LIEGE, 20, 6); b.stab(P, (0, -.17, .19), (0, .02, .33), .017, 8); b.zylinder(W, .035, .02, .03, (0, .035, .34), (-.9, 0, 0), 14); b.ring(D, .075, .011, (0, .02, .04), (0, PI / 2, 0), 18, 6)
    b = neu('WZ_KISTE'); kiste(b, P, (.66, .5, .54), (0, -.25, 0)); [b.kasten(D, (.03, .03, .2), (s * .35, 0, 0), fase=.006) for s in (-1, 1)]
    # ---- Laufkatze der Portalkräne (Ursprung in der Mitte des Wagens, Träger darüber), Haken und Last (Ursprung an der Öse) ----
    b = neu('KRAN_KATZE'); b.kasten(D, (2.2, 1.6, 2.4), (0, 0, 0), fase=.2); b.kasten(H, (1.7, 1.1, 1.5), (0, -.1, 1.7), fase=.12); b.kasten('glas_kanzel', (1.4, .55, .05), (0, 0, 2.46), fase=0); b.kasten('leucht_licht', (.5, .06, .16), (0, -.85, 0), fase=0); b.kasten(O, (2.26, .22, 2.46), (0, .35, 0), fase=.03)
    for s in (-1, 1): b.zylinder(M, .34, .34, .16, (s * 1.16, -.1, -.4), (0, PI / 2, 0), 20, fase=.03); b.zylinder(W, .12, .12, .2, (s * 1.18, -.1, -.4), (0, PI / 2, 0), 12); [b.kasten(M, (.05, .06, .9), (s * 1.12, -.5 + j * .12, .5), fase=.01) for j in range(3)]; b.kasten('leucht_bernstein', (.16, .1, .16), (s * .8, .86, -1.0), fase=.02)
    b = neu('KRAN_SEIL'); [b.stab(D, (x, 0, z), (x, -1, z), .03, 6) for x in (-.18, .18) for z in (-.09, .09)]
    b = neu('KRAN_HAKEN'); b.kasten(D, (.8, .5, .8), (0, 0, 0), fase=.08); b.kasten('warn', (.82, .16, .5), (0, 0, 0), fase=.02); [b.zylinder(W, .2, .2, .08, (s * .24, .08, 0), (0, PI / 2, 0), 16) for s in (-1, 1)]; b.stab(M, (0, -.25, 0), (0, -.4, 0), .1, 10); b.ring(O, .3, .075, (0, -.66, 0), (0, 0, 0), 22, 9)
    b = neu('KRAN_LAST')                                                 # zwei Rumpfplatten mit Spanten an vier Ketten
    for s in (-1, 1): [b.stab(W, (0, -.1, 0), (s * 1.75, -1.75, z), .03, 6) for z in (-.8, .8)]; [b.kasten(O, (.24, .3, .24), (s * 1.75, -1.85, z), fase=.04) for z in (-.8, .8)]
    b.kasten(H, (4.4, .14, 2.3), (0, -2.08, 0), fase=.03); b.kasten(P, (4.1, .1, 2.0), (0, -2.0, 0), fase=.02); [b.kasten(M, (.14, .3, 2.2), (x, -2.28, 0), fase=.03) for x in (-1.8, -.9, 0, .9, 1.8)]; [b.kasten(M, (4.2, .12, .1), (0, -2.32, z), fase=.02) for z in (-.9, .9)]; b.kasten('warn', (1.2, .012, .3), (1.2, -1.94, .7), fase=0)
    return teile

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '40')); B.leeren(); obs = []
    for b in bauen(): ob = b.fertig(); B.uv_wie_spiel(ob, 1.0); B.ao_backen(ob, proben=pr, abstand=.8 if ob.name.startswith('KRAN') else .22); obs.append(ob); print(ob.name, 'DREIECKE', B.dreiecke(ob), 'MATERIALIEN', len(ob.data.materials))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
