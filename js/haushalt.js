// js/haushalt.js – Haushalt: gemeinsamer Baustein für die Dashboard-Seite /haushalt.html und die OS-App (gleiche Oberfläche, gleiche Daten).
// Kern: Daten laden, Rechnungen (Vorrat, Medikamente, Haushaltsplan, Garantie), Übersicht, Vorrat, Einkauf, Barcode, Einstellungen.
// Weitere Reiter kommen aus js/haushalt-med.js (Medikamente) und js/haushalt-more.js (Haushaltsplan, Geräte, Zähler, Notfallvorrat).
// Alle Daten sind privat (owner = E-Mail), nichts wird geteilt. Sammlungen: hh_items, hh_shop, hh_meds, hh_chores, hh_devices, hh_meters.
(function () {
    'use strict';
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const p2 = n => String(n).padStart(2, '0');
    const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
    const today = () => iso(new Date());
    const addD = (s, n) => { const d = pD(s); d.setDate(d.getDate() + n); return iso(d); };
    const addM = (s, n) => { const d = pD(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
    const diff = (a, b) => Math.round((pD(b) - pD(a)) / 864e5);           // Tage von a bis b
    const fD = s => isDate(s) ? pD(s).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
    const fS = s => isDate(s) ? `${s.slice(8, 10)}.${s.slice(5, 7)}.` : '';
    const fW = s => isDate(s) ? pD(s).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '';
    const num = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('de-DE');
    const eur = v => (+v || 0).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
    const inDays = n => n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n < 0 ? `vor ${-n} Tagen` : `in ${n} Tagen`;
    const uid = () => Math.random().toString(36).slice(2, 10);

    const CATS = [['Lebensmittel', 'fa-wheat-awn', '#f59e0b'], ['Kühlware', 'fa-cheese', '#38bdf8'], ['Tiefkühl', 'fa-snowflake', '#7dd3fc'], ['Getränke', 'fa-bottle-water', '#22d3ee'], ['Drogerie', 'fa-pump-soap', '#f472b6'],
        ['Putzmittel', 'fa-spray-can-sparkles', '#a78bfa'], ['Haushalt', 'fa-toilet-paper', '#94a3b8'], ['Tierbedarf', 'fa-paw', '#fb923c'], ['Apotheke', 'fa-kit-medical', '#f87171'], ['Sonstiges', 'fa-box', '#a3e635']];
    const CAT = Object.fromEntries(CATS.map(c => [c[0], c]));
    const UNITS = ['Stück', 'Packung', 'Flasche', 'Dose', 'Glas', 'Beutel', 'Rolle', 'Tube', 'g', 'kg', 'ml', 'l'];
    const STEP = { g: 50, ml: 100, kg: 0.5, l: 0.5 };
    const DEF = { persons: ['Ich'], locs: ['Kühlschrank', 'Tiefkühler', 'Vorratsschrank', 'Küche', 'Bad', 'Keller', 'Abstellraum'], shops: ['Supermarkt', 'Drogerie', 'Apotheke', 'Baumarkt', 'Online'],
        warn: 3, medWarn: 7, autoShop: true, shopToStock: true, notfall: {}, notfallN: 0, basics: ['Wasser', 'Salz', 'Pfeffer', 'Öl', 'Zucker'], mealSlots: ['m', 'a'], remind: false };
    const prefs = U => { const p = (U.userPrefs && U.userPrefs.haushalt) || {}; return { ...DEF, ...p, persons: (p.persons && p.persons.length ? p.persons : DEF.persons), locs: p.locs && p.locs.length ? p.locs : DEF.locs, shops: p.shops && p.shops.length ? p.shops : DEF.shops }; };
    const COLS = { items: 'hh_items', shop: 'hh_shop', meds: 'hh_meds', chores: 'hh_chores', devices: 'hh_devices', meters: 'hh_meters', recipes: 'hh_recipes', meals: 'hh_meals', vehicles: 'hh_vehicles' };
    // Rechte: "haushalt" schaltet den ganzen Bereich frei, dazu je Reiter ein eigenes Recht (im Admin einzeln vergeben)
    const AREAS = [['vorrat', 'hh_vorrat', 'Vorrat'], ['einkauf', 'hh_einkauf', 'Einkaufsliste'], ['rezepte', 'hh_rezepte', 'Rezepte'], ['essen', 'hh_essen', 'Essensplan'], ['medis', 'hh_medis', 'Medikamente'], ['plan', 'hh_plan', 'Haushaltsplan'], ['geraete', 'hh_geraete', 'Geräte'], ['fahrzeug', 'hh_fahrzeug', 'Fahrzeug'], ['zaehler', 'hh_zaehler', 'Zähler'], ['notfall', 'hh_notfall', 'Notfallvorrat']];
    const COL_AREA = { items: 'vorrat', shop: 'einkauf', meds: 'medis', chores: 'plan', devices: 'geraete', meters: 'zaehler', recipes: 'rezepte', meals: 'essen', vehicles: 'fahrzeug' };
    const rights = U => { const ok = k => typeof can !== 'function' || can(U, k), base = ok('haushalt'), R = {}; AREAS.forEach(([a, k]) => { R[a] = base && ok(k); }); R.any = AREAS.some(([a]) => R[a]); return R; };

    // ---------- Rechnungen ----------
    // Vorrat: leer, knapp (am oder unter Mindestbestand), abgelaufen, läuft bald ab
    function itemState(it, P) {
        const q = +it.qty || 0, min = +it.min || 0, t = today(), d = isDate(it.best) ? diff(t, it.best) : null;
        return { empty: q <= 0, low: min > 0 ? q <= min : q <= 0, expired: d !== null && d < 0, soon: d !== null && d >= 0 && d <= P.warn, days: d };
    }
    // Medikamente: Einnahmezeiten, Tagesbedarf, Reichweite
    const SLOTS = [['m', 'Morgens', '08:00'], ['n', 'Mittags', '12:00'], ['a', 'Abends', '18:00'], ['z', 'Zur Nacht', '22:00']];
    const medActive = (m, d) => {
        if (m.kind === 'kit' || m.asNeeded) return false; if (m.start && d < m.start) return false; if (m.end && d > m.end) return false;
        if (m.rhythm === 'days') return (m.days || []).includes(pD(d).getDay());
        if (m.rhythm === 'every') { const n = Math.max(1, +m.every || 1); return diff(m.start || d, d) % n === 0; }
        return true;
    };
    const medDoses = (m, d) => medActive(m, d) ? SLOTS.filter(([k]) => +((m.plan || {})[k]) > 0).map(([k, l, t]) => ({ slot: k, label: l, time: (m.times || {})[k] || t, dose: +m.plan[k] })) : [];
    const medPerDay = m => {
        if (m.kind === 'kit' || m.asNeeded) return 0; const s = SLOTS.reduce((a, [k]) => a + (+((m.plan || {})[k]) || 0), 0);
        return m.rhythm === 'days' ? s * (m.days || []).length / 7 : m.rhythm === 'every' ? s / Math.max(1, +m.every || 1) : s;
    };
    function medState(m, P) {
        const t = today(), per = medPerDay(m), stock = Math.max(0, +m.stock || 0), ex = isDate(m.expires) ? diff(t, m.expires) : null, warn = m.warn != null && m.warn !== '' ? +m.warn : P.medWarn;
        let reach = null; if (per > 0) { const takenToday = Object.values((m.taken || {})[t] || {}).reduce((a, b) => a + (+b || 0), 0), restToday = Math.max(0, medDoses(m, t).reduce((a, x) => a + x.dose, 0) - takenToday);
            const days = stock < restToday ? 0 : Math.floor((stock - restToday) / per) + (restToday || takenToday ? 1 : 0); reach = { days, date: addD(t, Math.max(0, days - 1)) }; }
        const low = reach ? reach.days <= warn : (+m.min > 0 ? stock <= +m.min : stock <= 0);
        return { per, reach, low, empty: stock <= 0, expired: ex !== null && ex < 0, expSoon: ex !== null && ex >= 0 && ex <= 30, exDays: ex };
    }
    // Haushaltsplan: nächster Termin
    const UNIT_L = { d: ['Tag', 'Tage'], w: ['Woche', 'Wochen'], m: ['Monat', 'Monate'], y: ['Jahr', 'Jahre'] };
    const nextOf = (from, every, unit) => { const n = Math.max(1, +every || 1); return unit === 'd' ? addD(from, n) : unit === 'w' ? addD(from, 7 * n) : unit === 'y' ? addM(from, 12 * n) : addM(from, n); };
    const everyTxt = (n, u) => { n = Math.max(1, +n || 1); const l = UNIT_L[u] || UNIT_L.w; return n === 1 ? (u === 'd' ? 'täglich' : u === 'w' ? 'jede Woche' : u === 'm' ? 'jeden Monat' : 'jedes Jahr') : `alle ${n} ${l[1]}`; };
    const choreState = c => { const d = isDate(c.next) ? diff(today(), c.next) : 0; return { days: d, over: d < 0, due: d <= 0, soon: d > 0 && d <= 3 }; };
    const whoOf = c => (c.who && c.who.length ? c.who[(+c.turn || 0) % c.who.length] : '');
    const warrantyState = g => { const d = isDate(g.warranty) ? diff(today(), g.warranty) : null; return { days: d, ended: d !== null && d < 0, soon: d !== null && d >= 0 && d <= 60 }; };

    // Essensplan: ein Dokument je Woche (hh_meals: week, start, days: { 'JJJJ-MM-TT': { f|m|a|s: { r, n, p, done } } })
    const MSLOTS = [['f', 'Frühstück', 'fa-mug-hot'], ['m', 'Mittag', 'fa-bowl-food'], ['s', 'Snack', 'fa-cookie'], ['a', 'Abend', 'fa-utensils']];
    const weekStart = s => { const d = pD(s), wd = (d.getDay() + 6) % 7; return addD(s, -wd); };
    const weekKey = s => { const d = pD(weekStart(s)); d.setDate(d.getDate() + 3); const y = d.getFullYear(), j = new Date(y, 0, 4), w = 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); return `${y}-W${p2(w)}`; };
    const mealsOn = (D, day) => { const w = (D.meals || []).find(x => x.days && x.days[day]); const o = w ? w.days[day] : {}; return MSLOTS.filter(([k]) => o[k] && (o[k].n || o[k].r)).map(([k, l, i]) => ({ slot: k, label: l, icon: i, ...o[k] })); };
    // Fahrzeug: Kilometerstand, km pro Tag, Fälligkeiten (HU, Inspektion, Öl, Versicherung, Steuer, Reifenwechsel)
    const VDUE = [['hu', 'HU / TÜV', 'fa-clipboard-check'], ['service', 'Inspektion', 'fa-screwdriver-wrench'], ['oil', 'Ölwechsel', 'fa-oil-can'], ['ins', 'Versicherung', 'fa-shield-halved'], ['tax', 'Kfz-Steuer', 'fa-landmark']];
    const vehReadings = v => [...(v.fuelLog || []), ...(v.costLog || []), ...(v.kmLog || [])].filter(x => +x.km > 0 && isDate(x.d)).sort((a, b) => a.d.localeCompare(b.d) || a.km - b.km);
    const vehKm = v => Math.max(+v.startKm || 0, ...vehReadings(v).map(x => +x.km));
    const vehKmDay = v => { const r = vehReadings(v), t = today(), from = addD(t, -400), xs = r.filter(x => x.d >= from); if (xs.length < 2) return null; const a = xs[0], b = xs[xs.length - 1], dd = diff(a.d, b.d); return dd >= 20 && b.km > a.km ? (b.km - a.km) / dd : null; };
    function vehDues(v) {
        const t = today(), out = [], kmNow = vehKm(v), kpd = vehKmDay(v);
        VDUE.forEach(([k, l, i]) => { const d = (v.due || {})[k]; if (!d) return; let date = isDate(d.date) ? d.date : null, days = date ? diff(t, date) : null, kmLeft = null;
            if (+d.km > 0) { kmLeft = +d.km - kmNow; if (kpd) { const kd = Math.round(kmLeft / kpd); if (days === null || kd < days) { days = kd; date = addD(t, kd); } } else if (days === null || kmLeft <= 0) { days = kmLeft <= 0 ? 0 : (days === null ? 999 : days); } }
            if (days === null) return; out.push({ v, k, label: l, icon: i, date, days, kmLeft, km: +d.km || 0, byKm: +d.km > 0 && (!isDate(d.date) || date !== d.date) }); });
        if (v.tires === 'Sommer' || v.tires === 'Winter') { const y = +t.slice(0, 4), win = v.tires === 'Sommer'; let date = win ? `${y}-10-15` : `${y}-04-01`; if (diff(t, date) < -60) date = win ? `${y + 1}-10-15` : `${y + 1}-04-01`;
            out.push({ v, k: 'tires', label: `Reifenwechsel auf ${win ? 'Winter' : 'Sommer'}`, icon: 'fa-circle-dot', date, days: diff(t, date) }); }
        return out.sort((a, b) => a.days - b.days);
    }

    // Zusammenfassung für Übersicht, Widgets und Hinweise
    function summary(D, P) {
        const t = today(), its = D.items || [], meds = (D.meds || []).filter(m => !m.paused), out = {};
        out.low = its.filter(i => itemState(i, P).low).sort((a, b) => (+a.qty || 0) - (+b.qty || 0));
        out.expiring = its.filter(i => { const s = itemState(i, P); return s.expired || s.soon; }).sort((a, b) => (a.best || '').localeCompare(b.best || ''));
        const doses = []; meds.forEach(m => medDoses(m, t).forEach(x => doses.push({ m, ...x, done: !!(((m.taken || {})[t] || {})[x.slot]) })));
        doses.sort((a, b) => a.time.localeCompare(b.time) || (a.m.person || '').localeCompare(b.m.person || ''));
        out.doses = doses; out.dosesDone = doses.filter(x => x.done).length;
        out.medsLow = meds.filter(m => m.kind !== 'kit' && medState(m, P).low);
        out.kitIssues = (D.meds || []).filter(m => { const s = medState(m, P); return s.expired || s.expSoon || (m.kind === 'kit' && s.low); });
        out.chores = (D.chores || []).filter(c => !c.paused && choreState(c).due).sort((a, b) => (a.next || '').localeCompare(b.next || ''));
        out.choresSoon = (D.chores || []).filter(c => !c.paused && choreState(c).soon);
        out.warranty = (D.devices || []).filter(g => warrantyState(g).soon);
        out.shopOpen = (D.shop || []).filter(s => !s.done).length;
        out.meals = mealsOn(D, t);
        out.vehDue = (D.vehicles || []).flatMap(vehDues);
        // Zeitstrahl der nächsten 14 Tage
        const tl = [], end = addD(t, 14), add = (d, icon, c, text, tab) => { if (isDate(d) && d >= t && d <= end) tl.push({ d, icon, c, text, tab }); };
        its.forEach(i => add(i.best, 'fa-hourglass-half', '#fbbf24', `${i.name} läuft ab`, 'vorrat'));
        meds.forEach(m => { const s = medState(m, P); if (s.reach) add(s.reach.date, 'fa-pills', '#f87171', `${m.name}${m.person && P.persons.length > 1 ? ' (' + m.person + ')' : ''} ist aufgebraucht`, 'medis'); add(m.expires, 'fa-calendar-xmark', '#f87171', `${m.name}: Packung läuft ab`, 'medis'); });
        (D.chores || []).forEach(c => { if (!c.paused) add(c.next < t ? t : c.next, 'fa-broom', '#a3e635', c.name + (whoOf(c) ? ' · ' + whoOf(c) : ''), 'plan'); });
        (D.devices || []).forEach(g => add(g.warranty, 'fa-shield-halved', '#38bdf8', `Garantie endet: ${g.name}`, 'geraete'));
        out.vehDue.forEach(x => add(x.date < t ? t : x.date, x.icon, '#f97316', `${x.label}: ${x.v.name}${x.byKm ? ' (geschätzt nach km)' : ''}`, 'fahrzeug'));
        out.timeline = tl.sort((a, b) => a.d.localeCompare(b.d));
        return out;
    }
    // Hinweise (OS-Mitteilungen): höchstens einmal je Sache und Tag
    function reminders(D, P) {
        const S = summary(D, P), t = today(), r = [];
        S.medsLow.forEach(m => { const s = medState(m, P); r.push({ id: `hh:med:${m.id}:${t}`, icon: 'fa-pills', c: '#f87171', prio: s.reach && s.reach.days <= 2 ? 4 : 3, title: `${m.name}${m.person && P.persons.length > 1 ? ' (' + m.person + ')' : ''} wird knapp`,
            text: s.reach ? (s.reach.days <= 0 ? 'Heute aufgebraucht.' : `Reicht noch ${s.reach.days} ${s.reach.days === 1 ? 'Tag' : 'Tage'} (bis ${fS(s.reach.date)}).`) + (m.rx ? ' Rezept rechtzeitig holen.' : '') : 'Bestand fast leer.', tab: 'medis' }); });
        const pend = S.doses.filter(x => !x.done && x.time <= new Date().toTimeString().slice(0, 5));
        if (pend.length) r.push({ id: `hh:dose:${t}:${pend.map(x => x.m.id + x.slot).join(',')}`, icon: 'fa-clock', c: '#f472b6', prio: 3, title: 'Medikamente einnehmen', text: pend.slice(0, 3).map(x => `${x.m.name} (${x.label})`).join(', ') + (pend.length > 3 ? ` und ${pend.length - 3} weitere` : ''), tab: 'medis' });
        if (S.expiring.length) r.push({ id: `hh:mhd:${t}`, icon: 'fa-hourglass-half', c: '#fbbf24', prio: 2, title: `${S.expiring.length} ${S.expiring.length === 1 ? 'Artikel läuft' : 'Artikel laufen'} ab`, text: S.expiring.slice(0, 3).map(i => i.name).join(', '), tab: 'vorrat' });
        if (S.chores.length) r.push({ id: `hh:plan:${t}`, icon: 'fa-broom', c: '#a3e635', prio: 2, title: 'Heute im Haushalt', text: S.chores.slice(0, 3).map(c => c.name).join(', ') + (S.chores.length > 3 ? ' …' : ''), tab: 'plan' });
        S.vehDue.filter(x => x.days <= (x.k === 'hu' ? 30 : 14)).forEach(x => r.push({ id: `hh:veh:${x.v.id}:${x.k}:${x.date}`, icon: x.icon, c: '#f97316', prio: x.days < 0 ? 3 : 2, title: `${x.label}: ${x.v.name}`, text: x.days < 0 ? `überfällig seit ${fD(x.date)}` : `am ${fD(x.date)} (${inDays(x.days)})${x.kmLeft != null ? ` · noch ${num(Math.max(0, x.kmLeft))} km` : ''}`, tab: 'fahrzeug' }));
        S.warranty.forEach(g => r.push({ id: `hh:gar:${g.id}`, icon: 'fa-shield-halved', c: '#38bdf8', prio: 2, title: `Garantie endet: ${g.name}`, text: `am ${fD(g.warranty)} (${inDays(warrantyState(g).days)})`, tab: 'geraete' }));
        return r;
    }
    // Einmal alles laden (Widgets, Startseite, Hinweise)
    async function load(db, U) {
        const D = {}, R = rights(U); Object.defineProperty(D, 'R', { value: R });
        await Promise.all(Object.entries(COLS).map(async ([k, c]) => { if (!R[COL_AREA[k]]) { D[k] = []; return; } try { D[k] = (await db.collection(c).where('owner', '==', U.email).get()).docs.map(d => ({ id: d.id, ...d.data() })); } catch (x) { D[k] = []; } }));
        return D;
    }
    // Kleine Zusammenfassung (Startseite und OS-Widget)
    function miniHtml(D, P, R) {
        R = R || D.R || { vorrat: true, medis: true, plan: true, any: true };
        if (!R.any) return '<div class="hh-mini"><p class="hh-mini-e"><i class="fa-solid fa-lock"></i>Für den Haushalt fehlt die Berechtigung.</p></div>';
        const S = summary(D, P), tiles = [['medis', 'fa-pills', '#f472b6', S.doses.length ? `${S.dosesDone}/${S.doses.length}` : '–', 'Medikamente heute'], ['vorrat', 'fa-cart-shopping', '#a3e635', S.low.length, 'Nachkaufen'],
            ['vorrat', 'fa-hourglass-half', '#fbbf24', S.expiring.length, 'Läuft ab'], ['plan', 'fa-broom', '#38bdf8', S.chores.length, 'Heute fällig']].filter(t => R[t[0]]);
        if (!tiles.length) return `<div class="hh-mini"><p class="hh-mini-e"><i class="fa-solid fa-house-chimney"></i>Vorrat, Medikamente und Haushaltsplan sind für dich nicht freigegeben.</p></div>`;
        const list = [...S.doses.filter(x => !x.done).slice(0, 3).map(x => [x.time, 'fa-pills', '#f472b6', `${x.m.name} · ${x.dose}× ${x.label}`]), ...S.medsLow.slice(0, 2).map(m => ['', 'fa-triangle-exclamation', '#f87171', `${m.name} wird knapp`]),
            ...S.expiring.slice(0, 2).map(i => [fS(i.best), 'fa-hourglass-half', '#fbbf24', i.name]), ...S.chores.slice(0, 2).map(c => ['', 'fa-broom', '#38bdf8', c.name]), ...(R.essen ? S.meals.slice(0, 2).map(m => [m.label, 'fa-utensils', '#fb923c', m.n || 'Essen']) : [])].slice(0, 5);
        const empty = !(D.items || []).length && !(D.meds || []).length && !(D.chores || []).length, what = [R.vorrat && 'Vorrat', R.medis && 'Medikamente', R.plan && 'den Haushaltsplan'].filter(Boolean);
        return `<div class="hh-mini">${empty ? `<p class="hh-mini-e"><i class="fa-solid fa-house-chimney"></i>Noch nichts eingetragen. Leg ${what.length > 1 ? what.slice(0, -1).join(', ') + ' oder ' + what[what.length - 1] : what[0]} an.</p>`
            : `<div class="hh-mini-k">${tiles.map(([tab, i, c, v, l]) => `<button type="button" data-hh-open="${tab}" style="--c:${c}"><i class="fa-solid ${i}"></i><b>${v}</b><small>${l}</small></button>`).join('')}</div>`
            + (list.length ? `<div class="hh-mini-l">${list.map(([w, i, c, t]) => `<div><i class="fa-solid ${i}" style="color:${c}"></i><span>${esc(t)}</span>${w ? `<small>${esc(w)}</small>` : ''}</div>`).join('')}</div>` : '<p class="hh-mini-ok"><i class="fa-solid fa-circle-check"></i>Alles erledigt, nichts wird knapp.</p>')}</div>`;
    }

    // ---------- Oberfläche ----------
    const TABS = [['uebersicht', 'Übersicht', 'fa-house'], ['vorrat', 'Vorrat', 'fa-box-archive'], ['einkauf', 'Einkauf', 'fa-cart-shopping'], ['rezepte', 'Rezepte', 'fa-book-open'], ['essen', 'Essensplan', 'fa-utensils'], ['medis', 'Medikamente', 'fa-pills'], ['plan', 'Haushaltsplan', 'fa-broom'], ['geraete', 'Geräte', 'fa-plug'], ['fahrzeug', 'Fahrzeug', 'fa-car'], ['zaehler', 'Zähler', 'fa-gauge-high'], ['notfall', 'Notfallvorrat', 'fa-life-ring']];
    const views = {};

    function mount(root, ctx) {
        const { db, U } = ctx, R = rights(U), tabs = TABS.filter(t => t[0] === 'uebersicht' || R[t[0]]);
        if (!R.any) { root.innerHTML = `<div class="hh ${ctx.os ? 'hh-os' : 'hh-page'}"><p class="hh-empty"><i class="fa-solid fa-lock"></i>Für den Haushalt ist noch kein Bereich freigegeben. Das legt ein Admin unter Mitglieder fest.</p></div>`; return { destroy() {}, go() {}, A: null }; }
        const A = { ctx, db, U, R, tabs, D: { items: [], shop: [], meds: [], chores: [], devices: [], meters: [], recipes: [], meals: [], vehicles: [], shared: [] }, P: prefs(U), tab: (ctx.tab && tabs.some(t => t[0] === ctx.tab)) ? ctx.tab : (localStorage.getItem('hh_tab') || 'uebersicht'), st: {}, loaded: {} };
        if (!tabs.some(t => t[0] === A.tab)) A.tab = 'uebersicht';
        root.innerHTML = `<div class="hh ${ctx.os ? 'hh-os' : 'hh-page'}">${ctx.os ? '<div class="hh-h"><span class="hh-ico"><i class="fa-solid fa-house-chimney"></i></span><div><h2>Haushalt</h2><small>Vorrat, Einkauf, Rezepte, Medikamente, Fahrzeug und mehr</small></div></div>' : ''}
            <div class="hh-bar"><nav class="hh-tabs" role="tablist" aria-label="Bereiche">${tabs.map(([k, l, i]) => `<button type="button" role="tab" data-tab="${k}" title="${l}"><i class="fa-solid ${i}"></i><span>${l}</span><em class="hh-badge" data-badge="${k}"></em></button>`).join('')}</nav>
            <span class="hh-sp"></span><button type="button" class="hh-btn pri hh-new" data-a="new"><i class="fa-solid fa-plus"></i><span>Neu</span></button><button type="button" class="hh-ib" data-a="settings" title="Einstellungen" aria-label="Einstellungen"><i class="fa-solid fa-gear"></i></button></div>
            <div class="hh-main"></div></div>`;
        const box = root.querySelector('.hh'), main = root.querySelector('.hh-main');
        A.root = box; A.main = main;
        A.toast = (m, bad) => ctx.toast(m, bad);
        A.log = (a, d) => { try { ctx.log && ctx.log(a, d || {}); } catch (x) { /* egal */ } };
        A.err = x => A.toast('Fehler: ' + (x && x.code === 'permission-denied' ? 'Keine Berechtigung (Firestore-Regeln für den Haushalt fehlen noch?)' : (x && x.message) || x), true);
        A.ts = () => firebase.firestore.FieldValue.serverTimestamp();
        A.col = k => db.collection(COLS[k]);
        A.save = async (k, id, data) => { if (id) { await A.col(k).doc(id).update({ ...data, updatedAt: A.ts() }); return id; } const r = await A.col(k).add({ ...data, owner: U.email, createdAt: A.ts(), updatedAt: A.ts() }); return r.id; };
        A.del = (k, id) => A.col(k).doc(id).delete();
        A.savePrefs = async patch => { A.P = { ...A.P, ...patch }; const { ...p } = A.P; U.userPrefs = { ...(U.userPrefs || {}), haushalt: p }; await db.collection('users').doc(U.uid).update({ 'userPrefs.haushalt': p }); };
        A.render = () => render();
        A.go = (t, st) => { if (!tabs.some(x => x[0] === t)) t = 'uebersicht'; A.tab = t; if (st) A.st[t] = { ...(A.st[t] || {}), ...st }; try { localStorage.setItem('hh_tab', t); } catch (x) { /* egal */ } main.scrollTop = 0; render(); };
        A.modal = (html, o = {}) => modal(A, html, o);
        A.confirm = (t, o) => (typeof uiConfirm === 'function' ? uiConfirm(t, o) : Promise.resolve(confirm(t)));
        A.persons = () => A.P.persons;
        let shown = '';
        function render() {
            box.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === A.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
            const v = views[A.tab]; if (!v) { main.innerHTML = '<p class="hh-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p>'; return; }
            const keep = shown === A.tab ? main.scrollTop : 0, f = document.activeElement, fk = f && main.contains(f) && f.dataset.keep;
            const fv = fk ? f.value : null, fs = fk && f.selectionStart != null ? f.selectionStart : null;
            main.innerHTML = v.render(A); shown = A.tab; main.scrollTop = keep;
            if (fk) { const n = main.querySelector(`[data-keep="${fk}"]`); if (n) { n.value = fv; n.focus(); try { if (fs != null) n.setSelectionRange(fs, fs); } catch (x) { /* Datum */ } } }
            if (v.after) v.after(A, main);
            box.querySelector('.hh-new').hidden = !v.add; const nl = box.querySelector('.hh-new span'); if (v.addLabel) nl.textContent = v.addLabel; else nl.textContent = 'Neu';
            badges();
        }
        function badges() {
            const S = summary(A.D, A.P), n = { vorrat: S.low.length + S.expiring.filter(i => !S.low.includes(i)).length, einkauf: S.shopOpen, medis: S.doses.filter(x => !x.done).length + S.medsLow.length, plan: S.chores.length, geraete: S.warranty.length, fahrzeug: (S.vehDue || []).filter(x => x.days <= 14).length };
            box.querySelectorAll('[data-badge]').forEach(b => { const v = n[b.dataset.badge] || 0; b.textContent = v > 99 ? '99+' : v || ''; b.hidden = !v; });
        }
        A.summary = () => summary(A.D, A.P);
        // Live-Daten
        Object.keys(COLS).forEach(k => { if (!R[COL_AREA[k]]) A.loaded[k] = true; });
        const offs = Object.entries(COLS).filter(([k]) => R[COL_AREA[k]]).map(([k, c]) => db.collection(c).where('owner', '==', U.email).onSnapshot(s => { A.D[k] = s.docs.map(d => ({ id: d.id, ...d.data() })); A.loaded[k] = true; if (!A.modalOpen || !views[A.tab].calm) render(); }, x => { A.loaded[k] = true; if (x && x.code === 'permission-denied') A.denied = true; render(); }));
        if (R.rezepte) offs.push(db.collection(COLS.recipes).where('shared', '==', true).onSnapshot(s => { A.D.shared = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.owner !== U.email); if (!A.modalOpen || !views[A.tab].calm) render(); }, () => { A.D.shared = []; }));
        // Bedienung
        box.addEventListener('click', ev => {
            const t = ev.target.closest('[data-tab]'); if (t && box.contains(t) && !t.closest('.hh-mod')) return A.go(t.dataset.tab);
            const el = ev.target.closest('[data-a]'); if (!el || !box.contains(el) || el.closest('.hh-mod')) return;
            const a = el.dataset.a, v = views[A.tab];
            if (a === 'new') return v.add && v.add(A);
            if (a === 'settings') return settings(A);
            if (a === 'go') return A.go(el.dataset.t, el.dataset.f ? { f: el.dataset.f } : null);
            const fn = (v.actions && v.actions[a]) || G[a]; if (fn) fn(A, el, ev);
        });
        box.addEventListener('input', ev => { const v = views[A.tab], el = ev.target.closest('[data-i]'); if (el && v.inputs && v.inputs[el.dataset.i] && !el.closest('.hh-mod')) v.inputs[el.dataset.i](A, el, ev); });
        box.addEventListener('change', ev => { const v = views[A.tab], el = ev.target.closest('[data-c]'); if (el && v.changes && v.changes[el.dataset.c] && !el.closest('.hh-mod')) v.changes[el.dataset.c](A, el, ev); });
        box.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('[data-enter]') && !ev.target.closest('.hh-mod')) { ev.preventDefault(); const v = views[A.tab], fn = v.actions && v.actions[ev.target.dataset.enter]; if (fn) fn(A, ev.target, ev); } });
        const minute = setInterval(() => { if (!box.isConnected) return clearInterval(minute); if (!A.modalOpen && (A.tab === 'uebersicht' || A.tab === 'medis') && !box.contains(document.activeElement)) render(); }, 60000);
        render();
        return { destroy: () => { offs.forEach(o => { try { o(); } catch (x) { /* egal */ } }); clearInterval(minute); }, go: A.go, A };
    }

    // Dialog im Haushalt (in der OS-App im Fenster, auf der Seite über allem)
    function modal(A, html, o) {
        const m = document.createElement('div'); m.className = 'hh-mod'; m.innerHTML = `<div class="hh-box${o.wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
        A.root.appendChild(m); A.modalOpen = (A.modalOpen || 0) + 1; const prev = document.activeElement;
        const onDoc = e => { if (e.key === 'Escape' && m.isConnected && [...A.root.querySelectorAll('.hh-mod')].pop() === m && !document.querySelector('.uidlg')) { e.preventDefault(); close(); } };
        document.addEventListener('keydown', onDoc);
        const close = () => { if (!m.isConnected) return; document.removeEventListener('keydown', onDoc); m.remove(); A.modalOpen--; if (o.onClose) o.onClose(); try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (x) { /* egal */ } if (!A.modalOpen) A.render(); };
        m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
        m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        setTimeout(() => { const f = m.querySelector('[autofocus], input:not([type=checkbox]):not([type=hidden]):not([readonly]), select, textarea'); if (f && matchMedia('(pointer: fine)').matches) f.focus(); }, 40);
        return { box: m.querySelector('.hh-box'), close, el: m };
    }
    const sel = (name, list, cur, o = {}) => `<select class="hh-in" name="${name}"${o.req ? ' required' : ''}>${o.none ? `<option value="">${o.none}</option>` : ''}${list.map(v => { const [k, l] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(k)}"${String(k) === String(cur ?? '') ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    const field = (label, inner, w) => `<label class="hh-f${w ? ' w' : ''}"><span>${label}</span>${inner}</label>`;
    const catIcon = c => (CAT[c] || CAT.Sonstiges);
    const qtyTxt = it => `${num(it.qty)} ${it.unit || 'Stück'}`;

    // ---------- Gemeinsame Aktionen ----------
    async function addToShop(A, it, qty) {
        if (!A.R.einkauf) return false;
        const open = A.D.shop.find(s => !s.done && ((it.id && s.item === it.id) || (s.name || '').toLowerCase() === (it.name || '').toLowerCase()));
        if (open) { A.toast(`„${it.name}“ steht schon auf der Einkaufsliste`); return false; }
        const min = +it.min || 0, u = it.unit || 'Stück'; let q = qty || Math.max(1, Math.max(min * 2, min + 1) - Math.max(0, +it.qty || 0));
        if (!qty && (u === 'g' || u === 'ml') && q < 100) q = 500; else if (!qty && (u === 'kg' || u === 'l') && q < 1) q = 1;   // sinnvolle Menge statt „1 g“
        await A.save('shop', null, { name: it.name, qty: Math.round(q * 100) / 100, unit: it.unit || 'Stück', cat: it.cat || 'Sonstiges', shopName: it.shopName || '', item: it.id || '', done: false });
        return true;
    }
    async function changeQty(A, it, delta) {
        const q = Math.max(0, Math.round(((+it.qty || 0) + delta) * 100) / 100), was = itemState(it, A.P).low;
        try { await A.save('items', it.id, { qty: q }); const now = itemState({ ...it, qty: q }, A.P).low;
            if (A.P.autoShop && now && !was && (+it.min > 0 || q <= 0)) { if (await addToShop(A, { ...it, qty: q })) A.toast(`„${it.name}“ ist knapp und steht jetzt auf der Einkaufsliste`); }
        } catch (x) { A.err(x); }
    }
    async function takeDose(A, m, d, slot, dose) {
        const taken = JSON.parse(JSON.stringify(m.taken || {})), day = taken[d] || (taken[d] = {}), had = +day[slot] || 0; let stock = +m.stock || 0;
        if (had && slot !== 'b') { stock += had; delete day[slot]; } else { const n = +dose || 1; day[slot] = slot === 'b' ? had + n : n; stock = Math.max(0, stock - n); }
        if (!Object.keys(day).length) delete taken[d];
        const cut = addD(today(), -60); Object.keys(taken).forEach(k => { if (k < cut) delete taken[k]; });       // nur die letzten 60 Tage aufheben
        try { await A.save('meds', m.id, { taken, stock: Math.round(stock * 100) / 100 }); if (!had || slot === 'b') { const s = medState({ ...m, stock, taken }, A.P); if (s.low && !medState(m, A.P).low) A.toast(`${m.name} wird knapp${s.reach ? ` – reicht noch ${s.reach.days} ${s.reach.days === 1 ? 'Tag' : 'Tage'}` : ''}`); } } catch (x) { A.err(x); }
    }
    async function choreDone(A, c, undo) {
        const t = today();
        const d = undo ? { next: c.prevNext || c.next, last: c.prevLast || '', turn: Math.max(0, (+c.turn || 0) - 1), hist: (c.hist || []).slice(1) }
            : { prevNext: c.next || '', prevLast: c.last || '', last: t, next: nextOf(c.fixed && isDate(c.next) && c.next > t ? c.next : t, c.every, c.unit), turn: (+c.turn || 0) + 1, hist: [t, ...(c.hist || [])].slice(0, 12) };
        try { await A.save('chores', c.id, d); if (!undo) A.toast(`Erledigt: ${c.name} · nächstes Mal ${fS(d.next)}${c.who && c.who.length > 1 ? ' (' + c.who[d.turn % c.who.length] + ')' : ''}`); } catch (x) { A.err(x); }
    }
    // Eintrag im Kalender (privat), z. B. „Rezept holen“ oder „Garantie endet“
    async function toCalendar(A, title, date, notes) {
        if (typeof can === 'function' && !can(A.U, 'termine')) return A.toast('Für den Kalender fehlt die Berechtigung.', true);
        try { await A.db.collection('events').add({ title: title.slice(0, 200), date, time: '', endTime: '', repeat: 'none', interval: 1, until: '', days: [], location: '', notes: (notes || '').slice(0, 2000), remind: 0, share: 'private', isPublic: false, members: [], calendarId: '', color: '', owner: A.U.email, ownerName: A.U.name || '', createdAt: A.ts() });
            A.toast(`Im Kalender eingetragen: ${title} am ${fD(date)}`); A.log('Haushalt: Kalendereintrag', { title }); } catch (x) { A.err(x); }
    }
    const G = {
        itemPlus: (A, el) => { const it = A.D.items.find(x => x.id === el.dataset.id); if (it) changeQty(A, it, STEP[it.unit] || 1); },
        itemMinus: (A, el) => { const it = A.D.items.find(x => x.id === el.dataset.id); if (it) changeQty(A, it, -(STEP[it.unit] || 1)); },
        itemEdit: (A, el) => itemEdit(A, A.D.items.find(x => x.id === el.dataset.id)),
        toShop: async (A, el) => { const it = A.D.items.find(x => x.id === el.dataset.id); if (it) try { if (await addToShop(A, it)) A.toast(`„${it.name}“ steht auf der Einkaufsliste`); } catch (x) { A.err(x); } },
        allToShop: async A => { let n = 0; try { for (const it of summary(A.D, A.P).low) if (await addToShop(A, it)) n++; A.toast(n ? `${n} ${n === 1 ? 'Artikel' : 'Artikel'} auf die Einkaufsliste gesetzt` : 'Alles steht schon auf der Einkaufsliste'); } catch (x) { A.err(x); } },
        dose: (A, el) => { const m = A.D.meds.find(x => x.id === el.dataset.id); if (m) takeDose(A, m, el.dataset.d || today(), el.dataset.s, +el.dataset.n || 1); },
        choreDone: (A, el) => { const c = A.D.chores.find(x => x.id === el.dataset.id); if (c) choreDone(A, c); },
    };

    // ---------- Übersicht ----------
    views.uebersicht = {
        render(A) {
            const S = A.summary(), t = today(), P = A.P, R = A.R, emptyAll = !A.D.items.length && !A.D.meds.length && !A.D.chores.length && !A.D.devices.length && !A.D.meters.length;
            const pair = (a, b) => a && b ? `<div class="hh-grid2">${a}${b}</div>` : (a || b || '');
            const tile = (tab, f, i, c, v, l, sub) => `<button type="button" class="hh-kpi" data-a="go" data-t="${tab}"${f ? ` data-f="${f}"` : ''} style="--c:${c}"><i class="fa-solid ${i}"></i><b>${v}</b><span>${l}</span><small>${sub}</small></button>`;
            let h = A.denied ? '<div class="hh-warn"><i class="fa-solid fa-lock"></i><span>Die Daten können nicht geladen werden. Wahrscheinlich fehlen die Firestore-Regeln für den Haushalt noch.</span></div>' : '';
            const kp = [R.medis && tile('medis', '', 'fa-pills', '#f472b6', S.doses.length ? `${S.dosesDone}/${S.doses.length}` : '–', 'Medikamente heute', S.medsLow.length ? `${S.medsLow.length} ${S.medsLow.length === 1 ? 'wird' : 'werden'} knapp` : 'alles ausreichend'),
                R.vorrat && tile('vorrat', 'low', 'fa-cart-arrow-down', '#a3e635', S.low.length, 'Nachkaufen', !R.einkauf ? 'unter dem Mindestbestand' : S.shopOpen ? `${S.shopOpen} auf der Einkaufsliste` : 'Einkaufsliste leer'),
                R.vorrat && tile('vorrat', 'exp', 'fa-hourglass-half', '#fbbf24', S.expiring.length, 'Läuft bald ab', `in den nächsten ${P.warn} Tagen`),
                R.plan && tile('plan', '', 'fa-broom', '#38bdf8', S.chores.length, 'Heute im Haushalt', S.choresSoon.length ? `${S.choresSoon.length} in den nächsten Tagen` : 'sonst nichts fällig'),
                R.geraete && tile('geraete', '', 'fa-shield-halved', '#818cf8', S.warranty.length, 'Garantie endet', 'in den nächsten 60 Tagen'),
                R.einkauf && !R.vorrat && tile('einkauf', '', 'fa-cart-shopping', '#a3e635', S.shopOpen, 'Einkaufsliste', 'offene Einträge')].filter(Boolean);
            if (kp.length) h += `<div class="hh-kpis">${kp.join('')}</div>`;
            if (emptyAll && !A.denied) return h + `<div class="hh-card hh-start"><h3><i class="fa-solid fa-house-chimney"></i>Los geht’s</h3><p>Trag ein, was du zuhause hast, welche Medikamente du nimmst und was regelmäßig erledigt werden muss. Der Haushalt rechnet aus, was knapp wird, und erinnert dich.</p>
                <div class="hh-starts">${[['vorrat', 'fa-box-archive', 'Vorrat anlegen', 'Lebensmittel, Drogerie, Putzmittel'], ['einkauf', 'fa-cart-shopping', 'Einkaufsliste', 'was du besorgen musst'], ['medis', 'fa-pills', 'Medikamente eintragen', 'mit Einnahmeplan und Bestand'], ['plan', 'fa-broom', 'Haushaltsplan', 'Vorlagen mit einem Klick'], ['geraete', 'fa-plug', 'Geräte', 'Garantie und Belege'], ['zaehler', 'fa-gauge-high', 'Zähler', 'Strom, Gas, Wasser'], ['notfall', 'fa-life-ring', 'Notfallvorrat prüfen', 'Checkliste für 10 Tage']].filter(x => R[x[0]]).slice(0, 4).map(([t2, i, l, s]) => `<button type="button" class="hh-act" data-a="go" data-t="${t2}"><span class="ic"><i class="fa-solid ${i}"></i></span><span>${l}<small>${s}</small></span></button>`).join('')}</div></div>`;
            const dose = x => `<button type="button" class="hh-dose${x.done ? ' on' : ''}" data-a="dose" data-id="${x.m.id}" data-s="${x.slot}" data-n="${x.dose}" data-d="${t}" aria-pressed="${x.done}"><i class="fa-${x.done ? 'solid fa-circle-check' : 'regular fa-circle'}"></i><span><b>${esc(x.m.name)}</b><small>${x.dose}× ${x.label} · ${x.time}${x.m.person && P.persons.length > 1 ? ' · ' + esc(x.m.person) : ''}</small></span></button>`;
            h += pair(R.medis && `<section class="hh-card"><h3><i class="fa-solid fa-pills"></i>Heute einnehmen<span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="go" data-t="medis">Tagesplan</button></h3>${S.doses.length ? `<div class="hh-doses">${S.doses.map(dose).join('')}</div>` : '<p class="hh-note">Heute steht keine Einnahme an.</p>'}
                ${S.medsLow.length ? `<div class="hh-alert"><i class="fa-solid fa-triangle-exclamation"></i><span>${S.medsLow.map(m => { const s = medState(m, P); return `<b>${esc(m.name)}</b> ${s.reach ? (s.reach.days <= 0 ? 'ist leer' : `reicht bis ${fS(s.reach.date)}`) : 'fast leer'}${m.rx ? ' (Rezept)' : ''}`; }).join(' · ')}</span></div>` : ''}</section>`,
                R.plan && `<section class="hh-card"><h3><i class="fa-solid fa-broom"></i>Heute im Haushalt<span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="go" data-t="plan">Haushaltsplan</button></h3>${S.chores.length ? S.chores.map(c => { const cs = choreState(c); return `<div class="hh-row"><span class="hh-ri" style="--c:#38bdf8"><i class="fa-solid fa-broom"></i></span><span class="hh-rt"><b>${esc(c.name)}</b><small>${cs.over ? `<span class="hh-bad">überfällig seit ${-cs.days} ${-cs.days === 1 ? 'Tag' : 'Tagen'}</span>` : 'heute'}${whoOf(c) ? ' · ' + esc(whoOf(c)) : ''}</small></span><button type="button" class="hh-btn sm" data-a="choreDone" data-id="${c.id}"><i class="fa-solid fa-check"></i>Erledigt</button></div>`; }).join('') : '<p class="hh-note">Heute ist nichts fällig.</p>'}</section>`);
            h += pair(R.essen && `<section class="hh-card"><h3><i class="fa-solid fa-utensils"></i>Heute essen<span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="go" data-t="essen">Essensplan</button></h3>${S.meals.length ? S.meals.map(m => { const r = m.r && [...A.D.recipes, ...A.D.shared].find(x => x.id === m.r); return `<div class="hh-row"><span class="hh-ri" style="--c:#fb923c"><i class="fa-solid ${m.icon}"></i></span><span class="hh-rt"><b>${esc(m.n || (r && r.name) || 'Essen')}</b><small>${m.label}${m.p ? ` · ${num(m.p)} ${+m.p === 1 ? 'Portion' : 'Portionen'}` : ''}${m.done ? ' · gekocht' : ''}</small></span>${r ? `<button type="button" class="hh-btn sm" data-a="recShow" data-id="${r.id}"><i class="fa-solid fa-book-open"></i>Rezept</button>` : ''}</div>`; }).join('') : '<p class="hh-note">Für heute ist noch nichts geplant.</p>'}</section>`,
                R.fahrzeug && A.D.vehicles.length && `<section class="hh-card"><h3><i class="fa-solid fa-car"></i>Fahrzeug<span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="go" data-t="fahrzeug">Alle Fälligkeiten</button></h3>${S.vehDue.slice(0, 4).map(x => `<div class="hh-row"><span class="hh-ri" style="--c:#f97316"><i class="fa-solid ${x.icon}"></i></span><span class="hh-rt"><b>${esc(x.label)}</b><small>${esc(x.v.name)} · ${x.days < 0 ? `<span class="hh-bad">überfällig</span>` : x.days <= 30 ? `<span class="hh-warn-t">${inDays(x.days)}</span>` : fD(x.date)}${x.byKm ? ' · nach km geschätzt' : ''}</small></span></div>`).join('') || '<p class="hh-note">Keine Termine eingetragen.</p>'}</section>`);
            if (R.vorrat) h += `<div class="hh-grid2"><section class="hh-card"><h3><i class="fa-solid fa-cart-arrow-down"></i>Nachkaufen<span class="hh-sp"></span>${S.low.length && R.einkauf ? '<button type="button" class="hh-lnk" data-a="allToShop">Alle auf die Einkaufsliste</button>' : ''}</h3>${S.low.length ? S.low.slice(0, 8).map(it => itemRow(A, it, true)).join('') + (S.low.length > 8 ? `<button type="button" class="hh-lnk hh-more" data-a="go" data-t="vorrat" data-f="low">Alle ${S.low.length} anzeigen</button>` : '') : '<p class="hh-note">Nichts ist knapp.</p>'}</section>
                <section class="hh-card"><h3><i class="fa-solid fa-hourglass-half"></i>Läuft bald ab</h3>${S.expiring.length ? S.expiring.slice(0, 8).map(it => itemRow(A, it, true)).join('') : `<p class="hh-note">In den nächsten ${P.warn} Tagen läuft nichts ab.</p>`}</section></div>`;
            const byD = {}; S.timeline.forEach(e => (byD[e.d] = byD[e.d] || []).push(e));
            h += `<section class="hh-card"><h3><i class="fa-solid fa-timeline"></i>Die nächsten 14 Tage</h3>${S.timeline.length ? `<div class="hh-tl">${Object.entries(byD).map(([d, es]) => `<div class="hh-tld"><div class="hh-tlh"><b>${d === t ? 'Heute' : d === addD(t, 1) ? 'Morgen' : fW(d)}</b><small>${fD(d)}</small></div><div>${es.map(e => `<button type="button" class="hh-tle" data-a="go" data-t="${e.tab}"><i class="fa-solid ${e.icon}" style="color:${e.c}"></i>${esc(e.text)}</button>`).join('')}</div></div>`).join('')}</div>` : '<p class="hh-note">In den nächsten zwei Wochen steht nichts an.</p>'}</section>`;
            return h;
        }
    };

    // ---------- Vorrat ----------
    function itemRow(A, it, compact) {
        const s = itemState(it, A.P), c = catIcon(it.cat), onList = A.D.shop.some(x => !x.done && (x.item === it.id));
        const tags = [s.empty ? '<span class="hh-tag r">leer</span>' : s.low ? '<span class="hh-tag a">knapp</span>' : '', s.expired ? `<span class="hh-tag r">abgelaufen ${fS(it.best)}</span>` : s.soon ? `<span class="hh-tag a">MHD ${inDays(s.days)}</span>` : ''].join('');
        const sub = [compact ? '' : it.loc, it.best && !s.expired && !s.soon ? 'MHD ' + fS(it.best) : '', +it.min > 0 ? `mind. ${num(it.min)}` : '', compact ? it.loc : ''].filter(Boolean).join(' · ');
        return `<div class="hh-row hh-item${s.empty ? ' empty' : ''}">${it.img ? `<img class="hh-rimg" src="${esc(it.img)}" alt="" loading="lazy">` : `<span class="hh-ri" style="--c:${c[2]}"><i class="fa-solid ${c[1]}"></i></span>`}
            <button type="button" class="hh-rt" data-a="itemEdit" data-id="${it.id}"><b>${esc(it.name)}</b><small>${tags}${esc(sub)}</small></button>
            ${!A.R.einkauf ? '' : s.low && !onList ? `<button type="button" class="hh-ib sm" data-a="toShop" data-id="${it.id}" title="Auf die Einkaufsliste" aria-label="${esc(it.name)} auf die Einkaufsliste"><i class="fa-solid fa-cart-plus"></i></button>` : onList ? '<span class="hh-ib sm on" title="Steht auf der Einkaufsliste"><i class="fa-solid fa-cart-shopping"></i></span>' : ''}
            <span class="hh-qty"><button type="button" data-a="itemMinus" data-id="${it.id}" aria-label="Weniger ${esc(it.name)}"><i class="fa-solid fa-minus"></i></button><b>${num(it.qty)}<small>${esc(it.unit || 'Stück')}</small></b><button type="button" data-a="itemPlus" data-id="${it.id}" aria-label="Mehr ${esc(it.name)}"><i class="fa-solid fa-plus"></i></button></span></div>`;
    }
    const QUICK = [['Milch', 'Kühlware', 'Kühlschrank', 'l', 1], ['Eier', 'Kühlware', 'Kühlschrank', 'Stück', 6], ['Butter', 'Kühlware', 'Kühlschrank', 'Stück', 1], ['Brot', 'Lebensmittel', 'Küche', 'Stück', 1], ['Nudeln', 'Lebensmittel', 'Vorratsschrank', 'Packung', 2], ['Reis', 'Lebensmittel', 'Vorratsschrank', 'Packung', 1],
        ['Kaffee', 'Lebensmittel', 'Vorratsschrank', 'Packung', 1], ['Wasser', 'Getränke', 'Keller', 'Flasche', 6], ['Toilettenpapier', 'Haushalt', 'Bad', 'Rolle', 8], ['Spülmittel', 'Putzmittel', 'Küche', 'Flasche', 1], ['Waschmittel', 'Putzmittel', 'Keller', 'Packung', 1], ['Zahnpasta', 'Drogerie', 'Bad', 'Tube', 1], ['Duschgel', 'Drogerie', 'Bad', 'Flasche', 1], ['Müllbeutel', 'Haushalt', 'Küche', 'Rolle', 1]];
    views.vorrat = {
        add: A => itemEdit(A, null), addLabel: 'Artikel',
        render(A) {
            const st = A.st.vorrat || (A.st.vorrat = { f: 'all', q: '', g: 'loc' }), q = (st.q || '').toLowerCase(), P = A.P;
            let list = A.D.items.filter(i => !q || (i.name || '').toLowerCase().includes(q) || (i.note || '').toLowerCase().includes(q) || (i.code || '') === q);
            if (st.f === 'low') list = list.filter(i => itemState(i, P).low); else if (st.f === 'exp') list = list.filter(i => { const s = itemState(i, P); return s.expired || s.soon; }); else if (st.f && st.f.startsWith('loc:')) list = list.filter(i => (i.loc || '') === st.f.slice(4));
            const locs = [...new Set([...P.locs, ...A.D.items.map(i => i.loc).filter(Boolean)])].filter(l => A.D.items.some(i => i.loc === l));
            const chip = (k, l, n) => `<button type="button" class="hh-chip${st.f === k ? ' on' : ''}" data-a="vf" data-f="${esc(k)}">${esc(l)}${n != null ? ` <em>${n}</em>` : ''}</button>`, S = A.summary();
            let h = `<div class="hh-tools"><input class="hh-in hh-search" type="search" placeholder="Im Vorrat suchen …" value="${esc(st.q)}" data-i="q" data-keep="vq" aria-label="Im Vorrat suchen"><button type="button" class="hh-btn" data-a="scan"><i class="fa-solid fa-barcode"></i>Scannen</button>
                <div class="hh-seg"><button type="button" class="${st.g === 'loc' ? 'on' : ''}" data-a="vg" data-g="loc">nach Ort</button><button type="button" class="${st.g === 'cat' ? 'on' : ''}" data-a="vg" data-g="cat">nach Kategorie</button></div></div>
                <div class="hh-chips">${chip('all', 'Alle', A.D.items.length)}${chip('low', 'Knapp oder leer', S.low.length)}${chip('exp', 'Läuft ab', S.expiring.length)}${locs.map(l => chip('loc:' + l, l)).join('')}</div>`;
            if (!A.D.items.length) return h + `<div class="hh-card hh-start"><h3><i class="fa-solid fa-box-archive"></i>Noch kein Vorrat</h3><p>Leg an, was du zuhause hast. Mit <b>Mindestbestand</b> setzt der Haushalt Artikel automatisch auf die Einkaufsliste, sobald sie knapp werden. Tipp: Tippe unten auf häufige Artikel oder scanne den Strichcode.</p>
                <div class="hh-chips">${QUICK.map((x, i) => `<button type="button" class="hh-chip" data-a="quickItem" data-i2="${i}"><i class="fa-solid fa-plus"></i>${x[0]}</button>`).join('')}</div></div>`;
            if (!list.length) return h + '<p class="hh-empty"><i class="fa-solid fa-magnifying-glass"></i>Nichts gefunden.</p>';
            const key = i => st.g === 'cat' ? (i.cat || 'Sonstiges') : (i.loc || 'Ohne Ort'), groups = {};
            list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de')).forEach(i => (groups[key(i)] = groups[key(i)] || []).push(i));
            const order = st.g === 'cat' ? CATS.map(c => c[0]) : [...P.locs, 'Ohne Ort'];
            return h + Object.keys(groups).sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || a.localeCompare(b)).map(g => `<section class="hh-card hh-grp"><h3><i class="fa-solid ${st.g === 'cat' ? catIcon(g)[1] : 'fa-location-dot'}"></i>${esc(g)}<small>${groups[g].length}</small></h3>${groups[g].map(it => itemRow(A, it)).join('')}</section>`).join('');
        },
        inputs: { q: (A, el) => { A.st.vorrat.q = el.value; clearTimeout(A._qt); A._qt = setTimeout(() => A.render(), 180); } },
        actions: {
            vf: (A, el) => { A.st.vorrat.f = el.dataset.f; A.render(); }, vg: (A, el) => { A.st.vorrat.g = el.dataset.g; A.render(); },
            scan: A => scanFlow(A),
            quickItem: async (A, el) => { const [name, cat, loc, unit, qty] = QUICK[+el.dataset.i2]; try { await A.save('items', null, { name, cat, loc, unit, qty, min: qty > 1 ? Math.floor(qty / 2) : 0, best: '', note: '', code: '', img: '' }); A.toast(`${name} angelegt – Menge und Mindestbestand kannst du antippen und ändern`); } catch (x) { A.err(x); } }
        }
    };
    // Artikel anlegen oder ändern
    function itemEdit(A, it, pre) {
        const P = A.P, v = { name: '', cat: 'Lebensmittel', loc: P.locs[0], unit: 'Stück', qty: 1, min: 0, best: '', note: '', code: '', img: '', shopName: '', ...(it || {}), ...(pre || {}) };
        const m = A.modal(`<form><h3><i class="fa-solid fa-box-archive"></i>${it ? 'Artikel bearbeiten' : 'Neuer Artikel'}</h3><div class="hh-form">
            <label class="hh-f w"><span>Name</span><span class="hh-inr"><input class="hh-in" name="name" required maxlength="80" value="${esc(v.name)}" placeholder="z. B. Milch"><button type="button" class="hh-ib" data-scan title="Strichcode scannen" aria-label="Strichcode scannen"><i class="fa-solid fa-barcode"></i></button></span></label>
            ${field('Menge', `<input class="hh-in" type="number" name="qty" min="0" step="any" value="${+v.qty || 0}">`)}${field('Einheit', sel('unit', UNITS, v.unit))}
            ${field('Mindestbestand', `<input class="hh-in" type="number" name="min" min="0" step="any" value="${+v.min || 0}">`)}${field('Haltbar bis (MHD)', `<input class="hh-in" type="date" name="best" value="${esc(v.best)}">`)}
            ${field('Lagerort', `<input class="hh-in" name="loc" list="hh-locs" maxlength="40" value="${esc(v.loc)}"><datalist id="hh-locs">${P.locs.map(l => `<option value="${esc(l)}">`).join('')}</datalist>`)}${field('Kategorie', sel('cat', CATS.map(c => c[0]), v.cat))}
            ${field('Laden (optional)', `<input class="hh-in" name="shopName" list="hh-shops" maxlength="40" value="${esc(v.shopName)}"><datalist id="hh-shops">${P.shops.map(l => `<option value="${esc(l)}">`).join('')}</datalist>`)}${field('Strichcode', `<input class="hh-in" name="code" maxlength="20" value="${esc(v.code)}" inputmode="numeric">`)}
            ${field('Notiz', `<input class="hh-in" name="note" maxlength="200" value="${esc(v.note)}">`, true)}
            <p class="hh-note w">Ist die Menge am oder unter dem Mindestbestand, gilt der Artikel als knapp${P.autoShop && A.R.einkauf ? ' und kommt automatisch auf die Einkaufsliste' : ''}. 0 = nur, wenn er leer ist.</p></div>
            <div class="hh-acts">${it ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        m.box.querySelector('[data-scan]').addEventListener('click', async () => { const r = await scan(A); if (!r) return; fm.code.value = r.code; if (r.name) fm.name.value = r.name; if (r.cat) fm.cat.value = r.cat; v.img = r.img || v.img; });
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await A.confirm(`„${it.name}“ aus dem Vorrat löschen?`, { danger: true, ok: 'Löschen' }))) return; try { await A.del('items', it.id); m.close(); A.log('Haushalt: Artikel gelöscht', { name: it.name }); } catch (x) { A.err(x); } });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const data = { name: fm.name.value.trim(), qty: Math.max(0, +fm.qty.value || 0), unit: fm.unit.value, min: Math.max(0, +fm.min.value || 0), best: fm.best.value, loc: fm.loc.value.trim(), cat: fm.cat.value, shopName: fm.shopName.value.trim(), code: fm.code.value.replace(/\D/g, ''), note: fm.note.value.trim(), img: /^https:\/\//.test(v.img || '') ? v.img : '' };
            if (!data.name) return;
            try { const wasLow = it ? itemState(it, A.P).low : false, id = await A.save('items', it ? it.id : null, data); m.close();
                if (data.loc && !P.locs.includes(data.loc)) A.savePrefs({ locs: [...P.locs, data.loc] }).catch(() => {});
                if (P.autoShop && !wasLow && itemState(data, A.P).low && (data.min > 0 || data.qty <= 0)) { if (await addToShop(A, { ...data, id })) A.toast(`„${data.name}“ ist knapp und steht jetzt auf der Einkaufsliste`); }
                A.log(it ? 'Haushalt: Artikel geändert' : 'Haushalt: Artikel angelegt', { name: data.name });
            } catch (x) { A.err(x); } });
    }

    // ---------- Barcode ----------
    // Kamera (BarcodeDetector, wo der Browser ihn kann) oder Nummer eintippen; Name und Bild aus Open Food Facts bzw. Open Beauty Facts
    function scan(A) {
        return new Promise(res => {
            let stream = null, timer = 0, done = false; const can2 = 'BarcodeDetector' in window;
            const m = A.modal(`<h3><i class="fa-solid fa-barcode"></i>Strichcode scannen</h3>${can2 ? '<div class="hh-cam"><video playsinline muted></video><span class="hh-camf"></span></div><p class="hh-note hh-camt">Halte den Strichcode in den Rahmen.</p>' : '<p class="hh-note">Dieser Browser kann Strichcodes nicht mit der Kamera erkennen (am Handy geht es meist in Chrome). Tippe die Nummer unter dem Strichcode ein.</p>'}
                <form class="hh-inr"><input class="hh-in" name="code" inputmode="numeric" maxlength="20" placeholder="Nummer, z. B. 4000417025005" aria-label="Strichcode-Nummer"><button type="submit" class="hh-btn pri">Suchen</button></form><p class="hh-note hh-scanr"></p>
                <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button></div>`, { onClose: () => { clearInterval(timer); if (stream) stream.getTracks().forEach(t => t.stop()); if (!done) res(null); } });
            const out = m.box.querySelector('.hh-scanr');
            const finish = async code => {
                if (done) return; clearInterval(timer); out.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Suche Produkt …'; let r = { code };
                for (const host of ['world.openfoodfacts.org', 'world.openbeautyfacts.org']) {
                    try { const j = await (await fetch(`https://${host}/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_de,brands,quantity,image_front_small_url,categories_tags`)).json();
                        if (j && j.status === 1 && j.product) { const p = j.product, tags = (p.categories_tags || []).join(' ');
                            r = { code, name: [p.product_name_de || p.product_name, p.quantity].filter(Boolean).join(' ').slice(0, 80) || '', img: p.image_front_small_url || '',
                                cat: host.includes('beauty') ? 'Drogerie' : /beverage|water|drink/.test(tags) ? 'Getränke' : /frozen/.test(tags) ? 'Tiefkühl' : /dair|chees|yogurt|milk/.test(tags) ? 'Kühlware' : /pet-food/.test(tags) ? 'Tierbedarf' : 'Lebensmittel' }; break; } } catch (x) { /* offline: nur die Nummer */ }
                }
                done = true; m.close(); res(r);
            };
            m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const c = e.target.code.value.replace(/\D/g, ''); if (c.length >= 6) finish(c); else out.textContent = 'Bitte die ganze Nummer eingeben.'; });
            if (can2) navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async s => {
                stream = s; const v = m.box.querySelector('video'); v.srcObject = s; await v.play().catch(() => {});
                const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
                timer = setInterval(async () => { try { const c = await det.detect(v); if (c && c[0] && c[0].rawValue) finish(c[0].rawValue); } catch (x) { /* nächster Versuch */ } }, 350);
            }).catch(() => { const t = m.box.querySelector('.hh-camt'); if (t) t.textContent = 'Kein Zugriff auf die Kamera. Erlaube die Kamera oder tippe die Nummer ein.'; });
        });
    }
    async function scanFlow(A) {
        const r = await scan(A); if (!r) return; const it = A.D.items.find(i => i.code && i.code === r.code);
        if (!it) return itemEdit(A, null, { name: r.name || '', code: r.code, img: r.img || '', ...(r.cat ? { cat: r.cat } : {}) });
        const m = A.modal(`<h3><i class="fa-solid fa-barcode"></i>${esc(it.name)}</h3><p class="hh-note">Im Vorrat: <b>${qtyTxt(it)}</b>${it.loc ? ' · ' + esc(it.loc) : ''}</p>
            <div class="hh-bigqty"><button type="button" class="hh-btn" data-d="-1"><i class="fa-solid fa-minus"></i>Verbraucht</button><button type="button" class="hh-btn pri" data-d="1"><i class="fa-solid fa-plus"></i>Gekauft</button></div>
            <div class="hh-acts"><button type="button" class="hh-btn" data-edit>Bearbeiten</button><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Fertig</button></div>`);
        m.box.addEventListener('click', async e => { const b = e.target.closest('[data-d]'); if (b) { await changeQty(A, it, +b.dataset.d * (STEP[it.unit] || 1)); m.close(); } if (e.target.closest('[data-edit]')) { m.close(); itemEdit(A, it); } });
    }

    // ---------- Einkauf ----------
    views.einkauf = {
        render(A) {
            const st = A.st.einkauf || (A.st.einkauf = { shop: '' }), P = A.P, S = A.summary(), open = A.D.shop.filter(s => !s.done && (!st.shop || (s.shopName || '') === st.shop)), done = A.D.shop.filter(s => s.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
            const shops = [...new Set(A.D.shop.filter(s => !s.done).map(s => s.shopName).filter(Boolean))], names = [...new Set([...A.D.items.map(i => i.name), ...A.D.shop.map(s => s.name)])].sort();
            const fill = S.low.filter(it => !A.D.shop.some(s => !s.done && (s.item === it.id || (s.name || '').toLowerCase() === (it.name || '').toLowerCase())));
            let h = `<div class="hh-card"><div class="hh-add"><input class="hh-in" placeholder="Was brauchst du? z. B. Milch" list="hh-names" maxlength="80" data-enter="add" data-keep="sn" aria-label="Artikel für die Einkaufsliste"><datalist id="hh-names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
                <input class="hh-in hh-addq" type="number" min="0" step="any" value="1" aria-label="Menge" data-keep="sq"><select class="hh-in hh-adds" aria-label="Laden"><option value="">Laden …</option>${P.shops.map(s => `<option${s === st.lastShop ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select><button type="button" class="hh-btn pri" data-a="add"><i class="fa-solid fa-plus"></i><span>Hinzufügen</span></button></div>
                ${fill.length ? `<div class="hh-fill"><small>Knapp im Vorrat:</small>${fill.slice(0, 12).map(it => `<button type="button" class="hh-chip" data-a="toShop" data-id="${it.id}"><i class="fa-solid fa-plus"></i>${esc(it.name)}</button>`).join('')}</div>` : ''}</div>`;
            h += `<div class="hh-tools">${shops.length ? `<div class="hh-chips"><button type="button" class="hh-chip${!st.shop ? ' on' : ''}" data-a="sf" data-s="">Alle Läden</button>${shops.map(s => `<button type="button" class="hh-chip${st.shop === s ? ' on' : ''}" data-a="sf" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : '<span></span>'}<span class="hh-sp"></span>
                ${open.length ? '<button type="button" class="hh-btn" data-a="copy"><i class="fa-solid fa-copy"></i>Kopieren</button><button type="button" class="hh-btn" data-a="print"><i class="fa-solid fa-print"></i>Drucken</button>' : ''}</div>`;
            if (!A.D.shop.length) return h + '<p class="hh-empty"><i class="fa-solid fa-cart-shopping"></i>Die Einkaufsliste ist leer. Knappe Artikel aus dem Vorrat landen hier automatisch.</p>';
            const groups = {}; open.forEach(s => (groups[s.cat || 'Sonstiges'] = groups[s.cat || 'Sonstiges'] || []).push(s));
            const row = s => `<div class="hh-row hh-shop${s.done ? ' done' : ''}"><button type="button" class="hh-check" data-a="tick" data-id="${s.id}" aria-pressed="${!!s.done}" aria-label="${esc(s.name)} ${s.done ? 'wieder offen' : 'abhaken'}"><i class="fa-${s.done ? 'solid fa-square-check' : 'regular fa-square'}"></i></button>
                <span class="hh-rt"><b>${esc(s.name)}</b><small>${num(s.qty)} ${esc(s.unit || 'Stück')}${s.shopName ? ' · ' + esc(s.shopName) : ''}${s.item ? ' · <i class="fa-solid fa-box-archive" title="mit dem Vorrat verknüpft"></i>' : ''}${s.done && s.stocked ? ' · in den Vorrat übernommen' : ''}</small></span>
                ${s.done ? '' : `<span class="hh-qty sm"><button type="button" data-a="sq" data-d="-1" data-id="${s.id}" aria-label="Weniger"><i class="fa-solid fa-minus"></i></button><button type="button" data-a="sq" data-d="1" data-id="${s.id}" aria-label="Mehr"><i class="fa-solid fa-plus"></i></button></span>`}<button type="button" class="hh-ib sm" data-a="sdel" data-id="${s.id}" title="Entfernen" aria-label="Entfernen"><i class="fa-solid fa-xmark"></i></button></div>`;
            h += Object.keys(groups).sort((a, b) => ((CATS.findIndex(c => c[0] === a) + 1) || 99) - ((CATS.findIndex(c => c[0] === b) + 1) || 99)).map(g => `<section class="hh-card hh-grp"><h3><i class="fa-solid ${catIcon(g)[1]}"></i>${esc(g)}<small>${groups[g].length}</small></h3>${groups[g].map(row).join('')}</section>`).join('');
            if (!open.length) h += '<p class="hh-empty"><i class="fa-solid fa-circle-check"></i>Alles eingekauft.</p>';
            if (done.length) h += `<section class="hh-card hh-grp hh-done"><h3><i class="fa-solid fa-check"></i>Erledigt<small>${done.length}</small><span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="clearDone">Erledigte löschen</button></h3>${done.slice(0, 30).map(row).join('')}</section>`;
            return h;
        },
        actions: {
            add: async A => {
                const inp = A.main.querySelector('.hh-add input:not([type=number])'), name = inp.value.trim(); if (!name) return inp.focus();
                const qty = Math.max(0, +A.main.querySelector('.hh-addq').value || 1), shopName = A.main.querySelector('.hh-adds').value, it = A.D.items.find(i => (i.name || '').toLowerCase() === name.toLowerCase());
                A.st.einkauf.lastShop = shopName;
                try { await A.save('shop', null, { name: it ? it.name : name, qty, unit: it ? it.unit || 'Stück' : 'Stück', cat: it ? it.cat || 'Sonstiges' : guessCat(name), shopName: shopName || (it && it.shopName) || '', item: it ? it.id : '', done: false }); inp.value = ''; A.main.querySelector('.hh-addq').value = 1; } catch (x) { A.err(x); }
                setTimeout(() => { const n = A.main.querySelector('.hh-add input:not([type=number])'); if (n) n.focus(); }, 60);
            },
            sf: (A, el) => { A.st.einkauf.shop = el.dataset.s; A.render(); },
            sq: async (A, el) => { const s = A.D.shop.find(x => x.id === el.dataset.id); if (!s) return; const q = Math.max(0, (+s.qty || 0) + (+el.dataset.d) * (STEP[s.unit] || 1)); try { await A.save('shop', s.id, { qty: q }); } catch (x) { A.err(x); } },
            sdel: async (A, el) => { try { await A.del('shop', el.dataset.id); } catch (x) { A.err(x); } },
            tick: async (A, el) => {
                const s = A.D.shop.find(x => x.id === el.dataset.id); if (!s) return; const it = s.item && A.D.items.find(i => i.id === s.item);
                try {
                    if (!s.done) { let stocked = false; if (it && A.P.shopToStock) { await A.save('items', it.id, { qty: Math.round(((+it.qty || 0) + (+s.qty || 0)) * 100) / 100 }); stocked = true; }
                        await A.save('shop', s.id, { done: true, doneAt: new Date().toISOString(), stocked }); if (stocked) A.toast(`${it.name}: +${num(s.qty)} im Vorrat`); }
                    else { if (it && s.stocked) await A.save('items', it.id, { qty: Math.max(0, Math.round(((+it.qty || 0) - (+s.qty || 0)) * 100) / 100) }); await A.save('shop', s.id, { done: false, doneAt: '', stocked: false }); }
                } catch (x) { A.err(x); }
            },
            clearDone: async A => { try { const b = A.db.batch(); A.D.shop.filter(s => s.done).forEach(s => b.delete(A.col('shop').doc(s.id))); await b.commit(); } catch (x) { A.err(x); } },
            copy: async A => { const t = shopText(A); try { await navigator.clipboard.writeText(t); A.toast('Einkaufsliste kopiert – z. B. in den Messenger einfügen'); } catch (x) { A.toast('Kopieren hat nicht geklappt.', true); } },
            print: A => { const w = window.open('', '_blank'); if (!w) return A.toast('Bitte Pop-ups für diese Seite erlauben.', true); const open = A.D.shop.filter(s => !s.done), g = {}; open.forEach(s => (g[s.cat || 'Sonstiges'] = g[s.cat || 'Sonstiges'] || []).push(s));
                w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>Einkaufsliste</title><style>body{font-family:system-ui,sans-serif;color:#0f172a;padding:24px;max-width:640px}h1{font-size:22px;margin:0 0 4px}h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin:18px 0 6px;border-bottom:1px solid #e2e8f0;padding-bottom:3px}div{display:flex;gap:10px;padding:5px 0;font-size:15px}span.b{width:14px;height:14px;border:1.5px solid #0f172a;border-radius:3px;flex:none;margin-top:2px}small{color:#64748b;margin-left:auto}@media print{button{display:none}}</style></head><body><button onclick="print()">Drucken</button><h1>Einkaufsliste</h1><small>${new Date().toLocaleDateString('de-DE')}</small>
                    ${Object.entries(g).map(([c, l]) => `<h2>${esc(c)}</h2>${l.map(s => `<div><span class="b"></span>${esc(s.name)}<small>${num(s.qty)} ${esc(s.unit || '')}${s.shopName ? ' · ' + esc(s.shopName) : ''}</small></div>`).join('')}`).join('')}</body></html>`); w.document.close(); }
        }
    };
    const guessCat = n => { n = n.toLowerCase(); return /milch|käse|joghurt|quark|butter|sahne|wurst|schinken|eier/.test(n) ? 'Kühlware' : /tk |tiefkühl|pizza|eis\b/.test(n) ? 'Tiefkühl' : /wasser|saft|cola|bier|wein|limo/.test(n) ? 'Getränke' : /shampoo|duschgel|zahnpasta|deo|creme|seife|rasier/.test(n) ? 'Drogerie' : /spül|putz|reiniger|wasch|schwamm/.test(n) ? 'Putzmittel' : /papier|müllbeutel|folie|batterie|kerze/.test(n) ? 'Haushalt' : /tablette|apotheke|pflaster|rezept/.test(n) ? 'Apotheke' : /futter|katze|hund|streu/.test(n) ? 'Tierbedarf' : 'Lebensmittel'; };
    const shopText = A => { const g = {}; A.D.shop.filter(s => !s.done).forEach(s => (g[s.cat || 'Sonstiges'] = g[s.cat || 'Sonstiges'] || []).push(s)); return 'Einkaufsliste\n' + Object.entries(g).map(([c, l]) => `\n${c}:\n` + l.map(s => `☐ ${s.name} (${num(s.qty)} ${s.unit || ''})`).join('\n')).join('\n'); };

    // ---------- Einstellungen ----------
    function settings(A) {
        const P = A.P, list = a => a.join(', ');
        const m = A.modal(`<form><h3><i class="fa-solid fa-gear"></i>Einstellungen Haushalt</h3><div class="hh-form">
            ${field('Personen (für Medikamente und Haushaltsplan, mit Komma getrennt)', `<input class="hh-in" name="persons" maxlength="300" value="${esc(list(P.persons))}" placeholder="Ich, Lina, Ben">`, true)}
            ${field('Lagerorte', `<input class="hh-in" name="locs" maxlength="500" value="${esc(list(P.locs))}">`, true)}
            ${field('Läden', `<input class="hh-in" name="shops" maxlength="300" value="${esc(list(P.shops))}">`, true)}
            ${field('Warnen, wenn das MHD in … Tagen erreicht ist', `<input class="hh-in" type="number" name="warn" min="0" max="60" value="${P.warn}">`)}${field('Medikamente: warnen … Tage bevor sie leer sind', `<input class="hh-in" type="number" name="medWarn" min="1" max="60" value="${P.medWarn}">`)}
            ${field('Immer im Haus (für Rezepte, mit Komma getrennt)', `<input class="hh-in" name="basics" maxlength="400" value="${esc(list(P.basics || []))}">`, true)}
            <div class="hh-f w" data-ms><span>Mahlzeiten im Essensplan</span><span class="hh-inr">${MSLOTS.map(([k, l]) => `<label class="hh-chk"><input type="checkbox" name="ms_${k}"${(P.mealSlots || []).includes(k) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</span></div>
            <label class="hh-chk w"><input type="checkbox" name="autoShop"${P.autoShop ? ' checked' : ''}><span>Knappe Artikel automatisch auf die Einkaufsliste setzen</span></label>
            <label class="hh-chk w"><input type="checkbox" name="shopToStock"${P.shopToStock ? ' checked' : ''}><span>Abgehakte Einkäufe automatisch in den Vorrat übernehmen (bei verknüpften Artikeln)</span></label>
            <p class="hh-note w">Alle Einträge im Haushalt sind nur für dich sichtbar.</p></div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form'), split = v => [...new Set(v.split(',').map(x => x.trim()).filter(Boolean))].slice(0, 30), R = A.R;
        // nur zeigen, was zu den freigegebenen Bereichen passt
        [['persons', R.medis || R.plan], ['locs', R.vorrat], ['shops', R.vorrat || R.einkauf], ['warn', R.vorrat], ['medWarn', R.medis], ['autoShop', R.vorrat && R.einkauf], ['shopToStock', R.vorrat && R.einkauf], ['basics', R.rezepte || R.essen]].forEach(([n, on]) => { fm[n].closest('label').hidden = !on; }); m.box.querySelector('[data-ms]').hidden = !R.essen;
        fm.addEventListener('submit', async e => { e.preventDefault();
            const p = { persons: split(fm.persons.value).slice(0, 12), locs: split(fm.locs.value), shops: split(fm.shops.value), warn: Math.max(0, Math.min(60, +fm.warn.value || 0)), medWarn: Math.max(1, Math.min(60, +fm.medWarn.value || 7)), autoShop: fm.autoShop.checked, shopToStock: fm.shopToStock.checked, basics: split(fm.basics.value), mealSlots: MSLOTS.map(x => x[0]).filter(k => fm['ms_' + k].checked) };
            if (!p.mealSlots.length) p.mealSlots = ['a'];
            if (!p.persons.length) p.persons = ['Ich']; try { await A.savePrefs(p); m.close(); A.toast('Gespeichert'); A.log('Haushalt: Einstellungen geändert'); } catch (x) { A.err(x); } });
    }

    window.HH = { esc, iso, pD, isDate, today, addD, addM, diff, fD, fS, fW, num, eur, inDays, uid, CATS, CAT, UNITS, SLOTS, UNIT_L, prefs, itemState, medActive, medDoses, medPerDay, medState, nextOf, everyTxt, choreState, whoOf, warrantyState,
        summary, reminders, load, miniHtml, views, mount, rights, AREAS, G, modalFn: modal, MSLOTS, weekStart, weekKey, mealsOn, VDUE, vehKm, vehKmDay, vehDues, vehReadings, STEP, sel, field, catIcon, addToShop, takeDose, choreDone, toCalendar, guessCat, COLS };
})();
