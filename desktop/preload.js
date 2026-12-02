// Brücke zwischen Website und Programm: Die Website erkennt so, dass sie im Windows-Programm läuft.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('JMDesktop', {
    isDesktop: true,
    info: () => ipcRenderer.invoke('jm:info'),   // Version, Startseite, Hintergrund, Autostart
    show: () => ipcRenderer.send('jm:show'),     // Fenster nach vorne holen (z. B. beim Klick auf eine Mitteilung)
    // Updates für das Programm (wie Windows Update)
    update: {
        state: () => ipcRenderer.invoke('jm:update-state'),   // { state, current, next, percent, error, checked }
        check: () => ipcRenderer.invoke('jm:update-check'),
        install: () => ipcRenderer.send('jm:update-install'),
        on: cb => { const f = (e, st) => cb(st); ipcRenderer.on('jm:update', f); return () => ipcRenderer.removeListener('jm:update', f); },
        onOpen: cb => { const f = () => cb(); ipcRenderer.on('jm:open-update', f); return () => ipcRenderer.removeListener('jm:open-update', f); }
    }
});
