# Wirtschaft – Astro räumt auf

Fahrplan Schritt 6. Alles läuft in Sternmünzen (★). Alle Preise für laufende Kosten und Gebühren stehen in `js/wirtschaft.js`. Die Preise für Ausbau und Sektoren stehen in `js/data.js`.

## Laufende Kosten und Gebühren

| Was | Preis |
|---|---|
| Strom für den Anzug-Akku | 0,15 ★ je Energie; bis 25 % lädt Kowalski gratis (Grundversorgung) |
| Treibstoff, volle Füllung | K1 2.500 ★ · B1 9.000 ★ · MF-40 25.000 ★ (größerer Tank entsprechend mehr); ohne Geld nur teilweise |
| Notruf (Akku leer, Taste N) | 3 % vom Guthaben, mindestens 25 ★, höchstens 8.000 ★ |
| Abschleppen (Tank leer, Taste N) | 1 % vom Schiffspreis, nie mehr als das Guthaben |
| Rucksack-Teleporter | behält 10 % vom Wert ein |

## Schiffe

| Schiff | Preis | Ausbau je Stufe 1 / 2 |
|---|---|---|
| Kehrfix K1 | 200.000 ★ | Tank 8 / 16 %, Laderaum 10 / 20 %, Düse 10 / 20 % vom Schiffspreis |
| Bergungsschlepper B1 | 700.000 ★ | wie oben |
| Müllfrachter MF-40 | 1.200.000 ★ | wie oben |

## Drohnen (ab 1.16)

| Drohne | Aufgabe | Preise |
|---|---|---|
| Sammler D-01 | sammelt Kleinschrott im Einsatzgebiet, auch offline | ab 1.000 ★, je Drohne 20 % mehr, höchstens 30 |
| Greifer D-02 | holt Wracksegmente und Netzpakete zur Station | 15.000 / 40.000 / 100.000 / 250.000 / 600.000 ★ (bis 5) |
| Scout D-03 | markiert Goldbolzen, spürt Sternsplitter auf | 8.000 / 30.000 / 90.000 ★ (bis 3) |

## Selberbauen (ab 1.15)

Bauteile kauft man in der Werkstatt. Bezahlt wird beim Bauen; abgebaute Teile geben die Hälfte zurück.

| Bauteil | Preis | Wirkung |
|---|---|---|
| Cockpit | 25.000 ★ | Pflicht, genau eins |
| Rumpfblock / Rumpfkeil | 600 / 900 ★ | Struktur |
| Triebwerk | 12.000 ★ | Schub: Tempo = 15 + 700 × Triebwerke ÷ Masse (höchstens 95 m/s) |
| Treibstofftank | 5.000 ★ | +90 s Flugzeit (Grundtank 60 s); Tankfüllung 1.000 + 600 ★ je Tank |
| Laderaum | 10.000 ★ | +600 Teile (Grundlast 200) |
| Saugdüse | 20.000 ★ | +40 Teile/s |
| Schneidlaser-Turm | 35.000 ★ | +500 Schaden/s |
| Greifarm | 12.000 ★ | +4 m Greifweite für Pakete und Segmente |
| Solarflügel | 6.000 ★ | −8 % Treibstoff (höchstens −40 %) |
| Scheinwerfer | 800 ★ | Optik |

Die Vorlage „Einfacher Sammler“ kostet 117.900 ★ (69 m/s, 1.400 Teile, 80 Teile/s) und ist am Ende von Sektor 4 bezahlbar. Ein Eigenbau mit den Werten des K1 kostet etwa 94 % des K1-Preises.

## Durchrechnung über alle 8 Sektoren

Ein typischer Spielverlauf (Einkaufsliste `SPIELPLAN` in `js/wirtschaft.js`). Der Test `tests/twirtschaft.mjs` rechnet ihn bei jeder Änderung neu und prüft:

- Jeder Sektor ist bezahlbar, sobald der vorige zur Hälfte sauber ist.
- Eine Freischaltung kostet 5 bis 40 % dessen, was der vorige Sektor eingebracht hat.
- Strom und Treibstoff kosten 0,2 bis 8 % der Einnahmen.
- Die Schiffe kommen zur richtigen Zeit: K1 in Sektor 4 bis 5, B1 in Sektor 5 bis 6, MF-40 in Sektor 6 bis 7.
- Am Ende ist alles kaufbar.
- Jeder Sektor dauert 3 bis 60 Minuten.

| Sektor | frei bei | Teile | Wracks | Strom/Treibstoff | Recycler | Zeit | gekauft |
|---|---|---|---|---|---|---|---|
| 1 Parkbucht am Wertstoffhof | 50 % | 4.070 ★ | 2.345 ★ | 300 ★ (4.7 %) | × 1 | 20 min | 5 Käufe |
| 2 Satelliten-Friedhof | 50 % | 20.146 ★ | 14.294 ★ | 767 ★ (2.2 %) | × 1,25 | 49 min | 8 Käufe |
| 3 Ring der Schrauben | 50 % | 60.541 ★ | 45.568 ★ | 2.723 ★ (2.6 %) | × 1,5 | 46 min | 12 Käufe |
| 4 Kabelsalat-Nebel | 50 % | 158.730 ★ | 123.838 ★ | 8.228 ★ (2.9 %) | × 2 | 27 min | 10 Käufe |
| 5 Raketenstufen-Allee | 50 % | 325.600 ★ | 217.152 ★ | 16.589 ★ (3.1 %) | × 2 | 34 min | 9 Käufe, K1 |
| 6 Panel-Schwarm | 50 % | 885.225 ★ | 518.154 ★ | 16.044 ★ (1.1 %) | × 3 | 22 min | 3 Käufe, B1 |
| 7 Die Große Wolke | 50 % | 1.831.500 ★ | 769.517 ★ | 59.110 ★ (2.3 %) | × 3 | 26 min | 8 Käufe, MF40 |
| 8 Kern des Chaos | – | 3.357.750 ★ | 1.629.518 ★ | 24.538 ★ (0.5 %) | × 4,5 | 6 min | 15 Käufe |

Teilwert im Schnitt 2.03 ★, Einnahmen gesamt 10.403.637 ★, Spielplan 10.818.090 ★, Spielzeit etwa 3.8 h

Die Zeiten sind Schätzungen aus Sammelleistung, Flugwegen, Drohnen und Schiffen. Die Wracks bringen etwa ein Drittel der Einnahmen, der Schrott selbst den Rest.

## Was sich mit 1.14 geändert hat

- Sektoren: Satelliten-Friedhof 500 ★ (vorher 300), Ring der Schrauben 5.000 (2.500), Kabelsalat-Nebel 25.000 (12.000), Raketenstufen-Allee 80.000 (50.000), Panel-Schwarm unverändert 180.000, Große Wolke 450.000 (600.000), Kern des Chaos 900.000 (2.000.000).
- Schiffe: K1 200.000 (250.000), B1 700.000 (1.200.000), MF-40 1.200.000 (5.000.000); Ausbau billiger.
- Drohnen höchstens 30 statt 50, Preise flacher (1.000 ★, je Drohne 20 % mehr). Mehr als 30 Drohnen aus alten Spielständen werden erstattet.
- Drohnen-Ladung, Drohnen-Antrieb, Recycler, Schneidlaser und Sprengladung: obere Stufen günstiger. Rucksack-Teleporter 25.000 (12.000).
- Bergungsprämie für Wracks: 1,2 × Hülle statt 1,8 ×, damit der Schrott die Haupteinnahme bleibt.
