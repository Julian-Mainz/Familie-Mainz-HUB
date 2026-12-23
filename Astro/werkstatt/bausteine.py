# Astro räumt auf – Modell-Werkstatt (Teil 4): gemeinsame Bausteine für Blender-Bauskripte.
# Alle Maße in Metern und in Spiel-Achsen: +x links in Flugrichtung (Backbord, rotes Positionslicht), +y oben, +z Bug.
# Erst ganz am Ende wird in Blender-Achsen gedreht; der glTF-Export dreht wieder zurück.
# Jedes Teil gehört zu einem Material. Gleiche Materialien werden zu einem Körper zusammengefasst.
import bpy, bmesh, math, os
from mathutils import Matrix, Vector, Euler

SPIEL_ZU_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

# Materialien: Name → (Grundfarbe, Rauheit, Metall, Leuchtfarbe, Leuchtstärke)
# Im Spiel bekommen die Haut-Materialien (rumpf_…, lack_…, metall_…, container_…, warn) die Texturen aus Astro/tex.
MATERIALIEN = {
    'rumpf_weiss':    ((0.80, 0.80, 0.77), 0.45, 0.25, None, 0),
    'rumpf_grau':     ((0.22, 0.24, 0.26), 0.50, 0.35, None, 0),
    'lack_gelb':      ((0.83, 0.55, 0.05), 0.40, 0.10, None, 0),
    'lack_orange':    ((0.60, 0.17, 0.05), 0.45, 0.10, None, 0),
    'metall_dunkel':  ((0.05, 0.055, 0.065), 0.55, 0.80, None, 0),
    'metall_blank':   ((0.55, 0.56, 0.58), 0.30, 1.00, None, 0),
    'container_orange': ((0.62, 0.22, 0.08), 0.60, 0.20, None, 0),
    'container_blau':   ((0.12, 0.27, 0.42), 0.60, 0.20, None, 0),
    'container_grau':   ((0.50, 0.52, 0.54), 0.60, 0.20, None, 0),
    'container_weiss':  ((0.78, 0.79, 0.76), 0.60, 0.20, None, 0),
    'container_hell':   ((0.42, 0.46, 0.50), 0.42, 0.25, None, 0),          # Teil 6: glatt, ohne Textur (js/ships.js GLATT)
    'container_signal': ((0.68, 0.14, 0.015), 0.42, 0.15, None, 0),
    'container_petrol': ((0.02, 0.17, 0.20), 0.42, 0.20, None, 0),
    'container_mittel': ((0.17, 0.20, 0.23), 0.42, 0.35, None, 0),
    'warn':           ((0.80, 0.60, 0.10), 0.55, 0.10, None, 0),
    # Teil 6: glatter Lack wie die Außenhaut der Station (keine Textur, js/ships.js GLATT)
    'haut_hell':      ((0.42, 0.46, 0.50), 0.42, 0.25, None, 0),
    'haut_mittel':    ((0.17, 0.20, 0.23), 0.42, 0.35, None, 0),
    'haut_dunkel':    ((0.030, 0.037, 0.045), 0.45, 0.50, None, 0),
    'haut_signal':    ((0.68, 0.14, 0.015), 0.42, 0.15, None, 0),
    'haut_solar':     ((0.012, 0.04, 0.16), 0.25, 0.60, None, 0),
    'polster':        ((0.035, 0.038, 0.042), 0.85, 0.00, None, 0),
    'gummi':          ((0.02, 0.02, 0.02), 0.90, 0.00, None, 0),
    'glas_kanzel':    ((0.03, 0.06, 0.10), 0.05, 0.90, None, 0),
    'innen':          ((0.10, 0.11, 0.12), 0.70, 0.30, None, 0),
    'leucht_duese':   ((0.0, 0.0, 0.0), 1.0, 0.0, (0.49, 0.77, 1.0), 3.0),
    'leucht_kern':    ((0.0, 0.0, 0.0), 1.0, 0.0, (0.40, 0.91, 0.98), 2.2),
    'leucht_licht':   ((0.0, 0.0, 0.0), 1.0, 0.0, (1.0, 0.96, 0.87), 5.0),
    'leucht_rot':     ((0.0, 0.0, 0.0), 1.0, 0.0, (0.94, 0.27, 0.27), 5.0),
    'leucht_gruen':   ((0.0, 0.0, 0.0), 1.0, 0.0, (0.13, 0.77, 0.37), 5.0),
    'leucht_anzeige': ((0.0, 0.0, 0.0), 1.0, 0.0, (0.35, 0.75, 1.0), 1.6),
    'leucht_tuerkis': ((0.0, 0.0, 0.0), 1.0, 0.0, (0.05, 0.85, 0.80), 2.4),
    'leucht_violett': ((0.0, 0.0, 0.0), 1.0, 0.0, (0.50, 0.32, 1.0), 2.6),
    'leucht_bernstein': ((0.0, 0.0, 0.0), 1.0, 0.0, (1.0, 0.62, 0.15), 2.5),
}

