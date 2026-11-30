// js/haushalt-more.js – Haushalt: Haushaltsplan (wiederkehrende Aufgaben, wer ist dran), Geräte & Garantie (mit Belegen), Zählerstände (Verbrauch, Hochrechnung), Notfallvorrat (BBK-Checkliste).
(function () {
    'use strict';
    const H = window.HH; if (!H) return;
    const { esc, today, addD, addM, diff, isDate, fD, fS, num, eur, inDays, field, sel, choreState, whoOf, nextOf, everyTxt, warrantyState } = H;
    const ROOMS = ['Ganze Wohnung', 'Küche', 'Bad', 'Wohnzimmer', 'Schlafzimmer', 'Kinderzimmer', 'Flur', 'Keller', 'Balkon / Garten', 'Auto'];
    const UNITS = [['d', 'Tage'], ['w', 'Wochen'], ['m', 'Monate'], ['y', 'Jahre']];
    const TPL = [['Staubsaugen', 'Ganze Wohnung', 1, 'w'], ['Staub wischen', 'Ganze Wohnung', 1, 'w'], ['Bad putzen', 'Bad', 1, 'w'], ['Handtücher wechseln', 'Bad', 1, 'w'], ['Küche wischen', 'Küche', 1, 'w'], ['Bettwäsche wechseln', 'Schlafzimmer', 2, 'w'],
        ['Pflanzen gießen', 'Ganze Wohnung', 3, 'd'], ['Kühlschrank reinigen', 'Küche', 1, 'm'], ['Wasserkocher entkalken', 'Küche', 1, 'm'], ['Spülmaschine: Sieb reinigen', 'Küche', 1, 'm'], ['Waschmaschine reinigen (90 °C)', 'Keller', 1, 'm'], ['Duschabfluss reinigen', 'Bad', 1, 'm'],
        ['Backofen reinigen', 'Küche', 3, 'm'], ['Fenster putzen', 'Ganze Wohnung', 3, 'm'], ['Dunstabzug-Filter reinigen', 'Küche', 3, 'm'], ['Matratze wenden', 'Schlafzimmer', 3, 'm'], ['Rauchmelder testen', 'Ganze Wohnung', 1, 'y'], ['Heizkörper entlüften', 'Ganze Wohnung', 1, 'y']];

    // ---------- Haushaltsplan ----------
    H.views.plan = {
        add: A => choreEdit(A, null), addLabel: 'Aufgabe',
        render(A) {
            const st = A.st.plan || (A.st.plan = { who: '' }), P = A.P, t = today();
            const list = A.D.chores.filter(c => !st.who || whoOf(c) === st.who || (!c.who || !c.who.length));
            let h = `<div class="hh-tools">${P.persons.length > 1 ? `<div class="hh-chips"><button type="button" class="hh-chip${!st.who ? ' on' : ''}" data-a="pw" data-w="">Alle</button>${P.persons.map(p => `<button type="button" class="hh-chip${st.who === p ? ' on' : ''}" data-a="pw" data-w="${esc(p)}"><i class="fa-solid fa-user"></i>${esc(p)}</button>`).join('')}</div>` : '<span></span>'}<span class="hh-sp"></span><button type="button" class="hh-btn" data-a="tpl"><i class="fa-solid fa-wand-magic-sparkles"></i>Vorlagen</button></div>`;
            if (!A.D.chores.length) return h + `<div class="hh-card hh-start"><h3><i class="fa-solid fa-broom"></i>Noch kein Haushaltsplan</h3><p>Leg fest, was regelmäßig erledigt werden muss – vom Staubsaugen bis zum Rauchmelder-Test. Nach dem Abhaken plant der Haushalt den nächsten Termin. Mit mehreren Personen wechselt es automatisch, wer dran ist.</p><div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="tpl"><i class="fa-solid fa-wand-magic-sparkles"></i>Aus Vorlagen wählen</button><button type="button" class="hh-btn" data-a="choreNew"><i class="fa-solid fa-plus"></i>Eigene Aufgabe</button></div></div>`;
            const act = list.filter(c => !c.paused), grp = [['Überfällig', act.filter(c => choreState(c).over), 'r'], ['Heute', act.filter(c => choreState(c).days === 0), 'a'], ['Nächste 7 Tage', act.filter(c => { const d = choreState(c).days; return d > 0 && d <= 7; }), ''], ['Später', act.filter(c => choreState(c).days > 7), ''], ['Pausiert', list.filter(c => c.paused), '']];
            const row = c => { const s = choreState(c), w = whoOf(c);
                return `<div class="hh-row hh-chore${c.paused ? ' paused' : ''}"><button type="button" class="hh-check" data-a="choreDone" data-id="${c.id}" title="Erledigt" aria-label="${esc(c.name)} erledigt"${c.paused ? ' disabled' : ''}><i class="fa-regular fa-square"></i></button>
                    <button type="button" class="hh-rt" data-a="choreEdit" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(everyTxt(c.every, c.unit))}${c.room ? ' · ' + esc(c.room) : ''} · ${s.over ? `<span class="hh-bad">fällig seit ${fS(c.next)}</span>` : s.days === 0 ? '<span class="hh-warn">heute</span>' : 'nächstes Mal ' + fS(c.next) + ` (${inDays(s.days)})`}${c.last ? ' · zuletzt ' + fS(c.last) : ''}</small></button>
                    ${w ? `<span class="hh-who" title="ist dran"><i class="fa-solid fa-user"></i>${esc(w)}</span>` : ''}${c.last && c.prevNext !== undefined && c.last === t ? `<button type="button" class="hh-ib sm" data-a="choreUndo" data-id="${c.id}" title="Rückgängig" aria-label="Rückgängig"><i class="fa-solid fa-rotate-left"></i></button>` : ''}</div>`; };
            return h + grp.filter(g => g[1].length).map(([l, cs, cls]) => `<section class="hh-card hh-grp"><h3 class="${cls ? 'hh-h3' + cls : ''}">${l}<small>${cs.length}</small></h3>${cs.sort((a, b) => (a.next || '').localeCompare(b.next || '')).map(row).join('')}</section>`).join('');
        },
        actions: {
            pw: (A, el) => { A.st.plan.who = el.dataset.w; A.render(); },
            choreNew: A => choreEdit(A, null), choreEdit: (A, el) => choreEdit(A, A.D.chores.find(c => c.id === el.dataset.id)),
            choreUndo: (A, el) => { const c = A.D.chores.find(x => x.id === el.dataset.id); if (c) H.choreDone(A, c, true); },
            tpl: A => templates(A)
        }
    };
    function choreEdit(A, c, pre) {
        const P = A.P, v = { name: '', room: '', every: 1, unit: 'w', next: today(), fixed: false, who: [], note: '', paused: false, ...(c || {}), ...(pre || {}) };
        const m = A.modal(`<form><h3><i class="fa-solid fa-broom"></i>${c ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}</h3><div class="hh-form">
            ${field('Was', `<input class="hh-in" name="name" required maxlength="80" value="${esc(v.name)}" placeholder="z. B. Bad putzen">`, true)}
            ${field('Wie oft: alle', `<input class="hh-in" type="number" name="every" min="1" max="99" value="${+v.every || 1}">`)}${field('', sel('unit', UNITS, v.unit))}
            ${field('Nächstes Mal', `<input class="hh-in" type="date" name="next" required value="${esc(v.next)}">`)}${field('Raum', `<input class="hh-in" name="room" list="hh-rooms" maxlength="40" value="${esc(v.room)}"><datalist id="hh-rooms">${ROOMS.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`)}
            ${P.persons.length > 1 ? `<div class="hh-f w"><span>Wer macht es? (bei mehreren wechselt es nach jedem Erledigen)</span><div class="hh-chips">${P.persons.map(p => `<label class="hh-chip${(v.who || []).includes(p) ? ' on' : ''}"><input type="checkbox" name="who" value="${esc(p)}"${(v.who || []).includes(p) ? ' checked' : ''} hidden><i class="fa-solid fa-user"></i>${esc(p)}</label>`).join('')}</div>${c && whoOf(c) ? `<small class="hh-note">Gerade dran: <b>${esc(whoOf(c))}</b></small>` : ''}</div>` : ''}
            ${field('Notiz', `<input class="hh-in" name="note" maxlength="200" value="${esc(v.note)}">`, true)}
            <label class="hh-chk w"><input type="checkbox" name="fixed"${v.fixed ? ' checked' : ''}><span>Fester Rhythmus: der nächste Termin richtet sich nach dem geplanten Datum, nicht nach dem Tag des Erledigens</span></label>
            <label class="hh-chk w"><input type="checkbox" name="paused"${v.paused ? ' checked' : ''}><span>Pausiert</span></label>
            ${c && (c.hist || []).length ? `<p class="hh-note w">Zuletzt erledigt: ${(c.hist || []).slice(0, 6).map(fS).join(', ')}</p>` : ''}</div>
            <div class="hh-acts">${c ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        fm.addEventListener('change', e => { if (e.target.name === 'who') e.target.parentNode.classList.toggle('on', e.target.checked); });
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await A.confirm(`„${c.name}“ aus dem Haushaltsplan löschen?`, { danger: true, ok: 'Löschen' }))) return; try { await A.del('chores', c.id); m.close(); } catch (x) { A.err(x); } });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const who = [...fm.querySelectorAll('[name="who"]:checked')].map(i => i.value), data = { name: fm.name.value.trim(), every: Math.max(1, Math.min(99, +fm.every.value || 1)), unit: fm.unit.value, next: fm.next.value || today(), room: fm.room.value.trim(), who, note: fm.note.value.trim(), fixed: fm.fixed.checked, paused: fm.paused.checked };
            if (!data.name) return; if (c && JSON.stringify(c.who || []) !== JSON.stringify(who)) data.turn = 0;
            try { await A.save('chores', c ? c.id : null, data); m.close(); A.log(c ? 'Haushalt: Aufgabe geändert' : 'Haushalt: Aufgabe angelegt'); } catch (x) { A.err(x); } });
    }
    function templates(A) {
        const have = new Set(A.D.chores.map(c => (c.name || '').toLowerCase()));
        const m = A.modal(`<form><h3><i class="fa-solid fa-wand-magic-sparkles"></i>Vorlagen für den Haushaltsplan</h3><p class="hh-note">Wähle aus, was du übernehmen möchtest. Rhythmus und Termin kannst du danach jederzeit ändern.</p>
            <div class="hh-tpl">${TPL.map(([n, r, e, u], i) => `<label class="hh-chk${have.has(n.toLowerCase()) ? ' dim' : ''}"><input type="checkbox" name="t" value="${i}"${have.has(n.toLowerCase()) ? ' disabled' : ''}><span><b>${esc(n)}</b><small>${everyTxt(e, u)} · ${esc(r)}${have.has(n.toLowerCase()) ? ' · schon vorhanden' : ''}</small></span></label>`).join('')}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Übernehmen</button></div></form>`, { wide: true });
        m.box.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const sel2 = [...e.target.querySelectorAll('[name="t"]:checked')].map(i => TPL[+i.value]); if (!sel2.length) return m.close();
            try { const b = A.db.batch(), t = today(); sel2.forEach(([name, room, every, unit], i) => b.set(A.col('chores').doc(), { name, room, every, unit, next: unit === 'd' || unit === 'w' ? addD(t, i % 3) : addD(t, 3 + (i % 10)), who: A.P.persons.length > 1 ? [...A.P.persons] : [], turn: 0, note: '', fixed: false, paused: false, hist: [], owner: A.U.email, createdAt: A.ts(), updatedAt: A.ts() }));
                await b.commit(); m.close(); A.toast(`${sel2.length} ${sel2.length === 1 ? 'Aufgabe' : 'Aufgaben'} übernommen`); A.log('Haushalt: Vorlagen übernommen', { anzahl: sel2.length }); } catch (x) { A.err(x); } });
    }

    // ---------- Geräte & Garantie ----------
    H.views.geraete = {
        add: A => deviceEdit(A, null), addLabel: 'Gerät',
        render(A) {
            if (!A.D.devices.length) return `<div class="hh-card hh-start"><h3><i class="fa-solid fa-plug"></i>Noch keine Geräte</h3><p>Trag Geräte mit Kaufdatum und Garantie ein und häng Kaufbeleg und Anleitung an. Der Haushalt erinnert, bevor die Garantie endet. Wartung wie „Entkalken alle 6 Wochen“ landet auf Wunsch im Haushaltsplan.</p><div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="devNew"><i class="fa-solid fa-plus"></i>Gerät eintragen</button></div></div>`;
            const list = A.D.devices.slice().sort((a, b) => { const x = warrantyState(a), y = warrantyState(b); return (y.soon - x.soon) || ((x.ended ? 1 : 0) - (y.ended ? 1 : 0)) || (a.warranty || '9').localeCompare(b.warranty || '9'); });
            const total = A.D.devices.reduce((s, g) => s + (+g.price || 0), 0);
            return `<div class="hh-tools"><span class="hh-note">${A.D.devices.length} ${A.D.devices.length === 1 ? 'Gerät' : 'Geräte'}${total ? ` · Kaufwert zusammen ${eur(total)}` : ''}</span></div><div class="hh-devs">${list.map(g => { const s = warrantyState(g), ch = A.D.chores.find(c => c.device === g.id);
                return `<button type="button" class="hh-card hh-dev" data-a="devEdit" data-id="${g.id}"><span class="hh-ri" style="--c:#38bdf8"><i class="fa-solid fa-plug"></i></span><span class="hh-rt"><b>${esc(g.name)}</b><small>${esc([g.brand, g.model].filter(Boolean).join(' '))}</small></span>
                    <span class="hh-devm">${g.bought ? `<span><small>Gekauft</small>${fD(g.bought)}${g.price ? ' · ' + eur(g.price) : ''}</span>` : ''}${g.warranty ? `<span><small>Garantie</small><b class="${s.ended ? 'hh-mut' : s.soon ? 'hh-warn' : 'hh-ok'}">${s.ended ? 'abgelaufen' : 'bis ' + fD(g.warranty)}</b>${s.soon ? ` <em>(${inDays(s.days)})</em>` : ''}</span>` : ''}${ch ? `<span><small>Wartung</small>${esc(ch.name)} · ${fS(ch.next)}</span>` : ''}${g.files ? `<span><small>Belege</small><i class="fa-solid fa-paperclip"></i> ${g.files}</span>` : ''}</span></button>`; }).join('')}</div>`;
        },
        actions: { devNew: A => deviceEdit(A, null), devEdit: (A, el) => deviceEdit(A, A.D.devices.find(g => g.id === el.dataset.id)) }
    };
    function deviceEdit(A, g) {
        const v = { name: '', brand: '', model: '', serial: '', bought: today(), price: '', shop: '', months: 24, warranty: '', note: '', ...(g || {}) }, ch = g ? A.D.chores.find(c => c.device === g.id) : null;
        if (!g) v.warranty = addM(v.bought, 24);
        const m = A.modal(`<form><h3><i class="fa-solid fa-plug"></i>${g ? 'Gerät bearbeiten' : 'Neues Gerät'}</h3><div class="hh-form">
            ${field('Gerät', `<input class="hh-in" name="name" required maxlength="80" value="${esc(v.name)}" placeholder="z. B. Waschmaschine">`, true)}
            ${field('Hersteller', `<input class="hh-in" name="brand" maxlength="60" value="${esc(v.brand)}">`)}${field('Modell', `<input class="hh-in" name="model" maxlength="60" value="${esc(v.model)}">`)}
            ${field('Seriennummer', `<input class="hh-in" name="serial" maxlength="60" value="${esc(v.serial)}">`)}${field('Händler', `<input class="hh-in" name="shop" maxlength="60" value="${esc(v.shop)}">`)}
            ${field('Kaufdatum', `<input class="hh-in" type="date" name="bought" value="${esc(v.bought)}">`)}${field('Preis (€)', `<input class="hh-in" type="number" name="price" min="0" step="0.01" value="${esc(v.price)}">`)}
            ${field('Garantie (Monate)', `<input class="hh-in" type="number" name="months" min="0" max="240" value="${esc(v.months)}">`)}${field('Garantie bis', `<input class="hh-in" type="date" name="warranty" value="${esc(v.warranty)}">`)}
            ${A.R.plan ? `<div class="hh-f w"><span>Wartung (optional, kommt in den Haushaltsplan)</span><span class="hh-inr"><input class="hh-in" name="mname" maxlength="60" value="${esc(ch ? ch.name : '')}" placeholder="z. B. Entkalken"><span>alle</span><input class="hh-in hh-n" type="number" name="mevery" min="1" max="99" value="${ch ? ch.every : 6}">${sel('munit', UNITS, ch ? ch.unit : 'w')}</span></div>` : ''}
            ${field('Notiz', `<input class="hh-in" name="note" maxlength="300" value="${esc(v.note)}">`, true)}
            <div class="hh-f w"><span>Kaufbeleg, Anleitung, Fotos (je bis 3 MB)</span><div class="hh-files"></div><label class="hh-btn hh-addf"><i class="fa-solid fa-paperclip"></i>Datei anhängen<input type="file" multiple hidden accept="image/*,application/pdf,.doc,.docx,.txt"></label></div></div>
            <div class="hh-acts">${g ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}${g && g.warranty ? '<button type="button" class="hh-btn" data-cal><i class="fa-solid fa-calendar-plus"></i>Garantie-Ende in den Kalender</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`, { wide: true });
        const fm = m.box.querySelector('form'), syncW = () => { if (isDate(fm.bought.value) && fm.months.value !== '') fm.warranty.value = addM(fm.bought.value, Math.max(0, +fm.months.value || 0)); };
        fm.bought.addEventListener('change', syncW); fm.months.addEventListener('input', syncW);
        const F = files(A, m.box.querySelector('.hh-files'), fm.querySelector('input[type=file]'), g ? g.id : null);
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await A.confirm(`„${g.name}“ löschen? Angehängte Belege werden mitgelöscht.`, { danger: true, ok: 'Löschen' }))) return; try { await F.removeAll(); if (ch) await A.del('chores', ch.id); await A.del('devices', g.id); m.close(); } catch (x) { A.err(x); } });
        const cl = m.box.querySelector('[data-cal]'); if (cl) cl.addEventListener('click', () => H.toCalendar(A, `Garantie endet: ${g.name}`, addD(g.warranty, -14) < today() ? today() : addD(g.warranty, -14), `Garantie bis ${fD(g.warranty)}.${g.shop ? ' Händler: ' + g.shop : ''}`));
        fm.addEventListener('submit', async e => { e.preventDefault();
            const data = { name: fm.name.value.trim(), brand: fm.brand.value.trim(), model: fm.model.value.trim(), serial: fm.serial.value.trim(), shop: fm.shop.value.trim(), bought: fm.bought.value, price: fm.price.value === '' ? '' : Math.max(0, +fm.price.value), months: fm.months.value === '' ? '' : +fm.months.value, warranty: fm.warranty.value, note: fm.note.value.trim() };
            if (!data.name) return;
            try { const id = await A.save('devices', g ? g.id : null, data); const n = await F.upload(id); if (n || F.count() !== (g ? g.files || 0 : 0)) await A.save('devices', id, { files: F.count() });
                const mn = A.R.plan ? fm.mname.value.trim() : null;
                if (mn === null) { /* kein Recht auf den Haushaltsplan: Wartung nicht anfassen */ }
                else if (mn) { const cd = { name: `${mn}: ${data.name}`.slice(0, 80), every: Math.max(1, +fm.mevery.value || 1), unit: fm.munit.value, device: id };
                    if (ch) await A.save('chores', ch.id, cd); else await A.save('chores', null, { ...cd, room: '', next: nextOf(today(), cd.every, cd.unit), who: [], turn: 0, note: '', fixed: false, paused: false, hist: [] }); }
                else if (ch) await A.del('chores', ch.id);
                m.close(); A.log(g ? 'Haushalt: Gerät geändert' : 'Haushalt: Gerät angelegt'); } catch (x) { A.err(x); } });
    }
    // Anhänge: hh_devices/{id}/files/{f} + chunks (wie bei Terminen und Rechnungen)
    function files(A, box, input, id) {
        let saved = [], pending = []; const size = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
        const ref = gid => A.col('devices').doc(gid).collection('files');
        const paint = () => { box.innerHTML = saved.map(x => `<div class="hh-file"><i class="fa-solid ${/pdf/.test(x.mime || '') ? 'fa-file-pdf' : /^image\//.test(x.mime || '') ? 'fa-file-image' : 'fa-file'}"></i><span>${esc(x.name)}<small>${size(x.size || 0)}</small></span><button type="button" class="hh-ib sm" data-fdl="${esc(x.id)}" title="Öffnen" aria-label="Öffnen"><i class="fa-solid fa-download"></i></button><button type="button" class="hh-ib sm" data-fx="${esc(x.id)}" title="Entfernen" aria-label="Entfernen"><i class="fa-solid fa-trash-can"></i></button></div>`).join('')
            + pending.map((x, i) => `<div class="hh-file"><i class="fa-solid fa-file-arrow-up"></i><span>${esc(x.name)}<small>${size(x.size)} · wird beim Speichern hochgeladen</small></span><button type="button" class="hh-ib sm" data-fp="${i}" title="Entfernen" aria-label="Entfernen"><i class="fa-solid fa-xmark"></i></button></div>`).join(''); };
        if (id) ref(id).get().then(s => { saved = s.docs.map(d => ({ id: d.id, ...d.data() })); paint(); }).catch(() => {});
        input.addEventListener('change', () => { [...input.files].forEach(f => { if (f.size > 3 * 1048576) return A.toast(`„${f.name}“ ist größer als 3 MB.`, true); if (/^(image\/svg|text\/html|application\/(xhtml|javascript)|text\/javascript)/i.test(f.type)) return A.toast(`„${f.name}“: dieser Dateityp geht nicht.`, true); pending.push(f); }); input.value = ''; paint(); });
        box.addEventListener('click', async e => {
            const p = e.target.closest('[data-fp]'); if (p) { pending.splice(+p.dataset.fp, 1); return paint(); }
            const dl = e.target.closest('[data-fdl]'); if (dl) { try { const r = ref(id).doc(dl.dataset.fdl), meta = (await r.get()).data() || {}, parts = (await r.collection('chunks').get()).docs.map(d => d.data()).sort((a, b) => a.i - b.i), bin = atob(parts.map(x => x.data).join('')), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                const url = URL.createObjectURL(new Blob([arr], { type: meta.mime || 'application/octet-stream' })), a = Object.assign(document.createElement('a'), { href: url, download: meta.name || 'Beleg' }); if (/^(image\/|application\/pdf)/.test(meta.mime || '')) { a.target = '_blank'; a.removeAttribute('download'); } document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); } catch (x) { A.err(x); } }
            const fx = e.target.closest('[data-fx]'); if (fx) { if (!(await A.confirm('Anhang löschen?', { danger: true, ok: 'Löschen' }))) return; try { await removeOne(id, fx.dataset.fx); saved = saved.filter(x => x.id !== fx.dataset.fx); paint(); await A.save('devices', id, { files: saved.length }); } catch (x) { A.err(x); } }
        });
        async function removeOne(gid, fid) { const r = ref(gid).doc(fid), ch = await r.collection('chunks').get(), b = A.db.batch(); ch.docs.forEach(d => b.delete(d.ref)); b.delete(r); await b.commit(); }
        return {
            count: () => saved.length + pending.length,
            removeAll: async () => { for (const x of saved) await removeOne(id, x.id); },
            upload: async gid => { let n = 0;
                for (const f of pending) { const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
                    const r = ref(gid).doc(), parts = Math.max(1, Math.ceil(b64.length / 700000));
                    await r.set({ name: f.name.slice(0, 200), mime: (f.type || 'application/octet-stream').slice(0, 100), size: f.size, parts, owner: A.U.email, at: A.ts() });
                    for (let i = 0; i < parts; i++) await r.collection('chunks').doc(String(i).padStart(3, '0')).set({ i, data: b64.slice(i * 700000, (i + 1) * 700000), owner: A.U.email });
                    saved.push({ id: r.id, name: f.name }); n++; }
                pending = []; return n; }
        };
    }

    // ---------- Zählerstände ----------
    const MK = { strom: ['Strom', 'fa-bolt', '#facc15', 'kWh'], wasser: ['Wasser', 'fa-droplet', '#38bdf8', 'm³'], gas: ['Gas', 'fa-fire-flame-simple', '#fb923c', 'm³'], heizung: ['Heizung', 'fa-temperature-half', '#f87171', 'Einheiten'], sonst: ['Sonstiges', 'fa-gauge-high', '#a3e635', ''] };
    // Stand an einem Tag aus den Ablesungen (linear dazwischen); null außerhalb
    const valAt = (rs, d) => { if (!rs.length || d < rs[0].d || d > rs[rs.length - 1].d) return null; for (let i = 0; i < rs.length; i++) { if (rs[i].d === d) return rs[i].v; if (rs[i].d > d) { const a = rs[i - 1], b = rs[i], f = diff(a.d, d) / Math.max(1, diff(a.d, b.d)); return a.v + (b.v - a.v) * f; } } return null; };
    function meterCalc(z) {
        const rs = (z.readings || []).filter(r => isDate(r.d) && isFinite(r.v)).sort((a, b) => a.d.localeCompare(b.d)), out = { rs, last: rs[rs.length - 1] || null, months: [] };
        if (rs.length >= 2) { const last = rs[rs.length - 1], from = rs.find(r => diff(r.d, last.d) <= 365) || rs[0], start = from === last ? rs[rs.length - 2] : from, days = diff(start.d, last.d);
            if (days >= 7) { out.perDay = (last.v - start.v) / days; out.year = out.perDay * 365; if (+z.price) { out.cost = out.year * +z.price + (+z.base || 0); if (+z.abschlag) out.balance = +z.abschlag * 12 - out.cost; } } }
        const t = today(); for (let i = 11; i >= 0; i--) { const a = addM(t.slice(0, 8) + '01', -i), b = addM(a, 1), va = valAt(rs, a), vb = valAt(rs, b > t ? t : b); out.months.push({ m: a, v: va != null && vb != null ? Math.max(0, vb - va) : null, part: b > t }); }
        return out;
    }
    H.views.zaehler = {
        add: A => meterEdit(A, null), addLabel: 'Zähler',
        render(A) {
            if (!A.D.meters.length) return `<div class="hh-card hh-start"><h3><i class="fa-solid fa-gauge-high"></i>Noch keine Zähler</h3><p>Trag Strom, Wasser oder Gas ein und lies regelmäßig ab (z. B. einmal im Monat). Der Haushalt zeigt den Verbrauch pro Monat, rechnet aufs Jahr hoch und schätzt mit Preis und Abschlag, ob eine Nachzahlung droht.</p><div class="hh-acts start">${['strom', 'wasser', 'gas'].map(k => `<button type="button" class="hh-btn" data-a="meterQuick" data-k="${k}"><i class="fa-solid ${MK[k][1]}" style="color:${MK[k][2]}"></i>${MK[k][0]}</button>`).join('')}</div></div>`;
            return `<div class="hh-meters">${A.D.meters.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(z => { const k = MK[z.kind] || MK.sonst, c = meterCalc(z), u = z.unit || k[3], mx = Math.max(1, ...c.months.map(x => x.v || 0)), ago = c.last ? diff(c.last.d, today()) : null;
                return `<section class="hh-card hh-meter"><h3><i class="fa-solid ${k[1]}" style="color:${k[2]}"></i>${esc(z.name || k[0])}${z.number ? `<small>Nr. ${esc(z.number)}</small>` : ''}<span class="hh-sp"></span><button type="button" class="hh-ib sm" data-a="meterEdit" data-id="${z.id}" title="Bearbeiten" aria-label="Zähler bearbeiten"><i class="fa-solid fa-pen"></i></button><button type="button" class="hh-btn sm pri" data-a="read" data-id="${z.id}"><i class="fa-solid fa-plus"></i>Ablesen</button></h3>
                    <div class="hh-mk"><div><small>Letzter Stand</small><b>${c.last ? num(c.last.v) : '–'} <em>${esc(u)}</em></b><span class="${ago > 45 ? 'hh-warn' : ''}">${c.last ? fD(c.last.d) + (ago > 45 ? ` · vor ${ago} Tagen` : '') : 'noch nicht abgelesen'}</span></div>
                    <div><small>Pro Monat (Ø)</small><b>${c.perDay != null ? num(c.perDay * 30.4) : '–'} <em>${esc(u)}</em></b><span>${c.perDay != null ? num(c.perDay) + ' ' + esc(u) + ' am Tag' : 'ab zwei Ablesungen'}</span></div>
                    <div><small>Hochrechnung Jahr</small><b>${c.year != null ? num(Math.round(c.year)) : '–'} <em>${esc(u)}</em></b><span>${c.cost != null ? '≈ ' + eur(c.cost) : +z.price ? '' : 'mit Preis: Kosten'}</span></div>
                    ${c.balance != null ? `<div><small>Abschlag ${eur(z.abschlag)} im Monat</small><b class="${c.balance >= 0 ? 'hh-ok' : 'hh-bad'}">${c.balance >= 0 ? 'Guthaben' : 'Nachzahlung'}</b><span>≈ ${eur(Math.abs(c.balance))} im Jahr (geschätzt)</span></div>` : ''}</div>
                    ${c.months.some(x => x.v != null) ? `<div class="hh-mbars">${c.months.map(x => `<div title="${new Date(x.m + 'T00:00:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}: ${x.v != null ? num(Math.round(x.v * 10) / 10) + ' ' + esc(u) : 'keine Daten'}${x.part ? ' (bis heute)' : ''}"><i style="height:${x.v != null ? Math.max(3, x.v / mx * 100) : 0}%;--c:${k[2]}"${x.part ? ' class="part"' : ''}></i><span>${new Date(x.m + 'T00:00:00').toLocaleDateString('de-DE', { month: 'narrow' })}</span></div>`).join('')}</div>` : ''}
                    ${c.rs.length ? `<details class="hh-rd"><summary>${c.rs.length} ${c.rs.length === 1 ? 'Ablesung' : 'Ablesungen'}</summary>${c.rs.slice().reverse().map((r, i, arr) => `<div class="hh-row"><span class="hh-rt"><b>${num(r.v)} ${esc(u)}</b><small>${fD(r.d)}${arr[i + 1] ? ` · +${num(Math.round((r.v - arr[i + 1].v) * 100) / 100)} seit ${fS(arr[i + 1].d)}` : ''}${r.note ? ' · ' + esc(r.note) : ''}</small></span><button type="button" class="hh-ib sm" data-a="readDel" data-id="${z.id}" data-d="${r.d}" data-v="${r.v}" title="Ablesung löschen" aria-label="Ablesung löschen"><i class="fa-solid fa-trash-can"></i></button></div>`).join('')}</details>` : ''}</section>`; }).join('')}</div>`;
        },
        actions: {
            meterQuick: (A, el) => meterEdit(A, null, { kind: el.dataset.k }), meterEdit: (A, el) => meterEdit(A, A.D.meters.find(z => z.id === el.dataset.id)),
            read: (A, el) => reading(A, A.D.meters.find(z => z.id === el.dataset.id)),
            readDel: async (A, el) => { const z = A.D.meters.find(x => x.id === el.dataset.id); if (!z || !(await A.confirm(`Ablesung vom ${fD(el.dataset.d)} löschen?`, { danger: true, ok: 'Löschen' }))) return; try { await A.save('meters', z.id, { readings: (z.readings || []).filter(r => !(r.d === el.dataset.d && String(r.v) === el.dataset.v)) }); } catch (x) { A.err(x); } }
        }
    };
    function meterEdit(A, z, pre) {
        const v = { kind: 'strom', name: '', number: '', unit: '', price: '', base: '', abschlag: '', ...(z || {}), ...(pre || {}) };
        const m = A.modal(`<form><h3><i class="fa-solid fa-gauge-high"></i>${z ? 'Zähler bearbeiten' : 'Neuer Zähler'}</h3><div class="hh-form">
            ${field('Art', sel('kind', Object.entries(MK).map(([k, x]) => [k, x[0]]), v.kind))}${field('Name', `<input class="hh-in" name="name" maxlength="60" value="${esc(v.name)}" placeholder="z. B. Strom Wohnung">`)}
            ${field('Zählernummer', `<input class="hh-in" name="number" maxlength="40" value="${esc(v.number)}">`)}${field('Einheit', `<input class="hh-in" name="unit" maxlength="12" value="${esc(v.unit)}" placeholder="${esc((MK[v.kind] || MK.sonst)[3])}">`)}
            ${field('Arbeitspreis (€ je Einheit)', `<input class="hh-in" type="number" name="price" min="0" step="0.0001" value="${esc(v.price)}" placeholder="z. B. 0,32">`)}${field('Grundpreis (€ im Jahr)', `<input class="hh-in" type="number" name="base" min="0" step="0.01" value="${esc(v.base)}">`)}
            ${field('Abschlag (€ im Monat)', `<input class="hh-in" type="number" name="abschlag" min="0" step="0.01" value="${esc(v.abschlag)}">`)}${z ? '' : field('Aktueller Stand (optional)', '<input class="hh-in" type="number" name="first" min="0" step="any">')}
            <p class="hh-note w">Preise stehen auf der letzten Abrechnung oder im Vertrag. Ohne Preise zeigt der Haushalt nur den Verbrauch.</p></div>
            <div class="hh-acts">${z ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Löschen</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        const d = m.box.querySelector('[data-del]'); if (d) d.addEventListener('click', async () => { if (!(await A.confirm(`Zähler „${z.name || (MK[z.kind] || MK.sonst)[0]}“ mit allen Ablesungen löschen?`, { danger: true, ok: 'Löschen' }))) return; try { await A.del('meters', z.id); m.close(); } catch (x) { A.err(x); } });
        fm.addEventListener('submit', async e => { e.preventDefault(); const n = k => fm[k].value === '' ? '' : Math.max(0, +fm[k].value);
            const data = { kind: fm.kind.value, name: fm.name.value.trim() || MK[fm.kind.value][0], number: fm.number.value.trim(), unit: fm.unit.value.trim() || MK[fm.kind.value][3], price: n('price'), base: n('base'), abschlag: n('abschlag') };
            if (!z) data.readings = fm.first && fm.first.value !== '' ? [{ d: today(), v: +fm.first.value }] : [];
            try { await A.save('meters', z ? z.id : null, data); m.close(); A.log(z ? 'Haushalt: Zähler geändert' : 'Haushalt: Zähler angelegt'); } catch (x) { A.err(x); } });
    }
    function reading(A, z) {
        if (!z) return; const c = meterCalc(z), u = z.unit || (MK[z.kind] || MK.sonst)[3];
        const m = A.modal(`<form><h3><i class="fa-solid ${(MK[z.kind] || MK.sonst)[1]}"></i>Zähler ablesen: ${esc(z.name)}</h3>${c.last ? `<p class="hh-note">Letzter Stand: <b>${num(c.last.v)} ${esc(u)}</b> am ${fD(c.last.d)}</p>` : ''}<div class="hh-form">
            ${field('Datum', `<input class="hh-in" type="date" name="d" required value="${today()}" max="${today()}">`)}${field(`Stand (${esc(u)})`, '<input class="hh-in" type="number" name="v" required min="0" step="any" autofocus>')}
            ${field('Notiz (optional)', '<input class="hh-in" name="note" maxlength="100" placeholder="z. B. Zähler getauscht">', true)}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri"><i class="fa-solid fa-check"></i>Speichern</button></div></form>`);
        const fm = m.box.querySelector('form');
        fm.addEventListener('submit', async e => { e.preventDefault(); const r = { d: fm.d.value, v: +fm.v.value }, note = fm.note.value.trim(); if (note) r.note = note; if (!isDate(r.d) || !isFinite(r.v)) return;
            const before = c.rs.filter(x => x.d <= r.d).pop(); if (before && r.v < before.v && !(await A.confirm(`Der Stand ist kleiner als am ${fD(before.d)} (${num(before.v)}). Trotzdem speichern?`))) return;
            try { await A.save('meters', z.id, { readings: [...c.rs.filter(x => x.d !== r.d), r].sort((a, b) => a.d.localeCompare(b.d)).slice(-400) }); m.close(); A.log('Haushalt: Zähler abgelesen'); } catch (x) { A.err(x); } });
    }

    // ---------- Notfallvorrat (Empfehlung des BBK: Vorrat für 10 Tage) ----------
    const FOOD = [['wasser', 'Getränke (Wasser, Saft)', 20, 'l', '2 Liter pro Tag und Person, auch zum Kochen', 'fa-bottle-water'], ['getreide', 'Getreide, Brot, Kartoffeln, Nudeln, Reis', 3.5, 'kg', 'z. B. Knäckebrot, Zwieback, Nudeln, Reis', 'fa-wheat-awn'],
        ['gemuese', 'Gemüse, Hülsenfrüchte', 4, 'kg', 'im Glas oder in Dosen, schon gekocht', 'fa-carrot'], ['obst', 'Obst, Nüsse', 2.5, 'kg', 'in Dosen oder Gläsern, lagerfähiges Frischobst', 'fa-apple-whole'], ['milch', 'Milch, Milchprodukte', 2.6, 'kg', 'z. B. H-Milch, Hartkäse', 'fa-cheese'],
        ['fleisch', 'Fisch, Fleisch, Eier', 1.5, 'kg', 'Konserven, Volleipulver ist lange haltbar', 'fa-fish'], ['fett', 'Fette, Öle', 0.357, 'kg', 'z. B. Öl, Margarine', 'fa-bottle-droplet']];
    const MORE = [['Hausapotheke & Hygiene', 'fa-kit-medical', ['Persönliche Medikamente (Vorrat)', 'Verbandkasten', 'Desinfektionsmittel', 'Schmerz- und Fiebermittel', 'Fieberthermometer', 'Toilettenpapier', 'Seife, Zahnbürste, Zahnpasta', 'Müllbeutel', 'Haushaltshandschuhe']],
        ['Stromausfall', 'fa-bolt', ['Taschenlampe', 'Ersatzbatterien', 'Radio mit Batterie oder Kurbel', 'Powerbank (geladen)', 'Kerzen, Teelichter', 'Streichhölzer, Feuerzeug', 'Campingkocher mit Brennstoff', 'Bargeld']],
        ['Dokumente & Notgepäck', 'fa-folder-open', ['Wichtige Dokumente in einer Mappe (Kopien)', 'Rucksack als Notgepäck', 'Wetterfeste Kleidung, Decke', 'Liste mit Notfallnummern']]];
    H.views.notfall = {
        calm: true,
        render(A) {
            const P = A.P, done = P.notfall || {}, n = Math.max(1, +P.notfallN || P.persons.length || 1), keys = [...FOOD.map(f => 'f:' + f[0]), ...MORE.flatMap(g => g[2].map(x => 'm:' + x))], ok = keys.filter(k => done[k]).length, pct = Math.round(ok / keys.length * 100);
            const row = (k, title, sub, icon) => `<div class="hh-row hh-nf${done[k] ? ' done' : ''}"><button type="button" class="hh-check" data-a="nf" data-k="${esc(k)}" aria-pressed="${!!done[k]}" aria-label="${esc(title)} vorhanden"><i class="fa-${done[k] ? 'solid fa-square-check' : 'regular fa-square'}"></i></button>${icon ? `<span class="hh-ri" style="--c:#a3e635"><i class="fa-solid ${icon}"></i></span>` : ''}<span class="hh-rt"><b>${esc(title)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${done[k] || !A.R.einkauf ? '' : `<button type="button" class="hh-ib sm" data-a="nfShop" data-t="${esc(title)}" title="Auf die Einkaufsliste" aria-label="Auf die Einkaufsliste"><i class="fa-solid fa-cart-plus"></i></button>`}</div>`;
            return `<section class="hh-card"><h3><i class="fa-solid fa-life-ring"></i>Notfallvorrat für 10 Tage<span class="hh-sp"></span><label class="hh-inr hh-nfn"><span>Personen</span><input class="hh-in hh-n" type="number" min="1" max="20" value="${n}" data-c="nfn" aria-label="Anzahl Personen"></label></h3>
                <p class="hh-note">Empfehlung des Bundesamts für Bevölkerungsschutz und Katastrophenhilfe (BBK): Vorrat für 10 Tage, falls Strom, Wasser oder Einkaufen ausfallen. Hak ab, was du schon hast.</p>
                <div class="hh-bar2 g big"><i style="width:${Math.max(2, pct)}%"></i></div><p class="hh-note"><b>${ok} von ${keys.length}</b> erledigt (${pct} %)</p></section>
                <div class="hh-grid2"><section class="hh-card"><h3><i class="fa-solid fa-utensils"></i>Getränke und Lebensmittel<small>für ${n} ${n === 1 ? 'Person' : 'Personen'}</small></h3>${FOOD.map(([k, t, q, u, s, i]) => row('f:' + k, t, `<b>${num(Math.round(q * n * 100) / 100)} ${u}</b> · ${esc(s)}`, i)).join('')}</section>
                <div>${MORE.map(([t, i, list]) => `<section class="hh-card"><h3><i class="fa-solid ${i}"></i>${t}</h3>${list.map(x => row('m:' + x, x, '', '')).join('')}</section>`).join('')}</div></div>`;
        },
        changes: { nfn: async (A, el) => { try { await A.savePrefs({ notfallN: Math.max(1, Math.min(20, +el.value || 1)) }); A.render(); } catch (x) { A.err(x); } } },
        actions: {
            nf: async (A, el) => { const k = el.dataset.k, nf = { ...(A.P.notfall || {}) }; if (nf[k]) delete nf[k]; else nf[k] = true; try { await A.savePrefs({ notfall: nf }); A.render(); } catch (x) { A.err(x); } },
            nfShop: async (A, el) => { try { if (await H.addToShop(A, { id: '', name: el.dataset.t, qty: 1, unit: 'Stück', cat: /Medikament|Verband|Desinfektion|Fieber|Schmerz/.test(el.dataset.t) ? 'Apotheke' : H.guessCat(el.dataset.t), shopName: '' }, 1)) A.toast(`„${el.dataset.t}“ steht auf der Einkaufsliste`); } catch (x) { A.err(x); } }
        }
    };
})();
