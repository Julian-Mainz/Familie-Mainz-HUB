# Astro räumt auf – Station innen, Geräte und Möbel (Teil 4, Schritt T4-7)
# Aufruf: blender -b -P Astro/werkstatt/innen.py -- Astro/modelle        (NUR=m-terminal,… baut nur diese)
# Jedes Möbel liegt im Rahmen wie in js/kern/moebel.js: Mitte x = 0, Rückseite an der Wand bei z = 0, Vorderseite +z, Boden y = 0.
# Maße nach dem bisherigen Code-Möbel, damit Kollision, Bildschirme und Laufwege gleich bleiben. Die Bildschirme mit Text
# bleiben im Spiel aus dem Code (sie werden bemalt und bewegt); die Modelle lassen davor Platz.
# Teile, die das Spiel je nach Breite mehrfach setzt (js/kern/moebel-glb.js):
#   m-terminal  TERMINAL                         Wand-Terminal und ASOP (1,0 m)
#   m-konsole   KONSOLE (2,2 m, wird in x gestreckt), RAHMEN (Bildschirmrahmen 1,0 m, je Bildschirm gestreckt)
#   m-theke     THEKE (Abschnitt 1,6 m), THEKE_ENDE_L / _R (Endkappen bei x = 0, nach außen)
#   m-werkbank  WERKBANK (Abschnitt 1,6 m), WERKBANK_ENDE_L / _R (links Werkzeugkasten, rechts Schraubstock)
#   m-reaktor   REAKTOR (Radius 2,2 m, Höhe 7 m; das Spiel skaliert auf radius/hoehe)
#   m-akku      AKKU (Akkuschrank 2,4 × 2,4 × 0,8 m)
#   m-tank      TANK (Wassertank, Radius 1,4 m, Höhe 4 m, Mitte bei z = 1,65)
#   m-ofen      OFEN (Schmelzofen 4,6 × 3,4 × 2,2 m)
# Materialnamen: i_<name> = Spiel-Material <name> aus js/kern/material.js (oder je Möbel festgelegt, z. B. i_korpus = Farbe des Stücks),
# leucht_<name> = Leuchtteil (Farbe je Möbel in moebel-glb.js). Wenige Materialien je Möbel = wenige Zeichenaufrufe.
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bausteine as B

ordner = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
PI = math.pi
AX_X, AX_Y = (0, PI / 2, 0), (-PI / 2, 0, 0)          # lokale +z-Achse zeigt nach +x bzw. +y

# Vorschaufarben in Blender (im Spiel ersetzt durch die Spiel-Materialien)
B.MATERIALIEN.update({
    'i_panzer':  ((0.80, 0.80, 0.77), 0.45, 0.25, None, 0),
    'i_dunkel':  ((0.06, 0.07, 0.08), 0.55, 0.70, None, 0),
    'i_rahmen':  ((0.03, 0.035, 0.04), 0.55, 0.80, None, 0),
    'i_metall':  ((0.55, 0.56, 0.58), 0.30, 1.00, None, 0),
    'i_warn':    ((0.80, 0.60, 0.10), 0.55, 0.10, None, 0),
    'i_gelb':    ((0.83, 0.62, 0.05), 0.40, 0.10, None, 0),
    'i_korpus':  ((0.60, 0.62, 0.64), 0.45, 0.20, None, 0),
    'i_holz':    ((0.45, 0.30, 0.18), 0.60, 0.00, None, 0),
    'i_weiss':   ((0.85, 0.86, 0.88), 0.40, 0.10, None, 0),
    'i_blau':    ((0.12, 0.27, 0.55), 0.40, 0.10, None, 0),
    'i_rohr':    ((0.40, 0.42, 0.45), 0.35, 0.90, None, 0),
    'leucht_bernstein': ((0, 0, 0), 1.0, 0.0, (1.0, 0.62, 0.15), 2.5),
    'leucht_anzeige':   ((0, 0, 0), 1.0, 0.0, (0.35, 0.75, 1.0), 1.6),
    'leucht_kante':     ((0, 0, 0), 1.0, 0.0, (0.22, 0.74, 0.97), 1.6),
    'leucht_gruen':     ((0, 0, 0), 1.0, 0.0, (0.13, 0.77, 0.37), 2.6),
    'leucht_glut':      ((0, 0, 0), 1.0, 0.0, (0.40, 0.91, 0.98), 2.8),
    'leucht_pegel':     ((0, 0, 0), 1.0, 0.0, (0.22, 0.74, 0.97), 1.6),
})

