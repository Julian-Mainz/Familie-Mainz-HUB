// js/gewohnheiten.js – Gewohnheiten: gemeinsamer Baustein für die Dashboard-Seite /gewohnheiten.html, die OS-App, das Startseiten-Modul und das OS-Widget.
// Daten (privat, owner = E-Mail): habits { name, icon, color, kind: check|count|avoid, target, unit, freq: daily|days|week, days: [0-6], perWeek, remind: 'HH:MM',
//   start, archived, order, note, log: { 'JJJJ-MM-TT': n } } – das Protokoll reicht gut 13 Monate zurück (für Serien und Jahresübersicht).
// Nutzt die Oberfläche (CSS-Klassen) des Haushalts (assets/haushalt.css) mit eigener Akzentfarbe.
(function () {
    'use strict';
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const p2 = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const today = () => iso(new Date());
    const addD = (s, n) => { const d = pD(s); d.setDate(d.getDate() + n); return iso(d); };
    const diff = (a, b) => Math.round((pD(b) - pD(a)) / 864e5);
    const wd = s => pD(s).getDay();
    const weekStart = s => addD(s, -((wd(s) + 6) % 7));
    const fW = s => pD(s).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
    const fD = s => pD(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const num = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('de-DE');
    const COL = 'habits', KEEP = 400;
    const WDS = [[1, 'Mo'], [2, 'Di'], [3, 'Mi'], [4, 'Do'], [5, 'Fr'], [6, 'Sa'], [0, 'So']];
    const COLORS = ['#fb923c', '#f87171', '#f472b6', '#a78bfa', '#818cf8', '#38bdf8', '#22d3ee', '#2dd4bf', '#4ade80', '#a3e635', '#facc15', '#94a3b8'];
    const ICONS = ['fa-check', 'fa-glass-water', 'fa-dumbbell', 'fa-person-running', 'fa-person-walking', 'fa-bicycle', 'fa-book', 'fa-spa', 'fa-bed', 'fa-apple-whole', 'fa-carrot', 'fa-tooth', 'fa-pen-nib', 'fa-language', 'fa-music', 'fa-guitar',
        'fa-brain', 'fa-heart-pulse', 'fa-pills', 'fa-sun', 'fa-moon', 'fa-leaf', 'fa-broom', 'fa-dog', 'fa-piggy-bank', 'fa-laptop-code', 'fa-mobile-screen', 'fa-wine-glass', 'fa-ban-smoking', 'fa-mug-hot', 'fa-shoe-prints', 'fa-phone'];
    const TPL = [['Wasser trinken', 'count', 8, 'Gläser', 'fa-glass-water', '#38bdf8'], ['Sport', 'week', 3, '', 'fa-dumbbell', '#f97316'], ['Lesen', 'count', 20, 'Min', 'fa-book', '#a78bfa'], ['Meditieren', 'check', 1, '', 'fa-spa', '#2dd4bf'],
        ['Spazieren gehen', 'check', 1, '', 'fa-person-walking', '#4ade80'], ['10.000 Schritte', 'check', 1, '', 'fa-shoe-prints', '#facc15'], ['Vor 23 Uhr schlafen', 'check', 1, '', 'fa-bed', '#818cf8'], ['Obst & Gemüse', 'count', 5, 'Portionen', 'fa-apple-whole', '#f87171'],
        ['Kein Alkohol', 'avoid', 1, '', 'fa-wine-glass', '#fb7185'], ['Nicht rauchen', 'avoid', 1, '', 'fa-ban-smoking', '#94a3b8'], ['Zahnseide', 'check', 1, '', 'fa-tooth', '#e2e8f0'], ['Tagebuch schreiben', 'check', 1, '', 'fa-pen-nib', '#fbbf24'],
        ['Vokabeln lernen', 'count', 15, 'Min', 'fa-language', '#22d3ee'], ['Kein Handy im Bett', 'avoid', 1, '', 'fa-mobile-screen', '#64748b']];

    // ---------- Rechnungen ----------
    const started = (h, d) => !h.start || d >= h.start;
    const due = (h, d) => started(h, d) && (h.freq === 'days' ? (h.days || []).includes(wd(d)) : true);
    const val = (h, d) => +((h.log || {})[d]) || 0;
    const goal = h => h.kind === 'count' ? Math.max(1, +h.target || 1) : 1;
    const done = (h, d) => val(h, d) >= goal(h);
    const weekCount = (h, ws) => { let n = 0; for (let i = 0; i < 7; i++) if (val(h, addD(ws, i)) > 0) n++; return n; };
    const perWeek = h => Math.max(1, Math.min(7, +h.perWeek || 3));
    function streak(h) {
        const t = today();
        if (h.freq === 'week') { let ws = weekStart(t), n = 0; if (weekCount(h, ws) < perWeek(h)) ws = addD(ws, -7); while (weekCount(h, ws) >= perWeek(h) && started(h, addD(ws, 6))) { n++; ws = addD(ws, -7); if (n > 60) break; } return { n, unit: n === 1 ? 'Woche' : 'Wochen' }; }
        let d = t, n = 0; if (due(h, d) && !done(h, d)) d = addD(d, -1);
        for (let i = 0; i < KEEP; i++) { if (!started(h, d)) break; if (due(h, d)) { if (!done(h, d)) break; n++; } d = addD(d, -1); }
        return { n, unit: n === 1 ? 'Tag' : 'Tage' };
    }
    function best(h) {
        const t = today(); let b = 0, c = 0;
        if (h.freq === 'week') { for (let i = 60; i >= 0; i--) { const ws = addD(weekStart(t), -7 * i); if (!started(h, addD(ws, 6))) continue; if (weekCount(h, ws) >= perWeek(h)) { c++; b = Math.max(b, c); } else if (i) c = 0; } return b; }
        for (let i = KEEP; i >= 0; i--) { const d = addD(t, -i); if (!due(h, d)) continue; if (done(h, d)) { c++; b = Math.max(b, c); } else if (i) c = 0; }
        return b;
    }
    function rate(h, days = 30) {
        const t = today();
        if (h.freq === 'week') { let ok = 0, all = 0; for (let i = 1; i <= Math.ceil(days / 7); i++) { const ws = addD(weekStart(t), -7 * i); if (!started(h, addD(ws, 6))) continue; all++; if (weekCount(h, ws) >= perWeek(h)) ok++; } return all ? ok / all : null; }
        let ok = 0, all = 0; for (let i = 1; i <= days; i++) { const d = addD(t, -i); if (!due(h, d)) continue; all++; if (done(h, d)) ok++; } if (due(h, t) && done(h, t)) { ok++; all++; } return all ? ok / all : null;
    }
    const freqTxt = h => h.freq === 'week' ? `${perWeek(h)}× pro Woche` : h.freq === 'days' ? WDS.filter(([d]) => (h.days || []).includes(d)).map(w => w[1]).join(', ') : 'täglich';
    const goalTxt = h => h.kind === 'count' ? `${num(goal(h))} ${esc(h.unit || '×')}` : h.kind === 'avoid' ? 'vermeiden' : '';
    const active = list => list.filter(h => !h.archived).sort((a, b) => (+a.order || 0) - (+b.order || 0) || (a.name || '').localeCompare(b.name || '', 'de'));
    // Für einen Tag: was ansteht (bei „x-mal pro Woche“ nur, solange das Wochenziel nicht erreicht ist oder heute schon etwas eingetragen ist)
    const dueOn = (list, d) => active(list).filter(h => h.freq === 'week' ? started(h, d) && (weekCount(h, weekStart(d)) < perWeek(h) || val(h, d) > 0) : due(h, d));
    function todaySummary(list) { const t = today(), xs = dueOn(list, t); return { list: xs, done: xs.filter(h => done(h, t)).length, total: xs.length }; }
    // Erinnerungen (OS-Mitteilungen und Handy): fällig, noch nicht erledigt, Uhrzeit vorbei
    function reminders(list) {
        const t = today(), now = new Date().toTimeString().slice(0, 5);
        return dueOn(list, t).filter(h => h.remind && h.remind <= now && !done(h, t)).map(h => ({ id: `gw:${h.id}:${t}`, icon: h.icon || 'fa-check', c: h.color || '#fb923c', prio: 2, title: h.kind === 'avoid' ? `Heute: ${h.name}` : `Gewohnheit: ${h.name}`, text: h.kind === 'count' ? `${num(val(h, t))} von ${num(goal(h))} ${h.unit || ''}`.trim() : 'Noch nicht abgehakt', tab: 'heute' }));
    }
    // Plan für Erinnerungen am Gerät (js/erinnerung.js): heutige Zeiten
    const schedule = list => { const t = today(); return dueOn(list, t).filter(h => h.remind && !done(h, t)).map(h => ({ id: `gw:${h.id}:${t}`, at: h.remind, title: h.kind === 'avoid' ? `Heute: ${h.name}` : h.name, body: h.kind === 'count' ? `Ziel: ${num(goal(h))} ${h.unit || ''}`.trim() : 'Zeit für deine Gewohnheit', url: '/gewohnheiten.html', check: { col: COL, id: h.id, kind: 'gw' } })); };

    async function load(db, U) { try { return (await db.collection(COL).where('owner', '==', U.email).get()).docs.map(d => ({ id: d.id, ...d.data() })); } catch (x) { return []; } }
    async function tick(db, h, d, delta) {
        const log = { ...(h.log || {}) }, cut = addD(today(), -KEEP); Object.keys(log).forEach(k => { if (k < cut) delete log[k]; });
        let v = val(h, d); if (delta === 'toggle') v = done(h, d) ? 0 : goal(h); else v = Math.max(0, v + delta);
        if (v) log[d] = v; else delete log[d];
        await db.collection(COL).doc(h.id).update({ log, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        return v;
    }

    // ---------- Kleine Ansicht (Startseite und OS-Widget, mit Abhaken) ----------
    function ring(p, c) { const r = 26, l = 2 * Math.PI * r; return `<svg viewBox="0 0 64 64" class="gw-ring"><circle cx="32" cy="32" r="${r}" class="tr"/><circle cx="32" cy="32" r="${r}" class="pr" style="stroke:${c || 'var(--hh)'};stroke-dasharray:${l};stroke-dashoffset:${l * (1 - Math.max(0, Math.min(1, p)))}"/></svg>`; }
    function miniHtml(list) {
        const S = todaySummary(list), t = today();
        if (!active(list).length) return '<div class="hh-mini gw-mini"><p class="hh-mini-e"><i class="fa-solid fa-seedling"></i>Noch keine Gewohnheiten. Leg los, z. B. mit „Wasser trinken“ oder „Lesen“.</p><button type="button" class="gw-mini-go" data-gw-open="1">Gewohnheit anlegen</button></div>';
        return `<div class="hh-mini gw-mini"><div class="gw-mini-h"><span class="gw-ringw">${ring(S.total ? S.done / S.total : 1)}<b>${S.done}/${S.total}</b></span><span><b>${S.total && S.done === S.total ? 'Alles geschafft!' : S.total ? 'Heute' : 'Heute ist nichts dran'}</b><small>${S.total ? `${S.total - S.done} offen` : 'Freier Tag'}</small></span></div>
            <div class="gw-mini-l">${S.list.slice(0, 6).map(h => { const ok = done(h, t), st = streak(h); return `<button type="button" class="gw-mini-i${ok ? ' on' : ''}" data-gw-tick="${h.id}" style="--c:${h.color || '#fb923c'}" aria-pressed="${ok}"><i class="fa-solid ${ok ? 'fa-circle-check' : h.icon || 'fa-circle'}"></i><span>${esc(h.name)}${h.kind === 'count' ? `<small>${num(val(h, t))}/${num(goal(h))}</small>` : ''}</span>${st.n > 1 ? `<em title="Serie"><i class="fa-solid fa-fire"></i>${st.n}</em>` : ''}</button>`; }).join('')}</div></div>`;
    }
    function miniMount(box, db, U, onOpen) {
        let list = [];
        const draw = () => { box.innerHTML = miniHtml(list); };
        const off = db.collection(COL).where('owner', '==', U.email).onSnapshot(s => { list = s.docs.map(d => ({ id: d.id, ...d.data() })); draw(); }, () => { box.innerHTML = '<div class="hh-mini gw-mini"><p class="hh-mini-e">Gewohnheiten gerade nicht erreichbar.</p></div>'; });
        box.addEventListener('click', async e => { const b = e.target.closest('[data-gw-tick]'); if (b) { e.stopPropagation(); const h = list.find(x => x.id === b.dataset.gwTick); if (h) try { await tick(db, h, today(), h.kind === 'count' ? (done(h, today()) ? -val(h, today()) : 1) : 'toggle'); } catch (x) { /* egal */ } return; } if (e.target.closest('[data-gw-open]') || !e.target.closest('button')) onOpen && onOpen(); });
        const id = setInterval(() => { if (!document.hidden) draw(); }, 10 * 60000);
        return () => { off(); clearInterval(id); };
    }

    // ---------- Oberfläche ----------
    const TABS = [['heute', 'Heute', 'fa-sun'], ['woche', 'Woche', 'fa-calendar-week'], ['statistik', 'Statistik', 'fa-chart-line'], ['alle', 'Alle', 'fa-list']];
    function mount(root, ctx) {
        const { db, U } = ctx, A = { ctx, db, U, list: [], tab: TABS.some(t => t[0] === ctx.tab) ? ctx.tab : 'heute', day: today(), loaded: false, ws: weekStart(today()) };
        root.innerHTML = `<div class="hh gw ${ctx.os ? 'hh-os' : 'hh-page'}">${ctx.os ? '<div class="hh-h"><span class="hh-ico gw-ico"><i class="fa-solid fa-seedling"></i></span><div><h2>Gewohnheiten</h2><small>Jeden Tag ein bisschen besser</small></div></div>' : ''}
            <div class="hh-bar"><nav class="hh-tabs" role="tablist" aria-label="Ansicht">${TABS.map(([k, l, i]) => `<button type="button" role="tab" data-tab="${k}"><i class="fa-solid ${i}"></i><span>${l}</span></button>`).join('')}</nav><span class="hh-sp"></span><button type="button" class="hh-btn pri" data-a="new"><i class="fa-solid fa-plus"></i><span>Gewohnheit</span></button></div>
            <div class="hh-main"></div></div>`;
        const box = root.querySelector('.hh'), main = root.querySelector('.hh-main'); A.boxEl = box;
        A.toast = (m, bad) => ctx.toast(m, bad); A.err = x => A.toast('Fehler: ' + (x && x.code === 'permission-denied' ? 'Keine Berechtigung (Firestore-Regeln für Gewohnheiten fehlen noch?)' : (x && x.message) || x), true);
        A.log = (a, d) => { try { ctx.log && ctx.log(a, d || {}); } catch (x) { /* egal */ } };
        const render = () => {
            box.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === A.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
            const keep = main.scrollTop; main.innerHTML = !A.loaded ? '<p class="hh-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p>' : A.denied ? '<div class="hh-card hh-warn"><i class="fa-solid fa-lock"></i> Die Gewohnheiten können nicht geladen werden. Wahrscheinlich fehlen die Firestore-Regeln noch.</div>' : VIEWS[A.tab](A); main.scrollTop = keep;
        };
        A.render = render; A.modalOpen = 0;
        const off = db.collection(COL).where('owner', '==', U.email).onSnapshot(s => { A.list = s.docs.map(d => ({ id: d.id, ...d.data() })); A.loaded = true; if (!A.modalOpen) render(); }, x => { A.loaded = true; A.denied = x && x.code === 'permission-denied'; render(); });
        box.addEventListener('click', async ev => {
            const t = ev.target.closest('[data-tab]'); if (t && !t.closest('.hh-mod')) { A.tab = t.dataset.tab; main.scrollTop = 0; return render(); }
            const el = ev.target.closest('[data-a]'); if (!el || el.closest('.hh-mod')) return; const a = el.dataset.a, h = A.list.find(x => x.id === el.dataset.id);
            try {
                if (a === 'new') return edit(A, null);
                if (a === 'remind') { if (!window.JMR) await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = (window.assetUrl || (x => x))('/js/erinnerung.js'); s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); JMR.start(A.U); return JMR.dialog({ host: A.boxEl, toast: A.toast, habits: A.list }); }
                if (a === 'tpl') return edit(A, null, TPL[+el.dataset.i]);
                if (a === 'edit' && h) return edit(A, h);
                if (a === 'tick' && h) { const d = el.dataset.d || A.day; const was = done(h, d); await tick(db, h, d, h.kind === 'count' ? 1 : 'toggle'); if (!was && h.kind !== 'count') cheer(A, h); else if (h.kind === 'count' && val(h, d) + 1 === goal(h)) cheer(A, h); return; }
                if (a === 'minus' && h) return tick(db, h, el.dataset.d || A.day, -1);
                if (a === 'day') { const n = +el.dataset.n; A.day = n ? addD(A.day, n) : today(); if (A.day > today()) A.day = today(); return render(); }
                if (a === 'wk') { const n = +el.dataset.n; A.ws = n ? addD(A.ws, n) : weekStart(today()); return render(); }
                if (a === 'arch' && h) { await db.collection(COL).doc(h.id).update({ archived: !h.archived }); return A.toast(h.archived ? `„${h.name}“ ist wieder aktiv` : `„${h.name}“ pausiert`); }
                if (a === 'up' || a === 'down') { const xs = active(A.list), i = xs.findIndex(x => x.id === el.dataset.id), j = a === 'up' ? i - 1 : i + 1; if (i < 0 || j < 0 || j >= xs.length) return; const b = db.batch(); [xs[i], xs[j]] = [xs[j], xs[i]]; xs.forEach((x, k) => b.update(db.collection(COL).doc(x.id), { order: k })); await b.commit(); return; }
            } catch (x) { A.err(x); }
        });
        const minute = setInterval(() => { if (!box.isConnected) return clearInterval(minute); if (!A.modalOpen && A.tab === 'heute' && !box.contains(document.activeElement)) { if (A.day !== today() && A.dayWasToday) A.day = today(); render(); } A.dayWasToday = A.day === today(); }, 60000);
        render();
        return { destroy: () => { off(); clearInterval(minute); }, go: t => { if (TABS.some(x => x[0] === t)) { A.tab = t; render(); } }, A };
    }
    const MSG = ['Stark!', 'Weiter so!', 'Super gemacht!', 'Läuft bei dir!', 'Klasse!', 'Gut gemacht!'];
    function cheer(A, h) { const st = streak({ ...h, log: { ...(h.log || {}), [A.day]: goal(h) } }); A.toast(`${MSG[Math.floor(Math.random() * MSG.length)]} ${st.n > 1 ? `${st.n} ${st.unit} in Folge` : ''}`.trim()); }

    const habitRow = (A, h, d) => {
        const ok = done(h, d), v = val(h, d), st = streak(h), c = h.color || '#fb923c', wk = h.freq === 'week' ? weekCount(h, weekStart(d)) : 0;
        return `<div class="gw-h${ok ? ' on' : ''}" style="--c:${c}"><button type="button" class="gw-tk" data-a="tick" data-id="${h.id}" data-d="${d}" aria-pressed="${ok}" aria-label="${esc(h.name)} ${ok ? 'erledigt' : 'abhaken'}">${h.kind === 'count' ? `${ring(v / goal(h), c)}<i class="fa-solid ${ok ? 'fa-check' : h.icon || 'fa-plus'}"></i>` : `<i class="fa-solid ${ok ? 'fa-check' : h.icon || 'fa-check'}"></i>`}</button>
            <button type="button" class="hh-rt" data-a="edit" data-id="${h.id}"><b>${esc(h.name)}</b><small>${h.kind === 'count' ? `${num(v)} von ${goalTxt(h)}` : h.kind === 'avoid' ? (ok ? 'geschafft' : 'heute vermeiden') : ok ? 'erledigt' : 'offen'}${h.freq === 'week' ? ` · diese Woche ${wk}/${perWeek(h)}` : ''}${h.remind ? ` · <i class="fa-regular fa-bell"></i> ${h.remind}` : ''}</small></button>
            ${h.kind === 'count' && v > 0 ? `<button type="button" class="hh-ib sm" data-a="minus" data-id="${h.id}" data-d="${d}" aria-label="Eins weniger"><i class="fa-solid fa-minus"></i></button>` : ''}
            <span class="gw-st${st.n ? '' : ' z'}" title="Aktuelle Serie"><i class="fa-solid fa-fire"></i>${st.n}</span></div>`;
    };
    const VIEWS = {
        heute(A) {
            const d = A.day, t = today(), list = dueOn(A.list, d), rest = active(A.list).filter(h => !list.includes(h)), ok = list.filter(h => done(h, d)).length;
            if (!active(A.list).length) return start(A);
            let h = `<div class="hh-tools"><span class="hh-dnav"><button type="button" class="hh-ib sm" data-a="day" data-n="-1" aria-label="Vortag"><i class="fa-solid fa-chevron-left"></i></button><b class="gw-day">${d === t ? 'Heute' : d === addD(t, -1) ? 'Gestern' : fW(d)}</b><button type="button" class="hh-ib sm" data-a="day" data-n="1" aria-label="Nächster Tag"${d >= t ? ' disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>${d !== t ? '<button type="button" class="hh-lnk" data-a="day" data-n="0">Heute</button>' : ''}</span><span class="hh-sp"></span>${A.list.some(x => x.remind && !x.archived) ? '<button type="button" class="hh-btn" data-a="remind"><i class="fa-solid fa-mobile-screen"></i>Erinnerung aufs Handy</button>' : ''}</div>`;
            h += `<section class="hh-card gw-top"><span class="gw-ringw big">${ring(list.length ? ok / list.length : 1)}<b>${ok}/${list.length}</b></span><div><h3>${list.length && ok === list.length ? 'Alles geschafft! <i class="fa-solid fa-trophy"></i>' : list.length ? `Noch ${list.length - ok} ${list.length - ok === 1 ? 'Gewohnheit' : 'Gewohnheiten'}` : 'Heute ist nichts dran'}</h3><p class="hh-note">${d === t ? 'Tipp aufs Symbol zum Abhaken. Bei Zählern zählt jeder Tipp eins hoch.' : 'Du kannst auch vergangene Tage nachtragen.'}</p></div></section>`;
            h += list.length ? `<section class="hh-card gw-list">${list.map(x => habitRow(A, x, d)).join('')}</section>` : '';
            if (rest.length) h += `<section class="hh-card gw-list gw-rest"><h3><i class="fa-solid fa-moon"></i>Heute nicht dran<small>${rest.length}</small></h3>${rest.map(x => `<div class="gw-h dim" style="--c:${x.color || '#fb923c'}"><span class="gw-tk"><i class="fa-solid ${x.icon || 'fa-check'}"></i></span><button type="button" class="hh-rt" data-a="edit" data-id="${x.id}"><b>${esc(x.name)}</b><small>${freqTxt(x)}${x.freq === 'week' ? ` · Wochenziel ${weekCount(x, weekStart(d))}/${perWeek(x)} erreicht` : ''}</small></button><span class="gw-st${streak(x).n ? '' : ' z'}"><i class="fa-solid fa-fire"></i>${streak(x).n}</span></div>`).join('')}</section>`;
            return h;
        },
        woche(A) {
            const ws = A.ws, t = today(), days = [0, 1, 2, 3, 4, 5, 6].map(i => addD(ws, i)), list = active(A.list);
            if (!list.length) return start(A);
            return `<div class="hh-tools"><span class="hh-dnav"><button type="button" class="hh-ib sm" data-a="wk" data-n="-7" aria-label="Vorige Woche"><i class="fa-solid fa-chevron-left"></i></button><b class="gw-day">${fD(ws).slice(0, 6)} – ${fD(addD(ws, 6))}</b><button type="button" class="hh-ib sm" data-a="wk" data-n="7" aria-label="Nächste Woche"${addD(ws, 7) > t ? ' disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>${ws !== weekStart(t) ? '<button type="button" class="hh-lnk" data-a="wk" data-n="0">Diese Woche</button>' : ''}</span></div>
                <section class="hh-card gw-wk"><div class="gw-wr gw-whd"><span></span>${days.map(d => `<b class="${d === t ? 'today' : ''}">${fW(d).slice(0, 2)}<small>${d.slice(8)}.</small></b>`).join('')}<b>Woche</b></div>
                ${list.map(h => { const wc = weekCount(h, ws), wkOk = h.freq === 'week' ? wc >= perWeek(h) : days.filter(d => due(h, d) && d <= t).every(d => done(h, d)); return `<div class="gw-wr" style="--c:${h.color || '#fb923c'}"><button type="button" class="hh-rt" data-a="edit" data-id="${h.id}"><b><i class="fa-solid ${h.icon || 'fa-check'}" style="color:var(--c)"></i> ${esc(h.name)}</b><small>${freqTxt(h)}${goalTxt(h) ? ' · ' + goalTxt(h) : ''}</small></button>
                    ${days.map(d => { const fut = d > t, dd = h.freq === 'week' ? started(h, d) : due(h, d), v = val(h, d), ok = done(h, d), part = !ok && v > 0; return `<button type="button" class="gw-cell${ok ? ' on' : part ? ' part' : ''}${!dd ? ' off' : ''}" ${fut || !started(h, d) ? 'disabled' : `data-a="tick" data-id="${h.id}" data-d="${d}"`} title="${fW(d)}${h.kind === 'count' ? ': ' + num(v) + '/' + num(goal(h)) : ''}" aria-label="${esc(h.name)} am ${fW(d)}">${ok ? '<i class="fa-solid fa-check"></i>' : part ? num(v) : ''}</button>`; }).join('')}
                    <span class="gw-wsum${wkOk ? ' ok' : ''}">${h.freq === 'week' ? `${wc}/${perWeek(h)}` : wkOk ? '<i class="fa-solid fa-check"></i>' : ''}</span></div>`; }).join('')}</section>`;
        },
        statistik(A) {
            const list = active(A.list), t = today(); if (!list.length) return start(A);
            // Gesamt: Anteil erledigter fälliger Gewohnheiten pro Tag, 26 Wochen
            const W = 26, s0 = addD(weekStart(t), -7 * (W - 1)), cells = [];
            for (let i = 0; i < W * 7; i++) { const d = addD(s0, i); if (d > t) { cells.push(null); continue; } const xs = list.filter(h => h.freq !== 'week' && due(h, d)); const wks = list.filter(h => h.freq === 'week' && val(h, d) > 0).length; const n = xs.filter(h => done(h, d)).length + wks, all = xs.length + wks; cells.push({ d, p: all ? n / all : -1, n, all }); }
            const tot = list.map(h => [h, rate(h, 30), streak(h), best(h)]);
            const avg = tot.filter(x => x[1] != null), avgR = avg.length ? avg.reduce((s, x) => s + x[1], 0) / avg.length : null, top = tot.slice().sort((a, b) => b[2].n - a[2].n)[0];
            return `<div class="hh-mk gw-kpis"><div><small>Erfüllt (30 Tage)</small><b>${avgR != null ? Math.round(avgR * 100) + ' %' : '–'}</b><span>über alle Gewohnheiten</span></div><div><small>Längste laufende Serie</small><b>${top ? top[2].n : 0} <em>${top ? top[2].unit : ''}</em></b><span>${top && top[2].n ? esc(top[0].name) : 'noch keine'}</span></div>
                <div><small>Aktive Gewohnheiten</small><b>${list.length}</b><span>${A.list.filter(h => h.archived).length} pausiert</span></div><div><small>Heute</small><b>${todaySummary(A.list).done}/${todaySummary(A.list).total}</b><span>erledigt</span></div></div>
                <section class="hh-card"><h3><i class="fa-solid fa-calendar-days"></i>Letzte 6 Monate<small>Je dunkler, desto mehr geschafft</small></h3><div class="gw-heat" style="--w:${W}">${cells.map(c => c ? `<i style="--p:${c.p < 0 ? 0 : c.p}" class="${c.p < 0 ? 'e' : ''}${c.d === t ? ' t' : ''}" title="${fW(c.d)}: ${c.all ? `${c.n} von ${c.all}` : 'nichts dran'}"></i>` : '<i class="f"></i>').join('')}</div></section>
                <div class="gw-stats">${tot.map(([h, r, st, b]) => `<section class="hh-card gw-sc" style="--c:${h.color || '#fb923c'}"><h3><i class="fa-solid ${h.icon || 'fa-check'}" style="color:var(--c)"></i>${esc(h.name)}<small>${freqTxt(h)}</small></h3>
                    <div class="gw-scn"><div><b>${st.n}</b><small>${st.unit} Serie</small></div><div><b>${b}</b><small>Bestwert</small></div><div><b>${r != null ? Math.round(r * 100) + ' %' : '–'}</b><small>${h.freq === 'week' ? 'Wochen erfüllt' : '30 Tage'}</small></div></div>
                    <div class="gw-mh">${Array.from({ length: 70 }, (_, i) => { const d = addD(t, i - 69); const on = done(h, d), dd = h.freq === 'week' ? val(h, d) > 0 : due(h, d); return `<i class="${!started(h, d) ? 'f' : on || (h.freq === 'week' && dd) ? 'on' : dd ? '' : 'e'}" title="${fW(d)}"></i>`; }).join('')}</div></section>`).join('')}</div>`;
        },
        alle(A) {
            const act = active(A.list), arch = A.list.filter(h => h.archived);
            if (!A.list.length) return start(A);
            const row = (h, i, n) => `<div class="hh-row" style="--c:${h.color || '#fb923c'}"><span class="hh-ri" style="--c:${h.color || '#fb923c'}"><i class="fa-solid ${h.icon || 'fa-check'}"></i></span><button type="button" class="hh-rt" data-a="edit" data-id="${h.id}"><b>${esc(h.name)}</b><small>${freqTxt(h)}${goalTxt(h) ? ' · ' + goalTxt(h) : ''}${h.remind ? ' · Erinnerung ' + h.remind : ''}</small></button>
                ${!h.archived ? `<button type="button" class="hh-ib sm" data-a="up" data-id="${h.id}" aria-label="Nach oben"${i === 0 ? ' disabled' : ''}><i class="fa-solid fa-chevron-up"></i></button><button type="button" class="hh-ib sm" data-a="down" data-id="${h.id}" aria-label="Nach unten"${i === n - 1 ? ' disabled' : ''}><i class="fa-solid fa-chevron-down"></i></button>` : ''}<button type="button" class="hh-btn sm" data-a="arch" data-id="${h.id}">${h.archived ? 'Fortsetzen' : 'Pausieren'}</button></div>`;
            return `<section class="hh-card"><h3><i class="fa-solid fa-list"></i>Aktiv<small>${act.length}</small></h3>${act.map((h, i) => row(h, i, act.length)).join('') || '<p class="hh-note">Keine aktiven Gewohnheiten.</p>'}</section>
                ${arch.length ? `<section class="hh-card"><h3><i class="fa-solid fa-pause"></i>Pausiert<small>${arch.length}</small></h3>${arch.map(h => row(h)).join('')}</section>` : ''}
                <section class="hh-card"><h3><i class="fa-solid fa-wand-magic-sparkles"></i>Vorlagen</h3><div class="gw-tpls">${TPL.filter(x => !A.list.some(h => h.name === x[0])).map(x => `<button type="button" class="hh-chip" data-a="tpl" data-i="${TPL.indexOf(x)}"><i class="fa-solid ${x[4]}" style="color:${x[5]}"></i>${esc(x[0])}</button>`).join('')}</div></section>`;
        }
    };
    function start(A) {
        return `<div class="hh-card hh-start"><h3><i class="fa-solid fa-seedling"></i>Gewohnheiten aufbauen</h3><p>Leg fest, was du regelmäßig tun (oder lassen) willst: täglich, an bestimmten Wochentagen oder ein paar Mal pro Woche. Hak es ab, sammle <b>Serien</b> und sieh in der Statistik, wie gut es läuft. Auf Wunsch erinnert dich das Dashboard zu einer Uhrzeit.</p>
            <div class="gw-tpls">${TPL.map((x, i) => `<button type="button" class="hh-chip" data-a="tpl" data-i="${i}"><i class="fa-solid ${x[4]}" style="color:${x[5]}"></i>${esc(x[0])}</button>`).join('')}</div>
            <div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="new"><i class="fa-solid fa-plus"></i>Eigene Gewohnheit</button></div></div>`;
    }

    function modal(A, html) {
        const m = document.createElement('div'); m.className = 'hh-mod'; m.innerHTML = `<div class="hh-box" role="dialog" aria-modal="true">${html}</div>`;
        A.boxEl.appendChild(m); A.modalOpen++; const prev = document.activeElement;
        const onDoc = e => { if (e.key === 'Escape' && m.isConnected && !document.querySelector('.uidlg')) { e.preventDefault(); close(); } };
        document.addEventListener('keydown', onDoc);
        const close = () => { if (!m.isConnected) return; document.removeEventListener('keydown', onDoc); m.remove(); A.modalOpen--; try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (x) { /* egal */ } if (!A.modalOpen) A.render(); };
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
        setTimeout(() => { const f = m.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=hidden])'); if (f && matchMedia('(pointer: fine)').matches) f.focus(); }, 40);
        return { box: m.querySelector('.hh-box'), close };
    }
    function edit(A, h, tpl) {
        const t = tpl ? { name: tpl[0], kind: tpl[1] === 'week' ? 'check' : tpl[1], freq: tpl[1] === 'week' ? 'week' : 'daily', perWeek: tpl[1] === 'week' ? tpl[2] : 3, target: tpl[1] === 'count' ? tpl[2] : 1, unit: tpl[3], icon: tpl[4], color: tpl[5] } : {};
        const v = { name: '', kind: 'check', target: 1, unit: '', freq: 'daily', days: [1, 2, 3, 4, 5], perWeek: 3, remind: '', icon: 'fa-check', color: COLORS[A.list.length % COLORS.length], note: '', start: today(), ...t, ...(h || {}) };
        const m = modal(A, `<form><h3><i class="fa-solid fa-seedling"></i>${h ? 'Gewohnheit bearbeiten' : 'Neue Gewohnheit'}</h3><div class="hh-form">
            <label class="hh-f w"><span>Name</span><input class="hh-in" name="name" required maxlength="60" value="${esc(v.name)}" placeholder="z. B. Lesen, Wasser trinken, Kein Zucker"></label>
            <div class="hh-f w"><span>Art</span><div class="hh-seg gw-seg">${[['check', 'Abhaken'], ['count', 'Zählen'], ['avoid', 'Vermeiden']].map(([k, l]) => `<label><input type="radio" name="kind" value="${k}"${v.kind === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
            <label class="hh-f" data-k="count"><span>Ziel pro Tag</span><input class="hh-in" type="number" name="target" min="1" max="100000" value="${esc(v.target)}"></label><label class="hh-f" data-k="count"><span>Einheit</span><input class="hh-in" name="unit" maxlength="20" value="${esc(v.unit)}" placeholder="Gläser, Min, Seiten"></label>
            <div class="hh-f w"><span>Wie oft?</span><div class="hh-seg gw-seg">${[['daily', 'Täglich'], ['days', 'An Wochentagen'], ['week', 'x-mal pro Woche']].map(([k, l]) => `<label><input type="radio" name="freq" value="${k}"${v.freq === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
            <div class="hh-f w" data-f="days"><span>Wochentage</span><div class="gw-wds">${WDS.map(([d, l]) => `<label class="hh-chip"><input type="checkbox" name="wd" value="${d}"${(v.days || []).includes(d) ? ' checked' : ''} hidden><span>${l}</span></label>`).join('')}</div></div>
            <label class="hh-f" data-f="week"><span>Wie oft pro Woche?</span><input class="hh-in" type="number" name="perWeek" min="1" max="7" value="${esc(v.perWeek)}"></label>
            <label class="hh-f"><span>Erinnerung (optional)</span><input class="hh-in" type="time" name="remind" value="${esc(v.remind)}"></label><label class="hh-f"><span>Start</span><input class="hh-in" type="date" name="start" value="${esc(v.start || today())}"></label>
            <div class="hh-f w"><span>Symbol</span><div class="gw-icons">${ICONS.map(i => `<label><input type="radio" name="icon" value="${i}"${v.icon === i ? ' checked' : ''}><i class="fa-solid ${i}"></i></label>`).join('')}</div></div>
            <div class="hh-f w"><span>Farbe</span><div class="gw-colors">${COLORS.map(c => `<label style="--c:${c}"><input type="radio" name="color" value="${c}"${v.color === c ? ' checked' : ''}><i></i></label>`).join('')}</div></div>
            <label class="hh-f w"><span>Notiz</span><input class="hh-in" name="note" maxlength="300" value="${esc(v.note)}" placeholder="Warum ist dir das wichtig?"></label></div>
            <div class="hh-acts">${h ? `<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>` : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form'), sync = () => { const k = fm.kind.value, f = fm.freq.value; m.box.querySelectorAll('[data-k]').forEach(x => { x.hidden = x.dataset.k !== k; }); m.box.querySelectorAll('[data-f]').forEach(x => { x.hidden = x.dataset.f !== f; }); m.box.querySelectorAll('.gw-wds .hh-chip').forEach(x => x.classList.toggle('on', x.querySelector('input').checked)); };
        fm.addEventListener('change', sync); sync();
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await (typeof uiConfirm === 'function' ? uiConfirm(`„${h.name}“ mit allen Einträgen löschen? Zum Unterbrechen lieber „Pausieren“.`, { danger: true, ok: 'Löschen' }) : Promise.resolve(confirm('Löschen?'))))) return; try { await A.db.collection(COL).doc(h.id).delete(); m.close(); A.log('Gewohnheit gelöscht'); } catch (x) { A.err(x); } });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const data = { name: fm.name.value.trim(), kind: fm.kind.value, target: Math.max(1, Math.min(100000, +fm.target.value || 1)), unit: fm.unit.value.trim(), freq: fm.freq.value, days: [...fm.querySelectorAll('[name=wd]:checked')].map(x => +x.value), perWeek: Math.max(1, Math.min(7, +fm.perWeek.value || 3)),
                remind: fm.remind.value || '', start: fm.start.value || today(), icon: (fm.querySelector('[name=icon]:checked') || {}).value || 'fa-check', color: (fm.querySelector('[name=color]:checked') || {}).value || COLORS[0], note: fm.note.value.trim(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
            if (!data.name) return; if (data.freq === 'days' && !data.days.length) return A.toast('Wähl mindestens einen Wochentag.', true);
            try { if (h) await A.db.collection(COL).doc(h.id).update(data); else await A.db.collection(COL).add({ ...data, owner: A.U.email, archived: false, order: active(A.list).length, log: {}, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
                m.close(); A.toast(h ? 'Gespeichert' : `„${data.name}“ angelegt`); A.log(h ? 'Gewohnheit geändert' : 'Gewohnheit angelegt'); } catch (x) { A.err(x); } });
    }

    window.GW = { mount, load, miniHtml, miniMount, reminders, schedule, todaySummary, streak, best, rate, done, val, goal, due, dueOn, tick, TPL, COL };
})();
