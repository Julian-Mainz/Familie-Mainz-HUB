// Astro räumt auf – Hauptprogramm: Start, Spielschleife, Menüs, Verkaufen, Aufträge, Erfolge, Speichern.
import * as THREE from '../three.module.min.js';
import { SAVE_KEY, SECTORS, UP, TOOLS, auftragJetzt, ACH, RADIO, KINDS, TOTAL, VENDORS } from './data.js';
import { World, U_TIME, encodeAlive, decodeAlive } from './world.js';
import { Gfx, MANAGER } from './gfx.js';
import { aussenNachInnen, LANDEPADS } from './daten/station.js';
import { Bord } from './bord.js';
import { Station, SPAWN, PORTS, GATE_POS, AIRLOCK, AIRLOCK_AUS, INNEN_MATRIX, INNEN_DREHUNG, INNEN_WINKEL } from './station.js';
import { Interior } from './interior.js';
import { Wrecks } from './wrecks.js';
import { SHIPS, SCHIFF_AUSBAU, ausbauStufe, setzeEigenesSchiff, haendlerVon } from './ships.js';
import { LACKE, lackDef, lackVon } from './daten/lack.js';
import { LACKWAHL } from './lack.js';
import { Werft } from './werft.js';
import { Raffinerie } from './raffinerie.js';
import { Handelsstation } from './handelsstation.js';
import { Auslieferung } from './auslieferung.js';
import { Werkstatt } from './bau/werkstatt.js';
import { Flight, shipDef } from './shipfly.js';
import { Player } from './player.js';
import { Tools } from './tools.js';
import { Funde } from './funde.js';
import { PREIS, notrufGebuehr, TANK_PREIS, schleppGebuehr } from './wirtschaft.js';
import { Drones } from './drones.js';
import { UI, fmt } from './ui.js';
import { Sound } from './audio.js';
import * as Save from './save.js';
import { pruefe as pruefeVertrag } from './kern/vertrag.js';
import { RAEUME, TUEREN, AUFZUG } from './daten/raeume.js';
import { buche, drohneDazu } from './daten/schrott.js';
import { schritt as betriebSchritt, laeuft, recyclerFaktor, raffinerieAbzweig, sturmAktiv } from './daten/betrieb.js';
import { Frachter } from './frachter.js';
import { PadLeben } from './padleben.js';
import { Wartung } from './wartung.js';
import { Harpune } from './harpune.js';
import { Bergung } from './bergung.js';
import { Bohrlaser } from './bohrlaser.js';
import { Walbord } from './walbord.js';
import { Sonnensturm } from './sturm.js';
import { Bohrer, Schuerfdrohnen } from './bohrer.js';
import { Schrott } from './schrott.js';
import { Schaufunde } from './schaufunde.js';
import { MOND, ALTE_GEBIETE, strahlung } from './daten/gebiete.js';
import { Asteroiden } from './asteroiden.js';
import { Erzladung } from './erzkiste.js';
import { stueckIn, ERZ_FELDER, FELD_NR } from './daten/erz.js';
import { Orbi } from './orbi.js';
import { Rahmen } from './rahmen.js';
import { Bodenort } from './bodenort.js';
import { Landung } from './landung.js';
import { Steine, Staub } from './steine.js';
import { Absturz } from './absturz.js';
import { Posten } from './posten.js';
import { Rover } from './rover.js';
import { Ortlader } from './ortlader.js';
import { HIER } from './daten/planet.js';
import { ORTE, ortBei, wegZwischen } from './daten/orte.js';

const $ = id => document.getElementById(id);
const IS_EXE = /JMainzAstro/.test(navigator.userAgent) || location.protocol === 'app:';
const pick = a => a[Math.floor(Math.random() * a.length)];
window.addEventListener('error', e => showErr(e.message + (e.filename ? `\n${e.filename}:${e.lineno}` : '')));
window.addEventListener('unhandledrejection', e => showErr(String(e.reason && e.reason.stack || e.reason)));
function showErr(m) { const el = $('err'); el.hidden = false; el.textContent = 'Fehler: ' + m; console.error(m); }

// ---------- Konto-Spielstand (nur im Browser/OS, nicht in der Exe) ----------
async function cloudReady() {
    if (IS_EXE || !/^https?:$/.test(location.protocol)) return;
    await new Promise(ok => { const s = document.createElement('script'); s.src = '/js/gamesave.js'; s.onload = ok; s.onerror = ok; document.head.appendChild(s); setTimeout(ok, 4000); });
    if (window.GameSave && GameSave.ready) { try { await GameSave.ready([SAVE_KEY]); } catch (e) { /* offline */ } }
}

// ---------- Spiel ----------
const G = window.ASTRO = {
    settings: Save.loadSettings(), sound: new Sound(), playing: false, paused: true, mouse: { l: false, r: false }, scanMarks: [], scanT: 0, pingT: 0,
    // Stationen in der Außenwelt (js/ort.js); ort = die, auf der Astro gerade ist, probe = laufender Probeflug
    orte: [], get ort() { return this.orte.find(o => o.an) || (this.boden && this.boden.an ? this.boden : null); }, get probe() { const o = this.orte.find(o => o.probe); return o ? o.probe : null; },
    // zu Fuß auf dem Planeten (js/bodenort.js)
    get amBoden() { return !!this.boden && this.boden.an && !this.bord.an; },
    cap() { return UP.bag.vals[this.state.up.bag]; },
    // Anzug-Akku (Energie für Jetpack und Werkzeuge)
    akkuMax() { return UP.akku.vals[this.state.up.akku || 0]; },
    akkuAnteil() { const st = this.state; return st ? Math.max(0, Math.min(1, (st.akku ?? this.akkuMax()) / this.akkuMax())) : 1; },
    akkuLeer() { return (this.state.akku ?? 1) <= 0; },
    strom(menge) { const st = this.state; if (st.akku == null) st.akku = this.akkuMax(); const vorher = st.akku; st.akku = Math.max(0, st.akku - menge);
        if (this.boden && this.boden.an) { if (vorher > 0 && st.akku <= 0) { this.ui.flash('Akku leer, der Jetpack ist aus. Am Schiff lädt er wieder auf'); this.sound.deny(); } } else if (vorher > 0 && st.akku <= 0) { this.ui.flash('Anzug-Akku leer! Taste N: Notruf'); this.sound.deny(); this.radio('akku', 1, 'Kowalski hier: Dein Akku ist leer. Drück N, dann holen wir dich rein – kostet aber.'); }
        else if (vorher >= this.akkuMax() * 0.2 && st.akku < this.akkuMax() * 0.2) { this.ui.flash('Anzug-Akku unter 20 % – zurück zur Station zum Laden'); this.sound.full && this.sound.full(); }
        return st.akku > 0; },
    // Akku laden: Strom kostet Sternmünzen (PREIS.strom je Energie); bis 25 % lädt Kowalski gratis (Grundversorgung). frei = Schiffsstrom.
    laden(menge, frei) {
        const st = this.state, max = this.akkuMax(); if (st.akku == null) st.akku = max; let e = Math.min(menge, max - st.akku); if (e <= 0) return 0;
        if (!frei) { const gratis = Math.max(0, max * PREIS.grundstrom - st.akku), zahl = Math.max(0, e - gratis);
            if (zahl > 0) { const offen = (st.stromOffen || 0) + zahl * PREIS.strom, c = Math.floor(offen);
                if (offen > st.credits) { e = gratis; if (e <= 0) { this.tools && this.tools.hinweis('strom', 'Keine Sternmünzen für Strom – Kowalski lädt nur die Grundversorgung (25 %)', 15000); return 0; } }
                else { st.credits -= c; st.stromOffen = offen - c; st.stat.strom = (st.stat.strom || 0) + c; } } }
        st.akku += e; return e;
    },
    notrufGebuehr() { return notrufGebuehr(this.state.credits); },
};

function setupRenderer() {
    G.gfx = new Gfx($('c'), G.settings);
    G.renderer = G.gfx.renderer; G.scene = G.gfx.scene; G.camera = G.gfx.camera;
}
// Warten, bis alle Texturen geladen sind (höchstens 25 Sekunden)
const texReady = new Promise(res => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; MANAGER.onLoad = fin; MANAGER.onError = url => console.warn('Textur fehlt', url); setTimeout(fin, 25000); });