def lamellen(b, mat, mitte, breite, hoehe, n, z, tiefe=0.015):
    """Lüftungsschlitze auf einer Vorderseite (Normale +z)."""
    x, y = mitte
    b.kasten(mat, (breite + 0.04, hoehe + 0.04, 0.008), (x, y, z), fase=0)
    for i in range(n):
        yy = y - hoehe / 2 + (i + 0.5) * hoehe / n
        b.kasten(mat, (breite, hoehe / n * 0.45, tiefe), (x, yy, z + 0.006), (-0.5, 0, 0), fase=0)

def bolzenkranz(b, mat, r, y, n, gr=0.05, z0=0.0):
    for i in range(n):
        a = 2 * PI * i / n
        b.kasten(mat, (gr, gr * 0.7, gr), (math.cos(a) * r, y, z0 + math.sin(a) * r), (0, -a, 0), fase=0.008)

# ---------------- Terminal (auch ASOP) ----------------
# Code: Sockel 1,0 × 1,0 × 0,45, Pult y 1,05, Bildschirmgehäuse y 1,2 … 2,0 (z 0 … 0,12), Bildschirm 0,82 × 0,56 bei z 0,137, Leuchtleiste y 2,05
def terminal(b):
    b.kasten('i_panzer', (0.96, 0.92, 0.40), (0, 0.56, 0.20), fase=0.03)                      # Sockel
    b.kasten('i_dunkel', (0.90, 0.10, 0.34), (0, 0.05, 0.17), fase=0.01)                      # Fußleiste zurückgesetzt
    for sx in (-1, 1):
        b.kasten('i_panzer', (0.43, 0.66, 0.03), (sx * 0.225, 0.56, 0.41), fase=0.012)        # zwei Wartungsklappen
        b.kasten('i_dunkel', (0.03, 0.14, 0.03), (sx * 0.05, 0.62, 0.435), fase=0.008)         # Griffmulden
    lamellen(b, 'i_dunkel', (0, 0.22), 0.7, 0.12, 4, 0.40)
    # Pult: schräge Platte mit Tastenfeld und Handballenauflage
    b.kasten('i_dunkel', (0.98, 0.06, 0.42), (0, 1.03, 0.27), (-0.3, 0, 0), fase=0.02)
    b.kasten('i_panzer', (0.98, 0.08, 0.06), (0, 0.99, 0.47), (-0.3, 0, 0), fase=0.02)
    for r in range(3):
        for c in range(10):
            x = -0.34 + c * 0.065; zz = 0.20 + r * 0.075; y = 1.03 + 0.03 + (0.27 - zz) * math.tan(0.3)
            b.kasten('i_panzer', (0.05, 0.018, 0.05), (x, y + 0.012, zz), (-0.3, 0, 0), fase=0.006)
    b.kugel('i_dunkel', 0.035, (0.36, 1.08, 0.3))                                             # Rollkugel
    b.kasten('leucht_bernstein', (0.05, 0.012, 0.02), (0.36, 1.06, 0.40), (-0.3, 0, 0), fase=0)
    # Hals zwischen Sockel und Gehäuse
    for sx in (-1, 1): b.kasten('i_dunkel', (0.06, 0.25, 0.10), (sx * 0.42, 1.14, 0.06), fase=0.01)
    b.kasten('i_dunkel', (0.84, 0.24, 0.04), (0, 1.12, 0.02), fase=0.01)                      # Rückwand im Hals
    lamellen(b, 'i_dunkel', (0, 1.12), 0.6, 0.12, 3, 0.04)
    # Bildschirmgehäuse mit Rahmen
    b.kasten('i_panzer', (1.0, 0.80, 0.10), (0, 1.60, 0.05), fase=0.025)
    b.kasten('i_dunkel', (0.86, 0.60, 0.02), (0, 1.60, 0.115), fase=0)                         # dunkler Grund hinter dem Bild
    for y in (1.285, 1.915): b.kasten('i_dunkel', (0.92, 0.04, 0.025), (0, y, 0.112), fase=0.006)
    for x in (-0.445, 0.445): b.kasten('i_dunkel', (0.03, 0.66, 0.025), (x, 1.60, 0.112), fase=0.006)
    for sx in (-1, 1):
        b.kasten('i_dunkel', (0.035, 0.6, 0.05), (sx * 0.52, 1.6, 0.06), fase=0.01)           # seitliche Schienen
        for y in (1.35, 1.85): b.zylinder('i_dunkel', 0.012, 0.012, 0.03, (sx * 0.52, y, 0.095), seg=8)
    b.kasten('i_dunkel', (0.62, 0.04, 0.10), (0, 2.02, 0.05), fase=0.01)                      # Lampenträger
    b.kasten('leucht_bernstein', (0.5, 0.05, 0.03), (0, 2.05, 0.08), fase=0)

