# Astro räumt auf – Händlerfigur von Eisenhart Industrie (Teil 13): „Amboss“, ein alter Schmiederoboter auf Ketten
# Aufruf: blender -b -P Astro/werkstatt/amboss.py -- Astro/modelle/amboss.glb
# Objekte: AMBOSS_KOERPER (Ursprung am Boden, Blick +z), _KOPF (im Hals), _ARM_L mit Zange und _ARM_R mit Hammer (in der Schulter). Höhe rund 2,3 m.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eisenhart import *
LAGE = dict(AMBOSS_KOERPER=(0, 0, 0), AMBOSS_KOPF=(0, 1.62, .1), AMBOSS_ARM_L=(.72, 1.42, 0), AMBOSS_ARM_R=(-.72, 1.42, 0))
LD = 'stoff_leder'
def niete(b, p, n, r=.018): q = Vector((0, 0, 1)).rotation_difference(Vector(n)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=r); b._rein(MB, bm, Matrix.Translation(Vector(p)) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((1, 1, .6, 1)))
def koerper(b):
    # Kettenfahrwerk
    for s in (-1, 1):
        x = s * .42; prof = [(-.5, .1), (-.38, .02), (.38, .02), (.52, .14), (.46, .34), (.3, .42), (-.34, .42), (-.52, .28)]
        b.platte(DU, [(-z, y) for z, y in prof], .26, (x, 0, 0), (0, PI / 2, 0), fase=.03); L = [Vector((x, y, z)) for z, y in prof]
        for p, q in zip(L, L[1:] + L[:1]):
            n = max(1, round((q - p).length / .09))
            for i in range(n): m = p.lerp(q, (i + .5) / n); w = math.atan2(-(q.y - p.y), q.z - p.z); b.kasten('gummi', (.3, .035, .066), m, (w, 0, 0), fase=.008)
        for z in (-.3, 0, .3): b.zylinder(ST, .11, .11, .05, (x + s * .14, .2, z), QUER, 18, fase=.012); b.zylinder(OK, .05, .05, .07, (x + s * .15, .2, z), QUER, 14, fase=.01)
        b.kasten(OK, (.3, .05, .84), (x, .47, -.02), fase=.015); warnleiste(b, (x - s * 0 - .13, .47, .415), (x + .13, .47, .415), .05, (0, 0, 1), .008, .06)
    b.kasten(DU, (.6, .2, .66), (0, .36, 0), fase=.04); b.zylinder(MD, .26, .3, .16, (0, .52, 0), LIEGE, 24, fase=.02); b.ring(OK, .29, .03, (0, .56, 0), LIEGE, 28, 6)
    # Rumpf: Kessel mit Ofentür
    R = lambda y, a, t, c, z=0: [(-a + c, y, -t + z), (a - c, y, -t + z), (a, y, -t + c + z), (a, y, t - c + z), (a - c, y, t + z), (-a + c, y, t + z), (-a, y, t - c + z), (-a, y, -t + c + z)]
    block(b, ST, R(.58, .36, .28, .1), R(.86, .5, .38, .13), .025); block(b, ST, R(.86, .5, .38, .13), R(1.3, .6, .42, .14), .025); block(b, OK, R(1.3, .62, .44, .14), R(1.52, .56, .36, .14), .03); block(b, DU, R(1.52, .3, .24, .08), R(1.6, .26, .2, .08), .015)
    b.kasten(DU, (1.05, .05, .8), (0, .86, 0), fase=.015)
    F = Matrix.Translation(Vector((0, 1.08, .4))) @ Matrix.Rotation(-.09, 4, 'X'); I.rund_an(b, DU, F, .235, .07, seg=28, fase=.012); I.rund_an(b, KA, F, .2, .09, seg=28, fase=.012); I.rund_an(b, GL, F, .155, .095, seg=24); I.rund_an(b, 'leucht_bernstein', F, .06, .1, seg=16)
    for i in range(4): I.kasten_an(b, DU, F, (.022, .32, .025), (-.09 + i * .06, 0, .055), fase=.004)
    I.kasten_an(b, DU, F, (.34, .022, .03), (0, 0, .058), fase=.004); I.kasten_an(b, OK, F, (.05, .16, .05), (.225, 0, .03), fase=.01)
    for i in range(10): a = i / 10 * 2 * PI; I.rund_an(b, MB, F, .014, .03, (.218 * math.cos(a), .218 * math.sin(a), .035), seg=6)
    # Lederschürze mit Taschen und Trägern
    for i in range(5): x = -.36 + i * .18; b.kasten(LD, (.17, .44, .025), (x, .66, .4 - abs(i - 2) * .02), (.06, (i - 2) * .12, 0), fase=.008)
    b.kasten(LD, (.94, .07, .03), (0, .875, .395), fase=.01); b.kasten(MB, (.09, .08, .02), (0, .875, .418), fase=.008); b.kasten(DU, (.05, .045, .022), (0, .875, .42), fase=0)
    for s in (-1, 1): S.traeger(b, LD, (s * .4, .88, .4), (s * .34, 1.32, .455), (.07, .02), fase=.006); S.traeger(b, LD, (s * .34, 1.31, .455), (s * .3, 1.53, .36), (.07, .02), fase=.006); b.kasten(LD, (.17, .16, .05), (s * .26, .66, .425), (.06, 0, 0), fase=.015); b.kasten(MB, (.06, .05, .012), (s * .345, 1.27, .47), fase=.005)
    b.stab(MB, (.22, .66, .45), (.22, .84, .455), .012, 6); b.kasten(MB, (.05, .05, .018), (.22, .85, .455), fase=.008); b.stab(OK, (.3, .66, .45), (.3, .8, .455), .017, 8)
    # Namensschild, Auspuffrohre, Rückentank
    b.kasten(DU, (.3, .09, .02), (0, 1.41, .425), (-.35, 0, 0), fase=.008); K = Matrix.Translation(Vector((0, 1.413, .438))) @ Matrix.Rotation(-.35, 4, 'X'); I.text_an(b, BE, K, 'AMBOSS', .052)
    for s in (-1, 1):
        rohr(b, [(s * .3, .95, -.42), (s * .3, 1.2, -.5), (s * .3, 1.86, -.5), (s * .34, 1.96, -.56)], .055, RO if s > 0 else MB, .3); b.zylinder(DU, .07, .07, .05, (s * .3, 1.62, -.5), LIEGE, 14)
        for y, a in ((1.24, .605), (.92, .52)): [niete(b, (s * a, y, -.24 + i * .16), (s, 0, 0)) for i in range(4)]
        for i in range(4): b.kasten(DU, (.012, .02, .3), (s * .595, 1.0 + i * .05, 0), fase=0)
    b.zylinder(OK, .17, .17, .62, (0, 1.12, -.5), LIEGE, 20, fase=.05); [b.zylinder(DU, .18, .18, .04, (0, y, -.5), LIEGE, 20) for y in (.95, 1.28)]
