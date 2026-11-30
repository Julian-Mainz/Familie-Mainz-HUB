// OS/app-vertraege.js – Verträge & Fristen: Handy, Strom, Versicherungen, Abos … mit Laufzeit, Kündigungsfrist und Verlängerung.
// Rechnet aus, bis wann man spätestens kündigen muss, erinnert rechtzeitig (Mitteilung beim Start des OS, auf Wunsch Termin im Kalender)
// und schreibt das Kündigungsschreiben (öffnet im Writer, als Text oder per E-Mail). Daten: Firestore „contracts“ – nur der Besitzer sieht sie.
(function () {
    'use strict';
    const { esc, modal, toast, eur, errMsg } = OAK;
    let API = null, U = null;
    const CATS = [['Handy & Internet', 'fa-mobile-screen', '#38bdf8'], ['Strom & Gas', 'fa-bolt', '#facc15'], ['Versicherung', 'fa-shield-heart', '#34d399'], ['Streaming & Abos', 'fa-tv', '#f472b6'],
        ['Fitness & Freizeit', 'fa-dumbbell', '#fb923c'], ['Wohnen', 'fa-house', '#a78bfa'], ['Auto & Mobilität', 'fa-car', '#60a5fa'], ['Kredit & Finanzen', 'fa-building-columns', '#f87171'], ['Sonstiges', 'fa-file-contract', '#94a3b8']];
    const cat = n => CATS.find(c => c[0] === n) || CATS[CATS.length - 1];
    const INT = { monat: ['monatlich', 1], quartal: ['vierteljährlich', 3], halbjahr: ['halbjährlich', 6], jahr: ['jährlich', 12], einmal: ['einmalig', 0] };
    const UNIT = { t: ['Tag', 'Tage'], w: ['Woche', 'Wochen'], m: ['Monat', 'Monate'] };
    const TS = () => firebase.firestore.FieldValue.serverTimestamp();
    // ---------- Datum (nur Kalendertage, Ortszeit) ----------
    const pad = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const today0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    const addM = (d, n) => { const y = d.getFullYear(), m = d.getMonth() + n, last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(d.getDate(), last)); };
    const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const days = (a, b) => Math.round((a - b) / 864e5);
    const de = d => d ? d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';
    const back = (d, n, u) => u === 'm' ? addM(d, -n) : addD(d, -(u === 'w' ? 7 * n : n));
    const fwd = (d, n, u) => u === 'm' ? addM(d, n) : addD(d, u === 'w' ? 7 * n : n);
    const fristTxt = c => (c.fristN | 0) ? `${c.fristN} ${UNIT[c.fristE || 'm'][(c.fristN | 0) === 1 ? 0 : 1]}` : 'keine';
    const monthly = c => { const i = INT[c.intervall || 'monat']; return i && i[1] ? (Number(c.betrag) || 0) / i[1] : 0; };
    const yearly = c => { const i = INT[c.intervall || 'monat']; return i && i[1] ? (Number(c.betrag) || 0) * 12 / i[1] : 0; };
    const verlTxt = c => c.verl === 'ende' ? 'endet automatisch' : c.verl === 'zeitraum' ? `verlängert sich um ${c.verlN || 12} Monate` : 'danach monatlich kündbar';

    // ---------- Die Rechnung: Bis wann kündigen, wann endet der Vertrag? ----------
    function calc(c, now = today0()) {
        const o = { m: monthly(c), status: 'aktiv', ende: null, frist: null, tage: null };
        if (c.gekuendigt) { const e = c.endeAm ? pD(c.endeAm) : null; return { ...o, status: e && e < now ? 'beendet' : 'gekuendigt', ende: e }; }
        if (!c.beginn) return { ...o, status: 'offen' };
        const B = pD(c.beginn), L = Math.max(0, c.laufzeit | 0), N = Math.max(1, c.verlN | 0 || 12), fN = Math.max(0, c.fristN | 0), fE = c.fristE || 'm';
        const term = k => addD(addM(B, k), -1);                        // Vertrag ab 15.03. über 24 Monate endet am 14.03.
        const at = (E, extra) => { const D = back(E, fN, fE); return { ...o, ende: E, frist: D, tage: days(D, now), ...extra }; };
        if (L > 0) {
            const E0 = term(L), D0 = back(E0, fN, fE);
            if (now <= D0) return at(E0, { phase: 'mindest' });
            if (c.verl === 'ende') return { ...o, status: now > E0 ? 'beendet' : 'endet', ende: E0 };
            if (c.verl !== 'zeitraum') { const e = fwd(now, fN || 1, fN ? fE : 'm'); return { ...o, status: 'kuendbar', ende: e < E0 ? E0 : e, phase: 'monatlich' }; }
            for (let k = 1; k < 600; k++) { const E = term(L + k * N); if (now <= back(E, fN, fE)) return at(E, { phase: 'verl' }); }
        } else {
            if (c.verl === 'zeitraum') { for (let k = 1; k < 600; k++) { const E = term(k * N); if (now <= back(E, fN, fE)) return at(E, { phase: 'verl' }); } }
            if (c.verl === 'ende') return { ...o, status: 'offen' };
            return { ...o, status: 'kuendbar', ende: fwd(now, fN, fE), phase: 'jederzeit' };
        }
        return o;
    }
    const tone = (c, r) => r.status === 'aktiv' && r.tage != null ? (r.tage <= 14 ? 'rot' : r.tage <= (c.erinnerung ?? 30) ? 'gelb' : 'gruen') : r.status === 'kuendbar' ? 'blau' : r.status === 'gekuendigt' || r.status === 'endet' ? 'lila' : 'grau';
    function badge(c, r) {
        if (r.status === 'aktiv' && r.frist) return r.tage === 0 ? 'Heute letzter Tag zum Kündigen' : `Kündigen bis ${de(r.frist)} · noch ${r.tage} ${r.tage === 1 ? 'Tag' : 'Tage'}`;
        if (r.status === 'kuendbar') return `Jederzeit kündbar · endet frühestens ${de(r.ende)}`;
        if (r.status === 'gekuendigt') return r.ende ? `Gekündigt · endet am ${de(r.ende)}` : 'Gekündigt';
        if (r.status === 'endet') return `Endet automatisch am ${de(r.ende)}`;
        if (r.status === 'beendet') return r.ende ? `Beendet seit ${de(r.ende)}` : 'Beendet';
        return 'Ohne Laufzeit-Angaben';
    }
    const rank = (c, r) => r.status === 'aktiv' && r.tage != null ? r.tage : r.status === 'kuendbar' ? 5000 : r.status === 'offen' ? 6000 : r.status === 'endet' || r.status === 'gekuendigt' ? 7000 + (r.ende ? days(r.ende, today0()) : 0) : 9000;

    function ui(body, win) {
        let list = [], absender = null, q = '', filter = '', selId = (win.params || {}).id || '', off = null, loaded = false;
        body.innerHTML = `<div class="oa oa-vt" style="--m:#f472b6;--mr:244,114,182"><div class="oa-h"><span class="oa-ico"><i class="fa-solid fa-file-signature"></i></span><div><h2>Verträge &amp; Fristen</h2><small class="vt-sub">Lädt …</small></div><span class="oa-sp"></span>
                <input class="oa-in" type="search" placeholder="Suchen …" aria-label="Verträge durchsuchen" style="width:200px">
                <button type="button" class="mx-ib" data-a="abs" title="Deine Anschrift für Kündigungsschreiben" aria-label="Absender"><i class="fa-solid fa-address-card"></i></button>
                <button type="button" class="mx-ib" data-a="csv" title="Als CSV-Tabelle herunterladen" aria-label="CSV herunterladen"><i class="fa-solid fa-file-csv"></i></button>
                <button type="button" class="btn pri" data-a="new"><i class="fa-solid fa-plus"></i>Vertrag</button></div>
            <div class="oa-b vt-b"><p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i>Verträge werden geladen …</p></div></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), main = $('.vt-b');
        const col = () => db.collection('contracts');

        off = col().where('owner', '==', U.email).onSnapshot(s => {
            const all = s.docs.map(d => ({ id: d.id, ...d.data() }));
            absender = all.find(x => x.kind === 'absender') || null;
            list = all.filter(x => x.kind !== 'absender'); loaded = true; render(); sync();
        }, x => { main.innerHTML = `<div class="oa-empty"><i class="fa-solid fa-lock"></i>${/permission|insufficient/i.test(x.code || x.message || '') ? 'Für die Verträge fehlt noch die Firestore-Regel „contracts“. Sobald sie eingetragen ist, geht es hier los.' : esc(errMsg(x))}</div>`; $('.vt-sub').textContent = 'Nicht verfügbar'; });
        // gespeicherte nächste Frist aktuell halten (für die Erinnerung beim Start des OS)
        let synced = false;
        function sync() {
            if (synced) return; synced = true;
            list.forEach(c => { const r = calc(c), nf = r.status === 'aktiv' && r.frist ? iso(r.frist) : ''; if ((c.naechsteFrist || '') !== nf) col().doc(c.id).update({ naechsteFrist: nf }).catch(() => {}); });
        }

        // ---------- Übersicht ----------
        function render() {
            if (!loaded) return;
            const now = today0(), rows = list.map(c => ({ c, r: calc(c, now) })), live = rows.filter(x => x.r.status !== 'beendet');
            const sumM = live.reduce((s, x) => s + x.r.m, 0), sumY = live.reduce((s, x) => s + yearly(x.c), 0);
            const next = live.filter(x => x.r.status === 'aktiv' && x.r.tage != null).sort((a, b) => a.r.tage - b.r.tage)[0], soon = live.filter(x => x.r.status === 'aktiv' && x.r.tage != null && x.r.tage <= 60);
            $('.vt-sub').textContent = list.length ? `${live.length} ${live.length === 1 ? 'Vertrag' : 'Verträge'} · ${eur(sumM)} im Monat` : 'Noch keine Verträge';
            if (!list.length) {
                main.innerHTML = `<div class="vt-hello"><span class="vt-hi"><i class="fa-solid fa-file-signature"></i></span><h3>Behalte deine Verträge im Blick</h3>
                    <p>Trag Handy, Strom, Versicherungen oder Abos ein. Die App rechnet aus, bis wann du spätestens kündigen musst, und erinnert dich rechtzeitig.</p>
                    <button type="button" class="btn pri" data-a="new"><i class="fa-solid fa-plus"></i>Ersten Vertrag anlegen</button>
                    <div class="vt-ex">${[['Handyvertrag', 'Handy & Internet'], ['Stromvertrag', 'Strom & Gas'], ['Haftpflicht', 'Versicherung'], ['Netflix', 'Streaming & Abos'], ['Fitnessstudio', 'Fitness & Freizeit']].map(([n, k]) => `<button type="button" class="oa-chip" data-ex="${esc(n)}" data-k="${esc(k)}"><i class="fa-solid ${cat(k)[1]}"></i>${esc(n)}</button>`).join('')}</div></div>`;
                return;
            }
            const ql = q.toLowerCase(), cats = [...new Set(list.map(c => c.kat || 'Sonstiges'))];
            const vis = rows.filter(({ c, r }) => (!ql || [c.name, c.anbieter, c.kat, c.nr, c.kdnr, c.notiz].join(' ').toLowerCase().includes(ql))
                && (!filter || (filter === 'bald' ? r.status === 'aktiv' && r.tage != null && r.tage <= 60 : filter === 'kuendbar' ? r.status === 'kuendbar' : filter === 'gekuendigt' ? ['gekuendigt', 'beendet', 'endet'].includes(r.status) : (c.kat || 'Sonstiges') === filter)))
                .sort((a, b) => rank(a.c, a.r) - rank(b.c, b.r) || (a.c.name || '').localeCompare(b.c.name || '', 'de'));
            if (selId && !list.some(c => c.id === selId)) selId = '';
            // Zeitstrahl: Kündigungsfristen der nächsten 12 Monate
            const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); return { d, k: iso(d).slice(0, 7), items: [] }; });
            live.forEach(x => { const d = x.r.status === 'aktiv' ? x.r.frist : x.r.status === 'endet' || x.r.status === 'gekuendigt' ? x.r.ende : null; if (!d) return; const m = months.find(mm => mm.k === iso(d).slice(0, 7)); if (m) m.items.push({ ...x, d, end: x.r.status !== 'aktiv' }); });
            main.innerHTML = `<div class="oa-grid vt-kpis">
                    <div class="oa-kpi"><small>Kosten im Monat</small><b>${eur(sumM)}</b><span class="oa-mut">${eur(sumY)} im Jahr</span></div>
                    <div class="oa-kpi vt-next${next ? ' ' + tone(next.c, next.r) : ''}"${next ? ` data-id="${next.c.id}" role="button" tabindex="0"` : ''}><small>Nächste Kündigungsfrist</small>${next ? `<b>${de(next.r.frist)}</b><span>${esc(next.c.name)} · ${next.r.tage === 0 ? 'heute' : `in ${next.r.tage} ${next.r.tage === 1 ? 'Tag' : 'Tagen'}`}</span>` : '<b>–</b><span class="oa-mut">keine anstehend</span>'}</div>
                    <div class="oa-kpi" data-f="bald" role="button" tabindex="0"><small>Bald kündbar (60 Tage)</small><b>${soon.length}</b><span class="oa-mut">${soon.length ? esc(soon.slice(0, 2).map(x => x.c.name).join(', ')) + (soon.length > 2 ? ' …' : '') : 'alles entspannt'}</span></div>
                    <div class="oa-kpi" data-f="kuendbar" role="button" tabindex="0"><small>Jederzeit kündbar</small><b>${live.filter(x => x.r.status === 'kuendbar').length}</b><span class="oa-mut">nach der Mindestlaufzeit</span></div></div>
                <section class="oa-card vt-tl"><h3><i class="fa-solid fa-timeline"></i>Fristen in den nächsten 12 Monaten</h3><div class="vt-months">${months.map(m => `<div class="vt-mo${m.items.length ? ' has' : ''}"><small>${m.d.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '')}${m.d.getMonth() === 0 || m === months[0] ? ' ' + String(m.d.getFullYear()).slice(2) : ''}</small>
                    ${m.items.slice(0, 3).map(x => `<button type="button" class="vt-dot ${x.end ? 'lila' : tone(x.c, x.r)}" data-id="${x.c.id}" title="${esc(x.c.name)}: ${x.end ? 'endet' : 'kündigen bis'} ${de(x.d)}"><b>${x.d.getDate()}.</b>${esc(x.c.name)}</button>`).join('')}${m.items.length > 3 ? `<span class="oa-mut">+${m.items.length - 3}</span>` : ''}</div>`).join('')}</div></section>
                <div class="oa-chips vt-chips">${[['', 'Alle'], ['bald', 'Bald fällig'], ['kuendbar', 'Jederzeit kündbar'], ['gekuendigt', 'Gekündigt'], ...cats.map(k => [k, k])].map(([k, n]) => `<button type="button" class="oa-chip${filter === k ? ' on' : ''}" data-f="${esc(k)}">${esc(n)}</button>`).join('')}</div>
                <div class="vt-cols${selId ? ' with' : ''}"><div class="vt-list">${vis.map(({ c, r }) => { const k = cat(c.kat);
                    return `<div class="vt-row ${tone(c, r)}${c.id === selId ? ' on' : ''}" data-id="${c.id}" role="button" tabindex="0"><span class="vt-ci" style="--c:${k[2]}"><i class="fa-solid ${k[1]}"></i></span>
                        <span class="vt-rn"><b>${esc(c.name || 'Ohne Namen')}</b><small>${esc([c.anbieter, c.kat].filter(Boolean).join(' · '))}</small></span>
                        <span class="vt-rb">${esc(badge(c, r))}</span><span class="vt-rc">${r.m ? `<b>${eur(r.m)}</b><small>im Monat</small>` : c.betrag ? `<b>${eur(c.betrag)}</b><small>${INT[c.intervall || 'monat'][0]}</small>` : ''}</span></div>`; }).join('') || '<p class="oa-empty">Nichts gefunden.</p>'}</div>
                    ${selId ? `<aside class="vt-det"></aside>` : ''}</div>`;
            if (selId) detail();
        }

        // ---------- Einzelansicht ----------
        function detail() {
            const c = list.find(x => x.id === selId), el = $('.vt-det'); if (!c || !el) return;
            const r = calc(c), k = cat(c.kat), t = tone(c, r), done = ['gekuendigt', 'beendet'].includes(r.status);
            let prog = '';
            if (c.beginn && r.ende && !done) { const B = pD(c.beginn), L = c.laufzeit | 0, start = r.phase === 'verl' ? addD(addM(r.ende, -((c.verlN | 0) || 12)), 1) : B, tot = Math.max(1, days(r.ende, start)), pos = Math.min(100, Math.max(0, days(today0(), start) / tot * 100)), fp = r.frist ? Math.min(100, Math.max(0, days(r.frist, start) / tot * 100)) : null;
                prog = `<div class="vt-prog"><div class="vt-bar"><i style="width:${pos}%"></i>${fp != null ? `<em style="left:${fp}%" title="Kündigungsfrist ${de(r.frist)}"></em>` : ''}</div><div class="vt-pl"><span>${de(start)}</span>${fp != null ? `<span class="f" style="left:${fp}%;transform:translateX(${fp > 72 ? -100 : fp < 28 ? 0 : -50}%)">Frist ${de(r.frist)}</span>` : ''}<span>${de(r.ende)}</span></div></div>`; void L; }
            const facts = [['Kosten', c.betrag ? `${eur(c.betrag)} ${INT[c.intervall || 'monat'][0]}${r.m && c.intervall !== 'monat' ? ` <span class="oa-mut">(${eur(r.m)} im Monat)</span>` : ''}` : '–'],
                ['Beginn', c.beginn ? de(pD(c.beginn)) : '–'], ['Mindestlaufzeit', (c.laufzeit | 0) ? `${c.laufzeit} Monate` : 'keine'], ['Kündigungsfrist', fristTxt(c)], ['Danach', verlTxt(c)],
                r.ende && !done ? ['Laufzeit endet', de(r.ende)] : null, c.gekuendigt ? ['Gekündigt am', c.kuendigungAm ? de(pD(c.kuendigungAm)) : '–'] : null,
                c.nr ? ['Vertragsnummer', esc(c.nr)] : null, c.kdnr ? ['Kundennummer', esc(c.kdnr)] : null, c.kontakt ? ['Kontakt', linkify(c.kontakt)] : null, ['Erinnerung', `${c.erinnerung ?? 30} Tage vor der Frist`]].filter(Boolean);
            el.innerHTML = `<div class="vt-dh"><span class="vt-ci big" style="--c:${k[2]}"><i class="fa-solid ${k[1]}"></i></span><div><h3>${esc(c.name || 'Ohne Namen')}</h3><small>${esc([c.anbieter, c.kat || 'Sonstiges'].filter(Boolean).join(' · '))}</small></div><button type="button" class="mx-ib" data-a="close" title="Schließen" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button></div>
                <div class="vt-state ${t}"><b>${esc(badge(c, r))}</b><span>${esc(r.status === 'aktiv' && r.ende ? `Wenn du bis dahin kündigst, endet der Vertrag am ${de(r.ende)}. Sonst ${c.verl === 'zeitraum' ? `verlängert er sich um ${c.verlN || 12} Monate` : 'ist er danach monatlich kündbar'}.` : r.status === 'kuendbar' ? `Kündigst du heute, endet der Vertrag am ${de(r.ende)} (${fristTxt(c)} Frist).` : r.status === 'offen' ? 'Trag Beginn, Laufzeit und Kündigungsfrist ein, dann rechnet die App die Fristen aus.' : '')}</span></div>
                ${prog}
                <dl class="vt-facts">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
                ${c.adresse ? `<div class="vt-note"><small>Anschrift</small><p>${esc(c.adresse).replace(/\n/g, '<br>')}</p></div>` : ''}${c.notiz ? `<div class="vt-note"><small>Notiz</small><p>${esc(c.notiz).replace(/\n/g, '<br>')}</p></div>` : ''}
                <div class="vt-acts">${!done ? `<button type="button" class="btn pri" data-a="letter"><i class="fa-solid fa-envelope-open-text"></i>Kündigung schreiben</button>` : ''}
                    ${!done ? `<button type="button" class="btn" data-a="cancel"><i class="fa-solid fa-circle-check"></i>Als gekündigt markieren</button>` : `<button type="button" class="btn" data-a="uncancel"><i class="fa-solid fa-rotate-left"></i>Doch nicht gekündigt</button>`}
                    ${r.status === 'aktiv' && r.frist && canCal() ? `<button type="button" class="btn" data-a="cal"><i class="fa-solid fa-calendar-plus"></i>${c.eventFrist === iso(r.frist) ? 'Steht im Kalender' : 'Frist in den Kalender'}</button>` : ''}
                    <button type="button" class="btn" data-a="edit"><i class="fa-solid fa-pen"></i>Bearbeiten</button><button type="button" class="btn bad" data-a="del"><i class="fa-solid fa-trash-can"></i>Löschen</button></div>
                <p class="oa-note">Die Fristen sind eine Berechnung aus deinen Angaben – maßgeblich ist der Vertrag. Entscheidend ist, wann die Kündigung beim Anbieter ankommt, also lieber ein paar Tage früher losschicken.</p>`;
        }
        const linkify = s => esc(s).replace(/([\w.+-]+@[\w-]+\.[\w.-]+)/g, '<a href="mailto:$1">$1</a>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
        const canCal = () => typeof can !== 'function' || can(U, 'termine');

        // ---------- Anlegen und Bearbeiten ----------
        function editor(c0, ex) {
            const c = c0 || { name: ex ? ex.name : '', kat: ex ? ex.kat : 'Handy & Internet', intervall: 'monat', laufzeit: ex && /Handy/.test(ex.kat) ? 24 : ex && /Strom|Fitness/.test(ex.kat) ? 12 : ex && /Versicherung/.test(ex.kat) ? 12 : 0,
                fristN: ex && /Versicherung/.test(ex.kat) ? 3 : 1, fristE: 'm', verl: ex && /Versicherung/.test(ex.kat) ? 'zeitraum' : 'monat', verlN: 12, erinnerung: 30, beginn: '' };
            const LZ = [0, 1, 3, 6, 12, 24, 36], lzCustom = !LZ.includes(c.laufzeit | 0);
            const m = modal(root, `<h3><i class="fa-solid fa-${c0 ? 'pen' : 'plus'}"></i>${c0 ? 'Vertrag bearbeiten' : 'Neuer Vertrag'}</h3><form class="oa-form vt-form">
                <label class="oa-f">Bezeichnung<input class="oa-in" name="name" value="${esc(c.name || '')}" maxlength="80" placeholder="z. B. Handyvertrag" required autofocus></label>
                <label class="oa-f">Anbieter<input class="oa-in" name="anbieter" value="${esc(c.anbieter || '')}" maxlength="80" placeholder="z. B. Telekom"></label>
                <label class="oa-f">Kategorie<select class="oa-in" name="kat">${CATS.map(k => `<option${k[0] === (c.kat || 'Sonstiges') ? ' selected' : ''}>${k[0]}</option>`).join('')}</select></label>
                <div class="oa-f">Kosten<div class="vt-two"><input class="oa-in" name="betrag" type="number" step="0.01" min="0" value="${c.betrag ?? ''}" placeholder="0,00" aria-label="Betrag in Euro"><select class="oa-in" name="intervall" aria-label="Zahlweise">${Object.entries(INT).map(([k, v]) => `<option value="${k}"${k === (c.intervall || 'monat') ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></div></div>
                <label class="oa-f">Vertragsbeginn<input class="oa-in" name="beginn" type="date" value="${esc(c.beginn || '')}"></label>
                <div class="oa-f">Mindestlaufzeit<div class="vt-two"><select class="oa-in" name="lz">${LZ.map(n => `<option value="${n}"${!lzCustom && n === (c.laufzeit | 0) ? ' selected' : ''}>${n ? n + ' Monate' : 'keine'}</option>`).join('')}<option value="x"${lzCustom ? ' selected' : ''}>andere …</option></select><input class="oa-in" name="laufzeit" type="number" min="0" max="600" value="${c.laufzeit | 0}" aria-label="Monate"${lzCustom ? '' : ' hidden'}></div></div>
                <div class="oa-f">Kündigungsfrist<div class="vt-two"><input class="oa-in" name="fristN" type="number" min="0" max="36" value="${c.fristN ?? 1}" aria-label="Anzahl"><select class="oa-in" name="fristE" aria-label="Einheit">${Object.entries(UNIT).map(([k, v]) => `<option value="${k}"${k === (c.fristE || 'm') ? ' selected' : ''}>${v[1]}</option>`).join('')}</select></div></div>
                <div class="oa-f">Nach der Mindestlaufzeit<div class="vt-two"><select class="oa-in" name="verl"><option value="monat"${c.verl === 'monat' || !c.verl ? ' selected' : ''}>monatlich kündbar</option><option value="zeitraum"${c.verl === 'zeitraum' ? ' selected' : ''}>verlängert sich um …</option><option value="ende"${c.verl === 'ende' ? ' selected' : ''}>endet automatisch</option></select><input class="oa-in" name="verlN" type="number" min="1" max="60" value="${c.verlN || 12}" aria-label="Monate Verlängerung"${c.verl === 'zeitraum' ? '' : ' hidden'}></div></div>
                <label class="oa-f">Erinnern<select class="oa-in" name="erinnerung">${[7, 14, 30, 45, 60, 90].map(n => `<option value="${n}"${n === (c.erinnerung ?? 30) ? ' selected' : ''}>${n} Tage vor der Frist</option>`).join('')}</select></label>
                <label class="oa-f">Vertragsnummer<input class="oa-in" name="nr" value="${esc(c.nr || '')}" maxlength="60"></label>
                <label class="oa-f">Kundennummer<input class="oa-in" name="kdnr" value="${esc(c.kdnr || '')}" maxlength="60"></label>
                <label class="oa-f w">Kontakt (Telefon, E-Mail oder Webseite)<input class="oa-in" name="kontakt" value="${esc(c.kontakt || '')}" maxlength="200" placeholder="z. B. kuendigung@anbieter.de"></label>
                <label class="oa-f w">Anschrift für die Kündigung${window.JMOS_CONTACTS ? ' <button type="button" class="vt-link" data-x="kontakt"><i class="fa-solid fa-address-book"></i>aus Kontakten</button>' : ''}<textarea class="oa-in" name="adresse" rows="3" maxlength="400" placeholder="Firma&#10;Straße Nr.&#10;PLZ Ort">${esc(c.adresse || '')}</textarea></label>
                <label class="oa-f w">Notiz<textarea class="oa-in" name="notiz" rows="2" maxlength="2000">${esc(c.notiz || '')}</textarea></label>
                <p class="vt-prev w"></p>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`, { w: 660 });
            const f = m.box.querySelector('form');
            const read = () => ({ name: f.name.value.trim(), anbieter: f.anbieter.value.trim(), kat: f.kat.value, betrag: f.betrag.value === '' ? null : Math.round(Math.max(0, +f.betrag.value) * 100) / 100, intervall: f.intervall.value,
                beginn: f.beginn.value, laufzeit: f.lz.value === 'x' ? Math.max(0, Math.min(600, parseInt(f.laufzeit.value, 10) || 0)) : +f.lz.value, fristN: Math.max(0, Math.min(36, parseInt(f.fristN.value, 10) || 0)), fristE: f.fristE.value,
                verl: f.verl.value, verlN: Math.max(1, Math.min(60, parseInt(f.verlN.value, 10) || 12)), erinnerung: +f.erinnerung.value, nr: f.nr.value.trim(), kdnr: f.kdnr.value.trim(), kontakt: f.kontakt.value.trim(), adresse: f.adresse.value.trim(), notiz: f.notiz.value.trim() });
            const prev = () => { const d = { ...(c0 || {}), ...read() }, r = calc(d); f.querySelector('.vt-prev').innerHTML = `<i class="fa-solid fa-calculator"></i>${esc(r.status === 'offen' ? 'Mit Beginn und Laufzeit rechnet die App die nächste Kündigungsfrist aus.' : badge(d, r) + (r.status === 'aktiv' && r.ende ? ` – der Vertrag endet dann am ${de(r.ende)}.` : '.'))}`; };
            f.addEventListener('input', ev => { if (ev.target.name === 'lz') { f.laufzeit.hidden = f.lz.value !== 'x'; if (f.lz.value !== 'x') f.laufzeit.value = f.lz.value; } if (ev.target.name === 'verl') f.verlN.hidden = f.verl.value !== 'zeitraum'; prev(); });
            f.addEventListener('change', prev); prev();
            f.addEventListener('click', ev => { if (ev.target.closest('[data-x="kontakt"]')) pickContact(a => { f.adresse.value = a.lines; if (!f.anbieter.value) f.anbieter.value = a.name; if (!f.kontakt.value && a.kontakt) f.kontakt.value = a.kontakt; prev(); }); });
            f.addEventListener('submit', async ev => {
                ev.preventDefault(); const d = read(); if (!d.name) return toast(root, 'Bitte eine Bezeichnung eingeben.', true);
                const r = calc({ ...(c0 || {}), ...d }); d.naechsteFrist = r.status === 'aktiv' && r.frist ? iso(r.frist) : '';
                const b = f.querySelector('[type=submit]'); b.disabled = true;
                try {
                    if (c0) await col().doc(c0.id).update({ ...d, updatedAt: TS() });
                    else { const ref = await col().add({ ...d, kind: 'vertrag', owner: U.email, gekuendigt: false, createdAt: TS() }); selId = ref.id; }
                    m.close(); toast(root, 'Gespeichert'); render();
                } catch (x) { b.disabled = false; toast(root, errMsg(x), true); }
            });
        }
        function pickContact(done) {
            const all = (window.JMOS_CONTACTS ? JMOS_CONTACTS.all() : []).filter(Boolean);
            const m = modal(root, `<h3><i class="fa-solid fa-address-book"></i>Anschrift aus Kontakten</h3><input class="oa-in" type="search" placeholder="Kontakt suchen …" style="width:100%;margin-bottom:8px" autofocus><div class="vt-pick">${all.length ? '' : '<p class="oa-empty">Keine Kontakte vorhanden.</p>'}</div><div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button></div>`, { w: 460 });
            const box = m.box.querySelector('.vt-pick'), inp = m.box.querySelector('input');
            const paint = () => { const v = inp.value.toLowerCase(); box.innerHTML = all.filter(k => !v || JMOS_CONTACTS.nameOf(k).toLowerCase().includes(v)).slice(0, 60).map(k => `<button type="button" class="oa-row" data-id="${esc(k.id)}"><i class="fa-solid fa-user"></i><span>${esc(JMOS_CONTACTS.nameOf(k))}<small>${esc(JMOS_CONTACTS.addressLines(k).slice(1).join(', '))}</small></span></button>`).join('') || (all.length ? '<p class="oa-empty">Nichts gefunden.</p>' : box.innerHTML); };
            inp.addEventListener('input', paint); paint();
            box.addEventListener('click', ev => { const b = ev.target.closest('[data-id]'); if (!b) return; const k = JMOS_CONTACTS.get(b.dataset.id); m.close(); if (k) done({ name: JMOS_CONTACTS.nameOf(k), lines: JMOS_CONTACTS.addressLines(k).join('\n'), kontakt: k.email || k.mail || k.tel || '' }); });
        }

        // ---------- Absender (für Kündigungsschreiben) ----------
        function absDlg(then) {
            const a = absender || { name: [U.firstName, U.lastName].filter(Boolean).join(' ') || U.name || '', email: U.email || '' };
            const m = modal(root, `<h3><i class="fa-solid fa-address-card"></i>Deine Anschrift</h3><p class="oa-note" style="margin:-6px 0 12px">Für Kündigungsschreiben. Wird nur für dich gespeichert.</p><form class="oa-form">
                <label class="oa-f w">Name<input class="oa-in" name="name" value="${esc(a.name || '')}" maxlength="80" required autofocus></label>
                <label class="oa-f w">Straße und Hausnummer<input class="oa-in" name="strasse" value="${esc(a.strasse || '')}" maxlength="80"></label>
                <label class="oa-f">PLZ und Ort<input class="oa-in" name="ort" value="${esc(a.ort || '')}" maxlength="80" placeholder="52349 Düren"></label>
                <label class="oa-f">E-Mail oder Telefon<input class="oa-in" name="email" value="${esc(a.email || '')}" maxlength="80"></label>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`, { w: 460 });
            const f = m.box.querySelector('form');
            f.addEventListener('submit', async ev => { ev.preventDefault(); const d = { name: f.name.value.trim(), strasse: f.strasse.value.trim(), ort: f.ort.value.trim(), email: f.email.value.trim() };
                try { await col().doc('absender-' + U.uid).set({ ...d, kind: 'absender', owner: U.email, updatedAt: TS() }); absender = { ...d, kind: 'absender' }; m.close(); toast(root, 'Anschrift gespeichert'); if (then) then(); } catch (x) { toast(root, errMsg(x), true); } });
        }

        // ---------- Kündigung schreiben ----------
        function letterParts(c) {
            const r = calc(c), a = absender || {}, ort = (a.ort || '').replace(/^\d{4,5}\s*/, '') || '', date = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const when = r.ende ? ` Nach meiner Berechnung ist das der ${de(r.ende)}.` : '';
            const refs = [c.nr && `Vertragsnummer: ${c.nr}`, c.kdnr && `Kundennummer: ${c.kdnr}`].filter(Boolean);
            const body = [`hiermit kündige ich den oben genannten Vertrag fristgerecht zum nächstmöglichen Zeitpunkt.${when}`,
                'Bitte bestätigen Sie mir den Eingang der Kündigung und das Vertragsende schriftlich. Einer Kontaktaufnahme zu Werbe- oder Rückgewinnungszwecken widerspreche ich.',
                c.betrag ? 'Das Ihnen erteilte SEPA-Lastschriftmandat widerrufe ich zum Vertragsende.' : ''].filter(Boolean);
            return { a, ort, date, refs, body, subject: `Kündigung ${c.name}`, mailSubject: `Kündigung ${c.name}${c.nr ? ' – Vertragsnummer ' + c.nr : c.kdnr ? ' – Kundennummer ' + c.kdnr : ''}`, to: [c.anbieter, ...(c.adresse ? c.adresse.split('\n') : [])].filter((x, i, arr) => x && !(i > 0 && x === arr[0])) };
        }
        function letter(c) {
            if (!absender) return absDlg(() => letter(c));
            const L = letterParts(c), mail = (/([\w.+-]+@[\w-]+\.[\w.-]+)/.exec(c.kontakt || '') || [])[1];
            const plain = [L.a.name, L.a.strasse, L.a.ort, '', ...L.to, '', `${L.ort ? L.ort + ', ' : ''}${L.date}`, '', L.subject, ...L.refs, '', 'Sehr geehrte Damen und Herren,', '', ...L.body.flatMap(p => [p, '']), 'Mit freundlichen Grüßen', '', L.a.name].join('\n');
            const m = modal(root, `<h3><i class="fa-solid fa-envelope-open-text"></i>Kündigung schreiben</h3><pre class="vt-letter">${esc(plain)}</pre>
                <div class="oa-acts"><button type="button" class="btn" data-x="abs"><i class="fa-solid fa-address-card"></i>Absender ändern</button><span class="oa-sp"></span>
                    ${mail ? `<a class="btn" href="mailto:${esc(mail)}?subject=${encodeURIComponent(L.mailSubject)}&body=${encodeURIComponent(plain)}"><i class="fa-solid fa-envelope"></i>Per E-Mail</a>` : ''}
                    <button type="button" class="btn" data-x="copy"><i class="fa-solid fa-copy"></i>Text kopieren</button><button type="button" class="btn pri" data-x="writer"><i class="fa-solid fa-file-word"></i>Im Writer öffnen</button></div>`, { w: 620 });
            m.box.addEventListener('click', async ev => {
                const b = ev.target.closest('[data-x]'); if (!b) return;
                if (b.dataset.x === 'abs') { m.close(); absDlg(() => letter(c)); }
                if (b.dataset.x === 'copy') { try { await navigator.clipboard.writeText(plain); toast(root, 'Text kopiert'); } catch (x) { toast(root, 'Kopieren ging nicht.', true); } }
                if (b.dataset.x === 'writer') {
                    const e = esc, html = `<p style="font-size:8pt;color:#7F7F7F"><u>${e([L.a.name, L.a.strasse, L.a.ort].filter(Boolean).join(' · '))}</u></p><p>${L.to.map(e).join('<br>') || 'Anbieter<br>Straße Hausnummer<br>PLZ Ort'}</p><p><br></p>
                        <p style="text-align:right">${e(L.ort ? L.ort + ', ' : '')}${e(L.date)}</p><p><b>${e(L.subject)}</b>${L.refs.length ? '<br>' + L.refs.map(e).join('<br>') : ''}</p><p>Sehr geehrte Damen und Herren,</p>${L.body.map(p => `<p>${e(p)}</p>`).join('')}<p>Mit freundlichen Grüßen</p><p><br></p><p>${e(L.a.name || '')}</p>`;
                    API.openApp('writer', { key: 'wr:neu' + Date.now().toString(36), params: { html, st: { margins: { t: 27, r: 20, b: 20, l: 25 } }, name: `Kündigung ${String(c.name || 'Vertrag').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60)}.docx` } }); m.close();
                }
            });
        }
        function cancelDlg(c) {
            const r = calc(c);
            const m = modal(root, `<h3><i class="fa-solid fa-circle-check"></i>Als gekündigt markieren</h3><form class="oa-form">
                <label class="oa-f">Kündigung verschickt am<input class="oa-in" name="am" type="date" value="${iso(today0())}" required></label>
                <label class="oa-f">Vertrag endet am<input class="oa-in" name="ende" type="date" value="${r.ende ? iso(r.ende) : ''}"></label>
                <p class="oa-note w">Tipp: Das Ende aus der Bestätigung des Anbieters eintragen. Der Vertrag erscheint dann bis zum Ende unter „Gekündigt“.</p>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`, { w: 440 });
            const f = m.box.querySelector('form');
            f.addEventListener('submit', async ev => { ev.preventDefault(); try { await col().doc(c.id).update({ gekuendigt: true, kuendigungAm: f.am.value, endeAm: f.ende.value || '', naechsteFrist: '', updatedAt: TS() }); m.close(); toast(root, 'Als gekündigt gespeichert'); } catch (x) { toast(root, errMsg(x), true); } });
        }
        async function toCalendar(c) {
            const r = calc(c); if (!r.frist) return;
            const ev = { title: `Kündigungsfrist: ${c.name}`.slice(0, 200), date: iso(r.frist), time: '', endTime: '', repeat: 'none', interval: 1, until: '', days: [], location: '',
                notes: `Letzter Tag, um „${c.name}“${c.anbieter ? ` bei ${c.anbieter}` : ''} zu kündigen. Gekündigt endet der Vertrag am ${de(r.ende)}.`.slice(0, 2000), remind: 2880, share: 'private', isPublic: false, members: [], calendarId: '', color: '', rsvp: {} };
            try {
                if (c.eventId) { try { await db.collection('events').doc(c.eventId).update({ ...ev, updatedAt: TS() }); } catch (x) { c.eventId = ''; } }
                let id = c.eventId; if (!id) { const ref = await db.collection('events').add({ ...ev, owner: U.email, ownerName: U.name || [U.firstName, U.lastName].filter(Boolean).join(' '), createdAt: TS() }); id = ref.id; }
                await col().doc(c.id).update({ eventId: id, eventFrist: iso(r.frist) }); toast(root, `Im Kalender eingetragen – Erinnerung 2 Tage vorher.`);
            } catch (x) { toast(root, errMsg(x), true); }
        }
        function csv() {
            const H = ['Bezeichnung', 'Anbieter', 'Kategorie', 'Betrag', 'Zahlweise', 'Pro Monat', 'Beginn', 'Mindestlaufzeit (Monate)', 'Kündigungsfrist', 'Danach', 'Kündigen bis', 'Laufzeitende', 'Status', 'Vertragsnummer', 'Kundennummer', 'Kontakt'];
            const cell = v => { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, num = n => n == null || n === '' ? '' : String((+n).toFixed(2)).replace('.', ',');
            const rows = list.map(c => { const r = calc(c); return [c.name, c.anbieter, c.kat, num(c.betrag), INT[c.intervall || 'monat'][0], num(r.m), c.beginn ? de(pD(c.beginn)) : '', c.laufzeit | 0, fristTxt(c), verlTxt(c), r.frist ? de(r.frist) : '', r.ende ? de(r.ende) : '', badge(c, r), c.nr, c.kdnr, c.kontakt]; });
            const blob = new Blob(['﻿' + [H, ...rows].map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = u; a.download = `Vertraege_${iso(today0())}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000);
        }

        // ---------- Bedienung ----------
        body.addEventListener('click', async ev => {
            const t = ev.target; if (t.closest('.oa-mod')) return;
            const ex = t.closest('[data-ex]'); if (ex) return editor(null, { name: ex.dataset.ex, kat: ex.dataset.k });
            const a = t.closest('[data-a]');
            if (a) {
                const c = list.find(x => x.id === selId), k = a.dataset.a;
                if (k === 'new') return editor(null);
                if (k === 'abs') return absDlg();
                if (k === 'csv') return list.length ? csv() : toast(root, 'Noch keine Verträge.', true);
                if (k === 'close') { selId = ''; return render(); }
                if (!c) return;
                if (k === 'edit') editor(c); else if (k === 'letter') letter(c); else if (k === 'cancel') cancelDlg(c); else if (k === 'cal') toCalendar(c);
                else if (k === 'uncancel') { try { await col().doc(c.id).update({ gekuendigt: false, kuendigungAm: '', endeAm: '', updatedAt: TS() }); } catch (x) { toast(root, errMsg(x), true); } }
                else if (k === 'del' && await uiConfirm(`„${c.name}“ löschen?`, { danger: true, ok: 'Löschen', title: 'Verträge' })) { try { await col().doc(c.id).delete(); selId = ''; toast(root, 'Gelöscht'); } catch (x) { toast(root, errMsg(x), true); } }
                return;
            }
            const f = t.closest('[data-f]'); if (f) { filter = filter === f.dataset.f ? '' : f.dataset.f; return render(); }
            const r = t.closest('[data-id]'); if (r) { selId = selId === r.dataset.id && r.classList.contains('vt-row') ? '' : r.dataset.id; render(); const d = $('.vt-det'); if (d) d.scrollTop = 0; }
        });
        body.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"]')) { ev.preventDefault(); ev.target.click(); } });
        $('.oa-h input').addEventListener('input', ev => { q = ev.target.value.trim(); render(); });
        win.onParams = p => { if (p && p.id) { selId = p.id; render(); } };
        win.onClose = () => off && off();
        const tick = setInterval(() => { if (loaded) render(); }, 30 * 60000);          // über Mitternacht: Tage neu zählen
        const oc = win.onClose; win.onClose = () => { clearInterval(tick); oc(); };
    }
    JMOS_LAZY.register('vertraege', { ui, init(api, user) { API = api; U = user; }, calc });
})();