# ---------------- Konsole ----------------
# Code (breite 2,2): Korpus 0,75 hoch, 0,7 tief; Deckplatte y 0,78 (0,85 tief); Pult y 0,88; Bildschirme y 1,25 bei z 0,12 … 0,147
def konsole(b):
    W = 2.2
    b.kasten('i_korpus', (W - 0.08, 0.70, 0.64), (0, 0.40, 0.34), fase=0.03)
    b.kasten('i_rahmen', (W - 0.12, 0.08, 0.56), (0, 0.04, 0.32), fase=0)                     # Sockel zurückgesetzt
    n = 3
    for i in range(n):                                                                         # Türen mit Fugen
        x = -W / 2 + 0.04 + (i + 0.5) * (W - 0.08) / n
        b.kasten('i_korpus', ((W - 0.08) / n - 0.03, 0.52, 0.03), (x, 0.44, 0.665), fase=0.012)
        b.kasten('i_rahmen', (0.16, 0.025, 0.02), (x, 0.64, 0.685), fase=0.005)
    for sx in (-1, 1): b.kasten('i_rahmen', (0.05, 0.80, 0.86), (sx * (W / 2 + 0.0), 0.40, 0.43), fase=0.015)   # Seitenwangen
    b.kasten('i_rahmen', (W + 0.1, 0.05, 0.80), (0, 0.78, 0.40), fase=0.015)                  # Deckplatte
    b.zylinder('i_rahmen', 0.035, 0.035, W + 0.1, (0, 0.77, 0.81), AX_X, seg=12)              # runde Vorderkante
    b.kasten('i_dunkel', (W - 0.02, 0.05, 0.45), (0, 0.88, 0.48), (-0.35, 0, 0), fase=0.015)  # Pult
    for r in range(2):                                                                         # Tasten und Leuchttasten
        for c in range(16):
            x = -W / 2 + 0.25 + c * (W - 0.5) / 15; zz = 0.45 + r * 0.1; y = 0.88 + 0.03 + (0.48 - zz) * math.tan(0.35)
            m = 'leucht_anzeige' if (c + r) % 5 == 0 else 'i_rahmen'
            b.kasten(m, (0.07, 0.02, 0.06), (x, y + 0.008, zz), (-0.35, 0, 0), fase=0.006)
    b.kasten('leucht_anzeige', (W - 0.3, 0.015, 0.02), (0, 0.80, 0.80), fase=0)               # Lichtkante vorn
    b.kasten('i_rahmen', (W - 0.1, 0.10, 0.10), (0, 0.96, 0.06), fase=0.02)                   # Träger der Bildschirme
    b.kasten('i_dunkel', (W - 0.3, 0.012, 0.012), (0, 0.15, 0.68), fase=0)

def rahmen(b):
    # Bildschirmrahmen, 1,0 breit (im Spiel auf die Bildschirmbreite gestreckt), Mitte y 1,25, Bild bei z 0,147
    b.kasten('i_dunkel', (1.0, 0.50, 0.04), (0, 1.25, 0.115), fase=0.012)
    for y in (1.015, 1.485): b.kasten('i_rahmen', (1.0, 0.03, 0.012), (0, y, 0.139), fase=0)
    for x in (-0.485, 0.485): b.kasten('i_rahmen', (0.03, 0.47, 0.012), (x, 1.25, 0.139), fase=0)
    b.kasten('i_rahmen', (0.24, 0.10, 0.06), (0, 1.0, 0.07), fase=0.01)                       # Halter
    b.kasten('leucht_anzeige', (0.05, 0.01, 0.01), (0.4, 1.012, 0.146), fase=0)

# ---------------- Theke ----------------
# Code: Körper 1,02 hoch, 0,9 tief; Platte y 1,03 … 1,1, z −0,05 … 1,05; Warnsockel vorn y 0,1; Lichtleiste y 0,26
SEG = 1.6
def theke(b):
    L = SEG
    b.kasten('i_korpus', (L, 1.0, 0.84), (0, 0.52, 0.42), fase=0)
    b.kasten('i_rahmen', (L, 0.18, 0.04), (0, 0.10, 0.86), fase=0)                            # Sockel-Rücksprung
    b.kasten('i_warn', (L, 0.12, 0.02), (0, 0.10, 0.885), fase=0)                             # Warnstreifen
    b.kasten('leucht_kante', (L, 0.025, 0.03), (0, 0.255, 0.88), fase=0)                      # Lichtleiste
    b.kasten('i_rahmen', (L, 0.05, 0.05), (0, 0.295, 0.865), fase=0)
    b.kasten('i_korpus', (L - 0.12, 0.66, 0.04), (0, 0.66, 0.86), fase=0.015)                 # Paneel
    b.kasten('i_rahmen', (L - 0.40, 0.035, 0.012), (0, 0.80, 0.885), fase=0)                  # Zierfuge
    for sx in (-1, 1): b.kasten('i_rahmen', (0.06, 0.74, 0.05), (sx * (L / 2 - 0.03), 0.66, 0.86), fase=0.01)   # Lisenen
    lamellen(b, 'i_rahmen', (0, 0.47), L - 0.6, 0.12, 4, 0.88)
    b.kasten('i_metall', (L, 0.06, 1.1), (0, 1.065, 0.50), fase=0)                            # Metallplatte
    b.zylinder('i_metall', 0.03, 0.03, L, (0, 1.065, 1.05), AX_X, seg=12, deckel=False)       # runde Vorderkante
    b.kasten('i_rahmen', (L, 0.02, 1.0), (0, 1.025, 0.48), fase=0)