def kopf(b):
    b.zylinder(MD, .12, .14, .1, (0, .02, 0), LIEGE, 18); P = lambda y, a, v, h: [(-a, y, -h), (a, y, -h), (a, y, v * .55), (a * .55, y, v), (-a * .55, y, v), (-a, y, v * .55)]
    block(b, DU, P(.06, .17, .17, .15), P(.4, .2, .2, .17), .02)
    # Schweißmaske mit Sehschlitz
    block(b, ST, P(.05, .17, .25, .02), P(.2, .225, .29, .02), .018); block(b, ST, P(.33, .225, .28, .02), P(.47, .19, .2, .02), .018); b.kasten(MD, (.4, .14, .1), (0, .265, .19), fase=.01)
    for s in (-1, 1): b.kasten(ST, (.05, .15, .2), (s * .205, .265, .1), fase=.012); b.zylinder(OK, .075, .075, .06, (s * .24, .25, 0), QUER, 18, fase=.012); b.zylinder(MB, .03, .03, .08, (s * .245, .25, 0), QUER, 10); b.kasten(BE, (.085, .05, .012), (s * .075, .27, .245), (0, 0, s * -.12), fase=.01); S.traeger(b, OK, (s * .02, .335, .29), (s * .17, .36, .25), (.03, .035), quer=(0, 0, 1), fase=.008)     # Augen, Brauen
    # Schnauzbart aus Drahtbürste
    r = random.Random(3)
    for s in (-1, 1):
        b.kasten(LD, (.15, .04, .05), (s * .085, .185, .285), (0, s * .25, s * -.18), fase=.012)
        for i in range(26): t = r.random(); x = s * (.015 + t * .15); b.stab(KA if i % 3 else OK, (x, .18 - t * .02, .29 - t * .03 + r.uniform(-.015, .015)), (x + s * (.015 + .06 * t), .085 - t * .03 + r.uniform(-.015, .02), .31 - t * .05), .0075, 5)
    b.kasten(DU, (.16, .02, .02), (0, .1, .25), fase=.004)
    # Kappe mit Nieten, kleiner Schornstein
    b.kugel(OK, .21, (0, .44, .02), True, 24, (1, 1.05, .8)); b.zylinder(OK, .225, .225, .035, (0, .445, .02), LIEGE, 28, fase=.01); b.kasten(OK, (.045, .03, .4), (0, .6, .02), fase=.01); [niete(b, (math.sin(a) * .228, .447, .02 + math.cos(a) * .228), (math.sin(a), 0, math.cos(a)), .013) for a in (i / 12 * 2 * PI for i in range(12))]
    b.zylinder(DU, .035, .035, .2, (.11, .64, -.08), LIEGE, 12); b.zylinder(MB, .05, .05, .03, (.11, .74, -.08), LIEGE, 12, fase=.006); b.zylinder(GL, .028, .028, .01, (.11, .758, -.08), LIEGE, 12)
