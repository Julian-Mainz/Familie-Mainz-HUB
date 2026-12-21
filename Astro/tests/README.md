# Tests – Astro räumt auf

Browser-Tests mit Playwright (Chromium, WebGL über SwiftShader). Sie laden das Spiel von einem lokalen Server und prüfen es im echten Ablauf.

| Datei | Prüft |
|---|---|
| `tfund.cjs` | Fundament: Vertrag, Spielstand-Umwandlung (1 → 2 → 3), Station aus Daten, Erreichbarkeit aller Räume, Baukasten, .glb-Lader, Speichern |
| `traeume.cjs` | Station innen: Quartier, Leitstelle mit Galerie, Läden, Hangar, Atrium, Schauraum, Wohnflügel, Bewohner (Wege frei, kein Hängenbleiben, Warten) |
| `taussen.cjs` | Teil 3, Station außen (Hülle aus dem Grundriss, seit T3-9 nach Vorlage): Teile laut Bauplan (Hauptzylinder, Ring mit 8 Knoten, 4 Andockmodule, 4 Speichen, Triebwerk mit 4 Düsen, Dachdeck, 3 Kräne, Frachtdeck, 2 Solarmasten, 4 Streben, 4 Lounges, 8 Pads mit Stegen, 4 Ports …), Kollision an Hauptzylinder, Strebe, Lounge, Pad, Steg, Ring, Triebwerk, Mast, Speiche, Dachdeck, Schleusenplattform; Räume überschneiden sich nicht, Fenster nah durchsichtig, Schleuse rein und raus |
| `tschiffe.cjs` | Schiffe: Ausbau, Treibstoff, Abschleppen, Cockpits, Kollisionskapsel (`shots` als 3. Argument macht Bilder) |
| `twerkzeug.cjs` | Ausrüstung: Rolle je Werkzeug (Gold, Sternsplitter, Solarpanel, Netzpaket, Panzerung, Segmente, Sprengung), Anzug-Akku mit Notruf und Laden, Fundstücke im Spielstand (`shots` macht Bilder) |
| `tkosten.cjs` | Wirtschaft im Spiel: Strom, Grundversorgung, Tanken mit leerer Kasse, Teleporter-Gebühr, Anzeige nach Bild 27 (`shots` macht ein Bild) |
| `twirtschaft.mjs` | Ohne Browser: Durchrechnung über alle 8 Sektoren (Freischaltung, laufende Kosten, Schiffe, Spielzeit) und Preise der Bauteile; `md` gibt die Tabelle für `konzept/WIRTSCHAFT.md` aus, Teil 2: Durchrechnung über alle vier neuen Gebiete (Konto nie im Minus, Arbeit lohnt sich, Ausbau kostet 30–120 % der Einnahmen je Gebiet, am Ende höchstens 30 % der Einnahmen auf dem Konto, Freischaltungen 5–40 %) |
| `tasop.cjs` | Teil 3, Landepads mit ASOP: Schiff auf ein Pad rufen (Lift hoch, Warnrahmen), einlagern (Lift runter), Größe passt zum Pad, Pad B1 für den Frachter, am Pad einsteigen und starten, mit Landehilfe auf einem Pad landen und am Steg aussteigen – ohne Abblenden |
| `tbau.cjs` | Selberbauen: Werkstatt, Bau-Terminal, Maus im Bau-Editor, Prüfung, Bauen und Bezahlen, Umbau mit Erstattung, Hangar, Fliegen, Saugen, Landen, Speichern und Neuladen (`shots` macht Bilder) |
| `tanzeige.cjs` | Anzeige nach Bild 27 (Rucksack nach Sorten, Ereignisse, Radar, Sauerstoff mit Notruf, Zielinfo), Drohnen nach Bild 26 (Greifer holt Segment, Scout ortet Gold), Drehen beim Selberbauen, Eigenbau-Cockpit (`shots` macht Bilder) |
| `tgeometrie.cjs` | Geometrie der Station (mit allen Modulen ausgebaut): kein Schild in Wand oder hinter Pfeilern, nichts ragt durch Wände, Laufkräne bleiben über Boden und Schiffen, alle Möbel haben Kollision |
| `tbetrieb.cjs` | Teil 2, Stationsbetrieb im Spiel: Start nach sauberem Orbit, Stationsanzeige, Spielstand v8, Leitstelle (Strom, Vorräte, Bewohner), Notlieferung, Schalter, Stromausfall schließt Läden, Recycler, Sauerstoff, Drohnen; Bestellung beim Frachter, Anflug, Andocken, Kisten im Frachtlager mit Kollision, Fracht-Roboter; Station ausbauen, Module innen und außen sichtbar, Pflanzregal mit Kollision (`shots` macht Bilder) |
| `tbetrieb.mjs` | Ohne Browser: Strombilanz, Abschalt-Reihenfolge ohne Hin- und Herschalten, Bewohner ziehen aus und wieder ein, Miete, Warnungen, Drift ohne Treibstoff, Laufzeiten der Vorräte, Frachter (Preis, Ablauf, Entladen, Fracht-Roboter, Speichern), Module (Preise, Wirkung, Reaktor mit Treibstoff, Hydrokultur, Wohnmodul, voll ausgebaut), Reise (Bedingungen, Kosten, Meldungen, Gebiete ein- und auspacken), Erdschatten, Schäden mit Wirkung, Reparaturdrohnen, Raffinerie, GEO-Friedhof erst nach der Polarbahn, Strahlung beim Hinflug und an der Station, Strahlungsschild, L1 mit Sonnenstürmen (Ablauf, Schäden je nach Schild, Frachter wartet), Lieferzeit und Flugpreis weit draußen, Bauteil Schild-Generator, Mondorbit (erst nach L1, Antrieb 4, Tank 26 t), Mondstaub verschleißt Filter doppelt, Nachschub- und Ereignis-Uhr, Tagesaufträge (je Tag gleich, annehmen, erledigen, verpassen, über Mitternacht, je Gebiet) |
| `treise.cjs` | Teil 2, Reise: Reisekarte, Start mit Treibstoff, Schleuse zu, Anzeige unterwegs, Neuladen in die Polarbahn (5 Sektoren, Schrott × 2, Orbit 1 eingepackt), Erdschatten, Reparaturgerät an Station und Wrack, Rückreise mit altem Stand (`shots` macht Bilder); seit 1.28 ohne Neuladen, dreimal hin und zurück ohne Reste in der Szene |
| `tschaufunde.cjs` | Teil 2, besondere Funde: Leuchtfeuer erst, wenn Sektor 3 frei ist, Funkspruch, bergen durch Heranfliegen, Trinkgeld alle 10 Minuten, Sockel im Schauraum mit Ausstellungsstück, neue Preise in Teil 2 (`shots` macht Bilder) |
| `tschrott.cjs` | Teil 2, Der Schrott kommt wieder: Nachschub in einen sauberen Sektor, Kollision mit Trümmerfeld und Segmenten, trudelnder Satellit (zerlegen und Einschlag), Meteoritenschauer, Tagesaufträge bei Kowalski (annehmen, erledigen) (`shots` macht Bilder) |
| `tmond.cjs` | Teil 2, Mondorbit: Ankunft (großer Mond, Landerblech, Helium-3), Mondbrocken mit Adern, Bohrer bohrt eine Ader heraus, Laser nur 5 %, Schürfdrohne fliegt hin und liefert ab, Mondstaub verstopft den Saugi und wird an der Schleuse ausgeblasen, Reisekarte, Werner (`shots` macht Bilder) |
| `tl1.cjs` | Teil 2, Lagrange-Punkt L1: Ankunft (Goldfolie, winzige Erde, alte Raumsonden), Sonnensturm mit Warnung, Hinweis, glühendem Rand und Sonnenwind, Dosis ohne und mit Schild-Generator, Deckung an der Schleuse, Lieferzeit 9 Minuten, Werner (`shots` macht Bilder) |
| `tgeo.cjs` | Teil 2, GEO-Friedhof: Ankunft (5 Sektoren, Titanplatten, kleine Erde), Strahlendosis am Anzug mit und ohne Strahlenschutz, Notruf bei voller Dosis, Funksatellit mit der Harpune Stück für Stück bergen (Kern zuletzt), Laser nur 5 %, Strahlungsschild außen, Reisekarte, Läden (`shots` macht Bilder) |
| `twartung.cjs` | Teil 2, Wartung: Einschlag mit Meldung und Marke außen, Reparaturgerät an der Schadstelle, Reparaturdrohne, Raffinerie (Abzweig, Produktwahl, Kiste nach 90 s), Schmelzofen im Maschinenraum (`shots` macht Bilder) |
| `tgrundriss.cjs` | Teil 3, neuer Grundriss: alle Räume im Erdgeschoss zu Fuß erreichbar, Treppe hoch und runter, Geländer am Treppenloch, Leitstelle und Aussichtsdeck oben, acht Landepads mit ASOP-Terminals, ferne Räume ausgeblendet |
| `tsteg.cjs` | Teil 3, hinaus auf die Stege: Außentür der Pad-Schleuse geht auf, Steg mit Geländer, Pad mit Schwerkraft, Sauerstoff zählt draußen, über den Rand ins All schweben (ohne Abblenden), auf einem Pad wieder aufsetzen, über den Steg zurück hinein, Türen schließen wieder |
| `tleistung.cjs` | Teil 3, Feinschliff: feste Teile gebündelt (Wände, Böden, Decken, Möbel), Zeichenaufrufe an drei Orten im Rahmen, Räume hinter Wänden werden nicht gezeichnet, Lampen-Satz übernimmt die sichtbaren Lichter, Auflösung sinkt bei wenig Bildern und steigt wieder, Belichtung gleitet zwischen drinnen und draußen, Druckwechsel an der Pad-Schleuse hörbar, von draußen nur Räume mit Fenstern |
| `tmodelle.cjs` | Teil 4, Modell-Werkstatt: K1, B1 und MF-40 kommen aus `modelle/*.glb`, je drei Detailstufen, Flächen je Stufe, Maße wie Bauplan, gebackene Schatten, Spiel-Texturen, Glas und Leuchtteile, Dateigröße, Tausch im Flug und im Schauraum; dazu die 12 Bauteile der Station (`st-*.glb`): geladen, drei Detailstufen, Code-Modell ausgeblendet; dazu Geräte und Möbel innen (`m-*.glb`, T4-7): getauscht, drei Detailstufen, Bildschirme bleiben, Eckfarben, höchstens 6 Materialien, Dateigröße |
| `tspiel.cjs` | Spielablauf: fangen, abgeben, Wrack, Schiff kaufen, starten, saugen, landen, Spielstand |

Starten (aus dem Repo-Ordner):

```
python3 -m http.server 8210 &
node Astro/tests/tfund.cjs low
```

`kopf.cjs` erwartet Playwright unter `/opt/node-tools/node_modules/playwright`; bei Bedarf dort den Pfad anpassen. Bilder landen in `/home/claude/t/zst/`.
