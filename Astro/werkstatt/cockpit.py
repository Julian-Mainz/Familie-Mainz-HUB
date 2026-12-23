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

def balken(b, mat, p, q, breit, dick, fase=.012, dreh=0.0, seg=2):    # Holm zwischen zwei Punkten, dick zeigt zum Piloten
    p, q = Vector(p), Vector(q); y = (q - p).normalized(); z = -((p + q) / 2).normalized(); x = y.cross(z).normalized(); z = x.cross(y)
    R = Matrix(((x.x, y.x, z.x, 0), (x.y, y.y, z.y, 0), (x.z, y.z, z.z, 0), (0, 0, 0, 1)))
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(breit, (q - p).length, dick), verts=bm.verts); b.kanten_fasen(bm, min(fase, dick * .45, breit * .45), segmente=seg)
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

def vor_die_scheibe(bug, modul, auge):                         # echten Bug des Schiffs vor die Scheibe setzen; auge = Sitzplatz im Schiffsmodell (Schiff zeigt nach +z, der Blick nach −z)
    c = B.Bau('bug'); modul.bug(c); R = Matrix.Rotation(math.pi, 4, 'Y') @ Matrix.Translation(-Vector(auge))
    for mat, bm in c.bm.items(): bug._rein(mat, bm, R)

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
    import k1; vor_die_scheibe(bug, k1, (0, 3.3, .75))

# ---------- Bergungsschlepper B1: Arbeitsbrücke, große Scheibe, fünf Bildschirme, Blick auf beide Greifarme ----------
# gleiche Zahlen wie SCHIRME.b1 in js/cockpit.js
B1 = dict(winde=((-.755, -.405, -.82), (.33, .24), -.42, .62), lader=((-.405, -.415, -.965), (.31, .24), -.42, .25), ziel=((0, -.415, -1.0), (.41, .27), -.42, 0),
          radar=((.405, -.415, -.965), (.31, .24), -.42, -.25), licht=((.755, -.405, -.82), (.33, .24), -.42, -.62))
