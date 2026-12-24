# Schnittstellen-Vertrag – Astro räumt auf

Fahrplan Schritt 0. Feste Namen (IDs) für alles, was im Spielstand, in den Raumdaten oder zwischen Programmteilen weitergegeben wird.
Die Quelle im Code ist `Astro/js/kern/vertrag.js`. Beim Start prüft das Spiel alle Daten gegen diese Liste.

## Regeln

1. Eine ID wird nie umbenannt und nie für etwas anderes benutzt.
2. Fällt eine ID weg oder ändert sich, bleibt die alte als „alt“ stehen und wird beim Laden umgewandelt.
3. Neue IDs werden nur hinten angehängt.
4. Jede Änderung am Aufbau des Spielstands erhöht die Spielstand-Version und bekommt eine Umwandlung in `save.js`. Alte Spielstände werden Stufe für Stufe hochgehoben, unbekannte Felder bleiben erhalten.
5. Maßstab und Achsen: 1 Einheit = 1 Meter, +Y ist oben, Modelle zeigen mit dem Bug nach +Z.
6. Baukasten-Raster: 2 m, 4 m und 10 m.

## Versionen

| Was | Version |
|---|---|
| Vertrag | 1 |
| Spielstand | 10 (1 = bis Astro 1.5; 2 = ab 1.6: Schiff „b7“ heißt „b1“; 3 = ab 1.12: Schiffs-Ausbau „shipUp“ und Tankstand „shipFuel“; 4 = ab 1.13: Anzug-Akku „akku“, Fundstücke „funde“, geknackte Wracks „wreckOpen“; 5 = ab 1.14: höchstens 30 Drohnen, Strom-Restbetrag „stromOffen“; 6 = ab 1.15: Eigenbau „bau“; 7 = ab 1.16: Sauerstoff „o2“, Rucksack nach Sorten „bag.k“, Bauteil-Drehung als 5. Wert; 8 = ab 1.18: Stationsbetrieb „betrieb“; 9 = ab 1.67: fester Ort am Mond, Zonen statt Sektoren, fehlende Teile als Bitfeld „sec[i].b“, Aufträge als Liste „missionen“, Wracks mit Zeitpunkt „wrackZeit“; der alte Stand bleibt unter `astro-aufraeumen-v1-sicherung` auf dem Gerät; 10 = ab 1.80: Stationen und Asteroidenfeld liegen weit auseinander, Lagen auf dem Kartenblatt aus `js/daten/orte.js`, „shipPos“ hat als sechsten Wert den Ort) |
| Speicher-Schlüssel | `astro-aufraeumen-v1` (bleibt fest, auch im Konto) |

## IDs