def theke_ende(b, s):
    # Endkappe bei x = 0, ragt nach außen (s = −1 links, +1 rechts) um 0,06
    b.kasten('i_rahmen', (0.06, 1.04, 1.0), (s * 0.03, 0.52, 0.48), fase=0.015)
    b.kasten('i_metall', (0.07, 0.065, 1.12), (s * 0.035, 1.067, 0.50), fase=0.012)
    b.kasten('i_warn', (0.062, 0.12, 0.6), (s * 0.031, 0.10, 0.5), fase=0)

# ---------------- Werkbank ----------------
# gleiche Maße wie die Theke (Platte bis z 1,05), Schubladenblöcke, Holzplatte, Werkzeug
def werkbank(b):
    L = SEG
    b.kasten('i_korpus', (L - 0.04, 0.86, 0.80), (0, 0.53, 0.42), fase=0.02)                   # Schubladenblock
    b.kasten('i_rahmen', (L - 0.12, 0.10, 0.70), (0, 0.05, 0.38), fase=0)                      # Sockel
    for r in range(4):
        h = 0.19; y = 0.19 + r * 0.205
        for sx in (-1, 1):
            x = sx * (L / 4 - 0.005)
            b.kasten('i_korpus', (L / 2 - 0.06, h, 0.03), (x, y, 0.835), fase=0.01)
            b.kasten('i_metall', (0.32, 0.025, 0.03), (x, y + 0.05, 0.86), fase=0.006)        # Griffleiste
            b.kasten('i_rahmen', (0.08, 0.035, 0.006), (x - 0.25, y + 0.05, 0.852), fase=0)   # Schildchen
    b.kasten('i_holz', (L, 0.07, 1.1), (0, 1.065, 0.50), fase=0)                           # Holzplatte
    b.kasten('i_metall', (L, 0.05, 0.02), (0, 1.06, 1.055), fase=0)                            # Kantenschutz
    b.kasten('i_rahmen', (L, 0.06, 0.12), (0, 0.98, 0.06), fase=0)

def werkbank_ende(b, s):
    b.kasten('i_rahmen', (0.06, 1.04, 0.96), (s * 0.03, 0.52, 0.48), fase=0.015)               # Seitenwange
    b.kasten('i_metall', (0.07, 0.075, 1.12), (s * 0.035, 1.067, 0.50), fase=0.012)
    if s > 0:   # Schraubstock vorn rechts auf der Platte
        x = -0.45; y = 1.10
        b.kasten('i_gelb', (0.30, 0.08, 0.34), (x, y + 0.04, 0.80), fase=0.015)                # Grundkörper
        b.kasten('i_gelb', (0.24, 0.14, 0.10), (x, y + 0.15, 0.70), fase=0.015)                # feste Backe
        b.kasten('i_gelb', (0.24, 0.14, 0.10), (x, y + 0.15, 0.92), fase=0.015)                # bewegliche Backe
        for z in (0.756, 0.864): b.kasten('i_metall', (0.22, 0.10, 0.012), (x, y + 0.17, z), fase=0)
        b.zylinder('i_metall', 0.018, 0.018, 0.22, (x, y + 0.13, 1.03), seg=10)               # Spindel
        b.zylinder('i_metall', 0.01, 0.01, 0.24, (x, y + 0.13, 1.14), AX_X, seg=8)            # Knebel
        for sx in (-1, 1): b.kugel('i_rahmen', 0.02, (x + sx * 0.12, y + 0.13, 1.14))
    else:       # Werkzeugkasten und Bohrmaschine hinten links
        x = 0.45; y = 1.10
        b.kasten('i_gelb', (0.52, 0.22, 0.28), (x, y + 0.11, 0.30), fase=0.02)
        b.kasten('i_rahmen', (0.53, 0.02, 0.285), (x, y + 0.15, 0.30), fase=0)
        b.stab('i_rahmen', (x - 0.16, y + 0.22, 0.30), (x - 0.16, y + 0.30, 0.30), 0.012)
        b.stab('i_rahmen', (x + 0.16, y + 0.22, 0.30), (x + 0.16, y + 0.30, 0.30), 0.012)
        b.stab('i_rahmen', (x - 0.16, y + 0.30, 0.30), (x + 0.16, y + 0.30, 0.30), 0.015)
        b.kasten('i_dunkel', (0.08, 0.16, 0.2), (x + 0.05, y + 0.08, 0.72), fase=0.02)        # Akkubohrer
        b.kasten('i_gelb', (0.09, 0.07, 0.09), (x + 0.05, y + 0.035, 0.72), fase=0.01)
        b.zylinder('i_metall', 0.008, 0.008, 0.12, (x + 0.05, y + 0.12, 0.87), seg=6)

