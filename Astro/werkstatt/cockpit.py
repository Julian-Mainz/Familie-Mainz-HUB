# Astro räumt auf – Cockpits von innen (Teil 6). Aufruf: blender -b -P Astro/werkstatt/cockpit.py -- Astro/modelle   (NUR=cp-k1 baut nur eins)
# Achsen: Auge des Piloten im Ursprung, Blick nach −z, +x rechts, +y oben, Meter. Die Bildschirme selbst zeichnet das Spiel
# (js/cockpit.js, SCHIRME): hier entstehen nur ihre Rahmen. Der Bug vor der Scheibe ist das echte Außenmodell.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bausteine as B, schiffbau as S
from mathutils import Matrix, Vector
H, M, D, O, T = 'haut_hell', 'haut_mittel', 'haut_dunkel', 'haut_signal', 'leucht_tuerkis'

class Feld:
    """Bedienfeld: lokale Achsen x rechts, y oben, z zum Piloten."""
    def __init__(self, b, pos, rx=0.0, ry=0.0): self.b = b; self.M = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    def kasten(self, mat, g, p=(0, 0, 0), rot=(0, 0, 0), fase=.006):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector(g), verts=bm.verts); self.b.kanten_fasen(bm, min(fase, min(g) * .42), segmente=2 if fase > .008 else 1)
        self.b._rein(mat, bm, self.M @ self.b.matrix(p, rot))
    def rund(self, mat, r1, r2, h, p=(0, 0, 0), rot=(0, 0, 0), seg=18, fase=.002):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h); self.b.kanten_fasen(bm, fase, 40); self.b._rein(mat, bm, self.M @ self.b.matrix(p, rot))
    def text(self, t, g, p, mat=H):
        N = self.M.to_3x3(); self.b.schrift(mat, t, g, tuple(self.M @ Vector(p)), tuple(N.col[2]), tuple(N.col[0]), dicke=.0006)
    def rahmen(self, w, h, d=.03, rand=.022, mat=D):          # Rahmen um einen Bildschirm (Glas liegt auf z = 0)
        self.kasten(mat, (w + 2 * rand, h + 2 * rand, .03), (0, 0, -.02), fase=.006)
        for s in (-1, 1): self.kasten(mat, (rand, h + 2 * rand, d), (s * (w + rand) / 2, 0, 0), fase=.006); self.kasten(mat, (w + 2 * rand, rand, d), (0, s * (h + rand) / 2, 0), fase=.006)
        for x in (-1, 1):
            for y in (-1, 1): self.rund('metall_blank', .004, .004, .003, (x * (w + rand) / 2, y * (h + rand) / 2, d / 2 + .001), seg=8, fase=0)
    def tasten(self, n, x0, y, dx, farben, g=(.026, .017)):
        for i in range(n):
            x = x0 + i * dx; self.kasten(D, (g[0] + .007, g[1] + .007, .008), (x, y, .002), fase=.002); f = farben[i % len(farben)]
            self.kasten(f, (g[0], g[1], .01), (x, y, .007), fase=.003)
    def kipp(self, x, y, an=True):
        self.rund('metall_blank', .009, .009, .006, (x, y, .003), seg=10); self.rund('metall_blank', .0035, .005, .026, (x, y + (.006 if an else -.006), .016), (-.45 if an else .45, 0, 0), seg=8)
    def dreh(self, x, y, r=.014):
        self.rund(D, r * 1.25, r * 1.2, .006, (x, y, .003)); self.rund(M, r, r * .85, .018, (x, y, .012)); self.kasten(H, (.003, r * .9, .002), (x, y + r * .35, .0215), fase=0)
    def schutz(self, x, y):                                    # Schalter unter Klappe (Warnfarbe)
        self.kasten('warn', (.04, .05, .004), (x, y, .002), fase=.001); self.kasten(O, (.022, .034, .02), (x, y, .012), (-.25, 0, 0), fase=.004)

