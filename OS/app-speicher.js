// OS/app-speicher.js – Speicher & Sicherung: Wie viel Platz belegen meine Daten (geschätzt wie Firestore rechnet)? Papierkorb, alte Versionen
// und große Dateien aufräumen. Alle eigenen Daten als ZIP sichern (Dateien im Original, Einträge als JSON, Chats als Text) und später fehlende
// Einträge daraus wiederherstellen – auch in ein neues Konto. Nur eigene Daten; was die Firestore-Regeln nicht erlauben, wird übersprungen.
(function () {
    'use strict';
    const { esc, modal, toast, errMsg } = OAK;
    let API = null, U = null;
    const FILE_QUOTA = 100 * 1024 * 1024, PROJECT = 1024 ** 3, CH = 700000, FORMAT = 'jmainz-sicherung';
    const AREAS = [
        ['dateien', 'Dateien', 'fa-folder', '#38bdf8', 'Explorer: Dateien, Ordner, Versionen, Vorlagen, Papierkorb'],
        ['rechnungen', 'Rechnungen', 'fa-file-invoice', '#facc15', 'Rechnungen mit angehängter Datei'],
        ['lohn', 'Lohnabrechnungen', 'fa-file-invoice-dollar', '#fb923c', 'Lohnabrechnungen mit Datei'],
        ['finanzen', 'Finanzen', 'fa-coins', '#fbbf24', 'Buchungen, Fixkosten, Sparziele, Schulden, Budgets'],
        ['zeit', 'Zeiterfassung', 'fa-business-time', '#34d399', 'Arbeitszeiten, Urlaub, Stundenzettel-Vorlage'],
        ['kalender', 'Kalender', 'fa-calendar-days', '#22d3ee', 'Eigene Termine mit Anhängen, eigene Kalender'],
        ['kontakte', 'Kontakte', 'fa-address-book', '#8b5cf6', 'Eigene Kontakte'],
        ['notizen', 'Pinnwand & Aufgaben', 'fa-note-sticky', '#f472b6', 'Eigene Notizen und Aufgaben'],
        ['tresor', 'Passwort-Safe', 'fa-shield-halved', '#fb7185', 'Verschlüsselt – nur mit deinem Master-Passwort lesbar'],
        ['vertraege', 'Verträge', 'fa-file-signature', '#e879f9', 'Verträge & Fristen'],
        ['haushalt', 'Haushalt', 'fa-house-chimney', '#a3e635', 'Vorrat, Einkauf, Rezepte, Essensplan, Medikamente, Haushaltsplan, Geräte, Fahrzeug, Zähler'],
        ['gewohnheiten', 'Gewohnheiten', 'fa-seedling', '#fb923c', 'Gewohnheiten mit allen Einträgen'],
        ['messenger', 'Messenger', 'fa-comments', '#60a5fa', 'Deine Nachrichten und Bilder in Chats (nur Sicherung, nicht wiederherstellbar)'],
        ['profil', 'Profil & Einstellungen', 'fa-user-gear', '#a78bfa', 'Profil, Einstellungen, OS-Hintergrundbild'],
        ['spiele', 'Spielstände', 'fa-gamepad', '#4ade80', 'Gespeicherte Spiele'],
    ];
    const A = Object.fromEntries(AREAS.map(a => [a[0], { id: a[0], name: a[1], icon: a[2], c: a[3], desc: a[4] }]));

    // ---------- Größe wie Firestore sie zählt (ungefähr; Indizes kommen noch dazu) ----------
    const te = new TextEncoder(), sb = s => te.encode(String(s)).length;
    const isTs = v => !!v && typeof v === 'object' && (typeof v.toMillis === 'function' || (typeof v.seconds === 'number' && Object.keys(v).every(k => ['seconds', 'nanoseconds', 'toMillis', 'toDate'].includes(k))));
    function vsize(v) {
        if (v == null) return 1; if (typeof v === 'string') return sb(v) + 1; if (typeof v === 'number') return 8; if (typeof v === 'boolean') return 1;
        if (Array.isArray(v)) return v.reduce((s, x) => s + vsize(x), 0);
        if (typeof v === 'object') { if (isTs(v)) return 8; return Object.keys(v).reduce((s, k) => s + sb(k) + 1 + vsize(v[k]), 0); }
        return 8;
    }
    const dsize = (path, data) => path.split('/').reduce((s, x) => s + sb(x) + 1, 0) + 16 + vsize(data) + 32;
    const chunkBytes = (size, n) => Math.ceil((size || 0) / 3) * 4 + (n || 1) * 64;                   // Base64 in Teilen zu 700.000 Zeichen
    const fmt = b => b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : b < 1073741824 ? `${(b / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB` : `${(b / 1073741824).toLocaleString('de-DE', { maximumFractionDigits: 2 })} GB`;
    const tsMs = v => v ? (typeof v.toMillis === 'function' ? v.toMillis() : typeof v.seconds === 'number' ? v.seconds * 1000 : typeof v === 'number' ? v : Date.parse(v) || 0) : 0;
    // ---------- Daten <-> JSON (Zeitstempel bleiben Zeitstempel) ----------
    function ser(v) {
        if (v == null || typeof v !== 'object') return v;
        if (isTs(v)) return { __ts: [Math.floor(tsMs(v) / 1000), typeof v.nanoseconds === 'number' ? v.nanoseconds : (tsMs(v) % 1000) * 1e6] };
        if (Array.isArray(v)) return v.map(ser);
        if (typeof v.path === 'string' && typeof v.collection === 'function') return { __ref: v.path };
        const o = {}; Object.keys(v).forEach(k => { if (typeof v[k] !== 'function') o[k] = ser(v[k]); }); return o;
    }
    function des(v, map) {
        if (typeof v === 'string') return map(v);
        if (v == null || typeof v !== 'object') return v;
        if (Array.isArray(v)) return v.map(x => des(x, map));
        if (Array.isArray(v.__ts) && Object.keys(v).length === 1) { const T = firebase.firestore.Timestamp, m = v.__ts[0] * 1000 + Math.floor((v.__ts[1] || 0) / 1e6); return T.fromMillis ? T.fromMillis(m) : T.fromDate(new Date(m)); }
        if (typeof v.__ref === 'string' && Object.keys(v).length === 1) return db.doc(map(v.__ref, true));
        const o = {}; Object.keys(v).forEach(k => { o[k] = des(v[k], map); }); return o;
    }
    const b64of = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const u8of = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
    const safe = s => String(s || 'Datei').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/^\.+/, '_').slice(0, 120) || 'Datei';
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

    // ---------- Eigene Daten einlesen (nur Kopfdaten, Dateiinhalte erst beim Sichern) ----------
    async function scan(onStep) {
        const E = U.email, me = U.uid, out = {}, q = (c, f, v) => db.collection(c).where(f, '==', v).get();
        const take = (id, list) => { const a = out[id] || (out[id] = { docs: [], bytes: 0, err: '' }); list.forEach(d => { a.docs.push(d); a.bytes += d.bytes; }); };
        const fromSnap = (s, col, extra) => s.docs.map(d => { const data = d.data(), path = `${col}/${d.id}`; return { path, id: d.id, col, data, bytes: dsize(path, data) + (extra ? extra(data) : 0) }; });
        const single = async (col, id) => { try { const d = await db.collection(col).doc(id).get(); if (!d.exists) return []; const data = d.data(), path = `${col}/${id}`; return [{ path, id, col, data, bytes: dsize(path, data) }]; } catch (x) { return []; } };
        const run = async (id, fn) => { onStep && onStep(A[id].name); try { await fn(); } catch (x) { const a = out[id] || (out[id] = { docs: [], bytes: 0 }); a.err = /permission|insufficient/i.test(x.code || x.message || '') ? 'Kein Zugriff' : (x.message || 'Fehler'); } };
        await run('dateien', async () => take('dateien', fromSnap(await q('documents', 'owner', E), 'documents', d => chunkBytes(d.size, d.chunks))));
        if (can(U, 'fin_rechnungen')) await run('rechnungen', async () => take('rechnungen', fromSnap(await q('invoices', 'owner', E), 'invoices', d => d.fileChunks ? chunkBytes(d.fileSize, d.fileChunks) : 0)));
        if (can(U, 'fin_lohn')) await run('lohn', async () => take('lohn', fromSnap(await q('payslips', 'owner', E), 'payslips')));
        await run('finanzen', async () => { for (const c of ['finance_transactions', 'finance_goals', 'finance_debts', 'fixed_costs'].filter(c => c === 'finance_transactions' || can(U, c === 'fixed_costs' ? 'fin_fix' : 'fin_sparen'))) take('finanzen', fromSnap(await q(c, 'owner', E), c)); take('finanzen', await single('finance_settings', me)); });
        await run('zeit', async () => { take('zeit', fromSnap(await q('worktime', 'owner', E), 'worktime')); take('zeit', await single('timesheet_tpl', me)); });
        await run('kalender', async () => {
            const evs = fromSnap(await q('events', 'owner', E), 'events'); take('kalender', evs);
            for (let i = 0; i < evs.length; i += 20) await Promise.all(evs.slice(i, i + 20).map(async ev => { try { const s = await db.collection('events').doc(ev.id).collection('files').get(); take('kalender', s.docs.map(d => { const data = d.data(), path = `events/${ev.id}/files/${d.id}`; return { path, id: d.id, col: 'events/files', parent: ev.id, data, bytes: dsize(path, data) + chunkBytes(data.size, data.parts) }; })); } catch (x) { /* keine Anhänge lesbar */ } }));
            take('kalender', fromSnap(await q('calendars', 'owner', me), 'calendars'));
        });
        await run('kontakte', async () => take('kontakte', fromSnap(await q('contacts', 'owner', E), 'contacts')));
        await run('notizen', async () => { let ok = 0, err = null; for (const c of ['notes', 'todos']) { try { take('notizen', fromSnap(await q(c, 'owner', E), c)); ok++; } catch (x) { err = x; } } if (!ok && err) throw err; });
        await run('tresor', async () => take('tresor', fromSnap(await q('vault', 'owner', E), 'vault')));
        if (can(U, 'fin_vertraege')) await run('vertraege', async () => take('vertraege', fromSnap(await q('contracts', 'owner', E), 'contracts')));
        await run('gewohnheiten', async () => { if (typeof can !== 'function' || can(U, 'gewohnheiten')) take('gewohnheiten', fromSnap(await q('habits', 'owner', E), 'habits')); });
        await run('haushalt', async () => { const ok = k => typeof can !== 'function' || (can(U, 'haushalt') && can(U, k));   // nur Reiter, die freigegeben sind
            for (const [c, k] of [['hh_items', 'hh_vorrat'], ['hh_shop', 'hh_einkauf'], ['hh_meds', 'hh_medis'], ['hh_chores', 'hh_plan'], ['hh_devices', 'hh_geraete'], ['hh_meters', 'hh_zaehler'], ['hh_recipes', 'hh_rezepte'], ['hh_meals', 'hh_essen'], ['hh_vehicles', 'hh_fahrzeug']]) if (ok(k)) take('haushalt', fromSnap(await q(c, 'owner', E), c)); });
        await run('messenger', async () => {
            const chats = await db.collection('chats').where('members', 'array-contains', me).get(); take('messenger', fromSnap(chats, 'chats').map(c => ({ ...c, bytes: 0 })));
            for (const c of chats.docs) { try { const s = await c.ref.collection('messages').where('from', '==', me).get(); take('messenger', s.docs.map(d => { const data = d.data(), path = `chats/${c.id}/messages/${d.id}`; return { path, id: d.id, col: 'chats/messages', parent: c.id, data, bytes: dsize(path, data), own: true }; })); } catch (x) {} }
        });
        await run('profil', async () => { take('profil', await single('users', me)); for (const k of ['os', 'messenger']) { try { const d = await db.collection('users').doc(me).collection('meta').doc(k).get(); if (d.exists) { const data = d.data(), path = `users/${me}/meta/${k}`; take('profil', [{ path, id: k, col: 'users/meta', parent: me, data, bytes: dsize(path, data) }]); } } catch (x) {} } });
        await run('spiele', async () => { take('spiele', await single('gamesaves', me)); for (const c of ['ballon_scores', 'ballon_maps']) { try { take('spiele', fromSnap(await q(c, 'uid', me), c)); } catch (x) {} } });
        out.at = Date.now(); return out;
    }

    // Kern der Sicherung: gewählte Bereiche als ZIP. Auch für die automatische Sicherung im Windows-Programm (autoBackup).
    async function makeBackup(S, picked, withFiles, onProg) {
        const docsOf = (id, f) => ((S && S[id] && S[id].docs) || []).filter(f || (() => true));
        const entries = [], used = new Set(), uniq = p => { let n = p, k = 1; const dot = p.lastIndexOf('.'), slash = p.lastIndexOf('/'); while (used.has(n.toLowerCase())) n = dot > slash ? `${p.slice(0, dot)} (${++k})${p.slice(dot)}` : `${p} (${++k})`; used.add(n.toLowerCase()); return n; };
        const add = (name, data) => entries.push([uniq(name), data]);
        const manifest = { format: FORMAT, version: 1, createdAt: new Date().toISOString(), app: 'J.Mainz OS', user: { uid: U.uid, email: U.email, name: [U.firstName, U.lastName].filter(Boolean).join(' ') || U.name || '' }, areas: {} };
        const folderPath = (() => { const fs = (U.userPrefs && U.userPrefs.docFolders) || [], by = Object.fromEntries(fs.map(f => [f.id, f])); return id => { const p = []; let f = by[id], i = 0; while (f && i++ < 20) { p.unshift(safe(f.name)); f = by[f.parent]; } return p.join('/'); }; })();
        const chunksOf = async ref => { const s = await ref.collection('chunks').get(); return s.docs.map(d => d.data()).sort((a, b) => (a.i || 0) - (b.i || 0)).map(c => c.data || '').join(''); };
        let fileList = []; picked.forEach(id => docsOf(id).forEach(d => { if (withFiles && ((d.col === 'documents' && d.data.chunks) || (d.col === 'invoices' && d.data.fileChunks) || d.col === 'events/files')) fileList.push(d); }));
        const totalSteps = picked.length + fileList.length; let step = 0;
        const tick = t => onProg(++step / Math.max(1, totalSteps), t);
        for (const id of picked) {
            const docs = docsOf(id), out = [];
            for (const d of docs) {
                const rec = { path: d.path, data: ser(d.data) };
                if (d.col === 'payslips' && typeof d.data.fileData === 'string' && d.data.fileData.startsWith('data:')) { const m = /^data:([^;,]*)[^,]*,(.*)$/s.exec(d.data.fileData); if (m) { const ext = (d.data.fileName || '').split('.').pop() || 'pdf', p = `Lohnabrechnungen/${safe(`Lohnabrechnung_${d.data.month || d.id}.${/^[a-z0-9]{2,4}$/i.test(ext) ? ext : 'pdf'}`)}`; const name = uniq(p); entries.push([name, u8of(m[2])]); rec.data.fileData = { __file: name, __mime: m[1] || 'application/pdf' }; } }
                if (withFiles && fileList.includes(d)) {
                    tick(`Lade ${d.data.name || d.data.fileName || 'Datei'} …`);
                    try {
                        const ref = d.col === 'events/files' ? db.collection('events').doc(d.parent).collection('files').doc(d.id) : db.collection(d.col).doc(d.id);
                        const b64 = await chunksOf(ref); if (b64) {
                            const nm = safe(d.data.name || d.data.fileName || (d.col === 'invoices' ? `Rechnung_${d.data.vendor || ''}_${d.data.date || d.id}.${/pdf/.test(d.data.fileMime || '') ? 'pdf' : 'jpg'}` : d.id));
                            const dir = d.col === 'invoices' ? 'Rechnungen' : d.col === 'events/files' ? `Termine/${safe((docsOf('kalender', e => e.col === 'events' && e.id === d.parent)[0] || { data: {} }).data.title || d.parent)}` : d.data.deletedAt ? 'Dateien/_Papierkorb' : d.data.status === 'version' ? 'Dateien/_Versionen' : d.data.status === 'template' ? 'Dateien/_Vorlagen' : ['Dateien', folderPath(d.data.folder)].filter(Boolean).join('/');
                            const name = uniq(`${dir}/${nm}`); entries.push([name, u8of(b64)]); rec.file = name;
                        }
                    } catch (x) { rec.fileError = x.message || 'nicht lesbar'; }
                }
                out.push(rec);
            }
            if (id === 'messenger') await chatExport(docsOf, out, add);
            add(`daten/${id}.json`, JSON.stringify(out, null, 1)); manifest.areas[id] = { count: out.length }; tick(`${A[id].name} gesichert`);
        }
        add('sicherung.json', JSON.stringify(manifest, null, 2));
        add('LIESMICH.txt', [`Sicherung aus dem J.Mainz OS vom ${new Date().toLocaleString('de-DE')}`, `Konto: ${U.email}`, '', 'Inhalt:', '- Dateien/, Rechnungen/, Lohnabrechnungen/, Termine/: deine Dateien im Original', '- Messenger/: deine Chats als Text', '- daten/: alle Einträge als JSON (für die Wiederherstellung)', '',
            'Wiederherstellen: J.Mainz OS → Speicher & Sicherung → Sicherung → Wiederherstellen.', 'Es werden nur fehlende Einträge zurückgeholt, vorhandene bleiben unverändert.', 'Der Passwort-Safe bleibt verschlüsselt und ist nur mit deinem Master-Passwort lesbar.'].join('\r\n'));
        onProg(1, 'ZIP-Datei wird gepackt …');
        return JMZIP.zip(entries);
    }
    function markBackup() {
        U.userPrefs = U.userPrefs || {}; U.userPrefs.speicher = { ...(U.userPrefs.speicher || {}), lastBackup: Date.now() };
        db.collection('users').doc(U.uid).update({ 'userPrefs.speicher.lastBackup': Date.now() }).catch(() => {});
    }
    // Automatisch (Windows-Programm): alles mit Dateien, ohne Fenster
    async function autoBackup() {
        const S = await scan(), picked = AREAS.map(a => a[0]).filter(id => S[id] && S[id].docs.length && !S[id].err);
        const blob = await makeBackup(S, picked, true, () => {}); markBackup();
        return { blob, name: `JMainz-Sicherung_${today()}.zip` };
    }
    // Messenger: alle Nachrichten der eigenen Chats als lesbarer Text (und JSON)
    async function chatExport(docsOf, out, add) {
        const names = {}; try { const dir = await db.collection('directory').get(); dir.docs.forEach(d => { names[d.id] = (d.data() || {}).name || ''; }); } catch (x) {}
        for (const c of docsOf('messenger', d => d.col === 'chats')) {
            let msgs = []; try { const s = await db.collection('chats').doc(c.id).collection('messages').orderBy('createdAt', 'asc').get(); msgs = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (x) { continue; }
            const others = (c.data.members || []).filter(m => m !== U.uid), title = safe(c.data.title || others.map(m => names[m] || 'Unbekannt').join(', ') || 'Chat');
            const lines = [`Chat: ${title}`, `Exportiert am ${new Date().toLocaleString('de-DE')}`, ''];
            msgs.forEach((m, i) => { const t = tsMs(m.createdAt), who = m.from === U.uid ? 'Ich' : names[m.from] || 'Unbekannt';
                let line = `[${t ? new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '?'}] ${who}: ${m.deleted ? '(gelöscht)' : m.text || ''}`;
                if (typeof m.image === 'string' && m.image.startsWith('data:image/')) { const mm = /^data:image\/(\w+)[^,]*,(.*)$/s.exec(m.image); if (mm) { const p = `Messenger/${title}/Bild_${i + 1}.${mm[1] === 'jpeg' ? 'jpg' : mm[1]}`; add(p, u8of(mm[2])); line += ` [Bild: ${p.split('/').pop()}]`; } }
                if (m.file && m.file.name) line += ` [Datei: ${m.file.name}]`;
                lines.push(line); });
            add(`Messenger/${title}.txt`, lines.join('\r\n'));
            out.push({ path: `chats/${c.id}/messages`, export: true, data: ser(msgs.map(m => ({ ...m, image: m.image ? '(Bild im Ordner Messenger)' : undefined }))) });
        }
    }

    function ui(body, win) {
        let S = null, tab = 'uebersicht', busy = false, restoreZip = null, browser = null, lastResult = '';
        const P = U.userPrefs || {}, last = () => ((U.userPrefs || {}).speicher || {}).lastBackup || 0;
        body.innerHTML = `<div class="oa oa-sk" style="--m:#34d399;--mr:52,211,153"><div class="oa-h"><span class="oa-ico"><i class="fa-solid fa-hard-drive"></i></span><div><h2>Speicher &amp; Sicherung</h2><small class="sk-sub">Wird berechnet …</small></div><span class="oa-sp"></span>
                <div class="oa-tabs" role="tablist"><button type="button" data-tab="uebersicht" class="on">Übersicht</button><button type="button" data-tab="aufraeumen">Aufräumen</button><button type="button" data-tab="sicherung">Sicherung</button></div>
                <button type="button" class="mx-ib" data-a="rescan" title="Neu berechnen" aria-label="Neu berechnen"><i class="fa-solid fa-rotate"></i></button></div>
            <div class="oa-b sk-b"><p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i><span class="sk-step">Deine Daten werden gezählt …</span></p></div></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), main = $('.sk-b');
        void P;
        async function rescan() {
            if (busy) return; busy = true; root.classList.add('busy');
            if (!S) main.innerHTML = '<p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i><span class="sk-step">Deine Daten werden gezählt …</span></p>';
            try { S = await scan(n => { const el = $('.sk-step'); if (el) el.textContent = `Zähle: ${n} …`; }); } catch (x) { main.innerHTML = `<p class="oa-empty">${esc(errMsg(x))}</p>`; busy = false; return; }
            try { browser = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (x) { browser = null; }
            busy = false; root.classList.remove('busy'); render();
        }
        const total = () => AREAS.reduce((s, [id]) => s + ((S[id] && S[id].bytes) || 0), 0);
        const docsOf = (id, f) => ((S && S[id] && S[id].docs) || []).filter(f || (() => true));
        const files = () => docsOf('dateien');
        const filesUsed = () => files().reduce((s, d) => s + (d.data.size || 0), 0);
        function sub() {
            const l = last(), dd = l ? Math.floor((Date.now() - l) / 864e5) : null;
            $('.sk-sub').textContent = `${S ? 'ca. ' + fmt(total()) + ' belegt · ' : ''}${l ? `letzte Sicherung ${dd === 0 ? 'heute' : dd === 1 ? 'gestern' : `vor ${dd} Tagen`}` : 'noch keine Sicherung'}`;
        }
        function render() {
            if (!S) return; sub(); body.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
            if (tab === 'uebersicht') overview(); else if (tab === 'aufraeumen') cleanup(); else backupView();
        }
        // ---------- Übersicht ----------
        function overview() {
            const tot = total(), rows = AREAS.map(([id]) => ({ ...A[id], s: S[id] || { docs: [], bytes: 0 } })).filter(r => r.s.docs.length || r.s.err), max = Math.max(1, ...rows.map(r => r.s.bytes));
            const used = filesUsed(), l = last(), dd = l ? Math.floor((Date.now() - l) / 864e5) : null;
            main.innerHTML = `${!l || dd > 30 ? `<div class="sk-remind"><i class="fa-solid fa-life-ring"></i><span><b>${l ? `Deine letzte Sicherung ist ${dd} Tage her.` : 'Du hast noch keine Sicherung.'}</b>Eine Sicherung als ZIP auf deinem Rechner schützt deine Daten, falls mal etwas verloren geht.</span><button type="button" class="btn pri" data-tab="sicherung"><i class="fa-solid fa-download"></i>Jetzt sichern</button></div>` : ''}
                <div class="sk-top"><section class="oa-card sk-hero"><small>Deine Daten belegen ungefähr</small><b>${fmt(tot)}</b>
                    <div class="sk-stack">${rows.filter(r => r.s.bytes).map(r => `<i style="width:${Math.max(.6, r.s.bytes / Math.max(1, tot) * 100)}%;background:${r.c}" title="${esc(r.name)}: ${fmt(r.s.bytes)}"></i>`).join('')}</div>
                    <div class="sk-leg">${rows.filter(r => r.s.bytes).sort((a, b) => b.s.bytes - a.s.bytes).slice(0, 6).map(r => `<span><i style="background:${r.c}"></i>${esc(r.name)}</span>`).join('')}</div>
                    <p class="oa-note">Im Gratis-Plan von Firebase gibt es für alle Mitglieder zusammen 1 GB Datenbank. Deine Daten sind davon etwa ${(tot / PROJECT * 100).toLocaleString('de-DE', { maximumFractionDigits: tot / PROJECT < .01 ? 2 : 1 })} %.</p></section>
                  <section class="oa-card sk-q"><h3><i class="fa-solid fa-folder"></i>Dateien im Explorer</h3><b>${fmt(used)} <small>von 100 MB</small></b><div class="oa-bar"><i style="width:${Math.min(100, used / FILE_QUOTA * 100)}%;background:${used / FILE_QUOTA > .9 ? '#f87171' : used / FILE_QUOTA > .7 ? '#fbbf24' : 'var(--m)'}"></i></div>
                    <p class="oa-note">${files().length} Einträge inklusive Papierkorb (${fmt(sumSize(trash()))}) und älterer Versionen (${fmt(sumSize(versions()))}).${trash().length || versions().length ? ' <button type="button" class="sk-link" data-tab="aufraeumen">Aufräumen</button>' : ''}</p>
                    ${browser && browser.usage ? `<h3 style="margin-top:14px"><i class="fa-solid fa-laptop"></i>In diesem Browser</h3><p class="oa-note" style="margin:0">Zwischengespeichert: ${fmt(browser.usage)} – das ist nur eine Kopie für schnelleres Laden.</p>` : ''}</section></div>
                <section class="oa-card"><h3><i class="fa-solid fa-chart-simple"></i>Nach Bereichen</h3><div class="sk-areas">${rows.sort((a, b) => b.s.bytes - a.s.bytes).map(r => `<div class="sk-area"><span class="sk-ai" style="--c:${r.c}"><i class="fa-solid ${r.icon}"></i></span><span class="sk-an"><b>${esc(r.name)}</b><small>${r.s.err ? esc(r.s.err) : `${r.s.docs.length.toLocaleString('de-DE')} ${r.s.docs.length === 1 ? 'Eintrag' : 'Einträge'}`}</small></span>
                    <span class="sk-ab"><i style="width:${r.s.bytes / max * 100}%;background:${r.c}"></i></span><span class="sk-as">${r.s.err ? '–' : fmt(r.s.bytes)}</span></div>`).join('') || '<p class="oa-empty">Noch keine Daten.</p>'}</div>
                    <p class="oa-note">Geschätzt nach der Berechnung von Firestore (Inhalt plus Verwaltungsdaten). Dateien zählen etwa ein Drittel größer, weil sie als Text gespeichert werden.</p></section>`;
        }
        const sumSize = l => l.reduce((s, d) => s + (d.bytes || 0), 0);
        const trash = () => files().filter(d => d.data.deletedAt);
        const versions = () => files().filter(d => d.data.status === 'version');
        const broken = () => files().filter(d => d.data.status === 'uploading' && Date.now() - tsMs(d.data.createdAt) > 3600e3);
        // ---------- Aufräumen ----------
        function cleanup() {
            const t = trash(), v = versions(), br = broken();
            const big = [...files().filter(d => d.data.status === 'ready' && !d.data.deletedAt).map(d => ({ key: 'up:' + d.id, id: d.id, kind: 'datei', name: d.data.name, size: d.data.size || 0, bytes: d.bytes, icon: 'fa-file', del: true })),
                ...docsOf('rechnungen', d => d.data.fileChunks).map(d => ({ key: 'rech:' + d.id, name: `Rechnung ${d.data.vendor || ''} ${d.data.date || ''}`.trim(), size: d.data.fileSize || 0, bytes: d.bytes, icon: 'fa-file-invoice', where: 'Finanzen' })),
                ...docsOf('lohn', d => d.data.fileData).map(d => ({ key: 'lohn:' + d.id, name: `Lohnabrechnung ${d.data.month || ''}`, size: Math.round((d.data.fileData.length - d.data.fileData.indexOf(',') - 1) * .75), bytes: d.bytes, icon: 'fa-file-invoice-dollar', where: 'Finanzen' })),
                ...docsOf('kalender', d => d.col === 'events/files').map(d => ({ name: d.data.name, size: d.data.size || 0, bytes: d.bytes, icon: 'fa-paperclip', where: 'Kalender' }))]
                .sort((a, b) => b.bytes - a.bytes).slice(0, 15);
            const card = (icon, title, list, text, act, label) => `<section class="oa-card sk-clean"><span class="sk-ci"><i class="fa-solid ${icon}"></i></span><div><h3>${title}</h3><p>${list.length ? `${list.length} ${list.length === 1 ? 'Datei' : 'Dateien'} · ${fmt(sumSize(list))}` : 'Nichts zu tun'}</p><small>${text}</small></div>${list.length ? `<button type="button" class="btn bad" data-clean="${act}"><i class="fa-solid fa-trash-can"></i>${label}</button>` : '<i class="fa-solid fa-circle-check sk-ok"></i>'}</section>`;
            main.innerHTML = `<div class="sk-cleans">${card('fa-trash-can', 'Papierkorb', t, 'Gelöschte Dateien aus dem Explorer. Sie belegen weiter Platz, bis der Papierkorb geleert wird (sonst nach 30 Tagen).', 'trash', 'Papierkorb leeren')}
                ${card('fa-clock-rotate-left', 'Ältere Versionen', v, 'Writer, Tabellen und Co. heben beim Speichern bis zu 5 frühere Stände auf.', 'versions', 'Versionen löschen')}
                ${br.length ? card('fa-triangle-exclamation', 'Abgebrochene Uploads', br, 'Dateien, deren Hochladen nicht fertig wurde. Sie sind nicht benutzbar.', 'broken', 'Entfernen') : ''}</div>
                <section class="oa-card"><h3><i class="fa-solid fa-weight-hanging"></i>Größte Dateien</h3>${big.length ? `<div class="sk-big">${big.map((f, i) => `<div class="sk-bf"><i class="fa-solid ${f.icon}"></i><span><b>${esc(f.name || 'Datei')}</b><small>${fmt(f.size)}${f.where ? ' · ' + f.where : ''}</small></span>
                    ${f.key ? `<button type="button" class="mx-ib" data-dl="${i}" title="Herunterladen" aria-label="Herunterladen"><i class="fa-solid fa-download"></i></button>` : ''}${f.del ? `<button type="button" class="mx-ib bad" data-del="${i}" title="Endgültig löschen" aria-label="Endgültig löschen"><i class="fa-solid fa-trash-can"></i></button>` : ''}</div>`).join('')}</div>` : '<p class="oa-empty">Keine Dateien.</p>'}
                    <p class="oa-note">Rechnungen, Lohnabrechnungen und Termin-Anhänge löschst du in Finanzen bzw. im Kalender.</p></section>
                ${S.messenger && S.messenger.bytes > 2 * 1048576 ? `<p class="oa-note">Messenger: Deine Nachrichten belegen ${fmt(S.messenger.bytes)}. Nachrichten werden nach 90 Tagen automatisch gelöscht.</p>` : ''}`;
            main._big = big;
        }
        async function delDoc(id) {
            const ref = db.collection('documents').doc(id), sn = await ref.collection('chunks').get();
            for (let i = 0; i < sn.docs.length; i += 400) { const b = db.batch(); sn.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
            await ref.delete();
        }
        async function clean(kind) {
            const list = kind === 'trash' ? trash() : kind === 'versions' ? versions() : broken();
            const ids = new Set(list.map(d => d.id)); if (kind === 'trash') versions().filter(v => ids.has(v.data.verOf)).forEach(v => ids.add(v.id));
            if (!(await uiConfirm(`${ids.size} ${ids.size === 1 ? 'Datei' : 'Dateien'} (${fmt(sumSize(files().filter(d => ids.has(d.id))))}) endgültig löschen? Das lässt sich nicht rückgängig machen.`, { danger: true, ok: 'Endgültig löschen', title: 'Aufräumen' }))) return;
            let ok = 0, bad = 0; for (const id of ids) { try { await delDoc(id); ok++; } catch (x) { bad++; } }
            toast(root, `${ok} gelöscht${bad ? `, ${bad} nicht möglich` : ''}.`, !!bad); if (window.JMOS_SOUND) JMOS_SOUND.play('trash'); await rescan();
        }

        // ---------- Sicherung ----------
        function backupView() {
            const rows = AREAS.map(([id]) => ({ ...A[id], s: S[id] || { docs: [], bytes: 0 } }));
            const fileBytes = files().reduce((s, d) => s + (d.data.size || 0), 0) + docsOf('rechnungen').reduce((s, d) => s + (d.data.fileSize || 0), 0) + docsOf('kalender', d => d.col === 'events/files').reduce((s, d) => s + (d.data.size || 0), 0);
            main.innerHTML = `<div class="sk-two"><section class="oa-card sk-bk"><h3><i class="fa-solid fa-box-archive"></i>Sicherung erstellen</h3><p class="oa-note" style="margin:0 0 12px">Alle ausgewählten Daten als eine ZIP-Datei auf deinen Rechner. Dateien liegen darin im Original, Chats als lesbarer Text.</p>
                    <div class="sk-pick">${rows.map(r => { const n = r.s.docs.length, dis = !n || !!r.s.err; return `<label class="sk-pk${dis ? ' off' : ''}"><input type="checkbox" name="a" value="${r.id}"${dis ? ' disabled' : ' checked'}><span class="sk-ai" style="--c:${r.c}"><i class="fa-solid ${r.icon}"></i></span><span><b>${esc(r.name)}</b><small>${r.s.err ? esc(r.s.err) : n ? `${n.toLocaleString('de-DE')} ${n === 1 ? 'Eintrag' : 'Einträge'}` : 'leer'}</small></span></label>`; }).join('')}</div>
                    <label class="sk-files"><input type="checkbox" name="files" checked><span><b>Dateien einschließen</b><small>${fmt(fileBytes)} – Explorer, Rechnungs- und Termin-Anhänge</small></span></label>
                    <div class="sk-prog" hidden><div class="oa-bar"><i style="width:0"></i></div><small></small></div>
                    <div class="oa-acts"><button type="button" class="btn pri" data-a="backup"><i class="fa-solid fa-download"></i>Sicherung herunterladen</button></div></section>
                  <section class="oa-card sk-rs"><h3><i class="fa-solid fa-clock-rotate-left"></i>Wiederherstellen</h3><p class="oa-note" style="margin:0 0 12px">Aus einer Sicherung holst du gelöschte Einträge und Dateien zurück. Was es noch gibt, bleibt unverändert – es wird nichts überschrieben.</p>
                    <div class="sk-rbody"><button type="button" class="btn" data-a="pick"><i class="fa-solid fa-file-zipper"></i>Sicherung auswählen …</button><input type="file" accept=".zip,application/zip" hidden class="sk-file"></div></section></div>`;
            if (restoreZip) restoreView();
        }
        function prog(sel, p, t) { const el = $(sel + ' .sk-prog'); if (!el) return; el.hidden = false; el.querySelector('i').style.width = Math.round(p * 100) + '%'; el.querySelector('small').textContent = t; }
        async function backup() {
            const box = $('.sk-bk'), picked = [...box.querySelectorAll('[name="a"]:checked')].map(i => i.value), withFiles = box.querySelector('[name="files"]').checked;
            if (!picked.length) return toast(root, 'Bitte mindestens einen Bereich auswählen.', true);
            const btn = box.querySelector('[data-a="backup"]'); btn.disabled = true; busy = true;
            try {
                const blob = await makeBackup(S, picked, withFiles, (p, t) => prog('.sk-bk', p, t)), u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = `JMainz-Sicherung_${today()}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
                prog('.sk-bk', 1, `Fertig: ${fmt(blob.size)} heruntergeladen.`);
                markBackup(); sub();
                if (window.JMOS_SOUND) JMOS_SOUND.play('done');
            } catch (x) { prog('.sk-bk', 0, 'Abgebrochen: ' + (x.message || x)); toast(root, 'Sicherung fehlgeschlagen: ' + (x.message || x), true); }
            btn.disabled = false; busy = false;
        }

        // ---------- Wiederherstellen ----------
        async function pickZip(file) {
            try {
                const buf = new Uint8Array(await file.arrayBuffer()), list = JMZIP.list(buf), get = async n => { const e = list.find(x => x.name === n); if (!e) return null; return JMZIP.extract(buf, e); };
                const man = JSON.parse(new TextDecoder().decode(await get('sicherung.json') || new Uint8Array()) || 'null');
                if (!man || man.format !== FORMAT) throw new Error('Das ist keine Sicherung aus dem J.Mainz OS.');
                const areas = {}; for (const id of Object.keys(man.areas || {})) { const raw = await get(`daten/${id}.json`); if (raw) areas[id] = JSON.parse(new TextDecoder().decode(raw)); }
                restoreZip = { man, areas, buf, list, get, name: file.name }; restoreView();
            } catch (x) { toast(root, 'Die Datei lässt sich nicht lesen: ' + (x.message || x), true); }
        }
        const RESTORABLE = ['dateien', 'rechnungen', 'lohn', 'finanzen', 'zeit', 'kalender', 'kontakte', 'notizen', 'tresor', 'vertraege', 'haushalt', 'gewohnheiten', 'spiele'];
        // Anderes Konto: E-Mail und UID werden ersetzt, Dokument-IDs bekommen neue, aber feste Werte (so gibt es keine Überschneidung mit dem alten Konto
        // und ein zweites Wiederherstellen erkennt, was schon da ist). Verweise auf diese IDs (z. B. Versionen, Kalender) werden mit umgestellt.
        function mapper(man, areas) {
            const ou = man.user.uid, oe = man.user.email, same = ou === U.uid && (oe || '').toLowerCase() === (U.email || '').toLowerCase();
            const ids = new Set(); if (!same) Object.values(areas || {}).forEach(recs => recs.forEach(r => { const seg = (r.path || '').split('/'); if (seg[1] && !seg[1].includes(ou)) ids.add(seg[1]); }));
            const h = (str, seed) => { let x = seed >>> 0; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36).padStart(7, '0'); };
            const nid = id => ('r' + h(id + '|' + U.uid, 2166136261) + h(U.uid + '|' + id, 2654435761) + h(id, 374761393)).slice(0, 20);
            const val = s => same ? s : s === ou ? U.uid : s === oe ? U.email : ids.has(s) ? nid(s) : s;
            const path = p => same ? p : p.split('/').map((seg, i) => seg.includes(ou) ? seg.split(ou).join(U.uid) : i % 2 === 1 && ids.has(seg) ? nid(seg) : seg).join('/');
            return { same, val: (s, isPath) => isPath ? path(s) : val(s), path };
        }
        function missing(id, recs, M) {
            const have = new Set(docsOf(id).map(d => d.path));
            return recs.filter(r => !r.export && !r.path.startsWith('users/') && !have.has(M.path(r.path)) && !(r.path.startsWith('ballon_')));
        }
        function restoreView() {
            const box = $('.sk-rbody'); if (!box || !restoreZip) return; const { man, areas } = restoreZip, M = mapper(man, areas);
            const rows = Object.keys(areas).filter(id => A[id]).map(id => { const recs = areas[id], miss = RESTORABLE.includes(id) ? missing(id, recs, M) : []; return { id, recs, miss, can: RESTORABLE.includes(id) }; });
            box.innerHTML = `${lastResult ? `<p class="sk-done"><i class="fa-solid fa-circle-check"></i>${esc(lastResult)}</p>` : ''}<div class="sk-zip"><i class="fa-solid fa-file-zipper"></i><span><b>${esc(restoreZip.name)}</b><small>vom ${new Date(man.createdAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} · ${esc(man.user.email || '')}</small></span><button type="button" class="mx-ib" data-a="unpick" title="Andere Sicherung" aria-label="Andere Sicherung wählen"><i class="fa-solid fa-xmark"></i></button></div>
                ${M.same ? '' : `<p class="sk-warn"><i class="fa-solid fa-circle-info"></i>Diese Sicherung stammt von einem anderen Konto. Wiederhergestellte Einträge gehören dann dir (${esc(U.email)}).</p>`}
                <div class="sk-rl">${rows.map(r => `<label class="sk-pk${!r.can || !r.miss.length ? ' off' : ''}"><input type="checkbox" name="r" value="${r.id}"${r.can && r.miss.length ? ' checked' : ' disabled'}><span class="sk-ai" style="--c:${A[r.id].c}"><i class="fa-solid ${A[r.id].icon}"></i></span><span><b>${esc(A[r.id].name)}</b><small>${!r.can ? (r.id === 'profil' ? 'Einstellungen: siehe unten' : 'nur zum Nachlesen') : r.miss.length ? `${r.miss.length} von ${r.recs.length} fehlen` : `alle ${r.recs.length} vorhanden`}</small></span></label>`).join('')}</div>
                ${areas.profil ? '<label class="sk-files"><input type="checkbox" name="prefs"><span><b>Einstellungen übernehmen</b><small>Ersetzt deine aktuellen Einstellungen (Startseite, OS-Layout, Ordner …) durch die aus der Sicherung.</small></span></label>' : ''}
                <div class="sk-prog" hidden><div class="oa-bar"><i style="width:0"></i></div><small></small></div>
                <div class="oa-acts"><button type="button" class="btn pri" data-a="restore"${rows.some(r => r.can && r.miss.length) || areas.profil ? '' : ' disabled'}><i class="fa-solid fa-clock-rotate-left"></i>Fehlende wiederherstellen</button></div>`;
        }
        async function restore() {
            const box = $('.sk-rs'), ids = [...box.querySelectorAll('[name="r"]:checked')].map(i => i.value), prefs = !!(box.querySelector('[name="prefs"]') || {}).checked, { man, areas, get } = restoreZip, M = mapper(man, areas);
            if (!ids.length && !prefs) return toast(root, 'Bitte etwas auswählen.', true);
            const work = ids.flatMap(id => missing(id, areas[id], M).map(r => ({ id, r }))), btn = box.querySelector('[data-a="restore"]'); btn.disabled = true; busy = true;
            let ok = 0, bad = 0; const errs = [];
            // Eltern vor Kindern (Termin vor Anhang), Dateien zuletzt
            work.sort((a, b) => a.r.path.split('/').length - b.r.path.split('/').length);
            for (let i = 0; i < work.length; i++) {
                const { r } = work[i], path = M.path(r.path); prog('.sk-rs', (i + 1) / Math.max(1, work.length), `${i + 1} von ${work.length}: ${r.data.name || r.data.title || r.data.vendor || path.split('/')[0]}`);
                try {
                    const data = des(r.data, M.val), ref = db.doc(path);
                    if (data.fileData && typeof data.fileData === 'object' && data.fileData.__file) { const raw = await get(data.fileData.__file); data.fileData = raw ? `data:${data.fileData.__mime || 'application/pdf'};base64,${b64of(raw)}` : ''; }
                    const raw = r.file ? await get(r.file) : null;
                    if (raw && (path.startsWith('documents/') || path.startsWith('invoices/') || /^events\/[^/]+\/files\//.test(path))) {
                        const b64 = b64of(raw), n = Math.max(1, Math.ceil(b64.length / CH)), isDoc = path.startsWith('documents/'), st0 = data.status;
                        if (isDoc) { data.status = 'uploading'; data.chunks = n; } else if (path.startsWith('invoices/')) data.fileChunks = n; else data.parts = n;
                        await ref.set(data);
                        for (let k = 0; k < n; k++) await ref.collection('chunks').doc(String(k).padStart(3, '0')).set({ i: k, data: b64.slice(k * CH, (k + 1) * CH) });
                        if (isDoc) await ref.update({ status: st0 || 'ready' });
                    } else {
                        if (path.startsWith('documents/') && r.data.chunks) throw new Error('Datei fehlt in der Sicherung');
                        await ref.set(data);
                    }
                    ok++;
                } catch (x) { bad++; if (errs.length < 5) errs.push(`${path.split('/')[0]}: ${errMsg(x)}`); }
            }
            if (prefs && areas.profil) {
                try {
                    const u = (areas.profil.find(r => r.path.startsWith('users/') && r.path.split('/').length === 2) || {}).data, d = u ? des(u, M.val) : null;
                    if (d) { const upd = {}; ['userPrefs', 'firstName', 'lastName', 'photo'].forEach(k => { if (d[k] !== undefined) upd[k] = d[k]; }); await db.collection('users').doc(U.uid).update(upd); Object.assign(U, upd); ok++; }
                    const os = areas.profil.find(r => /\/meta\/os$/.test(r.path)); if (os) { await db.collection('users').doc(U.uid).collection('meta').doc('os').set(des(os.data, M.val)); ok++; }
                } catch (x) { bad++; errs.push('Einstellungen: ' + errMsg(x)); }
            }
            prog('.sk-rs', 1, `${ok} wiederhergestellt${bad ? `, ${bad} nicht möglich` : ''}.`); lastResult = `Zuletzt: ${ok} ${ok === 1 ? 'Eintrag' : 'Einträge'} wiederhergestellt${bad ? `, ${bad} nicht möglich` : ''}.`;
            if (errs.length) modal(root, `<h3><i class="fa-solid fa-triangle-exclamation"></i>Nicht alles ging</h3><p class="oa-note" style="margin:0 0 10px">${ok} Einträge sind zurück. Diese nicht:</p><ul class="sk-errs">${errs.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="oa-acts"><button type="button" class="btn pri" data-close>OK</button></div>`, { w: 480 });
            else toast(root, `${ok} ${ok === 1 ? 'Eintrag' : 'Einträge'} wiederhergestellt.`);
            if (prefs) toast(root, 'Einstellungen übernommen – sie gelten nach dem nächsten Neuladen.');
            busy = false; await rescan(); tab = 'sicherung'; render();
        }

        // ---------- Bedienung ----------
        body.addEventListener('click', async ev => {
            const t = ev.target; if (t.closest('.oa-mod')) return;
            const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return render(); }
            const cl = t.closest('[data-clean]'); if (cl) return clean(cl.dataset.clean);
            const dl = t.closest('[data-dl]'); if (dl) { const f = main._big[+dl.dataset.dl]; try { const r = await JMOS_FILES.blobOf(f.key), u = URL.createObjectURL(r.blob), a = document.createElement('a'); a.href = u; a.download = r.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); } catch (x) { toast(root, x.message, true); } return; }
            const dd = t.closest('[data-del]'); if (dd) { const f = main._big[+dd.dataset.del]; if (await uiConfirm(`„${f.name}“ (${fmt(f.size)}) endgültig löschen?`, { danger: true, ok: 'Endgültig löschen', title: 'Aufräumen' })) { try { await delDoc(f.id); for (const v of versions().filter(v => v.data.verOf === f.id)) await delDoc(v.id); toast(root, 'Gelöscht'); await rescan(); } catch (x) { toast(root, errMsg(x), true); } } return; }
            const a = t.closest('[data-a]'); if (!a || a.disabled) return;
            const k = a.dataset.a;
            if (k === 'rescan') rescan(); else if (k === 'backup') backup(); else if (k === 'restore') restore();
            else if (k === 'pick') { const f = $('.sk-file'); f.value = ''; f.click(); }
            else if (k === 'unpick') { restoreZip = null; lastResult = ''; backupView(); }
        });
        body.addEventListener('change', ev => { if (ev.target.matches('.sk-file') && ev.target.files[0]) pickZip(ev.target.files[0]); });
        win.beforeClose = () => busy ? 'Die Sicherung läuft noch. Wirklich abbrechen?' : '';
        win.onParams = p => { if (p && p.tab) { tab = p.tab; render(); } };
        if ((win.params || {}).tab) tab = win.params.tab;
        rescan();
    }
    JMOS_LAZY.register('speicher', { ui, autoBackup, init(api, user) { API = api; U = user; } });
})();
