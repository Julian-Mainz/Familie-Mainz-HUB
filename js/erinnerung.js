// js/erinnerung.js – Erinnerungen am Gerät (Handy, Tablet, PC) für Medikamente und Gewohnheiten. Ohne eigenen Server:
// 1) Solange eine Seite des Dashboards oder das OS offen ist (auch im Hintergrund, z. B. als installierte App), zeigt der Browser zur
//    Einnahmezeit eine Mitteilung – aber nur, wenn noch nicht abgehakt. Verpasste Zeiten (bis 3 Stunden) kommen beim Öffnen nach.
// 2) Installierte App auf Android (Chrome): Der Service Worker schaut zusätzlich ab und zu nach (regelmäßige Hintergrund-Synchronisation),
//    das kann sich aber verspäten – der Browser bestimmt, wann.
// 3) Zuverlässig auch bei geschlossenem Dashboard: Kalenderdatei (.ics) mit Weckern für die Handy-Kalender-App.
// Eingeschaltet wird je Gerät (localStorage 'jm-remind'), weil jedes Gerät selbst Mitteilungen erlauben muss.
(function () {
    'use strict';
    if (window.JMR) return;
    const KEY = 'jm-remind', SEEN = 'jm-remind-seen', CACHE = 'erinnerung-jm', FILE = '/__erinnerungen.json';   // Cache-Name nicht mit „jm-“ beginnen (das räumt der Service Worker auf)
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } } };
    const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    const loadScript = src => new Promise((ok, bad) => { if ([...document.scripts].some(s => s.src.includes(src))) return ok(); const s = document.createElement('script'); s.src = (window.assetUrl || (x => x))(src); s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
    let U = null, timers = [], started = false, refreshT = null;
    const supported = () => 'Notification' in window && 'serviceWorker' in navigator;
    const on = () => ls.get(KEY) === '1' && supported() && Notification.permission === 'granted';
    const seen = () => { try { return JSON.parse(ls.get(SEEN) || '{}'); } catch (e) { return {}; } };
    const markSeen = id => { const s = seen(), cut = Date.now() - 3 * 864e5; Object.keys(s).forEach(k => { if (s[k] < cut) delete s[k]; }); s[id] = Date.now(); ls.set(SEEN, JSON.stringify(s)); };
    const canHH = () => typeof can === 'function' && U && can(U, 'hh_medis');
    const canGW = () => typeof can === 'function' && U && can(U, 'gewohnheiten');

    // Plan für heute und morgen: [{ id, when (ms), title, body, url, check }]
    async function plan() {
        const out = [], now = new Date(), days = [iso(now), iso(new Date(now.getTime() + 864e5))];
        if (canHH()) { try { await loadScript('/js/haushalt.js'); const meds = (await db.collection('hh_meds').where('owner', '==', U.email).get()).docs.map(d => ({ id: d.id, ...d.data() })), P = HH.prefs(U);
            days.forEach(d => meds.filter(m => !m.paused && (m.remind !== false)).forEach(m => HH.medDoses(m, d).forEach(x => { const taken = +(((m.taken || {})[d] || {})[x.slot]) || 0; if (taken) return;
                out.push({ id: `med:${m.id}:${d}:${x.slot}`, when: new Date(`${d}T${x.time}:00`).getTime(), title: `💊 ${m.name}${m.strength ? ' ' + m.strength : ''}`, body: `${x.dose}× ${x.label}${m.person && P.persons.length > 1 ? ' · ' + m.person : ''}`, url: '/haushalt.html#medis', check: { col: 'hh_meds', id: m.id, d, s: x.slot } }); }))); } catch (e) { /* Regeln fehlen oder offline */ } }
        if (canGW()) { try { await loadScript('/js/gewohnheiten.js'); const hs = await GW.load(db, U); GW.schedule(hs).forEach(x => out.push({ ...x, when: new Date(`${days[0]}T${x.at}:00`).getTime() })); } catch (e) { /* egal */ } }
        return out.sort((a, b) => a.when - b.when);
    }
    // Vor dem Anzeigen frisch nachsehen, ob es inzwischen erledigt ist
    async function stillOpen(x) {
        try { const c = x.check; if (!c) return true; const d = (await db.collection(c.col).doc(c.id).get()).data() || {};
            if (c.col === 'hh_meds') return !d.paused && !(+(((d.taken || {})[c.d] || {})[c.s]) || 0);
            if (c.kind === 'gw') { const t = iso(new Date()); return !d.archived && window.GW && !GW.done({ ...d, id: c.id }, t); }
        } catch (e) { /* offline: lieber erinnern */ }
        return true;
    }
    async function show(x) {
        if (!on() || seen()[x.id]) return; if (!(await stillOpen(x))) return; markSeen(x.id);
        if (window.JMDesktop) { try { const n = new Notification(x.title, { body: x.body, tag: x.id, icon: '/icons/icon-192.png', requireInteraction: x.id.startsWith('med:') }); n.onclick = () => { JMDesktop.show(); if (x.url && location.pathname + location.hash !== x.url) location.href = x.url; }; } catch (e) { /* egal */ } return; }   // Windows-Programm
        try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(x.title, { body: x.body, tag: x.id, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: x.url }, requireInteraction: x.id.startsWith('med:'), renotify: false }); }
        catch (e) { try { new Notification(x.title, { body: x.body, tag: x.id, icon: '/icons/icon-192.png' }); } catch (e2) { /* egal */ } }
    }
    async function refresh() {
        clearTimeout(refreshT); timers.forEach(clearTimeout); timers = [];
        if (!on()) return;
        const list = await plan(), now = Date.now();
        list.forEach(x => { const dt = x.when - now; if (dt <= 0 && dt > -3 * 3600000) show(x); else if (dt > 0 && dt < 26 * 3600000) timers.push(setTimeout(() => show(x), dt)); });
        // Für den Service Worker (Hintergrund-Synchronisation der installierten App) ablegen
        try { const c = await caches.open(CACHE); await c.put(FILE, new Response(JSON.stringify({ at: now, items: list.filter(x => x.when > now - 3 * 3600000).map(({ check, ...r }) => r) }), { headers: { 'Content-Type': 'application/json' } })); } catch (e) { /* egal */ }
        refreshT = setTimeout(refresh, 15 * 60000);
    }
    async function enable() {
        if (!supported()) return { ok: false, msg: 'Dieser Browser kann keine Mitteilungen anzeigen.' };
        let p = Notification.permission; if (p !== 'granted') p = await Notification.requestPermission();
        if (p !== 'granted') return { ok: false, msg: 'Mitteilungen sind für diese Seite blockiert. Erlaube sie in den Browser- bzw. Handy-Einstellungen.' };
        ls.set(KEY, '1');
        try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) { const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => null); if (!st || st.state === 'granted') await reg.periodicSync.register('jm-erinnerung', { minInterval: 60 * 60000 }); } } catch (e) { /* nicht unterstützt */ }
        await refresh(); return { ok: true };
    }
    function disable() { ls.set(KEY, '0'); timers.forEach(clearTimeout); timers = []; navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.periodicSync && r.periodicSync.unregister('jm-erinnerung')).catch(() => {}); }
    async function test() { const r = on() ? { ok: true } : await enable(); if (!r.ok) return r; if (window.JMDesktop) { new Notification('So sehen Erinnerungen aus', { body: 'Klappt! Zur Einnahmezeit kommt eine Mitteilung wie diese.', icon: '/icons/icon-192.png' }); return { ok: true }; } try { const reg = await navigator.serviceWorker.ready; await reg.showNotification('So sehen Erinnerungen aus', { body: 'Klappt! Zur Einnahmezeit kommt eine Mitteilung wie diese.', tag: 'jm-test', icon: '/icons/icon-192.png', data: { url: location.pathname } }); } catch (e) { new Notification('So sehen Erinnerungen aus', { body: 'Klappt!' }); } return { ok: true }; }

    // ---------- Kalenderdatei (.ics) mit Weckern ----------
    const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const icsDate = d => d.replace(/-/g, '');
    const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const TZ = 'BEGIN:VTIMEZONE\r\nTZID:Europe/Berlin\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nTZNAME:CEST\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nTZNAME:CET\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE';
    function vevent(uid, title, desc, start, time, rrule) {
        const st = `${icsDate(start)}T${time.replace(':', '')}00`, stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
        return ['BEGIN:VEVENT', `UID:${uid}@julian-mainz.de`, `DTSTAMP:${stamp}`, `DTSTART;TZID=Europe/Berlin:${st}`, 'DURATION:PT10M', `SUMMARY:${icsEsc(title)}`, desc ? `DESCRIPTION:${icsEsc(desc)}` : '', rrule ? `RRULE:${rrule}` : '', 'TRANSP:TRANSPARENT',
            'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].filter(Boolean).join('\r\n');
    }
    // Medikamente (mit Einnahmeplan) und Gewohnheiten (mit Uhrzeit) als wiederkehrende Termine
    function ics({ meds = [], habits = [], person = '' }) {
        const t = iso(new Date()), ev = [];
        meds.filter(m => m.kind !== 'kit' && !m.asNeeded && !m.paused && (!person || (m.person || '') === person) && (!m.end || m.end >= t)).forEach(m => {
            const start = m.start && m.start > t ? m.start : t, until = m.end ? `;UNTIL=${icsDate(m.end)}T235959Z` : '';
            let rr = `FREQ=DAILY${until}`, s0 = start;
            if (m.rhythm === 'days') rr = `FREQ=WEEKLY;BYDAY=${(m.days || []).map(d => BYDAY[d]).join(',')}${until}`;
            else if (m.rhythm === 'every') { const n = Math.max(1, +m.every || 1); rr = `FREQ=DAILY;INTERVAL=${n}${until}`; if (m.start) { let d = m.start; while (d < t) { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); d = iso(x); } s0 = d; } }
            if (m.rhythm === 'days' && !(m.days || []).length) return;
            (window.HH ? HH.SLOTS : [['m', 'Morgens', '08:00'], ['n', 'Mittags', '12:00'], ['a', 'Abends', '18:00'], ['z', 'Zur Nacht', '22:00']]).forEach(([k, l, def]) => { const dose = +((m.plan || {})[k]) || 0; if (!dose) return;
                ev.push(vevent(`med-${m.id}-${k}`, `💊 ${m.name}${m.strength ? ' ' + m.strength : ''} (${dose}×)`, `${l}${m.person ? ' · ' + m.person : ''}${m.note ? '\n' + m.note : ''}\nAbhaken im J.Mainz Dashboard: https://julian-mainz.de/haushalt.html#medis`, s0, (m.times || {})[k] || def, rr)); });
        });
        habits.filter(h => !h.archived && h.remind).forEach(h => {
            const rr = h.freq === 'days' && (h.days || []).length ? `FREQ=WEEKLY;BYDAY=${h.days.map(d => BYDAY[d]).join(',')}` : 'FREQ=DAILY';
            ev.push(vevent(`gw-${h.id}`, `🌱 ${h.name}`, 'Abhaken im J.Mainz Dashboard: https://julian-mainz.de/gewohnheiten.html', h.start && h.start > t ? h.start : t, h.remind, rr));
        });
        return ev.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//J.Mainz Dashboard//Erinnerungen//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:J.Mainz Erinnerungen', TZ, ...ev, 'END:VCALENDAR'].join('\r\n') : '';
    }
    function download(text, name) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })), download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

    // ---------- Dialog „Erinnerung aufs Handy“ (Haushalt → Medikamente, Gewohnheiten) ----------
    // o: { host (Element für den Dialog), toast(msg, bad), meds: [], habits: [], persons: [] }
    function dialog(o) {
        const st = on(), installed = !!window.JMDesktop || matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        const m = document.createElement('div'); m.className = 'hh-mod'; m.innerHTML = `<div class="hh-box jmr" role="dialog" aria-modal="true"><h3><i class="fa-solid fa-mobile-screen"></i>Erinnerung aufs Handy</h3>
            <section class="jmr-o"><div class="jmr-h"><span class="jmr-n">1</span><div><b>Mitteilungen auf diesem Gerät</b><small>${st ? '<span class="hh-tag" style="background:rgba(74,222,128,.18);color:#86efac">eingeschaltet</span>' : 'aus'}</small></div></div>
                <p class="hh-note">Zur Einnahmezeit erscheint eine Mitteilung – nur, wenn du noch nicht abgehakt hast. ${window.JMDesktop ? 'Im Windows-Programm klappt das auch bei geschlossenem Fenster, solange es im Hintergrund läuft (Symbol neben der Uhr).</p><p class="hh-note" hidden>' : ''}Klappt, solange das Dashboard${installed ? '' : ' (am besten als App installiert)'} offen ist, auch im Hintergrund. Ganz geschlossen kann der Browser ohne eigenen Server nicht zuverlässig wecken.${ios && !installed ? ' Auf dem iPhone geht das nur, wenn das Dashboard über „Teilen → Zum Home-Bildschirm“ installiert ist.' : ''}</p>
                <div class="hh-acts start">${st ? '<button type="button" class="hh-btn" data-k="off"><i class="fa-solid fa-bell-slash"></i>Ausschalten</button><button type="button" class="hh-btn" data-k="test"><i class="fa-solid fa-paper-plane"></i>Test-Mitteilung</button>' : '<button type="button" class="hh-btn pri" data-k="on"><i class="fa-solid fa-bell"></i>Auf diesem Gerät einschalten</button>'}</div></section>
            <section class="jmr-o"><div class="jmr-h"><span class="jmr-n">2</span><div><b>In den Handy-Kalender</b><small>zuverlässig, auch wenn das Dashboard zu ist</small></div></div>
                <p class="hh-note">Lädt eine Kalenderdatei mit allen Einnahmezeiten als Termine mit Wecker. Auf dem Handy öffnen und in den Kalender übernehmen. Ändert sich der Plan, die alte Erinnerung im Kalender löschen und neu laden.</p>
                ${(o.persons || []).length > 1 ? `<label class="hh-f"><span>Für</span><select class="hh-in" data-p><option value="">Alle Personen</option>${o.persons.map(p => `<option>${String(p).replace(/[&<>"']/g, '')}</option>`).join('')}</select></label>` : ''}
                <div class="hh-acts start"><button type="button" class="hh-btn pri" data-k="ics"><i class="fa-solid fa-calendar-plus"></i>Kalenderdatei laden</button></div></section>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Fertig</button></div></div>`;
        o.host.appendChild(m);
        const close = () => m.remove();
        m.addEventListener('click', async e => {
            if (e.target === m || e.target.closest('[data-close]')) return close();
            const k = e.target.closest('[data-k]'); if (!k) return;
            if (k.dataset.k === 'on') { const r = await enable(); o.toast(r.ok ? 'Erinnerungen auf diesem Gerät sind eingeschaltet' : r.msg, !r.ok); close(); if (r.ok) dialog(o); }
            if (k.dataset.k === 'off') { disable(); o.toast('Erinnerungen auf diesem Gerät sind aus'); close(); dialog(o); }
            if (k.dataset.k === 'test') { const r = await test(); if (!r.ok) o.toast(r.msg, true); }
            if (k.dataset.k === 'ics') { const p = m.querySelector('[data-p]'), txt = ics({ meds: o.meds || [], habits: o.habits || [], person: p ? p.value : '' }); if (!txt) return o.toast('Es gibt nichts mit festen Uhrzeiten. Trag bei Medikamenten einen Einnahmeplan oder bei Gewohnheiten eine Erinnerungszeit ein.', true); download(txt, `Erinnerungen${p && p.value ? '_' + p.value.replace(/\s+/g, '_') : ''}.ics`); o.toast('Kalenderdatei geladen – jetzt öffnen und in den Kalender übernehmen'); }
        });
        document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    }

    // Start: einmal je Seite, sobald jemand angemeldet ist (Dashboard: drawer.js, OS: office.js)
    function start(user) {
        if (started || !user) return; U = user; started = true;
        if (!canHH() && !canGW()) return;
        setTimeout(refresh, 4000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden && on()) refresh(); });
    }
    window.JMR = { start, refresh, enable, disable, test, isOn: on, supported, ics, download, dialog, plan };
})();