def cp_b1(b, bug):
    for name, (p, (w, h), rx, ry) in B1.items():
        F = Feld(b, p, rx, ry); F.kasten(M, (w + .06, h + .08, .06), (0, 0, -.055), fase=.012); F.rahmen(w, h, .035, .018)
        F.kasten(D, (w + .05, .022, .12), (0, h / 2 + .078, -.02), (.22, 0, 0), fase=.01); F.kasten(O if name == 'ziel' else T, (w * .9, .003, .003), (0, h / 2 + .064, .038), fase=0)
        F.kasten(M, (w + .06, .1, .035), (0, -h / 2 - .09, .012), (-.2, 0, 0), fase=.008); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .09, .031))), rx - .2, ry)
        if name in ('winde', 'licht'):
            for i in range(4): G.kipp(-.13 + i * .034, .018, i % 3 != 1)
            G.tasten(3, .02, .018, .036, ['leucht_bernstein', M, 'leucht_anzeige']); G.dreh(.14, .012, .013); G.text('SEIL  BREMSE  MOTOR' if name == 'winde' else 'BUG  DACH  ARME  HECK', .011, (-.05, -.02, .001))
        elif name == 'ziel': G.tasten(4, -.15, .014, .04, [M, 'leucht_anzeige', M, M]); G.schutz(.06, .006); G.dreh(.13, .01, .016); G.text('ZIEL HALTEN', .011, (-.09, -.018, .001))
        else: G.tasten(6, -.115, .014, .038, ['leucht_anzeige', M, M, 'leucht_bernstein', M, M] if name == 'lader' else [M, M, 'leucht_anzeige', M, 'leucht_gruen', M], (.024, .017)); G.text('LADERAUM  KLAPPEN' if name == 'lader' else 'PEILUNG  REICHWEITE', .011, (-.02, -.018, .001))
    # Pultdeck bis zur Scheibe, vorn eine Warnkante, Matten und Lüfter
    flaeche(b, D, [(-1.02, -.285, -.86), (-.58, -.285, -1.1), (.58, -.285, -1.1), (1.02, -.285, -.86), (1.4, -.36, -1.66), (-1.4, -.36, -1.66)], .04, .012)
    flaeche(b, 'polster', [(-.5, -.27, -1.14), (.5, -.27, -1.14), (.62, -.318, -1.5), (-.62, -.318, -1.5)], .05, .02)
    b.kasten('warn', (2.3, .035, .02), (0, -.325, -1.585), fase=.004); b.kasten(T, (2.2, .006, .006), (0, -.3, -1.6), fase=0)
    for s in (-1, 1):
        L = Feld(b, (s * .86, -.303, -1.2), -math.pi / 2 + .1, 0); L.kasten(M, (.3, .3, .014), fase=.006); [L.kasten(D, (.26, .014, .02), (0, -.12 + i * .034, .001), fase=0) for i in range(8)]
        # Doppelte Statusleuchte auf dem Pult
        K = Feld(b, (s * .37, -.262, -1.1), -.3, -s * .2); K.kasten(M, (.13, .045, .05), (0, 0, -.02), fase=.008); K.kasten('leucht_anzeige' if s < 0 else 'leucht_bernstein', (.1, .02, .004), (0, .002, .006), fase=0)

        # ---------- Fensterrahmen: schwere Pfosten mit Schrauben, Leitungen und Griff ----------
        a, c = Vector((s * 1.34, -.36, -1.68)), Vector((s * 1.03, .72, -1.02))
        balken(b, M, a, c, .17, .1, .03); balken(b, D, a * .955, c * .955, .085, .03, .01); P, Q = a * .935, c * .935
        for i in range(8): b.kugel('metall_blank', .0075, tuple(P.lerp(Q, (i + .7) / 8.6)), seg=8)
        for dx, mt in ((.1, 'gummi'), (.12, O)): b.stab(mt, a * .95 + Vector((s * dx, 0, 0)), c * .95 + Vector((s * dx, 0, 0)), .011 if mt == 'gummi' else .006, 8)
        for t in (.25, .55, .85): q = a.lerp(c, t) * .95 + Vector((s * .1, 0, 0)); b.kasten(D, (.07, .03, .035), tuple(q), fase=.006)
        # Seitenfenster: Brüstung, hinterer Pfosten, Oberkante
        balken(b, 'polster', (s * 1.34, -.33, -1.6), (s * 1.42, -.31, -.35), .12, .08, .025); balken(b, T, (s * 1.28, -.385, -1.4), (s * 1.36, -.375, -.4), .008, .008, 0)
        balken(b, M, (s * 1.42, -.34, -.45), (s * 1.2, .72, -.5), .15, .09, .025); balken(b, D, (s * 1.0, .72, -1.02), (s * 1.2, .72, -.4), .13, .09, .025)
        flaeche(b, M, [(s * 1.34, -.37, -1.55), (s * 1.44, -.35, -.3), (s * 1.3, -.75, -.3), (s * 1.12, -.72, -1.2)], .04, .012)
        b.stab(O, (s * 1.18, .02, -1.2), (s * 1.09, .32, -1.03), .014, 10); [b.stab(D, (s * x, y, z), (s * (x + .05), y, z - .08), .014, 8) for x, y, z in ((1.18, .02, -1.2), (1.09, .32, -1.03))]
        # Suchscheinwerfer oben in den Fensterecken
        K = Feld(b, (s * .84, .6, -1.16), .5, -s * .3); K.kasten(D, (.13, .1, .1), fase=.015); K.kasten('leucht_licht', (.1, .07, .004), (0, 0, -.052), fase=0); K.kasten(M, (.03, .12, .03), (0, .09, 0), fase=.005)
        # Seitenkonsole mit Tasten
        F = Feld(b, (s * .84, -.47, -.42), -math.pi / 2 + .12, 0); F.kasten(M, (.34, .46, .06), (0, 0, -.035), fase=.014); F.kasten(D, (.3, .42, .012), (0, 0, 0), fase=.004); F.kasten('warn', (.3, .014, .003), (0, .2, .007), fase=0)
        F.tasten(4, -.1, -.1, .045, [M, 'leucht_bernstein', M, 'leucht_anzeige']); F.dreh(.1, -.1); F.text('ARM LINKS' if s < 0 else 'ARM RECHTS', .014, (0, -.15, .007))
        knueppel(b, s * .72, -.45, -.56, s)
    # Links am Pult: Handwinde mit Seil und rotem Griff
    W = Feld(b, (-1.0, -.335, -.99), 0, .5); W.kasten(D, (.24, .02, .17), (0, -.075, 0), fase=.006)
    for x in (-.085, .085): W.kasten(M, (.014, .13, .13), (x, -.01, 0), fase=.005)
    W.rund(D, .045, .045, .16, rot=(0, math.pi / 2, 0)); [W.rund('metall_blank', .054, .054, .011, (-.066 + i * .0145, 0, 0), (0, math.pi / 2, 0), 16, .004) for i in range(10)]
    W.kasten(O, (.012, .09, .014), (.1, .035, .01), (-.3, 0, 0), fase=.004); W.rund(O, .011, .011, .05, (.122, .075, .022), (0, math.pi / 2, 0), 10)
    # Rechts am Pult: Kaffeebecher und Klemmbrett
    C = Feld(b, (.95, -.255, -1.02), -math.pi / 2, 0); C.rund(H, .036, .04, .085, seg=20, fase=.004); C.rund(O, .0375, .0385, .02, (0, 0, -.012), seg=20, fase=0); C.rund(D, .035, .035, .002, (0, 0, .0425), seg=20, fase=0); C.kasten(H, (.034, .01, .012), (.05, 0, .022), fase=.003); C.kasten(H, (.034, .01, .012), (.05, 0, -.018), fase=.003); C.kasten(H, (.01, .01, .05), (.066, 0, .002), fase=.003)
    K = Feld(b, (1.1, -.3, -1.18), -math.pi / 2 + .35, -.35); K.kasten(D, (.17, .23, .008), fase=.003); K.kasten(H, (.15, .2, .003), (0, -.008, .006), fase=0); K.kasten('metall_blank', (.07, .02, .012), (0, .1, .008), fase=.003); [K.kasten(M, (.11, .003, .001), (0, .065 - i * .022, .008), fase=0) for i in range(6)]
    # Sturz mit Dachkonsole, Lüfter und gelben Leuchten
    balken(b, D, (-1.04, .72, -1.02), (1.04, .72, -1.02), .16, .12, .03); balken(b, M, (-.95, .67, -.97), (.95, .67, -.97), .04, .03, .008)
    F = Feld(b, (0, .57, -.86), .72, 0); F.kasten(M, (.7, .17, .06), (0, 0, -.035), fase=.018); F.kasten(D, (.66, .135, .012), (0, 0, 0), fase=.004)
    for x in (-.27, -.18): F.kasten('leucht_bernstein', (.07, .028, .008), (x, .028, .008), fase=.002); F.kasten('leucht_bernstein', (.07, .028, .008), (x, -.012, .008), fase=.002)
    F.tasten(6, -.09, .026, .04, [M, M, 'leucht_anzeige', M, M, M]); F.tasten(6, -.09, -.004, .04, [M, 'leucht_gruen', M, M, M, M]); F.schutz(.18, .005); F.schutz(.235, .005); F.dreh(.295, .012); F.text('FAHRWERK   MAGNET   WINDE   ANDOCKEN', .012, (0, -.045, .007))
    for s in (-1, 1): L = Feld(b, (s * .62, .62, -.93), .7, 0); L.kasten(M, (.3, .13, .03), fase=.01); [L.kasten(D, (.26, .008, .02), (0, -.045 + i * .018, .008), (.4, 0, 0), fase=0) for i in range(6)]
    import b1; vor_die_scheibe(bug, b1, (0, 5.12, 7.2))                   # Arme etwas höher und weiter vorn als am Schiff, sonst verdeckt sie das Pult

# ---------- Müllfrachter MF-40: Kommandobrücke über dem Frachtdeck, Steuerhorn, fünf Bildschirme mit Containerplan ----------
# gleiche Zahlen wie SCHIRME.mf40 in js/cockpit.js. Kein Bug-Modell: Das Spiel zeigt vor der Scheibe das echte Schiff mit seinen Containern.
MF40 = dict(container=((-.765, -.4, -.815), (.35, .25), -.42, .62), lader=((-.405, -.415, -.97), (.29, .24), -.42, .2), nav=((0, -.415, -1.0), (.44, .27), -.42, 0),
            kran=((.405, -.415, -.97), (.29, .24), -.42, -.2), radar=((.765, -.4, -.815), (.35, .25), -.42, -.62))
