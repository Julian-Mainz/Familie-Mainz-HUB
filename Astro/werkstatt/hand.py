# Astro räumt auf – Handschuhe und Ärmel des Raumanzugs (Teil 10)
# Aufruf: blender -b -P Astro/werkstatt/hand.py -- Astro/modelle/hand.glb
# Rechte Hand um einen Griff: Griffachse = y (Daumenseite oben), Finger nach −z, Handrücken nach +x, Unterarm nach +z. Die linke Hand spiegelt das Spiel.
# hand_abzug = Zeigefinger am Abzug, hand_faust = Haltegriff, hand_kapsel = dicker Zylinder (Netzgranate), hand_arm = Verschlussring und Ärmel.
# Stoff: Finger aus Gliedern mit Falten, zu einer Haut verschmolzen (Voxel) und geglättet; darauf feste Schutzplatten. 1 Einheit = 10 cm wie in werkzeuge.py.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import bausteine as B, schiffbau as S
from mathutils import Vector, Matrix, noise

B.MATERIALIEN.update({'stoff': ((0.03, 0.036, 0.042), 0.9, 0.0, None, 0), 'stoff_hell': ((0.45, 0.48, 0.5), 0.9, 0.0, None, 0)})
H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'
PI = math.pi
GELENK = Vector((.3, -.06, 1.12))                                    # Handgelenk (Mitte des Verschlussrings)

def glied(bm, a, b, ra, rb, falten=.05):                              # Kapsel von a nach b, an den Enden mit kleinen Stofffalten
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix(); n = 14; R = []
    P = [(ra * math.sin(i / 5 * PI / 2), -ra * math.cos(i / 5 * PI / 2)) for i in range(1, 5)]
    for i in range(n + 1): t = i / n; nah = max(0, 1 - min(t, 1 - t) * 3.2); P.append(((ra + (rb - ra) * t) * (1 + falten * nah * math.cos(t * L / .085 * 2 * PI)), t * L))
    P += [(rb * math.cos(i / 5 * PI / 2), L + rb * math.sin(i / 5 * PI / 2)) for i in range(1, 5)]
    for r, z in P: R.append([bm.verts.new(a + q @ Vector((r * math.cos(k / 16 * 2 * PI), r * math.sin(k / 16 * 2 * PI), z))) for k in range(16)])
    for u, v in zip(R, R[1:]):
        for k in range(16): bm.faces.new((u[k], u[(k + 1) % 16], v[(k + 1) % 16], v[k]))
    bm.faces.new(list(reversed(R[0]))); bm.faces.new(R[-1])

