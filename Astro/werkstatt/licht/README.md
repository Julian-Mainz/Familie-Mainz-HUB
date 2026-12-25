# Lichtgitter für Depot-01

Hier wird das Licht der Station vorausgerechnet. Das Spiel liest nur das Ergebnis (`licht/depot-innen`, `licht/depot-aussen`, gelesen von `js/lichtgitter.js`).

**Neu rechnen, sobald sich Wände, große Möbel, Lampen oder Leuchtstreifen von Depot-01 ändern.** Sonst liegen Schatten und Lichtschein noch an der alten Stelle.

1. Das Spiel in einem Browser öffnen, `export.js` in der Seite ausführen. Es schickt die Dreiecke an `localhost:9444/<name>`, ein kleiner Empfänger speichert sie als `<ordner>/<name>.bin`.
2. `innen.txt`, `aussen.txt` und `sonne.txt` in denselben Ordner legen (Räume: Name, zwei Ecken, Abstand der Punkte in Metern).
3. `g++ -O3 -march=native -ffast-math -std=c++17 -pthread backen.cpp -o backen`
4. `./backen <ordner> innen 48 2 > <ordner>/innen.json` (rund 2 Minuten), danach dasselbe mit `aussen`.
5. `python3 packen.py <ordner> innen ../../licht/depot-innen`, danach `aussen`.

Alles in Innenkoordinaten der Station. Neue Räume brauchen eine Zeile in `innen.txt`.