def horn(b, x, y, z):                                          # Steuerhorn: Nabe, zwei Speichen, zwei Griffe mit Knöpfen
    F = Feld(b, (x, y, z), -.35, 0); F.rund(D, .05, .062, .12, (0, 0, -.05), seg=22, fase=.008); F.kasten(D, (.15, .1, .05), (0, 0, .02), fase=.018); F.rund(M, .034, .03, .014, (0, 0, .05), seg=20, fase=.004); F.kasten(T, (.05, .004, .002), (0, -.036, .046), fase=0)
    for s in (-1, 1):
        F.kasten(D, (.13, .034, .03), (s * .12, -.022, .02), (0, 0, s * .22), fase=.01)
        for i in range(5): F.rund('polster', .021, .021, .034, (s * (.182 + .006 * i), -.01 + i * .03, .022), (-math.pi / 2, 0, -s * .18), 14, .005)
        F.kasten(D, (.05, .036, .046), (s * .214, .145, .024), (0, 0, -s * .18), fase=.012); F.rund(O, .008, .008, .01, (s * .205, .15, .05), seg=10); F.rund('metall_blank', .007, .006, .01, (s * .225, .148, .05), seg=10)
    b.stab(D, (x, y - .03, z - .06), (x, y - .4, z - .22), .045, 14)
def cp_mf40(b, bug):
    for name, (p, (w, h), rx, ry) in MF40.items():
        F = Feld(b, p, rx, ry); F.kasten(H, (w + .07, h + .09, .06), (0, 0, -.055), fase=.014); F.rahmen(w, h, .035, .02)
        F.kasten(D, (w + .05, .022, .11), (0, h / 2 + .08, -.02), (.22, 0, 0), fase=.01); F.kasten(T, (w * .9, .003, .003), (0, h / 2 + .066, .033), fase=0)
        F.kasten(H, (w + .07, .1, .035), (0, -h / 2 - .092, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .092, .031))), rx - .2, ry); G.kasten(D, (w + .02, .07, .004), (0, 0, 0), fase=.002)
        n = {'container': 7, 'nav': 0, 'radar': 7}.get(name, 6); G.tasten(n, -(n - 1) * .021, .012, .042, [M, 'leucht_anzeige', M, M, 'leucht_bernstein', M, O] if name != 'radar' else [M, M, 'leucht_gruen', M, M, 'leucht_anzeige', M])
        if name == 'nav': [G.kipp(-.18 + i * .034, .006, i % 2 == 0) for i in range(4)]; G.dreh(.12, .004, .013); G.dreh(.17, .004, .013)
        else: G.text({'container': 'RIEGEL  REIHE 1 BIS 6', 'lader': 'KLAPPEN  PRESSE', 'kran': 'KRAN A  KRAN B', 'radar': 'PEILUNG  FUNK'}[name], .011, (0, -.021, .003))
    # Pultdeck bis zur Scheibe: helle Schale, dunkle Matte, Lüfter
    flaeche(b, D, [(-1.02, -.285, -.86), (-.58, -.285, -1.09), (.58, -.285, -1.09), (1.02, -.285, -.86), (1.5, -.35, -1.3), (1.1, -.36, -1.68), (-1.1, -.36, -1.68), (-1.5, -.35, -1.3)], .04, .012)
    flaeche(b, 'polster', [(-.46, -.27, -1.13), (.46, -.27, -1.13), (.56, -.318, -1.5), (-.56, -.318, -1.5)], .05, .02); flaeche(b, H, [(-.98, -.322, -1.56), (.98, -.322, -1.56), (1.0, -.335, -1.66), (-1.0, -.335, -1.66)], .04, .012); b.kasten(T, (1.8, .006, .006), (0, -.312, -1.56), fase=0)
    horn(b, 0, -.53, -.66)
    for s in (-1, 1):
        L = Feld(b, (s * .78, -.302, -1.22), -math.pi / 2 + .1, 0); L.kasten(H, (.34, .3, .014), fase=.006); [L.kasten(D, (.3, .014, .02), (0, -.12 + i * .034, .001), fase=0) for i in range(8)]
        # Fensterrahmen: Hauptpfosten nach außen geneigt, dahinter ein Gegenpfosten, dazwischen das Dreiecksfenster
        a, c = Vector((s * .98, -.36, -1.7)), Vector((s * .98, .72, -1.04)); e, f = Vector((s * 1.06, .72, -1.0)), Vector((s * 1.62, -.36, -1.24))
        for p, q, br in ((a, c, .16), (e, f, .15)):
            balken(b, H, p, q, br, .1, .03); balken(b, D, p * .955, q * .955, br * .5, .03, .01); P, Q = p * .935, q * .935
            for i in range(7): b.kugel('metall_blank', .007, tuple(P.lerp(Q, (i + .7) / 7.6)), seg=8)
        balken(b, D, a, f, .1, .08, .02); balken(b, T, a * .95 + Vector((s * .1, .02, 0)), f * .95 + Vector((0, .02, 0)), .007, .007, 0)
        flaeche(b, H, [(s * 1.02, -.4, -1.6), (s * 1.55, -.39, -1.18), (s * 1.42, -.8, -1.0), (s * .98, -.8, -1.3)], .04, .012)
        g = Vector((s * .925, .02, -1.33)); k = Vector((s * .925, .36, -1.13)); b.stab(O, g, k, .015, 10); [b.stab(D, v, v + Vector((s * .05, 0, -.06)), .015, 8) for v in (g, k)]          # Haltegriff am Pfosten
        balken(b, H, (s * 1.62, -.36, -1.2), (s * 1.7, -.34, -.3), .16, .1, .03); balken(b, H, (s * 1.0, .74, -1.04), (s * 1.25, .74, -.35), .2, .12, .03)
        b.stab('gummi', (s * 1.14, .7, -.99), (s * 1.66, -.33, -1.2), .011, 8)
        # Seitenplatz: Konsole mit Lehne (Lademeister links, Funk rechts)
        F = Feld(b, (s * .84, -.6, -.42), -math.pi / 2 + .12, 0); F.kasten(H, (.32, .46, .06), (0, 0, -.035), fase=.016); F.kasten(D, (.27, .41, .012), (0, 0, 0), fase=.004)
        F.tasten(4, -.09, -.09, .045, [M, 'leucht_bernstein', M, 'leucht_anzeige']); F.dreh(.1, -.09); F.text('LADEMEISTER' if s < 0 else 'FUNK', .014, (0, -.14, .007))
        # Statusleuchten auf dem Pult
        K = Feld(b, (s * .36, -.262, -1.12), -.3, -s * .2); K.kasten(H, (.13, .045, .05), (0, 0, -.02), fase=.008); K.kasten('leucht_gruen' if s < 0 else 'leucht_bernstein', (.1, .02, .004), (0, .002, .006), fase=0)
    schub(b, .84, -.565, -.54); knueppel(b, -.84, -.545, -.55, -1)
    # Kaffeebecher und Klemmbrett
    C = Feld(b, (-.95, -.255, -1.03), -math.pi / 2, 0); C.rund(H, .036, .04, .085, seg=20, fase=.004); C.rund(O, .0375, .0385, .02, (0, 0, -.012), seg=20, fase=0); C.rund(D, .035, .035, .002, (0, 0, .0425), seg=20, fase=0)
    for g, p in (((.034, .01, .012), (-.05, 0, .022)), ((.034, .01, .012), (-.05, 0, -.018)), ((.01, .01, .05), (-.066, 0, .002))): C.kasten(H, g, p, fase=.003)
    K = Feld(b, (1.12, -.3, -1.17), -math.pi / 2 + .35, -.35); K.kasten(D, (.17, .23, .008), fase=.003); K.kasten(H, (.15, .2, .003), (0, -.008, .006), fase=0); K.kasten('metall_blank', (.07, .02, .012), (0, .1, .008), fase=.003); [K.kasten(M, (.11, .003, .001), (0, .065 - i * .022, .008), fase=0) for i in range(6)]
    # Sturz mit breiter Dachkonsole, Nothebeln und der Leuchte des Saugmauls (leuchtet beim Saugen)
    balken(b, H, (-1.02, .73, -1.04), (1.02, .73, -1.04), .2, .12, .035); balken(b, D, (-.95, .665, -.98), (.95, .665, -.98), .04, .03, .008)
    F = Feld(b, (0, .57, -.86), .72, 0); F.kasten(H, (.74, .18, .06), (0, 0, -.035), fase=.02); F.kasten(D, (.68, .14, .012), (0, 0, 0), fase=.004)
    for i in range(3):
        for j in range(4): F.kipp(-.3 + i * .15 + j * .032, .03, (i + j) % 3 != 0); F.tasten(1, -.3 + i * .15 + j * .032, -.01, 0, [('leucht_anzeige', M, 'leucht_bernstein', M, M)[(i * 2 + j) % 5]], (.02, .014))
        F.text(('RIEGEL', 'KRANE', 'LICHT')[i], .013, (-.252 + i * .15, -.045, .007))
    F.kasten('leucht_kern', (.12, .02, .008), (.23, .035, .006), fase=.002); F.text('SAUGMAUL', .013, (.23, .008, .007)); F.schutz(.2, -.036); F.schutz(.26, -.036)
    for s in (-1, 1): L = Feld(b, (s * .6, .62, -.93), .7, 0); L.kasten(H, (.28, .13, .03), fase=.01); [L.kasten(D, (.24, .008, .02), (0, -.045 + i * .018, .008), (.4, 0, 0), fase=0) for i in range(6)]