FETT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def leeren():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# Detailstufen werden nicht ausgedünnt, sondern neu gebaut: stufe 0 = nah (alles), 1 = mittel, 2 = fern.
# Mittel: halb so viele Segmente, keine Fasen und Fugen, keine Schriften und Kleinteile unter 30 cm.
# Fern: ein Viertel der Segmente, nur noch Teile ab 1 m und Leuchtteile. So bleibt die Schattierung sauber.
def _seg(seg, stufe, mindest=6):
    return seg if stufe == 0 else max(mindest, int(round(seg * (0.5 if stufe == 1 else 0.25))))

class Bau:
    """Sammelt Teile je Material in einem bmesh (Spiel-Achsen)."""
    def __init__(self, name, stufe=0):
        self.name = name; self.bm = {}; self.stufe = stufe
        self.loch = self.nur = None                 # Quader (x0, x1, y0, y1, z0, z1): loch schneidet ihn aus allen Teilen heraus, nur behält allein ihn (Luken der begehbaren Schiffe)

    def _weg(self, mat, groesse):                  # Teil auf dieser Stufe weglassen?
        if self.stufe == 0: return False
        grenze = 0.3 if self.stufe == 1 else 1.0
        if mat.startswith('leucht'): grenze = 0.0 if self.stufe == 1 else 0.12
        return groesse < grenze

    def _ziel(self, mat):
        if mat not in MATERIALIEN: raise KeyError('Unbekanntes Material ' + mat)
        if mat not in self.bm: self.bm[mat] = bmesh.new()
        return self.bm[mat]

    # ein fertiges Teil-bmesh mit Matrix in das Material-bmesh übernehmen
    def _rein(self, mat, teil, M=None):
        if M is not None: bmesh.ops.transform(teil, matrix=M, verts=teil.verts)
        if (self.loch or self.nur) and not self._schneiden(teil): teil.free(); return
        me = bpy.data.meshes.new('tmp'); teil.to_mesh(me); teil.free()
        self._ziel(mat).from_mesh(me); bpy.data.meshes.remove(me)

    # Teil am Quader auftrennen; gibt False zurück, wenn nichts übrig bleibt
    def _schneiden(self, bm):
        q = self.loch or self.nur; mn = [min(v.co[i] for v in bm.verts) for i in range(3)]; mx = [max(v.co[i] for v in bm.verts) for i in range(3)]
        if any(mx[i] <= q[2 * i] or mn[i] >= q[2 * i + 1] for i in range(3)): return bool(self.loch)
        for i in range(3):
            for w in q[2 * i:2 * i + 2]:
                if not mn[i] < w < mx[i]: continue
                nah = [f for f in bm.faces if all(max(v.co[j] for v in f.verts) > q[2 * j] and min(v.co[j] for v in f.verts) < q[2 * j + 1] for j in range(3))]
                if nah: bmesh.ops.bisect_plane(bm, geom=list({v for f in nah for v in f.verts}) + list({e for f in nah for e in f.edges}) + nah, dist=1e-5, plane_co=[w if j == i else 0 for j in range(3)], plane_no=[1 if j == i else 0 for j in range(3)])
        innen = lambda f: all(q[2 * j] < f.calc_center_median()[j] < q[2 * j + 1] for j in range(3))
        weg = [f for f in bm.faces if innen(f) == bool(self.loch)]; bmesh.ops.delete(bm, geom=weg, context='FACES'); return len(bm.faces) > 0

    @staticmethod
    def matrix(pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        return Matrix.Translation(Vector(pos)) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal(Vector((*scale, 1)))

    @staticmethod
    def kanten_fasen(bm, breite, winkel=30, segmente=1):
        if breite <= 0: return
        bm.edges.ensure_lookup_table()
        kanten = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(winkel)]
        if kanten: bmesh.ops.bevel(bm, geom=kanten, offset=breite, segments=segmente, profile=0.5, affect='EDGES', clamp_overlap=True)

    # Kasten mit gefasten Kanten
    def kasten(self, mat, groesse, pos=(0, 0, 0), rot=(0, 0, 0), fase=0.03):
        if self._weg(mat, max(groesse)): return
        if self.stufe == 2 and sorted(groesse)[1] < 0.3 and not mat.startswith('leucht'): return     # dünne Leisten fern weglassen
        if self.stufe: fase = 0
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=Vector(groesse), verts=bm.verts)
        self.kanten_fasen(bm, min(fase, min(groesse) * 0.45))
        self._rein(mat, bm, self.matrix(pos, rot))

    # Zylinder/Kegel entlang +z (lokal), r1 hinten, r2 vorne
    def zylinder(self, mat, r1, r2, laenge, pos=(0, 0, 0), rot=(0, 0, 0), seg=24, deckel=True, fase=0.0):
        if self._weg(mat, max(2 * r1, 2 * r2, laenge)): return
        seg = _seg(seg, self.stufe); fase = 0 if self.stufe else fase
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=deckel, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=laenge)
        if fase: self.kanten_fasen(bm, fase, 40)
        self._rein(mat, bm, self.matrix(pos, rot))

    # Drehkörper um +z: profil = [(radius, z), …]
    def drehkoerper(self, mat, profil, pos=(0, 0, 0), rot=(0, 0, 0), seg=32, zu_vorne=False, zu_hinten=False):
        if self._weg(mat, 2 * max(r for r, _ in profil)): return
        seg = _seg(seg, self.stufe, 8)
        bm = bmesh.new(); ringe = []
        for r, z in profil:
            ringe.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
        for a, b in zip(ringe, ringe[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                bm.faces.new((a[i], a[j], b[j], b[i]))
        if zu_hinten: bm.faces.new(list(reversed(ringe[0])))
        if zu_vorne: bm.faces.new(ringe[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self._rein(mat, bm, self.matrix(pos, rot))

    def ring(self, mat, R, r, pos=(0, 0, 0), rot=(0, 0, 0), seg=40, segr=10):
        if self._weg(mat, 2 * R if self.stufe == 1 else 8 * r): return
        seg = _seg(seg, self.stufe, 8); segr = _seg(segr, self.stufe, 4)
        bm = bmesh.new(); ringe = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; c = Vector((math.cos(a), math.sin(a), 0))
            ringe.append([bm.verts.new(c * (R + r * math.cos(2 * math.pi * k / segr)) + Vector((0, 0, r * math.sin(2 * math.pi * k / segr)))) for k in range(segr)])
        for i in range(seg):
            a, b = ringe[i], ringe[(i + 1) % seg]
            for k in range(segr):
                l = (k + 1) % segr
                bm.faces.new((a[k], b[k], b[l], a[l]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self._rein(mat, bm, self.matrix(pos, rot))

    # Stab zwischen zwei Punkten
    def stab(self, mat, a, b, r=0.05, seg=8):
        if self.stufe and r < (0.05 if self.stufe == 1 else 0.12) and not mat.startswith('leucht'): return
        seg = _seg(seg, self.stufe, 4)
        a, b = Vector(a), Vector(b); d = b - a
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
        self._rein(mat, bm, Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4())

    # flaches Vieleck (x, y in der Ebene) mit Dicke entlang lokal z; für Flossen, Flügel, Platten
    def platte(self, mat, umriss, dicke, pos=(0, 0, 0), rot=(0, 0, 0), fase=0.02):
        ausd = max(max(x for x, _ in umriss) - min(x for x, _ in umriss), max(y for _, y in umriss) - min(y for _, y in umriss))
        if self._weg(mat, ausd): return
        if self.stufe: fase = 0
        bm = bmesh.new(); vs = [bm.verts.new((x, y, -dicke / 2)) for x, y in umriss]
        f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, 0, dicke), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.kanten_fasen(bm, min(fase, dicke * 0.45))
        self._rein(mat, bm, self.matrix(pos, rot))

    # Rumpf aus Querschnitten: schnitte = [(z, [(x, y), …]), …] (gleich viele Punkte, gegen den Uhrzeigersinn von hinten gesehen)
    # Paneelfugen: jede Fläche wird leicht eingesetzt (fuge = Breite, tiefe = wie tief)
    def rumpf(self, mat, schnitte, fuge=0.025, tiefe=0.012, fase=0.02, deckel=(True, True), pos=(0, 0, 0), farbe=None):
        if self.stufe: fuge = 0; fase = 0
        bm = bmesh.new(); ringe = [[bm.verts.new((x, y, z)) for x, y in pts] for z, pts in schnitte]
        n = len(ringe[0])
        for a, b in zip(ringe, ringe[1:]):
            for i in range(n):
                j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
        enden = []
        if deckel[0]: enden.append(bm.faces.new(list(reversed(ringe[0]))))
        if deckel[1]: enden.append(bm.faces.new(ringe[-1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.kanten_fasen(bm, fase, 25); bm.faces.index_update()
        if fuge:
            gross = [f for f in bm.faces if f.calc_area() > 0.12 and f not in enden]
            bmesh.ops.inset_individual(bm, faces=gross, thickness=fuge, depth=-tiefe, use_even_offset=True)
        if farbe:                                     # farbe(mitte, normale) → Material je Paneel (Farbflächen)
            wahl = {}
            for f in bm.faces: wahl.setdefault(farbe(f.calc_center_median(), f.normal) or mat, []).append(f.index)
            for m, idx in wahl.items():
                teil = bm.copy(); teil.faces.ensure_lookup_table(); keep = set(idx)
                bmesh.ops.delete(teil, geom=[f for f in teil.faces if f.index not in keep], context='FACES')
                self._rein(m, teil, Matrix.Translation(Vector(pos)))
            bm.free(); return ringe
        self._rein(mat, bm, Matrix.Translation(Vector(pos)))
        return ringe

    # Lüftungsgitter: Rahmen + schräge Lamellen auf einer Fläche (Mitte, Normale, Ausrichtung 'x'|'y'|'z')
    def gitter(self, pos, breite, hoehe, normale=(1, 0, 0), lamellen=6, rahmen='rumpf_grau', innen='metall_dunkel'):
        if self.stufe == 2: return
        if self.stufe == 1: lamellen = 0
        n = Vector(normale).normalized(); q = Vector((0, 0, 1)).rotation_difference(n); M = Matrix.Translation(Vector(pos)) @ q.to_matrix().to_4x4()
        self._teil_lokal(rahmen, M, breite + 0.08, hoehe + 0.08, 0.04, (0, 0, 0.0))
        self._teil_lokal(innen, M, breite, hoehe, 0.05, (0, 0, -0.005))
        for i in range(lamellen):
            y = -hoehe / 2 + (i + 0.5) * hoehe / lamellen
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(breite * 0.96, hoehe / lamellen * 0.75, 0.015), verts=bm.verts)
            self._rein(rahmen, bm, M @ Matrix.Translation((0, y, 0.03)) @ Matrix.Rotation(-0.6, 4, 'X'))

    def _teil_lokal(self, mat, M, b, h, d, off):
        if self.stufe and max(b, h) < 0.3: return
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(b, h, d), verts=bm.verts)
        self.kanten_fasen(bm, min(0.012, d * 0.4)); self._rein(mat, bm, M @ Matrix.Translation(off))

    # Wartungsluke: flacher Deckel mit Fase und zwei Griffen
    def luke(self, pos, breite, hoehe, normale=(1, 0, 0), mat='rumpf_grau'):
        if self.stufe: return
        n = Vector(normale).normalized(); q = Vector((0, 0, 1)).rotation_difference(n); M = Matrix.Translation(Vector(pos)) @ q.to_matrix().to_4x4()
        self._teil_lokal(mat, M, breite, hoehe, 0.04, (0, 0, 0.01))
        for s in (-1, 1):
            self._teil_lokal('metall_dunkel', M, 0.04, hoehe * 0.35, 0.05, (s * breite * 0.3, 0, 0.05))

    # Steuerdüsen-Block: Gehäuse mit zwei bis drei kleinen Düsen
    def steuerduesen(self, pos, richtungen):
        if self.stufe: return
        self.kasten('rumpf_grau', (0.32, 0.32, 0.32), pos, fase=0.04)
        for d in richtungen:
            d = Vector(d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d)
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=12, radius1=0.05, radius2=0.08, depth=0.12)
            self._rein('metall_dunkel', bm, Matrix.Translation(Vector(pos) + d * 0.2) @ q.to_matrix().to_4x4())

    def antenne(self, fuss, hoehe, r=0.015):
        if self.stufe: return
        a = Vector(fuss); self.zylinder('metall_dunkel', 0.06, 0.05, 0.08, a + Vector((0, 0.04, 0)), (-math.pi / 2, 0, 0), 10)
        self.stab('metall_blank', a, a + Vector((0, hoehe, 0)), r, 6)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=0.035)
        self._rein('leucht_rot', bm, Matrix.Translation(a + Vector((0, hoehe, 0))))

    def kugel(self, mat, r, pos, halb=False, seg=16, scale=(1, 1, 1)):
        if self._weg(mat, 2 * r): return
        seg = _seg(seg, self.stufe, 6)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=r)
        if halb: bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
        self._rein(mat, bm, self.matrix(pos, (-math.pi / 2, 0, 0) if halb else (0, 0, 0), scale))

    # Schriftzug als flacher Aufkleber (nur die Vorderseite, spart Flächen), liegt auf einer Fläche (Normale) und läuft entlang 'richtung'
    def schrift(self, mat, text, groesse, pos, normale=(1, 0, 0), richtung=(0, 0, 1), dicke=0.006, fett=False):
        if self.stufe: return
        cu = bpy.data.curves.new('t', 'FONT')
        if fett and os.path.exists(FETT): cu.font = bpy.data.fonts.load(FETT, check_existing=True)          # in Blenders eigener Schrift sieht die 1 wie ein I aus
        cu.body = text; cu.size = groesse; cu.extrude = 0; cu.resolution_u = 4 if groesse > .5 else 2; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
        ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
        bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
        n = Vector(normale).normalized(); r = Vector(richtung).normalized(); oben = n.cross(r)
        M = Matrix(((r.x, oben.x, n.x, 0), (r.y, oben.y, n.y, 0), (r.z, oben.z, n.z, 0), (0, 0, 0, 1)))
        self._rein(mat, bm, Matrix.Translation(Vector(pos) + n * dicke) @ M)

    # alles in ein Blender-Objekt mit Materialien, gedreht in Blender-Achsen
    def fertig(self, glatt_winkel=35):
        me = bpy.data.meshes.new(self.name); gesamt = bmesh.new(); mats = []
        for mat, bm in self.bm.items():
            idx = len(mats); mats.append(mat)
            for f in bm.faces: f.material_index = idx
            tmp = bpy.data.meshes.new('tmp'); bm.to_mesh(tmp); gesamt.from_mesh(tmp); bpy.data.meshes.remove(tmp); bm.free()
        bmesh.ops.remove_doubles(gesamt, verts=gesamt.verts, dist=1e-5)
        bmesh.ops.transform(gesamt, matrix=SPIEL_ZU_BLENDER, verts=gesamt.verts)
        gesamt.to_mesh(me); gesamt.free()
        ob = bpy.data.objects.new(self.name, me); bpy.context.scene.collection.objects.link(ob)
        for m in mats: me.materials.append(material(m))
        for p in me.polygons: p.use_smooth = True
        if hasattr(me, 'use_auto_smooth'): me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(glatt_winkel)
        self.bm = {}
        return ob

def material(name):
    if name in bpy.data.materials: return bpy.data.materials[name]
    farbe, rau, metall, leucht, staerke = MATERIALIEN[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*farbe, 1); p.inputs['Roughness'].default_value = rau; p.inputs['Metallic'].default_value = metall
    if leucht:
        p.inputs['Emission Color'].default_value = (*leucht, 1); p.inputs['Emission Strength'].default_value = staerke
    if name.startswith('glas'):
        p.inputs['Alpha'].default_value = 0.35; m.blend_method = 'BLEND'
    # Umgebungsverdeckung aus den Eckfarben (Farbattribut „ao“) mit der Grundfarbe multiplizieren – so zeigt es auch Blender
    return m

# Texturkoordinaten wie im Spiel (projUV in ships.js): Würfelprojektion, 1 Einheit = 2 m, nach der Flächennormale
def uv_wie_spiel(ob, kachel=2.0):
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me); uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax, ay, az = abs(n.x), abs(n.z), abs(n.y)       # Spiel-Achsen: x = x, y = Blender z, z = −Blender y
        for l in f.loops:
            X, Y, Z = l.vert.co.x, l.vert.co.z, -l.vert.co.y
            if ax >= ay and ax >= az: l[uv].uv = (Z / kachel, Y / kachel)
            elif ay >= az: l[uv].uv = (X / kachel, Z / kachel)
            else: l[uv].uv = (X / kachel, Y / kachel)
    bm.to_mesh(me); bm.free()

# Umgebungsverdeckung in die Eckfarben backen: von jeder Ecke Strahlen in die Halbkugel, Treffer im Umkreis dunkeln ab.
# Selbst gerechnet (BVH-Baum aus mathutils), damit es ohne Grafikkarte und ohne Cycles läuft. Glas verdeckt nichts.
def ao_backen(ob, proben=48, abstand=1.2):
    import random
    from mathutils.bvhtree import BVHTree
    me = ob.data; random.seed(1)
    if hasattr(me, 'calc_normals_split'): me.calc_normals_split()
    glas = {i for i, m in enumerate(me.materials) if m.name.startswith('glas')}
    bm = bmesh.new(); bm.from_mesh(me)
    weg = [f for f in bm.faces if f.material_index in glas]
    bmesh.ops.delete(bm, geom=weg, context='FACES')
    baum = BVHTree.FromBMesh(bm); bm.free()
    # feste Richtungen (Kosinus-verteilt um +z), je Ecke gedreht
    richt = []
    for i in range(proben):
        u, v = (i + 0.5) / proben, (i * 0.618034) % 1.0
        r = math.sqrt(u); a = 2 * math.pi * v; richt.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u)))))
    if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER')
    ca = me.color_attributes['ao']; me.color_attributes.active_color = ca
    # Große Flächen haben nur Ecken als Messpunkte: Container nicht ganz abdunkeln (Ecken stecken im Rahmen)
    hell = {i for i, m in enumerate(me.materials) if m.name.startswith('container')}
    boden = [0.22] * len(me.loops)
    for poly in me.polygons:
        if poly.material_index in hell:
            for li in poly.loop_indices: boden[li] = 0.62
    cache = {}
    for l in me.loops:
        n = Vector(l.normal) if hasattr(l, 'normal') else me.vertices[l.vertex_index].normal
        key = (l.vertex_index, round(n.x, 2), round(n.y, 2), round(n.z, 2))
        if key not in cache:
            p = me.vertices[l.vertex_index].co + n * 0.012
            q = Vector((0, 0, 1)).rotation_difference(n); dreh = random.random() * 2 * math.pi
            from mathutils import Matrix as Mx
            M = q.to_matrix() @ Mx.Rotation(dreh, 3, 'Z'); dunkel = 0.0
            for d in richt:
                hit = baum.ray_cast(p, M @ d, abstand)
                if hit[0] is not None: dunkel += 1.0 - (hit[3] / abstand) ** 0.7
            cache[key] = 1.0 - dunkel / proben
        v = min(1.0, boden[l.index] + (1.08 - boden[l.index]) * cache[key]); ca.data[l.index].color = (v, v, v, 1.0)

