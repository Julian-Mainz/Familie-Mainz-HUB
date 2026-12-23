# Wirtschaft – Astro räumt auf

Fahrplan Schritt 6. Alles läuft in Sternmünzen (★). Alle Preise für laufende Kosten und Gebühren stehen in `js/wirtschaft.js`. Die Preise für den Ausbau stehen in `js/data.js`, die Zonen des Schrottfelds in `js/daten/gebiete.js`.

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
| Sammler D-01 | sammelt Kleinschrott in der Zone, die man bei Hank einteilt, auch offline (halb so schnell, höchstens 8 Stunden) | ab 1.000 ★, je Drohne 17 % mehr, höchstens 30 |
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

Die Vorlage „Einfacher Sammler“ kostet 117.900 ★ (69 m/s, 1.400 Teile, 80 Teile/s) und kostet damit gut die Hälfte vom K1. Ein Eigenbau mit den Werten des K1 kostet etwa 94 % des K1-Preises.

## Das Schrottfeld am Mond (ab 1.67)

| Zone | Teile | Abstand | Wracks | Drohnen-Antrieb ab |
|---|---|---|---|---|
| Rand | 30.000 | 295–445 m | 8 kleine | Stufe 0 |
| Mitte | 45.000 | 465–665 m | 14 mittlere | Stufe 1 |
| Kern | 120.000 (Klumpen zählen doppelt) | 670–910 m | 18 große, darunter Funksatelliten, Mondbrocken, Sonden, Lander | Stufe 3 |

- Alle Zonen sind von Anfang an offen, nichts muss freigeschaltet werden.
- Eine leere Zone ist nach einer Stunde wieder voll, ein zerlegtes Wrack kommt nach einer Stunde neu. Beides zählt auch, wenn das Spiel zu ist.
- Sammeldrohnen bekommen in jeder Zone höchstens 40 % des Nachschubs. Auf mehrere Zonen verteilt verdienen sie deshalb mehr als alle in einer. Ohne eigene Einteilung verteilt Hank sie bestmöglich.

## Durchrechnung

Ein typischer Spielverlauf, Minute für Minute (Einkaufsliste `SPIELPLAN` in `js/wirtschaft.js`). Der Test `tests/twirtschaft.mjs` rechnet ihn bei jeder Änderung neu und prüft:

- Zu Fuß geht es am Rand los, jede Zone weiter innen ist mehr wert.
- In den ersten drei Stunden gibt es spätestens alle 30 Minuten etwas zu kaufen.
- Strom und Treibstoff kosten 0,2 bis 8 % der Einnahmen, Drohnen bringen 2 bis 30 %.
- Die Schiffe kommen der Reihe nach: K1 nach 1 bis 3 Stunden, Skorpion nach 4 bis 10 Stunden.
- Die Einnahmen bleiben auch nach Stunden stabil, weil das Feld nachwächst.

| Stunde | Minuten in Rand / Mitte / Kern | Teile | Wracks | Drohnen | Aufträge | Strom/Treibstoff | Käufe |
|---|---|---|---|---|---|---|---|
| 1 | 17 / 6 / 37 | 135.702 ★ | 38.926 ★ | 5.267 ★ | 25.120 ★ | 6.819 ★ | 31 |
| 2 | 0 / 4 / 56 | 1.499.227 ★ | 382.871 ★ | 141.263 ★ | 245.000 ★ | 51.854 ★ | 24, K1, B1 |
| 3 | 4 / 20 / 36 | 2.904.079 ★ | 2.114.974 ★ | 452.041 ★ | 650.000 ★ | 59.910 ★ | 25, MF40, L3 |
| 4 | 6 / 17 / 37 | 2.040.513 ★ | 1.662.906 ★ | 381.067 ★ | 0 ★ | 18.860 ★ | 3 |
| 5 | 6 / 18 / 36 | 2.028.027 ★ | 1.316.278 ★ | 386.091 ★ | 0 ★ | 18.666 ★ | 1, S8 |
| 6 | 5 / 19 / 36 | 1.969.804 ★ | 1.316.139 ★ | 434.753 ★ | 1.000.000 ★ | 17.969 ★ | 9 |
| 7 | 5 / 18 / 37 | 1.933.077 ★ | 1.328.018 ★ | 515.028 ★ | 0 ★ | 17.552 ★ | 13 |
| 8 | 4 / 19 / 37 | 1.879.237 ★ | 1.302.435 ★ | 512.693 ★ | 0 ★ | 16.856 ★ | 1 |