# ---------- Kundschafter Libelle L3 (Teil 12): Einsitzer hinter zwei großen Glasaugen, drei Bildschirme, kein Bug vor der Scheibe ----------
# gleiche Zahlen wie SCHIRME.l3 in js/cockpit.js
L3 = dict(saug=((-.55, -.43, -.86), (.4, .25), -.42, .46), radar=((0, -.44, -.97), (.5, .27), -.42, 0), lader=((.55, -.43, -.86), (.4, .25), -.42, -.46))
def cp_l3(b, bug):
    P_ = 'container_petrol'
    for name, (p, (w, h), rx, ry) in L3.items():
        F = Feld(b, p, rx, ry); F.kasten(P_, (w + .1, h + .1, .05), (0, 0, -.05), fase=.02); F.rahmen(w, h, .03, .018); F.kasten(D, (w + .06, .024, .12), (0, h / 2 + .07, -.02), (.22, 0, 0), fase=.011); F.kasten(T, (w * .9, .003, .003), (0, h / 2 + .055, .038), fase=0)
        F.kasten(H, (w + .1, .085, .03), (0, -h / 2 - .092, .012), (-.18, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .092, .028))), rx - .18, ry)
        G.tasten(5, -.16, .014, .04, [M, 'leucht_anzeige', M, 'leucht_bernstein', M]); G.kipp(.07, .012); G.kipp(.103, .012, False); G.dreh(.15, .01, .012); G.text({'saug': 'SAUGRING   GOLDSIEB', 'lader': 'LADERAUM   TANK', 'radar': 'SCANNER   PEILUNG'}[name], .011, (-.07, -.018, .001))
    flaeche(b, D, [(-.95, -.31, -.95), (.95, -.31, -.95), (.62, -.36, -1.62), (-.62, -.36, -1.62)], .03, .01); flaeche(b, 'polster', [(-.3, -.285, -1.05), (.3, -.285, -1.05), (.24, -.325, -1.5), (-.24, -.325, -1.5)], .05, .02)
    # Augen: zwei Ringe, die sich in der Mitte treffen (oben und unten eine Spitze, dazwischen freie Sicht), nach außen zum Piloten gebogen
    CX, CY, CZ, R, BE = .66, .1, -1.32, .86, .5
    def ring(s, r, vor=0.0, n=44):
        aus = []
        for i in range(n + 1):
            w = 2 * math.pi * i / n; u, v = r * math.cos(w), r * math.sin(w); x = CX + u * math.cos(BE); aus.append((Vector((s * max(x, 0), CY + v, CZ + u * math.sin(BE) + vor)), x > -.02))
        return aus
    for s in (-1, 1):
        for r, mt, d, vor in ((R, H, .055, 0), (R - .045, D, .028, .03), (R - .03, T, .008, .062)):
            q = ring(s, r, vor)
            for (p0, a0), (p1, a1) in zip(q, q[1:]):
                if a0 and a1 and (p1 - p0).length > 1e-4: b.stab(mt, p0, p1, d, 10 if d > .02 else 6); (b.kugel(mt, d, tuple(p1), seg=10) if d > .02 else None)
        q = ring(s, R - .01, .056)
        for i in range(1, 44, 3):
            if q[i][1] and q[i][0].x * s > .1: b.kugel('metall_blank', .008, tuple(q[i][0]), seg=8)
        # Verkleidung vom Ring nach außen bis zu den Wänden der Kabine (Querschnitt KOPF aus libelle_innen.py, vom Auge aus gemessen)
        U = [Vector((x, y - 2.66)) for x, y in ((0, 1.35), (1.1, 1.35), (1.62, 1.95), (1.62, 2.65), (1.15, 3.55), (.45, 3.76), (0, 3.76))]
        def wand(p):
            d = Vector((max(abs(p.x), 1e-3), p.y - CY))
            for u, v in zip(U, U[1:]):
                e = v - u; n = d.x * e.y - d.y * e.x; q = Vector((u.x, u.y - CY))
                if abs(n) > 1e-9:
                    t, k = (q.x * e.y - q.y * e.x) / n, (q.x * d.y - q.y * d.x) / n
                    if t > 0 and -1e-6 <= k <= 1 + 1e-6: return Vector((s * d.x * t, d.y * t + CY, -.93))
            return p
        a = [p for p, an in ring(s, R, -.01) if an]; c = [wand(p) for p in a]
        for i, (p0, p1, c0, c1) in enumerate(zip(a, a[1:], c, c[1:])):
            if not 1e-3 < (p0 - p1).length < .3 or (abs(p0.x) < 1e-3 and abs(p1.x) < 1e-3): continue
            Q = [p0, p1, c1, c0]; nach = (p1 - p0).cross(c0 - p0)
            if nach.dot(Vector((0, 0, 0)) - p0) < 0: Q = Q[::-1]
            flaeche(b, (H, H, H, M)[i % 4], Q, .03, .012)
        # Seitenkonsole und Haltegriff
        F = Feld(b, (s * .84, -.47, -.42), -math.pi / 2 + .12, 0); F.kasten(P_, (.3, .44, .05), (0, 0, -.03), fase=.014); F.kasten(D, (.26, .4, .012), (0, 0, 0), fase=.004); F.tasten(4, -.09, -.1, .045, ['leucht_bernstein', M, 'leucht_anzeige', M]); F.dreh(.1, -.1); F.text('FLÜGEL' if s < 0 else 'SCANNER', .014, (0, -.15, .007))
    knueppel(b, .72, -.45, -.57, 1); schub(b, -.74, -.435, -.56)
    # Dachkonsole über der Mitte
    F = Feld(b, (0, .6, -.8), .72, 0); F.kasten(H, (.5, .15, .05), (0, 0, -.03), fase=.018); F.kasten(D, (.46, .115, .012), (0, 0, 0), fase=.004); F.tasten(5, -.19, .02, .045, ['leucht_anzeige', M, M, 'leucht_bernstein', M]); F.schutz(.08, .005); F.schutz(.135, .005); F.dreh(.195, .015); F.text('BEINE  LICHT  ANDOCKEN', .012, (-.08, -.03, .007)); b.stab(H, (0, .56, -1.62), (0, .66, -.84), .04, 10)