# ---------------- Reaktor ----------------
# Code (radius 2,2, hoehe 7): Sockel r 3,1 … 3,3 bis y 0,5, Druckbehälter r 2,2 bis y 5,9, Sichtringe y 1,6 / 3,7 / 5,8, Kuppel ab y 5,9, Stutzen bis y 8,3
def reaktor(b):
    r, H = 2.2, 7.0
    b.drehkoerper('i_dunkel', [(0.01, 0.0), (r + 1.1, 0.0), (r + 1.1, 0.30), (r + 0.95, 0.42), (r + 0.95, 0.5), (0.01, 0.5)], rot=AX_Y, seg=48)
    b.ring('i_warn', r + 1.05, 0.05, (0, 0.44, 0), AX_Y, seg=48, segr=6)
    bolzenkranz(b, 'i_dunkel', r + 0.8, 0.53, 24, 0.07)
    # Druckbehälter mit Plattenfugen
    prof = [(r, 0.5)]
    for k in range(5):
        y0 = 0.5 + k * (H - 1.6) / 5; y1 = y0 + (H - 1.6) / 5
        prof += [(r, y0 + 0.02), (r - 0.015, y0 + 0.03), (r - 0.015, y0 + 0.05), (r, y0 + 0.06), (r, y1 - 0.02)]
    prof.append((r, H - 1.1))
    b.drehkoerper('i_metallR', [(a, c) for a, c in prof], rot=AX_Y, seg=56)
    for i in range(3):
        y = 1.6 + i * (H - 2.8) / 2
        b.drehkoerper('leucht_glut', [(r + 0.04, y - 0.17), (r + 0.04, y + 0.17)], rot=AX_Y, seg=56)
        for dy in (-0.24, 0.24):
            b.drehkoerper('i_dunkel', [(r - 0.01, y + dy - 0.05), (r + 0.14, y + dy - 0.05), (r + 0.14, y + dy + 0.05), (r - 0.01, y + dy + 0.05)], rot=AX_Y, seg=56)
            bolzenkranz(b, 'i_dunkel', r + 0.12, y + dy + (0.07 if dy > 0 else -0.07), 18, 0.045)
        for k in range(8):                                                                    # Halteklammern über dem Glühband
            a = 2 * PI * (k + 0.5) / 8
            b.kasten('i_dunkel', (0.10, 0.44, 0.06), (math.cos(a) * (r + 0.09), y, math.sin(a) * (r + 0.09)), (0, -a + PI / 2, 0), fase=0.01)
    # Kuppel, Ring und Stutzen
    kp = [(r * math.cos(t * PI / 2 / 12), H - 1.1 + r * 0.8 * math.sin(t * PI / 2 / 12)) for t in range(13)]
    kp[-1] = (0.01, kp[-1][1])
    b.drehkoerper('i_metallR', kp, rot=AX_Y, seg=56)
    b.drehkoerper('i_dunkel', [(r - 0.01, H - 1.18), (r + 0.1, H - 1.18), (r + 0.1, H - 1.02), (r - 0.01, H - 1.02)], rot=AX_Y, seg=56)
    bolzenkranz(b, 'i_dunkel', r + 0.08, H - 0.98, 24, 0.05)
    b.drehkoerper('i_dunkel', [(0.5, H + 0.6), (0.5, H + 0.72), (0.36, H + 0.72), (0.36, H + 1.3), (0.44, H + 1.3), (0.44, H + 1.4), (0.01, H + 1.4)], rot=AX_Y, seg=24)
    b.drehkoerper('i_warn', [(0.37, H + 0.9), (0.37, H + 1.05)], rot=AX_Y, seg=24)
    # Kühlleitungen: vom Sockel senkrecht hoch, dann in die Kuppel
    for i in range(4):
        a = i * PI / 2 + PI / 4; c, s = math.cos(a), math.sin(a); R = r + 0.45
        b.stab('i_rohr', (c * R, 0.5, s * R), (c * R, H - 1.5, s * R), 0.16, 14)
        b.stab('i_rohr', (c * R, H - 1.5, s * R), (c * (r - 0.2), H - 0.45, s * (r - 0.2)), 0.16, 14)
        b.kugel('i_rohr', 0.16, (c * R, H - 1.5, s * R), seg=14)
        for y in (1.2, H * 0.5, H - 1.9):
            b.drehkoerper('i_gelb', [(0.205, -0.07), (0.205, 0.07)], pos=(c * R, y, s * R), rot=AX_Y, seg=14)
        b.kasten('i_dunkel', (0.4, 0.3, 0.34), (c * R, 0.65, s * R), (0, -a, 0), fase=0.03)  # Fußflansch
    # Wartungsleiter an der Vorderseite (+z)
    for sx in (-1, 1): b.stab('i_gelb', (sx * 0.25, 0.5, r + 0.28), (sx * 0.25, H - 1.3, r + 0.28), 0.03, 8)
    for k in range(int((H - 2.0) / 0.35)):
        y = 0.8 + k * 0.35
        b.stab('i_gelb', (-0.25, y, r + 0.28), (0.25, y, r + 0.28), 0.02, 6)
    for y in (1.0, H - 1.6):
        for sx in (-1, 1): b.stab('i_gelb', (sx * 0.25, y, r - 0.01), (sx * 0.25, y, r + 0.28), 0.025, 6)

