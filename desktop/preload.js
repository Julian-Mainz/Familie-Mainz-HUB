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
    },
    // Funktionen am PC (siehe desktop/pc.js): nur für julian-mainz.de, alles pro PC eingestellt
    pc: (() => {
        const I = (ch, ...a) => ipcRenderer.invoke(ch, ...a), L = ch => cb => { const f = (e, d) => cb(d); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };
        return {
            role: () => I('jm:pc-role'),                              // 'main' (Hauptfenster), 'widget' oder 'other'
            config: () => I('jm:pc-config'), set: p => I('jm:pc-set', p), pick: kind => I('jm:pc-pick', kind), openFolder: kind => I('jm:pc-open-folder', kind),
            events: () => I('jm:pc-events'), onEvent: L('jm:pc-event'),
            readScan: id => I('jm:pc-scan-read', id), scanDone: (id, ok, msg) => I('jm:pc-scan-done', id, !!ok, String(msg || '').slice(0, 200)),
            stats: () => I('jm:pc-stats'),
            widgetAdd: o => I('jm:pc-widget-add', o), widgetRemove: id => I('jm:pc-widget-remove', id), widgetSet: (id, p) => I('jm:pc-widget-set', id, p),
            widgetInfo: () => I('jm:pc-widget-info'), widgetSize: (w, h) => I('jm:pc-widget-size', w, h), widgetMenu: () => I('jm:pc-widget-menu'), onWidget: L('jm:pc-widget'),
            openApp: (id, opts) => I('jm:pc-open-app', id, opts), onOpen: L('jm:pc-open'),
            onMedia: L('jm:pc-media'), onBackup: L('jm:pc-backup'), onConfig: L('jm:pc-config'),
            // Projekte: Programme installieren/aktualisieren/starten (Antworten { ok, data | error })
            apps: { status: () => I('jm:pc-apps'), install: o => I('jm:pc-app-install', o), remove: id => I('jm:pc-app-remove', id), start: id => I('jm:pc-app-start', id),
                folder: id => I('jm:pc-app-folder', id), setAuto: (id, v) => I('jm:pc-app-auto', id, !!v), running: id => I('jm:pc-app-running', id), onProgress: L('jm:pc-app-progress') }
        };
    })()
});
