// Astro räumt auf – Teil 14 (T14-2): der Orbi, Astros Computer am Handgelenk. F1 klappt ihn auf, überall: im Anzug, in der Station, im Schiff. Das Spiel läuft dabei weiter.
// Der Mauszeiger ist gezeichnet (die Maus bleibt gefangen), Klicks gehen an das Element darunter: data-o="tab:… | ziel:… | wahl:… | zeig:… | karte:…".
// Seiten: js/orbi-seiten.js, Karte: js/sternkarte.js und js/daten/karte.js, Arm: js/orbi-arm.js. Das Ziel der Route steht im Spielstand (st.ziel).
import { GEGENDEN, erzText } from './daten/bodenerz.js';
import * as THREE from '../three.module.min.js';
import { tex } from './gfx.js';
import { SEITEN, zielKnopf, schiffWo } from './orbi-seiten.js';
import { Sternkarte } from './sternkarte.js';
import { OrbiArm } from './orbi-arm.js';
import { HIER } from './daten/planet.js';
import { ORTE, richtungInsEchte, wegZwischen } from './daten/orte.js';
import { wegKarte as strecke, ortZu, punktAuf, flug, wegText, flugzeit } from './daten/karte.js';
import { SCHIFF_AUSBAU, ausbauStufe } from './ships.js';
import { ERZ, ERZE, ERZFELD, ERZ_FELDER, FELD_NR } from './daten/erz.js';
import { laufende, schritt } from './daten/lieferung.js';
import { POSTEN } from './daten/posten.js';
import { ofenStand } from './daten/schmelze.js';
import { UP } from './data.js';
import { AIRLOCK, INNEN_DREHUNG } from './station.js';