# ---------------- Akkuschrank ----------------
# Code: 2,4 × 2,4 × 0,8; Bildschirm 0,8 × 0,45 bei x 0,6, y 1,9, z 0,812; Ladeleisten x −0,75, y 0,5 + 0,45 i, z 0,81
def akku(b):
    W, H, T = 2.4, 2.4, 0.8
    b.kasten('i_gehaeuse', (W - 0.04, H - 0.1, T - 0.04), (0, H / 2 + 0.04, T / 2 - 0.02), fase=0.04)
    b.kasten('i_warn', (W + 0.04, 0.08, T + 0.04), (0, 0.04, T / 2), fase=0.01)
    for i in range(3):                                                                         # drei Türen
        x = -W / 2 + 0.02 + (i + 0.5) * (W - 0.04) / 3; w = (W - 0.04) / 3 - 0.04
        b.kasten('i_gehaeuse', (w, H - 0.36, 0.02), (x, H / 2 + 0.02, T - 0.01), fase=0.01)
        b.kasten('i_dunkel', (0.04, 0.30, 0.03), (x + w / 2 - 0.08, 1.2, T + 0.005), fase=0.008)   # Griff
        if i: lamellen(b, 'i_dunkel', (x, 0.45), w - 0.2, 0.36, 6, T)
    for i in range(4):
        b.kasten('i_dunkel', (0.6, 0.10, 0.012), (-0.75, 0.5 + i * 0.45, T + 0.0), fase=0)    # Fassung der Ladeleiste
        b.kasten('leucht_gruen', (0.5, 0.06, 0.012), (-0.75, 0.5 + i * 0.45, T + 0.006), fase=0)
    b.kasten('i_dunkel', (0.88, 0.53, 0.012), (0.6, 1.9, T + 0.0), fase=0)                     # Rahmen um den Bildschirm
    # Kabelkanal oben zur Wand, Warnschild
    b.kasten('i_dunkel', (W - 0.2, 0.12, 0.3), (0, H + 0.06, 0.2), fase=0.02)
    for x in (-0.8, 0.0, 0.8): b.stab('i_dunkel', (x, H + 0.12, 0.2), (x, H + 0.6, 0.02), 0.04, 8)

