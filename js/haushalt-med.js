// js/haushalt-med.js – Haushalt: Medikamente (Einnahmeplan, Tagesplan zum Abhaken, Bestand und Reichweite, bei Bedarf, Hausapotheke, Medikamentenplan zum Drucken).
// Für mehrere Personen (Einstellungen → Personen). Die Einnahmen der letzten 60 Tage stehen am Medikament (taken: { 'JJJJ-MM-TT': { m: 1, a: 1, b: 2 } }).
(function () {
    'use strict';
    const H = window.HH; if (!H) return;
    const { esc, today, addD, fD, fS, fW, num, SLOTS, medDoses, medState, field, sel } = H;
    const FORMS = ['Tablette', 'Kapsel', 'Dragee', 'Tropfen', 'Saft', 'Spray', 'Salbe', 'Creme', 'Inhalator', 'Spritze', 'Pflaster', 'Zäpfchen', 'Sonstiges'];
    const MUNITS = ['Stück', 'ml', 'Tropfen', 'Hub', 'Einheiten', 'Packung'];
    const KIT = [['Pflaster', 'Packung'], ['Verbandmaterial', 'Packung'], ['Wunddesinfektion', 'Flasche'], ['Schmerzmittel', 'Packung'], ['Fiebersenker', 'Packung'], ['Fieberthermometer', 'Stück'], ['Mittel gegen Durchfall', 'Packung'], ['Splitterpinzette', 'Stück'], ['Elektrolyte', 'Packung'], ['Kühlpack', 'Stück'], ['Wund- und Heilsalbe', 'Tube'], ['Nasenspray', 'Flasche']];
    const WDS = [[1, 'Mo'], [2, 'Di'], [3, 'Mi'], [4, 'Do'], [5, 'Fr'], [6, 'Sa'], [0, 'So']];
    const planTxt = m => m.asNeeded ? 'bei Bedarf' : SLOTS.map(([k]) => num((m.plan || {})[k] || 0)).join(' – ');
    const rhythmTxt = m => m.asNeeded ? (m.maxDay ? `höchstens ${num(m.maxDay)} am Tag` : '') : m.rhythm === 'days' ? WDS.filter(([d]) => (m.days || []).includes(d)).map(w => w[1]).join(', ') : m.rhythm === 'every' ? `alle ${m.every} Tage` : 'täglich';
    const forP = (A, m) => m.person && A.P.persons.length > 1 ? ` · ${esc(m.person)}` : '';

    H.views.medis = {
        add: A => medEdit(A, null), addLabel: 'Medikament',
        render(A) {
            const st = A.st.medis || (A.st.medis = { p: '', d: today() }), P = A.P, t = today(), d = st.d || t;
            const meds = A.D.meds.filter(m => !st.p || (m.person || P.persons[0]) === st.p), plan = meds.filter(m => m.kind !== 'kit' && !m.asNeeded), need = meds.filter(m => m.kind !== 'kit' && m.asNeeded), kit = meds.filter(m => m.kind === 'kit');
            let h = `<div class="hh-tools">${P.persons.length > 1 ? `<div class="hh-chips"><button type="button" class="hh-chip${!st.p ? ' on' : ''}" data-a="mp" data-p="">Alle</button>${P.persons.map(p => `<button type="button" class="hh-chip${st.p === p ? ' on' : ''}" data-a="mp" data-p="${esc(p)}"><i class="fa-solid fa-user"></i>${esc(p)}</button>`).join('')}</div>` : '<span></span>'}<span class="hh-sp"></span>
                <button type="button" class="hh-btn" data-a="kitNew"><i class="fa-solid fa-kit-medical"></i>Hausapotheke</button>${plan.length || need.length ? '<button type="button" class="hh-btn" data-a="printPlan"><i class="fa-solid fa-print"></i>Medikamentenplan</button>' : ''}${plan.length ? `<button type="button" class="hh-btn" data-a="medRemind"><i class="fa-solid fa-${window.JMR && JMR.isOn() ? 'bell' : 'mobile-screen'}"></i>Erinnerung aufs Handy</button>` : ''}</div>`;
            if (!A.D.meds.length) return h + `<div class="hh-card hh-start"><h3><i class="fa-solid fa-pills"></i>Noch keine Medikamente</h3><p>Trag ein, was du (oder jemand anderes) regelmäßig nimmst: wie viel, wann und wie viel noch da ist. Der Haushalt zeigt den Tagesplan zum Abhaken, rechnet aus, <b>bis wann der Vorrat reicht</b>, und erinnert rechtzeitig ans Nachkaufen oder ans Rezept.</p>
                <div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="medNew"><i class="fa-solid fa-plus"></i>Medikament eintragen</button><button type="button" class="hh-btn" data-a="kitNew"><i class="fa-solid fa-kit-medical"></i>Hausapotheke anlegen</button></div></div>`;
            // Tagesplan
            const doses = []; plan.filter(m => !m.paused).forEach(m => medDoses(m, d).forEach(x => doses.push({ m, ...x, done: +(((m.taken || {})[d] || {})[x.slot]) || 0 })));
            const bySlot = SLOTS.map(([k, l]) => [k, l, doses.filter(x => x.slot === k).sort((a, b) => (a.m.person || '').localeCompare(b.m.person || '') || a.m.name.localeCompare(b.m.name))]).filter(x => x[2].length);
            const fut = d > t, nd = doses.filter(x => x.done).length;
            h += `<section class="hh-card"><h3><i class="fa-solid fa-calendar-day"></i>Tagesplan<small>${doses.length ? `${nd} von ${doses.length} genommen` : ''}</small><span class="hh-sp"></span><span class="hh-dnav"><button type="button" class="hh-ib sm" data-a="md" data-n="-1" aria-label="Vortag"><i class="fa-solid fa-chevron-left"></i></button><button type="button" class="hh-lnk" data-a="md" data-n="0">${d === t ? 'Heute' : fW(d)}</button><button type="button" class="hh-ib sm" data-a="md" data-n="1" aria-label="Nächster Tag"><i class="fa-solid fa-chevron-right"></i></button></span></h3>
                ${bySlot.length ? `<div class="hh-slots">${bySlot.map(([k, l, xs]) => `<div class="hh-slot"><div class="hh-sloth"><b>${l}</b><small>${xs[0].time} Uhr</small></div>${xs.map(x => `<button type="button" class="hh-dose${x.done ? ' on' : ''}" data-a="dose" data-id="${x.m.id}" data-s="${k}" data-n="${x.dose}" data-d="${d}" aria-pressed="${!!x.done}"${fut ? ' disabled' : ''}><i class="fa-${x.done ? 'solid fa-circle-check' : 'regular fa-circle'}"></i><span><b>${esc(x.m.name)}${x.m.strength ? ' ' + esc(x.m.strength) : ''}</b><small>${num(x.dose)} ${esc(x.m.form || 'Stück')}${x.m.hint ? ' · ' + esc(x.m.hint) : ''}${forP(A, x.m)}</small></span></button>`).join('')}</div>`).join('')}</div>` : `<p class="hh-note">${d === t ? 'Heute' : 'An diesem Tag'} steht keine Einnahme an.</p>`}
                ${fut ? '<p class="hh-note">Einnahmen in der Zukunft kannst du noch nicht abhaken.</p>' : ''}</section>`;
            if (need.length) h += `<section class="hh-card"><h3><i class="fa-solid fa-hand-holding-medical"></i>Bei Bedarf</h3>${need.map(m => { const n = +(((m.taken || {})[t] || {}).b) || 0, s = medState(m, P);
                return `<div class="hh-row"><span class="hh-ri" style="--c:#f472b6"><i class="fa-solid fa-hand-holding-medical"></i></span><button type="button" class="hh-rt" data-a="medEdit" data-id="${m.id}"><b>${esc(m.name)}${m.strength ? ' ' + esc(m.strength) : ''}</b><small>${n ? `heute ${num(n)}× genommen` : 'heute noch nicht genommen'}${m.maxDay ? ` · höchstens ${num(m.maxDay)} am Tag` : ''} · noch ${num(m.stock)} ${esc(m.unit || 'Stück')}${forP(A, m)}${s.low ? ' · <span class="hh-bad">knapp</span>' : ''}</small></button>
                    <button type="button" class="hh-btn sm" data-a="dose" data-id="${m.id}" data-s="b" data-n="1" data-d="${t}"${m.maxDay && n >= +m.maxDay ? ' disabled title="Tageshöchstmenge erreicht"' : ''}><i class="fa-solid fa-plus"></i>Genommen</button></div>`; }).join('')}</section>`;
            // Medikamente mit Reichweite
            const card = m => { const s = medState(m, P), pct = s.reach ? Math.max(4, Math.min(100, s.reach.days / Math.max(14, (A.P.medWarn || 7) * 3) * 100)) : null, cls = s.empty ? 'r' : s.low ? 'a' : 'g';
                return `<div class="hh-med${m.paused ? ' paused' : ''}"><div class="hh-medh"><span class="hh-ri" style="--c:${m.asNeeded ? '#f472b6' : '#a78bfa'}"><i class="fa-solid ${m.form === 'Tropfen' || m.form === 'Saft' ? 'fa-prescription-bottle' : m.form === 'Spray' || m.form === 'Inhalator' ? 'fa-spray-can' : 'fa-pills'}"></i></span>
                    <button type="button" class="hh-rt" data-a="medEdit" data-id="${m.id}"><b>${esc(m.name)}${m.strength ? ' ' + esc(m.strength) : ''}</b><small>${esc(m.form || '')}${m.form ? ' · ' : ''}${planTxt(m)}${rhythmTxt(m) && !m.asNeeded && m.rhythm !== 'daily' && m.rhythm ? ' · ' + rhythmTxt(m) : ''}${forP(A, m)}</small></button>
                    ${m.rx ? '<span class="hh-tag p" title="rezeptpflichtig">Rezept</span>' : ''}${m.paused ? '<span class="hh-tag">pausiert</span>' : ''}</div>
                    <div class="hh-medb"><div><small>Bestand</small><b>${num(m.stock)} <em>${esc(m.unit || 'Stück')}</em></b></div>${m.asNeeded ? (+m.min > 0 ? `<div><small>Nachkaufen ab</small><b class="${s.low ? 'hh-warn' : ''}">${num(m.min)}</b></div>` : '') : `<div><small>Reicht bis</small><b class="${cls === 'g' ? '' : 'hh-' + (cls === 'r' ? 'bad' : 'warn')}">${s.reach ? (s.reach.days <= 0 ? 'leer' : fS(s.reach.date)) : '–'}</b>${s.reach && s.reach.days > 0 ? `<em>${s.reach.days} ${s.reach.days === 1 ? 'Tag' : 'Tage'}</em>` : ''}</div>`}${m.expires ? `<div><small>Haltbar bis</small><b class="${s.expired ? 'hh-bad' : s.expSoon ? 'hh-warn' : ''}">${fS(m.expires)}</b></div>` : ''}</div>
                    ${pct != null ? `<div class="hh-bar2 ${cls}"><i style="width:${pct}%"></i></div>` : ''}
                    <div class="hh-meda">${(s.low || s.empty) && A.R.einkauf ? `<button type="button" class="hh-btn sm pri" data-a="medShop" data-id="${m.id}"><i class="fa-solid fa-cart-plus"></i>${m.rx ? 'Rezept holen' : 'Nachkaufen'}</button>` : ''}<button type="button" class="hh-btn sm" data-a="medPack" data-id="${m.id}"><i class="fa-solid fa-box"></i>Packung dazu${m.pack ? ` (+${num(m.pack)})` : ''}</button>
                    ${s.reach && s.reach.days > 0 ? `<button type="button" class="hh-btn sm" data-a="medCal" data-id="${m.id}" title="Erinnerung im Kalender"><i class="fa-solid fa-calendar-plus"></i>${m.rx ? 'Rezept' : 'Nachkauf'} in den Kalender</button>` : ''}</div></div>`; };
            const all = [...plan, ...need].sort((a, b) => !!a.paused - !!b.paused || (a.person || '').localeCompare(b.person || '') || a.name.localeCompare(b.name));
            if (all.length) h += `<section class="hh-card"><h3><i class="fa-solid fa-pills"></i>Medikamente<small>${all.length}</small></h3><div class="hh-meds">${all.map(card).join('')}</div></section>`;
            // Hausapotheke
            const missing = KIT.filter(([n]) => !kit.some(k => (k.name || '').toLowerCase() === n.toLowerCase()));
            h += `<section class="hh-card"><h3><i class="fa-solid fa-kit-medical"></i>Hausapotheke<small>${kit.length || ''}</small></h3>${kit.sort((a, b) => a.name.localeCompare(b.name)).map(k => { const s = medState(k, P);
                return `<div class="hh-row"><span class="hh-ri" style="--c:#f87171"><i class="fa-solid fa-kit-medical"></i></span><button type="button" class="hh-rt" data-a="medEdit" data-id="${k.id}"><b>${esc(k.name)}</b><small>${s.expired ? `<span class="hh-tag r">abgelaufen ${fS(k.expires)}</span>` : s.expSoon ? `<span class="hh-tag a">läuft ab ${fS(k.expires)}</span>` : k.expires ? 'haltbar bis ' + fS(k.expires) : ''}${s.low ? ' <span class="hh-tag a">nachkaufen</span>' : ''}${k.note ? ' · ' + esc(k.note) : ''}</small></button>
                    ${(s.low || s.expired) && A.R.einkauf ? `<button type="button" class="hh-ib sm" data-a="medShop" data-id="${k.id}" title="Auf die Einkaufsliste" aria-label="Auf die Einkaufsliste"><i class="fa-solid fa-cart-plus"></i></button>` : ''}<span class="hh-qty"><button type="button" data-a="kitQ" data-d="-1" data-id="${k.id}" aria-label="Weniger"><i class="fa-solid fa-minus"></i></button><b>${num(k.stock)}<small>${esc(k.unit || 'Stück')}</small></b><button type="button" data-a="kitQ" data-d="1" data-id="${k.id}" aria-label="Mehr"><i class="fa-solid fa-plus"></i></button></span></div>`; }).join('')}
                ${missing.length ? `<div class="hh-fill"><small>${kit.length ? 'Fehlt noch:' : 'Grundausstattung mit einem Klick anlegen:'}</small>${missing.map(([n, u]) => `<button type="button" class="hh-chip" data-a="kitQuick" data-n="${esc(n)}" data-u="${esc(u)}"><i class="fa-solid fa-plus"></i>${esc(n)}</button>`).join('')}</div>` : ''}</section>`;
            return h;
        },
        actions: {
            mp: (A, el) => { A.st.medis.p = el.dataset.p; A.render(); },
            md: (A, el) => { const n = +el.dataset.n; A.st.medis.d = n === 0 ? today() : addD(A.st.medis.d || today(), n); A.render(); },
            medNew: A => medEdit(A, null), kitNew: A => medEdit(A, null, { kind: 'kit' }),
            medEdit: (A, el) => medEdit(A, A.D.meds.find(m => m.id === el.dataset.id)),
            medPack: async (A, el) => { const m = A.D.meds.find(x => x.id === el.dataset.id); if (!m) return; const n = +m.pack || 0;
                if (!n) return medEdit(A, m, null, 'stock');
                try { await A.save('meds', m.id, { stock: Math.round(((+m.stock || 0) + n) * 100) / 100 }); A.toast(`${m.name}: +${num(n)} ${m.unit || 'Stück'}`); A.log('Haushalt: Medikament aufgefüllt', { name: m.name }); } catch (x) { A.err(x); } },
            medShop: async (A, el) => { const m = A.D.meds.find(x => x.id === el.dataset.id); if (!m) return; try { if (await H.addToShop(A, { id: '', name: (m.rx ? 'Rezept: ' : '') + m.name + (m.strength ? ' ' + m.strength : ''), qty: 1, unit: 'Packung', cat: 'Apotheke', shopName: 'Apotheke' }, 1)) A.toast(`„${m.name}“ steht auf der Einkaufsliste (Apotheke)`); } catch (x) { A.err(x); } },
            medCal: (A, el) => { const m = A.D.meds.find(x => x.id === el.dataset.id); if (!m) return; const s = medState(m, A.P); if (!s.reach) return; const d = addD(s.reach.date, -Math.min(A.P.medWarn, Math.max(0, s.reach.days - 1)));
                H.toCalendar(A, `${m.rx ? 'Rezept holen' : 'Nachkaufen'}: ${m.name}${m.person && A.P.persons.length > 1 ? ' (' + m.person + ')' : ''}`, d < today() ? today() : d, `Reicht laut Haushalt bis ${fD(s.reach.date)}.${m.doctor ? ' Arzt: ' + m.doctor : ''}`); },
            kitQ: async (A, el) => { const k = A.D.meds.find(x => x.id === el.dataset.id); if (k) try { await A.save('meds', k.id, { stock: Math.max(0, (+k.stock || 0) + (+el.dataset.d)) }); } catch (x) { A.err(x); } },
            kitQuick: async (A, el) => { try { await A.save('meds', null, { kind: 'kit', name: el.dataset.n, unit: el.dataset.u, stock: 1, min: 0, expires: '', note: '', person: '' }); } catch (x) { A.err(x); } },
            printPlan: A => printPlan(A),
            medRemind: async A => { try { if (!window.JMR) await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = (window.assetUrl || (x => x))('/js/erinnerung.js'); s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); JMR.start(A.U); JMR.dialog({ host: A.root, toast: A.toast, meds: A.D.meds, persons: A.P.persons }); } catch (x) { A.err(x); } }
        }
    };

    // Medikament oder Hausapotheke anlegen/ändern
    function medEdit(A, m, pre, focus) {
        const P = A.P, v = { kind: 'med', name: '', strength: '', form: 'Tablette', person: P.persons[0], stock: 0, unit: 'Stück', pack: '', asNeeded: false, plan: { m: 1, n: 0, a: 0, z: 0 }, times: {}, rhythm: 'daily', days: [1, 2, 3, 4, 5, 6, 0], every: 2, start: today(), end: '', hint: '', rx: false, warn: '', min: 0, maxDay: '', expires: '', doctor: '', pharmacy: '', note: '', paused: false, ...(m || {}), ...(pre || {}) };
        const kit = v.kind === 'kit';
        const mo = A.modal(`<form><h3><i class="fa-solid ${kit ? 'fa-kit-medical' : 'fa-pills'}"></i>${m ? (kit ? 'Hausapotheke bearbeiten' : 'Medikament bearbeiten') : (kit ? 'Neu in der Hausapotheke' : 'Neues Medikament')}</h3><div class="hh-form">
            ${field('Name', `<input class="hh-in" name="name" required maxlength="80" value="${esc(v.name)}" placeholder="${kit ? 'z. B. Pflaster' : 'z. B. Ibuprofen'}">`, kit)}
            ${kit ? '' : field('Stärke', `<input class="hh-in" name="strength" maxlength="30" value="${esc(v.strength)}" placeholder="z. B. 400 mg">`)}
            ${kit ? '' : field('Form', H.sel('form', FORMS, v.form))}${P.persons.length > 1 || !kit ? field('Für', H.sel('person', P.persons, v.person || P.persons[0])) : ''}
            ${field('Bestand', `<input class="hh-in" type="number" name="stock" min="0" step="any" value="${+v.stock || 0}">`)}${field('Einheit', H.sel('unit', MUNITS, v.unit))}
            ${kit ? field('Nachkaufen ab (Mindestbestand)', `<input class="hh-in" type="number" name="min" min="0" step="any" value="${+v.min || 0}">`) : field('Packungsgröße', `<input class="hh-in" type="number" name="pack" min="0" step="any" value="${esc(v.pack)}" placeholder="z. B. 50">`)}
            ${field('Packung haltbar bis', `<input class="hh-in" type="date" name="expires" value="${esc(v.expires)}">`)}
            ${kit ? '' : `<div class="hh-f w"><span>Einnahme</span><div class="hh-seg"><button type="button" data-mode="plan" class="${v.asNeeded ? '' : 'on'}">Nach Plan</button><button type="button" data-mode="need" class="${v.asNeeded ? 'on' : ''}">Bei Bedarf</button></div></div>
            <div class="hh-f w hh-plan"${v.asNeeded ? ' hidden' : ''}><span>Wie viel zu welcher Zeit</span><div class="hh-pl">${SLOTS.map(([k, l, t]) => `<label><small>${l}</small><input class="hh-in" type="number" name="p_${k}" min="0" max="20" step="0.25" value="${+((v.plan || {})[k]) || 0}"><input class="hh-in" type="time" name="t_${k}" value="${esc((v.times || {})[k] || t)}" aria-label="Uhrzeit ${l}"></label>`).join('')}</div></div>
            <div class="hh-f w hh-plan"${v.asNeeded ? ' hidden' : ''}><span>Wann</span><div class="hh-seg"><button type="button" data-r="daily" class="${v.rhythm === 'daily' || !v.rhythm ? 'on' : ''}">Täglich</button><button type="button" data-r="days" class="${v.rhythm === 'days' ? 'on' : ''}">An Wochentagen</button><button type="button" data-r="every" class="${v.rhythm === 'every' ? 'on' : ''}">Alle … Tage</button></div>
                <div class="hh-chips hh-rdays"${v.rhythm === 'days' ? '' : ' hidden'}>${WDS.map(([d, l]) => `<label class="hh-chip${(v.days || []).includes(d) ? ' on' : ''}"><input type="checkbox" name="d_${d}"${(v.days || []).includes(d) ? ' checked' : ''} hidden>${l}</label>`).join('')}</div>
                <label class="hh-inr hh-revery"${v.rhythm === 'every' ? '' : ' hidden'}><span>alle</span><input class="hh-in" type="number" name="every" min="2" max="60" value="${+v.every || 2}"><span>Tage, ab Beginn</span></label></div>
            <div class="hh-need"${v.asNeeded ? '' : ' hidden'}>${field('Höchstens pro Tag (optional)', `<input class="hh-in" type="number" name="maxDay" min="0" step="any" value="${esc(v.maxDay)}">`)}</div>
            <div class="hh-need"${v.asNeeded ? '' : ' hidden'}>${field('Nachkaufen ab (Mindestbestand)', `<input class="hh-in" type="number" name="min" min="0" step="any" value="${+v.min || 0}">`)}</div>
            <div class="hh-plan"${v.asNeeded ? ' hidden' : ''}>${field('Beginn', `<input class="hh-in" type="date" name="start" value="${esc(v.start)}">`)}</div><div class="hh-plan"${v.asNeeded ? ' hidden' : ''}>${field('Ende (optional)', `<input class="hh-in" type="date" name="end" value="${esc(v.end)}">`)}</div>
            ${field('Hinweis zur Einnahme', `<input class="hh-in" name="hint" maxlength="80" value="${esc(v.hint)}" placeholder="z. B. nach dem Essen">`)}${field('Warnen … Tage bevor leer', `<input class="hh-in" type="number" name="warn" min="1" max="90" value="${esc(v.warn)}" placeholder="Standard: ${P.medWarn}">`)}
            ${field('Arzt / Praxis', `<input class="hh-in" name="doctor" maxlength="80" value="${esc(v.doctor)}">`)}${field('Apotheke', `<input class="hh-in" name="pharmacy" maxlength="80" value="${esc(v.pharmacy)}">`)}
            <label class="hh-chk w"><input type="checkbox" name="rx"${v.rx ? ' checked' : ''}><span>Rezeptpflichtig (erinnert ans Rezept statt nur ans Nachkaufen)</span></label>
            <label class="hh-chk w"><input type="checkbox" name="paused"${v.paused ? ' checked' : ''}><span>Pausiert (erscheint nicht im Tagesplan)</span></label>`}
            ${field('Notiz', `<input class="hh-in" name="note" maxlength="300" value="${esc(v.note)}">`, true)}</div>
            <div class="hh-acts">${m ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
        const fm = mo.box.querySelector('form'); let need = !!v.asNeeded, rhythm = v.rhythm || 'daily';
        if (focus) setTimeout(() => fm[focus] && fm[focus].select(), 80);
        fm.addEventListener('click', e => {
            const md = e.target.closest('[data-mode]'); if (md) { need = md.dataset.mode === 'need'; fm.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b === md)); fm.querySelectorAll('.hh-plan').forEach(x => { x.hidden = need; }); fm.querySelectorAll('.hh-need').forEach(x => { x.hidden = !need; }); }
            const r = e.target.closest('[data-r]'); if (r) { rhythm = r.dataset.r; fm.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', b === r)); fm.querySelector('.hh-rdays').hidden = rhythm !== 'days'; fm.querySelector('.hh-revery').hidden = rhythm !== 'every'; }
        });
        fm.addEventListener('change', e => { if (e.target.name && e.target.name.startsWith('d_')) e.target.parentNode.classList.toggle('on', e.target.checked); });
        const del = mo.box.querySelector('[data-del]'); if (del) del.addEventListener('click', async () => { if (!(await A.confirm(`„${m.name}“ löschen? Die abgehakten Einnahmen gehen dabei verloren.`, { danger: true, ok: 'Löschen' }))) return; try { await A.del('meds', m.id); mo.close(); A.log('Haushalt: Medikament gelöscht'); } catch (x) { A.err(x); } });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const n = k => fm[k] ? Math.max(0, +fm[k].value || 0) : 0, d = { kind: kit ? 'kit' : 'med', name: fm.name.value.trim(), stock: n('stock'), unit: fm.unit.value, expires: fm.expires.value, note: fm.note.value.trim(), person: fm.person ? fm.person.value : (v.person || '') };
            if (!d.name) return;
            if (kit) Object.assign(d, { min: n('min') });
            else {
                const plan = {}, times = {}; SLOTS.forEach(([k]) => { plan[k] = Math.max(0, +fm['p_' + k].value || 0); times[k] = fm['t_' + k].value; });
                const days = WDS.map(w => w[0]).filter(x => fm['d_' + x].checked);
                if (!need && !Object.values(plan).some(x => x > 0)) return A.toast('Trag ein, wie viel zu welcher Zeit genommen wird – oder wähle „Bei Bedarf“.', true);
                if (!need && rhythm === 'days' && !days.length) return A.toast('Wähle mindestens einen Wochentag.', true);
                Object.assign(d, { strength: fm.strength.value.trim(), form: fm.form.value, pack: fm.pack.value === '' ? '' : n('pack'), asNeeded: need, plan, times, rhythm, days, every: Math.max(2, +fm.every.value || 2), start: fm.start.value || today(), end: fm.end.value,
                    hint: fm.hint.value.trim(), warn: fm.warn.value === '' ? '' : Math.max(1, +fm.warn.value), min: need ? n('min') : 0, maxDay: need && fm.maxDay.value !== '' ? n('maxDay') : '', doctor: fm.doctor.value.trim(), pharmacy: fm.pharmacy.value.trim(), rx: fm.rx.checked, paused: fm.paused.checked });
            }
            try { await A.save('meds', m ? m.id : null, d); mo.close(); A.log(m ? 'Haushalt: Medikament geändert' : 'Haushalt: Medikament angelegt'); } catch (x) { A.err(x); } });
    }

    // Medikamentenplan zum Drucken (je Person eine Seite)
    function printPlan(A) {
        const w = window.open('', '_blank'); if (!w) return A.toast('Bitte Pop-ups für diese Seite erlauben.', true);
        const st = A.st.medis || {}, people = st.p ? [st.p] : A.P.persons, meds = A.D.meds.filter(m => m.kind !== 'kit' && !m.paused);
        const page = p => { const list = meds.filter(m => (m.person || A.P.persons[0]) === p), reg = list.filter(m => !m.asNeeded), need = list.filter(m => m.asNeeded); if (!list.length) return '';
            return `<section><h1>Medikamentenplan</h1><div class="hd"><div><small>für</small><b>${esc(p)}</b></div><div><small>Stand</small><b>${new Date().toLocaleDateString('de-DE')}</b></div></div>
                ${reg.length ? `<table><thead><tr><th>Medikament</th><th>Stärke</th><th>Form</th><th class="c">morgens</th><th class="c">mittags</th><th class="c">abends</th><th class="c">zur Nacht</th><th>Wann</th><th>Hinweise</th></tr></thead><tbody>${reg.map(m => `<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.strength || '')}</td><td>${esc(m.form || '')}</td>${SLOTS.map(([k]) => `<td class="c">${+((m.plan || {})[k]) ? num(m.plan[k]) : '–'}</td>`).join('')}<td>${esc(rhythmTxt(m))}</td><td>${esc([m.hint, m.note].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table>` : ''}
                ${need.length ? `<h2>Bei Bedarf</h2><table><thead><tr><th>Medikament</th><th>Stärke</th><th>Form</th><th>Höchstens pro Tag</th><th>Hinweise</th></tr></thead><tbody>${need.map(m => `<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.strength || '')}</td><td>${esc(m.form || '')}</td><td>${m.maxDay ? num(m.maxDay) : '–'}</td><td>${esc([m.hint, m.note].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table>` : ''}
                ${[...new Set(list.map(m => m.doctor).filter(Boolean))].length ? `<p class="ft">Arzt / Praxis: ${esc([...new Set(list.map(m => m.doctor).filter(Boolean))].join(', '))}</p>` : ''}</section>`; };
        w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>Medikamentenplan</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:system-ui,Arial,sans-serif;color:#0f172a;font-size:13px}section{page-break-after:always}section:last-of-type{page-break-after:auto}
            h1{font-size:24px;margin:0 0 10px}h2{font-size:14px;margin:18px 0 6px}.hd{display:flex;gap:40px;margin-bottom:14px}.hd small{display:block;color:#64748b;font-size:11px}.hd b{font-size:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:left;vertical-align:top}th{background:#f1f5f9;font-size:11.5px}.c{text-align:center;width:70px;font-size:15px}
            .ft{margin-top:14px;color:#475569}.note{margin-top:20px;font-size:11px;color:#64748b}@media print{button{display:none}}</style></head><body><button onclick="print()" style="margin-bottom:12px;padding:8px 14px;border:0;border-radius:8px;background:#2563eb;color:#fff;font-weight:600">Drucken / Als PDF speichern</button>
            ${people.map(page).join('') || '<p>Keine Medikamente eingetragen.</p>'}<p class="note">Erstellt mit dem J.Mainz Dashboard. Dieser Plan ersetzt keinen ärztlichen Medikationsplan.</p></body></html>`);
        w.document.close(); A.log('Haushalt: Medikamentenplan gedruckt');
    }
})();
