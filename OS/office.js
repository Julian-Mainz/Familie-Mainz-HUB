// OS/office.js – Writer, Tabellen und Präsentation werden erst beim ersten Öffnen geladen (das OS startet dadurch schneller).
// Die Dateien stehen in OS/index.html als <link rel="prefetch" data-lazy …>: Der Browser lädt sie in Ruhe vor, führt sie aber erst aus, wenn man die App öffnet.
(function () {
    'use strict';
    const KIT = ['officekit.js', 'chart.js'];             // gemeinsam: Automatisch speichern, Versionen, Vorlagen, Diagramme
    const GROUPS = { writer: [...KIT, 'docx.js', 'writer.js'], tabellen: [...KIT, 'sheetcore.js', 'calc.js'], praesentation: [...KIT, 'pptx.js', 'slides.js'] };
    const APPS = [
        { id: 'writer', name: 'Writer', icon: 'fa-file-word', c: '#2b6cdf', native: 'writer', w: 1120, h: 760 },
        { id: 'tabellen', name: 'Tabellen', icon: 'fa-table-cells', c: '#1e8e4e', native: 'tabellen', w: 1160, h: 760 },
        { id: 'praesentation', name: 'Präsentation', icon: 'fa-person-chalkboard', c: '#d24726', native: 'praesentation', w: 1180, h: 780 },
    ];
    // Eigene OS-Apps statt der Dashboard-Seiten im Fenster (gleiche Daten, eigene Oberfläche) – ebenfalls erst beim Öffnen geladen
    const NATIVE2 = [
        [{ id: 'wand', name: 'Kalender', icon: 'fa-calendar-days', c: '#22d3ee', perm: 'termine', path: '/wand.html', w: 1180, h: 780 }, ['/js/calendar-core.js', 'app-kalender.js']],
        [{ id: 'zeiterfassung', name: 'Zeiterfassung', icon: 'fa-business-time', c: '#34d399', perm: 'zeit', path: '/zeiterfassung.html', w: 1120, h: 760 }, ['/js/timesheet.js', 'app-zeit.js']],
        [{ id: 'haushalt', name: 'Haushalt', icon: 'fa-house-chimney', c: '#a3e635', perm: 'haushalt', path: '/haushalt.html', w: 1200, h: 800 }, ['/js/haushalt.js', '/js/haushalt-med.js', '/js/haushalt-more.js', '/js/haushalt-kueche.js', '/js/haushalt-auto.js', 'app-haushalt.js']],
        [{ id: 'gewohnheiten', name: 'Gewohnheiten', icon: 'fa-seedling', c: '#fb923c', perm: 'gewohnheiten', path: '/gewohnheiten.html', w: 1000, h: 760 }, ['/js/gewohnheiten.js', 'app-gewohnheiten.js']],
        [{ id: 'projekte', name: 'Projekte', icon: 'fa-cube', c: '#60a5fa', perm: 'projekte', path: '/projekte.html', w: 980, h: 760 }, ['/js/projekte.js', 'app-projekte.js']],
        [{ id: 'finanzen', name: 'Finanzen', icon: 'fa-coins', c: '#facc15', perm: 'finanzen', path: '/finanzen.html', w: 1160, h: 780 }, ['app-finanzen.js']],
        [{ id: 'passwort', name: 'Passwort-Safe', icon: 'fa-shield-halved', c: '#fb923c', perm: 'tresor', path: '/passwort.html', w: 980, h: 680 }, ['app-tresor.js']],
        [{ id: 'spotify', name: 'Spotify', icon: 'fa-headphones', c: '#4ade80', perm: 'spotify', path: '/spotify.html', w: 1080, h: 720 }, ['app-spotify.js']],
        [{ id: 'changelog', name: 'Changelog', icon: 'fa-clock-rotate-left', c: '#a78bfa', path: '/changelog.html', w: 1000, h: 720 }, ['app-changelog.js']],
        [{ id: 'admin', name: 'Admin', icon: 'fa-user-shield', c: '#c084fc', admin: true, path: '/admin.html', w: 1180, h: 780 }, ['app-admin.js']],
        // Nur im OS: Wetter, Verträge & Fristen, Speicher & Sicherung, Zeichnen
        [{ id: 'wetter', name: 'Wetter', icon: 'fa-cloud-sun', c: '#38bdf8', w: 1140, h: 780 }, ['app-wetter.js']],
        [{ id: 'vertraege', name: 'Verträge', icon: 'fa-file-signature', c: '#f472b6', perm: 'fin_vertraege', w: 1140, h: 760 }, ['app-vertraege.js']],
        [{ id: 'speicher', name: 'Speicher & Sicherung', icon: 'fa-hard-drive', c: '#34d399', w: 1080, h: 760 }, ['app-speicher.js']],
        [{ id: 'zeichnen', name: 'Zeichnen', icon: 'fa-paintbrush', c: '#fb7185', w: 1200, h: 800 }, ['app-zeichnen.js']],
    ];
    NATIVE2.forEach(([a, files]) => { a.native = a.id; APPS.push(a); GROUPS[a.id] = ['app-kit.js', ...files]; });
    let API = null, U = null; const mods = {}, loading = {};
    const url = f => { const l = document.querySelector(`link[data-lazy][href^="${f}"]`); return l ? l.getAttribute('href') : f; };
    const script = f => loading[f] || (document.querySelector(`script[src^="${f}"]`) ? (loading[f] = Promise.resolve()) : null) || (loading[f] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url(f); s.onload = res; s.onerror = () => { delete loading[f]; rej(new Error(`„${f}“ konnte nicht geladen werden. Bist du online?`)); }; document.head.appendChild(s); }));
    const need = id => (mods[id] ? Promise.resolve(mods[id]) : GROUPS[id].reduce((p, f) => p.then(() => script(f)), Promise.resolve()).then(() => { if (!mods[id]) throw new Error('App nicht gefunden'); return mods[id]; }));
    window.JMOS_LAZY = {
        register(id, m) { mods[id] = m; if (API) { if (window.JMOFFICE) JMOFFICE.init(API, U); m.init && m.init(API, U); } },
        need,                                       // z. B. für die Volltextsuche: JMOS_LAZY.need('writer')
        script,
    };
    const stub = id => (body, win) => {
        body.innerHTML = '<div class="lz-load"><i class="fa-solid fa-spinner fa-spin"></i><span>Wird geladen …</span></div>';
        need(id).then(m => { body.innerHTML = ''; m.ui(body, win); }).catch(x => { body.innerHTML = `<div class="lz-load"><i class="fa-solid fa-triangle-exclamation" style="color:#f87171"></i><span>${String(x.message).replace(/</g, '&lt;')}</span></div>`; });
    };
    const opener = id => ({ open: key => API.openApp(id, { key: id.slice(0, 2) + ':' + key, params: { open: key } }), create: (folder, tpl) => API.openApp(id, { key: id.slice(0, 2) + ':neu' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), params: { folder: folder || '', tpl: tpl || 'leer' } }) });
    window.JMOS_WRITER = opener('writer'); window.JMOS_CALC = opener('tabellen'); window.JMOS_SLIDES = opener('praesentation');
    // Zeichnen: Bild aus dem Explorer öffnen oder ein Bild (z. B. Bildschirmfoto) übergeben
    window.JMOS_HAND = window.JMOS_HAND || {};
    window.JMOS_DRAW = {
        open: key => API.openApp('zeichnen', { key: 'zn:' + key, params: { open: key } }),
        image: (blob, name) => { const id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); JMOS_HAND[id] = { blob, name }; return API.openApp('zeichnen', { key: 'zn:' + id, params: { hand: id } }); },
    };
    // gleiche Fenster-Schlüssel wie in den Apps selbst
    window.JMOS_WRITER.open = key => API.openApp('writer', { key: 'wr:' + key, params: { open: key } });
    window.JMOS_CALC.open = key => API.openApp('tabellen', { key: 'tb:' + key, params: { open: key } });
    window.JMOS_SLIDES.open = key => API.openApp('praesentation', { key: 'px:' + key, params: { open: key } });
    // Verträge: beim Start an anstehende Kündigungsfristen erinnern (Mitteilung). Die App speichert dafür je Vertrag die nächste Frist (naechsteFrist).
    function contractReminders(user) {
        setTimeout(async () => {
            if (!window.JMOS_NOTIFY || !user || !user.email || typeof db === 'undefined' || !can(user, 'fin_vertraege')) return;
            try {
                const s = await db.collection('contracts').where('owner', '==', user.email).get(), t = new Date(); t.setHours(0, 0, 0, 0); const items = [];
                s.docs.forEach(d => { const c = d.data(); if (c.kind === 'absender' || c.gekuendigt || !/^\d{4}-\d{2}-\d{2}$/.test(c.naechsteFrist || '')) return;
                    const f = new Date(+c.naechsteFrist.slice(0, 4), +c.naechsteFrist.slice(5, 7) - 1, +c.naechsteFrist.slice(8, 10)), n = Math.round((f - t) / 864e5);
                    if (n < 0 || n > (c.erinnerung ?? 30)) return;
                    items.push({ id: `vt:${d.id}:${c.naechsteFrist}`, icon: 'fa-file-signature', c: '#f472b6', prio: n <= 7 ? 4 : 2, time: Date.now(), title: `Kündigungsfrist: ${c.name || 'Vertrag'}`,
                        text: n === 0 ? 'Heute ist der letzte Tag zum Kündigen.' : `Noch ${n} ${n === 1 ? 'Tag' : 'Tage'} – kündigen bis ${f.toLocaleDateString('de-DE')}.`, appName: 'Verträge', run: () => API.openApp('vertraege', { params: { id: d.id } }) }); });
                if (items.length) JMOS_NOTIFY('vertraege', items);
            } catch (x) { /* Regel noch nicht eingetragen oder offline: dann ohne Erinnerung */ }
        }, 6000);
    }
    // Haushalt: Medikamente knapp oder fällig, MHD, Haushaltsplan, Garantie – beim Start und dann stündlich
    window.JMOS_LOAD = f => script(f);
    // Zwischenspeicher für die Suche im Startmenü (Vorrat, Rezepte, Medikamente, Geräte, Fahrzeug, Gewohnheiten)
    const HHC = { D: null, habits: [] };
    function haushaltReminders(user) {
        const hhOk = !!(user && user.email) && (typeof can !== 'function' || can(user, 'haushalt')), gwOk = !!(user && user.email) && (typeof can !== 'function' || can(user, 'gewohnheiten'));
        if (!hhOk && !gwOk) return;
        const run = async () => {
            if (typeof db === 'undefined') return;
            if (hhOk) try { await script('/js/haushalt.js'); const D = await HH.load(db, user); HHC.D = D; if (window.JMOS_NOTIFY && Object.values(D).some(a => a.length)) {
                const items = HH.reminders(D, HH.prefs(user)).map(r => ({ ...r, time: Date.now(), appName: 'Haushalt', run: () => API.openApp('haushalt', { params: { tab: r.tab } }) }));
                if (items.length) JMOS_NOTIFY('haushalt', items); } } catch (x) { /* Regeln noch nicht eingetragen oder offline */ }
            if (gwOk) try { await script('/js/gewohnheiten.js'); HHC.habits = await GW.load(db, user); const items = GW.reminders(HHC.habits).map(r => ({ ...r, time: Date.now(), appName: 'Gewohnheiten', run: () => API.openApp('gewohnheiten') }));
                if (window.JMOS_NOTIFY && items.length) JMOS_NOTIFY('gewohnheiten', items); } catch (x) { /* egal */ }
        };
        setTimeout(run, 8000); setInterval(run, 15 * 60000);
    }
    function hhSearch(q) {
        const words = String(q || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean); if (!words.length || words.join('').length < 2) return [];
        const hit = (...f) => { const h = f.join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return words.every(w => h.includes(w)); }, D = HHC.D || {}, out = [], nm = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('de-DE');
        const go = tab => () => API.openApp('haushalt', { params: { tab } });
        (D.items || []).filter(i => hit(i.name, i.loc, i.cat, 'vorrat')).slice(0, 6).forEach(i => out.push({ kind: 'Vorrat', title: i.name, sub: `${nm(i.qty)} ${i.unit || 'Stück'}${i.loc ? ' · ' + i.loc : ''}`, icon: 'fa-box-archive', c: '#a3e635', run: go('vorrat'), s: 2 }));
        (D.recipes || []).filter(r => hit(r.name, r.cat, (r.tags || []).join(' '), (r.ingredients || []).map(g => g.n).join(' '), 'rezept')).slice(0, 5).forEach(r => out.push({ kind: 'Rezept', title: r.name, sub: [r.cat, r.time ? r.time + ' Min' : ''].filter(Boolean).join(' · '), icon: 'fa-book-open', c: '#fb923c', run: go('rezepte'), s: 2 }));
        (D.meds || []).filter(m => hit(m.name, m.strength, m.person, 'medikament')).slice(0, 4).forEach(m => out.push({ kind: 'Medikament', title: m.name + (m.strength ? ' ' + m.strength : ''), sub: `noch ${nm(m.stock)} ${m.unit || 'Stück'}${m.person ? ' · ' + m.person : ''}`, icon: 'fa-pills', c: '#f472b6', run: go('medis'), s: 2 }));
        (D.devices || []).filter(g => hit(g.name, g.brand, g.model, g.serial, 'gerät')).slice(0, 4).forEach(g => out.push({ kind: 'Gerät', title: g.name, sub: [g.brand, g.model].filter(Boolean).join(' '), icon: 'fa-plug', c: '#38bdf8', run: go('geraete'), s: 1 }));
        (D.chores || []).filter(c => hit(c.name, c.room)).slice(0, 4).forEach(c => out.push({ kind: 'Haushaltsplan', title: c.name, sub: c.room || '', icon: 'fa-broom', c: '#a3e635', run: go('plan'), s: 1 }));
        (D.vehicles || []).filter(v => hit(v.name, v.plate, v.make, v.model, 'auto fahrzeug')).slice(0, 3).forEach(v => out.push({ kind: 'Fahrzeug', title: v.name, sub: [v.plate, v.make, v.model].filter(Boolean).join(' · '), icon: 'fa-car', c: '#f97316', run: go('fahrzeug'), s: 1 }));
        (D.shop || []).filter(x => !x.done && hit(x.name, 'einkauf')).slice(0, 4).forEach(x => out.push({ kind: 'Einkaufsliste', title: x.name, sub: `${nm(x.qty)} ${x.unit || ''}`, icon: 'fa-cart-shopping', c: '#facc15', run: go('einkauf'), s: 1 }));
        HHC.habits.filter(h => !h.archived && hit(h.name, 'gewohnheit')).slice(0, 4).forEach(h => out.push({ kind: 'Gewohnheit', title: h.name, sub: 'Gewohnheiten öffnen', icon: h.icon || 'fa-seedling', c: h.color || '#fb923c', run: () => API.openApp('gewohnheiten'), s: 1 }));
        return out;
    }
    (window.JMOS_EXT = window.JMOS_EXT || []).push({
        apps: APPS, ui: Object.fromEntries(APPS.map(a => [a.id, stub(a.id)])),
        init(api, user) { API = api; U = user; if (window.JMOFFICE) JMOFFICE.init(api, user); Object.values(mods).forEach(m => m.init && m.init(api, user)); contractReminders(user); haushaltReminders(user); if (typeof can === 'function' && (can(user, 'hh_medis') || can(user, 'gewohnheiten'))) script('/js/erinnerung.js').then(() => window.JMR && JMR.start(user)).catch(() => {}); (window.JMOS_SEARCH_EXTRA = window.JMOS_SEARCH_EXTRA || []).push(hhSearch); if (window.JMDesktop && window.JMDesktop.pc) script('/js/desktop-pc.js').then(() => window.JMPC && JMPC.start(user, api)).catch(() => {}); },
    });
})();
