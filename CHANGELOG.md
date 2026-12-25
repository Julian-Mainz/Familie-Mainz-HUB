# Changelog

Alle Änderungen am J.Mainz Dashboard, die neuesten oben.

## 25.12.2026 (9)

### Astro räumt auf 1.89: Der Außenposten „Windstille“ (Teil 15, Schritt T15-6)
- Kleine Station auf einer Hochebene des Planeten mit Landeplatz, Wohnhalle, Gewächshaus unter einer Glaskuppel, Schlafkuppel, Funkmast, Solartafeln und Tanks. Sie lädt erst beim Anflug und ist zu Fuß begehbar. Drinnen laden Akku und Sauerstoff.
- Gärtnerin Flora mit eigener Auftragstafel (bis zu drei Angebote, alle zehn Minuten ein neues). Fracht zum und vom Außenposten, dazu Bestellungen für Barren. Fracht vom oder zum Planeten bringt 35 % mehr, weil das Landen länger dauert.
- Das Gewächshaus wächst in fünf Stufen mit den Lieferungen (1, 3, 6, 10). Neuer Erfolg „Grüner Daumen“.
- Der Außenposten steht im Orbi, im Radar und als Marke im Bild. Kowalski erzählt einmal davon. Auf dem Gebäude kann man nicht landen, Schiffe und Rover stoßen an.
- Leistung: Wracks am Depot werden nur noch in der Welt des Depots gezeichnet. Gemessen auf dem Planeten: 234 statt 633 Zeichenaufrufe.
- Spielstand bleibt Version 10 (neues Feld posten). Neuer Test tposten.
- Geänderte Dateien: Astro/js/ (posten neu; auslieferung, bodenort, data, gelaende, handelsstation, landung, main, orbi, orbi-seiten, rahmen, rover, shipfly, steine, ui), Astro/js/daten/ (posten neu; boden, bodenerz, lieferung, orte), Astro/js/kern/asset.js, Astro/modelle/posten.glb (neu), Astro/werkstatt/ (posten.py neu; README), Astro/tests/ (tposten neu; torbi, README), Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (8)

### Astro räumt auf 1.88: Der Geländerover „Steinbock G6“ (Teil 15, Schritt T15-5)
- Rover von Eisenhart Industrie für 450.000 ★, Verkauf bei Amboss in der Raffinerie, Ausstellungsstück in der Halle. Er passt in Schiffe ab 8.000 Teilen Laderaum und 20 m Länge (B1, MF-40, S8, W56, M5, R40), nicht in K1 und L3. Das Orbi zeigt es auf der Schiffsseite.
- Aus- und Einladen per Traktorstrahl gegenüber der Rampe. Beim Abheben, Abschleppen und Schiffswechsel geht der Rover nie verloren.
- Fahren: sechs Räder tasten das Gelände einzeln ab, Federung, Haftung, Handbremse, Rückwärtsgang. 15 m/s, mit Umschalt 23 m/s. Felsen, Steine und Schiff halten ihn auf. Bis 3 km ums Schiff, zu Fuß bis 400 m um den Rover.
- Fahrersitz mit Händen am Lenkrad und Anzeige im Armaturenbrett (Tempo, Weg zum Schiff, Kisten), dazu eine Außenansicht. Reifenspuren, Staub, Scheinwerfer im Schatten.
- Zwölf Erzkisten auf der Ladefläche. Kisten wandern vom Anzug auf den Rover und am Schiff in den Laderaum. Akku und Sauerstoff laden im und am Rover.
- Preise nachgerechnet: Bohren am Boden bringt mit Rover rund 2 % mehr je Stunde, auf der Helium-Ebene rund 1,29 Mio ★. Der Vorteil ist die Reichweite, nicht das schnelle Geld.
- Behoben: Nach dem Laden eines Spielstands auf dem Planeten kannte das Spiel den Laderaum des Schiffs nicht, volle Kisten blieben am Anzug.
- Spielstand bleibt Version 10 (neue Felder rover und boden.rover). Neuer Test trover, neue Prüfungen in twirtschaft.
- Geänderte Dateien: Astro/js/ (rover, roverlicht neu; bodenort, bohrer, erzkiste, gelaende, main, orbi-seiten, raffinerie, steine, ui, wirtschaft), Astro/js/daten/rover.js (neu), Astro/js/kern/asset.js, Astro/modelle/rover.glb (neu), Astro/werkstatt/ (rover.py neu; README), Astro/tests/ (trover neu; twirtschaft, README), Astro/hud.css, Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (7)

### Astro räumt auf 1.87: Depot-01 in neuem Licht (Teil 17)
- Das Licht auf Depot-01 ist vorausberechnet: Lampen, Leuchtstreifen, Sonne und das Licht, das Wände und Böden zurückwerfen, liegen als Gitter in Astro/licht/ (innen 42 Räume mit 0,5 m, außen 2 m). Neu berechnen nach Umbauten: Astro/werkstatt/licht/README.md.
- Jeder Raum hat sein eigenes Spiegelbild, höchstens drei liegen gleichzeitig im Grafikspeicher. Auf „Hoch“ spiegeln glatte Böden zusätzlich, was im Bild zu sehen ist.
- Wände, Böden und Außenplatten haben feine Struktur, die Schattenseite der Station wird von ihren eigenen Lichtern beleuchtet.
- Zum Ausgleich: Von innen wird die verdeckte Außenhülle nicht mehr mitgerechnet, weniger gleichzeitige Lampen, vierfache statt achtfache Kantenglättung auf „Hoch“.
- Rund 8 MB mehr Download. Fehlen die Lichtdaten, nimmt das Spiel das alte Licht.
- Das Windows-Programm enthält jetzt auch den Ordner licht. Neuer Test tlicht.
- Geänderte Dateien: Astro/js/ (lichtgitter neu; bord, deko, depot, gfx, interior, main, station, tafeln), Astro/js/kern/ (material, oberflaeche), Astro/licht/ (neu), Astro/werkstatt/licht/ (neu), Astro/tests/ (tlicht neu; tleistung, README), Astro/index.html, Astro/neu.md, Astro/exe/package.json, .github/workflows/astro.yml
- Firestore-Regeln: keine Änderung

## 25.12.2026 (6)

### Astro räumt auf 1.86: Erz im Boden und die Helium-Ebene (Teil 15, Schritt T15-4)
- Auf dem ganzen Planeten ragen Felsen mit Erzbrocken aus dem Boden. Ort und Inhalt folgen aus der Nummer des Bodenfelds (80 m), jeder Fels steht also immer am selben Platz. Zwanzig Gegenden haben eigene Mischungen aus den fünf Erzen, je weiter weg vom Depot, desto wertvoller.
- Helium-Ebene rund 18 km vom Depot: flach, heller Staub, dichte Felsen mit Helium-3, Titan und etwas Platin, in der Mitte eine Messboje zum Aufladen. Rechner und Grafikkarte nehmen dieselben Zahlen (js/daten/ebene.js).
- Der Boden ist für Bohrer, Scanner, Radar und Marken ein fünftes Asteroidenfeld, das mit der Kamera mitwandert. Zu Fuß gebohrt wird mit Taste 9, gescannt mit F. Kisten am Anzug wandern am Schiff von selbst in den Laderaum.
- Felsen halten Astro und Schiffe auf, man kann auf ihnen stehen, und die Landehilfe weicht ihnen aus. Bohrlaser der Bergbauschiffe wirken am Boden nicht, das Spiel sagt es dann.
- Preise nachgerechnet, voll ausgerüstet zu Fuß: rund 280.000 bis 860.000 ★ je Stunde, Helium-Ebene rund 1,27 Mio ★. Im Asteroidenfeld sind es zu Fuß 280.000 bis 1,07 Mio ★, mit vollem Meißel im Fernfeld 2 Mio ★.
- Sternkarte: Namen der Gegenden mit ihren Erzen, Helium-Ebene als Ziel.
- Spielstand bleibt Version 10 (Bodenfelsen stehen mit in erzfeld). Neuer Test tbodenerz, neue Prüfungen in twirtschaft.
- Geänderte Dateien: Astro/js/ (bodenerz neu; asteroiden, bedienung, bergung, bodenort, bohrer, bohrlaser, data, erzkiste, gelaende, landung, main, orbi, sternkarte, ui, wirtschaft), Astro/js/daten/ (bodenerz, ebene neu; boden, erz), Astro/tests/ (tbodenerz neu; torbi, twirtschaft, README), Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (5)

### Astro räumt auf 1.85: Die Absturzstelle (Teil 15, Schritt T15-3)
- Rund 9 km vom Depot liegt der Frachter „Kormoran“ in einem Krater, zerbrochen in Heck, Mitte und Bug. Alle drei Teile sind begehbar. Daneben ist ein ebener, steinfreier Landeplatz auch für das größte Schiff.
- Gelände: Landeplatz, Betten der Rumpfteile, Schleifspur und Brandflecken stehen in js/daten/absturz.js. Rechner und Grafikkarte nehmen dieselben Zahlen.
- Kollision: Das Spiel misst die Rumpfteile beim Laden selbst aus dem Modell (Raster 25 cm). Schiffe prallen am Rumpf ab, auf dem Wrack kann man nicht landen.
- Kescher, Schneidlaser und Sprengladungen gehen jetzt auch zu Fuß auf dem Planeten. Zwölf Teile zum Zerlegen, 16 lose Stücke, abgetrennte Segmente fallen zu Boden. Nachschub nach einer Stunde, nie vor den Augen des Spielers.
- Drei Funde für den Schauraum: Schiffsglocke, Flugschreiber, Goldene Winkekatze (im Tresorcontainer).
- Notlicht im Wrack und Helmlampe. Kowalski meldet das Notsignal per Funk, die Stelle steht im Orbi auf der Sternkarte und taugt als Ziel.
- Die Modelle (10 MB) laden erst unter 5 km Entfernung.
- Spielstand bleibt Version 10 (neues Feld absturz). Neuer Test tabsturz.
- Geänderte Dateien: Astro/js/ (absturz, absturzlicht neu; bodenort, funde, gelaende, interior, landung, main, orbi, rahmen, schaufunde, shipfly, steine, truemmer, ui, wrecks), Astro/js/daten/ (absturz neu; boden, gebiete, raeume), Astro/js/kern/asset.js, Astro/modelle/ (absturz.glb, absturz-funde.glb neu), Astro/werkstatt/ (absturz.py neu; README), Astro/tests/ (tabsturz neu; README), Astro/index.html, Astro/hud.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (4)

### Astro räumt auf 1.84: Landen auf dem Planeten (Teil 15, Schritt T15-2)
- Landen geht auf jeder Stelle mit höchstens 2,5 m Höhenunterschied auf 14 m. Unter 80 m Höhe zeigt ein Ring am Boden grün oder rot, bei rot führen Pfeil und Marke zur nächsten ebenen Stelle. Taste E startet die Landehilfe.
- Der Landeplatz ist ein Ort wie eine Station (js/bodenort.js) mit eigener flacher Welt. Er entsteht beim Aufsetzen und verschwindet beim Abheben. Die Landedüsen drücken den Boden unter dem Schiff flach, auf der Grafikkarte und im Spiel gleich.
- Zu Fuß: Rampe, Laufen über das echte Gelände bis 1.500 m vom Schiff, Anziehung 2,5 m/s², Sprung 3,4 m, Jetpack bis 28 m Höhe, Abrutschen an steilen Wänden, Fußspuren. Sauerstoff 20 Minuten, am Schiff laden Akku und Sauerstoff.
- Neu auf dem Boden: Steine in vielen Größen, Schatten von Schiff und Steinen auf dem Gelände, Staub beim Landen, Abheben und harten Aufkommen.
- Orbi, Radar und Marken zeigen das Schiff auf dem Planeten.
- Fehler behoben: Stand vorher ein anderes Schiff da, ging die Luke beim Aussteigen sofort wieder zu, und Astro steckte in der Schleuse.
- Spielstand bleibt Version 10 (neues Feld boden). Wer unten gespeichert hat, wacht dort wieder auf. Neuer Test tlandung.
- Geänderte Dateien: Astro/js/ (bodenort, landung, steine neu; bord, gelaende, gfx, main, orbi, orbi-seiten, ort, rahmen, shipfly, tafeln, ui), Astro/js/daten/ (boden, orte), Astro/tests/ (tlandung neu; README), Astro/index.html, Astro/hud.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (3)

### Astro räumt auf 1.83: Echte Berge und Tiefflug (Teil 15, Schritt T15-1)
- Der Planet hat echtes Gelände (rund −79 bis +96 m). Die Höhen kommen aus derselben Rechnung wie das bisherige Bild des Planeten (modelle/planet-hoehe.bin, 2 MB), Krater liegen deshalb von oben und unten gleich.
- js/gelaende.js zeichnet ineinander liegende Gitter rund um die Kamera, in der Nähe 1 m fein, bis hinter den Horizont. Die Grafikkarte rechnet die Höhen selbst. js/daten/boden.js rechnet dasselbe für das Spiel.
- Schiffe und Anzug kommen bis an den Boden. Die feste Grenze von 220 m entfällt. Bug, Mitte und Heck bleiben über dem Gelände, am Hang gleitet das Schiff entlang, vorher gibt es einen Warnton.
- Die Anzeige nennt die Höhe über dem Gelände, unter 400 m auch am Depot und im Anzug.
- Der Reiseflug hält weiter Abstand. Steil nach unten endet er von selbst bei 220 m.
- Spielstand bleibt Version 10. Neuer Test tboden.
- Geänderte Dateien: Astro/js/ (gelaende neu; main, planet, shipfly, ui), Astro/js/daten/ (boden neu; planet), Astro/modelle/planet-hoehe.bin (neu), Astro/tex/erzeugen_planet.py, Astro/tests/ (tboden neu; tplanet, README), Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (2)

### Astro räumt auf 1.82: Stationen beim Anflug laden (Teil 14, Schritt T14-5)
- Werft, Hochofen und Silberhafen laden ihre Modelle erst, wenn man näher als 9,5 km ist (js/ortlader.js). Shader und Texturen werden vorher in kleinen Häppchen vorbereitet, die Station erscheint erst fertig.
- Ab 11,5 km Entfernung gibt das Spiel Netze und Texturen eines Orts auf der Grafikkarte wieder frei, auch die von Depot-01. Beim nächsten Anflug kommen sie zurück.
- Ist man schneller da als die Station (Sprungtor, Taste H, Fähre), deckt ein kurzes Ladebild das ab. Wer in einer Station gespeichert hat, wacht in der fertigen Station auf.
- Dieselbe Bilddatei mit anderer Kachelgröße liegt nur noch einmal auf der Grafikkarte (js/gfx.js), vorher bis zu sechsmal.
- Gemessen (Texturen und Netze auf der Grafikkarte): am Depot 243 statt 296 MB, an der Werft 142 statt 356, am Hochofen 284 statt 743, am Silberhafen 145 statt 793, nach der Rundreise wieder am Depot 257 statt 793 MB. Download beim Start 84 statt 135 MB.
- Spielstand bleibt Version 10. Neuer Test tladen.
- Geänderte Dateien: Astro/js/ (ortlader neu; gfx, handelsstation, main, ort, raffinerie, rahmen, werft, werftleben), Astro/tests/ (tladen neu; kopf, README), Astro/index.html, Astro/style.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 25.12.2026 (1)

### Astro räumt auf 1.81: Vier Asteroidenfelder (Teil 14, Schritt T14-4)
- Vier Felder statt einem: Depot-Feld 6 km (Eisen, Kupfer), Hochofen-Feld 17,5 km (das bisherige Feld, Steine und Kennungen unverändert), Hafen-Feld 18 km (viel Titan, Platin), Fernfeld 30 km (Platin, Titan, Helium-3). Wert je Kiste als Barren rund 5.200, 9.400, 12.200 und 33.400 ★.
- Die Erzmischung gilt jetzt für ein ganzes Feld, die Zonen vorn, Mitte und außen gibt es nicht mehr. Strahlung herrscht nur noch im Fernfeld.
- Das Fernfeld erreicht man nur mit dem Schiff, das Sprungtor führt in die drei anderen Felder. Neue Karten bei Kowalski, ein einmaliger Funkspruch weist auf die Felder hin.
- Ein Feld wird erst gebaut, wenn man in seine Nähe kommt (unter 25 ms), gezeichnet wird immer nur das nächste.
- Orbi und Sternkarte zeigen alle Felder. Bei einem Feld steht zusätzlich, ob der Tank danach bis zur nächsten Tankstelle reicht.
- Schürfdrohnen fliegen abwechselnd ins Depot-Feld und ins Hochofen-Feld. Durchrechnung und Preise auf vier Felder umgestellt.
- Fehler behoben: Die Scannerwelle rechnete im Shader mit der Entfernung zum Depot. Ab rund 23 km lief der Wert über, bei Grafik „Hoch“ wäre das ganze Bild schwarz geworden.
- Spielstand bleibt Version 10. Neuer Test tfelder.
- Geänderte Dateien: Astro/js/ (asteroiden, bohrer, bohrlaser, data, erzkiste, felslook, main, orbi, orbi-seiten, raffinerie, shipfly, ui, wirtschaft), Astro/js/daten/ (erz, gebiete, orte), Astro/tests/ (tfelder neu; tasteroiden, torbi, torte, twirtschaft, README), Astro/index.html, Astro/hud.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 24.12.2026 (11)

### Astro räumt auf 1.80: Weite Wege rund um den Planeten (Teil 14, Schritt T14-3)
- Die Stationen liegen weit um den Planeten verteilt: Nordstern-Werft 13 km, Nyra's Hochofen 16 km, Silberhafen 20 km vom Depot. Das Asteroidenfeld liegt jetzt 5 km neben dem Hochofen (17,5 km vom Depot). Gezeichnet wird nur, was von hier aus zu sehen ist.
- Jeder Ort hat seine eigene flache Welt (js/daten/orte.js), unterwegs wechselt sie auf halber Strecke, ohne dass man es sieht (js/rahmen.js). Laufen, Landen und Kollision an den Stationen sind unverändert.
- Marken, Radar, Kompass und Sternkarte rechnen mit den Wegen um die Kugel. Schrottzonen und Abgabeport erscheinen nur noch am Depot. Der Orbi nennt ohne Schiff, wie man zu einem Ort kommt.
- Sprungtor bringt nur noch Astro selbst, Taste H geht im Schiff nicht mehr. Zu Fuß bis 2,5 km um jeden Ort, Aussteigen bis 1,7 km.
- Lieferlohn neu: 1.400 ★ je Kilometer (vorher 8.000 auf den kurzen Wegen), damit bringt eine Fahrt mindestens ein Drittel mehr. Zuschlag für bestellte Barren 400 ★ je Kilometer. Durchrechnung mit Reiseflug und Frachter erweitert.
- Schürfdrohnen: Der Weg zwischen Depot und Feld wird nur gerechnet, der Verdienst je Stunde bleibt gleich.
- Spielstand Version 10: Schiff und Astro stehen nach der Umwandlung beim gleichen Ort wie vorher, ein Schiff dazwischen beim nächsten Ort. Vorher legt das Spiel eine Sicherung an. shipPos hat als sechsten Wert den Ort. Einmalige Meldung beim ersten Start.
- Neuer Test torte.
- Geänderte Dateien: Astro/js/ (rahmen neu; bohrer, data, handelsstation, main, orbi, planet, player, raffinerie, save, shipfly, sternkarte, ui, wirtschaft), Astro/js/daten/ (orte neu; erz, gebiete, karte, lieferung, planet, werft), Astro/js/kern/vertrag.js, Astro/konzept/VERTRAG.md, Astro/tests/ (torte neu; tasteroiden, tbau, tbetrieb, tfund, thandel, tleistung, torbi, tplanet, traffinerie, tspiel, tumzug, twerftleben, twerkzeug, twirtschaft, README), Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 24.12.2026 (10)

### Astro räumt auf 1.79: Der Orbi, Computer am Handgelenk mit Sternkarte (Teil 14, Schritt T14-2)
- Neue Taste F1: Astro hebt den linken Arm, darüber steht ein Hologramm mit den Seiten Sternkarte, Aufträge, Preise, Öfen und Schiff. Geht im Anzug, in allen Stationen, an Bord und im Cockpit, das Spiel läuft weiter. Bedienung mit gezeichnetem Mauszeiger, Ziffern 1 bis 5 und Mausrad.
- Sternkarte: Planet zum Drehen und Zoomen (dieselbe Landschaft wie draußen), alle Stationen, Schrottfeld, Asteroiden, Astro und das geparkte Schiff, Entfernungsringe. Je Ort Entfernung, Flugzeit und ob der Tank reicht.
- „Ziel setzen“ legt eine Route auf die Karte und eine orange Marke in die Welt und den Kompass. Das Ziel steht im Spielstand (Feld ziel) und erlischt bei der Ankunft.
- Seite Öfen erklärt das Raffinieren in fünf Schritten und hebt den nächsten Schritt hervor.
- Reiseflug: Auf dem geraden Weg zu einer Station am Horizont sank das Schiff unter 520 m und fiel auf normales Tempo zurück (14 km dauerten 117 statt 67 Sekunden). Es bleibt jetzt von selbst über 540 m.
- Spielstand bleibt Version 9. Neuer Test torbi.
- Geänderte Dateien: Astro/js/ (orbi, orbi-seiten, orbi-arm, sternkarte neu; bedienung, main, planet, shipfly, tools, ui), Astro/js/daten/karte.js (neu), Astro/tests/ (torbi neu; README), Astro/index.html, Astro/hud.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 24.12.2026 (9)

### Astro räumt auf 1.78: Der riesige Planet und der Reiseflug (Teil 14, Schritt T14-1)
- Großer Planet (Halbmesser 24 km, einmal herum 155 km) statt des Mondes unter der Station. Er teilt sich die Tiefe mit den Stationen und verdeckt, was hinter dem Horizont liegt. Boden aus einer selbst erzeugten, kachelbaren Kratertextur in vier Größen.
- Schiffe haben keine Weltgrenze mehr und fliegen um den Planeten herum (220 bis 7.200 m über dem Boden). „Oben“, Himmel, Sonne, Erdschein und Spiegelungen wandern mit, das Licht ist überall dasselbe. Rund um das Depot (3 km) bleibt die Welt flach, Laufen, Landen und Kollision sind unverändert. Zu Fuß bleibt die Grenze bei 4.000 m.
- Reiseflug (Taste T): dreifaches Tempo bei gleichem Verbrauch je Sekunde, hält die Höhe, bremst vor Stationen, Schrott und Asteroiden, endet vor einer Station von selbst.
- Marken, Radar und Kompass zeigen den Weg um die Kugel, neue Höhenanzeige, Aussteigen nur bis 3,2 km vom Depot.
- Das Umgebungsbild (Grundlicht der Stationen) ist unverändert.
- Spielstand bleibt Version 9. Neuer Test tplanet.
- Geänderte Dateien: Astro/js/ (planet neu; bord, gfx, main, player, shipfly, sturm, tools, ui), Astro/js/daten/ (planet neu; gebiete), Astro/tex/ (planet-boden.jpg, erzeugen_planet.py neu), Astro/tests/ (tplanet neu; tasteroiden, tfeld, tkern, README), Astro/index.html, Astro/hud.css, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 24.12.2026 (8)

### Astro räumt auf 1.77: Texturen und Kollisionen überall geprüft
- Pad-Türen: Von außen schien der Innenraum durch, weil die Schattierung (Grafik „Hoch“) Innenraum und Außenwelt verwechselt hat. Behoben, dazu neue Außenseiten mit Platten, Riegeln und Lichtlinie. Astro bleibt vor dem Türblatt stehen, vorher lief er hindurch.
- Laufkarten: Hindernisse an Werft, Hochofen, Silberhafen und an allen acht Schiffen sind jetzt aus den Modellen gemessen (10 cm genau) statt von Hand als Kästen eingetragen. Unter Rümpfen und Flügeln ist Platz, ausgefahrene Rampen sind von der Seite fest. Wer feststeckt, wird zur nächsten freien Stelle geschoben.
- Schauraum bei Luxx: um alle Schiffe herumlaufen, Podeste begehbar, Absperrpfosten entfernt, Poster zeigen die echten Schiffe.
- Schiffsinnenräume: Lücken in den Wänden bei B1, S8 und R40 geschlossen.
- Texturen: eigener Möbellack ohne Risse, Container mit Rippen in echter Größe, Kisten ohne Mauermuster, neuer Holzboden, Drohnenplätze, Bildschirm in Schleuse 1 lesbar. Container im Silberhafen rundum gerippt.
- Neues Werkzeug Astro/werkstatt/laufkarten.cjs: nach jeder Änderung an einem Außenmodell neu laufen lassen. Neuer Test tlaufkarten prüft das.
- Spielstand bleibt Version 9.
- Geänderte Dateien: Astro/js/ (bord, deko, gfx, handelsstation, interior, ort, raffinerie, robots, ships, station, werft), Astro/js/kern/ (laufkarte neu; flaechen, material, moebel, moebel-glb), Astro/js/daten/ (laufkarten neu; eisenhart, handelsort, raeume, rammbock, schiffsraeume, station, werft), Astro/modelle/handel.glb, Astro/tex/ (moebellack neu; b-holzdeck, container), Astro/werkstatt/ (vermessen und laufkarten neu; handelsstation), Astro/tests/, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (7)

### Astro räumt auf 1.76: Feinschliff der Nordstern-Werft (Teil 12, Schritt T12-6)
- Vier Lackfarben je Tierschiff (Libelle, Skorpion, Wal), außen, innen und im Cockpit. Auswahl an den Docktafeln und im Schiffsdialog, in Sichtweite spritzen Lackdrohnen das Schiff um. Umlackieren ist gratis, geht aber nicht, solange das Schiff draußen schwebt. Schiffe der anderen Händler behalten ihre Farben.
- Leben auf der Werft: sechs Lehrlinge mit eigenen Wegen zum Abklatschen, fahrende Laufkatzen an den Kränen, Frachtdrohnen, Fähre am Dock, neuer Rohbau am Baudock.
- Drei neue Aufträge (Besuch bei Biber, Probeflug, erstes Tierschiff) und sechs Erfolge.
- Lack und Probeflug-Merkliste laufen über die gemeinsame Stationsgrundlage js/ort.js, damit ein lackiertes Schiff auch an Raffinerie und Handelsstation seine Farbe behält.
- Spielstand bleibt Version 9, neue Felder shipLack, lackProbe, lehrlinge und probiert. Neuer Test twerftleben.
- Geänderte Dateien: Astro/js/ (lack, werftleben neu; bord, cockpit, data, main, ort, padleben, raffinerie, save, shipfly, ships, tafeln, werft, wirtschaft), Astro/js/daten/ (lack neu; werft), Astro/js/kern/ (asset, oberflaeche), Astro/modelle/ (werft-leben.glb neu; werft.glb), Astro/werkstatt/ (leben neu; werft, werftteile), Astro/tests/, Astro/style.css, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (6)

### Astro räumt auf 1.75: Bergbauschiff Rammbock R40 (Teil 13, Schritt T13-8)
- Rammbock R40 (40 m, 120 Erzkisten = 60.000 Teile, 48 m/s, 5.500.000 ★) bei Eisenhart Industrie: begehbar auf zwei Decks mit Arbeitsdeck, Laserraum, Kistengang, Quartier und Brücke, eigenes Cockpit, Probeflug und Kauf bei Amboss oder am Aufsteller.
- Der Bohrlaser sitzt im Rammkopf. Der Kopf fährt vor einer Ader auf, erst dann feuert der Laser. Reichweite 140 m, sauber gebrochen vierfache Ausbeute gegenüber dem Handbohrer. Technik und Bedienung wie beim Meißel (js/bohrlaser.js, je Schiff eingestellt).
- Die 120 Kisten sind von außen, vom Kistengang aus und auf der Anzeige einzeln zu sehen.
- Meißel und Rammbock stehen zusammen auf Platz EISENHART, jeder mit eigenem Aufsteller. Eigene Schiffe landen auf ERZANNAHME und VERLADUNG.
- Ertrag als Barren, mit nachgebenden Preisen: rund 1.354.000 / 1.969.000 / 4.440.000 ★ je Stunde (vorn / mitte / außen). Tabelle in Astro/konzept/WIRTSCHAFT.md.
- Spielstand bleibt Version 9. Neuer Test trammbock.
- Geänderte Dateien: Astro/js/r40anzeigen.js, Astro/js/daten/rammbock.js (neu), Astro/js/ (bohrlaser, bord, cockpit, eisentafeln, raffinerie, ships, wirtschaft), Astro/js/daten/schiffsraeume.js, Astro/js/kern/ (asset, vertrag), Astro/modelle/ (r40, si-r40, cp-r40 neu), Astro/werkstatt/ (rammbock, rammbock_innen, rammbock_cockpit neu; eisenhart), Astro/tests/, Astro/konzept/WIRTSCHAFT.md, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (5)

### Astro räumt auf 1.74: Handelsstation Silberhafen, bewegliche Preise und Lieferaufträge (Teil 13, Schritte T13-6 und T13-7)
- Neue Station Silberhafen, 2.600 m vom Depot: begehbares Handelsschiff mit Markthalle, Händler Groschen, Kurstafeln und zwei Landeplätzen (große Schiffe auf LIEFERUNGEN, kleine auch auf GÄSTE). Eigenes Sprungziel.
- Groschen kauft Barren aus Platin und Helium-3 zum vollen Preis, rohes Erz für 50 % und Schrott 10 % unter dem Recycler. Die Waage in Nyra's Hochofen nimmt dafür nur noch rohes Erz.
- Preise schwanken um bis zu 10 %. Eigene Verkäufe drücken den Preis an dieser Stelle, der Druck halbiert sich alle 40 Minuten, unter die Hälfte fällt er nie. Das gilt auch für Biber.
- Lieferaufträge an der Auftragstafel: Fracht zwischen den Stationen und Bestellungen für Barren, höchstens drei gleichzeitig. Fracht belegt den Laderaum. Anzeige und Zielmarken zeigen den nächsten Halt.
- Weit entfernte Stationen werden in zwei Zeichenaufrufen gezeichnet (js/ort.js, gilt für Raffinerie und Handelsstation).
- Zwei neue Aufträge, drei Erfolge. Durchrechnung in Astro/konzept/WIRTSCHAFT.md.
- Spielstand bleibt Version 9, neue Felder markt und liefer. Neuer Test thandel.
- Geänderte Dateien: Astro/js/ (auslieferung, handelsstation, handelstafeln neu; data, erzkiste, main, ort, raffinerie, save, shipfly, tafeln, ui, werft, wirtschaft), Astro/js/daten/ (handelsort, lieferung, markt neu; ankauf), Astro/js/kern/asset.js, Astro/modelle/ (handel.glb, handel-halle.glb neu), Astro/werkstatt/ (handelsstation, handelsstation_innen neu; werftteile), Astro/tests/, Astro/konzept/WIRTSCHAFT.md, Astro/style.css, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (4)

### Astro räumt auf 1.73: Bergbauschiff Meißel M5 mit regelbarem Bohrlaser (Teil 13, Schritt T13-5)
- Meißel M5 (24 m, 20 Erzkisten = 10.000 Teile, 55 m/s, 600.000 ★) bei Eisenhart Industrie: begehbar mit Kabine, Arbeitsraum und Schleuse, eigenes Cockpit, Probeflug und Kauf bei Amboss oder am Aufsteller auf Platz EISENHART. Ein Ausstellungsstück steht in der Halle.
- Bohrlaser: heizt eine ganze Erzader auf, das Mausrad regelt die Leistung. Im grünen Bereich bricht sie sauber (doppelte Ausbeute gegenüber dem Handbohrer), zu heiß platzt sie (40 % bleiben). Jede Erzart hat eigene Werte, Reichweite 90 m.
- Loses Erz treibt vor dem Asteroiden, das Saugmaul holt es an Bord, zu Fuß lässt es sich auch einsammeln. Die Kisten am Heck zeigen die Ladung.
- Anzeigen für Hitze, Riss, Leistung, Erzprobe, Kisten und Radar im Cockpit und in der Bohrwarte, Leistungshebel und Zeiger bewegen sich mit.
- Schiffe von Eisenhart stehen an der Raffinerie im Licht der Masten. Der Probeflug fasst eine Kiste Erz zum Rohpreis.
- Ertrag als Barren: rund 600.000 / 871.000 / 1.849.000 ★ je Stunde (vorn / mitte / außen). Tabelle in Astro/konzept/WIRTSCHAFT.md.
- Spielstand bleibt Version 9. Neuer Test tbohrlaser.
- Geänderte Dateien: Astro/js/bohrlaser.js, Astro/js/daten/bohrlaser.js, Astro/tests/tbohrlaser.cjs (neu), Astro/js/ (bord, cockpit, eisentafeln, erzkiste, m5anzeigen, main, raffinerie, shipfly, ships, ui, wirtschaft), Astro/js/daten/ (eisenhart, schiffsraeume), Astro/js/kern/ (asset, vertrag), Astro/tests/, Astro/hud.css, Astro/index.html, Astro/konzept/WIRTSCHAFT.md, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (3)

### Astro räumt auf 1.72: Raffinerie „Nyra's Hochofen“ mit Eisenhart Industrie (Teil 13, Schritt T13-4)
- Neue Station 1.700 m vom Depot, auf einem Asteroiden: drei Öfen, Schmelzmeisterei, Barrenlager, drei Landeplätze (MF-40 und Wal nur auf der Verladung) und die Halle von Eisenhart Industrie mit Händler Amboss. Begehbar, mit eigener Kollision, Sprungziel, Marke in Radar und Kompass.
- Schmelzaufträge: je Ofen eine Erzsorte, höchstens 120 Kisten, 2 Minuten plus 5 Sekunden je Kiste. Sie laufen nach der Uhr weiter, auch wenn das Spiel zu ist. Barren liegen sichtbar in den Kisten am Anzug und zählen im Laderaum wie Erz.
- Ankauf: Biber zahlt für Eisen, Kupfer und Titan den vollen Barrenpreis, die Waage der Raffinerie nimmt rohes Erz (45 %) sowie Barren aus Platin und Helium-3 (80 %). Alle Preise laufen über eine Funktion in js/daten/ankauf.js.
- Nach dem ersten Besuch der Raffinerie wird Erz bei der Landung auf Depot-01 nicht mehr automatisch verkauft.
- Gemeinsame Grundlage für alle Stationen draußen (js/ort.js), die Nordstern-Werft nutzt sie jetzt auch. Aus der Ferne wird die Raffinerie in zwei Zeichenaufrufen gezeichnet.
- Modelle für das Bergbauschiff Meißel liegen schon im Ordner, im Spiel erscheint es mit T13-5.
- Zwei neue Aufträge, zwei Erfolge. Spielstand bleibt Version 9, neue Felder barren, schmelze und ortPad. Neuer Test traffinerie. Tabelle in Astro/konzept/WIRTSCHAFT.md.
- Geänderte Dateien: Astro/js/ort.js, Astro/js/raffinerie.js, Astro/js/eisenlook.js, Astro/js/eisentafeln.js, Astro/js/m5anzeigen.js, Astro/js/daten/ (ankauf, schmelze, eisenhart) (neu), Astro/js/ (bedienung, bord, data, erzkiste, interior, main, save, shipfly, station, tafeln, ui, walbord, werft, wirtschaft), Astro/js/kern/ (asset, oberflaeche), Astro/modelle/ (raffinerie, raffinerie-halle, m5, si-m5, cp-m5 neu), Astro/tex/ (eisen-* neu), Astro/werkstatt/, Astro/tests/, Astro/hud.css, Astro/style.css, Astro/index.html, Astro/konzept/WIRTSCHAFT.md, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026 (2)

