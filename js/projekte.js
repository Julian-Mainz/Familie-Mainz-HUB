// js/projekte.js – Projekte: eigene Programme zum Herunterladen, Installieren und Aktualisieren. Gemeinsamer Baustein für /projekte.html und die OS-App.
// Daten: projects/<kennung> { name, desc, icon, color, repo, tag, all, users: [uid], order, by, createdAt, updatedAt } – nur Admins schreiben.
//   Sichtbar für Admins immer, sonst mit dem Recht „projekte“ und (all == true oder die eigene uid steht in users).
// Dateien: GitHub-Veröffentlichungen „<tag>-v<version>“ im Repo (Standard: Familie-Mainz-HUB, entstehen aus dem Ordner projekte/<tag>/ per Workflow).
// Im Windows-Programm (desktop/pc.js, JMDesktop.pc.apps) wird installiert, aktualisiert, gestartet und entfernt – im Browser gibt es den Download.
(function () {
    'use strict';
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const COL = 'projects', HUB = 'Julian-Mainz/Familie-Mainz-HUB', TTL = 10 * 60e3;
    const ID_RE = /^[a-z0-9][a-z0-9-]{1,29}$/, REPO_RE = /^Julian-Mainz\/[A-Za-z0-9._-]{1,80}$/;
    const COLORS = ['#60a5fa', '#38bdf8', '#22d3ee', '#2dd4bf', '#4ade80', '#a3e635', '#facc15', '#fb923c', '#f87171', '#f472b6', '#a78bfa', '#94a3b8'];
    const ICONS = ['fa-cube', 'fa-truck', 'fa-gauge-high', 'fa-road', 'fa-gamepad', 'fa-desktop', 'fa-microchip', 'fa-toolbox', 'fa-screwdriver-wrench', 'fa-bolt', 'fa-layer-group', 'fa-rocket',
        'fa-puzzle-piece', 'fa-box-open', 'fa-code', 'fa-robot', 'fa-music', 'fa-headphones', 'fa-film', 'fa-camera', 'fa-chart-line', 'fa-hard-drive', 'fa-file-zipper', 'fa-wand-magic-sparkles'];
    const D = () => (window.JMDesktop && window.JMDesktop.pc && window.JMDesktop.pc.apps) || null;     // nur im Windows-Programm
    const admin = U => typeof isAdmin === 'function' ? isAdmin(U) : !!(U && U.role === 'admin');
    const allowed = U => typeof can !== 'function' || can(U, 'projekte');
    const fSize = b => b >= 1048576 ? (b / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
    const fDate = s => new Date(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const ago = s => { const d = Math.round((Date.now() - new Date(s)) / 864e5); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : d < 30 ? `vor ${d} Tagen` : fDate(s); };

    // ---------- Versionen vergleichen ----------
    const parts = v => String(v || '').replace(/^v/i, '').split(/[.+-]/).map(x => (/^\d+$/.test(x) ? +x : x));
    function cmp(a, b) {
        const x = parts(a), y = parts(b);
        for (let i = 0; i < Math.max(x.length, y.length); i++) {
            const p = x[i], q = y[i]; if (p === q) continue; if (p === undefined) return typeof q === 'number' ? -1 : 1; if (q === undefined) return typeof p === 'number' ? 1 : -1;   // 1.0 < 1.0.1, 1.0-beta < 1.0
            if (typeof p === 'number' && typeof q === 'number') return p - q; if (typeof p === 'number') return 1; if (typeof q === 'number') return -1; return p < q ? -1 : 1;
        }
        return 0;
    }

    // ---------- Veröffentlichungen von GitHub (öffentliche API, ohne Anmeldung; 10 Minuten zwischengespeichert) ----------
    const inflight = {};
    function cacheGet(repo) { try { return JSON.parse(localStorage.getItem('jm_rel:' + repo) || 'null'); } catch (x) { return null; } }
    function cachePut(repo, list) { try { localStorage.setItem('jm_rel:' + repo, JSON.stringify({ t: Date.now(), list })); } catch (x) { /* voll oder gesperrt */ } }
    async function releases(repo, force) {
        const c = cacheGet(repo);
        if (!force && c && Date.now() - c.t < TTL) return { list: c.list, at: c.t };
        if (inflight[repo]) return inflight[repo];
        inflight[repo] = (async () => {
            try {
                const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
                if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? 'GitHub hat gerade zu viele Abfragen bekommen. In ein paar Minuten nochmal.' : r.status === 404 ? `Repo ${repo} nicht gefunden (privat?)` : `GitHub antwortet mit ${r.status}`);
                const raw = await r.json();
                const list = raw.filter(x => !x.draft).map(x => ({ tag: x.tag_name, name: x.name || x.tag_name, body: (x.body || '').slice(0, 6000), at: x.published_at || x.created_at, pre: !!x.prerelease,
                    assets: (x.assets || []).map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })) }));
                cachePut(repo, list); return { list, at: Date.now() };
            } catch (e) { if (c) return { list: c.list, at: c.t, stale: true, error: e.message }; throw e; }
            finally { setTimeout(() => { delete inflight[repo]; }, 0); }
        })();
        return inflight[repo];
    }
    const parseTag = tag => { const m = /^([a-z0-9][a-z0-9-]{1,29})-v(\d[0-9A-Za-z.+-]{0,23})$/.exec(tag || ''); return m ? { id: m[1], ver: m[2] } : null; };
    const mainAsset = r => r.assets.find(a => /\.(zip|exe|msi)$/i.test(a.name)) || null;
    const previewAsset = r => r.assets.find(a => /\.(png|jpe?g|webp|gif)$/i.test(a.name)) || null;
    const versions = (p, list) => (list || []).map(r => ({ ...r, ...parseTag(r.tag) })).filter(r => r.id === p.tag && mainAsset(r)).sort((a, b) => cmp(b.ver, a.ver));

    // ---------- Projekte laden (Admins: alle; sonst: für alle freigegebene + die, in denen man steht) ----------
    const sortP = xs => xs.sort((a, b) => (+a.order || 0) - (+b.order || 0) || String(a.name || '').localeCompare(String(b.name || ''), 'de'));
    function watch(db, U, cb, onErr) {
        if (admin(U)) return db.collection(COL).onSnapshot(s => cb(sortP(s.docs.map(d => ({ id: d.id, ...d.data() })))), onErr);
        const parts2 = [[], []], seen = [false, false];
        const emit = () => { if (!seen[0] || !seen[1]) return; const m = new Map(); parts2.flat().forEach(p => m.set(p.id, p)); cb(sortP([...m.values()])); };
        const offs = [db.collection(COL).where('all', '==', true), db.collection(COL).where('users', 'array-contains', U.uid)].map((q, i) =>
            q.onSnapshot(s => { parts2[i] = s.docs.map(d => ({ id: d.id, ...d.data() })); seen[i] = true; emit(); }, onErr));
        return () => offs.forEach(f => f());
    }
    async function load(db, U) { return new Promise((res, rej) => { const off = watch(db, U, xs => { off(); res(xs); }, rej); }); }

    // ---------- Kleines Markdown für „Was ist neu“ ----------
    function md(src) {
        const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
        let out = '', ul = false;
        String(src || '').replace(/\r/g, '').split('\n').forEach(l => {
            const li = /^\s*[-*]\s+(.*)$/.exec(l), h = /^#{1,4}\s+(.*)$/.exec(l);
            if (li) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${inl(li[1])}</li>`; return; }
            if (ul) { out += '</ul>'; ul = false; }
            if (h) out += `<h4>${inl(h[1])}</h4>`; else if (l.trim()) out += `<p>${inl(l)}</p>`;
        });
        return out + (ul ? '</ul>' : '');
    }

    // ---------- Oberfläche ----------
    function mount(root, ctx) {
        const { db, U } = ctx, A = { ctx, db, U, admin: admin(U), list: [], rel: {}, relErr: {}, apps: {}, prog: {}, loaded: false, open: {} };
        root.innerHTML = `<div class="hh prj ${ctx.os ? 'hh-os' : 'hh-page'}">${ctx.os ? '<div class="hh-h"><span class="hh-ico prj-ico"><i class="fa-solid fa-cube"></i></span><div><h2>Projekte</h2><small>Programme laden, installieren, aktuell halten</small></div></div>' : ''}
            <div class="hh-bar"><span class="prj-env"></span><span class="hh-sp"></span><button type="button" class="hh-ib" data-a="reload" title="Nach neuen Versionen suchen" aria-label="Nach neuen Versionen suchen"><i class="fa-solid fa-rotate"></i></button>${A.admin ? '<button type="button" class="hh-btn pri hh-new" data-a="new"><i class="fa-solid fa-plus"></i><span>Programm</span></button>' : ''}</div>
            <div class="hh-main"></div></div>`;
        const box = root.querySelector('.hh'), main = root.querySelector('.hh-main'); A.boxEl = box;
        A.toast = (m, bad) => ctx.toast(m, bad);
        A.err = x => A.toast('Fehler: ' + (x && x.code === 'permission-denied' ? 'Keine Berechtigung (Firestore-Regeln für Projekte fehlen noch?)' : (x && x.message) || x), true);
        A.log = (a, d) => { try { ctx.log && ctx.log(a, d || {}); } catch (x) { /* egal */ } };
        const env = box.querySelector('.prj-env');
        env.innerHTML = D() ? '<span class="prj-pill ok"><i class="fa-solid fa-desktop"></i>Windows-Programm: installieren mit einem Klick</span>' : '<span class="prj-pill"><i class="fa-solid fa-download"></i>Im Browser: Download als Datei</span>';

        const render = () => { const keep = main.scrollTop; main.innerHTML = view(A); main.scrollTop = keep; };
        A.render = render; A.modalOpen = 0;
        const fetchRel = async force => {
            const repos = [...new Set([HUB, ...A.list.map(p => p.repo || HUB)])].filter(r => REPO_RE.test(r));
            await Promise.all(repos.map(async r => { try { const x = await releases(r, force); A.rel[r] = x.list; A.relErr[r] = x.stale ? x.error : ''; } catch (e) { A.relErr[r] = e.message; } }));
            if (!A.modalOpen) render();
        };
        A.refreshApps = async () => { const d = D(); if (!d) return; try { A.apps = (await d.status()) || {}; } catch (x) { A.apps = {}; } if (!A.modalOpen) render(); };
        const off = watch(db, U, xs => { A.list = xs; A.loaded = true; render(); fetchRel(false); }, x => { A.loaded = true; A.denied = x && x.code === 'permission-denied'; render(); });
        const offProg = D() && D().onProgress ? D().onProgress(p => { if (!p || !p.id) return; A.prog[p.id] = p; const bar = box.querySelector(`[data-prog="${CSS.escape(p.id)}"]`); if (bar) { bar.style.setProperty('--p', p.p + '%'); const t = bar.querySelector('small'); if (t) t.textContent = `${p.step} … ${p.p} %`; } }) : null;
        A.refreshApps();

        box.addEventListener('click', async ev => {
            const el = ev.target.closest('[data-a]'); if (!el || el.closest('.hh-mod')) return;
            const a = el.dataset.a, p = A.list.find(x => x.id === el.dataset.id);
            try {
                if (a === 'reload') { el.disabled = true; await Promise.all([fetchRel(true), A.refreshApps()]); el.disabled = false; return A.toast('Auf dem neuesten Stand'); }
                if (a === 'new') return edit(A, null, el.dataset.tag ? { tag: el.dataset.tag, name: el.dataset.name || '' } : null);
                if (a === 'edit' && p) return edit(A, p);
                if (a === 'vers' && p) return versionsModal(A, p);
                if (a === 'notes' && p) { A.open[p.id] = !A.open[p.id]; return render(); }
                if (a === 'install' && p) return install(A, p, latest(A, p), el);
                if (a === 'start' && p) { const r = await D().start(p.tag); if (!r.ok) throw new Error(r.error); A.toast(`${p.name} startet …`); A.log('Programm gestartet', { programm: p.name }); return; }
                if (a === 'more' && p) return moreMenu(A, p, el);
            } catch (x) { A.err(x); }
        });
        render();
        return { destroy: () => { off(); if (offProg) offProg(); }, go: () => {}, A };
    }
    const latest = (A, p) => versions(p, A.rel[p.repo || HUB])[0] || null;

    function view(A) {
        if (!A.loaded) return '<p class="hh-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p>';
        if (A.denied) return '<div class="hh-card hh-warn"><i class="fa-solid fa-lock"></i> Die Projekte können nicht geladen werden. Wahrscheinlich fehlen die Firestore-Regeln für „projects“ noch.</div>';
        let html = '';
        // Admin: neue Veröffentlichungen im HUB-Repo, zu denen es noch kein Programm gibt
        if (A.admin && A.rel[HUB]) {
            const known = new Set(A.list.map(p => p.tag)), found = new Map();
            A.rel[HUB].forEach(r => { const t = parseTag(r.tag); if (t && t.id !== 'desktop' && !known.has(t.id) && !found.has(t.id)) found.set(t.id, (r.name || t.id).replace(/\s+v?\d[\w.+-]*$/, '')); });
            if (found.size) html += `<div class="hh-card prj-found"><h3><i class="fa-solid fa-wand-magic-sparkles"></i>Neu auf GitHub gefunden</h3><p class="hh-note">Dafür gibt es noch kein Programm im System. Einmal anlegen und festlegen, wer es sehen darf.</p><div class="hh-chips">${[...found].map(([id, n]) => `<button type="button" class="hh-chip" data-a="new" data-tag="${esc(id)}" data-name="${esc(n)}"><i class="fa-solid fa-plus"></i>${esc(n)} <em>${esc(id)}</em></button>`).join('')}</div></div>`;
        }
        const errs = [...new Set(Object.values(A.relErr).filter(Boolean))];
        if (errs.length) html += `<div class="hh-warn"><i class="fa-solid fa-circle-info"></i><span>${esc(errs[0])}${Object.keys(A.rel).length ? ' Angezeigt wird der letzte bekannte Stand.' : ''}</span></div>`;
        if (!A.list.length) return html + (A.admin
            ? '<div class="hh-card hh-empty"><i class="fa-solid fa-cube"></i><b>Noch keine Programme</b><span>Lade ein Programm in den Ordner <code>projekte/&lt;name&gt;</code> im Repo hoch oder lege es hier an.</span><button type="button" class="hh-btn pri" data-a="new"><i class="fa-solid fa-plus"></i>Programm anlegen</button></div>'
            : '<div class="hh-card hh-empty"><i class="fa-solid fa-cube"></i><b>Noch nichts für dich freigegeben</b><span>Sobald dir jemand ein Programm freigibt, taucht es hier auf.</span></div>');
        return html + `<div class="prj-list">${A.list.map(p => card(A, p)).join('')}</div>`;
    }

    function card(A, p) {
        const repo = p.repo || HUB, all = versions(p, A.rel[repo]), v = all[0], asset = v && mainAsset(v), pre = v && previewAsset(v);
        const inst = A.apps[p.tag], desk = !!D(), prog = A.prog[p.tag] && A.prog[p.tag].running;
        const upd = inst && v && cmp(v.ver, inst.version) > 0;
        const c = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : COLORS[0];
        let acts = '';
        if (!A.rel[repo] && !A.relErr[repo]) acts = '<span class="hh-note"><i class="fa-solid fa-spinner fa-spin"></i> Suche Versionen …</span>';
        else if (!v) acts = `<span class="hh-note">Noch keine Version veröffentlicht${A.admin ? ` – Ordner <code>projekte/${esc(p.tag)}</code> mit <code>version.txt</code> und ZIP hochladen` : ''}.</span>`;
        else if (prog) acts = `<div class="prj-prog" data-prog="${esc(p.tag)}" style="--p:${A.prog[p.tag].p || 0}%"><i></i><small>${esc(A.prog[p.tag].step || 'Läuft')} … ${A.prog[p.tag].p || 0} %</small></div>`;
        else if (desk) {
            if (!inst) acts = `<button type="button" class="hh-btn pri" data-a="install" data-id="${esc(p.id)}"><i class="fa-solid fa-download"></i>Installieren</button><span class="prj-meta">${esc(fSize(asset.size))}</span>`;
            else acts = `${upd ? `<button type="button" class="hh-btn pri" data-a="install" data-id="${esc(p.id)}"><i class="fa-solid fa-rotate"></i>Auf ${esc(v.ver)} aktualisieren</button>` : ''}${inst.exe ? `<button type="button" class="hh-btn${upd ? '' : ' pri'}" data-a="start" data-id="${esc(p.id)}"><i class="fa-solid fa-play"></i>Starten</button>` : ''}
                <button type="button" class="hh-ib" data-a="more" data-id="${esc(p.id)}" title="Mehr" aria-label="Mehr"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                <span class="prj-meta">${upd ? `installiert: ${esc(inst.version)}` : `<i class="fa-solid fa-circle-check"></i> aktuell`}${inst.auto ? ' · aktualisiert sich selbst' : ''}</span>`;
        } else acts = `<a class="hh-btn pri" href="${esc(asset.url)}" download data-dl="${esc(p.id)}"><i class="fa-solid fa-download"></i>Herunterladen</a><span class="prj-meta">${esc(asset.name)} · ${esc(fSize(asset.size))}</span>`;
        const notes = v && v.body && v.body.trim() ? md(v.body) : '';
        return `<article class="prj-card" style="--c:${c}">
            <div class="prj-shot">${pre ? `<img src="${esc(pre.url)}" alt="Vorschau ${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">` : `<span class="prj-big"><i class="fa-solid ${esc(p.icon || 'fa-cube')}"></i></span>`}</div>
            <div class="prj-body">
                <div class="prj-top"><span class="prj-i"><i class="fa-solid ${esc(p.icon || 'fa-cube')}"></i></span><div class="prj-t"><h3>${esc(p.name)}</h3>
                    <div class="prj-sub">${v ? `<span class="prj-ver">${esc(v.ver)}</span>${esc(ago(v.at))}` : 'noch keine Version'}${A.admin ? ` · ${p.all ? '<i class="fa-solid fa-users"></i> alle mit Zugriff' : `<i class="fa-solid fa-lock"></i> ${(p.users || []).length} ${(p.users || []).length === 1 ? 'Person' : 'Personen'}`}` : ''}</div></div>
                    ${A.admin ? `<button type="button" class="hh-ib sm" data-a="edit" data-id="${esc(p.id)}" title="Bearbeiten und Freigaben" aria-label="Bearbeiten und Freigaben"><i class="fa-solid fa-pen"></i></button>` : ''}</div>
                ${p.desc ? `<p class="prj-desc">${esc(p.desc)}</p>` : ''}
                ${notes ? `<div class="prj-notes${A.open[p.id] ? ' open' : ''}"><div class="prj-md">${notes}</div><button type="button" class="prj-more" data-a="notes" data-id="${esc(p.id)}">${A.open[p.id] ? 'Weniger' : 'Was ist neu in ' + esc(v.ver)}</button></div>` : ''}
                <div class="prj-acts">${acts}<span class="hh-sp"></span>${all.length > 1 ? `<button type="button" class="hh-btn sm" data-a="vers" data-id="${esc(p.id)}"><i class="fa-solid fa-clock-rotate-left"></i>${all.length} Versionen</button>` : ''}</div>
            </div></article>`;
    }

    async function install(A, p, v, btn) {
        const d = D(); if (!d || !v) return; const asset = mainAsset(v); if (!asset) return;
        const inst = A.apps[p.tag];
        if (inst && inst.exe) { let run = false; try { run = await d.running(p.tag); } catch (x) { /* egal */ } if (run) return A.toast(`${p.name} läuft gerade. Bitte zuerst schließen, dann aktualisieren.`, true); }
        if (btn) btn.disabled = true;
        A.prog[p.tag] = { id: p.tag, p: 0, step: 'Wird heruntergeladen', running: true }; A.render();
        const r = await d.install({ id: p.tag, url: asset.url, version: v.ver, name: p.name });
        delete A.prog[p.tag];
        if (!r || !r.ok) { A.render(); return A.toast((r && r.error) || 'Installation fehlgeschlagen', true); }
        A.apps = r.data || A.apps; A.render();
        A.toast(inst ? `${p.name} ist jetzt auf ${v.ver}` : `${p.name} ist installiert`);
        A.log(inst ? 'Programm aktualisiert' : 'Programm installiert', { programm: p.name, version: v.ver });
    }

    function moreMenu(A, p, el) {
        const d = D(), inst = A.apps[p.tag]; if (!d || !inst) return;
        const m = modal(A, `<h3><i class="fa-solid ${esc(p.icon || 'fa-cube')}"></i>${esc(p.name)} <small class="prj-ver">${esc(inst.version)}</small></h3>
            <div class="prj-opts">
                <label class="prj-opt"><input type="checkbox" data-o="auto"${inst.auto ? ' checked' : ''}><span><b>Automatisch aktualisieren</b><small>Neue Versionen werden im Hintergrund installiert, wenn das Programm gerade nicht läuft.</small></span></label>
                <button type="button" class="prj-opt" data-o="folder"><i class="fa-solid fa-folder-open"></i><span><b>Ordner öffnen</b><small>Installationsordner im Explorer</small></span></button>
                ${inst.plugins ? `<div class="prj-opt static"><i class="fa-solid fa-gamepad"></i><span><b>Spiel-Plugin installiert</b><small>${inst.plugins} ${inst.plugins === 1 ? 'Datei' : 'Dateien'} im plugins-Ordner des Spiels – wird beim Deinstallieren mit entfernt.</small></span></div>` : ''}
                <button type="button" class="prj-opt bad" data-o="remove"><i class="fa-solid fa-trash-can"></i><span><b>Deinstallieren</b><small>Programm${inst.plugins ? ' und Plugin' : ''} von diesem PC entfernen</small></span></button>
            </div><div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Fertig</button></div>`);
        m.box.addEventListener('change', async e => { if (e.target.dataset.o !== 'auto') return; try { A.apps = await d.setAuto(p.tag, e.target.checked); A.toast(e.target.checked ? 'Aktualisiert sich ab jetzt selbst' : 'Automatische Updates aus'); } catch (x) { A.err(x); } });
        m.box.addEventListener('click', async e => {
            const o = e.target.closest('[data-o]'); if (!o || o.tagName === 'INPUT' || o.tagName === 'LABEL') return;
            try {
                if (o.dataset.o === 'folder') { await d.folder(p.tag); return; }
                if (o.dataset.o === 'remove') {
                    if (!(await (typeof uiConfirm === 'function' ? uiConfirm(`${p.name} von diesem PC entfernen?${inst.plugins ? ' Das Spiel-Plugin wird mit gelöscht.' : ''}`, { danger: true, ok: 'Deinstallieren' }) : Promise.resolve(confirm('Deinstallieren?'))))) return;
                    const r = await d.remove(p.tag); if (!r.ok) throw new Error(r.error);
                    A.apps = r.data || {}; m.close(); A.toast(`${p.name} wurde entfernt`); A.log('Programm deinstalliert', { programm: p.name });
                }
            } catch (x) { A.err(x); }
        });
    }

    function versionsModal(A, p) {
        const all = versions(p, A.rel[p.repo || HUB]), inst = A.apps[p.tag], desk = !!D();
        const m = modal(A, `<h3><i class="fa-solid fa-clock-rotate-left"></i>${esc(p.name)}: alle Versionen</h3><div class="prj-vlist">${all.map((v, i) => { const a = mainAsset(v);
            return `<div class="prj-v"><div class="prj-vh"><span class="prj-ver">${esc(v.ver)}</span><small>${esc(fDate(v.at))} · ${esc(fSize(a.size))}${i === 0 ? ' · neueste' : ''}${inst && inst.version === v.ver ? ' · <b>installiert</b>' : ''}</small><span class="hh-sp"></span>
                ${desk ? (inst && inst.version === v.ver ? '' : `<button type="button" class="hh-btn sm" data-v="${esc(v.tag)}"><i class="fa-solid fa-download"></i>${inst ? (cmp(v.ver, inst.version) < 0 ? 'Zurück auf diese' : 'Installieren') : 'Installieren'}</button>`) : `<a class="hh-btn sm" href="${esc(a.url)}" download><i class="fa-solid fa-download"></i>Laden</a>`}</div>
                ${v.body && v.body.trim() ? `<div class="prj-md">${md(v.body)}</div>` : ''}</div>`; }).join('')}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Schließen</button></div>`);
        m.box.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = all.find(x => x.tag === b.dataset.v); m.close(); install(A, p, v).catch(A.err); });
    }

    function modal(A, html) {
        const m = document.createElement('div'); m.className = 'hh-mod'; m.innerHTML = `<div class="hh-box" role="dialog" aria-modal="true">${html}</div>`;
        A.boxEl.appendChild(m); A.modalOpen++; const prev = document.activeElement;
        const onDoc = e => { if (e.key === 'Escape' && m.isConnected && !document.querySelector('.uidlg')) { e.preventDefault(); close(); } };
        document.addEventListener('keydown', onDoc);
        const close = () => { if (!m.isConnected) return; document.removeEventListener('keydown', onDoc); m.remove(); A.modalOpen--; try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (x) { /* egal */ } if (!A.modalOpen) A.render(); };
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
        setTimeout(() => { const f = m.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not(:disabled)'); if (f && matchMedia('(pointer: fine)').matches) f.focus(); }, 40);
        return { box: m.querySelector('.hh-box'), close };
    }

    // ---------- Admin: Programm anlegen / bearbeiten / Freigaben ----------
    async function edit(A, p, pre) {
        const v = { name: '', desc: '', icon: 'fa-cube', color: COLORS[A.list.length % COLORS.length], repo: HUB, tag: '', all: false, users: [], ...(pre || {}), ...(p || {}) };
        let people = [];
        try { people = (await A.db.collection('users').get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.status !== 'pending' && u.status !== 'blocked').map(u => ({ ...u, name: u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.name || u.email || '?' })).sort((a, b) => a.name.localeCompare(b.name, 'de')); } catch (x) { /* ohne Liste */ }
        const m = modal(A, `<form><h3><i class="fa-solid fa-cube"></i>${p ? 'Programm bearbeiten' : 'Neues Programm'}</h3><div class="hh-form">
            <label class="hh-f"><span>Name</span><input class="hh-in" name="name" required maxlength="60" value="${esc(v.name)}" placeholder="z. B. JMainz Cockpit"></label>
            <label class="hh-f"><span>Kennung (Ordner im Repo)</span><input class="hh-in" name="tag" required maxlength="30" pattern="[a-z0-9][a-z0-9\\-]{1,29}" value="${esc(v.tag)}" placeholder="cockpit"${p ? ' disabled' : ''}></label>
            <label class="hh-f w"><span>Kurzbeschreibung</span><input class="hh-in" name="desc" maxlength="240" value="${esc(v.desc)}" placeholder="Was macht das Programm? Was braucht man dafür?"></label>
            <details class="hh-f w prj-adv"${v.repo !== HUB ? ' open' : ''}><summary>Anderes Repo verwenden</summary><label class="hh-f"><span>GitHub-Repo (öffentlich, Veröffentlichungen „kennung-v1.0.0“)</span><input class="hh-in" name="repo" maxlength="100" value="${esc(v.repo)}" placeholder="${HUB}"></label></details>
            <div class="hh-f w"><span>Wer darf es sehen?</span><div class="hh-seg prj-seg"><label><input type="radio" name="all" value="1"${v.all ? ' checked' : ''}><span>Alle mit Zugriff auf Projekte</span></label><label><input type="radio" name="all" value="0"${v.all ? '' : ' checked'}><span>Nur ausgewählte Personen</span></label></div></div>
            <div class="hh-f w" data-who><span>Personen <em class="prj-cnt"></em></span>${people.length ? `<div class="prj-people">${people.map(u => `<label class="prj-person"><input type="checkbox" name="u" value="${esc(u.id)}"${(v.users || []).includes(u.id) ? ' checked' : ''}><span class="prj-av">${esc(String(u.name || u.email || '?').trim().charAt(0).toUpperCase())}</span><span><b>${esc(u.name || u.email)}</b><small>${esc(u.role === 'admin' ? 'Admin – sieht sowieso alles' : u.email || '')}</small></span></label>`).join('')}</div>` : '<p class="hh-note">Personenliste konnte nicht geladen werden.</p>'}</div>
            <div class="hh-f w"><span>Symbol</span><div class="gw-icons">${ICONS.map(i => `<label><input type="radio" name="icon" value="${i}"${v.icon === i ? ' checked' : ''}><i class="fa-solid ${i}"></i></label>`).join('')}</div></div>
            <div class="hh-f w"><span>Farbe</span><div class="gw-colors">${COLORS.map(c => `<label style="--c:${c}"><input type="radio" name="color" value="${c}"${v.color === c ? ' checked' : ''}><i></i></label>`).join('')}</div></div>
            <p class="hh-note w">Neue Versionen: im Repo den Ordner <code>projekte/<b class="prj-tagv">${esc(v.tag || 'kennung')}</b></code> öffnen, ZIP hochladen, <code>version.txt</code> hochzählen. Den Rest macht GitHub. Die Freigabe regelt, wer das Programm im System sieht – die Dateien selbst liegen öffentlich auf GitHub.</p></div>
            <div class="hh-acts">${p ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Entfernen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        const sync = () => { const all = fm.querySelector('[name=all]:checked').value === '1'; m.box.querySelector('[data-who]').hidden = all; m.box.querySelector('.prj-cnt').textContent = `(${fm.querySelectorAll('[name=u]:checked').length} ausgewählt)`; m.box.querySelector('.prj-tagv').textContent = fm.tag.value.trim() || 'kennung'; };
        fm.addEventListener('change', sync); fm.addEventListener('input', sync); sync();
        const del = m.box.querySelector('[data-del]');
        if (del) del.addEventListener('click', async () => {
            if (!(await (typeof uiConfirm === 'function' ? uiConfirm(`„${p.name}“ aus dem System entfernen? Die Versionen auf GitHub bleiben erhalten, installierte Programme auf den PCs auch.`, { danger: true, ok: 'Entfernen' }) : Promise.resolve(confirm('Entfernen?'))))) return;
            try { await A.db.collection(COL).doc(p.id).delete(); m.close(); A.toast(`„${p.name}“ entfernt`); A.log('Projekt entfernt', { programm: p.name }); } catch (x) { A.err(x); }
        });
        fm.addEventListener('submit', async e => {
            e.preventDefault();
            const tag = p ? p.tag : fm.tag.value.trim().toLowerCase(), repo = (fm.repo.value.trim() || HUB).replace(/^https:\/\/github\.com\//, '').replace(/\/$/, '');
            if (!ID_RE.test(tag)) return A.toast('Kennung: nur Kleinbuchstaben, Ziffern und Bindestrich (2–30 Zeichen).', true);
            if (tag === 'desktop') return A.toast('„desktop“ ist für das Windows-Programm selbst reserviert.', true);
            if (!REPO_RE.test(repo)) return A.toast('Repo bitte als Julian-Mainz/name angeben.', true);
            const all = fm.querySelector('[name=all]:checked').value === '1';
            const data = { name: fm.name.value.trim(), desc: fm.desc.value.trim(), icon: (fm.querySelector('[name=icon]:checked') || {}).value || 'fa-cube', color: (fm.querySelector('[name=color]:checked') || {}).value || COLORS[0],
                repo, tag, all, users: [...fm.querySelectorAll('[name=u]:checked')].map(x => x.value).slice(0, 200), updatedAt: firebase.firestore.FieldValue.serverTimestamp(), by: A.U.uid };
            if (!data.name) return;
            try {
                if (p) await A.db.collection(COL).doc(p.id).update(data);
                else {
                    const ref = A.db.collection(COL).doc(tag);
                    if ((await ref.get()).exists) return A.toast(`Die Kennung „${tag}“ gibt es schon.`, true);
                    await ref.set({ ...data, order: A.list.length, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
                }
                m.close(); A.toast(p ? 'Gespeichert' : `„${data.name}“ angelegt`); A.log(p ? 'Projekt geändert' : 'Projekt angelegt', { programm: data.name, sichtbar: all ? 'alle' : `${data.users.length} Personen` });
            } catch (x) { A.err(x); }
        });
    }

    // ---------- Automatische Updates im Windows-Programm (aufgerufen von js/desktop-pc.js) ----------
    // Prüft installierte Programme, für die „automatisch aktualisieren“ an ist; läuft eins gerade, gibt es nur einen Hinweis.
    async function autoUpdate(db, U, notify) {
        const d = D(); if (!d || !U || !allowed(U)) return [];
        const apps = (await d.status()) || {}; const ids = Object.keys(apps); if (!ids.length) return [];
        const list = await load(db, U), done = [];
        for (const p of list.filter(x => apps[x.tag])) {
            let rel; try { rel = await releases(p.repo || HUB, false); } catch (x) { continue; }
            const v = versions(p, rel.list)[0], inst = apps[p.tag]; if (!v || cmp(v.ver, inst.version) <= 0) continue;
            const once = (t, b) => { const k = 'jm_prj_hint:' + p.tag; try { if (localStorage.getItem(k) === v.ver) return; localStorage.setItem(k, v.ver); } catch (x) { /* egal */ } notify && notify(t, b, p); };   // pro Version nur einmal
            if (!inst.auto) { once(`${p.name} ${v.ver} ist da`, 'Unter „Projekte“ mit einem Klick aktualisieren.'); continue; }
            if (await d.running(p.tag)) { once(`${p.name} ${v.ver} ist da`, 'Wird automatisch installiert, sobald das Programm nicht mehr läuft.'); continue; }
            const r = await d.install({ id: p.tag, url: mainAsset(v).url, version: v.ver, name: p.name });
            if (r && r.ok) { done.push(p.name); notify && notify(`${p.name} aktualisiert`, `Jetzt auf Version ${v.ver}.`, p); }
        }
        return done;
    }

    window.PRJ = { mount, load, releases, versions, cmp, parseTag, md, autoUpdate, COL, HUB };
})();
