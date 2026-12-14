# Projekte

Jeder Unterordner ist ein Programm für den Bereich „Projekte“ im Dashboard und im J.Mainz OS.
Beim Hochladen auf `main` macht GitHub daraus automatisch eine Veröffentlichung `<ordner>-v<version>`.

## Neue Version hochladen (im Browser auf github.com)

1. Ordner öffnen, z. B. `projekte/cockpit`.
2. **Add file → Upload files**: die neue ZIP-Datei hineinziehen (gleicher Name ersetzt die alte).
3. `version.txt` anklicken → Stift → neue Nummer eintragen (z. B. `1.1.0`).
4. Optional `neu.md`: was neu ist (erscheint unter „Was ist neu“).
5. **Commit changes**. Nach etwa einer Minute ist die Version im Dashboard und OS sichtbar;
   im Windows-Programm wird sie bei „Automatisch aktualisieren“ von selbst installiert.

## Dateien im Ordner

- `version.txt` – Versionsnummer (Pflicht)
- `*.zip` oder `*.exe` – das Programm (Pflicht)
- `name.txt` – Anzeigename der Veröffentlichung (optional)
- `neu.md` – „Was ist neu“ (optional)
- `Vorschau.png` – Vorschaubild auf der Karte (optional)

## Aufbau der ZIP-Datei

- Das Programm (`.exe`) liegt im ZIP, gern in einem Unterordner.
- Ein Ordner mit „Plugin“ im Namen und einer DLL darin (z. B. `ETS2-Plugin`; mit „ATS“ im Namen für American Truck Simulator) wird beim Installieren über das Windows-Programm
  in `…\Euro Truck Simulator 2\bin\win_x64\plugins` kopiert.

Welche Personen ein Programm sehen, stellt man im Dashboard unter „Projekte“ ein (nur Admins).