### Astro räumt auf 1.71: Asteroidenfeld mit fünf Erzen (Teil 13, Schritt T13-3)
- 111 Asteroiden zwischen 1.900 und 2.900 m, drei Teile, neun Riesen. Eigene Formen und Oberflächen mit Staub, Rissen, Erzadern und Eigenschatten. Weit entfernte Asteroiden werden gemeinsam gezeichnet.
- Fünf Erze (Eisen, Kupfer, Titan, Platin, Helium-3). Der Scanner zeigt den Inhalt, der Bohrer bricht Brocken heraus, das Erz liegt sichtbar in bis zu drei Kisten am Anzug und zählt im Schiff als Laderaum (eine Kiste = 500 Teile).
- Der Recycler in Depot-01 kauft Erz roh für 45 % des Barrenpreises. Abgebautes Erz wächst nach einer Stunde nach.
- Bergbau-Boje als Sprungziel, sie lädt Akku und Sauerstoff. Strahlung nur im äußeren Teil. Weltgrenze 4.000 m.
- Schürfdrohnen fliegen ins Asteroidenfeld, ihr Verdienst steht im Drohnenbericht. Der Skorpion bohrt kleine Asteroiden. Mondbrocken im Schrottfeld entfernt.
- Preise: Bohrer 15.000 / 120.000 / 600.000 ★, Schürfdrohnen 250.000 / 750.000 / 2.000.000 ★. Zwei neue Aufträge, drei Erfolge. Tabelle in Astro/konzept/WIRTSCHAFT.md.
- Spielstand bleibt Version 9, neue Felder erz, erzfeld und erzArten. Neuer Test tasteroiden.
- Geänderte Dateien: Astro/js/asteroiden.js, Astro/js/erzkiste.js, Astro/js/felslook.js, Astro/js/daten/erz.js (neu), Astro/js/ (bergung, bohrer, bord, data, funde, harpune, interior, main, player, save, shipfly, ships, truemmer, ui, walbord, werft, wirtschaft, wrecks), Astro/js/daten/gebiete.js, Astro/js/kern/asset.js, Astro/modelle/ (asteroiden.bin, boje.glb, erze.glb neu), Astro/tex/ast-*.jpg (neu), Astro/tex/erzeugen_asteroid.py, Astro/werkstatt/ (asteroiden, boje, erze), Astro/tests/, Astro/hud.css, Astro/index.html, Astro/konzept/WIRTSCHAFT.md, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 24.12.2026

### Astro räumt auf 1.70: Wal W56 und neue Oberflächen für alle Schiffe (Teil 12, Schritt T12-5)
- Wal W56 (56 m, 250.000 Teile, 7 Mio. ★) steht auf der Nordstern-Werft in Dock 3 statt des Rohbaus: begehbar mit Panoramadeck, Quartier, Laderaum und Drohnendeck, eigenes Cockpit, Probeflug und Kauf wie bei Libelle und Skorpion.
- Vier Schiffsdrohnen (Taste G oder Leitstand) sammeln rund um den Wal. Der Recycler (Taste R oder Pult im Laderaum) verkauft die Ladung unterwegs gegen 10 % Gebühr.
- Die Oberflächen aus 1.68 gelten jetzt für alle Schiffe, Cockpits, Innenräume und Werkzeuge. Außen Hüllplatten und Gebrauchsspuren, gerippte Container ohne Plattenfugen, innen Tränenblech, Stoff, Leder, Holz und gebürstetes Metall.
- Innenräume: Aus den Deckenleuchten werden Lampen, die Glanzlichter geben (die nächsten acht, niedrige Grafik drei). Metall wird im Lampenlicht nicht mehr schwarz.
- Strukturbilder laden früher. Bis sie da sind, gilt eine neutrale Fläche statt einer dunklen.
- Libelle, Skorpion, B1 und MF-40: Wände reichen unter den Boden (keine hellen Punkte mehr am Rand), die Lichtleiste sitzt auf den Türen.
- Neuer Test twal.
- Geänderte Dateien: Astro/js/walbord.js (neu), Astro/js/bord.js, Astro/js/cockpit.js, Astro/js/interior.js, Astro/js/main.js, Astro/js/shipfly.js, Astro/js/ships.js, Astro/js/ui.js, Astro/js/werft.js, Astro/js/werkzeug-glb.js, Astro/js/wirtschaft.js, Astro/js/daten/schiffsraeume.js, Astro/js/daten/werft.js, Astro/js/kern/ (asset, oberflaeche, vertrag), Astro/modelle/ (w56, cp-w56, si-w56 neu; si-b1, si-l3, si-mf40, si-s8, werft, werft-halle), Astro/tests/, Astro/werkstatt/, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (18)

### Astro räumt auf 1.69: Drohnen einteilen, Drohnenbericht und neue Preise (Teil 13, Schritt T13-2)
- Hank: Sammler mit − und + auf Rand, Mitte und Kern verteilen, alle in eine Zone schicken oder Hank verteilen lassen (bestmöglich). Neue Drohnen werden gleich eingeteilt. Eine in 1.67 gewählte Zone bleibt.
- Bericht bei Hank: Verdienst heute, letzte sieben Tage und insgesamt, je Zone, Greifer und Anteil ohne Spiel. „Willkommen zurück“ zeigt den Verdienst je Zone.
- Sammler bekommen in jeder Zone höchstens 40 % des Nachschubs (vorher 25 % und nur in einer Zone).
- Preise: Sammler, Ladung und Antrieb zusammen 1,73 statt 3,2 Mio. ★. Schild-Generator, Strahlungsschild und Harpune ab Stufe 2 billiger, Anzug-Akku Stufe 2 bis 4 teurer, Tagesaufträge zahlen mehr, Schrott in der Mitte ist wertvoller. Schiffspreise unverändert. Tabelle in Astro/konzept/WIRTSCHAFT.md.
- Spielstand bleibt Version 9, neue Felder droneZonen und drohnenBuch. Neuer Test tdrohnen.
- Geänderte Dateien: Astro/js/data.js, Astro/js/daten/betrieb.js, Astro/js/daten/gebiete.js, Astro/js/daten/schrott.js, Astro/js/drones.js, Astro/js/main.js, Astro/js/save.js, Astro/js/schrott.js, Astro/js/ui.js, Astro/js/wirtschaft.js, Astro/style.css, Astro/konzept/WIRTSCHAFT.md, Astro/tests/tdrohnen.cjs (neu), Astro/tests/README.md, Astro/tests/tbetrieb.mjs, Astro/tests/tfeld.cjs, Astro/tests/tschaufunde.cjs, Astro/tests/twirtschaft.mjs, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (17)

### Astro räumt auf 1.68: Nordstern-Werft mit feinen Teilen, echten Oberflächen und Lampenlicht (Teil 12)
- Die Werft hatte glatte Farbflächen ohne Struktur und kein Lampenlicht. Jetzt hat sie die Teilung und den Detailgrad von Depot-01: Bodenplatten mit Fugen und Tränenblech, Kabelkanäle, Wandtafeln, Gitter, Landezeichen, Masten, Leuchtfeuer, Tore, Hallenboden, Tresen, Pflanzen und Bänke. Aufbau, Wege und Hindernisse sind gleich geblieben.
- Neue Oberflächen (js/kern/oberflaeche.js): Fugen, Kratzer, Tränenblech, Stoff, Leder, Gummi und Guss rechnet der Shader aus der Lage im Modell. Sie gelten vorerst nur für die Werft, die Schiffe sehen aus wie bisher.
- Lampen: Leuchterring in der Kuppelhalle, Masten an den Docks, Leuchten über den Toren. Sie beleuchten nur die Werft, draußen zählen die nächsten acht (niedrige Grafik: vier). Der Hallenboden spiegelt die Halle.
- Geänderte Dateien: Astro/js/kern/oberflaeche.js (neu), Astro/js/werft.js, Astro/js/ships.js, Astro/tex/s-*.jpg (neu), Astro/tex/erzeugen_flaechen.py (neu), Astro/modelle/werft.glb, Astro/modelle/werft-halle.glb, Astro/werkstatt/werftteile.py (neu), Astro/werkstatt/werft.py, Astro/werkstatt/innenausbau.py, Astro/werkstatt/README.md, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (16)

### Astro räumt auf 1.67.1: Kein Durchfallen mehr an der Schiffsluke, Bett in der Libelle flackert nicht mehr
- Ursache: Der Boden der Schleusenkammer trug nur, solange die Luke mehr als 60 % offen war. Beim Schließen fiel Astro rund eine Sekunde lang durch. Jetzt trägt er immer, solange Astro in der Kammer steht (alle begehbaren Schiffe, Depot-01 und Nordstern-Werft).
- Aussteigen erst, wenn die Rampe liegt. Unter der ausfahrenden Rampe wird Astro nach vorne weggeschoben. Oben in der Kammer und auf der Rampe bleibt man nicht mehr am Rand hängen. Die Augenhöhe springt beim Wechsel an Bord nicht mehr.
- Libelle: Die Rückwand der Koje lag genau in der Bordwand. Koje und Küche richten sich jetzt nach der schrägen Wand, Deckenlichter sitzen frei, Dosen stecken nicht mehr in der Kaffeemaschine. MF-40: schiefes Lüftungsgitter entfernt.
- Neuer Test tluke (Luke Bild für Bild bei jedem begehbaren Schiff) und Prüfskript werkstatt/flackern.py (sucht Flächen in derselben Ebene).
- Geänderte Dateien: Astro/js/bord.js, Astro/js/interior.js, Astro/js/werft.js, Astro/modelle/si-l3.glb, Astro/modelle/si-mf40.glb, Astro/werkstatt/innenausbau.py, Astro/werkstatt/libelle_innen.py, Astro/werkstatt/mf40_innen.py, Astro/werkstatt/flackern.py (neu), Astro/tests/tluke.cjs (neu), Astro/tests/README.md, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (15)

### Astro räumt auf 1.67: Fester Ort am Mond und ein großes Schrottfeld (Teil 13, Schritt T13-1)
- Depot-01 steht fest am Mond. Die acht Sektoren, die Gebiete L1, Mondorbit und GEO-Friedhof und die Reisekarte sind weg. Der Stationsantrieb bleibt sichtbar, hat aber keine Funktion.
- Ein Schrottfeld 300 bis 900 m vor der Station mit den Zonen Rand (30.000 Teile), Mitte (45.000) und Kern (120.000). Alles ist von Anfang an offen, 40 Wracks, nach innen größer.
- Nachschub: Eine leere Zone ist nach rund einer Stunde wieder voll, auch bei geschlossenem Spiel. Zerlegte Wracks kommen nach einer Stunde neu, aber nie direkt vor Astro.
- 21 Aufträge für das neue Feld, erreichte Aufträge und Erfolge bleiben. Der Stationsbetrieb startet mit dem ersten eigenen Schiff. Das Modul „Raffinerie“ heißt jetzt Schmelzofen.
- Spielstand Version 9: automatische Umwandlung aller alten Stände, der Stationsantrieb wird voll erstattet. Der alte Stand bleibt als Sicherung unter „astro-aufraeumen-v1-sicherung“ auf dem Gerät. Ein Fenster zeigt einmal, was sich geändert hat.
- Radar: Liegen Zonen übereinander, trägt nur die nähere ihren Namen.
- Spiele-Seite: Erfolge und Spielstand-Anzeige für Astro angepasst.
- Neue Tests: tumzug (Umwandlung mit echten Ständen aus 1.65), tfeld, tkern (vorher tgeo), tsturm (vorher tl1). tmond und treise entfallen.
- Geänderte Dateien: Astro/exe/package.json, Astro/hud.css, Astro/index.html, Astro/js/bohrer.js, Astro/js/data.js, Astro/js/daten/bauteile.js, Astro/js/daten/betrieb.js, Astro/js/daten/gebiete.js, Astro/js/daten/raeume.js, Astro/js/daten/schrott.js, Astro/js/daten/werft.js, Astro/js/deko.js, Astro/js/depot.js, Astro/js/drones.js, Astro/js/frachter.js, Astro/js/gfx.js, Astro/js/harpune.js, Astro/js/interior.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/main.js, Astro/js/save.js, Astro/js/schaufunde.js, Astro/js/schrott.js, Astro/js/shipfly.js, Astro/js/station.js, Astro/js/sturm.js, Astro/js/tools.js, Astro/js/ui.js, Astro/js/wirtschaft.js, Astro/js/world.js, Astro/js/wrecks.js, Astro/konzept/VERTRAG.md, Astro/konzept/WIRTSCHAFT.md, Astro/neu.md, Astro/style.css, Astro/tests/README.md, Astro/tests/staende/anfang-1.65.json (neu), Astro/tests/staende/geo-1.65.json (neu), Astro/tests/staende/mond-1.65.json (neu), Astro/tests/tanzeige.cjs, Astro/tests/tbau.cjs, Astro/tests/tbergung.cjs, Astro/tests/tbetrieb.cjs, Astro/tests/tbetrieb.mjs, Astro/tests/tfeld.cjs (neu), Astro/tests/tfund.cjs, Astro/tests/tgeo.cjs (weg), Astro/tests/tkern.cjs (neu), Astro/tests/tkosten.cjs, Astro/tests/tleistung.cjs, Astro/tests/tmond.cjs (weg), Astro/tests/treise.cjs (weg), Astro/tests/tschaufunde.cjs, Astro/tests/tschiffe.cjs, Astro/tests/tschrott.cjs, Astro/tests/tspiel.cjs, Astro/tests/tsturm.cjs (vorher tl1.cjs), Astro/tests/tumzug.cjs (neu), Astro/tests/twartung.cjs, Astro/tests/twerkzeug.cjs, Astro/tests/twirtschaft.mjs, Spiele/index.html, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (14)

### Astro räumt auf 1.65.1: Station blendet nicht mehr, HUD im Windows-Programm wieder da
- Ursache: Der Sonnensturm hat das Glühen auf das 2,4-Fache verstärkt, auch drinnen und auf den Pads. Dazu zählte der Sonnenglanz auf Pad-Rändern und Wänden ungebremst mit. Jetzt sind es im Sturm nur noch 25 % mehr.
- Das Glühen hat einen Deckel (BLOOM_DECKEL in js/gfx.js), draußen ist es schwächer (0,3 statt 0,4) und beginnt später (Schwelle 1,15 statt 0,95). Im Inneren der Räume bleibt die Schwelle gleich.
- Außenhaut und Pad-Ränder matter und etwas dunkler, weiße Außenlampen und Fensterbänder schwächer.
- HUD im Windows-Programm wieder da: hud.css wurde seit 1.58 nicht mit eingepackt. Der Kurztest beim Bauen prüft jetzt Stylesheets und HUD (HUD=ok).
- Test taussen prüft Deckel und Sturmstärke.
- Geänderte Dateien: Astro/js/gfx.js, Astro/js/sturm.js, Astro/js/station.js, Astro/tests/taussen.cjs, Astro/index.html, Astro/exe/package.json, Astro/exe/main.js, .github/workflows/astro.yml, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (13)

### Astro räumt auf 1.65: Skorpion S8, der Berger (Teil 12, Schritt T12-4)
- Neues Schiff Skorpion S8 auf der Nordstern-Werft (Dock 2, 38 m, 4.000.000 ★, 40.000 Teile, 80 m/s, Saugdüse 450, Laser 8.000). Kaufen, Ansehen und Probeflug wie bei der Libelle.
- Bergungswerkzeuge vom Pilotensitz (js/bergung.js): Die rechte Maustaste wählt selbst. Funksatellit: Harpune aus dem Schwanz (150 m). Mondbrocken: Bohrer am linken Arm (rund 20 m). Sonst: Schneidlaser aus der Schere. Kein Strom aus dem Anzug, Halten nimmt gleich das nächste Stück.
- Begehbar: Schleuse, Laderaum mit Harpunenwinde, Werkstatt mit Küche und Sitzecke, Treppe, Brücke mit Koje. Neues Cockpit mit Anzeigen für Harpune und Bohrer.
- Die Baustelle in Dock 2 ist weg, Biber hat neue Sprüche, in der Kuppelhalle steht das fertige Modell.
- Sitz und Saugpunkt eines Schiffs werden neu gemessen, sobald die Modelldatei geladen ist.
- Geänderte Dateien: Astro/js/bergung.js (neu), Astro/js/main.js, Astro/js/shipfly.js, Astro/js/ships.js, Astro/js/cockpit.js, Astro/js/ui.js, Astro/js/werft.js, Astro/js/wirtschaft.js, Astro/js/daten/schiffsraeume.js, Astro/js/daten/werft.js, Astro/js/kern/asset.js, Astro/js/kern/vertrag.js, Astro/modelle/s8.glb, si-s8.glb, cp-s8.glb (alle neu), Astro/modelle/werft.glb, werft-halle.glb, Astro/werkstatt/skorpion.py, skorpion_innen.py (neu), cockpit.py, werft.py, README.md, Astro/tests/tbergung.cjs (neu), twerft.cjs, tbord.cjs, tschiffe.cjs, tmodelle.cjs, README.md, Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 23.12.2026 (12)

### Astro räumt auf 1.64: Nordstern-Werft mit Händler Biber und Libelle L3 (Teil 12, Schritte T12-1 bis T12-3)
- Zweite Station rund 1 km neben Depot-01: Stern mit fünf Docks (Ø 224 m), Kuppelhalle, Fährdock. Eigener Entwurf. Man läuft dort in der echten Außenwelt, mit Schwerkraft auf den Decks und Luft in der Halle.
- Händler „Biber“ baut Schiffe nach Tieren. Skorpion und Wal stehen als Rohbau in den Docks, kaufen kann man sie noch nicht.
- Neues Schiff Libelle L3 (17 m, 1.200.000 ★): begehbar, eigenes Cockpit, 130 m/s, Bordscanner 400 m, Goldsieb (Goldbolzen bringen 50 % mehr). Vor dem Kauf ansehen, 3 Minuten Probeflug, Kauf am Dock oder bei Biber.
- Fähre gratis an jedem Schiffsterminal, auch ohne Schiff. Eigene Schiffe landen auf dem Besucherpad und werden dort betankt. Zielmarke, Radar und Kompass zeigen die Werft.
- Neuer Schiffsort „werft“ im Spielstand (shipAt), alte Spielstände laufen weiter. Während Fähre und Probeflug wird nicht gespeichert.
- js/bord.js arbeitet jetzt an jedem Pad: Depot-01, Werft und Ausstellungsschiffe.
- Geänderte Dateien: Astro/js/werft.js (neu), Astro/js/daten/werft.js (neu), Astro/js/daten/schiffsraeume.js, Astro/js/bord.js, Astro/js/main.js, Astro/js/interior.js, Astro/js/bedienung.js, Astro/js/tafeln.js, Astro/js/ui.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/cockpit.js, Astro/js/station.js, Astro/js/padleben.js, Astro/js/wirtschaft.js, Astro/js/kern/asset.js, Astro/js/kern/vertrag.js, Astro/hud.css, Astro/modelle/werft.glb, werft-halle.glb, l3.glb, si-l3.glb, cp-l3.glb (alle neu), Astro/werkstatt/werft.py, nordstern.py, libelle.py, libelle_innen.py, skorpion.py, wal.py (alle neu), Astro/werkstatt/cockpit.py, Astro/werkstatt/README.md, Astro/tests/twerft.cjs (neu), Astro/tests/tbord.cjs, tmodelle.cjs, tschiffe.cjs, README.md, Astro/index.html, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (11)

### Astro räumt auf 1.63: Begehbare Schiffe B1 und MF-40 (Teil 6, Schritt T6-5)
- Bergungsschlepper B1 und Müllfrachter MF-40 haben eine Luke mit ausfahrender Rampe und Schleusenkammer in der rechten Flanke. Dahinter liegt der ganze Innenraum: B1 mit Laderaum, Kabine, Treppe und Brücke, MF-40 mit Eingangshalle, Mannschaftsdeck, Ladegang, Maschinenraum und Brücke.
- Im Flug vom Pilotensitz aufstehen (Taste B), das Schiff hält die Position. Durch die Schleuse ins All und zurück. Nach dem Landen steht Astro auf der Brücke. Der schnelle Weg (am Schiff F: einsteigen und starten) bleibt, die Notleiter führt direkt aufs Pad.
- An Bord: Anzug laden, ausruhen und speichern, Kaffee, Bildschirme mit den echten Werten des Cockpits. Schrottwürfel (B1) und Leuchten an den 24 Ladeklappen (MF-40) zeigen den Füllstand.
- Neue Technik für alle weiteren Schiffe: js/bord.js, Daten je Schiff in js/daten/schiffsraeume.js, Baukasten werkstatt/innenausbau.py und einstieg.py. Das Licht der Räume ist in die Eckfarben gerechnet.
- Modelldateien von B1 und MF-40 sind kleiner (8-Bit-Normalen und Eckfarben), die Innenräume laden erst, wenn das Schiff am Pad steht oder fliegt.
- Kollision am Pad: Der Rumpf ist jetzt aus mehreren Kästen statt einer großen Hüllbox, man kommt näher heran.
- Geänderte Dateien: Astro/js/bord.js (neu), Astro/js/daten/schiffsraeume.js (neu), Astro/js/main.js, Astro/js/interior.js, Astro/js/bedienung.js, Astro/js/ui.js, Astro/js/gfx.js, Astro/js/ships.js, Astro/js/kern/asset.js, Astro/modelle/si-b1.glb (neu), Astro/modelle/si-mf40.glb (neu), Astro/modelle/b1.glb, Astro/modelle/mf40.glb, Astro/werkstatt/innenausbau.py (neu), Astro/werkstatt/einstieg.py (neu), Astro/werkstatt/b1_innen.py (neu), Astro/werkstatt/mf40_innen.py (neu), Astro/werkstatt/b1.py, Astro/werkstatt/mf40.py, Astro/werkstatt/bausteine.py, Astro/werkstatt/README.md, Astro/tests/tbord.cjs (neu), Astro/tests/tmodelle.cjs, Astro/tests/README.md, Astro/index.html, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
## 23.12.2026 (10)

### Astro räumt auf 1.62: Mehr Leben auf der Station (Teil 7, T7-4)
- Aufzug mit Aussicht: Kabine mit Fenstern und Rollläden, die sich während der Fahrt öffnen. Dahinter die echte Außenwelt, gesehen von einer Schiene außen am Turm. Von außen fährt dort eine gläserne Kabine.
- Leben an den Pads: je Pad ein Lotse mit Leuchtstäben, ein begehbarer Serviceplatz mit Kabine und Geländer und Landefeuer am Rand. Lotse und Lichter reagieren auf Anflug, Lift, Versorgungsfrachter und Besuch.
- Fünf Frachtdrohnen fliegen Kisten zwischen Dach und Pads. Das Pendelschiff PS-1 „Möwe“ (eigener Entwurf) landet ab und zu auf A1, B2 oder D2 und räumt das Pad sofort, wenn Astro es braucht.
- Dach: Drohnenplatz auf der Leitstelle, Radarkuppel, Lüfter mit drehenden Rädern, Leitungen und Antennen.
- Gezeichnet wird das alles nur, wenn man es sehen kann. Im Atrium bleibt die Zahl der Zeichenaufrufe unter der Grenze von 450.
- Neuer Test Astro/tests/tpads.cjs. Preise, Werte und Spielstand sind unverändert.
- Geänderte Dateien: Astro/js/panorama.js (neu), Astro/js/dach.js (neu), Astro/js/padplatz.js (neu), Astro/js/padleben.js (neu), Astro/js/aufzug.js, Astro/js/station.js, Astro/js/interior.js, Astro/js/gfx.js, Astro/js/deko.js, Astro/js/main.js, Astro/js/daten/station.js, Astro/js/daten/raeume.js, Astro/tests/tpads.cjs (neu), Astro/tests/taussen.cjs, Astro/tests/README.md, Astro/index.html, Astro/exe/package.json, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (9)

### Astro räumt auf 1.61: Schrott und Wracks ganz neu (Teil 11)
- Alle neun Wrackarten neu nach eigenem Entwurf aus der Modell-Werkstatt (neue Datei Astro/modelle/wracks.glb): Raketenstufe, Satellit, Kapsel, Tank, Stationsmodul, Funksatellit, Raumsonde, Lander und Mondbrocken, mit aufgerissenen Hüllen, Innenleben, zerknitterter Goldfolie, Ruß und flackerndem Notlicht.
- Acht Formen für Wracksegmente, passend zur Wrackart, mit türkis blinkender Bergungsbake. Neue Panzerplatten.
- 16 Kleinteile und vier gepresste Schrottballen (neue Datei Astro/modelle/schrott.glb), neu dabei Feder und Ventil. Netzpakete mit geknotetem Netz und echtem Inhalt.
- Je drei Detailstufen und nur ein Material je Kleinteil: etwa halb so viele Zeichenaufrufe im Trümmerfeld wie vorher.
- Trefferkugeln, Stücke für Harpune und Bohrer, Lage und Wert der Teile und der Spielstand sind unverändert. Fehlen die Modelldateien, bleiben die bisherigen einfachen Modelle stehen.
- Geänderte Dateien: Astro/werkstatt/truemmer.py (neu), Astro/werkstatt/wracks.py (neu), Astro/werkstatt/schrott.py (neu), Astro/werkstatt/README.md, Astro/modelle/wracks.glb (neu), Astro/modelle/schrott.glb (neu), Astro/js/truemmer.js (neu), Astro/js/wrecks.js, Astro/js/funde.js, Astro/js/models.js, Astro/js/world.js, Astro/js/kern/asset.js, Astro/tests/tmodelle.cjs, Astro/tests/README.md, Astro/index.html, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (8)

### Astro räumt auf 1.60: Neue Werkzeuge in der Hand (Teil 10)
- Alle neun Werkzeuge neu nach eigenem Entwurf aus der Modell-Werkstatt (neue Datei Astro/modelle/werkzeuge.glb): Kescher, Saugi 3000, Traktorstrahl, Netzgranate, Schneidlaser, Sprengladung, Reparaturgerät, Harpune und Bohrer im Look von Station und Schiffen.
- Handschuhe und Ärmel des Raumanzugs halten die Werkzeuge (neue Datei Astro/modelle/hand.glb), große Werkzeuge mit beiden Händen.
- Bewegliche Teile: Turbine und Glastank am Saugi, Greiffinger am Traktorstrahl, glühende Kühlrippen am Schneidlaser, Drahtspule am Reparaturgerät, Seiltrommel an der Harpune.
- Bildschirm an acht Werkzeugen (Rucksack, Reichweite, Hitze, Seilspannung, Bohrung, Zünder), rote Warnung bei wenig Akku. Die Sprengladung am Wrack zählt sichtbar herunter.
- Energienetz von Kescher und Netzgranate türkis. Das Werkzeug läuft der Blickdrehung leicht nach.
- Behoben: Strahlen begannen neben der Mündung, wenn der Bildwinkel über 70° lag.
- Fehlen die Modelldateien, bleiben die bisherigen einfachen Modelle stehen. Bedienung, Werte und Preise sind unverändert.
- Geänderte Dateien: Astro/werkstatt/werkzeuge.py (neu), Astro/werkstatt/hand.py (neu), Astro/werkstatt/README.md, Astro/modelle/werkzeuge.glb (neu), Astro/modelle/hand.glb (neu), Astro/js/werkzeug-glb.js (neu), Astro/js/tools.js, Astro/js/harpune.js, Astro/js/wrecks.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/twerkzeugmodelle.cjs (neu), Astro/tests/README.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (7)

### Astro räumt auf 1.59: Menüs und Läden im neuen Look (Teil 9, Schritt T9-2)
- Startbildschirm, Pause, Einstellungen, Steuerung, Läden, Schiffsdialog und Werkstatt in Graphit und Türkis, Orange für Geld. Warnstreifen und gelbe Flächen sind weg.
- Zustände (gewählt, hier, läuft, erledigt) zeigen sich über die Fläche statt über Rahmen. Bezahlbare Module sind bei „Station ausbauen“ am türkisen Knopf zu erkennen.
- Einstellungen: Name, Regler und Wert in einer Zeile. Steuerung: Tasten in zwei Spalten. Startbild: Titel und Menü an den Rändern, die Station bleibt frei zu sehen.
- Geänderte Dateien: Astro/style.css, Astro/index.html, Astro/js/ui.js, Astro/js/main.js, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (6)

### Astro räumt auf 1.58: Neues HUD (Teil 9, Schritt T9-1)
- Alle Anzeigen im Spiel neu im Look der Stationsbildschirme (Graphit, Türkis, Orange, Rot nur bei Gefahr). Die Regeln dafür stehen jetzt in einer eigenen Datei hud.css.
- Jede Lage zeigt nur das Nötige: Im Cockpit fällt weg, was die Bildschirme dort schon zeigen (im Eigenbau bleibt das Radar). In der Station verschwinden leerer Rucksack, voller Akku und voller Sauerstoff. Draußen erscheinen Stationswerte erst unter 25 %.
- Tank als eigener Balken in der Außenansicht des Schiffs, Tastenhinweise im Schiff blenden sich nach rund 15 Sekunden aus.
- Roter Bildrand bei wenig Sauerstoff, leerem Akku oder leerem Tank.
- Zielmarken: Pfeile am Rand liegen auf einem Oval um die Bildmitte und nie unter den Anzeigen oder über dem Cockpit-Pult. Bei zu dichten Marken behält nur die nähere ihren Text.
- Radar schärfer, mit Blickfeld und farbiger Legende. Werkzeugleiste kleiner, der Name steht nur über dem gewählten Werkzeug.
- Die Anzeigen wachsen mit dem Fenster, dazu neuer Regler „Größe der Anzeigen“ (70 bis 140 %).
- Geänderte Dateien: Astro/hud.css (neu), Astro/style.css, Astro/index.html, Astro/js/ui.js, Astro/js/main.js, Astro/neu.md, Astro/exe/package.json, Astro/tests/tanzeige.cjs, Astro/tests/tbetrieb.cjs, Astro/tests/README.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung
## 23.12.2026 (5)

### Astro räumt auf 1.57: Neuer Frachter „Pelikan“ und neue Bauteile (Teil 6, Schritt T6-4)
- Versorgungsfrachter VF-2 „Pelikan“ komplett neu nach eigenem Entwurf (neue Datei Astro/modelle/vf2.glb): langer Schnabel mit Kanzel, Kehlsack als Frachtraum mit sechs Wechselcontainern, vier Schwebetriebwerke an kurzen Flügeln, V-Leitwerk, Landebeine. 25 × 9 × 7 m, die 22 m breiten Solarflügel entfallen.
- Der Pelikan steht jetzt auf Pad B1, vorher schwebte er 3 m darüber. Beim Anflug richtet er sich waagerecht aus, beim Abflug hebt er erst ab und wendet dann, dazu Triebwerksstrahl. Lieferzeiten bleiben gleich.
- Alle 12 Bauteile der Werkstatt neu (neue Datei Astro/modelle/bauteile.glb, wird erst bei Bedarf geladen): heller Rumpf mit durchlaufender Lichtlinie, flache Kanzel, Triebwerk, Tank, Container, Saugdüse, Laser-Turm, Greifarm, Solarflügel, Schild-Generator, Scheinwerfer. Raster, Werte und Preise bleiben gleich, vorhandene Eigenbauten bekommen den Look automatisch.
- Eigenbauten haben jetzt drei Detailstufen, verdeckte Flächen zwischen Blöcken fallen weg, jedes Triebwerk hat einen Strahl.
- Fehler behoben: Ein Schiff, dessen Modelldatei später lud als andere, konnte beim alten Ersatzmodell bleiben.
- Test „Stationsbetrieb“ angepasst: Er prüft jetzt, dass der Frachter mit den Landebeinen auf dem Pad steht.
- Geänderte Dateien: Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/frachter.js, Astro/js/tafeln.js, Astro/js/bau/werkstatt.js, Astro/js/daten/bauteile.js, Astro/js/kern/asset.js, Astro/modelle/vf2.glb (neu), Astro/modelle/bauteile.glb (neu), Astro/werkstatt/pelikan.py (neu), Astro/werkstatt/bauteile.py (neu), Astro/werkstatt/bausteine.py, Astro/werkstatt/README.md, Astro/tests/tmodelle.cjs, Astro/tests/tbetrieb.cjs, Astro/exe/package.json, Astro/index.html, Astro/neu.md

## 23.12.2026 (4)

### Astro räumt auf 1.56: Bedienung mit Knöpfen (Teil 8) und kompakte Station (Teil 7, Schritte T7-1 bis T7-3)
- Neue Bedienung in der Station (neue Dateien js/bedienung.js und js/tafeln.js): F halten zeigt einen Mauszeiger, damit klickt man Knöpfe, Leute und Schiffe an. F tippen benutzt sofort, was vor einem liegt, E geht weiter wie bisher.
- Schiffsterminal (ASOP) an allen acht Pads neu: Liste der eigenen Schiffe mit Zustand, Bild, Länge, Laderaum und Tank, Auswahl des Landepads mit Hinweis (frei, belegt, zu klein), großer Knopf zum Rufen, Holen oder Einlagern, Fortschritt des Lifts.
- Außentüren der Pads mit Knopftafel innen und außen: Sie gehen nur noch auf Knopfdruck auf und schließen nach vier Sekunden, nie solange jemand in der Tür steht. Luftschleuse mit Pult, Druckanzeige und Knopf.
- Geschlossene Pad-Türen haben eine eigene Innenseite (Platten, Warnstreifen, Lichtkante), das Geländer der Stege beginnt erst vor dem Türrahmen.
- Aufzug auf jedem Deck (neue Datei js/aufzug.js): Ruftaste neben der Schiebetür, Kabine mit Decktafel zum Anklicken (Tasten 1 bis 5 gehen weiter), Fahrt rund fünf Sekunden.
- Neuer Aufbau der Station: stehender Turm mit fünf Decks (Oberdeck, Hauptdeck, Wohndeck, Betriebsdeck, Luxx-Deck) statt langem Zylinder. Farben, Materialien, Licht und Verkleidung aus Teil 5 bleiben.
- Alle acht Landepads liegen im Kranz um den Turm auf einem Tragring. Der Triebwerksblock ist weg, der Antrieb sitzt unten in der Achse, die Solarflügel hängen an vier Auslegern darüber.
- Gekaufte Module haben neue Plätze am Turm (Gewächshäuser, Wohnkapseln, Batterien, Tanks, Reaktor, Raffinerie, Container, Triebwerke, Schildplatten, Solarflügel), alle mit Kollision und erreichbaren Schadensstellen.
- Der ganze Turm ist fest: Kollision folgt der Außenwand, dazu Ausleger, Solarflügel, Knoten, Kräne und Antenne.
- Drinnen wird nur das eigene Deck gezeichnet. Schilder, Bodenleitlinien, Wege der Bewohner und Hilfetexte passen zum neuen Aufbau.
- Alte Spielstände laufen weiter: Astro wacht beim ersten Mal im Quartier auf, ein Schiff oder Astro an einer Stelle, wo jetzt der Turm steht, wird daneben ins Freie gesetzt.
- Tests an den neuen Grundriss und die Knöpfe angepasst, neuer Test tbedienung.cjs, neu geprüft: Aufzugfahrt zu allen Decks, Module, Kollision rund um den Turm, alte Spielstände.
- Geänderte Dateien: Astro/index.html, Astro/js/aufzug.js (neu), Astro/js/bau/werkstatt.js, Astro/js/bedienung.js (neu), Astro/js/daten/betrieb.js, Astro/js/daten/raeume.js, Astro/js/daten/station.js, Astro/js/deko.js, Astro/js/frachter.js, Astro/js/interior.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/main.js, Astro/js/player.js, Astro/js/station.js, Astro/js/tafeln.js (neu), Astro/js/turmhuelle.js (neu), Astro/js/ui.js, Astro/neu.md, Astro/style.css, Astro/exe/package.json, Astro/tests/
- Firestore-Regeln: keine Änderung

## 23.12.2026 (3)

### Astro räumt auf 1.55: Neuer Müllfrachter MF-40 (Teil 6, Schritt T6-3)
- Müllfrachter MF-40 außen komplett neu nach eigenem Entwurf: flacher Lokbug mit Fensterband und breitem Saugmaul, Andockringe, 24 Container in vier Farben in einem Rahmen aus Spanten, zwei Portalkräne auf Schienen, Antriebsblock mit vier kantigen Triebwerken und Kommandobrücke. Maße, Werte, Preis und Kollision bleiben gleich.
- Kommandobrücke innen neu aus der Modell-Werkstatt (neue Datei Astro/modelle/cp-mf40.glb): Fensterrahmen, helles Pult mit fünf Bildschirmen, Steuerhorn, Schubhebel, Dachkonsole. Blick auf das echte Frachtdeck, Kamera etwas tiefer und stärker geneigt.
- Triebwerksstrahl beim MF-40. Fehler behoben: Rotes und grünes Positionslicht am MF-40 waren vertauscht (links ist rot).
- Lange Texte auf den Bildschirmen werden nicht mehr abgeschnitten. In allen Cockpits ist der Fußraum unter dem Pult jetzt geschlossen, vorher schien dort das All durch.
- Geänderte Dateien: Astro/js/cockpit.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/kern/asset.js, Astro/modelle/mf40.glb, Astro/modelle/cp-mf40.glb (neu), Astro/modelle/cp-b1.glb, Astro/modelle/cp-k1.glb, Astro/werkstatt/mf40.py, Astro/werkstatt/cockpit.py, Astro/werkstatt/bausteine.py, Astro/werkstatt/README.md, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (2)