def fussraum(b):                                              # dunkler Fußraum unter dem Pult, sonst scheint das All durch
    b.kasten('innen', (3.0, .03, 1.6), (0, -.98, -.6), fase=0); b.kasten('innen', (3.0, .7, .03), (0, -.66, -1.22), fase=0)
    for s in (-1, 1): b.kasten('innen', (.03, .7, 1.3), (s * 1.3, -.72, -.6), fase=0)

# ---------- Bergungsschiff Skorpion S8 (Teil 12): Brücke hinter sechs Scheiben, fünf Bildschirme, vor der Scheibe das echte Schiff mit Bohrer und Schere ----------
# gleiche Zahlen wie SCHIRME.s8 in js/cockpit.js
S8 = dict(harpune=((-.765, -.405, -.82), (.34, .25), -.42, .62), lader=((-.405, -.415, -.965), (.3, .24), -.42, .22), ziel=((0, -.415, -1.0), (.42, .27), -.42, 0),
          radar=((.405, -.415, -.965), (.3, .24), -.42, -.22), bohrer=((.765, -.405, -.82), (.34, .25), -.42, -.62))
def cp_s8(b, bug):
    import skorpion as K8, skorpion_innen as KI
    P_ = 'container_petrol'; R = S.Form(K8.BRUECKE); A = Vector(KI.AUGE); q = lambda k, z, ein=.1: (lambda p: Vector((-(p.x - A.x), p.y - A.y, -(p.z - A.z))))(R.punkt(k, z) - R.normale(k, z).normalized() * ein)
    for name, (p, (w, h), rx, ry) in S8.items():
        F = Feld(b, p, rx, ry); F.kasten(P_ if name in ('harpune', 'bohrer') else M, (w + .06, h + .09, .06), (0, 0, -.055), fase=.016); F.rahmen(w, h, .035, .018)
        F.kasten(D, (w + .05, .022, .12), (0, h / 2 + .08, -.02), (.22, 0, 0), fase=.01); F.kasten(O if name == 'ziel' else T, (w * .9, .003, .003), (0, h / 2 + .066, .038), fase=0)
        F.kasten(H, (w + .06, .1, .035), (0, -h / 2 - .09, .012), (-.2, 0, 0), fase=.01); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .09, .031))), rx - .2, ry); G.kasten(D, (w + .02, .072, .004), fase=.002)
        if name in ('harpune', 'bohrer'): G.tasten(3, -.13, .014, .036, [M, 'leucht_anzeige', M]); G.schutz(.0, .008); [G.kipp(.055 + i * .03, .012, i == 0) for i in range(2)]; G.dreh(.14, .01, .013); G.text('SEIL  WINDE  SCHUSS' if name == 'harpune' else 'DREHZAHL  VORSCHUB', .011, (-.02, -.024, .003))
        elif name == 'ziel': G.tasten(5, -.17, .012, .038, [M, 'leucht_anzeige', M, 'leucht_bernstein', M]); G.dreh(.06, .008, .014); G.dreh(.11, .008, .014); G.dreh(.16, .008, .014); G.text('SCHNEIDLASER   SAUGDÜSE', .011, (0, -.024, .003))
        else: G.tasten(6, -.11, .012, .038, ['leucht_anzeige', M, M, 'leucht_bernstein', M, M] if name == 'lader' else [M, M, 'leucht_anzeige', M, 'leucht_gruen', M], (.024, .017)); G.text('LADERAUM  PRESSE' if name == 'lader' else 'PEILUNG  REICHWEITE', .011, (0, -.024, .003))
    # Pultdeck bis unter die Scheiben
    flaeche(b, D, [(-1.02, -.285, -.86), (-.58, -.285, -1.09), (.58, -.285, -1.09), (1.02, -.285, -.86), (2.05, -.42, -.95), (2.1, -.44, -1.5), (1.5, -.37, -1.7), (-1.5, -.37, -1.7), (-2.1, -.44, -1.5), (-2.05, -.42, -.95)], .04, .012)
    flaeche(b, 'polster', [(-.5, -.27, -1.13), (.5, -.27, -1.13), (.62, -.322, -1.52), (-.62, -.322, -1.52)], .05, .02); flaeche(b, H, [(-1.4, -.325, -1.58), (1.4, -.325, -1.58), (1.44, -.345, -1.69), (-1.44, -.345, -1.69)], .04, .012); b.kasten(T, (2.6, .006, .006), (0, -.313, -1.58), fase=0)
    # Fensterrahmen genau hinter den Pfosten der Brücke: sechs Augen
    for k in range(2, 8):
        for z0, z1 in ((8.4, 9.8), (9.8, 11.3)):
            a, c = q(k, z0), q(k, z1); balken(b, H, a, c, .13, .09, .025); balken(b, D, a * .96, c * .96, .06, .03, .01)
        for i in range(6): b.kugel('metall_blank', .008, tuple(q(k, 8.5 + i * .23) * .945), seg=8)
        b.kugel(H, .075, tuple(q(k, 9.8)), seg=12)
    balken(b, H, q(4, 9.8), q(5, 9.8), .16, .11, .03); balken(b, T, q(4, 9.8) * .95 + Vector((-.06, 0, 0)), q(5, 9.8) * .95 + Vector((.06, 0, 0)), .008, .008, 0)
    for k in range(2, 7): balken(b, D, q(k, 8.44, .13), q(k + 1, 8.44, .13), .14, .08, .02); (balken(b, 'leucht_licht' if k in (2, 6) else T, q(k, 8.5, .19).lerp(q(k + 1, 8.5, .19), .12), q(k, 8.5, .19).lerp(q(k + 1, 8.5, .19), .88), .01, .01, 0) if k != 4 else None)
    for s in (-1, 1):
        k = 7 if s > 0 else 2; a, c = q(k, 8.45, .16), q(k, 10.6, .16); balken(b, 'polster', a + Vector((0, -.05, 0)), c + Vector((0, -.05, 0)), .13, .1, .03)
        # Haltegriff am vorderen Pfosten
        k = 3 if s < 0 else 6; g, h = q(k, 9.3) * .9, q(k, 8.9) * .9; b.stab(O, g, h, .015, 10); [b.stab(D, v, v * 1.08, .013, 8) for v in (g, h)]
        L = Feld(b, (s * .86, -.312, -1.24), -math.pi / 2 + .1, 0); L.kasten(H, (.32, .3, .014), fase=.006); [L.kasten(D, (.28, .014, .02), (0, -.12 + i * .034, .001), fase=0) for i in range(8)]
        K = Feld(b, (s * .37, -.262, -1.1), -.3, -s * .2); K.kasten(H, (.13, .045, .05), (0, 0, -.02), fase=.008); K.kasten('leucht_anzeige' if s < 0 else 'leucht_bernstein', (.1, .02, .004), (0, .002, .006), fase=0)
        # Seitenkonsole mit Knüppel
        F = Feld(b, (s * .84, -.47, -.42), -math.pi / 2 + .12, 0); F.kasten(H, (.34, .46, .06), (0, 0, -.035), fase=.016); F.kasten(D, (.3, .42, .012), (0, 0, 0), fase=.004); F.kasten('warn', (.3, .014, .003), (0, .2, .007), fase=0)
        F.tasten(4, -.1, -.1, .045, [M, 'leucht_bernstein', M, 'leucht_anzeige']); F.dreh(.1, -.1); F.text('SCHERE' if s > 0 else 'BOHRER', .016, (0, -.15, .007)); knueppel(b, s * .72, -.45, -.56, s)
    # Dachkonsole hängt am Querholm
    F = Feld(b, (0, .6, -1.3), .62, 0); F.kasten(M, (.62, .15, .06), (0, 0, -.035), fase=.018); F.kasten(D, (.58, .118, .012), (0, 0, 0), fase=.004); F.tasten(6, -.25, .02, .04, [M, 'leucht_anzeige', M, M, 'leucht_gruen', M]); F.schutz(.03, .008); F.schutz(.085, .008); [F.kipp(.13 + i * .03, .012, i % 2 == 0) for i in range(3)]; F.dreh(.25, .012); F.text('FAHRWERK   LICHT   HARPUNE   ANDOCKEN', .012, (0, -.036, .007))
    # Becher und der kleine Skorpion auf dem Pult
    C = Feld(b, (-1.0, -.262, -1.06), -math.pi / 2, 0); C.rund(P_, .036, .04, .085, seg=20, fase=.004); C.rund(O, .0375, .0385, .02, (0, 0, -.012), seg=20, fase=0); C.rund(D, .035, .035, .002, (0, 0, .0425), seg=20, fase=0)
    for g, p in (((.034, .01, .012), (-.05, 0, .022)), ((.034, .01, .012), (-.05, 0, -.018)), ((.01, .01, .05), (-.066, 0, .002))): C.kasten(P_, g, p, fase=.003)
    K = Feld(b, (1.02, -.3, -1.06), 0, -.6)
    for i in range(4): K.kasten(O, (.062 - i * .007, .028, .032), (0, .024, .04 - i * .03), fase=.008)
    for i, (y, z) in enumerate(((.036, -.075), (.066, -.092), (.096, -.084), (.112, -.058), (.108, -.03))): K.kasten(O if i < 4 else D, (.022 - i * .002, .024, .026), (0, y, z), (.5 * i, 0, 0), fase=.005)
    for s in (-1, 1):
        K.kasten(O, (.014, .014, .05), (s * .043, .026, .068), (0, s * .5, 0), fase=.004); K.kasten(D, (.026, .018, .032), (s * .056, .026, .1), (0, -s * .3, 0), fase=.006); K.kasten(D, (.007, .007, .004), (s * .014, .036, .057), fase=0)
        for i in range(3): K.kasten(D, (.04, .006, .006), (s * .045, .016, .024 - i * .026), (0, 0, -s * .5), fase=0)