def balken(b, mat, p, q, breit, dick, fase=.012, dreh=0.0):    # Holm zwischen zwei Punkten, dick zeigt zum Piloten
    p, q = Vector(p), Vector(q); y = (q - p).normalized(); z = -((p + q) / 2).normalized(); x = y.cross(z).normalized(); z = x.cross(y)
    R = Matrix(((x.x, y.x, z.x, 0), (x.y, y.y, z.y, 0), (x.z, y.z, z.z, 0), (0, 0, 0, 1)))
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(breit, (q - p).length, dick), verts=bm.verts); b.kanten_fasen(bm, min(fase, dick * .45, breit * .45), segmente=2)
    b._rein(mat, bm, Matrix.Translation((p + q) / 2) @ R @ Matrix.Rotation(dreh, 4, 'Y'))

def flaeche(b, mat, pts, dick=.02, fase=.006):                 # ebene Verkleidung aus Eckpunkten, dick nach hinten
    P = [Vector(p) for p in pts]; n = (P[1] - P[0]).cross(P[2] - P[0]).normalized(); m = sum(P, Vector()) / len(P)
    if n.dot(-m) < 0: n = -n; P.reverse()
    bm = bmesh.new(); a = [bm.verts.new(p) for p in P]; c = [bm.verts.new(p - n * dick) for p in P]; bm.faces.new(a); bm.faces.new(list(reversed(c)))
    for i in range(len(a)): j = (i + 1) % len(a); bm.faces.new((a[j], a[i], c[i], c[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b.kanten_fasen(bm, fase); b._rein(mat, bm)

def knueppel(b, x, y, z, s):                                   # Steuerknüppel mit Balg, Griff, Knöpfen
    F = Feld(b, (x, y, z), -.12, 0)
    F.kasten(D, (.13, .012, .13), (0, 0, 0), fase=.006)
    for i in range(5): F.rund('gummi', .048 - i * .006, .046 - i * .006, .012, (0, .012 + i * .012, 0), (-math.pi / 2, 0, 0), 20, .003)
    F.rund('metall_blank', .011, .011, .07, (0, .09, 0), (-math.pi / 2, 0, 0), 12)
    G = Feld(b, tuple(F.M @ Vector((0, .165, .004))), -.28, -s * .1)
    G.rund('polster', .021, .024, .12, (0, 0, 0), (-math.pi / 2, 0, 0), 14, .006)
    for i in range(4): G.kasten('gummi', (.044, .012, .034), (0, -.035 + i * .022, -.012), fase=.005)
    G.kasten(D, (.056, .05, .056), (0, .075, .002), (.25, 0, 0), fase=.014); G.kasten(M, (.03, .022, .012), (0, .062, .03), fase=.004)
    G.rund(O, .008, .008, .01, (-.014, .1, .012), (-1.2, 0, 0), 12); G.rund('metall_blank', .009, .007, .012, (.012, .102, .008), (-1.2, 0, 0), 12); G.kasten(O, (.012, .03, .012), (0, .05, -.03), fase=.003)
    G.kasten(D, (.075, .012, .06), (0, -.062, 0), fase=.005)

def schub(b, x, y, z):                                         # Schubhebel: zwei Griffe in Schlitzen
    F = Feld(b, (x, y, z), -math.pi / 2 + .1, 0)
    F.kasten(D, (.15, .24, .02), (0, 0, 0), fase=.006); F.kasten('warn', (.13, .012, .003), (0, .105, .011), fase=0)
    for i in range(6): F.kasten(H, (.018, .002, .002), (0, -.08 + i * .032, .0105), fase=0)
    for s in (-1, 1):
        F.kasten('gummi', (.012, .19, .004), (s * .035, 0, .0105), fase=0); F.kasten('metall_blank', (.01, .022, .1), (s * .035, .03, .055), (.25, 0, 0), fase=.003)
        F.kasten('polster', (.05, .04, .045), (s * .034, .017, .115), (.25, 0, 0), fase=.012); F.kasten(O, (.05, .008, .012), (s * .034, -.004, .122), (.25, 0, 0), fase=.002)

# ---------- Kehrfix K1: Einsitzer, Tropfenkanzel, drei Bildschirme, Blick auf Saugmaul und Zangen ----------
# Bildschirme (Mitte, Größe, Neigung) – gleiche Zahlen wie SCHIRME.k1 in js/cockpit.js
K1 = dict(saug=((-.565, -.405, -.86), (.44, .27), -.42, .46), lader=((0, -.425, -.98), (.5, .25), -.42, 0), radar=((.565, -.405, -.86), (.44, .27), -.42, -.46))
def cp_k1(b, bug):
    for name, (p, (w, h), rx, ry) in K1.items():
        F = Feld(b, p, rx, ry); F.kasten(M, (w + .11, h + .1, .05), (0, 0, -.05), fase=.015); F.rahmen(w, h)
        F.kasten(D, (w + .07, .03, .13), (0, h / 2 + .074, -.02), (.22, 0, 0), fase=.014)                  # Blendschutz
        F.kasten(T, (w * .9, .003, .003), (0, h / 2 + .057, .042), fase=0)
        # Tastenreihe unter dem Bildschirm
        F.kasten(M, (w + .11, .085, .03), (0, -h / 2 - .095, .012), (-.18, 0, 0), fase=.008)
        G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .095, .028))), rx - .18, ry)
        G.tasten(5, -.17, .016, .042, ['leucht_anzeige', M, 'leucht_bernstein', M, M]); G.kipp(.08, .014); G.kipp(.115, .014, False); G.dreh(.165, .012)
        G.text({'saug': 'MAGNETZANGEN   VENTIL', 'lader': 'LADERAUM   KLAPPE', 'radar': 'PEILUNG   REICHWEITE'}[name], .011, (-.09, -.016, .001))
    # Zwickel zwischen den Bildschirmen mit Schaltern
    for s in (-1, 1):
        F = Feld(b, (s * .302, -.42, -.96), -.42, -s * .24); F.kasten(D, (.076, .33, .05), (0, 0, -.035), fase=.01)
        F.dreh(0, .1); F.schutz(0, .03); F.kipp(-.014, -.05); F.kipp(.014, -.05, False); F.tasten(1, 0, -.105, 0, ['leucht_rot' if s < 0 else 'leucht_gruen'], (.034, .02)); F.text('ZÜND' if s < 0 else 'LUFT', .012, (0, .066, -.009))
    # Deck vor den Bildschirmen bis zur Scheibe
    flaeche(b, D, [(-.86, -.29, -.98), (.86, -.29, -.98), (.5, -.34, -1.75), (-.5, -.34, -1.75)], .03, .01)
    flaeche(b, 'polster', [(-.27, -.262, -1.06), (.27, -.262, -1.06), (.22, -.3, -1.6), (-.22, -.3, -1.6)], .05, .02)
    for s in (-1, 1): S_ = Feld(b, (s * .44, -.283, -1.22), -math.pi / 2, 0); S_.kasten(M, (.2, .26, .012), fase=.005); [S_.kasten(D, (.17, .012, .016), (0, -.1 + i * .033, .001), fase=0) for i in range(7)]

    # ---------- Kanzelrahmen ----------
    for s in (-1, 1):
        a, c = (s * .52, -.33, -1.72), (s * .98, .72, -.62)                          # vorderer Holm, unten innen, oben außen
        balken(b, M, a, c, .12, .06, .02); balken(b, D, [v * .965 for v in a], [v * .965 for v in c], .06, .02, .006)
        P, Q = Vector(a) * .953, Vector(c) * .953
        for i in range(9): q = P.lerp(Q, (i + .7) / 9.6); K = Feld(b, tuple(q)); b.kugel('metall_blank', .0055, tuple(q), seg=8)
        # Brüstung: gepolsterte Kante neben dem Piloten, Lichtlinie darunter
        balken(b, 'polster', (s * .56, -.315, -1.6), (s * 1.12, -.3, -.3), .1, .07, .025); balken(b, T, (s * .67, -.365, -1.28), (s * 1.1, -.36, -.35), .006, .006, 0)
        flaeche(b, M, [(s * .6, -.36, -1.5), (s * 1.16, -.34, -.3), (s * 1.12, -.62, -.3), (s * .74, -.6, -1.2)], .03, .01)
        for z in (-.72,): u = (z + 1.5) / 1.2; p = Vector((s * .6, -.36, -1.5)).lerp(Vector((s * 1.16, -.34, -.3)), u); q = Vector((s * .74, -.6, -1.2)).lerp(Vector((s * 1.12, -.62, -.3)), u); balken(b, D, p * .985, q * .985, .016, .012, .004)
        # hinterer Bogen und Handgriff
        balken(b, D, (s * 1.12, -.3, -.55), (s * .98, .72, -.62), .09, .07); b.stab(O, (s * 1.02, .02, -.66), (s * .985, .3, -.68), .012, 10)
        for yy in (.02, .3): b.stab(D, (s * (1.025 if yy < .1 else .985), yy, -.67), (s * 1.08, yy, -.62), .012, 8)
        # Leitung am Holm
        b.stab('gummi', Vector(a) * .95 + Vector((s * .052, 0, 0)), Vector(c) * .95 + Vector((s * .052, 0, 0)), .008, 8)
        # Seitenkonsole mit Hebel
        F = Feld(b, (s * .84, -.44, -.42), -math.pi / 2 + .12, 0); F.kasten(M, (.3, .44, .05), (0, 0, -.03), fase=.012); F.kasten(D, (.27, .4, .012), (0, 0, 0), fase=.004)
        F.tasten(4, -.09, -.1, .045, ['leucht_bernstein', M, 'leucht_anzeige', M]); F.dreh(.1, -.1)
        for i in range(4): F.kipp(-.09 + i * .035, -.15, i % 2 == 0)
        F.text('NOTAUSSTIEG' if s > 0 else 'SCHUB', .014, (.06, -.06, .007))
    knueppel(b, .74, -.42, -.57, 1); schub(b, -.76, -.405, -.56)
    # Querbügel oben mit Dachkonsole
    balken(b, D, (-.99, .71, -.63), (.99, .71, -.63), .1, .08); balken(b, M, (-.92, .67, -.61), (.92, .67, -.61), .03, .02, .006)
    F = Feld(b, (0, .565, -.76), .72, 0); F.kasten(M, (.56, .15, .05), (0, 0, -.03), fase=.015); F.kasten(D, (.52, .115, .012), (0, 0, 0), fase=.004)
    F.tasten(6, -.22, .02, .045, ['leucht_anzeige', M, M, 'leucht_bernstein', M, M]); F.schutz(.09, .005); F.schutz(.145, .005); F.dreh(.21, .015); F.text('FAHRWERK  LICHT  ANDOCKEN', .012, (-.1, -.03, .007))
    for s in (-1, 1): F.kasten('leucht_bernstein', (.05, .006, .006), (s * .245, -.062, .004), fase=0)
    # Bug des K1 vor der Scheibe (Auge liegt im Schiff bei 0 / 3,3 / 0,75; Schiff zeigt nach +z, der Blick nach −z)
    import k1
    c = B.Bau('bug'); k1.bug(c); R = Matrix.Rotation(math.pi, 4, 'Y') @ Matrix.Translation((0, -3.3, -.75))
    for mat, bm in c.bm.items(): bug._rein(mat, bm, R)

ALLE = {'cp-k1': cp_k1}
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; nur = os.environ.get('NUR')
    for name, bauen in ALLE.items():
        if nur and nur != name: continue
        B.leeren(); b, bug = B.Bau('INNEN'), B.Bau('BUG'); bauen(b, bug); obs = []          # BUG getrennt: der Eigenbau zeigt ihn nicht
        for t, kachel, weit in ((b, .5, .22), (bug, 2.0, 1.2)):
            ob = t.fertig(); B.uv_wie_spiel(ob, kachel); B.ao_backen(ob, proben=int(os.environ.get('AO_PROBEN', '48')), abstand=weit); obs.append(ob)
        print('DREIECKE', name, [B.dreiecke(o) for o in obs], 'MATERIALIEN', [len(o.data.materials) for o in obs]); B.exportieren(os.path.abspath(os.path.join(ziel, name + '.glb')), obs)
