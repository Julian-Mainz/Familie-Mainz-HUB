// js/haushalt-kueche.js – Haushalt: Rezepte (privat, einzeln für alle freigebbar) und Essensplan (Woche planen, Einkauf, Gekocht).
// Rezepte: hh_recipes { name, cat, portions, time, tags, ingredients: [{ q, u, n }], steps, note, src, img, fav, shared, cooked, lastCooked }.
// Essensplan: hh_meals, ein Dokument je Woche { week, start, days: { 'JJJJ-MM-TT': { f|m|s|a: { r, n, p, done } } } }.
// Zutaten werden mit dem Vorrat abgeglichen (Name, g/kg und ml/l werden umgerechnet). Fehlendes kommt auf die Einkaufsliste.
(function () {
    'use strict';
    const H = window.HH; if (!H) return;
    const { esc, today, addD, isDate, fD, fW, num, field, sel, MSLOTS, weekStart, weekKey, guessCat } = H;
    const RCATS = [['Frühstück', 'fa-mug-hot', '#fbbf24'], ['Hauptgericht', 'fa-utensils', '#fb923c'], ['Suppe', 'fa-bowl-food', '#f97316'], ['Salat', 'fa-leaf', '#4ade80'], ['Beilage', 'fa-wheat-awn', '#facc15'],
        ['Snack', 'fa-cookie', '#f59e0b'], ['Dessert', 'fa-ice-cream', '#f472b6'], ['Backen', 'fa-cake-candles', '#e879f9'], ['Getränk', 'fa-mug-saucer', '#38bdf8'], ['Sonstiges', 'fa-bowl-rice', '#94a3b8']];
    const RCAT = Object.fromEntries(RCATS.map(c => [c[0], c]));
    const rc = r => RCAT[r.cat] || RCAT.Sonstiges;
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    // Mengen: g/kg und ml/l umrechnen, alles andere nur bei gleicher Einheit vergleichen
    const BASE = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], el: ['el', 1], tl: ['tl', 1] };
    const toBase = (q, u) => { const b = BASE[(u || '').toLowerCase()]; return b ? [q * b[1], b[0]] : [q, (u || 'Stück').toLowerCase()]; };
    const UNIT_RX = /^(g|kg|ml|l|el|tl|prise[n]?|stück|stk\.?|pck\.?|packung(?:en)?|päckchen|dose[n]?|bund|zehe[n]?|becher|tasse[n]?|scheibe[n]?|glas|gläser|msp\.?|handvoll|blatt|blätter|zweig[e]?|würfel|flasche[n]?|beutel|kugel[n]?)$/i;
    const UNIT_NORM = u => { const x = u.toLowerCase().replace(/\.$/, ''); return { stk: 'Stück', stück: 'Stück', pck: 'Packung', packung: 'Packung', packungen: 'Packung', päckchen: 'Packung', el: 'EL', tl: 'TL', msp: 'Msp.', prisen: 'Prise', dosen: 'Dose', zehen: 'Zehe', tassen: 'Tasse', scheiben: 'Scheibe', gläser: 'Glas', blätter: 'Blatt', zweige: 'Zweig', flaschen: 'Flasche', kugeln: 'Kugel' }[x] || (['g', 'kg', 'ml', 'l'].includes(x) ? x : x.charAt(0).toUpperCase() + x.slice(1)); };
    const FRAC = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125 };
    function parseIng(line) {
        let t = String(line || '').replace(/^[-•*·\s]+/, '').trim(); if (!t) return null;
        let q = 0; const m = /^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔⅛])?(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?(?:\s*\/\s*(\d+))?\s*/.exec(t);
        if (m && (m[1] || m[2])) { q = (m[1] ? parseFloat(m[1].replace(',', '.')) : 0) + (m[2] ? FRAC[m[2]] : 0); if (m[4] && m[1]) q = parseFloat(m[1]) / +m[4]; if (m[3]) q = Math.max(q, parseFloat(m[3].replace(',', '.'))); t = t.slice(m[0].length); }
        let u = ''; const w = /^([A-Za-zÄÖÜäöüß.]+)\s+(.+)$/.exec(t); if (w && UNIT_RX.test(w[1])) { u = UNIT_NORM(w[1]); t = w[2]; }
        return { q: Math.round(q * 1000) / 1000, u, n: t.trim().slice(0, 80) };
    }
    const ingTxt = (g, f) => `${g.q ? num(Math.round(g.q * (f || 1) * 100) / 100) + ' ' : ''}${g.u ? g.u + ' ' : ''}${g.n}`;
    const isBasic = (A, n) => (A.P.basics || []).some(b => norm(b) && norm(n) === norm(b));
    // Vorrat zu einer Zutat: passender Artikel und ob die Menge reicht (null = unbekannt)
    function stockOf(A, g, f) {
        if (isBasic(A, g.n)) return { basic: true, enough: true };
        const n = norm(g.n); if (n.length < 2) return { enough: null };
        const its = A.D.items.filter(i => { const x = norm(i.name); return x && (x === n || (x.length >= 3 && n.includes(x)) || (n.length >= 3 && x.includes(n))); });
        if (!its.length) return { enough: false };
        const need = (g.q || 0) * (f || 1);
        if (!need) return { item: its[0], enough: its.some(i => +i.qty > 0) };
        const [nb, nu] = toBase(need, g.u); let have = 0, comparable = false;
        its.forEach(i => { const [hb, hu] = toBase(+i.qty || 0, i.unit); if (hu === nu) { have += hb; comparable = true; } });
        if (!comparable) return { item: its[0], enough: its.some(i => +i.qty > 0) ? null : false };
        return { item: its[0], enough: have >= nb - 1e-9, have, need: nb, unit: nu };
    }
    const matchInfo = (A, r) => { const ings = (r.ingredients || []).filter(g => g.n); let ok = 0; ings.forEach(g => { if (stockOf(A, g, 1).enough !== false) ok++; }); return { ok, all: ings.length }; };
    const allRecipes = A => [...A.D.recipes, ...A.D.shared];
    const recById = (A, id) => allRecipes(A).find(r => r.id === id);
    const mine = (A, r) => r.owner === A.U.email;

    // Bild verkleinern (höchstens 640 px, JPEG), damit es ins Rezept passt
    const shrink = file => new Promise((ok, bad) => { const img = new Image(), url = URL.createObjectURL(file); img.onload = () => { const s = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); let q = .8, d = c.toDataURL('image/jpeg', q); while (d.length > 190000 && q > .3) { q -= .1; d = c.toDataURL('image/jpeg', q); } ok(d); }; img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('Bild konnte nicht gelesen werden')); }; img.src = url; });

    const EXAMPLES = [
        { name: 'Spaghetti Bolognese', cat: 'Hauptgericht', portions: 4, time: 45, tags: ['Pasta', 'Klassiker'], ingredients: ['500 g Spaghetti', '400 g Hackfleisch', '1 Zwiebel', '2 Zehen Knoblauch', '1 Karotte', '800 g passierte Tomaten', '2 EL Tomatenmark', '2 EL Olivenöl', 'Salz', 'Pfeffer', '1 TL Oregano'], steps: 'Zwiebel, Knoblauch und Karotte fein würfeln.\n\nÖl erhitzen, Hackfleisch krümelig anbraten. Gemüse dazugeben und 3 Minuten mitbraten.\n\nTomatenmark kurz anrösten, passierte Tomaten und Gewürze dazugeben. 25 Minuten leise köcheln lassen.\n\nSpaghetti nach Packungsangabe kochen und mit der Soße servieren.' },
        { name: 'Pfannkuchen', cat: 'Frühstück', portions: 2, time: 20, tags: ['süß', 'schnell'], ingredients: ['250 g Mehl', '500 ml Milch', '3 Eier', '1 Prise Salz', '1 EL Zucker', '2 EL Butter'], steps: 'Mehl, Milch, Eier, Salz und Zucker zu einem glatten Teig verrühren und 10 Minuten quellen lassen.\n\nButter in einer Pfanne erhitzen, eine Kelle Teig hineingeben und von beiden Seiten goldbraun backen.' },
        { name: 'Gemüsecurry mit Reis', cat: 'Hauptgericht', portions: 3, time: 35, tags: ['vegetarisch'], ingredients: ['250 g Reis', '1 Zwiebel', '1 Paprika', '1 Zucchini', '400 ml Kokosmilch', '2 EL Currypaste', '1 Dose Kichererbsen', 'Salz'], steps: 'Reis nach Packungsangabe kochen.\n\nZwiebel und Gemüse klein schneiden und in etwas Öl anbraten. Currypaste kurz mitrösten.\n\nKokosmilch und abgetropfte Kichererbsen dazugeben, 10 Minuten köcheln lassen, abschmecken und mit dem Reis servieren.' }
    ];

    // ---------- Rezepte ----------
    function recCard(A, r) {
        const c = rc(r), mi = A.R.vorrat ? matchInfo(A, r) : null, pct = mi && mi.all ? Math.round(mi.ok / mi.all * 100) : 0;
        return `<button type="button" class="hh-rec" data-a="recShow" data-id="${r.id}">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : `<span class="hh-recph" style="--c:${c[2]}"><i class="fa-solid ${c[1]}"></i></span>`}
            <span class="hh-recb"><b>${esc(r.name)}${r.fav && mine(A, r) ? ' <i class="fa-solid fa-star hh-fav" aria-label="Favorit"></i>' : ''}</b>
            <small>${esc(r.cat || 'Sonstiges')}${r.time ? ` · ${num(r.time)} Min` : ''}${r.portions ? ` · ${num(r.portions)} Port.` : ''}${!mine(A, r) ? ` · von ${esc(r.ownerName || 'jemand')}` : r.shared ? ' · <i class="fa-solid fa-share-nodes"></i> geteilt' : ''}</small>
            ${mi && mi.all ? `<span class="hh-recm"><span class="hh-bar2${pct === 100 ? ' g' : ''}"><i style="width:${Math.max(3, pct)}%"></i></span><small>${mi.ok === mi.all ? 'Alles da' : `${mi.ok} von ${mi.all} Zutaten da`}</small></span>` : ''}</span></button>`;
    }
    H.views.rezepte = {
        add: A => recEdit(A, null), addLabel: 'Rezept',
        render(A) {
            const st = A.st.rezepte || (A.st.rezepte = { q: '', f: '', who: 'mine' }), q = norm(st.q);
            const list0 = st.who === 'others' ? A.D.shared : A.D.recipes;
            if (!A.D.recipes.length && !A.D.shared.length) return `<div class="hh-card hh-start"><h3><i class="fa-solid fa-book-open"></i>Noch keine Rezepte</h3><p>Sammle deine Lieblingsrezepte mit Zutaten und Zubereitung. Der Haushalt zeigt, <b>was du mit dem Vorrat kochen kannst</b>, setzt fehlende Zutaten auf die Einkaufsliste und zieht beim Kochen alles vom Vorrat ab. Einzelne Rezepte kannst du für alle freigeben.</p>
                <div class="hh-acts start"><button type="button" class="hh-btn pri" data-a="recNew"><i class="fa-solid fa-plus"></i>Rezept anlegen</button><button type="button" class="hh-btn" data-a="recEx"><i class="fa-solid fa-wand-magic-sparkles"></i>3 Beispielrezepte</button></div></div>`;
            const cats = [...new Set(list0.map(r => r.cat || 'Sonstiges'))];
            let list = list0.filter(r => (!q || norm([r.name, r.cat, (r.tags || []).join(' '), (r.ingredients || []).map(g => g.n).join(' ')].join(' ')).includes(q)));
            if (st.f === 'fav') list = list.filter(r => r.fav); else if (st.f === 'can') list = list.filter(r => { const m = matchInfo(A, r); return m.all && m.ok === m.all; }); else if (st.f) list = list.filter(r => (r.cat || 'Sonstiges') === st.f);
            list.sort((a, b) => (A.R.vorrat && st.f !== 'can' ? 0 : 0) || (+!!b.fav - +!!a.fav) || (a.name || '').localeCompare(b.name || '', 'de'));
            let h = `<div class="hh-tools"><input class="hh-in hh-search" type="search" placeholder="Rezept oder Zutat suchen …" value="${esc(st.q)}" data-i="rq" data-keep="rq" aria-label="Rezepte durchsuchen">
                ${A.D.shared.length ? `<div class="hh-seg"><button type="button" class="${st.who !== 'others' ? 'on' : ''}" data-a="rwho" data-w="mine">Meine</button><button type="button" class="${st.who === 'others' ? 'on' : ''}" data-a="rwho" data-w="others">Von anderen <small>${A.D.shared.length}</small></button></div>` : ''}</div>
                <div class="hh-chips"><button type="button" class="hh-chip${!st.f ? ' on' : ''}" data-a="rf" data-f="">Alle <small>${list0.length}</small></button>${st.who !== 'others' ? `<button type="button" class="hh-chip${st.f === 'fav' ? ' on' : ''}" data-a="rf" data-f="fav"><i class="fa-solid fa-star"></i>Favoriten</button>` : ''}${A.R.vorrat ? `<button type="button" class="hh-chip${st.f === 'can' ? ' on' : ''}" data-a="rf" data-f="can"><i class="fa-solid fa-circle-check"></i>Kann ich kochen</button>` : ''}${cats.map(c => `<button type="button" class="hh-chip${st.f === c ? ' on' : ''}" data-a="rf" data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
            h += list.length ? `<div class="hh-recs">${list.map(r => recCard(A, r)).join('')}</div>` : `<p class="hh-empty"><i class="fa-solid fa-magnifying-glass"></i>${st.who === 'others' && !A.D.shared.length ? 'Noch hat niemand ein Rezept geteilt.' : 'Kein passendes Rezept.'}</p>`;
            return h;
        },
        inputs: { rq: (A, el) => { A.st.rezepte.q = el.value; A.render(); } },
        actions: {
            recNew: A => recEdit(A, null),
            rf: (A, el) => { A.st.rezepte.f = el.dataset.f; A.render(); },
            rwho: (A, el) => { A.st.rezepte.who = el.dataset.w; A.st.rezepte.f = ''; A.render(); },
            recEx: async A => { try { for (const e of EXAMPLES) await A.save('recipes', null, { ...e, ingredients: e.ingredients.map(parseIng), note: '', src: '', img: '', fav: false, shared: false, cooked: 0, ownerName: A.U.name || A.U.displayName || '' }); A.toast('3 Beispielrezepte angelegt'); } catch (x) { A.err(x); } }
        }
    };
    H.G.recShow = (A, el) => { const r = recById(A, el.dataset.id); if (r) recShow(A, r); };

    function recShow(A, r0) {
        let f = 1, r = r0;
        const m = A.modal('<div class="hh-recv"></div>', { wide: true }), box = m.box.querySelector('.hh-recv');
        const draw = () => {
            r = recById(A, r0.id) || r; const c = rc(r), own = mine(A, r), P = Math.max(1, +r.portions || 1), por = Math.round(P * f * 100) / 100;
            const ings = (r.ingredients || []).filter(g => g.n), st = ings.map(g => A.R.vorrat ? stockOf(A, g, f) : { enough: null }), miss = ings.filter((g, i) => st[i].enough === false);
            const steps = String(r.steps || '').split(/\n\s*\n|\n(?=\s*\d+[.)]\s)/).map(x => x.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
            box.innerHTML = `<div class="hh-recvh">${r.img ? `<img src="${esc(r.img)}" alt="">` : `<span class="hh-recph big" style="--c:${c[2]}"><i class="fa-solid ${c[1]}"></i></span>`}
                <div><h3>${esc(r.name)}</h3><p class="hh-note">${esc(r.cat || 'Sonstiges')}${r.time ? ` · ${num(r.time)} Minuten` : ''}${(r.tags || []).length ? ' · ' + r.tags.map(esc).join(', ') : ''}${!own ? ` · von ${esc(r.ownerName || 'jemand')}` : r.shared ? ' · für alle freigegeben' : ''}${r.cooked ? ` · ${r.cooked}× gekocht` : ''}</p>
                ${r.src ? `<p class="hh-note"><a href="${esc(/^https?:\/\//.test(r.src) ? r.src : '#')}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-link"></i> Quelle öffnen</a></p>` : ''}
                <div class="hh-inr hh-por"><span>Portionen</span><button type="button" class="hh-ib sm" data-pp="-1" aria-label="Weniger Portionen"><i class="fa-solid fa-minus"></i></button><b>${num(por)}</b><button type="button" class="hh-ib sm" data-pp="1" aria-label="Mehr Portionen"><i class="fa-solid fa-plus"></i></button></div></div>
                <button type="button" class="hh-ib" data-close aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button></div>
                <div class="hh-recvg"><section><h4>Zutaten${A.R.vorrat && ings.length ? `<small>${ings.length - miss.length} von ${ings.length} da</small>` : ''}</h4>${ings.length ? `<ul class="hh-ings">${ings.map((g, i) => `<li class="${st[i].enough === false ? 'miss' : st[i].enough ? 'ok' : ''}">${A.R.vorrat ? `<i class="fa-solid ${st[i].enough === false ? 'fa-circle-xmark' : st[i].enough ? 'fa-circle-check' : 'fa-circle-question'}" title="${st[i].basic ? 'immer im Haus' : st[i].enough === false ? (st[i].item ? 'zu wenig im Vorrat' : 'nicht im Vorrat') : st[i].enough ? 'im Vorrat' : 'im Vorrat, Menge unklar'}"></i>` : '<i class="fa-solid fa-circle hh-mut"></i>'}<span>${esc(ingTxt(g, f))}</span>${st[i].item ? `<small>${num(st[i].item.qty)} ${esc(st[i].item.unit || '')} da</small>` : ''}</li>`).join('')}</ul>` : '<p class="hh-note">Keine Zutaten eingetragen.</p>'}
                    ${miss.length && A.R.einkauf ? `<button type="button" class="hh-btn sm pri" data-k="miss"><i class="fa-solid fa-cart-plus"></i>${miss.length} fehlende auf die Einkaufsliste</button>` : ''}</section>
                <section><h4>Zubereitung</h4>${steps.length ? `<ol class="hh-steps">${steps.map(x => `<li>${esc(x).replace(/\n/g, '<br>')}</li>`).join('')}</ol>` : '<p class="hh-note">Keine Zubereitung eingetragen.</p>'}${r.note ? `<p class="hh-note"><b>Notiz:</b> ${esc(r.note)}</p>` : ''}</section></div>
                <div class="hh-acts">${own ? '<button type="button" class="hh-btn bad" data-k="del"><i class="fa-solid fa-trash-can"></i></button>' : ''}<button type="button" class="hh-btn" data-k="print"><i class="fa-solid fa-print"></i>Drucken</button>
                    ${own ? `<button type="button" class="hh-btn" data-k="share"><i class="fa-solid fa-share-nodes"></i>${r.shared ? 'Nicht mehr teilen' : 'Für alle freigeben'}</button><button type="button" class="hh-btn" data-k="fav"><i class="fa-${r.fav ? 'solid' : 'regular'} fa-star"></i>${r.fav ? 'Favorit' : 'Merken'}</button>` : '<button type="button" class="hh-btn" data-k="copy"><i class="fa-solid fa-copy"></i>In meine Rezepte</button>'}
                    <span class="hh-sp"></span>${A.R.essen ? '<button type="button" class="hh-btn" data-k="plan"><i class="fa-solid fa-calendar-plus"></i>In den Essensplan</button>' : ''}${A.R.vorrat ? '<button type="button" class="hh-btn" data-k="cooked"><i class="fa-solid fa-fire-burner"></i>Gekocht</button>' : ''}${own ? '<button type="button" class="hh-btn pri" data-k="edit"><i class="fa-solid fa-pen"></i>Bearbeiten</button>' : ''}</div>`;
        };
        draw();
        box.addEventListener('click', async ev => {
            const pp = ev.target.closest('[data-pp]'); if (pp) { const P = Math.max(1, +r.portions || 1), n = Math.max(1, Math.round(P * f) + +pp.dataset.pp); f = n / P; return draw(); }
            const k = ev.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
            try {
                if (a === 'edit') { m.close(); return recEdit(A, r); }
                if (a === 'del') { if (!(await A.confirm(`Rezept „${r.name}“ löschen?`, { danger: true, ok: 'Löschen' }))) return; await A.del('recipes', r.id); m.close(); return A.toast('Rezept gelöscht'); }
                if (a === 'share') { await A.save('recipes', r.id, { shared: !r.shared, ownerName: A.U.name || A.U.displayName || '' }); A.toast(r.shared ? 'Nur noch für dich sichtbar' : 'Alle mit dem Recht „Rezepte“ sehen es jetzt'); r = { ...r, shared: !r.shared }; return draw(); }
                if (a === 'fav') { await A.save('recipes', r.id, { fav: !r.fav }); r = { ...r, fav: !r.fav }; return draw(); }
                if (a === 'copy') { const { id, owner, createdAt, updatedAt, ...rest } = r; await A.save('recipes', null, { ...rest, shared: false, fav: false, cooked: 0, lastCooked: '', ownerName: A.U.name || A.U.displayName || '', note: (rest.note ? rest.note + '\n' : '') + `Von ${r.ownerName || 'jemand'}` }); m.close(); A.toast(`„${r.name}“ steht jetzt in deinen Rezepten`); return; }
                if (a === 'miss') { let n = 0; for (const g of (r.ingredients || []).filter(g => g.n && stockOf(A, g, f).enough === false)) { const s = stockOf(A, g, f); let q = g.q ? g.q * f : 1, u = g.u || 'Stück'; if (s.item && s.unit && s.need != null) { q = Math.max(0, s.need - (s.have || 0)); u = s.unit === 'g' ? 'g' : s.unit === 'ml' ? 'ml' : u; } if (await H.addToShop(A, { id: s.item ? s.item.id : '', name: s.item ? s.item.name : g.n, qty: Math.max(0.01, Math.round(q * 100) / 100), unit: s.item ? s.item.unit || u : u, cat: s.item ? s.item.cat : guessCat(g.n) }, Math.max(0.01, Math.round(q * 100) / 100))) n++; } A.toast(n ? `${n} ${n === 1 ? 'Zutat' : 'Zutaten'} auf die Einkaufsliste gesetzt` : 'Steht schon alles auf der Einkaufsliste'); return; }
                if (a === 'print') return printRecipe(A, r, f);
                if (a === 'plan') return planPick(A, r, Math.round(Math.max(1, +r.portions || 1) * f));
                if (a === 'cooked') return cooked(A, r, f, null, () => draw());
            } catch (x) { A.err(x); }
        });
    }

    function recEdit(A, r) {
        const v = { name: '', cat: 'Hauptgericht', portions: 2, time: '', tags: [], ingredients: [], steps: '', note: '', src: '', img: '', shared: false, fav: false, ...(r || {}) };
        let img = v.img || '';
        const m = A.modal(`<form><h3><i class="fa-solid fa-book-open"></i>${r ? 'Rezept bearbeiten' : 'Neues Rezept'}</h3><div class="hh-form">
            ${field('Name', `<input class="hh-in" name="name" required maxlength="120" value="${esc(v.name)}" placeholder="z. B. Lasagne">`, true)}
            ${field('Kategorie', sel('cat', RCATS.map(c => c[0]), v.cat))}${field('Portionen', `<input class="hh-in" type="number" name="portions" min="1" max="50" value="${esc(v.portions)}">`)}
            ${field('Zeit (Minuten)', `<input class="hh-in" type="number" name="time" min="0" max="2000" value="${esc(v.time)}">`)}${field('Schlagwörter (mit Komma)', `<input class="hh-in" name="tags" maxlength="200" value="${esc((v.tags || []).join(', '))}" placeholder="vegetarisch, schnell">`)}
            ${field('Zutaten – eine pro Zeile, z. B. „200 g Mehl“ oder „2 Eier“', `<textarea class="hh-in" name="ings" rows="8" maxlength="6000" placeholder="500 g Nudeln&#10;1 Zwiebel&#10;2 EL Olivenöl&#10;Salz">${esc((v.ingredients || []).map(g => ingTxt(g)).join('\n'))}</textarea>`, true)}
            ${field('Zubereitung – Schritte durch eine Leerzeile trennen', `<textarea class="hh-in" name="steps" rows="8" maxlength="8000">${esc(v.steps)}</textarea>`, true)}
            ${field('Quelle (Link)', `<input class="hh-in" name="src" maxlength="400" value="${esc(v.src)}" placeholder="https://…">`)}${field('Notiz', `<input class="hh-in" name="note" maxlength="1000" value="${esc(v.note)}">`)}
            <div class="hh-f w"><span>Foto</span><div class="hh-inr"><span class="hh-recimg">${img ? `<img src="${esc(img)}" alt="">` : '<i class="fa-solid fa-image"></i>'}</span><label class="hh-btn"><i class="fa-solid fa-camera"></i>Foto wählen<input type="file" accept="image/*" hidden></label><button type="button" class="hh-btn" data-noimg${img ? '' : ' hidden'}>Entfernen</button></div></div>
            <label class="hh-chk w"><input type="checkbox" name="shared"${v.shared ? ' checked' : ''}><span>Für alle mit dem Recht „Rezepte“ freigeben (sie können es ansehen und sich kopieren)</span></label></div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`, { wide: true });
        const fm = m.box.querySelector('form'), pv = m.box.querySelector('.hh-recimg'), nb = m.box.querySelector('[data-noimg]');
        m.box.querySelector('input[type=file]').addEventListener('change', async e => { const fl = e.target.files[0]; if (!fl) return; try { img = await shrink(fl); pv.innerHTML = `<img src="${img}" alt="">`; nb.hidden = false; } catch (x) { A.err(x); } });
        nb.addEventListener('click', () => { img = ''; pv.innerHTML = '<i class="fa-solid fa-image"></i>'; nb.hidden = true; });
        fm.addEventListener('submit', async e => { e.preventDefault();
            const data = { name: fm.name.value.trim(), cat: fm.cat.value, portions: Math.max(1, Math.min(50, +fm.portions.value || 1)), time: fm.time.value === '' ? '' : Math.max(0, +fm.time.value), tags: fm.tags.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 12),
                ingredients: fm.ings.value.split('\n').map(parseIng).filter(Boolean).slice(0, 80), steps: fm.steps.value.trim(), src: fm.src.value.trim(), note: fm.note.value.trim(), img, shared: fm.shared.checked, ownerName: A.U.name || A.U.displayName || '' };
            if (!data.name) return; if (!r) Object.assign(data, { fav: false, cooked: 0, lastCooked: '' });
            try { await A.save('recipes', r ? r.id : null, data); m.close(); A.toast(r ? 'Rezept gespeichert' : 'Rezept angelegt'); A.log(r ? 'Haushalt: Rezept geändert' : 'Haushalt: Rezept angelegt'); } catch (x) { A.err(x); } });
    }

    // Gekocht: Zutaten vom Vorrat abziehen (nur, was sich zuordnen und umrechnen lässt)
    async function cooked(A, r, f, mealRef, after) {
        const ch = []; (r.ingredients || []).filter(g => g.n && g.q && !isBasic(A, g.n)).forEach(g => { const s = stockOf(A, g, f); if (!s.item || s.unit == null) return; const [hb, hu] = toBase(+s.item.qty || 0, s.item.unit); if (hu !== s.unit) return; const left = Math.max(0, hb - s.need), mul = toBase(1, s.item.unit)[0]; ch.push({ it: s.item, from: +s.item.qty || 0, to: Math.round(left / mul * 100) / 100, g }); });
        const ok = await A.confirm(ch.length ? `„${r.name}“ gekocht. Aus dem Vorrat abziehen?\n\n${ch.map(c => `${c.it.name}: ${num(c.from)} → ${num(c.to)} ${c.it.unit || ''}`).join('\n')}` : `„${r.name}“ als gekocht markieren? (Keine Zutat lässt sich im Vorrat zuordnen.)`, { ok: ch.length ? 'Abziehen' : 'Gekocht' });
        if (!ok) return;
        try { const b = A.db.batch(); ch.forEach(c => b.update(A.col('items').doc(c.it.id), { qty: c.to, updatedAt: A.ts() })); if (mine(A, r)) b.update(A.col('recipes').doc(r.id), { cooked: (+r.cooked || 0) + 1, lastCooked: today(), updatedAt: A.ts() });
            if (mealRef) b.update(A.col('meals').doc(mealRef.w), { [`days.${mealRef.d}.${mealRef.s}.done`]: true, updatedAt: A.ts() }); await b.commit();
            A.toast(ch.length ? `Guten Appetit! ${ch.length} ${ch.length === 1 ? 'Zutat' : 'Zutaten'} abgezogen` : 'Guten Appetit!'); A.log('Haushalt: Gekocht', { name: r.name });
            const low = ch.filter(c => H.itemState({ ...c.it, qty: c.to }, A.P).low && !H.itemState(c.it, A.P).low);
            if (low.length && A.P.autoShop && A.R.einkauf) { for (const c of low) await H.addToShop(A, { ...c.it, qty: c.to }); A.toast(`${low.map(c => c.it.name).join(', ')} ${low.length === 1 ? 'ist' : 'sind'} jetzt knapp und ${low.length === 1 ? 'steht' : 'stehen'} auf der Einkaufsliste`); }
            if (after) after(); } catch (x) { A.err(x); }
    }

    function printRecipe(A, r, f) {
        const w = window.open('', '_blank'); if (!w) return A.toast('Bitte Pop-ups für diese Seite erlauben.', true);
        const steps = String(r.steps || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
        w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>${esc(r.name)}</title><style>body{font-family:system-ui,sans-serif;color:#0f172a;padding:28px;max-width:760px;margin:auto}h1{margin:0 0 4px;font-size:26px}.m{color:#64748b;margin:0 0 18px}img{max-width:260px;border-radius:12px;float:right;margin:0 0 12px 18px}h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#475569;border-bottom:1px solid #e2e8f0;padding-bottom:4px}ul{padding-left:18px;line-height:1.7}ol{padding-left:20px;line-height:1.6}li{margin-bottom:6px}@media print{body{padding:0}}</style></head><body>
            ${r.img ? `<img src="${esc(r.img)}" alt="">` : ''}<h1>${esc(r.name)}</h1><p class="m">${num(Math.round(Math.max(1, +r.portions || 1) * f))} Portionen${r.time ? ` · ${num(r.time)} Minuten` : ''}${r.cat ? ' · ' + esc(r.cat) : ''}</p>
            <h2>Zutaten</h2><ul>${(r.ingredients || []).filter(g => g.n).map(g => `<li>${esc(ingTxt(g, f))}</li>`).join('')}</ul><h2>Zubereitung</h2><ol>${steps.map(x => `<li>${esc(x).replace(/\n/g, '<br>')}</li>`).join('')}</ol>${r.note ? `<p><b>Notiz:</b> ${esc(r.note)}</p>` : ''}
            <script>window.onload=()=>setTimeout(()=>print(),200)<\/script></body></html>`); w.document.close();
    }

    // ---------- Essensplan ----------
    const slotsOf = A => { const s = A.P.mealSlots && A.P.mealSlots.length ? A.P.mealSlots : ['m', 'a']; return MSLOTS.filter(([k]) => s.includes(k)); };
    const weekDoc = (A, start) => A.D.meals.find(w => w.start === start || w.week === weekKey(start));
    const entryAt = (A, d, s) => { const w = weekDoc(A, weekStart(d)); return w && w.days && w.days[d] && w.days[d][s] ? { w, e: w.days[d][s] } : null; };
    async function setEntry(A, d, s, e) {
        const start = weekStart(d), w = weekDoc(A, start), del = firebase.firestore.FieldValue.delete();
        if (w) await A.save('meals', w.id, { [`days.${d}.${s}`]: e || del });
        else if (e) await A.save('meals', null, { week: weekKey(start), start, days: { [d]: { [s]: e } } });
    }
    let pruned = false;
    async function prune(A) { if (pruned) return; pruned = true; const old = A.D.meals.filter(w => w.start && w.start < addD(today(), -63)); for (const w of old) try { await A.del('meals', w.id); } catch (x) { /* egal */ } }

    H.views.essen = {
        calm: true,
        render(A) {
            const st = A.st.essen || (A.st.essen = { ws: weekStart(today()) }), t = today(), ws = st.ws, days = [0, 1, 2, 3, 4, 5, 6].map(i => addD(ws, i)), slots = slotsOf(A);
            setTimeout(() => prune(A), 1500);
            const cnt = days.reduce((n, d) => n + slots.filter(([k]) => entryAt(A, d, k)).length, 0);
            let h = `<div class="hh-tools"><span class="hh-dnav"><button type="button" class="hh-ib sm" data-a="ew" data-n="-7" aria-label="Vorige Woche"><i class="fa-solid fa-chevron-left"></i></button><b class="hh-wk">KW ${weekKey(ws).slice(6)} · ${fD(ws).slice(0, 6)} – ${fD(addD(ws, 6))}</b><button type="button" class="hh-ib sm" data-a="ew" data-n="7" aria-label="Nächste Woche"><i class="fa-solid fa-chevron-right"></i></button>${ws !== weekStart(t) ? '<button type="button" class="hh-lnk" data-a="ew" data-n="0">Diese Woche</button>' : ''}</span><span class="hh-sp"></span>
                ${A.R.rezepte ? '<button type="button" class="hh-btn" data-a="esug"><i class="fa-solid fa-wand-magic-sparkles"></i>Vorschläge</button>' : ''}${A.R.einkauf ? '<button type="button" class="hh-btn" data-a="eshop"><i class="fa-solid fa-cart-plus"></i>Woche einkaufen</button>' : ''}<button type="button" class="hh-btn" data-a="ecopy" title="Plan der Vorwoche übernehmen"><i class="fa-solid fa-clone"></i>Vorwoche</button>${cnt ? '<button type="button" class="hh-btn" data-a="eprint"><i class="fa-solid fa-print"></i>Drucken</button>' : ''}</div>`;
            h += `<div class="hh-week" style="--n:${slots.length}"><div class="hh-wh"><span></span>${slots.map(([, l, i]) => `<b><i class="fa-solid ${i}"></i>${l}</b>`).join('')}</div>
                ${days.map(d => `<div class="hh-wd${d === t ? ' today' : ''}${d < t ? ' past' : ''}"><span class="hh-wdl"><b>${fW(d).split(',')[0]}</b><small>${fD(d).slice(0, 6)}</small></span>${slots.map(([k, l]) => { const x = entryAt(A, d, k), e = x && x.e, r = e && e.r && recById(A, e.r);
                    return e ? `<button type="button" class="hh-meal${e.done ? ' done' : ''}" data-a="emeal" data-d="${d}" data-s="${k}">${r && r.img ? `<img src="${esc(r.img)}" alt="">` : ''}<span><b>${esc(e.n || (r && r.name) || 'Essen')}</b><small>${l}${e.p ? ` · ${num(e.p)} P.` : ''}${e.done ? ' · gekocht' : ''}${e.r && !r ? ' · Rezept fehlt' : ''}</small></span></button>`
                        : `<button type="button" class="hh-meal empty" data-a="eadd" data-d="${d}" data-s="${k}" aria-label="${l} am ${fD(d)} planen"><i class="fa-solid fa-plus"></i><span class="hh-ml">${l}</span></button>`; }).join('')}</div>`).join('')}</div>`;
            if (!cnt) h += `<p class="hh-note">Tipp: Klick auf ein + und wähl ein Rezept oder schreib einfach, was es gibt. Welche Mahlzeiten hier stehen, stellst du in den Einstellungen ein.</p>`;
            return h;
        },
        actions: {
            ew: (A, el) => { const n = +el.dataset.n; A.st.essen.ws = n ? addD(A.st.essen.ws, n) : weekStart(today()); A.render(); },
            eadd: (A, el) => planCell(A, el.dataset.d, el.dataset.s),
            emeal: (A, el) => planCell(A, el.dataset.d, el.dataset.s),
            esug: A => suggest(A),
            eshop: A => weekShop(A),
            ecopy: async A => { const ws = A.st.essen.ws, prev = weekDoc(A, addD(ws, -7)); if (!prev || !prev.days || !Object.keys(prev.days).length) return A.toast('In der Vorwoche ist nichts geplant.'); let n = 0;
                try { for (const [d, o] of Object.entries(prev.days)) for (const [s, e] of Object.entries(o || {})) { const nd = addD(d, 7); if (!entryAt(A, nd, s)) { await setEntry(A, nd, s, { ...e, done: false }); n++; } } A.toast(n ? `${n} ${n === 1 ? 'Mahlzeit' : 'Mahlzeiten'} übernommen` : 'Die Woche ist schon voll'); } catch (x) { A.err(x); } },
            eprint: A => printWeek(A)
        }
    };

    // Zelle planen: Rezept wählen oder frei eintragen
    function planCell(A, d, s) {
        const x = entryAt(A, d, s), e = x ? x.e : null, recs = A.R.rezepte ? allRecipes(A).slice().sort((a, b) => (+!!b.fav - +!!a.fav) || a.name.localeCompare(b.name, 'de')) : [], sl = MSLOTS.find(m => m[0] === s), r0 = e && e.r && recById(A, e.r);
        let pick = e ? e.r || '' : '';
        const m = A.modal(`<form><h3><i class="fa-solid ${sl[2]}"></i>${sl[1]} · ${fW(d)}</h3><div class="hh-form">
            ${recs.length ? `<div class="hh-f w"><span>Rezept</span><input class="hh-in" type="search" placeholder="Rezept suchen …" data-rs><div class="hh-picks">${recs.map(r => `<button type="button" class="hh-pick${pick === r.id ? ' on' : ''}" data-r="${r.id}" data-n="${esc(r.name)}" data-p="${+r.portions || 2}"><i class="fa-solid ${rc(r)[1]}" style="color:${rc(r)[2]}"></i><span>${esc(r.name)}</span>${!mine(A, r) ? '<small>geteilt</small>' : ''}</button>`).join('')}</div></div>` : ''}
            ${field(recs.length ? 'Oder frei eintragen' : 'Was gibt es?', `<input class="hh-in" name="n" maxlength="120" value="${esc(e && !e.r ? e.n || '' : '')}" placeholder="z. B. Reste, Essen gehen, Pizza bestellen">`, true)}
            ${field('Portionen', `<input class="hh-in" type="number" name="p" min="1" max="50" value="${esc(e ? e.p || '' : (r0 ? r0.portions : 2))}">`)}
            ${e ? `<label class="hh-chk"><input type="checkbox" name="done"${e.done ? ' checked' : ''}><span>Schon gekocht</span></label>` : ''}</div>
            <div class="hh-acts">${e ? '<button type="button" class="hh-btn bad" data-del><i class="fa-solid fa-trash-can"></i>Entfernen</button>' : ''}${r0 ? '<button type="button" class="hh-btn" data-open><i class="fa-solid fa-book-open"></i>Rezept</button>' : ''}${r0 && !e.done && A.R.vorrat ? '<button type="button" class="hh-btn" data-cook><i class="fa-solid fa-fire-burner"></i>Gekocht</button>' : ''}<span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Speichern</button></div></form>`);
        const fm = m.box.querySelector('form'), rs = m.box.querySelector('[data-rs]');
        if (rs) rs.addEventListener('input', () => { const q = norm(rs.value); m.box.querySelectorAll('.hh-pick').forEach(b => { b.hidden = q && !norm(b.dataset.n).includes(q); }); });
        m.box.querySelectorAll('.hh-pick').forEach(b => b.addEventListener('click', () => { const on = pick !== b.dataset.r; pick = on ? b.dataset.r : ''; m.box.querySelectorAll('.hh-pick').forEach(x => x.classList.toggle('on', x === b && on)); if (on) { fm.n.value = ''; if (!e) fm.p.value = b.dataset.p; } }));
        fm.n.addEventListener('input', () => { if (fm.n.value.trim() && pick) { pick = ''; m.box.querySelectorAll('.hh-pick').forEach(x => x.classList.remove('on')); } });
        const del = m.box.querySelector('[data-del]'); if (del) del.addEventListener('click', async () => { try { await setEntry(A, d, s, null); m.close(); } catch (x) { A.err(x); } });
        const op = m.box.querySelector('[data-open]'); if (op) op.addEventListener('click', () => { m.close(); recShow(A, r0); });
        const ck = m.box.querySelector('[data-cook]'); if (ck) ck.addEventListener('click', () => { m.close(); cooked(A, r0, Math.max(1, +e.p || +r0.portions || 1) / Math.max(1, +r0.portions || 1), { w: x.w.id, d, s }); });
        fm.addEventListener('submit', async ev => { ev.preventDefault(); const n = fm.n.value.trim(), r = pick && recById(A, pick); if (!r && !n) return A.toast('Wähl ein Rezept oder trag etwas ein.', true);
            const data = { r: r ? r.id : '', n: r ? r.name : n, p: Math.max(1, Math.min(50, +fm.p.value || 1)), done: fm.done ? fm.done.checked : false };
            try { await setEntry(A, d, s, data); m.close(); } catch (x) { A.err(x); } });
    }
    // Aus dem Rezept: Tag und Mahlzeit wählen
    function planPick(A, r, p) {
        const t = today(), slots = slotsOf(A), sl0 = r.cat === 'Frühstück' && slots.some(x => x[0] === 'f') ? 'f' : (slots.find(x => x[0] === 'a') || slots[0])[0];
        const m = A.modal(`<form><h3><i class="fa-solid fa-calendar-plus"></i>„${esc(r.name)}“ einplanen</h3><div class="hh-form">${field('Tag', `<input class="hh-in" type="date" name="d" value="${t}" required>`)}${field('Mahlzeit', sel('s', MSLOTS.map(([k, l]) => [k, l]), sl0))}${field('Portionen', `<input class="hh-in" type="number" name="p" min="1" max="50" value="${p}">`)}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Einplanen</button></div></form>`);
        const fm = m.box.querySelector('form');
        fm.addEventListener('submit', async e => { e.preventDefault(); if (!isDate(fm.d.value)) return; const ex = entryAt(A, fm.d.value, fm.s.value);
            if (ex && !(await A.confirm(`Am ${fD(fm.d.value)} steht schon „${ex.e.n}“. Ersetzen?`, { ok: 'Ersetzen' }))) return;
            try { await setEntry(A, fm.d.value, fm.s.value, { r: r.id, n: r.name, p: Math.max(1, +fm.p.value || 1), done: false }); m.close(); A.toast(`Eingeplant: ${fW(fm.d.value)}`); } catch (x) { A.err(x); } });
    }

    // Vorschläge für leere Plätze ab heute: bevorzugt, was bald abläuft oder schon da ist, nicht kürzlich gekocht
    function suggest(A) {
        const ws = A.st.essen.ws, t = today(), slots = slotsOf(A), recs = allRecipes(A); if (!recs.length) return A.toast('Leg zuerst ein paar Rezepte an.', true);
        const expiring = A.D.items.filter(i => { const s = H.itemState(i, A.P); return s.soon || s.expired; }).map(i => norm(i.name));
        const planned = new Set(); [0, 1, 2, 3, 4, 5, 6].forEach(i => slots.forEach(([k]) => { const x = entryAt(A, addD(ws, i), k); if (x && x.e.r) planned.add(x.e.r); }));
        const score = (r, slot) => { const ings = (r.ingredients || []).filter(g => g.n); let sc = 0; ings.forEach(g => { const n = norm(g.n); if (expiring.some(x => x && (n.includes(x) || x.includes(n)))) sc += 4; if (A.R.vorrat && stockOf(A, g, 1).enough) sc += 1; });
            if (ings.length) sc += 3 * (ings.filter(g => stockOf(A, g, 1).enough !== false).length / ings.length); if (r.fav) sc += 1.5; if (r.lastCooked && r.lastCooked > addD(t, -7)) sc -= 4; if (planned.has(r.id)) sc -= 6;
            const brk = r.cat === 'Frühstück'; if (slot === 'f') sc += brk ? 5 : -8; else if (brk) sc -= 6; if (['Dessert', 'Getränk', 'Beilage'].includes(r.cat)) sc -= 5; return sc + Math.random() * .8; };
        const out = []; [0, 1, 2, 3, 4, 5, 6].map(i => addD(ws, i)).filter(d => d >= t).forEach(d => slots.forEach(([k, l]) => { if (k === 's' || entryAt(A, d, k)) return; const best = recs.filter(r => !planned.has(r.id)).map(r => [r, score(r, k)]).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] > -2) { out.push({ d, k, l, r: best[0] }); planned.add(best[0].id); } }));
        if (!out.length) return A.toast('Diese Woche ist schon alles geplant.');
        const m = A.modal(`<form><h3><i class="fa-solid fa-wand-magic-sparkles"></i>Vorschläge</h3><p class="hh-note">Bevorzugt Rezepte mit Zutaten, die bald ablaufen oder schon da sind. Abwählen, was du nicht willst.</p>
            <div class="hh-sugs">${out.map((x, i) => `<label class="hh-chk"><input type="checkbox" name="s${i}" checked><span><b>${fW(x.d)} · ${x.l}</b> ${esc(x.r.name)}</span></label>`).join('')}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Übernehmen</button></div></form>`);
        const fm = m.box.querySelector('form');
        fm.addEventListener('submit', async e => { e.preventDefault(); let n = 0; try { for (const [i, x] of out.entries()) if (fm[`s${i}`].checked) { await setEntry(A, x.d, x.k, { r: x.r.id, n: x.r.name, p: +x.r.portions || 2, done: false }); n++; } m.close(); A.toast(`${n} ${n === 1 ? 'Mahlzeit' : 'Mahlzeiten'} eingeplant`); } catch (x) { A.err(x); } });
    }

    // Woche einkaufen: Zutaten aller geplanten Rezepte zusammenrechnen, Vorrat abziehen
    function weekShop(A) {
        const ws = A.st.essen.ws, t = today(), agg = new Map();
        [0, 1, 2, 3, 4, 5, 6].map(i => addD(ws, i)).filter(d => d >= t).forEach(d => MSLOTS.forEach(([k]) => { const x = entryAt(A, d, k); if (!x || x.e.done || !x.e.r) return; const r = recById(A, x.e.r); if (!r) return; const f = Math.max(1, +x.e.p || 1) / Math.max(1, +r.portions || 1);
            (r.ingredients || []).filter(g => g.n && !isBasic(A, g.n)).forEach(g => { const [b, u] = toBase((g.q || 0) * f, g.u), key = norm(g.n) + '|' + u, o = agg.get(key) || { n: g.n, u, q: 0, from: new Set() }; o.q += b; o.from.add(r.name); agg.set(key, o); }); }));
        if (!agg.size) return A.toast('Für die restliche Woche ist kein Rezept geplant.');
        const rows = [...agg.values()].map(o => { const s = stockOf(A, { n: o.n, q: o.q, u: o.u === 'g' ? 'g' : o.u === 'ml' ? 'ml' : o.u }, 1); const lack = s.enough === false ? (s.have != null ? Math.max(0, o.q - s.have) : o.q) : 0;
            const unit = o.u === 'g' ? (lack >= 1000 ? 'kg' : 'g') : o.u === 'ml' ? (lack >= 1000 ? 'l' : 'ml') : o.u === 'stück' ? 'Stück' : o.u === 'el' ? 'EL' : o.u === 'tl' ? 'TL' : o.u.charAt(0).toUpperCase() + o.u.slice(1), div = unit === 'kg' || unit === 'l' ? 1000 : 1;
            return { ...o, s, need: s.enough === false, qty: Math.round((lack || o.q) / div * 100) / 100 || 1, unit }; }).sort((a, b) => (+b.need - +a.need) || a.n.localeCompare(b.n, 'de'));
        const m = A.modal(`<form><h3><i class="fa-solid fa-cart-plus"></i>Einkauf für die Woche</h3><p class="hh-note">Zutaten aller geplanten Rezepte ab heute, mit dem Vorrat verrechnet. Vorgewählt ist, was fehlt.</p>
            <div class="hh-sugs">${rows.map((x, i) => `<label class="hh-chk"><input type="checkbox" name="r${i}"${x.need ? ' checked' : ''}><span><b>${esc(x.n)}</b> ${x.q ? num(x.qty) + ' ' + esc(x.unit) : ''}<small>${x.need ? (x.s.item ? 'zu wenig da' : 'fehlt') : x.s.enough ? 'im Vorrat' : 'im Vorrat, Menge unklar'} · ${[...x.from].map(esc).join(', ')}</small></span></label>`).join('')}</div>
            <div class="hh-acts"><span class="hh-sp"></span><button type="button" class="hh-btn" data-close>Abbrechen</button><button type="submit" class="hh-btn pri">Auf die Einkaufsliste</button></div></form>`, { wide: true });
        const fm = m.box.querySelector('form');
        fm.addEventListener('submit', async e => { e.preventDefault(); let n = 0; try { for (const [i, x] of rows.entries()) if (fm[`r${i}`].checked && await H.addToShop(A, { id: x.s.item ? x.s.item.id : '', name: x.s.item ? x.s.item.name : x.n, unit: x.unit, cat: x.s.item ? x.s.item.cat : guessCat(x.n), qty: x.qty }, x.qty)) n++; m.close(); A.toast(n ? `${n} ${n === 1 ? 'Artikel' : 'Artikel'} auf die Einkaufsliste gesetzt` : 'Steht schon alles auf der Einkaufsliste'); } catch (x) { A.err(x); } });
    }

    function printWeek(A) {
        const w = window.open('', '_blank'); if (!w) return A.toast('Bitte Pop-ups für diese Seite erlauben.', true);
        const ws = A.st.essen.ws, slots = slotsOf(A), days = [0, 1, 2, 3, 4, 5, 6].map(i => addD(ws, i));
        w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>Essensplan KW ${weekKey(ws).slice(6)}</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:system-ui,sans-serif;color:#0f172a}h1{font-size:20px;margin:0 0 12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;vertical-align:top}th{background:#f1f5f9;font-size:13px}td small{color:#64748b;display:block}</style></head><body>
            <h1>Essensplan · KW ${weekKey(ws).slice(6)} (${fD(ws)} – ${fD(addD(ws, 6))})</h1><table><tr><th></th>${slots.map(([, l]) => `<th>${l}</th>`).join('')}</tr>${days.map(d => `<tr><th>${fW(d)}</th>${slots.map(([k]) => { const x = entryAt(A, d, k); return `<td>${x ? `${esc(x.e.n || '')}${x.e.p ? `<small>${num(x.e.p)} Portionen</small>` : ''}` : ''}</td>`; }).join('')}</tr>`).join('')}</table>
            <script>window.onload=()=>setTimeout(()=>print(),200)<\/script></body></html>`); w.document.close();
    }

    H.kueche = { parseIng, ingTxt, stockOf, matchInfo, RCATS, recShow };
})();
