# Quellen der Texturen

- `erde-*.jpg`, `mond.jpg`: Erd- und Mondbilder aus den Beispielen von three.js (https://github.com/mrdoob/three.js, MIT-Lizenz),
  ursprünglich NASA Visible Earth / Blue Marble (gemeinfrei). Für das Spiel ins JPG-Format umgewandelt.
- Die Grundtexturen (`metall`, `lack`, `folie`, `solar`, `kabel`, `haut`, `kuehler`, `netz`, `warn` u. a.) erzeugt `erzeugen.py` selbst.
- Eigene Texturen je Raum und Objektart erzeugt `erzeugen_vielfalt.py` selbst (nahtlos kachelbar, je Farbe, Normalen, Verdeckung/Rauheit/Metall):
  Wände `w-*` (Schleuse, Gang, Atrium, Lochblech, Rost, Schauraum, Akustik, Holz, Stoff, Hangar, Laminat, Fliesen, Beton, Werkstatt),
  Böden `b-*` (Riffelblech, Gummi, Werkstattestrich, Epoxid, Teppich, Holzdeck, Laminat, Vinyl, Med-Boden, Beton, Stahl, Terrazzo),
  Decke `d-platten`, Objekte `holz`, `stoff`, `leder`, `gummi`, `robolack`, `moebellack`, `werkzeug`, `wrack`, `rumpf-b1`, `rumpf-mf40`, `bauteil`, `mli`.
  Aufruf: `python3 erzeugen_vielfalt.py [name …]` (numpy, Pillow, OpenCV).

Programmbausteine in `Astro/vendor/` stammen aus three.js r160 (MIT-Lizenz), nur die Importpfade sind angepasst.