// Gespeicherten Stand der Zonen übernehmen (welche Teile gerade fehlen)
function sektorenLaden(state) { G.world.sectors.forEach((s, i) => { const sv = state.sec[i]; if (!sv) return; if (sv.b) { s.alive = decodeAlive(sv.b, s.n); s.left = s.alive.reduce((a, b) => a + b, 0); } s.cursor = Math.min(s.n, sv.cur || 0); }); }
// Einmalige Meldung nach der Umwandlung eines Spielstands aus Version 1.66 oder älter
function umzugText(st, drohnen) {
    const u = st.umzug, geld = u.erstattet + u.funde + drohnen, zeile = (t, v) => v ? `<li>${t}: <b>+&nbsp;${fmt(v)}&nbsp;★</b></li>` : '';
    return `<h2>Wir sind umgezogen: ab zum Mond</h2><p>${u.von === 'mond' ? 'Deine Station bleibt jetzt fest am Mond' : `Kowalski hat die Station ${ALTE_GEBIETE[u.von].woher} zum Mond gebracht. Dort bleibt sie jetzt`}. Vor der Tür liegt <b>ein großes Schrottfeld</b> mit Rand, Mitte und Kern. Es füllt sich immer wieder auf.</p>
        <p>Alles, was dir gehört, ist noch da: Sternmünzen, Ausrüstung, Schiffe, Drohnen, Module, Erfolge und deine ${fmt(st.total)} Teile.</p>${geld ? `<ul>${zeile('Stationsantrieb erstattet', u.erstattet)}${zeile('Lose Fundstücke ausgezahlt', u.funde)}${zeile('Deine Drohnen haben weitergearbeitet', drohnen)}</ul>` : ''}<button type="button" class="btn pri" data-act="ok">Weiter</button>`;
}
// Einmalige Meldung beim ersten Start mit 1.80: Die Orte liegen jetzt rund um den Planeten
function weiteText(st, drohnen) {
    const km = (a, b = 'depot') => Math.round(wegZwischen(a, b) / 1000), z = (n, id) => `<li><b>${n}</b>: ${km(id)} km vom Depot</li>`;
    return `<h2>Der Planet ist groß</h2><p>Die Stationen liegen jetzt weit verteilt um den Planeten. Die meisten siehst du erst, wenn du hinfliegst. Dazwischen liegen vier Asteroidenfelder.</p><ul style="margin:0 0 12px">${z(G.werft.name, 'werft')}${z(G.raff.name, 'raffinerie')}${z(G.markt.name, 'handel')}</ul>
        <p>Mit <kbd>F1</kbd> öffnest du den Orbi: Auf der Sternkarte wählst du dein Ziel, im Schiff bringt dich <kbd>T</kbd> im Reiseflug hin. Das Sprungtor bringt nur noch dich selbst ans Ziel, dein Schiff nicht mehr.</p>
        <p>Dir fehlt nichts. ${st.shipAt === 'space' ? 'Dein Schiff wartet beim nächsten Ort.' : ''} Lieferfahrten bringen jetzt mehr Geld.${drohnen ? ` Deine Drohnen haben inzwischen <b>+&nbsp;${fmt(drohnen)}&nbsp;★</b> verdient.` : ''}</p><button type="button" class="btn pri" data-act="ok">Weiter</button>`;
}
function newGame(state) {
    G.state = LACKWAHL.st = state;
    // Zonen: gespeicherten Stand übernehmen
    G.world = new World(G.scene, state, G.settings.quality);
    sektorenLaden(state);
    G.station = new Station(G.scene, G.settings.quality);
    G.player = new Player(G.camera, $('c'), G.settings); G.player.planet = G.gfx.planet; G.rahmen = new Rahmen(G);
    if (state.player) G.rahmen.setze(state.flying && state.shipPos && ORTE[state.shipPos[5]] ? state.shipPos[5] : ortBei(new THREE.Vector3().fromArray(state.player.p)));
    if (state.player) { G.player.pos.fromArray(state.player.p); if (G.station.freistellen(G.player.pos)) state.player.p = G.player.pos.toArray(); G.player.yaw = state.player.yaw; G.player.pitch = state.player.pitch; }
    else { G.player.pos.copy(SPAWN); const to = new THREE.Vector3(SECTORS[0].cx, SECTORS[0].cy, SECTORS[0].cz).sub(SPAWN); G.player.yaw = Math.atan2(-to.x, -to.z); G.player.pitch = -0.05; }
    G.player.update(0, state); setzeEigenesSchiff(state.bau); G.gfx.gebiet && G.gfx.gebiet(MOND);   // Eigenbau vor dem Hangar anmelden
    G.tools = new Tools(G); G.funde = new Funde(G); G.funde.laden(state.funde); G.drones = new Drones(G); G.ui = new UI(G); G.wrecks = new Wrecks(G); G.shipDef = shipDef; G.flight = new Flight(G); G.bergung = new Bergung(G); G.bohrlaser = new Bohrlaser(G); G.walbord = new Walbord(G); G.werkstatt = G.werkstatt || new Werkstatt(G); G.interior = new Interior(G); G.bord = new Bord(G); G.werft = new Werft(G); G.raff = new Raffinerie(G); G.markt = new Handelsstation(G); G.station.orte = G.orte = [G.werft, G.raff, G.markt]; G.steine = new Steine(G); G.staub = new Staub(G); G.absturz = new Absturz(G); G.landung = new Landung(G); G.boden = new Bodenort(G); G.posten = new Posten(G); G.scene.add(G.gfx.planet.gelaende.schattenNetz()); G.lader = new Ortlader(G); G.gfx.verbinden(G.interior.scene, INNEN_MATRIX, { sichtbar: cam => G.station.raeumeSichtbar(cam, G.interior), wechsel: an => { if (!an) G.station.fensterDurch(false); else if (G.inside) G.station.fensterDurch(true, rid => G.interior.raumNah(rid, 40)); } });   /* Teil 3: innen und außen eine Welt */ G.gfx.lichtWahl = (cam, dt) => G.interior.lichterWaehlen(cam, dt);   /* T3-8: Lampen auf die sichtbaren Lichter */ G.frachter = new Frachter(G); if (G.padleben) G.padleben.group.removeFromParent(); G.padleben = new PadLeben(G); G.wartung = new Wartung(G); G.harpune = G.harpune || new Harpune(G); G.sturm = G.sturm || new Sonnensturm(G); G.bohrer = G.bohrer || new Bohrer(G); G.schuerf = G.schuerf || new Schuerfdrohnen(G); G.asteroiden = new Asteroiden(G); G.rover = new Rover(G); G.erzladung = new Erzladung(G); G.liefer = new Auslieferung(G); G.schrott = new Schrott(G); if (G.schaufunde) G.schaufunde.weg(); G.schaufunde = new Schaufunde(G);
    if (state.shipAt === 'hangar' && state.shipPad === undefined) state.shipPad = 'C2';   // Teil 3: alte Stände – das Schiff steht auf Pad C2
    if (state.shipSel && state.shipAt === 'hangar' && state.shipPad && !G.interior.padPasst(state.shipPad, state.shipSel)) state.shipPad = G.interior.freiesPad(state.shipSel);
    if (state.shipSel && state.shipAt === 'hangar') G.interior.setHangarShip(state.shipPad ? state.shipSel : null); else if (state.shipAt === 'space') { if (state.shipPos) { const p = new THREE.Vector3().fromArray(state.shipPos); if (G.station.freistellen(p)) state.shipPos.splice(0, 3, ...p.toArray()); } G.flight.parkFromSave(); }
    G.world.update(G.camera.position, 0); G.drones.sync();
    // Das Feld hat sich inzwischen aufgefüllt, die Drohnen haben weitergearbeitet
    const off = state.lastSave ? G.schrott.nachholen((Date.now() - state.lastSave) / 1000) : null;
    if (off) { const rec = UP.rec.vals[state.up.rec], v = Math.floor(off.value * rec), zonen = off.zonen.map((z, i) => ({ ...z, i, v: Math.floor(z.value * rec) })).filter(z => z.parts); zonen.forEach(z => G.drohnenBuch(z.i, z.v, z.parts, true)); state.credits += v; state.stat.earned += v; state.total += off.parts; state.stat.drone += off.parts;
        G.pendingDialog = `<h2>Willkommen zurück</h2><p>Während du weg warst (${off.sec >= 3600 ? (off.sec / 3600).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Std.' : Math.round(off.sec / 60) + ' Min.'}), haben deine Drohnen <b>${fmt(off.parts)} Teile</b> eingesammelt.</p><p style="margin:0;font-family:var(--head);font-size:26px;color:var(--acc)">+ ${fmt(v)} ★</p>${zonen.length > 1 ? `<ul style="margin:0 0 12px">${zonen.map(z => `<li>${SECTORS[z.i].name}: ${fmt(z.parts)} Teile, <b>+&nbsp;${fmt(z.v)}&nbsp;★</b></li>`).join('')}</ul>` : ''}<button type="button" class="btn pri" data-act="ok">Weiter</button>`; }
    if (state.umzug) G.pendingDialog = umzugText(state, off ? Math.floor(off.value * UP.rec.vals[state.up.rec]) : 0);
    if (state.weite) G.pendingDialog = weiteText(state, off ? Math.floor(off.value * UP.rec.vals[state.up.rec]) : 0);
    { const R = G.rahmen, S = G.world.sectors; R.dazu('depot', G.station.group); R.dazu('depot', () => S.flatMap(s => [s.far, s.near ? s.group : null]), false); R.dazu('depot', () => G.wrecks.list.flatMap(w => w.grund ? [] : [w.mesh]), false); for (const o of G.orte) R.dazu(o.kennung, o.group); for (const q of G.asteroiden.felder) R.dazu(q.F.id, q.gruppe); }
    G.orbi = new Orbi(G);
    G.ui.hotbar(); G.ui.mission(); G.tools.select(state.tool);
    syncSectors();
}
function syncSectors() { G.world.sectors.forEach((s, i) => { if (s.built) G.state.sec[i].done = s.done; }); }
function save() {
    if (!G.state || G.probe || (G.werft && G.werft.fahrt) || (G.flight.landung && G.flight.landung.boden)) return;          // beim Probeflug, in der Fähre und während der Landung auf dem Planeten gilt der letzte Stand
    const st = G.state; syncSectors();
    G.world.sectors.forEach((s, i) => { if (!s.built) return; st.sec[i].b = s.left === s.n ? '' : encodeAlive(s.alive); st.sec[i].cur = s.cursor; st.sec[i].done = s.done; });
    if (!G.inside) st.player = { p: G.player.pos.toArray().map(v => Math.round(v * 100) / 100), yaw: G.player.yaw, pitch: G.player.pitch };
    st.inside = G.ort ? G.ort.save() : G.bord.an ? (G.bord.imAll ? null : G.bord.save()) : G.inside ? G.interior.save() : null; st.flying = !!G.flying || (G.bord.an && G.bord.imAll);   // an Bord im All: beim nächsten Start wieder am Steuer
    if (G.funde) { st.funde = G.funde.speichern(); G.absturz.merken(); } G.rover.merken();
    if (st.shipAt === 'space' && G.flight.id && G.flight.id === st.shipSel && (!G.bord.an || G.bord.imAll)) { st.shipPos = G.flight.lage(); }
    Save.store(st);
}
G.save = save;

