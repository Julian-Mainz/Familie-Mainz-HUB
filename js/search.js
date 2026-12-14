// js/search.js - Suche über alles (Strg+K / Cmd+K). Wird vom Menü automatisch nachgeladen.
(function () {
    const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
    const eur = n => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    const gd = d => (d || '').split('-').reverse().join('.');
    let box, input, list, results = [], sel = 0, cache = null, loadedAt = 0, loading = null, timer;

    const PAGES = () => [
        ['Start', '/menu.html', 'fa-border-all', 'startseite uebersicht dashboard home'],
        can(currentUser, 'wand') && ['Wandkalender', '/wand.html', 'fa-display', 'tablet kueche anzeige kiosk'],
        can(currentUser, 'messenger') && ['Messenger', '/messenger.html', 'fa-comments', 'chat nachricht schreiben kollegen gruppe unterhaltung'],
        can(currentUser, 'app_spiele') && ['Game Center (Spiele)', '/Spiele/', 'fa-gamepad', 'game center spiele spielen games langeweile bibliothek erfolge wunschliste webapp web-app'],
        can(currentUser, 'app_uhr') && ['Uhr (Web-App)', '/Uhr/', 'fa-clock', 'uhr uhrzeit timer feierabend webapp web-app'],
        can(currentUser, 'app_ballon') && ['Ballon-Alarm (Spiel)', '/Ballon/', 'fa-bullseye', 'ballon alarm tower defense spiel game türme langeweile webapp web-app'],
        can(currentUser, 'app_buero') && ['Büro-Imperium (Spiel)', '/Buero/', 'fa-building', 'büro imperium spiel game idle clicker langeweile karriere webapp web-app'],
        can(currentUser, 'app_astro') && ['Astro räumt auf (Spiel)', '/Astro/', 'fa-broom', 'astro räumt auf weltraum schrott aufräumen 3d spiel game kescher drohnen sternsplitter webapp web-app'],
        can(currentUser, 'app_keks') && ['Keks-Fabrik (Spiel)', '/Keks/', 'fa-cookie-bite', 'keks spiel game cookie clicker idle langeweile webapp web-app'],
        can(currentUser, 'spotify') && ['Spotify', '/spotify.html', 'fa-headphones', 'musik fernbedienung player lied playlist handy'],
        can(currentUser, 'zeit') && ['Zeiterfassung', '/zeiterfassung.html', 'fa-business-time', 'stempeln stunden arbeitszeit urlaub ueberstunden stundenzettel'],
        can(currentUser, 'finanzen') && ['Finanzen', '/finanzen.html', 'fa-coins', 'buchungen geld fixkosten budget lohn sparkasse konto'],
        can(currentUser, 'gewohnheiten') && ['Gewohnheiten', '/gewohnheiten.html', 'fa-seedling', 'gewohnheit habit serie routine abhaken ziele tracker wasser sport lesen'],
        can(currentUser, 'projekte') && ['Projekte', '/projekte.html', 'fa-cube', 'projekt programm download downloads installieren update aktualisieren exe zip cockpit ets2 plugin'],
        can(currentUser, 'haushalt') && ['Haushalt', '/haushalt.html', 'fa-house-chimney', 'vorrat einkauf einkaufsliste medikamente tabletten haushaltsplan putzen geraete garantie zaehler strom notfallvorrat'],
        can(currentUser, 'dokumente') && ['Dokumente', '/dokumente.html', 'fa-folder-open', 'dateien dokumente ordner upload hochladen lohnabrechnung vertrag pdf'],
        can(currentUser, 'tresor') && ['Passwort-Safe', '/passwort.html', 'fa-shield-halved', 'tresor passwoerter zugangsdaten'],
        isAdmin(currentUser) && ['Admin', '/admin.html', 'fa-user-shield', 'mitglieder rechte logs system nachrichten fehler'],
        ['Mein Profil', '/profil.html', 'fa-user', 'profil konto account passwort bild foto avatar name aendern'],
        ['Impressum', '/impressum.html', 'fa-scale-balanced', 'recht anbieter kontakt'],
        ['Datenschutz', '/datenschutz.html', 'fa-lock', 'datenschutzerklaerung dsgvo']
    ].filter(Boolean).map(p => ({ kind: 'page', title: p[0], sub: 'Seite öffnen', icon: p[2], href: p[1], hay: norm(p[0] + ' ' + p[3]) }));

    const ACTIONS = () => [
        ['Neue Aufgabe', '/menu.html#neu-task', 'fa-circle-check text-emerald-400', 'todo erledigen', undefined, 'aufgaben'],
        ['Neuer Einkauf', '/menu.html#neu-shop', 'fa-cart-shopping text-yellow-400', 'einkaufsliste kaufen', undefined, 'aufg_einkauf'],
        ['Neue Notiz', '/menu.html#neu-note', 'fa-note-sticky text-amber-400', 'pinnwand', undefined, 'pinnwand'],
        ['Neuer Termin', '/menu.html#neu-event', 'fa-calendar-plus text-indigo-400', 'kalender', undefined, 'termine'],
        ['Design umschalten (Hell/Dunkel)', null, 'fa-circle-half-stroke text-slate-300', 'theme dunkel hell modus', () => toggleTheme()],
        ['Einstellungen & Alarm', null, 'fa-gear text-slate-300', 'push benachrichtigung daten export konto loeschen', () => window.openSettingsModal && openSettingsModal()],
        ['Abmelden', null, 'fa-arrow-right-from-bracket text-rose-400', 'logout ausloggen', () => handleLogout()]
    ].map(a => ({ kind: 'action', title: a[0], sub: 'Aktion', icon: a[2], href: a[1], run: a[4], perm: a[5], hay: norm(a[0] + ' ' + a[3]) })).filter(a => !a.perm || can(currentUser, a.perm));

    function build() {
        if (box) return;
        document.body.insertAdjacentHTML('beforeend', `
        <div id="search-box" class="gs-ov top hidden" role="dialog" aria-modal="true" aria-label="Suche">
            <div class="gs-box">
                <div class="gs-head"><i class="fa-solid fa-magnifying-glass"></i>
                    <input id="search-input" autocomplete="off" placeholder="Suchen: Seiten, Termine, Aufgaben, Vorrat, Rezepte, Buchungen …" aria-label="Suchbegriff" role="combobox" aria-expanded="true" aria-controls="search-list">
                    <kbd class="gs-kbd">Esc</kbd></div>
                <div id="search-list" class="gs-list" role="listbox"></div>
                <div class="gs-foot"><span>↑ ↓ wählen · Enter öffnen</span><span id="search-status"></span></div>
            </div>
        </div>`);
        box = document.getElementById('search-box'); input = document.getElementById('search-input'); list = document.getElementById('search-list');
        box.addEventListener('mousedown', e => { if (e.target === box) close(); });
        input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown') { sel = Math.min(results.length - 1, sel + 1); paint(); e.preventDefault(); }
            else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); paint(); e.preventDefault(); }
            else if (e.key === 'Enter') { choose(sel); e.preventDefault(); }
            else if (e.key === 'Escape') close();
        });
        list.addEventListener('mousemove', e => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== sel) { sel = +r.dataset.i; paint(true); } });
        list.addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (r) choose(+r.dataset.i); });
    }

    // Daten einmalig holen (Cache für 5 Minuten), nur Bereiche, für die das Mitglied Rechte hat
    async function load() {
        if (cache && Date.now() - loadedAt < 300000) return cache;
        if (loading) return loading;
        const me = currentUser.email, get = async q => { try { return (await q.get()).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { return []; } };
        loading = (async () => {
            const [pub, mine, notes, todos, tx, work, shared] = await Promise.all([
                can(currentUser, 'termine') ? get(db.collection('events').where('isPublic', '==', true)) : [], can(currentUser, 'termine') ? get(db.collection('events').where('owner', '==', me)) : [],
                can(currentUser, 'pinnwand') ? get(db.collection('notes').orderBy('createdAt', 'desc').limit(100)) : [], can(currentUser, 'aufgaben') ? get(db.collection('todos').orderBy('createdAt', 'desc').limit(200)) : [],
                can(currentUser, 'finanzen') ? get(db.collection('finance_transactions').where('owner', '==', me).limit(1500)) : [],
                can(currentUser, 'zeit') ? get(db.collection('worktime').where('owner', '==', me).limit(1500)) : [],
                can(currentUser, 'termine') ? get(db.collection('events').where('members', 'array-contains', currentUser.uid)) : []]);
            // Haushalt und Gewohnheiten (nur freigegebene Bereiche)
            const hh = {}; await Promise.all([['hh_vorrat', 'hh_items'], ['hh_einkauf', 'hh_shop'], ['hh_medis', 'hh_meds'], ['hh_plan', 'hh_chores'], ['hh_geraete', 'hh_devices'], ['hh_rezepte', 'hh_recipes'], ['hh_fahrzeug', 'hh_vehicles'], ['gewohnheiten', 'habits']].map(async ([k, c]) => { hh[c] = can(currentUser, k) ? await get(db.collection(c).where('owner', '==', me)) : []; }));
            if (can(currentUser, 'hh_rezepte')) hh.hh_recipes = [...hh.hh_recipes, ...(await get(db.collection('hh_recipes').where('shared', '==', true))).filter(r => r.owner !== me)];
            const nm = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('de-DE');
            const ev = new Map(); [...pub, ...mine, ...shared].filter(e => !window.CAL || !CAL.visible || CAL.visible(e, currentUser)).forEach(e => ev.set(e.id, e));
            cache = [
                ...[...ev.values()].map(e => {
                    const C = window.CAL, rec = !!(C && C.isRecurring(e)), nx = C ? C.nextOccurrences([e], localDate(), 1, 400)[0] : null, d = nx ? nx.date : e.date;
                    return { kind: 'Termine', title: e.title, sub: gd(d) + (e.time ? ' · ' + e.time : '') + (rec ? ' · ' + C.repeatLabel(e) : '') + (e.isPublic ? '' : ' · privat'), icon: 'fa-calendar-day text-indigo-400', href: '/menu.html', hay: norm(e.title + ' ' + e.date + ' ' + gd(e.date) + ' ' + gd(d)), date: d };
                }),
                ...todos.filter(t => t.kind !== 'shop' || can(currentUser, 'aufg_einkauf')).map(t => ({ kind: 'Aufgaben & Einkauf', title: t.text, sub: (t.kind === 'shop' ? 'Einkauf' : 'Aufgabe') + (t.done ? ' · erledigt' : ''), icon: t.kind === 'shop' ? 'fa-cart-shopping text-yellow-400' : 'fa-circle-check text-emerald-400', href: '/menu.html', hay: norm(t.text) })),
                ...notes.map(n => ({ kind: 'Notizen', title: n.text, sub: n.author || 'Mitglied', icon: 'fa-note-sticky text-amber-400', href: '/menu.html', hay: norm(n.text + ' ' + (n.author || '')) })),
                ...tx.map(t => ({ kind: 'Buchungen', title: t.partner, sub: `${gd(t.date)} · ${eur(t.amount)} · ${t.category || 'Sonstiges'}`, icon: 'fa-coins text-yellow-400', href: '/finanzen.html#tx', hay: norm(`${t.partner} ${t.purpose || ''} ${t.category || ''} ${t.date} ${gd(t.date)} ${String(t.amount).replace('.', ',')}`), date: t.date })),
                ...hh.hh_items.map(i => ({ kind: 'Vorrat', title: i.name, sub: `${nm(i.qty)} ${i.unit || 'Stück'}${i.loc ? ' · ' + i.loc : ''}${i.best ? ' · MHD ' + gd(i.best) : ''}`, icon: 'fa-box-archive text-emerald-400', href: '/haushalt.html#vorrat', hay: norm(`${i.name} ${i.loc || ''} ${i.cat || ''} vorrat zuhause`) })),
                ...hh.hh_shop.filter(x => !x.done).map(x => ({ kind: 'Einkaufsliste (Haushalt)', title: x.name, sub: `${nm(x.qty)} ${x.unit || ''}${x.shopName ? ' · ' + x.shopName : ''}`, icon: 'fa-cart-shopping text-yellow-400', href: '/haushalt.html#einkauf', hay: norm(`${x.name} ${x.shopName || ''} einkaufen`) })),
                ...hh.hh_recipes.map(r => ({ kind: 'Rezepte', title: r.name, sub: [r.cat, r.time ? r.time + ' Min' : '', r.owner !== me ? 'von ' + (r.ownerName || 'jemand') : ''].filter(Boolean).join(' · '), icon: 'fa-book-open text-amber-400', href: '/haushalt.html#rezepte', hay: norm(`${r.name} ${r.cat || ''} ${(r.tags || []).join(' ')} ${(r.ingredients || []).map(g => g.n).join(' ')} rezept kochen`) })),
                ...hh.hh_meds.map(m => ({ kind: 'Medikamente', title: m.name + (m.strength ? ' ' + m.strength : ''), sub: [m.person, `noch ${nm(m.stock)} ${m.unit || 'Stück'}`, m.kind === 'kit' ? 'Hausapotheke' : ''].filter(Boolean).join(' · '), icon: 'fa-pills text-rose-400', href: '/haushalt.html#medis', hay: norm(`${m.name} ${m.strength || ''} ${m.person || ''} medikament tablette`) })),
                ...hh.hh_chores.map(c => ({ kind: 'Haushaltsplan', title: c.name, sub: [c.room, c.next ? 'nächstes Mal ' + gd(c.next) : ''].filter(Boolean).join(' · '), icon: 'fa-broom text-sky-400', href: '/haushalt.html#plan', hay: norm(`${c.name} ${c.room || ''} putzen haushalt`) })),
                ...hh.hh_devices.map(g => ({ kind: 'Geräte', title: g.name, sub: [g.brand, g.model, g.warranty ? 'Garantie bis ' + gd(g.warranty) : ''].filter(Boolean).join(' · '), icon: 'fa-plug text-indigo-400', href: '/haushalt.html#geraete', hay: norm(`${g.name} ${g.brand || ''} ${g.model || ''} ${g.serial || ''} gerät garantie`) })),
                ...hh.hh_vehicles.map(v => ({ kind: 'Fahrzeug', title: v.name, sub: [v.plate, [v.make, v.model].filter(Boolean).join(' ')].filter(Boolean).join(' · '), icon: 'fa-car text-amber-400', href: '/haushalt.html#fahrzeug', hay: norm(`${v.name} ${v.plate || ''} ${v.make || ''} ${v.model || ''} auto fahrzeug tüv`) })),
                ...hh.habits.filter(h => !h.archived).map(h => ({ kind: 'Gewohnheiten', title: h.name, sub: h.freq === 'week' ? `${h.perWeek || 3}× pro Woche` : h.freq === 'days' ? 'an bestimmten Tagen' : 'täglich', icon: 'fa-seedling text-amber-400', href: '/gewohnheiten.html', hay: norm(`${h.name} gewohnheit`) })),
                ...work.filter(w => (w.note || '') && w.note !== 'Live erfasst').map(w => ({ kind: 'Arbeitszeiten', title: w.note, sub: `${gd(w.date)} · ${Math.floor((w.netMinutes || 0) / 60)}:${String((w.netMinutes || 0) % 60).padStart(2, '0')} Std`, icon: 'fa-business-time text-emerald-400', href: '/zeiterfassung.html', hay: norm(w.note + ' ' + w.date + ' ' + gd(w.date)), date: w.date }))
            ];
            loadedAt = Date.now(); loading = null; return cache;
        })();
        return loading;
    }

    function score(item, words) {
        let sc = 0;
        for (const w of words) {
            const i = item.hay.indexOf(w); if (i < 0) return -1;
            sc += i === 0 ? 3 : item.hay.includes(' ' + w) ? 2 : 1;
        }
        return sc;
    }

    async function run() {
        const q = norm(input.value).trim(), words = q.split(/\s+/).filter(Boolean), fixed = [...PAGES(), ...ACTIONS()];
        if (!words.length) { results = fixed.slice(0, 12); sel = 0; paint(); return; }
        const pick = arr => arr.map(it => ({ it, sc: score(it, words) })).filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc || String(b.it.date || '').localeCompare(String(a.it.date || '')));
        results = pick(fixed).slice(0, 6).map(x => x.it); sel = 0; paint();
        if (!cache) { document.getElementById('search-status').innerText = 'Lade Daten...'; await load(); document.getElementById('search-status').innerText = ''; if (norm(input.value).trim() !== q) return; }
        const groups = {};
        pick(cache).forEach(x => { (groups[x.it.kind] = groups[x.it.kind] || []).length < (x.it.kind === 'Buchungen' || x.it.kind === 'Vorrat' ? 8 : 5) && groups[x.it.kind].push(x.it); });
        results = [...results, ...Object.values(groups).flat()]; paint();
    }

    const TC = { emerald: '#34d399', yellow: '#facc15', amber: '#fbbf24', indigo: '#818cf8', rose: '#fb7185', slate: '#cbd5e1', sky: '#38bdf8' };
    const iconOf = ic => { const m = /text-(\w+)-\d+/.exec(ic || ''); return { cls: (ic || '').replace(/\btext-\S+/g, '').trim(), col: m ? TC[m[1]] || '' : '' }; };
    function paint(keepScroll) {
        let lastKind = '', h = '';
        results.forEach((r, i) => {
            const k = r.kind === 'page' || r.kind === 'action' ? 'Seiten & Aktionen' : r.kind;
            if (k !== lastKind) { h += `<div class="gs-kind" role="presentation">${esc(k)}</div>`; lastKind = k; }
            const ic = iconOf(r.icon);
            h += `<div data-i="${i}" role="option" aria-selected="${i === sel}" class="gs-item${i === sel ? ' on' : ''}"><i class="fa-solid ${esc(ic.cls)} ic"${ic.col ? ` style="color:${ic.col}"` : ''}></i>
                <div class="tx"><div class="t">${esc(r.title)}</div><div class="s">${esc(r.sub)}</div></div>${i === sel ? '<i class="fa-solid fa-turn-down go" style="transform:rotate(90deg)"></i>' : ''}</div>`;
        });
        list.innerHTML = h || '<div class="gs-empty">Nichts gefunden.</div>';
        if (keepScroll !== true) { const el = list.querySelector(`[data-i="${sel}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); }
    }

    function choose(i) {
        const r = results[i]; if (!r) return;
        close();
        if (r.run) return r.run();
        if (r.href) location.href = r.href;
    }
    function close() { if (box) box.classList.add('hidden'); }
    window.openSearch = function () {
        if (typeof currentUser === 'undefined' || !currentUser) return;
        build(); box.classList.remove('hidden'); input.value = ''; sel = 0; run(); setTimeout(() => input.focus(), 30);
    };
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (box && !box.classList.contains('hidden')) close(); else openSearch(); } });
})();
