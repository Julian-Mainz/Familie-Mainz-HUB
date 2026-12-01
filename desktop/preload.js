// Brücke zwischen Website und Programm: Die Website erkennt so, dass sie im Windows-Programm läuft.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('JMDesktop', {
    isDesktop: true,
    info: () => ipcRenderer.invoke('jm:info'),   // Version, Startseite, Hintergrund, Autostart
    show: () => ipcRenderer.send('jm:show')      // Fenster nach vorne holen (z. B. beim Klick auf eine Mitteilung)
});