### Astro räumt auf 1.54: Neuer Bergungsschlepper B1 (Teil 6, Schritt T6-2)
- Bergungsschlepper B1 außen komplett neu nach eigenem Entwurf: breiter Panzer aus dunklem Kern und hellen Platten, Arbeitsbrücke mit großer schräger Scheibe, zwei Greifarme mit Scheren und Magnetplatten, Saugmaul und Schneidlaser unter der Brücke, Doppeltriebwerke mit vier Düsen, offenes Schleppdeck mit Winde und Heckgalgen. Maße, Werte, Preis und Kollision bleiben gleich.
- Arbeitsbrücke des B1 innen neu aus der Modell-Werkstatt (neue Datei Astro/modelle/cp-b1.glb): Fensterrahmen, Pult mit fünf Bildschirmen, zwei Steuerknüppel, Dachkonsole, Handwinde, Schwebeanzeige, Blick auf die echten Greifarme.
- Triebwerksstrahl beim B1. Fehler behoben: Rotes und grünes Positionslicht am B1 waren vertauscht (links ist rot).
- Tankbalken auf den Bildschirmen beginnt hinter dem Text und überdeckt ihn nicht mehr.
- Aufschriften an K1 und B1 in fetter Schrift, die 1 sah vorher wie ein I aus.
- Modell-Werkstatt: Schrift und Nieten brauchen weniger Flächen. tmodelle erlaubt für b1.glb jetzt 4,5 statt 3,5 MB (die Datei hat 4,4 MB).
- Geänderte Dateien: Astro/js/cockpit.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/kern/asset.js, Astro/modelle/b1.glb, Astro/modelle/k1.glb, Astro/modelle/cp-b1.glb (neu), Astro/werkstatt/b1.py, Astro/werkstatt/cockpit.py, Astro/werkstatt/schiffbau.py, Astro/werkstatt/bausteine.py, Astro/werkstatt/README.md, Astro/tests/tmodelle.cjs, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 23.12.2026 (1)

### Astro räumt auf 1.53: Neuer Kehrfix K1 (Teil 6, Schritt T6-1)
- Kehrfix K1 außen komplett neu nach eigenem Entwurf: flacher Keilrumpf aus dunklem Kern und hellen Platten, breites Saugmaul zwischen zwei Magnetzangen, gepfeilte Flügel, kantige Triebwerke, Tropfenkanzel, türkise Lichtlinien. Maße, Werte, Preis und Kollision bleiben gleich.
- Cockpit des K1 neu aus der Modell-Werkstatt (neue Dateien Astro/werkstatt/cockpit.py, Astro/modelle/cp-k1.glb, Astro/js/cockpit.js): Kanzelholme, Pult mit Schaltern, Schubhebel, Steuerknüppel, Dachkonsole, Schwebeanzeige mit Tempo, Kurs und Tank, Blick auf den echten Bug. Der Eigenbau nutzt dasselbe Cockpit mit seinem Bauplan, ohne K1-Bug.
- Bildschirme in allen Cockpits mit neuer, schärferer Optik.
- Triebwerksstrahl beim K1. Fehler behoben: Die Düsen der Schiffe aus Modelldateien leuchteten beim Gasgeben nicht heller.
- Fehler behoben: Rotes und grünes Positionslicht am K1 waren vertauscht (links ist rot).
- Neue Bausteine für Schiffsrümpfe in Astro/werkstatt/schiffbau.py. tmodelle prüft Cockpit, Strahl und Eigenbau.
- Geänderte Dateien: Astro/js/cockpit.js (neu), Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/kern/asset.js, Astro/modelle/k1.glb, Astro/modelle/cp-k1.glb (neu), Astro/werkstatt/schiffbau.py (neu), Astro/werkstatt/cockpit.py (neu), Astro/werkstatt/k1.py, Astro/werkstatt/bausteine.py, Astro/werkstatt/README.md, Astro/tests/tmodelle.cjs, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (8)

### Astro räumt auf 1.52: Neue Anbauten (Teil 5, Schritt T5-2)
- Alle Räume, die aus dem Hauptzylinder ragen, haben außen Platten, Eckpfosten, Dachränder mit Kollision, Lichtlinien, kleine Fenster und gemalte Lichtflecken für die Nachtseite (neue Datei Astro/js/anbauten.js). Schauraumdach mit Leitungsgraben und der Kennung „01“, Lounges mit neuer Dachkanzel.
- Rumpf von Ring, Triebwerk und Modulen ohne Fliesentextur, kräftige Fensterrahmen mit schlanken Pfosten.
- Pad-Türen und Luftschleuse neu: Türflügel, Rahmen, Leuchtschild, Geländer mit Knieleiste und Lichtlinie statt leuchtender Pfostenfüße.
- Fehler behoben: Die Stirnseiten des Zylinders ragten als schwarzer Keil in die Gänge C und D vor den Lounges. Die Außenhülle wird jetzt genau an der Raumgrenze abgeschnitten (neue Datei Astro/js/kern/schneiden.js), tkollision prüft das für alle Räume.
- Fehler behoben: Geländer quer vor der Tür zu Pad C2, flimmernde Wandstreifen an Raumecken, zu grelle Lampe über den Pad-Türen. Das Sortierrad berührt Lounge D nicht mehr.
- Leistung: Atrium 298 (vorher 300), Quartier 411 (vorher 413), Werkstatt 223 (vorher 225) Zeichenaufrufe (Grenzen 450, 450, 350).
- Geänderte Dateien: Astro/js/anbauten.js (neu), Astro/js/kern/schneiden.js (neu), Astro/js/station.js, Astro/js/aussenhuelle.js, Astro/tests/tkollision.cjs, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (7)

### Astro räumt auf 1.51: Neue Außenhaut (Teil 5, Schritt T5-1)
- Hauptzylinder außen nach eigenem Entwurf neu gebaut (neue Datei Astro/js/aussenhuelle.js): elf Querspanten mit Lampen, versetzte Platten mit Fase, Leitungsgräben mit Lichtlinien, kleine Fenster, ruhiges Feld für den Schriftzug, Sektorplatten auf den Stirnseiten.
- Sortierrad an der Ostseite als Erkennungszeichen von Depot-01, dreht sich langsam, mit Kollision.
- Lichtkegel auf der Haut für die Nachtseite (gemalt, keine zusätzlichen Lichtquellen).
- Glatte Farben statt Textur: Hellgrau, Mittelgrau, Graphit, Signalorange. Aufbauten auf der Haut flacher und ohne Überschneidungen.
- Leistung: Atrium 300 (vorher 293), Quartier 413 (vorher 406), Werkstatt 225 (vorher 218) Zeichenaufrufe (Grenzen 450, 450, 350).
- Geänderte Dateien: Astro/js/aussenhuelle.js (neu), Astro/js/station.js, Astro/js/kern/flaechen.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (6)

### Astro räumt auf 1.50: Neue Wohnräume (Teil 5, Schritt T5-7)
- Quartier, Kabinengang, Krankenstation, Leitstelle, Schauraum, Hydrokultur-Garten, Schleuse 1 und ihr Gang im Look von Depot-01. Die Läden von Werner und Rumms behalten ihren eigenen Look.
- Neue Kassettendecke mit Lichtfugen für niedrige Räume (wohnDecke in Astro/js/depot.js, in den Raumdaten über stil.eigeneDecke = 'platten'), Leitlinien im Kabinengang (stil.leitlinien).
- Fehler aus 1.49 behoben: Lüftungskanäle und Kabeltrassen von Lager und Maschinenraum standen außerhalb der Station. Sie hängen jetzt unter der Decke.
- Leistung: Wandverkleidung, Decke und Schleuseneinbau sind je Raum ein gemeinsamer Bau und werden mit fernen Räumen ausgeblendet. Atrium 293 (vorher 330), Quartier 406 (vorher 439), Werkstatt 218 (vorher 231) Zeichenaufrufe.
- Fensterbrüstungen und Podeste ohne alte Wandtextur, zwei Schilder vor die neue Verkleidung gesetzt.
- Geänderte Dateien: Astro/js/depot.js, Astro/js/deko.js, Astro/js/interior.js, Astro/js/daten/raeume.js, Astro/js/kern/material.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (5)

### Astro räumt auf 1.49: Neue Betriebsräume (Teil 5, Schritt T5-6)
- Werkstatt, Frachtlager, Lager, Maschinenraum, Drohnenbucht und Wertstoff-Annahme im Look von Depot-01 (wandBetrieb und betriebDecke in Astro/js/depot.js, in den Raumdaten über stil.wandArt = 'betrieb'): Stahlträger mit Lichtleiste, Felder mit offenen Leitungen, Lüftungsgittern und Schaltkästen, Rohre oben. Hinter Möbeln und Schildern bleibt die Wand glatt.
- Lüftungskanäle und Kabeltrassen unter der Decke von Frachtlager, Lager, Maschinenraum und Drohnenbucht. Die Werkstatt hat wegen des Laufkrans keine.
- Alle acht Pad-Schleusen: Sitzbänke mit Kollision, Haken, Leitungen, Warnstreifen, dunkle Türrahmen (schleuseBauen).
- Frachtlager mit Stellflächen am Boden und zwei weiteren Hochregalen. Dunkle Böden, Bodenschriften in der Kennfarbe der Strebe, vier Schilder vor die neue Verkleidung gesetzt.
- Leistung: Atrium 330, Quartier 439, Werkstatt 231 Zeichenaufrufe (Grenzen 450, 450, 350).
- Geänderte Dateien: Astro/js/depot.js, Astro/js/deko.js, Astro/js/daten/raeume.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (4)

### Astro räumt auf 1.48: Neue Lounges (Teil 5, Schritt T5-5)
- Lounges A bis D im Look von Depot-01 (loungeBauen in Astro/js/depot.js): Kassettendecke, Fensterfront mit Sitzbank, zwei achteckige Sitzinseln mit Tisch und Lichtring, Leitlinien zu den Pad-Türen in der Kennfarbe der Strebe. Alles mit Kollision. Die alten Sitzecken entfallen dort.
- Fenster der Lounges 22 m breit (vorher 18 bis 20 m), von 0,5 bis 4,4 m Höhe. Die Außenhülle übernimmt das aus den Raumdaten.
- Bodenschriften in Lounge A und B sind jetzt beim Hereinkommen lesbar, vorher standen sie auf dem Kopf.
- Aussichtsdeck mit neuer Wandverkleidung und neutralerem Licht.
- Leistung: Atrium 319, Quartier 429 von 450 Zeichenaufrufen.
- Geänderte Dateien: Astro/js/depot.js, Astro/js/deko.js, Astro/js/interior.js, Astro/js/daten/raeume.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (3)

### Astro räumt auf 1.47: Neues Atrium (Teil 5, Schritt T5-4)
- Atrium und Galerie im Look von Depot-01 (Astro/js/depot.js): hohe Plattenwände mit Pfeilern und Lichtleisten, vier Tore in der Kennfarbe der Streben, Leitlinien am Boden. Die Torpfosten haben Kollision.
- Fehler behoben: Die Bodenplatte der Außenhülle lag über der vertieften Mitte und deckte die Stufen schwarz zu (Astro/js/station.js). Sie liegt jetzt darunter. Die Stufenkanten leuchten.
- Schilder, Werbetafeln und Wandbeschriftungen sitzen vor der neuen Verkleidung. Die Ladenschilder stehen mittig neben dem Tor zur Strebe C.
- Neue Pflanzkübel, dunkler Boden, Lampen im Atrium und in der Galerie schwächer.
- Leistung: Atrium 317, Quartier 427 von 450 Zeichenaufrufen.
- Geänderte Dateien: Astro/js/depot.js, Astro/js/deko.js, Astro/js/interior.js, Astro/js/station.js, Astro/js/daten/raeume.js, Astro/js/kern/material.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026 (2)

### Astro räumt auf 1.46: Neue Gänge und Treppenhaus (Teil 5, Schritt T5-3)
- Neuer, eigener Look für Depot-01 (neu Astro/js/depot.js): Räume mit stil.look „depot“ bekommen ihre Verkleidung von dort. Gänge A bis D mit geknickten Wänden, Rahmen etwa alle 4 m, Leitungen, Lichtleisten, Handlauf, Boden und Decke.
- Kennfarbe und Bereichsname je Strebe (Astro/js/daten/raeume.js): A blau, B grün, C orange, D türkis, dazu ein Aufdruck an der Wand.
- Portale um alle Seitentüren der Gänge, Schilder sitzen auf dem Sturz. Türrahmen an den neuen Räumen sind glatt und dunkel.
- Treppenhaus mit flacher Verkleidung, glatten Stufen und leuchtenden Kanten. Lampen in Gängen und Treppenhaus schwächer, die Wände überstrahlen nicht mehr.
- Die Gangwände sind 0,62 m dicker, die Kollision passt dazu. Durchgänge und Türbreiten sind unverändert.
- Leistung: je Gang höchstens sechs Körper. Quartier 419 von 450 Zeichenaufrufen (vorher 415).
- Geänderte Dateien: Astro/js/depot.js, Astro/js/deko.js, Astro/js/interior.js, Astro/js/daten/raeume.js, Astro/js/kern/material.js, Astro/exe/package.json, Astro/index.html, Astro/neu.md
- Firestore-Regeln: keine Änderung

## 22.12.2026

### Astro räumt auf 1.45: Kollisions- und Texturfehler behoben
- Treppe im Treppenhaus neu ausgelegt (Astro/js/daten/raeume.js): 2,4 statt 2 m breit, 1,5 m mehr Platz vor der ersten Stufe, Loch in Decke und Boden passend dazu, Geländer an drei Seiten. Handläufe sind eigene Kollisionskörper, die Lichtleiste läuft nicht mehr durch das Loch.
- Laufen innen (Astro/js/interior.js): Stufen zählen ab der eigenen Stufe (vorher stockte man bei jeder), Kanten bis 0,5 m werden seitlich umgangen, Stufen hinunter wird aufgesetzt statt gefallen, die Kamerahöhe ist geglättet.
- Wände im Obergeschoss über Erdgeschosstüren (Galerie, Aussichtsdeck) haben jetzt Kollision. Trophäenvitrine und Feuerlöscher auch. Podeste im Schauraum und Absperrpfosten sind rund statt eckig gesperrt.
- Durchgang vom Atrium zur Strebe C freigeräumt (Astro/js/deko.js, Astro/js/daten/raeume.js): Wertstofftonnen, Körbe, Gasflasche und Feuerlöscher standen noch wie im alten Grundriss mitten im 6 m breiten Durchgang. Die Tonnen stehen jetzt an der Südwand neben dem Automaten.
- Kollision außen (Astro/js/station.js): Solarflügel (auch ausgebaute), vier Kräne, Antenne, Träger und Rohre der Streben, Lounge-Dächer, Ringknoten, Triebwerk-Unterbau, Kühlflächen, Portrahmen, Dach- und Hüllenaufbauten. Die Solarmasten hatten 1,4 m zu viel Sperre. Astro stößt an geparkte Schiffe und an das eigene Schiff im All (Astro/js/shipfly.js, Astro/js/main.js).
- Texturen (neu Astro/js/kern/flaechen.js): fester Tiefenrang je Material gegen Flackern, gestauchte Texturen werden je Dreieck entzerrt. Die nahe Sichtgrenze passt sich an (Astro/js/gfx.js), Metall hat weniger starke Riffel. Die Außenhülle spart Nachbarräume mit 5 cm Luft aus und schimmert nicht mehr durch die Böden.
- Aufbauten auf der gewölbten Außenhülle hatten verkehrte Normalen und waren falsch beleuchtet.
- Tests: neu Astro/tests/tkollision.cjs. Astro/tests/tgrundriss.cjs (Geländer an neuer Stelle) und Astro/tests/tschiffe.cjs (Mastradius 3,4 statt 4,8 m) angepasst.
- Geänderte Dateien: Astro/js/kern/flaechen.js, Astro/js/kern/moebel.js, Astro/js/station.js, Astro/js/interior.js, Astro/js/deko.js, Astro/js/gfx.js, Astro/js/main.js, Astro/js/shipfly.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tkollision.cjs, Astro/tests/tgrundriss.cjs, Astro/tests/tschiffe.cjs, Astro/tests/README.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 21.12.2026 (5)

### Astro räumt auf 1.44: Geräte und Möbel innen (Teil 4, Schritt T4-7)
- Neue Modelle aus der Modell-Werkstatt (Astro/werkstatt/innen.py → Astro/modelle/m-*.glb, zusammen 3,2 MB, je drei Detailstufen): Wand-Terminal (auch alle acht ASOP-Terminals), Konsole mit Bildschirmrahmen, Ladentheke und Werkbank aus Abschnitten mit Endkappen, Fusionsreaktor, Akkuschrank, Wassertank, Schmelzofen.
- Einbau (neu Astro/js/kern/moebel-glb.js, Astro/js/interior.js): Sobald die Datei geladen ist, wird der Körper des Code-Möbels gegen das Modell getauscht (41 Stück). Bildschirme mit Text bleiben aus dem Code, Kollision und Lage bleiben gleich. Theke, Werkbank und Konsole passen sich der Breite an, Reaktor und Tank dem Radius und der Höhe. Je Möbel höchstens 6 Materialien, das Quartier bleibt bei 415 von 450 Zeichenaufrufen.
- In der Werkstatt steht statt der grauen Theke eine Werkbank (neues Teil „werkbank“ in Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js).
- Tests: Astro/tests/tmodelle.cjs prüft die Möbel-Modelle, Astro/tests/tleistung.cjs misst erst nach dem Tausch.
- Geänderte Dateien: Astro/werkstatt/innen.py, Astro/werkstatt/README.md, Astro/modelle/m-terminal.glb, m-konsole.glb, m-theke.glb, m-werkbank.glb, m-reaktor.glb, m-akku.glb, m-tank.glb, m-ofen.glb, Astro/js/kern/moebel-glb.js, Astro/js/interior.js, Astro/js/kern/asset.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/tleistung.cjs, Astro/tests/README.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 21.12.2026 (4)

### Astro räumt auf 1.43: Pads und Frachtdeck (Teil 4, Schritt T4-6)
- Neue Bauteile aus der Modell-Werkstatt (Astro/werkstatt/station.py → Astro/modelle/st-pad.glb, st-luke.glb, st-container.glb, zusammen 1,3 MB, je drei Detailstufen): Landepad-Plattform (abgeschrägte Kante, Randrahmen, Schürze aus Paneelen mit Lüftungsgittern, Kantenleuchten in Gehäusen, vier flache Halteklammern, Träger und Pfeiler mit Streben und Leitungen), Lukenring des Lifts mit Warnstreifen und Scharnieren, Container mit Sicken, Türen, Verriegelungsstangen und Eckbeschlägen.
- Einbau (Astro/js/station.js, Astro/js/kern/asset.js): Pads werden in x und z auf ihre Größe gestreckt, der Lukenring gleichmäßig auf die Hubplattform. Alle Container (Frachtdeck an D1 und Dachdeck) nutzen ein Material, die Farbe kommt je Stück in die Eckfarben – dadurch fallen die vier Container-Materialien aus dem Code weg. Der Kran an D1 ist jetzt der Werkstatt-Kran. Markierung, Lage, Kollision und Bauplan bleiben gleich.
- Test Astro/tests/tmodelle.cjs prüft jetzt alle 12 Stationsteile.
- Geänderte Dateien: Astro/werkstatt/station.py, Astro/werkstatt/README.md, Astro/modelle/st-pad.glb, st-luke.glb, st-container.glb, Astro/js/station.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 21.12.2026 (3)

### Astro räumt auf 1.42: Station außen, zweiter Teil (Teil 4, Schritt T4-5)
- Neue Bauteile aus der Modell-Werkstatt (Astro/werkstatt/station.py → Astro/modelle/st-ring.glb, st-speiche.glb, st-mast.glb, st-port.glb, zusammen 2,3 MB, je drei Detailstufen): der große Ring als Achtelbogen mit Kastenprofil (achtmal gedreht gesetzt), die vier Speichen vom Zylinder zum Ring (auf die echte Länge gestreckt), die zwei Solarmasten (unterer gespiegelt) und die Rahmen der vier Abgabeports.
- Einbau (Astro/js/station.js, Astro/js/kern/asset.js): wie im ersten Teil steht bis zum Laden das Code-Modell, danach je Art ein zusammengefasster Körper. Lage, Kollision, Bauplan und Positionslichter bleiben gleich. Die Platten des Hauptzylinders bleiben bewusst aus dem Code.
- Test Astro/tests/tmodelle.cjs prüft jetzt alle 9 Stationsteile.
- Geänderte Dateien: Astro/werkstatt/station.py, Astro/werkstatt/README.md, Astro/modelle/st-ring.glb, st-speiche.glb, st-mast.glb, st-port.glb, Astro/js/station.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 21.12.2026 (2)

### Astro räumt auf 1.41.1: Fehler behoben, weißer Leuchtfleck an der Station
- Über der Station stand aus manchen Blickwinkeln ein riesiger weißer Fleck. Ursache: Beim Wegschneiden der Teile, die in Räume ragen (Astro/js/station.js, ohneInnen), ging bei den gebackenen Eckfarben die Angabe „normiert“ verloren. Die Farben wurden dadurch bis zu 65535-mal zu hell, das Leuchten (Bloom) machte daraus den Fleck. Betroffen war nur der Triebwerksblock über der Lounge C.
- Test Astro/tests/tmodelle.cjs prüft jetzt, dass alle Eckfarben normiert sind.
- Geänderte Dateien: Astro/js/station.js, Astro/tests/tmodelle.cjs, Astro/index.html, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 21.12.2026 (1)

### Astro räumt auf 1.41: Station außen, erster Teil (Teil 4, Schritt T4-5)
- Neue Bauteile aus der Modell-Werkstatt (Astro/werkstatt/station.py → Astro/modelle/st-kran.glb, st-antenne.glb, st-triebwerk.glb, st-knoten.glb, st-modul.glb, zusammen 3,7 MB, je drei Detailstufen): die drei Kräne auf dem Dachdeck (Gitterturm mit Leiter und Bühnen, Führerhaus mit Fenstern, Ausleger mit Laufkatze und Haken, Gegengewicht, Abspannung, Warnleuchte), die Antenne (Gittermast, Bühne mit Geländer, Parabolschüssel mit Rippen und Speisearmen, Querantennen), der Triebwerksblock (Paneele, Bänder, Lüftungsgitter, Luken, Leitungen, Kühlplatten, vier Düsen mit Glocke, Schwenkzylindern und Leuchtring), die acht Ringknoten (Kragen mit Bolzen, Laufband, Deck mit Geländer, Steuerdüsen, Leuchten) und die vier Andockmodule (Spanten, Andockklammern, Bullaugen, Handläufe).
- Einbau (Astro/js/station.js, Astro/js/kern/asset.js): Bis die Dateien geladen sind, steht das Code-Modell; danach werden alle Plätze einer Art je Material zu einem Körper zusammengefasst (wenige Zeichenaufrufe). Lage, Kollision, Bauplan und Positionslichter bleiben gleich.
- Fehler behoben: Zwei Materialien der Station (dunkler Rumpf und Fensterlicht am Zylinder) standen versehentlich in einem Kommentar. Alle Teile damit (Ränder des Zylinders, Lounge-Gehäuse, Düsenkragen, Kragen an Ring und Modulen, Zylinderfenster) leuchteten dadurch weiß und unbeleuchtet. Jetzt sind sie dunkelgrau mit Schatten, die Fenster warm beleuchtet.
- Test Astro/tests/tmodelle.cjs prüft auch die Stationsteile.
- Geänderte Dateien: Astro/werkstatt/station.py, Astro/werkstatt/README.md, Astro/modelle/st-*.glb, Astro/js/station.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 20.12.2026 (5)

### Astro räumt auf 1.40: Licht und Bild (Teil 4, Schritt T4-4)
- Umgebungsbild (Astro/js/gfx.js): Spiegelungen und Grundlicht kommen jetzt aus dem echten Sternenhimmel, der beleuchteten Erde mit Wolken, Nachtlichtern und blauem Lufthüllen-Schein und der Sonne; im Mondorbit spiegelt sich der Mond mit. Vorher war es nur ein Farbverlauf. Bei jedem Gebietswechsel wird es neu gerechnet; Werkzeug, Cockpits und Werkstatt bekommen es mit (Astro/js/tools.js, Astro/js/shipfly.js, Astro/js/bau/werkstatt.js).
- Klarlack (Astro/js/gfx.js, Astro/js/ships.js): Lack und Rumpf der Schiffe haben ab Grafikstufe „Mittel“ eine glänzende Klarlack-Schicht.
- Umgebungsverdeckung auf „Hoch“: Ecken, Fugen und Spalten werden im Bild dunkler (eigener Nachbearbeitungs-Schritt, halbe Auflösung, nur die nahe Szene, Leuchtendes bleibt hell, ab 260 m ausgeblendet).
- Glühen: drinnen glühen nur noch Lampen und Bildschirme, helle Wände verschleiern den Raum nicht mehr; draußen wie bisher.
- Geänderte Dateien: Astro/js/gfx.js, Astro/js/ships.js, Astro/js/tools.js, Astro/js/shipfly.js, Astro/js/bau/werkstatt.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 20.12.2026 (4)

### Astro räumt auf 1.39: Neuer Müllfrachter MF-40 (Teil 4, Schritt T4-3)
- Müllfrachter MF-40 neu aus der Modell-Werkstatt (Astro/werkstatt/mf40.py, Astro/modelle/mf40.glb, 4,1 MB): Kommando-Sektion mit Fensterband, Anzeigen, Seitengondeln mit Lüftungsgittern, Andockluke und Schriftzug, Saugdüse unter dem Bug, Kiel mit 24 Containern in sechs Farben, Eckpfosten und gelben Halteschienen, Gittermast-Träger mit Kreuzstreben, zwei Gitterkräne, Landebeine, Heckblock und vier Triebwerke an Auslegern mit Lüfterrad und Düsenglühen. Rund 41.000 Dreiecke nah, 14.000 mittel, 4.600 fern.
- Detailstufen (Astro/werkstatt/bausteine.py): werden jetzt für jede Stufe sauber neu gebaut (weniger Segmente, kleine Teile und Fugen weg) statt ausgedünnt. Das ausgedünnte Modell hatte aus der Ferne fleckige Dreiecks-Schatten. Dazu dunkeln große Containerflächen nicht mehr ganz ab. K1 und B1 sind damit neu erzeugt (Astro/modelle/k1.glb 2,0 MB, Astro/modelle/b1.glb 2,7 MB), Form und Teile bleiben gleich.
- Einbindung (Astro/js/ships.js, Astro/js/kern/asset.js): MF-40 lädt aus der Datei; Maße, Kollision und Werte bleiben gleich. Die Abstände für die Detailstufen wachsen mit der Schiffslänge.
- Test Astro/tests/tmodelle.cjs prüft jetzt K1, B1 und MF-40.
- Windows-Programm des Spiels 1.39.0.
- Geänderte Dateien: Astro/werkstatt/bausteine.py, Astro/werkstatt/k1.py, Astro/werkstatt/b1.py, Astro/werkstatt/mf40.py, Astro/werkstatt/README.md, Astro/modelle/k1.glb, Astro/modelle/b1.glb, Astro/modelle/mf40.glb, Astro/js/ships.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 20.12.2026 (3)

### Astro räumt auf 1.38: Neuer Bergungsschlepper B1 (Teil 4, Schritt T4-2)
- Bergungsschlepper B1 neu aus der Modell-Werkstatt (Astro/werkstatt/b1.py, Astro/modelle/b1.glb, 3,2 MB) nach konzept/17: Panzerbrücke mit Front- und Dachscheiben, Seitenfenstern und Anzeigen dahinter, vier Suchscheinwerfer, zwei Greifarme mit Schultergehäuse, Hydraulik und Magnetklauen, kantiger Mittelblock mit Seitentür, Leiter, Wartungsgang, Kuppel, Lüftung und Steuerdüsen, Landebeine, Gitterrahmen mit Schleppwinde und Teleskop-Ausleger, zwei Schwerlast-Triebwerke an Kastenträgern mit Lüfterrad, blauem Einlass und Düsenglühen. Rund 31.000 Dreiecke nah, 9.400 mittel, 2.500 fern.
- Einbindung (Astro/js/ships.js, Astro/js/kern/asset.js): B1 lädt wie der K1 aus der Datei; Maße, Kollision und Werte bleiben gleich.
- Test Astro/tests/tmodelle.cjs prüft jetzt K1 und B1.
- Windows-Programm des Spiels 1.38.0.
- Geänderte Dateien: Astro/werkstatt/b1.py, Astro/werkstatt/README.md, Astro/modelle/b1.glb, Astro/js/ships.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 20.12.2026 (2)

### Astro räumt auf 1.37: Neuer Kehrfix K1 (Teil 4, Schritt T4-1)
- Modell-Werkstatt (Astro/werkstatt): Bauskripte für Blender, die Modelle komplett aus Code bauen und als .glb mit drei Detailstufen speichern. Bausteine für Rumpf aus Querschnitten mit Fasen, Paneelfugen und Farbflächen, Drehkörper, Ringe, Platten, Lüftungsgitter, Luken, Steuerdüsen, Antennen und Schriftzüge. Schatten in Fugen und Ecken werden selbst gerechnet und in die Eckfarben gebacken. Texturkoordinaten wie bei den Code-Modellen, damit die Texturen aus Astro/tex passen.
- Kehrfix K1 neu (Astro/werkstatt/k1.py, Astro/modelle/k1.glb, 2,5 MB): kantiger Rumpf mit Rückengrat, Glaskanzel mit Streben, Sitz und Anzeigen, Saugdüse mit Magnetring, acht Klammern und Leuchtkern, zwei Triebwerksgondeln mit Lüfterrad und Düsenglühen an Stummelflügeln, Heckflossen, Frachtbehälter mit Rippen und Klammern, Kufen, Lüftungsgitter, Luken, Steuerdüsen, Antennen, Leitungen, Schriftzüge LUXX, K1 und KEHRFIX. Rund 24.000 Dreiecke nah, 7.200 mittel, 1.900 fern.
- Einbindung (Astro/js/ships.js, Astro/js/kern/asset.js): Schiffe aus Dateien laden im Hintergrund; bis dahin steht das Code-Modell da und wird danach überall getauscht (Flug, Schauraum, Pads). Detailstufen ab 45 m und 140 m. Haut-Materialien bekommen die Spiel-Texturen, Leuchtteile feste Stärken, die Kanzel durchsichtiges Glas. Maße, Kollision und Werte des K1 bleiben gleich.
- Neuer Test Astro/tests/tmodelle.cjs (Detailstufen, Flächen, Maße, Materialien, Dateigröße, Tausch im Flug und im Schauraum).
- Windows-Programm des Spiels 1.37.0.
- Geänderte Dateien: Astro/werkstatt/README.md, Astro/werkstatt/bausteine.py, Astro/werkstatt/k1.py, Astro/modelle/k1.glb, Astro/js/ships.js, Astro/js/kern/asset.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/tmodelle.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 20.12.2026 (1)

### Astro räumt auf 1.36.1: Treppenhaus, Pad D1, weiches Licht
- Treppenhaus (Astro/js/station.js): Die Südwand der Leitstellen-Hülle reichte zwischen Treppenhausdecke und Galerieboden in den Treppenschacht und war von der Treppe aus als bläuliches Band zu sehen. Treppenschächte (Deckenloch bis zur Etage darüber) zählen jetzt wie Räume, dort entsteht keine Außenhülle; dazu ein Sicherheitsnetz beim Zusammenfügen, das jedes Hüllen-Dreieck im Inneren eines Raums oder Schachts weglässt (betraf auch kleine Leisten in den Lounges und die Kantenlichter von Pad D1).
- Schachtrand (Astro/js/interior.js): zwischen Treppenhausdecke und Galerieboden schließen vier Wandstücke den Spalt um das Deckenloch.
- Pad D1 (Astro/js/daten/raeume.js): lag 7 m im Schauraum, jetzt 10 m weiter östlich (Mitte x 128). Lange Schiffe (MF-40) stehen auf D1 längs zum Steg und 5 m weiter draußen (PADS.D1.lang); quer steckten sie in der Schauraumwand fest. Landehilfe, Einsteigen und Parken nutzen dieselbe Stelle (parkPunkt, padGier).
- Lampen-Satz (lichterWaehlen): Lichter blenden über eine Drittelsekunde ein und aus, zwei Lampen bleiben für ausblendende frei; nach einem Sprung (Betreten, Teleport) sofort.
- Tests: taussen prüft jetzt auch, dass kein Hüllenteil in einem Raum oder Treppenschacht liegt, kein Pad über einem Raum und kein geparktes Schiff irgendwo anstößt; tasop erwartet D1 an der neuen Stelle.
- Windows-Programm des Spiels 1.36.1.
- Geänderte Dateien: Astro/js/station.js, Astro/js/interior.js, Astro/js/gfx.js, Astro/js/main.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/taussen.cjs, Astro/tests/tasop.cjs
- Firestore-Regeln: keine Änderung

## 19.12.2026 (17)

### Astro räumt auf 1.36: Außen nach Vorlage (Teil 3, Schritt T3-9)
- Neue Außenform nach Julians Bild (Astro/js/station.js, Astro/js/daten/station.js): Hauptzylinder (Radius 30 m, 218 m lang) längs der Streben C und D aus Platten; offen, wo Räume herausragen (Schauraum, Leitstelle, Aussichtsdeck, Kabinengang, Streben A und B), als Luke über dem Glasdach des Atriums, an den Ports und am Schleusentunnel. Dunkle Kragen, Fensterreihen, kleine Aufbauten, Stirnseiten mit Aussparung für die Gänge.
- Abgabeports auf der Südseite des Zylinders (Höhe der Achse) statt an der Wertstoffhalle; Schriftzug WERTSTOFFHOF ORBIT 1 an die Hülle geschmiegt. Luftschleuse über einen kurzen Tunnel durch die Hülle.
- Dachdeck oben mit Containerreihen, drei Kränen und Antenne; Raffinerie und Lagermodul stehen jetzt dort.
- Großer flacher Ring unter der Achse (Radius 118 m) mit acht gelben Knotenblöcken, vier Andockmodulen, vier Gitter-Speichen zum Zylinder und Stützen zu den Lounges B, C und D.
- Triebwerksblock mit vier Düsen am Westende über der Lounge C; das Antriebs-Modul lässt die Düsen heller glühen und setzt je Stufe zwei kleine Ionentriebwerke dazu. Frachtdeck mit Containern und Kran außen am Pad D1. Zwei Solarmasten (oben auf dem Deck, unten unter der Mitte) mit je drei Flügelpaaren, weitere mit dem Solar-Modul.
- Entfallen: Mittelturm, die drei Olisar-Ringe, die Ausleger am Turm, Wertstoffhalle und Technikdeck. Kollision für den Zylinder als Walze; Außenschmuck an Räumen im Zylinder entfällt.
- Innen unverändert; die Fenster von Werkstatt und Quartier schauen jetzt in den Zylinder.
- Test Astro/tests/taussen.cjs auf die neuen Teile umgestellt.
- Windows-Programm des Spiels 1.36.0.
- Geänderte Dateien: Astro/js/station.js, Astro/js/daten/station.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json, Astro/tests/taussen.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (16)

### Astro räumt auf 1.35: Feinschliff (Teil 3, Schritt T3-8)
- Weniger Zeichenaufrufe (Astro/js/interior.js, buendel): feste Teile der Etagen (Wände, Böden, Decken, Türrahmen, Lichtleisten) werden je Material und 24-m-Feld zu einem Körper zusammengefasst, feste Möbel ohne Bewegung, Geländer und Treppen je Möbel; Teile mit eigenen Merkmalen, durchsichtige und bewegte bleiben einzeln. Aus etwa 3.760 Teilen werden rund 1.070 Körper.
- Nur sichtbare Räume (NACHBARN, sichtRaeume): drinnen werden nur der eigene Raum, seine Nachbarn durch Türen, Fenster und offene Etagen und deren Nachbarn gezeichnet; von draußen nur Räume mit Fenstern (auch das Oberlicht) und die Pad-Schleusen mit Lounges (Astro/js/station.js). Zeichenaufrufe auf „Niedrig“: Quartier 1.258 → 318, Atrium 221, Werkstatt 145.
- Lampen-Satz (lichterWaehlen): die 104 Lichter der Räume sind Daten; ein fester Satz Lampen (Niedrig 12, Mittel 20, Hoch 32) übernimmt jedes Bild die Lichter, deren Lichtkugel im Blickfeld liegt und deren Raum sichtbar ist, die nächsten zuerst. Die Anzahl bleibt gleich, es wird kein Shader neu gebaut. Das Umgebungsbild für Spiegelungen entsteht weiter mit allen Lichtern.
- Auflösung passt sich an (Astro/js/gfx.js, anpassen): unter 40 Bildern pro Sekunde sinkt die Auflösung in Stufen bis 60 %, über 55 steigt sie wieder (30 s nicht über die zuletzt zu langsame Stufe). Neue Einstellungen „Auflösung passt sich an“ (an) und „Bilder pro Sekunde anzeigen“ (aus).
- Belichtung gleitet (belichtung): beim Wechsel zwischen Räumen mit Luft und draußen (All, Stege, Pads) folgt die Belichtung weich statt im Sprung.
- Klang (Astro/js/audio.js): Raumklang drinnen (Lüftung, Brummen) und draußen im Anzug (leises Summen), weich überblendet; Druckwechsel beim Schritt durch die Pad-Schleuse (hinaus und zurück), Anzugdüsen am Pad-Rand, Magnetstiefel beim Aufsetzen, Motor des Pad-Lifts.
- Neuer Test Astro/tests/tleistung.cjs; tfund zählt die Lichter jetzt in den Lichtdaten.
- Windows-Programm des Spiels 1.35.0.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/station.js, Astro/js/gfx.js, Astro/js/main.js, Astro/js/audio.js, Astro/js/save.js, Astro/index.html, Astro/style.css, Astro/neu.md, Astro/exe/package.json, Astro/tests/tleistung.cjs, Astro/tests/tfund.cjs, Astro/tests/README.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (15)

