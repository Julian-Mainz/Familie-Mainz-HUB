# J.Mainz OS für Windows

Kleines Programm (Electron), das julian-mainz.de in einem eigenen Fenster öffnet – ohne Browser.
Das OS und das Dashboard selbst kommen weiter von der Website, Updates sind also sofort da.

- Bauen: automatisch über GitHub Actions (`.github/workflows/desktop.yml`) auf Windows.
  Auf main entsteht automatisch die Veröffentlichung `desktop-v<Version>` mit `JMainz-OS-Setup.exe`;
  für eine neue Programmversion die Version in `package.json` erhöhen.
- Lokal testen (Windows mit Node.js): `npm install` und `npm start`.
- Symbol neben der Uhr: Startseite (OS/Dashboard), mit Windows starten, im Hintergrund weiterlaufen, Vollbild.