# ---------------- Wassertank ----------------
# Code (radius 1,4, hoehe 4): Mitte z = r + 0,25; Körper y 0,3 … 3,7, blaues Band y 2,4, Kuppel, Rohre y 1,4 und 3,2, Pegelanzeige bei 45°
def tank(b):
    r, H = 1.4, 4.0; z = r + 0.25
    b.zylinder('i_weiss', r, r, H - 0.6, (0, 0.3 + (H - 0.6) / 2, z), AX_Y, seg=48, deckel=False)
    for y in (0.9, 1.7, 3.1):                                                                  # Schweißnähte
        b.drehkoerper('i_weiss', [(r, y - 0.03), (r + 0.012, y - 0.015), (r + 0.012, y + 0.015), (r, y + 0.03)], pos=(0, 0, z), rot=AX_Y, seg=48)
    b.drehkoerper('i_blau', [(r + 0.03, H * 0.6 - 0.2), (r + 0.03, H * 0.6 + 0.2)], pos=(0, 0, z), rot=AX_Y, seg=48)
    kp = [(r * math.cos(t * PI / 2 / 10), H - 0.3 + r * 0.4 * math.sin(t * PI / 2 / 10)) for t in range(11)]; kp[-1] = (0.01, kp[-1][1])
    b.drehkoerper('i_weiss', kp, pos=(0, 0, z), rot=AX_Y, seg=48)
    b.drehkoerper('i_dunkel', [(r + 0.1, 0.0), (r + 0.15, 0.0), (r + 0.15, 0.3), (r - 0.05, 0.36), (0.01, 0.36)], pos=(0, 0, z), rot=AX_Y, seg=48)
    bolzenkranz(b, 'i_metall', r + 0.12, 0.31, 20, 0.05, z)
    # Mannloch vorn
    b.zylinder('i_dunkel', 0.32, 0.32, 0.08, (0, 1.2, z + r + 0.02), seg=24)
    for i in range(10):
        a = 2 * PI * i / 10
        b.zylinder('i_metall', 0.022, 0.022, 0.04, (math.cos(a) * 0.27, 1.2 + math.sin(a) * 0.27, z + r + 0.07), seg=6)
    b.kasten('i_metall', (0.22, 0.04, 0.04), (0, 1.2, z + r + 0.08), fase=0.01)
    # Leitungen zur Wand mit Flanschen und Ventil
    for y in (H * 0.35, H * 0.8):
        b.zylinder('i_metall', 0.12, 0.12, z - r + 0.2, (0, y, (z - r) / 2), seg=16)
        for zz in (0.04, z - r - 0.02): b.zylinder('i_dunkel', 0.18, 0.18, 0.05, (0, y, zz), seg=16)
    b.drehkoerper('i_blau', [(0.01, 0.0), (0.12, 0.0), (0.12, 0.03), (0.01, 0.03)], pos=(0.0, H * 0.35 + 0.28, 0.12), rot=AX_Y, seg=12)   # Handrad
    b.stab('i_dunkel', (0, H * 0.35 + 0.12, 0.12), (0, H * 0.35 + 0.28, 0.12), 0.02)
    # Pegelanzeige bei 45° (vorn rechts)
    c = math.cos(PI / 4); px, pz = r * 0.72 + c * 0.05, z + r * 0.72 + c * 0.05
    b.kasten('leucht_pegel', (0.06, H * 0.6, 0.06), (r * 0.72 + 0.0, H * 0.45, z + r * 0.72), (0, PI / 4, 0), fase=0)
    for y in (H * 0.15 - 0.02, H * 0.75 + 0.02):
        b.kasten('i_dunkel', (0.12, 0.08, 0.2), (px - 0.03, y, pz - 0.03), (0, PI / 4, 0), fase=0.01)
    # Füße
    for i in range(4):
        a = PI / 4 + i * PI / 2
        b.kasten('i_dunkel', (0.3, 0.12, 0.3), (math.cos(a) * (r + 0.05), 0.06, z + math.sin(a) * (r + 0.05)), (0, -a, 0), fase=0.02)