// ---------- Ereignisse aus dem Spiel ----------
let radioT = 0;
G.radio = (kind, chance = 1, text) => { if (Math.random() > chance && !text) return; if (!text && performance.now() - radioT < 9000 && kind !== 'star' && kind !== 'unlock') return; radioT = performance.now(); G.sound.radio(); G.ui.radio(text || pick(RADIO[kind])); };
// got Stücke selbst gefangen; sec = Zone (zählt für Aufträge und Erfolge)
G.onCatch = (got, sec) => { G.ui.hitFx(); if (sec) G.state.stat.zone[sec.def.i] += got * sec.def.per; };
// Sternsplitter: nur der Kescher fängt ihn (Saugi und Traktorstrahl wären zu grob)
G.checkStar = (range, kescher) => {
    const cp = G.camera.position, st = G.state;
    G.world.sectors.forEach(s => { if (s.built) s.sterne.forEach(stern => { const i = stern.id; if (st.found.includes(i)) return; const d = cp.distanceTo(stern.p);
        if (d > range + 1 || stern.p.clone().sub(cp).normalize().dot(G.player.dir) < (kescher ? 0.6 : 0.85)) return;
        if (!kescher) { G.tools.hinweis('stern', 'Der Sternsplitter ist zu empfindlich – fang ihn mit dem Kescher (Taste 1)', 6000); return; }
        st.found.push(i); stern.obj.visible = false; const v = 1000 * (i + 1) * (i + 1); st.credits += v; st.stat.earned += v; G.sound.star(); G.ui.flash(`Sternsplitter gefunden! + ${fmt(v)} ★`, true); G.radio('star', 1, st.found.length === 1 ? RADIO.star[0] : RADIO.star[1]); G.scanMarks = G.scanMarks.filter(m => !m.star); }); });
};
G.raffinerie = v => raffinerieAbzweig(G.state, v);     // Teil 2: ein Teil des Schrotts geht als Rohstoff in den Schmelzofen
G.droneDeliver = (parts, value, art) => { const v = G.raffinerie(Math.floor(value * UP.rec.vals[G.state.up.rec])); G.state.credits += v; G.state.stat.earned += v; if (art !== undefined) G.drohnenBuch(art, v, parts); };
G.drohnenBuch = (art, wert, teile = 0, weg = false) => buche(G.state, art, wert, teile, weg);   // für den Bericht bei Hank: art = Zone 0 bis 2, 'greifer' oder 'schuerf'
G.onDroneTake = (s, got) => { const st = G.state; st.total += got * s.def.per; st.stat.drone += got * s.def.per; };
G.sectorDone = s => sectorDone(s);
function sectorDone(s) { if (performance.now() - (G.leerT || -1e9) < 60000) return; G.leerT = performance.now(); G.ui.flash(`${s.def.name}: für den Moment leergeräumt!`, true); G.radio('sector', 1); }
function sell(auto) {
    const st = G.state; if (!st.bag.n) return;
    if (!laeuft(st, 'recycler')) { if (!G.recyclerT || performance.now() - G.recyclerT > 3000) { G.recyclerT = performance.now(); G.ui.flash('Recycler ohne Strom – Abgabe gerade nicht möglich'); G.sound.deny(); } return; }
    const fee = auto ? 1 - PREIS.teleAnteil : 1; let v = Math.floor(st.bag.value * UP.rec.vals[st.up.rec] * fee * recyclerFaktor(st));
    const vRoh = v; v = G.raffinerie(v); if (vRoh > v) G.ui.ereignis && G.ui.ereignis(`Schmelzofen: ${fmt(vRoh - v)} ★ als Rohstoff`, 'ok');
    st.credits += v; st.stat.earned += v; st.stat.sold += st.bag.n;
    G.ui.flash(`${fmt(st.bag.n)} Teile abgegeben: + ${fmt(v)} ★`, true); G.sound.cash(); if (!auto) G.radio('sold', 0.35);
    st.bag.n = 0; st.bag.value = 0; st.bag.parts = 0; st.bag.k = [0, 0, 0, 0, 0, 0]; save();
}
G.teleportBag = () => { sell(true); };
// Erz aus den Kisten am Anzug: der Recycler kauft es roh an, sobald Astro an einem Abgabeport ist
function erzAbgeben() { if (G.erzladung.behalten) { G.tools.hinweis('erzBehalten', 'Dein Erz behältst du: Nyra\'s Hochofen macht daraus Barren, die sind mehr als doppelt so viel wert', 120000); return; } if (laeuft(G.state, 'recycler')) { G.erzladung.verkaufen('depot', 'erz', ['an']); G.radio('sold', 0.35); save(); } else if (!G.recyclerT || performance.now() - G.recyclerT > 3000) { G.recyclerT = performance.now(); G.ui.flash('Recycler ohne Strom – Abgabe gerade nicht möglich'); G.sound.deny(); } }
G.ladungAnBord = () => !!((G.state.cargo && G.state.cargo.n) || (G.state.erz && stueckIn(G.state.erz.schiff)));
// Akku und Sauerstoff: Schleuse, Abgabeports und die Boje am Asteroidenfeld
G.ladefeld = p => G.station.imLadefeld(p) ? 'station' : G.asteroiden && G.asteroiden.anBoje(p) ? 'boje' : null;
G.afterBuy = id => {
    if (id === 'akku') G.state.akku = G.akkuMax();
    if (id === 'dgreif' || id === 'dscout') G.drones.sync();
    if (id === 'drones') { drohneDazu(G.state); G.drones.sync(); if (G.state.up.drones === 1) G.radio('drone', 1, RADIO.drone[0]); }
    if (['vac', 'beam', 'nade'].includes(id) && G.state.up[id] === 1) { G.tools.select(id); G.ui.flash(`Neues Werkzeug: ${TOOLS.find(t => t.id === id).name}`, true); }
    G.ui.hotbar(); check(); save();
};
G.jump = i => {
    const fk = FELD_NR[i]; if (fk !== undefined) { if (!ERZ_FELDER[fk].tor) return; closeShop(true); G.sound.warp(); const A = G.asteroiden, a = A.ankunft(fk); G.player.pos.copy(a.p); G.player.vel.set(0, 0, 0); G.player.yaw = Math.atan2(-a.d.x, -a.d.z); G.player.pitch = 0; G.ui.flash(`Sprung zum ${ERZ_FELDER[fk].name}. Mit H geht es zurück`, true); lock(); return; }
    const o = { raff: G.raff, handel: G.markt }[i]; if (o) { closeShop(true); G.sound.warp(); const { p, blick } = o.ankunft(), d = blick.sub(p).normalize(); G.player.pos.copy(p); G.player.vel.set(0, 0, 0); G.player.yaw = Math.atan2(-d.x, -d.z); G.player.pitch = Math.asin(d.y); G.ui.flash(`Sprung zu ${o.name}. Mit H geht es zurück`, true); lock(); return; }
    const s = G.world.sectors[i]; if (!s) return; closeShop(true); G.sound.warp();
    const dir = s.center.clone().normalize(); G.player.pos.copy(s.center).addScaledVector(dir, -s.def.r * 0.95); G.player.vel.set(0, 0, 0);
    const to = s.center.clone().sub(G.player.pos); G.player.yaw = Math.atan2(-to.x, -to.z); G.player.pitch = 0; G.ui.flash(`Sprung ins Schrottfeld: ${s.def.name}`, true); lock();
};
// Notruf bei leerem Akku: Kowalski holt Astro gegen eine Gebühr in die Station
G.notruf = grund => {
    const st = G.state, luft = grund === 'o2' || grund === 'strahlung'; if (!(G.akkuLeer() || luft) || G.entering || G.inside || G.flying) return false; const fee = G.notrufGebuehr();
    st.credits -= fee; st.stat.notruf = (st.stat.notruf || 0) + 1; st.stat.gebuehren = (st.stat.gebuehren || 0) + fee; G.player.vel.set(0, 0, 0); G.entering = true; G.sound.warp && G.sound.warp(); fade(true);
    G.radio('akku', 1, grund === 'strahlung' ? `Strahlendosis voll! Wir holen dich sofort rein – ${fmt(fee)} ★. Strahlenschutz gibt es bei Werner.` : luft ? `Dein Sauerstoff ist alle! Wir holen dich sofort rein – ${fmt(fee)} ★.` : `Notruf angenommen. Wir ziehen dich rein – ${fmt(fee)} ★ gehen aufs Konto der Station.`);
    setTimeout(() => { G.player.pos.copy(AIRLOCK); enterStation(null); fade(false); G.entering = false; G.ui.flash(`Notruf: in die Station geholt (− ${fmt(fee)} ★), Akku geladen`, true); save(); }, 700);
    return true;
};
// Das Sprungtor bringt nur Astro selbst nach Hause. Mit Schiff und Ladung muss man fliegen
function homeJump() { if (!G.state.up.gate) return; if (G.flying) { G.tools.hinweis('torSchiff', 'Das Sprungtor holt nur dich, nicht dein Schiff. Zum Depot musst du fliegen, mit T im Reiseflug', 8000); G.sound.deny(); return; } G.sound.warp(); G.player.pos.copy(GATE_POS).add(new THREE.Vector3(0, 0, 0).subVectors(new THREE.Vector3(0, 6, 0), GATE_POS).normalize().multiplyScalar(-8)); G.player.vel.set(0, 0, 0); const to = AIRLOCK.clone().sub(G.player.pos); G.player.yaw = Math.atan2(-to.x, -to.z); G.player.pitch = 0; G.ui.flash('Zurück an der Station', true); }