Teilwert im Schnitt 2,03 / 2,96 / 2,79 ★ (Rand / Mitte / Kern), Einkaufsliste fertig nach etwa 7,3 h

Die Zeiten sind Schätzungen für jemanden, der ohne Pause sammelt.

## Was sich mit T13-2 geändert hat (Drohnen-Zonen und neue Preise)

| Was | vorher | jetzt |
|---|---|---|
| Sammler D-01, je weitere Drohne | +20 % (die 30. kostet 197.810 ★) | +17 % (die 30. kostet 94.930 ★) |
| Drohnen-Ladung, Teile je Flug | 5 / 10 / 20 / 40 / 80 / 160 | 8 / 14 / 25 / 45 / 85 / 160 |
| Drohnen-Ladung, Preise | 2.500 / 15.000 / 80.000 / 300.000 / 500.000 | 2.500 / 12.000 / 60.000 / 180.000 / 350.000 |
| Drohnen-Antrieb, m/s | 10 / 16 / 25 / 40 / 65 / 100 | 12 / 18 / 26 / 40 / 65 / 100 |
| Drohnen-Antrieb, Preise | 2.500 / 12.000 / 60.000 / 250.000 / 800.000 | 2.500 / 12.000 / 45.000 / 120.000 / 300.000 |
| Anteil der Sammler am Nachschub | 25 %, eine Zone | 40 %, in jeder Zone |
| Mitte, Wert je Teil im Schnitt | 2,60 ★ | 2,96 ★ (mehr Kabel, Solarpanels und Gold) |
| Anzug-Akku, Stufe 2 bis 4 | 1.500 / 6.000 / 25.000 | 3.000 / 9.000 / 30.000 |
| Schild-Generator | 500.000 / 2.000.000 / 5.000.000 | 150.000 / 500.000 / 1.500.000 (Sonnenstürme sind selten geworden) |
| Strahlungsschild der Station | 400.000 / 1.500.000 / 5.000.000 | 200.000 / 700.000 / 2.000.000 |
| Harpune, Stufe 2 und 3 | 1.200.000 / 3.000.000 | 800.000 / 2.000.000 |
| Tagesaufträge mit einem Schiff (Teile sammeln) | 33.000 ★ | 48.000 ★, wächst mit jedem Schiff stärker |

Schiffspreise bleiben, wie sie im Konzept zu Teil 13 stehen. Bohrer, Schürfdrohne und Erz kommen mit dem Asteroidenfeld (T13-3).

## Was sich mit 1.14 geändert hat

- Sektoren: Satelliten-Friedhof 500 ★ (vorher 300), Ring der Schrauben 5.000 (2.500), Kabelsalat-Nebel 25.000 (12.000), Raketenstufen-Allee 80.000 (50.000), Panel-Schwarm unverändert 180.000, Große Wolke 450.000 (600.000), Kern des Chaos 900.000 (2.000.000).
- Schiffe: K1 200.000 (250.000), B1 700.000 (1.200.000), MF-40 1.200.000 (5.000.000); Ausbau billiger.
- Drohnen höchstens 30 statt 50, Preise flacher (1.000 ★, je Drohne 20 % mehr). Mehr als 30 Drohnen aus alten Spielständen werden erstattet.
- Drohnen-Ladung, Drohnen-Antrieb, Recycler, Schneidlaser und Sprengladung: obere Stufen günstiger. Rucksack-Teleporter 25.000 (12.000).
- Bergungsprämie für Wracks: 1,2 × Hülle statt 1,8 ×, damit der Schrott die Haupteinnahme bleibt.
