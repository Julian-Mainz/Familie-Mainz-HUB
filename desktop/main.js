// J.Mainz OS als Windows-Programm (Electron). Zeigt die Website julian-mainz.de in einem eigenen Fenster –
// Updates des OS und Dashboards kommen also automatisch, das Programm selbst ändert sich selten.
// Extras gegenüber dem Browser: eigenes Fenster mit Symbol, Symbol neben der Uhr, mit Windows starten,
// im Hintergrund weiterlaufen (für Erinnerungen), Vollbild, fremde Links im Standardbrowser.
// Dazu Funktionen am PC selbst (Widgets auf dem Windows-Desktop, Zeiterfassung beim Sperren, Scanner-Ordner …): siehe pc.js.
// Das Programm selbst aktualisiert sich automatisch (wie Windows Update): sucht beim Start und alle 4 Stunden,
// lädt im Hintergrund und installiert beim nächsten Neustart. Quelle: neueste Veröffentlichung auf GitHub (latest.yml).
'use strict';
const { app, BrowserWindow, Menu, Tray, shell, nativeImage, session, dialog, ipcMain, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const pc = require('./pc');

const SITE = 'https://julian-mainz.de';
const START = { os: SITE + '/OS/', dashboard: SITE + '/menu.html' };
// Diese Seiten dürfen im Programm selbst öffnen (Anmeldung bei Spotify/Google, Firebase); alles andere geht in den Standardbrowser
const INSIDE = [/^julian-mainz\.de$/, /^www\.julian-mainz\.de$/, /^accounts\.spotify\.com$/, /^challenge\.spotify\.com$/, /^accounts\.google\.com$/, /\.firebaseapp\.com$/];
const SMOKE = (process.argv.find(a => a.startsWith('--smoke-test=')) || '').split('=')[1] || '';   // für den automatischen Test beim Bauen
const APPTEST = (process.argv.find(a => a.startsWith('--app-test=')) || '').slice(11), APPGAME = (process.argv.find(a => a.startsWith('--app-game=')) || '').slice(11);

app.setAppUserModelId('de.julian-mainz.os');   // nötig für Windows-Mitteilungen
if (!SMOKE && !app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

// ---------- Einstellungen (im Benutzerordner des Programms) ----------
const CFG_FILE = () => path.join(app.getPath('userData'), 'einstellungen.json');
const DEF = { start: 'os', tray: true, fullscreen: false, bounds: null, maximized: true };
let cfg = { ...DEF };
try { cfg = { ...DEF, ...JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8')) }; } catch (e) { /* erster Start */ }
const save = () => { try { fs.mkdirSync(path.dirname(CFG_FILE()), { recursive: true }); fs.writeFileSync(CFG_FILE(), JSON.stringify(cfg, null, 2)); } catch (e) { /* egal */ } };

let win = null, tray = null, quitting = false;
const asset = f => path.join(__dirname, 'build', f);
const inside = u => { try { const x = new URL(u); return x.protocol === 'https:' && INSIDE.some(r => r.test(x.hostname)); } catch (e) { return false; } };
const external = u => { try { const x = new URL(u); if (['https:', 'http:', 'mailto:', 'tel:'].includes(x.protocol)) shell.openExternal(u); } catch (e) { /* egal */ } };

function prefs() {
    return { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, spellcheck: true, backgroundThrottling: false };
}

function createWindow() {
    const b = cfg.bounds || {};
    win = new BrowserWindow({
        width: b.width || 1440, height: b.height || 900, x: b.x, y: b.y, minWidth: 900, minHeight: 600,
        title: 'J.Mainz OS', icon: asset('icon.png'), backgroundColor: '#060a14', show: false, autoHideMenuBar: true,
        fullscreen: !!cfg.fullscreen, webPreferences: prefs()
    });
    win.webContents.setUserAgent(win.webContents.getUserAgent() + ' JMainzDesktop/' + app.getVersion());
    if (cfg.maximized && !cfg.fullscreen) win.maximize();
    win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });

    // Navigation: eigene Seiten bleiben im Fenster, fremde gehen in den Browser
    win.webContents.on('will-navigate', (e, u) => { if (!inside(u) && !u.startsWith('file:')) { e.preventDefault(); external(u); } });
    win.webContents.setWindowOpenHandler(({ url, frameName }) => {
        if (!url || url === 'about:blank' || inside(url)) {   // Druckansichten, Spotify-Fenster, Anmeldungen
            // Aus dem OS herausgelöste Fenster (jmos_…) dunkel wie das OS, Druckansichten weiß
            return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, backgroundColor: /^jmos_/.test(frameName || '') ? '#060a14' : '#ffffff', icon: asset('icon.png'), webPreferences: prefs() } };
        }
        external(url); return { action: 'deny' };
    });
    win.webContents.on('did-create-window', child => {
        child.webContents.setWindowOpenHandler(({ url }) => { if (!url || url === 'about:blank' || inside(url)) return { action: 'allow' }; external(url); return { action: 'deny' }; });
        child.webContents.on('will-navigate', (e, u) => { if (!inside(u) && u !== 'about:blank') { e.preventDefault(); external(u); } });
    });
    // Offline oder Seite nicht erreichbar: eigene Seite mit „Erneut versuchen“
    win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { ziel: url || START[cfg.start] } }); });
    win.webContents.on('page-title-updated', (e, t) => { e.preventDefault(); win.setTitle(t && !/^J\.Mainz OS$/.test(t) ? `${t} – J.Mainz OS` : 'J.Mainz OS'); });

    // Fenstergröße merken; Schließen = in den Hintergrund (Symbol neben der Uhr), wenn eingestellt
    const remember = () => { if (!win || win.isDestroyed() || win.isFullScreen()) return; cfg.maximized = win.isMaximized(); if (!cfg.maximized && !win.isMinimized()) cfg.bounds = win.getBounds(); save(); };
    win.on('resize', remember); win.on('move', remember);
    win.on('enter-full-screen', () => { cfg.fullscreen = true; save(); buildTray(); });
    win.on('leave-full-screen', () => { cfg.fullscreen = false; save(); buildTray(); });
    win.on('close', e => { if (!quitting && cfg.tray && tray && !SMOKE) { e.preventDefault(); win.hide(); } });
    win.on('closed', () => { win = null; if (!quitting && (!cfg.tray || !tray)) app.quit(); });   // Widgets allein halten das Programm nicht offen

    win.loadURL(START[cfg.start] || START.os);
    if (SMOKE) smokeTest();
}

