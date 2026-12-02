// OS/app-finanzen.js – Finanzen als eigene OS-App: Übersicht, Buchungen, Fixkosten, Sparziele & Schulden, Rechnungen, Lohnabrechnungen.
// Gleiche Daten wie im Dashboard (finance_transactions, fixed_costs, finance_goals, finance_debts, invoices, payslips, finance_settings).
(function () {
    'use strict';
    const { esc, modal, toast, errMsg, iso } = OAK;
    const TS = () => firebase.firestore.FieldValue.serverTimestamp(), DEL = () => firebase.firestore.FieldValue.delete();
    const eur = n => (Number(n) || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    const sgn = n => (n > 0 ? '+' : '') + eur(n), tone = n => n > 0 ? 'oa-pos' : n < 0 ? 'oa-neg' : '';
    const SAVE = 'Sparen / Rücklagen', DEBT = 'Schulden / Rückzahlungen';
    const CAT_IN = ['Einnahmen', 'Sonstige Einnahmen'], CAT_OUT = ['Wohnen', 'Versicherungen', 'Abos', 'Gesundheit', 'Auto', 'Lebensmittel', 'Freizeit', 'Gastro', SAVE, DEBT, 'Sonstiges'], CATS = [...CAT_IN, ...CAT_OUT];
    const CATM = { 'Einnahmen': ['#facc15', 'fa-coins'], 'Sonstige Einnahmen': ['#a3e635', 'fa-hand-holding-dollar'], 'Wohnen': ['#818cf8', 'fa-house'], 'Versicherungen': ['#22d3ee', 'fa-shield-halved'], 'Abos': ['#c084fc', 'fa-film'], 'Gesundheit': ['#f87171', 'fa-heart-pulse'], 'Auto': ['#fb923c', 'fa-car'],
        'Lebensmittel': ['#34d399', 'fa-cart-shopping'], 'Freizeit': ['#f472b6', 'fa-gamepad'], 'Gastro': ['#fbbf24', 'fa-utensils'], [SAVE]: ['#2dd4bf', 'fa-piggy-bank'], [DEBT]: ['#fb7185', 'fa-hand-holding-dollar'], 'Sonstiges': ['#94a3b8', 'fa-wallet'] };
    const catM = c => CATM[c] || CATM.Sonstiges;
    const OLD = { 'Supermarkt': 'Lebensmittel', 'Gehalt': 'Einnahmen', 'Miete / Wohnen': 'Wohnen', 'Tanken / Auto': 'Auto', 'Freizeit / Abo': 'Freizeit', 'Versicherung': 'Versicherungen' };
    const normCat = (c, amt) => { c = OLD[c] || c || ''; if (amt > 0 && !CAT_IN.includes(c)) return c === 'Sonstiges' || !CATS.includes(c) ? 'Sonstige Einnahmen' : c; return CATS.includes(c) ? c : 'Sonstiges'; };
    const INT = { 1: 'monatlich', 3: 'vierteljährlich', 6: 'halbjährlich', 12: 'jährlich' };
    const RULES = [['Einnahmen', ['gehalt', 'lohn', 'bezüge', 'bezuege', 'rente']], ['Lebensmittel', ['rewe', 'edeka', 'aldi', 'lidl', 'kaufland', 'penny', 'netto', 'dm-drogerie', 'rossmann', 'bäckerei', 'baeckerei']], ['Wohnen', ['miete', 'wohnen', 'nebenkosten', 'stadtwerke', 'strom', 'telekom', 'vodafone', '1&1', 'o2 ']],
        ['Auto', ['aral', 'shell', 'esso', 'total', 'tanken', 'jet ', 'kfz', 'werkstatt', 'tüv']], ['Abos', ['netflix', 'spotify', 'disney', 'dazn', 'apple.com', 'google', 'fitness', 'mcfit']], ['Versicherungen', ['versicherung', 'allianz', 'huk', 'ergo', 'axa', 'devk']], ['Gesundheit', ['apotheke', 'arzt', 'praxis', 'zahn']],
        ['Gastro', ['lieferando', 'restaurant', 'mcdonald', 'burger king', 'starbucks', 'cafe', 'café', 'pizza']], ['Freizeit', ['amazon', 'zalando', 'steam', 'playstation', 'kino']]];
    const categorize = (t, a) => { t = t.toLowerCase(); const h = RULES.find(([, w]) => w.some(x => t.includes(x))); return normCat(h ? h[0] : (a > 1000 ? 'Einnahmen' : 'Sonstiges'), a); };
    const monthLabel = ym => new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleString('de-DE', { month: 'long', year: 'numeric' });
    const addMon = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
    const dShort = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : '';
    const dayDiff = d => Math.round((Date.parse(d + 'T00:00:00') - Date.parse(iso(new Date()) + 'T00:00:00')) / 864e5);
    // Spargläser (8 Motive, /assets/img/glas). Feld „planet“ = Nummer 0–7.
    const PLANETS = ['blau', 'pink', 'gold', 'grün', 'lila', 'orange', 'türkis', 'mond'];
    const jar = (i, sm) => `<img src="/assets/img/glas/glas-${((+i || 0) % 8 + 8) % 8 + 1}.webp" class="fi-jar${sm ? ' sm' : ''}" alt="" loading="lazy" decoding="async">`;
    const INV_CH = 700000, INV_OK = /^(application\/pdf|image\/(png|jpeg|webp))$/;
    let U = null, API = null;

    function ui(body, win) {
        if (!can(U, 'finanzen')) { body.innerHTML = '<div class="oa"><p class="oa-empty"><i class="fa-solid fa-lock"></i>Für die Finanzen fehlt die Berechtigung.</p></div>'; return; }
        let tx = [], fixes = [], goals = [], debts = [], invs = [], pays = [], budgets = {}, ym = iso(new Date()).slice(0, 7), tab = 'ov', fCat = '', fQ = '', invF = 'open';
        const FNEED = { fix: 'fin_fix', sav: 'fin_sparen', inv: 'fin_rechnungen', pay: 'fin_lohn' }, okTab = t => !FNEED[t] || can(U, FNEED[t]), none = () => () => {};
        body.innerHTML = `<div class="oa oa-fin" style="--m:#facc15;--mr:250,204,21"><div class="oa-h"><span class="oa-ico"><i class="fa-solid fa-coins"></i></span><h2>Finanzen</h2>
            <div class="oa-tabs">${[['ov', 'Übersicht'], ['tx', 'Buchungen'], ['fix', 'Fixkosten'], ['sav', 'Sparen & Schulden'], ['inv', 'Rechnungen'], ['pay', 'Lohn']].filter(([k]) => !FNEED[k] || can(U, FNEED[k])).map(([k, t]) => `<button type="button" data-tab="${k}">${t}</button>`).join('')}</div><span class="oa-sp"></span>
            <button type="button" class="mx-ib" data-k="mprev" aria-label="Vorheriger Monat"><i class="fa-solid fa-chevron-left"></i></button><b class="fi-month"></b><button type="button" class="mx-ib" data-k="mnext" aria-label="Nächster Monat"><i class="fa-solid fa-chevron-right"></i></button>
            <button type="button" class="btn pri" data-k="addtx"><i class="fa-solid fa-plus"></i>Buchung</button><button type="button" class="mx-ib" data-k="more" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>
            <div class="oa-b fi-b"></div><input type="file" class="fi-csv" accept=".csv,text/csv" hidden></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), main = $('.fi-b');
        const run = async (fn, ok) => { try { await fn(); if (ok) toast(root, ok); } catch (x) { toast(root, 'Fehler: ' + errMsg(x), true); } };
        const log = (a, d) => { if (typeof logSystemEvent === 'function') logSystemEvent('data', a, d || {}); };
        const monthTx = m => tx.filter(t => (t.date || '').startsWith(m));
        const sums = l => l.reduce((s, t) => { if (t.amount > 0) s.inc += t.amount; else s.exp -= t.amount; return s; }, { inc: 0, exp: 0 });
        const isDue = (f, m) => f.active !== false && ((+m.slice(5) - f.startMonth + 12) % 12) % f.interval === 0;
        const dueDate = (f, m) => `${m}-${String(Math.min(f.day, new Date(+m.slice(0, 4), +m.slice(5), 0).getDate())).padStart(2, '0')}`;
        const fixId = (f, m) => `fix_${f.id}_${m}`, isBooked = (f, m) => tx.some(t => t.id === fixId(f, m));
        const goalSaved = g => (+g.start || 0) + tx.reduce((a, t) => a + (t.goalId === g.id && t.amount < 0 ? -t.amount : 0), 0);
        const debtLeft = d => Math.max(0, (+d.total || 0) - tx.reduce((a, t) => a + (t.debtId === d.id && t.amount < 0 ? -t.amount : 0), 0));
        const pic = g => g.image && /^data:image\//.test(g.image) ? `<img src="${esc(g.image)}" alt="" class="fi-gimg">` : jar(g.planet);
        const catIcon = c => `<span class="fi-ci" style="--c:${catM(c)[0]}"><i class="fa-solid ${catM(c)[1]}"></i></span>`;

        function render() {
            body.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('.fi-month').textContent = monthLabel(ym);
            ({ ov, tx: txView, fix: fixView, sav: savView, inv: invView, pay: payView }[tab])();
        }
        function ov() {
            const l = monthTx(ym), s = sums(l), bal = s.inc - s.exp, byCat = {}; l.filter(t => t.amount < 0).forEach(t => { byCat[t.category] = (byCat[t.category] || 0) - t.amount; });
            const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]), maxC = Math.max(1, ...cats.map(c => c[1]), ...Object.values(budgets));
            const months = Array.from({ length: 6 }, (_, i) => addMon(ym, i - 5)).map(m => ({ m, ...sums(monthTx(m)) })), maxM = Math.max(1, ...months.flatMap(x => [x.inc, x.exp]));
            const due = fixes.filter(f => isDue(f, ym) && !isBooked(f, ym)), open = invs.filter(v => v.status !== 'paid'), over = open.filter(v => v.due && dayDiff(v.due) < 0);
            const fixMon = fixes.filter(f => f.active !== false && f.amount < 0).reduce((a, f) => a - f.amount / f.interval, 0);
            main.innerHTML = `<div class="oa-grid fi-kpi"><div class="oa-kpi"><small>Saldo ${esc(monthLabel(ym))}</small><b class="${tone(bal)}">${sgn(bal)}</b><em>${l.length} Buchungen</em></div><div class="oa-kpi"><small>Einnahmen</small><b class="oa-pos">${eur(s.inc)}</b></div><div class="oa-kpi"><small>Ausgaben</small><b class="oa-neg">${eur(s.exp)}</b></div><div class="oa-kpi"><small>Fixkosten pro Monat</small><b>${eur(fixMon)}</b><em>${due.length ? due.length + ' noch nicht gebucht' : 'alles gebucht'}</em></div></div>
                ${due.length || over.length ? `<div class="oa-card fi-alert">${due.length ? `<div class="oa-row"><i class="fa-solid fa-repeat"></i><span>${due.length} Fixkosten für ${esc(monthLabel(ym))} offen<small>${due.slice(0, 4).map(f => esc(f.name)).join(', ')}${due.length > 4 ? ' …' : ''}</small></span><button type="button" class="btn pri" data-k="bookall">Jetzt buchen</button></div>` : ''}${over.length ? `<div class="oa-row"><i class="fa-solid fa-triangle-exclamation oa-neg"></i><span>${over.length} Rechnung${over.length === 1 ? '' : 'en'} überfällig<small>${over.slice(0, 3).map(v => esc(v.vendor)).join(', ')}</small></span><button type="button" class="btn" data-tab="inv">Ansehen</button></div>` : ''}</div>` : ''}
                <div class="fi-two"><div class="oa-card"><h3><i class="fa-solid fa-chart-pie"></i>Ausgaben nach Kategorie<span class="oa-sp"></span><button type="button" class="btn" data-k="budgets" style="padding:5px 10px;font-size:12px">Budgets</button></h3>${cats.map(([c, v]) => { const b = budgets[c]; return `<div class="fi-cat" data-cat="${esc(c)}">${catIcon(c)}<span><b>${esc(c)}</b><span class="oa-bar"><i style="width:${Math.min(100, v / (b || maxC) * 100)}%;background:${b && v > b ? '#f87171' : catM(c)[0]}"></i></span></span><em>${eur(v)}${b ? `<small>von ${eur(b)}</small>` : ''}</em></div>`; }).join('') || '<p class="oa-note">Keine Ausgaben in diesem Monat.</p>'}</div>
                <div class="oa-card"><h3><i class="fa-solid fa-chart-column"></i>Die letzten 6 Monate</h3><div class="fi-trend">${months.map(x => `<div class="fi-tm${x.m === ym ? ' on' : ''}" data-ym="${x.m}" title="${esc(monthLabel(x.m))}: +${eur(x.inc)} / −${eur(x.exp)}"><div class="fi-bars"><i class="in" style="height:${x.inc / maxM * 100}%"></i><i class="out" style="height:${x.exp / maxM * 100}%"></i></div><small>${new Date(+x.m.slice(0, 4), +x.m.slice(5) - 1, 1).toLocaleString('de-DE', { month: 'short' })}</small></div>`).join('')}</div>
                    <h3 style="margin-top:14px"><i class="fa-solid fa-piggy-bank"></i>Sparziele</h3>${goals.slice(0, 4).map(g => { const sv = goalSaved(g); return `<div class="fi-cat">${pic(g)}<span><b>${esc(g.name)}</b><span class="oa-bar"><i style="width:${g.target ? Math.min(100, sv / g.target * 100) : 0}%;background:#2dd4bf"></i></span></span><em>${eur(sv)}<small>von ${eur(g.target)}</small></em></div>`; }).join('') || '<p class="oa-note">Noch keine Sparziele.</p>'}</div></div>`;
        }
        function txView() {
            const l = monthTx(ym).filter(t => (!fCat || t.category === fCat) && (!fQ || [t.partner, t.purpose, t.label].join(' ').toLowerCase().includes(fQ))).sort((a, b) => (b.date || '').localeCompare(a.date || '')), s = sums(l);
            main.innerHTML = `<div class="fi-tools"><select class="oa-in fi-fc"><option value="">Alle Kategorien</option>${CATS.map(c => `<option${c === fCat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><input class="oa-in fi-fq" type="search" placeholder="Suchen (Empfänger, Zweck)" value="${esc(fQ)}" style="width:240px"><span class="oa-sp"></span><span class="oa-note">+${eur(s.inc)} · −${eur(s.exp)}</span></div>
                <div class="oa-card" style="padding:0;overflow:auto"><table class="oa-tbl"><thead><tr><th>Datum</th><th>Empfänger / Zweck</th><th>Kategorie</th><th class="r">Betrag</th><th></th></tr></thead><tbody>${l.map(t => `<tr data-id="${esc(t.id)}"><td>${dShort(t.date)}</td><td><b>${esc(t.partner || '–')}</b>${t.label ? ` <span class="oa-tag">${esc(t.label)}</span>` : ''}<br><small class="oa-mut">${esc((t.purpose || '').slice(0, 90))}</small></td><td><span class="fi-cc">${catIcon(t.category)}${esc(t.category)}</span></td><td class="r ${tone(t.amount)}"><b>${sgn(t.amount)}</b></td><td class="r"><button type="button" class="mx-ib" data-etx="${esc(t.id)}" aria-label="Bearbeiten"><i class="fa-solid fa-pen"></i></button></td></tr>`).join('') || '<tr><td colspan="5"><p class="oa-empty">Keine Buchungen.</p></td></tr>'}</tbody></table></div>`;
            $('.fi-fc').addEventListener('change', e => { fCat = e.target.value; txView(); }); const q = $('.fi-fq'); q.addEventListener('input', () => { fQ = q.value.trim().toLowerCase(); const p = q.selectionStart; txView(); const n = $('.fi-fq'); n.focus(); n.setSelectionRange(p, p); });
        }
        function fixView() {
            const L = fixes.slice().sort((a, b) => (a.active === false) - (b.active === false) || a.day - b.day), mon = L.filter(f => f.active !== false).reduce((a, f) => a + f.amount / f.interval, 0);
            main.innerHTML = `<div class="fi-tools"><button type="button" class="btn pri" data-k="addfix"><i class="fa-solid fa-plus"></i>Fixkosten</button><button type="button" class="btn" data-k="bookall"><i class="fa-solid fa-check-double"></i>Fällige für ${esc(monthLabel(ym))} buchen</button><span class="oa-sp"></span><span class="oa-note">pro Monat: <b class="${tone(mon)}">${sgn(mon)}</b></span></div>
                <div class="oa-card">${L.map(f => { const due = isDue(f, ym), bk = isBooked(f, ym); return `<div class="oa-row fi-fx${f.active === false ? ' oa-mut' : ''}" data-fix="${esc(f.id)}">${catIcon(f.category)}<span><b>${esc(f.name)}</b><small>${INT[f.interval] || ''} am ${f.day}. · ${esc(f.category)}${f.active === false ? ' · pausiert' : due ? (bk ? ' · <span class="oa-pos">gebucht</span>' : ' · <span style="color:#fbbf24">fällig</span>') : ''}</small></span><b class="${tone(f.amount)}">${sgn(f.amount)}</b><button type="button" class="mx-ib" data-fa="${esc(f.id)}" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>`; }).join('') || '<p class="oa-empty">Noch keine Fixkosten (Miete, Handy, Versicherungen …).</p>'}</div>`;
        }
        function savView() {
            main.innerHTML = `<div class="fi-two"><div><div class="fi-tools"><h3 class="fi-h"><i class="fa-solid fa-piggy-bank"></i>Sparziele</h3><span class="oa-sp"></span><button type="button" class="btn pri" data-k="addgoal"><i class="fa-solid fa-plus"></i>Sparziel</button></div>
                ${goals.map(g => { const sv = goalSaved(g), p = g.target ? Math.min(100, sv / g.target * 100) : 0; return `<div class="oa-card fi-goal" data-goal="${esc(g.id)}">${pic(g)}<div><b>${esc(g.name)}</b><span class="oa-bar"><i style="width:${p}%;background:#2dd4bf"></i></span><small>${eur(sv)} von ${eur(g.target)} · ${Math.round(p)} %</small></div><button type="button" class="btn" data-pay="goal:${esc(g.id)}">Einzahlen</button><button type="button" class="mx-ib" data-ga="${esc(g.id)}" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>`; }).join('') || '<p class="oa-empty">Noch keine Sparziele.</p>'}</div>
                <div><div class="fi-tools"><h3 class="fi-h"><i class="fa-solid fa-hand-holding-dollar"></i>Schulden</h3><span class="oa-sp"></span><button type="button" class="btn pri" data-k="adddebt"><i class="fa-solid fa-plus"></i>Schuld</button></div>
                ${debts.map(d => { const left = debtLeft(d), p = d.total ? 100 - Math.min(100, left / d.total * 100) : 0; return `<div class="oa-card fi-goal" data-debt="${esc(d.id)}"><span class="fi-ci" style="--c:#fb7185"><i class="fa-solid fa-hand-holding-dollar"></i></span><div><b>${esc(d.name)}</b><span class="oa-bar"><i style="width:${p}%;background:#fb7185"></i></span><small>noch ${eur(left)} von ${eur(d.total)}${d.rate ? ' · Rate ' + eur(d.rate) : ''}</small></div><button type="button" class="btn" data-pay="debt:${esc(d.id)}">Zahlen</button><button type="button" class="mx-ib" data-da="${esc(d.id)}" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>`; }).join('') || '<p class="oa-empty">Keine offenen Schulden.</p>'}</div></div>`;
        }
        const invState = v => v.status === 'paid' ? 'paid' : !v.due ? 'later' : dayDiff(v.due) < 0 ? 'over' : dayDiff(v.due) <= 7 ? 'week' : 'later';
        const INVC = { over: '#f87171', week: '#fbbf24', later: '#60a5fa', paid: '#4ade80' };
        const dueTxt = v => { if (v.status === 'paid') return v.paidAt ? 'bezahlt ' + dShort(v.paidAt) : 'bezahlt'; if (!v.due) return 'Fälligkeit unbekannt'; const d = dayDiff(v.due); return d < -1 ? `seit ${-d} Tagen überfällig` : d === -1 ? 'seit gestern überfällig' : d === 0 ? 'heute fällig' : d === 1 ? 'morgen fällig' : `in ${d} Tagen (${dShort(v.due)})`; };
        function invView() {
            const L = invs.filter(v => invF === 'all' || (invF === 'paid' ? v.status === 'paid' : v.status !== 'paid')).sort((a, b) => (a.status === 'paid') - (b.status === 'paid') || (a.due || '9').localeCompare(b.due || '9')), open = invs.filter(v => v.status !== 'paid');
            main.innerHTML = `<div class="fi-tools"><div class="oa-chips">${[['open', `Offen (${open.length})`], ['paid', 'Bezahlt'], ['all', 'Alle']].map(([k, t]) => `<button type="button" class="oa-chip${invF === k ? ' on' : ''}" data-invf="${k}">${t}</button>`).join('')}</div><span class="oa-sp"></span><span class="oa-note">offen: <b>${eur(open.reduce((a, v) => a + (+v.amount || 0), 0))}</b></span><label class="btn" title="Rechnungen aus einer CSV-Datei übernehmen (z. B. aus Excel oder einer Tabelle)"><i class="fa-solid fa-upload" style="color:#60a5fa"></i>Importieren<input type="file" class="fi-iimp" accept=".csv,text/csv" hidden></label><button type="button" class="btn pri" data-k="addinv"><i class="fa-solid fa-plus"></i>Rechnung</button></div>
                <div class="oa-card">${L.map(v => { const st = invState(v); return `<div class="oa-row fi-inv" data-inv="${esc(v.id)}" style="--c:${INVC[st]}"><span class="fi-ci" style="--c:${INVC[st]}"><i class="fa-solid ${catM(normCat(v.category, -1))[1]}"></i></span><span><b>${esc(v.vendor)}</b><small>${esc(dueTxt(v))}${v.number ? ' · Nr. ' + esc(v.number) : ''}${v.fileName ? ' · <i class="fa-solid fa-paperclip"></i>' : ''}</small></span><b>${v.amount == null ? '<span style="color:#fbbf24">Betrag offen</span>' : eur(+v.amount)}</b>
                    ${st === 'paid' ? '<span class="oa-tag" style="--m:#4ade80;--mr:74,222,128">bezahlt</span>' : `<button type="button" class="btn" data-ipaid="${esc(v.id)}"><i class="fa-solid fa-check"></i>Bezahlt</button>`}<button type="button" class="mx-ib" data-ia="${esc(v.id)}" aria-label="Mehr"><i class="fa-solid fa-ellipsis"></i></button></div>`; }).join('') || '<p class="oa-empty">Keine Rechnungen.</p>'}</div>`;
        }
        function payView() {
            const L = pays.slice().sort((a, b) => (b.month || '').localeCompare(a.month || ''));
            main.innerHTML = `<div class="fi-tools"><button type="button" class="btn pri" data-k="addpay"><i class="fa-solid fa-plus"></i>Lohnabrechnung</button><span class="oa-sp"></span><span class="oa-note">${L.length} abgelegt</span></div>
                <div class="oa-card">${L.map(p => `<div class="oa-row" data-pay="p:${esc(p.id)}"><span class="fi-ci" style="--c:#facc15"><i class="fa-solid fa-file-invoice-dollar"></i></span><span><b>${esc(monthLabel(p.month || iso(new Date()).slice(0, 7)))}</b><small>${esc(p.fileName || '')}</small></span><span class="r"><b>${eur(p.netto)}</b><small>brutto ${eur(p.brutto)}</small></span><button type="button" class="mx-ib" data-pview="${esc(p.id)}" aria-label="Ansehen"><i class="fa-solid fa-eye"></i></button><button type="button" class="mx-ib" data-pdel="${esc(p.id)}" aria-label="Löschen"><i class="fa-solid fa-trash-can"></i></button></div>`).join('') || '<p class="oa-empty">Noch keine Lohnabrechnungen.</p>'}</div>`;
        }

        // ---------- Formulare ----------
        const linkSel = (cat, val) => cat === SAVE ? `<label class="oa-f w fi-link">Sparziel<select class="oa-in" name="link"><option value="">–</option>${goals.map(g => `<option value="${esc(g.id)}"${val === g.id ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>` : cat === DEBT ? `<label class="oa-f w fi-link">Schuld<select class="oa-in" name="link"><option value="">–</option>${debts.map(d => `<option value="${esc(d.id)}"${val === d.id ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>` : '<span class="fi-link"></span>';
        const catOpts = (kind, val) => (kind === 'in' ? CAT_IN : CAT_OUT).map(c => `<option${c === val ? ' selected' : ''}>${esc(c)}</option>`).join('');
        function wireKind(fm, linkVal) { const up = () => { const k = fm.kind.value, cur = fm.category.value; fm.category.innerHTML = catOpts(k, (k === 'in' ? CAT_IN : CAT_OUT).includes(cur) ? cur : k === 'in' ? 'Einnahmen' : 'Sonstiges'); lk(); }, lk = () => { const l = fm.querySelector('.fi-link'); const n = document.createElement('div'); n.innerHTML = linkSel(fm.category.value, linkVal); l.replaceWith(n.firstChild); };
            fm.kind.addEventListener('change', up); fm.category.addEventListener('change', lk); lk(); }
        const linkOf = fm => { const c = fm.category.value, v = fm.link ? fm.link.value : ''; return c === SAVE && v ? { goalId: v } : c === DEBT && v ? { debtId: v } : {}; };
        function editTx(id, preset) {
            const t = id ? tx.find(x => x.id === id) : null, p = preset || {}, kind = t ? (t.amount > 0 ? 'in' : 'out') : p.kind || 'out', cat = t ? t.category : p.category || 'Sonstiges';
            const m = modal(root, `<form><h3><i class="fa-solid fa-receipt"></i>${t ? 'Buchung bearbeiten' : 'Neue Buchung'}</h3><div class="oa-form">
                <label class="oa-f">Art<select class="oa-in" name="kind"><option value="out"${kind === 'out' ? ' selected' : ''}>Ausgabe</option><option value="in"${kind === 'in' ? ' selected' : ''}>Einnahme</option></select></label><label class="oa-f">Betrag (€)<input class="oa-in" type="number" step="0.01" min="0" name="amount" required value="${t ? Math.abs(t.amount) : p.amount || ''}"></label>
                <label class="oa-f">Datum<input class="oa-in" type="date" name="date" required value="${t ? t.date : iso(new Date())}"></label><label class="oa-f">Kategorie<select class="oa-in" name="category">${catOpts(kind, cat)}</select></label>
                ${linkSel(cat, t ? t.goalId || t.debtId : p.link)}<label class="oa-f w">Empfänger / Zahler<input class="oa-in" name="partner" maxlength="120" value="${esc(t ? t.partner || '' : p.partner || '')}"></label>
                <label class="oa-f w">Notiz / Label (optional)<input class="oa-in" name="label" maxlength="60" value="${esc(t ? t.label || '' : '')}"></label></div>
                <div class="oa-acts">${t ? '<button type="button" class="btn bad" data-del>Löschen</button><span class="oa-sp"></span>' : ''}<button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = m.box.querySelector('form'); wireKind(fm, t ? t.goalId || t.debtId : p.link);
            m.box.addEventListener('click', async e => { if (e.target.closest('[data-del]') && await uiConfirm('Buchung löschen?', { danger: true, ok: 'Löschen' })) run(async () => { await db.collection('finance_transactions').doc(t.id).delete(); m.close(); log('Buchung gelöscht', { id: t.id }); }); });
            fm.addEventListener('submit', e => { e.preventDefault(); const amt = Math.abs(parseFloat(fm.amount.value)); if (isNaN(amt)) return; const d = { date: fm.date.value, partner: fm.partner.value.trim(), category: fm.category.value, amount: fm.kind.value === 'in' ? amt : -amt, label: fm.label.value.trim().slice(0, 60), ...linkOf(fm) };
                run(async () => { if (t) await db.collection('finance_transactions').doc(t.id).update({ ...d, goalId: d.goalId || DEL(), debtId: d.debtId || DEL(), updatedAt: TS() }); else { const c = { ...d }; if (!c.goalId) delete c.goalId; if (!c.debtId) delete c.debtId; await db.collection('finance_transactions').add({ ...c, purpose: 'Manuelle Buchung', owner: U.email, createdAt: TS() }); } m.close(); log(t ? 'Buchung bearbeitet' : 'Buchung angelegt'); }); });
        }
        function editFix(id) {
            const f = id ? fixes.find(x => x.id === id) : null, kind = f && f.amount > 0 ? 'in' : 'out';
            const m = modal(root, `<form><h3><i class="fa-solid fa-repeat"></i>${f ? 'Fixkosten bearbeiten' : 'Neue Fixkosten'}</h3><div class="oa-form">
                <label class="oa-f w">Name<input class="oa-in" name="name" maxlength="60" required value="${esc(f ? f.name : '')}" placeholder="z. B. Miete"></label>
                <label class="oa-f">Art<select class="oa-in" name="kind"><option value="out"${kind === 'out' ? ' selected' : ''}>Ausgabe</option><option value="in"${kind === 'in' ? ' selected' : ''}>Einnahme</option></select></label><label class="oa-f">Betrag (€)<input class="oa-in" type="number" step="0.01" min="0" name="amount" required value="${f ? Math.abs(f.amount) : ''}"></label>
                <label class="oa-f">Kategorie<select class="oa-in" name="category">${catOpts(kind, f ? f.category : 'Wohnen')}</select></label><label class="oa-f">Rhythmus<select class="oa-in" name="int">${Object.entries(INT).map(([k, t]) => `<option value="${k}"${f && +f.interval === +k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
                <label class="oa-f">Ab Monat<select class="oa-in" name="start">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${(f ? f.startMonth : new Date().getMonth() + 1) === i + 1 ? ' selected' : ''}>${new Date(2000, i, 1).toLocaleString('de-DE', { month: 'long' })}</option>`).join('')}</select></label><label class="oa-f">Am Tag<input class="oa-in" type="number" min="1" max="31" name="day" value="${f ? f.day : 1}"></label>
                ${linkSel(f ? f.category : 'Wohnen', f ? f.goalId || f.debtId : '')}</div><div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = m.box.querySelector('form'); wireKind(fm, f ? f.goalId || f.debtId : '');
            fm.addEventListener('submit', e => { e.preventDefault(); const amt = Math.abs(parseFloat(fm.amount.value)); if (isNaN(amt)) return;
                const d = { name: fm.name.value.trim(), amount: fm.kind.value === 'in' ? amt : -amt, category: fm.category.value, interval: +fm.int.value, startMonth: +fm.start.value, day: Math.min(31, Math.max(1, +fm.day.value)), goalId: '', debtId: '', ...linkOf(fm) };
                run(async () => { if (f) await db.collection('fixed_costs').doc(f.id).update(d); else await db.collection('fixed_costs').add({ ...d, active: true, owner: U.email, createdAt: TS() }); m.close(); }); });
        }
        async function bookDue(only) {
            const list = (only ? [only] : fixes).filter(f => isDue(f, ym) && !isBooked(f, ym)); if (!list.length) return toast(root, 'Für ' + monthLabel(ym) + ' ist nichts offen.');
            if (!(await uiConfirm(`${list.length} Fixkosten für ${monthLabel(ym)} buchen?`))) return;
            run(async () => { const b = db.batch(); list.forEach(f => b.set(db.collection('finance_transactions').doc(fixId(f, ym)), { date: dueDate(f, ym), partner: f.name, purpose: 'Fixkosten (' + INT[f.interval] + ')', amount: f.amount, category: f.category, fixedId: f.id, ...(f.goalId && f.category === SAVE ? { goalId: f.goalId } : {}), ...(f.debtId && f.category === DEBT ? { debtId: f.debtId } : {}), owner: U.email, createdAt: TS() })); await b.commit(); log('Fixkosten gebucht', { monat: ym, anzahl: list.length }); }, 'Gebucht');
        }
        function editGoal(id) {
            const g = id ? goals.find(x => x.id === id) : null; let img = g ? g.image || '' : '', planet = g ? +g.planet || 0 : Math.floor(Math.random() * PLANETS.length);
            const m = modal(root, `<form><h3><i class="fa-solid fa-piggy-bank"></i>${g ? 'Sparziel bearbeiten' : 'Neues Sparziel'}</h3><div class="oa-form"><label class="oa-f w">Name<input class="oa-in" name="name" maxlength="40" required value="${esc(g ? g.name : '')}" placeholder="z. B. Urlaub"></label>
                <label class="oa-f">Ziel (€)<input class="oa-in" type="number" min="0" step="1" name="target" value="${g ? g.target : ''}"></label><label class="oa-f">Schon gespart (€)<input class="oa-in" type="number" min="0" step="0.01" name="start" value="${g ? g.start || 0 : 0}"></label>
                <div class="oa-f w">Bild<div class="oa-chips fi-pl">${PLANETS.map((c, i) => `<button type="button" class="oa-chip fi-jarb${!img && planet === i ? ' on' : ''}" data-pl="${i}" title="Sparglas ${c}" aria-label="Sparglas ${c}">${jar(i, true)}</button>`).join('')}<label class="oa-chip"><i class="fa-solid fa-image"></i> Eigenes Bild<input type="file" accept="image/*" hidden class="fi-gfile"></label></div></div></div>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = m.box.querySelector('form');
            m.box.addEventListener('click', e => { const p = e.target.closest('[data-pl]'); if (p) { planet = +p.dataset.pl; img = ''; m.box.querySelectorAll('[data-pl]').forEach(x => x.classList.toggle('on', x === p)); } });
            m.box.querySelector('.fi-gfile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { const d = await shrink(f, 360, .8); img = d; m.box.querySelectorAll('[data-pl]').forEach(x => x.classList.remove('on')); toast(root, 'Bild übernommen'); } catch (x) { toast(root, x.message, true); } });
            fm.addEventListener('submit', e => { e.preventDefault(); const d = { name: fm.name.value.trim().slice(0, 40), target: Math.max(0, +fm.target.value || 0), start: Math.max(0, +fm.start.value || 0), planet, image: img || '' };
                if (d.image.length > 450000) return toast(root, 'Das Bild ist zu groß.', true);
                run(async () => { if (g) await db.collection('finance_goals').doc(g.id).update({ ...d, updatedAt: TS() }); else await db.collection('finance_goals').add({ ...d, owner: U.email, createdAt: TS() }); m.close(); }); });
        }
        function shrink(file, max, q) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Bild nicht lesbar.')); }; im.src = u; }); }
        function editDebt(id) {
            const d0 = id ? debts.find(x => x.id === id) : null;
            const m = modal(root, `<form><h3><i class="fa-solid fa-hand-holding-dollar"></i>${d0 ? 'Schuld bearbeiten' : 'Neue Schuld'}</h3><div class="oa-form"><label class="oa-f w">Bei wem / wofür<input class="oa-in" name="name" maxlength="40" required value="${esc(d0 ? d0.name : '')}"></label>
                <label class="oa-f">Gesamtbetrag (€)<input class="oa-in" type="number" min="0" step="0.01" name="total" value="${d0 ? d0.total : ''}"></label><label class="oa-f">Monatsrate (€)<input class="oa-in" type="number" min="0" step="0.01" name="rate" value="${d0 ? d0.rate || '' : ''}"></label>
                <label class="oa-f w">Notiz<input class="oa-in" name="note" maxlength="120" value="${esc(d0 ? d0.note || '' : '')}"></label></div><div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = m.box.querySelector('form'); fm.addEventListener('submit', e => { e.preventDefault(); const d = { name: fm.name.value.trim().slice(0, 40), total: Math.max(0, +fm.total.value || 0), rate: Math.max(0, +fm.rate.value || 0), note: fm.note.value.trim().slice(0, 120) };
                run(async () => { if (d0) await db.collection('finance_debts').doc(d0.id).update({ ...d, updatedAt: TS() }); else await db.collection('finance_debts').add({ ...d, owner: U.email, createdAt: TS() }); m.close(); }); });
        }
        function editBudgets() {
            const m = modal(root, `<form><h3><i class="fa-solid fa-sliders"></i>Monatsbudgets</h3><p class="oa-note">Leer = kein Budget. Überschreitungen werden in der Übersicht rot.</p><div class="oa-form">${CAT_OUT.map(c => `<label class="oa-f">${esc(c)}<input class="oa-in" type="number" min="0" step="1" data-b="${esc(c)}" value="${budgets[c] || ''}"></label>`).join('')}</div>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`, { w: 560 });
            m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const b = {}; m.box.querySelectorAll('[data-b]').forEach(i => { const v = +i.value; if (v > 0) b[i.dataset.b] = v; }); run(async () => { await db.collection('finance_settings').doc(U.uid).set({ owner: U.email, budgets: b }); m.close(); }); });
        }
        function editInv(id) {
            const v = id ? invs.find(x => x.id === id) : null; let pick = null;
            const m = modal(root, `<form><h3><i class="fa-solid fa-file-invoice"></i>${v ? 'Rechnung bearbeiten' : 'Neue Rechnung'}</h3><div class="oa-form">
                <label class="oa-f w">Von (Firma)<input class="oa-in" name="vendor" maxlength="80" required value="${esc(v ? v.vendor : '')}"></label>
                <label class="oa-f">Betrag (€)<input class="oa-in" type="number" step="0.01" min="0" name="amount" value="${v && v.amount != null ? v.amount : ''}"></label><label class="oa-f">Fällig am<input class="oa-in" type="date" name="due" value="${v ? v.due || '' : ''}"></label>
                <label class="oa-f">Rechnungsdatum<input class="oa-in" type="date" name="date" value="${v ? v.date || '' : ''}"></label><label class="oa-f">Kategorie<select class="oa-in" name="category">${CAT_OUT.map(c => `<option${v && normCat(v.category, -1) === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
                <label class="oa-f">Rechnungsnummer<input class="oa-in" name="number" maxlength="60" value="${esc(v ? v.number || '' : '')}"></label><label class="oa-f">IBAN<input class="oa-in" name="iban" maxlength="40" value="${esc(v ? v.iban || '' : '')}"></label>
                <label class="oa-f w">Verwendungszweck<input class="oa-in" name="ref" maxlength="140" value="${esc(v ? v.ref || '' : '')}"></label><label class="oa-f w">Notiz<input class="oa-in" name="note" maxlength="200" value="${esc(v ? v.note || '' : '')}"></label>
                <label class="oa-f w fi-chk"><span><input type="checkbox" name="book"${!v || v.autoBook !== false ? ' checked' : ''}> Beim Bezahlen automatisch als Ausgabe buchen</span></label>
                <div class="oa-f w">Datei (PDF oder Foto, bis 3 MB)<div class="fi-file"><span class="fi-fn">${v && v.fileName ? esc(v.fileName) : 'Keine Datei'}</span><label class="btn"><i class="fa-solid fa-paperclip"></i>Wählen<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" hidden class="fi-ifile"></label>${v && v.fileName ? '<button type="button" class="btn bad" data-rmf>Entfernen</button>' : ''}</div></div></div>
                <div class="oa-acts">${v ? '<button type="button" class="btn bad" data-del>Löschen</button><span class="oa-sp"></span>' : ''}<button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`, { w: 560 });
            const fm = m.box.querySelector('form');
            m.box.querySelector('.fi-ifile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; if (!INV_OK.test(f.type)) return toast(root, 'Nur PDF, PNG, JPG oder WebP.', true); if (f.size > 3 * 1024 * 1024) return toast(root, 'Die Datei ist größer als 3 MB.', true); pick = f; m.box.querySelector('.fi-fn').textContent = f.name; });
            m.box.addEventListener('click', async e => { if (e.target.closest('[data-rmf]')) { pick = 'remove'; m.box.querySelector('.fi-fn').textContent = 'wird entfernt'; }
                if (e.target.closest('[data-del]') && await uiConfirm(`Rechnung „${v.vendor}“ löschen?`, { danger: true, ok: 'Löschen' })) run(async () => { const ref = db.collection('invoices').doc(v.id), sn = await ref.collection('chunks').get(); for (const d of sn.docs) await d.ref.delete(); await ref.delete(); m.close(); }); });
            fm.addEventListener('submit', e => { e.preventDefault(); const a = fm.amount.value.trim(), amount = a === '' ? null : Math.round(Math.abs(parseFloat(a)) * 100) / 100; if (amount !== null && isNaN(amount)) return;
                const d = { vendor: fm.vendor.value.trim().slice(0, 80), amount, date: fm.date.value || '', due: fm.due.value, category: fm.category.value, number: fm.number.value.trim(), iban: fm.iban.value.replace(/\s+/g, ' ').trim().toUpperCase(), ref: fm.ref.value.trim(), note: fm.note.value.trim(), autoBook: fm.book.checked, owner: U.email, updatedAt: TS() };
                const btn = fm.querySelector('[type="submit"]'); btn.disabled = true;
                run(async () => { const ref = v ? db.collection('invoices').doc(v.id) : db.collection('invoices').doc(); if (v) await ref.update(d); else await ref.set({ ...d, status: 'open', createdAt: TS() }); if (pick) await ref.update(await writeFile(ref, pick === 'remove' ? null : pick)); m.close(); }).finally(() => { btn.disabled = false; }); });
        }
        async function writeFile(ref, f) {
            const old = await ref.collection('chunks').get(); for (const d of old.docs) await d.ref.delete();
            if (!f) return { fileName: DEL(), fileMime: DEL(), fileSize: DEL(), fileChunks: DEL() };
            const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); const b64 = btoa(s), n = Math.ceil(b64.length / INV_CH);
            for (let i = 0; i < n; i++) await ref.collection('chunks').doc(String(i).padStart(3, '0')).set({ i, data: b64.slice(i * INV_CH, (i + 1) * INV_CH) });
            return { fileName: f.name.slice(0, 120), fileMime: f.type, fileSize: f.size, fileChunks: n };
        }
        function invPaid(v, on) {
            run(async () => { const ref = db.collection('invoices').doc(v.id);
                if (on) { const upd = { status: 'paid', paidAt: iso(new Date()), updatedAt: TS() }; if (v.autoBook !== false && +v.amount > 0) { const t = db.collection('finance_transactions').doc('inv_' + v.id); await t.set({ date: iso(new Date()), partner: v.vendor, purpose: 'Rechnung' + (v.number ? ' ' + v.number : ''), category: normCat(v.category, -1), amount: -Math.abs(+v.amount || 0), owner: U.email, source: 'invoice', createdAt: TS() }); upd.txId = t.id; } await ref.update(upd); toast(root, upd.txId ? 'Bezahlt und als Ausgabe gebucht' : 'Als bezahlt markiert'); }
                else { if (v.txId) await db.collection('finance_transactions').doc(v.txId).delete().catch(() => {}); await ref.update({ status: 'open', paidAt: DEL(), txId: DEL(), updatedAt: TS() }); toast(root, 'Wieder offen'); } });
        }
        async function invOpen(v) {
            try { const sn = await db.collection('invoices').doc(v.id).collection('chunks').orderBy('i').get(); if (!sn.size) throw new Error('Datei fehlt.'); const b64 = sn.docs.map(d => d.data().data).join(''), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                showBlob(new Blob([u], { type: v.fileMime || 'application/pdf' }), v.fileName || 'Rechnung'); } catch (x) { toast(root, 'Datei konnte nicht geladen werden: ' + errMsg(x), true); }
        }
        function showBlob(blob, name) { const url = URL.createObjectURL(blob), m = modal(root, `<h3><i class="fa-solid fa-eye"></i>${esc(name)}</h3>${/^image\//.test(blob.type) ? `<img src="${url}" alt="" style="max-width:100%;border-radius:10px">` : `<iframe src="${url}" title="${esc(name)}" style="width:100%;height:60vh;border:0;border-radius:10px;background:#fff"></iframe>`}<div class="oa-acts"><a class="btn" href="${url}" download="${esc(name)}"><i class="fa-solid fa-download"></i>Herunterladen</a><button type="button" class="btn pri" data-close>Schließen</button></div>`, { w: 900 }); void m; }
        function addPay() {
            const m = modal(root, `<form><h3><i class="fa-solid fa-file-invoice-dollar"></i>Lohnabrechnung ablegen</h3><div class="oa-form"><label class="oa-f">Monat<input class="oa-in" type="month" name="month" required value="${iso(new Date()).slice(0, 7)}"></label><span></span>
                <label class="oa-f">Netto (€)<input class="oa-in" type="number" step="0.01" min="0" name="netto" required></label><label class="oa-f">Brutto (€)<input class="oa-in" type="number" step="0.01" min="0" name="brutto"></label>
                <label class="oa-f w">Datei (PDF, bis ca. 700 KB)<input class="oa-in" type="file" name="file" accept="application/pdf,image/*" required></label></div><p class="oa-note">Netto wird als Einnahme gebucht.</p>
                <div class="oa-acts"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri">Speichern</button></div></form>`);
            const fm = m.box.querySelector('form'); fm.addEventListener('submit', e => { e.preventDefault(); const f = fm.file.files[0], netto = parseFloat(fm.netto.value); if (!f || isNaN(netto)) return; if (f.size > 700 * 1024) return toast(root, 'Datei zu groß (max. ca. 700 KB).', true);
                const r = new FileReader(); r.onload = () => run(async () => { const txRef = db.collection('finance_transactions').doc(), month = fm.month.value; await db.collection('payslips').add({ txId: txRef.id, month, netto, brutto: parseFloat(fm.brutto.value) || 0, fileName: f.name, fileData: r.result, owner: U.email, createdAt: TS() });
                    await txRef.set({ date: `${month}-01`, partner: 'Arbeitgeber (Gehalt)', purpose: `Lohnabrechnung ${month}`, amount: netto, category: 'Gehalt', owner: U.email, createdAt: TS() }); m.close(); }); r.readAsDataURL(f); });
        }
        function importCsv(file) {
            const r = new FileReader(); r.onload = () => run(async () => {
                const parseLine = line => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === ';' && !q) { out.push(cur.trim()); cur = ''; } else cur += c; } out.push(cur.trim()); return out; };
                let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(r.result); } catch (x) { txt = new TextDecoder('windows-1252').decode(r.result); }
                let cD = -1, cP = -1, cZ = -1, cA = -1, header = false; const items = [];
                for (const raw of txt.split(/\r\n|\n/)) { if (!raw.trim()) continue; const p = parseLine(raw.trim());
                    if (!header) { p.forEach((x, j) => { const h = x.toLowerCase(); if (h.includes('buchungstag')) cD = j; else if (h.includes('datum') && cD === -1) cD = j; if (/beg(ü|ue)nstigter|zahlungspflichtiger/.test(h)) cP = j; if (h.includes('verwendungszweck')) cZ = j; if (h === 'betrag') cA = j; else if (h.includes('betrag') && cA === -1) cA = j; }); header = cD !== -1 && cA !== -1; continue; }
                    if (p.length <= Math.max(cD, cA) || !p[cD] || !p[cA]) continue; const amount = parseFloat(p[cA].replace(/\./g, '').replace(',', '.')); if (isNaN(amount)) continue;
                    const dp = p[cD].split('.'), date = dp.length === 3 ? `${dp[2].length === 2 ? '20' + dp[2] : dp[2]}-${dp[1].padStart(2, '0')}-${dp[0].padStart(2, '0')}` : p[cD], partner = p[cP] || 'Unbekannt', purpose = p[cZ] || '';
                    items.push({ date, partner, purpose, amount, category: categorize(partner + ' ' + purpose, amount), owner: U.email, createdAt: TS() }); }
                if (!items.length) throw new Error('Keine gültigen Buchungszeilen in der CSV gefunden.');
                const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32), seen = {};
                for (let i = 0; i < items.length; i += 400) { const b = db.batch(); for (const it of items.slice(i, i + 400)) { const k = [U.email, it.date, it.partner, it.amount, it.purpose].join('|'); seen[k] = (seen[k] || 0) + 1; b.set(db.collection('finance_transactions').doc(await hash(k + '|' + seen[k])), it); } await b.commit(); }
                toast(root, `${items.length} Buchungen übernommen (vorhandene zusammengeführt)`); log('Sparkassen-CSV importiert', { anzahl: items.length });
            }); r.readAsArrayBuffer(file);
        }
        // ---------- Rechnungen aus CSV übernehmen (wie im Dashboard): Spalten erkennen, prüfen, abwählen, übernehmen ----------
        const II_FIELDS = [['vendor', 'Anbieter', /gläubiger|anbieter|absender|firma|händler|haendler|lieferant|empfänger|empfaenger|name/i], ['note', 'Beschreibung', /^was$|beschreibung|leistung|artikel|bezeichnung|betreff|gegenstand/i],
            ['amount', 'Betrag', /betrag|summe|preis|amount/i], ['due', 'Fällig am', /fällig|faellig|zahlbar|frist|due/i], ['date', 'Rechnungsdatum', /rechnungsdatum|^datum$|ausgestellt/i],
            ['number', 'Rechnungsnummer', /rechnungs-?n(umme)?r|^nr\.?$|belegnummer|auftrag/i], ['ref', 'Verwendungszweck / Hinweis', /verwendungszweck|^vz$|hinweis|referenz/i], ['status', 'Status', /status|zustand/i], ['iban', 'IBAN', /iban/i], ['category', 'Kategorie', /kategorie/i]];
        function csvParse(text) {
            text = text.replace(/^﻿/, ''); const first = text.split(/\r?\n/)[0] || '', sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',', rows = []; let row = [], cur = '', q = false;
            for (let i = 0; i < text.length; i++) { const ch = text[i];
                if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
                else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; }
            if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
            return rows.filter(r => r.some(c => c.trim() !== ''));
        }
        const iiNum = v => { v = String(v || '').replace(/[€\s]/g, ''); if (!v) return null; if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/,/g, ''); const n = parseFloat(v); return isNaN(n) ? null : Math.round(Math.abs(n) * 100) / 100; };
        const iiDate = v => { v = String(v || '').trim(); let m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; } m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0].slice(0, 10) : ''; };
        const iiStatus = v => /bezahlt|erledigt|beglichen|paid/i.test(v || '') && !/un|nicht/i.test(v || '') ? 'paid' : 'open';
        const iiCat = r => { const t = `${r.vendor} ${r.note}`.toLowerCase();
            if (/versicherung|allianz|huk|adac|debeka|axa/.test(t)) return 'Versicherungen'; if (/tank|auto|kfz|werkstatt|reifen|roller|hawk|ersatzteil/.test(t)) return 'Auto';
            if (/miete|strom|gas|stadtwerke|wasser|nebenkosten|möbel|stuhl|nachttisch|ikea|vodafone|telekom|o2|mobilfunk|internet/.test(t)) return 'Wohnen'; if (/netflix|spotify|abo|disney|dazn/.test(t)) return 'Abos';
            if (/rewe|edeka|aldi|lidl|supermarkt|lebensmittel/.test(t)) return 'Lebensmittel'; if (/apotheke|arzt|praxis|zahn/.test(t)) return 'Gesundheit'; if (/kino|steam|amazon/.test(t)) return 'Freizeit'; return 'Sonstiges'; };
        async function invImport(f) {
            const buf = await f.arrayBuffer(); let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (x) { txt = new TextDecoder('windows-1252').decode(buf); }   // Excel speichert CSV oft in Windows-1252
            const rows = csvParse(txt); if (rows.length < 2) return toast(root, 'In der Datei wurden keine Zeilen gefunden.', true);
            const head = rows[0].map(h => h.trim()), map = {}, II = { name: f.name, head, rows: rows.slice(1), map, items: null };
            II_FIELDS.forEach(([k, , re]) => { const i = head.findIndex((h, j) => re.test(h) && !Object.values(map).includes(j)); if (i >= 0) map[k] = i; });
            const mo = modal(root, `<h3><i class="fa-solid fa-upload"></i>Rechnungen importieren</h3><p class="oa-note fi-iis"></p><details class="fi-iid"><summary class="fi-iisum"></summary><div class="fi-iimap"></div></details>
                <div class="fi-iiw"><table class="oa-tbl fi-iit"><thead><tr><th><input type="checkbox" class="fi-iiall" checked aria-label="Alle auswählen"></th><th>Anbieter</th><th>Beschreibung</th><th class="r">Betrag</th><th>Fällig</th><th>Status</th><th>Kategorie</th><th>Hinweis</th></tr></thead><tbody class="fi-iir"></tbody></table></div>
                <div class="oa-acts"><span class="oa-note fi-iic"></span><span class="oa-sp"></span><button type="button" class="btn" data-close>Abbrechen</button><button type="button" class="btn pri fi-iigo">Übernehmen</button></div>`, { w: 1080 });
            const q = sel => mo.box.querySelector(sel), cell = (r, k) => map[k] == null ? '' : String(r[map[k]] ?? '').trim();
            const count = () => { const n = II.items.filter(x => x.on).length; q('.fi-iic').textContent = `${n} von ${II.items.length} Rechnungen werden übernommen` + (II.items.some(x => x.on && x.status === 'paid') ? ' (bezahlte ohne neue Buchung)' : ''); q('.fi-iigo').disabled = !n; q('.fi-iiall').checked = II.items.every(x => x.on || !x.vendor); };
            const build = fresh => {
                q('.fi-iis').innerHTML = `<b>${esc(II.name)}</b> · ${II.rows.length} Zeilen. Prüfe die Zuordnung der Spalten und wähle ab, was du nicht übernehmen möchtest.`;
                q('.fi-iisum').innerHTML = `Spalten automatisch erkannt: <b>${II_FIELDS.filter(([k]) => map[k] != null).map(([, l]) => l).join(', ') || 'keine'}</b> · antippen zum Ändern`;
                q('.fi-iimap').innerHTML = II_FIELDS.map(([k, label]) => `<label class="oa-f">${label}<select class="oa-in" data-map="${k}"><option value="">– keine –</option>${head.map((h, i) => `<option value="${i}"${map[k] === i ? ' selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`).join('');
                II.items = II.rows.map((r, i) => {
                    const prev = II.items && !fresh ? II.items[i] : null, ref0 = cell(r, 'ref');
                    const it = { vendor: cell(r, 'vendor').slice(0, 80), note: cell(r, 'note'), amount: iiNum(cell(r, 'amount')), due: iiDate(cell(r, 'due')), date: iiDate(cell(r, 'date')), number: cell(r, 'number').slice(0, 60), iban: cell(r, 'iban').toUpperCase(), statusRaw: cell(r, 'status') };
                    const m = ref0.match(/^VZ[:\s]+([^–—;]+?)(?:\s*[–—-]\s+(.*))?$/i); if (m) { it.ref = m[1].trim(); it.hint = (m[2] || '').trim(); } else { it.ref = ''; it.hint = ref0; }      // „VZ 1234 – Hinweis“ trennen
                    it.status = iiStatus(it.statusRaw); it.category = prev ? normCat(prev.category, -1) : (CATS.includes(normCat(cell(r, 'category'), -1)) && cell(r, 'category') ? normCat(cell(r, 'category'), -1) : iiCat(it));
                    it.dup = invs.some(v => v.vendor === it.vendor && (v.amount ?? null) === it.amount && (v.due || '') === it.due && (v.note || '').startsWith(it.note.slice(0, 30)));
                    it.on = prev ? prev.on : !!it.vendor && !it.dup; return it; });
                q('.fi-iir').innerHTML = II.items.map((it, i) => {
                    const hints = [it.dup ? '<span class="fi-dup">schon vorhanden</span>' : '', !it.vendor ? '<span class="fi-dup">ohne Anbieter</span>' : '', it.amount == null ? 'Betrag fehlt' : '', !it.due && it.status !== 'paid' ? 'Fälligkeit fehlt' : '', /pause|prüf|pruef|mahn/i.test(it.statusRaw) ? esc(it.statusRaw) : ''].filter(Boolean).join(' · ');
                    return `<tr class="${it.on ? '' : 'fi-off'}"><td><input type="checkbox" data-ii="${i}" ${it.on ? 'checked' : ''} ${it.vendor ? '' : 'disabled'} aria-label="Zeile übernehmen"></td><td><b>${esc(it.vendor)}</b></td><td>${esc(it.note)}${it.ref ? `<br><small class="oa-mut">VZ ${esc(it.ref)}</small>` : ''}</td><td class="r">${it.amount == null ? '–' : eur(it.amount)}</td><td>${it.due ? new Date(it.due + 'T00:00:00').toLocaleDateString('de-DE') : '–'}</td>`
                        + `<td><span class="fi-st ${it.status}">${it.status === 'paid' ? 'bezahlt' : 'offen'}</span></td><td><select class="oa-in" data-iic="${i}">${CAT_OUT.map(c => `<option${c === it.category ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></td><td class="fi-hint">${hints}</td></tr>`; }).join('');
                count();
            };
            build(true);
            mo.box.addEventListener('change', e => { const t = e.target;
                if (t.dataset.map) { if (t.value === '') delete map[t.dataset.map]; else map[t.dataset.map] = +t.value; build(false); }
                else if (t.dataset.ii) { II.items[+t.dataset.ii].on = t.checked; t.closest('tr').classList.toggle('fi-off', !t.checked); count(); }
                else if (t.dataset.iic) II.items[+t.dataset.iic].category = t.value;
                else if (t.classList.contains('fi-iiall')) { II.items.forEach(x => { if (x.vendor) x.on = t.checked; }); build(false); } });
            q('.fi-iigo').addEventListener('click', async () => {
                const list = II.items.filter(x => x.on); if (!list.length) return; const btn = q('.fi-iigo'); btn.disabled = true; btn.textContent = 'Übernehme …';
                try {
                    for (let i = 0; i < list.length; i += 400) { const b = db.batch();
                        list.slice(i, i + 400).forEach(it => { const note = [it.note, it.hint, /pause|prüf|pruef/i.test(it.statusRaw) ? it.statusRaw : ''].filter(Boolean).join(' · ').slice(0, 200);
                            const d = { vendor: it.vendor, amount: it.amount, date: it.date || '', due: it.due || '', category: it.category, number: it.number || '', iban: it.iban || '', ref: it.ref || '', note, autoBook: it.status !== 'paid', status: it.status, owner: U.email, source: 'import', createdAt: TS(), updatedAt: TS() };
                            if (it.status === 'paid') d.paidAt = it.due || iso(new Date()); b.set(db.collection('invoices').doc(), d); });
                        await b.commit(); }
                    mo.close(); toast(root, `${list.length} Rechnung${list.length === 1 ? '' : 'en'} importiert`); log('Rechnungen importiert', { anzahl: list.length }); invF = 'open'; render();
                } catch (x) { toast(root, 'Fehler: ' + errMsg(x), true); btn.disabled = false; btn.textContent = 'Übernehmen'; }
            });
        }
        function exportCsv() { const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, l = monthTx(ym).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
            const rows = [['Datum', 'Empfänger', 'Zweck', 'Kategorie', 'Betrag'], ...l.map(t => [t.date, t.partner || '', t.purpose || '', t.category, String(t.amount).replace('.', ',')])];
            const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })), download: `Finanzen_${ym}.csv` }); document.body.appendChild(a); a.click(); a.remove(); }

        // ---------- Bedienung ----------
        body.addEventListener('click', e => {
            const tb = e.target.closest('[data-tab]'); if (tb) { tab = okTab(tb.dataset.tab) ? tb.dataset.tab : 'ov'; return render(); }
            const ymB = e.target.closest('[data-ym]'); if (ymB) { ym = ymB.dataset.ym; return render(); }
            const ct = e.target.closest('[data-cat]'); if (ct) { fCat = ct.dataset.cat; tab = 'tx'; return render(); }
            const et = e.target.closest('[data-etx]') || e.target.closest('tr[data-id]'); if (et) return editTx(et.dataset.etx || et.dataset.id);
            const fa = e.target.closest('[data-fa]'); if (fa) { const f = fixes.find(x => x.id === fa.dataset.fa), r = fa.getBoundingClientRect(); return API.ctx(r.left - 160, r.bottom + 4, [['fa-pen', 'Bearbeiten', () => editFix(f.id)], isDue(f, ym) && !isBooked(f, ym) && ['fa-check', 'Für diesen Monat buchen', () => bookDue(f)], ['fa-pause', f.active === false ? 'Fortsetzen' : 'Pausieren', () => run(() => db.collection('fixed_costs').doc(f.id).update({ active: f.active === false }))], null, ['fa-trash-can', 'Löschen', async () => { if (await uiConfirm(`„${f.name}“ löschen? Gebuchte Zahlungen bleiben.`, { danger: true, ok: 'Löschen' })) run(() => db.collection('fixed_costs').doc(f.id).delete()); }]].filter(Boolean)); }
            const ga = e.target.closest('[data-ga]'); if (ga) { const g = goals.find(x => x.id === ga.dataset.ga), r = ga.getBoundingClientRect(); return API.ctx(r.left - 160, r.bottom + 4, [['fa-pen', 'Bearbeiten', () => editGoal(g.id)], ['fa-trash-can', 'Löschen', async () => { if (await uiConfirm(`Sparziel „${g.name}“ löschen? Buchungen bleiben.`, { danger: true, ok: 'Löschen' })) run(() => db.collection('finance_goals').doc(g.id).delete()); }]]); }
            const da = e.target.closest('[data-da]'); if (da) { const d = debts.find(x => x.id === da.dataset.da), r = da.getBoundingClientRect(); return API.ctx(r.left - 160, r.bottom + 4, [['fa-pen', 'Bearbeiten', () => editDebt(d.id)], ['fa-trash-can', 'Löschen', async () => { if (await uiConfirm(`Schuld „${d.name}“ löschen?`, { danger: true, ok: 'Löschen' })) run(() => db.collection('finance_debts').doc(d.id).delete()); }]]); }
            const py = e.target.closest('[data-pay]'); if (py && !py.dataset.pay.startsWith('p:')) { const [k, id] = py.dataset.pay.split(':'), o = k === 'goal' ? goals.find(x => x.id === id) : debts.find(x => x.id === id); return editTx(null, { kind: 'out', category: k === 'goal' ? SAVE : DEBT, link: id, partner: o ? o.name : '', amount: k === 'debt' && o && o.rate ? o.rate : '' }); }
            const iv = e.target.closest('[data-invf]'); if (iv) { invF = iv.dataset.invf; return render(); }
            const ip = e.target.closest('[data-ipaid]'); if (ip) return invPaid(invs.find(x => x.id === ip.dataset.ipaid), true);
            const ia = e.target.closest('[data-ia]'); if (ia) { const v = invs.find(x => x.id === ia.dataset.ia), r = ia.getBoundingClientRect(); return API.ctx(r.left - 180, r.bottom + 4, [['fa-pen', 'Bearbeiten', () => editInv(v.id)], v.fileName && ['fa-eye', 'Datei ansehen', () => invOpen(v)], (v.iban || v.ref) && ['fa-copy', v.iban ? 'IBAN kopieren' : 'Verwendungszweck kopieren', () => navigator.clipboard.writeText(v.iban ? v.iban.replace(/\s/g, '') : v.ref).then(() => toast(root, 'Kopiert'))], v.status === 'paid' && ['fa-rotate-left', 'Wieder offen', () => invPaid(v, false)]].filter(Boolean)); }
            const pv = e.target.closest('[data-pview]'); if (pv) { const p = pays.find(x => x.id === pv.dataset.pview); if (p && /^data:/.test(p.fileData || '')) fetch(p.fileData).then(r => r.blob()).then(b => showBlob(b, p.fileName || 'Lohnabrechnung')); return; }
            const pd = e.target.closest('[data-pdel]'); if (pd) { const p = pays.find(x => x.id === pd.dataset.pdel); return uiConfirm('Lohnabrechnung und die zugehörige Buchung löschen?', { danger: true, ok: 'Löschen' }).then(ok => ok && run(async () => { await db.collection('payslips').doc(p.id).delete(); if (p.txId) await db.collection('finance_transactions').doc(p.txId).delete().catch(() => {}); })); }
            const k = e.target.closest('[data-k]'); if (!k) return;
            ({ mprev: () => { ym = addMon(ym, -1); render(); }, mnext: () => { ym = addMon(ym, 1); render(); }, addtx: () => editTx(null), addfix: () => editFix(null), bookall: () => bookDue(), addgoal: () => editGoal(null), adddebt: () => editDebt(null), budgets: editBudgets, addinv: () => editInv(null), addpay: addPay,
                more: () => { const r = k.getBoundingClientRect(); API.ctx(r.left - 200, r.bottom + 4, [['fa-file-import', 'Sparkassen-CSV importieren …', () => $('.fi-csv').click()], ['fa-file-csv', `CSV-Export ${monthLabel(ym)}`, exportCsv], null, ['fa-sliders', 'Budgets …', editBudgets]]); } }[k.dataset.k] || (() => {}))();
        });
        body.addEventListener('dblclick', e => { const f = e.target.closest('[data-fix]'); if (f) editFix(f.dataset.fix); const g = e.target.closest('[data-goal]'); if (g && !e.target.closest('button')) editGoal(g.dataset.goal); const v = e.target.closest('[data-inv]'); if (v && !e.target.closest('button')) editInv(v.dataset.inv); });
        $('.fi-csv').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importCsv(f); });
        body.addEventListener('change', e => { if (!e.target.classList.contains('fi-iimp')) return; const f = e.target.files[0]; e.target.value = ''; if (f) invImport(f); });
        const mine = c => db.collection(c).where('owner', '==', U.email), list = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
        const offs = [mine('finance_transactions').onSnapshot(s => { tx = list(s).map(t => ({ ...t, category: normCat(t.category, t.amount) })); render(); }, x => toast(root, errMsg(x), true)),
            !can(U, 'fin_sparen') ? none() : mine('finance_goals').onSnapshot(s => { goals = list(s).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de')); render(); }, () => {}),
            !can(U, 'fin_sparen') ? none() : mine('finance_debts').onSnapshot(s => { debts = list(s).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de')); render(); }, () => {}),
            !can(U, 'fin_lohn') ? none() : mine('payslips').onSnapshot(s => { pays = list(s); if (tab === 'pay') render(); }, () => {}),
            !can(U, 'fin_fix') ? none() : mine('fixed_costs').onSnapshot(s => { fixes = list(s).map(f => ({ ...f, category: normCat(f.category, f.amount) })); render(); }, () => {}),
            !can(U, 'fin_rechnungen') ? none() : mine('invoices').onSnapshot(s => { invs = list(s); render(); }, () => {}),
            db.collection('finance_settings').doc(U.uid).onSnapshot(d => { const raw = d.exists ? (d.data().budgets || {}) : {}; budgets = {}; Object.entries(raw).forEach(([k, v]) => { const n = normCat(k, -1); budgets[n] = (budgets[n] || 0) + v; }); render(); }, () => {})];
        const tabFromUrl = u => { const h = String(u || '').split('#')[1] || ''; const map = { rech: 'inv', rechnungen: 'inv', lohn: 'pay', fix: 'fix', sparen: 'sav', buchungen: 'tx', tx: 'tx', inv: 'inv', pay: 'pay', sav: 'sav' }; return map[h] || null; };
        const t0 = tabFromUrl(win.url); if (t0 && okTab(t0)) tab = t0;
        win.onUrl = u => { const t = tabFromUrl(u); if (t && okTab(t)) { tab = t; render(); } };
        win.onClose = () => offs.forEach(f => f());
        render();
    }
    JMOS_LAZY.register('finanzen', { ui, init(api, user) { API = api; U = user; } });
})();