# Alle drei Detailstufen aus derselben Bau-Funktion: bauen(b) wird je Stufe neu aufgerufen
def stufen_bauen(name, bauen, abstand=1.2, proben=48):
    objekte = []
    for stufe in (0, 1, 2):
        b = Bau('%s_LOD%d' % (name, stufe), stufe); bauen(b); ob = b.fertig()
        uv_wie_spiel(ob); ao_backen(ob, proben=proben if stufe == 0 else 24, abstand=abstand)
        objekte.append(ob)
    return objekte

# Detailstufe: Kopie mit weniger Flächen (alt, ausgedünnt – macht fleckige Schattierung, nicht mehr benutzt)
def detailstufe(ob, name, anteil, abstand=1.2):
    neu = ob.copy(); neu.data = ob.data.copy(); neu.name = name; neu.data.name = name
    bpy.context.scene.collection.objects.link(neu)
    mod = neu.modifiers.new('weniger', 'DECIMATE'); mod.ratio = anteil; mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = neu
    for o in bpy.context.selected_objects: o.select_set(False)
    neu.select_set(True); bpy.ops.object.modifier_apply(modifier='weniger')
    # Schatten neu backen: die alten Eckfarben aus feinen Fugen würden sich sonst über große Dreiecke ziehen (fleckig)
    ao_backen(neu, proben=24, abstand=abstand)
    return neu

