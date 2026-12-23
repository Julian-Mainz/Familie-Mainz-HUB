# Tests – Astro räumt auf

Browser-Tests mit Playwright (Chromium, WebGL über SwiftShader). Sie laden das Spiel von einem lokalen Server und prüfen es im echten Ablauf.

| Datei | Prüft |
|---|---|
| `tfund.cjs` | Fundament: Vertrag, Spielstand-Umwandlung (1 bis 9), Station aus Daten, Erreichbarkeit aller Räume, Baukasten, .glb-Lader, Speichern |
| `traeume.cjs` | Station innen: Quartier, Leitstelle mit Galerie, Läden, Hangar, Atrium, Schauraum, Wohnflügel, Bewohner (Wege frei, kein Hängenbleiben, Warten) |
| `taussen.cjs` | Teil 3, Station außen (Hülle aus dem Grundriss, seit T3-9 nach Vorlage): Teile laut Bauplan (Hauptzylinder, Ring mit 8 Knoten, 4 Andockmodule, 4 Speichen, Triebwerk mit 4 Düsen, Dachdeck, 3 Kräne, Frachtdeck, 2 Solarmasten, 4 Streben, 4 Lounges, 8 Pads mit Stegen, 4 Ports …), Kollision an Hauptzylinder, Strebe, Lounge, Pad, Steg, Ring, Triebwerk, Mast, Speiche, Dachdeck, Schleusenplattform; Räume überschneiden sich nicht, Fenster nah durchsichtig, Schleuse rein und raus |
| `tschiffe.cjs` | Schiffe: Ausbau, Treibstoff, Abschleppen, Cockpits, Kollisionskapsel (`shots` als 3. Argument macht Bilder) |
| `twerkzeug.cjs` | Ausrüstung: Rolle je Werkzeug (Gold, Sternsplitter, Solarpanel, Netzpaket, Panzerung, Segmente, Sprengung), Anzug-Akku mit Notruf und Laden, Fundstücke im Spielstand (`shots` macht Bilder) |
| `twerkzeugmodelle.cjs` | Teil 10, Werkzeuge in der Hand: alle neun und die Handschuhe aus der Modell-Werkstatt, Flächen, Dateigröße, bewegliche Teile, Bildschirme, Strahl beginnt an der Mündung, Countdown der Sprengladung, Ersatz ohne Datei |
| `tkosten.cjs` | Wirtschaft im Spiel: Strom, Grundversorgung, Tanken mit leerer Kasse, Teleporter-Gebühr, Anzeige nach Bild 27 (`shots` macht ein Bild) |
| `twirtschaft.mjs` | Ohne Browser: Durchrechnung im Schrottfeld Minute für Minute (Zonenwerte, Käufe, Schiffe, laufende Kosten, Drohnen, Nachschub) und Preise der Bauteile; `md` gibt die Tabelle für `konzept/WIRTSCHAFT.md` aus |
| `tasop.cjs` | Teil 3, Landepads mit ASOP: Schiff auf ein Pad rufen (Lift hoch, Warnrahmen), einlagern (Lift runter), Größe passt zum Pad, Pad B1 für den Frachter, am Pad einsteigen und starten, mit Landehilfe auf einem Pad landen und am Steg aussteigen – ohne Abblenden |
| `tbedienung.cjs` | Teil 8, Bedienung mit Knöpfen: F tippen und F halten mit Mauszeiger, Schiffsterminal (Schiff und Pad wählen, rufen, einlagern), Türknöpfe innen und außen mit Selbstschließen, Luftschleuse, Aufzug rufen und Deck anklicken, Esc und Pause |
| `tbau.cjs` | Selberbauen: Werkstatt, Bau-Terminal, Maus im Bau-Editor, Prüfung, Bauen und Bezahlen, Umbau mit Erstattung, Hangar, Fliegen, Saugen, Landen, Speichern und Neuladen (`shots` macht Bilder) |
| `tanzeige.cjs` | Anzeige nach Bild 27 (Rucksack nach Sorten, Ereignisse, Radar, Sauerstoff mit Notruf, Zielinfo), Drohnen nach Bild 26 (Greifer holt Segment, Scout ortet Gold), Drehen beim Selberbauen, Eigenbau-Cockpit, HUD je Lage (Anzug, Schiff, Cockpit, Station), Zielmarken, Größe (`shots` macht Bilder) |
| `tgeometrie.cjs` | Geometrie der Station (mit allen Modulen ausgebaut): kein Schild in Wand oder hinter Pfeilern, nichts ragt durch Wände, Laufkräne bleiben über Boden und Schiffen, alle Möbel haben Kollision |
| `tbetrieb.cjs` | Teil 2, Stationsbetrieb im Spiel: Start mit dem ersten eigenen Schiff, Stationsanzeige, Spielstand v9, Leitstelle (Strom, Vorräte, Bewohner), Notlieferung, Schalter, Stromausfall schließt Läden, Recycler, Sauerstoff, Drohnen; Bestellung beim Frachter, Anflug, Andocken, Kisten im Frachtlager mit Kollision, Fracht-Roboter; Station ausbauen, Module innen und außen sichtbar, Pflanzregal mit Kollision (`shots` macht Bilder) |
| `tbetrieb.mjs` | Ohne Browser: Strombilanz, Abschalt-Reihenfolge ohne Hin- und Herschalten, Bewohner ziehen aus und wieder ein, Miete, Warnungen, Drift ohne Treibstoff, Laufzeiten der Vorräte, Frachter (Preis, Ablauf, Entladen, Fracht-Roboter, Speichern), Module (Preise, Wirkung, Reaktor mit Treibstoff, Hydrokultur, Wohnmodul, voll ausgebaut), kein Antrieb und keine Reise mehr, Schäden mit Wirkung, Reparaturdrohnen, Schmelzofen, Strahlungsschild, seltene Sonnenstürme (Ablauf, Schäden je nach Schild, Frachter wartet), Bauteil Schild-Generator, Nachschub- und Ereignis-Uhr, Tagesaufträge (je Tag gleich, annehmen, erledigen, verpassen, über Mitternacht) |
| `tschaufunde.cjs` | Besondere Funde: Leuchtfeuer erst ab 50.000 Teilen, Funkspruch, bergen durch Heranfliegen, Trinkgeld alle 10 Minuten, Sockel im Schauraum mit Ausstellungsstück, neue Preise in Teil 2 (`shots` macht Bilder) |
| `tschrott.cjs` | Ereignisse im Schrottfeld: Nachschub in eine leere Zone, Kollision mit Trümmerfeld und Segmenten, trudelnder Satellit (zerlegen und Einschlag), Meteoritenschauer, Tagesaufträge bei Kowalski (annehmen, erledigen) (`shots` macht Bilder) |
| `tsturm.cjs` | Sonnenstürme am Mond (selten): Warnung, Hinweis, glühender Rand und Sonnenwind, Dosis ohne und mit Schild-Generator, Schutz an der Schleuse, Lieferzeit, Werner (`shots` macht Bilder) |
| `tfeld.cjs` | Teil 13, das Schrottfeld: drei offene Zonen, 40 Wracks ohne Überschneidung, Nachschub (leer → voll in einer Stunde, nie direkt vor Astro), Wracks kommen wieder, Aufträge der Reihe nach, Drohnen je Zone, Zeit ohne Spiel, Kollision, Größe des Spielstands, Reiter „Schrottfeld“ |
| `tumzug.cjs` | Teil 13, Umzug zum Mond: echte Spielstände aus 1.65 (`tests/staende/`) und Sonderfälle (auf Reise, Schiff im All, Version 1 und 7, kaputte Felder, voller Speicher) werden umgewandelt, nichts geht verloren, Antrieb erstattet, Sicherung liegt bereit, Meldung nur einmal; weitere .json als Argumente |
| `tkern.cjs` | Teil 13, der Kern: Mond und Erde am Himmel, Funksatellit mit der Harpune Stück für Stück, Laser nur 5 %, Mondbrocken mit Bohrer und Schürfdrohne, Reparaturgerät an Station und Wrack, Strahlungsschild außen, Läden (`shots` macht Bilder) |
| `twartung.cjs` | Teil 2, Wartung: Einschlag mit Meldung und Marke außen, Reparaturgerät an der Schadstelle, Reparaturdrohne, Raffinerie (Abzweig, Produktwahl, Kiste nach 90 s), Schmelzofen im Maschinenraum (`shots` macht Bilder) |
| `tgrundriss.cjs` | Teil 3, neuer Grundriss: alle Räume im Erdgeschoss zu Fuß erreichbar, Treppe hoch und runter, Geländer am Treppenloch, Leitstelle und Aussichtsdeck oben, acht Landepads mit ASOP-Terminals, ferne Räume ausgeblendet |
| `tsteg.cjs` | Teil 3, hinaus auf die Stege: Außentür der Pad-Schleuse geht nur auf Knopfdruck auf, Steg mit Geländer, Pad mit Schwerkraft, Sauerstoff zählt draußen, über den Rand ins All schweben (ohne Abblenden), auf einem Pad wieder aufsetzen, über den Steg zurück hinein, Türen schließen wieder |
| `tpads.cjs` | Teil 7, Feinschliff (T7-4): Serviceplätze begehbar und mit dichtem Geländer, Padflächen frei, Lotsen und Landefeuer nur bei Betrieb, Frachtdrohnen, Pendelschiff (landet, steht fest, räumt das Pad vor dem Lift), freie Flugwege, Aussicht aus dem Aufzug, Dachtechnik, Zeichnen nur bei Sicht |
| `tleistung.cjs` | Teil 3, Feinschliff: feste Teile gebündelt (Wände, Böden, Decken, Möbel), Zeichenaufrufe an drei Orten im Rahmen, Räume hinter Wänden werden nicht gezeichnet, Lampen-Satz übernimmt die sichtbaren Lichter, Auflösung sinkt bei wenig Bildern und steigt wieder, Belichtung gleitet zwischen drinnen und draußen, Druckwechsel an der Pad-Schleuse hörbar, von draußen nur Räume mit Fenstern |
| `tmodelle.cjs` | Teil 4, Modell-Werkstatt: K1, B1 und MF-40 kommen aus `modelle/*.glb`, je drei Detailstufen, Flächen je Stufe, Maße wie Bauplan, gebackene Schatten, Spiel-Texturen, Glas und Leuchtteile, Dateigröße, Tausch im Flug und im Schauraum; dazu die 12 Bauteile der Station (`st-*.glb`): geladen, drei Detailstufen, Code-Modell ausgeblendet; dazu Geräte und Möbel innen (`m-*.glb`, T4-7): getauscht, drei Detailstufen, Bildschirme bleiben, Eckfarben, höchstens 6 Materialien, Dateigröße; dazu Wracks, Segmente und Kleinteile (`wracks.glb`, `schrott.glb`, Teil 11): getauscht, Trefferkugel, Stücke, Detailstufen, ein Material je Kleinteil |
| `tbord.cjs` | Teil 6, begehbare Schiffe (`tbord.cjs low b1`, `low mf40`, `low l3` oder `low s8`): Luke und Rampe am Pad, alle Räume zu Fuß erreichbar, aufstehen und hinsetzen, Schleuse ins All und zurück, nach der Landung auf der Brücke |
| `twerft.cjs` | Teil 12, Nordstern-Werft: Fähre hin und zurück, Halle und Docks zu Fuß, Händler Biber, Tafeln, Libelle ansehen, Probeflug, kaufen, starten, landen, Kollision, über den Rand ins All, Goldsieb und Bordscanner, Skorpion (Probeflug und Kauf), Spielstand |
| `tbergung.cjs` | Teil 12, Skorpion S8: Harpune, Bohrer und Laser vom Pilotensitz, richtiges Werkzeug je Ziel, Reichweite, Funksatellit und Mondbrocken ganz zerlegt, Werkzeuge fahren beim Aufstehen ein |
| `tkollision.cjs` | Kollision und Oberflächen: Treppe in sechs Spuren hoch und wieder hinunter, Geländer am Treppenloch, Wände im Obergeschoss über Türen, freie Durchgänge, Solarflügel und Masten außen, eigenes Schiff im All, Normalen der Außenhülle, Tiefenrang |
| `tspiel.cjs` | Spielablauf: fangen, abgeben, Wrack, Schiff kaufen, starten, saugen, landen, Spielstand |

Starten (aus dem Repo-Ordner):

```
python3 -m http.server 8210 &
node Astro/tests/tfund.cjs low
```

`kopf.cjs` erwartet Playwright unter `/opt/node-tools/node_modules/playwright`; bei Bedarf dort den Pfad anpassen. Bilder landen in `/home/claude/t/zst/`.
