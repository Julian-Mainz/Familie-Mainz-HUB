// Astro räumt auf – Oberfläche: Anzeige im Spiel, Markierungen, Werkstatt, Funksprüche.
import { POSTEN } from './daten/posten.js';
import { BORD } from './daten/schiffsraeume.js';
import * as THREE from '../three.module.min.js';
import { UPGRADES, UP, TABS, TOOLS, SECTORS, MISSIONS, auftragJetzt, ACH, KINDS, CHARGE_PRICE } from './data.js';
import { PORTS, AIRLOCK, GATE_POS, DOCK } from './station.js';
import { PREIS } from './wirtschaft.js';
import { strahlung } from './daten/gebiete.js';
import { abholbereit, barrenWert, ofenStand } from './daten/schmelze.js';
import { laufende, titel as lieferTitel, schritt as lieferSchritt } from './daten/lieferung.js';
import { preisTabelle } from './handelstafeln.js';
import { ROVER } from './daten/rover.js';
import { ERZE, ERZ, ERZ_FELDER, KISTE, ANZUG_KISTEN, stueckIn, wertVon, kistenText } from './daten/erz.js';
import { annehmen, fortschritt, auftragTitel, drohnenReicht, drohnenEinsatz, drohnenFrei, drohnenVerdienst, drohnenEinteilen, vonHand, sauberBuch, buchSumme, heute, DROHNEN } from './daten/schrott.js';
import { STERNE } from './world.js';
import { PLANET, HIER, ortsAbstand } from './daten/planet.js';
import { wegZwischen } from './daten/orte.js';
import { wegText } from './daten/karte.js';
import { WERTE, VERBRAUCHER, BEWOHNER, LIEFERUNG, BASIS, BESTELLUNG, FRACHT, bilanz, reichweite, laeuft, kaufe, schalte, rueckgewinnung, bewohnerDa, bestelle, lagerSumme, korbSumme, korbPreis, K, MODULE, stufe, baueModul, bewohnerAktiv, garten, solarKw, reaktorKw, SCHAEDEN, RAFF, RAFF_PRODUKTE, DROHNE_REP , stationsStrahlung, SCHILD_SCHUTZ, sturmPhase } from './daten/betrieb.js';
const uhrzeit = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const dauer = m => !isFinite(m) ? 'hält' : m < 1 ? 'unter 1 min' : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min`;

const $ = id => document.getElementById(id);
export const fmt = n => Math.floor(n).toLocaleString('de-DE');
const _h = new THREE.Vector3(), dist = m => m < 3000 ? fmt(m) + ' m' : wegText(m), km = (a, b = 'depot') => `${Math.round(wegZwischen(a, b) / 1000)} km`;
const fmtV = (u, v) => u.fmt ? u.fmt(v) : `${String(v).replace('.', ',')} ${u.unit}`.trim();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Symbole (eigene, schlichte Linienzeichnungen)
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
    net: P('<circle cx="15" cy="8" r="5"/><path d="M11.5 11.5 4 19"/><path d="M11 6.5l7 3M12 10l5-5M13.5 3.5l1 9"/>'),
    vac: P('<rect x="3" y="7" width="9" height="10" rx="2"/><path d="M12 10h5l4-3v10l-4-3h-5"/><path d="M6 17v3"/>'),
    beam: P('<path d="M3 12h4"/><rect x="7" y="9" width="6" height="6" rx="1"/><path d="M13 12h8M17 9l4 3-4 3"/>'),
    nade: P('<circle cx="12" cy="13" r="7"/><path d="M5.5 10.5h13M5.5 15.5h13M12 6v14M8.5 7.5c1.5 3 1.5 8 0 11M15.5 7.5c-1.5 3-1.5 8 0 11"/><path d="M12 6V3h3"/>'),
    akku: P('<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4"/><path d="M10 9l-2 3h4l-2 3"/>'),
    bag: P('<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    jet: P('<path d="M8 3h8v10l-2 3h-4l-2-3z"/><path d="M10 16l-1 5M14 16l1 5M12 16v4"/>'),
    scan: P('<circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9M12 6a6 6 0 0 1 6 6M3 12a9 9 0 0 0 9 9"/>'),
    tele: P('<circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/><circle cx="12" cy="12" r="2"/>'),
    drone: P('<rect x="9" y="10" width="6" height="4" rx="1"/><path d="M9 11H4M15 11h5M4 8v6M20 8v6"/><path d="M2.5 8h3M18.5 8h3"/>'),
    box: P('<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>'),
    rec: P('<path d="M7 7l2-3h6l2 3"/><path d="M5 7h14l-1.5 13h-11z"/><path d="M10 11v6M14 11v6"/>'),
    gate: P('<path d="M12 2l8 5v10l-8 5-8-5V7z"/><circle cx="12" cy="12" r="4"/>'),
    laser: P('<rect x="3" y="9" width="10" height="6" rx="1"/><path d="M13 12h3M18 12h3M6 15v4"/><path d="M19 9l2-2M19 15l2 2"/>'),
    rep: P('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'),
    harp: P('<path d="M4 20L17 7"/><path d="M14 4l6 0 0 6"/><path d="M15.5 8.5l-3-1M15.5 8.5l1 3"/><path d="M4 20c-1-3 2-5 4-4s1 4-2 4"/>'),
    strahl: P('<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4V4a8 8 0 0 0-6.9 4l5.5 3.2M13.4 11.2l5.5-3.2A8 8 0 0 0 12 4M10.6 12.8l-5.5 3.2a8 8 0 0 0 13.8 0l-5.5-3.2"/>'),
    bohr: P('<path d="M4 9h9v6H4z"/><path d="M13 10.5h3v3h-3M16 12h4"/><path d="M17 10.5l1 3M19 10.5l1 3"/><path d="M7 15v4"/>'),
    sgen: P('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M13 7l-3 5h4l-3 5"/>'),
    charge: P('<rect x="4" y="9" width="16" height="10" rx="2"/><path d="M8 9V6h8v3"/><circle cx="16" cy="14" r="1.5"/><path d="M7 14h5"/>'),
    boom: P('<path d="M12 2l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z"/>'),
    ship: P('<path d="M12 2c3 3 4 7 4 11l3 4h-4l-1 3h-4l-1-3H5l3-4c0-4 1-8 4-11z"/><circle cx="12" cy="10" r="2"/>'),
    lock: P('<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
};
const coin = '<span class="coin">★</span>';

export class UI {
    constructor(G) {
        this.G = G; this.tab = 'ausruestung'; this.t = 0; this.markers = new Map(); this.v = new THREE.Vector3();
        $('s-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.renderShop(); } });
        $('s-main').addEventListener('click', e => this.shopClick(e));
        if (UI.gr) removeEventListener('resize', UI.gr); addEventListener('resize', UI.gr = () => this.groesse()); this.groesse();
    }
    // Größe der Anzeigen: wächst mit dem Fenster, dazu der Regler in den Einstellungen
    groesse() { const s = this.G.settings; this.hz = Math.max(0.72, Math.min(1.7, Math.min(innerHeight / 900, innerWidth / 1500))) * ((s && s.hud) || 1); $('hud').style.setProperty('--hz', this.hz.toFixed(3)); }
    // ---------- Anzeige im Spiel (10× pro Sekunde) ----------
    // Ereignis-Liste rechts (Bild 27): kurze Meldungen, die nach ein paar Sekunden verschwinden
    ereignis(text, art = 'teile') {
        const f = $('feed'); if (!f) return; const d = document.createElement('div'); d.className = art; d.textContent = text; f.prepend(d);
        while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => d.classList.add('weg'), 5200); setTimeout(() => d.remove(), 5900);
    }
    sammeln(n) { if (!this.sammelT) this.sammelT = (this.uhr || 0) + 1e-6; this.gesammelt = (this.gesammelt || 0) + n; }
    feedTick() {
        const G = this.G, st = G.state;
        if (this.gesammelt && (this.uhr || 0) - this.sammelT > 1.5) { this.ereignis(`+ ${fmt(this.gesammelt)} Teile gesammelt`, 'teile'); this.gesammelt = 0; this.sammelT = 0; }
        if (!G.inside && !G.flying && st.bag.n > 0) { const p = G.player.pos, i = PORTS.findIndex(q => p.distanceTo(q) < 45);
            if (i >= 0 && this.portNah !== i) { this.portNah = i; this.ereignis(`Abgabeport ${i + 1} bereit // grüner Ring`, 'port'); } else if (i < 0 && this.portNah != null && PORTS.every(q => p.distanceTo(q) > 70)) this.portNah = null; }
    }
    // Mini-Radar unten rechts (Bild 27): Station, Zonen des Schrottfelds, Drohnen, Wracks, Fundstücke, Schiff – in Blickrichtung, Abstand logarithmisch, Höhe als Stiel
    radar() {
        const cv = $('radar'); if (!cv) return; const c = cv.getContext('2d'), G = this.G, st = G.state, W = cv.width / 2, H = cv.height / 2, cx = W / 2, cy = H * 0.54, R = W * 0.46;   // doppelt aufgelöst gezeichnet
        c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(7,17,19,.68)'; c.beginPath(); c.ellipse(cx, cy, R + 4, R * 0.55 + 4, 0, 0, 7); c.fill();
        { const w = (G.settings.fov || 75) * Math.PI / 360 * 1.3; c.fillStyle = 'rgba(46,230,197,.13)'; c.beginPath(); c.moveTo(cx, cy); c.ellipse(cx, cy, R, R * 0.55, 0, -Math.PI / 2 - w, -Math.PI / 2 + w); c.fill(); }   // Blickfeld
        const skala = d => R * Math.min(1, Math.log10(1 + d) / Math.log10(1 + 3200));
        c.strokeStyle = 'rgba(46,230,197,.4)'; c.lineWidth = 1; [50, 300, 3200].forEach(d => { const r = skala(d); c.beginPath(); c.ellipse(cx, cy, r, r * 0.55, 0, 0, 7); c.stroke(); });
        c.fillStyle = 'rgba(163,179,188,.85)'; c.font = '600 9px Bahnschrift, Arial'; c.textAlign = 'center'; c.fillText('50 m', cx, cy + skala(50) * 0.55 - 3); c.fillText('300 m', cx, cy + skala(300) * 0.55 - 3); c.textAlign = 'left';
        const cam = G.camera, zur = G.gfx.planet.zurueck, fwd = cam.getWorldDirection(new THREE.Vector3()).applyQuaternion(zur); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize(); const rechts = new THREE.Vector3(-fwd.z, 0, fwd.x), o = cam.position;
        const schilder = [];                                              // schon beschriftete Punkte: liegen zwei Zonen auf dem Radar übereinander, trägt nur die nähere ihren Namen
        const punkt = (p, farbe, groesse = 3, form = 'kreis', text) => { const d = G.gfx.planet.wegweiser(o, G.rahmen.hier(p)).sub(o).applyQuaternion(zur), x = d.dot(rechts), z = d.dot(fwd), hz = Math.hypot(x, z) || 1e-6, r = skala(hz), px = cx + x / hz * r, py = cy - z / hz * r * 0.55, hy = Math.max(-R * 0.4, Math.min(R * 0.4, Math.sign(d.y) * skala(Math.abs(d.y)) * 0.5));
            c.strokeStyle = farbe; c.globalAlpha = 0.4; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - hy); c.stroke(); c.globalAlpha = 1; c.fillStyle = farbe; c.beginPath();
            if (form === 'kasten') c.rect(px - groesse, py - hy - groesse, groesse * 2, groesse * 2); else if (form === 'raute') { c.moveTo(px, py - hy - groesse - 1); c.lineTo(px + groesse + 1, py - hy); c.lineTo(px, py - hy + groesse + 1); c.lineTo(px - groesse - 1, py - hy); } else c.arc(px, py - hy, groesse, 0, 7);
            c.fill(); if (text && !schilder.some(([a, b]) => Math.abs(a - px) < 34 && Math.abs(b - (py - hy)) < 10)) { schilder.push([px, py - hy]); c.font = '700 9.5px Bahnschrift, Arial'; c.fillText(text, px + groesse + 3, py - hy + 3); } };
        if (G.wrecks) G.wrecks.list.forEach(w => { if (w.c.distanceTo(o) < 400) punkt(w.c, '#ff8a4c', 2, 'kasten'); });
        const daheim = HIER.id === 'depot'; if (daheim) [...G.world.sectors].sort((a, b) => a.center.distanceTo(o) - b.center.distanceTo(o)).forEach(s => punkt(s.center, '#ffc42e', 3.5, 'kreis', s.def.name));
        if (G.asteroiden) { for (const x of G.asteroiden.nah) punkt(x.c, G.asteroiden.gescannt(x) ? '#' + ERZ[x.a.erze[0]].farbe.toString(16).padStart(6, '0') : '#8a8479', x.a.art === 'riese' ? 3.2 : 1.8); punkt(G.asteroiden.bojeOrt, '#ffa52e', 3.5, 'kreis', G.asteroiden.amBoden ? 'Helium' : 'Erz'); }
        if (G.funde) G.funde.list.forEach(f => { if (f.p.distanceTo(o) < 600) punkt(f.p, f.art === 'seg' ? '#fb923c' : '#4ade80', 2.2); });
        if (daheim) G.drones.list.forEach(d => punkt(d.m.position, d.typ === 'scout' ? '#67e8f9' : d.typ === 'greifer' ? '#fdba74' : '#e2e8f0', 1.8));
        if (st.shipAt === 'space' && !G.flying && G.flight && G.flight.holder) punkt(G.flight.holder.position, '#fde68a', 3, 'raute', 'Schiff');
        if (G.amBoden) punkt(G.boden.M, G.boden.farbe, 4, 'raute', 'Schiff'); if (G.amBoden && G.rover.aus && !G.rover.faehrt) punkt(G.rover.markenPunkt(), '#ffa52e', 3.5, 'kreis', 'Rover');
        if (G.absturz.weit < 6000) punkt(G.absturz.ort, '#ff7a59', 3.5, 'kreis', 'Absturz'); if (G.posten.weit < 6000) punkt(G.posten.ort, POSTEN.farbe, 3.5, 'raute', 'Posten');
        G.orte.forEach(o => punkt(o.M, o.farbe, 3.5, 'raute', o.kurz)); punkt(AIRLOCK, '#2ee6c5', 4.5, 'raute');
        c.fillStyle = '#e2e8f0'; c.beginPath(); c.moveTo(cx, cy - 7); c.lineTo(cx + 5, cy + 5); c.lineTo(cx, cy + 2); c.lineTo(cx - 5, cy + 5); c.fill();
    }
    kompass() {
        const G = this.G, pl = G.gfx.planet, d = G.camera.getWorldDirection(new THREE.Vector3()).applyQuaternion(pl.zurueck), kurs = (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360, p = G.camera.position;
        const z = pl.wegweiser(p, G.rahmen.hier(AIRLOCK)).sub(p).applyQuaternion(pl.zurueck), ziel = (Math.atan2(z.x, -z.z) * 180 / Math.PI + 360) % 360, marks = [];
        const pos = a => { const dl = ((a - kurs + 540) % 360) - 180; return Math.abs(dl) <= 95 ? 50 + dl / 95 * 50 : null; };
        for (let a = 0; a < 360; a += 15) { const x = pos(a); if (x == null) continue; const n = { 0: 'N', 90: 'O', 180: 'S', 270: 'W' }[a]; marks.push(`<span class="${n ? 'h' : a % 45 ? 't' : 'z'}" style="left:${x}%">${n || (a % 45 ? '' : a)}</span>`); }
        const zx = pos(ziel); if (zx != null && !G.inside) marks.push(`<span class="ziel" style="left:${zx}%"></span>`);
        const o = G.orbi.zielMarke(); if (o && !G.inside) { const q = pl.wegweiser(p, G.rahmen.hier(o.p)).sub(p).applyQuaternion(pl.zurueck), ox = pos((Math.atan2(q.x, -q.z) * 180 / Math.PI + 360) % 360); if (ox != null) marks.push(`<span class="ziel route" style="left:${ox}%"></span>`); }
        $('h-kband').innerHTML = marks.join(''); $('h-kurs').textContent = Math.round(kurs) % 360 + '°';
        const nah = G.orte.find(o => p.distanceTo(o.M) < 450);
        $('h-kziel').textContent = G.bord.an ? `An Bord · ${G.flight.def.name}` : G.ort ? (G.werft.fahrt ? 'Fähre · Depot-01 – Nordstern-Werft' : `${G.ort.name} · ${G.ort.figur}`) : G.probe ? `Probeflug · noch ${Math.floor(Math.max(0, G.probe.t) / 60)}:${String(Math.floor(Math.max(0, G.probe.t) % 60)).padStart(2, '0')}` : nah ? `${nah.name} — ${fmt(p.distanceTo(nah.M))} m` : G.inside ? 'An Bord · Depot-01' : `Depot-01 — ${dist(G.rahmen.weit(p, AIRLOCK))}`;
    }
    hud(dt) {
        this.uhr = (this.uhr || 0) + dt; this.t += dt; if (this.t < 0.1) return; this.t = 0;
        const G = this.G, st = G.state, fly = G.flying, cap = fly ? G.flight.cap : G.cap(), bn = fly ? G.flight.belegt : st.bag.n;
        $('h-money').textContent = fmt(st.credits); $('h-baglbl').textContent = fly ? 'Laderaum' : 'Rucksack';
        $('h-bag').textContent = `${fmt(bn)} / ${fmt(cap)}`; $('h-bagbar').style.width = Math.min(100, bn / cap * 100) + '%';
        document.querySelector('.bag').classList.toggle('full', bn >= cap); $('shipbar').hidden = !fly && !G.rover.faehrt; if (G.rover.faehrt) { const n = `${kistenText(G.rover.kisten)} / ${ROVER.kisten} Kisten`, e = $('roverkisten'); if (!e) this.roverbar(); else if (e.textContent !== n) e.textContent = n; }
        // Ersatz-Cockpit ohne Schwebeanzeige: alles zeigen, Eigenbau hat kein Radar an Bord
        document.body.classList.toggle('cockpit', !!fly && G.flight.view === 'cockpit' && !!(G.flight.ck && G.flight.ck.schirme.holo)); document.body.classList.toggle('mitradar', !!fly && G.flight.id === 'eigen');
        document.querySelector('.bag').classList.toggle('leerlauf', !bn);
        { const tb = $('h-tankbox'), f = G.flight.fuel; tb.hidden = !fly; if (fly) { $('h-tank').textContent = Math.round(f * 100) + ' %'; $('h-tankbar').style.width = f * 100 + '%'; tb.classList.toggle('low', f < 0.2); } }
        // Bild 27: Wert im Rucksack, Warnung kurz vor voll, Kompass mit Richtung zur Station
        const wert = (fly ? (st.cargo ? st.cargo.value : 0) : st.bag.value) * UP.rec.vals[st.up.rec]; $('h-bagwert').textContent = `Wert ≈ ${fmt(wert + (fly ? wertVon(st.erz.schiff) + barrenWert(st.barren.schiff) : 0))} ★`;
        const warn = $('h-bagwarn'); warn.hidden = !(bn >= cap * 0.85 && bn < cap && !G.inside); warn.textContent = fly ? 'Laderaum beinah voll → zu Pad C2' : 'Rucksack beinah voll → zum Abgabeport';
        this.kompass();
        const o2 = st.o2 ?? 1; $('h-o2').textContent = Math.ceil(o2 * 100) + ' %'; $('h-o2bar').style.width = o2 * 100 + '%'; $('h-akkubox').classList.toggle('o2low', o2 < 0.2);
        { const sb = $('h-strahlbox'), d = st.dosis || 0, an = d > 0 || strahlung(st) > 0 || (!G.inside && G.asteroiden && G.asteroiden.strahlung(G.camera.position) > 0) || sturmPhase(st) !== 'ruhe'; sb.hidden = !an; if (an) { $('h-strahl').textContent = Math.floor(d * 100) + ' %'; $('h-strahlbar').style.width = d * 100 + '%'; sb.classList.toggle('hoch', d >= 0.75); } }
        // Rucksack nach Sorten (Bild 27)
        const so = $('h-sorten'), k = st.bag.k; so.hidden = fly || !st.bag.n || !k; if (!so.hidden) { const html = KINDS.map((x, i) => k[i] ? `<span>${esc(x.name)}: <b>${fmt(k[i])}</b></span>` : '').join('') + (k[5] ? `<span>Gemischt: <b>${fmt(k[5])}</b></span>` : ''); if (so._h !== html) { so.innerHTML = html; so._h = html; } }
        // Kisten am Anzug, Erz und Barren im Laderaum
        { const he = $('h-erz'), o = fly ? st.erz.schiff : st.erz.an, b = fly ? st.barren.schiff : st.barren.an, ne = stueckIn(o), nb = stueckIn(b), n = ne + nb, an = n > 0 || (!fly && !G.inside && G.tools.cur === 'bohr'); he.hidden = !an; if (an) { const voll = !fly && n >= ANZUG_KISTEN * KISTE.stueck, html = `<div class="wert"><span>${!nb ? 'Erz' : ne ? 'Erz und Barren' : 'Barren'}</span>${fly ? '' : `<div class="bar"><i style="width:${n / (ANZUG_KISTEN * KISTE.stueck) * 100}%"></i></div>`}<b>${kistenText(n)}${fly ? (n === KISTE.stueck ? ' Kiste' : ' Kisten') : ` / ${ANZUG_KISTEN} Kisten`}</b></div><div class="bag-sorten">${ERZE.map(e => o[e.id] ? `<span>${e.name}: <b>${fmt(o[e.id])}</b></span>` : '').join('')}${ERZE.map(e => b[e.id] ? `<span>${e.name}-Barren: <b>${kistenText(b[e.id])}</b></span>` : '').join('')}${n ? `<span>≈ <b>${fmt(wertVon(o) + barrenWert(b))} ★</b></span>` : ''}</div>`; he.classList.toggle('voll', voll); if (he._h !== html) { he.innerHTML = html; he._h = html; } } }
        this.feedTick(); if (!G.inside || G.amBoden) this.radar(); this.stationBox();
        const ak = G.akkuAnteil(), akb = $('h-akkubox'); akb.hidden = fly; $('h-akku').textContent = Math.ceil(ak * 100) + ' %'; $('h-akkubar').style.width = ak * 100 + '%'; akb.classList.toggle('low', ak < 0.2); akb.classList.toggle('leer', ak <= 0); akb.classList.toggle('leerlauf', ak > 0.985 && o2 > 0.985); $('hud').classList.toggle('gefahr', fly ? G.flight.fuel <= 0 : !G.inside && (ak <= 0 || o2 < 0.2)); akb.classList.toggle('laedt', !fly && !G.inside && !!G.ladefeld(G.player.pos) && ak < 1);
        const ai = $('h-akkuinfo'); ai.hidden = !akb.classList.contains('laedt'); if (!ai.hidden) ai.textContent = `lädt · ${String(PREIS.strom).replace('.', ',')} ★ je Energie`;
        // Wie voll ist das Schrottfeld gerade, und was wurde insgesamt schon herausgeholt?
        { const alle = SECTORS.reduce((a, d) => a + d.parts, 0), da = G.world.sectors.reduce((a, s) => a + s.left * s.def.per, 0), pct = da / alle * 100;
            $('h-pct').textContent = Math.floor(pct) + ' % voll'; $('h-progbar').style.width = pct + '%'; $('h-total').textContent = `${fmt(st.total)} Teile gesammelt`; }
        const sec = G.world.sectorAt(G.camera.position), tag = $('h-sector');
        if (sec) { tag.hidden = false; tag.innerHTML = `Schrottfeld · ${esc(sec.def.name)} <em>${Math.floor(sec.voll * 100)} % voll</em>`; } else if (G.absturz.nah && (G.flying || G.amBoden)) { tag.hidden = false; tag.innerHTML = 'Absturzstelle · Frachter „Kormoran“'; } else if (G.posten.nah && (G.flying || G.amBoden)) { tag.hidden = false; tag.innerHTML = `${POSTEN.name} · ${POSTEN.ruf}`; } else if (G.asteroiden.amBoden && (G.flying || G.amBoden)) { tag.hidden = false; tag.innerHTML = esc(G.asteroiden.boden.text(G.camera.position)); } else { const z = G.inside ? -1 : G.asteroiden.zone(G.camera.position); tag.hidden = z < 0; if (z >= 0) { const s = G.asteroiden.strahlung(G.camera.position) > 0; tag.innerHTML = `Asteroiden · ${ERZ_FELDER[z].name}${s ? ' <em>Strahlung</em>' : ''}`; } }
        const sp = $('h-speed'); const F = G.flight, hg = G.amBoden ? Math.max(0, G.boden.pos.y - G.boden.gelaende(G.boden.pos.x, G.boden.pos.z)) : G.inside ? 1e9 : G.gfx.planet.grund(G.player.pos), weg = !G.inside && (hg < 400 || (G.flying && (F.reise || ortsAbstand(G.player.pos) > PLANET.flach))); sp.innerHTML = `${weg ? `<i>${F.reise ? 'Reiseflug · ' : ''}Höhe ${fmt(hg < 100 ? Math.max(0, Math.round(hg)) : Math.round(hg / 10) * 10)} m</i>` : ''}<b>${Math.round((G.amBoden ? G.boden.vel : G.player.vel).length())}</b> m/s`; sp.classList.toggle('boost', G.player.boosting || (G.flying && F.reise));
        const dr = $('h-drones'); if (st.up.drones) { const t = G.drones.target(); dr.hidden = false; dr.innerHTML = `Sammler <b>${st.up.drones}</b>${st.up.dgreif ? ` · Greifer <b>${st.up.dgreif}</b>` : ''}${st.up.dscout ? ` · Scout <b>${st.up.dscout}</b>` : ''} · ${t ? drohnenEinsatz(st).map((n, i) => n ? `${SECTORS[i].name} ${n}` : '').filter(Boolean).join(', ') : 'warten'}`; } else dr.hidden = true;
        // Hinweis in der Mitte
        const pr = $('prompt');
        if (G.inside) { const n = G.bedienung.hinweis(); pr.hidden = !n || (!G.ort && G.interior.airlock.state !== 'idle'); if (n) pr.innerHTML = `<kbd>F</kbd>${esc(n)}${(st.stat.zeiger || 0) < 3 ? '<small>F halten: Mauszeiger</small>' : ''}`;
            if (!G.ort && G.interior.airlock.state !== 'idle') { pr.hidden = false; pr.innerHTML = 'Schleuse arbeitet …'; } }
        else if (G.entering) { pr.hidden = false; pr.innerHTML = 'Schleuse öffnet …'; }
        else if (fly) { const pad = G.flight.landung ? null : G.flight.canLand(); if (G.flight.landung) { pr.hidden = false; pr.innerHTML = 'Landehilfe – Anflug läuft'; } else if (pad) { pr.hidden = false; pr.innerHTML = `<kbd>E</kbd>${G.probe ? 'Probeflug beenden und landen' : G.orte.some(o => o.pad === pad) ? G.orte.find(o => o.pad === pad).texte.landen : `Auf Pad ${pad} landen`} (Landehilfe)`; } else if (G.landung.bereit) { pr.hidden = false; const t = G.landung.text; pr.innerHTML = t ? esc(t) : '<kbd>E</kbd>Hier landen (Landehilfe)'; } else if (bn >= cap) { pr.hidden = false; pr.innerHTML = 'Laderaum voll – ab zur Station'; } else pr.hidden = true; }
        else if (G.flight.canEnter()) { pr.hidden = false; pr.innerHTML = `<kbd>E</kbd>${G.bord.lukeNah() ? 'Durch die Schleuse an Bord' : `In ${esc(G.flight.def.name)} einsteigen`}`; }
        else if (G.station.inGate(G.camera.position) && st.up.gate) { pr.hidden = false; pr.innerHTML = '<kbd>E</kbd>Sprungtor benutzen'; }
        else if (G.akkuLeer()) { pr.hidden = false; pr.innerHTML = `Anzug-Akku leer – <kbd>N</kbd>Notruf (${fmt(G.notrufGebuehr())} ★)`; }
        else if (G.station.atAirlock(G.player.pos)) { pr.hidden = false; pr.innerHTML = '<kbd>E</kbd>Luftschleuse – in die Station'; }
        else if (st.betrieb && sturmPhase(st) !== 'ruhe' && !G.station.imLadefeld(G.player.pos)) { pr.hidden = false; pr.innerHTML = sturmPhase(st) === 'warnung' ? 'Sonnensturm kommt – ab in die Station, ins Schiff oder an Schleuse und Ports' : `Sonnensturm! In Deckung gehen${G.sgenAn ? ' – der Schild-Generator hält einen Teil ab' : ''}`; }
        else if (G.asteroiden.anBoje(G.player.pos) && ak < 1) { pr.hidden = false; pr.innerHTML = 'Boje: Akku und Sauerstoff laden'; }
        else if (st.bag.n >= cap) { pr.hidden = false; pr.innerHTML = 'Rucksack voll – zurück zu den Abgabeports'; }
        else pr.hidden = true;
        // Wrack im Visier: Zustand anzeigen
        const wb = $('wreckbar'), rover = G.rover.faehrt, w = (!G.inside || G.amBoden) && !rover && G.wrecks && G.wrecks.target;
        const repZ = G.tools.cur === 'rep' && G.wrecks && G.wrecks.repZiel;
        const berg = G.flying && G.flight.def && G.flight.def.bergung ? G.bergung.anzeige() : null;
        const bohr = G.flying && !G.flight.landung && G.flight.def && G.flight.def.bohrlaser ? G.bohrlaser.anzeige() : null;
        wb.classList.toggle('bohr', !!bohr); if (bohr) { wb.hidden = false; if (wb._h !== bohr) { wb.innerHTML = bohr; wb._h = bohr; } }
        else if (berg) { wb.hidden = false; const html = `${esc(berg.titel)}<small>${esc(berg.text)}</small>${berg.wert == null ? '' : `<div class="bar"><i style="width:${(berg.wert * 100).toFixed(1)}%;background:var(--acc)"></i></div>`}`; if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else if (repZ && repZ.art === 'schaden') { wb.hidden = false; const sc = repZ.sc, html = `${esc(SCHAEDEN[sc.teil].name)} · Reparatur ${Math.round(sc.rep * 100)} %<div class="bar"><i style="width:${(sc.rep * 100).toFixed(1)}%;background:var(--cyan)"></i></div>`; if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else if (repZ && repZ.art === 'station' && G.state.betrieb) { wb.hidden = false; const z = G.state.betrieb.z, html = `Station · Zustand ${Math.round(z * 100)} %${z >= 1 ? ' · <em>heil</em>' : ''}<div class="bar"><i style="width:${(z * 100).toFixed(1)}%;background:var(--cyan)"></i></div>`; if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else if ((!G.inside || G.amBoden) && !rover && G.bohrer && G.bohrer.sicht && (!w || G.tools.cur === 'bohr')) { wb.hidden = false; const html = this.erzHtml(); if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else if (G.tools.cur === 'harp' && G.harpune && (G.harpune.fest || (w && w.type.riesig))) { wb.hidden = false; const H = G.harpune, a = H.anker, ww = a ? a.w : w, rest = ww.stuecke ? ww.stuecke.length - ww.weg.size : 0;
            const html = a ? `${esc(a.stueck.userData.name || 'Stück')} · Seil ${Math.round(H.spannung * 100)} %<small>Maustaste halten – noch ${rest} ${rest === 1 ? 'Stück' : 'Stücke'} am ${esc(ww.type.name)}</small><div class="bar"><i style="width:${(H.spannung * 100).toFixed(1)}%;background:var(--acc)"></i></div>` : `${esc(ww.type.name)} · noch ${rest} von ${ww.stuecke.length} Stücken · ${fmt(ww.reward * 1.3 / ww.stuecke.length)} ★ je Stück<small>Linksklick: Harpune schießen</small>`;
            if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else if (w && (G.tools.cur === 'laser' || G.tools.cur === 'charge' || G.tools.cur === 'rep' || w.hp < w.max)) { wb.hidden = false; const html = G.tools.cur === 'rep' ? `${esc(w.type.name)} · ${w.repariert ? '<em>repariert – Prämie +50 %</em>' : `Reparatur ${Math.round((w.repProz || 0) * 100)} %`}<div class="bar"><i style="width:${((w.repProz || 0) * 100).toFixed(1)}%;background:var(--cyan)"></i></div>` : `${esc(w.type.name)}${w.panzer ? ' · <em>gepanzert</em>' : ''}${w.repariert ? ' · <em>repariert</em>' : ''} · ${fmt(w.reward)} ★<div class="bar"><i style="width:${Math.max(0, w.hp / w.max * 100)}%"></i></div>`; if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
        else { const F = G.funde, f = (!G.inside || G.amBoden) && !rover && !G.flying && F ? F.aufStrahl(G.camera.position, G.player.dir, 90, 1.5, ['paket', 'seg']).sort((a, b) => a.p.distanceTo(G.camera.position) - b.p.distanceTo(G.camera.position))[0] : null;
            if (f) { wb.hidden = false; const dd = fmt(f.p.distanceTo(G.camera.position)), html = f.art === 'seg' ? `[+] ${f.typ === 'funksat' ? 'Satellitenteil' : 'Wracksegment'} · ${fmt(f.wert * UP.rec.vals[st.up.rec])} ★ · ${dd} m<small>Traktorstrahl (3) oder Kescher (1)${f.drohne ? ' · Greifer unterwegs' : ''}</small>` : `[+] Netzpaket · ${fmt(f.n)} Teile · ${dd} m<small>Saugi (2) oder Traktorstrahl (3)${f.drohne ? ' · Greifer unterwegs' : ''}</small>`; if (wb._h !== html) { wb.innerHTML = html; wb._h = html; } }
            else wb.hidden = true; }
        const cr = $('cross'); cr.className = G.tools.cur === 'vac' ? 'ring' : G.tools.cur === 'beam' ? 'beam' : '';
        this.hotbarCd();
    }
    // Asteroid im Blick: Name, Inhalt (nach dem Scannen) und die Bohrung
    erzHtml() {
        const G = this.G, st = G.state, A = G.asteroiden, B = G.bohrer, h = B.sicht, x = h.x, b = B.ziel || h.b, weit = `${fmt(h.d)} m`;
        const erz = !A.gescannt(x) ? `Nicht gescannt · ${st.up.scan || (G.flying && (G.flight.def.scan || G.flight.def.erzscan)) ? 'Taste F' : 'einen Scanner gibt es bei Werner'}` : A.inhaltText(x, true);
        if (B.ziel) return `${ERZ[b.erz].name} · ${Math.round(B.fort * 100)} %<small>Maustaste halten – ${esc(erz)}</small><div class="bar"><i style="width:${(Math.min(1, B.fort) * 100).toFixed(1)}%;background:var(--acc)"></i></div>`;
        const tip = G.tools.cur === 'bohr' && !G.flying && b && A.steht(b) ? (h.d <= UP.bohr.range[st.up.bohr | 0] ? ` · <em>${ERZ[b.erz].name}</em>, Maustaste halten` : ` · <em>${ERZ[b.erz].name}</em>`) : '';
        return `${A.amBoden ? '' : 'Asteroid '}${esc(x.a.name)} · ${weit}${tip}<small>${esc(erz)}</small>`;
    }
    roverbar() { $('shipbar').innerHTML = `<b>${esc(ROVER.name.toUpperCase())}</b><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>Fahren</span><span><kbd>Umschalt</kbd>Schnell</span><span><kbd>Leertaste</kbd>Handbremse</span><span><kbd>V</kbd>Ansicht</span><span><kbd>F</kbd>Scanner</span><span><kbd>E</kbd>Aussteigen</span><span id="roverkisten"></span>`; const s = $('shipbar'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
    shipbar() { const d = this.G.flight.def; if (!d) return; $('shipbar').innerHTML = `<b>${esc(d.name.toUpperCase())}</b><span><kbd>Linke Maus</kbd>Saugdüse</span>${d.laser ? '<span><kbd>Rechte Maus</kbd>' + (d.bergung ? 'Bergen' : 'Schneidlaser') + '</span>' : ''}${d.bohrlaser ? '<span><kbd>Rechte Maus</kbd>Bohrlaser</span><span><kbd>Mausrad</kbd>Leistung</span>' : ''}<span><kbd>Umschalt</kbd>Boost</span><span><kbd>T</kbd>Reiseflug</span><span><kbd>V</kbd>Ansicht</span>${d.drohnen ? '<span><kbd>G</kbd>Drohnen</span>' : ''}${d.recycler && !this.G.probe ? '<span><kbd>R</kbd>Recycler</span>' : ''}${this.G.probe ? `<span><kbd>E</kbd>am Dock: Probeflug beenden</span>` : ''}${this.G.probe ? '<span hidden>' : `${BORD[d.id] ? '<span><kbd>B</kbd>Aufstehen</span>' : ''}<span>`}<kbd>E</kbd>${d.bohrlaser ? 'Aussteigen' : 'Aussteigen oder landen'}</span><span id="fuel">Tank</span>`; { const s = $('shipbar'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; } this.G.flight.drawDash(true); }
    hotbar() {
        const st = this.G.state, cur = this.G.tools.cur;
const L = TOOLS.filter(t => !t.teil2 || st.betrieb), an = L.find(t => t.id === cur);
        $('hotbar').innerHTML = L.map(t => { const ok = t.need(st); return `<div class="slot${t.id === cur ? ' on' : ''}${ok ? '' : ' locked'}" data-t="${t.id}"><kbd>${t.key}</kbd>${ok ? ICON[t.id] : ICON.lock}<span>${t.name}</span>${t.id === 'charge' && ok ? `<em>${st.charges || 0}</em>` : ''}${t.id === 'nade' ? '<i class="cd"></i>' : ''}</div>`; }).join('') + (an ? `<div class="wz">${an.name}</div>` : '');
    }
    hotbarCd() { const cd = document.querySelector('.slot[data-t="nade"] .cd'); if (cd) cd.style.transform = `scaleY(${Math.max(0, this.G.tools.nadeCool / 5)})`; }
    mission() {
        const st = this.G.state, m = auftragJetzt(st), el = $('h-mission');
        if (!m) { el.innerHTML = '<small>Alle Aufträge erledigt</small><h3>Feierabend? Nie.</h3><p>Das Schrottfeld füllt sich weiter auf. Kowalski hat jeden Tag neue Aufträge.</p>'; return; }
        el.innerHTML = `<small>Auftrag ${st.missionen.length + 1} von ${MISSIONS.length}</small><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p><div class="rw">Belohnung: ${fmt(m.reward)} ★</div>`;
    }
    missionDone() { const el = $('h-mission'); el.classList.remove('done'); void el.offsetWidth; el.classList.add('done'); }
    flash(msg, good) { const d = document.createElement('div'); d.textContent = msg; if (good) d.className = 'good'; $('flash').appendChild(d); setTimeout(() => d.remove(), 2700); while ($('flash').children.length > 3) $('flash').firstChild.remove(); }
    radio(text, who) { const r = $('radio'); r.hidden = false; $('r-text').textContent = text;
        const w = who || { n: 'Kowalski', job: 'Leitstelle', id: 'kowalski' }; $('r-who').textContent = `${w.n} · ${w.job}`; const av = $('r-av'); av.textContent = w.n[0]; av.className = 'r-av v-' + w.id; r.style.animation = 'none'; void r.offsetWidth; r.style.animation = ''; clearTimeout(this.rT); this.rT = setTimeout(() => { r.hidden = true; }, 5200 + text.length * 25); }
    hitFx() { const c = $('cross'); c.classList.add('hit'); clearTimeout(this.hT); this.hT = setTimeout(() => c.classList.remove('hit'), 90); }
    scanFx() { const s = $('scanfx'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); }
    // ---------- Markierungen am Bildschirm ----------
    mark(id, pos, label, sub, cls, color, always) { this.markers.set(id, { pos, label, sub, cls, color, always, seen: true }); }
    drawMarkers() {
        const G = this.G, cam = G.camera, W = innerWidth, H = innerHeight, box = $('markers');
        this.markers.forEach(m => m.seen = false);
        const st = G.state, cp = cam.position, weit = p => G.rahmen.weit(cp, p), planet = G.gfx.planet, daheim = HIER.id === 'depot';   // weite Wege zählen um den Planeten herum
        // Station
        const port = G.station.nearestPort(cp); if (!G.flying && daheim) this.mark('st', port, 'Abgabeport', dist(weit(port)), 'st', st.bag.n >= G.cap() ? '#f87171' : '#4ade80', true);
        if (G.flying && G.station.padPunkt && !G.probe) { const id = G.interior.freiesPad(st.shipSel), q = G.station.padPunkt(id, 10); this.mark('dock', q, daheim ? 'Pad ' + id : 'Depot-01', dist(weit(q)), 'st', '#4ade80', !daheim || weit(q) < 600 || weit(q) > PLANET.flach); }
        else if (G.amBoden) { if (G.boden.weit > 14) this.mark('ship', G.boden.markenPunkt(), G.shipDef(st.shipSel).name, dist(G.boden.weit), 'st', '#fde68a', true); const R = G.rover; if (R.aus && !R.faehrt) { const w = R.abstand(G.boden.pos.x, G.boden.pos.z); if (w > 14) this.mark('rover', R.markenPunkt(new THREE.Vector3()), 'Rover', dist(w), 'st', '#ffa52e', true); } }
        else if (st.shipAt === 'space' && G.flight.id && G.flight.holder.visible) this.mark('ship', G.flight.holder.position, G.flight.def.name, dist(weit(G.flight.holder.position)), 'st', '#67e8f9', true);
        { const e = G.landung.marke; if (e) this.mark('eben', e, 'Ebene Stelle', dist(weit(e)), 'st', '#ffd166', true); }
        if (!G.flying && weit(AIRLOCK) < 250) this.mark('al', AIRLOCK, 'Luftschleuse', dist(weit(AIRLOCK)), 'st', '#facc15', false);
        for (const o of G.orte) { const q = o.markenPunkt(), d = weit(q), probe = o.probe; if (!G.flying && d > 4000 && !G.liefer.ziele.has(o.kennung)) continue; const erz = o === G.raff && G.flying && stueckIn(st.erz.schiff) > 0, edel = o === G.markt && G.flying && st.barren.schiff.platin + st.barren.schiff.helium > 0, liefer = G.liefer.ziele.has(o.kennung); this.mark(o.kennung, q, probe ? probe.dock : liefer ? `${o.name} · Lieferung` : o.name, dist(d), 'st', o.farbe, !!probe || erz || edel || liefer || (G.flying && d < 700)); }   // mit Erz an Bord zeigt die Marke immer zur Raffinerie, mit Platin oder Helium-3 zur Handelsstation, bei einem Lieferauftrag zum nächsten Halt
        if (st.up.gate && daheim) this.mark('gate', GATE_POS, 'Sprungtor', dist(weit(GATE_POS)), 'st', '#a78bfa', weit(GATE_POS) < 400);
        // Zonen des Schrottfelds; am Anfang zeigt die Marke auf den dichten Klumpen am Eingang
        const neu = st.stat.caught < 200; if (daheim) G.world.sectors.forEach((s, i) => { const n = s.def.nest, p = neu && n ? (s.eingang || (s.eingang = s.punkt(-n.vor, 0, 0))) : s.center, d = weit(p); if (d > PLANET.rund) return; if (neu ? i > 0 || d < 12 : s.abstand(cp) < s.def.r * 0.9) return; this.mark('s' + i, p, neu ? 'Schrott' : s.def.name, dist(d), '', '#' + s.def.tint.toString(16).padStart(6, '0'), i === 0 || d < 700); });
        { const A = G.absturz, d = A.weit; if (d > 60 && d < 5000 && (G.flying || G.amBoden)) this.mark('absturz', A.ort, 'Absturzstelle', dist(d), 'st', '#ff7a59', d > 250); }
        { const A = G.posten, d = A.weit, liefer = G.liefer.ziele.has('posten'); if (d > 45 && (G.flying || G.amBoden) && (d < 5000 || liefer)) this.mark('posten', A.ort, liefer ? `${POSTEN.name} · Lieferung` : POSTEN.name, dist(d), 'st', POSTEN.farbe, d > 250 || liefer); }
        // Asteroiden: die Boje des nächsten Felds; nach dem Scannen die Erzvorkommen, die nächsten mit Namen
        { const zone = G.asteroiden.zone(cp), drin = zone >= 0, q = G.asteroiden.felder.map(f => [f, weit(f.B)]).sort((a, b) => a[1] - b[1])[0], p = q[0].B, d = q[1]; if (d > 14 && (G.flying || d < 4500)) this.mark(q[0].F.id, p, drin ? 'Boje' : q[0].F.name, dist(d), 'st', '#ffa52e', !drin && d < 4500); }
        (G.asteroiden.marken || []).filter(b => G.asteroiden.steht(b)).slice(0, 26).forEach((b, k) => { const d = weit(b.mitte); if (d > 4) this.mark('e' + b.x.a.id + '_' + b.k, b.mitte, k < 9 ? ERZ[b.erz].name : '', k < 9 ? dist(d) : '', 'gold', '#' + ERZ[b.erz].farbe.toString(16).padStart(6, '0'), false); });
        // vom Bohrlaser gelöstes Erz, das noch draußen treibt
        G.bohrlaser.lose.slice(0, 24).forEach((q, k) => this.mark('lo' + k, q.p, '', '', 'gold', '#' + ERZ[q.erz].farbe.toString(16).padStart(6, '0'), false));
        // Ziel aus dem Orbi: ersetzt die gewöhnliche Marke desselben Orts
        { const z = G.orbi.zielMarke(); if (z) { const m = this.markers.get(z.statt); if (m) m.seen = false; this.mark('ziel', z.p, `Ziel: ${z.name}`, wegText(weit(z.p)), 'st', '#ffa22e', true); } }
        // Scanner
        (G.scanMarks || []).forEach((m, k) => this.mark('g' + k, m.p, m.star ? 'Signal' : '', m.star ? dist(weit(m.p)) : '', m.star ? 'star' : 'gold', m.star ? '#fde68a' : '#fbbf24', true));
        // Randpfeile liegen auf einem Oval um die Bildmitte, damit sie nie unter den Anzeigen in den Ecken stecken. Im Cockpit nur in der Scheibe, nicht über dem Pult.
        const ck = G.flying && G.flight.view === 'cockpit', hz = this.hz, mx = W / 2, my = H * (ck ? 0.33 : 0.48), rx = W * (ck ? 0.31 : 0.315), ry = H * (ck ? 0.17 : 0.27), belegt = [], unten = H * (ck ? 0.51 : 1) - (ck ? 0 : 125 * hz), rand = 40 * hz;
        const verdeckt = (x, y) => y < rand || y > unten + (ck && Math.abs(x - mx) > W * 0.17 ? H * 0.06 : 0) || x < rand || x > W - rand || ((x < 320 * hz || x > W - 320 * hz) && (y < 230 * hz || y > H - 250 * hz)) || (!ck && Math.abs(x - mx) < 240 * hz && y < 105 * hz);
        const reihe = [...this.markers].map(x => [x[0], x[1], G.rahmen.hier(x[1].pos, _h).distanceToSquared(cp)]).sort((a, b) => a[2] - b[2]);
        for (const [id, m] of reihe) {
            if (!m.seen) { this.markers.delete(id); const el = box.querySelector(`[data-id="${id}"]`); if (el) el.remove(); continue; }
            let el = box.querySelector(`[data-id="${id}"]`); if (!el) { el = document.createElement('div'); el.dataset.id = id; box.appendChild(el); }
            planet.wegweiser(cp, G.rahmen.hier(m.pos, _h), this.v).project(cam); const behind = this.v.z > 1; let x = (this.v.x * 0.5 + 0.5) * W, y = (-this.v.y * 0.5 + 0.5) * H;
            if (behind) { x = W - x; y = H - y; }
            const onScreen = !behind && !verdeckt(x, y);
            if (!onScreen && !m.always) { el.style.display = 'none'; continue; }
            el.style.display = '';
            let cls = 'mk ' + (m.cls || ''), rot = 0;
if (!onScreen) { const dx = x - mx, dy = y - my, s = 1 / Math.max(1e-6, Math.hypot(dx / rx, dy / ry)); x = mx + dx * s; y = my + dy * s; rot = Math.atan2(dy, dx) * 180 / Math.PI + 90; cls += ' edge'; }
            if (m.label) { if (belegt.some(q => Math.abs(q[0] - x) < 78 * hz && Math.abs(q[1] - y) < 42 * hz)) cls += ' eng'; else belegt.push([x, y]); }   // zu dicht: nur das Zeichen, die nähere Marke behält ihren Text
            el.className = cls; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = m.color; el.style.setProperty('--r', rot + 'deg');
            const html = `<i></i>${m.label ? `<span>${esc(m.label)}</span>` : ''}${m.sub ? `<small>${esc(m.sub)}</small>` : ''}`; if (el._h !== html) { el.innerHTML = html; el._h = html; }
        }
    }
    // ---------- Werkstatt ----------
    openShop(tab, vendor) {
        this.vendor = vendor || null; const tabs = this.tabs(); if (tab && tabs.some(t => t[0] === tab)) this.tab = tab; else if (!tabs.some(t => t[0] === this.tab)) this.tab = tabs[0][0];
        $('s-title').textContent = vendor ? vendor.name : 'Werkstatt'; $('s-sub').textContent = vendor ? vendor.job : 'Depot-01';
        $('shop').hidden = false; this.renderShop();
    }
    tabs() { const st = this.G.state, t = this.vendor ? TABS.filter(([id]) => this.vendor.tabs.includes(id)) : TABS; return t.filter(([id]) => !['betrieb', 'ausbau', 'tag'].includes(id) || st.betrieb); }
    // ---------- Teil 2: Stationsbetrieb ----------
    // Kleine Anzeige unten rechts: fünf Werte der Station
    stationBox() {
        const st = this.G.state, b = st.betrieb, el = $('h-station'); if (!el) return; const LF = laufende(st), lief = LF.map(a => `<div class="sw-fracht sw-liefer">${esc(lieferTitel(a))}: ${esc(lieferSchritt(a).text)} · ${uhrzeit(a.rest)}</div>`).join(''); el.hidden = !b && !lief; if (!b) { if (el._h !== lief) { el.innerHTML = lief; el._h = lief; el.classList.remove('alarm'); } return; }
        const s = bilanz(st).saldo, aus = b.ab.length;
        const html = `<div class="sw-kopf"><span>Station</span><em class="${s < 0 ? 'neg' : ''}">${s >= 0 ? '+' : '−'}${fmt(Math.abs(s))} kW${aus ? ` · ${aus} aus` : ''}</em></div>` + WERTE.map(w => {
            const r = Math.max(0, Math.min(1, b[w.id] / w.max(b))), c = r <= 0 ? 'leer' : r < 0.1 ? 'krit' : r < 0.25 ? 'low' : 'gut';
            return `<div class="sw ${c}"><span>${w.kurz}</span><i><b style="width:${(r * 100).toFixed(1)}%"></b></i><em>${esc(w.fmt(b))}</em></div>`; }).join('');
        const ns = (b.schaeden || []).length, sr = stationsStrahlung(st), sg = strahlung(st);
        const sp = sturmPhase(st), stT = b.sturm ? b.sturm.t : 0, tr = this.G.schrott && this.G.schrott.trudler, ta = st.tag && st.tag.liste.find(x => x.status === 'laeuft');
        const t2 = (tr ? `<div class="sw-fracht sw-sturm">Satellit im Anflug – Einschlag in ${uhrzeit(tr.c.distanceTo(new tr.c.constructor()) / Math.max(0.1, tr.vel.length()))}</div>` : '') + (ta ? `<div class="sw-fracht">Auftrag: ${esc(auftragTitel(ta))} · ${uhrzeit(ta.rest)} · ${Math.floor(fortschritt(st, ta) * 100)} %</div>` : '');
        const rz = t2 + (sp !== 'ruhe' ? `<div class="sw-fracht sw-sturm">${sp === 'warnung' ? `Sonnensturm in ${uhrzeit(stT)} – in Deckung!` : `Sonnensturm! Noch ${uhrzeit(stT)}${this.G.sgenAn ? ' · Schild-Generator an' : ''}`}</div>` : '') + (sg > 0 ? `<div class="sw-fracht ${sr > 0 ? 'sw-strahl' : ''}">${sr > 0 ? `Strahlung · Schild ${Math.round(SCHILD_SCHUTZ[stufe(b, 'schild')] * 100)} %` : 'Strahlung · Schild hält alles ab'}</div>` : '') + (ns ? `<div class="sw-fracht sw-schaden">${ns} ${ns === 1 ? 'Schaden' : 'Schäden'} an der Station${stufe(b, 'repdrohne') ? ' · Drohnen reparieren' : ''}</div>` : '');
        const f = b.flug, fz = rz + (f ? `<div class="sw-fracht">${f.phase === 'anflug' ? `Frachter kommt in ${uhrzeit(f.t)}` : f.phase === 'angedockt' ? 'Frachter entlädt auf Pad B1' : 'Frachter legt ab'}</div>` : '');
        const html2 = html + fz + lief;
        if (el._h !== html2) { el.innerHTML = html2; el._h = html2; } el.classList.toggle('alarm', aus > 0 || WERTE.some(w => b[w.id] <= 0));
    }
    // Tagesaufträge (T2-9): drei je Kalendertag, einer läuft gleichzeitig
    tagHtml() {
        const st = this.G.state, t = st.tag; if (!t) return '<p class="bt-leer">Kowalski stellt gerade die Aufträge für heute zusammen …</p>';
        const fehlt = (a, p) => a.art === 'teile' ? `${fmt(Math.round(p * a.ziel))} von ${fmt(a.ziel)} Teilen` : a.art === 'verdienen' ? `${fmt(Math.round(p * a.ziel))} von ${fmt(a.ziel)} ★` : a.art === 'zone' ? `${fmt(Math.round(p * a.ziel))} von ${fmt(a.ziel)} Teilen` : p >= 1 ? 'geborgen' : 'noch nicht geborgen';
        return `<p class="bt-hinweis">Jeden Tag drei neue Aufträge von Kowalski – mit Zeitlimit und Bonus. Einer läuft gleichzeitig; die Uhr läuft nur, solange du spielst.</p><div class="cards bt-tag">${t.liste.map((a, k) => { const p = fortschritt(st, a);
            const status = a.status === 'fertig' ? '<b class="pos">erledigt</b>' : a.status === 'verpasst' ? '<b class="neg">verpasst</b>' : a.status === 'laeuft' ? `<b>läuft</b> – noch ${uhrzeit(a.rest)} · ${fehlt(a, p)}` : `Zeit: ${uhrzeit(a.zeit)} min`;
            return `<div class="card ${a.status}"><div class="ch"><div><h4>${esc(auftragTitel(a))}</h4><small style="color:var(--mut)">Bonus ${fmt(a.lohn)} ★</small></div></div><div class="val">${status}</div>${a.status === 'laeuft' ? `<div class="bar"><i style="width:${(p * 100).toFixed(1)}%"></i></div>` : ''}
                ${a.status === 'offen' ? `<button type="button" class="buy" data-tag="${k}"${t.liste.some(x => x.status === 'laeuft') ? ' disabled' : ''}><span>Annehmen</span><span class="c">${coin}${fmt(a.lohn)}</span></button>` : ''}</div>`; }).join('')}</div>`;
    }
    // T2-3: Station ausbauen – Module mit Stufen
    ausbauHtml() {
        const st = this.G.state, b = st.betrieb;
        const karten = MODULE.map(m => { const s = stufe(b, m.id), n = m.preise.length, voll = s >= n, preis = voll ? 0 : m.preise[s];
            const pips = Array.from({ length: n }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('');
            return `<div class="card bt-modul${voll ? ' voll' : ''}"><div class="ch"><div><h4>${esc(m.name)}</h4><small style="color:var(--mut)">Stufe ${s} von ${n}</small></div><div class="bt-pips">${pips}</div></div>
                <div class="val">${esc(m.wirkung(s))}</div>${voll ? '' : `<p>Nächste Stufe: <b>${esc(m.wirkung(s + 1))}</b></p>`}<p class="bt-info">${esc(m.info)}</p>
                ${voll ? '<div class="max">Voll ausgebaut</div>' : `<button type="button" class="buy" data-modul="${m.id}"${st.credits >= preis ? '' : ' disabled'}><span>Stufe ${s + 1} bauen</span><span class="c">${coin}${fmt(preis)}</span></button>`}</div>`; }).join('');
        return `<p class="note" style="margin-top:0">Jedes Modul ist außen an der Station zu sehen. Hydrokultur-Garten und Maschinenraum liegen hinter dem Lager. Der Stationsantrieb ist nur noch Zierde: Depot-01 bleibt am Mond.</p><div class="cards">${karten}</div>`;
    }
    betriebHtml() {
        const st = this.G.state, b = st.betrieb, bil = bilanz(st), bar = (r, c = '') => `<div class="bar ${c}"><i style="width:${(Math.max(0, Math.min(1, r)) * 100).toFixed(1)}%"></i></div>`;
        const lief = id => { const L = LIEFERUNG.find(x => x.id === id); return `<button type="button" class="buy" data-liefer="${id}"${st.credits >= L.preis ? '' : ' disabled'}><span>${esc(L.name)}${L.id === 'wartung' ? ' (+25 %)' : L.id === 'filter' ? '' : ` +${fmt(L.menge)} ${esc(L.einheit)}`}</span><span class="c">${coin}${fmt(L.preis)}</span></button>`; };
        const zustand = v => !laeuft(st, v.id) ? (b.an[v.id] === false ? '<em class="aus">von dir aus</em>' : '<em class="aus">kein Strom</em>') : '<em class="an">an</em>';
        const strom = `<div class="card bt-strom"><div class="ch"><span class="ic">${ICON.akku || ''}</span><div><h4>Strom</h4><small style="color:var(--mut)">Speicher ${Math.round(b.e / K(b).e * 100)} % · ${fmt(b.e)} von ${fmt(K(b).e)} kWh</small></div></div>${bar(b.e / K(b).e)}
            <div class="val">Erzeugt ${fmt(bil.erzeugt)} kW (Solar ${fmt(solarKw(b))}${stufe(b, 'reaktor') ? ` · Reaktor ${fmt(reaktorKw(b))}` : ''}) · verbraucht ${fmt(bil.verbraucht)} kW · <span class="${bil.saldo < 0 ? 'neg' : 'pos'}">${bil.saldo >= 0 ? '+' : '−'}${fmt(Math.abs(bil.saldo))} kW</span></div>
            <p>${bil.saldo < 0 ? `Der Speicher reicht noch ${dauer(reichweite(st, 'e'))}. Danach wird abgeschaltet: Läden → Werkstatt → Hydrokultur → Drohnen → Recycler.` : 'Die Erzeugung deckt den Verbrauch. Schlechter Zustand senkt die Solarleistung, ohne Treibstoff steht der Reaktor.'}</p>
            <table class="bt-tab">${VERBRAUCHER.filter(v => !v.nurMit || stufe(b, v.nurMit)).map(v => `<tr><td>${esc(v.name)}<small>${esc(v.info)}</small></td><td>${fmt(v.kw(st))} kW</td><td>${zustand(v)}</td><td>${v.fest ? '<small>immer an</small>' : `<button type="button" class="tgl${b.an[v.id] === false ? '' : ' on'}" data-schalt="${v.id}">${b.an[v.id] === false ? 'Einschalten' : 'Ausschalten'}</button>`}</td></tr>`).join('')}</table></div>`;
        const vorrat = (id, titel, rest, extra, knopf) => { const w = WERTE.find(x => x.id === id), r = b[id] / w.max(b);
            return `<div class="card${r < 0.25 ? ' knapp' : ''}"><div class="ch"><div><h4>${titel}</h4><small style="color:var(--mut)">${esc(w.fmt(b))}</small></div></div>${bar(r, r < 0.1 ? 'rot' : r < 0.25 ? 'gelb' : '')}<div class="val">${rest}</div><p>${extra}</p>${knopf}</div>`; };
        const leute = bewohnerDa(b).length;
        const vorraete = `<div class="cards">` +
            vorrat('n', 'Nahrung', `reicht noch ${dauer(reichweite(st, 'n'))}`, `${leute} Bewohner essen ${String(leute * BASIS.portionen).replace('.', ',')} Portionen je Minute, Garten und Hydrokultur liefern ${String(garten(st)).replace('.', ',')}.`, lief('nahrung')) +
            vorrat('w', 'Wasser', `reicht noch ${dauer(reichweite(st, 'w'))}`, `Filter ${Math.round(b.filter * 100)} % – der Recycler gewinnt ${Math.round(rueckgewinnung(b) * 100)} % zurück. Ohne Wasser gibt es an Schleuse und Ports keinen Sauerstoff.`, `<div class="row2">${lief('wasser')}${lief('filter')}</div>`) +
            vorrat('t', 'Treibstoff', `reicht noch ${dauer(reichweite(st, 't'))}`, 'Hält die Station in ihrer Lage. Ist er leer, driftet sie und der Zustand sinkt schneller.', lief('treibstoff')) +
            vorrat('z', 'Zustand', b.z < 0.3 ? 'Recycler zahlt nur 70 %' : `Solarleistung ${Math.round((0.5 + 0.5 * b.z) * 100)} %`, 'Die Station altert. Unter 30 % stockt der Recycler, die Solarflügel liefern weniger.', lief('wartung')) + '</div>';
        const leuteHtml = `<div class="bt-leute">${bewohnerAktiv(b).map(x => { const p = b.bew[x.id], ok = x.ok(b, st);
            return `<div class="bw${p.weg ? ' weg' : ''}"><div><b>${esc(x.name)}</b><small>${esc(x.job)}</small></div><div class="bw-z">${p.weg ? '<em class="aus">ausgezogen</em>' : `${bar(p.z, p.z < 0.25 ? 'rot' : p.z < 0.5 ? 'gelb' : '')}<small>${p.z >= 0.5 ? `zahlt ${BASIS.miete} ★/min` : 'zahlt keine Miete'}</small>`}</div><div class="bw-w ${ok ? 'ok' : ''}">${ok ? '✓' : '✗'} ${esc(x.wunsch)}</div></div>`; }).join('')}</div>`;
        // Lieferungen mit dem Frachter (T2-2)
        const korb = this.korb || (this.korb = {}), f = b.flug, frei = K(b).lager - lagerSumme(b), nk = korbSumme(korb), preis = korbPreis(korb), flugPreis = korbPreis({ x: 1 });
        const status = !f ? `<b class="pos">bereit</b> – Lieferzeit ${uhrzeit(FRACHT.lieferzeit)} min` : f.phase === 'anflug' ? `unterwegs mit ${f.n} ${f.n === 1 ? 'Kiste' : 'Kisten'} – Ankunft in <b>${uhrzeit(f.t)}</b>` : f.phase === 'angedockt' ? '<b>gelandet</b> – entlädt auf Pad B1' : 'legt ab';
        const lieferung = `<div class="card bt-fracht"><div class="ch"><div><h4>${esc(FRACHT.name)}</h4><small style="color:var(--mut)">Frachtlager (Betriebsdeck): ${lagerSumme(b)} von ${K(b).lager} Kisten · der Fracht-Roboter füllt nach, sobald eine Kiste ganz hineinpasst</small></div></div>
            <div class="val">${status}</div>
            <div class="bt-lager">${BESTELLUNG.map(x => `<span style="--k:#${x.farbe.toString(16).padStart(6, '0')}"><i></i>${esc(x.name)} <b>${b.lager[x.id]}</b></span>`).join('')}</div>
            <table class="bt-tab bt-korb">${BESTELLUNG.map(x => `<tr><td>${esc(x.name)}<small>je Kiste ${x.id === 'ersatzteile' ? '+25 % Zustand' : x.id === 'filter' ? 'neue Filter' : `${fmt(x.menge)} ${esc(x.einheit)}`}</small></td><td>${fmt(x.preis)} ★</td><td class="bt-menge"><button type="button" data-korb="${x.id}:-1"${(korb[x.id] | 0) ? '' : ' disabled'}>−</button><b>${korb[x.id] | 0}</b><button type="button" data-korb="${x.id}:1"${f || nk >= frei ? ' disabled' : ''}>+</button></td></tr>`).join('')}</table>
            <button type="button" class="buy" data-bestellen="1"${f || !nk || st.credits < preis ? ' disabled' : ''}><span>${f ? 'Frachter ist unterwegs' : nk ? `${nk} ${nk === 1 ? 'Kiste' : 'Kisten'} bestellen (inkl. ${fmt(flugPreis)} ★ Flug)` : 'Kisten auswählen'}</span><span class="c">${coin}${fmt(preis)}</span></button></div>`;
        const sch = b.schaeden || [], rd = stufe(b, 'repdrohne');
        const wartung = `<div class="card bt-wartung"><div class="ch"><div><h4>${sch.length ? `${sch.length} ${sch.length === 1 ? 'Schaden' : 'Schäden'} an der Station` : 'Keine Schäden'}</h4><small style="color:var(--mut)">Mikrometeoriten schlagen alle 7 bis 13 Minuten ein. ${rd ? `${rd} Reparaturdrohne${rd > 1 ? 'n' : ''} – je Schaden etwa ${Math.round(1 / DROHNE_REP(rd))} s` : 'Reparieren mit dem Reparaturgerät (Taste 7) draußen an der Stelle – oder Reparaturdrohnen bauen'}</small></div></div>
            ${sch.length ? `<table class="bt-tab">${sch.map(x => `<tr><td>${esc(SCHAEDEN[x.teil].name)}<small>${esc(SCHAEDEN[x.teil].wirkung)}</small></td><td style="width:140px">${bar(x.rep)}<small>${Math.round(x.rep * 100)} %${x.drohne ? ' · Drohne' : ''}</small></td></tr>`).join('')}</table>` : ''}</div>`;
        const rs = stufe(b, 'raffinerie'), rf = b.raff || {};
        const raff = rs ? `<div class="card bt-raff"><div class="ch"><div><h4>Schmelzofen · Stufe ${rs}</h4><small style="color:var(--mut)">${Math.round(RAFF.anteil[rs] * 100)} % des abgegebenen Schrotts werden Rohstoff · Rohstoff ${fmt(rf.roh)} ★</small></div>
                <button type="button" class="tgl bt-raff-an${rf.an === false ? '' : ' on'}" data-raff="an">${rf.an === false ? 'Einschalten' : 'Ausschalten'}</button></div>
            <div class="bt-produkte">${RAFF_PRODUKTE.map(id => { const x = BESTELLUNG.find(y => y.id === id); return `<button type="button" class="${rf.produkt === id ? 'on' : ''}" data-raff="${id}"><span style="--k:#${x.farbe.toString(16).padStart(6, '0')}"></span>${esc(x.name)}<small>${fmt(RAFF.kosten[id])} ★ Rohstoff</small></button>`; }).join('')}</div>
            ${bar(rf.fort || 0)}<p>${rf.an === false ? 'Ausgeschaltet – der Schrott wird voll ausgezahlt.' : rf.roh < (RAFF.kosten[rf.produkt] || 0) ? 'Wartet auf Rohstoff – gib Schrott ab.' : lagerSumme(b) >= K(b).lager ? 'Frachtlager voll.' : `Nächste Kiste in ${Math.ceil((1 - (rf.fort || 0)) * RAFF.dauer[rs])} s – sie landet im Frachtlager.`}</p></div>` : '';
        return `${strom}<h3 class="bt-h">Wartung</h3>${wartung}${raff ? `<h3 class="bt-h">Schmelzofen</h3>${raff}` : ''}<h3 class="bt-h">Lieferungen</h3>${lieferung}<h3 class="bt-h">Vorräte · Notlieferung kommt sofort, kostet aber mehr</h3>${vorraete}<h3 class="bt-h">Bewohner im Wohnring · ${leute} von ${K(b).leute}${K(b).leute < BEWOHNER.length ? ' · mehr Kabinen mit dem Wohnmodul' : ''}</h3>${leuteHtml}`;
    }
    renderShop() {
        const G = this.G, st = G.state; $('s-money').textContent = fmt(st.credits);
        const affordable = id => UPGRADES.filter(u => u.tab === id && (!u.req || u.req(st)) && st.up[u.id] < u.vals.length - 1 && st.credits >= u.costs[st.up[u.id]]).length;
        $('s-tabs').innerHTML = this.tabs().map(([id, n]) => { const c = id === 'erfolge' ? 0 : affordable(id); return `<button type="button" data-tab="${id}" class="${this.tab === id ? 'on' : ''}">${n}${c ? `<em>${c}</em>` : ''}</button>`; }).join('');
        const main = $('s-main'), keep = main.scrollTop;
        if (this.tab === 'sektoren') main.innerHTML = this.secHtml();
        else if (this.tab === 'betrieb') main.innerHTML = this.betriebHtml();
        else if (this.tab === 'ausbau') main.innerHTML = this.ausbauHtml();
        else if (this.tab === 'tag') main.innerHTML = this.tagHtml();
        else if (this.tab === 'erfolge') main.innerHTML = this.achHtml();
        else main.innerHTML = `${this.tab === 'automatik' ? this.drohnenHtml() : ''}<div class="cards">${UPGRADES.filter(u => u.tab === this.tab && (!u.req || u.req(st))).map(u => this.card(u)).join('')}${this.tab === 'waffen' ? this.chargeCard() : ''}</div>`;
        main.scrollTop = keep;
    }
    card(u) {
        const st = this.G.state, lv = st.up[u.id], max = lv >= u.vals.length - 1, cost = u.costs[lv], can = !max && st.credits >= cost, levels = u.vals.length - 1;
        const dots = levels <= 12 ? `<div class="lv">${Array.from({ length: levels }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>` : `<div class="lv"><small style="color:var(--mut)">${lv} von ${levels}</small></div>`;
        return `<div class="card${can ? ' can' : ''}${max ? ' max' : ''}"><div class="ch"><span class="ic">${ICON[u.icon] || ''}</span><div><h4>${esc(u.name)}</h4>${dots}</div></div>
            <div class="val">${esc(fmtV(u, u.vals[lv]))}${max ? '' : ` → <span>${esc(fmtV(u, u.vals[lv + 1]))}</span>`}</div><p>${esc(u.desc)}</p>
            <button type="button" class="buy" data-buy="${u.id}"${can ? '' : ' disabled'}>${max ? 'Voll ausgebaut' : `<span>${lv === 0 && u.vals[0] === 0 ? 'Kaufen' : 'Ausbauen'}</span><span class="c">${coin}${fmt(cost)}</span>`}</button></div>`;
    }
    chargeCard() {
        const st = this.G.state, p = CHARGE_PRICE(st), ok = st.up.boom > 0, n = st.charges || 0;
        const b = k => `<button type="button" class="buy" data-charge="${k}"${ok && st.credits >= p * k ? '' : ' disabled'}><span>${k}×</span><span class="c">${coin}${fmt(p * k)}</span></button>`;
        return `<div class="card charge${ok && st.credits >= p ? ' can' : ''}"><div class="ch"><span class="ic">${ICON.charge}</span><div><h4>Sprengladungen kaufen</h4><div class="lv"><small style="color:var(--mut)">im Gepäck: ${n}</small></div></div></div>
            <div class="val">${ok ? `${fmt(UP.boom.vals[st.up.boom])} Schaden je Ladung` : 'Erst die Sprengladung (oben) kaufen'}</div><p>Einzeln nachkaufen. Stärkere Ladungen kosten etwas mehr.</p><div class="row2">${b(1)}${b(5)}${b(20)}</div></div>`;
    }
    // Hank: Sammler auf die Zonen verteilen und Bericht, was alle Drohnen verdient haben
    drohnenHtml() {
        const st = this.G.state, n = st.up.drones | 0; if (!n) return '';
        const W = this.G.world, z = drohnenEinsatz(st), hand = vonHand(st), frei = drohnenFrei(st), b = st.betrieb, rs = b ? stufe(b, 'raffinerie') : 0, netto = rs && b.raff && b.raff.an !== false && laeuft(st, 'raffinerie') ? 1 - RAFF.anteil[rs] : 1, strom = !b || laeuft(st, 'drohnen');
        const proStd = z.map((k, i) => drohnenVerdienst(st, i, k) * netto), summe = proStd.reduce((a, v) => a + v, 0), auto = hand ? drohnenEinsatz({ up: st.up, droneTarget: -1 }).reduce((a, k, i) => a + drohnenVerdienst(st, i, k) * netto, 0) : summe, farbe = d => '#' + d.tint.toString(16).padStart(6, '0');
        const zeilen = SECTORS.map((d, i) => { const reicht = drohnenReicht(st, i), s = W.sectors[i];
            return `<tr class="${reicht ? '' : 'zu'}" style="--c:${farbe(d)}"><td><b class="dz">${esc(d.name)}</b><small>${reicht ? `${Math.round(s.voll * 100)} % voll` : `ab Drohnen-Antrieb Stufe ${d.antrieb}`}</small></td><td>${z[i] ? `≈ ${fmt(proStd[i])} ★/h` : '–'}</td>
                <td class="bt-menge"><button type="button" data-einsatz="${i}:-1" aria-label="Eine Drohne weniger: ${esc(d.name)}"${z[i] ? '' : ' disabled'}>−</button><b>${z[i]}</b><button type="button" data-einsatz="${i}:1" aria-label="Eine Drohne mehr: ${esc(d.name)}"${reicht && frei ? '' : ' disabled'}>+</button></td>
                <td><button type="button" class="tgl" data-einsatz="${i}:alle"${reicht && z[i] < n ? '' : ' disabled'}>Alle hierher</button></td></tr>`; }).join('');
        const rat = !strom ? '<b class="neg">Kein Strom für die Drohnen, sie stehen gerade.</b>' : frei ? `<b class="neg">${frei} ${frei === 1 ? 'Sammler wartet' : 'Sammler warten'} in der Bucht.</b> Teil sie mit + einer Zone zu.` : hand && auto > summe * 1.03 ? `So verteilt, wie Hank es machen würde, wären es etwa ${fmt(auto)} ★ je Stunde.` : hand ? 'Gute Einteilung, besser könnte Hank es auch nicht.' : 'Hank schickt jede Drohne dorthin, wo sie am meisten bringt. Mit − und + teilst du selbst ein.';
        const plan = `<div class="card dr-plan"><div class="ch"><div><h4>Einsatz der Sammler</h4><small style="color:var(--mut)">${n} Sammler · zusammen etwa ${fmt(summe)} ★ je Stunde</small></div><div class="dr-wahl"><button type="button" class="tgl${hand ? '' : ' on'}" data-einsatz="auto">Hank teilt ein</button><button type="button" class="tgl${hand ? ' on' : ''}" data-einsatz="hand">Selbst einteilen</button></div></div>
            <table class="bt-tab">${zeilen}</table><p>${rat} Je mehr Drohnen in einer Zone sammeln, desto weniger bringt jede einzelne.</p></div>`;
        // Bericht
        const B = st.drohnenBuch || sauberBuch(), t = B.tage[0] && B.tage[0].d === heute() ? B.tage[0] : null, sum = x => x ? buchSumme(x) : 0;
        const reihen = [...SECTORS.map((d, i) => [`Sammler ${d.name}`, farbe(d), x => x.z[i]]), ...(st.up.dgreif || B.ges.g ? [['Greifer', '#fdba74', x => x.g]] : []), ...(B.ges.s ? [['Schürfdrohnen', '#a3aab1', x => x.s]] : [])];
        const max = Math.max(1, ...B.tage.map(sum)), tag = d => d === heute() ? 'Heute' : new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
        const bericht = sum(B.ges) ? `<div class="stats dr-zahlen"><div><b>${fmt(sum(t))} ★</b><small>heute verdient</small></div><div><b>${fmt(t ? t.weg : 0)} ★</b><small>davon, während das Spiel zu war</small></div><div><b>${fmt(sum(B.ges))} ★</b><small>verdient seit ${new Date(B.seit + 'T12:00:00').toLocaleDateString('de-DE')}</small></div></div>
            <div class="cards dr-bericht"><div class="card"><h4>Wer hat was verdient?</h4><table class="bt-tab"><tr><th>Drohnen</th><th>heute</th><th>insgesamt</th></tr>${reihen.map(([name, c, w]) => `<tr style="--c:${c}"><td><b class="dz">${esc(name)}</b></td><td>${fmt(t ? w(t) : 0)} ★</td><td>${fmt(w(B.ges))} ★</td></tr>`).join('')}</table></div>
            <div class="card"><h4>Die letzten Tage</h4><div class="dr-tage">${B.tage.map(x => `<span>${tag(x.d)}</span><div class="bar"><i style="width:${(sum(x) / max * 100).toFixed(1)}%"></i></div><b>${fmt(sum(x))} ★</b>`).join('')}</div></div></div>`
            : `<p class="bt-leer">Noch nichts abgeliefert. Sobald die erste Drohne zurück ist, steht hier ihr Verdienst.</p>`;
        return `${plan}<h3 class="bt-h">Bericht: was deine Drohnen verdienen</h3>${bericht}<p class="bt-hinweis">Ist das Spiel zu, sammeln die Sammler halb so schnell weiter, höchstens ${DROHNEN.hoechstens / 3600} Stunden.</p><h3 class="bt-h">Drohnen kaufen und ausbauen</h3>`;
    }
    // Das Schrottfeld bei Kowalski und am Sprungtor: Zonen mit Füllstand, Sprung und Einsatz der Drohnen
    secHtml() {
        const G = this.G, st = G.state, W = G.world, einsatz = drohnenEinsatz(st), A = G.asteroiden;
        const brocken = L => L.reduce((a, x) => a + x.a.vorkommen.reduce((n, v) => n + v.n, 0), 0) || 1, fehlt = L => L.reduce((a, x) => a + A.weg(x).reduce((n, m) => n + (m ? m.toString(2).split('1').length - 1 : 0), 0), 0), HINWEIS = { felddepot: 'Das nächste Feld, gut für den Anfang.', erz: `Ganz in der Nähe von ${G.raff.name}, kurzer Weg zum Schmelzen.`, feldhafen: `Beim ${G.markt.name}.`, fernfeld: 'Das wertvollste Feld. Harte Strahlung, ohne Strahlenschutz hältst du rund zehn Minuten durch. Das Sprungtor reicht nicht so weit, du brauchst ein Schiff.' };
        const erz = A.felder.map(({ F, liste: L }) => { const sorten = ERZE.filter(e => F.gewichte[e.id]).sort((a, b) => F.gewichte[b.id] - F.gewichte[a.id]).map(e => e.name).join(', '); return `<div class="sec" style="--c:#ffa52e"><div class="no">${F.kurz}</div><div><h4>${F.name}</h4><div class="meta">${km(F.id)} vom Depot. ${HINWEIS[F.id]}<br>${sorten} · ${fmt(L.filter(x => A.gescannt(x)).length)} von ${fmt(L.length)} Asteroiden gescannt</div><div class="bar"><i style="width:${(1 - fehlt(L) / brocken(L)) * 100}%"></i></div></div><div class="acts">${st.up.gate && F.tor ? `<button type="button" class="buy" data-jump="${F.id}" style="width:auto"><span>Zur Boje springen</span></button>` : ''}</div></div>`; }).join('');
        const S = st.schmelze, laufen = S.oefen.filter(o => o && !ofenStand(o).fertig).length, da = stueckIn(abholbereit(S)), raff = `<div class="sec" style="--c:#ffb02e"><div class="no">R</div><div><h4>${G.raff.name}</h4><div class="meta">Die Raffinerie, ${km('raffinerie')} vom Depot. Zum Hochofen-Feld sind es von dort nur ${km('erz', 'raffinerie')}. Hier wird aus Erz mehr als doppelt so viel Wert: Barren. In der Halle sitzt Eisenhart Industrie.<br>${laufen ? `${laufen} von ${S.oefen.length} Öfen in Betrieb` : 'Alle Öfen frei'}${da ? ` · ${kistenText(da)} Kisten Barren liegen bereit` : ''}</div></div><div class="acts">${st.up.gate ? '<button type="button" class="buy" data-jump="raff" style="width:auto"><span>Zum Hochofen springen</span></button>' : ''}</div></div>`;
        const L = laufende(st), handel = `<div class="sec" style="--c:${G.markt.farbe}"><div class="no">H</div><div><h4>${G.markt.name}</h4><div class="meta">Die Handelsstation, ${km('handel')} vom Depot, ein altes Handelsschiff mit roten Segeln. Groschen kauft Platin, Helium-3, rohes Erz und Schrott und vergibt Lieferaufträge.${L.map(a => `<br>Lieferung: ${esc(lieferTitel(a))}, ${esc(lieferSchritt(a).text)}`).join('')}</div></div><div class="acts">${st.up.gate ? '<button type="button" class="buy" data-jump="handel" style="width:auto"><span>Zum Silberhafen springen</span></button>' : ''}</div></div>
            <div class="h5">Preise heute</div><div class="card">${preisTabelle()}</div>`;
        return `<p class="note" style="margin-top:0">Das Schrottfeld liegt ${fmt(SECTORS[0].dist - SECTORS[0].r)} bis ${fmt(SECTORS[2].dist + SECTORS[2].r)} m vor der Station und füllt sich laufend auf: Eine leere Zone ist nach rund einer Stunde wieder voll, auch wenn das Spiel zu ist.${st.up.gate ? '' : ' Mit dem <b>Sprungtor</b> (Station) springst du von hier aus direkt hinein.'}${st.up.gate ? ' Das <b>Sprungtor</b> bringt nur dich selbst ans Ziel, dein Schiff bleibt, wo es ist.' : ''}</p>` + SECTORS.map((d, i) => {
            const s = W.sectors[i], c = '#' + d.tint.toString(16).padStart(6, '0'), sterne = (s.sterne || []).filter(x => st.found.includes(x.id)).length, reicht = drohnenReicht(st, i); let acts = '';
            if (st.up.gate) acts += `<button type="button" class="buy" data-jump="${i}" style="width:auto"><span>Hinspringen</span></button>`;
            if (st.up.drones) acts += `<button type="button" class="tgl${einsatz[i] === st.up.drones ? ' on' : ''}" data-einsatz="${i}:alle"${reicht ? '' : ' disabled'}>${einsatz[i] === st.up.drones ? 'Alle Drohnen hier' : reicht ? 'Alle Drohnen hierher' : `Drohnen-Antrieb Stufe ${d.antrieb} nötig`}</button>`;
            const meta = `${esc(d.text)}<br>${fmt(s.left * d.per)} von ${fmt(d.parts)} Teilen da${d.per > 1 ? ` · Klumpen zählen ${d.per}-fach` : ''} · Sternsplitter ${sterne} von ${(s.sterne || []).length}${st.up.drones ? ` · ${einsatz[i]} Sammler im Einsatz` : ''}`;
            return `<div class="sec" style="--c:${c}"><div class="no">${i + 1}</div><div><h4>${esc(d.name)}</h4><div class="meta">${meta}</div><div class="bar"><i style="width:${s.voll * 100}%"></i></div></div><div class="acts">${acts}</div></div>`;
        }).join('') + erz + raff + handel;
    }
    achHtml() {
        const st = this.G.state, erfolge = ACH.filter(a => !a.alt || st.ach.includes(a.id)), hours = st.stat.playMs / 3600000;
        return `<div class="h5">Statistik</div><div class="stats">
            <div><b>${fmt(st.total)}</b><small>Teile gesammelt</small></div><div><b>${fmt(st.stat.earned)} ★</b><small>verdient</small></div>
            <div><b>${fmt(st.stat.caught)}</b><small>selbst gefangen</small></div><div><b>${fmt(st.stat.drone)}</b><small>von Drohnen</small></div>
            <div><b>${fmt(st.stat.gold)}</b><small>Goldbolzen</small></div><div><b>${fmt(st.stat.wrecks || 0)}</b><small>Wracks zerlegt</small></div><div><b>${fmt((st.stat.strom || 0) + (st.stat.treibstoff || 0))} ★</b><small>für Strom und Treibstoff</small></div><div><b>${fmt(st.stat.gebuehren || 0)} ★</b><small>Notruf und Abschleppen</small></div><div><b>${hours < 1 ? Math.round(hours * 60) + ' min' : hours.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' h'}</b><small>gespielt</small></div></div>
            <div class="h5">Sternsplitter (${st.found.length} von 8)</div><div class="stars">${STERNE.flatMap((ids, z) => ids.map(i => `<span class="${st.found.includes(i) ? 'on' : ''}" title="${SECTORS[z].name}">⭐</span>`)).join('')}</div>
            <div class="h5">Erfolge (${st.ach.length} von ${erfolge.length})</div><div class="achs">${erfolge.map(a => `<div class="ach${st.ach.includes(a.id) ? ' on' : ''}"><span class="e">${a.e}</span><div><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div></div>`).join('')}</div>`;
    }
    shopClick(e) {
        const G = this.G, st = G.state, b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.buy) { const u = UP[b.dataset.buy], lv = st.up[u.id], cost = u.costs[lv]; if (lv >= u.vals.length - 1 || st.credits < cost) { G.sound.deny(); return; }
            st.credits -= cost; st.up[u.id]++; G.sound.buy(); G.afterBuy(u.id); this.renderShop(); this.hotbar(); return; }
        if (b.dataset.tag !== undefined) { const grund = annehmen(st, +b.dataset.tag); if (grund) { this.flash(grund); G.sound.deny(); } else { G.sound.buy(); this.ereignis(`Tagesauftrag angenommen: ${auftragTitel(st.tag.liste[+b.dataset.tag])}`, 'ok'); G.save && G.save(); } this.renderShop(); return; }
        if (b.dataset.raff) { const rf = st.betrieb.raff; if (b.dataset.raff === 'an') rf.an = rf.an === false; else rf.produkt = b.dataset.raff; G.sound.tone(800, 0.06, 'square', 0.05, 1, 0); this.renderShop(); return; }
        if (b.dataset.modul) { const m = MODULE.find(x => x.id === b.dataset.modul), grund = baueModul(st, b.dataset.modul); if (grund) { this.flash(grund); G.sound.deny(); } else { G.sound.buy(); this.ereignis(`Ausgebaut: ${m.name} Stufe ${stufe(st.betrieb, m.id)}`, 'ok'); G.save && G.save(); } this.renderShop(); return; }
        if (b.dataset.korb) { const [id, d] = b.dataset.korb.split(':'), k = this.korb || (this.korb = {}); k[id] = Math.max(0, (k[id] | 0) + (+d)); G.sound.tone(700, 0.04, 'square', 0.04, 1, 0); this.renderShop(); return; }
        if (b.dataset.bestellen) { const grund = bestelle(st, this.korb || {}); if (grund) { this.flash(grund); G.sound.deny(); } else { G.sound.buy(); this.ereignis(`Bestellt: ${FRACHT.name} startet – Ankunft in ${uhrzeit(FRACHT.lieferzeit)}`, 'ok'); this.korb = {}; G.save && G.save(); } this.renderShop(); return; }
        if (b.dataset.liefer) { if (kaufe(st, b.dataset.liefer)) { G.sound.buy(); this.ereignis(`Notlieferung: ${LIEFERUNG.find(x => x.id === b.dataset.liefer).name}`, 'ok'); G.save && G.save(); } else G.sound.deny(); this.renderShop(); return; }
        if (b.dataset.schalt) { if (schalte(st, b.dataset.schalt)) G.sound.tone(800, 0.06, 'square', 0.05, 1, 0); this.renderShop(); return; }
        if (b.dataset.einsatz) { const [i, d] = b.dataset.einsatz.split(':'); if (!(d === undefined ? drohnenEinteilen(st, i) : drohnenEinteilen(st, +i, d))) { G.sound.deny(); return; } G.save && G.save(); G.sound.tone(800, 0.06, 'square', 0.05, 1, 0); this.renderShop(); return; }
        if (b.dataset.jump) { G.jump(/^\d+$/.test(b.dataset.jump) ? +b.dataset.jump : b.dataset.jump); return; }
        if (b.dataset.charge) { const k = +b.dataset.charge, c = CHARGE_PRICE(st) * k; if (!st.up.boom || st.credits < c) { G.sound.deny(); return; } st.credits -= c; st.charges = (st.charges || 0) + k; G.sound.buy(); this.renderShop(); this.hotbar(); return; }
    }
}
export { KINDS };
