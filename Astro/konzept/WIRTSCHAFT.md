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
| Kern | 120.000 (Klumpen zählen doppelt) | 670–910 m | 18 große, darunter Funksatelliten, Sonden, Lander | Stufe 3 |

- Alle Zonen sind von Anfang an offen, nichts muss freigeschaltet werden.
- Eine leere Zone ist nach einer Stunde wieder voll, ein zerlegtes Wrack kommt nach einer Stunde neu. Beides zählt auch, wenn das Spiel zu ist.
- Sammeldrohnen bekommen in jeder Zone höchstens 40 % des Nachschubs. Auf mehrere Zonen verteilt verdienen sie deshalb mehr als alle in einer. Ohne eigene Einteilung verteilt Hank sie bestmöglich.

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
- Zu Fuß trägt Astro drei Kisten. Laderaum: K1 5 Kisten, B1 16, MF-40 240, Libelle 12, Skorpion 80, Wal 500 (geteilt mit dem Schrott).
- Bohrer 15.000 / 120.000 / 600.000 ★ (vorher ab 1.500.000), Schürfdrohnen 200.000 / 600.000 / 1.500.000 ★.
- Bergbau zu Fuß bringt je Stunde etwa 95.000 bis 200.000 ★ mit dem ersten Bohrer und bis 470.000 ★ mit voller Ausrüstung. Er lohnt sich also vor dem ersten Schiff; mit Schiff ist Schrott schneller. Die Raffinerie verdoppelt den Ertrag (siehe unten), das Bergbauschiff (T13-5) soll ihn weiter heben.
- Eine Schürfdrohne bringt rund 88.000 ★ je Stunde.
- Ein abgebauter Asteroid wächst nach einer Stunde nach, aber nie näher als 300 m an Astro.

## Barren und Raffinerie (T13-4)

Preise stehen in `js/daten/ankauf.js` (`ankaufPreis(ort, ware, art)`), Schmelzaufträge in `js/daten/schmelze.js`. Eine Kiste Erz wird eine Kiste Barren.

| Wer kauft | Was | Preis |
|---|---|---|
| Recycler auf Depot-01 | rohes Erz | 45 % vom Barrenpreis |
| Waage bei Nyra's Hochofen | rohes Erz | 45 % vom Barrenpreis |
| Biber auf der Nordstern-Werft | Barren aus Eisen, Kupfer und Titan | voller Preis, beweglich |
| Handelsstation (T13-7) | Barren aus Platin und Helium-3 | voller Preis, beweglich |
| Handelsstation | rohes Erz | 50 % vom Barrenpreis, beweglich |
| Handelsstation | Schrott aus dem Laderaum | 10 % unter dem Recycler auf Depot-01 |

- Drei Öfen, je Ofen eine Erzsorte und höchstens 120 Kisten. Ein Auftrag dauert 2 Minuten plus 5 Sekunden je Kiste und läuft weiter, wenn das Spiel zu ist.
- Schmelzen kostet nichts. Der Preis dafür ist der Weg: Asteroidenfeld, Raffinerie, Werft, rund 3,8 km je Runde.
- Mit Schiff und Raffinerie bringt Bergbau zu Fuß rund doppelt so viel wie roh, je nach Teil des Felds etwa 240.000 bis 780.000 ★ je Stunde (Bohrer Stufe 2, B1, mit nachgebenden Preisen). Schrott mit Schiff bringt weiter mehr.
- Wer die Raffinerie einmal besucht hat, dessen Erz bleibt beim Landen auf Depot-01 an Bord, statt roh verkauft zu werden.

## Bergbauschiff Meißel M5 (T13-5)

- Preis 600.000 ★, volle Tankfüllung 9.000 ★, 20 Kisten Laderaum (10.000 Teile), 55 m/s.
- Der Bohrlaser nimmt eine ganze Erzader auf einmal. Bricht sie im grünen Bereich, bringt sie doppelt so viel Erz wie mit dem Handbohrer. Platzt sie, bleiben 40 % vom einfachen Inhalt übrig.
- Eine Ader braucht 9 bis 10 Sekunden, volle Kisten rund 7 bis 10 Minuten (gerechnet mit 85 % sauberen Adern).

| Teil des Felds | Meißel, Barren je Stunde | Skorpion mit Bohrer | zu Fuß, voll ausgerüstet, mit B1 |
|---|---|---|---|
| vorn | 544.000 ★ | 395.000 ★ | 258.000 ★ |
| mitte | 704.000 ★ | 572.000 ★ | 430.000 ★ |
| außen | 1.731.000 ★ | 1.297.000 ★ | 720.000 ★ |

Gerechnet mit nachgebenden Preisen und dem Weg zur Handelsstation für Platin und Helium-3 (T13-6).

- Damit ist der Meißel nach etwa einer Stunde bezahlt. Schrott und Wracks mit großem Schiff (rund 3,5 Mio. ★ je Stunde am Ende) bleiben vorn, dort setzt der Rammbock an.
- Aufträge: „Heißes Eisen“ 100.000 ★, „Metall für Biber“ 200.000 ★.

