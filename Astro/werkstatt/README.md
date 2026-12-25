# Modell-Werkstatt (Teil 4)

Hier entstehen die detaillierten 3D-Modelle des Spiels als Bauskripte für Blender. Jedes Skript baut ein Modell komplett aus Code
(Rumpf aus Querschnitten, Fasen, Paneelfugen, Kleinteile, Schriftzüge), rechnet die Schatten in Fugen und Ecken in die Eckfarben
und speichert eine `.glb` mit drei Detailstufen in `Astro/modelle/`. Keine fremden Modelle, keine KI.

## Bauen

```
sudo apt-get install blender python3-numpy      # einmalig (Blender 4.0)
blender -b -P Astro/werkstatt/k1.py -- Astro/modelle/k1.glb
```

Das Skript meldet Maße, Dreiecke je Stufe und Anzahl der Materialien. `AO_PROBEN=64` macht die Schatten feiner (Standard 48).

## Regeln

- Spiel-Achsen: Meter, +y oben, +z Bug, Unterkante y = 0. Erst beim Zusammenfügen wird in Blender-Achsen gedreht.
- Drei Detailstufen mit den Namen `<NAME>_LOD0`, `_LOD1` (30 %), `_LOD2` (8 %). Das Spiel steckt sie zu einem `THREE.LOD` zusammen (`LOD_ABSTAND` in js/ships.js).
- Materialnamen bestimmen das Aussehen im Spiel:
  - `rumpf_weiss`, `rumpf_grau`, `lack_gelb`, `lack_orange`, `metall_dunkel`, `metall_blank`, `container_orange`, `warn` → Texturen aus `Astro/tex` (wie die Code-Modelle), dazu die gebackenen Eckfarben
  - `haut_hell`, `haut_mittel`, `haut_dunkel`, `haut_signal` → glatter Lack ohne Textur wie die Außenhaut der Station (`GLATT` in js/ships.js)
  - `leucht_…` → Leuchtteile (Stärke je Art in js/ships.js, `LEUCHT`)
  - `glas_…` → durchsichtiges Glas
  - alles andere bleibt wie in der Datei
- Texturkoordinaten wie im Spiel (`uv_wie_spiel`): Würfelprojektion, 1 Einheit = 2 m.
- Die Maße in `MODELLE` (js/kern/asset.js) sind verbindlich, die Datei wird darauf gebracht. Fehlt die Datei, steht das Code-Modell da.
- Ziel je Schiff: nah höchstens 50.000 Dreiecke (B1: 60.000, MF-40: 70.000), Datei höchstens 3,5 MB (MF-40: 5,5 MB). `tests/tmodelle.cjs` prüft das.

## Dateien