def arm(b, s):                                                    # s = +1 links mit Zange, −1 rechts mit Hammer
    V = lambda x, y, z: Vector((s * x, y, z)); dick = 1.25 if s < 0 else 1.0
    b.kugel(DU, .15, (0, 0, 0), seg=20); block(b, OK, [V(-.1, .17, -.2), V(.16, .13, -.2), V(.16, .13, .2), V(-.1, .17, .2)], [V(-.08, .0, -.22), V(.25, -.12, -.22), V(.25, -.12, .22), V(-.08, .0, .22)], .02); [niete(b, V(.05 + i * .06, .165 - i * .012, z), (0, 1, 0)) for i in (0, 1) for z in (-.15, .15)]
    E = V(.14, -.44, .04); S.traeger(b, ST, V(.04, -.08, 0), E, (.17 * dick, .19 * dick), (.14 * dick, .16 * dick), fase=.025); hydraulik(b, V(.02, -.1, -.13), V(.12, -.42, -.09), .032, .55); b.zylinder(DU, .1 * dick, .1 * dick, .24 * dick, E, QUER, 20, fase=.012); b.zylinder(OK, .06, .06, .27 * dick, E, QUER, 16, fase=.01)
    if s < 0:                                                     # Hammerarm nach vorn unten
        H_ = V(.12, -.62, .46); S.traeger(b, ST, E, E.lerp(H_, .8), (.2, .22), (.25, .26), fase=.03); S.traeger(b, OK, E.lerp(H_, .5), E.lerp(H_, .62), (.27, .28), fase=.015); b.zylinder(MB, .07, .07, .2, E.lerp(H_, .86), (-.38 + PI, 0, 0), 14); hydraulik(b, E + Vector((0, .13, .02)), E.lerp(H_, .75) + Vector((0, .15, 0)), .035, .5)
        d = (H_ - E).normalized(); c = E.lerp(H_, 1.05); u = Vector((0, d.z, -d.y)); S.traeger(b, KA, c - u * .24, c + u * .16, (.24, .24), fase=.03); S.traeger(b, KA, c + u * .16, c + u * .34, (.24, .24), (.2, .05), fase=.012); S.traeger(b, RO, c - u * .08, c + u * .06, (.255, .255), fase=.01)
    else:                                                         # Zange hält einen glühenden Barren
        H_ = V(.02, -.5, .44); S.traeger(b, ST, E, E.lerp(H_, .72), (.15, .16), (.18, .17), fase=.025); b.zylinder(OK, .1, .1, .07, E.lerp(H_, .78), (.14 + PI, 0, 0), 18, fase=.012); c = E.lerp(H_, 1.15)
        for q in (-1, 1): p0, p1, p2 = E.lerp(H_, .8) + Vector((q * .06, 0, 0)), c + Vector((q * .15, .01, .02)), c + Vector((q * .085, .03, .2)); S.traeger(b, KA, p0, p1, (.05, .1), fase=.01); S.traeger(b, KA, p1, p2, (.05, .1), (.03, .08), fase=.01); b.zylinder(DU, .04, .04, .11, p1, LIEGE, 12, fase=.008)
        b.kasten(GL, (.13, .09, .3), c + Vector((0, .02, .2)), fase=.02)
def teile():
    aus = []
    for name, f in (('AMBOSS_KOERPER', koerper), ('AMBOSS_KOPF', kopf), ('AMBOSS_ARM_L', lambda b: arm(b, 1)), ('AMBOSS_ARM_R', lambda b: arm(b, -1))): b = B.Bau(name); f(b); aus.append(b)
    return aus
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; pr = int(os.environ.get('AO_PROBEN', '40')); B.leeren(); obs = []
    for b in teile(): o = b.fertig(); B.uv_wie_spiel(o, 1.0); B.ao_backen(o, proben=pr, abstand=.3); o.location = B.SPIEL_ZU_BLENDER @ Vector(LAGE[b.name]); obs.append(o); print(o.name, 'DREIECKE', B.dreiecke(o))
    B.exportieren(os.path.abspath(ziel), obs, True); print('FERTIG', ziel, os.path.getsize(ziel) // 1024, 'KB')
