// js/haushalt-auto.js – Haushalt: Fahrzeug (Tanken/Laden mit Verbrauch, Kosten, Kilometerstand, Fälligkeiten wie HU, Inspektion, Öl, Reifen, Versicherung, Steuer).
// hh_vehicles { name, kind, plate, make, model, year, fuel, tank, startKm, tires, due: { hu|service|oil|ins|tax: { date, km, im, ikm, cost } },
//               fuelLog: [{ id, d, km, q, cost, full, station, note }], costLog: [{ id, d, km, cat, cost, note }], kmLog: [{ id, d, km }] }
(function () {
    'use strict';
    const H = window.HH; if (!H) return;
    const { esc, today, addD, addM, diff, isDate, fD, fS, num, eur, inDays, uid, field, sel, VDUE, vehKm, vehKmDay, vehDues } = H;
    const KINDS = [['Auto', 'fa-car'], ['E-Auto', 'fa-car-side'], ['Motorrad', 'fa-motorcycle'], ['Roller', 'fa-motorcycle'], ['Transporter', 'fa-truck'], ['Wohnmobil', 'fa-caravan'], ['Fahrrad / E-Bike', 'fa-bicycle']];
    const FUELS = ['Benzin', 'Diesel', 'Elektro', 'Hybrid', 'Plug-in-Hybrid', 'Autogas (LPG)', 'Erdgas (CNG)'];
    const CCATS = [['Werkstatt', 'fa-screwdriver-wrench', '#f97316'], ['Inspektion', 'fa-clipboard-check', '#fb923c'], ['Reifen', 'fa-circle-dot', '#94a3b8'], ['Pflege & Wäsche', 'fa-spray-can-sparkles', '#38bdf8'], ['Parken', 'fa-square-parking', '#818cf8'],
        ['Maut & Vignette', 'fa-road', '#a78bfa'], ['Versicherung', 'fa-shield-halved', '#22d3ee'], ['Kfz-Steuer', 'fa-landmark', '#facc15'], ['Zubehör', 'fa-toolbox', '#a3e635'], ['Sonstiges', 'fa-receipt', '#cbd5e1']];
    const CC = Object.fromEntries(CCATS.map(c => [c[0], c]));
    const kindIcon = v => (KINDS.find(k => k[0] === v.kind) || KINDS[0])[1];
    const elec = v => v.fuel === 'Elektro';
    const qU = v => elec(v) ? 'kWh' : v.fuel === 'Erdgas (CNG)' ? 'kg' : 'l';
    const DUE_DEF = { hu: { im: 24 }, service: { im: 12, ikm: 15000 }, oil: { im: 12, ikm: 15000 }, ins: { im: 12 }, tax: { im: 12 } };
    const noFuel = v => v.kind === 'Fahrrad / E-Bike';

    // Verbrauch nach der Volltank-Methode (von voll zu voll)
    function consumption(v) {
        const f = (v.fuelLog || []).filter(x => +x.km > 0 && +x.q > 0).slice().sort((a, b) => a.km - b.km || a.d.localeCompare(b.d)), per = {};
        let last = -1, sumQ = 0, totQ = 0, totKm = 0;
        f.forEach((x, i) => { if (last >= 0) sumQ += +x.q; if (x.full !== false) { if (last >= 0) { const dist = x.km - f[last].km; if (dist > 0) { per[x.id] = sumQ / dist * 100; totQ += sumQ; totKm += dist; } } last = i; sumQ = 0; } });
        return { per, avg: totKm > 0 ? totQ / totKm * 100 : null };
    }
    function stats(v) {
        const t = today(), from = addM(t, -12), fuel = v.fuelLog || [], cost = v.costLog || [], c = consumption(v), kpd = vehKmDay(v);
        const yFuel = fuel.filter(x => x.d >= from).reduce((s, x) => s + (+x.cost || 0), 0), yCost = cost.filter(x => x.d >= from).reduce((s, x) => s + (+x.cost || 0), 0);
        const first = [...fuel, ...cost].map(x => x.d).filter(isDate).sort()[0], months = first ? Math.max(1, Math.min(12, diff(first > from ? first : from, t) / 30.4)) : 12;
        const lastF = fuel.filter(x => +x.q > 0 && +x.cost > 0).sort((a, b) => b.d.localeCompare(a.d))[0];
        const kmYear = kpd ? kpd * 365 : null, perMonth = (yFuel + yCost) / months;
        return { cons: c, per: c.per, avg: c.avg, perMonth, kmYear, kpd, per100: kmYear ? (perMonth * 12) / kmYear * 100 : null, price: lastF ? lastF.cost / lastF.q : null, yFuel, yCost };
    }
    function months12(v) {
        const t = today(), out = []; for (let i = 11; i >= 0; i--) { const m = addM(t.slice(0, 8) + '01', -i).slice(0, 7); out.push({ m, f: 0, c: 0 }); }
        const by = Object.fromEntries(out.map(x => [x.m, x]));
        (v.fuelLog || []).forEach(x => { const o = by[(x.d || '').slice(0, 7)]; if (o) o.f += +x.cost || 0; }); (v.costLog || []).forEach(x => { const o = by[(x.d || '').slice(0, 7)]; if (o) o.c += +x.cost || 0; });
        return out;
    }
    const dueState = x => x.days < 0 ? ['r', 'überfällig'] : x.days <= 30 ? ['a', inDays(x.days)] : ['', fD(x.date)];

    H.views.fahrzeug = {
        add: A => vehEdit(A, null), addLabel: 'Fahrzeug',
        render(A) {
            const st = A.st.fahrzeug || (A.st.fahrzeug = { id: '' }), vs = A.D.vehicles.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'));
            if (!vs.length) return `<div class="hh-card hh-start"><h3><i class="fa-solid fa-car"></i>Noch kein Fahrzeug</h3><p>Trag dein Auto, Motorrad oder E-Bike ein. Dann siehst du <b>Verbrauch und Kosten</b> und wirst an <b>TÜV, Inspektion, Reifenwechsel, Versicherung und Steuer</b> erinnert. Fällige Termine schätzt der Haushalt auch nach Kilometern.</p>
                <div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="vNew"><i class="fa-solid fa-plus"></i>Fahrzeug anlegen</button></div></div>`;
            const v = vs.find(x => x.id === st.id) || vs[0]; st.id = v.id;
            const S = stats(v), dues = vehDues(v), km = vehKm(v), U = qU(v), mo = months12(v), mx = Math.max(1, ...mo.map(x => x.f + x.c)), cons = S.per;
            let h = vs.length > 1 ? `<div class="hh-chips">${vs.map(x => `<button type="button" class="hh-chip${x.id === v.id ? ' on' : ''}" data-a="vSel" data-id="${x.id}"><i class="fa-solid ${kindIcon(x)}"></i>${esc(x.name)}</button>`).join('')}</div>` : '';
            h += `<section class="hh-card hh-veh"><div class="hh-vehh"><span class="hh-ri big" style="--c:#f97316"><i class="fa-solid ${kindIcon(v)}"></i></span><div class="hh-rt"><b>${esc(v.name)}</b><small>${[v.plate && `<span class="hh-plate">${esc(v.plate)}</span>`, esc([v.make, v.model].filter(Boolean).join(' ')), v.year, !noFuel(v) && esc(v.fuel || '')].filter(Boolean).join(' · ')}</small></div>
                <span class="hh-sp"></span><div class="hh-vkm"><small>Kilometerstand</small><b>${km ? num(km) + ' km' : '–'}</b></div></div>
                <div class="hh-acts start">${!noFuel(v) ? `<button type="button" class="hh-btn pri" data-a="vFuel" data-id="${v.id}"><i class="fa-solid ${elec(v) ? 'fa-charging-station' : 'fa-gas-pump'}"></i>${elec(v) ? 'Laden' : 'Tanken'}</button>` : ''}<button type="button" class="hh-btn" data-a="vCost" data-id="${v.id}"><i class="fa-solid fa-receipt"></i>Kosten</button><button type="button" class="hh-btn" data-a="vKm" data-id="${v.id}"><i class="fa-solid fa-gauge-high"></i>Kilometerstand</button><span class="hh-sp"></span><button type="button" class="hh-btn" data-a="vEdit" data-id="${v.id}"><i class="fa-solid fa-pen"></i>Bearbeiten</button></div></section>`;
            h += `<div class="hh-mk hh-vkpis">${[[!noFuel(v) && 'Ø Verbrauch', S.avg != null ? `${num(Math.round(S.avg * 10) / 10)} <em>${U}/100 km</em>` : '–', S.avg == null && !noFuel(v) ? 'nach zwei vollen Tankfüllungen' : ''],
                ['Kosten pro Monat', S.perMonth ? eur(S.perMonth) : '–', 'Schnitt der letzten 12 Monate'], ['Kosten pro 100 km', S.per100 ? eur(S.per100) : '–', 'alles zusammen'], ['Fahrleistung', S.kmYear ? `${num(Math.round(S.kmYear / 100) * 100)} <em>km/Jahr</em>` : '–', S.kmYear ? 'hochgerechnet' : 'braucht zwei km-Stände'],
                [!noFuel(v) && (elec(v) ? 'Letzter Strompreis' : 'Letzter Preis'), S.price ? `${num(Math.round(S.price * 1000) / 1000)} <em>€/${U}</em>` : '–', '']].filter(x => x[0]).map(([l, b, s]) => `<div><small>${l}</small><b>${b}</b>${s ? `<span>${s}</span>` : ''}</div>`).join('')}</div>`;
            h += `<div class="hh-grid2"><section class="hh-card"><h3><i class="fa-solid fa-bell"></i>Fälligkeiten<span class="hh-sp"></span><button type="button" class="hh-lnk" data-a="vEdit" data-id="${v.id}" data-f="due">Termine eintragen</button></h3>
                ${dues.length ? dues.map(x => { const [c, txt] = dueState(x); return `<div class="hh-row"><span class="hh-ri" style="--c:${c === 'r' ? '#f87171' : c === 'a' ? '#fbbf24' : '#f97316'}"><i class="fa-solid ${x.icon}"></i></span><span class="hh-rt"><b>${esc(x.label)}</b><small>${c ? `<span class="hh-tag ${c}">${txt}</span>` : txt}${x.byKm ? ' · nach km geschätzt' : ''}${x.km ? ` · bei ${num(x.km)} km${x.kmLeft != null ? ` (noch ${num(Math.max(0, x.kmLeft))})` : ''}` : ''}${x.k === 'tires' ? ' · O bis O: Oktober bis Ostern' : ''}</small></span>
                    <button type="button" class="hh-ib sm" data-a="vCal" data-id="${v.id}" data-k="${x.k}" title="In den Kalender" aria-label="${esc(x.label)} in den Kalender"><i class="fa-solid fa-calendar-plus"></i></button><button type="button" class="hh-btn sm" data-a="vDone" data-id="${v.id}" data-k="${x.k}"><i class="fa-solid fa-check"></i>Erledigt</button></div>`; }).join('') : '<p class="hh-note">Noch keine Termine. Trag HU, Inspektion, Versicherung und Steuer ein, dann erinnert dich der Haushalt.</p>'}</section>
                <section class="hh-card"><h3><i class="fa-solid fa-chart-column"></i>Kosten der letzten 12 Monate<small>${eur(S.yFuel + S.yCost)}</small></h3>
                ${S.yFuel + S.yCost ? `<div class="hh-mbars">${mo.map(x => `<div title="${new Date(x.m + '-01T00:00:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}: ${eur(x.f + x.c)}${x.f && x.c ? ` (${elec(v) ? 'Laden' : 'Tanken'} ${eur(x.f)}, sonst ${eur(x.c)})` : ''}"><span class="hh-stk" style="height:${(x.f + x.c) / mx * 100}%"><i style="flex:${x.c};--c:#a78bfa"></i><i style="flex:${x.f};--c:#f97316"></i></span><span>${new Date(x.m + '-01T00:00:00').toLocaleDateString('de-DE', { month: 'narrow' })}</span></div>`).join('')}</div>
                    <p class="hh-note"><i class="fa-solid fa-square" style="color:#f97316"></i> ${elec(v) ? 'Laden' : 'Tanken'} ${eur(S.yFuel)} · <i class="fa-solid fa-square" style="color:#a78bfa"></i> Sonstiges ${eur(S.yCost)}</p>` : '<p class="hh-note">Noch keine Kosten eingetragen.</p>'}</section></div>`;
            const fl = (v.fuelLog || []).slice().sort((a, b) => b.d.localeCompare(a.d) || b.km - a.km), cl = (v.costLog || []).slice().sort((a, b) => b.d.localeCompare(a.d));
            h += `<div class="hh-grid2">${!noFuel(v) ? `<section class="hh-card"><h3><i class="fa-solid ${elec(v) ? 'fa-charging-station' : 'fa-gas-pump'}"></i>${elec(v) ? 'Ladevorgänge' : 'Tankbuch'}<small>${fl.length}</small></h3>${fl.length ? `<div class="hh-vlog">${fl.slice(0, st.allF ? 500 : 8).map(x => `<button type="button" class="hh-row" data-a="vFuel" data-id="${v.id}" data-e="${x.id}"><span class="hh-rt"><b>${fS(x.d)}${x.d.slice(0, 4) !== today().slice(0, 4) ? x.d.slice(2, 4) : ''} · ${num(x.q)} ${U}${x.full === false ? ' <span class="hh-tag">nicht voll</span>' : ''}</b><small>${x.km ? num(x.km) + ' km' : ''}${x.station ? ' · ' + esc(x.station) : ''}${x.cost && x.q ? ` · ${num(Math.round(x.cost / x.q * 1000) / 1000)} €/${U}` : ''}</small></span><span class="hh-vr"><b>${x.cost ? eur(x.cost) : ''}</b>${cons[x.id] ? `<small>${num(Math.round(cons[x.id] * 10) / 10)} ${U}/100 km</small>` : ''}</span></button>`).join('')}</div>${fl.length > 8 && !st.allF ? `<button type="button" class="hh-lnk hh-more" data-a="vAll" data-k="allF">Alle ${fl.length} anzeigen</button>` : ''}` : `<p class="hh-note">Trag beim ${elec(v) ? 'Laden' : 'Tanken'} Kilometerstand, Menge und Preis ein. Ab zwei vollen ${elec(v) ? 'Ladungen' : 'Tankfüllungen'} rechnet der Haushalt den Verbrauch aus.</p>`}</section>` : ''}
                <section class="hh-card"><h3><i class="fa-solid fa-receipt"></i>Weitere Kosten<small>${cl.length}</small></h3>${cl.length ? `<div class="hh-vlog">${cl.slice(0, st.allC ? 500 : 8).map(x => { const c = CC[x.cat] || CC.Sonstiges; return `<button type="button" class="hh-row" data-a="vCost" data-id="${v.id}" data-e="${x.id}"><span class="hh-ri" style="--c:${c[2]}"><i class="fa-solid ${c[1]}"></i></span><span class="hh-rt"><b>${esc(x.note || x.cat)}</b><small>${fD(x.d)}${x.note ? ' · ' + esc(x.cat) : ''}${x.km ? ' · ' + num(x.km) + ' km' : ''}</small></span><span class="hh-vr"><b>${eur(x.cost)}</b></span></button>`; }).join('')}</div>${cl.length > 8 && !st.allC ? `<button type="button" class="hh-lnk hh-more" data-a="vAll" data-k="allC">Alle ${cl.length} anzeigen</button>` : ''}` : '<p class="hh-note">Werkstatt, Reifen, Wäsche, Parken, Versicherung … alles, was das Fahrzeug sonst kostet.</p>'}</section></div>`;
            return h;
        },
        actions: {
            vNew: A => vehEdit(A, null),
            vSel: (A, el) => { A.st.fahrzeug.id = el.dataset.id; A.render(); },
            vEdit: (A, el) => vehEdit(A, A.D.vehicles.find(x => x.id === el.dataset.id), el.dataset.f),
            vFuel: (A, el) => fuelEdit(A, A.D.vehicles.find(x => x.id === el.dataset.id), el.dataset.e),
            vCost: (A, el) => costEdit(A, A.D.vehicles.find(x => x.id === el.dataset.id), el.dataset.e),
            vKm: (A, el) => kmEdit(A, A.D.vehicles.find(x => x.id === el.dataset.id)),
            vAll: (A, el) => { A.st.fahrzeug[el.dataset.k] = true; A.render(); },
            vDone: (A, el) => dueDone(A, A.D.vehicles.find(x => x.id === el.dataset.id), el.dataset.k),
            vCal: (A, el) => { const v = A.D.vehicles.find(x => x.id === el.dataset.id), x = v && vehDues(v).find(d => d.k === el.dataset.k); if (x) H.toCalendar(A, `${x.label}: ${v.name}`, x.date < today() ? today() : x.date, `${v.plate ? 'Kennzeichen ' + v.plate + '. ' : ''}${x.km ? 'Fällig bei ' + num(x.km) + ' km.' : ''}`); }
        }
    };

    function vehEdit(A, v, focus) {
        const x = { name: '', kind: 'Auto', plate: '', make: '', model: '', year: '', fuel: 'Benzin', tank: '', startKm: '', tires: '', note: '', due: {}, ...(v || {}) }, due = k => (x.due || {})[k] || {};
        const dueRow = (k, l, km) => `<div class="hh-f w"><span>${l}</span><span class="hh-inr hh-duer"><input class="hh-in" type="date" name="d_${k}" value="${esc(due(k).date || '')}" aria-label="${l}: Datum">${km ? `<span>oder bei</span><input class="hh-in hh-n6" type="number" name="k_${k}" min="0" step="100" value="${esc(due(k).km || '')}" placeholder="km" aria-label="${l}: Kilometer">` : ''}<span>alle</span><input class="hh-in hh-n" type="number" name="im_${k}" min="1" max="120" value="${esc(due(k).im || DUE_DEF[k].im)}" aria-label="${l}: Abstand in Monaten"><span>Mon.</span>${km ? `<input class="hh-in hh-n6" type="number" name="ikm_${k}" min="0" step="1000" value="${esc(due(k).ikm ?? DUE_DEF[k].ikm)}" aria-label="${l}: Abstand in km"><span>km</span>` : ''}${k === 'ins' || k === 'tax' ? `<input class="hh-in hh-n6" type="number" name="c_${k}" min="0" step="0.01" value="${esc(due(k).cost || '')}" placeholder="€/Jahr" aria-label="${l}: Kosten pro Jahr">` : ''}</span></div>`;
        const m = A.modal(`<form><h3><i class="fa-solid fa-car"></i>${v ? 'Fahrzeug bearbeiten' : 'Neues Fahrzeug'}</h3><div class="hh-form">
            ${field('Name', `<input class="hh-in" name="name" required maxlength="60" value="${esc(x.name)}" placeholder="z. B. Golf, Lisas Auto">`)}${field('Art', sel('kind', KINDS.map(k => k[0]), x.kind))}
            ${field('Kennzeichen', `<input class="hh-in" name="plate" maxlength="16" value="${esc(x.plate)}" placeholder="M-JM 123">`)}${field('Antrieb', sel('fuel', FUELS, x.fuel))}
            ${field('Hersteller', `<input class="hh-in" name="make" maxlength="40" value="${esc(x.make)}">`)}${field('Modell', `<input class="hh-in" name="model" maxlength="40" value="${esc(x.model)}">`)}
            ${field('Baujahr', `<input class="hh-in" type="number" name="year" min="1950" max="2100" value="${esc(x.year)}">`)}${field('Kilometerstand beim Anlegen', `<input class="hh-in" type="number" name="startKm" min="0" value="${esc(x.startKm)}">`)}
            ${field('Reifen gerade drauf', sel('tires', [['Sommer', 'Sommerreifen'], ['Winter', 'Winterreifen'], ['Ganzjahr', 'Ganzjahresreifen'], ['', 'keine Angabe']], x.tires))}${field('Tankgröße / Akku', `<input class="hh-in" type="number" name="tank" min="0" value="${esc(x.tank)}" placeholder="${x.fuel === 'Elektro' ? 'kWh' : 'Liter'}">`)}
            <h4 class="hh-ftitle w" data-due>Termine (für Erinnerungen, alles freiwillig)</h4>
            ${dueRow('hu', 'HU / TÜV')}${dueRow('service', 'Inspektion', true)}${dueRow('oil', 'Ölwechsel', true)}${dueRow('ins', 'Versicherung (Hauptfälligkeit)')}${dueRow('tax', 'Kfz-Steuer')}
            ${field('Notiz', `<input class="hh-in" name="note" maxlength="500" value="${esc(x.note)}">`, true)}</div>
            <div class="hh-acts">${v ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`, { wide: true });
        const fm = m.box.querySelector('form');
        if (focus === 'due') setTimeout(() => { const t = m.box.querySelector('[data-due]'); if (t) t.scrollIntoView({ block: 'start' }); const f = fm.d_hu; if (f) f.focus(); }, 80);
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await A.confirm(`„${v.name}“ mit Tankbuch und allen Kosten löschen?`, { danger: true, ok: 'Löschen' }))) return; try { await A.del('vehicles', v.id); m.close(); A.st.fahrzeug.id = ''; } catch (e) { A.err(e); } });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const dd = {}; ['hu', 'service', 'oil', 'ins', 'tax'].forEach(k => { const o = { date: fm['d_' + k].value || '', im: Math.max(1, +fm['im_' + k].value || DUE_DEF[k].im) }; if (fm['k_' + k]) { o.km = fm['k_' + k].value === '' ? '' : Math.max(0, +fm['k_' + k].value); o.ikm = fm['ikm_' + k].value === '' ? '' : Math.max(0, +fm['ikm_' + k].value); } if (fm['c_' + k]) o.cost = fm['c_' + k].value === '' ? '' : Math.max(0, +fm['c_' + k].value); if (o.date || o.km) dd[k] = o; });
            const data = { name: fm.name.value.trim(), kind: fm.kind.value, plate: fm.plate.value.trim().toUpperCase(), fuel: fm.fuel.value, make: fm.make.value.trim(), model: fm.model.value.trim(), year: fm.year.value === '' ? '' : +fm.year.value, startKm: fm.startKm.value === '' ? '' : Math.max(0, +fm.startKm.value), tires: fm.tires.value, tank: fm.tank.value === '' ? '' : Math.max(0, +fm.tank.value), note: fm.note.value.trim(), due: dd };
            if (!data.name) return; if (!v) Object.assign(data, { fuelLog: [], costLog: [], kmLog: [] });
            try { const id = await A.save('vehicles', v ? v.id : null, data); A.st.fahrzeug.id = id; m.close(); A.log(v ? 'Haushalt: Fahrzeug geändert' : 'Haushalt: Fahrzeug angelegt'); } catch (x2) { A.err(x2); } });
    }

    const upsert = (list, e) => { const l = (list || []).filter(x => x.id !== e.id); l.push(e); return l.sort((a, b) => a.d.localeCompare(b.d) || (a.km || 0) - (b.km || 0)).slice(-1500); };
    function fuelEdit(A, v, eid) {
        if (!v) return; const e = eid ? (v.fuelLog || []).find(x => x.id === eid) : null, U = qU(v), last = (v.fuelLog || []).slice().sort((a, b) => b.d.localeCompare(a.d))[0];
        const x = { d: today(), km: '', q: '', cost: '', full: true, station: last ? last.station || '' : '', note: '', ...(e || {}) };
        const m = A.modal(`<form><h3><i class="fa-solid ${elec(v) ? 'fa-charging-station' : 'fa-gas-pump'}"></i>${e ? 'Eintrag bearbeiten' : elec(v) ? 'Geladen' : 'Getankt'} · ${esc(v.name)}</h3><div class="hh-form">
            ${field('Datum', `<input class="hh-in" type="date" name="d" value="${esc(x.d)}" required>`)}${field('Kilometerstand', `<input class="hh-in" type="number" name="km" min="0" value="${esc(x.km)}" placeholder="aktuell ${num(vehKm(v))}">`)}
            ${field(`Menge (${U})`, `<input class="hh-in" type="number" name="q" min="0" step="0.01" value="${esc(x.q)}" required>`)}${field('Betrag (€)', `<input class="hh-in" type="number" name="cost" min="0" step="0.01" value="${esc(x.cost)}">`)}
            ${field(elec(v) ? 'Ladesäule / Ort' : 'Tankstelle', `<input class="hh-in" name="station" maxlength="60" value="${esc(x.station)}">`)}<p class="hh-note hh-pp"></p>
            <label class="hh-chk w"><input type="checkbox" name="full"${x.full !== false ? ' checked' : ''}><span>${elec(v) ? 'Voll geladen' : 'Vollgetankt'} (für die Verbrauchsberechnung)</span></label></div>
            <div class="hh-acts">${e ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form'), pp = m.box.querySelector('.hh-pp'), upd = () => { const q = +fm.q.value, c = +fm.cost.value; pp.textContent = q > 0 && c > 0 ? `${num(Math.round(c / q * 1000) / 1000)} € pro ${U}` : ''; };
        fm.q.addEventListener('input', upd); fm.cost.addEventListener('input', upd); upd();
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { try { await A.save('vehicles', v.id, { fuelLog: (v.fuelLog || []).filter(y => y.id !== e.id) }); m.close(); } catch (er) { A.err(er); } });
        fm.addEventListener('submit', async ev => { ev.preventDefault(); const km = fm.km.value === '' ? 0 : Math.max(0, +fm.km.value);
            if (km && km < vehKm(v) - 50000) return A.toast('Der Kilometerstand sieht zu niedrig aus.', true);
            const ne = { id: e ? e.id : uid(), d: fm.d.value, km, q: Math.max(0, +fm.q.value || 0), cost: fm.cost.value === '' ? 0 : Math.max(0, +fm.cost.value), full: fm.full.checked, station: fm.station.value.trim(), note: '' };
            try { await A.save('vehicles', v.id, { fuelLog: upsert(v.fuelLog, ne) }); m.close(); if (!e) { const c = consumption({ ...v, fuelLog: upsert(v.fuelLog, ne) }).per[ne.id]; A.toast(c ? `Verbrauch seit dem letzten Volltanken: ${num(Math.round(c * 10) / 10)} ${U}/100 km` : 'Gespeichert'); } } catch (er) { A.err(er); } });
    }
    function costEdit(A, v, eid, pre) {
        if (!v) return; const e = eid ? (v.costLog || []).find(x => x.id === eid) : null, x = { d: today(), km: '', cat: 'Werkstatt', cost: '', note: '', ...(pre || {}), ...(e || {}) };
        const m = A.modal(`<form><h3><i class="fa-solid fa-receipt"></i>${e ? 'Kosten bearbeiten' : 'Kosten eintragen'} · ${esc(v.name)}</h3><div class="hh-form">
            ${field('Art', sel('cat', CCATS.map(c => c[0]), x.cat))}${field('Betrag (€)', `<input class="hh-in" type="number" name="cost" min="0" step="0.01" value="${esc(x.cost)}" required>`)}
            ${field('Datum', `<input class="hh-in" type="date" name="d" value="${esc(x.d)}" required>`)}${field('Kilometerstand', `<input class="hh-in" type="number" name="km" min="0" value="${esc(x.km)}">`)}
            ${field('Beschreibung', `<input class="hh-in" name="note" maxlength="100" value="${esc(x.note)}" placeholder="z. B. Bremsen vorne">`, true)}</div>
            <div class="hh-acts">${e ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { try { await A.save('vehicles', v.id, { costLog: (v.costLog || []).filter(y => y.id !== e.id) }); m.close(); } catch (er) { A.err(er); } });
        fm.addEventListener('submit', async ev => { ev.preventDefault(); const ne = { id: e ? e.id : uid(), d: fm.d.value, km: fm.km.value === '' ? 0 : Math.max(0, +fm.km.value), cat: fm.cat.value, cost: Math.max(0, +fm.cost.value || 0), note: fm.note.value.trim() };
            try { await A.save('vehicles', v.id, { costLog: upsert(v.costLog, ne) }); m.close(); } catch (er) { A.err(er); } });
    }
    function kmEdit(A, v) {
        if (!v) return;
        const m = A.modal(`<form><h3><i class="fa-solid fa-gauge-high"></i>Kilometerstand · ${esc(v.name)}</h3><div class="hh-form">${field('Kilometerstand', `<input class="hh-in" type="number" name="km" min="0" required value="" placeholder="bisher ${num(vehKm(v))}" autofocus>`)}${field('Datum', `<input class="hh-in" type="date" name="d" value="${today()}" required>`)}
            <p class="hh-note w">Ein aktueller Stand hilft, Inspektion und Ölwechsel nach Kilometern vorherzusagen.</p></div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        fm.addEventListener('submit', async ev => { ev.preventDefault(); const km = Math.max(0, +fm.km.value || 0); if (!km) return;
            try { await A.save('vehicles', v.id, { kmLog: upsert(v.kmLog, { id: uid(), d: fm.d.value, km }) }); m.close(); A.toast(`Kilometerstand ${num(km)} km gespeichert`); } catch (er) { A.err(er); } });
    }
    // Erledigt: nächsten Termin aus dem Abstand setzen, Reifen wechseln, Kosten optional erfassen
    async function dueDone(A, v, k) {
        if (!v) return; const t = today(), km = vehKm(v);
        try {
            if (k === 'tires') { const to = v.tires === 'Sommer' ? 'Winter' : 'Sommer'; await A.save('vehicles', v.id, { tires: to, tiresDate: t }); A.toast(`${to}reifen sind drauf`); if (await A.confirm('Kosten für den Reifenwechsel eintragen?', { ok: 'Eintragen' })) costEdit(A, v, null, { cat: 'Reifen', note: `Reifenwechsel auf ${to}`, km: km || '' }); return; }
            const o = { ...((v.due || {})[k] || {}) }, def = DUE_DEF[k] || { im: 12 }, im = +o.im || def.im, base = isDate(o.date) && o.date > t && k !== 'service' && k !== 'oil' ? o.date : t;
            const label = (VDUE.find(x => x[0] === k) || [k, k])[1];
            o.date = addM(base, im); if (+o.km > 0 || +o.ikm > 0) o.km = km ? km + (+o.ikm || def.ikm || 0) : (+o.km ? +o.km + (+o.ikm || def.ikm || 0) : '');
            o.last = t; await A.save('vehicles', v.id, { [`due.${k}`]: o });
            A.toast(`${label} erledigt · nächstes Mal ${fD(o.date)}${o.km ? ` oder bei ${num(o.km)} km` : ''}`);
            const cat = { hu: 'Werkstatt', service: 'Inspektion', oil: 'Werkstatt', ins: 'Versicherung', tax: 'Kfz-Steuer' }[k];
            if (await A.confirm(`Kosten für „${label}“ eintragen?`, { ok: 'Eintragen' })) costEdit(A, v, null, { cat, note: label, km: km || '', cost: o.cost || '' });
        } catch (er) { A.err(er); }
    }
})();