| Datei | Inhalt |
|---|---|
| `bausteine.py` | Bausteine: Kasten mit Fase, Zylinder, Drehkörper, Ring, Stab, Platte, Rumpf aus Querschnitten mit Paneelfugen und Farbflächen, Lüftungsgitter, Luke, Steuerdüsen, Antenne, Schriftzug; Texturkoordinaten, Schatten backen, Detailstufen, Export |
| `schiffbau.py` | Teil 6: moderne Rümpfe. `Form` (weicher Körper aus Querschnitten), `kern`, `platte` (Panzerplatte mit Fuge, Fase, Nähten), `linie`, `aufbau`, `lueftung`, `fluegel`, `maul`, `band` |
| `k1.py` | Kehrfix K1 (12,9 × 8,2 × 4,1 m), Teil 6: eigener Entwurf „Hirschkäfer“. `bug()` steht auch im Cockpit |
| `cockpit.py` | Cockpits von innen (`cp-*.glb`, Aufruf mit Zielordner `Astro/modelle`). Auge im Ursprung, Blick nach −z. Bildschirme zeichnet `js/cockpit.js`, die Zahlen dort und hier müssen gleich sein |
| `b1.py` | Bergungsschlepper B1 (28 × 18,5 × 7,8 m), Teil 6: eigener Entwurf „Krabbe“. `bug()` (Greifarme) steht auch im Cockpit |
| `innenausbau.py` | Baukasten für begehbare Schiffe: Räume aus Querschnitten, Wandfelder, Spanten, Türen, Treppen, Möbel, Schleuse. `licht_backen` rechnet Lampen und Schatten in die Eckfarben |
| `einstieg.py` | Türausschnitt, `LUKE`, `RAMPE` und `KAMMER` im Außenmodell. `js/bord.js` bewegt sie |
| `b1_innen.py`, `mf40_innen.py` | Innenräume (`si-b1.glb`, `si-mf40.glb`). Türen `TUER_<name>_A/_B`, Füllanzeige `WUERFEL_0/_1`. Laufwege, Türen und Geräte stehen mit denselben Zahlen in `js/daten/schiffsraeume.js` |
| `mf40.py` | Müllfrachter MF-40 (56 × 16,4 × 11,2 m), Teil 6: eigener Entwurf „Güterzug“ |
| `nordstern.py` | Teil 12: gemeinsame Bausteine der Nordstern-Werft und ihrer Schiffe (Triebwerksgondel, Panzer, Ringe) |
| `libelle.py`, `libelle_innen.py` | Libelle L3 (17 × 16,9 × 5,3 m) außen (`l3.glb`) und innen (`si-l3.glb`), Cockpit in `cockpit.py` (`cp-l3`) |
| `skorpion.py`, `skorpion_innen.py` | Skorpion S8 (38 × 19,1 × 16 m) außen (`s8.glb`) und innen (`si-s8.glb`), Cockpit in `cockpit.py` (`cp-s8`). Bewegliche Teile `BOHRER`, `SCHERE_A`, `SCHERE_B`, `SPEER`: Die Gelenke (`GELENK`) stehen mit denselben Zahlen unter `bergung` in `js/ships.js`, bewegt werden sie von `js/bergung.js` |
| `wal.py` | Rumpf des nächsten Tierschiffs. Steht als Rohbau in Dock 3 und als kleines Modell in der Halle |
| `werft.py` | Nordstern-Werft: `NUR=A` → `werft.glb` (außen, drei Stufen), `NUR=HB` → `werft-halle.glb` (Kuppelhalle und Biber). Maße für Laufwege und Kollision stehen noch einmal in `js/daten/werft.js` |
| `werftteile.py` | Feine Teile für die Werft: Decksplatten, Roste, Kisten, Wandtafeln, Masten, Tore, Hallenwand, Hallenboden, Tresen, Beete, Bänke, Leuchter. Maßstab: Fugen alle 1 bis 2,5 m, Kleinteile an jeder Fläche, Lichtlinien 2 bis 7 cm breit. |
| `leben.py` | Teil 12: Leben auf der Werft → `werft-leben.glb`: Bibers Lehrlinge in Einzelteilen (`LEHR_*`), ihr Werkzeug (`WZ_*`), Laufkatze, Seil, Haken und Last der Kräne (`KRAN_*`). `js/werftleben.js` setzt sie zusammen; Helm und Latz bekommen ihre Farbe dort |
| `pelikan.py` | Versorgungsfrachter VF-2 „Pelikan“ (25 × 9 × 7 m), Teil 6: eigener Entwurf → `vf2.glb` |
| `bauteile.py` | Teil 6: die 12 Bauteile der Werkstatt für Eigenbauten → `bauteile.glb`. Zelle 2 m, Lichtlinie auf y = 0, `<teil>_LOD0…2`; `js/ships.js` fasst sie zum Schiff zusammen |
| `station.py` | Bauteile der Station außen: Kran, Antenne, Triebwerksblock, Ringknoten, Andockmodul, Ring, Speiche, Solarmast, Abgabeport, Landepad, Lukenring des Lifts, Container (`st-*.glb`, Aufruf mit Zielordner `Astro/modelle`, `NUR=st-kran` baut nur ein Teil) |
| `innen.py` | Geräte und Möbel innen (T4-7): Terminal (auch ASOP), Konsole mit Bildschirmrahmen, Theke und Werkbank aus Abschnitten mit Endkappen, Reaktor, Akkuschrank, Wassertank, Schmelzofen (`m-*.glb`, Aufruf mit Zielordner `Astro/modelle`, `NUR=m-terminal` baut nur ein Teil). Materialien `i_<name>` = Spiel-Material, `leucht_<name>` = Leuchtteil; welches Teil wo steht, sagt `js/kern/moebel-glb.js` |
| `werkzeuge.py` | Teil 10: die neun Werkzeuge in der Hand → `werkzeuge.glb` (`NUR=net,vac` baut nur diese). Zehnfach vergrößert gebaut (1 Einheit = 10 cm), damit die Bausteine der Schiffe passen. Mündung nach −z. `<id>` = fester Körper, `<id>__<teil>` = bewegliches oder leuchtendes Teil mit Drehpunkt; was es tut, steht in `js/werkzeug-glb.js` |
| `hand.py` | Teil 10: Handschuhe in drei Haltungen (`abzug`, `faust`, `kapsel`) und Ärmel → `hand.glb`. Rechte Hand, Griffachse y; wo sie greift, steht in `GRIFFE` in `js/werkzeug-glb.js` |
| `truemmer.py` | Teil 11: Bausteine für Schrott: `haut` (Fläche mit Riss und Loch aus einem Störfeld), Folie, Solarzellen, Schläuche, Kabelbüschel, Fachwerk, `russ`; Farben (`<art>.<farbe>`) und Ruß wandern in die Eckfarben, `packen` verkleinert die Datei |
| `wracks.py` | Teil 11: neun Wrackarten, acht Segmente, Panzerplatte, Netz, Bergungsbake → `wracks.glb` (`NUR=stufe,sat` baut nur diese). Lage und Größe wie die Code-Modelle in `js/wrecks.js`; `js/truemmer.js` setzt sie ein |
| `absturz.py` | Teil 15: Frachter „Kormoran“ in drei begehbaren Stücken (`kr_mitte`, `kr_heck`, `kr_bug`) und neun Teile zum Zerlegen (`kr_t_…`) → `absturz.glb`, drei Funde (`kr_f_…`) → `absturz-funde.glb`. Der Name der Zieldatei entscheidet, was gebaut wird, `NUR=kr_bug` baut nur ein Stück. Die Kollision misst `js/absturz.js` beim Laden selbst, Laufkarten braucht es nicht |
| `rover.py` | Teil 15: Geländerover „Steinbock G6“ mit Fahrerplatz, Rädern und Ladefläche als einzelne Teile → `rover.glb` |
| `posten.py` | Teil 15: Außenposten „Windstille“ mit Innenräumen, Pflanzen in fünf Stufen, Landeplatz, Lieferkiste und Gärtnerin Flora → `posten.glb` |
| `schrott.py` | Teil 11: 16 Kleinteile und vier Schrottballen für die Trümmerfelder → `schrott.glb`. Nah höchstens rund 900 Dreiecke, fern bis 26, ein Material je Form |
| `rammbock.py`, `rammbock_innen.py`, `rammbock_cockpit.py` | Teil 13: Rammbock R40 von Eisenhart Industrie (rund 40 × 15,5 × 11,8 m) → `r40.glb`, `si-r40.glb`, `cp-r40.glb`, Bausteine aus `eisenhart.py`. Bewegliche Teile `TOR_L`/`TOR_R` (Rammkopf), `RAMMLASER`; `KISTE_0`/`KISTE_1` sind Muster, das Spiel stellt sie bis zu 120-mal auf (`js/bohrlaser.js`). Drehpunkte, Kistenplätze und Laufwege stehen mit denselben Zahlen in `js/daten/rammbock.js` |
| `laufkarten.cjs`, `vermessen.js` | Misst aus den fertigen Modellen, wo Astro zu Fuß nicht hinkann (Stationen und Schiffe, 10 cm genau) → `js/daten/laufkarten.js`. Nach jeder Änderung an einem Außenmodell: `node Astro/werkstatt/laufkarten.cjs [name …]` |


## Oberflächen

Alle Materialien mit den Namen `haut_`, `container_`, `boden_`, `stoff_`, `polster`, `gummi` und `blech` bekommen im Spiel ihre Struktur (Paneelfugen, Kratzer, Tränenblech, Gewebe, Leder) aus `js/kern/oberflaeche.js`, berechnet aus der Lage im Modell in Metern. Die Modelle brauchen dafür keine Texturkoordinaten. Welche Struktur ein Name bekommt, steht dort in `WERKSTOFF`; die Bilder erzeugt `tex/erzeugen_flaechen.py`. In begehbaren Schiffen werden die Leuchtflächen `leucht_raum` und `leucht_licht` außerdem zu echten Lampen (`lampenAus`).

Zwei Fallen: Flächen, die in der Halle genau auf y = 0 liegen, flackern mit der Außenhülle (Platten auf 0,025 legen). Bei `I.feld` müssen die Ecken so liegen, dass die Normale nach oben zeigt, sonst wird das Licht zu dunkel gebacken.
