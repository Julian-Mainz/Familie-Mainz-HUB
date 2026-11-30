// OS/app-zeit.js – Zeiterfassung als eigene OS-App, inhaltlich wie /zeiterfassung.html:
// Stempeluhr mit Sekunden und Feierabend-Prognose, Monat (Ist/Soll/Saldo), Diese Woche, Tage im Monat, Monatskalender mit Tagesmenü,
// Überstundenkonto mit Monatsabschluss und Startstand, Stunden pro Tag, Einträge, Urlaubskonto mit Urlaubsantrag, Abwesenheiten,
// CSV, Stundenzettel drucken und Stundenzettel aus der Firmenvorlage.
// Gleiche Daten und Rechnungen wie im Dashboard: worktime, active_work, userPrefs.work; Soll und Feiertage über js/calendar-core.js.
(function () {
    'use strict';
    const { esc, modal, toast, errMsg, iso } = OAK;
    const TS = () => firebase.firestore.FieldValue.serverTimestamp();
    // Art: [Name, Symbol, Farbe, Farbe als r,g,b, Balkenfarbe]
    const TYPES = {
        work: ['Arbeit', 'fa-business-time', '#34d399', '52,211,153', ''],
        vacation: ['Urlaub', 'fa-umbrella-beach', '#eab308', '234,179,8', 'linear-gradient(180deg,#fde047,#eab308)'],
        sick: ['Krank', 'fa-notes-medical', '#ef4444', '239,68,68', 'linear-gradient(180deg,#fca5a5,#ef4444)'],
        flex: ['Überstundenabbau', 'fa-hourglass-half', '#a855f7', '168,85,247', 'linear-gradient(180deg,#d8b4fe,#a855f7)']
    };
    const ABS = ['vacation', 'sick', 'flex'], ABS_ORDER = ['sick', 'vacation', 'flex'], ABS_ICON = { vacation: 'fa-umbrella-beach', sick: 'fa-plus', flex: 'fa-hourglass-half' };
    const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WDO = [1, 2, 3, 4, 5, 6, 0];
    const p2 = n => String(n).padStart(2, '0');
    const fmtT = d => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + m; };
    const netOf = (s, e, p) => { let d = toMin(e) - toMin(s); if (d < 0) d += 1440; return Math.max(0, d - p); };
    const hm = min => { const s = min < 0 ? '−' : ''; min = Math.abs(Math.round(min)); return `${s}${Math.floor(min / 60)}:${p2(min % 60)}`; };
    const sg = min => (min > 0 ? '+' : '') + hm(min);
    const hs = min => hm(min) + ' Std';
    const hmX = min => hm(min).replace('−', '-') + ' Std', sgX = min => (min > 0 ? '+' : '') + hmX(min);      // CSV und Druck wie im Dashboard
    const tone = min => min > 0 ? 'oa-pos' : min < 0 ? 'oa-neg' : '';
    const typeOf = e => e.type || 'work', pauseOf = e => Number(e.pauseMinutes) || 0;
    const liveNote = n => /^Live erfasst/.test(n || '');
    const addMon = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
    const monthEnd = ym => `${ym}-${p2(new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate())}`;
    const monthLabel = ym => new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleString('de-DE', { month: 'long', year: 'numeric' });
    const monName = ym => new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleString('de-DE', { month: 'long' });
    const dayAfter = ds => { const d = pD(ds); d.setDate(d.getDate() + 1); return iso(d); };
    const gd = d => d.split('-').reverse().join('.'), gdShort = d => d.split('-').reverse().slice(0, 2).join('.') + '.';
    const longDate = ds => pD(ds).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
    const kw = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
    const fmtDays = n => String(Math.round(n * 2) / 2).replace('.', ',');
    const csvCell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* privater Modus */ } };
    // Bogen eines Rings mit Radius r: Anteil f, Start bei Anteil o (wie UX.ring im Dashboard)
    const arc = (r, f, o = 0) => { const C = 2 * Math.PI * r; f = Math.max(0, Math.min(1, isFinite(f) ? f : 0)); return `stroke-dasharray:${(f * C).toFixed(1)} ${(C - f * C + 1).toFixed(1)};stroke-dashoffset:${(-Math.max(0, Math.min(1, o)) * C).toFixed(1)}${f ? '' : ';opacity:0'}`; };
    const grad = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs>`;
    let U = null, API = null, nInst = 0;

    function ui(body, win) {
        if (!can(U, 'zeit')) { body.innerHTML = '<div class="oa"><p class="oa-empty"><i class="fa-solid fa-lock"></i>Für die Zeiterfassung fehlt die Berechtigung.</p></div>'; return; }
        let entries = [], active = null, ym = iso(new Date()).slice(0, 7), tab = 'ov', shown = '', filter = 'all', vacYear = new Date().getFullYear(), busy = false, popDay = '', weekSig = '', stVal = '', tickN = 0, lastMin = '';
        const gid = 'ztg' + (++nInst);
        // ---------- Rechnen (wie im Dashboard) ----------
        const W = () => ({ pause: 60, after: 6, weekly: 40, vacation: 30, carry: 0, carryYear: 0, ...((U.userPrefs || {}).work || {}) });
        const region = () => CAL.prefs(U).region, regionName = () => (CAL.REGIONS.find(r => r[0] === region()) || [0, region()])[1];
        const dayMinOf = d => CAL.workDayMin(W(), typeof d === 'string' ? d : iso(d), region());
        const dayMin = () => CAL.workAvg(W());
        const isWork = d => dayMinOf(d) > 0;
        const sollMin = (a, b) => CAL.workSoll(W(), a, b, region());
        const holC = {}, hol = y => holC[region() + y] || (holC[region() + y] = CAL.holidayMap(y, region()));
        const sumNet = l => l.reduce((s, e) => s + (e.netMinutes || 0), 0);
        const inRange = (a, b) => entries.filter(w => w.date >= a && w.date <= b);
        const istOf = m => sumNet(inRange(`${m}-01`, monthEnd(m)));
        const absOf = es => ABS_ORDER.find(t => es.some(e => typeOf(e) === t)) || '';
        const nextWork = ds => { const d = pD(ds); let c = 0; do { d.setDate(d.getDate() + 1); c++; } while (!isWork(d) && c < 366); return iso(d); };
        const closings = () => { const c = W().closings; return c && typeof c === 'object' ? c : {}; };
        const paidOf = m => { const c = closings()[m]; return c && Number.isFinite(+c.paid) ? Math.round(+c.paid) : null; };
        const otOf = () => { const o = W().ot; return o && /^\d{4}-\d{2}-\d{2}$/.test(o.upto || '') && Number.isFinite(+o.min) ? { min: Math.round(+o.min), upto: o.upto } : null; };
        // Überstundenkonto: Startstand + (gearbeitet − ausgezahlt) je abgeschlossenem Monat. o.ot: anderer Startstand (Vorschau), o.skip: Monat auslassen
        function account(o = {}) {
            const ot = 'ot' in o ? o.ot : otOf(), today = iso(new Date()), cur = today.slice(0, 7); let min = ot ? ot.min : 0, start;
            if (ot) { const am = ot.upto.slice(0, 7), me = monthEnd(am); start = addMon(am, 1); if (ot.upto < me && today > me) min += sumNet(inRange(dayAfter(ot.upto), me)) - sollMin(dayAfter(ot.upto), me); }
            else { const first = entries.reduce((a, w) => (w.date && (!a || w.date < a) ? w.date : a), ''); start = first ? first.slice(0, 7) : cur; }
            let last = ''; const months = [];
            for (let m = start, i = 0; m <= cur && i < 240; m = addMon(m, 1), i++) { const paid = paidOf(m); months.push({ ym: m, paid }); if (paid !== null && m !== o.skip) { min += istOf(m) - paid; last = m; } }
            return { min, ot, start, last, months, open: months.filter(x => x.paid === null).map(x => x.ym) };
        }
        function vacStats(year) {
            const w = W(), today = iso(new Date()), dates = [...new Set(entries.filter(e => typeOf(e) === 'vacation' && (e.date || '').startsWith(String(year))).map(e => e.date))].sort();
            const pre = Math.max(0, +((w.vacPre || {})[year]) || 0), carry = w.carryYear === year ? w.carry : 0, total = w.vacation + carry, done = dates.filter(d => d <= today).length, taken = done + pre, planned = dates.length - done;
            return { total, taken, planned, pre, carry, left: total - taken - planned, dates };
        }
        const startOf = () => active && active.startTime ? active.startTime.toDate() : null;
        const liveGross = () => { const s = startOf(); return s ? Math.max(0, Math.round((Date.now() - s) / 60000)) : 0; };
        const livePause = () => Math.max(0, active ? (active.pauseMinutes ?? W().pause) : W().pause);
        const liveNet = () => { const g = liveGross(); return Math.max(0, g - (g >= W().after * 60 ? livePause() : 0)); };
        const clock = () => { const s = startOf(); if (!s) return '00:00:00'; const ms = Math.max(0, Date.now() - s); return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms % 3600000 / 60000))}:${p2(Math.floor(ms % 60000 / 1000))}`; };
        function sollText() {
            const a = [0, 1, 2, 3, 4, 5, 6].map(d => CAL.workBase(W(), d)), on = WDO.filter(d => a[d] > 0), same = on.every(d => a[d] === a[on[0]]);
            if (!on.length) return 'kein Soll';
            const days = on.length === 5 && on.join() === '1,2,3,4,5' ? 'Mo–Fr' : on.map(d => WD[d]).join(', ');
            return same ? `${days} · ${hs(a[on[0]])}` : `${days} · Ø ${hs(dayMin())}`;
        }
        // Heute und Feierabend-Prognose
        function dayState() {
            const today = iso(new Date()), booked = sumNet(inRange(today, today)), dIst = booked + liveNet(), dSoll = dayMinOf(today); let eta = '';
            if (startOf()) {
                const rest = dSoll - booked, pause = rest >= W().after * 60 ? livePause() : 0, t = new Date(startOf().getTime() + (rest + pause) * 60000);
                eta = dSoll && dIst >= dSoll ? `<i class="fa-solid fa-circle-check"></i> Tagessoll erreicht (${sg(dIst - dSoll)} Std)` : dSoll ? `Tagessoll erreicht um <b>${fmtT(t)} Uhr</b>` : 'Heute kein Sollarbeitstag';
            }
            return { p: dSoll ? dIst / dSoll : 0, eta, txt: dSoll ? `${hs(dIst)} von ${hs(dSoll)}` : `${hs(dIst)} · kein Sollarbeitstag` };
        }

        body.innerHTML = `<div class="oa oa-zt" style="--m:#34d399;--mr:52,211,153"><div class="oa-h"><span class="oa-ico"><i class="fa-solid fa-business-time"></i></span><div><h2>Zeiterfassung</h2><small class="zt-sub"></small></div>
            <div class="oa-tabs">${[['ov', 'Übersicht'], ['zeiten', 'Zeiten'], ['abw', 'Abwesenheit']].filter(([k]) => k !== 'abw' || can(U, 'zeit_urlaub')).map(([k, t]) => `<button type="button" data-tab="${k}">${t}</button>`).join('')}</div><span class="oa-sp"></span>
            <span class="zt-mnav"><button type="button" class="mx-ib" data-k="mprev" aria-label="Vorheriger Monat"><i class="fa-solid fa-chevron-left"></i></button><b class="zt-month"></b><button type="button" class="mx-ib" data-k="mnext" aria-label="Nächster Monat"><i class="fa-solid fa-chevron-right"></i></button></span>
            <button type="button" class="btn pri" data-k="add"><i class="fa-solid fa-plus"></i>Zeit</button><button type="button" class="btn" data-k="abs"><i class="fa-solid fa-umbrella-beach"></i>Abwesenheit</button><button type="button" class="mx-ib" data-k="more" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>
            <div class="oa-b zt-b"></div><div class="zt-pop" role="dialog" aria-modal="false" hidden></div></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), main = $('.zt-b'), pop = $('.zt-pop');
        const run = async (fn, okMsg) => { try { await fn(); if (okMsg) toast(root, okMsg); } catch (x) { toast(root, 'Fehler: ' + errMsg(x), true); } };
        const log = (a, d) => { if (typeof logSystemEvent === 'function') logSystemEvent('data', a, d || {}); };
        const headDate = () => { const d = new Date(); $('.zt-sub').textContent = d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) + ' · KW ' + kw(d); };

        const ZNEED = { abs: 'zeit_urlaub', absv: 'zeit_urlaub', vreq: 'zeit_urlaub', setvac: 'zeit_urlaub', csv: 'zeit_zettel', print: 'zeit_zettel', ts: 'zeit_zettel' };
        function render() {
            body.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('.zt-month').textContent = monthLabel(ym); headDate();
            const same = shown === tab + ym, top = same ? main.scrollTop : 0, dl = main.querySelector('.zt-dl'), dlTop = same && dl ? dl.scrollTop : 0; shown = tab + ym;      // bei neuen Daten an der Stelle bleiben
            if (tab === 'abw' && !can(U, 'zeit_urlaub')) tab = 'ov';
            if (tab === 'ov') ov(); else if (tab === 'zeiten') table(); else absView();
            body.querySelectorAll('[data-k]').forEach(b => { const n = ZNEED[b.dataset.k]; if (n && !can(U, n)) b.hidden = true; }); body.querySelectorAll('[data-vreq],[data-delr]').forEach(b => { if (!can(U, 'zeit_urlaub')) b.hidden = true; });
            main.scrollTop = top; const dl2 = main.querySelector('.zt-dl'); if (dl2) dl2.scrollTop = dlTop;
        }

        // ---------- Übersicht ----------
        function ov() {
            const w = W(), today = iso(new Date()), cur = today.slice(0, 7), cy = new Date().getFullYear(), D = dayState();
            const last = monthEnd(ym), to = last < today ? last : today, mist = sumNet(inRange(`${ym}-01`, to)), msoll = sollMin(`${ym}-01`, to), diff = mist - msoll;
            const mw = entries.filter(e => (e.date || '').startsWith(ym) && typeOf(e) === 'work'), wd = new Set(mw.map(e => e.date)).size;
            const ac = account(), past = ac.open.filter(m => m < cur), cs = vacStats(cy), cal = calHtml(), dl = daysHtml();
            const open = past.length ? `<span class="zt-c a">${esc(monName(past[0]))}${past.length > 1 ? ` + ${past.length - 1} weitere` : ''} offen</span><button type="button" class="btn pri" data-k="close"><i class="fa-solid fa-calendar-check"></i>Abschließen</button>`
                : ac.open.includes(cur) ? `<button type="button" class="btn" data-k="close"><i class="fa-solid fa-calendar-check"></i>${esc(monName(cur))} abschließen</button>`
                : ac.months.length ? '<button type="button" class="btn" data-k="close"><i class="fa-solid fa-calendar-check"></i>Abschlüsse ansehen</button>' : '';
            main.innerHTML = `<div class="zt-ov">
                <section class="oa-card zt-stamp${startOf() ? ' on' : ''}"><h3><i class="fa-solid fa-stopwatch"></i>Stempeluhr<span class="oa-sp"></span><span class="zt-badge${startOf() ? ' on' : ''}">${startOf() ? '<i></i>Aktiv am Arbeiten' : 'Inaktiv'}</span><button type="button" class="mx-ib" data-k="set" title="Pause &amp; Soll einstellen" aria-label="Pause und Soll einstellen"><i class="fa-solid fa-gear"></i></button></h3>
                    <div class="zt-ring"><svg viewBox="0 0 200 200" aria-hidden="true">${grad(gid)}<circle class="trk" cx="100" cy="100" r="86"/><circle class="arc zt-arc" cx="100" cy="100" r="86" stroke="url(#${gid})" style="${arc(86, D.p)}"/></svg>
                        <span class="mid"><small class="zt-hint">${startOf() ? `Eingestempelt seit ${fmtT(startOf())} Uhr` : 'Nicht eingestempelt'}</small><b class="zt-live">${clock()}</b><small class="zt-day">${D.txt}</small></span></div>
                    <p class="zt-eta">${D.eta}</p><div class="zt-pc"><span class="zt-c">Standard-Pause ${w.pause} Min</span></div>
                    ${startOf() ? `<div class="oa-f"><label for="${gid}-lp">Pause heute (Minuten)</label><span class="zt-pq"><input id="${gid}-lp" class="oa-in zt-lp" type="number" min="0" max="600" value="${livePause()}">${[0, 30, 45, 60].map(v => `<button type="button" class="oa-chip" data-lp="${v}">${v}</button>`).join('')}</span><span class="zt-hint2">${w.after > 0 ? `Wird abgezogen, wenn du mindestens ${String(w.after).replace('.', ',')} Std. arbeitest.` : 'Wird immer abgezogen.'}</span></div>`
                        : `<label class="oa-f">Startzeit (Kommen)<input class="oa-in zt-st" type="time" value="${stVal || fmtT(new Date())}"></label>`}
                    <button type="button" class="btn ${startOf() ? 'bad' : 'pri'} zt-tg" data-k="toggle"${busy ? ' disabled' : ''}><i class="fa-solid fa-${startOf() ? 'stop' : 'play'}"></i>${startOf() ? 'Ausstempeln' : 'Einstempeln'}</button></section>
                <section class="oa-card zt-calc"><h3><i class="fa-solid fa-calendar-days"></i>Monatskalender<span class="oa-sp"></span><span class="zt-c">${cal.soll} Soll-Tage</span></h3>
                    <div class="zt-mh"><button type="button" class="mx-ib" data-k="mprev" aria-label="Vorheriger Monat"><i class="fa-solid fa-chevron-left"></i></button><b>${esc(monthLabel(ym))}</b><button type="button" class="mx-ib" data-k="mnext" aria-label="Nächster Monat"><i class="fa-solid fa-chevron-right"></i></button></div>
                    <div class="zt-cal">${cal.grid}</div>
                    <div class="zt-mleg"><span><b class="zt-cd"></b>Arbeit</span><span><b class="zt-cd vacation"><i class="fa-solid fa-umbrella-beach"></i></b>Urlaub</span><span><b class="zt-cd sick"><i class="fa-solid fa-plus"></i></b>Krank</span><span><b class="zt-cd hol"><i class="fa-solid fa-star"></i></b>Feiertag</span><span><b class="zt-cd flex"><i class="fa-solid fa-hourglass-half"></i></b>Überstundenabbau</span><span><b class="zt-cd we"><i class="fa-solid fa-calendar"></i></b>Wochenende</span></div></section>
                <div class="zt-side">
                    <div class="oa-card zt-k"><div class="l"><i class="fa-solid fa-scale-balanced"></i>Überstundenkonto<button type="button" class="mx-ib" data-k="ot" title="Startstand eintragen" aria-label="Startstand des Überstundenkontos eintragen"><i class="fa-solid fa-pen"></i></button></div><div class="v ${tone(ac.min)}">${sg(ac.min)}<small>Std</small></div>
                        <span class="zt-c">${ac.last ? 'Stand nach ' + monthLabel(ac.last) : ac.ot ? 'Startstand nach ' + monthLabel(ac.ot.upto.slice(0, 7)) : 'Noch kein Monat abgeschlossen'}</span>${open ? `<div class="zt-open">${open}</div>` : ''}</div>
                    <div class="oa-card zt-k"><div class="l"><i class="fa-solid fa-arrow-trend-down"></i>Saldo im Monat</div><div class="v ${tone(diff)}">${sg(diff)}<small>Std</small></div><span class="zt-c ${diff > 0 ? 'g' : diff < 0 ? 'r' : ''}">${diff > 0 ? 'über Soll' : diff < 0 ? 'unter Soll' : 'genau im Soll'}</span></div>
                    <div class="oa-card zt-k"><div class="l"><i class="fa-solid fa-umbrella-beach"></i>Urlaub übrig ${cy}</div><div class="v ${cs.left < 0 ? 'oa-neg' : cs.left <= 3 ? 'zt-warn' : ''}">${fmtDays(cs.left)}<small>Tage</small></div><span class="zt-c${cs.planned ? ' a' : ''}">${cs.planned ? `${cs.planned} geplant · ${fmtDays(cs.taken)} genommen` : `${fmtDays(cs.taken)} von ${fmtDays(cs.total)} genommen`}</span></div></div>
                <section class="oa-card zt-week"><h3><i class="fa-solid fa-calendar-day"></i>Diese Woche<span class="oa-sp"></span><small class="zt-wt"></small></h3><div class="zt-cols wk"></div><div class="oa-bar zt-wb"><i style="width:0"></i></div></section>
                <section class="oa-card zt-days"><h3><i class="fa-solid fa-list"></i>Tage im Monat<span class="oa-sp"></span><small>${dl.sum}</small></h3><div class="zt-dl">${dl.html}</div></section>
                <div class="zt-nums">
                    <div class="oa-card zt-k"><div class="l"><i class="fa-solid fa-clock"></i>Ist im Monat</div><div class="v">${hm(mist)}<small>Std</small></div><span class="zt-c g">${wd ? `${wd} ${wd === 1 ? 'Arbeitstag' : 'Arbeitstage'} · Ø ${hs(sumNet(mw) / wd)}` : 'Noch keine Arbeitstage'}</span></div>
                    <div class="oa-card zt-k"><div class="l"><i class="fa-solid fa-check"></i>Soll (bis heute)</div><div class="v">${hm(msoll)}<small>Std</small></div><span class="zt-c">Tagessoll ${esc(sollText())}</span></div></div></div>`;
            weekSig = ''; weekCard();
        }
        // Läuft jede halbe Minute, solange eingestempelt: Ring, Heute, Prognose und Woche (die Uhr selbst jede Sekunde)
        function liveParts() {
            const D = dayState(), a = main.querySelector('.zt-arc'), t = main.querySelector('.zt-day'), e = main.querySelector('.zt-eta');
            if (a) a.setAttribute('style', arc(86, D.p)); if (t) t.textContent = D.txt; if (e) e.innerHTML = D.eta; weekCard();
        }
        // Monatskalender mit Kalenderwochen
        function calHtml() {
            const y = +ym.slice(0, 4), mo = +ym.slice(5) - 1, lastD = new Date(y, mo + 1, 0).getDate(), lead = (new Date(y, mo, 1).getDay() + 6) % 7, weeks = Math.ceil((lead + lastD) / 7), today = iso(new Date()), by = {};
            entries.forEach(e => { if (e.date) (by[e.date] = by[e.date] || []).push(e); });
            let h = '<span></span>' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w, i) => `<span class="zt-wd${i > 4 ? ' we' : ''}">${w}</span>`).join(''), n = 0;
            for (let i = 0; i < weeks * 7; i++) {
                const d = new Date(y, mo, 1 - lead + i), key = iso(d), es = by[key] || [], out = d.getMonth() !== mo;
                if (i % 7 === 0) h += `<span class="zt-kw">KW ${kw(d)}</span>`;
                const at = absOf(es), hn = hol(d.getFullYear()).get(key), we = d.getDay() % 6 === 0, cls = at || (hn ? 'hol' : we ? 'we' : '');
                const net = sumNet(es.filter(e => typeOf(e) === 'work')), ico = at ? ABS_ICON[at] : hn ? 'fa-star' : '', what = at ? TYPES[at][0] : hn || (we ? 'Wochenende' : net ? 'Arbeit ' + hs(net) : 'Arbeitstag');
                h += `<button type="button" class="zt-cd ${cls}${out ? ' out' : ''}${key === today ? ' today' : ''}${!cls && !out && key > today ? ' fut' : ''}" data-day="${key}" title="${d.getDate()}.${d.getMonth() + 1}.: ${esc(what)}" aria-label="${d.getDate()}. ${esc(what)}">${p2(d.getDate())}${net && !at ? `<em>${hm(net)}</em>` : ''}${ico ? `<i class="fa-solid ${ico}"></i>` : ''}</button>`;
            }
            for (let i = 1; i <= lastD; i++) if (dayMinOf(`${ym}-${p2(i)}`) > 0) n++;
            return { grid: h, soll: n };
        }
        // Diese Woche (Mo–So). Balken nur bei Änderung neu zeichnen, sonst wachsen sie jede halbe Minute neu.
        function weekCard() {
            const box = main.querySelector('.zt-week'); if (!box) return;
            const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - (now.getDay() + 6) % 7); const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
            const live = liveNet(), today = iso(now), wIst = sumNet(inRange(iso(mon), iso(sun))) + live, wSoll = sollMin(iso(mon), iso(sun)), days = []; let top = Math.max(dayMin() * 1.3, 60);
            for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); const key = iso(d), es = entries.filter(e => e.date === key), other = es.find(x => typeOf(x) !== 'work'), min = sumNet(es) + (key === today ? live : 0); top = Math.max(top, min); days.push({ d, key, min, off: !isWork(d), type: other ? typeOf(other) : 'work' }); }
            box.querySelector('.zt-wt').textContent = `${hs(wIst)} von ${hs(wSoll)}`; box.querySelector('.zt-wb i').style.width = Math.min(100, wSoll ? wIst / wSoll * 100 : 0) + '%';
            const sig = days.map(x => x.min + x.type).join('|') + top + dayMin(); if (sig === weekSig) return; weekSig = sig;
            box.querySelector('.zt-cols').innerHTML = days.map((x, i) => `<div class="col${x.off ? ' off' : ''}${x.key === today ? ' today' : ''}" title="${gd(x.key)}: ${x.min ? hs(x.min) : (x.off ? 'frei' : '–')}"><div class="bw"><i style="height:${x.min ? Math.max(5, x.min / top * 100) : 4}%;--i:${i * 4};${TYPES[x.type][4] ? '--bc:' + TYPES[x.type][4] : ''}"></i></div><span>${WD[x.d.getDay()]}</span><em>${x.min ? hm(x.min) : '–'}</em></div>`).join('')
                + `<div class="tgt" style="bottom:calc(36px + (100% - 54px) * ${Math.min(1, dayMin() / top)})"><span>Soll ${hm(dayMin())}</span></div>`;
        }
        // Tage im Monat: jeder Sollarbeitstag bis heute, dazu alle Tage mit Einträgen
        function daysHtml() {
            const today = iso(new Date()), last = monthEnd(ym), upto = last < today ? last : today, by = {};
            entries.forEach(e => { if ((e.date || '').startsWith(ym)) (by[e.date] = by[e.date] || []).push(e); });
            const keys = new Set(Object.keys(by));
            for (const d = pD(`${ym}-01`); iso(d) <= upto; d.setDate(d.getDate() + 1)) { const k = iso(d); if (isWork(d) || (d.getDay() % 6 !== 0 && hol(d.getFullYear()).has(k))) keys.add(k); }
            let total = 0, n = 0;
            const html = [...keys].sort().reverse().map(key => {
                const d = pD(key), es = by[key] || [], at = absOf(es), hn = hol(d.getFullYear()).get(key), work = es.filter(e => typeOf(e) === 'work').sort((a, b) => (a.start || '').localeCompare(b.start || ''));
                const live = key === today ? liveNet() : 0, net = sumNet(es) + live, soll = dayMinOf(d), fut = key > today, miss = !net && !at && !hn && !fut;
                if (net) { total += net; n++; }
                const ae = at ? es.find(e => typeOf(e) === at) : null, notes = work.filter(w => w.note && w.note !== '-' && !liveNote(w.note)).map(w => w.note);
                const what = at ? TYPES[at][0] : work.length ? work.map(w => `${w.start || '--:--'} – ${w.end || '--:--'}`).join(', ') + (live ? ' · läuft' : '') : live ? 'Läuft gerade' : hn ? hn : fut ? 'geplant' : 'Keine Zeit erfasst';
                const sub = at ? (ae.note && ae.note !== TYPES[at][0] ? ae.note : (at === 'flex' ? 'Soll bleibt' : 'ganzer Tag')) : work.length ? `Pause ${work.reduce((s, w) => s + pauseOf(w), 0)} Min${notes.length ? ' · ' + notes.join(', ') : ''}` : hn ? 'Feiertag' : '';
                const rgb = at ? TYPES[at][3] : hn ? '59,130,246' : '52,211,153', diff = net - soll, showDiff = !fut && soll && (net || key < today);
                return `<button type="button" class="zt-dr${miss ? ' miss' : ''}${fut ? ' fut' : ''}${key === today ? ' today' : ''}" data-day="${key}" style="--c:${rgb}" aria-label="${esc(WD[d.getDay()] + ' ' + gdShort(key) + ': ' + what)}">`
                    + `<span class="dd"><b>${p2(d.getDate())}</b><small>${WD[d.getDay()]}</small></span><span class="dw"><span class="ell">${esc(what)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span>`
                    + `<span class="dn">${net ? hm(net) : '–'}</span><span class="df ${showDiff ? tone(diff) : ''}">${showDiff ? sg(diff) : ''}</span></button>`;
            }).join('');
            return { html: html || '<p class="oa-empty"><i class="fa-solid fa-calendar-day"></i>Keine Tage in diesem Monat.</p>', sum: n ? `${n} ${n === 1 ? 'Tag' : 'Tage'} · ${hs(total)}` : '' };
        }
        // Tagesmenü (Klick auf einen Tag im Kalender oder in „Tage im Monat“)
        function dayPop(key, el, keep) {
            if (!keep && popDay === key && !pop.hidden) return closePop();
            popDay = key;
            const d = pD(key), es = entries.filter(e => e.date === key), work = es.filter(e => typeOf(e) === 'work').sort((a, b) => (a.start || '').localeCompare(b.start || ''));
            const at = absOf(es), hn = hol(d.getFullYear()).get(key), we = d.getDay() % 6 === 0, wd = isWork(d), today = iso(new Date()), net = sumNet(work);
            const head = at ? TYPES[at][0] : hn ? 'Feiertag' : we ? 'Wochenende' : 'Arbeitstag';
            const note = at ? (at === 'flex' ? '0 Std · Soll bleibt, baut Überstunden ab' : 'Ganzer Tag · Tagessoll gutgeschrieben') + (net ? ` · zusätzlich ${hs(net)} gearbeitet` : '')
                : net ? `Gearbeitet: <b>${hs(net)}</b>` + (wd ? ` · Soll ${hs(dayMinOf(d))}` : '') : hn ? esc(hn) + ' · kein Sollarbeitstag' : we ? 'Kein Sollarbeitstag' : key > today ? 'Noch nichts eingetragen' : 'Keine Zeit erfasst';
            let a = work.map(w => `<button type="button" data-pa="edit" data-id="${esc(w.id)}"><i class="fa-solid fa-pen-to-square" style="color:#34d399"></i>${esc(w.start || '--:--')} – ${esc(w.end || '--:--')}<small>${hs(w.netMinutes || 0)}</small></button>`).join('');
            a += '<button type="button" data-pa="add"><i class="fa-solid fa-plus" style="color:#34d399"></i>Arbeitszeit erfassen</button>';
            if (wd) a += ABS_ORDER.map(t => { const T = TYPES[t], cur = at === t; return `<button type="button" data-pa="set" data-t="${t}"${cur ? ' class="cur" disabled' : ''}><i class="fa-solid ${ABS_ICON[t]}" style="color:${T[2]}"></i>${cur ? T[0] + ' (eingetragen)' : (at ? 'Auf ' + T[0] + ' ändern' : T[0])}</button>`; }).join('');
            if (at) a += `<button type="button" data-pa="clear"><i class="fa-solid fa-trash-can" style="color:#fda4af"></i>${TYPES[at][0]} entfernen</button>`;
            pop.innerHTML = `<h4>${WD[d.getDay()]}, ${gdShort(key)} · ${head}<button class="mx-ib" type="button" data-pa="close" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button></h4><p class="oa-note">${note}</p><div class="acts">${a}</div>`;
            pop.hidden = false;
            const R = root.getBoundingClientRect(), r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
            let top = r.bottom - R.top + 6; if (top + ph > R.height - 8) top = Math.max(8, r.top - R.top - ph - 6);
            pop.style.left = Math.max(8, Math.min(r.left - R.left + r.width / 2 - pw / 2, R.width - pw - 8)) + 'px'; pop.style.top = top + 'px';
            const f = pop.querySelector('.acts button:not([disabled])'); if (f && matchMedia('(pointer: fine)').matches) f.focus({ preventScroll: true });
        }
        function closePop() { pop.hidden = true; popDay = ''; }

        // ---------- Zeiten ----------
        function chartHtml() {
            const n = +monthEnd(ym).slice(8), per = {}, today = iso(new Date());
            entries.filter(e => (e.date || '').startsWith(ym)).forEach(e => { const d = +e.date.slice(8); per[d] = per[d] || { min: 0, type: 'work' }; per[d].min += e.netMinutes || 0; if (typeOf(e) !== 'work') per[d].type = typeOf(e); });
            const top = Math.max(dayMin() * 1.3, ...Object.values(per).map(p => p.min), 60); let h = '';
            for (let d = 1; d <= n; d++) { const key = `${ym}-${p2(d)}`, p = per[d], off = !isWork(key); h += `<div class="col${off ? ' off' : ''}${key === today ? ' today' : ''}" title="${d}.${ym.slice(5)}.: ${p ? hs(p.min) : (off ? 'frei' : '–')}"><div class="bw"><i style="height:${p ? Math.max(3, p.min / top * 100) : off ? 3 : 2}%;--i:${d};${p && TYPES[p.type][4] ? '--bc:' + TYPES[p.type][4] : ''}"></i></div><span>${d}</span></div>`; }
            return h + `<div class="tgt" style="bottom:calc(17px + (100% - 35px) * ${Math.min(1, dayMin() / top)})"><span>Tagessoll ${hs(dayMin())}</span></div>`;
        }
        function table() {
            const all = entries.filter(e => (e.date || '').startsWith(ym)).sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))), list = filter === 'all' ? all : all.filter(e => typeOf(e) === filter);
            main.innerHTML = `<section class="oa-card"><h3><i class="fa-solid fa-chart-column"></i>Stunden pro Tag<span class="oa-sp"></span><span class="zt-c g">Arbeit</span><span class="zt-c a">Urlaub</span><span class="zt-c r">Krank</span><span class="zt-c p">Überstundenabbau</span></h3><div class="zt-cols tall">${chartHtml()}</div></section>
                <section class="oa-card"><h3><i class="fa-solid fa-list-check"></i>Erfasste Zeiten<span class="oa-sp"></span><small>${filter === 'all' ? `${all.length} ${all.length === 1 ? 'Eintrag' : 'Einträge'}` : `${list.length} von ${all.length}`}</small></h3>
                    <div class="oa-chips zt-f">${[['all', 'Alle'], ...Object.entries(TYPES).map(([k, t]) => [k, t[0]])].map(([k, t]) => `<button type="button" class="oa-chip${filter === k ? ' on' : ''}" data-f="${k}">${t}</button>`).join('')}<span class="oa-sp"></span><span class="oa-note">Summe: <b>${hs(sumNet(list))}</b></span></div>
                    <div class="zt-tw"><table class="oa-tbl"><thead><tr><th>Datum</th><th>Art</th><th>Beginn</th><th>Ende</th><th class="r">Pause</th><th class="r">Netto</th><th>Tätigkeit / Notiz</th><th></th></tr></thead><tbody>
                    ${list.map(e => { const t = typeOf(e), T = TYPES[t] || TYPES.work, w = t === 'work', note = w ? (e.note && e.note !== '-' ? e.note : '') : (e.note && e.note !== T[0] ? e.note : (t === 'flex' ? 'Soll bleibt bestehen' : 'ganzer Tag'));
                        return `<tr data-id="${esc(e.id)}"><td>${e.date === iso(new Date()) ? '<b>Heute</b> · ' : ''}${pD(e.date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td><span class="oa-tag" style="color:${T[2]};background:rgba(${T[3]},.15)"><i class="fa-solid ${T[1]}"></i>${T[0]}</span></td><td>${w ? esc(e.start || '–') : '–'}</td><td>${w ? esc(e.end || '–') : '–'}</td><td class="r">${w ? pauseOf(e) + ' Min' : '–'}</td><td class="r"><b>${hm(e.netMinutes || 0)}</b></td><td class="oa-mut">${esc(note)}</td><td class="r zt-ra">${w ? `<button type="button" class="mx-ib" data-edit="${esc(e.id)}" title="Bearbeiten" aria-label="Bearbeiten"><i class="fa-solid fa-pen-to-square"></i></button>` : ''}<button type="button" class="mx-ib bad" data-del="${esc(e.id)}" title="Löschen" aria-label="Löschen"><i class="fa-solid fa-trash-can"></i></button></td></tr>`; }).join('')
                    || `<tr><td colspan="8"><p class="oa-empty"><i class="fa-solid fa-calendar-day"></i>${all.length ? 'Keine Einträge in dieser Auswahl.' : 'Keine Einträge für diesen Monat.'}</p></td></tr>`}</tbody></table></div></section>
                <section class="oa-card"><h3><i class="fa-solid fa-bolt"></i>Aktionen &amp; Export</h3><div class="zt-acts">
                    <button type="button" class="zt-act" data-k="add"><span class="ic"><i class="fa-solid fa-plus"></i></span><span>Zeit manuell erfassen<small>Start, Ende und Pause nachtragen</small></span></button>
                    <button type="button" class="zt-act" style="--c:#eab308" data-k="abs"><span class="ic"><i class="fa-solid fa-umbrella-beach"></i></span><span>Urlaub / Krank / Überstundenabbau<small>für einen Zeitraum eintragen</small></span></button>
                    <button type="button" class="zt-act" style="--c:#4ade80" data-k="csv"><span class="ic"><i class="fa-solid fa-file-csv"></i></span><span>Stundenzettel (CSV)<small>für Excel, ${esc(monthLabel(ym))}</small></span></button>
                    <button type="button" class="zt-act" style="--c:#a78bfa" data-k="print"><span class="ic"><i class="fa-solid fa-print"></i></span><span>Stundenzettel drucken<small>oder als PDF speichern</small></span></button>
                    <button type="button" class="zt-act" style="--c:#10b981" data-k="ts"><span class="ic"><i class="fa-solid fa-file-excel"></i></span><span>Stundenzettel aus Firmenvorlage<small>als Excel oder PDF</small></span></button></div></section>`;
        }

        // ---------- Abwesenheit ----------
        function absView() {
            const st = vacStats(vacYear), y = String(vacYear), today = iso(new Date()), pct = n => st.total > 0 ? Math.min(1, n / st.total) : 0, pt = pct(st.taken), vr = [], cnt = {}, ranges = [];
            st.dates.forEach(d => { const l = vr[vr.length - 1]; if (l && nextWork(l.to) === d) { l.to = d; l.n++; } else vr.push({ from: d, to: d, n: 1 }); });
            ABS_ORDER.forEach(t => { const ds = [...new Set(entries.filter(e => typeOf(e) === t && (e.date || '').startsWith(y)).map(e => e.date))].sort(); cnt[t] = ds.length; ds.forEach(d => { const l = ranges.find(r => r.t === t && nextWork(r.to) === d); if (l) { l.to = d; l.n++; } else ranges.push({ t, from: d, to: d, n: 1 }); }); });
            ranges.sort((a, b) => b.from.localeCompare(a.from));
            const span = r => `${gdShort(r.from)}${r.from !== r.to ? ' – ' + gdShort(r.to) : ''} · ${r.n} ${r.n === 1 ? 'Tag' : 'Tage'}`;
            main.innerHTML = `<div class="zt-abw">
                <section class="oa-card zt-vac"><h3><i class="fa-solid fa-umbrella-beach"></i>Urlaubskonto<span class="oa-sp"></span><button type="button" class="mx-ib" data-k="setvac" title="Anspruch und bereits genommene Tage" aria-label="Urlaubsanspruch und bereits genommene Tage einstellen"><i class="fa-solid fa-gear"></i></button><button type="button" class="mx-ib" data-k="yprev" aria-label="Vorjahr"><i class="fa-solid fa-chevron-left"></i></button><b class="zt-y">${y}</b><button type="button" class="mx-ib" data-k="ynext" aria-label="Nächstes Jahr"><i class="fa-solid fa-chevron-right"></i></button></h3>
                    <div class="zt-vr"><div class="zt-ring sm"><svg viewBox="0 0 150 150" aria-hidden="true">${grad(gid + 'v')}<circle class="trk" cx="75" cy="75" r="62"/><circle class="arc" cx="75" cy="75" r="62" stroke="#fde047" style="${arc(62, Math.min(1 - pt, pct(st.planned)), pt)}"/><circle class="arc" cx="75" cy="75" r="62" stroke="url(#${gid}v)" style="${arc(62, pt)}"/></svg>
                        <span class="mid"><b class="${st.left < 0 ? 'oa-neg' : st.left <= 3 ? 'zt-warn' : ''}">${fmtDays(st.left)}</b><small>Tage übrig</small></span></div>
                        <div class="zt-leg2"><div><i style="background:rgba(148,163,184,.5)"></i>Anspruch<b>${fmtDays(st.total - st.carry)}${st.carry ? ' + ' + fmtDays(st.carry) + ' Rest' : ''}</b></div><div><i style="background:#06b6d4"></i>Genommen<b>${fmtDays(st.taken)}${st.pre ? ` <small>(${fmtDays(st.pre)} vorher)</small>` : ''}</b></div><div><i style="background:#fde047"></i>Geplant<b>${st.planned}</b></div></div></div>
                    <div class="zt-vrs">${vr.length ? vr.map(r => `<div class="zt-vrow"><span class="d${r.to < today ? ' oa-mut' : ''}"><i class="fa-solid fa-umbrella-beach" style="color:${r.to < today ? '#64748b' : '#eab308'}"></i>${span(r)}</span><button type="button" class="mx-ib" data-vreq="${r.from}|${r.to}" title="Urlaubsantrag drucken" aria-label="Urlaubsantrag drucken"><i class="fa-solid fa-print"></i></button><button type="button" class="mx-ib bad" data-delr="vacation|${r.from}|${r.to}" title="Zeitraum löschen" aria-label="Zeitraum löschen"><i class="fa-solid fa-trash-can"></i></button></div>`).join('') : '<p class="oa-note">Noch kein Urlaub eingetragen.</p>'}</div>
                    <div class="zt-vb"><button type="button" class="btn pri" data-k="absv"><i class="fa-solid fa-plus"></i>Eintragen</button><button type="button" class="btn" data-k="vreq"><i class="fa-solid fa-file-pdf"></i>Antrag</button></div></section>
                <section class="oa-card zt-absc"><h3><i class="fa-solid fa-calendar-week"></i>Abwesenheiten ${y}<span class="oa-sp"></span><button type="button" class="btn pri" data-k="abs"><i class="fa-solid fa-plus"></i>Eintragen</button></h3>
                    <div class="zt-absk">${ABS.map(t => `<div style="--c:${TYPES[t][3]}"><small><i class="fa-solid ${ABS_ICON[t]}" style="color:${TYPES[t][2]}"></i>${TYPES[t][0]}</small><b>${cnt[t]}</b><small>${cnt[t] === 1 ? 'Tag' : 'Tage'}</small></div>`).join('')}</div>
                    <div class="zt-absl">${ranges.length ? ranges.map(r => { const T = TYPES[r.t], past = r.to < today; return `<div class="zt-vrow"><span class="d${past ? ' oa-mut' : ''}"><i class="fa-solid ${ABS_ICON[r.t]}" style="color:${past ? '#64748b' : T[2]}"></i>${span(r)}</span><span class="oa-tag" style="color:${T[2]};background:rgba(${T[3]},.15)">${T[0]}</span><button type="button" class="mx-ib bad" data-delr="${r.t}|${r.from}|${r.to}" title="Zeitraum löschen" aria-label="Zeitraum löschen"><i class="fa-solid fa-trash-can"></i></button></div>`; }).join('')
                        : `<p class="oa-empty"><i class="fa-solid fa-calendar-check"></i>Keine Abwesenheiten in ${y}.</p>`}</div></section></div>`;
        }

        // ---------- Stempeln ----------
        async function toggle() {
            if (busy) return; busy = true; const b = main.querySelector('.zt-tg'); if (b) b.disabled = true;
            await run(async () => {
                const s = startOf();
                if (s) { const end = new Date(), total = Math.max(0, Math.round((end - s) / 60000)), pause = Math.min(total, total >= W().after * 60 ? livePause() : 0);
                    await db.collection('worktime').add({ type: 'work', date: iso(s), start: fmtT(s), end: fmtT(end), pauseMinutes: pause, netMinutes: total - pause, note: 'Live erfasst', owner: U.email, createdAt: TS() });
                    await db.collection('active_work').doc(U.uid).delete(); log('Ausgestempelt', { netMinutes: total - pause, pause }); }
                else { const start = new Date(), v = ($('.zt-st') || {}).value; if (v) { const [h, m] = v.split(':').map(Number); start.setHours(h, m, 0, 0); } if (start > new Date()) start.setTime(Date.now());
                    await db.collection('active_work').doc(U.uid).set({ startTime: firebase.firestore.Timestamp.fromDate(start), pauseMinutes: W().pause, owner: U.email }); stVal = ''; log('Eingestempelt', { start: fmtT(start) }); }
            });
            busy = false; const b2 = main.querySelector('.zt-tg'); if (b2) b2.disabled = false;
        }
        const saveLivePause = () => { if (active) db.collection('active_work').doc(U.uid).update({ pauseMinutes: livePause() }).catch(() => {}); };
        function setLivePause(v) { const i = main.querySelector('.zt-lp'); if (i) i.value = v; if (active) { active.pauseMinutes = v; liveParts(); saveLivePause(); } }

        // ---------- Erfassen, Bearbeiten, Abwesenheit ----------
        function editWork(id, date) {
            const e = id ? entries.find(w => w.id === id) : null; if (e && typeOf(e) !== 'work') return toast(root, 'Abwesenheiten änderst du im Kalender (Klick auf den Tag) oder unter „Abwesenheit“.');
            const m = modal(root, `<form><h3><i class="fa-solid fa-business-time"></i>${e ? 'Arbeitszeit bearbeiten' : 'Arbeitszeit erfassen'}</h3><p class="oa-note zt-mt">Beginn, Ende und Pause, die Nettozeit wird berechnet.</p><div class="oa-form">
                <label class="oa-f w">Datum<input class="oa-in" type="date" name="date" value="${e ? e.date : date || iso(new Date())}" required></label>
                <label class="oa-f">Start<input class="oa-in" type="time" name="start" value="${e ? e.start || '08:00' : '08:00'}" required></label><label class="oa-f">Ende<input class="oa-in" type="time" name="end" value="${e ? e.end || '17:00' : '17:00'}" required></label>
                <div class="oa-f w"><span>Pause (Minuten)</span><span class="zt-pq"><input class="oa-in" type="number" min="0" max="600" name="pause" value="${e ? pauseOf(e) : W().pause}" aria-label="Pause in Minuten">${[0, 30, 45, 60].map(v => `<button type="button" class="oa-chip" data-p="${v}">${v}</button>`).join('')}</span></div>
                <div class="w zt-info zt-net"></div>
                <label class="oa-f w">Tätigkeit / Projekt<input class="oa-in" name="note" maxlength="200" value="${esc(e ? e.note || '' : '')}"></label></div>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
            const fm = m.box.querySelector('form'), upd = () => { m.box.querySelector('.zt-net').innerHTML = `Netto-Arbeitszeit: <b>${hs(netOf(fm.start.value, fm.end.value, +fm.pause.value || 0))}</b>`; };
            fm.addEventListener('input', upd); upd();
            fm.addEventListener('click', ev => { const c = ev.target.closest('[data-p]'); if (c) { fm.pause.value = c.dataset.p; upd(); } });
            fm.addEventListener('submit', ev => { ev.preventDefault(); const p = Math.max(0, parseInt(fm.pause.value || 0, 10)), d = { type: 'work', date: fm.date.value, start: fm.start.value, end: fm.end.value, pauseMinutes: p, netMinutes: netOf(fm.start.value, fm.end.value, p), note: fm.note.value.trim() };
                run(async () => { if (e) await db.collection('worktime').doc(e.id).update({ ...d, updatedAt: TS() }); else await db.collection('worktime').add({ ...d, owner: U.email, createdAt: TS() }); m.close(); log(e ? 'Arbeitszeit bearbeitet' : 'Arbeitszeit manuell erfasst', { date: d.date, netMinutes: d.netMinutes }); }); });
        }
        async function del(id) { if (await uiConfirm('Diesen Eintrag wirklich löschen?', { danger: true, ok: 'Löschen' })) run(async () => { await db.collection('worktime').doc(id).delete(); log('Arbeitszeit gelöscht', { id }); }); }
        async function delRange(t, a, b) {
            const list = entries.filter(e => typeOf(e) === t && e.date >= a && e.date <= b);
            if (!list.length || !(await uiConfirm(`${TYPES[t][0]} vom ${gdShort(a)} bis ${gdShort(b)} (${list.length} ${list.length === 1 ? 'Eintrag' : 'Einträge'}) löschen?`, { danger: true, ok: 'Löschen' }))) return;
            run(async () => { const bt = db.batch(); list.forEach(e => bt.delete(db.collection('worktime').doc(e.id))); await bt.commit(); log(t === 'vacation' ? 'Urlaub gelöscht' : 'Abwesenheit gelöscht', { type: t, von: a, bis: b }); });
        }
        function absence(type, from) {
            const t0 = from || iso(new Date());
            const m = modal(root, `<form><h3><i class="fa-solid fa-umbrella-beach"></i>Abwesenheit eintragen</h3><p class="oa-note zt-mt">Für jeden Arbeitstag im Zeitraum wird ein Eintrag angelegt. Wochenenden und Feiertage (${esc(regionName())}) werden übersprungen.</p><div class="oa-form">
                <label class="oa-f w">Art<select class="oa-in" name="type"><option value="vacation">Urlaub (Tagessoll gutgeschrieben)</option><option value="sick">Krank (Tagessoll gutgeschrieben)</option><option value="flex">Überstundenabbau (0 Std, Soll bleibt)</option></select></label>
                <label class="oa-f">Von<input class="oa-in" type="date" name="from" value="${t0}" required></label><label class="oa-f">Bis<input class="oa-in" type="date" name="to" value="${t0}" required></label>
                <label class="oa-f w">Notiz (optional)<input class="oa-in" name="note" maxlength="200"></label><div class="w zt-info zt-absinfo"></div></div>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Eintragen</button></div></form>`);
            const fm = m.box.querySelector('form'); fm.type.value = type || 'vacation';
            const days = () => { const out = []; for (const d = pD(fm.from.value), e = pD(fm.to.value); d <= e && out.length < 62; d.setDate(d.getDate() + 1)) if (isWork(d)) out.push(iso(d)); return out; };
            const info = ev => {
                if (ev && ev.target === fm.from && fm.to.value < fm.from.value) fm.to.value = fm.from.value;
                const ok = fm.from.value && fm.to.value && fm.to.value >= fm.from.value, n = ok ? days().length : 0, box = m.box.querySelector('.zt-absinfo');
                if (!ok) { box.textContent = 'Das Enddatum liegt vor dem Startdatum.'; return; }
                let h = `<b>${n} Arbeitstag${n === 1 ? '' : 'e'}</b> (Wochenenden und Feiertage zählen nicht)`;
                if (fm.type.value === 'vacation' && n) { const y = +fm.from.value.slice(0, 4), st = vacStats(y), have = new Set(entries.filter(w => typeOf(w) === 'vacation').map(w => w.date)), nn = days().filter(d => d.startsWith(String(y)) && !have.has(d)).length, after = st.left - nn; h += ` · Resturlaub ${y}: nachher <b class="${after < 0 ? 'oa-neg' : ''}">${fmtDays(after)}</b>`; }
                box.innerHTML = h;
            };
            fm.addEventListener('input', info); fm.addEventListener('change', info); info();
            fm.addEventListener('submit', async ev => {
                ev.preventDefault(); const t = fm.type.value;
                if (fm.to.value < fm.from.value) return toast(root, 'Das Enddatum liegt vor dem Startdatum.', true);
                const all = days(); if (!all.length) return toast(root, 'Im Zeitraum liegt kein Arbeitstag (Wochenende oder Feiertag).', true);
                const have = new Set(entries.filter(w => typeOf(w) === t).map(w => w.date)), todo = all.filter(d => !have.has(d));
                if (!todo.length) return toast(root, 'Für diesen Zeitraum gibt es diese Abwesenheit schon.', true);
                if (t === 'vacation') { const by = {}; todo.forEach(d => { by[d.slice(0, 4)] = (by[d.slice(0, 4)] || 0) + 1; }); for (const [y, n] of Object.entries(by)) { const st = vacStats(+y); if (st.left - n < 0 && !(await uiConfirm(`Mit diesen ${n} Tagen überschreitest du deinen Urlaubsanspruch ${y} um ${fmtDays(n - Math.max(0, st.left))} Tage. Trotzdem eintragen?`))) return; } }
                run(async () => { const b = db.batch(); todo.forEach(date => b.set(db.collection('worktime').doc(), { type: t, date, start: '', end: '', pauseMinutes: 0, netMinutes: t === 'flex' ? 0 : dayMinOf(date), note: fm.note.value.trim() || TYPES[t][0], owner: U.email, createdAt: TS() })); await b.commit(); m.close(); log('Abwesenheit eingetragen', { type: t, tage: todo.length }); });
            });
        }
        async function setDay(k, t) {
            const old = entries.filter(w => w.date === k && typeOf(w) !== 'work'); if (!t && !old.length) return;
            if (t === 'vacation' && !old.some(o => typeOf(o) === 'vacation')) { const st = vacStats(+k.slice(0, 4)); if (st.left - 1 < 0 && !(await uiConfirm(`Damit überschreitest du deinen Urlaubsanspruch ${k.slice(0, 4)}. Trotzdem eintragen?`))) return; }
            run(async () => { const b = db.batch(); old.forEach(o => b.delete(db.collection('worktime').doc(o.id))); if (t) b.set(db.collection('worktime').doc(), { type: t, date: k, start: '', end: '', pauseMinutes: 0, netMinutes: t === 'flex' ? 0 : dayMinOf(k), note: TYPES[t][0], owner: U.email, createdAt: TS() }); await b.commit(); log(t ? 'Abwesenheit im Kalender gesetzt' : 'Abwesenheit im Kalender entfernt', t ? { date: k, type: t } : { date: k }); });
        }

        // ---------- Überstundenkonto: Monat abschließen, Startstand ----------
        async function saveWork(patch, local) {
            const up = {}; Object.entries(patch).forEach(([k, v]) => { up['userPrefs.work.' + k] = v; });
            await db.collection('users').doc(U.uid).update(up); U.userPrefs = U.userPrefs || {}; const w = { ...(U.userPrefs.work || {}) }; local(w); U.userPrefs.work = w; render();
        }
        function closeMonth(m0) {
            const ac = account(), cur = iso(new Date()).slice(0, 7); if (!ac.months.length) return toast(root, 'Noch kein Monat zum Abschließen. Trag zuerst einen Startstand ein oder erfasse Zeiten.', true);
            const past = ac.open.filter(m => m < cur), sel0 = m0 || past[0] || (ac.open.includes(cur) ? cur : ac.months[ac.months.length - 1].ym);
            const mo = modal(root, `<form><h3><i class="fa-solid fa-calendar-check"></i>Monat abschließen</h3><p class="oa-note zt-mt">Trag ein, wie viele Stunden dir für den Monat ausgezahlt werden. Erst mit dem Abschluss ändert sich dein Überstundenkonto.</p>
                <div class="oa-form"><label class="oa-f w">Monat<select class="oa-in" name="m">${ac.months.slice().reverse().map(x => `<option value="${x.ym}"${x.ym === sel0 ? ' selected' : ''}>${monthLabel(x.ym)}${x.paid !== null ? ' · abgeschlossen' : x.ym === cur ? ' · läuft noch' : ' · offen'}</option>`).join('')}</select></label>
                <div class="w zt-cls"></div><p class="w oa-note zt-cln"></p>
                <label class="oa-f">Ausgezahlte Stunden<input class="oa-in" type="number" min="0" max="999" step="1" name="h" required></label><label class="oa-f">Minuten<input class="oa-in" type="number" min="0" max="59" step="1" name="mi"></label>
                <div class="w oa-chips"><button type="button" class="oa-chip" data-set="soll">wie Soll</button><button type="button" class="oa-chip" data-set="ist">wie gearbeitet</button></div><div class="w zt-info zt-ci"></div></div>
                <div class="oa-acts"><button type="button" class="btn bad zt-undo" hidden>Abschluss aufheben</button><span class="oa-sp"></span><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri zt-save">Abschließen</button></div></form>`);
            const fm = mo.box.querySelector('form'), val = () => Math.max(0, parseInt(fm.h.value, 10) || 0) * 60 + Math.min(59, Math.max(0, parseInt(fm.mi.value, 10) || 0)), set = v => { v = Math.max(0, Math.round(v)); fm.h.value = Math.floor(v / 60); fm.mi.value = v % 60; prev(); };
            const prev = () => { const m = fm.m.value, before = account({ skip: m }).min, d = istOf(m) - val(), after = before + d; mo.box.querySelector('.zt-ci').innerHTML = `Überstundenkonto: <b class="${tone(before)}">${sg(before)} Std</b> wird zu <b class="${tone(after)}">${sg(after)} Std</b> <span class="oa-mut">(${d ? sg(d) + ' Std' : 'keine Änderung'})</span>`; };
            const fill = () => {
                const m = fm.m.value, paid = paidOf(m), ist = istOf(m), soll = sollMin(`${m}-01`, monthEnd(m)), today = iso(new Date());
                const nh = [...CAL.holidays(+m.slice(0, 4), region())].filter(d => d.startsWith(m) && pD(d).getDay() % 6 !== 0).length;
                mo.box.querySelector('.zt-cls').innerHTML = `<div><span>Gearbeitet</span><b>${hm(ist)}</b></div><div><span>Soll</span><b>${hm(soll)}</b></div><div><span>Feiertage</span><b>${nh}</b></div>`;
                mo.box.querySelector('.zt-cln').textContent = 'Gearbeitet zählt Arbeitszeit, Urlaub und Krankheit, Feiertage nicht.' + (m === today.slice(0, 7) && today < monthEnd(m) ? ' Der Monat läuft noch: Zeiten, die du danach einträgst, verändern das Konto weiterhin.' : '');
                const last = Object.keys(closings()).filter(k => k < m && paidOf(k) !== null).sort().pop(); set(paid !== null ? paid : last ? paidOf(last) : soll);
                mo.box.querySelector('.zt-undo').hidden = paid === null; mo.box.querySelector('.zt-save').textContent = paid === null ? 'Abschließen' : 'Speichern';
            };
            fm.m.addEventListener('change', fill); fm.h.addEventListener('input', prev); fm.mi.addEventListener('input', prev); fill(); setTimeout(() => fm.h.select(), 80);
            mo.box.addEventListener('click', async ev => {
                const s = ev.target.closest('[data-set]'); if (s) { const m = fm.m.value; set(s.dataset.set === 'soll' ? sollMin(`${m}-01`, monthEnd(m)) : istOf(m)); }
                if (ev.target.closest('.zt-undo')) { const m = fm.m.value; if (!(await uiConfirm(`Abschluss für ${monthLabel(m)} aufheben? Das Konto rechnet den Monat dann nicht mehr mit.`, { danger: true, ok: 'Aufheben' }))) return;
                    run(async () => { await saveWork({ ['closings.' + m]: firebase.firestore.FieldValue.delete() }, w => { const c = { ...(w.closings || {}) }; delete c[m]; w.closings = c; }); mo.close(); log('Monatsabschluss aufgehoben', { monat: m }); }); }
            });
            fm.addEventListener('submit', ev => { ev.preventDefault(); const m = fm.m.value; if (!/^\d{4}-\d{2}$/.test(m)) return; const d = { paid: val(), at: new Date().toISOString() };
                run(async () => { await saveWork({ ['closings.' + m]: d }, w => { w.closings = { ...(w.closings || {}), [m]: d }; }); mo.close(); toast(root, monthLabel(m) + ' abgeschlossen'); log('Monat abgeschlossen', { monat: m, ausgezahlt: d.paid }); }); });
        }
        function startStand() {
            const ot = otOf(), cur = iso(new Date()).slice(0, 7), base = ot ? ot.min : account().min, months = [], sel = ot ? ot.upto.slice(0, 7) : addMon(cur, -1); let sign = base < 0 ? -1 : 1;
            for (let i = 0; i < 36; i++) months.push(addMon(cur, -i)); if (!months.includes(sel)) months.push(sel);
            const mo = modal(root, `<form><h3><i class="fa-solid fa-scale-balanced"></i>Startstand Überstundenkonto</h3><p class="oa-note zt-mt">Trag deinen Stand nach der letzten Abrechnung ein, z. B. 50:30 Std nach Oktober. Danach ändert sich das Konto nur, wenn du einen Monat abschließt.</p><div class="oa-form">
                <div class="oa-f w"><span>Stand</span><div class="zt-sign"><button type="button" data-s="1">+ Plus</button><button type="button" data-s="-1">− Minus</button></div></div>
                <label class="oa-f">Stunden<input class="oa-in" type="number" min="0" max="9999" step="1" name="h" required value="${Math.floor(Math.abs(base) / 60)}"></label><label class="oa-f">Minuten<input class="oa-in" type="number" min="0" max="59" step="1" name="mi" value="${Math.abs(base) % 60}"></label>
                <label class="oa-f w">Stand nach Abschluss von<select class="oa-in" name="m" required>${months.map(m => `<option value="${m}"${m === sel ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')}</select></label><div class="w zt-info zt-oti"></div></div>
                <div class="oa-acts">${ot ? '<button type="button" class="btn bad zt-rot">Zurücksetzen</button>' : ''}<span class="oa-sp"></span><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = mo.box.querySelector('form'), val = () => sign * (Math.max(0, parseInt(fm.h.value, 10) || 0) * 60 + Math.min(59, Math.max(0, parseInt(fm.mi.value, 10) || 0)));
            const prev = () => { const m = fm.m.value, tot = account({ ot: { min: val(), upto: monthEnd(m) } }).min; mo.box.querySelector('.zt-oti').innerHTML = `Ab ${monthLabel(addMon(m, 1))} zählt jeder Monatsabschluss. Kontostand mit deinen bisherigen Abschlüssen: <b class="${tone(tot)}">${sg(tot)} Std</b>`; };
            const setSign = v => { sign = v; fm.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === v)); prev(); };
            fm.addEventListener('click', ev => { const b = ev.target.closest('[data-s]'); if (b) setSign(+b.dataset.s); });
            fm.addEventListener('input', prev); fm.addEventListener('change', prev); setSign(sign); setTimeout(() => fm.h.select(), 80);
            fm.addEventListener('submit', ev => { ev.preventDefault(); if (!/^\d{4}-\d{2}$/.test(fm.m.value)) return toast(root, 'Bitte einen Monat wählen.', true); const o = { min: val(), upto: monthEnd(fm.m.value) };
                run(async () => { await saveWork({ ot: o }, w => { w.ot = o; }); mo.close(); log('Überstundenkonto: Startstand gespeichert', o); }); });
            const r = mo.box.querySelector('.zt-rot'); if (r) r.addEventListener('click', async () => { if (!(await uiConfirm('Startstand entfernen? Das Konto zählt dann nur noch deine Monatsabschlüsse ab deinem ersten Eintrag.', { danger: true, ok: 'Entfernen' }))) return;
                run(async () => { await saveWork({ ot: firebase.firestore.FieldValue.delete() }, w => { delete w.ot; }); mo.close(); log('Überstundenkonto: Startstand entfernt'); }); });
        }

        // ---------- Einstellungen (gelten genauso im Dashboard) ----------
        function settings(focus) {
            const w = W(), cy = new Date().getFullYear(), days = [0, 1, 2, 3, 4, 5, 6].map(d => CAL.workBase(w, d) / 60);
            const mo = modal(root, `<form><h3><i class="fa-solid fa-gear"></i>Pause &amp; Sollzeit</h3><p class="oa-note zt-mt">Diese Werte gelten für alle Berechnungen, auch im Dashboard.</p><div class="oa-form">
                <div class="oa-f w"><span>Standard-Pause pro Tag (Minuten)</span><span class="zt-pq"><input class="oa-in" type="number" min="0" name="pause" required value="${w.pause}" aria-label="Standard-Pause pro Tag in Minuten">${[0, 30, 45, 60].map(v => `<button type="button" class="oa-chip" data-sp="${v}">${v}</button>`).join('')}</span></div>
                <label class="oa-f w">Pause erst abziehen ab Arbeitsdauer von (Stunden)<input class="oa-in" type="number" min="0" step="0.25" name="after" required value="${w.after}"><span class="zt-hint2">Bei kürzeren Tagen wird beim Ausstempeln keine Pause abgezogen. 0 = immer abziehen.</span></label>
                <div class="oa-f w"><span>Sollstunden pro Wochentag</span><div class="zt-wdg">${WDO.map(d => `<label class="${days[d] > 0 ? '' : 'off'}">${WD[d]}<input class="oa-in" type="number" min="0" max="24" step="0.25" data-d="${d}" value="${+days[d] || 0}" aria-label="Sollstunden ${WD[d]}"></label>`).join('')}</div>
                    <span class="zt-dsum"><span class="zt-hint2 zt-ds"></span><span class="oa-sp"></span><button type="button" class="oa-chip" data-wd="5x8">Mo–Fr 8 Std</button><button type="button" class="oa-chip" data-wd="4x8">Mo–Do 8 Std</button><button type="button" class="oa-chip" data-wd="3x7">Mo, Mi, Fr 7 Std</button></span>
                    <span class="zt-hint2">Tage mit 0 Stunden sind frei (kein Soll, Urlaub zählt dort nicht).</span></div>
                <label class="oa-f w">Bundesland (Feiertage)<select class="oa-in" name="region">${CAL.REGIONS.map(([k, n]) => `<option value="${k}"${region() === k ? ' selected' : ''}>${n}</option>`).join('')}</select><span class="zt-hint2">Gilt auch für den Kalender.</span></label>
                <label class="oa-f">Urlaubsanspruch pro Jahr (Tage)<input class="oa-in" type="number" min="0" step="0.5" name="vac" required value="${w.vacation}"></label><label class="oa-f">Resturlaub Vorjahr (Tage)<input class="oa-in" type="number" min="0" step="0.5" name="carry" required value="${w.carryYear === cy ? w.carry : 0}"></label>
                <label class="oa-f w">Davon ${cy} schon genommen, aber nicht eingetragen (Tage)<input class="oa-in" type="number" min="0" step="0.5" name="pre" value="${(w.vacPre || {})[cy] || 0}"><span class="zt-hint2">Zum Beispiel, wenn du im Juni anfängst und vorher schon 4 Tage Urlaub hattest. Diese Tage zählen als genommen.</span></label></div>
                <p class="oa-note">Der Resturlaub gilt nur für das laufende Jahr und muss jedes Jahr neu eingetragen werden. Die Pause für den aktuellen Tag änderst du beim Arbeiten direkt an der Stempeluhr.</p>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`, { w: 580 });
            const fm = mo.box.querySelector('form'), ins = () => [...fm.querySelectorAll('[data-d]')];
            const read = () => { const a = [0, 0, 0, 0, 0, 0, 0]; ins().forEach(i => { a[+i.dataset.d] = Math.max(0, Math.min(24, Math.round((+i.value || 0) * 4) / 4)); }); return a; };
            const sum = () => { const a = read(), n = a.filter(x => x > 0).length, t = a.reduce((x, y) => x + y, 0); fm.querySelector('.zt-ds').textContent = `${n} Arbeitstag${n === 1 ? '' : 'e'} · ${String(t).replace('.', ',')} Std pro Woche`; ins().forEach(i => i.parentNode.classList.toggle('off', !(+i.value > 0))); };
            fm.addEventListener('input', sum); sum();
            fm.addEventListener('click', ev => {
                const p = ev.target.closest('[data-sp]'); if (p) fm.pause.value = p.dataset.sp;
                const b = ev.target.closest('[data-wd]'); if (b) { const [n, h] = b.dataset.wd.split('x').map(Number), a = [0, 0, 0, 0, 0, 0, 0]; (n === 3 ? [1, 3, 5] : WDO.slice(0, n)).forEach(d => { a[d] = h; }); ins().forEach(i => { i.value = a[+i.dataset.d]; }); sum(); }
            });
            if (focus === 'vac') setTimeout(() => fm.vac.focus(), 80);
            fm.addEventListener('submit', ev => { ev.preventDefault(); const a = read(), old = (U.userPrefs || {}).work || {};
                const work = { ...old, pause: Math.max(0, +fm.pause.value), after: Math.max(0, +fm.after.value), days: a, weekly: a.reduce((x, y) => x + y, 0), vacation: Math.max(0, +fm.vac.value), carry: Math.max(0, +fm.carry.value), carryYear: cy, vacPre: { ...(old.vacPre || {}), [cy]: Math.max(0, +fm.pre.value || 0) } };
                const calP = { ...CAL.prefs(U), ...((U.userPrefs || {}).cal || {}), region: fm.region.value };
                run(async () => { await db.collection('users').doc(U.uid).update({ 'userPrefs.work': work, 'userPrefs.cal': calP }); U.userPrefs = { ...(U.userPrefs || {}), work, cal: calP }; mo.close(); weekSig = ''; render(); log('Zeiterfassung: Einstellungen geändert', work); }); });
        }

        // ---------- Urlaubsantrag ----------
        function vacReq(from, to) {
            const t0 = iso(new Date());
            const mo = modal(root, `<form><h3><i class="fa-solid fa-file-pdf"></i>Urlaubsantrag</h3><p class="oa-note zt-mt">Das Formular öffnet sich zum Drucken. Im Druckdialog kannst du „Als PDF speichern“ wählen.</p><div class="oa-form">
                <label class="oa-f">Von<input class="oa-in" type="date" name="from" required value="${from || t0}"></label><label class="oa-f">Bis (einschließlich)<input class="oa-in" type="date" name="to" required value="${to || from || t0}"></label>
                <div class="w zt-info zt-vri"></div>
                <label class="oa-f w">Art des Urlaubs<select class="oa-in" name="type"><option>Erholungsurlaub</option><option>Sonderurlaub</option><option>Unbezahlter Urlaub</option></select></label>
                <label class="oa-f">Abteilung / Personal-Nr. (optional)<input class="oa-in" name="dept" value="${esc(lsGet('vr_dept'))}"></label><label class="oa-f">An (Vorgesetzte/r, Arbeitgeber)<input class="oa-in" name="boss" placeholder="z. B. Frau Müller" value="${esc(lsGet('vr_boss'))}"></label>
                <label class="oa-f w">Vertretung (optional)<input class="oa-in" name="sub"></label>
                <label class="oa-f w">Erreichbar unter (optional)<input class="oa-in" name="contact" placeholder="Telefon / E-Mail während des Urlaubs"></label>
                <label class="oa-f w">Bemerkung (optional)<input class="oa-in" name="note"></label>
                <label class="w zt-chk"><input type="checkbox" name="book" checked><span>Zeitraum gleichzeitig im Urlaubskonto als geplanten Urlaub vormerken <span class="oa-mut">(nur bei Erholungsurlaub)</span></span></label></div>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-print"></i>Antrag drucken / PDF</button></div></form>`, { w: 580 });
            const fm = mo.box.querySelector('form'), box = mo.box.querySelector('.zt-vri'), wrap = mo.box.querySelector('.zt-chk');
            const wdays = (a, b) => { const out = []; for (const d = pD(a), e = pD(b); d <= e && out.length < 400; d.setDate(d.getDate() + 1)) if (isWork(d)) out.push(iso(d)); return out; };
            const have = () => new Set(entries.filter(x => typeOf(x) === 'vacation').map(x => x.date));
            const upd = () => {
                const a = fm.from.value, b = fm.to.value; if (!a || !b || b < a) { box.textContent = 'Bitte einen gültigen Zeitraum wählen.'; return; }
                const days = wdays(a, b), year = +a.slice(0, 4), st = vacStats(year), hv = have(), inYear = days.filter(d => d.startsWith(String(year))), already = inYear.filter(d => hv.has(d)).length, before = st.left + already, after = before - inYear.length;
                box.innerHTML = days.length ? `<b>${days.length} Arbeitstage</b> · Resturlaub ${year}: vorher ${fmtDays(before)}, nachher <b class="${after < 0 ? 'oa-neg' : ''}">${fmtDays(after)}</b>${after < 0 ? ' (Anspruch überschritten)' : ''}` : 'Im Zeitraum liegt kein Arbeitstag (Wochenende oder Feiertag).';
                const bookable = fm.type.value === 'Erholungsurlaub' && days.some(d => !hv.has(d));
                if (bookable && fm.book.disabled) fm.book.checked = true; fm.book.disabled = !bookable; if (!bookable) fm.book.checked = false; wrap.classList.toggle('dim', !bookable);
            };
            fm.addEventListener('input', upd); fm.addEventListener('change', upd); upd();
            fm.addEventListener('submit', async ev => {
                ev.preventDefault(); const a = fm.from.value, b = fm.to.value;
                if (b < a) return toast(root, 'Das Enddatum liegt vor dem Startdatum.', true);
                const days = wdays(a, b); if (!days.length) return toast(root, 'Im Zeitraum liegt kein Arbeitstag.', true);
                const w = window.open('', '_blank'); if (!w) return toast(root, 'Das Druckfenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.', true);    // sofort öffnen, sonst blockiert der Browser
                const f = { type: fm.type.value, dept: fm.dept.value.trim(), boss: fm.boss.value.trim(), sub: fm.sub.value.trim(), contact: fm.contact.value.trim(), note: fm.note.value.trim() };
                lsSet('vr_dept', f.dept); lsSet('vr_boss', f.boss);
                const year = a.slice(0, 4), st = vacStats(+year), hv = have(), inYear = days.filter(d => d.startsWith(year)), already = inYear.filter(d => hv.has(d)).length;
                const k = { year, total: st.total, used: st.taken + st.planned - already, before: st.left + already, req: inYear.length }; let booked = 0;
                if (fm.book.checked && !fm.book.disabled) {
                    const nd = days.filter(d => !hv.has(d)), nIn = nd.filter(d => d.startsWith(year)).length;
                    if (st.left - nIn < 0 && !(await uiConfirm(`Mit diesen ${nIn} Tagen überschreitest du deinen Urlaubsanspruch ${year}. Trotzdem vormerken?`))) { w.close(); return; }
                    try { const bt = db.batch(); nd.forEach(date => bt.set(db.collection('worktime').doc(), { type: 'vacation', date, start: '', end: '', pauseMinutes: 0, netMinutes: dayMinOf(date), note: 'Urlaub', owner: U.email, createdAt: TS() })); await bt.commit(); booked = nd.length; }
                    catch (x) { w.close(); return toast(root, 'Fehler: ' + errMsg(x), true); }
                }
                printVacReq(w, a, b, days, f, k); mo.close(); log('Urlaubsantrag erstellt', { von: a, bis: b, tage: days.length, vorgemerkt: booked });
            });
        }
        function printVacReq(w, from, to, days, f, k) {
            const row = (a, b) => `<tr><th>${a}</th><td colspan="3">${b || '&nbsp;'}</td></tr>`, after = k.before - k.req;
            w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>Urlaubsantrag_${esc(U.name)}_${from}</title>
            <style>@page{size:A4;margin:16mm}body{font-family:system-ui,Arial,sans-serif;color:#0f172a;font-size:13px;line-height:1.45}h1{font-size:28px;margin:0 0 2px}.sub{color:#475569;margin-bottom:6px}
            h2{font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:#475569;margin:22px 0 6px;border-bottom:1px solid #cbd5e1;padding-bottom:3px}table{width:100%;border-collapse:collapse}
            th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left;vertical-align:top}th{background:#f1f5f9;width:23%;font-weight:600;font-size:12px}.num{text-align:right;font-variant-numeric:tabular-nums}
            .sig{display:flex;gap:40px;margin-top:48px}.sig div{flex:1;border-top:1px solid #0f172a;padding-top:4px;font-size:11px;color:#475569}.box{display:inline-block;width:13px;height:13px;border:1.5px solid #0f172a;margin:0 6px -2px 0}
            .line{border-bottom:1px solid #94a3b8;height:24px}small{color:#64748b}@media print{.noprint{display:none}}</style></head><body>
            <button class="noprint" onclick="window.print()" style="background:#0284c7;color:#fff;border:0;padding:8px 16px;border-radius:8px;font-weight:600;cursor:pointer;margin-bottom:14px">Drucken / Als PDF speichern</button>
            <h1>Urlaubsantrag</h1><div class="sub">${esc(f.type)}</div>
            <table><tr><th>Name</th><td>${esc(U.name)}</td><th>Abteilung / Personal-Nr.</th><td>${esc(f.dept) || '&nbsp;'}</td></tr>${row('An', esc(f.boss))}</table>
            <h2>Beantragter Urlaub</h2>
            <table><tr><th>Von</th><td>${longDate(from)}</td><th>Bis (einschließlich)</th><td>${longDate(to)}</td></tr>
            <tr><th>Arbeitstage</th><td><b>${days.length}</b><br><small>ohne Wochenenden und gesetzliche Feiertage (${esc(regionName())})</small></td><th>Erster Arbeitstag danach</th><td>${longDate(nextWork(to))}</td></tr>
            ${row('Vertretung', esc(f.sub))}${row('Erreichbar unter', esc(f.contact))}${row('Bemerkung', esc(f.note))}</table>
            <h2>Urlaubskonto ${k.year}</h2>
            <table><tr><th>Anspruch (inkl. Resturlaub Vorjahr)</th><td class="num">${fmtDays(k.total)} Tage</td><th>Bereits genommen / eingeplant</th><td class="num">${fmtDays(k.used)} Tage</td></tr>
            <tr><th>Resturlaub vor diesem Antrag</th><td class="num">${fmtDays(k.before)} Tage</td><th>Beantragt</th><td class="num">${k.req} Tage</td></tr>
            <tr><th>Resturlaub nach Genehmigung</th><td class="num" colspan="3"><b>${fmtDays(after)} Tage</b></td></tr></table>
            <div class="sig"><div>Ort, Datum</div><div>Unterschrift Antragsteller/in</div></div>
            <h2>Entscheidung des/der Vorgesetzten</h2>
            <p><span class="box"></span>genehmigt &nbsp;&nbsp;&nbsp; <span class="box"></span>abgelehnt &nbsp;&nbsp;&nbsp; <span class="box"></span>mit Änderung</p>
            <div class="line"></div><div class="line"></div>
            <div class="sig"><div>Ort, Datum</div><div>Unterschrift Vorgesetzte/r</div></div>
            <p style="margin-top:28px;color:#94a3b8;font-size:10px">Erstellt am ${new Date().toLocaleDateString('de-DE')} mit dem J.Mainz Dashboard</p></body></html>`);
            w.document.close();
        }

        // ---------- Export ----------
        function monthData() {
            const list = entries.filter(e => (e.date || '').startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date) || (a.start || '').localeCompare(b.start || ''));
            const last = monthEnd(ym), today = iso(new Date()), to = last < today ? last : today, ist = sumNet(list.filter(e => e.date <= to)), soll = sollMin(`${ym}-01`, to);
            return { m: ym, list, ist, soll, saldo: ist - soll, days: new Set(list.filter(e => typeOf(e) === 'work').map(e => e.date)).size };
        }
        function csv() {
            const { m, list, ist, soll, saldo, days } = monthData(); if (!list.length) return toast(root, 'Keine Einträge für den ausgewählten Monat vorhanden.', true);
            const now = new Date(), dec = n => (n / 60).toFixed(2).replace('.', ',');
            let c = `﻿ARBEITSZEITNACHWEIS / STUNDENZETTEL\r\nMitarbeiter:;${csvCell(U.name)}\r\nAbrechnungsmonat:;${monthLabel(m)}\r\nErstellt am:;${now.toLocaleDateString('de-DE')} um ${now.toLocaleTimeString('de-DE')} Uhr\r\n\r\n`;
            c += 'Wochentag;Datum;Beginn;Ende;Pause (Min);Netto-Arbeitszeit;Stunden (Dezimal);Art;Tätigkeit / Projekt\r\n';
            list.forEach(e => { const net = e.netMinutes || 0, t = typeOf(e); c += `${WD[pD(e.date).getDay()]};${gd(e.date)};${csvCell(e.start)};${csvCell(e.end)};${t === 'work' ? pauseOf(e) : ''};${Math.floor(net / 60)}:${p2(net % 60)};${dec(net)};${(TYPES[t] || TYPES.work)[0]};${csvCell(e.note)}\r\n`; });
            c += `\r\n;;;;ISTSTUNDEN;${hmX(ist)};${dec(ist)}\r\n;;;;SOLLSTUNDEN;${hmX(soll)};${dec(soll)}\r\n;;;;DIFFERENZ;${sgX(saldo)}\r\n;;;;ARBEITSTAGE;${days}\r\n\r\n\r\n`;
            c += 'Bestätigung der Arbeitszeiten:\r\n\r\n__________________________________;;;;__________________________________\r\nUnterschrift Arbeitnehmer;;;;Unterschrift Arbeitgeber\r\n';
            const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([c], { type: 'text/csv;charset=utf-8;' })), download: `Stundenzettel_${U.name.replace(/\s+/g, '_')}_${m}.csv` });
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); log('Stundenzettel als CSV exportiert', { monat: m });
        }
        function printSheet() {
            const { m, list, ist, soll, saldo, days } = monthData(); if (!list.length) return toast(root, 'Keine Einträge für den ausgewählten Monat vorhanden.', true);
            const rows = list.map(e => { const t = typeOf(e), T = TYPES[t] || TYPES.work, net = e.netMinutes || 0;
                return `<tr><td>${WD[pD(e.date).getDay()]}</td><td><b>${gd(e.date)}</b></td><td>${t === 'work' ? esc(e.start || '') : '—'}</td><td>${t === 'work' ? esc(e.end || '') : '—'}</td><td>${t === 'work' ? pauseOf(e) + ' Min' : '—'}</td><td><b>${hmX(net)}</b></td><td>${t !== 'work' ? '<i>' + T[0] + '</i> ' : ''}${esc(t === 'work' ? e.note || '' : (e.note !== T[0] ? e.note || '' : ''))}</td></tr>`; }).join('');
            const w = window.open('', '_blank'); if (!w) return toast(root, 'Das Druckfenster wurde blockiert. Bitte Pop-ups für diese Seite erlauben.', true);
            w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>Stundenzettel_${esc(U.name)}_${esc(m)}</title>
                <style>body{font-family:system-ui,sans-serif;color:#0f172a;padding:30px}h1{margin:0 0 4px;font-size:24px}.head{display:flex;justify-content:space-between;border-bottom:2px solid #0f172a;padding-bottom:15px;margin-bottom:25px;font-size:13px}
                table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:30px}th{background:#f1f5f9;padding:10px;text-align:left;border-bottom:2px solid #cbd5e1}td{padding:8px 10px;border-bottom:1px solid #e2e8f0}
                .sum{display:flex;justify-content:space-around;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:15px;margin-bottom:40px;text-align:center}.sum b{display:block;font-size:19px}.sum span{font-size:11px;text-transform:uppercase;color:#64748b}
                .sig{display:flex;justify-content:space-between;margin-top:60px;font-size:12px}.sig div{width:220px;border-top:1px solid #0f172a;padding-top:6px;text-align:center}@media print{button{display:none}body{padding:0}}</style></head><body>
                <button onclick="window.print()" style="background:#2563eb;color:#fff;border:0;padding:8px 16px;border-radius:8px;font-weight:600;cursor:pointer;margin-bottom:15px">Drucken / Als PDF speichern</button>
                <div class="head"><div><h1>MONATLICHER STUNDENZETTEL</h1><div style="color:#2563eb;font-weight:600">J.Mainz Dashboard &bull; Zeiterfassung</div></div>
                <div style="text-align:right"><div><b>Mitarbeiter:</b> ${esc(U.name)}</div><div><b>Abrechnungsmonat:</b> ${esc(monthLabel(m))}</div><div><b>Gedruckt am:</b> ${new Date().toLocaleDateString('de-DE')}</div></div></div>
                <div class="sum"><div><span>Ist</span><b>${hmX(ist)}</b></div><div><span>Soll</span><b>${hmX(soll)}</b></div><div><span>Differenz</span><b>${sgX(saldo)}</b></div><div><span>Arbeitstage</span><b>${days}</b></div></div>
                <table><thead><tr><th>Tag</th><th>Datum</th><th>Kommen</th><th>Gehen</th><th>Pause</th><th>Netto</th><th>Tätigkeit / Art</th></tr></thead><tbody>${rows}</tbody></table>
                <div class="sig"><div>Datum, Unterschrift Arbeitnehmer</div><div>Datum, Unterschrift Arbeitgeber</div></div></body></html>`);
            w.document.close(); log('Stundenzettel gedruckt', { monat: m });
        }
        function timesheet() {
            const mo = modal(root, `<h3><i class="fa-solid fa-file-excel"></i>Stundenzettel aus Firmenvorlage</h3><div id="ts-body" class="zt-ts"><p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p></div><div class="oa-acts"><button type="button" class="btn" data-close>Schließen</button></div>`, { w: 1100 });
            if (document.querySelectorAll('#ts-body').length > 1) { mo.close(); return toast(root, 'Der Stundenzettel ist schon in einem anderen Fenster offen.', true); }
            Timesheet.open({ db, user: U, entries: () => entries, holiday: k => CAL.holidays(+k.slice(0, 4), region()).has(k), isWorkday: k => CAL.workBase(W(), pD(k).getDay()) > 0, dayMin: k => dayMinOf(k), log: m => log('Stundenzettel erstellt', { monat: m }) });
        }

        // ---------- Bedienung ----------
        function popAct(b) {
            const key = popDay, a = b.dataset.pa; if (b.disabled) return; closePop(); if (a === 'close') return;
            if (a === 'edit') editWork(b.dataset.id); else if (a === 'add') editWork(null, key); else if (a === 'set') setDay(key, b.dataset.t); else if (a === 'clear') setDay(key, '');
        }
        body.addEventListener('click', ev => {
            const pa = ev.target.closest('.zt-pop [data-pa]'); if (pa) return popAct(pa);
            const t = ev.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; closePop(); return render(); }
            const f = ev.target.closest('[data-f]'); if (f) { filter = f.dataset.f; return render(); }
            const d = ev.target.closest('[data-day]'); if (d) return dayPop(d.dataset.day, d);
            const lp = ev.target.closest('[data-lp]'); if (lp) return setLivePause(+lp.dataset.lp);
            const ed = ev.target.closest('[data-edit]'); if (ed) return editWork(ed.dataset.edit); const dl = ev.target.closest('[data-del]'); if (dl) return del(dl.dataset.del);
            const vq = ev.target.closest('[data-vreq]'); if (vq) { const [a, b] = vq.dataset.vreq.split('|'); return vacReq(a, b); }
            const dr = ev.target.closest('[data-delr]'); if (dr) { const [ty, a, b] = dr.dataset.delr.split('|'); return delRange(ty, a, b); }
            const k = ev.target.closest('[data-k]'); if (!k) return; if (ZNEED[k.dataset.k] && !can(U, ZNEED[k.dataset.k])) return;
            const shift = n => { ym = addMon(ym, n); closePop(); render(); };
            ({ toggle, add: () => editWork(null), abs: () => absence(), absv: () => absence('vacation'), close: () => closeMonth(), ot: startStand, set: () => settings(), setvac: () => settings('vac'), vreq: () => vacReq(), csv, print: printSheet, ts: timesheet,
                mprev: () => shift(-1), mnext: () => shift(1), yprev: () => { vacYear--; render(); }, ynext: () => { vacYear++; render(); },
                more: () => { const r = k.getBoundingClientRect(); API.ctx(r.left - 200, r.bottom + 4, [['fa-file-pdf', 'Urlaubsantrag …', () => vacReq()], ['fa-file-excel', 'Stundenzettel (Firmenvorlage) …', timesheet], ['fa-print', `Stundenzettel drucken (${monthLabel(ym)})`, printSheet], ['fa-file-csv', `CSV-Export ${monthLabel(ym)}`, csv], null, ['fa-gear', 'Pause & Sollzeit …', () => settings()]]); } }[k.dataset.k] || (() => {}))();
        });
        body.addEventListener('contextmenu', ev => {
            const d = ev.target.closest('[data-day]'); if (d) { ev.preventDefault(); return dayPop(d.dataset.day, d, true); }
            const r = ev.target.closest('tr[data-id]'); if (r) { ev.preventDefault(); const e = entries.find(x => x.id === r.dataset.id); API.ctx(ev.clientX, ev.clientY, [e && typeOf(e) === 'work' && ['fa-pen-to-square', 'Bearbeiten', () => editWork(r.dataset.id)], ['fa-trash-can', 'Löschen', () => del(r.dataset.id)]]); }
        });
        body.addEventListener('input', ev => {
            if (ev.target.closest('.zt-lp') && active) { active.pauseMinutes = Math.max(0, parseInt(ev.target.value, 10) || 0); liveParts(); }
            if (ev.target.closest('.zt-st')) stVal = ev.target.value;
        });
        body.addEventListener('change', ev => { if (ev.target.closest('.zt-lp')) saveLivePause(); });
        root.addEventListener('pointerdown', ev => { if (popDay && !ev.target.closest('.zt-pop, [data-day]')) closePop(); });
        root.addEventListener('keydown', ev => { if (ev.key === 'Escape' && popDay) { ev.stopPropagation(); closePop(); } });
        main.addEventListener('scroll', () => { if (popDay) closePop(); }, { passive: true });

        const off1 = db.collection('worktime').where('owner', '==', U.email).onSnapshot(s => { entries = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, x => toast(root, errMsg(x), true));
        const off2 = db.collection('active_work').doc(U.uid).onSnapshot(d => {
            const x = d.exists ? d.data() : null, s = x && x.startTime;
            active = s ? { ...x, startTime: typeof s.toDate === 'function' ? s : { toDate: () => new Date((s.seconds || 0) * 1000) } } : null;
            if (tab === 'ov') render();
        }, () => {});
        // Uhr: jede Sekunde; Ring, Prognose und Woche jede halbe Minute; neuer Tag: alles neu
        const iv = setInterval(() => {
            if (!win.el.isConnected) return clearInterval(iv);
            const now = new Date(), mk = iso(now) + ' ' + fmtT(now);
            if (lastMin && mk.slice(0, 10) !== lastMin.slice(0, 10)) { lastMin = mk; return render(); }
            if (mk !== lastMin) { lastMin = mk; headDate(); }
            if (tab !== 'ov' || !startOf()) return;
            const l = main.querySelector('.zt-live'); if (l) l.textContent = clock();
            if (++tickN % 30 === 0) liveParts();
        }, 1000);
        win.onClose = () => { off1(); off2(); clearInterval(iv); };
        render();
    }
    JMOS_LAZY.register('zeiterfassung', { ui, init(api, user) { API = api; U = user; } });
})();
