// Astro räumt auf – Spielstand (localStorage, im OS zusätzlich im Konto über /js/gamesave.js) und Einstellungen.
import { sauber } from './daten/erz.js';
import { schmelzeSauber } from './daten/schmelze.js';
import { marktSauber } from './daten/markt.js';
import { lieferSauber } from './daten/lieferung.js';
import { SAVE_KEY, SECTORS, UPGRADES, UP, MISSIONS } from './data.js';
import { SPIELSTAND_VERSION, SCHIFFE_ALT } from './kern/vertrag.js';
import { sauberBetrieb, kapazitaet } from './daten/betrieb.js';
import { ALTE_GEBIETE, ANTRIEB_PREISE } from './daten/gebiete.js';
import { sauberBuch } from './daten/schrott.js';
import { ORTE } from './daten/orte.js';

export const SICHERUNG = SAVE_KEY + '-sicherung';                            // Kopie des Spielstands vor einer großen Umwandlung (Version 9 und 10, nur auf diesem Gerät)

// Der Stationsantrieb hat seit Teil 13 keine Aufgabe mehr: was er gekostet hat, kommt zurück aufs Konto. Gibt den Betrag zurück.
function antriebErstatten(o) {
    const mod = o.betrieb && o.betrieb.mod, n = mod ? Math.max(0, Math.min(ANTRIEB_PREISE.length, mod.antrieb | 0)) : 0; if (!n) return 0;
    const summe = ANTRIEB_PREISE.slice(0, n).reduce((a, b) => a + b, 0); delete mod.antrieb; o.credits = (+o.credits || 0) + summe; return summe;
}
// 8 → 9 (Teil 13): Die Station steht fest am Mond, alle alten Gebiete und Sektoren gehen im Schrottfeld auf. Bleibt: Sternmünzen, Ausrüstung, Schiffe, Drohnen,
// Module, Schauraum, Erfolge, gesammelte Teile, Sternsplitter. Erstattet: Antrieb, laufende Reise (Treibstoff), alles, was noch lose im All trieb.
function zumMond(o) {
    const zahl = v => Math.max(0, +v || 0), liste = v => Array.isArray(v) ? v : [], alt = o.gebiete && typeof o.gebiete === 'object' ? o.gebiete : {}, hier = ALTE_GEBIETE[o.gebiet] ? o.gebiet : 'orbit1', b = o.betrieb;
    const u = { von: hier, erstattet: antriebErstatten(o), funde: 0 };
    if (b && b.reise) { const z = ALTE_GEBIETE[b.reise.ziel === 'orbit1' ? b.reise.von : b.reise.ziel]; if (z) b.t = Math.min(kapazitaet(b.mod || {}).t, zahl(b.t) + z.reise); }
    if (b) { b.reise = null; b.sturm = null; }
    // Fundstücke aus allen Gebieten zum Recyclerwert auszahlen
    const rec = UP.rec.vals[(o.up && o.up.rec) | 0] || 1;
    for (const f of [...liste(o.funde), ...Object.values(alt).flatMap(g => liste(g && g.funde))]) { if (!f || typeof f !== 'object') continue; u.funde += Math.floor(zahl(f.w) * rec); if (f.a === 'paket') { o.total = zahl(o.total) + zahl(f.t); } }
    o.credits = zahl(o.credits) + u.funde; if (o.stat && u.funde) o.stat.earned = zahl(o.stat.earned) + u.funde;
    o.found = [...new Set(liste(hier === 'orbit1' ? o.found : alt.orbit1 && alt.orbit1.found))].filter(i => i >= 0 && i < 8);
    o.sec = []; o.unlocked = SECTORS.length; o.droneTarget = -1; o.wrecks = []; o.wreckOpen = []; o.wreckRep = []; o.wreckStuecke = {}; o.wrackZeit = {}; o.funde = []; o.tag = null; o.schrott = null;
    delete o.gebiet; delete o.gebiete; delete o.gebieteSauber; delete o.saugiStaub; o.dosis = 0;
    // Ein Schiff im All steht wieder im Hangar, Astro startet an der Station (die Ladung bleibt an Bord)
    if (o.shipAt === 'space' || o.flying) { o.shipAt = 'hangar'; o.shipPos = null; o.flying = false; } o.player = null;
    const m = o.mission | 0; o.missionen = MISSIONS.filter(x => x.alt !== undefined && x.alt < m).map(x => x.id); o.mission = 99;   // 99: eine ältere Version zahlt damit nichts doppelt
    o.umzug = u; o.v = 9; return o;
}
// 9 → 10 (Teil 14, T14-3): Die Stationen und das Asteroidenfeld liegen weit auseinander. Wer bei einem Ort war, ist es danach auch noch, mit dem gleichen Abstand.
// Ein Schiff, das irgendwo dazwischen schwebte, steht beim nächsten Ort. Alt = Lage bis 1.79, nah = so weit gehörte etwas zu diesem Ort (m)
const ALTE_LAGE = [['werft', [-516, 300, 737], 700], ['raffinerie', [-1474, -60, 848], 700], ['handel', [442, 140, 2558], 800], ['erz', [Math.cos(3.3) * 2400, 0, Math.sin(3.3) * 2400], 1100], ['depot', [0, 0, 0], 2400]];
const lagen = p => Array.isArray(p) && p.length >= 3 && p.slice(0, 3).every(Number.isFinite);
function auseinander(o) {
    const finde = p => {
        const L = ALTE_LAGE.map(([id, m, nah]) => ({ id, m, nah, d: Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) })), depot = L[4], feld = SECTORS.some(s => Math.hypot(p[0] - s.cx, p[1] - s.cy, p[2] - s.cz) < s.r * 1.2);
        if (feld) return depot; const da = L.filter(x => x.d < x.nah).sort((a, b) => a.d / a.nah - b.d / b.nah); return da.find(x => x !== depot) || da[0] || L.sort((a, b) => a.d - b.d)[0];
    };
    const setze = (p, x) => { const k = x.d > x.nah ? (x.nah - 200) / x.d : 1, z = ORTE[x.id].p; return p.slice(0, 3).map((v, i) => Math.round((z[i] + (v - x.m[i]) * k) * 100) / 100); };
    let schiff = null; const sp = o.shipPos, vor = lagen(sp) ? sp.slice(0, 3) : null;
    if (vor) { schiff = finde(vor); o.shipPos = [...setze(vor, schiff), +sp[3] || 0, schiff.d > schiff.nah ? 0 : +sp[4] || 0, schiff.id]; } else if (o.shipAt === 'space') { o.shipAt = 'hangar'; o.shipPos = null; o.flying = false; }
    const pl = o.player; if (pl && lagen(pl.p)) { const p = pl.p, nah = vor && Math.hypot(p[0] - vor[0], p[1] - vor[1], p[2] - vor[2]) < 300; pl.p = o.flying && vor ? o.shipPos.slice(0, 3) : setze(p, nah ? { ...schiff, d: Math.hypot(...p.map((v, i) => v - schiff.m[i])) } : finde(p)); } else o.player = null;
    if (o.vorher === 9) o.weite = 1; o.v = 10; return o;                       // einmalige Meldung im Spiel
}
// Umwandlungen alter Spielstände: je Version eine Funktion, die genau eine Stufe hochhebt
const UMWANDELN = {
    1: o => { const neu = id => SCHIFFE_ALT[id] || id;                     // 1 → 2: Schiff „b7“ heißt jetzt „b1“
        o.ships = (Array.isArray(o.ships) ? o.ships : []).map(neu); if (o.shipSel) o.shipSel = neu(o.shipSel); o.v = 2; return o; },
    2: o => { o.shipUp = o.shipUp && typeof o.shipUp === 'object' ? o.shipUp : {}; o.shipFuel = o.shipFuel && typeof o.shipFuel === 'object' ? o.shipFuel : {}; o.v = 3; return o; },   // 2 → 3: Schiffs-Ausbau, Tankstand (voll)
    3: o => { o.akku = null; o.funde = Array.isArray(o.funde) ? o.funde : []; o.wreckOpen = Array.isArray(o.wreckOpen) ? o.wreckOpen : []; o.v = 4; return o; },   // 3 → 4: Anzug-Akku (voll), Fundstücke, geknackte Wracks
    4: o => { const n = (o.up && o.up.drones) | 0; if (n > 30) { let r = 0; for (let l = 30; l < n; l++) r += Math.round(2000 * Math.pow(1.32, l) / 10) * 10; o.up.drones = 30; o.credits = (o.credits || 0) + r; } o.stromOffen = 0; o.v = 5; return o; },   // 4 → 5: höchstens 30 Drohnen (Rest erstattet), Strom-Restbetrag
    5: o => { o.bau = o.bau && Array.isArray(o.bau.teile) ? o.bau : null; o.v = 6; return o; },   // 5 → 6: Eigenbau aus der Werkstatt
    6: o => { o.o2 = null; if (o.bag && !Array.isArray(o.bag.k)) o.bag.k = [0, 0, 0, 0, 0, o.bag.n | 0]; if (o.bau && Array.isArray(o.bau.teile)) o.bau.teile = o.bau.teile.map(t => t.length > 4 ? t : [...t, 0]); o.v = 7; return o; },   // 6 → 7: Sauerstoff, Rucksack nach Sorten, Bauteile mit Drehung
    7: o => { o.betrieb = sauberBetrieb(o.betrieb); o.v = 8; return o; },   // 7 → 8: Teil 2 – Stationsbetrieb 
    8: zumMond,
    9: auseinander,
};
export let umgewandelt = 0;                                                  // von welcher Version in dieser Sitzung umgewandelt wurde (0 = nicht)
export function umwandeln(o) {
    let v = Number(o.v) || 1; o.vorher = o.vorher || v;
    while (v < SPIELSTAND_VERSION && UMWANDELN[v]) { o = UMWANDELN[v](o); v = o.v; }
    return o;
}