### Astro räumt auf 1.34: Neuer Innen-Look (Teil 3, Schritt T3-7)
- Neue Texturen (Astro/tex/erzeugen_vielfalt.py): w-olisar (helle Verbundpaneele mit Fasen, Klappen, Lüftungsgittern), w-olisar-d (dieselben Paneele dunkel-metallisch), d-olisar (Deckenkassetten, teils gelocht), b-olisar (Graphitplatten mit hellen Fugen alle 2 m).
- Raumstil look: 'olisar' (Astro/js/daten/raeume.js) für alle Räume außer Werners Laden und Rumms: Wand, Decke und Boden neu je Bereich; Streben, Treppenhaus, Hub-Gang mit Graphitboden; Lounges, Quartier, Kabinengang, Garten, Aussichtsdeck mit warmem Licht; Krankenstation hell; Betriebsräume und Schleusen in w-olisar-d.
- Wandverkleidung im Olisar-Stil (Astro/js/deko.js, olisarWand): Sockelleiste mit Leuchtlinie in der Raumfarbe, Voute (45°-Schräge zwischen Wand und Decke) mit Lichtband darunter, Lichtlisenen etwa alle 6 m auf Wandstücken über die ganze Raumhöhe; Betriebsräume statt Voute mit Gesims und Rohren. Schilder in den Streben sitzen dafür etwas tiefer.
- Behoben: Seit 1.30 bekam das Erdgeschoss keine Wandverkleidung (Interior sammelt die Wandstücke jetzt über alle Etagen). Wand zwischen Galerie und Atrium doppelt (Obergeschoss-Wände werden an den Kanten der Räume darunter geteilt und dort weggelassen; die Atriumwand bekommt zur Galerie hin deren Wand und Verkleidung). Flugdrohnen über dem Atrium hingen in der falschen Raumgruppe.
- Windows-Programm des Spiels 1.34.0.
- Geänderte Dateien: Astro/tex/erzeugen_vielfalt.py, Astro/tex/w-olisar*.jpg, Astro/tex/w-olisar-d*.jpg, Astro/tex/d-olisar*.jpg, Astro/tex/b-olisar*.jpg, Astro/js/daten/raeume.js, Astro/js/deko.js, Astro/js/interior.js, Astro/index.html, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 19.12.2026 (14)

### Astro räumt auf 1.33: Landepads mit ASOP (Teil 3, Schritt T3-6)
- ASOP-Terminals (je zwei in jeder Lounge, Astro/js/interior.js): Schiff auf das Pad davor rufen – der Lift fährt es aus dem Lager hoch (Schiff taucht durch die Pad-Platte auf, Warnrahmen um die Hubplattform blinkt, Station.padSignal) –, steht es dort: einlagern (Lift runter). Treibt das Schiff draußen, holt Hank es direkt auf das gewählte Pad.
- Neuer Spielstand-Wert shipPad (Pad, auf dem das aktive Schiff steht; null = eingelagert). Alte Stände: das Schiff steht auf Pad C2.
- Größe: ein Schiff passt auf ein Pad bis 115 % der Kantenlänge (MF-40 nur auf C1/D1, B1 nicht auf die kleinen Pads); Pad B1 ist für den Versorgungsfrachter reserviert. Gekaufte Schiffe und der Eigenbau kommen auf ein freies passendes Pad (bevorzugt C2). Schiffe stehen quer zum Steg.
- Einsteigen am Pad (E neben dem Schiff, G.einsteigen): Start senkrecht vom Pad, ohne Abblenden. Landen mit Landehilfe (E in Reichweite eines freien passenden Pads, Shipfly.landehilfe): Anflug über das Pad, senkrechtes Aufsetzen, Laderaum verkaufen und tanken wie bisher, Astro steht danach am Ende des Stegs – ohne Abblenden. Abschleppen (N) bleibt mit Abblenden und stellt das Schiff auf ein freies Pad.
- Anzeige: Landeziel ist das nächste passende Pad, Hinweis „Auf Pad X landen (Landehilfe)“, im Schiffsdialog Pad oder „eingelagert“.
- Tests: tasop.cjs neu; tspiel.cjs und tbau.cjs starten am Pad und landen mit Landehilfe.
- Windows-Programm des Spiels 1.33.0.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/main.js, Astro/js/shipfly.js, Astro/js/station.js, Astro/js/ui.js, Astro/index.html, Astro/tests/tasop.cjs, Astro/tests/tspiel.cjs, Astro/tests/tbau.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 19.12.2026 (13)

### Astro räumt auf 1.32: Hinaus auf die Stege (Teil 3, Schritt T3-5)
- Pad-Schleusen haben eine Außentür (TUEREN *-aussen in Astro/js/daten/raeume.js): sie geht auf, wenn Astro davorsteht (innen oder auf dem Steg), mit Zischen; außen gleiten die Türflügel zur Seite (Station.padTuer), die Hülle hat dort eine echte Öffnung.
- Stege und Pads sind begehbar wie Räume (FLAECHEN in Astro/js/daten/station.js, Laufraster des Erdgeschosses jetzt bis zu den Pads): Schwerkraft, Geländer an den Stegen, ohne Abblenden hinaus und wieder hinein. Draußen läuft der Anzug-Sauerstoff, drinnen füllt er sich wieder; bei leerem Sauerstoff holt Kowalski Astro ins Quartier.
- Über den Rand eines Pads schwebt Astro ins All (G.schweben: Lage, Blickrichtung und Schwung werden übernommen). Aus dem All knapp über einem Pad aufsetzen schaltet die Schwerkraft wieder an (Station.padLandung, G.aufPad, Interior.betreten) – ebenfalls ohne Schnitt.
- Spielstände auf einem Pad oder Steg bleiben dort. Hinweis in den Schleusen geändert.
- Tests: tsteg.cjs neu (Tür, Steg, Geländer, Pad, Sauerstoff, schweben, aufsetzen, zurück, Türen zu); tfund.cjs und tgrundriss.cjs nutzen die Grenzen des Laufrasters.
- Windows-Programm des Spiels 1.32.0.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/main.js, Astro/js/station.js, Astro/js/daten/station.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/tests/tsteg.cjs, Astro/tests/tfund.cjs, Astro/tests/tgrundriss.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 19.12.2026 (12)

### Astro räumt auf 1.31: Neue Außenhülle aus dem Grundriss (Teil 3, Schritt T3-4)
- Außen komplett neu (Astro/js/station.js, Daten in Astro/js/daten/station.js): die Hülle entsteht aus dem Grundriss in raeume.js. Jeder Raum bekommt Boden-, Dachplatte und Wände genau um sein Inneres; Fenster sind echte Öffnungen an denselben Stellen wie drinnen, mit Glas, Pfosten und Bänken. Nichts der Hülle ragt in einen Raum (Überschneidungen werden ausgespart), übereinanderliegende Räume teilen sich Decke und Boden, die obere Etage steht auf Stützen.
- Port-Olisar-Art: Mittelturm durch den Hub (oben auf vier Beinen über dem Glasdach, unten unter dem Technikdeck, Scheiben mit Lichtband), drei große Ringe (zwei schräg über Kreuz, einer waagrecht mit Speichen zum Turm) mit Knoten, Lichtband und Positionslichtern, vier Solarausleger am Turm. Wohnring, Speichen, Drehlager und Hangar entfallen.
- Streben mit Spanten, Leuchtbändern, Leitungen und Träger; Lounges mit Dachkanzel; acht Landepads (Markierung je Pad, Leuchtring, Kantenlichter, Flutlichtmasten, Stütze) mit Stegen bis an die Pad-Schleusen (Steg zu C2 mit Knick, Pad C2 dafür 4 m nach Süden, Pad A2 nördlich vom Schauraum). Pad-Schleusen mit Außentür und Schild.
- Wertstoffhalle an Strebe D mit den vier Abgabeports in der Südwand, Schriftzug, Kräne und Container auf dem Dach; Luftschleuse des Hubs in der Südwand der Schleuse mit Plattform; Technikdeck unter dem Hub; Antenne auf der Werkstatt.
- Eine Welt: innen und außen werden gemeinsam gezeichnet (Astro/js/gfx.js). Drinnen sieht man durch die Fenster die echte Station und den Weltraum in der richtigen Richtung; draußen werden von nahem die Räume hinter den Fenstern mitgezeichnet (Fenster dann durchsichtig, von weitem leuchtend). Ferne Räume blendet die Station dabei aus (Interior.kulisse mit Blickpunkt).
- Lagepunkte neu: Luftschleuse, Ports, DOCK über Pad C2, FRACHT_DOCK auf Pad B1 (der Pelikan landet dort statt im Hangar), Sprungtor vor der Schleuse, Einschlagziel über dem Hub. Module außen neu verteilt: Wohnkapseln auf Strebe A, Strahlungsschild als Platten an Strebe A, Lounge A, Kabinengang und Krankenstation, Raffinerie und Lagercontainer auf der Wertstoffhalle, Triebwerke unter dem Technikdeck, weitere Solarflügel an den Auslegern.
- Sektoren: kein Sektor liegt näher als 250 m plus sein Radius an der Stationsmitte (SEKTOR_ABSTAND in data.js), damit Streben und Pads frei bleiben.
- Texte: Hangar → Pad C2 / Drohnenbucht / Werft (Landen, Markierung, Frachter, Hank, Missionen).
- Tests: taussen.cjs neu geschrieben, angepasst: tbetrieb.cjs und tbetrieb.mjs (Frachter auf Pad B1), tschiffe.cjs (Kapsel am Mittelturm), treise.cjs (Reparatur an der Schleuse).
- Windows-Programm des Spiels 1.31.0.
- Geänderte Dateien: Astro/js/station.js, Astro/js/daten/station.js, Astro/js/daten/raeume.js, Astro/js/gfx.js, Astro/js/interior.js, Astro/js/deko.js, Astro/js/main.js, Astro/js/frachter.js, Astro/js/ui.js, Astro/js/shipfly.js, Astro/js/data.js, Astro/js/bau/werkstatt.js, Astro/js/daten/betrieb.js, Astro/index.html, Astro/tests/taussen.cjs, Astro/tests/tbetrieb.cjs, Astro/tests/tbetrieb.mjs, Astro/tests/tschiffe.cjs, Astro/tests/treise.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 19.12.2026 (11)

### Astro räumt auf 1.30: Neuer Grundriss (Teil 3, Schritt T3-3)
- Innen neu angeordnet nach dem Teil-3-Konzept (Port-Olisar-Art): Hub in der Mitte (Atrium, Café, Werner, Rumms, Schleuse) und vier Streben – A zu Kabinengang, Quartier, Krankenstation und Schauraum, B zum Frachtlager, C zur Werft (Drohnenbucht mit Hank, Werkstatt), D zur Wertstoff-Annahme. Am Ende jeder Strebe eine Lounge mit Fensterfront und zwei ASOP-Terminals, dahinter je zwei Landepads (A1 … D2). Der Hangar entfällt; das eigene Schiff steht auf Pad C2.
- Bauweise „Vorlagen + LAGE“ (Astro/js/daten/raeume.js): die bisherigen Räume bleiben als Vorlagen in ihren alten Koordinaten, LAGE schiebt jede Vorlage an ihren Platz in der Station (Versatz und Etage). Neue Räume (Treppenhaus, Galerie, Gänge, Lounges, Pads, Frachtlager, Drohnenbucht, Annahme) stehen direkt in Stationskoordinaten. Türen komplett neu in Stationskoordinaten. Neue Helfer: lage, etageVon, weltBox, raumBei mit Höhe, vorlageBei, grenzen; Daten PADS und FRACHTPLATZ.
- Zwei Etagen (ETAGEN 0 und 6,6 m): oben Galerie mit Leitstelle und Aussichtsdeck, erreichbar über eine echte Treppe (22 Stufen) mit Treppenloch und Geländer. Laufraster, Boden und Zusammenstöße je Etage (Kollisionsformen mit Höhenbereich), Bewohner laufen nur auf ihrer Etage.
- Aufbau: Wände, Böden und Decken je Etage direkt in Stationskoordinaten; Möbel, Deko und das Atrium-Leben werden in einer Raumgruppe an ihren Platz gehängt. Ferne Räume, Wände und Figuren werden nicht gezeichnet (ab 45 m, Lichter bleiben) – im Hub rund 450 statt über 2000 Zeichenaufrufe.
- Texte angepasst: Werkstatt „in Strebe C (Werft)“, „Auf Pad C2 stellen“, Frachtlager in Strebe B, ASOP-Terminal statt Landefeld. Alte Spielstände, deren Platz es nicht mehr gibt, wachen im Quartier auf.
- Außen ist noch die Hülle aus 1.29; die neue Außenhülle zum Grundriss und die Stege zu den Pads folgen in T3-4 und T3-5.
- Tests: tgrundriss.cjs neu (Erreichbarkeit aller Räume, Treppe hoch und runter, Geländer, Leitstelle und Aussichtsdeck oben, acht Pads mit ASOP, Ausblenden). Angepasst auf Stationskoordinaten: kopf.cjs (Umrechnung Vorlage ↔ Station), tfund, tgeometrie, traeume, tbetrieb, tspiel, tbau, taussen, treise.
- Windows-Programm des Spiels 1.30.0.
- Geänderte Dateien: Astro/js/daten/raeume.js, Astro/js/interior.js, Astro/js/deko.js, Astro/js/kern/kollision.js, Astro/js/kern/vertrag.js, Astro/js/frachter.js, Astro/js/station.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/bau/werkstatt.js, Astro/index.html, Astro/tests/kopf.cjs, Astro/tests/tgrundriss.cjs, Astro/tests/tfund.cjs, Astro/tests/tgeometrie.cjs, Astro/tests/traeume.cjs, Astro/tests/tbetrieb.cjs, Astro/tests/tspiel.cjs, Astro/tests/tbau.cjs, Astro/tests/taussen.cjs, Astro/tests/treise.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json
- Firestore-Regeln: keine Änderung

## 19.12.2026 (10)

### Astro räumt auf 1.29: Neue Außenhülle (Teil 3, Schritt T3-2)
- Die Station außen ist neu gebaut (Astro/js/station.js, Daten in Astro/js/daten/station.js): eine geschlossene Station mit durchgehender Hülle, in der die Räume liegen – Kiel mit Technikdeck und Landevorfeld, Achterschiff mit Schauraum (Glasfront), offener Hangar hinter dem Kraftfeld, Mittelschiff um Atrium, Leitstelle, Läden, Werkstatt und Garten, Brücke mit Fensterband und Antenne, Bug mit der Wertstoff-Annahme. Abgeschrägte Kanten, Gurtbänder, Rippen, Dachtechnik.
- Die Hülle liegt knapp um die Räume aus raeume.js; die Fenster der Räume werden geradeaus auf die Außenhaut übertragen (gleiche Stelle, Brüstung und Teilung wie drinnen), über dem Atrium sitzt das Glasdach. Die Luftschleuse liegt in einer offenen Schleusenbucht, deren Wände genau die Raumwände sind.
- Umrechnung innen → außen: innenNachAussen in daten/station.js (Deck um 180° gedreht, Mitte bei innen x 16 / z 10). Grundlage für T3-3 „Eine Welt“.
- Wohnring Ø 340 m mit Röhre Ø 18 m, Fensterbändern, Kabinenerkern, Krankenstation (rotes Kreuz) und Aufschrift; er dreht sich echt, eine Runde in 26 Sekunden. Sechs Speichen mit Aufzugsschacht und fahrender Kabine auf einem Drehlager um das Deck, vier feste Stützen vom Deck zum Lager.
- Am stillen Deck: vier Abgabeports an der Annahme (zeigen zu den Sektoren, Schriftzug darüber, Kräne und Container auf dem Dach), Hangar mit Kraftfeld (innen Landefeld, Licht und die Container wie drinnen), Schleuse mit Plattform, vier Andockschleusen an der Hangarwand, Solarflügel an Auslegern am Kiel.
- Module außen (Teil 2) sitzen jetzt alle am stillen Deck, damit Reparaturen nicht einem drehenden Ring hinterherfliegen müssen: Gewächshäuser auf dem Garten, Wohnkapseln auf dem Wohnflügel, Wassertanks auf dem Lager, Reaktor unter dem Maschinenraum, Batterien, Raffinerie und Lagercontainer auf der Annahme, Triebwerke unter dem Heck. Das Strahlungsschild umhüllt den Wohnring und dreht mit.
- Zusammenstöße neu: Kästen für die Hüllblöcke, Hangar und Schleuse, mitdrehende Speichen, Wohnring und Drehlager als Ringe. Neue Lagepunkte AIRLOCK_AUS, DOCK_AUS, EINSCHLAG; der Versorgungsfrachter dockt außen genau dort an, wo man ihn innen hinter dem Kraftfeld sieht; trudelnde Satelliten schlagen über dem Hangardach ein.
- Tests: taussen.cjs neu (Bauplan mit Kiel, Achterschiff, Mittelschiff, Bug, Brücke, Schleusenbucht, Glasdach; Kollision an allen Teilen, Ring dreht eine Viertelrunde in 6,5 s, Schleuse rein und raus), tgeo.cjs (Schildplatten am Wohnring), tbetrieb.cjs (Frachter-Abstand am Tor).
- Windows-Programm des Spiels 1.29.0.
- Geänderte Dateien: Astro/js/station.js, Astro/js/daten/station.js, Astro/js/main.js, Astro/js/frachter.js, Astro/js/shipfly.js, Astro/js/schrott.js, Astro/index.html, Astro/tests/taussen.cjs, Astro/tests/tgeo.cjs, Astro/tests/tbetrieb.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (9)

### Astro räumt auf 1.28: Reise ohne Neuladen (Teil 3, Schritt T3-1)
- Gebietswechsel im laufenden Spiel: data.js hat jetzt gebietSetzen (Sektoren, Schrottwerte, Gewichte, Namen, Farben; GEBIET_AKTIV ist eine lebende Bindung), World.neueSektoren baut die Sektoren neu, Wrecks.leeren und Drones.neu räumen das alte Gebiet ab, Funde, Schaufunde, Trudler, Harpune, Bohrer und Schürfdrohnen werden zurückgesetzt, Himmel über gfx.gebiet.
- Ankunft: kurzer heller Blitz statt Abblenden und Neuladen, Ankunftsmeldung wie bisher; man bleibt, wo man ist.
- Spielstand aus dem Konto in einem anderen Gebiet: Gebiet wird gesetzt statt die Seite neu zu laden.
- treise.cjs prüft: kein Neuladen, Blitz, Rückreise, dreimal hin und zurück ohne Reste in der Szene; tgeo, tl1, tmond, tschaufunde ohne Warten aufs Neuladen.
- Windows-Programm des Spiels 1.28.0.
- Geänderte Dateien: Astro/js/data.js, Astro/js/main.js, Astro/js/world.js, Astro/js/wrecks.js, Astro/js/drones.js, Astro/style.css, Astro/index.html, Astro/tests/treise.cjs, Astro/tests/tgeo.cjs, Astro/tests/tl1.cjs, Astro/tests/tmond.cjs, Astro/tests/tschaufunde.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (8)

### Astro räumt auf 1.27: Fundstücke für den Schauraum und neue Preise in Teil 2
- Besondere Funde (SCHAUFUNDE in daten/gebiete.js, neue Datei Astro/js/schaufunde.js): je Gebiet ein Stück in Sektor 3 mit gelbem Leuchtfeuer, Funkspruch sobald der Sektor frei ist, Bergen durch Heranfliegen (zu Fuß oder im Schiff). Spielstand-Felder „schauFunde“, „schauHinweis“, „schauT“.
- Schauraum: vier Ausstellungssockel an der Ostwand (neue Einrichtung „ausstellung“ mit Lichtring und Infotafel), Modelle aus dem Wrackbaukasten (ausstellungsModell in wrecks.js), drehen sich langsam; zusätzliches Licht an der Ostwand; Bodentext „Fundstücke aus dem All“.
- Trinkgeld: alle 10 Minuten Spielzeit 20.000 / 40.000 / 70.000 / 120.000 ★ je ausgestelltem Stück.
- Preise Teil 2 angehoben (bereits gekaufte Stufen bleiben): Antrieb 50.000 / 1,5 Mio / 5 Mio / 10 Mio, Strahlungsschild 0,4 / 1,5 / 5 Mio, Harpune 0,3 / 1,2 / 3 Mio, Strahlenschutz 0,15 / 0,6 / 2 Mio, Schild-Generator 0,5 / 2 / 5 Mio, Bohrer 1,5 / 4 / 10 Mio, Schürfdrohne 3 / 8 / 18 Mio. Durchrechnung: Konto am Ende von Teil 2 etwa 14 Mio statt 91 Mio.
- Neue Prüfungen in twirtschaft.mjs (Ausbau 30–120 % der Einnahmen je Gebiet, am Ende höchstens 30 % auf dem Konto); neuer Test Astro/tests/tschaufunde.cjs; tbetrieb.mjs angepasst.
- Windows-Programm des Spiels 1.27.0.
- Geänderte Dateien: Astro/js/schaufunde.js (neu), Astro/js/daten/gebiete.js, Astro/js/daten/betrieb.js, Astro/js/daten/raeume.js, Astro/js/data.js, Astro/js/wrecks.js, Astro/js/interior.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/main.js, Astro/index.html, Astro/tests/tschaufunde.cjs (neu), Astro/tests/twirtschaft.mjs, Astro/tests/tbetrieb.mjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (7)

### Astro räumt auf 1.26: Der Schrott kommt wieder (Schritt T2-9)
- Neue reine Logik Astro/js/daten/schrott.js (läuft auch in Node) und Weltteil Astro/js/schrott.js.
- Nachschub in Teil 2: erstmals nach 5 Minuten, dann alle 10 Minuten kommen 0,4 % der Teile jedes freien Sektors zurück (nur im aktiven Gebiet, nur solange das Spiel läuft). Sector.zurueck in world.js, Staubwolke wird nachgezogen.
- Ereignisse ab 8 Minuten Teil 2, dann alle 12–20 Minuten im Wechsel (nicht während der Reise): Kollision (2 % eines mindestens halb sauberen Sektors dicht um einen Punkt, drei Segmente), trudelnder Satellit (300 m, 150 s bis zum Einschlag, doppelte Prämie, sonst 2 Schäden und −5 % Zustand; zählt nicht im Spielstand), Meteoritenschauer (20 s Streifen, 1–3 Schäden).
- Tagesaufträge: neuer Reiter bei Kowalski, je Kalendertag und Gebiet drei Aufträge (Teile sammeln 15 min, Wrack bergen 10 min, Sektor wieder ganz säubern 30 min oder Sternmünzen verdienen 20 min), Bonus nach Gebietsfaktor, einer läuft gleichzeitig, die Uhr läuft nur beim Spielen; laufender Auftrag darf über Mitternacht fertig werden. Anzeige in der Stationsleiste.
- Spielstand: Felder „schrott“ (Uhren) und „tag“ (Aufträge), Version bleibt 8.
- Neuer Test Astro/tests/tschrott.cjs, tbetrieb.mjs erweitert.
- Windows-Programm des Spiels 1.26.0.
- Geänderte Dateien: Astro/js/daten/schrott.js (neu), Astro/js/schrott.js (neu), Astro/js/world.js, Astro/js/wrecks.js, Astro/js/sturm.js, Astro/js/data.js, Astro/js/main.js, Astro/js/ui.js, Astro/index.html, Astro/style.css, Astro/tests/tschrott.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (6)

### Astro räumt auf 1.25: Mondorbit (Schritt T2-8)
- Gebiet 5 Mondorbit ist offen: 5 Sektoren (Alter Landeplatz, Kraterrand, Helium-Feld, Landergrab, Meer der Ruhe), Schrott × 12, Landerblech, Landebeine und Helium-3-Behälter, Strahlung 0,5, Lieferung doppelt so lange und teuer. Reise mit Antrieb Stufe 4 und 26 t, erst wenn L1 sauber ist.
- Reise: Ist der Tank kleiner als der Bedarf, sagt die Reisekarte „Lagermodul ausbauen“.
- Himmel: Mond groß unter der Station (Radius 3.600, 5.200 unter der Station), Erde klein oben (gfx.gebiet mit Mond- und Erdlage).
- Neues Wrack „Abgestürzter Lander“ (statt Kapsel und Modul) und Mondbrocken (2–4 je Sektor, 6 Gesteinsadern und Kern, Laser und Ladungen 5 %, Harpune hält nicht).
- Bohrer (Taste 9, 3 Stufen, 80.000–600.000 ★, Reichweite 9–13 m, 3 Energie/s; neue Datei Astro/js/bohrer.js): Ader in 4 s (Stufe 1) herausbohren, fliegt als Fundstück zu Astro; Fortschritt und Anzeige am Wrackbalken.
- Schürfdrohne (Automatik, 1–3 Drohnen, 150.000–950.000 ★): fliegt vom Hangartor zu Brocken in freigeschalteten Sektoren, 45 s je Ader, liefert direkt ab (Recycler und Raffinerie zählen).
- Mondstaub: Saugi verstopft nach 40 s Saugen, Ausblasen an Schleuse und Ports in 2 s, neue Anzeige „Saugi-Staub“; Filter der Station verschleißen doppelt.
- Wirtschaft: Durchrechnung für Teil 2 (durchrechnenTeil2 in wirtschaft.js, Einkaufsplan TEIL2_PLAN, Unterhalt geschätzt) mit Prüfungen in twirtschaft.mjs.
- Neuer Test Astro/tests/tmond.cjs, tbetrieb.mjs, twirtschaft.mjs und treise.cjs angepasst.
- Windows-Programm des Spiels 1.25.0.
- Geänderte Dateien: Astro/js/bohrer.js (neu), Astro/js/daten/gebiete.js, Astro/js/daten/betrieb.js, Astro/js/data.js, Astro/js/wrecks.js, Astro/js/funde.js, Astro/js/harpune.js, Astro/js/tools.js, Astro/js/werkzeug-modelle.js, Astro/js/wartung.js, Astro/js/gfx.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/wirtschaft.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/tests/tmond.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/twirtschaft.mjs, Astro/tests/treise.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (5)

### Astro räumt auf 1.24: Lagrange-Punkt L1 (Schritt T2-7)
- Gebiet 4 L1 ist offen: 5 Sektoren (Schwerkraftsattel, Feld der Oberstufen, Sondenruh, Halo-Bahn, Sonnenwindkante), Schrott × 7, Goldfolie und Sondenteile statt Blech und Solarpanels, Strahlung wie im GEO-Friedhof. Reise mit Antrieb Stufe 3 und 20 t Treibstoff, erst wenn der GEO-Friedhof sauber ist. Erde winzig.
- Neues Wrack „Alte Raumsonde“ (Goldfolien-Bus, Antennenschüssel, Radioisotopen-Ausleger, Magnetometermast) ersetzt in L1 Kapseln und Stationsmodule.
- Sonnenstürme (Logik in betrieb.js, Feld „sturm“ im Stationsbetrieb): erster nach 4 Minuten, dann alle 8–14 Minuten; 60 s Warnung, 45 s Sturm, nicht während der Reise. Ohne Strahlungsschild 2 Schäden und −5 % Zustand, Stufe 1 ein Schaden, ab Stufe 2 nichts.
- Anzug im Sturm: Dosis voll nach 25 s, Strahlenschutz hilft nicht. Schild-Generator (Ausrüstung, 60/85/98 %, 30.000–350.000 ★) schaltet sich selbst ein und zieht 2 Energie/s. Deckung: Station, Schiff, Schleuse und Ports.
- Bauteil Schild-Generator (60.000 ★, Werkstatt): Eigenbau ohne ihn schützt im Sturm nur halb.
- Sturm sichtbar (neue Datei Astro/js/sturm.js): Sonnenwind-Streifen, glühender Bildschirmrand, mehr Glanz, Knistern; Warnung mit blinkendem Rand, Alarmton, Hinweis in der Mitte und Zeile in der Stationsanzeige.
- Lieferungen hängen vom Gebiet ab: L1 dreifache Lieferzeit (9 Minuten), 2,5-facher Flugpreis; im Sturm wartet der Frachter.
- Neuer Test Astro/tests/tl1.cjs, tbetrieb.mjs und tbau.cjs angepasst.
- Windows-Programm des Spiels 1.24.0.
- Geänderte Dateien: Astro/js/sturm.js (neu), Astro/js/daten/gebiete.js, Astro/js/daten/betrieb.js, Astro/js/daten/bauteile.js, Astro/js/data.js, Astro/js/wrecks.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/main.js, Astro/js/ui.js, Astro/index.html, Astro/style.css, Astro/tests/tl1.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/tbau.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (4)

### Astro räumt auf 1.23: GEO-Friedhof (Schritt T2-6)
- Gebiet 3 GEO-Friedhof ist offen: 5 Sektoren (Friedhofstor, Antennenwald, Titanfeld, Ring der Funkriesen, Großer Friedhof) mit sehr weiten Abständen (220 bis 1.260 m), Schrott × 4, Titanplatten und Treibstoffzellen statt Blech und Solarpanels. Reise mit Antrieb Stufe 2 und 14 t Treibstoff.
- Neu: Ein Gebiet gilt erst als Ziel, wenn das vorige ganz sauber ist (GEO erst nach der Polarbahn; schon besuchte Gebiete bleiben erreichbar).
- Himmel: Erde kleiner und weiter weg, weniger Erdlicht.
- Riesige Funksatelliten (1 bis 3 je Sektor) aus 9 Stücken (2 Parabolantennen, 4 Solarpaneele, Antennenturm, Radiator, Kern). Laser und Ladungen machen nur 5 %.
- Harpune (Taste 8, 3 Stufen, 40.000–320.000 ★, Reichweite 45–80 m; neue Datei Astro/js/harpune.js): Speer schießen, Seil spannen, Stück reißt ab und fliegt als Fundstück zu Astro (130 % der Prämie verteilt auf die Stücke). Der Kern kommt zuletzt, abgerissene Stücke werden je Wrack gespeichert (Feld „wreckStuecke“ im Gebiet). Seil reißt bei zu großem Abstand. Anzeige mit Seilspannung.
- Strahlung am Anzug: Dosis steigt draußen in 10 Minuten auf 100 %, Strahlenschutz (Ausrüstung, 50/80/95 %, 15.000–200.000 ★) bremst; Abbau an Schleuse, Ports, im Schiff; bei 100 % Notruf. Neue Anzeige „Strahlung“ unter Sauerstoff, nur in Gebieten mit Strahlung.
- Strahlung an der Station: ohne Schild Alterung × 3, Garten halb, Bewohner unzufriedener, Hinflug kostet bis 6 % Zustand. Modul Strahlungsschild (3 Stufen, 40.000–300.000 ★, 60/85/100 % Schutz) mit bleigrauen Schalen und gelben Rändern um den Ring.
- Testfix: tbetrieb.cjs wartet beim Abschalten des Recyclers auf das Modul.
- Neuer Test Astro/tests/tgeo.cjs, tbetrieb.mjs und treise.cjs erweitert.
- Windows-Programm des Spiels 1.23.0.
- Geänderte Dateien: Astro/js/harpune.js (neu), Astro/js/daten/gebiete.js, Astro/js/daten/betrieb.js, Astro/js/data.js, Astro/js/wrecks.js, Astro/js/funde.js, Astro/js/tools.js, Astro/js/werkzeug-modelle.js, Astro/js/station.js, Astro/js/gfx.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/tests/tgeo.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/tbetrieb.cjs, Astro/tests/treise.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (3)

### Astro räumt auf 1.22: Wartung und Raffinerie (Schritt T2-5)
- Mikrometeoriten (erstmals nach 5 Minuten Teil 2, dann alle 7–13 Minuten, höchstens 6 Schäden): Rumpf (+15 kW Lebenserhaltung, doppelte Alterung), Solarflügel (−25 %), Batterie (−25 % Speicher), Hydrokultur (halb), Wasser-Recycler (−10 % Rückgewinnung), Reaktor (halb), Wohnkapsel (Bewohner unzufrieden); Zustand −3 % je Einschlag. Nur an gebauten Modulen.
- Schäden außen sichtbar (neue Datei Astro/js/wartung.js): rotes Blinklicht, Ring, Funken, austretende Luft; Lage aus den Modul-Kapseln (station.schadenPunkt).
- Reparaturgerät flickt den Schaden, an dem der Strahl vorbeigeht (Anzeige mit Fortschritt), sonst wie bisher den Zustand.
- Modul Reparaturdrohnen (3 Stufen, 20.000–110.000 ★): fliegen vom Hangartor zu den Schäden (70/45/30 s je Schaden), pflegen sonst den Zustand.
- Modul Raffinerie (3 Stufen, 25.000–140.000 ★, 30 kW je Stufe): 15/20/25 % des abgegebenen Schrotts (Rucksack, Schiff, Drohnen, Segmente) werden Rohstoff; Kiste Treibstoff (1.200), Filter (500) oder Ersatzteile (1.600) alle 90/60/40 s ins Frachtlager. Schmelzofen im Maschinenraum (neue Einrichtung „schmelzofen“), Ofen-Kapsel außen am Ring.
- Leitstelle: Abschnitte Wartung und Raffinerie im Reiter „Stationsbetrieb“; Stationsanzeige meldet Schäden.
- Spielstand: Schäden, Einschlag-Uhr und Raffinerie im Feld „betrieb“, Version bleibt 8.
- Neuer Test Astro/tests/twartung.cjs, tbetrieb.mjs erweitert.
- Windows-Programm des Spiels 1.22.0.
- Geänderte Dateien: Astro/js/wartung.js (neu), Astro/js/daten/betrieb.js, Astro/js/station.js, Astro/js/wrecks.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/shipfly.js, Astro/js/drones.js, Astro/js/funde.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/style.css, Astro/tests/twartung.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/tbetrieb.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (2)

### Astro räumt auf 1.21.1: Ankunftsmeldung lässt sich schließen
- Fehler: Die Meldung „Ankunft: …“ nach einer Reise (und „… sauber!“ für ein Gebiet) hatte keinen „Weiter“-Knopf und blieb stehen. Beide haben jetzt den Knopf.
- Jede Meldung schließt sich zusätzlich mit Esc, Enter oder Leertaste.
- Test treise.cjs prüft den Knopf nach der Ankunft.
- Windows-Programm des Spiels 1.21.1.
- Geänderte Dateien: Astro/js/main.js, Astro/index.html, Astro/tests/treise.cjs, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 19.12.2026 (1)

### Astro räumt auf 1.21: Reise in die Polarbahn (Schritt T2-4)
- Neue Daten Astro/js/daten/gebiete.js: fünf Gebiete (Orbit 1, Polarbahn offen; GEO-Friedhof, L1, Mondorbit folgen), je Gebiet Sektoren, Wertfaktor, Reisekosten, Schatten und Himmel; Ein- und Auspacken der Gebietsfelder (Sektoren, Freischaltung, Sternsplitter, Wracks, Fundstücke, Drohnenziel).
- data.js liest das aktive Gebiet aus dem Spielstand: in der Polarbahn 5 eigene Sektoren (142.000 Teile), Schrott und Wrackprämien × 2, andere Mischung.
- Modul Antrieb (4 Stufen, 50.000–900.000 ★) mit Triebwerksring und Ionentriebwerken am Heck.
- Reisekarte bei Kowalski: Bedingungen (Antrieb, Treibstoff, kein Frachter, Schiff im Hangar, in der Station), 3 Minuten Reise mit Beben, Meldungen und Anzeige; Schleuse und Hangar gesperrt; bei Ankunft speichern, neu laden, direkt weiterspielen mit Ankunftsmeldung. Spielstand aus dem Konto in einem anderen Gebiet → einmal neu laden.
- Polarbahn: Erdschatten 4 von 10 Minuten (kein Solarstrom, Sonne und Belichtung gedämpft, Anzeige in der Stationsleiste), Erde gekippt mit Blick auf die Pole; Fortschrittsanzeige zählt die Teile des Gebiets; Meldung, wenn ein Gebiet ganz sauber ist.
- Neues Werkzeug Reparaturgerät (Taste 7, 3 Stufen bei Werner, nur in Teil 2): repariert die Station von außen (Zustand) und Wracks; reparierte Wracks bringen 50 % mehr Prämie (gespeichert in „wreckRep“).
- Spielstand: neue Felder „gebiet“, „gebiete“, „wreckRep“, „gebieteSauber“ und Reise im Stationsbetrieb; Version bleibt 8.
- Neuer Test Astro/tests/treise.cjs, tbetrieb.mjs erweitert; tanzeige wartet robuster auf den Notruf.
- Windows-Programm des Spiels 1.21.0.
- Geänderte Dateien: Astro/js/daten/gebiete.js (neu), Astro/js/data.js, Astro/js/daten/betrieb.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/gfx.js, Astro/js/station.js, Astro/js/wrecks.js, Astro/js/tools.js, Astro/js/werkzeug-modelle.js, Astro/js/interior.js, Astro/js/save.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/tests/treise.cjs (neu), Astro/tests/tbetrieb.mjs, Astro/tests/tbetrieb.cjs, Astro/tests/tanzeige.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (8)