// Tastenkürzel wie im Browser (Menü ist versteckt, Alt zeigt es)
function buildMenu() {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
        { label: 'Programm', submenu: [
            { label: 'OS öffnen', click: () => go('os') }, { label: 'Dashboard öffnen', click: () => go('dashboard') }, { type: 'separator' },
            { label: 'Neu laden', accelerator: 'F5', click: () => win && win.webContents.reload() }, { label: 'Neu laden', accelerator: 'CmdOrCtrl+R', visible: false, click: () => win && win.webContents.reload() },
            { label: 'Ohne Zwischenspeicher neu laden', accelerator: 'CmdOrCtrl+F5', click: () => win && win.webContents.reloadIgnoringCache() },
            { label: 'Zurück', accelerator: 'Alt+Left', click: () => win && win.webContents.navigationHistory.canGoBack() && win.webContents.navigationHistory.goBack() },
            { type: 'separator' }, { label: 'Beenden', accelerator: 'CmdOrCtrl+Q', click: () => { quitting = true; app.quit(); } }] },
        { label: 'Bearbeiten', submenu: [{ role: 'undo', label: 'Rückgängig' }, { role: 'redo', label: 'Wiederholen' }, { type: 'separator' }, { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einfügen' }, { role: 'selectAll', label: 'Alles auswählen' }] },
        { label: 'Ansicht', submenu: [{ role: 'togglefullscreen', label: 'Vollbild', accelerator: 'F11' }, { type: 'separator' }, { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Größer' }, { role: 'zoomOut', label: 'Kleiner' }, { type: 'separator' }, { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge', accelerator: 'CmdOrCtrl+Shift+I' }] }
    ]));
}
function go(where) { if (!win) createWindow(); win.loadURL(START[where]); win.show(); win.focus(); }
function show() { if (!win) return createWindow(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

// Symbol neben der Uhr mit den Einstellungen
function buildTray() {
    if (SMOKE) return;
    if (!tray) { tray = new Tray(nativeImage.createFromPath(asset('tray.png'))); tray.setToolTip('J.Mainz OS'); tray.on('click', show); }
    const auto = app.getLoginItemSettings().openAtLogin;
    tray.setContextMenu(Menu.buildFromTemplate([
        { label: 'J.Mainz OS öffnen', click: show, type: 'normal' }, { type: 'separator' },
        { label: 'Beim Start öffnen', submenu: [
            { label: 'OS', type: 'radio', checked: cfg.start === 'os', click: () => { cfg.start = 'os'; save(); } },
            { label: 'Dashboard', type: 'radio', checked: cfg.start === 'dashboard', click: () => { cfg.start = 'dashboard'; save(); } }] },
        { label: 'Mit Windows starten', type: 'checkbox', checked: auto, click: m => { app.setLoginItemSettings({ openAtLogin: m.checked, args: ['--hidden'] }); } },
        { label: 'Beim Schließen im Hintergrund weiterlaufen (für Erinnerungen)', type: 'checkbox', checked: cfg.tray, click: m => { cfg.tray = m.checked; save(); } },
        { label: 'Vollbild', type: 'checkbox', checked: !!cfg.fullscreen, click: m => { show(); win.setFullScreen(m.checked); } }, { type: 'separator' },
        { label: `Version ${app.getVersion()}`, enabled: false },
        up.state === 'ready' ? { label: `Update auf ${up.next} installieren und neu starten`, click: installUpdate } : { label: 'Nach Updates suchen', enabled: !!updater, click: () => { checkUpdate(); show(); if (win) win.webContents.send('jm:open-update'); } },
        { label: 'Beenden', click: () => { quitting = true; app.quit(); } }
    ]));
}

// Rechte für die Website: Mitteilungen, Zwischenablage, Vollbild erlauben; Kamera/Mikrofon nur nach Rückfrage
function permissions() {
    const ses = session.defaultSession;
    ses.setPermissionRequestHandler((wc, perm, cb, details) => {
        const ok = inside(details.requestingUrl || wc.getURL());
        if (!ok) return cb(false);
        if (['notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'pointerLock', 'idle-detection', 'window-management'].includes(perm)) return cb(true);
        if (perm === 'media') {
            const what = (details.mediaTypes || []).map(t => t === 'video' ? 'Kamera' : 'Mikrofon').join(' und ') || 'Kamera/Mikrofon';
            dialog.showMessageBox(win, { type: 'question', buttons: ['Erlauben', 'Ablehnen'], defaultId: 0, cancelId: 1, title: 'J.Mainz OS', message: `J.Mainz OS möchte ${what} verwenden.` }).then(r => cb(r.response === 0));
            return;
        }
        cb(false);
    });
    // Downloads: wie im Browser mit „Speichern unter“, Ordner Downloads vorgeschlagen
    ses.on('will-download', (e, item) => { if (pc.onDownload(item)) return; item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) }); });
}

// ---------- Updates für das Programm ----------
let updater = null, upTimer = null;
const up = { state: 'idle', current: app.getVersion(), next: '', percent: 0, error: '', checked: 0 };
const busy = () => ['checking', 'downloading', 'ready'].includes(up.state);
function setUp(o) {
    Object.assign(up, o);
    BrowserWindow.getAllWindows().forEach(w => { try { w.webContents.send('jm:update', { ...up }); } catch (e) { /* Fenster zu */ } });
}
function loadUpdater() { try { return require('electron-updater').autoUpdater; } catch (e) { return null; } }
function initUpdater() {
    if (!app.isPackaged) { up.state = 'unavailable'; up.error = 'Nur im installierten Programm.'; return; }
    updater = loadUpdater();
    if (!updater) { up.state = 'unavailable'; up.error = 'Update-Baustein fehlt.'; return; }
    updater.autoDownload = true;              // still im Hintergrund laden
    updater.autoInstallOnAppQuit = true;      // beim Beenden automatisch installieren
    updater.allowDowngrade = false;
    updater.logger = null;
    updater.on('checking-for-update', () => setUp({ state: 'checking', error: '' }));
    updater.on('update-available', i => setUp({ state: 'downloading', next: i.version, percent: 0 }));
    updater.on('update-not-available', () => setUp({ state: 'current', checked: Date.now(), next: '' }));
    updater.on('download-progress', p => setUp({ state: 'downloading', percent: Math.max(0, Math.min(100, Math.round(p.percent || 0))) }));
    updater.on('update-downloaded', i => {
        setUp({ state: 'ready', next: i.version, percent: 100, checked: Date.now() });
        buildTray();
        if (Notification.isSupported()) {
            const n = new Notification({ title: 'Update für J.Mainz OS bereit', body: `Version ${i.version} ist geladen. Klicken zum Neustarten, sonst wird sie beim nächsten Beenden installiert.`, icon: asset('icon.png') });
            n.on('click', installUpdate); n.show();
        }
    });
    updater.on('error', err => setUp({ state: 'error', error: String((err && err.message) || err || 'Unbekannter Fehler').split('\n')[0].slice(0, 160), checked: Date.now() }));
    setTimeout(checkUpdate, 15000);                                  // kurz nach dem Start, damit das Laden der Seite Vorrang hat
    upTimer = setInterval(checkUpdate, 4 * 60 * 60 * 1000);          // danach alle 4 Stunden
}
function checkUpdate() {
    if (!updater || busy()) return { ...up };
    updater.checkForUpdates().catch(err => setUp({ state: 'error', error: String((err && err.message) || err).split('\n')[0].slice(0, 160), checked: Date.now() }));
    return { ...up };
}
function installUpdate() {
    if (!updater || up.state !== 'ready') return;
    quitting = true;
    setImmediate(() => updater.quitAndInstall(true, true));        // still installieren und danach wieder starten
}

// Automatischer Test beim Bauen: Seite laden, Bildschirmfoto speichern, beenden
function smokeTest() {
    const done = async ok => { try { const img = await win.webContents.capturePage(); fs.writeFileSync(SMOKE, img.toPNG()); const yml = fs.existsSync(path.join(process.resourcesPath, 'app-update.yml')); fs.writeFileSync(SMOKE + '.txt', `${ok ? 'OK' : 'FEHLER'} ${win.webContents.getURL()}\nUA: ${win.webContents.getUserAgent()}\nUpdater: ${loadUpdater() ? 'ok' : 'fehlt'} / app-update.yml: ${yml ? 'ok' : 'fehlt'}\n${APPTEST ? (await pc.selfTest(APPTEST, APPGAME)) + '\n' : ''}`); } catch (x) { fs.writeFileSync(SMOKE + '.txt', 'FEHLER ' + x.message); } quitting = true; app.exit(0); };
    win.webContents.once('did-finish-load', () => setTimeout(() => done(true), 6000));
    setTimeout(() => done(false), 45000);
}

ipcMain.handle('jm:info', () => ({ version: app.getVersion(), start: cfg.start, tray: cfg.tray, autostart: app.getLoginItemSettings().openAtLogin }));
ipcMain.on('jm:show', () => show());
ipcMain.handle('jm:update-state', () => ({ ...up }));
ipcMain.handle('jm:update-check', () => checkUpdate());
ipcMain.on('jm:update-install', () => installUpdate());

app.on('second-instance', show);
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => pc.stop());
app.on('window-all-closed', () => { if (!cfg.tray || !tray) app.quit(); });
app.whenReady().then(() => {
    // Beim ersten Start einmal „Mit Windows starten“ anbieten? Nein – bewusst aus, man schaltet es im Symbol neben der Uhr ein.
    permissions(); buildMenu(); createWindow(); buildTray();
    if (!SMOKE) { initUpdater(); pc.init({ cfg, save, getWin: () => win, show, prefs, asset, SITE }); }
});