## Bergbauschiff Rammbock R40 (T13-8)

- Preis 5.500.000 ★, volle Tankfüllung 34.000 ★, 120 Kisten Laderaum (60.000 Teile), 48 m/s, Bohrlaser bis 140 m.
- Bricht eine Ader sauber, bringt sie viermal so viel Erz wie mit dem Handbohrer. Volle Kisten nach rund 18 bis 26 Minuten.

| Teil des Felds | Rammbock, Barren je Stunde | bezahlt nach |
|---|---|---|
| vorn | 1.354.000 ★ | 4,1 Stunden |
| mitte | 1.969.000 ★ | 2,8 Stunden |
| außen | 4.440.000 ★ | 1,2 Stunden |

- Gerechnet mit nachgebenden Preisen (T13-6). Das ist rund 2,5- bis 2,8-mal so viel wie mit dem Meißel. Außen bringt er mehr als Schrott mit großem Schiff, vorn und in der Mitte weniger.

## Markt und Lieferaufträge (T13-6)

Preise in `js/daten/markt.js`, Lieferaufträge in `js/daten/lieferung.js` (Spielseite `js/auslieferung.js`).

- Kurs: Jede Ware schwankt an jeder Station für sich um höchstens 10 % nach oben und unten.
- Eigene Verkäufe drücken den Preis, schon während des Verkaufs. Zehn Kisten Eisen bringen etwa 3.970 ★ je Kiste, 240 Kisten auf einmal nur noch 3.340 ★. Unter die Hälfte fällt ein Preis durch Verkäufe nie.
- Der Druck halbiert sich alle 40 Minuten, auch wenn das Spiel zu ist.
- Lieferaufträge gibt es an der Tafel der Handelsstation: höchstens fünf Angebote, alle zehn Minuten kommt eines dazu, drei dürfen gleichzeitig laufen. Die Frist zählt nur Spielzeit, eine Strafe gibt es nicht.
- Fracht: 8.000 ★ je km mal Kisten hoch 0,42. Das sind je Stunde höchstens etwa 200.000 ★ (K1), 330.000 ★ (B1) und 1.040.000 ★ (MF-40), weil neue Aufträge nur nach und nach kommen.
- Bestellte Barren bringen rund 30 % mehr als der Ankauf.

## Durchrechnung

Ein typischer Spielverlauf, Minute für Minute (Einkaufsliste `SPIELPLAN` in `js/wirtschaft.js`). Der Test `tests/twirtschaft.mjs` rechnet ihn bei jeder Änderung neu und prüft:

- Zu Fuß geht es am Rand los, jede Zone weiter innen ist mehr wert.
- In den ersten drei Stunden gibt es spätestens alle 30 Minuten etwas zu kaufen.
- Strom und Treibstoff kosten 0,2 bis 8 % der Einnahmen, Drohnen bringen 2 bis 30 %.
- Die Schiffe kommen der Reihe nach: K1 nach 1 bis 3 Stunden, Skorpion nach 4 bis 10 Stunden.
- Die Einnahmen bleiben auch nach Stunden stabil, weil das Feld nachwächst.

| Stunde | Minuten in Rand / Mitte / Kern | Teile | Wracks | Drohnen | Aufträge | Strom/Treibstoff | Käufe |
|---|---|---|---|---|---|---|---|
| 1 | 17 / 6 / 35 | 80.314 ★ | 34.714 ★ | 4.160 ★ | 25.120 ★ | 3.179 ★ | 29 |
| 2 | 0 / 0 / 60 | 1.232.762 ★ | 280.519 ★ | 91.914 ★ | 265.000 ★ | 43.891 ★ | 29, K1, B1 |
| 3 | 1 / 20 / 39 | 2.450.614 ★ | 1.334.362 ★ | 428.770 ★ | 0 ★ | 64.722 ★ | 14, MF40 |
| 4 | 5 / 15 / 40 | 2.404.268 ★ | 2.792.570 ★ | 460.097 ★ | 800.000 ★ | 31.792 ★ | 16, L3 |
| 5 | 6 / 16 / 38 | 2.056.898 ★ | 1.536.918 ★ | 465.761 ★ | 0 ★ | 19.055 ★ | 6, S8 |
| 6 | 5 / 15 / 40 | 1.935.360 ★ | 1.532.712 ★ | 654.632 ★ | 1.000.000 ★ | 17.434 ★ | 15 |
| 7 | 5 / 15 / 40 | 1.926.897 ★ | 1.532.712 ★ | 758.300 ★ | 0 ★ | 17.325 ★ | 3 |

Teilwert im Schnitt 2,03 / 2,96 / 2,79 ★ (Rand / Mitte / Kern), Einkaufsliste fertig nach etwa 6,7 h

FEHLER:
 - Einkaufsliste (115 Punkte) fertig nach 6,7 h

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