// ---------- Station betreten / verlassen ----------
const DOSIS_ZEIT = 600, STURM_ZEIT = 25, STURM_STROM = 2;   // Sonnensturm: Dosis voll nach 25 s ohne Schild-Generator; der Generator zieht 2 Energie/s   // Sekunden draußen ohne Strahlenschutz, bis die Dosis voll ist (bei Strahlung 1)
const fade = on => $('fade').classList.toggle('on', on);
function startEnter() {
    if (G.entering) return; G.entering = true; G.station.doorWant = 1; G.sound.door(); G.player.vel.set(0, 0, 0);
    setTimeout(() => fade(true), 700); setTimeout(() => { enterStation(null); fade(false); G.station.doorWant = 0; G.entering = false; }, 1250);
}
function enterStation(saved) {
    const st = G.state; G.inside = true; document.body.classList.add('inside'); st.o2 = 1; st.dosis = 0;
    { const vorher = st.credits; G.laden(G.akkuMax()); const k = vorher - st.credits; if (k > 0) setTimeout(() => G.ui.flash(`Anzug-Akku geladen: − ${fmt(k)} ★ Strom`), 1200); }
    G.interior.enter(saved); G.gfx.setInside(G.interior.scene);
    G.mouse.l = G.mouse.r = false; G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0);
    if (!saved) { st.stat.inside = (st.stat.inside || 0) + 1; if (st.stat.inside === 1) setTimeout(() => G.radio('inside', 1, RADIO.inside[0]), 2800); }
    G.ui.hud(1); check(); save();
}
G.exitStation = () => {
    fade(true);
    setTimeout(() => {
        G.inside = false; document.body.classList.remove('inside'); G.gfx.setInside(null);
        const out = AIRLOCK_AUS.clone(); G.player.pos.copy(AIRLOCK).addScaledVector(out, 3); G.player.vel.copy(out).multiplyScalar(2);
        G.player.yaw = Math.atan2(-out.x, -out.z); G.player.pitch = Math.asin(out.y); G.camera.position.copy(G.player.pos);
        G.station.doorOpen = 1; G.station.doorWant = 1; G.sound.door(); setTimeout(() => { G.station.doorWant = 0; }, 1400);
        fade(false); G.tools.select(G.state.tool); save();
    }, 450);
};
// Teil 3 (T3-5): vom Pad-Rand ins All schweben und aus dem All auf einem Pad aufsetzen – beides ohne Schnitt
G.schweben = () => {
    const I = G.interior, st = G.state, P = G.player; if (!G.inside || G.entering) return;
    const auge = new THREE.Vector3(I.pos.x, I.pos.y + 1.65, I.pos.z).applyMatrix4(INNEN_MATRIX), v = new THREE.Vector3(I.vel.x, I.vy, I.vel.z).applyQuaternion(INNEN_DREHUNG);
    I.inside = false; G.inside = false; document.body.classList.remove('inside'); G.gfx.setInside(null);
    P.pos.copy(auge); P.vel.copy(v).multiplyScalar(0.8); P.yaw += INNEN_WINKEL; G.camera.position.copy(P.pos);
    if (G.sound.duesen) G.sound.duesen(); G.tools.select(st.tool); st.stat.schweben = (st.stat.schweben || 0) + 1; if (st.stat.schweben === 1) G.ui.flash('Du schwebst – Anzugdüsen an. Zurück: auf einem Pad aufsetzen oder durch die Luftschleuse.'); save();
};
G.aufPad = (pad, lokal) => {
    const I = G.interior, P = G.player, [x, , z] = aussenNachInnen(lokal.x, lokal.y, lokal.z), v = P.vel.clone().applyQuaternion(INNEN_DREHUNG.clone().invert());
    G.inside = true; document.body.classList.add('inside'); I.betreten(x, z, v.x * 0.5, v.z * 0.5); G.gfx.setInside(I.scene);
    P.yaw -= INNEN_WINKEL; P.vel.set(0, 0, 0); G.mouse.l = G.mouse.r = false; G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0);
    if (G.sound.aufsetzen) G.sound.aufsetzen(); else G.sound.noise(0.12, 300, 0.2); G.ui.flash(`Auf Pad ${pad} aufgesetzt – Schwerkraft an`); G.ui.hud(1); save();
};
G.openVendor = id => {
    const v = VENDORS[id]; if (!v) return; const r = G.interior.robots[id]; if (r) r.talk(1.6);
    if (!['kowalski', 'quartier'].includes(id) && !laeuft(G.state, 'laeden')) { G.ui.flash(`${v.name}: Laden ohne Strom – in der Leitstelle wieder einschalten`); G.sound.deny(); return; }
    if (id !== 'quartier') G.sound.voice(id === 'rumms' ? 0.7 : id === 'luxx' ? 1.3 : id === 'hank' ? 1.1 : 0.9, 4);
    openShop(v.tabs[0], v);
};
G.vendorHello = id => { const v = VENDORS[id]; if (!v || !v.hi.length) return; G.sound.voice(id === 'rumms' ? 0.7 : id === 'luxx' ? 1.3 : id === 'hank' ? 1.1 : 0.9, 6); G.ui.radio(pick(v.hi), { n: v.name, job: v.job.split(' – ')[0], id }); };
function shipButton(S) {
    const st = G.state, own = (st.ships || []).includes(S.id), sel = st.shipSel === S.id;
    if (own && sel) return `<button type="button" class="btn" disabled style="opacity:.6;cursor:default">✓ Dein Schiff – ${st.shipAt === 'hangar' ? (st.shipPad ? 'steht auf Pad ' + st.shipPad : 'eingelagert') : ([...G.orte, G.boden].find(o => o.kennung === st.shipAt) || { texte: { steht: 'draußen' } }).texte.steht}</button>`;
    if (own) return `<button type="button" class="btn" data-shipsel="${S.id}">${G.ort ? G.ort.texte.holen : 'Auf Pad C2 stellen'}${st.shipSel ? ` (statt ${shipDef(st.shipSel).name})` : ''}</button>`;
    const can = st.credits >= S.price;
    return `<button type="button" class="btn${can ? ' pri' : ''}" data-shipbuy="${S.id}"${can ? '' : ' disabled style="opacity:.55;cursor:default"'}>${can ? `Kaufen für ${fmt(S.price)} ★` : `Dir fehlen noch ${fmt(S.price - st.credits)} ★`}</button>`;
}
// Ausbaustufen eines eigenen Schiffs (Tank, Laderaum, Saugdüse) – im Schiffsdialog bei Luxx
function ausbauListe(S) {
    const st = G.state; if (!(st.ships || []).includes(S.id)) return '';
    return `<div class="ship-up"><b style="font-family:var(--head)">Ausbau</b>${SCHIFF_AUSBAU.map(a => { const lv = ausbauStufe(st, S.id, a.id), max = a.preis.length, p = lv < max ? Math.round(S.price * a.preis[lv]) : 0, can = lv < max && st.credits >= p;
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px"><span>${a.name} <small style="color:var(--mut)">${a.wirkung} · Stufe ${lv}/${max}</small></span>${lv >= max ? '<small style="color:var(--ok)">voll ausgebaut</small>' : `<button type="button" class="btn${can ? ' pri' : ''}" data-shipup="${S.id}:${a.id}" style="font-size:14px;padding:6px 10px"${can ? '' : ' disabled'}>${fmt(p)} ★</button>`}</div>`; }).join('')}</div>`;
}
G.buyShipUp = (id, art) => {
    const st = G.state, S = shipDef(id), a = SCHIFF_AUSBAU.find(x => x.id === art); if (!S || !a || !(st.ships || []).includes(id)) return;
    const lv = ausbauStufe(st, id, art); if (lv >= a.preis.length) return; const p = Math.round(S.price * a.preis[lv]); if (st.credits < p) { G.sound.deny(); return; }
    st.credits -= p; st.shipUp = st.shipUp || {}; st.shipUp[id] = { ...(st.shipUp[id] || {}), [art]: lv + 1 }; G.sound.buy(); G.ui.flash(`${S.name}: ${a.name} Stufe ${lv + 1}`, true); G.flight.drawDash(true); save(); G.showShips(SHIPS.indexOf(S));
};
G.takeShip = id => takeShip(id);
G.betretenDepot = () => enterStation(null);   // Fähre zurück: Astro kommt durch die Luftschleuse
G.dialog = html => dialog(html);
G.openWerkstatt = () => { if (!laeuft(G.state, 'werkstatt')) { G.ui.flash('Werkstatt ohne Strom – in der Leitstelle wieder einschalten'); G.sound.deny(); return; } G.werkstatt.oeffnen(); };
function takeShip(id) {
    const st = G.state; if (G.ort) { G.ort.bereitstellen(id); return; } if (G.flight.id && st.shipAt === 'space') { G.flight.setShip(null); }
    if (G.ladungAnBord()) G.flight.sell(true);
    st.shipSel = id; st.shipAt = 'hangar'; st.shipPos = null; st.shipPad = G.interior.freiesPad(id); G.interior.setHangarShip(id, st.shipPad); save();
}
const stationVon = S => G.orte.find(o => o.haendler && o.haendler.id === haendlerVon(S.id));   // Händler auf einer Station draußen (Biber, Amboss), sonst Luxx im Depot
G.buyShip = id => {
    const st = G.state, S = shipDef(id); if (!S || st.credits < S.price || (st.ships || []).includes(id)) { G.sound.deny(); return; }
    st.credits -= S.price; st.ships = [...(st.ships || []), id]; if (LACKE[id]) st.shipLack = { ...(st.shipLack || {}), [id]: G.werft.musterVon(id) }; G.sound.cash(); takeShip(id); check();
    const o = stationVon(S); if (o) { o.rede = 3; setTimeout(() => G.ui.radio(o.haendler.kauf(S), o.wer), 600); G.showShips(SHIPS.indexOf(S)); return; }
    setTimeout(() => G.ui.radio(`Glückwunsch zum ${S.name}! Er steht schon auf Pad ${G.state.shipPad}. Geh raus aufs Pad und steig ein – einlagern und rufen geht an jedem Schiffsterminal.`, { n: 'Hank', job: 'Werft', id: 'hank' }), 600);
    G.showShips(SHIPS.indexOf(S));
};
G.launchShip = () => {
    fade(true); G.sound.warp();
    setTimeout(() => { G.inside = false; document.body.classList.remove('inside'); G.gfx.setInside(null); G.interior.setHangarShip(null); G.flight.camInit = false; G.flight.launch(); fade(false); save(); }, 500);
};
// Teil 3 (T3-6): am Pad einsteigen und senkrecht starten – ohne Schnitt
G.einsteigen = () => {
    const st = G.state, I = G.interior, F = G.flight; if (!st.shipSel || st.shipAt !== 'hangar' || !st.shipPad || I.lift) return;
    const S = I.shipPad, p = new THREE.Vector3(S.x, 0.13, S.z).applyMatrix4(INNEN_MATRIX), yaw = S.gier + INNEN_WINKEL - Math.PI;
    G.inside = false; I.inside = false; document.body.classList.remove('inside'); G.gfx.setInside(null); I.setHangarShip(null);
    F.camInit = false; F.setShip(st.shipSel); F.place(p, yaw, 0); G.player.yaw = yaw; G.player.pitch = 0; G.player.vel.set(0, 5, 0);
    st.shipAt = 'space'; st.shipPad = null; st.stat.shipFlights = (st.stat.shipFlights || 0) + 1; F.board(); G.sound.warp(); save();
};
// Ende des Stegs vor einem Pad (Stationskoordinaten) und Richtung zum Pad
G.stegEnde = pad => { const w = LANDEPADS.find(x => x.id === pad).weg, n = w.length, ax = Math.sign(w[n - 1][0] - w[n - 2][0]), az = Math.sign(w[n - 1][1] - w[n - 2][1]), [x, , z] = aussenNachInnen(w[n - 1][0] - ax * 1.2, 0, w[n - 1][1] - az * 1.2); return [x, z, ax, az]; };
// Landen: mit Landehilfe auf ein freies, passendes Pad (oder abgeschleppt: gleich dort, mit Abblenden)
function landShip(pad = G.flight.canLand(), abgeschleppt = false) {
    { const o = G.orte.find(q => q.pad === pad); if (o) { o.landen(); return; } }
    const st = G.state; pad = pad || G.interior.freiesPad(st.shipSel);
    const fertig = () => { G.walbord.einholen(); const v = G.flight.sell(true), t = G.flight.tanken();
        if (t && t.kosten > 0) setTimeout(() => G.ui.flash(t.voll ? `Vollgetankt: − ${fmt(t.kosten)} ★` : `Nur teilweise getankt (${Math.round(t.stand * 100)} %) – die Kasse ist leer`), 1600);
        else if (t && !t.voll) setTimeout(() => G.ui.flash('Nicht getankt – keine Sternmünzen. Hank schleppt dich notfalls gratis ab.'), 1600);
        G.flying = false; st.flying = false; document.body.classList.remove('flying'); G.flight.holder.visible = false; G.flight.cone.visible = false; G.wrecks.beam(false); G.flight.landung = null;
        st.shipAt = 'hangar'; st.shipPos = null; st.shipPad = pad; G.interior.setHangarShip(st.shipSel, pad);
        // Astro steigt aus und steht am Ende des Stegs vor dem Pad (in begehbaren Schiffen: auf der Brücke)
        const [x, z, ax, az] = G.stegEnde(pad);
        G.inside = true; document.body.classList.add('inside'); G.interior.betreten(x, z); G.gfx.setInside(G.interior.scene); G.player.yaw = Math.atan2(-ax, -az) + Math.PI; G.player.pitch = 0; G.player.vel.set(0, 0, 0);
        if (!abgeschleppt) G.bord.nachLandung(st.shipSel);
        G.mouse.l = G.mouse.r = false; G.tools.select(st.tool); G.ui.flash(`Gelandet auf Pad ${pad}`); save(); };
    if (abgeschleppt) { fade(true); setTimeout(() => { fertig(); fade(false); }, 500); return; }
    const gier = G.interior.padGier(pad, st.shipSel), [px, pz] = G.interior.parkPunkt(pad, st.shipSel);
    const ziel = new THREE.Vector3(px, 0.13, pz).applyMatrix4(INNEN_MATRIX);   // lange Schiffe stehen auf manchen Pads verschoben (PADS.lang)
    G.flight.landehilfe(ziel, gier + INNEN_WINKEL - Math.PI, fertig); G.ui.flash(`Landehilfe: Anflug auf Pad ${pad}`); G.sound.tone(660, 0.15, 'sine', 0.1, 1.2, 0.2);
}
// Lack aussuchen (nur Tierschiffe): vier Farben, im Preis enthalten. Beim eigenen Schiff wird umlackiert, sonst zeigt das Ausstellungsschiff die Farbe
function lackWahl(S) {
    const L = LACKE[S.id]; if (!L) return ''; const own = (G.state.ships || []).includes(S.id), w = lackDef(S.id, own ? lackVon(G.state, S.id) : G.werft.musterVon(S.id));
    return `<div class="ship-lack"><span>Lack: <b>${w.name}</b><small>${own ? 'Umlackieren ist gratis' : 'im Preis enthalten'}</small></span><div>${L.map(l => `<button type="button" data-lack="${S.id}:${l.id}" title="${l.name}" aria-label="Lack ${l.name}" aria-pressed="${l === w}" style="--a:${l.feld[0]};--b:${l.feld[1]}"></button>`).join('')}</div></div>`;
}
G.lackSetzen = (id, lack) => { if ((G.state.ships || []).includes(id)) G.werft.umlackieren(id, lack); else G.werft.musterWaehlen(id, lack); G.showShips(SHIPS.findIndex(x => x.id === id)); };
G.showShips = k => {
    const st = G.state; st.stat.showroom = Math.max(1, st.stat.showroom || 0); const i = k < 0 ? 0 : k, S = SHIPS[i], o = stationVon(S), r = G.interior.robots.luxx; if (o) o.rede = 2; else if (r) r.talk(2);
    dialog(`<div class="ship-dlg"><small style="color:var(--mut)">${o ? o.haendler.titel : 'Luxx · Schiffe'}</small><h2 style="margin:0">${S.name}</h2>
        <div class="ship-tabs">${SHIPS.map((x, j) => haendlerVon(x.id) !== haendlerVon(S.id) ? '' : `<button type="button" class="btn${j === i ? ' pri' : ''}" data-ship="${j}" style="font-size:15px;padding:9px 12px;text-align:center">${x.name.split(' ')[0]}</button>`).join('')}</div>
        <p style="margin:0">${S.text}</p><table>${S.specs.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
        <div class="price">${fmt(S.price)} ★</div><p class="ship-kosten">Volle Tankfüllung ${fmt(TANK_PREIS[S.id])} ★ · Abschleppen ${fmt(schleppGebuehr(S.id))} ★</p>${lackWahl(S)}${shipButton(S)}${ausbauListe(S)}
        <button type="button" class="btn pri" data-act="ok">Weiter ansehen</button></div>`);
    G.sound.voice(o ? o.haendler.stimme : 1.3, 4);
};

// Goldbolzen eines Sektors in Reichweite, nächste zuerst (Bordscanner der Libelle)
function goldNah(s, p, r) { const L = []; for (let i = 0; i < s.n; i++) { if (s.kind[i] !== 4 || !s.alive[i]) continue; const d = (s.pos[i * 3] - p.x) ** 2 + (s.pos[i * 3 + 1] - p.y) ** 2 + (s.pos[i * 3 + 2] - p.z) ** 2; if (d < r * r) L.push([d, i]); } return L.sort((a, b) => a[0] - b[0]).map(q => q[1]); }
G.scannen = () => scan();
// Scanner: Goldbolzen markieren, Sternsplitter „warm/kalt“, Asteroiden durchleuchten (T13-3)
function scan() {
    const st = G.state, bordScan = G.flying && G.flight.def && G.flight.def.scan || 0, range = Math.max(bordScan, UP.scan.vals[st.up.scan]), erzWeit = Math.max(range, G.flying && G.flight.def && G.flight.def.erzscan || 0); if (!erzWeit) { G.ui.flash('Noch kein Scanner – gibt es in der Werkstatt'); G.sound.deny(); return; }
    if (G.scanT > 0) return; G.scanT = 2.5; G.ui.scanFx(); G.sound.ping(false);
    const cp = G.camera.position, marks = [], sec = G.world.sectorAt(cp);
    G.world.sectors.forEach(s => { if (!s.built || !s.grid) return; if (s.abstand(cp) > s.def.r * 1.4 + range) return; const near = bordScan ? goldNah(s, cp, range) : s.sphere(cp, Math.min(range, 60), 4000).filter(i => s.kind[i] === 4); near.slice(0, bordScan ? 40 : 20).forEach(i => marks.push({ p: new THREE.Vector3().fromArray(s.pos, i * 3), t: 8, sec: s, i })); });
    G.world.sectors.forEach(s => { if (s.built) s.sterne.forEach(stern => { if (st.found.includes(stern.id)) return; const d = cp.distanceTo(stern.p); if (d < range) { const fuzz = d * 0.18; const p = stern.p.clone().add(new THREE.Vector3((Math.random() - .5) * fuzz, (Math.random() - .5) * fuzz, (Math.random() - .5) * fuzz)); marks.push({ p, t: 10, star: true }); G.ui.flash(d < 30 ? 'Sternsplitter-Signal: ganz nah!' : 'Sternsplitter-Signal empfangen', true); } }); });
    const erz = G.asteroiden.scan(cp, erzWeit); if (erz) { st.stat.scans = (st.stat.scans || 0) + erz.neu.length; G.scanT = 4; const x = erz.da[0]; G.ui.flash(`${x.a.name}: ${G.asteroiden.inhaltText(x)}${erz.da.length > 1 ? ` · ${erz.da.length - 1} weitere in Reichweite` : ''}`, true); check(); }
    if (!marks.length && !erz) G.ui.flash(G.asteroiden.amBoden ? `Kein Erzfels in Reichweite – der Scanner kommt ${erzWeit} m weit` : G.asteroiden.zone() >= 0 ? `Kein Asteroid in Reichweite – der Scanner kommt ${erzWeit} m weit` : 'Scanner: nichts Besonderes in der Nähe');
    G.scanMarks = marks;
}

// Aufträge und Erfolge
let checkT = 0;
function check() {
    const st = G.state; syncSectors();
    for (let m = auftragJetzt(st); m && m.check(st); m = auftragJetzt(st)) { st.missionen.push(m.id); st.credits += m.reward; st.stat.earned += m.reward; G.ui.flash(`Auftrag erledigt: ${m.t} (+ ${fmt(m.reward)} ★)`, true); G.sound.buy(); G.ui.mission(); G.ui.missionDone(); }
    ACH.forEach(a => { if (!st.ach.includes(a.id) && a.check(st)) { st.ach.push(a.id); G.ui.flash(`Erfolg: ${a.e} ${a.n}`, true); } });
    if (!st.finished && st.total >= TOTAL) { st.finished = true; dialog(`<h2>Eine Million Teile!</h2><p>Mit einem Kescher angefangen. Kowalski ist sprachlos – zum ersten Mal.</p><p>Das Schrottfeld füllt sich weiter auf, hier geht dir die Arbeit nie aus.</p><button type="button" class="btn pri" data-act="ok">Weiter</button>`); }
}

// ---------- Bedienung ----------
const canvas = $('c');
G.lock = () => lock();
function lock() { if (!G.playing) return; const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); }
document.addEventListener('pointerlockchange', () => {
    const on = document.pointerLockElement === canvas; G.player && (G.player.locked = on);
    if (on) { G.paused = false; $('clicktip').hidden = true; ['pause', 'shop', 'settings', 'help'].forEach(id => $(id).hidden = true); }
    else if (G.playing && !G.shopOpen && !G.dialogOpen && !G.menuOpen) { if (G.orbi.offen || (G.inside && G.bedienung.ansicht)) { G.orbi.zu(true); G.bedienung.aus(); G.paused = true; $('clicktip').hidden = false; } else { G.bedienung.aus(); showPause(); } }   // Esc vor einem Bildschirm oder im Orbi: nur zurücktreten, zuklappen
    G.mouse.l = G.mouse.r = false;
});
canvas.addEventListener('mousedown', e => { if (!G.playing) return; if (!G.player.locked) { lock(); return; } if (G.orbi.offen) { G.orbi.runter(e.button); return; } if (G.inside && !(G.amBoden && !G.bedienung.aktiv && !G.rover.faehrt)) { if (e.button === 0 && !G.paused) G.bedienung.klick(); return; } if (e.button === 0) G.mouse.l = true; if (e.button === 2) G.mouse.r = true; });
addEventListener('mouseup', e => { if (G.orbi && G.orbi.offen) G.orbi.rauf(); if (e.button === 0) G.mouse.l = false; if (e.button === 2) G.mouse.r = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (G.playing && G.player.locked && G.orbi.offen) { G.orbi.rad(e.deltaY); return; } if (G.playing && G.player.locked && (!G.inside || (G.amBoden && !G.rover.faehrt))) { if (!G.flying) G.tools.cycle(e.deltaY > 0 ? 1 : -1); else if (!G.paused) G.bohrlaser.rad(e.deltaY); } }, { passive: true });
addEventListener('keydown', e => {
    if (!G.playing) return;
    if (e.code === 'F1') { e.preventDefault(); if (!e.repeat) G.orbi.taste(); return; }   // T14-2: Computer am Handgelenk
    if (G.dialogOpen && ['Escape', 'Enter', 'Space'].includes(e.code)) { $('dialog').hidden = true; G.dialogOpen = false; $('clicktip').hidden = false; return; }   // Meldung immer per Taste schließbar
    if (e.code === 'Escape' && G.shopOpen) { closeShop(); return; }
    if (G.orbi.offen && G.orbi.tasten(e)) return;
    { const n = /^(Digit|Numpad)([1-5])$/.exec(e.code); if (n && G.inside && !G.dialogOpen && !G.paused && G.interior.aufzug.hier()) { G.interior.aufzug.fahren(AUFZUG.decks[n[2] - 1].etage); return; } }
    if (G.paused && !G.shopOpen) return;
    if (e.code === 'KeyE' || (e.code === 'Escape' && G.shopOpen)) {
        if (G.shopOpen) { closeShop(); return; }
        if (G.inside) { if (!e.repeat && !G.rover.taste('KeyE')) G.bedienung.taste(); return; }
        if (G.flying) { if (G.flight.landung) return; const pad = G.flight.canLand(); if (pad) landShip(pad); else if (G.landung.taste()) return; else if (G.probe) { G.ui.flash('Beim Probeflug bleibst du an Bord'); G.sound.deny(); } else if (G.flight.darfRaus()) G.flight.exitEVA(); return; }
        if (G.flight.canEnter()) { if (!G.bord.vonDraussen()) G.flight.enter(); return; }
        if (G.station.inGate(G.camera.position) && G.state.up.gate) { openShop('sektoren', { name: 'Sprungtor', job: 'Orte anspringen', tabs: ['sektoren'] }); return; }
        if (G.station.atAirlock(G.player.pos)) { startEnter(); return; }
        G.ui.flash('Händler gibt es in der Station – rein über die Luftschleuse');
    }
    if (G.inside) { if (G.rover.faehrt) { if (!e.repeat && e.code !== 'KeyE') G.rover.taste(e.code); return; } if (e.code === 'KeyF' && !e.repeat) G.bedienung.fRunter(); else if (G.amBoden) werkzeugTaste(e); return; }   // Teil 8: F tippen oder halten
    if (G.flying) { if (e.code === 'KeyN' && G.flight.fuel <= 0) { G.flight.abschleppen(); landShip(null, true); return; } if (e.code === 'KeyB' && !e.repeat) G.bord.aufstehen(); if (e.code === 'KeyT' && !e.repeat) G.flight.reiseTaste(); if (e.code === 'KeyV') G.flight.toggleView(); if (e.code === 'KeyG' && !e.repeat) G.walbord.drohnenTaste(); if (e.code === 'KeyR' && !e.repeat) G.walbord.recyclerTaste(); if (e.code === 'KeyF') scan(); if (e.code === 'KeyH') homeJump(); return; }
    werkzeugTaste(e);
    if (e.code === 'KeyN' && G.akkuLeer()) { G.notruf(); return; }
    if (e.code === 'KeyF') scan();
    if (e.code === 'KeyH') { if (G.state.up.gate) homeJump(); }
});
function werkzeugTaste(e) { const t = TOOLS.find(x => x.key === e.key); if (!t) return; if (t.need(G.state)) G.tools.select(t.id); else { G.ui.flash(`${t.name} gibt es in der Werkstatt`); G.sound.deny(); } }
function openShop(tab, vendor) { G.orbi.zu(true); G.bedienung.aus(); G.shopOpen = true; G.paused = true; document.exitPointerLock && document.exitPointerLock(); G.ui.openShop(tab, vendor); G.mouse.l = G.mouse.r = false; }
function closeShop(noLock) { G.shopOpen = false; $('shop').hidden = true; save(); if (!noLock) { $('clicktip').hidden = false; lock(); } }
function showPause() { G.orbi.zu(true); G.paused = true; $('pause').hidden = false; save(); }
function dialog(html) { if (G.orbi) G.orbi.zu(true); if (G.bedienung) G.bedienung.aus(); G.dialogOpen = true; G.paused = true; document.exitPointerLock && document.exitPointerLock(); $('d-box').innerHTML = html; $('dialog').hidden = false; }
document.body.addEventListener('click', e => {
    const sb = e.target.closest('[data-ship]'); if (sb) { G.showShips(+sb.dataset.ship); return; }
    const bb = e.target.closest('[data-shipbuy]'); if (bb) { G.buyShip(bb.dataset.shipbuy); return; }
    const wr = e.target.closest('[data-werftruf]'); if (wr) { G.werft.bereitstellen(wr.dataset.werftruf); G.ui.flash(`${shipDef(wr.dataset.werftruf).name} steht auf dem Besucherpad`, true); G.werft.reden(); return; }
    const ru = e.target.closest('[data-ortruf]'); if (ru && G.ort) { G.ort.bereitstellen(ru.dataset.ortruf); G.ui.flash(`${shipDef(ru.dataset.ortruf).name} steht auf dem Landeplatz`, true); G.ort.reden(); return; }
    const ok = e.target.closest('[data-ort]'); if (ok && G.ort) { G.ort.klick(ok.dataset.ort); return; }
    const bu = e.target.closest('[data-shipup]'); if (bu) { const [id, art] = bu.dataset.shipup.split(':'); G.buyShipUp(id, art); return; }
    const bl = e.target.closest('[data-lack]'); if (bl) { G.lackSetzen(...bl.dataset.lack.split(':')); return; }
    const bs = e.target.closest('[data-shipsel]'); if (bs) { takeShip(bs.dataset.shipsel); G.showShips(SHIPS.findIndex(x => x.id === bs.dataset.shipsel)); return; }
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'resume') { $('pause').hidden = true; lock(); }
    if (a === 'close') closeShop();
    if (a === 'settings') { openSettings(); }
    if (a === 'help') { G.menuOpen = true; $('help').hidden = false; }
    if (a === 'back') { $('settings').hidden = true; $('help').hidden = true; G.menuOpen = false; }
    if (a === 'menu') { save(); location.reload(); }
    if (a === 'ok') { $('dialog').hidden = true; G.dialogOpen = false; if (G.playing) { $('clicktip').hidden = false; lock(); } }
    if (a === 'reset') { if (confirmReset()) { Save.wipe(); location.reload(); } }
});
let resetArm = 0;
function confirmReset() { if (Date.now() - resetArm < 4000) return true; resetArm = Date.now(); const b = document.querySelector('[data-act="reset"]'); b.textContent = 'Wirklich löschen? Nochmal klicken'; setTimeout(() => { b.textContent = 'Spielstand löschen'; }, 4000); return false; }
function openSettings() {
    G.menuOpen = true; const s = G.settings, el = $('settings'); el.hidden = false;
    const bind = (id, key, out, f = v => v) => { const i = $('i-' + id); if (i.type === 'checkbox') i.checked = !!s[key]; else i.value = s[key]; const show = () => { if (out) $('o-' + id).textContent = out(s[key]); }; show();
        i.oninput = () => { s[key] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; show(); f(s[key]); Save.storeSettings(s); }; };
    bind('sens', 'sens', v => v.toFixed(2).replace('.', ',')); bind('invert', 'invert'); bind('fov', 'fov', v => v + '°', v => { if (G.gfx) G.gfx.setFov(v); });
    bind('sfx', 'sfx', v => Math.round(v * 100) + ' %', () => G.sound.setVol(s.sfx, s.music)); bind('music', 'music', v => Math.round(v * 100) + ' %', () => G.sound.setVol(s.sfx, s.music));
    bind('quality', 'quality', null, () => { G.ui && G.ui.flash('Grafik ändert sich beim nächsten Start'); }); bind('bob', 'bob');
    if (s.hud == null) s.hud = 1; bind('hud', 'hud', v => Math.round(v * 100) + ' %', () => G.ui && G.ui.groesse()); bind('auto', 'autoAufl'); bind('fps', 'fps', null, v => { $('fps').hidden = !v; });   // T3-8
}

// ---------- Schleife ----------
let last = performance.now(), saveT = 0, menuT = 0;
let fpsT = 0;
function frame(now) {
    requestAnimationFrame(frame);
    const roh = (now - last) / 1000, dt = Math.min(0.1, roh); last = now;
    // T3-8: Auflösung an die Leistung anpassen, Bilder pro Sekunde anzeigen
    if (G.gfx) { const ort = !!G.ort, drau = !!(G.inside && G.interior && G.interior.draussen); G.gfx.imFreien = drau || ort; if (G.sound.raum) G.sound.raum(!G.playing || G.menuOpen ? 'aus' : G.inside ? (drau ? 'anzug' : 'innen') : G.flying ? 'aus' : 'anzug'); }   // T3-8: Licht und Klang drinnen/draußen
    if (G.gfx && G.playing) { G.gfx.anpassen(roh, G.settings.autoAufl !== false); if (G.settings.fps && (fpsT -= roh) <= 0) { fpsT = 0.5; const f = $('fps'); f.hidden = false; f.textContent = `${Math.round(G.gfx.fps || 0)} B/s · ${Math.round(G.gfx.auflProzent())} %`; } }
    if (!G.state) return;
    tick(dt);
    if (G.bauOffen) { G.werkstatt.render(dt); return; }   // Werkstatt: eigene Ansicht statt der Station
    if (G.lader.wartet) return;                            // T14-5: Der Ort kommt gerade erst auf die Grafikkarte, so lange liegt „ortladen“ über dem Bild
    G.gfx.nahGrenze(!G.playing || G.flying || G.bord.an ? 1 : G.inside ? 0.1 : 0.2);
    G.gfx.update(dt, U_TIME.value); if (G.playing) G.tools.render(G.renderer, G.camera.aspect, G.camera.fov);
    const cock = G.flying && G.flight.view === 'cockpit', bord = G.bord.an, vm = bord ? 'bord' : cock ? 'cockpit' : 'tools';
    if (G._vm !== vm) { G._vm = vm; if (bord) G.gfx.setViewModel(G.flight.cs, G.bord.cam); else if (cock) G.gfx.setViewModel(G.flight.cs, G.flight.cc); else G.gfx.setViewModel(G.tools.vs, G.tools.vc); }
    const arm = G.playing && G.orbi.k > 0 && (bord || cock || !G.flying); G.orbi.zeichnen(arm ? G.gfx.vmScene : null, G.gfx.vmCam);   // Außenansicht im Schiff: nur die Anzeige, kein Arm
    G.gfx.showViewModel(G.playing && (bord || arm || (G.amBoden && !G.rover.faehrt) || (!G.inside && (!G.flying || cock))));
    G.rahmen.zeigen(G.gfx.weltCam.position); G.gfx.render(); G.rahmen.zurueck();   // T14-3: Orte aus der Nachbarwelt stehen nur fürs Bild an ihrer Stelle am Himmel
    if (G.playing) { G.ui.hud(dt); if (!G.inside || G.amBoden) G.ui.drawMarkers(); }
}
// Spiellogik (ohne Zeichnen) – auch zum Testen in festen Schritten aufrufbar: ASTRO.step(sekunden)
// Teil 2: Stationsbetrieb – Werte fortschreiben, Meldungen in Ereignisliste und Funk
G.laeuft = id => laeuft(G.state, id);
function droneUpd(dt) { if (laeuft(G.state, 'drohnen')) G.drones.update(dt); }
function betriebTick(dt) {
    const ev = betriebSchritt(G.state, dt);
    if (!ev.length) return;
    for (const e of ev) { G.ui.ereignis(e.text, e.art === 'warn' ? 'warn' : e.art === 'ok' ? 'ok' : 'port'); if (e.funk) G.radio('betrieb', 1, e.funk); if (e.art === 'warn') G.sound.deny(); }
    if (ev.some(e => e.art === 'start')) save();
    if (ev.some(e => e.sturm === 'warnung')) [0, 450, 900].forEach(t => setTimeout(() => G.sound.tone(880, 0.28, 'square', 0.07, 0.9, 0.1), t));
    if (ev.some(e => e.sturm === 'sturm')) { if (!G.inside) G.shake = Math.max(G.shake || 0, 0.8); G.sound.boom && G.sound.boom(true); save(); }
    if (G.shopOpen) G.ui.renderShop();
}
const DAHEIM = new THREE.Vector3(), _ort = new THREE.Vector3();
// T14-3: In welcher Welt sind wir? Im Flug wechselt sie das Schiff selbst (js/shipfly.js), sonst gilt der Ort, an dem Astro ist
function weltWahl(folgen) {
    if (G.flying) return; const imAll = G.playing && G.bord.an && G.bord.imAll; if (imAll) { if (folgen) G.gfx.planet.folge(G.flight.holder.position); return; }
    G.rahmen.zuFuss(!G.playing ? DAHEIM : G.ort && !G.werft.fahrt ? G.ort.M : G.inside && !G.ort ? DAHEIM : G.player.pos); if (folgen) G.gfx.planet.folge(_ort.set(HIER.ort.x, 0, HIER.ort.z));
}
function tick(dt) {
    weltWahl(false);
    if (!G.inside && G.bedienung.k + G.bedienung.f > -1) G.bedienung.aus();
    U_TIME.value += dt;
    const st = G.state, run = G.playing && !G.paused;
    if (run && G.inside) {
        st.stat.playMs += dt * 1000; G.interior.update(dt); if (G.bord.an && G.bord.imAll) { G.wrecks.update(dt, false, ''); G.funde.update(dt); } droneUpd(dt);
        if (G.inside) { const vorher = st.o2 ?? 1; if (G.interior.draussen) { st.o2 = Math.max(0, vorher - dt / 1200); if (vorher >= 0.2 && st.o2 < 0.2) G.ui.flash('Sauerstoff unter 20 % – zurück in die Schleuse'); if (vorher > 0 && st.o2 <= 0) { st.o2 = 0.05; G.ui.flash('Sauerstoff leer – Kowalski holt dich rein'); if (G.ort) { G.ort.rein(); return; } const q = G.interior.startPunkt('quartier'); G.interior.platz(q.x, q.z, 0); } }
            else { st.o2 = Math.min(1, vorher + 0.2 * dt); st.dosis = Math.max(0, (st.dosis || 0) - dt / 60); } }
        checkT += dt; if (checkT > 0.5) { checkT = 0; check(); }
        saveT += dt; if (saveT > 15) { saveT = 0; save(); }
    } else if (run && G.flying) {
        st.stat.playMs += dt * 1000;
        G.flight.update(dt, G.mouse); G.wrecks.update(dt, false, ''); G.flight.holder.position.copy(G.player.pos); G.funde.update(dt); G.laden(5 * dt, true); st.o2 = Math.min(1, (st.o2 ?? 1) + 0.02 * dt);
        { const ohne = G.flight.def && G.flight.def.eigen && !G.flight.def.schild, d = st.dosis || 0;   // Eigenbau ohne Schild-Generator ist im Sonnensturm keine Deckung
          if (sturmAktiv(st) && ohne) { st.dosis = Math.min(0.95, d + dt / STURM_ZEIT * 0.5); G.tools.hinweis('sturmEigen', 'Dein Eigenbau hat keinen Schild-Generator – im Sonnensturm schützt er nur halb. Ab zur Station!', 20000); } else st.dosis = Math.max(0, d - dt / 120); }
        if (G.shake > 0) { G.camera.position.add(new THREE.Vector3((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(G.shake * 0.5)); G.shake = Math.max(0, G.shake - dt * 1.5); }
        droneUpd(dt);
        G.scanT -= dt; G.scanMarks = G.scanMarks.filter(m => (m.t -= dt) > 0 && (!m.sec || m.sec.alive[m.i]));
        checkT += dt; if (checkT > 0.5) { checkT = 0; check(); }
        saveT += dt; if (saveT > 15) { saveT = 0; save(); }
    } else if (run) {
        st.stat.playMs += dt * 1000;
        if (G.entering) { G.player.keys.clear(); G.player.vel.multiplyScalar(0.9); }
        G.player.update(dt, st); G.station.collide(G.player.pos, G.player.vel, 0.45); G.flight.anstossen(G.player.pos, G.player.vel, 0.45); G.asteroiden.anstossen(G.player.pos, G.player.vel, 0.6); G.wrecks.update(dt, G.mouse.l, G.tools.cur); G.camera.position.copy(G.player.pos);
        if (!G.entering) { if (G.orte.some(o => o.deckLandung(G.player.pos, G.player.vel))) return; const pl = G.station.padLandung(G.player.pos, G.player.vel); if (pl) { G.aufPad(pl.id, pl.lokal); return; } }
        if (G.player.moving && !G.entering) G.strom((G.player.boosting ? 2.4 : 0.8) * dt);
        const lader = G.ladefeld(G.player.pos); if (lader) G.laden(15 * dt);
        // Sauerstoff (Bild 27): reicht draußen 20 Minuten, füllt sich an Schleuse und Ports, in der Station und im Schiff
        { const vorher = st.o2 ?? 1; st.o2 = lader === 'boje' || (lader && !(st.betrieb && st.betrieb.w <= 0)) ? Math.min(1, vorher + 0.05 * dt) : Math.max(0, vorher - dt / 1200);
          if (vorher >= 0.2 && st.o2 < 0.2) { G.ui.flash('Sauerstoff unter 20 % – zurück zur Station'); G.radio('akku', 1, 'Kowalski hier: Dein Sauerstoff wird knapp. Komm rein, Astro.'); }
          if (vorher > 0 && st.o2 <= 0) G.notruf('o2'); }
        // Strahlung (T13-3: nur im Fernfeld): Dosis steigt dort, Strahlenschutz bremst sie; außerhalb baut sie sich in einer Minute ab
        // Sonnensturm (T2-7): kommt dazu, Strahlenschutz hilft nicht, nur der Schild-Generator (zieht Strom) oder Deckung; an Schleuse und Ports schützt der Rumpf
        { const s = Math.max(strahlung(st), G.asteroiden.strahlung(G.player.pos)), sturm = sturmAktiv(st), vorher = st.dosis || 0, lade = G.station.imLadefeld(G.player.pos);
          if (s > 0 || sturm) { const schutz = UP.strahl.vals[st.up.strahl | 0] / 100; let d = lade ? (sturm ? 0 : -dt / 60) : dt * s / DOSIS_ZEIT * (1 - schutz);
            const sg = UP.sgen.vals[st.up.sgen | 0] / 100; G.sgenAn = sturm && !lade && sg > 0 && !G.akkuLeer(); if (G.sgenAn) G.strom(STURM_STROM * dt);
            if (sturm && !lade) d += dt / STURM_ZEIT * (1 - (G.sgenAn ? sg : 0));
            st.dosis = Math.max(0, Math.min(1, vorher + d));
            if (vorher < 0.75 && st.dosis >= 0.75) { G.ui.flash('Strahlendosis 75 % – zurück zur Station'); G.radio('akku', 1, 'Kowalski hier: Dein Dosimeter tickt, Astro. Komm rein, bevor es ernst wird.'); }
            if (vorher < 1 && st.dosis >= 1) G.notruf('strahlung');
            if (s > 0) G.tools.hinweis('strahlFeld', schutz ? `Strahlung! Dein Strahlenschutz hält ${Math.round(schutz * 100)} % ab` : 'Strahlung! Ohne Strahlenschutz (bei Werner) hältst du hier rund zehn Minuten durch', 120000); } else st.dosis = Math.max(0, vorher - dt / 60); }
        G.funde.update(dt);
        if (G.shake > 0) { G.camera.position.add(new THREE.Vector3((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(G.shake * 0.35)); G.shake = Math.max(0, G.shake - dt * 1.5); }
        G.tools.update(dt, G.mouse.l, G.mouse.r);
        if (G.station.inRecycler(G.player.pos)) { if (st.bag.n) sell(false); if (stueckIn(st.erz.an)) erzAbgeben(); }
        droneUpd(dt);
        G.scanT -= dt; G.scanMarks = G.scanMarks.filter(m => (m.t -= dt) > 0 && (!m.sec || m.sec.alive[m.i]));
        const sm = G.scanMarks.find(m => m.star); if (sm) { G.pingT -= dt; if (G.pingT <= 0) { const d = G.camera.position.distanceTo(sm.p); G.sound.ping(d < 30); G.pingT = Math.max(0.15, Math.min(1.5, d / 60)); } }
        G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, G.player.moving ? (G.player.boosting ? 0.1 : 0.05) : 0, 0.15);
        checkT += dt; if (checkT > 0.5) { checkT = 0; check(); }
        saveT += dt; if (saveT > 15) { saveT = 0; save(); }
    } else if (G.playing && G.inside) { if (G.bord.an) G.bord.update(0); else if (G.werft.fahrt) G.werft.update(0); else G.player.look(); G.sound.level(G.sound.laser || { g: { gain: { setTargetAtTime() {} } } }, 0); }
    else if (G.playing && G.flying) { G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0); G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, 0); }
    else if (G.playing) { G.player.look(); if (G.sound.laser) G.sound.level(G.sound.laser, 0); G.sound.level(G.sound.jet || { g: { gain: { setTargetAtTime() {} } } }, 0); G.tools.update(0, false, false); }
    else { menuT += dt * 0.05; G.camera.position.set(Math.cos(menuT) * 250, 45 + Math.sin(menuT * 2) * 8, Math.sin(menuT) * 250); G.camera.lookAt(0, -35, 0); }
    if (!run && G.playing) droneUpd(dt);
    weltWahl(true);
    if (run) betriebTick(dt);
    if (G.playing) G.orbi.update(dt, run);
    G.frachter.update(run ? dt : 0); G.wartung.update(run ? dt : 0); G.bergung.wachen(); G.bohrlaser.leben(run ? dt : 0); G.walbord.update(run ? dt : 0); G.harpune.update(run ? dt : 0); G.sturm.update(run ? dt : 0); G.bohrer.update(run ? dt : 0); G.schuerf.update(run ? dt : 0); G.schrott.update(run ? dt : 0); G.schaufunde.update(run ? dt : 0); G.asteroiden.update(run ? dt : 0); G.erzladung.update(run ? dt : 0);
    G.station.kabine.update(dt, G.inside && G.interior.aufzug.aussicht ? G.interior.aufzug.fahrtY : null); G.station.update(dt, st); G.padleben.update(run ? dt : 0); G.lader.update(dt); G.orte.forEach(o => o.leben(run ? dt : 0)); G.boden.leben(run ? dt : 0); G.rover.leben(run ? dt : 0); G.landung.update(run ? dt : 0); G.steine.update(G.camera.position); G.absturz.leben(run ? dt : 0, G.camera.position); G.posten.leben(run ? dt : 0, G.camera.position); G.staub.update(run ? dt : 0); G.liefer.update(run ? dt : 0); G.world.update(G.inside ? G.player.pos : G.camera.position, dt);
}
G.step = (sec, h = 1 / 30) => { for (let t = 0; t < sec; t += h) tick(h); };

// ---------- Startbildschirm ----------
async function boot() {
    setupRenderer();
    await cloudReady();
    { const f = pruefeVertrag({ sectors: SECTORS, ships: SHIPS, tools: TOOLS, kinds: KINDS, raeume: RAEUME, tueren: TUEREN }); if (f.length) console.warn('Schnittstellen-Vertrag:', f); }
    const saved = Save.load();
    const st = saved || Save.fresh();
    newGame(st);
    $('b-play').disabled = true; $('b-play').textContent = 'Lädt …';
    for (const p of G.lader.plaetze) if (p.ort && ((st.inside && st.inside[p.id]) || G.rahmen.weit(G.player.pos, p.M) < 9000)) await G.lader.holen(p.id, true);      // T14-5: Wer dort gespeichert hat, wacht in der fertigen Station auf
    await Promise.all([texReady, G.gfx.planet.gelaende.laden()]); G.boden.wieder();
    await G.interior.lichtLaden(G.renderer); G.interior.bakeEnv(G.renderer);
    try { G.renderer.compile(G.gfx.far, G.gfx.farCam); G.gfx.planet.gelaende.richten(G.camera); G.renderer.compile(G.gfx.planet.scene, G.camera); G.renderer.compile(G.scene, G.camera); G.renderer.compile(G.interior.scene, G.camera); } catch (e) { /* egal */ }
    requestAnimationFrame(frame);
    $('b-play').disabled = false; $('b-play').textContent = saved ? 'Weiterspielen' : 'Spielen'; $('b-new').hidden = !saved;
    if (saved) $('save-info').textContent = `Spielstand: ${fmt(saved.total)} Teile · ${fmt(saved.credits)} ★`;
    if (IS_EXE) $('b-quit').hidden = false;
    const go = () => {
        G.sound.init(); G.sound.setVol(G.settings.sfx, G.settings.music);
        G.playing = true; $('start').hidden = true; $('hud').hidden = false;
        G.player.update(0, G.state);
        const wach = G.state.inside && !G.inside && [...G.orte, G.boden].find(o => G.state.inside[o.kennung]); if (wach) wach.aufwachen(G.state.inside); else if (G.state.inside && !G.inside) enterStation(G.state.inside);
        else if (G.state.flying && G.state.shipAt === 'space' && G.flight.id && !G.flying) { G.flight.camInit = false; G.flight.board(); }
        if (!G.state.intro) { G.state.intro = true; setTimeout(() => G.radio('start', 1, RADIO.start[0]), 600); setTimeout(() => G.radio('start', 1, RADIO.start[1]), 6500); }
        if (G.pendingDialog) { dialog(G.pendingDialog); G.pendingDialog = null; } else lock();
        delete G.state.weite; if (G.state.umzug) delete G.state.umzug;                                // gezeigt, kommt nicht noch einmal
        save();
    };
    $('b-play').onclick = go;
    $('b-new').onclick = () => { if (Date.now() - (G.newArm || 0) < 4000) { Save.wipe(); location.reload(); return; } G.newArm = Date.now(); $('b-new').textContent = 'Alles löschen und neu? Nochmal klicken'; setTimeout(() => { $('b-new').textContent = 'Neues Spiel'; }, 4000); };
    $('b-set').onclick = openSettings; $('b-help').onclick = () => { G.menuOpen = true; $('help').hidden = false; };
    $('b-quit').onclick = () => { save(); window.close(); };
    addEventListener('beforeunload', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.__astroReady = true;
}
boot().catch(e => showErr(e.stack || e.message));