def bauen(name, rho, abzug):
    """rho = Radius von der Griffachse bis zur Fingermitte"""
    bm = bmesh.new(); b = B.Bau('hand_' + name); weit = rho - .33
    kreis = lambda w, y, r=rho: Vector((r * math.cos(w), y, -r * math.sin(w)))
    platten = []
    for i, (y, r) in enumerate(((.37, .138), (.1, .142), (-.165, .135), (-.41, .118))):
        K = Vector((rho + .14, y * .96, -.06 + abs(i - 1) * .05))
        if abzug and i == 0: P = [K, Vector((rho + .02, y + .02, -.5)), Vector((.16, y + .0, -.76)), Vector((-.06, y - .02, -.68))]
        else:
            s = .385 / rho; w0 = math.asin(min(1, .3 / rho)) if rho < .5 else .42
            P = [K] + [kreis(w0 + s * k * (.98 if i < 3 else .88), y * (1 - .03 * k)) for k in range(1, 4)]
            P[1] = kreis(w0 + s * .55, y, rho + .05)
        for a, c, k in zip(P, P[1:], range(3)): glied(bm, a, c, r * (1 - .05 * k), r * (.95 - .05 * k)); platten.append((a, c, r * (1 - .05 * k), k, i))
        glied(bm, GELENK + Vector((-.02, y * .45, -.12)), K, .2, .155, 0)                          # Mittelhand
    # Daumen
    tr = max(.37, rho + .02); W = lambda w, y: Vector((-tr * math.sin(w), y, tr * math.cos(w)))
    if name == 'faust': dp = [Vector((.12 + weit * .5, .16, .74)), W(.55, .4), W(1.35, .46), W(2.0, .36)]
    else: dp = [Vector((.12 + weit * .5, .16, .74)), W(.62, .4), W(1.3, .47), W(1.98 if name == 'abzug' else 1.75, .47)]
    for a, c, r0, r1 in zip(dp, dp[1:], (.19, .148, .136), (.15, .138, .12)): glied(bm, a, c, r0, r1)
    glied(bm, GELENK + Vector((-.04, .02, 0)), dp[0], .25, .2, 0); glied(bm, GELENK + Vector((0, 0, .1)), GELENK + Vector((0, 0, -.25)), .33, .3, 0)
    glied(bm, GELENK + Vector((0, -.14, -.2)), Vector((rho - .02, -.3, .2)), .2, .16, 0)
    # verschmelzen, glätten, Falten, ausdünnen
    me = bpy.data.meshes.new('haut'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('haut', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .022; m = ob.modifiers.new('g', 'SMOOTH'); m.factor = .5; m.iterations = 5; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = .2
    dg = bpy.context.evaluated_depsgraph_get(); neu = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
    bm = bmesh.new(); bm.from_mesh(neu); bm.normal_update()
    for v in bm.verts: v.co += v.normal * (noise.noise(v.co * 7) * .012 + noise.noise(v.co * 17) * .005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein('stoff', bm)
    # Schutzplatten auf den Fingergliedern (außen = weg von der Griffachse) und auf dem Handrücken
    for a, c, r, k, i in platten:
        mi = (a + c) / 2; d = (c - a).normalized(); n = Vector((mi.x, 0, mi.z)); n = (n - d * n.dot(d)).normalized() if not (abzug and i == 0 and k == 0) else Vector((1, 0, 0)); q = d.cross(n)
        g = .09 if k else .16; p0, p1 = a.lerp(c, g + .02), a.lerp(c, .88 - .04 * k); h = r - .012
        S.traeger(b, (H, M, D)[k], p0 + n * h, p1 + n * h, (r * 1.45, .075), (r * 1.25, .06), quer=q, fase=.028)
        if k == 0: S.traeger(b, D, p0.lerp(p1, .3) + n * (h + .036), p0.lerp(p1, .7) + n * (h + .036), (r * .7, .012), quer=q, fase=0)
    r1, r2 = Vector((rho + .14, .34, -.06)), Vector((rho + .14, -.36, .04)); nx = Vector((1, 0, .15)).normalized()
    S.traeger(b, O, r1 + nx * .15, r2 + nx * .14, (.17, .08), (.15, .07), quer=(0, 0, 1), fase=.03)                    # Knöchelschutz
    for y0, y1 in ((.36, .02), (-.03, -.36)):                                     # Handrücken: zwei Platten
        a, c = Vector((rho + .17, (y0 + y1) / 2, .1)), Vector((GELENK.x + .26, (y0 + y1) / 2 * .72, .82)); S.traeger(b, H, a + Vector((.085, 0, .03)), c + Vector((.025, 0, 0)), (abs(y0 - y1), .09), (abs(y0 - y1) * .74, .08), quer=(0, 1, 0), fase=.035)
    a, c = Vector((rho + .305, 0, .22)), Vector((GELENK.x + .335, 0, .72)); S.traeger(b, T, a, c, (.022, .02), quer=(0, 1, 0), fase=0)
    # Daumen: Platte außen
    for (a, c, r) in ((dp[1], dp[2], .148), (dp[2], dp[3], .13)):
        d = (c - a).normalized(); mi = (a + c) / 2; n = Vector((mi.x, .25 * tr, mi.z)); n = (n - d * n.dot(d)).normalized(); S.traeger(b, H, a.lerp(c, .16) + n * (r - .012), a.lerp(c, .84) + n * (r - .02), (r * 1.45, .075), (r * 1.2, .06), quer=d.cross(n), fase=.028)
    return b, (0, 0, 0), 50

def arm():
    b = B.Bau('hand_arm'); L = 5.2                                    # Ursprung im Handgelenk, Ärmel nach +z
    prof = lambda r, z0, z1, mat, f=.03, seg=40: b.zylinder(mat, r, r, z1 - z0, (0, 0, (z0 + z1) / 2), seg=seg, fase=f)
    b.drehkoerper('stoff', [(.3, -.12), (.34, -.04), (.33, .04), (.355, .1)], seg=32)
    prof(.4, .06, .16, M, .02); prof(.44, .16, .36, H, .035); prof(.42, .36, .44, D, .01); prof(.445, .44, .54, O, .025); prof(.41, .54, .62, D, .01)
    for i in range(8): a = i / 8 * 2 * PI; b.kasten(D if i % 2 else 'metall_blank', (.05, .16, .12), (math.cos(a) * .435, math.sin(a) * .435, .26), (0, 0, a), fase=.015)
    # Ärmel mit Falten
    bm = bmesh.new(); R = []; n, seg = 74, 40
    for i in range(n + 1):
        z = .58 + (L - .58) * i / n; t = i / n; g = .405 + .22 * t - .03 * math.cos(t * PI * 3)
        R.append([Vector((math.cos(k / seg * 2 * PI), math.sin(k / seg * 2 * PI), 0)) * (g + .02 * math.sin(z * 15 + 1.6 * math.sin(k / seg * 2 * PI + z)) * (1 - .55 * t) + .022 * noise.noise(Vector((math.cos(k / seg * 2 * PI) * 1.6, math.sin(k / seg * 2 * PI) * 1.6, z * 3)))) + Vector((0, 0, z)) for k in range(seg)])
    S._netz(bm, R, zu=True); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b._rein('stoff_hell', bm)
    # Armschiene oben mit Lichtlinie, Riemen
    for z, r in ((1.35, .455), (2.75, .52)): b.zylinder(D, r + .02, r + .035, .16, (0, 0, z), seg=36, fase=.02); b.kasten('metall_blank', (.14, .05, .2), (-r * .75, r * .72, z), (0, 0, PI / 4), fase=.02)
    S.traeger(b, H, (0, .5, .8), (0, .62, 3.2), (.42, .1), (.56, .1), quer=(1, 0, 0), fase=.04); S.traeger(b, M, (0, .555, 1.0), (0, .635, 2.4), (.26, .05), (.3, .05), quer=(1, 0, 0), fase=.02)
    S.traeger(b, T, (.15, .56, .95), (.2, .665, 2.95), (.03, .02), quer=(1, 0, 0), fase=0); S.traeger(b, O, (0, .635, 2.55), (0, .655, 2.8), (.5, .03), quer=(1, 0, 0), fase=.01)
    b.schrift(H, 'DEPOT-01', .13, (0, .625, 1.7), (0, 1, -.06), (0, 0, -1), dicke=.004, fett=True)
    return b, GELENK, 50

if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'hand.glb'; B.leeren(); alle = []
    for b, um, winkel in (bauen('abzug', .34, True), bauen('faust', .34, False), bauen('kapsel', .57, False), arm()):
        ob = b.fertig(winkel); B.uv_wie_spiel(ob, 1.0); B.ao_backen(ob, proben=int(os.environ.get('AO_PROBEN', '40')), abstand=.7)
        ob.data.transform(Matrix.Scale(.1, 4)); u = Vector(um) * .1; ob.location = (u.x, -u.z, u.y); alle.append(ob); print('HAND', ob.name, B.dreiecke(ob))
    B.exportieren(os.path.abspath(ziel), alle); print('FERTIG', ziel, round(os.path.getsize(ziel) / 1e6, 2), 'MB')
