// Astro räumt auf – Oberfläche: Anzeige im Spiel, Markierungen, Werkstatt, Funksprüche.
import * as THREE from '../three.module.min.js';
import { UPGRADES, UP, TABS, TOOLS, SECTORS, MISSIONS, ACH, TOTAL, KINDS, UNLOCK_PCT } from './data.js';
import { REC_POS, GATE_POS } from './station.js';

const $ = id => document.getElementById(id);
export const fmt = n => Math.floor(n).toLocaleString('de-DE');
const fmtV = (u, v) => u.fmt ? u.fmt(v) : `${String(v).replace('.', ',')} ${u.unit}`.trim();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Symbole (eigene, schlichte Linienzeichnungen)
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
    net: P('<circle cx="15" cy="8" r="5"/><path d="M11.5 11.5 4 19"/><path d="M11 6.5l7 3M12 10l5-5M13.5 3.5l1 9"/>'),
    vac: P('<rect x="3" y="7" width="9" height="10" rx="2"/><path d="M12 10h5l4-3v10l-4-3h-5"/><path d="M6 17v3"/>'),
    beam: P('<path d="M3 12h4"/><rect x="7" y="9" width="6" height="6" rx="1"/><path d="M13 12h8M17 9l4 3-4 3"/>'),
    nade: P('<circle cx="12" cy="13" r="7"/><path d="M5.5 10.5h13M5.5 15.5h13M12 6v14M8.5 7.5c1.5 3 1.5 8 0 11M15.5 7.5c-1.5 3-1.5 8 0 11"/><path d="M12 6V3h3"/>'),
    bag: P('<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    jet: P('<path d="M8 3h8v10l-2 3h-4l-2-3z"/><path d="M10 16l-1 5M14 16l1 5M12 16v4"/>'),
    scan: P('<circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9M12 6a6 6 0 0 1 6 6M3 12a9 9 0 0 0 9 9"/>'),
    tele: P('<circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/><circle cx="12" cy="12" r="2"/>'),
    drone: P('<rect x="9" y="10" width="6" height="4" rx="1"/><path d="M9 11H4M15 11h5M4 8v6M20 8v6"/><path d="M2.5 8h3M18.5 8h3"/>'),
    box: P('<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>'),
    rec: P('<path d="M7 7l2-3h6l2 3"/><path d="M5 7h14l-1.5 13h-11z"/><path d="M10 11v6M14 11v6"/>'),
    gate: P('<path d="M12 2l8 5v10l-8 5-8-5V7z"/><circle cx="12" cy="12" r="4"/>'),
    lock: P('<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
};
const coin = '<span class="coin">★</span>';

export class UI {
    constructor(G) {
        this.G = G; this.tab = 'ausruestung'; this.t = 0; this.markers = new Map(); this.v = new THREE.Vector3();
        $('s-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.renderShop(); } });
        $('s-main').addEventListener('click', e => this.shopClick(e));
    }
    // ---------- Anzeige im Spiel (10× pro Sekunde) ----------
    hud(dt) {
        this.t += dt; if (this.t < 0.1) return; this.t = 0;
        const G = this.G, st = G.state, cap = G.cap();
        $('h-money').textContent = fmt(st.credits);
        $('h-bag').textContent = `${fmt(st.bag.n)} / ${fmt(cap)}`; $('h-bagbar').style.width = Math.min(100, st.bag.n / cap * 100) + '%';
        document.querySelector('.bag').classList.toggle('full', st.bag.n >= cap);
        const pct = st.total / TOTAL * 100; $('h-pct').textContent = (pct < 1 ? pct.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : pct.toLocaleString('de-DE', { maximumFractionDigits: 1 })) + ' %';
        $('h-progbar').style.width = Math.max(pct, st.total ? 0.4 : 0) + '%'; $('h-total').textContent = `${fmt(st.total)} von 1.000.000 Teilen`;
        const sec = G.world.sectorAt(G.camera.position), tag = $('h-sector');
        if (sec) { tag.hidden = false; tag.innerHTML = `Sektor ${sec.def.i + 1} · ${esc(sec.def.name)} <em>${Math.floor(sec.done / sec.n * 100)} % sauber</em>`; } else tag.hidden = true;
        const sp = $('h-speed'); sp.innerHTML = `<b>${Math.round(G.player.vel.length())}</b> m/s`; sp.classList.toggle('boost', G.player.boosting);
        const dr = $('h-drones'); if (st.up.drones) { const t = G.drones.target(); dr.hidden = false; dr.innerHTML = `Drohnen <b>${st.up.drones}</b> · ${t ? 'Einsatz: Sektor ' + (t.def.i + 1) : 'warten'}`; } else dr.hidden = true;
        // Hinweis in der Mitte
        const pr = $('prompt'), d = G.camera.position.length();
        if (G.station.inGate(G.camera.position) && st.unlocked > 1) { pr.hidden = false; pr.innerHTML = '<kbd>E</kbd>Sprungtor benutzen'; }
        else if (d < 30) { pr.hidden = false; pr.innerHTML = '<kbd>E</kbd>Werkstatt öffnen'; }
        else if (st.bag.n >= cap) { pr.hidden = false; pr.innerHTML = 'Rucksack voll – zurück zum Recycler'; }
        else pr.hidden = true;
        const cr = $('cross'); cr.className = G.tools.cur === 'vac' ? 'ring' : G.tools.cur === 'beam' ? 'beam' : '';
        this.hotbarCd();
    }
    hotbar() {
        const st = this.G.state, cur = this.G.tools.cur;
        $('hotbar').innerHTML = TOOLS.map(t => { const ok = t.need(st); return `<div class="slot${t.id === cur ? ' on' : ''}${ok ? '' : ' locked'}" data-t="${t.id}"><kbd>${t.key}</kbd>${ok ? ICON[t.id] : ICON.lock}<span>${t.name}</span>${t.id === 'nade' ? '<i class="cd"></i>' : ''}</div>`; }).join('');
    }
    hotbarCd() { const cd = document.querySelector('.slot[data-t="nade"] .cd'); if (cd) cd.style.transform = `scaleY(${Math.max(0, this.G.tools.nadeCool / 5)})`; }
    mission() {
        const st = this.G.state, m = MISSIONS[st.mission], el = $('h-mission');
        if (!m) { el.innerHTML = '<small>Alle Aufträge erledigt</small><h3>Feierabend? Nie.</h3><p>Der Orbit ist sauber. Du kannst trotzdem weiterspielen.</p>'; return; }
        el.innerHTML = `<small>Auftrag ${st.mission + 1} von ${MISSIONS.length}</small><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p><div class="rw">Belohnung: ${fmt(m.reward)} ★</div>`;
    }
    missionDone() { const el = $('h-mission'); el.classList.remove('done'); void el.offsetWidth; el.classList.add('done'); }
    flash(msg, good) { const d = document.createElement('div'); d.textContent = msg; if (good) d.className = 'good'; $('flash').appendChild(d); setTimeout(() => d.remove(), 2700); while ($('flash').children.length > 3) $('flash').firstChild.remove(); }
    radio(text) { const r = $('radio'); r.hidden = false; $('r-text').textContent = text; r.style.animation = 'none'; void r.offsetWidth; r.style.animation = ''; clearTimeout(this.rT); this.rT = setTimeout(() => { r.hidden = true; }, 5200 + text.length * 25); }
    hitFx() { const c = $('cross'); c.classList.add('hit'); clearTimeout(this.hT); this.hT = setTimeout(() => c.classList.remove('hit'), 90); }
    scanFx() { const s = $('scanfx'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); }
    // ---------- Markierungen am Bildschirm ----------
    mark(id, pos, label, sub, cls, color, always) { this.markers.set(id, { pos, label, sub, cls, color, always, seen: true }); }
    drawMarkers() {
        const G = this.G, cam = G.camera, W = innerWidth, H = innerHeight, box = $('markers');
        this.markers.forEach(m => m.seen = false);
        const st = G.state, cp = cam.position;
        // Station
        this.mark('st', REC_POS, 'Recycler', fmt(cp.distanceTo(REC_POS)) + ' m', 'st', st.bag.n >= G.cap() ? '#f87171' : '#4ade80', true);
        if (st.up.gate) this.mark('gate', GATE_POS, 'Sprungtor', fmt(cp.distanceTo(GATE_POS)) + ' m', 'st', '#a78bfa', cp.distanceTo(GATE_POS) < 400);
        // Sektoren
        G.world.sectors.forEach((s, i) => { if (i >= st.unlocked || s.left <= 0) return; const d = cp.distanceTo(s.center); if (d < s.def.r * 0.9) return; this.mark('s' + i, s.center, `Sektor ${i + 1}`, fmt(d) + ' m', '', '#' + s.def.tint.toString(16).padStart(6, '0'), i === st.unlocked - 1 || d < 600); });
        // Scanner
        (G.scanMarks || []).forEach((m, k) => this.mark('g' + k, m.p, m.star ? 'Signal' : '', m.star ? fmt(cp.distanceTo(m.p)) + ' m' : '', m.star ? 'star' : 'gold', m.star ? '#fde68a' : '#fbbf24', true));
        for (const [id, m] of this.markers) {
            if (!m.seen) { this.markers.delete(id); const el = box.querySelector(`[data-id="${id}"]`); if (el) el.remove(); continue; }
            let el = box.querySelector(`[data-id="${id}"]`); if (!el) { el = document.createElement('div'); el.dataset.id = id; box.appendChild(el); }
            this.v.copy(m.pos).project(cam); const behind = this.v.z > 1; let x = (this.v.x * 0.5 + 0.5) * W, y = (-this.v.y * 0.5 + 0.5) * H;
            if (behind) { x = W - x; y = H - y; }
            const pad = 60, onScreen = !behind && x > pad && x < W - pad && y > pad && y < H - pad;
            if (!onScreen && !m.always) { el.style.display = 'none'; continue; }
            el.style.display = '';
            let cls = 'mk ' + (m.cls || ''), rot = 0;
            if (!onScreen) { const cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy, s = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad) / Math.abs(dy || 1e-6)); x = cx + dx * s; y = cy + dy * s; rot = Math.atan2(dy, dx) * 180 / Math.PI + 90; cls += ' edge'; }
            el.className = cls; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = m.color; el.style.setProperty('--r', rot + 'deg');
            const html = `<i></i>${m.label ? `<span>${esc(m.label)}</span>` : ''}${m.sub ? `<small>${esc(m.sub)}</small>` : ''}`; if (el._h !== html) { el.innerHTML = html; el._h = html; }
        }
    }
    // ---------- Werkstatt ----------
    openShop(tab) { if (tab) this.tab = tab; $('shop').hidden = false; this.renderShop(); }
    renderShop() {
        const G = this.G, st = G.state; $('s-money').textContent = fmt(st.credits);
        const affordable = id => UPGRADES.filter(u => u.tab === id && (!u.req || u.req(st)) && st.up[u.id] < u.vals.length - 1 && st.credits >= u.costs[st.up[u.id]]).length;
        const secBuy = SECTORS.filter((s, i) => i === st.unlocked && this.canUnlock(i) && st.credits >= s.cost).length;
        $('s-tabs').innerHTML = TABS.map(([id, n]) => { const c = id === 'sektoren' ? secBuy : id === 'erfolge' ? 0 : affordable(id); return `<button type="button" data-tab="${id}" class="${this.tab === id ? 'on' : ''}">${n}${c ? `<em>${c}</em>` : ''}</button>`; }).join('');
        const main = $('s-main'), keep = main.scrollTop;
        if (this.tab === 'sektoren') main.innerHTML = this.secHtml();
        else if (this.tab === 'erfolge') main.innerHTML = this.achHtml();
        else main.innerHTML = `<div class="cards">${UPGRADES.filter(u => u.tab === this.tab && (!u.req || u.req(st))).map(u => this.card(u)).join('')}</div>`;
        main.scrollTop = keep;
    }
    card(u) {
        const st = this.G.state, lv = st.up[u.id], max = lv >= u.vals.length - 1, cost = u.costs[lv], can = !max && st.credits >= cost, levels = u.vals.length - 1;
        const dots = levels <= 12 ? `<div class="lv">${Array.from({ length: levels }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>` : `<div class="lv"><small style="color:var(--mut)">${lv} von ${levels}</small></div>`;
        return `<div class="card${can ? ' can' : ''}${max ? ' max' : ''}"><div class="ch"><span class="ic">${ICON[u.icon] || ''}</span><div><h4>${esc(u.name)}</h4>${dots}</div></div>
            <div class="val">${esc(fmtV(u, u.vals[lv]))}${max ? '' : ` → <span>${esc(fmtV(u, u.vals[lv + 1]))}</span>`}</div><p>${esc(u.desc)}</p>
            <button type="button" class="buy" data-buy="${u.id}"${can ? '' : ' disabled'}>${max ? 'Voll ausgebaut' : `<span>${lv === 0 && u.vals[0] === 0 ? 'Kaufen' : 'Ausbauen'}</span><span class="c">${coin}${fmt(cost)}</span>`}</button></div>`;
    }
    canUnlock(i) { const W = this.G.world, prev = W.sectors[i - 1]; return i > 0 && prev && prev.built && prev.done >= prev.n * UNLOCK_PCT; }
    secHtml() {
        const G = this.G, st = G.state, W = G.world, tgt = G.drones.target();
        return `${st.up.gate ? '' : '<p class="note" style="margin-top:0">Mit dem <b>Sprungtor</b> (Station) springst du von hier aus direkt in jeden freigeschalteten Sektor.</p>'}` + SECTORS.map((d, i) => {
            const s = W.sectors[i], open = i < st.unlocked, next = i === st.unlocked, pct = s.built ? s.done / s.n : 0, c = '#' + d.tint.toString(16).padStart(6, '0');
            let acts = '';
            if (open) {
                if (st.up.gate) acts += `<button type="button" class="buy" data-jump="${i}" style="width:auto"><span>Hinspringen</span></button>`;
                if (st.up.drones && s.left > 0) acts += `<button type="button" class="tgl${tgt === s ? ' on' : ''}" data-target="${i}">${tgt === s ? 'Drohnen hier' : 'Drohnen hierhin'}</button>`;
            } else if (next) {
                const ok = this.canUnlock(i), can = ok && st.credits >= d.cost;
                acts = `<button type="button" class="buy" data-unlock="${i}"${can ? '' : ' disabled'} style="width:auto${can ? ';background:var(--acc);color:#111827;border-color:var(--acc)' : ''}"><span>Freischalten</span><span class="c">${coin}${fmt(d.cost)}</span></button>`;
            }
            const meta = open ? `${fmt(s.done * d.per)} von ${fmt(d.parts)} Teilen · ${Math.floor(pct * 100)} % sauber${st.found.includes(i) ? ' · ⭐ gefunden' : ''}${d.per > 1 ? ` · Klumpen zählen ${d.per}-fach` : ''}`
                : next ? (this.canUnlock(i) ? `${fmt(d.parts)} Teile warten` : `Erst Sektor ${i} zu ${UNLOCK_PCT * 100} % aufräumen (jetzt ${Math.floor((W.sectors[i - 1].built ? W.sectors[i - 1].done / W.sectors[i - 1].n : 0) * 100)} %)`) : 'gesperrt';
            return `<div class="sec${open ? '' : ' lock'}" style="--c:${c}"><div class="no">${i + 1}</div><div><h4>${esc(d.name)}</h4><div class="meta">${meta}</div>${open ? `<div class="bar"><i style="width:${pct * 100}%"></i></div>` : ''}</div><div class="acts">${acts}</div></div>`;
        }).join('');
    }
    achHtml() {
        const st = this.G.state, hours = st.stat.playMs / 3600000;
        return `<div class="h5">Statistik</div><div class="stats">
            <div><b>${fmt(st.total)}</b><small>Teile aus dem Orbit</small></div><div><b>${fmt(st.stat.earned)} ★</b><small>verdient</small></div>
            <div><b>${fmt(st.stat.caught)}</b><small>selbst gefangen</small></div><div><b>${fmt(st.stat.drone)}</b><small>von Drohnen</small></div>
            <div><b>${fmt(st.stat.gold)}</b><small>Goldbolzen</small></div><div><b>${hours < 1 ? Math.round(hours * 60) + ' min' : hours.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' h'}</b><small>gespielt</small></div></div>
            <div class="h5">Sternsplitter (${st.found.length} von 8)</div><div class="stars">${SECTORS.map((_, i) => `<span class="${st.found.includes(i) ? 'on' : ''}" title="Sektor ${i + 1}">⭐</span>`).join('')}</div>
            <div class="h5">Erfolge (${st.ach.length} von ${ACH.length})</div><div class="achs">${ACH.map(a => `<div class="ach${st.ach.includes(a.id) ? ' on' : ''}"><span class="e">${a.e}</span><div><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div></div>`).join('')}</div>`;
    }
    shopClick(e) {
        const G = this.G, st = G.state, b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.buy) { const u = UP[b.dataset.buy], lv = st.up[u.id], cost = u.costs[lv]; if (lv >= u.vals.length - 1 || st.credits < cost) { G.sound.deny(); return; }
            st.credits -= cost; st.up[u.id]++; G.sound.buy(); G.afterBuy(u.id); this.renderShop(); this.hotbar(); return; }
        if (b.dataset.unlock) { const i = +b.dataset.unlock, d = SECTORS[i]; if (!this.canUnlock(i) || st.credits < d.cost) { G.sound.deny(); return; } st.credits -= d.cost; st.unlocked = i + 1; G.sound.buy(); G.radio('unlock'); G.afterBuy('sector'); this.renderShop(); return; }
        if (b.dataset.target) { const i = +b.dataset.target; st.droneTarget = i; G.sound.tone(800, 0.06, 'square', 0.05, 1, 0); this.renderShop(); return; }
        if (b.dataset.jump) { G.jump(+b.dataset.jump); return; }
    }
}
export { KINDS };