export function fresh() {
    return { v: SPIELSTAND_VERSION, credits: 0, total: 0, unlocked: SECTORS.length, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), sec: SECTORS.map(() => ({ a: '', b: '', done: 0, cur: 0 })),
        found: [], mission: 99, missionen: [], ach: [], stat: { caught: 0, sold: 0, gold: 0, earned: 0, bestNade: 0, playMs: 0, drone: 0, inside: 0, showroom: 0, wrecks: 0, boomKill: 0, shipFlights: 0, zone: SECTORS.map(() => 0) }, droneTarget: -1, droneZonen: null, drohnenBuch: null, charges: 0, wrecks: [], inside: null, ships: [], shipSel: null, shipAt: 'hangar', shipPos: null, flying: false, cargo: { n: 0, value: 0 }, erz: { an: {}, schiff: {} }, barren: { an: {}, schiff: {} }, schmelze: null, markt: {}, liefer: null, erzfeld: { s: [], w: {} }, erzArten: [], shipUp: {}, shipFuel: {}, shipLack: {}, lackProbe: [], lehrlinge: [], probiert: [], akku: null, funde: [], wreckOpen: [], stromOffen: 0, bau: null,
        player: null, bag: { n: 0, value: 0, k: [0, 0, 0, 0, 0, 0] }, o2: null, betrieb: null, wreckRep: [], wreckStuecke: {}, wrackZeit: {}, tool: 'net', started: Date.now(), lastSave: 0, intro: false, finished: false };
}
// Alten Spielstand vor der Umwandlung beiseitelegen. Die erste Kopie bleibt für immer, eine spätere andere kommt daneben. Gibt zurück, ob es geklappt hat.
function sichern(roh) {
    try { const da = localStorage.getItem(SICHERUNG); if (da === roh) return true; localStorage.setItem(da === null ? SICHERUNG : SICHERUNG + '-2', roh); return true; } catch (e) { /* Speicher voll, siehe unten */ }
    // Speicher voll: wenigstens alles außer den langen Listen, welche Teile schon weg sind
    try { const o = JSON.parse(roh); for (const g of [o, ...Object.values(o.gebiete || {})]) if (g && Array.isArray(g.sec)) g.sec = g.sec.map(x => ({ done: x && x.done, cur: x && x.cur })); localStorage.setItem(SICHERUNG + '-kurz', JSON.stringify(o)); return true; } catch (e) { return false; }
}
export function load() {
    try {
        const roh = localStorage.getItem(SAVE_KEY); let o = JSON.parse(roh || 'null'); if (!o || typeof o !== 'object') return null; if ((Number(o.v) || 1) < SPIELSTAND_VERSION) sichern(roh); o = umwandeln(o); if (o.vorher < SPIELSTAND_VERSION) umgewandelt = o.vorher;   // bleibt für die Sitzung gesetzt
        // neuere Spielstände (aus einer späteren Version) werden mit allen Feldern übernommen, nichts geht verloren
        const s = fresh(); Object.assign(s, o); s.up = Object.assign(fresh().up, o.up || {}); s.stat = Object.assign(fresh().stat, o.stat || {});
        s.sec = SECTORS.map((_, i) => Object.assign({ a: '', b: '', done: 0, cur: 0 }, (o.sec || [])[i] || {})); s.unlocked = SECTORS.length; s.stat.zone = SECTORS.map((_, i) => +(s.stat.zone || [])[i] || 0); s.missionen = Array.isArray(o.missionen) ? o.missionen : []; s.found = Array.isArray(o.found) ? o.found : []; s.ach = Array.isArray(o.ach) ? o.ach : []; s.wrecks = Array.isArray(o.wrecks) ? o.wrecks : []; s.ships = Array.isArray(o.ships) ? o.ships : []; s.cargo = Object.assign({ n: 0, value: 0 }, o.cargo || {}); s.funde = Array.isArray(o.funde) ? o.funde : []; if (!s.shipLack || typeof s.shipLack !== 'object') s.shipLack = {}; for (const k of ['lackProbe', 'lehrlinge', 'probiert']) if (!Array.isArray(s[k])) s[k] = []; if (!s.bau || !Array.isArray(s.bau.teile)) { s.bau = null; s.ships = (s.ships || []).filter(x => x !== 'eigen'); if (s.shipSel === 'eigen') s.shipSel = null; } s.wreckOpen = Array.isArray(o.wreckOpen) ? o.wreckOpen : []; delete s.vorher;
        s.schmelze = schmelzeSauber(o.schmelze); s.markt = marktSauber(o.markt); s.liefer = lieferSauber(o.liefer); for (const k of ['erz', 'barren']) s[k] = { an: sauber((o[k] || {}).an), schiff: sauber((o[k] || {}).schiff) };
        s.drohnenBuch = sauberBuch(s.drohnenBuch); if (!Array.isArray(s.droneZonen)) s.droneZonen = null; antriebErstatten(s); s.betrieb = sauberBetrieb(s.betrieb); s.wreckRep = Array.isArray(o.wreckRep) ? o.wreckRep : []; for (const k of ['wreckStuecke', 'wrackZeit']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};   // (Antrieb: falls eine ältere Version dazwischen gespielt hat)
        return s;
    } catch (e) { return null; }
}
export function store(s) { s.lastSave = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ } }

const SET_KEY = 'astro-aufraeumen-einstellungen';
export const DEF_SET = { sens: 1, invert: false, fov: 78, sfx: 0.7, music: 0.35, quality: 'mid', bob: true, autoAufl: true, fps: false };
export function loadSettings() { try { return Object.assign({}, DEF_SET, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { return Object.assign({}, DEF_SET); } }
export function storeSettings(o) { try { localStorage.setItem(SET_KEY, JSON.stringify(o)); } catch (e) { /* egal */ } }