### Astro räumt auf 1.20: Station ausbauen (Schritt T2-3)
- Neuer Reiter „Station ausbauen“ bei Kowalski mit 7 Modulen (27 Stufen, zusammen 1.495.000 ★): Solarflügel (+60 kW je Stufe), Batteriebank (+400 kWh), Reaktor (80/160/260 kW, braucht 0,02 t Treibstoff je Minute und Stufe), Hydrokultur (+1 Portion/min, 15 kW und 1 l Wasser je Stufe), Wasser-Recycler (+3 % Rückgewinnung, Filter halten länger), Lagermodul (+6 Kisten, größere Tanks), Wohnmodul (+2 Bewohner).
- Neue Räume Hydrokultur-Garten und Maschinenraum hinter dem Lager (Durchgänge mit Schildern); Pflanzregale, Reaktoren, Akkuschränke und Wassertanks erscheinen mit der Ausbaustufe, samt Kollision und Laufraster.
- Neue Einrichtung: hydroregal, reaktor, batterieschrank, wassertank.
- Außen: Gewächshäuser (60°), Wohnkapseln (120°), Batteriekästen (240°) und Wassertanks (300°) am Ring, weitere Solarflügel an den Auslegern, Reaktor mit Kühlflächen unter dem Rumpf, Container-Gestell auf dem Rumpf; alles mit Kollision.
- Stationsbetrieb: Kapazitäten aus den Modulen, Verbraucher Hydrokultur (wird nach der Werkstatt abgeschaltet), 8 weitere Bewohner mit Namen und Wünschen.
- Frachtlager im Hangar mit 10 Stellplätzen, bis zu vier Kisten hoch.
- Tests: tbetrieb.mjs und tbetrieb.cjs erweitert, tgeometrie prüft mit allen Modulen, tfund mit 16 Räumen.
- Windows-Programm des Spiels 1.20.0.
- Geänderte Dateien: Astro/js/daten/betrieb.js, Astro/js/daten/raeume.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/interior.js, Astro/js/station.js, Astro/js/frachter.js, Astro/js/ui.js, Astro/js/data.js, Astro/index.html, Astro/style.css, Astro/tests/tbetrieb.mjs, Astro/tests/tbetrieb.cjs, Astro/tests/tgeometrie.cjs, Astro/tests/tfund.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (7)

### Astro räumt auf 1.19: Versorgungsfrachter und Frachtlager (Schritt T2-2)
- Bestellen in der Leitstelle (Reiter „Stationsbetrieb“, Abschnitt „Lieferungen“): Warenkorb mit Kisten Nahrung (100 Portionen, 1.600 ★), Wasser (500 l, 1.200 ★), Treibstoff (5 t, 2.400 ★), Filtersatz (1.000 ★), Ersatzteile (+25 % Zustand, 3.200 ★), dazu 500 ★ Flug.
- Frachter VF-2 „Pelikan“ (neues Modell): 3 Minuten Lieferzeit, fliegt außen sichtbar heran, dockt neben dem Hangartor an, entlädt 24 Sekunden und fliegt wieder weg; innen steht er hinter dem Kraftfeld des Hangars. Nur ein Frachter gleichzeitig.
- Frachtlager im Hangar (12 Kisten, Bodenschrift „FRACHTLAGER“): Kisten mit Aufschrift und Kollision; der Fracht-Roboter nimmt eine Kiste, sobald ihr Inhalt ganz hineinpasst.
- Stationsanzeige zeigt die Ankunftszeit; Ereignisse und Funk bei Andocken, Entladen und Nachfüllen.
- Spielstand: Frachtlager und Frachter (mit Restzeit) werden im Feld „betrieb“ gespeichert, Version bleibt 8.
- Tests tbetrieb.mjs und tbetrieb.cjs erweitert.
- Windows-Programm des Spiels 1.19.0.
- Geänderte Dateien: Astro/js/frachter.js (neu), Astro/js/daten/betrieb.js, Astro/js/ships.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/daten/raeume.js, Astro/index.html, Astro/style.css, Astro/tests/tbetrieb.mjs, Astro/tests/tbetrieb.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (6)

### Astro räumt auf 1.18: Teil 2 beginnt – Stationsbetrieb (Schritt T2-1)
- Neues Konzept „Astro räumt auf – Teil 2: Die reisende Station“ (Claude Doc); Teil 1 ist abgeschlossen.
- Stationsbetrieb startet, sobald der Orbit sauber ist: Energie (Solar 300 kW, Speicher 600 kWh), Nahrung, Wasser mit Filter, Treibstoff, Zustand. Verbraucht wird nur, solange das Spiel läuft.
- Stromausfall: Bei leerem Speicher schaltet die Station nacheinander Läden, Werkstatt, Drohnen und Recycler ab und schaltet sie wieder zu, wenn genug Strom da ist; Lebenserhaltung bleibt immer an.
- Folgen: geschlossene Läden und Werkstatt, Drohnen stehen, keine Abgabe am Recycler (auch aus dem Schiff), ohne Wasser kein Sauerstoff an Schleuse und Ports, ohne Treibstoff schnellere Alterung, unter 30 % Zustand zahlt der Recycler 70 %.
- 8 Bewohner mit Namen, Beruf und Wunsch; zufriedene zahlen 40 ★ Miete je Minute, unzufriedene ziehen aus und kommen zurück, wenn alles läuft.
- Leitstelle: neuer Reiter „Stationsbetrieb“ bei Kowalski (Strombilanz, Schalter je Verbraucher, Vorräte mit Laufzeit, Notlieferungen, Wartung, Bewohner). Stationsanzeige links im HUD, Warnungen in Ereignisliste und Funk.
- Spielstand Version 8 (Umwandlung 7 → 8, Feld „betrieb“).
- Neue Tests Astro/tests/tbetrieb.mjs (ohne Browser) und Astro/tests/tbetrieb.cjs; bestehende Tests auf Spielstand 8.
- Windows-Programm des Spiels 1.18.0.
- Geänderte Dateien: Astro/js/daten/betrieb.js (neu), Astro/js/main.js, Astro/js/ui.js, Astro/js/shipfly.js, Astro/js/save.js, Astro/js/data.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/tests/tbetrieb.mjs (neu), Astro/tests/tbetrieb.cjs (neu), Astro/tests/tfund.cjs, Astro/tests/tbau.cjs, Astro/tests/tspiel.cjs, Astro/tests/twerkzeug.cjs, Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (5)

