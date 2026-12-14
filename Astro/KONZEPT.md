# Astro räumt auf – Konzept

**Eine Million Teile Weltraumschrott. Ein Kescher. Los geht's.**

Ein 3D-Spiel aus der Ich-Sicht für Windows (eigene Exe, verteilt über „Projekte“) und als App im J.Mainz OS.
Prinzip wie bei Moon Sweepers und Find The Needle: eine absurd große Aufgabe, ein lächerlich kleines Werkzeug am Anfang –
und dann Stück für Stück bessere Werkzeuge, Maschinen und Automatik, bis der ganze Orbit sauber ist.

## Geschichte

Astro (das Maskottchen aus dem J.Mainz OS) hat einen neuen Job: Hausmeister beim **Wertstoffhof Orbit 1**.
Rund um den Planeten treiben **1.000.000 Teile Schrott** – Schrauben, Bleche, Kabelsalat, Solarpanels, alte Raketenstufen.
Die Leitstelle (Funkspruch-Chef **Kowalski**) drückt ihm einen Kescher in die Hand: „Fang einfach mal an.“

## Spielablauf (die Schleife)

1. **Sammeln** – Mit dem Werkzeug Schrott einfangen. Er landet im Rucksack.
2. **Abgeben** – Rucksack voll? Zurück zur Station, durch den Recycler-Ring fliegen. Jedes Teil bringt Sternmünzen (★).
3. **Verbessern** – In der Werkstatt (Taste E) neue Werkzeuge, größerer Rucksack, schnelleres Jetpack.
4. **Automatisieren** – Drohnen sammeln selbstständig, der Recycler wird wertvoller, Sprungtor und Rucksack-Teleporter sparen Wege.
5. **Weiter raus** – Neue Sektoren freischalten, die immer größer und voller werden.

Großer Zähler oben: **„Orbit gereinigt: 0,04 % – 412 von 1.000.000 Teilen“**.

## Werkzeuge (Tasten 1–4)

| Werkzeug | Bedienung | Wirkung |
|---|---|---|
| **Kescher** | Linksklick | Schwung, fängt alles in kurzer Reichweite vor dir |
| **Saugi 3000** (Staubsauger) | Linke Maustaste halten | Saugt Teile in einem Kegel zu dir heran |
| **Traktorstrahl** | Linke Maustaste halten | Lange Reichweite, schmaler Strahl, sehr schnell |
| **Netzgranate** | Rechtsklick | Wurfnetz, fängt alles im Umkreis ein, kurze Abklingzeit |

Jedes Werkzeug hat Ausbaustufen (Reichweite, Stärke, Größe).

## Schrott

Schraube (1 ★), Blechteil (2 ★), Kabelsalat (3 ★), Solarpanel (5 ★), selten **Goldbolzen** (40 ★).
In den äußeren Sektoren treiben **Schrottklumpen**, die mehrere Teile auf einmal zählen.

**Die Nadel im Heuhaufen:** In jedem Sektor versteckt sich genau **ein Sternsplitter** – winzig, schwach leuchtend.
Mit dem Scanner (Taste F) piept es lauter, je näher man kommt. Alle 8 finden ist ein eigener Erfolg.

## Sektoren

| # | Name | Teile |
|---|---|---|
| 1 | Parkbucht am Wertstoffhof | 2.000 |
| 2 | Satelliten-Friedhof | 8.000 |
| 3 | Ring der Schrauben | 20.000 |
| 4 | Kabelsalat-Nebel | 40.000 |
| 5 | Raketenstufen-Allee | 80.000 |
| 6 | Panel-Schwarm | 150.000 |
| 7 | Die Große Wolke | 300.000 |
| 8 | Kern des Chaos | 400.000 |

Ein neuer Sektor kostet Sternmünzen und braucht den vorherigen zu mindestens 50 % sauber.

## Werkstatt (Upgrades)

- **Ausrüstung:** Rucksack (25 → 1.600 Teile), Jetpack-Tempo, Scanner, Rucksack-Teleporter (verkauft automatisch, wenn voll).
- **Werkzeuge:** freischalten und ausbauen.
- **Automatik:** Drohnenhangar, weitere Drohnen, Drohnen-Ladung und -Tempo, Einsatzgebiet wählen.
- **Station:** Recycler-Stufen (mehr ★ pro Teil), Sprungtor (Schnellreise zu jedem freigeschalteten Sektor).

Drohnen arbeiten auch, während das Spiel zu ist (bis zu 8 Stunden).

## Aufträge und Erfolge

Eine Auftragskette führt durch den Anfang („Fang 10 Teile“, „Ab zum Recycler“, „Kauf den Saugi“, „Erste Drohne“ …)
und gibt Bonus-Münzen. Dazu Erfolge für das Game Center (Teile gesammelt, Sektoren sauber, Sternsplitter, Drohnen …).

## Steuerung

| Taste | Aktion |
|---|---|
| Maus | umsehen |
| W A S D | fliegen (in Blickrichtung) |
| Leertaste / Strg | hoch / runter |
| Umschalt | Boost |
| Linke Maustaste | Werkzeug benutzen |
| Rechte Maustaste | Netzgranate |
| 1 – 4 / Mausrad | Werkzeug wechseln |
| E | Werkstatt (an der Station) |
| F | Scanner |
| Esc | Pause |

## Technik

- three.js (WebGL) mit Nachbearbeitung (Glühen, Kantenglättung), Spiegelungen, Schatten und Tonwertkurve wie im Film.
- Drei Ebenen: ferne Szene (Himmel mit Milchstraße, Erde mit echten Satellitenbildern, Wolken, Stadtlichtern und Atmosphäre, Mond, Sonne mit Blendung),
  nahe Szene (Station, Schrott, Drohnen), Werkzeug in der Hand.
- Schrott: echte Formen (Schrauben mit Gewinde, Muttern, Winkel, Bleche, Hüllenteile, Folie, Kabel, Solarpaneele, Satelliten) mit
  Oberflächen aus `tex/erzeugen.py` (Farbe, Normalen, Rauheit/Metall). Detailstufen je Teil: die nächsten Teile fein mit Schatten,
  dann einfacher, alle anderen als schlichte Körper, weit entfernte Sektoren als glitzernde Wolke.
- Läuft im Browser/OS (`/Astro/`) und als Exe (Electron-Hülle, lädt die Spieldateien aus dem Programm, offline spielbar).
- Spielstand im Browser; im OS zusätzlich im Konto (Game Center), damit man auf jedem Gerät weiterspielt.
  Die Exe speichert auf dem PC.
- Sounds werden im Spiel erzeugt (keine Audiodateien).
- Neue Version: Dateien in `Astro/` ändern und `Astro/exe/package.json` hochzählen. GitHub baut die Exe und veröffentlicht `astro-v<version>`,
  „Projekte“ zeigt und installiert sie.