def dreiecke(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def exportieren(pfad, objekte, klein=False):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objekte: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=pfad, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_colors=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_extras=True)
    if klein: verkleinern(pfad)

# Datei etwa halbieren: Normalen und Eckfarben mit 8 Bit, Texturkoordinaten nur für Materialien, die im Spiel eine Textur haben (HAUT_MAT in js/ships.js)
MIT_TEXTUR = ('rumpf_', 'lack_', 'metall_', 'container_orange', 'container_blau', 'container_grau', 'container_weiss', 'warn')
def verkleinern(pfad):
    import json, struct
    import numpy as np
    d = open(pfad, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); bin_ = d[28 + n:]
    typ = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; zahl = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def lesen(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = zahl[a['type']]
        return np.frombuffer(bin_, typ[a['componentType']], a['count'] * k, o).reshape(-1, k)
    neu, views, acc, fertig = bytearray(), [], [], {}
    def schreiben(i, art):
        if (i, art) in fertig: return fertig[i, art]
        a = dict(j['accessors'][i]); w = lesen(i); v = {'buffer': 0, 'byteOffset': len(neu)}
        if art == 'NORMAL': w = np.pad(np.clip(np.round(w * 127), -127, 127).astype(np.int8), ((0, 0), (0, 1))); a.update(componentType=5120, normalized=True); v['byteStride'] = 4
        elif art == 'COLOR_0' and w.dtype != np.uint8:
            w = (np.round(w.astype(np.float64) / 257) if w.dtype == np.uint16 else np.clip(np.round(w * 255), 0, 255)).astype(np.uint8); a.update(componentType=5121, normalized=True)
        v['target'] = 34963 if art == 'INDEX' else 34962; b = w.tobytes(); v['byteLength'] = len(b); neu.extend(b); neu.extend(b'\0' * (-len(neu) % 4))
        a.pop('byteOffset', None); a['bufferView'] = len(views); views.append(v); acc.append(a); fertig[i, art] = len(acc) - 1; return len(acc) - 1
    for m in j['meshes']:
        for p in m['primitives']:
            name = j['materials'][p['material']]['name'] if 'material' in p else 'rumpf_'
            p['attributes'] = {k: schreiben(i, k) for k, i in p['attributes'].items() if not (k.startswith('TEXCOORD') and not name.startswith(MIT_TEXTUR))}
            if 'indices' in p: p['indices'] = schreiben(p['indices'], 'INDEX')
    j['accessors'], j['bufferViews'], j['buffers'] = acc, views, [{'byteLength': len(neu)}]
    for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted({*j.get(k, []), 'KHR_mesh_quantization'})
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(pfad, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(neu)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(neu), b'BIN\0') + bytes(neu))
