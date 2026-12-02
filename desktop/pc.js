// desktop/pc.js – Funktionen, die nur das Windows-Programm kann (nicht der Browser):
// Widgets auf dem echten Windows-Desktop, Sperren/Entsperren für die Zeiterfassung, Scanner-Ordner, Ablage-Ordner für
// Stundenzettel und Sicherungen, Medientasten für Spotify, echte PC-Werte für den Task-Manager.
// Die Entscheidungen mit Daten (einstempeln, hochladen, sichern) trifft die Website (js/desktop-pc.js), hier passiert nur,
// was die Website nicht selbst kann. Alles ist pro PC eingestellt (einstellungen.json) und einzeln abschaltbar.
'use strict';
const { app, BrowserWindow, ipcMain, powerMonitor, globalShortcut, dialog, shell, Notification, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

const DEF = {
    zeit: 'off', endGapH: 3,                      // Zeiterfassung: aus / ask (nachfragen) / auto; ab so vielen Stunden Sperre = Feierabend
    scanDir: '',                                  // Scanner-Ordner (leer = aus)
    saveDir: '', saveAll: false,                  // Ablage für Stundenzettel und Exporte (leer = wie im Browser fragen)
    backupDir: '', backupEvery: 7, backupKeep: 8, lastBackup: 0,
    media: false,                                 // Medientasten steuern Spotify (nur wenn die Spotify-App nicht läuft)
    widgets: [],                                  // [{ id, type, size, w, h, x, y, top }]
    away: 0, seen: 0, queue: []                   // intern: seit wann gesperrt, letztes Lebenszeichen, Ereignisse für die Website
};
const OWN = /^(www\.)?julian-mainz\.de$/;
const SCAN_OK = /\.(pdf|png|jpe?g|webp|gif|txt|csv|docx?|xlsx?|pptx?|odt|ods|zip)$/i, SCAN_MAX = 3 * 1024 * 1024;

let C = null, ctx = null;                          // C = cfg.pc, ctx = { cfg, save, getWin, show, prefs, asset, SITE }
const widgets = new Map();                         // id -> BrowserWindow
const scans = new Map();                           // id -> { file, name, size }
let scanWatch = null, scanTimer = null, mediaOn = false, spotifyRunning = false, cpuPrev = null;

const own = e => { try { return OWN.test(new URL(e.senderFrame ? e.senderFrame.url : e.sender.getURL()).hostname); } catch (x) { return false; } };
const isMain = e => { const w = ctx.getWin(); return !!w && !w.isDestroyed() && e.sender === w.webContents; };
const store = () => ctx.save();
const notify = (title, body, onClick) => { if (!Notification.isSupported()) return; const n = new Notification({ title, body, icon: ctx.asset('icon.png') }); if (onClick) n.on('click', onClick); n.show(); };
const pub = () => ({ zeit: C.zeit, endGapH: C.endGapH, scanDir: C.scanDir, saveDir: C.saveDir, saveAll: C.saveAll, backupDir: C.backupDir, backupEvery: C.backupEvery, backupKeep: C.backupKeep, lastBackup: C.lastBackup, media: C.media, spotifyApp: spotifyRunning, widgets: C.widgets.map(w => ({ ...w })) });
const sendMain = (ch, data) => { const w = ctx.getWin(); if (w && !w.isDestroyed()) w.webContents.send(ch, data); };
function uniquePath(dir, name) {
    const safe = String(name || 'Datei').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').slice(0, 150) || 'Datei', ext = path.extname(safe), base = safe.slice(0, safe.length - ext.length);
    let p = path.join(dir, safe), k = 1; while (fs.existsSync(p)) p = path.join(dir, `${base} (${++k})${ext}`); return p;
}

// ---------- Sperren / Entsperren (für die Zeiterfassung) ----------
function push(ev) {
    ev.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    C.queue = [...(C.queue || []), ev].slice(-30); store(); sendMain('jm:pc-event', ev);
}
function away() { if (!C.away) { C.away = Date.now(); store(); } }
function back(start) {
    const from = C.away || (start ? C.seen : 0), now = Date.now(); C.away = 0; C.seen = now; store();
    if (C.zeit !== 'off' && from && now - from > 2 * 60000) push({ type: 'back', from, to: now, start: !!start });
}
function wirePower() {
    powerMonitor.on('lock-screen', away); powerMonitor.on('suspend', away);
    powerMonitor.on('unlock-screen', () => back(false)); powerMonitor.on('resume', () => { if (!isLocked()) back(false); });
    back(true);                                                                  // Programmstart: Lücke seit dem letzten Lebenszeichen
    setInterval(() => { if (!C.away && !isLocked()) { C.seen = Date.now(); store(); } }, 60000);
}
const isLocked = () => { try { return typeof powerMonitor.isScreenLocked === 'function' ? powerMonitor.isScreenLocked() : false; } catch (x) { return false; } };

// ---------- Scanner-Ordner ----------
function stopScan() { if (scanWatch) { try { scanWatch.close(); } catch (x) {} scanWatch = null; } clearInterval(scanTimer); scanTimer = null; }
function startScan() {
    stopScan(); if (!C.scanDir || !fs.existsSync(C.scanDir)) return;
    const look = () => {
        let list = []; try { list = fs.readdirSync(C.scanDir, { withFileTypes: true }).filter(d => d.isFile()).map(d => d.name); } catch (x) { return; }
        list.forEach(name => {
            const file = path.join(C.scanDir, name);
            if ([...scans.values()].some(s => s.file === file) || name.startsWith('~$') || name.startsWith('.')) return;
            let st; try { st = fs.statSync(file); } catch (x) { return; }
            if (Date.now() - st.mtimeMs < 4000) return;                         // Scanner schreibt noch
            if (!SCAN_OK.test(name)) return;
            if (st.size > SCAN_MAX || !st.size) { moveScan(file, 'Nicht hochgeladen'); notify('Scanner-Ordner', `„${name}“ ist ${st.size ? 'größer als 3 MB' : 'leer'} und wurde nicht hochgeladen.`); return; }
            const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            scans.set(id, { file, name, size: st.size });
            push({ type: 'scan', scan: id, name, size: st.size });
        });
    };
    try { scanWatch = fs.watch(C.scanDir, () => setTimeout(look, 4500)); } catch (x) { /* Ordner weg */ }
    scanTimer = setInterval(look, 30000); setTimeout(look, 8000);
}
function moveScan(file, sub) {
    try { const dir = path.join(path.dirname(file), sub); fs.mkdirSync(dir, { recursive: true }); fs.renameSync(file, uniquePath(dir, path.basename(file))); } catch (x) { /* liegen lassen */ }
}

// ---------- Downloads in feste Ordner (Stundenzettel, Sicherungen) ----------
function onDownload(item) {
    const name = item.getFilename();
    let dir = '', kind = '';
    if (/^JMainz-Sicherung_.*\.zip$/i.test(name) && C.backupDir) { dir = C.backupDir; kind = 'backup'; }
    else if (C.saveDir && (C.saveAll || /stundenzettel|arbeitszeit|urlaub/i.test(name))) { dir = C.saveDir; kind = 'save'; }
    if (!dir) return false;
    try { fs.mkdirSync(dir, { recursive: true }); } catch (x) { return false; }
    const target = uniquePath(dir, name); item.setSavePath(target);
    item.once('done', (e, state) => {
        if (state !== 'completed') { if (kind === 'backup') sendMain('jm:pc-backup', { ok: false, error: 'Speichern abgebrochen' }); return; }
        if (kind === 'backup') {
            C.lastBackup = Date.now(); store(); rotateBackups(); sendMain('jm:pc-backup', { ok: true, file: target, at: C.lastBackup });
            notify('Sicherung gespeichert', `${path.basename(target)} liegt in ${dir}.`, () => shell.showItemInFolder(target));
        } else notify('Gespeichert', `${path.basename(target)} liegt in ${dir}. Klicken zum Anzeigen.`, () => shell.showItemInFolder(target));
    });
    return true;
}
function rotateBackups() {
    try {
        const files = fs.readdirSync(C.backupDir).filter(f => /^JMainz-Sicherung_.*\.zip$/i.test(f)).map(f => ({ f, t: fs.statSync(path.join(C.backupDir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
        files.slice(Math.max(1, C.backupKeep || 8)).forEach(x => { try { fs.unlinkSync(path.join(C.backupDir, x.f)); } catch (e) {} });
    } catch (x) { /* egal */ }
}

// ---------- Medientasten ----------
function checkSpotify() {
    if (process.platform !== 'win32') return applyMedia();
    execFile('tasklist', ['/FI', 'IMAGENAME eq Spotify.exe', '/NH'], { windowsHide: true }, (err, out) => { spotifyRunning = !err && /spotify\.exe/i.test(out || ''); applyMedia(); });
}
function applyMedia() {
    const want = !!C.media && !spotifyRunning;                                  // läuft die Spotify-App, gehören die Tasten ihr
    if (want === mediaOn) return;
    const keys = { MediaPlayPause: 'pp', MediaNextTrack: 'next', MediaPreviousTrack: 'prev' };
    if (want) { Object.entries(keys).forEach(([k, v]) => { try { globalShortcut.register(k, () => sendMain('jm:pc-media', v)); } catch (x) {} }); mediaOn = true; }
    else { Object.keys(keys).forEach(k => { try { globalShortcut.unregister(k); } catch (x) {} }); mediaOn = false; }
}

// ---------- PC-Werte ----------
function stats() {
    const cpus = os.cpus(), t = cpus.reduce((a, c) => { const x = c.times; a.idle += x.idle; a.all += x.user + x.nice + x.sys + x.idle + x.irq; return a; }, { idle: 0, all: 0 });
    let cpu = 0; if (cpuPrev) { const di = t.idle - cpuPrev.idle, da = t.all - cpuPrev.all; cpu = da > 0 ? Math.round((1 - di / da) * 100) : 0; } cpuPrev = t;
    let disk = null; try { const root = path.parse(app.getPath('home')).root, s = fs.statfsSync(root); disk = { root, total: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch (x) { /* ältere Node-Version */ }
    let proc = 0; try { proc = app.getAppMetrics().reduce((a, m) => a + (m.memory ? m.memory.workingSetSize * 1024 : 0), 0); } catch (x) {}
    return { cpu: Math.max(0, Math.min(100, cpu)), cores: cpus.length, model: (cpus[0] && cpus[0].model || '').replace(/\s+/g, ' ').trim(), memTotal: os.totalmem(), memFree: os.freemem(),
        uptime: os.uptime(), osName: `${os.version ? os.version() : os.type()} (${os.release()})`, arch: os.arch(), disk, appMem: proc, appVersion: app.getVersion() };
}

// ---------- Widgets auf dem Windows-Desktop ----------
function clampToScreen(w) {
    const a = screen.getDisplayMatching({ x: w.x || 0, y: w.y || 0, width: w.w, height: w.h }).workArea;
    w.x = Math.max(a.x, Math.min(a.x + a.width - w.w, w.x ?? a.x + a.width - w.w - 24)); w.y = Math.max(a.y, Math.min(a.y + a.height - w.h, w.y ?? a.y + 24));
}
function openWidget(w) {
    if (widgets.has(w.id)) return;
    clampToScreen(w);
    const b = new BrowserWindow({ x: w.x, y: w.y, width: w.w, height: w.h, frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
        skipTaskbar: true, alwaysOnTop: !!w.top, show: false, hasShadow: false, title: 'J.Mainz Widget', icon: ctx.asset('icon.png'), webPreferences: ctx.prefs() });
    b.setMenu(null);
    b.webContents.setUserAgent(b.webContents.getUserAgent() + ' JMainzDesktop/' + app.getVersion());
    b.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    b.webContents.on('will-navigate', e => e.preventDefault());
    b.once('ready-to-show', () => b.showInactive());
    let t = null; b.on('move', () => { clearTimeout(t); t = setTimeout(() => { if (b.isDestroyed()) return; const [x, y] = b.getPosition(); Object.assign(w, { x, y }); store(); }, 400); });
    b.on('closed', () => widgets.delete(w.id));
    b.loadURL(`${ctx.SITE}/OS/widget.html?id=${encodeURIComponent(w.id)}`);
    widgets.set(w.id, b);
}
function closeWidget(id) { const b = widgets.get(id); if (b && !b.isDestroyed()) b.destroy(); widgets.delete(id); }
const widgetOf = e => C.widgets.find(w => { const b = widgets.get(w.id); return b && !b.isDestroyed() && b.webContents === e.sender; });
function widgetMenu(w) {
    const b = widgets.get(w.id); const set = p => { Object.assign(w, p); store(); };
    Menu.buildFromTemplate([
        ...['s', 'm', 'l'].map(s => ({ label: { s: 'Klein', m: 'Mittel', l: 'Groß' }[s], type: 'radio', checked: w.size === s, click: () => { set({ size: s }); if (b) b.webContents.send('jm:pc-widget', { ...w }); } })),
        { type: 'separator' },
        { label: 'Immer im Vordergrund', type: 'checkbox', checked: !!w.top, click: m => { set({ top: m.checked }); if (b) b.setAlwaysOnTop(m.checked); } },
        { label: 'J.Mainz OS öffnen', click: () => ctx.show() },
        { type: 'separator' },
        { label: 'Widget entfernen', click: () => { C.widgets = C.widgets.filter(x => x.id !== w.id); store(); closeWidget(w.id); sendMain('jm:pc-config', pub()); } }
    ]).popup({ window: b });
}

// ---------- Ordner wählen ----------
async function pick(kind) {
    const title = { scanDir: 'Scanner-Ordner wählen', saveDir: 'Ablage-Ordner für Stundenzettel und Exporte wählen', backupDir: 'Ordner für Sicherungen wählen' }[kind];
    if (!title) return null;
    const r = await dialog.showOpenDialog(ctx.getWin() || undefined, { title, defaultPath: C[kind] || app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    C[kind] = r.filePaths[0]; store(); if (kind === 'scanDir') startScan(); return pub();
}

function wireIpc() {
    const h = (ch, fn) => ipcMain.handle(ch, (e, ...a) => (own(e) ? fn(e, ...a) : null));
    h('jm:pc-config', () => pub());
    h('jm:pc-set', (e, p) => {
        const ok = { zeit: v => ['off', 'ask', 'auto'].includes(v), endGapH: v => v >= 1 && v <= 12, saveAll: v => typeof v === 'boolean', backupEvery: v => v >= 1 && v <= 60, backupKeep: v => v >= 1 && v <= 50, media: v => typeof v === 'boolean', scanDir: v => v === '', saveDir: v => v === '', backupDir: v => v === '' };
        Object.keys(p || {}).forEach(k => { if (ok[k] && ok[k](p[k])) C[k] = p[k]; });   // Ordner nur über den Auswahldialog setzen, hier nur leeren
        store(); if ('scanDir' in (p || {})) startScan(); if ('media' in (p || {})) checkSpotify();
        return pub();
    });
    h('jm:pc-pick', (e, kind) => pick(kind));
    h('jm:pc-open-folder', (e, kind) => { const d = C[kind]; if (d && fs.existsSync(d)) shell.openPath(d); return !!d; });
    h('jm:pc-events', e => { if (!isMain(e)) return []; const q = C.queue || []; C.queue = []; store(); return q; });
    h('jm:pc-scan-read', (e, id) => { const s = scans.get(id); if (!s) return null; try { return { name: s.name, size: s.size, data: fs.readFileSync(s.file) }; } catch (x) { scans.delete(id); return null; } });
    h('jm:pc-scan-done', (e, id, ok, msg) => {
        const s = scans.get(id); if (!s) return false; scans.delete(id);
        moveScan(s.file, ok ? 'Hochgeladen' : 'Nicht hochgeladen');
        if (!ok) notify('Scanner-Ordner', `„${s.name}“ konnte nicht hochgeladen werden${msg ? ': ' + msg : ''}.`);
        return true;
    });
    h('jm:pc-stats', () => stats());
    h('jm:pc-widget-add', (e, o) => {
        if (!o || typeof o.type !== 'string' || !/^[a-z]{2,20}$/.test(o.type)) return null;
        const w = { id: 'w' + Date.now().toString(36), type: o.type, size: ['s', 'm', 'l'].includes(o.size) ? o.size : 'm', w: Math.min(800, Math.max(160, o.w | 0)), h: Math.min(800, Math.max(100, o.h | 0)), top: false };
        C.widgets = [...C.widgets, w].slice(-12); store(); openWidget(w); return pub();
    });
    h('jm:pc-widget-remove', (e, id) => { C.widgets = C.widgets.filter(w => w.id !== id); store(); closeWidget(id); return pub(); });
    h('jm:pc-widget-set', (e, id, p) => { const w = C.widgets.find(x => x.id === id); if (!w || !p) return pub(); if (typeof p.top === 'boolean') { w.top = p.top; const b = widgets.get(id); if (b) b.setAlwaysOnTop(p.top); } store(); return pub(); });
    h('jm:pc-widget-info', e => { const w = widgetOf(e); return w ? { ...w } : null; });
    h('jm:pc-widget-size', (e, wd, ht) => { const w = widgetOf(e); if (!w) return false; w.w = Math.min(800, Math.max(160, wd | 0)); w.h = Math.min(800, Math.max(100, ht | 0)); const b = widgets.get(w.id); clampToScreen(w); b.setBounds({ x: w.x, y: w.y, width: w.w, height: w.h }); store(); return true; });
    h('jm:pc-widget-menu', e => { const w = widgetOf(e); if (w) widgetMenu(w); return !!w; });
    h('jm:pc-open-app', (e, id, opts) => { ctx.show(); sendMain('jm:pc-open', { id: String(id || ''), opts: opts && typeof opts === 'object' ? JSON.parse(JSON.stringify(opts)) : {} }); return true; });
    h('jm:pc-role', e => (isMain(e) ? 'main' : widgetOf(e) ? 'widget' : 'other'));
}

module.exports = {
    init(c) {
        ctx = c; C = c.cfg.pc = { ...DEF, ...(c.cfg.pc || {}) };
        if (!Array.isArray(C.widgets)) C.widgets = [];
        wireIpc(); wirePower(); startScan(); checkSpotify(); setInterval(checkSpotify, 15000);
        C.widgets.forEach(openWidget);
    },
    onDownload: item => (C ? onDownload(item) : false),
    stop() { stopScan(); try { globalShortcut.unregisterAll(); } catch (x) {} },
    DEF
};