# ---------- Wal W56: Steuerpult auf dem Podest im Panoramadeck, ringsum die Glaskuppel der Stirn (Rippen aus wal.py), fünf Bildschirme ----------
W56 = dict(drohnen=((-.79, -.405, -.83), (.37, .26), -.42, .62), lader=((-.415, -.415, -.98), (.3, .24), -.42, .22), nav=((0, -.415, -1.02), (.43, .27), -.42, 0),
           radar=((.415, -.415, -.98), (.3, .24), -.42, -.22), recycler=((.79, -.405, -.83), (.37, .26), -.42, -.62))
def cp_w56(b, bug):
    import wal as W, wal_innen as WI
    P_ = 'container_petrol'; R = W.FORM; A = Vector(WI.AUGE); q = lambda k, z, ein=.0: (lambda p: Vector((-(p.x - A.x), p.y - A.y, -(p.z - A.z))))(R.punkt(k, z) - R.normale(k, z).normalized() * ein)
    for name, (p, (w, h), rx, ry) in W56.items():
        aussen = name in ('drohnen', 'recycler'); F = Feld(b, p, rx, ry); F.kasten(P_ if aussen else H, (w + .08, h + .1, .06), (0, 0, -.055), fase=.022); F.rahmen(w, h, .035, .018)
        F.kasten(D, (w + .06, .022, .13), (0, h / 2 + .08, -.02), (.22, 0, 0), fase=.01); F.kasten(O if name == 'nav' else T, (w * .9, .003, .003), (0, h / 2 + .066, .043), fase=0)
        F.kasten(H, (w + .07, .1, .035), (0, -h / 2 - .09, .012), (-.2, 0, 0), fase=.012); G = Feld(b, tuple(F.M @ Vector((0, -h / 2 - .09, .031))), rx - .2, ry); G.kasten(D, (w + .03, .072, .004), fase=.002)
        if name == 'drohnen': G.tasten(4, -.15, .014, .042, ['leucht_anzeige'] * 4); G.kipp(.045, .012); G.schutz(.095, .008); G.dreh(.15, .01, .013); G.text('DROHNE 1  2  3  4      START  HALT', .011, (0, -.024, .003))
        elif name == 'recycler': G.tasten(3, -.14, .014, .042, ['leucht_gruen', M, 'leucht_bernstein']); G.dreh(.02, .01, .013); G.dreh(.07, .01, .013); G.schutz(.14, .008); G.text('PRESSE   WALZEN   VERKAUF', .011, (-.01, -.024, .003))
        elif name == 'nav': G.tasten(5, -.17, .012, .038, [M, 'leucht_anzeige', M, 'leucht_bernstein', M]); [G.dreh(.06 + i * .05, .008, .014) for i in range(3)]; G.text('KURS   LANDEHILFE   MAUL', .011, (0, -.024, .003))
        else: G.tasten(6, -.11, .012, .038, ['leucht_anzeige', M, M, 'leucht_bernstein', M, M] if name == 'lader' else [M, M, 'leucht_anzeige', M, 'leucht_gruen', M], (.024, .017)); G.text('LADERAUM  KISTEN' if name == 'lader' else 'PEILUNG  REICHWEITE', .011, (0, -.024, .003))
    # Pultdeck: breiter, heller Bogen mit weicher Kante, dahinter eine Reling mit Lichtband
    W_ = [i / 12 * 2.3 - 1.15 for i in range(13)]; bogen = lambda a, r, y, z=0.0: Vector((math.sin(a) * r, y, z - math.cos(a) * r)); innen = lambda a: bogen(a, 1.15 + .09 * min(1, abs(a) / .5) + .06 * max(0, abs(a) - .5), -.285)
    for a, c in zip(W_, W_[1:]):
        g, h = bogen(a, 1.95, -.36, .1), bogen(c, 1.95, -.36, .1); flaeche(b, M, [innen(a), innen(c), h, g], .04, .004); flaeche(b, H, [g * .9 + Vector((0, -.022, 0)), h * .9 + Vector((0, -.022, 0)), h * .955 + Vector((0, -.0, 0)), g * .955 + Vector((0, -.0, 0))], .03, .004)
        balken(b, 'polster', g, h, .1, .07, .025); balken(b, T, g * .985 + Vector((0, -.06, 0)), h * .985 + Vector((0, -.06, 0)), .008, .008, 0)
        flaeche(b, H, [g, h, Vector((h.x, -1.62, h.z)), Vector((g.x, -1.62, g.z))], .04, .006)
        if abs(a + c) < 1.9: u, v = bogen(a, 1.08, -.6), bogen(c, 1.08, -.6); flaeche(b, D, [u, v, Vector((v.x, -1.0, v.z)), Vector((u.x, -1.0, u.z))], .03, 0)
    b.kasten(D, (3.36, .02, 2.16), (0, -1.01, -.15), fase=0)                  # Podest unter den Füßen
    # Glaskuppel: Rippen und Spanten der Stirn
    Z = W.STIRN
    for k in range(1, 9):
        for a, c in zip((17.6, *Z), Z):
            for i in range(2):
                u, v = q(k, a + (c - a) * i / 2, .08), q(k, a + (c - a) * (i + 1) / 2, .08); balken(b, H, u, v, .3, .2, .06, seg=1); balken(b, D, u * .975, v * .975, .1, .04, .012, seg=1)
        for z in Z[:-1]: b.kugel(M, .19, tuple(q(k, z, .08)), seg=12)
    for z in Z:
        for k in range(1, 8): balken(b, H, q(k, z, .08), q(k + 1, z, .08), .26, .18, .05, seg=1); (balken(b, 'leucht_licht' if z == Z[1] else T, q(k, z, .24).lerp(q(k + 1, z, .24), .14), q(k, z, .24).lerp(q(k + 1, z, .24), .86), .025, .02, 0) if z in (Z[1], Z[3]) and k != 4 else None)
    # Boden und Brüstung unter dem Glas (knapp unter dem Boden des Innenraums, im Flug schließen sie die Kuppel nach unten ab)
    y = 8.36 - A.y; zz = [17.6, *Z]; rand = [Vector((q(k, z).x, y, q(k, z).z)) for k, zs in ((1, zz), (8, zz[::-1])) for z in zs]; flaeche(b, D, rand, .03, 0)
    for k in (1, 8):
        for a, c in zip(zz, zz[1:]): u, v = q(k, a), q(k, c); flaeche(b, M, [u, v, Vector((v.x, y, v.z)), Vector((u.x, y, u.z))], .03, 0)
    for s in (-1, 1):
        K = Feld(b, (s * .4, -.262, -1.13), -.3, -s * .2); K.kasten(H, (.13, .045, .05), (0, 0, -.02), fase=.008); K.kasten('leucht_anzeige' if s < 0 else 'leucht_bernstein', (.1, .02, .004), (0, .002, .006), fase=0)
        # Seitenkonsole: links Drohnen, rechts Schub
        F = Feld(b, (s * .86, -.47, -.42), -math.pi / 2 + .12, 0); F.kasten(H, (.36, .5, .07), (0, 0, -.04), fase=.022); b.kasten(M, (.26, .5, .4), (s * .86, -.77, -.43), fase=.02); F.kasten(P_, (.31, .44, .012), (0, 0, 0), fase=.004); F.kasten(T, (.3, .006, .003), (0, .205, .007), fase=0)
        F.tasten(4, -.1, -.1, .045, [M, 'leucht_bernstein', M, 'leucht_anzeige']); F.dreh(.1, -.1); F.text('SCHUB' if s > 0 else 'STEUERN', .016, (0, -.15, .007))
    knueppel(b, -.86, -.45, -.42, -1); schub(b, .86, -.455, -.44)
    # Dachkonsole schwebt an zwei Armen unter der mittleren Rippe
    F = Feld(b, (0, .64, -1.34), .62, 0); F.kasten(H, (.72, .15, .06), (0, 0, -.035), fase=.022); F.kasten(D, (.66, .118, .012), (0, 0, 0), fase=.004); F.tasten(7, -.29, .02, .04, [M, 'leucht_anzeige', M, M, 'leucht_gruen', M, M]); F.schutz(.04, .008); F.schutz(.095, .008); [F.kipp(.15 + i * .03, .012, i % 2 == 0) for i in range(3)]; F.dreh(.28, .012); F.text('FAHRWERK   LICHT   BLASLOCH   ANDOCKEN', .012, (0, -.036, .007))
    for s in (-1, 1): b.stab(D, (s * .32, .68, -1.4), tuple(q(4 if s < 0 else 5, 24.0, .2) * 1.0), .022, 10)
    # Becher und ein kleiner Wal auf dem Pult
    C = Feld(b, (1.06, -.262, -1.08), -math.pi / 2, 0); C.rund(P_, .036, .04, .085, seg=20, fase=.004); C.rund(H, .0375, .0385, .02, (0, 0, -.012), seg=20, fase=0); C.rund(D, .035, .035, .002, (0, 0, .0425), seg=20, fase=0)
    for g, p in (((.034, .01, .012), (.05, 0, .022)), ((.034, .01, .012), (.05, 0, -.018)), ((.01, .01, .05), (.066, 0, .002))): C.kasten(P_, g, p, fase=.003)
    K = Feld(b, (-1.06, -.262, -1.08), 0, .55)
    for i, (r, z, dy) in enumerate(((.03, .07, 0), (.036, .045, .002), (.037, .018, .003), (.032, -.01, .002), (.024, -.036, .002), (.014, -.06, .006), (.009, -.08, .012))): K.rund(P_, r * .92, r, .032, (0, .012 + dy, z), (0, 0, 0), 14, .008)
    K.kasten(H, (.05, .014, .085), (0, -.014, .035), fase=.006); K.kasten(P_, (.075, .007, .024), (0, .028, -.098), (.2, 0, 0), fase=.003)
    for s in (-1, 1): K.kasten(P_, (.05, .006, .024), (s * .05, -.004, .022), (0, s * .5, -s * .35), fase=.003); K.rund(D, .003, .003, .003, (s * .034, .012, .058), (0, math.pi / 2, 0), 8, 0)

ALLE = {'cp-k1': cp_k1, 'cp-b1': cp_b1, 'cp-mf40': cp_mf40, 'cp-l3': cp_l3, 'cp-s8': cp_s8, 'cp-w56': cp_w56}
if __name__ == '__main__':
    ziel = sys.argv[sys.argv.index('--') + 1]; nur = os.environ.get('NUR')
    for name, bauen in ALLE.items():
        if nur and nur != name: continue
        B.leeren(); b, bug = B.Bau('INNEN'), B.Bau('BUG'); bauen(b, bug); obs = []; name != 'cp-w56' and fussraum(b)          # BUG getrennt: der Eigenbau zeigt ihn nicht
        for t, kachel, weit in ((b, .5, .22), (bug, 2.0, 1.2)):
            if not t.bm: continue
            ob = t.fertig(); B.uv_wie_spiel(ob, kachel); B.ao_backen(ob, proben=int(os.environ.get('AO_PROBEN', '48')), abstand=weit); obs.append(ob)
        print('DREIECKE', name, [B.dreiecke(o) for o in obs], 'MATERIALIEN', [len(o.data.materials) for o in obs]); B.exportieren(os.path.abspath(os.path.join(ziel, name + '.glb')), obs)
