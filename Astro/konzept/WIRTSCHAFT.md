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
| Sammler D-01 | sammelt Kleinschrott in der gewählten Zone, auch offline (halb so schnell, höchstens 8 Stunden) | ab 1.000 ★, je Drohne 20 % mehr, höchstens 30 |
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
| Kern | 120.000 (Klumpen zählen doppelt) | 670–910 m | 18 große, darunter Funksatelliten, Sonden, Lander | Stufe 3 |

- Alle Zonen sind von Anfang an offen, nichts muss freigeschaltet werden.
- Eine leere Zone ist nach einer Stunde wieder voll, ein zerlegtes Wrack kommt nach einer Stunde neu. Beides zählt auch, wenn das Spiel zu ist.
- Sammeldrohnen bekommen höchstens ein Viertel des Nachschubs ihrer Zone.

## Asteroidenfeld und Erz (T13-3)

Alle Werte stehen in `js/daten/erz.js`. 100 Stück füllen eine Kiste, eine Kiste belegt im Schiff den Platz von 500 Teilen Schrott.

| Erz | Barren je Kiste (ab T13-4) | Roh im Recycler | Fundort |
|---|---|---|---|
| Eisen | 4.000 ★ | 1.800 ★ | überall |
| Kupfer | 7.000 ★ | 3.150 ★ | überall |
| Titan | 15.000 ★ | 6.750 ★ | mittlerer und äußerer Teil |
| Platin | 40.000 ★ | 18.000 ★ | mittlerer (selten) und äußerer Teil |
| Helium-3 | 90.000 ★ | 40.500 ★ | nur außen, sehr selten |

- Der Rohpreis ist fest (45 % der Barren), der Recycler-Ausbau zählt nur für Schrott.
- Zu Fuß trägt Astro drei Kisten. Laderaum: K1 5 Kisten, B1 16, MF-40 240, Libelle 12, Skorpion 80 (geteilt mit dem Schrott).
- Bohrer 15.000 / 120.000 / 600.000 ★ (vorher ab 1.500.000), Schürfdrohnen 250.000 / 750.000 / 2.000.000 ★.
- Bergbau zu Fuß bringt je Stunde etwa 95.000 bis 200.000 ★ mit dem ersten Bohrer und bis 470.000 ★ mit voller Ausrüstung. Er lohnt sich also vor dem ersten Schiff; mit Schiff ist Schrott schneller. Das ändern Raffinerie (T13-4) und Bergbauschiff (T13-5).
- Eine Schürfdrohne bringt rund 60.000 ★ je Stunde.
- Ein abgebauter Asteroid wächst nach einer Stunde nach, aber nie näher als 300 m an Astro.

## Durchrechnung

Ein typischer Spielverlauf, Minute für Minute (Einkaufsliste `SPIELPLAN` in `js/wirtschaft.js`). Der Test `tests/twirtschaft.mjs` rechnet ihn bei jeder Änderung neu und prüft:

- Zu Fuß geht es am Rand los, jede Zone weiter innen ist mehr wert.
- In den ersten drei Stunden gibt es spätestens alle 30 Minuten etwas zu kaufen.
- Strom und Treibstoff kosten 0,2 bis 8 % der Einnahmen, Drohnen bringen 2 bis 30 %.
- Die Schiffe kommen der Reihe nach: K1 nach 1 bis 3 Stunden, Skorpion nach 4 bis 10 Stunden.
- Die Einnahmen bleiben auch nach Stunden stabil, weil das Feld nachwächst.

| Stunde | Minuten in Rand / Mitte / Kern | Teile | Wracks | Drohnen | Aufträge | Strom/Treibstoff | Käufe |
|---|---|---|---|---|---|---|---|
| 1 | 17 / 0 / 43 | 81.303 ★ | 36.627 ★ | 1.873 ★ | 4.120 ★ | 2.669 ★ | 28 |
| 2 | 0 / 0 / 60 | 1.322.963 ★ | 318.427 ★ | 59.811 ★ | 0 ★ | 43.466 ★ | 25, K1 |
| 3 | 3 / 19 / 38 | 2.686.433 ★ | 1.341.945 ★ | 212.236 ★ | 916.000 ★ | 66.907 ★ | 26, MF40 |
| 4 | 5 / 17 / 38 | 2.281.704 ★ | 2.274.170 ★ | 119.277 ★ | 0 ★ | 24.690 ★ | 5, L3 |
| 5 | 6 / 18 / 36 | 2.177.786 ★ | 1.316.278 ★ | 130.120 ★ | 0 ★ | 21.480 ★ | 1 |
| 6 | 6 / 18 / 36 | 2.177.786 ★ | 1.316.278 ★ | 130.120 ★ | 1.000.000 ★ | 21.480 ★ | 4, S8 |
| 7 | 6 / 18 / 36 | 2.169.067 ★ | 1.316.278 ★ | 139.579 ★ | 0 ★ | 21.422 ★ | 5 |
| 8 | 6 / 18 / 36 | 2.160.044 ★ | 1.316.278 ★ | 147.862 ★ | 0 ★ | 21.362 ★ | 12 |
| 9 | 6 / 18 / 36 | 2.160.044 ★ | 1.316.278 ★ | 147.862 ★ | 0 ★ | 21.362 ★ | 1 |
| 10 | 6 / 18 / 36 | 2.160.044 ★ | 1.316.278 ★ | 147.862 ★ | 0 ★ | 21.362 ★ | 1 |

Teilwert im Schnitt 2,03 / 2,60 / 2,79 ★ (Rand / Mitte / Kern), Einkaufsliste fertig nach etwa 9,3 h

Die Zeiten sind Schätzungen für jemanden, der ohne Pause sammelt. Die Preise selbst sind noch die alten, neu abgestimmt werden sie im nächsten Schritt (T13-2).

## Was sich mit 1.14 geändert hat

- Sektoren: Satelliten-Friedhof 500 ★ (vorher 300), Ring der Schrauben 5.000 (2.500), Kabelsalat-Nebel 25.000 (12.000), Raketenstufen-Allee 80.000 (50.000), Panel-Schwarm unverändert 180.000, Große Wolke 450.000 (600.000), Kern des Chaos 900.000 (2.000.000).
- Schiffe: K1 200.000 (250.000), B1 700.000 (1.200.000), MF-40 1.200.000 (5.000.000); Ausbau billiger.
- Drohnen höchstens 30 statt 50, Preise flacher (1.000 ★, je Drohne 20 % mehr). Mehr als 30 Drohnen aus alten Spielständen werden erstattet.
- Drohnen-Ladung, Drohnen-Antrieb, Recycler, Schneidlaser und Sprengladung: obere Stufen günstiger. Rucksack-Teleporter 25.000 (12.000).
- Bergungsprämie für Wracks: 1,2 × Hülle statt 1,8 ×, damit der Schrott die Haupteinnahme bleibt.