# ---------------- Schmelzofen ----------------
# Code: Block 4,6 × 2,8 × 2,2; Glut bei x −0,6, y 1,3 (1,4 × 0,7); Trichter x 1,2 oben; Kamin x −1,6; Ausgabe x 1,35 vorn; Bildschirm x 1,3, y 2,1, z 2,211
def ofen(b):
    W, H, T = 4.6, 3.4, 2.2; hb = H - 0.6
    b.kasten('i_ofen', (W - 0.1, hb - 0.2, T - 0.06), (0, 0.25 + (hb - 0.2) / 2, T / 2 - 0.02), fase=0.05)
    b.kasten('i_dunkel', (W + 0.1, 0.25, T + 0.1), (0, 0.12, T / 2), fase=0.02)
    b.kasten('i_dunkel', (W + 0.06, 0.14, T + 0.06), (0, hb + 0.02, T / 2), fase=0.02)       # obere Kante
    for sx in (-1, 1):
        for sz in (0.0, T):
            b.kasten('i_dunkel', (0.16, hb - 0.1, 0.16), (sx * (W / 2 - 0.02), 0.25 + (hb - 0.25) / 2, sz + (0.02 if sz == 0 else -0.02)), fase=0.02)
    # Paneele mit Nieten auf der Vorderseite (frei um Glut und Bildschirm)
    for x0, x1 in ((-2.2, -1.55), (0.35, 0.85), (1.75, 2.2)):
        b.kasten('i_ofen', (x1 - x0 - 0.04, hb - 0.5, 0.03), ((x0 + x1) / 2, 0.3 + (hb - 0.5) / 2 + 0.05, T - 0.005), fase=0.012)
        for y in (0.45, hb - 0.2):
            for x in (x0 + 0.08, x1 - 0.08): b.kugel('i_metall', 0.025, (x, y, T + 0.01), seg=8)
    # Feuertür: dicker Rahmen, Glut, Gitter, Warnbalken
    b.kasten('i_dunkel', (1.7, 0.95, 0.12), (-0.6, 1.3, T - 0.01), fase=0.03)
    b.kasten('leucht_glut', (1.4, 0.7, 0.06), (-0.6, 1.3, T + 0.04), fase=0)
    for k in range(6): b.kasten('i_dunkel', (0.035, 0.7, 0.04), (-1.2 + k * 0.24, 1.3, T + 0.085), fase=0)
    b.kasten('i_warn', (1.8, 0.12, 0.14), (-0.6, 1.84, T + 0.04), fase=0.01)
    for sx in (-1, 1): b.zylinder('i_metall', 0.05, 0.05, 0.9, (-0.6 + sx * 0.9, 1.3, T + 0.07), AX_Y, seg=10)   # Scharniere
    b.kasten('i_dunkel', (1.6, 0.12, 0.5), (-0.6, 0.78, T + 0.2), fase=0.02)                  # Ablage unter der Glut
    # Bildschirmrahmen
    b.kasten('i_dunkel', (0.8, 0.5, 0.02), (1.3, 2.1, T - 0.0), fase=0)
    # Trichter oben (x 1,2) und Kamin (x −1,6)
    b.drehkoerper('i_metall', [(0.25, 0.0), (0.55, 0.8), (0.6, 0.8), (0.6, 0.86), (0.53, 0.86), (0.23, 0.06)], pos=(1.2, hb, T / 2), rot=AX_Y, seg=24)
    b.drehkoerper('i_dunkel', [(0.3, -0.02), (0.3, 0.08)], pos=(1.2, hb, T / 2), rot=AX_Y, seg=24)
    b.drehkoerper('i_dunkel', [(0.18, 0.0), (0.18, 0.95), (0.22, 0.95), (0.22, 1.05), (0.01, 1.05)], pos=(-1.6, hb, T * 0.3), rot=AX_Y, seg=16)
    for y in (0.3, 0.6): b.drehkoerper('i_warn', [(0.19, y), (0.19, y + 0.06)], pos=(-1.6, hb, T * 0.3), rot=AX_Y, seg=16)
    # Ausgabe mit Rutsche und Barren
    b.kasten('i_dunkel', (1.2, 0.5, 0.9), (1.35, 0.55, T + 0.45), fase=0.03)
    b.kasten('i_ofen', (1.1, 0.06, 0.8), (1.35, 0.82, T + 0.45), fase=0.01)
    b.kasten('i_dunkel', (0.9, 0.06, 0.5), (1.35, 1.05, T + 0.15), (0.6, 0, 0), fase=0.01)
    for i in range(3):
        b.kasten('i_metall', (0.3, 0.12, 0.6), (1.0 + i * 0.35, 0.91, T + 0.45), fase=0.02)
    # Leitungen an der Seite
    for y in (0.8, 1.4):
        b.stab('i_metall', (W / 2 + 0.08, y, 0.1), (W / 2 + 0.08, y, T - 0.3), 0.06, 10)
        b.stab('i_metall', (W / 2 - 0.05, y, T - 0.3), (W / 2 + 0.08, y, T - 0.3), 0.06, 10)

B.MATERIALIEN.update({
    'i_metallR':  ((0.54, 0.57, 0.60), 0.30, 1.00, None, 0),
    'i_gehaeuse': ((0.23, 0.25, 0.28), 0.40, 0.90, None, 0),
    'i_ofen':     ((0.29, 0.31, 0.34), 0.40, 0.90, None, 0),
})

TEILE = [('m-terminal', [('TERMINAL', terminal)], 0.5),
         ('m-konsole', [('KONSOLE', konsole), ('RAHMEN', rahmen)], 0.5),
         ('m-theke', [('THEKE', theke), ('THEKE_ENDE_L', lambda b: theke_ende(b, -1)), ('THEKE_ENDE_R', lambda b: theke_ende(b, 1))], 0.5),
         ('m-werkbank', [('WERKBANK', werkbank), ('WERKBANK_ENDE_L', lambda b: werkbank_ende(b, -1)), ('WERKBANK_ENDE_R', lambda b: werkbank_ende(b, 1))], 0.5),
         ('m-reaktor', [('REAKTOR', reaktor)], 1.0),
         ('m-akku', [('AKKU', akku)], 0.5),
         ('m-tank', [('TANK', tank)], 0.8),
         ('m-ofen', [('OFEN', ofen)], 0.8)]
nur = os.environ.get('NUR')
B.leeren()
for datei, teile, abstand in TEILE:
    if nur and datei not in nur.split(','): continue
    objekte = []
    for name, fn in teile:
        l0, l1, l2 = B.stufen_bauen(name, fn, abstand=abstand, proben=int(os.environ.get('AO_PROBEN', '32')))
        print('DREIECKE', datei, name, B.dreiecke(l0), B.dreiecke(l1), B.dreiecke(l2), 'MATERIALIEN', len(l0.data.materials))
        objekte += [l0, l1, l2]
    B.exportieren(os.path.join(os.path.abspath(ordner), datei + '.glb'), objekte)
    B.leeren()
print('FERTIG')