| Bereich | IDs |
|---|---|
| Zonen des Schrottfelds (ab 1.67, von außen nach innen, alle offen) | `feld-rand`, `feld-mitte`, `feld-kern` (die acht alten Sektoren stehen als `SEKTOREN_ALT` in `js/kern/vertrag.js`) |
| Schiffe | `k1` (Kehrfix K1), `b1` (Bergungsschlepper B1, alt: `b7`), `mf40` (Müllfrachter MF-40), `eigen` (Eigenbau aus der Werkstatt) |
| Bauteile (Eigenbau) | `cockpit`, `rumpf`, `keil`, `triebwerk`, `tank`, `container`, `duese`, `laser`, `greifer`, `solar`, `licht`; Spielstand „bau“ = { name, teile: [[art, x, y, z], …] }, Raster 2 m, vorne = −Z |
| Werkzeuge (Taste 1–6) | `net` (Kescher), `vac` (Saugi 3000), `beam` (Traktorstrahl), `nade` (Netzgranate), `laser` (Schneidlaser), `charge` (Sprengladung) |
| Schrottarten | `schraube`, `blech`, `kabel`, `panel`, `gold` |
| Figuren | `werner`, `rumms`, `luxx`, `kowalski`, `hank` |
| Räume (gebaut) | `schleuse`, `gang`, `atrium`, `werner`, `rumms`, `schauraum`, `leitstelle`, `aussichtsdeck`, `quartier`, `hangar`, `wohnring`, `krankenstation`, `lager`, `werkstatt` |
| Räume (geplant) | – (das Café steht im Atrium) |
| Bewohner | `doc`, `frachtbot`, `crew1`, `crew2`, `barista`, `schrauber` |
| Baukasten-Teile | `wand`, `wand-tuer`, `fenster`, `rahmen`, `boden`, `decke`, `treppe`, `gelaender`, `saeule`, `terminal` |
| Einrichtung | `koje`, `spind`, `schreibtisch`, `regal`, `trophaeen`, `vitrine`, `kiste`, `griff`, `bodentext`, `konsole`, `stuhl`, `holotisch`, `bildschirmwand`, `theke`, `lochwand`, `laserregal`, `warnlampe`, `gasflasche`, `feuerloescher`, `korb`, `container`, `hangartor`, `laufkran`, `cafetheke`, `hocker`, `sitzecke`, `sofa`, `tisch`, `pflanzwand`, `pflanzkuebel`, `fernrohr`, `infotafel`, `holotafel`, `poster`, `medbett`, `medschrank`, `trennwand`, `hochregal`, `kabinentuer`, `bank`, `pinnwand` |
| Modelle (.glb in `Astro/modelle/`) | `test-kiste`, `k1`, `b1`, `mf40` |
| Außenteile (Bauplan) | `rumpf`, `kopfmodul`, `heckkuppel`, `ring`, `speiche` (6), `seitenmodul` (2: `schleusenmodul`, `antennenmodul`), `abgabeport` (4), `luftschleuse`, `andockschleuse` (4), `solarfluegel` (12), `frachtdeck`, `kran` (2), `schriftzug` |
| Schiffs-Ausbau | `tank`, `lader`, `duese` (je 2 Stufen) |
| Drohnen | `sammler` (D-01, Upgrade `drones`), `greifer` (D-02, Upgrade `dgreif`), `scout` (D-03, Upgrade `dscout`) |
| Fundstücke | `paket` (Netzpaket der Netzgranate), `seg` (Wracksegment vom Schneidlaser) |
| Ausbau Anzug | `akku` (Anzug-Akku, Upgrade bei Werner) |
| Aktionen in Interaktionszonen | `schleuse-raus`, `haendler:<figur>`, `schiffe`, `schiff:<schiff>`, `erfolge`, `landefeld`, `info`, `werkstatt` |

## Wo was steht

| Datei | Inhalt |
|---|---|
| `Astro/js/kern/vertrag.js` | diese Liste und die Prüfung |
| `Astro/js/daten/station.js` | die Station außen als Daten und die Teile-Liste des Bauplans |
| `Astro/js/daten/raeume.js` | die Station als Daten: Räume, Türen, Fenster, Figuren, Zonen, Schilder, Lichter, Modell-Plätze |
| `Astro/js/kern/baukasten.js` | die 8 Baukasten-Teile, jedes mit eigener Kollisionsform |
| `Astro/js/kern/moebel.js` | die Einrichtung (Möbel), jedes Stück mit eigener Kollisionsform |
| `Astro/js/kern/kollision.js` | Kollisionsformen (Box, Kreis, Kapsel) und das Laufraster |
| `Astro/js/kern/asset.js` | zentraler Modell-Lader mit `normalizeAsset` und Platzhaltern |
| `Astro/js/kern/material.js` | Markenfarben und alle Oberflächen der Station |

## Eigene Modelle einsetzen (.glb)

1. Modell als `.glb` speichern (z. B. aus Meshy oder Tripo), Name = Modell-ID, z. B. `k1.glb`.
2. In den Ordner `Astro/modelle/` legen.
3. In `Astro/js/kern/asset.js` unter `MODELLE` Zielgröße in Metern und die Vorwärtsachse der Datei eintragen.
4. Größe, Richtung und Bodenhöhe stellt der Lader selbst ein. Fehlt die Datei, bleibt das Code-Modell stehen.
5. Materialien, deren Name mit `leucht` beginnt, leuchten; Materialien mit `glas` werden durchsichtig.
