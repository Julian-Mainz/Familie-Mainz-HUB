// Astro räumt auf – Windows-Programm (Electron-Hülle). Lädt das Spiel aus den mitgelieferten Dateien (app/) über app://astro/,
// damit es ohne Internet läuft. Spielstand und Einstellungen liegen im Benutzerordner von Windows (AppData\Roaming\Astro räumt auf).
// Kurztest beim Bauen: --smoke-test=<datei.png> startet das Spiel, wartet bis es läuft, macht ein Bildschirmfoto und schreibt <datei.png>.txt.
'use strict';
const { app, BrowserWindow, protocol, net, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
const SMOKE = (process.argv.find(a => a.startsWith('--smoke-test=')) || '').slice(13);

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (!SMOKE && !app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('disable-renderer-backgrounding');
if (SMOKE) { app.commandLine.appendSwitch('enable-unsafe-swiftshader'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); }   // Testrechner beim Bauen haben keine Grafikkarte
app.commandLine.appendSwitch('force_high_performance_gpu');

let win = null;
function create() {
    win = new BrowserWindow({
        width: 1600, height: 900, minWidth: 960, minHeight: 600, backgroundColor: '#05060f', title: 'Astro räumt auf', show: false, autoHideMenuBar: true,
        icon: path.join(__dirname, 'app', 'icon.png'),
        webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false },
    });
    Menu.setApplicationMenu(null);
    win.webContents.setUserAgent(win.webContents.getUserAgent() + ' JMainzAstro/' + app.getVersion());
    win.once('ready-to-show', () => { if (!SMOKE) { win.maximize(); win.show(); } });
    // F11 = Vollbild (das Spiel selbst kennt F11 nur im Browser)
    win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    // Links nach draußen im Browser öffnen, keine neuen Fenster
    win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://astro/')) e.preventDefault(); });
    win.loadURL('app://astro/index.html');
    win.on('closed', () => { win = null; });
    if (SMOKE) smoke();
}
async function smoke() {
    const out = [], done = code => { try { fs.writeFileSync(SMOKE + '.txt', out.join('\n') + '\n'); } catch (e) { /* egal */ } app.exit(code); };
    const t = setTimeout(() => { out.push('FEHLER: Zeitüberschreitung'); done(1); }, 80000);
    try {
        win.webContents.on('console-message', (e, level, msg) => { if (level >= 3) out.push('Konsole: ' + msg); });
        await new Promise(r => win.webContents.once('did-finish-load', r));
        const ready = await win.webContents.executeJavaScript('new Promise(r => { const t0 = Date.now(); (function w() { if (window.__astroReady) r(true); else if (Date.now() - t0 > 60000) r(false); else setTimeout(w, 200); })(); })');
        const gl = await win.webContents.executeJavaScript('(() => { try { const g = window.ASTRO && ASTRO.renderer && ASTRO.renderer.getContext(); return g ? (g.getParameter(g.VERSION) || "ok") : "kein WebGL"; } catch (e) { return "Fehler " + e.message; } })()');
        const err = await win.webContents.executeJavaScript('(document.getElementById("err") && !document.getElementById("err").hidden) ? document.getElementById("err").textContent : ""');
        // einmal „Spielen“ drücken und ein paar Sekunden simulieren
        const play = await win.webContents.executeJavaScript('(() => { document.getElementById("b-play").click(); ASTRO.paused = false; ASTRO.player.locked = true; ASTRO.step(2); return ASTRO.state ? "ok" : "kein Spielstand"; })()');
        // alle Stylesheets da und das HUD sichtbar? Ohne hud.css liegt es hinter dem Spielbild (fehlte in 1.58 bis 1.65)
        const css = await win.webContents.executeJavaScript(`(() => { const da = [...document.styleSheets].map(s => s.href), weg = [...document.querySelectorAll('link[rel=stylesheet]')].filter(l => !da.includes(l.href)).map(l => l.getAttribute('href')), h = document.getElementById('hud'), c = getComputedStyle(h);
            return weg.length ? 'fehlt ' + weg.join(', ') : h.hidden || c.display === 'none' || c.position !== 'fixed' ? 'HUD nicht sichtbar' : 'ok'; })()`);
        await new Promise(r => setTimeout(r, 1500));
        const img = await win.webContents.capturePage(); fs.writeFileSync(SMOKE, img.toPNG());
        out.push(`${ready && !err && play === 'ok' && css === 'ok' ? 'OK' : 'FEHLER'} geladen=${ready} HUD=${css} WebGL=${gl} Spiel=${play} Version=${app.getVersion()}${err ? ' Fehlermeldung=' + err : ''}`);
        clearTimeout(t); done(ready && !err && play === 'ok' && css === 'ok' ? 0 : 1);
    } catch (e) { out.push('FEHLER: ' + e.message); clearTimeout(t); done(1); }
}
app.whenReady().then(() => {
    protocol.handle('app', req => {
        const u = new URL(req.url); let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
        const file = path.normalize(path.join(ROOT, rel));
        if (!file.startsWith(ROOT + path.sep)) return new Response('Nicht erlaubt', { status: 403 });
        return net.fetch(pathToFileURL(file).toString());
    });
    create();
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