### Astro räumt auf 1.17: Eigene Texturen für jeden Raum und jede Objektart
- 38 neue, selbst erzeugte Textur-Sätze (Farbe, Normalen, Verdeckung/Rauheit/Metall, nahtlos kachelbar): 14 Wände, 12 Böden, 1 Decke, 11 Objektarten. Neuer Erzeuger Astro/tex/erzeugen_vielfalt.py.
- Räume: Raumdaten haben jetzt wandTextur, wandTon und deckeTextur; jeder der 14 Räume hat eigene Wand und eigenen Boden (Schleuse behält das Gitter, Hangar seinen Landeboden).
- Möbel: Holz, Polsterstoff, Leder (Sitzecke, Sessel, Liege), Bettwäsche, Vorhang, Lochwand, Paletten.
- Roboter, Drohnen, Cockpit: Lack mit Kantenabrieb; Werkzeuge: genarbter Kunststoff, Gummigriff.
- Schiffe: eigene Außenhaut je Schiff (K1, B1, MF-40, Eigenbau-Module); Wracks und Fundstücke verrußt/verbeult; Station außen mit Isolierdecken.
- Texturen können jetzt versetzt werden (gfx.js, für Modulplatten genau auf der Zelle).
- Internet-Downloads waren in der Arbeitsumgebung gesperrt, daher sind alle Texturen selbst erzeugt (keine fremden Lizenzen).
- Windows-Programm des Spiels 1.17.0.
- Geänderte Dateien: Astro/tex/erzeugen_vielfalt.py (neu), Astro/tex/*.jpg (114 neue Bilder), Astro/tex/QUELLEN.md, Astro/js/gfx.js, Astro/js/kern/material.js, Astro/js/kern/moebel.js, Astro/js/daten/raeume.js, Astro/js/deko.js, Astro/js/interior.js, Astro/js/ships.js, Astro/js/drones.js, Astro/js/robots.js, Astro/js/werkzeug-modelle.js, Astro/js/wrecks.js, Astro/js/funde.js, Astro/js/station.js, Astro/js/shipfly.js, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (4)

### Astro räumt auf 1.16.1: Prüfung der Station – Schilder, Kräne und Werkzeugwand repariert
- Wandschilder: Abstand zur Wand wird beim Bau berechnet (Wand, Fensterbrüstung, Rohre); Wandpfeiler entfallen hinter Schildern und an der Wand stehenden Möbeln. Betroffen waren u. a. „Werkstatt“, „Hangar – Hank & Drohnen“, „Schrottdepot“, „Achtung – Flugbetrieb“, „Leitstelle“, „Luxx Beratung“.
- Laufkräne: Seil und Hub werden aus Raumhöhe und Mindesthöhe begrenzt, Schienen enden vor der Wand. Werkstatt-Kran ohne Last, unter den Deckenträgern; Hangar-Kran höher, Last über geparkten Schiffen.
- Werners Werkzeugwand: Werkzeuge in echter Größe längs an der Wand (vorher ragte eins in die Krankenstation).
- Werkstatt: Bauteile-Container an die Wand gerückt; Wandschablone „H-01“ aus dem neuen Werkstatt-Tor verschoben.
- Neuer Test Astro/tests/tgeometrie.cjs (Schilder, Durchdringungen, Kräne, Kollision aller Möbel).
- Windows-Programm des Spiels 1.16.1.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/deko.js, Astro/js/kern/moebel.js, Astro/js/daten/raeume.js, Astro/tests/tgeometrie.cjs (neu), Astro/tests/README.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (3)

### Astro räumt auf 1.16: Anzeige nach Bild 27, Drohnen nach Bild 26, Drehen und Cockpit beim Selberbauen
- Anzeige nach Bild 27: Mini-Radar (Station, Sektoren, Drohnen, Wracks, Fundstücke, Schiff; logarithmischer Abstand, Höhe als Stiel), Ereignis-Liste rechts, Sauerstoff im Anzug (20 Minuten, Nachfüllen an Schleuse, Ports, Station, Schiff, Notruf bei 0), Rucksack nach Sorten, Zielinfo für Netzpakete und Wracksegmente. Kleinere Bildschirme bekommen ein kompakteres Radar.
- Drohnen nach Bild 26: neues Modell für Sammler D-01; neu Greifer D-02 (holt Wracksegmente und Netzpakete zur Station) und Scout D-03 (kreist über dem Sektor, markiert Goldbolzen, spürt Sternsplitter auf), beide bei Hank. Neuer Erfolg „Drohnen-Trio“.
- Selberbauen: Teile per Taste T oder Knopf in Vierteln drehen (Triebwerke und Saugdüsen bleiben fest), Spiegeln dreht gegenläufig, halbdurchsichtige Vorschau des nächsten Teils, eigenes Cockpit mit Bauplan-Bildschirm.
- Spielstand-Version 7 mit Umwandlung. Neuer Test Astro/tests/tanzeige.cjs; Wirtschafts-Durchrechnung mit den neuen Drohnen.
- Windows-Programm des Spiels 1.16.0.
- Geänderte Dateien: Astro/js/drones.js, Astro/js/ui.js, Astro/js/main.js, Astro/js/tools.js, Astro/js/funde.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/bau/werkstatt.js, Astro/js/daten/bauteile.js, Astro/js/data.js, Astro/js/wirtschaft.js, Astro/js/save.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/konzept/VERTRAG.md, Astro/konzept/WIRTSCHAFT.md, Astro/tests/*, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (2)

### Astro räumt auf 1.15: Selberbauen – eigene Schiffe aus festen Bauteilen in der Werkstatt (Fahrplan Schritt 7)
- Neuer Raum Werkstatt neben dem Hangar (eigener Entwurf, ohne Bild): Montageplatz mit dem Eigenbau als drehendem Modell, Werkbank, Lochwand, Laufkran, Hochregal, Bauteile-Container, Bau-Terminal, Mechaniker „Schrauber“; Tor zum Hangar mit Warnrahmen.
- Bau-Editor: 3D-Raster mit 2-m-Zellen, 11 feste Bauteile, Linksklick setzen, Rechtsklick entfernen, Ansicht drehen und zoomen, Ebenen, Spiegeln, Rückgängig, Vorlage „Einfacher Sammler“, Name des Schiffs.
- Werte aus den Teilen (Tempo aus Schub und Masse, Laderaum, Saugleistung, Reichweite, Tank, Laser, Greifweite, Spareffekt) und Prüfung (Cockpit, Triebwerk mit freier Rückseite, Saugdüse mit freier Front, alles verbunden).
- Bezahlt wird beim Bauen in Sternmünzen; Umbauen erstattet abgebaute Teile zur Hälfte.
- Der Eigenbau fliegt wie die Luxx-Schiffe (Hangar, Cockpit-Ansicht, Saugen, Kollision, Tanken, Abschleppen) und steht im Spielstand (Version 6).
- Neuer Erfolg „Selbst gebaut“, Hilfe erklärt das Selberbauen, Preisliste in Astro/konzept/WIRTSCHAFT.md.
- Neue Tests Astro/tests/tbau.cjs (im Browser) und Bauteil-Prüfungen in twirtschaft.mjs.
- Windows-Programm des Spiels 1.15.0.
- Geänderte Dateien: Astro/js/daten/bauteile.js (neu), Astro/js/bau/werkstatt.js (neu), Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/funde.js, Astro/js/main.js, Astro/js/interior.js, Astro/js/robots.js, Astro/js/save.js, Astro/js/data.js, Astro/js/daten/raeume.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/konzept/VERTRAG.md, Astro/konzept/WIRTSCHAFT.md, Astro/tests/*, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 18.12.2026 (1)

### Astro räumt auf 1.14: Wirtschaft – Strom und Treibstoff kosten, Preise für alle 8 Sektoren neu abgestimmt (Fahrplan Schritt 6)
- Neue Datei Astro/js/wirtschaft.js: alle laufenden Kosten und Gebühren an einer Stelle, dazu eine Durchrechnung des ganzen Spiels über alle 8 Sektoren.
- Strom für den Anzug-Akku 0,15 ★ je Energie (bis 25 % gratis), Tanken im Hangar je Schiff (2.500 / 9.000 / 25.000 ★ volle Füllung, ohne Geld teilweise), Notruf 3 % vom Guthaben (25 bis 8.000 ★), Abschleppen 1 % vom Schiffspreis, Teleporter 10 %.
- Preise neu abgestimmt: Sektoren 500 / 5.000 / 25.000 / 80.000 / 180.000 / 450.000 / 900.000 ★, Schiffe 200.000 / 700.000 / 1.200.000 ★, Schiffsausbau billiger, höchstens 30 Drohnen mit flacherer Preiskurve (Überzählige werden erstattet), obere Stufen von Drohnen-Ladung, -Antrieb, Recycler, Schneidlaser und Sprengladung günstiger, Teleporter 25.000 ★, Wrackprämie 1,2 × Hülle.
- Anzeige nach Bild 27: Kompass mit Kurs und Abstand zur Station, Wert im Rucksack, Warnung kurz vor voll, Ladehinweis am Akku.
- Luxx zeigt Tankpreis und Abschleppgebühr, Statistik im Quartier zeigt Ausgaben für Strom, Treibstoff und Gebühren; Hilfe erklärt die Kosten.
- Spielstand-Version 5 mit Umwandlung. Neue Tests Astro/tests/twirtschaft.mjs (ohne Browser) und tkosten.cjs, Übersicht in Astro/konzept/WIRTSCHAFT.md.
- Windows-Programm des Spiels 1.14.0.
- Geänderte Dateien: Astro/js/wirtschaft.js (neu), Astro/js/data.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/save.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/konzept/WIRTSCHAFT.md (neu), Astro/konzept/VERTRAG.md, Astro/tests/*, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 16.12.2026 (2)

### Astro räumt auf 1.13: Ausrüstung mit neuen Modellen, Anzug-Akku und klarer Rolle je Werkzeug (Fahrplan Schritt 5)
- Alle sechs Werkzeuge neu gebaut nach den Konzeptbildern 13 bis 16 (Maße, Farben, Leuchtteile), mit Aufhelllicht in der Hand und Animationen (Spulen, Düsen, Plasmakern, Timer).
- Kescher: einziger, der Goldbolzen heil lässt (sonst nur ein Viertel wert) und den Sternsplitter fängt; braucht fast keinen Strom.
- Saugi 3000: lässt Solarpanels liegen, holt Netzpakete ein. Traktorstrahl: holt Solarpanels, Netzpakete und Wracksegmente, wirkt jetzt auch von außerhalb einer Wolke.
- Netzgranate bündelt zu einem Netzpaket statt direkt einzusammeln, auch bei vollem Rucksack.
- Wracks: Schneidlaser zerlegt in Segmente (130 % der Prämie), Sprengladung knackt gepanzerte Tanks und Stationsmodule (sichtbare Panzerplatten), Sprengen allein bringt 60 %. Das Schiff greift Segmente und Pakete im Vorbeiflug.
- Anzug-Akku mit Anzeige: Verbrauch durch Jetpack und Werkzeuge, Laden an Schleuse, Abgabeports und in der Station, leer nur Restschub, Taste N: Notruf gegen Gebühr. Akku-Ausbau in fünf Stufen bei Werner.
- Spielstand-Version 4 (Akku, Fundstücke, geknackte Wracks) mit Umwandlung. Steuerung und Werkzeug-Texte erklären, welches Werkzeug wofür ist.
- Neuer Test Astro/tests/twerkzeug.cjs.
- Windows-Programm des Spiels 1.13.0.
- Geänderte Dateien: Astro/js/werkzeug-modelle.js (neu), Astro/js/funde.js (neu), Astro/js/tools.js, Astro/js/wrecks.js, Astro/js/main.js, Astro/js/player.js, Astro/js/station.js, Astro/js/shipfly.js, Astro/js/ui.js, Astro/js/data.js, Astro/js/save.js, Astro/js/kern/vertrag.js, Astro/index.html, Astro/style.css, Astro/konzept/VERTRAG.md, Astro/tests/*, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 16.12.2026 (1)

### Astro räumt auf 1.12: Schiffe mit eigenen Cockpits, Treibstoff und Ausbau (Fahrplan Schritt 4)
- Cockpits nach den Bildern 28 bis 30: K1 (Bug-Saugdüse im Blick, Saugstatus, Laderaum, 3D-Orbit-Radar), B1 (Greifarme, Scheinwerfer, Seilwinde, Wrack-Zielmonitor), MF-40 (erhöhte Brücke über dem Frachtdeck, Steuerhorn, Containerbelegung). Alle Bildschirme zeigen echte Werte.
- Treibstoff je Schiff: Verbrauch nach Schub, Warnung bei 20 %, leer nur Restschub, Taste N: Hank schleppt gegen Gebühr ab, im Hangar wird vollgetankt. Tankanzeige in der Leiste.
- Ausbaustufen bei Luxx: Großer Tank, Laderaum-Erweiterung, Turbo-Saugdüse (je 2 Stufen).
- Kollisionskapsel je Schiff nach den echten Maßen statt einer Kugel.
- Spielstand-Version 3 (Ausbau und Tankstand) mit Umwandlung.
- Behoben: Saugdüse und Cockpit-Sitz lagen in der Schiffsmitte (Hilfsfunktion nahm keine Zahlen an).
- Tests liegen jetzt im Repo unter Astro/tests.
- Windows-Programm des Spiels 1.12.0.
- Geänderte Dateien: Astro/js/shipfly.js, Astro/js/ships.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/wrecks.js, Astro/js/save.js, Astro/js/kern/vertrag.js, Astro/style.css, Astro/konzept/VERTRAG.md, Astro/tests/* (neu), Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (12)

### Astro räumt auf 1.11: Station außen nach dem Bauplan (Fahrplan Schritt 3)
- Außenstation aus Bauteilen: neue Datei Astro/js/daten/station.js mit Kern, Ring, Speichen, Seitenmodulen, Ports, Andockschleusen, Solarauslegern und Kränen; die Station meldet jedes Teil, der Test prüft die Anzahl gegen den Bauplan.
- Nach Bild 22: 6 Speichen im 60°-Takt (ersetzen Mast und Diagonalstreben), Schleusenmodul vorne mit der Luftschleuse am Ende, Antennenmodul hinten mit Nabe, Schüsseln und Antennenstab, 12 Solar-Doppelflügel (3 je Ausleger), die Solarfelder am Ring entfallen.
- Kollision an Speichen und Seitenmodulen; die Luftschleuse sitzt jetzt 7 m weiter außen.
- Neues Vorschaubild. Windows-Programm des Spiels 1.11.0.
- Geänderte Dateien: Astro/js/daten/station.js (neu), Astro/js/station.js, Astro/Vorschau.jpg, Astro/konzept/VERTRAG.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (11)

### Astro räumt auf 1.10: Wohnring, Krankenstation, Lager und Bewohner (Fahrplan Schritt 2, Teil 4)
- Neuer Wohnflügel westlich vom Atrium (eigener Entwurf im Stil der Konzeptbilder): Wohnring mit Kabinentüren, Fenstern, Bänken, Pinnwand und Terminal; Krankenstation mit Behandlungsliegen, Scanner, Medizinschrank und Trennwand; Lager mit Hochregalen, Container und Kisten. Neue Tür im Atrium mit Wegweiser.
- Bewohner: Roboter laufen ihre Wege aus den Raumdaten (hin und zurück, im Kreis oder stehend), warten auf den Spieler, lassen sich nicht durchlaufen und grüßen. Barista Bolt und Doc Volt mit Info-Zonen.
- Neue Einrichtung: Behandlungsliege, Medizinschrank, Trennwand, Hochregal, Kabinentür, Bank, Pinnwand. Neue Aktion „info“ für Gesprächszonen.
- Behoben: Körbe und Gasflasche vor Werners Laden versperrten die neue Tür; die Lounge im Schauraum schnitt den Gang neben dem MF-40 ab.
- Vertrag: Räume wohnring, krankenstation, lager gebaut; Bewohner-IDs doc, frachtbot, crew1, crew2, barista.
- Windows-Programm des Spiels 1.10.0.
- Geänderte Dateien: Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/js/interior.js, Astro/js/robots.js, Astro/konzept/VERTRAG.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (10)

### Astro räumt auf 1.9: Atrium mit Orbit-Café, Aussichtsdeck und Schauraum (Fahrplan Schritt 2, Teil 3)
- Baukasten nach Bild 21: Geländer mit gelbem Handlauf und Warnfuß, neue Teile Säule (grüner Leuchtstreifen) und Wand-Konsole.
- Atrium nach Bild 24: vertiefte Holo-Mitte mit Stufen hinunter, Boden mit Aussparung, gelbe Geländer mit vier Zugängen, Laufkran. Orbit-Café mit Theke, Hockern, Sitzecken, Säulen, Pflanzwand und Terminal.
- Aussichtsdeck nach Bild 23: Fernrohre, Infotafeln, Pflanzkübel, Bodenschrift.
- Luxx-Schauraum nach Bild 25: hängendes Schild, Beratungstheke (Luxx steht jetzt dort), Poster, Lounge, Holo-Tafeln.
- Neue Einrichtung: Café-Theke, Hocker, Sitzecke, Sofa, Tisch, Pflanzwand, Pflanzkübel, Fernrohr, Infotafel, Holo-Tafel, Poster. Schilder können hängen, der Laufkran ist einstellbar.
- Spielstand: die Umwandlung alter Spielstände bleibt für die Sitzung vermerkt.
- Windows-Programm des Spiels 1.9.0.
- Geänderte Dateien: Astro/js/kern/baukasten.js, Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/js/interior.js, Astro/js/save.js, Astro/konzept/VERTRAG.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (9)

### Astro räumt auf 1.8: Läden und Hangar nach den Konzeptbildern (Fahrplan Schritt 2, Teil 2)
- Werners Werkzeug und Rumms Schrottbrecher nach Bild 09: offene Ladenfronten mit Theke in der Öffnung, große Schilder, Lochwand mit echten Werkzeugen, Laserregal, Warnlampen, Gasflaschen, Feuerlöscher, Gitterkörbe. Händler werden über die Theke angesprochen; die Läden sind nur für das Personal.
- Hangar nach Bild 10: Fensterbänder an Süd- und Westwand, Galerie mit Treppe und Geländer, Laufkran mit Container (ersetzt den alten Kran), Hangartor, Container, Schilder, Bodenschrift.
- Neue Einrichtung: Theke, Lochwand, Laserregal, Warnlampe, Gasflasche, Feuerlöscher, Korb, Container, Hangartor, Laufkran. Türrahmen können einen Warnrahmen bekommen.
- Behoben: Geländer auf Galerien hatten keine eigene Kollision.
- Neue Konzeptbilder 21 bis 27 im Projekt (Innenraum-Baukasten, Außen-Bauplan, Aussichtsdeck mit Café, Atrium mit Orbit-Café, Luxx-Schauraum, Schrott und Drohnen, Anzeige im All).
- Windows-Programm des Spiels 1.8.0.
- Geänderte Dateien: Astro/js/kern/moebel.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/js/interior.js, Astro/js/deko.js, Astro/konzept/* (neu: 21–27, README.md), Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (8)

### Astro räumt auf 1.7: Quartier und Leitstelle nach den Konzeptbildern (Fahrplan Schritt 2, Teil 1)
- Einrichtung als Bausteine mit eigener Kollision: Koje, Spind, Schreibtisch, Regal, Trophäenregal, Vitrine, Kiste, Haltegriff, Bodenschrift, Konsole, Stuhl, Holo-Tisch, Bildschirmwand. Die Räume listen ihre Einrichtung in den Raumdaten.
- Quartier nach Bild 12 als kompakte Kabine mit Fenster, Fortschrittstafel und Sternsplitter-Vitrine.
- Leitstelle nach Bild 11: größer und höher, Holo-Tisch mit Laufschrift, Konsolen, Bildschirmwand mit Lagekarte, Fensterband, Galerie mit Treppe und Geländer.
- Begehbare Ebenen und Treppen aus den Raumdaten; der Körper wird am Rand gegen Stufen geprüft.
- Fenster mit Bereich an jeder Wand (Brüstung, Sturz, Sprossen). Blick ins All in alle Richtungen gleich geneigt, Fensterglas ohne Spiegelung.
- Belebte Bildschirme im aktuellen Raum. Windows-Programm des Spiels 1.7.0.
- Geänderte Dateien: Astro/js/kern/moebel.js (neu), Astro/js/kern/material.js, Astro/js/kern/vertrag.js, Astro/js/daten/raeume.js, Astro/js/interior.js, Astro/js/deko.js, Astro/js/gfx.js, Astro/konzept/VERTRAG.md, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (7)

### Astro räumt auf 1.6: Fundament für den Neuaufbau (Fahrplan Schritt 0 und 1)
- Schnittstellen-Vertrag: feste IDs für Sektoren, Schiffe, Werkzeuge, Schrottarten, Figuren, Räume, Baukasten-Teile, Modelle und Aktionen. Das Spiel prüft beim Start alle Daten dagegen. Lesbare Liste in Astro/konzept/VERTRAG.md.
- Spielstand mit Versionsnummer (jetzt 2) und automatischer Umwandlung alter Spielstände; der Bergungsschlepper heißt intern jetzt „b1“ statt „b7“.
- Station aus Daten: Räume, Türen, Fenster, Figuren, Interaktionszonen, Schilder, Lichter, Startpunkt und Modell-Plätze in Astro/js/daten/raeume.js.
- Baukasten mit 8 Teilen (Wand, Wand mit Tür, Fenster, Rahmen, Boden, Decke, Treppe, Geländer); Böden, Decken, Türrahmen und das Geländer am Aussichtsdeck kommen schon daraus.
- Kollisionsformen (Box, Kreis, Kapsel) getrennt vom Aussehen, daraus das Laufraster.
- Zentraler Modell-Lader für .glb-Dateien mit normalizeAsset (Größe, Richtung, Boden), Platzhaltern und Leucht- und Glas-Materialien; Testkiste im Hangar.
- Zentrale Materialien und Markenfarben aus dem Styleguide.
- Behoben: Das Quartier war nicht begehbar, weil die Vitrine vor der Tür stand. Die Schrift „SCHLEUSE 1“ war von innen vertauscht.
- Windows-Programm des Spiels 1.6.0 (mit Ordner modelle).
- Geänderte Dateien: Astro/js/kern/vertrag.js (neu), Astro/js/kern/material.js (neu), Astro/js/kern/kollision.js (neu), Astro/js/kern/baukasten.js (neu), Astro/js/kern/asset.js (neu), Astro/js/daten/raeume.js (neu), Astro/vendor/loaders/GLTFLoader.js (neu), Astro/modelle/test-kiste.glb (neu), Astro/js/interior.js, Astro/js/deko.js, Astro/js/save.js, Astro/js/main.js, Astro/js/data.js, Astro/js/ships.js, Astro/js/shipfly.js, Astro/konzept/* (neu: Konzeptbilder, README.md, VERTRAG.md), Astro/neu.md, Astro/exe/package.json, .github/workflows/astro.yml, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (6)

### Astro räumt auf 1.5: Gang, Atrium und Schiffe nach den Bauplänen
- Gang & Schleuse 1 nach dem Konzeptbild: U-Rahmen, Kabelrinnen, Rohre, Gitterboden mit Markierungen, schwere Schleusentür „SCHLEUSE 1“ mit Statuslampen, Spinde, Werkbank, Terminal, Anzeige.
- Atrium: achteckiges Podest mit Stufen (begehbar) und Geländer, Galerie rundherum, Glasdach, höhere Halle, Frachtkisten und Wagen.
- Schiffe exakt auf die Maße des 3D-Bauplans (K1 12,9 × 8,2 × 4,1 m, B1 28 × 18,5 × 7,8 m, MF-40 56 × 16,4 × 11,2 m) mit den dort genannten Bauteilen.
- Station: Ring innen 66 / außen 76 m, vier Andockschleusen mit Leuchtkragen, Frachtplattform 6 × 3 Container.
- Windows-Programm des Spiels 1.5.0.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/deko.js, Astro/js/ships.js, Astro/js/station.js, Astro/neu.md, Astro/exe/package.json, Astro/Vorschau.jpg, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (5)

### Astro räumt auf 1.4: eigene Schiffe und die Station nach dem Bauplan
- Schiffe bei Luxx kaufen (Kehrfix K1, Bergungsschlepper B1, Müllfrachter MF-40), neu modelliert nach der Flottenübersicht in echter Größe.
- Fliegen mit Cockpit- und Außenansicht (Taste V), Saugdüse mit Laderaum, Abgabe an den Ports oder am Hangar, Schneidlaser beim B1, Aussteigen und Einsteigen im All, Starten und Landen im Hangar.
- Station außen neu nach dem Bauplan „Depot-01“: Hauptmodul mit Panzerplatten, vier Abgabeports, Schleuse, Gitterring, Mast, Streben, Kopfmodul mit Hangar, Heckkuppel, Frachtdeck mit Containern und Kränen, Solarflügel, Farbpalette des Bauplans.
- Schauraum mit Glasfront, größerer Hangar mit Landefeld. Neue Oberflächen: Rumpfplatten, Container-Wellblech.
- Neuer Auftrag „Kapitän“, Erfolge „Kapitän“ und „Flotte“ (auch im Game Center). Windows-Programm des Spiels 1.4.0.
- Geänderte Dateien: Astro/js/ships.js, Astro/js/shipfly.js (neu), Astro/js/station.js, Astro/js/interior.js, Astro/js/deko.js, Astro/js/main.js, Astro/js/ui.js, Astro/js/wrecks.js, Astro/js/data.js, Astro/js/save.js, Astro/tex/* (neu: rumpf, container), Astro/tex/erzeugen.py, Astro/index.html, Astro/style.css, Astro/neu.md, Astro/exe/package.json, Astro/Vorschau.jpg, Spiele/index.html, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (4)

### Astro räumt auf 1.3: mehr Leben in der Station
- Neue Oberflächen im Inneren: Wandpaneele (Fugen, Schrauben, Lüftungsband, Schilder, Schmutzläufer), Sockel, Deckenkassetten, Gitterboden, Hangarboden.
- Jeder Raum mit eigener Wand- und Leitfarbe; Pfeiler mit Leitlicht, Rohrleitungen, Deckenträger, Kabelrinnen, Feuerlöscher, Spinde, Wandkonsolen, Absperrseile.
- Bodenmarkierungen, Wegweiser und Abschnittsnummern.
- Promenade: Getränkeautomat, Infosäule, Wertstofftonnen, Laufschrift-Ring mit dem eigenen Fortschritt, wechselnde Werbung.
- Bewegung: Putzroboter, Wartungsdrohnen, Kran, Dampf, Lauflichter, Warnleuchten in der Schleuse, Staub im Licht.
- Schauraum vergrößert. Windows-Programm des Spiels 1.3.0.
- Geänderte Dateien: Astro/js/interior.js, Astro/js/deko.js (neu), Astro/tex/* (neu: paneel, sockel, rippen, gitter, hangarboden), Astro/tex/erzeugen.py, Astro/neu.md, Astro/exe/package.json, Astro/Vorschau.jpg, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (3)

### Astro räumt auf 1.2.1: Station nachgebessert
- Schilder als beleuchtete Tafeln, die über die Durchgänge passen (Läden, Leitstelle, Aussichtsdeck, Quartier, Hangar, Schiffsnamen hängen von der Decke).
- Werbetafeln umgesetzt, damit sie nicht mehr über Türen und Türrahmen hängen.
- Wände zwischen zwei Räumen werden nur noch einmal gebaut (mittig, je Seite die passende Oberfläche) – keine ineinander steckenden Wandstücke mehr.
- Kollision für das Geländer am Aussichtsdeck, die Roboter, die Theken und das Regal.
- Windows-Programm des Spiels 1.2.1.
- Geänderte Dateien: Astro/js/interior.js, Astro/neu.md, Astro/exe/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (2)

### Astro räumt auf 1.2: große Raumstation zum Reingehen
- Der Recycler ist jetzt die große Station „Wertstoffhof Orbit 1“: vier Abgabeports zum Verkaufen, Luftschleuse, drehender Wohnring, Hangar (Drohnen starten und landen dort), Solarmasten, Kühler, Sprungtor.
- Durch die Luftschleuse (Taste E, mit Druckausgleich) geht man hinein und läuft mit Schwerkraft: Gang, Promenade mit Holo-Erde, Läden, Leitstelle, Aussichtsdeck mit Glasboden und Blick auf die Erde, Quartier mit Sternsplitter-Vitrine und Erfolgen, Hangar.
- Händler sind Roboter: Werner (Werkzeug & Ausrüstung), Rumms (Schrott-Waffen), Luxx (Schiffe), Kowalski (Sektoren & Station), Hank (Drohnen). Sie begrüßen einen und sprechen in Pieptönen.
- Schauraum mit drei Schiffen (Kehrfix K1, Bergungsschlepper B7, Müllfrachter MF-40) – vorerst nur zum Ansehen.
- Neu: Wracks in jedem Sektor, zerlegen mit Schneidlaser (Taste 5) oder Sprengladung (Taste 6) – mit Funken, Explosion, Trümmern und Bergungsprämie. Kein Kampf.
- 1 neuer Auftrag, 5 neue Erfolge (auch im Game Center). Sektoren liegen etwas weiter draußen, weil die Station größer ist.
- Windows-Programm des Spiels 1.2.0 (kommt über „Projekte“).
- Geänderte Dateien: Astro/js/* (neu: interior.js, robots.js, ships.js, wrecks.js), Astro/tex/* (neu: boden, wand), Astro/index.html, Astro/style.css, Astro/KONZEPT.md, Astro/neu.md, Astro/exe/package.json, Astro/Vorschau.jpg, Spiele/index.html, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 15.12.2026 (1)

### Astro räumt auf 1.1: neue, realistische Grafik
- Erde mit echten Satellitenbildern (NASA), Wolken, Meeresglanz, Stadtlichtern auf der Nachtseite und Atmosphäre; Mond; Sternenhimmel mit Milchstraße; Sonne mit Blendung.
- Schrott mit echten Formen und Oberflächen (Gewinde, Lack mit Kratzern und Brandspuren, zerknitterte Isolierfolie, Kabelknäuel, Solarzellen, kleine Satelliten).
- Licht wie im Orbit: harte Sonne, Erdschein von unten, Spiegelungen auf Metall, Schatten in der Nähe, Glühen und Kantenglättung.
- Station, Drohnen und Werkzeuge neu modelliert (Module mit Schutzdecken, Gitterträger, Solarflügel, Kühler, Lagercontainer, Recycler mit Trichter und Presse).
- Detailstufen je Teil, damit auch große Sektoren flüssig bleiben; Grafikstufen Niedrig/Mittel/Hoch in den Einstellungen.
- Windows-Programm des Spiels 1.1.0 (kommt über „Projekte“).
- Geänderte Dateien: Astro/js/* (neu: gfx.js, models.js), Astro/vendor/* (neu), Astro/tex/* (neu), Astro/style.css, Astro/KONZEPT.md, Astro/neu.md, Astro/exe/package.json, Astro/Vorschau.jpg, .github/workflows/astro.yml, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 14.12.2026 (2)

### Neues Spiel: Astro räumt auf
- 3D-Spiel aus der Ich-Sicht nach dem Prinzip „riesige Aufgabe, winziges Werkzeug“: Astro soll für den Wertstoffhof Orbit 1 eine Million Teile Weltraumschrott in acht Sektoren einsammeln.
- Werkzeuge: Kescher, Staubsauger „Saugi 3000“, Traktorstrahl und Netzgranate. Schrott zum Recycler an der Station bringen, Sternmünzen verdienen.
- Werkstatt (Taste E): Rucksack, Jetpack, Scanner, Rucksack-Teleporter, Werkzeug-Stufen, Sammeldrohnen (arbeiten auch, wenn das Spiel zu ist), Recycler-Stufen, Sprungtor, neue Sektoren.
- In jedem Sektor ist ein Sternsplitter versteckt („Nadel im Heuhaufen“), der Scanner piept in der Nähe.
- 18 Aufträge mit Funksprüchen aus der Leitstelle, 18 Erfolge, Statistik. Klänge und Musik werden im Spiel erzeugt.
- Im OS unter Spiele und im Game Center (mit Fortschritt, Erfolgen und Spielstand im Konto). Neues Recht „Astro räumt auf“ unter Web-Apps.
- Als Windows-Programm: GitHub baut bei jeder Änderung in `Astro/` eine Exe und veröffentlicht sie als `astro-v<Version>`. „Projekte“ zeigt sie dem Admin als „Neu auf GitHub gefunden“ – einmal anlegen, Freigabe wählen, dann installiert und aktualisiert das J.Mainz-Windows-Programm das Spiel mit einem Klick. Die Exe läuft offline und speichert auf dem PC.
- Konzept in `Astro/KONZEPT.md`. Datenschutzerklärung ergänzt.
- Geänderte Dateien: Astro/* (neu), .github/workflows/astro.yml (neu), OS/os.js, Spiele/index.html, js/gamesave.js, js/firebase-init.js, js/search.js, datenschutz.html, CHANGELOG.md
- Firestore-Regeln: Änderung (Spielstände: neues Spiel „astro“)

## 14.12.2026 (1)

### JMainz Cockpit 4.0 und Windows-Programm 1.3.1
- JMainz Cockpit 4.0.0 unter „Projekte“: komplett neues Tablet-Cockpit mit Apps (Tacho, Fahrzeug, Anhänger, Auftrag, Bedienung, Fahrdynamik, Ereignisse, Fahrtenbuch, Einstellungen), Bedienung löst direkt im Spiel aus ohne Tastenbelegung, neues Plugin.
- Das alte Vorschaubild passt nicht mehr zur neuen Oberfläche und wurde entfernt; bis es ein neues gibt, zeigt die Karte das Symbol.
- Windows-Programm 1.3.1: Plugin-Ordner im ZIP werden jetzt an „Plugin“ im Namen plus enthaltener DLL erkannt (z. B. „Plugin (in ETS2 plugins-Ordner kopieren)“), nicht mehr nur an „ETS2-Plugin“. Die Cockpit-ZIP enthält trotzdem den Ordner „ETS2-Plugin“, damit auch Version 1.3.0 das Plugin richtig kopiert.
- Geänderte Dateien: projekte/cockpit/JMainz_Cockpit.zip, projekte/cockpit/version.txt, projekte/cockpit/neu.md, projekte/cockpit/Vorschau.png (entfernt), projekte/LIESMICH.md, desktop/pc.js, desktop/package.json, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 11.12.2026 (2)

### JMainz Cockpit 1.1.0
- Neue Version des Cockpits unter „Projekte“: Navi-Karte aus dem Spiel (Taste K für groß), Kacheln lösen die Taste direkt im Spiel aus, neues Plugin.
- Im Windows-Programm mit „Automatisch aktualisieren“ kommt sie von selbst (ETS2 muss dafür geschlossen sein, sonst gibt es einen Hinweis), sonst über „Auf 1.1.0 aktualisieren“.
- Geänderte Dateien: projekte/cockpit/JMainz_Cockpit.zip, projekte/cockpit/version.txt, projekte/cockpit/neu.md, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 11.12.2026 (1)

### Projekte: eigene Programme laden, installieren und aktualisieren
- Neuer Bereich „Projekte“ im Dashboard und im OS. Jedes Programm hat eine Karte mit Vorschaubild, Version, „Was ist neu“, Größe und allen älteren Versionen.
- Im Windows-Programm wie bei Steam: Installieren, Aktualisieren, Starten, Deinstallieren, Ordner öffnen. Mit Fortschrittsbalken; vor einem Update wird geprüft, ob das Programm gerade läuft.
- Spiel-Plugins: Ein Ordner „ETS2-Plugin“ (bzw. „ATS-Plugin“) im ZIP wird automatisch in den plugins-Ordner von Euro Truck Simulator 2 kopiert. Der Steam-Ordner wird gesucht (auch zweite Steam-Bibliotheken), sonst fragt das Programm einmal nach. Beim Deinstallieren wird das Plugin mit entfernt.
- „Automatisch aktualisieren“ pro Programm (Standard: an). Das Windows-Programm prüft stündlich, installiert neue Versionen im Hintergrund und meldet sich per Windows-Mitteilung. Läuft das Programm gerade, kommt nur ein Hinweis.
- Im Browser gibt es statt Installieren den Download der Datei.
- Rechte: Neues Recht „Projekte (Programme)“ unter Bereiche. Pro Programm legt der Admin fest, wer es sieht: alle mit dem Recht oder nur ausgewählte Personen (Häkchen-Liste).
- Veröffentlichen über GitHub: Ordner `projekte/<kennung>/` im Repo mit ZIP, `version.txt`, optional `neu.md` und `Vorschau.png`. Beim Hochladen auf main macht der neue Workflow daraus eine Veröffentlichung `<kennung>-v<version>`. Anleitung in `projekte/LIESMICH.md`. Das Windows-Programm J.Mainz OS bleibt dabei die „latest“-Veröffentlichung, damit sein eigenes Update weiter funktioniert.
- Neue Veröffentlichungen ohne Programm im System zeigt „Projekte“ dem Admin als „Neu auf GitHub gefunden“ zum Anlegen mit einem Klick.
- JMainz Cockpit 1.0.0 (Scania-Dashboard für ETS2 mit Plugin) liegt als erstes Programm bereit.
- Windows-Programm 1.3.0 (wird über das eingebaute Update verteilt). Der automatische Test beim Bauen installiert das Cockpit einmal probeweise samt Plugin und entfernt es wieder.
- Datenschutzerklärung ergänzt (Abschnitte 4, 7 und 10).
- Geänderte Dateien: projekte.html (neu), js/projekte.js (neu), js/pages/projekte.js (neu), OS/app-projekte.js (neu), projekte/cockpit/* (neu), projekte/LIESMICH.md (neu), .github/workflows/projekte.yml (neu), desktop/pc.js, desktop/preload.js, desktop/main.js, desktop/package.json, .github/workflows/desktop.yml, js/desktop-pc.js, js/firebase-init.js, js/drawer.js, js/search.js, OS/office.js, OS/index.html, assets/haushalt.css, assets/icons.css, datenschutz.html, CHANGELOG.md
- Firestore-Regeln: Änderung (neue Sammlung „projects“)

## 09.12.2026 (1)

### Datenschutzerklärung für das ganze System
- Komplett überarbeitet und auf „du“ umgestellt. Gilt jetzt ausdrücklich für Dashboard, J.Mainz OS und Windows-Programm (24 Abschnitte statt 16).
- Neu oder ergänzt: J.Mainz OS (Desktop-Zustand im Profil, Suchindex und Entwürfe auf dem Gerät, Zwischenablage-Verlauf, Speicher & Sicherung, Task-Manager, Astro), Windows-Programm (Einstellungsdatei, Update-Abfrage bei GitHub, alle PC-Funktionen wie Zeiterfassung beim Sperren, Scanner-Ordner, Ablage, automatische Sicherung, Medientasten, PC-Werte), Gesundheitsangaben nach Art. 9 DSGVO (Medikamente, Notfallinfos, Krankheitstage), Anmeldung (Angemeldet bleiben, gemerkte Konten), Rechte und Verwaltung, Sparziele, Schulden, Rechnungen, Verträge, geteilte Dokumente und Papierkorb, gemeinsame Kalender mit Anhängen, Kontakte, gemeinsamer Zettel, Sternenkolonie und Uhr, Luftqualität/Pollen und DWD-Warnungen (Bright Sky), Feiertage und Schulferien (OpenHolidays), Empfänger.
- Korrigiert: Die Anmeldeseite fragt schon beim Aufruf bei Firebase nach dem Wartungsmodus (vorher hieß es, es werde kein fremder Server kontaktiert). Dokumente können geteilt werden (vorher „nur für das Mitglied lesbar“).
- Pinnwand: Der Notfall-Rückgriff auf ein Design von einem fremden Server (Tailwind-CDN) ist entfernt, damit wirklich nichts von fremden Servern geladen wird.
- Im OS unter Einstellungen → Info gibt es jetzt „Datenschutz und Impressum“ (vorher gab es im OS keinen Link dazu).
- Geänderte Dateien: datenschutz.html, wand.html, OS/setwin.js, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (8)

### Astro in 3D
- Astro ist jetzt eine echte 3D-Figur mit Licht, Schatten und Glanz auf Helm und Visier (nach deinem Entwurf: Helm mit Antenne, Ohrmuscheln mit Leuchten, Visier mit lachenden Augen, Planet auf der Brust, Rucksack, Umlaufbahn).
- Er schaut zur Maus, dreht sich in Flugrichtung, winkt, blinzelt, kippt beim Ziehen und macht beim Anklicken einen Salto. In den Einstellungen (Astro) lässt er sich oben mit der Maus drehen.
- Alle Outfits gibt es auch in 3D: Weihnachtsmütze, Partyhut, Hasenohren, Hexenhut, Krone, Cap, Sonnenbrille, Kopfhörer.
- Neuer Schalter „Astro in 3D“ (Einstellungen → Astro). Im Leistungsmodus, ohne 3D-Unterstützung der Grafikkarte oder wenn ausgeschaltet, erscheint automatisch der flache Astro.
- Technik: three.js r187 (MIT-Lizenz) als verkleinerter Auszug (js/vendor/three-astro.min.js, gepackt ca. 140 KB). Wird nur im OS und nur bei eingeschaltetem 3D-Astro geladen, Dashboard und Handy laden nichts davon. Rund 30 Bilder pro Sekunde, Pause im Hintergrund-Tab.
- Geänderte Dateien: OS/astro3d.js (neu), js/vendor/three-astro.min.js (neu), OS/live.js, OS/season.js, OS/setwin.js, OS/os.css, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (7)

### Neuer Astro
- Astro, der kleine Astronaut im OS, hat ein neues Aussehen nach deinem Entwurf: runder Helm mit Antenne, Ohrmuscheln mit blauem Leuchten, dunkles Visier mit lachenden Augen und Bäckchen, Planet auf der Brust, lila Handschuhe und Stiefel, Rucksack und eine Umlaufbahn um ihn herum.
- Als Zeichnung (SVG) statt Bild, damit er scharf bleibt und weiter winkt, blinzelt und schwebt. Alle Outfits (Weihnachtsmütze, Partyhut, Hasenohren, Hexenhut, Krone, Cap, Sonnenbrille, Kopfhörer) passen weiter; bei Hüten verschwindet die Antenne.
- Geänderte Dateien: OS/live.js, OS/os.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (6)

### Spargläser und neues Logo
- Sparziele zeigen jetzt echte Spargläser statt der gezeichneten Planeten: 8 Motive (blau, pink, gold, grün, lila, orange, türkis, Mond) im Dashboard und im OS. Bestehende Sparziele behalten ihre Farbe, weil die Gläser in derselben Reihenfolge wie die alten Planeten liegen. Auswahl beim Anlegen/Bearbeiten wie bisher, eigenes Bild geht weiter.
- Neues Logo (Planet mit Ring und Mond) überall: Browser-Tab, Handy- und iPhone-Symbol, Anmeldeseite, Seitenleiste, Auswahlseite, im OS Startknopf, Startbildschirm und Info. Für kleine Größen (Tab, Taskleiste) ist der Planet etwas näher herangeholt, damit er erkennbar bleibt.
- Windows-Programm 1.2.1 mit neuem Symbol (kommt per Update von selbst).
- Geänderte Dateien: assets/img/glas/ (neu, 8 Bilder), js/pages/finanzen.js, finanzen.html, OS/app-finanzen.js, OS/os.css, icons/ (alle Logos und Symbole), desktop/build/ (icon.ico, icon.png, tray.png, tray@2x.png), desktop/package.json (Version 1.2.1), CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (5)

### Hinweis für alte Windows-Programme
- Läuft noch ein Windows-Programm vor Version 1.1.0, zeigt Einstellungen → Update jetzt „Einmal neu installieren“ mit der installierten Version und einem Knopf „Neue Version laden“, statt fälschlich „Du bist auf dem neuesten Stand“. Solche Versionen können sich noch nicht selbst aktualisieren.
- Auch die Seite „Windows-PC“ und die Zeile „Windows-Programm“ erkennen alte Versionen.
- Geänderte Dateien: OS/setwin.js, OS/live.js, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (4)

### Windows-Programm: Widgets auf dem Windows-Desktop und Funktionen am PC
- Neu im OS unter Einstellungen → Windows-PC (gilt nur für diesen PC, alles einzeln abschaltbar). Braucht das Windows-Programm 1.2.0, das per Update von selbst kommt.
- Widgets auf dem echten Windows-Desktop: Uhr, Wetter, Stempeluhr, Termine, Haushalt, Gewohnheiten, Aufgaben, Finanzen, Pinnwand, Kalender, Spotify, Budgets und Überstunden als eigene kleine Fenster, auch wenn das OS zu ist. Am Kopf verschieben, über ⋯ Größe, „Immer im Vordergrund“ oder entfernen. Hinzufügen in den Einstellungen oder über ⋯ an einem Widget im OS („Auf den Windows-Desktop legen“). Klicks auf Termine usw. öffnen die App im OS.
- Zeiterfassung beim Sperren: Entsperrt man morgens den PC, wird Kommen vorgeschlagen; war er lange gesperrt (einstellbar, Standard ab 3 Stunden) oder über Nacht aus, Gehen zur Sperrzeit. „Nachfragen“ zeigt eine Windows-Mitteilung zum Anklicken, „Automatisch“ trägt direkt ein (Eintrag „Automatisch (PC gesperrt)“, Pause nach deiner Regel). Nur werktags zwischen 5 und 20 Uhr und nicht an Urlaubs-, Krank- oder Feiertagen; kurze Sperren wie die Mittagspause ändern nichts.
- Scanner-Ordner: Neue Dateien in einem Ordner auf dem PC (PDF, Bilder, Office, bis 3 MB) landen automatisch in Dokumente → Scanner (Ordner wird angelegt) und wandern danach in den Unterordner „Hochgeladen“.
- Ablage für Stundenzettel: Stundenzettel, Urlaubsanträge und Arbeitszeit-Exporte werden ohne „Speichern unter“ in einen festen Ordner gelegt, auf Wunsch alle Downloads. Danach Mitteilung mit „Im Explorer zeigen“.
- Automatische Sicherung: alle eigenen Daten mit Dateien als ZIP in einen Ordner (z. B. OneDrive), täglich bis monatlich, ältere werden aufgeräumt. Nutzt dieselbe Sicherung wie „Speicher & Sicherung“ (dafür intern in eine eigene Funktion ausgelagert).
- Medientasten steuern Spotify (Play/Pause, Weiter, Zurück) über die Verbindung im OS, auch wenn auf dem Handy oder der Box gespielt wird. Läuft die Spotify-App selbst, gehören die Tasten ihr.
- Task-Manager → Leistung zeigt im Programm echte PC-Werte: Prozessor-Auslastung und Arbeitsspeicher des ganzen PCs als Verlauf, dazu Prozessor, Windows-Version, freier Platz auf Laufwerk C:, Laufzeit des PCs und Speicher des Programms.
- Aus dem OS herausgelöste Fenster öffnen im Programm jetzt dunkel statt weiß.
- Geänderte Dateien: desktop/pc.js (neu), desktop/main.js, desktop/preload.js, desktop/package.json (Version 1.2.0), js/desktop-pc.js (neu), OS/widget.html (neu), OS/widget.js (neu), OS/setwin.js, OS/os.css, OS/widgets.js, OS/taskman.js, OS/app-speicher.js, OS/office.js, js/drawer.js, js/settings.js, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (3)

### Windows-Programm aktualisiert sich selbst
- Wie Windows Update: Das Programm sucht kurz nach dem Start und danach alle 4 Stunden nach einer neuen Version, lädt sie still im Hintergrund und installiert sie beim nächsten Neustart oder Beenden. Die Setup-Datei muss nicht mehr neu heruntergeladen werden.
- Neu im OS unter Einstellungen → Update: Stand („Du bist auf dem neuesten Stand“, „Update wird heruntergeladen“ mit Fortschritt, „Neustart erforderlich“), Knöpfe „Nach Updates suchen“ und „Jetzt neu starten“, installierte Version und Website-Stand. Ist ein Update geladen, kommt eine Windows-Mitteilung und ein Eintrag in den OS-Mitteilungen; im Symbol neben der Uhr gibt es „Nach Updates suchen“ bzw. „Update installieren und neu starten“.
- Im Browser zeigt die Seite einfach „auf dem neuesten Stand“, weil OS und Dashboard dort immer direkt von der Website kommen.
- Einmalig nötig: Version 1.1.0 noch selbst herunterladen und drüber installieren. Ab dann kommen alle Programm-Updates automatisch.
- Technisch: electron-updater, Quelle ist die neueste Veröffentlichung auf GitHub (latest.yml wird jetzt mit hochgeladen), der automatische Test beim Bauen prüft, dass der Update-Baustein im Programm steckt.
- Geänderte Dateien: desktop/main.js, desktop/preload.js, desktop/package.json (Version 1.1.0), .github/workflows/desktop.yml, OS/setwin.js, OS/os.css, OS/live.js, js/settings.js, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (2)

### Neues Logo: Ringplanet
- Das blaue Schild mit Haken ist ersetzt durch einen violetten Ringplanet auf dunklem Grund, passend zum Sternenhimmel. Die großen App-Symbole (Handy-Startbildschirm, iPhone, Windows-Programm, Benachrichtigungen) zeigen darunter den Namen „J.Mainz“, die kleinen (Browser-Tab, Taskleiste, Infobereich) nur den Planeten mit dickerem Ring, damit er auch winzig erkennbar bleibt.
- Neu überall: Anmeldeseite, Seitenleiste im Dashboard, Auswahlseite, im OS Startknopf, Startbildschirm, Abmelden und Info (statt der vier Kacheln). Browser-Tabs nutzen jetzt ein scharfes SVG-Symbol.
- Hinweis: Auf dem Handy und im installierten Windows-Programm erscheint das neue Symbol teils erst nach einer Neuinstallation bzw. dem nächsten Programm-Update, weil das System alte Symbole zwischenspeichert. Das Windows-Programm steht als Version 1.0.1 mit neuem Symbol zum Download bereit (einfach drüber installieren).
- Geänderte Dateien: icons/ (alle PNGs neu, neu: logo.svg, logo-mark.svg, favicon.svg), desktop/build/ (icon.ico, icon.png, tray.png, tray@2x.png), desktop/package.json (Version 1.0.1), alle Seiten mit Favicon-Link, index.html, start.html, js/drawer.js, assets/ui.css, assets/login.css, OS/index.html, OS/os.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 02.12.2026 (1)

### Neue Anmeldeseite im Stil vom J.Mainz OS
- Komplett neu gestaltet, passend zum OS: Sternenhimmel, dunkle Glas-Karte, Violett als einzige Akzentfarbe. Links steht kurz, was es gibt (Kalender, Haushalt, Finanzen, Gewohnheiten, OS als Windows-Programm), rechts die Anmeldung. Leuchtkugeln, Raster, Mauslicht, wechselnde Überschrift und die alten Kacheln sind weg, ebenso „System Online“ (erscheint nur noch ohne Internet als Hinweis).
- Kontoauswahl: Wer sich mit „Angemeldet bleiben“ anmeldet, wird auf diesem Gerät gemerkt (nur Name und E-Mail, nie das Passwort). Beim nächsten Mal Konto antippen, nur noch Passwort eingeben. Bis zu 4 Konten pro Gerät, mit × entfernbar, „Anderes Konto“ für eine neue Adresse.
- „Angemeldet bleiben“ wirkt jetzt wirklich: ohne Häkchen endet die Sitzung, wenn der Tab geschlossen wird (für fremde Geräte). Die Wahl wird pro Gerät gemerkt.
- Nach der Anmeldung am PC fragt die Karte direkt „Hallo Julian, wohin?“ mit J.Mainz OS oder Dashboard (Tasten 1 / 2) und „Auswahl merken“, statt auf eine eigene Seite zu springen. Am Handy geht es wie bisher direkt ins Dashboard.
- „Registrieren“ heißt jetzt „Zugang anfragen“ (mit Einladungscode wie bisher, Einladungslinks funktionieren weiter). Klarere Meldungen bei falschem Passwort, zu vielen Versuchen und fehlender Verbindung. Wartungsmodus mit Admin-Anmeldung, Passwort vergessen und Kontaktformular bleiben, im neuen Aussehen (Kontakt schließt jetzt auch mit Escape).
- Helles Design und Handy angepasst. Alte Login-Regeln aus light.css und space.css entfernt.
- Geänderte Dateien: index.html, assets/login.css (neu), js/pages/login.js, assets/light.css, assets/space.css, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 01.12.2026 (1)

### Neu: J.Mainz OS als Windows-Programm (.exe)
- Eigenes Programm für Windows wie Steam oder die Claude-App: J.Mainz OS (oder auf Wunsch das Dashboard) in einem eigenen Fenster ohne Browser, mit Symbol im Startmenü, auf dem Desktop und in der Taskleiste. Inhalte kommen weiter von julian-mainz.de, Updates sind also sofort da.
- Symbol neben der Uhr: Startseite OS oder Dashboard, mit Windows starten, beim Schließen im Hintergrund weiterlaufen (Erinnerungen für Medikamente und Gewohnheiten kommen dann auch bei geschlossenem Fenster), Vollbild.
- Fremde Links öffnen im Standardbrowser, Spotify- und Google-Anmeldung, Druckansichten und Downloads funktionieren im Programm. Ohne Internet erscheint eine Seite mit „Erneut versuchen“. F11 Vollbild, F5 neu laden, Strg + / − zoomen.
- Download in den Einstellungen (Dashboard und OS → Info → Windows-Programm). Das Programm wird automatisch auf GitHub gebaut und getestet (desktop/, .github/workflows/desktop.yml).
- Hinweis: Windows warnt beim ersten Start, weil das Programm nicht kostenpflichtig signiert ist („Weitere Informationen“ → „Trotzdem ausführen“). Spotify kann im Programm nicht selbst abspielen (fehlender Kopierschutz-Baustein), steuert aber die Spotify-App auf PC oder Handy.
- Geänderte Dateien: desktop/ (neu: main.js, preload.js, offline.html, package.json, README.md, build/), .github/workflows/desktop.yml (neu), js/settings.js, js/erinnerung.js, OS/live.js, OS/setwin.js, .gitignore, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 30.11.2026 (6)

### Stundenzettel: „Aufgezeichnet am“ und Bemerkung bei Überstundenabbau
- Beim Erstellen des Stundenzettels lässt sich „Aufgezeichnet am“ jetzt direkt wählen: Datum des Arbeitstags, Tag des Eintragens oder leer. Vorher ging das nur versteckt über „Felder ändern“; nachträglich eingetragene Tage hatten dadurch alle das Eintragedatum (z. B. überall 11.11.).
- Tage mit Überstundenabbau bekommen automatisch eine Bemerkung, Standard „8h aus Zeitkonto“ (das {h} wird durch das Tagessoll des Tages ersetzt). Text änderbar; eine eigene Notiz am Eintrag hat Vorrang. Unter „Felder ändern“ lassen sich auch Bemerkungen für Urlaub und Krank festlegen.
- Gilt im Dashboard und in der Zeiterfassung im OS, für Excel und PDF.
- Geänderte Dateien: js/timesheet.js, js/pages/zeiterfassung.js, OS/app-zeit.js, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 30.11.2026 (5)

### Neu: Rezepte, Essensplan und Fahrzeug im Haushalt, Gewohnheiten, Erinnerung aufs Handy, Einzelrechte für alle Bereiche, Suche im Haushalt
- Rezepte: mit Zutaten, Zubereitung, Foto, Portionen (rechnet die Mengen um), Kategorien und Schlagwörtern. Zeigt bei jeder Zutat, ob sie im Vorrat ist, filtert „Kann ich kochen“, setzt Fehlendes auf die Einkaufsliste und zieht beim „Gekocht“ alles vom Vorrat ab. Rezepte sind privat, einzelne lassen sich für alle freigeben; geteilte Rezepte anderer stehen unter „Von anderen“ und lassen sich in die eigenen kopieren. Drei Beispielrezepte für den Start.
- Essensplan: Woche mit Frühstück, Mittag, Snack und Abend (einstellbar), Rezept wählen oder frei eintragen, „Vorschläge“ für leere Plätze (bevorzugt, was bald abläuft oder schon da ist), „Woche einkaufen“ rechnet alle Zutaten zusammen und zieht den Vorrat ab, Vorwoche übernehmen, Drucken. Die Übersicht zeigt „Heute essen“.
- Fahrzeug: Auto, Motorrad, E-Auto oder E-Bike mit Tankbuch bzw. Ladevorgängen, Verbrauch (von voll zu voll), Kosten pro Monat und pro 100 km, Fahrleistung, Kostenbalken der letzten 12 Monate und weitere Kosten. Fälligkeiten für HU/TÜV, Inspektion und Ölwechsel (auch nach Kilometern geschätzt), Reifenwechsel (O bis O), Versicherung und Steuer mit „Erledigt“, Kalendereintrag und Hinweisen im OS.
- Einstellungen: „Immer im Haus“ (Salz, Pfeffer …) und welche Mahlzeiten im Essensplan stehen.
- Gewohnheiten (neu, im Dashboard und als OS-App): zum Abhaken, Zählen (z. B. 8 Gläser Wasser) oder Vermeiden (z. B. kein Alkohol), täglich, an Wochentagen oder x-mal pro Woche, mit Symbol, Farbe und Erinnerungszeit. 14 Vorlagen.
- Gewohnheiten: Heute mit Fortschrittsring, Wochenansicht zum Nachtragen, Statistik mit Serien, Bestwert, Erfüllung der letzten 30 Tage und einer Übersicht der letzten 6 Monate. Pausieren und Reihenfolge ändern.
- Gewohnheiten: Startseiten-Modul und OS-Widget zum direkten Abhaken, Hinweise im OS-Mitteilungsbereich. Neues Recht „Gewohnheiten“.
- „Erinnerung aufs Handy“ in Medikamente und Gewohnheiten: Mitteilungen auf diesem Gerät zur Einnahmezeit, nur wenn noch nicht abgehakt; verpasste Zeiten (bis 3 Stunden) kommen beim Öffnen nach. Läuft, solange das Dashboard oder das OS offen ist (auch im Hintergrund, am besten als installierte App); auf Android prüft die installierte App zusätzlich ab und zu im Hintergrund.
- Erinnerung aufs Handy, zuverlässig auch bei geschlossenem Dashboard: Kalenderdatei (.ics) mit Weckern für die Handy-Kalender-App, auf Wunsch je Person.
- Einzelrechte im Admin (Dashboard und OS): neue Gruppen – Kalender (Termine für alle, Gemeinsame Kalender, Anhänge), Aufgaben (Einkaufsliste, Aufgaben-Board), Zeiterfassung (Urlaub & Abwesenheit, Stundenzettel), Finanzen (Fixkosten, Sparen & Schulden, Rechnungen, Lohnabrechnungen, Verträge), Haushalt (jetzt mit Rezepte, Essensplan, Fahrzeug) und Web-Apps (Game Center, Uhr und jedes Spiel einzeln). Ist ein Bereich aus, sind seine Einzelrechte gesperrt. Rollen setzen alle Einzelrechte mit.
- Einzelrechte überall umgesetzt: Reiter, Knöpfe, Widgets, Suche, Explorer, Speicher & Sicherung und Game Center zeigen nur, was freigegeben ist. Verträge brauchen jetzt das Recht „Finanzen → Verträge“.
- Die Rechte stehen an einer Stelle (js/firebase-init.js) und gelten für Admin, OS-Admin und Profil gleich.
- Suche: Strg+K im Dashboard und die Suche im OS-Startmenü finden jetzt auch Vorrat (mit Lagerort, z. B. „Butter → Kühlschrank“), Einkaufsliste, Rezepte (auch nach Zutaten), Medikamente, Haushaltsplan, Geräte, Fahrzeuge und Gewohnheiten.
- Geänderte Dateien: js/haushalt-kueche.js, js/haushalt-auto.js, js/gewohnheiten.js, js/pages/gewohnheiten.js, js/erinnerung.js, gewohnheiten.html, OS/app-gewohnheiten.js (alle neu), js/haushalt.js, js/haushalt-med.js, assets/haushalt.css, assets/icons.css, haushalt.html, menu.html, js/pages/menu.js, js/firebase-init.js, js/drawer.js, js/search.js, js/gamesave.js, js/pages/admin.js, js/pages/profil.js, js/pages/login.js, js/pages/finanzen.js, js/pages/zeiterfassung.js, js/pages/dokumente.js, finanzen.html, zeiterfassung.html, datenschutz.html, firebase-messaging-sw.js, Spiele/index.html, OS/office.js, OS/index.html, OS/widgets.js, OS/os.js, OS/apps.js, OS/extras.js, OS/explorer.js, OS/app-admin.js, OS/app-finanzen.js, OS/app-zeit.js, OS/app-kalender.js, OS/app-speicher.js, CHANGELOG.md (dazu Versionsstempel in den Seiten)
- Firestore-Regeln: ändern sich – neue Sammlungen hh_recipes (geteilte Rezepte lesbar), hh_meals, hh_vehicles und habits, Einzelrechte in Zeiterfassung (Abwesenheiten, Stundenzettel-Vorlage), Finanzen (Fixkosten, Sparziele/Schulden, Lohn, Rechnungen, Verträge), Terminen (für alle, gemeinsame Kalender, Anhänge), Aufgaben (Einkaufsliste) und Ballon-Alarm, Startrechte neuer Konten mit „gewohnheiten: false“ – komplette firestore-regeln.txt (empfohlen) bzw. Übersicht in rechte-regeln.txt

## 30.11.2026 (4)

### Haushalt: Rechte für jeden Bereich einzeln
- Admin: unter jedem Mitglied gibt es jetzt die Gruppe „Haushalt“ mit eigenen Schaltern für Vorrat, Einkaufsliste, Medikamente, Haushaltsplan, Geräte, Zähler und Notfallvorrat. „Haushalt“ unter Bereiche schaltet den ganzen Bereich an oder aus. Ist es aus, sind die einzelnen Schalter gesperrt. Gilt im Dashboard und in der Admin-App im OS.
- Rollen: Admin und Mitglied haben alle Haushalt-Bereiche, Gäste keinen. „Alle Rechte“ und „Keine“ schalten die Haushalt-Bereiche mit.
- Haushalt zeigt nur die freigegebenen Reiter. Übersicht, Startseiten-Modul, OS-Widget, Hinweise und Einstellungen blenden alles aus, was nicht freigegeben ist. Ohne Einkaufsliste kommt nichts automatisch auf die Liste, ohne Haushaltsplan gibt es keine Wartung bei Geräten.
- Neue Konten starten ohne Haushalt (wie die anderen Bereiche). Das Recht vergibt der Admin.
- Profil zeigt die Haushalt-Rechte mit an. Die Suche (Strg+K) findet jetzt auch die Seite „Haushalt“.
- Speicher & Sicherung sichert nur die Haushalt-Bereiche, die freigegeben sind.
- Geänderte Dateien: js/haushalt.js, js/haushalt-med.js, js/haushalt-more.js, js/pages/admin.js, OS/app-admin.js, js/pages/profil.js, js/pages/login.js, js/search.js, js/firebase-init.js, OS/app-speicher.js, CHANGELOG.md
- Firestore-Regeln: ändern sich – Haushalt-Block prüft jetzt zusätzlich das Recht des Reiters (hh_vorrat, hh_einkauf, hh_medis, hh_plan, hh_geraete, hh_zaehler), und bei neuen Konten sind die Startrechte mit „haushalt: false“ erlaubt – haushalt-regeln.txt bzw. komplette firestore-regeln.txt

## 30.11.2026 (3)

### Neu: Haushalt – im Dashboard und als OS-App
- Neuer Bereich „Haushalt“ in der Navigation und im OS, beide mit derselben Oberfläche und denselben Daten. Alles ist privat, nur du siehst deine Einträge.
- Übersicht: Medikamente heute, was nachgekauft werden muss, was bald abläuft, was im Haushalt fällig ist, welche Garantie endet, dazu ein Zeitstrahl der nächsten 14 Tage.
- Vorrat: Artikel mit Menge, Einheit, Lagerort, Kategorie, Mindestbestand und Haltbarkeitsdatum. Mit + und − schnell ändern. Wird etwas knapp, landet es automatisch auf der Einkaufsliste. Strichcode scannen (Kamera am Handy oder Nummer eintippen), Name und Bild kommen aus Open Food Facts.
- Einkauf: eigene, private Einkaufsliste nach Kategorien und Läden. Abgehakte Artikel kommen automatisch zurück in den Vorrat. Liste kopieren oder drucken.
- Medikamente: für mehrere Personen, mit Einnahmeplan (morgens, mittags, abends, zur Nacht; täglich, an Wochentagen oder alle paar Tage) oder „bei Bedarf“. Tagesplan zum Abhaken, der Bestand sinkt dabei von selbst. Der Haushalt rechnet aus, bis wann der Vorrat reicht, und erinnert ans Nachkaufen oder ans Rezept (auch als Termin im Kalender). Hausapotheke mit Ablaufdaten und Grundausstattung, Medikamentenplan zum Drucken.
- Haushaltsplan: wiederkehrende Aufgaben mit Vorlagen (vom Staubsaugen bis zum Rauchmelder-Test), wer ist dran (wechselt automatisch), überfällig, heute, nächste Tage.
- Geräte & Garantie: Kaufdatum, Preis, Garantie bis (aus den Monaten berechnet), Kaufbeleg und Anleitung als Anhang, Wartung landet im Haushaltsplan, Garantie-Ende in den Kalender.
- Zählerstände: Strom, Wasser, Gas ablesen, Verbrauch pro Monat als Balken, Hochrechnung aufs Jahr und mit Preis und Abschlag eine Schätzung von Nachzahlung oder Guthaben.
- Notfallvorrat: Checkliste nach Empfehlung des BBK für 10 Tage, Mengen passend zur Zahl der Personen.
- Startseite: neues Modul „Haushalt“. OS: Widget „Haushalt“ und Hinweise im Mitteilungsbereich (Medikamente knapp oder fällig, Ablaufdatum, Haushaltsplan, Garantie).
- Admin: neues Recht „Haushalt“ (Gäste haben es nicht). Speicher & Sicherung sichert den Haushalt mit.
- Geänderte Dateien: haushalt.html, js/haushalt.js, js/haushalt-med.js, js/haushalt-more.js, js/pages/haushalt.js, assets/haushalt.css, OS/app-haushalt.js (alle neu), OS/office.js, OS/index.html, OS/widgets.js, OS/app-admin.js, OS/app-speicher.js, js/drawer.js, js/firebase-init.js, js/pages/admin.js, js/pages/menu.js, menu.html, datenschutz.html, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: neue Regeln für den Haushalt (hh_items, hh_shop, hh_meds, hh_chores, hh_meters, hh_devices mit Belegen) – haushalt-regeln.txt bzw. komplette firestore-regeln.txt

## 30.11.2026 (2)

### OS und Dashboard angeglichen: Zeiterfassung, Spotify, Kalender, Admin, Finanzen
- Zeiterfassung im OS: Die Stempeluhr zeigt jetzt wie im Dashboard Stunden, Minuten und Sekunden (läuft jede Sekunde mit), dazu „Eingestempelt seit …“, „Aktiv am Arbeiten“, „Tagessoll erreicht um … Uhr“ und die Pause für heute mit den Schnellwahlen 0/30/45/60.
- Zeiterfassung im OS hat jetzt alles aus dem Dashboard: Diese Woche (Balken und Fortschritt), Tage im Monat mit Abweichung zum Soll, Monatskalender mit Kalenderwochen, Feiertagen und Tagesmenü, Ist und Soll mit Arbeitstagen und Durchschnitt, Stunden pro Tag, Aktionen & Export, Urlaubskonto mit Ring und Urlaubsantrag zum Drucken, Abwesenheiten mit Zeiträumen. Monat abschließen, Startstand und Einstellungen sind mit denselben Hinweisen, Vorschlägen und Vorschauen ausgestattet. CSV und „Stundenzettel drucken“ sind identisch zum Dashboard.
- Spotify im OS: Herz für die Lieblingssongs und „Zur Playlist hinzufügen“ in der Leiste unten und bei jedem Titel (auch per Rechtsklick), dazu Warteschlange, Schlaf-Timer, Bibliothek (Playlists, Lieblingssongs, Alben, Künstler, Podcasts, Folgen, Hörbücher), Für dich, „Zufällig“ und „Dieser Browser“ zum Hören direkt im OS.
- Behoben: Spotify im OS nutzte noch Schnittstellen, die Spotify im Februar 2026 abgeschaltet hat. Playlists öffnen, Künstlerseiten und „Zu Lieblingssongs“ gingen dadurch nicht.
- Kalender im OS: Termine können Anhänge haben (Tickets, PDFs, Fotos, je bis 3 MB), genau wie im Dashboard.
- Admin im OS: neuer Reiter „System“ mit Datenbank-Antwortzeit, Anzahl der Einträge, Kontingent, Aktivität heute und Geräten.
- Finanzen im OS: Rechnungen lassen sich wie im Dashboard aus einer CSV-Datei importieren (Spalten werden erkannt, Doppelte markiert).
- Behoben: In Tabellen der OS-Apps waren Beträge und Spaltenköpfe rot eingefärbt (z. B. „Betrag“ in Finanzen).
- Behoben im Dashboard: „Tage im Monat“ zeigt eine laufende Stempelung sofort an, Urlaubsantrag und Abwesenheit nennen das eingestellte Bundesland statt immer „NRW“, halbe Urlaubstage werden mit Komma angezeigt, und ohne eingestellte Arbeitstage hängt die Seite nicht mehr.
- Geänderte Dateien: OS/app-zeit.js, OS/app-spotify.js, OS/app-kalender.js, OS/app-admin.js, OS/app-finanzen.js, OS/os.css, js/pages/zeiterfassung.js, js/pages/admin.js, zeiterfassung.html, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 30.11.2026 (1)

### OS: vier neue Apps – Wetter, Verträge, Speicher & Sicherung, Zeichnen
- Wetter: aktuelles Wetter, Regen in den nächsten 2 Stunden, Verlauf über 48 Stunden und 10 Tage, Luftqualität und Pollen, amtliche Unwetterwarnungen des DWD. Mehrere Orte, Standort per Knopfdruck; der Stern macht einen Ort zum Startort für Startseite und Wetter-Widget.
- Verträge & Fristen: Handy, Strom, Versicherungen, Abos mit Laufzeit, Kündigungsfrist und Verlängerung. Die App rechnet aus, bis wann man spätestens kündigen muss, zeigt die Fristen der nächsten 12 Monate, erinnert beim Start des OS rechtzeitig und trägt die Frist auf Wunsch in den Kalender ein. Das Kündigungsschreiben öffnet fertig im Writer, als Text oder per E-Mail.
- Speicher & Sicherung: zeigt, wie viel Platz die eigenen Daten belegen (nach Bereichen, Dateien im Explorer von 100 MB). Papierkorb, alte Versionen und große Dateien lassen sich aufräumen. Alle Daten als ZIP sichern (Dateien im Original, Chats als Text) und fehlende Einträge daraus wiederherstellen – auch in ein neues Konto.
- Zeichnen: Malprogramm mit Pinsel, Stift, Textmarker, Radierer, Linie, Pfeil, Rechteck, Ellipse, Text, Füllen und Farbe aufnehmen, Auswahl zum Verschieben, Kopieren und Zuschneiden, Drehen, Spiegeln und Größe ändern. Bilder öffnen aus dem Explorer, vom PC, per Ziehen oder Einfügen; speichern als PNG, JPG oder WebP im Explorer.
- Bildschirmfotos haben jetzt „Bearbeiten“ (öffnet in Zeichnen), im Explorer gibt es bei Bildern „In Zeichnen bearbeiten“.
- Behoben: Seit dem 27.11. funktionierten im OS „In den Papierkorb“ im Explorer, das Fenster nach einem Bildschirmfoto und die Mitteilungs-Hinweise nicht, weil die Systemklänge überschrieben wurden.
- Behoben: Lade-Symbole drehen sich wieder, und in den Kopfzeilen der OS-Apps lag ein Hintergrund der Spotify-App.
- Geänderte Dateien: OS/app-wetter.js, OS/app-vertraege.js, OS/app-speicher.js, OS/app-zeichnen.js (alle neu), OS/office.js, OS/index.html, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/tools.js, OS/writer.js, OS/plus.js, OS/sound.js, OS/app-spotify.js, assets/icons.css, CHANGELOG.md
- Firestore-Regeln: neue Regel „contracts“ für die Verträge (vertraege-regel.txt bzw. komplette firestore-regeln.txt)

## 27.11.2026 (6)

### Zeiterfassung: Stundenzettel direkt als PDF
- Im Fenster „Stundenzettel“ gibt es jetzt „PDF herunterladen“ (Dashboard und OS). Die PDF sieht aus wie die Firmenvorlage: Druckbereich, Spaltenbreiten, Rahmen, Farben, Schrift, Logo sowie Kopf- und Fußzeile werden übernommen, Formeln wie Dauer und Summe ausgerechnet.
- Datum und Wochentage erscheinen deutsch (z. B. „Mo, 02“ und „2. Nov. 26“).
- Die ausgefüllte Excel-Datei gibt es weiter über „Excel“.
- Das Symbol bei „Felder ändern“ fehlte im Dashboard und wird jetzt angezeigt.
- Geänderte Dateien: js/timesheet-pdf.js (neu), js/timesheet.js, OS/index.html, stamp.mjs, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 27.11.2026 (5)

### OS: Feinschliff nach dem System-Check
- Neue Fenster öffnen auf kleinen Bildschirmen (z. B. Laptop mit 1366 × 768) nicht mehr halb unter der Taskleiste, sondern rutschen zurück nach oben.
- Taskleiste: Wenn viele Fenster offen sind, zeigen nur noch das aktive Fenster seinen Namen und die anderen ihr Symbol. Vorher verschwanden Fenster unsichtbar hinter dem Spotify-Feld.
- Die neuen OS-Apps passen sich jetzt an die Fenstergröße an statt an den Bildschirm. Die Zeiterfassung zeigt ihre vier Kacheln in schmalen Fenstern als 2 × 2.
- Changelog im OS: Einträge werden nach ihrer Überschrift einem Bereich zugeordnet, technische Zeilen sehen nur Admins.
- Changelog im Dashboard: Am Handy war die Seite breiter als der Bildschirm und ließ sich seitlich verschieben, das ist behoben. „Geänderte Dateien“ sehen jetzt nur noch Admins. Acht Einträge vom 26. und 27.11. hatten ein falsches Format und werden jetzt richtig angezeigt.
- Geänderte Dateien: OS/os.js, OS/os.css, OS/app-changelog.js, changelog.html, js/pages/changelog.js, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 27.11.2026 (4)

### OS-Admin: Wartung zeigt wieder alle Schalter
- Im Tab „Wartung“ der Admin-App waren die Schalter für das ganze System und die einzelnen Seiten leer. Jetzt erscheinen sie wieder, die Symbole stehen sauber neben dem Namen.
- Geänderte Dateien: OS/app-admin.js, OS/os.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 27.11.2026 (3)

### OS: alle Apps jetzt als eigene OS-Apps
- Kalender, Zeiterfassung, Finanzen, Passwort-Safe, Spotify, Changelog und Admin laufen im OS jetzt als eigene Apps statt als Dashboard-Seite im Fenster. Daten bleiben dieselben wie im Dashboard und am Handy.
- Kalender: Monat, Woche und Liste, Seitenleiste mit Einladungen, Tagesansicht, Kalender ein-/ausblenden; Termin-Editor mit Wiederholung, Teilen, Farbe, Erinnerung und Zusagen; Doppelklick auf einen Tag legt einen Termin an, Rechtsklick-Menüs, Tasten ←/→/T/N.
- Zeiterfassung: Stempeluhr, Monatszahlen, Überstundenkonto mit Abschluss und Startstand, Kalender mit Abwesenheiten per Rechtsklick, Einträge, Urlaubsübersicht, Stundenzettel und CSV.
- Finanzen: Übersicht mit Budgets, 6-Monats-Verlauf und Sparzielen, Buchungen, Fixkosten (offene direkt buchen), Sparen & Schulden, Rechnungen mit Datei, Lohnzettel, Sparkassen-CSV-Import und CSV-Export.
- Passwort-Safe: gleiche Verschlüsselung wie im Dashboard, dazu Bearbeiten, Webseite/Notiz, Passwort-Generator, Stärkeanzeige, Suche und automatische Sperre nach 5 Minuten.
- Spotify: Start, Suche, Playlists, Lieblingssongs, Zuletzt gehört, Player-Leiste mit Geräten; Anmeldung über ein kleines Fenster.
- Admin: Benutzer, Rechte, Freigaben, Einladungen, Nachrichten, Wartung und Protokoll.
- „Dokumente“ öffnet im OS den Explorer, die Startseite des Dashboards taucht im OS nicht mehr auf.
- Noch nicht übernommen: Dateianhänge an Terminen, Wiedergabe direkt im Browser bei Spotify, System-Zahlen im Admin – dafür gibt es weiter die Dashboard-Seiten.
- Geänderte Dateien: OS/app-kit.js, OS/app-kalender.js, OS/app-zeit.js, OS/app-finanzen.js, OS/app-tresor.js, OS/app-spotify.js, OS/app-changelog.js, OS/app-admin.js (alle neu), OS/office.js, OS/os.js, OS/index.html, OS/os.css, OS/os-icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 27.11.2026 (2)

### OS: Messenger als eigene OS-App
- Der Messenger im OS ist jetzt eine eigene App statt der Dashboard-Seite im Fenster. Daten, Gelesen-Stand und Einstellungen bleiben dieselben wie im Dashboard und am Handy.
- Chatliste mit Suche, Ungelesen-Zählern und Rechtsklick (als gelesen markieren, stummschalten, Gruppe verlassen); Fenstertitel zeigt den offenen Chat und ungelesene Nachrichten.
- Nachrichten: Rechtsklick-Menü (antworten, reagieren, kopieren, bearbeiten, löschen, Bild/Datei herunterladen oder „In Dokumente speichern“), Doppelklick zum Antworten, Pfeil hoch bearbeitet die letzte eigene Nachricht.
- Anhänge: Bild oder Datei vom PC, „Aus meinen Dokumenten …“, Einfügen mit Strg+V und Drag & Drop – auch direkt aus dem Explorer.
- Suche im Chat (Strg+F), neuer Chat (Strg+N), Alt+Pfeil wechselt den Chat, Gruppen anlegen/verwalten, Messenger-Einstellungen.
- Mitteilungen, Widget und Links aus anderen Apps öffnen den passenden Chat direkt in der neuen App.
- Geänderte Dateien: OS/messenger.js (neu), OS/os.js, OS/index.html, OS/os.css, OS/os-icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 27.11.2026 (1)

### Dashboard und OS getrennt: Auswahl nach der Anmeldung
- Neue Seite nach der Anmeldung (am PC): „Wo möchtest du weitermachen?“ mit den Kacheln Dashboard und J.Mainz OS (auch per Taste 1 / 2), dazu „Auswahl merken“.
- Am Handy und Tablet geht es wie bisher direkt ins Dashboard.
- Einstellungen (Dashboard und OS): „Nach der Anmeldung“ mit Jedes Mal fragen / Dashboard / J.Mainz OS (ersetzt „Desktop-Modus als Start“; wer das eingeschaltet hatte, startet weiter direkt im OS).
- Grundlage dafür, dass OS und Dashboard sich ab jetzt unabhängig weiterentwickeln können.
- Geänderte Dateien: start.html (neu), js/pages/start.js (neu), js/firebase-init.js, js/pages/login.js, js/settings.js, assets/ui.css, assets/light.css, OS/os.js, OS/setwin.js, OS/os.css, CHANGELOG.md (+ Versionsstempel in allen Seiten)
- Firestore-Regeln: keine Änderung

## 26.11.2026 (7)

### Texte: kein Familien-Dashboard mehr, sondern für mich und meine Freunde
- Teilen im Explorer heißt jetzt einfach „Teilen …“ (statt „Mit Familie teilen …“), Hinweise sprechen von „Mitgliedern“.
- Kontakte: „Für alle sichtbar“ statt „Für die Familie sichtbar“ (die Kategorie „Familie“ für eigene Verwandte bleibt).
- Widget „Familien-Zettel“ heißt jetzt „Gemeinsamer Zettel“, Pinnwand-Beschreibung angepasst, Konto zeigt „Mitglied“ statt „Familienmitglied“.
- Präsentationsvorlage „Familien-Info“ wird zu „Gruppen-Info“; Writer-Beispiel in der Kopfzeile neutral.
- Kalender-Beispiel „Freunde“ statt „Familie“; Ballon-Spiel: „Karten der anderen“, Bestenliste „Alle“.
- Geänderte Dateien: OS/explorer.js, OS/contacts.js, OS/social.js, OS/widgets.js, OS/writer.js, OS/slides.js, OS/setwin.js, OS/os-icons.css, menu.html, Ballon/index.html, Ballon/online.js, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 26.11.2026 (6)

### OS – Paket C: Kontakte und Dateien teilen
- Neue App „Kontakte“ (Adressbuch): Kategorien Familie, Freunde, Ärzte, Handwerker, Behörden & Ämter, Arbeit, Sonstiges; Suche, Anrufen, E-Mail, Geburtstag mit „wird 36 in 2 Tagen“, Notizen, vCard-Import (z. B. vom Handy) und -Export.
- „Für die ganze Familie sichtbar“: solche Kontakte (z. B. Kinderarzt, Klempner) sehen alle freigeschalteten Mitglieder; ändern kann nur, wer sie angelegt hat.
- Kontakte in Writer: „Brief schreiben“ öffnet einen Brief mit fertiger Anschrift und passender Anrede; Einfügen → „Adresse aus Kontakten“; im Serienbrief lassen sich alle Kontakte oder eine Kategorie als Empfänger wählen (mit Feldern wie «Briefanrede» und «Adresse»).
- Dateien teilen: Rechtsklick auf eine eigene Datei → „Mit Familie teilen …“. Die anderen finden sie im Explorer unter „Mit mir geteilt“ und bekommen eine Mitteilung. Sie können öffnen, herunterladen oder „In meine Dateien kopieren“; geteilte Word-/Excel-/PowerPoint-Dateien öffnen sich in den Office-Apps, Änderungen werden als eigene Kopie gespeichert.
- Behoben: Bei neuen Mitteilungen konnte seit dem Update mit den Systemklängen ein Fehler auftreten.
- Geänderte Dateien: OS/contacts.js (neu), OS/index.html, OS/explorer.js, OS/writer.js, OS/calc.js, OS/slides.js, OS/officekit.js, OS/extras.js, OS/os.css, OS/os-icons.css, CHANGELOG.md
- Firestore-Regeln: Änderung nötig – Block „documents“ ersetzt (Lesen für geteilte Dateien) und neuer Block „contacts“ (siehe firestore-regeln.txt / teilen-kontakte-regel.txt)

## 26.11.2026 (5)

### OS – Paket B: Office-Ausbau
- Automatisch speichern: Schalter oben rechts in Writer, Tabellen und Präsentation. Gespeicherte Dateien werden kurz nach jeder Änderung von selbst gesichert (neue, noch nie gespeicherte Dokumente fragen wie bisher nach dem Namen).
- Versionsverlauf: Datei → Versionsverlauf zeigt die letzten 5 Stände (höchstens alle 10 Minuten einer) mit „Wiederherstellen“ und „Herunterladen“. Wiederherstellen hebt den jetzigen Stand vorher auf. Lässt sich im selben Fenster abschalten.
- Eigene Vorlagen: Datei → „Als Vorlage speichern“; die Vorlagen stehen danach unter Datei → Neu (mit Löschen-Knopf).
- Diagramme in Tabellen: Einfügen → Säulen, Balken, Linie oder Kreis aus der Auswahl. Verschieben, Größe ändern, Rechtsklick für Typ, Titel, Datenbereich, als Bild kopieren/herunterladen. Wird als echtes Excel-Diagramm in der .xlsx gespeichert (öffnet auch in Excel/LibreOffice) und vorhandene Excel-Diagramme werden angezeigt.
- Diagramm übernehmen: In Writer und Präsentation unter Einfügen → „Diagramm aus Tabelle“ (oder in Tabellen „Als Bild kopieren“ und mit Strg+V einfügen).
- Serienbrief in Writer: neuer Reiter „Sendungen“ – Empfänger aus einer Tabelle wählen, Felder wie «Vorname» einfügen, Vorschau je Empfänger, alle Briefe als ein Dokument oder direkt drucken.
- Volltextsuche im Explorer: Die Suche findet jetzt auch Wörter in Word-, Excel-, PowerPoint- und Textdateien und zeigt die Fundstelle an.
- Geänderte Dateien: OS/officekit.js (neu), OS/chart.js (neu), OS/office.js, OS/index.html, OS/writer.js, OS/calc.js, OS/slides.js, OS/sheetcore.js, OS/explorer.js, OS/os.css, OS/os-icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung (Versionen und Vorlagen liegen als versteckte Einträge in deinen Dokumenten und zählen zum 100-MB-Speicher)

## 26.11.2026 (4)

### OS – Paket A: schnellerer Start, „Empfohlen“ im Startmenü, Systemklänge
- Schnellerer Start: Writer, Tabellen und Präsentation (samt .docx/.xlsx/.pptx-Code) werden nicht mehr beim Start ausgeführt, sondern erst beim ersten Öffnen nachgeladen. Der Browser lädt sie im Leerlauf vor, das Öffnen bleibt also schnell.
- Startmenü „Empfohlen“: zuletzt geöffnete Dateien und Apps gemischt, nach Zeit sortiert, mit „vor 3 Min.“ / „Heute, 14:20“; „Mehr“ klappt weitere Einträge auf. Dateien aus Writer/Tabellen/Präsentation werden beim Speichern mit aufgenommen.
- Systemklänge: dezente Töne beim Start, Sperren/Entsperren, Mitteilungen, Hinweisen/Fehlern, Papierkorb und Bildschirmfoto. Einstellungen → System → Ton: an/aus und Lautstärke mit „Probe“.
- Tabellen-Symbol wurde nicht angezeigt – behoben.
- Geänderte Dateien: OS/index.html, OS/office.js (neu), OS/sound.js (neu), OS/writer.js, OS/calc.js, OS/slides.js, OS/explorer.js, OS/shell.js, OS/os.js, OS/extras.js, OS/tools.js, OS/setwin.js, OS/os.css, OS/os-icons.css, CHANGELOG.md
- Firestore-Regeln: keine Änderung

## 26.11.2026 (3)

### Desktop-Modus: Präsentation – eigenes Präsentationsprogramm (wie PowerPoint)
- Neue App „Präsentation“ im Startmenü: speichert echte PowerPoint-Dateien (.pptx) in den Dokumenten, die sich auch mit PowerPoint oder LibreOffice öffnen lassen. Vorhandene .pptx-Dateien lassen sich öffnen und bearbeiten (Doppelklick im Explorer) – auch solche mit Platzhaltern aus Folienmastern, Gruppen und 4:3-Format.
- Folienleiste links mit Vorschaubildern: Folien anklicken, per Ziehen umsortieren, Rechtsklick für Neu/Duplizieren/Löschen.
- Bearbeiten wie in PowerPoint: Objekte anklicken, verschieben (mit Hilfslinien zum Ausrichten), an den Griffen größer ziehen (Umschalt hält das Seitenverhältnis), drehen; Doppelklick zum Schreiben; Entf löscht, Pfeiltasten verschieben, Strg+C/V/D kopieren und duplizieren, Strg+Z/Y.
- Menüband: Start (Neue Folie mit 7 Layouts, Layout ändern, Schriftart, Größe, fett/kursiv/unterstrichen, Farbe, Aufzählung, Nummerierung, Ebenen, Ausrichtung, Textfeld, Formen, Füllung, Kontur, Vorder-/Hintergrund, an der Folie ausrichten), Einfügen (Bilder vom Computer oder aus den Dokumenten, Formen, Textfeld, Datum, Foliennummern), Entwurf (8 Designs, Hintergrundfarbe oder -bild, für alle übernehmen), Übergänge (Verblassen, Schieben, Wischen, Aufdecken, Zoom), Bildschirmpräsentation.
- Bildschirmpräsentation im Vollbild (F5 oder Umschalt+F5 ab aktueller Folie), weiter mit Klick, Leertaste oder Pfeiltasten, Esc zum Beenden.
- Datei-Menü mit Vorlagen (Leere Präsentation, Referat, Urlaubsrückblick, Geburtstag, Familien-Info, Weltall), Öffnen, Speichern, Speichern unter, Herunterladen (.pptx) und Als PDF/Drucken. Ungespeicherte Änderungen werden zwischengespeichert und beim Schließen abgefragt.
- „Neue Präsentation“ per Rechtsklick auf den Desktop oder im Explorer.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/pptx.js (neu), OS/slides.js (neu)
- Firestore-Regeln: keine Änderung.

## 26.11.2026 (2)

### Desktop-Modus: Tabellen – eigene Tabellenkalkulation (wie Excel)
- Neue App „Tabellen“ im Startmenü: speichert echte Excel-Dateien (.xlsx) in den Dokumenten, die sich auch mit Excel oder LibreOffice öffnen lassen. Vorhandene .xlsx- und .csv-Dateien lassen sich öffnen und bearbeiten (Doppelklick im Explorer); Formate wie Datum, Uhrzeit, Währung und eigene Formate (z. B. „Do, 01“) bleiben erhalten.
- Formeln auf Deutsch wie in Excel: =SUMME(A1:A5), =WENN(A1>5;"ja";"nein"), =SVERWEIS(…), Bezüge auf andere Blätter (=Tabelle2!B3). Über 80 Funktionen (Summe, Mittelwert, Anzahl, Min/Max, Runden, Wenn, Und/Oder, SummeWenn, ZählenWenn, SVerweis, Index/Vergleich, Datum, Heute, Text, Links/Rechts/Teil …). Beim Tippen erscheinen Vorschläge mit Erklärung; Zellen per Klick in die Formel übernehmen; Fehler wie #DIV/0! und Zirkelbezüge werden angezeigt.
- Menüband: Start (Zwischenablage, fett/kursiv/unterstrichen, Schriftgröße, Rahmen, Füll- und Schriftfarbe, Ausrichtung, Umbruch, Zahlenformate Standard/Zahl/Währung/Prozent/Datum/Uhrzeit, Dezimalstellen, Zeilen/Spalten einfügen und löschen, AutoSumme, Sortieren, Ausfüllen, Suchen), Einfügen, Formeln (Funktion einfügen, Summe/Mittelwert/Anzahl/Max/Min, Formeln anzeigen), Daten (Sortieren, CSV öffnen/herunterladen, erste Zeile fixieren, Duplikate entfernen), Ansicht (Zoom, Gitternetzlinien).
- Bedienung wie Excel: Pfeiltasten, Enter/Tab, Umschalt zum Markieren, Strg+Pfeil springt an Datenränder, F2 oder Doppelklick zum Bearbeiten, Strg+C/X/V (auch mit Excel), Strg+Z/Y, Strg+D, Alt+= für AutoSumme, Ausfüllkästchen zum Ziehen (Formeln und Zahlenreihen), Spaltenbreite ziehen oder per Doppelklick anpassen, Rechtsklick-Menü.
- Mehrere Blätter (hinzufügen, umbenennen, kopieren, verschieben, löschen); Statusleiste mit Summe, Mittelwert und Anzahl der Auswahl.
- Datei-Menü mit Vorlagen (Leere Mappe, Haushaltsbuch, Einkaufsliste, Kosten teilen), Öffnen, Speichern, Speichern unter, Herunterladen (.xlsx/.csv) und Drucken/PDF. Ungespeicherte Änderungen werden zwischengespeichert und beim Schließen abgefragt.
- „Neue Tabelle“ per Rechtsklick auf den Desktop oder im Explorer.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/sheetcore.js (neu), OS/calc.js (neu)
- Firestore-Regeln: keine Änderung.

## 26.11.2026 (1)

### Desktop-Modus: Writer – eigene Textverarbeitung (wie Word)
- Neue App „Writer“ im Startmenü: schreibt und speichert echte Word-Dateien (.docx) in den Dokumenten. Die Dateien lassen sich auch mit Microsoft Word oder LibreOffice öffnen, und vorhandene .docx-Dateien lassen sich im Writer bearbeiten (Doppelklick im Explorer).
- Menüband wie bei Word:
  - Start: Einfügen/Ausschneiden/Kopieren, Rückgängig/Wiederholen, Schriftart und -größe, fett, kursiv, unterstrichen, durchgestrichen, hoch-/tiefgestellt, Schriftfarbe, Hervorheben, Formatierung löschen, Aufzählung, Nummerierung, Einzug, Ausrichtung, Zeilenabstand, Formatvorlagen (Standard, Titel, Untertitel, Überschrift 1–3, Zitat), Suchen und Ersetzen.
  - Einfügen: Seitenumbruch, Tabelle (Raster zum Aufziehen), Bild vom Computer oder aus den Dokumenten, Link, Linie, Datum, Sonderzeichen, Kopf- und Fußzeile, Seitenzahlen.
  - Layout: Seitenränder (Normal, Schmal, Mittel, Breit, DIN 5008), Hoch- und Querformat, Kopf- und Fußzeile, Zeilenabstand, Einzug.
  - Ansicht: Zoom, Seitenbreite, Fokusmodus, Formatierungszeichen, Wörter zählen.
- Datei-Menü: Startseite mit Vorlagen (Leeres Dokument, Brief, Protokoll, Einladung, Lebenslauf) und zuletzt bearbeiteten Dokumenten, Öffnen (auch vom Computer), Speichern, Speichern unter (mit Ordnerwahl), Herunterladen als .docx, Drucken bzw. als PDF speichern.
- A4-Blatt mit Seitenrändern und Seitenlinien, Kopf- und Fußzeile direkt auf dem Blatt bearbeitbar, Seitenanzeige und Wortzahl in der Statusleiste.
- Tabellen per Rechtsklick bearbeiten (Zeilen/Spalten einfügen und löschen, Kopfzeile, Zellen einfärben), mit Tab von Zelle zu Zelle. Bilder anklicken: Größe 25–100 %, Ausrichtung, löschen oder an der Ecke größer ziehen. Bilder werden beim Einfügen verkleinert, damit Dokumente unter 3 MB bleiben.
- Eingefügter Text aus Webseiten oder Word wird bereinigt. Ungespeicherte Änderungen werden im Browser zwischengespeichert und beim nächsten Öffnen angeboten; beim Schließen fragt der Writer nach.
- „Neues Word-Dokument“ per Rechtsklick auf den Desktop oder im Explorer.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/docx.js (neu), OS/writer.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (21)

### Desktop-Modus: Symbole entfernen, Ordner auf dem Desktop
- Apps lassen sich vom Desktop entfernen: Rechtsklick → „Vom Desktop entfernen“ oder Symbol markieren und Entf drücken (auch mehrere markierte auf einmal). Die App bleibt im Startmenü; dort per Rechtsklick „Auf dem Desktop anzeigen“ holt sie zurück. Unter Einstellungen → System → Desktop stehen alle ausgeblendeten Symbole mit „Alle wieder anzeigen“.
- Ordner auf dem Desktop: Rechtsklick auf den Desktop → „Neuer Ordner“. Der Ordner ist ein normaler Ordner in „Eigene Dateien“ und öffnet sich per Doppelklick im Explorer. Dateien vom Desktop auf den Ordner ziehen verschiebt sie hinein; Dateien vom Computer oder aus dem Explorer auf den Ordner ziehen lädt bzw. verschiebt sie direkt dorthin. Rechtsklick auf den Ordner: Öffnen, Dateien hineinladen, Umbenennen, Vom Desktop entfernen, Löschen.
- Im Explorer kann jeder Ordner per Rechtsklick „Auf den Desktop gelegt“ werden.
- Fehler behoben: Ein Rechtsklick auf ein Desktop-Symbol hat alle anderen Symbole mit markiert.
- Geänderte Dateien: OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/shell.js, OS/setwin.js
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (20)

### Desktop-Modus: ZIP im Explorer, Texteditor, Task-Manager
- Explorer – mehrere Dateien auswählen: Strg+Klick einzeln, Umschalt+Klick für einen Bereich, Strg+A für alle. Mehrere auf einmal herunterladen (als ZIP), verschieben oder in den Papierkorb legen.
- Explorer – ZIP: Neuer Knopf „ZIP“ lädt die Auswahl als ZIP-Datei herunter (auch ganze Ordner per Rechtsklick). „ZIP-Datei hier erstellen“ speichert das Archiv direkt in den Dokumenten (bis 3 MB). Rechtsklick auf eine ZIP-Datei → „Entpacken …“ legt alle passenden Dateien in einen neuen Ordner. Die Vorschau und die Schnellvorschau (Leertaste) zeigen den Inhalt eines Archivs; in der Vorschau lässt sich jede Datei einzeln herunterladen.
- Neue App „Texteditor“: öffnet .txt-, .md-, .json-, .log- und .csv-Dateien aus dem Explorer (Doppelklick auf Textdateien), speichert sie zurück (Strg+S) oder als neue Datei in einen Ordner (Strg+Umschalt+S). Mehrere Dateien als Tabs, Suchen und Ersetzen (Strg+F), Zeilenumbruch, Schriftgröße, Markdown-Vorschau, Zeile/Spalte und Wörter in der Statusleiste. Ungespeicherte Änderungen bleiben auch nach dem Neuladen erhalten und werden beim Schließen abgefragt. „Neues Textdokument“ per Rechtsklick auf den Desktop oder im Explorer.
- .md-, .json- und .log-Dateien können jetzt hochgeladen werden.
- Neue App „Task-Manager“ (Alt+Entf, Startmenü oder Rechtsklick auf die freie Taskleiste): Prozesse mit allen Fenstern (Status, Elemente, Ladezeit, geladene Daten; wechseln, neu laden, beenden) und den Diensten des Desktops; Leistung mit Bildrate, Arbeitsspeicher (Chrome/Edge), Elementen und Netzwerk als Verlauf, dazu Gerätedaten und Leistungsmodus; Speicher mit belegtem Platz nach Dateiart und den größten Dateien; Benutzer mit Online-Status. Optional eine kleine FPS-Anzeige oben rechts.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/more.js, OS/zip.js (neu), OS/editor.js (neu), OS/taskman.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (19)

### Desktop-Modus: Leistungsmodus (automatisch in Firefox)
- Neuer Leistungsmodus unter Einstellungen → System → Bildschirm: Automatisch, An oder Aus (gilt nur für das jeweilige Gerät). „Automatisch“ schaltet ihn in Firefox ein, weil Firefox die Glas-Unschärfe über dem bewegten Sternenhimmel bei jedem Bild neu berechnen muss.
- Im Leistungsmodus: keine Glas-Unschärfe (Taskleiste, Widgets, Menüs bekommen dafür dichtere Flächen), Sternenhimmel ohne Funkeln, Sternschnuppen, Wetter und Schnee mit 30 statt 60 Bildern pro Sekunde, keine funkelnden Sterne in den App-Fenstern, Astro ohne weichen Schatten.
- Allgemein: Ist gerade keine Sternschnuppe und kein Wetter zu sehen, wird der Himmel gar nicht mehr neu gezeichnet.
- Geänderte Dateien: OS/os.js, OS/os.css, OS/live.js, OS/season.js, OS/setwin.js
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (18)

### Desktop-Modus: Fenster verschieben ohne Ruckeln (vor allem in Firefox)
- Fenster werden beim Ziehen nur noch verschoben statt bei jeder Mausbewegung neu aufgebaut, höchstens einmal pro Bild. Größe ändern genauso.
- Sternenhimmel, Sternschnuppen, Wetter und Schnee pausieren, solange ein Fenster gezogen wird. Das Funkeln der Sterne wird außerdem seltener neu gezeichnet (spart auch im Ruhezustand Leistung, sieht gleich aus).
- In Firefox ist die Glas-Unschärfe während des Ziehens kurz aus.
- Geänderte Dateien: OS/os.js, OS/os.css, OS/live.js, OS/season.js
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (17)

### Finanzen: neue Kategorien, eigene Bezeichnungen, Sparziele und Schulden
- Neue Kategorien: Einnahmen (Einnahmen, Sonstige Einnahmen) und Ausgaben (Wohnen, Versicherungen, Abos, Gesundheit, Auto, Lebensmittel, Freizeit, Gastro, Sparen / Rücklagen, Schulden / Rückzahlungen, Sonstiges). Die Auswahl passt sich an, je nachdem ob Einnahme oder Ausgabe. Alte Buchungen, Fixkosten, Budgets und Rechnungen werden beim Laden automatisch auf die neuen Kategorien umgestellt.
- Eigene Bezeichnung pro Buchung (z. B. „Wocheneinkauf Aldi“), mit Vorschlägen aus früheren Bezeichnungen.
- Budgets für jede Ausgaben-Kategorie.
- Neuer Reiter „Sparen & Schulden“: Sparziele (Sparglas) mit Titel, Zielbetrag, schon gespartem Betrag und eigenem Bild oder Planeten-Bild als Platzhalter; Fortschritt in Prozent. Schulden mit Name (wem), Gesamtbetrag, monatlicher Rate und Notiz; zeigt, was noch offen ist.
- Buchungen und Fixkosten mit der Kategorie „Sparen / Rücklagen“ oder „Schulden / Rückzahlungen“ lassen sich einem Sparglas bzw. einer Schuld zuordnen und zählen dort automatisch mit. „Einzahlen“ bzw. „Rate zahlen“ direkt am Sparglas oder an der Schuld.
- In der Übersicht neue Kachel „Sparen & Schulden pro Monat“ neben den Fixkosten (Sparen +X / Schulden −Y).
- Geänderte Dateien: finanzen.html, js/pages/finanzen.js, assets/icons.css
- Firestore-Regeln: neue Blöcke `finance_goals` (Sparziele) und `finance_debts` (Schulden).

## 25.11.2026 (16)

### Zeiterfassung: eigene Arbeitstage und Sollstunden, Bundesland, Stundenzettel aus der Firmen-Vorlage
- Arbeitstage und Sollstunden pro Wochentag (z. B. nur Mo, Mi, Fr mit je 7 Stunden). Tage mit 0 Stunden sind frei: kein Soll, Urlaub zählt dort nicht. Schnellwahl „Mo–Fr 8 Std“, „Mo–Do 8 Std“, „Mo, Mi, Fr 7 Std“. Die Startseite und der Desktop-Modus rechnen genauso.
- Feiertage nach dem eigenen Bundesland statt fest NRW (gleiche Einstellung wie im Kalender).
- Stundenzettel: die Excel-Vorlage der Firma (.xlsx) einmal hochladen, das Dashboard erkennt die Felder aus den Überschriften (Name, Monat, Beginn, Pause, Ende, Kürzel, Aufgezeichnet am, Bemerkung) und lässt sie per Klick korrigieren. Danach erstellt ein Klick den ausgefüllten Zettel für einen Monat als Excel-Datei; Formeln der Vorlage (z. B. Dauer und Summe) rechnen beim Öffnen neu. Krank, Urlaub und Feiertage bekommen ihre Kürzel (einstellbar).
- Geänderte Dateien: js/calendar-core.js, js/pages/zeiterfassung.js, zeiterfassung.html, js/timesheet.js (neu), js/pages/menu.js, OS/widgets.js, assets/icons.css
- Firestore-Regeln: neuer Block `timesheet_tpl` (Stundenzettel-Vorlage).

## 25.11.2026 (15)

### Kalender: Feiertage & Ferien, mehrere Wochentage, Ort & Notizen, Erinnerungen, Teilen mit Personen, gemeinsame Kalender, Einladungen, Anhänge
- Feiertage und Schulferien je Bundesland im Kalender (Woche, Monat, Liste, Wandkalender), einzeln ein- und ausschaltbar über das Zahnrad im Kalender. Feiertage werden für alle 16 Bundesländer berechnet, Schulferien kommen von der OpenHolidays-API und werden im Browser zwischengespeichert.
- Wiederholung „wöchentlich an mehreren Tagen“, z. B. Mo, Di und Sa in einer einzigen Serie (auch alle 2 Wochen).
- Ort und Notizen zum Termin; der Ort steht auch in der Terminliste.
- Erinnerungen: Standard-Erinnerung in den Kalender-Einstellungen (z. B. 1 Stunde vorher), pro Termin änderbar oder abschaltbar. Erinnerungen erscheinen auf jeder Seite des Dashboards und im Desktop-Modus (dort auch von Astro angesagt), auf Wunsch zusätzlich als Mitteilung des Browsers. Ganztägige Termine erinnern nur, wenn es im Termin eingestellt ist.
- Sichtbar für: Nur ich, Alle, ausgewählte Personen oder einen gemeinsamen Kalender.
- Einladungen: Eingeladene sehen oben im Kalender „Neue Einladung“ und können zu- oder absagen; abgesagte Termine werden ausgeblendet. Der Besitzer sieht im Termin, wer zugesagt hat.
- Gemeinsame Kalender (z. B. Familie, Partner, WG) mit Name, Farbe und Mitgliedern; Termine darin sehen alle Mitglieder automatisch. Mitglieder können austreten, der Besitzer kann Mitglieder ändern (die Termine werden angepasst).
- Anhänge an Terminen (Tickets, PDFs, Fotos, je bis 3 MB); sehen und herunterladen kann sie jeder, der den Termin sieht.
- Die Suche, der Wandkalender und der Desktop-Modus zeigen geteilte Termine ebenfalls.
- Geänderte Dateien: js/calendar-core.js, js/cal-remind.js (neu), js/firebase-init.js, js/pages/menu.js, menu.html, js/pages/wand.js, js/search.js, OS/widgets.js, OS/tools.js, assets/icons.css
- Firestore-Regeln: geändert – Block `events` (Teilen, Zusagen, Anhänge) und neuer Block `calendars`.

## 25.11.2026 (14)

### Heller Modus: mehr Kontrast, lesbare Pinnwand
- Graue Schrift ist im hellen Modus deutlich dunkler (dunkelgrau bis fast schwarz), Umrandungen von Karten, Feldern und Listen sind kräftiger. Das gilt für alle Seiten mit hellem Design, auch für Texte, die bisher noch die hellen Farben des dunklen Designs hatten (z. B. Zeiten in „Tage im Monat“, Kalenderzeiten, Hinweise).
- Pinnwand: Zettel in kräftigem Gelb mit dunkelbrauner Schrift statt Gelb auf Gelb.
- Geänderte Dateien: assets/light.css
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (13)

### J.Mainz OS: Einstellungen wie bei Windows 11
- Die Einstellungen sind komplett neu aufgebaut: links Konto, Suchfeld und Kategorien (Startseite, System, Personalisierung, Taskleiste & Start, Astro, Konto, Datenschutz & Sicherheit, Info), rechts die jeweilige Seite mit Überschrift, gruppierten Einträgen und Symbolen.
- Startseite mit Vorschau des Desktops und empfohlenen Einstellungen; ein Klick springt direkt zur passenden Stelle.
- Personalisierung mit Live-Vorschau (Hintergrund, Akzentfarbe, Taskleiste), Konto mit Profilkarte, Info mit Stand des letzten Updates.
- Neu: Profil bearbeiten und Abmelden unter „Konto“; Zwischenablage-Verlauf an/aus, Zwischenablage leeren, „Zuletzt geöffnet“ leeren und geplante Erinnerungen löschen unter „Datenschutz & Sicherheit“; Tastenkürzel, Changelog und Neu laden unter „Info“.
- Suche über alle Einstellungen. Das Fenster ist größer; schmal (z. B. halbe Bildschirmbreite) wandert die Navigation nach oben.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/live.js, OS/social.js, OS/season.js, OS/setwin.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (12)

### J.Mainz OS: Jahreszeiten-Themen und Astro ausgebaut
- Jahreszeiten-Themen (automatisch, in den Einstellungen unter „Jahreszeiten & Astro“ abschaltbar oder als Vorschau wählbar):
  - Weihnachten (1.–26.12.): leiser Schneefall, Lichterkette über der Taskleiste, leicht roter Schimmer.
  - Silvester (31.12. ab mittags und 1.1.): Feuerwerk, ab 23 Uhr dichter, Countdown der letzten 10 Sekunden und „Frohes neues Jahr“ um Mitternacht.
  - Ostern (Gründonnerstag bis Ostermontag): fünf versteckte Ostereier auf dem Desktop zum Finden, mit Konfetti.
  - Halloween (24.–31.10.): Fledermäuse flattern über den Bildschirm, orange-violetter Schimmer.
- Astro bekommt Outfits: passend zur Jahreszeit (Weihnachtsmütze, Partyhut, Hasenohren, Hexenhut) oder fest gewählt (Krone, Cap, Sonnenbrille, Kopfhörer …) – per Rechtsklick auf Astro „Outfit wählen …“ oder in den Einstellungen.
- Astro sagt fällige Erinnerungen und neue Nachrichten in seiner Sprechblase an (abschaltbar).
- Minispiel „Sterne sammeln“: Astro mit der Maus steuern und in 30 Sekunden Sterne einsammeln (goldene +5, Meteore −3), mit Bestwert. Start per Rechtsklick auf Astro, in den Einstellungen oder über die Suche.
- Geänderte Dateien: OS/index.html, OS/os.css, OS/os-icons.css, OS/live.js, OS/season.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (11)

### J.Mainz OS: Mein Tag, Dateien per Chat, Bildschirmfoto, Admin-Konsole
- Widget „Mein Tag“: Begrüßung, heute gearbeitete Stunden (mit „läuft“, wenn eingestempelt), Termine heute mit dem nächsten, fällige und überfällige Rechnungen der Woche mit Summe, offene Aufgaben und Einkäufe. In groß zusätzlich die Termine des Tages. Klick auf eine Zeile öffnet den Bereich.
- Dateien per Chat: Eine Datei aus dem Explorer ziehen, dann erscheinen rechts die letzten Chats als Blasen; auf eine Person fallen lassen, und die Datei wird gesendet. Auch auf das offene Chatfenster oder vom Computer. Alternativ per Rechtsklick „Per Chat senden …“ (Explorer und Desktop). Bilder werden wie gewohnt verkleinert, andere Dateien gehen bis 500 KB.
- Messenger: zeigt Dateianhänge als Karte zum Herunterladen (auch auf dem Handy). Beim Löschen einer Nachricht wird der Anhang mit entfernt.
- Bildschirmfoto (Alt+Umschalt+S, Startmenü oder Suche): Der Browser fragt einmal nach dem Tab, dann einen Bereich aufziehen oder „Ganzer Bildschirm“. Danach: in Dokumente speichern, kopieren, per Chat senden oder herunterladen.
- Admin-Konsole (nur Admins, im Startmenü): Befehle wie `wartung an finanzen`, `wartung aus alle`, `nutzer`, `nutzer <name>`, `online`, `öffne <app>`, `cache leeren`, `version`. Mit Verlauf (Pfeil hoch/runter) und Tab-Vervollständigung. Wartungs-Änderungen landen wie im Admin-Menü im Protokoll.
- Geänderte Dateien: OS/index.html, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/social.js, OS/tools.js (neu), js/messenger-core.js, js/pages/messenger.js, messenger.html, assets/icons.css
- Firestore-Regeln: geändert – Nachrichten dürfen einen Dateianhang `file` enthalten (Block `match /messages/{mid}`).

## 25.11.2026 (10)

### J.Mainz OS: Snap-Layouts, Fenster mit Tabs, Schnellvorschau, Tastenkürzel, Offline-Anzeige
- Snap-Layouts: Maus kurz über den Maximieren-Knopf halten, dann erscheinen sechs Layouts (halb/halb, zwei Drittel/ein Drittel, drei Spalten, links groß mit zwei rechts, vier Ecken). Klick auf ein Feld ordnet das Fenster dort ein.
- Fenster mit Tabs: Ein Fenster an der Titelleiste auf die Titelleiste eines anderen Fensters ziehen („Als Tab einfügen“ erscheint), dann teilen sich beide ein Fenster mit Tabs. Klick wechselt, Mittelklick oder ✕ schließt, Rechtsklick „Als eigenes Fenster lösen“. Tab-Gruppen bleiben nach dem Neuladen erhalten.
- Schnellvorschau im Explorer: Datei markieren und Leertaste drücken. Pfeiltasten blättern, Enter öffnet, Leertaste oder Esc schließt.
- Tastenkürzel-Übersicht mit Alt+? oder F1 (auch über die Suche „Tastenkürzel“).
- Offline-Anzeige: Ohne Internet erscheint oben ein Hinweis und das Symbol in der Taskleiste wird rot. Kommt die Verbindung zurück, meldet das OS „Wieder online“ und bestätigt, wenn alle Änderungen gespeichert sind.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/more.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (9)

### J.Mainz OS: Startmenü als Liste wie bei Windows
- Das Startmenü zeigt unter „Zuletzt geöffnet“ jetzt alle Apps alphabetisch als Liste mit Buchstaben (A, B, C …), kleinen Symbolen und Namen, wie die Listenansicht bei Windows 11. Spiele und Web-Apps stehen mit kleinem „Web“-Hinweis mit in der Liste.
- Klick auf einen Buchstaben öffnet die Übersicht A–Z zum schnellen Springen.
- Oben rechts lässt sich zwischen Liste und Raster umschalten; die Wahl wird gespeichert.
- Das Startmenü ist schmaler und dadurch aufgeräumter.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (8)

### J.Mainz OS: Musik in der Taskleiste immer sichtbar
- Die Musik-Anzeige in der Taskleiste ist jetzt immer da: „Spotify – Verbinden“, wenn Spotify in diesem Browser noch nicht verbunden ist (Klick öffnet die Spotify-App zum Verbinden), „Nichts läuft“, wenn gerade nichts spielt, sonst Titel, Interpret, Pause und Weiter. Vorher blieb sie in beiden ersten Fällen unsichtbar.
- Die Spotify-Anmeldung wird jetzt auch gefunden, wenn sie ohne „angemeldet bleiben“ in einem anderen Fenster erfolgt ist, sofern sie im Browser noch vorhanden ist. Podcasts werden ebenfalls angezeigt.
- Geänderte Dateien: OS/social.js, OS/apps.js, OS/os.css
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (7)

### J.Mainz OS: lebendiger Desktop, Animationen, Bildschirmschoner, Astro, als App installieren
- Lebendiger Hintergrund: ab und zu ziehen Sternschnuppen über den Himmel, der Himmel färbt sich je nach Tageszeit (Morgen, Tag, Abend, Nacht) und zeigt das Wetter von draußen (Regen, Schnee, Gewitter mit Blitzen, Nebel; Ort wie beim Wetter-Widget). Alles einzeln abschaltbar unter Einstellungen → „Lebendiger Desktop“.
- Start-Animation: Symbole, Taskleiste und Widgets fliegen beim Start nacheinander herein. Abmelde-Animation: Fenster blenden aus, „Auf Wiedersehen“ erscheint.
- Bildschirmschoner: Flug durch die Sterne mit großer Uhr, standardmäßig nach 10 Minuten ohne Maus und Tastatur (einstellbar, mit Vorschau). Eine Bewegung oder Taste beendet ihn.
- Astro, der kleine Astronaut: schwebt über den Desktop, sagt beim Anklicken etwas (Begrüßung, Weltraum-Fakten, nächste Erinnerung), lässt sich herumziehen und per Rechtsklick ausblenden.
- Als App installieren: Das OS hat ein eigenes App-Manifest. In Chrome und Edge lässt es sich als eigenes Programm installieren (Einstellungen → „Als App installieren“ oder Symbol in der Adressleiste).
- Fenster herauslösen: Seiten-Apps (z. B. Zeiterfassung, Finanzen) haben in der Titelleiste einen neuen Knopf, der sie als eigenes Browserfenster an gleicher Stelle öffnet, z. B. für einen zweiten Bildschirm.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/live.js (neu), OS/manifest.webmanifest (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (6)

### J.Mainz OS: Familien-Zettel, Chat-Blasen, Papierkorb, Dateien auf dem Desktop, Musik
- Widget „Familien-Zettel“: ein gemeinsamer Zettel, den alle freigegebenen Familienmitglieder sehen und bearbeiten, mit Anzeige, wer zuletzt geschrieben hat.
- Chat-Blasen: Kommt eine neue Nachricht, erscheint rechts eine runde Blase mit Bild bzw. Anfangsbuchstaben und Zähler. Ein Klick öffnet ein kleines Chatfenster zum direkten Antworten, ohne den Messenger zu öffnen. Abschaltbar in den Einstellungen („Chat & Musik“).
- Papierkorb: Gelöschte Dateien landen zuerst im Papierkorb (Explorer und Desktop-Symbol) und werden nach 30 Tagen automatisch endgültig gelöscht. Wiederherstellen, endgültig löschen und Papierkorb leeren sind möglich. Dateien lassen sich auch per Ziehen auf „Papierkorb“ löschen.
- Dateien auf dem Desktop: per Rechtsklick „Auf den Desktop legen“, per Ziehen aus dem Explorer oder direkt vom Computer auf den Desktop ziehen (wird hochgeladen). Bilder erscheinen als Vorschau.
- Musik in der Taskleiste: Läuft Spotify, zeigt die Taskleiste Titel und Interpret mit Pause und Weiter. Abschaltbar.
- Dokumente-Seite: Dateien im Papierkorb werden dort nicht mehr angezeigt.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/apps.js, OS/social.js (neu), js/pages/dokumente.js
- Firestore-Regeln: neuer Block `os_shared` (Familien-Zettel).

## 25.11.2026 (5)

### J.Mainz OS: Schnellstart, mehrere Desktops, Zwischenablage, Erinnerungen
- Schnellstart-Leiste (Klick auf das WLAN-Symbol oder Alt+A): Kacheln für Nicht stören, Ein-/Ausstempeln, Sperren, Desktop anzeigen, Zwischenablage, Fensterübersicht, Widgets und Einstellungen, Lautstärke der Hinweistöne, nächster Termin mit Countdown und schnelle Erinnerung.
- Mehrere Desktops: in der Fensterübersicht neue Desktops anlegen (z. B. „Arbeit“, „Privat“), umbenennen per Doppelklick, wechseln per Klick oder Alt+Bild auf/ab. Jeder Desktop hat eigene Fenster, Widgets und Hintergrund. Fenster lassen sich per Rechtsklick in der Taskleiste auf einen anderen Desktop verschieben.
- Zwischenablage-Verlauf (Alt+V): Was im OS kopiert wird, landet in einer Liste und lässt sich mit einem Klick erneut kopieren. Nur in diesem Browser, nie aus dem Passwort-Safe, abschaltbar.
- Erinnerungen: in der Schnellstart-Leiste oder in der Suche („erinnere mich in 20 min an …“, „… um 17:30 an …“). Zur Zeit kommen Ton und Mitteilung.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/extras.js, OS/shell.js, OS/plus.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026 (4)

### J.Mainz OS: neue Widgets und Apps
- Fehler behoben: „PIN festlegen“ und die Eingabefelder im Explorer (Umbenennen, Neuer Ordner) erschienen nur als kleines Schloss bzw. Stift am Rand, statt als Dialog.
- Widget Messenger: die letzten Chats mit ungelesenen Nachrichten, ein Klick öffnet den Chat.
- Widget Spotify: was gerade läuft, mit Zurück, Pause/Abspielen und Weiter (nutzt die Spotify-Verbindung aus der App „Spotify“).
- Widget Budgets: Fortschrittsbalken je Budget-Kategorie im aktuellen Monat.
- Widget Überstunden-Verlauf: Mehr- und Minderstunden der letzten Monate als Balken.
- App Fotos: alle Bilder aus deinen Dokumenten nach Monat, mit Bildbetrachter zum Blättern.
- App Aufgaben-Board: Aufgaben und Einkäufe als Karten in „Offen“, „In Arbeit“, „Erledigt“, per Ziehen verschieben.
- App Stoppuhr & Timer: Stoppuhr mit Runden, Timer mit Schnellwahl und Ton am Ende.
- Geänderte Dateien: OS/index.html, OS/os.css, OS/os-icons.css, OS/widgets.js, OS/apps.js (neu)
- Firestore-Regeln: todos dürfen zusätzlich das Feld „stage“ (Board-Spalte) ändern.

## 25.11.2026 (3)

### J.Mainz OS: Fenster, Taskleiste, Sperrbildschirm, Personalisierung
- Fensterübersicht: neuer Knopf in der Taskleiste zeigt alle offenen Fenster als Karten. Alt+Q gedrückt halten und wiederholt drücken wechselt zwischen den Fenstern.
- Andocken in die Ecken (Viertel des Bildschirms). Nach dem Andocken an eine Hälfte schlägt das OS vor, welches Fenster die andere Hälfte füllen soll.
- Tastenkürzel: Alt+Umschalt+Pfeile andocken/Vollbild, Alt+M minimieren, Alt+Umschalt+D Desktop anzeigen, Alt+1…9 angeheftete Apps, Alt+L sperren.
- Apps an die Taskleiste anheften (Rechtsklick auf Symbol, Startmenü oder Fenster). Im Startmenü gibt es „Zuletzt geöffnet“ mit Apps und Dateien.
- Sperrbildschirm mit Uhr, Datum und deinem Hintergrund: per Knopf im Startmenü, Alt+L oder automatisch nach einstellbarer Zeit. Optional mit PIN.
- Personalisierung: eigenes Hintergrundbild hochladen, Akzentfarbe wählen (8 Farben), Symbolgröße, Taskleiste links oder in der Mitte.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/explorer.js, OS/shell.js (neu)
- Firestore-Regeln: users/{uid}/meta/os für das eigene Hintergrundbild.

## 25.11.2026 (2)

### J.Mainz OS: Mitteilungen, Explorer, Suche
- Mitteilungen: Glocke in der Taskleiste mit Zähler und Mitteilungsleiste. Meldet neue Messenger-Nachrichten, heute fällige und überfällige Rechnungen, Termine in den nächsten 15 Minuten und wenn man seit 9 bzw. 10 Stunden eingestempelt ist. Neue Meldungen erscheinen kurz unten rechts, ein Klick öffnet die passende App. „Nicht stören“ schaltet die Hinweise ab.
- Explorer: eigenes Datei-Fenster mit Ordnern (Eigene Dateien, eigene Ordner, Rechnungen, Lohnabrechnungen), Symbol- und Listenansicht, Sortieren, Suchen. Hochladen per Knopf oder Drag & Drop, Ordner anlegen/umbenennen/löschen, Dateien umbenennen, verschieben (auch per Ziehen auf einen Ordner), herunterladen, löschen. Tastatur: Enter, Entf, F2, Pfeiltasten.
- Vorschau: Bilder mit Zoom und Blättern, PDFs und Textdateien in einem eigenen Fenster.
- Suche über alles im Startmenü (auch mit Strg+Leertaste): Termine, Aufgaben, Pinnwand, Dateien, Rechnungen, Buchungen, Chats und Aktionen. Mit Pfeiltasten auswählen, Enter öffnet.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css, OS/widgets.js, OS/explorer.js (neu), OS/extras.js (neu)
- Firestore-Regeln: keine Änderung.

## 25.11.2026

### J.Mainz OS: Widgets und Desktop-Modus
- Widgets auf dem Desktop: Uhr & Datum, Wetter, Stempeluhr (ein- und ausstempeln direkt vom Desktop), Nächste Termine, Aufgaben & Einkauf, Finanzen, Pinnwand, Notiz-Zettel und Kalender. Alle zeigen echte Daten.
- Hinzufügen über den neuen Knopf in der Taskleiste oder per Rechtsklick auf den Desktop. Verschieben per Ziehen, Größe klein/mittel/groß und Entfernen über das ⋯-Menü.
- Jeder sieht nur die Widgets, für die er die Berechtigung hat. J.Mainz OS braucht keine Web-Apps-Berechtigung mehr.
- Desktop, Widgets, Hintergrund, offene Fenster und Notizen werden jetzt im Profil gespeichert und sind auf allen Geräten gleich.
- Neu im Dashboard: Eintrag „Desktop-Modus“ unter System und in den Einstellungen „Desktop-Modus als Start“. Damit startet man nach der Anmeldung am PC direkt im Desktop. Am Handy startet immer das normale Dashboard.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/widgets.js (neu), js/drawer.js, js/settings.js, js/pages/login.js, assets/icons.css
- Firestore-Regeln: keine Änderung.

## 24.11.2026

### Neue Web-App: J.Mainz OS (Testversion)
- Das Dashboard als Desktop wie bei Windows, im dunklen Weltall-Stil: Desktop-Symbole, Taskleiste unten mit Startknopf links, Suche, geöffneten Apps, Uhr mit Kalender und „Desktop anzeigen“.
- Apps öffnen sich in Fenstern: verschieben, Größe ändern, minimieren, maximieren, schließen. An den oberen Rand ziehen = Vollbild, links/rechts = halber Bildschirm. Doppelklick auf die Titelleiste = Vollbild.
- Alle Bereiche des Dashboards laufen als Fenster (je nach Berechtigung), dazu Spiele-Ordner, Uhr, Game Center und eigene kleine Apps: Notizblock, Rechner, Einstellungen (Hintergrund wählen).
- Startmenü mit Suche, Rechtsklick-Menüs, Symbole frei verschiebbar. Offene Fenster und Positionen werden gemerkt.
- Am Handy öffnen sich die Apps im Vollbild.
- Erreichbar unter julian-mainz.de/OS/. Das bestehende Dashboard wurde dafür nicht verändert.
- Geänderte Dateien: OS/index.html, OS/os.js, OS/os.css, OS/os-icons.css (alle neu)
- Firestore-Regeln: keine Änderung.

## 20.11.2026

### Technik: schneller und ohne Strg+F5
- Kein Strg+F5 mehr nach Updates: Jede Datei bekommt automatisch eine Versionsnummer. Ändert sie sich, lädt jeder Browser sie von selbst neu, unveränderte Dateien bleiben im Zwischenspeicher.
- Seiten erscheinen schneller: Die großen Skripte (Firebase, Seiten-Code) blockieren das erste Anzeigen nicht mehr. Hell/Dunkel wird trotzdem sofort richtig angezeigt.
- Der Code jeder Seite liegt jetzt in einer eigenen Datei (js/pages/…) und wird vom Browser zwischengespeichert.
- Eigene Dialoge im Dashboard-Design statt der grauen Browser-Fenster (Löschen bestätigen, Hinweise). Bei Löschen steht der Fokus auf „Abbrechen“, Esc bricht ab.
- App-Modus: Nach der Anmeldung speichert ein Service Worker die Dateien des Dashboards. Es startet dadurch schneller und öffnet bereits besuchte Seiten auch ohne Netz.
- Aufgeräumt: doppelte Hilfsfunktionen zusammengelegt, altes Hintergrundbild entfernt. Datenschutzerklärung um den Service Worker ergänzt.
- Geänderte Dateien: alle Seiten (.html), js/pages/* (neu), js/theme.js (neu), stamp.mjs (neu), js/firebase-init.js, js/drawer.js, js/layout.js, js/settings.js, js/emoji-picker.js, firebase-messaging-sw.js, .github/workflows/build-css.yml, assets/icons.css
- Firestore-Regeln: keine Änderung.

### Standard-Layout für alle
- Start, Zeiterfassung und Finanzen: Admins sehen unter „Anpassen“ den neuen Knopf „Als Standard für alle“. Die aktuelle Anordnung der Karten (Reihenfolge, Größen, ausgeblendete Karten, Reiter) wird damit zum Standard.
- Den Standard bekommen alle, die auf der Seite noch kein eigenes Layout gespeichert haben, und „Zurücksetzen“ springt jetzt auf diesen Standard. Eigene Layouts bleiben unverändert.
- Geänderte Dateien: js/layout.js
- Firestore-Regeln: neue Sammlung `layout_defaults` (lesen alle Angemeldeten, schreiben nur Admins).

### Wartungsmodus
- Admin: neuer Reiter „Wartung“. Dort lässt sich jede Seite einzeln in Wartung setzen (Start, Messenger, Wandkalender, Zeiterfassung, Finanzen, Dokumente, Passwort-Safe, Spotify, Changelog, Profil) oder gleich die Anmeldung samt ganzem System.
- Wer kein Admin ist, sieht statt der Seite eine Wartungsseite mit eigenem Hinweistext und auf Wunsch „Voraussichtlich wieder da“. Ist die Wartung vorbei, lädt die Seite von selbst neu.
- Admins kommen immer rein und sehen oben eine Hinweisleiste. Auf der Anmeldeseite gibt es während der Wartung nur die „Admin-Anmeldung“, alle anderen werden direkt wieder abgemeldet.
- Im Menü zeigt ein kleines Werkzeug-Symbol, welche Seiten gerade in Wartung sind.
- Geänderte Dateien: js/firebase-init.js, js/drawer.js, admin.html, index.html, assets/ui.css, assets/icons.css
- Firestore-Regeln: neue Sammlung `maintenance` (lesen alle, schreiben nur Admins).

### Design
- Helles Design: neuer Weltall-Hintergrund in Pastell (Blau, Lila, Rosa) mit funkelnden Sternen; Karten und Menü scheinen leicht durch.
- Unten im Menü schweben jetzt auch im hellen Design Planeten (weiße Planeten mit Ring).
- Einstellung „Weltall-Hintergrund“ gilt jetzt für hell und dunkel; ausgeschaltet bleibt alles wie bisher.
- Geänderte Dateien: assets/space.css, js/space.js, js/settings.js, assets/img/space-bg-hell.webp, assets/img/menu-planet-hell.webp

### Admin
- Benutzerkarten: Berechtigungen, die in eine zweite Zeile umbrechen, stehen jetzt bündig neben der Gruppen-Überschrift statt darunter; am Handy steht die Überschrift über den Schaltern.

### Neue Seite: Changelog
- Unter „System“ gibt es für alle die Seite „Changelog“: alle Änderungen nach Datum, mit Suche und Filter nach Bereichen (Finanzen, Spiele, Zeiterfassung …).
- Neues seit deinem letzten Besuch ist mit „Neu für dich“ markiert.
- Technische Hinweise (geänderte Dateien, Firestore-Regeln) sehen nur Admins.

### Finanzen: Rechnungen
- Neuer Reiter „Rechnungen“: Rechnungen mit Anbieter, Betrag, Rechnungsdatum, Fälligkeit, Kategorie, Rechnungsnummer, IBAN, Verwendungszweck und Notiz anlegen.
- PDF oder Foto anhängen (bis 3 MB, Handyfotos werden automatisch verkleinert); Ansehen mit einem Klick.
- Übersicht nach Dringlichkeit (überfällig, diese Woche, später, bezahlt) mit Kennzahlen, Filter und Suche; IBAN kopieren per Knopf.
- „Bezahlt“ abhaken trägt die Rechnung automatisch als Ausgabe in die Buchungen ein (pro Rechnung abschaltbar, rückgängig möglich).
- Neue Karte „Nächste Rechnungen“ auf der Übersicht (verschieb- und ausblendbar).
- Dokumente: neuer Bereich „Rechnungen“ mit allen angehängten Dateien.
- Rechnungen importieren: CSV-Datei (z. B. aus Excel) mit Vorschau, automatischer Spalten-Erkennung, Kategorie-Vorschlag und Erkennung doppelter Einträge; bezahlte Zeilen kommen ohne neue Buchung rein. Rechnungen ohne Betrag oder Fälligkeit sind jetzt möglich, der Verwendungszweck lässt sich kopieren.
- Buchungen: neuer Knopf „Löschen“ – entweder alle angezeigten Buchungen (Monat und Filter) oder alle Buchungen auf einmal löschen.
- Firestore-Regeln: neue Sammlung `invoices` (mit Unter-Sammlung `chunks`).

### Sternenkolonie: neue Kolonien, Tag & Nacht, Rover
- Kolonieschiff freigeschaltet (Werft Stufe 3, Kommandozentrale Stufe 4). Über das Sprungtor auf der Sternenkarte gründest du neue Kolonien in Sektor 1: Boreas (Eiswelt, viele Kristallfelder) und Ignis (Lavawelt, viele Erzadern).
- Jede Kolonie hat eigene Gebäude, Bewohner, Bauland und Kommandozentrale; Rohstoffe, Schiffe und Forschung sind gemeinsam. Lager und Landeplätze aller Kolonien zählen zusammen, Kolonien im Hintergrund produzieren weiter (auch offline) und können angegriffen werden.
- Neuer Knopf 🪐 Kolonien zum Wechseln; jede Welt hat ihre eigene 3D-Optik (Eis, Lava mit glühenden Rissen, eigener Planet am Himmel).
- Tag-Nacht-Wechsel (10 Minuten), nachts leuchten Fenster und Gebäude; im Menü abschaltbar.
- Rover fahren auf den Wegen zwischen den Gebäuden (mit Wegfindung, nachts mit Scheinwerfern).
- Gebäude lassen sich drehen: beim Bauen mit R oder ⟳, fertige Gebäude im Info-Fenster.
- 3 neue Aufträge (jetzt 26) und 2 neue Erfolge (jetzt 16), auch im Game Center.

### Sternenkolonie in 3D
- Die Kolonie wird jetzt in echtem 3D dargestellt (Three.js): schwebender Asteroid, alle 14 Gebäude als 3D-Modelle mit sichtbaren Stufen, Schatten, Leuchten und Animationen (Bohrer, Rauch, Radarschüsseln, Fackeln, Kristalle).
- Kamera wie in Aufbauspielen: linke Maustaste verschieben, rechte Maustaste drehen und neigen, Mausrad zoomen, WASD und Q/E auf der Tastatur. Am Handy: ein Finger verschiebt, zwei Finger zoomen, drehen und neigen.
- Bauen, Verschieben und Auswählen mit 3D-Vorschau (grün = frei, rot = geht nicht), Baugerüst und Fortschrittsbalken beim Bauen, Kran beim Ausbauen.
- Schiffe stehen auf den Landeplätzen, starten und landen in 3D; Piratenangriffe mit anfliegenden Piraten, Laserfeuer der Türme und Jägern.
- Spielstand, Spiellogik und alle Fenster bleiben gleich. „Effekte: sparsam“ im Menü schaltet Schatten und Animationen für schwächere Geräte ab.

## 19.11.2026

### Zeiterfassung
- Überstundenkonto mit Monatsabschluss: Das Konto ändert sich erst, wenn ein Monat abgeschlossen wird (neuer Stand = alter Stand + gearbeitet − ausgezahlt). Fenster „Monat abschließen“ mit Vorschau und Schnellwahl „wie Soll“ / „wie gearbeitet“; Abschluss lässt sich aufheben.
- Startstand des Überstundenkontos bezieht sich jetzt auf einen Monat (z. B. „nach Oktober 2026“). Ältere Stände mitten im Monat werden weiter korrekt verrechnet.
- Urlaub: neues Feld „schon genommen, aber nicht eingetragen“ für den Einstieg mitten im Jahr. Einstellungen auch über das Zahnrad im Urlaubskonto erreichbar.
- Stempeluhr passt sich der Kartenhöhe an (Ring wird kleiner, Nebensächliches blendet aus), kein Scrollbalken mehr.
- Neue Karte „Tage im Monat“ auf der Übersicht: jeder Tag mit Uhrzeiten, Stunden und ± zum Soll; Klick öffnet das Tagesmenü.

### Anpassen-Modus (Zeiterfassung, Startseite, Finanzen)
- Neue Anordnung „Frei im Raster“: Karten bleiben genau dort, wo sie abgelegt werden, Lücken sind erlaubt, überlappende Karten rutschen nach unten. Ein Platzhalter zeigt beim Ziehen die Zielposition. Pfeiltasten verschieben um eine Spalte bzw. Reihe.
- Auf dem Handy liegen die Karten weiterhin untereinander.

### Kalender
- Termine farblich codierbar: 9 Farben oder „Automatisch“ (nach Titel). Die Farbe erscheint auch im Wandkalender.
- Neue Wiederholung „Werktags“: Montag bis Freitag ohne gesetzliche Feiertage in NRW.

### Startseite
- Überstunden und Resturlaub nach derselben Logik wie in der Zeiterfassung (Monatsabschlüsse, vorher genommene Urlaubstage).

### Datenschutz
- Ergänzt: Startstand und Monatsabschlüsse des Überstundenkontos, Position und Größe der Karten im gespeicherten Layout.

### Neu: Sternenkolonie (Aufbau-Strategiespiel)
- Neues Spiel unter /Kolonie/: Weltraumkolonie auf einem Asteroiden aufbauen, im Iso-Stil mit eigener Grafik.
- 15 Gebäude (Kommandozentrale, Wohnkuppel, Gewächshaus, Solarfeld, Mine, Kristallbohrer, Fabrik, Raffinerie, Lager, Landeplatz, Werft, Abwehrturm, Schildgenerator, Labor), ausbaubar, reparierbar, abreißbar.
- Wirtschaft mit Erz, Kristallen, Bauteilen, Treibstoff und Credits; Energie und Arbeiter müssen reichen. Kommandozentrale bis Stufe 5, jede Stufe bringt mehr Bauland.
- 5 Schiffe (Drohne, Frachter, Forscher, Jäger, Kreuzer), die auf Landeplätzen parken und animiert starten und landen.
- Sternenkarte mit Missionen: Erz abbauen, handeln, Anomalien scannen, unbekannte Systeme erkunden, Piratennest angreifen.
- Piratenangriffe mit Vorwarnung, sichtbarem Kampf und Bericht; Händler-Angebote.
- Forschung (8 Technologien), Markt, 23 Aufträge, 14 Erfolge.
- Läuft bis zu 8 Stunden offline weiter. Steuerung mit Maus und Mausrad oder Wischen und Pinch-Zoom.
- Spielstand im Konto, auf jedem Gerät weiterspielbar.
- Gebäude lassen sich kostenlos verschieben (Gebäude antippen → „Verschieben“ → neuen Platz wählen).

### Game Center
- Sternenkolonie in der Bibliothek, mit Titelbild, Fortschritt (Aufträge, Zentrale, Forschung, Sternenkarte), Statistiken und Erfolgen.

### Spielstände im Konto
- Lehnt das Konto ein einzelnes Spiel ab, werden die anderen trotzdem gespeichert (vorher war 10 Minuten lang alles blockiert).

### Optik
- Echtes helles Design mit eigenem Farbschema auf allen Seiten statt Filter; Klasse heißt jetzt `hell` (kein Konflikt mehr mit dem Admin-Bereich).
- Weltall-Hintergrund im dunklen Design: animierter Sternenhimmel mit Funkeln und Sternschnuppen, Planeten-Motiv unten im Menü. Abschaltbar in den Einstellungen.

### Firestore-Regeln
- gamesaves: Feld `kolonie` erlaubt.

### Geänderte Dateien
zeiterfassung.html, menu.html, wand.html, datenschutz.html, js/layout.js, js/calendar-core.js, assets/layout.css, Kolonie/ (neu), Spiele/index.html, js/gamesave.js, assets/light.css, assets/space.css, js/space.js, js/settings.js, js/firebase-init.js, assets/img/menu-planet.webp