const fmt = n => Math.floor(n).toLocaleString('de-DE'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NULL = new THREE.Vector3(), HALTEN = 5;                                    // so viele Bildpunkte darf die Maus beim Klick wandern
const TANKEN = [['depot', 'Depot-01'], ['werft', 'Nordstern-Werft'], ['raffinerie', 'Hochofen'], ['handel', 'Silberhafen']];   // hier gibt es Treibstoff
const TEXT = {
    depot: 'Deine Station: Recycler, Hangar, Werkstatt und alle Händler.', werft: 'Biber baut und verkauft Schiffe nach Tieren. Er kauft Barren aus Eisen, Kupfer und Titan.',
    raffinerie: 'Hier wird aus Erz ein Barren. Amboss von Eisenhart Industrie verkauft Schiffe zum Arbeiten.', handel: 'Groschen kauft Platin, Helium-3, rohes Erz und Schrott. An seiner Tafel hängen Lieferaufträge.',
    schrott: 'Drei Zonen voller Schrott und Wracks. Es füllt sich von selbst wieder auf.', felddepot: 'Eisen und Kupfer. Das nächste Feld, gut für den Anfang.', erz: 'Eisen, Kupfer und Titan, dazu wenig Platin. Zum Hochofen ist es nicht weit.',
    feldhafen: 'Viel Titan, dazu Kupfer, Eisen und Platin.', fernfeld: 'Platin, Titan und als einziges Asteroidenfeld Helium-3. Überall harte Strahlung, das Sprungtor reicht nicht hierher. Am besten vorher am Hochofen volltanken.',
    absturz: 'Ein alter Frachter liegt zerbrochen in einem Krater. Neben dem Wrack ist es eben genug zum Landen. Nimm Kescher, Schneidlaser und Sprengladungen mit.',
    posten: 'Hier wohnt Flora, die Gärtnerin. Vor der kleinen Station ist ein Landeplatz. An ihrer Tafel hängen Lieferaufträge, und mit den Lieferungen wächst ihr Gewächshaus.',
    ebene: 'Unter hellem Staub steckt hier Helium-3, dazu Titan und etwas Platin. Landen geht fast überall. Die Messboje in der Mitte lädt Akku und Sauerstoff.',
};

export class Orbi {
    constructor(G) {
        this.G = G; this.offen = false; this.k = 0; this.t = 0; this.seite = 'karte'; this.wahl = null; this.x = this.y = 0; this.druck = null; this.neuT = 0;
        const alt = document.getElementById('orbi'); if (alt) alt.remove(); const el = this.el = document.createElement('section'); el.id = 'orbi'; el.hidden = true; el.setAttribute('aria-label', 'Orbi, Computer am Handgelenk');
        el.innerHTML = `<div class="o-tafel"><header><b class="o-name">ORBI</b><nav>${SEITEN.map((s, i) => `<button type="button" data-o="tab:${s.id}"><kbd>${i + 1}</kbd>${s.name}</button>`).join('')}</nav><div class="o-stand"></div></header><div class="o-seite"></div><footer><span><kbd>F1</kbd>zuklappen</span><span><kbd>1</kbd> bis <kbd>${SEITEN.length}</kbd>Seite wählen</span><span class="o-fkarte"><kbd>Ziehen</kbd>Planet drehen</span><span class="o-fkarte"><kbd>Mausrad</kbd>näher und weiter</span></footer></div><div class="o-zeiger"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2 L4 19 L8.6 14.9 L11.6 21.6 L14.6 20.3 L11.7 13.8 L18 13.4 Z"/></svg></div>`;
        document.body.append(el); this.tafel = el.querySelector('.o-tafel'); this.inhalt = el.querySelector('.o-seite'); this.stand = el.querySelector('.o-stand'); this.zeiger = el.querySelector('.o-zeiger'); this.arm = new OrbiArm();
        const st = G.state; if (st.ziel && !this.orte().some(o => o.id === st.ziel)) st.ziel = null;
    }
    // ---------- Orte, Wege, Ziel ----------
    // Karte und Entfernungen rechnen mit den echten Lagen auf der Kugel (G.rahmen), Marken in der Welt mit dem Platz des Orts (o.wo)
    ich() { const G = this.G, R = G.rahmen; return G.flying || (G.bord.an && G.bord.imAll) ? R.echt(G.flight.holder.position) : G.amBoden ? R.echt(G.player.pos) : G.ort ? R.ortEcht(G.ort.M) : G.inside ? NULL : R.echt(G.player.pos); }
    kurs() { const G = this.G, d = G.flying || (G.bord.an && G.bord.imAll) ? _v.set(0, 0, -1).applyQuaternion(G.flight.holder.quaternion) : G.camera.getWorldDirection(_v); return richtungInsEchte(G.inside && !G.ort && !G.bord.an ? d.applyQuaternion(INNEN_DREHUNG) : d, HIER.id, d); }
    orte() {
        const G = this.G, st = G.state, L = [{ id: 'depot', art: 'station', name: 'Depot-01', farbe: '#2ee6c5', wo: NULL }, ...G.orte.map(o => ({ id: o.kennung, art: 'station', name: o.name, farbe: o.farbe, wo: o.M })),
            { id: 'schrott', art: 'feld', name: 'Schrottfeld', farbe: '#ffc42e', wo: G.world.sectors[1].center }, ...G.asteroiden.felder.map(({ F, B }) => ({ id: F.id, art: 'feld', name: F.name, farbe: '#ffa52e', wo: B })), { id: 'absturz', art: 'stelle', name: 'Absturzstelle', farbe: '#ff7a59', wo: G.absturz.ort }, { id: 'ebene', art: 'stelle', name: 'Helium-Ebene', farbe: '#7fdcff', wo: G.asteroiden.boden.ort }, { id: 'posten', art: 'stelle', name: POSTEN.name, farbe: POSTEN.farbe, wo: G.posten.ort }];
        if (st.shipAt === 'space' && !G.flying && !(G.bord.an && G.bord.imAll) && G.shipDef(st.shipSel) && G.flight.id) L.push({ id: 'schiff', art: 'schiff', name: G.shipDef(st.shipSel).name, farbe: '#67e8f9', wo: G.flight.holder.position });
        if (st.shipAt === 'boden' && G.boden.steht && G.shipDef(st.shipSel)) L.push({ id: 'schiff', art: 'schiff', name: G.shipDef(st.shipSel).name, farbe: '#fde68a', wo: G.boden.M });
        for (const o of L) { o.p = o.wo.echt ? o.wo.clone() : G.rahmen.ortEcht(o.wo); const { lat, lon } = ortZu(o.p); o.fuss = punktAuf({ x: Math.cos(lat) * Math.sin(lon), y: Math.cos(lat) * Math.cos(lon), z: -Math.sin(lat) }, 0); } return L;
    }
    ort(id) { return this.orte().find(o => o.id === id) || null; }
    wegZu(id) { const o = this.ort(id); return o ? strecke(this.ich(), o.p) : 0; }
    get zielId() { return this.G.state.ziel || null; }
    zielSetzen(id) {
        const G = this.G, o = id && this.ort(id); G.state.ziel = o ? o.id : null; this.nah = o ? this.wegZu(id) < this.kreis(o) : false; G.sound.tone(o ? 660 : 420, 0.12, 'sine', 0.08, o ? 1.5 : 0.7, 0.2); if (o) G.ui.flash(`Ziel gesetzt: ${o.name}`, true); this.neu(true); return !!o;
    }
    kreis(o) { return o.art === 'feld' ? 420 : o.art === 'schiff' ? 25 : o.art === 'stelle' ? 120 : 560; }        // so nah gilt das Ziel als erreicht (m); der Reiseflug endet rund 450 bis 500 m vor einer Station
    // Marke in der Welt (js/ui.js): { id, name, p, statt = Marke, die sie ersetzt }
    zielMarke() {
        const G = this.G, id = this.zielId, o = id && this.ort(id); if (!o) return null; const st = G.orte.find(x => x.kennung === id), pad = id === 'depot' && G.flying && G.station.padPunkt && !G.probe;
        return { id, name: o.name, p: st ? st.markenPunkt() : id === 'depot' ? pad ? G.station.padPunkt(G.interior.freiesPad(G.state.shipSel), 10) : AIRLOCK : o.wo, statt: { depot: G.flying ? 'dock' : 'al', schrott: 's1', erz: 'erz', schiff: 'ship' }[id] || id };
    }
    // Wer ankommt, braucht das Ziel nicht mehr. War es schon beim Setzen nah, zählt erst ein neuer Anflug oder das Betreten
    ankunft() {
        const G = this.G, id = this.zielId; if (!id) return; const o = this.ort(id), da = !o || (id === 'depot' ? G.inside && !G.ort && !G.bord.an : G.ort ? G.ort.kennung === id : false), nah = o && !G.inside && this.wegZu(id) < this.kreis(o); if (!nah) this.nah = false;
        if (da || (nah && !this.nah)) { G.state.ziel = null; if (o) G.ui.flash(`Ziel erreicht: ${o.name}`, true); this.neu(true); }
    }
    get flugwerte() { const st = this.G.state, d = this.G.shipDef(st.shipSel); if (!d) return null; const f = a => 1 + SCHIFF_AUSBAU.find(x => x.id === a).faktor * ausbauStufe(st, d.id, a); return { tempo: d.speed, tank: d.tank * f('tank'), spar: d.spar || 0, fuel: (st.shipFuel || {})[d.id] ?? 1 }; }
    // ---------- Auf und zu ----------
    get darf() { const G = this.G; return G.playing && !G.paused && !G.shopOpen && !G.dialogOpen && !G.menuOpen && !G.bauOffen && !G.entering && !(G.werft && G.werft.fahrt); }
    taste() { if (this.offen) this.zu(); else if (this.darf) this.auf(); }
    auf(seite) {
        const G = this.G; if (G.inside) G.bedienung.aus(); G.mouse.l = G.mouse.r = false; this.offen = true; this.druck = null; if (seite) this.seite = seite; this.el.hidden = false; this.x = innerWidth / 2; this.y = innerHeight * 0.45; this.el.style.setProperty('--hz', G.ui.hz.toFixed(3)); document.body.classList.add('orbi');
        if (!this.karte) this.karte = new Sternkarte(G, tex('planet-boden.jpg', false)); G.sound.tone(520, 0.18, 'sine', 0.07, 1.9, 0.25); G.sound.noise(0.12, 2600, 0.04, 'highpass'); G.state.stat.orbi = (G.state.stat.orbi || 0) + 1; G.state.orbiHinweis = 1;
        if (this.zielId) this.wahl = this.zielId; else if (!this.wahl || !this.ort(this.wahl)) this.wahl = this.vorschlag(); void this.tafel.offsetWidth; this.el.classList.add('an'); this.zeigen(); this.karteAuf();
    }
    zu(still = false) { if (!this.offen) return; this.offen = false; this.druck = null; this.el.classList.remove('an'); document.body.classList.remove('orbi'); if (!still) this.G.sound.tone(760, 0.14, 'sine', 0.05, 0.55, 0.2); if (still) { this.k = 0; this.el.hidden = true; } }
    // Karte beim Aufklappen: Astro und das Ziel zusammen im Bild
    karteAuf() { const ich = this.ich(), o = this.ort(this.zielId || this.wahl); this.karte.sofort(ich, 9000); if (o) this.karte.beide(ich, o.p); }
    // Was liegt nahe? Lieferung, fertige Barren, sonst das nächste Asteroidenfeld oder das Depot
    vorschlag() { const st = this.G.state, L = laufende(st); if (L.length) return schritt(L[0]).ort; if (st.schmelze.oefen.some(o => o && ofenStand(o).fertig)) return 'raffinerie'; return this.wegZu('depot') > 2500 ? 'depot' : st.up.bohr ? 'felddepot' : 'schrott'; }
    // ---------- Eingaben ----------
    // true = die Taste gehört dem Orbi. Laufen und Fliegen gehen weiter, Reiseflug (T) und Notruf (N) auch
    tasten(e) {
        const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (n) { const s = SEITEN[n[2] - 1]; if (s && !e.repeat) this.wechseln(s.id); return true; }
        if (['Escape', 'KeyE', 'KeyF'].includes(e.code)) { if (!e.repeat) this.zu(); return true; } return !['KeyT', 'KeyN'].includes(e.code);
    }
    wechseln(id) { if (this.seite === id) return; this.seite = id; this.G.sound.tone(1450, 0.05, 'square', 0.03, 0.8, 0.1); this.zeigen(); }
    maus(dx, dy) { this.x = Math.max(0, Math.min(innerWidth - 2, this.x + dx)); this.y = Math.max(0, Math.min(innerHeight - 2, this.y + dy)); const D = this.druck; if (D) { D.weg += Math.abs(dx) + Math.abs(dy); if (D.karte && D.weg > HALTEN) this.karte.zieh(dx, dy); } this.setzen(); return true; }
    runter(taste = 0) { const u = this.unter(); this.druck = { taste, weg: 0, u, karte: !!u && this.karte.el.contains(u) && !u.closest('[data-o]') }; }
    rauf() { const D = this.druck; this.druck = null; if (!D || D.taste !== 0 || D.weg > HALTEN) return; if (D.karte) { const o = this.karte.treffer(this.x, this.y); if (o) this.waehlen(o.id); return; } const b = D.u && D.u.closest('[data-o]'); if (b) this.tun(b.dataset.o); }
    rad(dy) { const u = this.unter(); if (this.seite === 'karte' && !(u && u.closest('.o-rechts'))) this.karte.zoom(dy > 0 ? 1.28 : 1 / 1.28); else { const s = u && u.closest('.o-rollt, .o-spalten > section') || this.inhalt; s.scrollTop += dy; } }
    unter() { return this.el.hidden ? null : document.elementFromPoint(this.x, this.y); }
    setzen() { this.zeiger.style.transform = `translate(${Math.round(this.x)}px, ${Math.round(this.y)}px)`; const u = this.unter(), b = u && u.closest('[data-o]'); if (this.hell !== b) { if (this.hell) this.hell.classList.remove('unter'); this.hell = b; if (b) b.classList.add('unter'); } this.unterOrt = this.seite === 'karte' && u && this.karte && this.karte.el.contains(u) && !b ? this.karte.treffer(this.x, this.y) : null; if (b && b.dataset.o.startsWith('wahl:')) this.unterOrt = { id: b.dataset.o.slice(5) }; this.zeiger.classList.toggle('an', !!(b || this.unterOrt)); }
    waehlen(id) { this.wahl = id; this.G.sound.tone(980, 0.05, 'sine', 0.05, 1.2, 0.1); const o = this.ort(id); if (o) { if (strecke(this.ich(), o.p) > 300) this.karte.beide(this.ich(), o.p); else this.karte.zu(o.p, 5200); } this.neu(true); }
    tun(was) {
        const [art, wert] = was.split(':'), K = this.karte; if (art !== 'ziel') this.G.sound.tone(1450, 0.05, 'square', 0.03, 0.8, 0.1);
        if (art === 'tab') this.wechseln(wert); else if (art === 'ziel') this.zielSetzen(wert); else if (art === 'wahl') this.waehlen(wert); else if (art === 'zeig') { this.wechseln('karte'); this.waehlen(wert); } else if (art === 'karte') { if (wert === 'ich') K.zu(this.ich(), 5200); else if (wert === 'ganz') K.ganz(); else K.zoom(wert === 'nah' ? 0.6 : 1.66); }
    }
    // ---------- Anzeige ----------
    zeigen() { this.inhalt.dataset.seite = this.seite; this.el.classList.toggle('mitkarte', this.seite === 'karte'); this.el.querySelectorAll('nav [data-o]').forEach(b => b.classList.toggle('an', b.dataset.o === 'tab:' + this.seite)); this.inhalt.scrollTop = 0; this.html = null; this.inhalt.replaceChildren(); if (this.seite === 'karte') { this.rechts = document.createElement('div'); this.rechts.className = 'o-rechts'; if (!this.leiste) { this.leiste = document.createElement('div'); this.leiste.className = 'o-leiste'; this.leiste.innerHTML = '<button type="button" data-o="karte:nah" aria-label="näher">+</button><button type="button" data-o="karte:fern" aria-label="weiter weg">−</button><button type="button" data-o="karte:ich">Zu mir</button><button type="button" data-o="karte:ganz">Ganzer Planet</button>'; this.karte.el.append(this.leiste); } this.inhalt.append(this.karte.el, this.rechts); } this.neu(true); }
    // Texte auffrischen; nur schreiben, was sich geändert hat, damit nichts springt
    neu(sofort) {
        if (!this.offen) return; this.neuT = 0.5; const G = this.G, st = G.state, fly = G.flying, o2 = Math.ceil((st.o2 ?? 1) * 100), e = fly ? Math.round(G.flight.fuel * 100) : Math.ceil(G.akkuAnteil() * 100), w = (n, v) => `<span class="${v < 20 ? 'knapp' : ''}">${n} <b>${v} %</b></span>`, stand = `${w(fly ? 'Tank' : 'Akku', e)}${fly ? '' : w('Sauerstoff', o2)}<span class="o-geld">${fmt(st.credits)} ★</span>`;
        if (this.standAlt !== stand) { this.standAlt = stand; this.stand.innerHTML = stand; } const S = SEITEN.find(s => s.id === this.seite), html = S.html ? S.html(this) : this.rechtsHtml(); if (html === this.html) return; this.html = html; const ziel = S.html ? this.inhalt : this.rechts, rollen = [...ziel.querySelectorAll('.o-rollt, section')].map(x => x.scrollTop); ziel.innerHTML = html; ziel.querySelectorAll('.o-rollt, section').forEach((x, i) => { x.scrollTop = rollen[i] || 0; }); this.hell = null; if (sofort !== 'still') this.setzen();
    }
    rechtsHtml() {
        const L = this.orte().map(o => ({ ...o, weit: strecke(this.ich(), o.p) })).sort((a, b) => a.weit - b.weit), o = L.find(x => x.id === this.wahl) || L[0], G = this.G, st = G.state, F = this.flugwerte, f = F && flug(Math.max(0, o.weit - 100), F), reicht = f && f.tank < F.fuel - 0.03, tanke = f && FELD_NR[o.id] !== undefined && TANKEN.map(([id, name]) => ({ name, tank: flug(wegZwischen(o.id, id) - 100, F).tank })).sort((a, b) => a.tank - b.tank)[0], hier = o.weit < 60, liefer = laufende(st).filter(a => schritt(a).ort === o.id), z = (a, b, art = '') => `<div class="o-fakt ${art}"><span>${a}</span><b>${b}</b></div>`;
        const fakten = [z('Entfernung', hier ? 'du bist hier' : wegText(o.weit))]; if (!hier && o.id !== 'schiff') fakten.push(...(f ? [z('Flugzeit', `rund ${flugzeit(f.sek)}`), z('Treibstoff', reicht ? `${Math.max(1, Math.round(f.tank * 100))} % · Tank reicht` : `${Math.round(f.tank * 100)} % · Tank reicht nicht`, reicht ? 'gut' : 'schlecht'), ...(tanke && reicht ? [((n, ok) => z('Zum Tanken', `${tanke.name}, ${n} % · ${ok ? 'Tank reicht' : 'reicht nicht'}`, ok ? 'gut' : 'schlecht'))(Math.round(tanke.tank * 100), f.tank + tanke.tank < F.fuel - 0.05)] : [])] : [o.weit < 3500 ? z('Flugzeit', `zu Fuß rund ${flugzeit(o.weit / UP.jet.vals[st.up.jet])}`) : z('Hinkommen', o.id === 'werft' ? 'Schiff oder Fähre' : o.id === 'fernfeld' ? 'nur mit dem Schiff' : o.id === 'depot' ? (st.up.gate ? 'Schiff oder Taste H' : 'Schiff') : st.up.gate ? 'Schiff oder Sprungtor' : 'Schiff, später Sprungtor')]));
        if (o.id === 'erz') fakten.push(z('Erze', `<i class="o-erze">${ERZE.map(e => `<i style="background:#${e.farbe.toString(16).padStart(6, '0')}"></i>${e.name}`).join(' ')}</i>`)); if (o.id === 'schrott') fakten.push(z('Gefüllt', `${Math.floor(G.world.sectors.reduce((a, s) => a + s.left * s.def.per, 0) / G.world.sectors.reduce((a, s) => a + s.def.parts, 0) * 100)} %`));
        if (o.id === 'raffinerie') { const n = st.schmelze.oefen.filter(x => x && !ofenStand(x).fertig).length, d = st.schmelze.oefen.filter(x => x && ofenStand(x).fertig).length; fakten.push(z('Öfen', d ? `${d} fertig, abholen!` : n ? `${n} von ${st.schmelze.oefen.length} in Betrieb` : 'alle frei', d ? 'gut' : '')); } if (liefer.length) fakten.push(z('Lieferung', liefer.map(a => esc(schritt(a).text)).join('<br>'), 'gut'));
        return `<div class="o-info" style="--c:${o.farbe}"><h2>${esc(o.name)}</h2><p>${esc(o.id === 'schiff' ? `Dein Schiff. ${schiffWo(this)}.` : TEXT[o.id] || '')}</p>${fakten.join('')}${zielKnopf(this, o.id)}</div><div class="o-orte o-rollt">${L.map(x => `<button type="button" class="o-ort${x.id === o.id ? ' an' : ''}" data-o="wahl:${x.id}" style="--c:${x.farbe}"><i></i><span>${esc(x.name)}${x.id === this.zielId ? '<em>Ziel</em>' : ''}</span><small>${x.weit < 60 ? 'hier' : wegText(x.weit)}</small></button>`).join('')}</div>`;
    }
    // Jedes Bild, auch in der Pause (dann nur der Arm)
    update(dt, laeuft) {
        const G = this.G; this.t += dt; if (laeuft) { this.ankunft(); this.vorstellen(dt); } if (this.offen && (G.shopOpen || G.dialogOpen || G.menuOpen || G.bauOffen || G.entering)) this.zu(true); if (this.offen && G.inside) { G.bedienung.f = -1; }
        this.k = Math.max(0, Math.min(1, this.k + (this.offen ? dt / 0.34 : -dt / 0.22))); if (!this.offen && this.k === 0 && !this.el.hidden) this.el.hidden = true;
        // Drinnen hält Astro nichts in der Hand, der Arm braucht aber die Szene des Werkzeugs
        const m = G.tools.models[G.tools.cur]; if (G.inside && this.k > 0) { m.visible = false; this.versteckt = true; } else if (this.versteckt) { G.tools.models[G.tools.cur].visible = true; this.versteckt = false; }
        if (!this.offen) return; if ((this.neuT -= dt) <= 0) this.neu(); if (this.seite === 'karte') this.karte.update(dt, this.lage());
    }
    // Einmal je Spielstand: Kowalski erzählt vom neuen Gerät
    vorstellen(dt) { const st = this.G.state; if (st.orbiHinweis || this.offen || (this.warten = (this.warten || 0) + dt) < 30) return; st.orbiHinweis = 1; this.G.ui.radio('Neu an deinem Handgelenk: der Orbi. Drück F1, dann siehst du die Sternkarte, deine Aufträge, die Preise und die Öfen.'); }
    lage() {
        const G = this.G; if (!this.steine) { const E = p => G.rahmen.ortEcht(p); this.steine = (G.asteroiden.alle || []).map(x => ({ p: E(x.c), r: x.R })); this.zonen = G.world.sectors.map(s => ({ p: E(s.center), r: s.def.r, farbe: '#ffc42e' })); for (const F of ERZ_FELDER) this.zonen.push({ p: E(new THREE.Vector3(...ORTE[F.id].p)), r: (ERZFELD.fern - ERZFELD.nah) * 0.72, farbe: '#ffa52e' }); }
        return { ich: { p: this.ich(), kurs: this.kurs() }, orte: this.orte(), wahl: this.wahl, ziel: this.zielId, unter: this.unterOrt && this.unterOrt.id, steine: this.steine, zonen: this.zonen, gegenden: this.gegenden || (this.gegenden = GEGENDEN.map(g => { const l = Math.hypot(...g.p); return { p: punktAuf({ x: g.p[0] / l, y: g.p[1] / l, z: g.p[2] / l }, 0), name: g.name, erze: erzText(g) }; })) };
    }
    // Arm in die Szene hängen, mit der gerade gezeichnet wird (js/main.js, kurz vor dem Zeichnen)
    zeichnen(szene, cam) { let e = null; if (szene && this.offen && this.k > 0.5) { const r = this.tafel.getBoundingClientRect(), X = x => x / innerWidth * 2 - 1, y = 1 - (r.bottom - 6) / innerHeight * 2; e = [[X(r.left + 14), y], [X(r.right - 14), y]]; } this.arm.update(this.k, this.t, szene, cam, e); }
}
const _v = new THREE.Vector3();
