// js/desktop-pc.js – Website-Teil der PC-Funktionen im Windows-Programm (das Programm-Gegenstück ist desktop/pc.js).
// Läuft nur im Hauptfenster des Programms (OS oder Dashboard). Entscheidet mit den eigenen Daten:
// - Zeiterfassung: PC entsperrt / Programm gestartet → Kommen; lange gesperrt oder über Nacht → Gehen zur Sperrzeit
// - Scanner-Ordner: neue Datei → in „Dokumente → Scanner“ hochladen
// - Medientasten → Spotify, automatische Sicherung (nur im OS), App-Aufrufe aus den Desktop-Widgets
// - Projekte: installierte Programme stündlich auf neue Versionen prüfen und (wenn gewünscht) selbst aktualisieren
(function () {
    'use strict';
    if (window.JMPC) return;
    const D = () => window.JMDesktop && window.JMDesktop.pc;
    let U = null, API = null, started = false, cfg = {};
    const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const TS = () => firebase.firestore.FieldValue.serverTimestamp();
    const allowed = k => typeof can !== 'function' || can(U, k);
    const log = (msg, meta) => { try { logSystemEvent('data', msg, meta || {}); } catch (e) { /* egal */ } };
    const dayName = d => { const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); const n = Math.round((t - x) / 864e5); return n === 0 ? 'heute' : n === 1 ? 'gestern' : x.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' }); };
    function note(title, body, onClick) {
        try { const n = new Notification(title, { body, icon: '/icons/icon-192.png', requireInteraction: !!onClick }); n.onclick = () => { try { n.close(); } catch (e) {} if (window.JMDesktop) JMDesktop.show(); if (onClick) onClick(); }; return n; } catch (e) { return null; }
    }

    // ---------- Zeiterfassung beim Sperren / Entsperren ----------
    const W = () => ({ pause: 60, after: 6, ...((U.userPrefs || {}).work || {}) });
    const workday = d => d.getDay() > 0 && d.getDay() < 6;
    async function active() {
        const d = await db.collection('active_work').doc(U.uid).get(); if (!d.exists) return null;
        const x = d.data(), t = x.startTime, st = t ? (t.toDate ? t.toDate() : new Date((t.seconds || 0) * 1000)) : null;
        return st ? { start: st, pause: x.pauseMinutes } : null;
    }
    async function dayInfo(date) {          // Urlaub, krank, Feiertag … eingetragen? Schon gearbeitet?
        try { const s = await db.collection('worktime').where('owner', '==', U.email).where('date', '==', date).get(), t = s.docs.map(d => d.data().type || 'work');
            return { free: t.some(x => x !== 'work'), worked: t.includes('work') }; } catch (e) { return { free: false, worked: false }; }
    }
    async function stampOut(a, end) {
        if (end <= a.start) end = new Date(a.start.getTime() + 60000);
        const total = Math.max(0, Math.round((end - a.start) / 60000)), pause = Math.min(total, total >= W().after * 60 ? Math.max(0, a.pause ?? W().pause) : 0);
        await db.collection('worktime').add({ type: 'work', date: iso(a.start), start: hm(a.start), end: hm(end), pauseMinutes: pause, netMinutes: total - pause, note: 'Automatisch (PC gesperrt)', owner: U.email, createdAt: TS() });
        await db.collection('active_work').doc(U.uid).delete();
        log('Ausgestempelt (PC gesperrt)', { netMinutes: total - pause, pause });
    }
    async function stampIn(start) {
        await db.collection('active_work').doc(U.uid).set({ startTime: firebase.firestore.Timestamp.fromDate(start), pauseMinutes: W().pause, owner: U.email });
        log('Eingestempelt (PC entsperrt)', { start: hm(start) });
    }
    const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)} Std.${m % 60 ? ' ' + (m % 60) + ' Min.' : ''}` : m + ' Min.';
    async function onBack(ev) {
        if (!allowed('zeit') || cfg.zeit === 'off') return;
        const from = new Date(ev.from), to = new Date(ev.to), gapMin = Math.round((to - from) / 60000), endGap = (cfg.endGapH || 3) * 60, auto = cfg.zeit === 'auto';
        let a = await active();
        // 1) Gehen: lange weg oder über Nacht und die Stempeluhr lief schon vor der Sperre
        if (a && a.start < from && (gapMin >= endGap || iso(from) !== iso(to))) {
            const ref = a;
            if (auto) { await stampOut(ref, from); a = null; note('Ausgestempelt', `Gehen ${dayName(from)} um ${hm(from)} eingetragen (PC war ${fmtDur(gapMin)} gesperrt). Ändern kannst du das in der Zeiterfassung.`); }
            else { note('Ausstempeln?', `Dein PC war seit ${dayName(from)} ${hm(from)} gesperrt (${fmtDur(gapMin)}). Klicken, um Gehen um ${hm(from)} einzutragen.`, async () => { const cur = await active(); if (cur && +cur.start === +ref.start) { await stampOut(cur, from); note('Ausgestempelt', `Gehen um ${hm(from)} eingetragen.`); setTimeout(() => onBack(ev), 1500); } }); return; }   // Kommen erst, wenn Gehen geklärt ist
        }
        // 2) Kommen: Werktag, nicht zu früh/spät, Stempeluhr läuft nicht, kein freier Tag
        const short = gapMin < endGap && iso(from) === iso(to);                     // kurze Pause am selben Tag
        if (a || !workday(to) || to.getHours() < 5 || to.getHours() >= 20 || (short && !ev.start)) return;
        const di = await dayInfo(iso(to)); if (di.free || (short && di.worked)) return;
        if (auto) { await stampIn(to); note('Eingestempelt', `Kommen um ${hm(to)} eingetragen. Ändern kannst du das in der Zeiterfassung.`); }
        else note('Einstempeln?', `Guten Morgen! Klicken, um Kommen um ${hm(to)} einzutragen.`, async () => { if (!(await active())) { await stampIn(to); note('Eingestempelt', `Kommen um ${hm(to)} eingetragen.`); } });
    }

    // ---------- Scanner-Ordner → Dokumente ----------
    const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', txt: 'text/plain', csv: 'text/csv', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet', zip: 'application/zip' };
    const CH = 700000;
    function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
    async function thumb(u8, mime) {
        if (!/^image\/(png|jpeg|webp|gif)$/.test(mime)) return '';
        try { const url = URL.createObjectURL(new Blob([u8], { type: mime })), img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
            const s = 160, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'), r = Math.max(s / img.width, s / img.height); x.drawImage(img, (s - img.width * r) / 2, (s - img.height * r) / 2, img.width * r, img.height * r); URL.revokeObjectURL(url); return c.toDataURL('image/jpeg', .7); } catch (e) { return ''; }
    }
    async function scanFolder() {               // Ordner „Scanner“ in Dokumente anlegen, falls es ihn nicht gibt
        const list = Array.isArray(U.userPrefs && U.userPrefs.docFolders) ? U.userPrefs.docFolders.slice() : [];
        let f = list.find(x => x && x.id === 'scanner'); if (f) return f.id;
        f = { id: 'scanner', name: 'Scanner', parent: '' }; list.push(f);
        await db.collection('users').doc(U.uid).update({ 'userPrefs.docFolders': list }); U.userPrefs = { ...(U.userPrefs || {}), docFolders: list }; return f.id;
    }
    let scanBusy = Promise.resolve();
    function onScan(ev) { scanBusy = scanBusy.then(() => uploadScan(ev)).catch(() => {}); }
    async function uploadScan(ev) {
        const P = D();
        if (!allowed('dokumente')) return P.scanDone(ev.scan, false, 'Keine Berechtigung für Dokumente');
        const f = await P.readScan(ev.scan); if (!f) return;
        let ref = null;
        try {
            const u8 = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data), ext = (f.name.split('.').pop() || '').toLowerCase(), mime = MIME[ext] || '';
            const data = b64(u8), n = Math.ceil(data.length / CH), folder = await scanFolder();
            ref = db.collection('documents').doc();
            await ref.set({ owner: U.email, name: f.name.slice(0, 120), mime, size: u8.length, folder, chunks: n, status: 'uploading', thumb: await thumb(u8, mime), createdAt: TS() });
            for (let i = 0; i < n; i++) await ref.collection('chunks').doc(String(i).padStart(3, '0')).set({ i, data: data.slice(i * CH, (i + 1) * CH) });
            await ref.update({ status: 'ready' });
            await P.scanDone(ev.scan, true);
            log('Dokument aus dem Scanner-Ordner hochgeladen', { groesse: u8.length });
            note('Scan hochgeladen', `„${f.name}“ liegt jetzt in Dokumente → Scanner.`, () => openApp('dokumente'));
        } catch (e) {
            if (ref) { try { const s = await ref.collection('chunks').get(); await Promise.all(s.docs.map(d => d.ref.delete())); await ref.delete(); } catch (x) {} }
            await P.scanDone(ev.scan, false, e.message || 'Fehler');
        }
    }

    // ---------- Medientasten → Spotify ----------
    const spStore = () => { try { return localStorage.getItem('sp_persist') === '1' ? localStorage : sessionStorage; } catch (x) { return sessionStorage; } };
    const spTok = () => { try { return JSON.parse(spStore().getItem('sp_tok') || localStorage.getItem('sp_tok') || sessionStorage.getItem('sp_tok') || 'null'); } catch (x) { return null; } };
    const spCid = () => (U.userPrefs && U.userPrefs.spotify && U.userPrefs.spotify.clientId) || (() => { try { return localStorage.getItem('sp_client_id') || ''; } catch (x) { return ''; } })();
    async function sp(p, method) {
        if (window.JMOS_SP) return JMOS_SP(p, method);
        let t = spTok(); if (!t || !t.access) throw new Error('Nicht mit Spotify verbunden');
        if (Date.now() > t.exp - 60000 && t.refresh) {
            const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: spCid() }) });
            if (!r.ok) throw new Error('Spotify-Anmeldung abgelaufen'); const j = await r.json(); t = { access: j.access_token, refresh: j.refresh_token || t.refresh, exp: Date.now() + j.expires_in * 1000, scope: j.scope || t.scope || '' };
            try { spStore().setItem('sp_tok', JSON.stringify(t)); } catch (x) {}
        }
        const r = await fetch('https://api.spotify.com/v1' + p, { method: method || 'GET', headers: { Authorization: 'Bearer ' + t.access } });
        if (r.status === 204 || r.status === 202) return null; if (!r.ok) throw new Error('Spotify antwortet nicht (' + r.status + ')'); return r.json().catch(() => null);
    }
    let mediaBusy = false;
    async function onMedia(k) {
        if (mediaBusy || !allowed('spotify')) return; mediaBusy = true;
        try {
            if (k === 'pp') { const st = await sp('/me/player'); await sp(st && st.is_playing ? '/me/player/pause' : '/me/player/play', 'PUT'); }
            else await sp(k === 'next' ? '/me/player/next' : '/me/player/previous', 'POST');
        } catch (e) { note('Spotify', e.message === 'Nicht mit Spotify verbunden' ? 'Für die Medientasten einmal in der App „Spotify“ verbinden.' : e.message); }
        mediaBusy = false;
    }

    // ---------- Automatische Sicherung (nur im OS: braucht die App „Speicher & Sicherung“) ----------
    let backupRunning = false;
    async function maybeBackup(force) {
        if (backupRunning || !cfg.backupDir || !window.JMOS_LAZY) return false;
        if (!force && Date.now() - (cfg.lastBackup || 0) < (cfg.backupEvery || 7) * 864e5) return false;
        backupRunning = true;
        try {
            const m = await JMOS_LAZY.need('speicher'); if (!m.autoBackup) throw new Error('Sicherung nicht verfügbar');
            const r = await m.autoBackup(), u = URL.createObjectURL(r.blob), a = document.createElement('a');
            a.href = u; a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);   // das Programm legt sie direkt in den Sicherungsordner
            return true;
        } catch (e) { note('Automatische Sicherung', 'Hat nicht geklappt: ' + (e.message || e) + '. Nächster Versuch in einer Stunde.'); return false; }
        finally { backupRunning = false; }
    }

    // ---------- Apps öffnen (aus Widgets) ----------
    const PAGE = { dokumente: '/dokumente.html', zeiterfassung: '/zeiterfassung.html', haushalt: '/haushalt.html', gewohnheiten: '/gewohnheiten.html', projekte: '/projekte.html', finanzen: '/finanzen.html', spotify: '/spotify.html', messenger: '/messenger.html', menu: '/menu.html' };
    function openApp(id, opts) {
        if (API && API.openApp) return API.openApp(id, opts || {});
        if (window.JMOS && JMOS.openApp) return JMOS.openApp(id, opts || {});
        location.href = PAGE[id] || '/OS/';
    }

    async function start(user, api) {
        if (started || !D()) return; U = user; API = api || null;
        let role = 'other'; try { role = await D().role(); } catch (e) { return; }
        if (role !== 'main') return;
        started = true;
        cfg = await D().config() || {};
        D().onConfig(c => { cfg = c || cfg; });
        D().onEvent(() => drain());
        D().onMedia(onMedia);
        D().onOpen(o => openApp(o.id, o.opts));
        D().onBackup(r => { if (r && r.ok) { cfg.lastBackup = r.at; } });
        await drain();
        setTimeout(() => maybeBackup(false), 60000); setInterval(() => maybeBackup(false), 60 * 60000);
        if (D().apps) { setTimeout(appUpdates, 90000); setInterval(appUpdates, 60 * 60000); }
    }

    // ---------- Projekte: automatische Updates der installierten Programme ----------
    let appRun = false;
    async function appUpdates() {
        if (appRun || !allowed('projekte')) return; appRun = true;
        try {
            const st = (await D().apps.status()) || {}; if (!Object.keys(st).length) return;
            if (!window.PRJ) await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = (window.assetUrl || (x => x))('/js/projekte.js'); s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
            const done = await PRJ.autoUpdate(db, U, (t, b) => note(t, b, () => openApp('projekte')));
            if (done.length) log('Programme automatisch aktualisiert', { programme: done.join(', ') });
        } catch (e) { console.warn('Projekte-Update', e); } finally { appRun = false; }
    }
    const seen = new Set();
    async function drain() { const q = await D().events(); for (const ev of q || []) { if (seen.has(ev.id)) continue; seen.add(ev.id); await handle(ev); } }
    async function handle(ev) {
        try {
            cfg = await D().config() || cfg;
            if (ev.type === 'back') await onBack(ev);
            else if (ev.type === 'scan') onScan(ev);
        } catch (e) { console.warn('PC-Ereignis', e); }
    }
    window.JMPC = { start, backupNow: () => maybeBackup(true), appUpdates, config: () => cfg, _test: { onBack, setCfg: c => { cfg = c; } } };
})();
