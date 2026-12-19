// Astro räumt auf – Spielstand (localStorage, im OS zusätzlich im Konto über /js/gamesave.js) und Einstellungen.
import { SAVE_KEY, SECTORS, UPGRADES } from './data.js';
import { SPIELSTAND_VERSION, SCHIFFE_ALT } from './kern/vertrag.js';
import { sauberBetrieb } from './daten/betrieb.js';

// Umwandlungen alter Spielstände: je Version eine Funktion, die genau eine Stufe hochhebt
const UMWANDELN = {
    1: o => { const neu = id => SCHIFFE_ALT[id] || id;                     // 1 → 2: Schiff „b7“ heißt jetzt „b1“
        o.ships = (Array.isArray(o.ships) ? o.ships : []).map(neu); if (o.shipSel) o.shipSel = neu(o.shipSel); o.v = 2; return o; },
    2: o => { o.shipUp = o.shipUp && typeof o.shipUp === 'object' ? o.shipUp : {}; o.shipFuel = o.shipFuel && typeof o.shipFuel === 'object' ? o.shipFuel : {}; o.v = 3; return o; },   // 2 → 3: Schiffs-Ausbau, Tankstand (voll)
    3: o => { o.akku = null; o.funde = Array.isArray(o.funde) ? o.funde : []; o.wreckOpen = Array.isArray(o.wreckOpen) ? o.wreckOpen : []; o.v = 4; return o; },   // 3 → 4: Anzug-Akku (voll), Fundstücke, geknackte Wracks
    4: o => { const n = (o.up && o.up.drones) | 0; if (n > 30) { let r = 0; for (let l = 30; l < n; l++) r += Math.round(2000 * Math.pow(1.32, l) / 10) * 10; o.up.drones = 30; o.credits = (o.credits || 0) + r; } o.stromOffen = 0; o.v = 5; return o; },   // 4 → 5: höchstens 30 Drohnen (Rest erstattet), Strom-Restbetrag
    5: o => { o.bau = o.bau && Array.isArray(o.bau.teile) ? o.bau : null; o.v = 6; return o; },   // 5 → 6: Eigenbau aus der Werkstatt
    6: o => { o.o2 = null; if (o.bag && !Array.isArray(o.bag.k)) o.bag.k = [0, 0, 0, 0, 0, o.bag.n | 0]; if (o.bau && Array.isArray(o.bau.teile)) o.bau.teile = o.bau.teile.map(t => t.length > 4 ? t : [...t, 0]); o.v = 7; return o; },   // 6 → 7: Sauerstoff, Rucksack nach Sorten, Bauteile mit Drehung
    7: o => { o.betrieb = sauberBetrieb(o.betrieb); o.v = 8; return o; },   // 7 → 8: Teil 2 – Stationsbetrieb (entsteht, sobald der Orbit sauber ist)
};
export let umgewandelt = 0;                                                  // von welcher Version in dieser Sitzung umgewandelt wurde (0 = nicht)
export function umwandeln(o) {
    let v = Number(o.v) || 1; o.vorher = o.vorher || v;
    while (v < SPIELSTAND_VERSION && UMWANDELN[v]) { o = UMWANDELN[v](o); v = o.v; }
    return o;
}

export function fresh() {
    return { v: SPIELSTAND_VERSION, credits: 0, total: 0, unlocked: 1, up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), sec: SECTORS.map(() => ({ a: '', done: 0, cur: 0 })),
        found: [], mission: 0, ach: [], stat: { caught: 0, sold: 0, gold: 0, earned: 0, bestNade: 0, playMs: 0, drone: 0, inside: 0, showroom: 0, wrecks: 0, boomKill: 0, shipFlights: 0 }, droneTarget: -1, charges: 0, wrecks: [], inside: null, ships: [], shipSel: null, shipAt: 'hangar', shipPos: null, flying: false, cargo: { n: 0, value: 0 }, shipUp: {}, shipFuel: {}, akku: null, funde: [], wreckOpen: [], stromOffen: 0, bau: null,
        player: null, bag: { n: 0, value: 0, k: [0, 0, 0, 0, 0, 0] }, o2: null, betrieb: null, gebiet: 'orbit1', gebiete: {}, wreckRep: [], tool: 'net', started: Date.now(), lastSave: 0, intro: false, finished: false };
}
export function load() {
    try {
        let o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!o || typeof o !== 'object') return null; o = umwandeln(o); if (o.vorher < SPIELSTAND_VERSION) umgewandelt = o.vorher;   // bleibt für die Sitzung gesetzt
        // neuere Spielstände (aus einer späteren Version) werden mit allen Feldern übernommen, nichts geht verloren
        const s = fresh(); Object.assign(s, o); s.up = Object.assign(fresh().up, o.up || {}); s.stat = Object.assign(fresh().stat, o.stat || {});
        s.sec = SECTORS.map((_, i) => Object.assign({ a: '', done: 0, cur: 0 }, (o.sec || [])[i] || {})); s.found = Array.isArray(o.found) ? o.found : []; s.ach = Array.isArray(o.ach) ? o.ach : []; s.wrecks = Array.isArray(o.wrecks) ? o.wrecks : []; s.ships = Array.isArray(o.ships) ? o.ships : []; s.cargo = Object.assign({ n: 0, value: 0 }, o.cargo || {}); s.funde = Array.isArray(o.funde) ? o.funde : []; if (!s.bau || !Array.isArray(s.bau.teile)) { s.bau = null; s.ships = (s.ships || []).filter(x => x !== 'eigen'); if (s.shipSel === 'eigen') s.shipSel = null; } s.wreckOpen = Array.isArray(o.wreckOpen) ? o.wreckOpen : []; delete s.vorher;
        s.betrieb = sauberBetrieb(o.betrieb); s.wreckRep = Array.isArray(o.wreckRep) ? o.wreckRep : []; s.gebiete = o.gebiete && typeof o.gebiete === 'object' ? o.gebiete : {};
        return s;
    } catch (e) { return null; }
}
export function store(s) { s.lastSave = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ } }

const SET_KEY = 'astro-aufraeumen-einstellungen';
export const DEF_SET = { sens: 1, invert: false, fov: 78, sfx: 0.7, music: 0.35, quality: 'mid', bob: true, autoAufl: true, fps: false };
export function loadSettings() { try { return Object.assign({}, DEF_SET, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { return Object.assign({}, DEF_SET); } }
export function storeSettings(o) { try { localStorage.setItem(SET_KEY, JSON.stringify(o)); } catch (e) { /* egal */ } }
