import { GEBIET, GEBIETE, gebietVon, sonne, strahlung, gebietGeschafft, lieferFaktor, staub } from './gebiete.js';
// Astro räumt auf – Teil 2, Schritt T2-1: Stationsbetrieb (Energie, Nahrung, Wasser, Treibstoff, Zustand, Bewohner).
// Reine Spiellogik ohne three.js: läuft im Spiel und direkt in Node (Test Astro/tests/tbetrieb.mjs).
// Zeit: dt in Sekunden; Raten stehen „je Minute“ und gelten nur, solange das Spiel läuft (offline geht nichts kaputt).

// ---------- Grundwerte der Station in Orbit 1 (ohne Module) ----------
export const BASIS = {
    solarKw: 300,            // 12 Solar-Doppelflügel
    batterie: 600,           // kWh Speicher; 1 Sekunde Spiel = 1 Minute Stationszeit beim Strom
    nahrungMax: 300,         // Portionen im Lager
    wasserMax: 1000,         // Liter im Tank
    treibstoffMax: 20,       // Tonnen
    garten: 0.5,             // Portionen je Minute aus dem kleinen Garten im Wohnring
    portionen: 0.25,         // je Bewohner und Minute (eine Portion alle 4 Minuten)
    wasser: 2,               // Liter je Bewohner und Minute
    lage: 0.04,              // Tonnen Treibstoff je Minute, um die Lage zu halten
    alterung: 1 / 15 / 100,  // Zustand: 1 % alle 15 Minuten
    drift: 1 / 100,          // Zustand: 1 % je Minute zusätzlich, wenn kein Treibstoff da ist
    filterVerschleiss: 1 / 3 / 100,   // Filter: 1 % alle 3 Minuten
    miete: 40,               // ★ je zufriedenem Bewohner und Minute
};

// Verbraucher: fest = läuft immer; prio = Reihenfolge beim Abschalten (1 zuerst)
export const VERBRAUCHER = [
    { id: 'leben', name: 'Lebenserhaltung', kw: st => 70 + 4 * Math.max(0, K(st.betrieb).leute - 8) + 10 * stufe(st.betrieb, 'recycler') + 15 * schadenZahl(st.betrieb, 'rumpf'), fest: true, info: 'Luft, Wärme, Druck, Wasser-Recycler – bleibt immer an' },
    { id: 'licht', name: 'Licht und Räume', kw: () => 40, fest: true, info: 'Beleuchtung, Türen, Leitstelle' },
    { id: 'laeden', name: 'Läden', kw: () => 35, prio: 1, info: 'Werner, Rumms, Luxx, Hank – ohne Strom geschlossen' },
    { id: 'werkstatt', name: 'Werkstatt', kw: () => 25, prio: 2, info: 'Bau-Terminal und Montageplatz' },
    { id: 'hydro', name: 'Hydrokultur', kw: st => 15 * stufe(st.betrieb, 'hydro'), prio: 3, info: 'Pflanzlicht und Pumpen – ohne Strom wächst nur der kleine Garten', nurMit: 'hydro' },
    { id: 'raffinerie', name: 'Raffinerie', kw: st => 30 * stufe(st.betrieb, 'raffinerie'), prio: 3, info: 'Schmelzofen – ohne Strom bleibt der Rohstoff liegen', nurMit: 'raffinerie' },
    { id: 'drohnen', name: 'Drohnen laden', kw: st => 3 * (st.up.drones | 0) + 6 * (st.up.dgreif | 0) + 2 * (st.up.dscout | 0), prio: 4, info: 'ohne Strom bleiben alle Drohnen stehen' },
    { id: 'recycler', name: 'Recycler', kw: () => 40, prio: 5, info: 'ohne Strom keine Abgabe von Schrott' },
];
const ABSCHALTBAR = VERBRAUCHER.filter(v => !v.fest).sort((a, b) => a.prio - b.prio);

// Bewohner im Wohnring – jeder mit Namen, Beruf und einem Wunsch
export const BEWOHNER = [
    { id: 'mira', name: 'Mira Sander', job: 'Ingenieurin', wunsch: 'Station in gutem Zustand (über 70 %)', ok: b => b.z > 0.7 },
    { id: 'theo', name: 'Theo Brandt', job: 'Koch im Orbit-Café', wunsch: 'volle Vorratskammer (Nahrung über 50 %)', ok: b => b.n / K(b).n > 0.5 },
    { id: 'jule', name: 'Jule Okafor', job: 'Pilotin', wunsch: 'genug Treibstoff (über 40 %)', ok: b => b.t / K(b).t > 0.4 },
    { id: 'ben', name: 'Ben Kraus', job: 'Funker', wunsch: 'kein Stromausfall', ok: b => !b.ab.length && b.e > 0 },
    { id: 'lena', name: 'Lena Wolf', job: 'Biologin', wunsch: 'sauberes Wasser (Tank über 50 %, Filter über 40 %)', ok: b => b.w / K(b).w > 0.5 && b.filter > 0.4 },
    { id: 'ole', name: 'Ole Petersen', job: 'Gärtner', wunsch: 'Nahrung und Wasser über 30 %', ok: b => b.n / K(b).n > 0.3 && b.w / K(b).w > 0.3 },
    { id: 'aylin', name: 'Aylin Demir', job: 'Lehrerin', wunsch: 'offene Läden', ok: (b, st) => laeuft(st, 'laeden') },
    { id: 'karl', name: 'Karl Ritter', job: 'Rentner, früher Raumfahrer', wunsch: 'ruhige Station (Zustand über 50 %)', ok: b => b.z > 0.5 },
    // ziehen mit dem Wohnmodul ein (zwei je Stufe)
    { id: 'nora', name: 'Nora Lindqvist', job: 'Astronomin', wunsch: 'Strom ohne Ausfall', ok: b => !b.ab.length && b.e > 0 },
    { id: 'emil', name: 'Emil Hoffmann', job: 'Elektriker', wunsch: 'Speicher über 50 %', ok: b => b.e / K(b).e > 0.5 },
    { id: 'sofia', name: 'Sofia Rossi', job: 'Köchin', wunsch: 'Nahrung über 60 %', ok: b => b.n / K(b).n > 0.6 },
    { id: 'malik', name: 'Malik Yilmaz', job: 'Mechaniker', wunsch: 'Zustand über 80 %', ok: b => b.z > 0.8 },
    { id: 'hanna', name: 'Hanna Becker', job: 'Botanikerin', wunsch: 'Hydrokultur ab Stufe 2', ok: b => stufe(b, 'hydro') >= 2 },
    { id: 'tom', name: 'Tom Schulz', job: 'Lagerist', wunsch: 'Kisten im Frachtlager', ok: b => lagerSumme(b) > 0 },
    { id: 'ida', name: 'Ida Novak', job: 'Ärztin', wunsch: 'Wasser über 60 %', ok: b => b.w / K(b).w > 0.6 },
    { id: 'paul', name: 'Paul Weber', job: 'Musiker', wunsch: 'offene Läden', ok: (b, st) => laeuft(st, 'laeden') },
];

// Notlieferung (T2-1: kommt sofort, dafür teuer; ab T2-2 fliegt ein Frachter)
export const LIEFERUNG = [
    { id: 'nahrung', name: 'Nahrung', menge: 100, einheit: 'Portionen', preis: 4000 },
    { id: 'wasser', name: 'Wasser', menge: 500, einheit: 'Liter', preis: 3000 },
    { id: 'treibstoff', name: 'Treibstoff', menge: 5, einheit: 't', preis: 6000 },
    { id: 'filter', name: 'Filtersatz', menge: 1, einheit: 'Satz', preis: 2500 },
    { id: 'wartung', name: 'Wartung mit Ersatzteilen', menge: 0.25, einheit: 'Zustand', preis: 8000 },
];
// Bestellung mit dem Versorgungsfrachter (T2-2): günstiger als die Notlieferung, kommt aber erst nach der Lieferzeit.
// Jede Position ist eine Kiste; sie landet im Frachtlager, der Fracht-Roboter füllt daraus nach.
export const BESTELLUNG = [
    { id: 'nahrung', name: 'Nahrung', menge: 100, einheit: 'Portionen', preis: 1600, farbe: 0x4f8a3c, nutzen: b => b.n <= K(b).n - 100, auf: b => { b.n += 100; }, text: '+100 Portionen' },
    { id: 'wasser', name: 'Wasser', menge: 500, einheit: 'Liter', preis: 1200, farbe: 0x2f6fb3, nutzen: b => b.w <= K(b).w - 500, auf: b => { b.w += 500; }, text: '+500 Liter' },
    { id: 'treibstoff', name: 'Treibstoff', menge: 5, einheit: 't', preis: 2400, farbe: 0xc0582a, nutzen: b => b.t <= K(b).t - 5, auf: b => { b.t += 5; }, text: '+5 t' },
    { id: 'filter', name: 'Filtersatz', menge: 1, einheit: 'Satz', preis: 1000, farbe: 0x9aa0a6, nutzen: b => b.filter < 0.3, auf: b => { b.filter = 1; }, text: 'neue Filter' },
    { id: 'ersatzteile', name: 'Ersatzteile', menge: 0.25, einheit: 'Zustand', preis: 3200, farbe: 0xeaa81b, nutzen: b => b.z <= 0.75, auf: b => { b.z = Math.min(1, b.z + 0.25); }, text: '+25 % Zustand' },
];
export const FRACHT = { name: 'Frachter VF-2 „Pelikan“', lieferzeit: 180, entladen: 24, abflug: 20, flug: 500 };
export const lagerSumme = b => Object.values(b.lager || {}).reduce((a, c) => a + (c | 0), 0);
export const korbSumme = k => Object.values(k || {}).reduce((a, c) => a + (c | 0), 0);
export const korbPreis = (k, st) => korbSumme(k) ? Math.round(FRACHT.flug * lieferFaktor(st).preis) + BESTELLUNG.reduce((a, x) => a + (k[x.id] | 0) * x.preis, 0) : 0;
export const lieferzeit = st => FRACHT.lieferzeit * lieferFaktor(st).zeit;
const leeresLager = () => Object.fromEntries(BESTELLUNG.map(x => [x.id, 0]));
// Bestellung aufgeben: gibt null zurück, wenn es geklappt hat, sonst den Grund
export function bestelle(st, korb) {
    const b = st.betrieb; if (!b) return 'Noch kein Stationsbetrieb';
    if (b.flug) return 'Der Frachter ist schon unterwegs – nächste Bestellung nach dieser Lieferung';
    if (b.reise) return 'Während der Reise fliegt kein Frachter';
    const n = korbSumme(korb); if (!n) return 'Nichts im Warenkorb';
    if (lagerSumme(b) + n > K(b).lager) return `Im Frachtlager ist nur Platz für ${K(b).lager - lagerSumme(b)} Kisten`;
    const preis = korbPreis(korb, st); if (st.credits < preis) return 'Nicht genug Sternmünzen';
    st.credits -= preis; b.flug = { teile: Object.fromEntries(BESTELLUNG.map(x => [x.id, korb[x.id] | 0])), phase: 'anflug', t: lieferzeit(st), n }; return null;
}

// ---------- Stations-Module (T2-3): Ausbau bei Kowalski, außen und innen sichtbar ----------
export const MODULE = [
    { id: 'solar', name: 'Solarflügel', preise: [15000, 30000, 50000, 80000, 120000], wirkung: s => `${300 + 60 * s} kW Solarstrom`, info: 'je Stufe ein weiteres Flügelpaar an den Auslegern' },
    { id: 'batterie', name: 'Batteriebank', preise: [10000, 25000, 45000, 70000], wirkung: s => `${(600 + 400 * s).toLocaleString('de-DE')} kWh Speicher`, info: 'Akkuschränke im Maschinenraum, Batteriekästen außen über dem Luxx-Deck' },
    { id: 'reaktor', name: 'Reaktor', preise: [60000, 120000, 200000], wirkung: s => s ? `${[0, 80, 160, 260][s]} kW, braucht ${String(0.02 * s).replace('.', ',')} t Treibstoff/min` : 'kein Reaktor', info: 'Strom auch ohne Sonne; ohne Treibstoff steht er still' },
    { id: 'hydro', name: 'Hydrokultur', preise: [12000, 30000, 55000, 90000], wirkung: s => `${String(0.5 + 1 * s).replace('.', ',')} Portionen/min, ${15 * s} kW, ${s} l Wasser/min`, info: 'Pflanzregale im Hydrokultur-Garten, Gewächshäuser am Dachrand' },
    { id: 'recycler', name: 'Wasser-Recycler', preise: [10000, 25000, 50000], wirkung: s => `+${3 * s} % Rückgewinnung, Filter halten ${s ? Math.round(100 / (1 - 0.25 * s)) : 100} %`, info: 'Tanks im Maschinenraum und außen unter dem Turm' },
    { id: 'lager', name: 'Lagermodul', preise: [8000, 20000, 40000, 65000], wirkung: s => `${12 + 6 * s} Kisten · ${300 + 100 * s} Port. · ${(1000 + 500 * s).toLocaleString('de-DE')} l · ${20 + 5 * s} t`, info: 'Container hängen unter den Speichen, größere Tanks' },
    { id: 'antrieb', name: 'Antrieb (Ionentriebwerk)', preise: [50000, 1500000, 5000000, 10000000], wirkung: s => s ? `Reisen bis ${GEBIETE[s].kurz}` : 'kein Antrieb – die Station bleibt in Orbit 1', info: 'zusätzliche Ionentriebwerke unten am Turm; Reisen in der Leitstelle unter „Reisekarte“' },
    { id: 'repdrohne', name: 'Reparaturdrohnen', preise: [20000, 50000, 110000], wirkung: s => s ? `${s} ${s === 1 ? 'Drohne repariert' : 'Drohnen reparieren'} Schäden selbst, ${s} % Zustand je 10 min` : 'keine – Schäden nur mit dem Reparaturgerät', info: 'kleine Drohnen fliegen zu jedem Schaden; pflegen auch den Zustand' },
    { id: 'raffinerie', name: 'Raffinerie', preise: [25000, 60000, 140000], wirkung: s => s ? `${[0, 15, 20, 25][s]} % des Schrotts werden Rohstoff, Kiste alle ${[0, 90, 60, 40][s]} s, ${30 * s} kW` : 'keine', info: 'Schmelzofen im Maschinenraum: macht aus Schrott Treibstoff, Filter und Ersatzteile für das Frachtlager' },
    { id: 'schild', name: 'Strahlungsschild', preise: [400000, 1500000, 5000000], wirkung: s => s ? `${Math.round(SCHILD_SCHUTZ[s] * 100)} % Schutz vor Strahlung` : 'kein Schild – im GEO-Friedhof leidet die Station', info: 'Schildplatten rund um das Wohndeck; schützt Station, Bewohner und Garten im GEO-Friedhof (später auch am L1)' },
    { id: 'wohn', name: 'Wohnmodul', preise: [20000, 45000, 80000, 120000], wirkung: s => `${8 + 2 * s} Bewohner`, info: 'je Stufe zwei neue Bewohner, mehr Miete, mehr Verbrauch' },
];
export const stufe = (b, id) => Math.max(0, Math.min(MODULE.find(m => m.id === id).preise.length, ((b && b.mod) || {})[id] | 0));
export function kapazitaet(mod = {}, schaeden = []) { const s = id => mod[id] | 0; return { e: Math.round((600 + 400 * s('batterie')) * Math.max(0.25, 1 - 0.25 * schaeden.filter(x => x.teil === 'batterie').length)), n: 300 + 100 * s('lager'), w: 1000 + 500 * s('lager'), t: 20 + 5 * s('lager'), lager: 12 + 6 * s('lager'), leute: 8 + 2 * s('wohn') }; }
export const K = b => kapazitaet((b && b.mod) || {}, (b && b.schaeden) || []);
export const REAKTOR_KW = [0, 80, 160, 260];
// Strahlung (T2-6): was davon an der Station ankommt, 0 = nichts; der Schild hält einen Teil ab
export const SCHILD_SCHUTZ = [0, 0.6, 0.85, 1];
export const STRAHLUNG = { alterung: 2, zufrieden: 0.3, garten: 0.5, hinflug: 0.06 };
export const STURM = { zustand: 0.05, schaeden: 2 };
const schadenListe = l => [...new Set(l.map(x => x.teil))].map(t => { const n = l.filter(x => x.teil === t).length; return (n > 1 ? `${n} × ` : '') + SCHAEDEN[t].name; }).join(', ');
export const sturmPhase = st => { const s = st && st.betrieb && st.betrieb.sturm; return s && gebietVon(st).stuerme ? s.phase : 'ruhe'; };
export const sturmAktiv = st => sturmPhase(st) === 'sturm';
export const stationsStrahlung = st => { const b = st && st.betrieb; return strahlung(st) * (1 - SCHILD_SCHUTZ[stufe(b, 'schild')]); };
export function baueModul(st, id) {
    const b = st.betrieb, m = MODULE.find(x => x.id === id); if (!b || !m) return 'Unbekanntes Modul';
    const s = stufe(b, id); if (s >= m.preise.length) return 'Schon voll ausgebaut'; if (st.credits < m.preise[s]) return 'Nicht genug Sternmünzen';
    st.credits -= m.preise[s]; b.mod[id] = s + 1; return null;
}

export const WERTE = [
    { id: 'e', name: 'Energie', kurz: 'Energie', max: b => K(b).e, fmt: b => Math.round(b.e / K(b).e * 100) + ' %' },
    { id: 'n', name: 'Nahrung', kurz: 'Nahrung', max: b => K(b).n, fmt: b => Math.floor(b.n) + ' Port.' },
    { id: 'w', name: 'Wasser', kurz: 'Wasser', max: b => K(b).w, fmt: b => Math.floor(b.w) + ' l' },
    { id: 't', name: 'Treibstoff', kurz: 'Treibst.', max: b => K(b).t, fmt: b => (Math.floor(b.t * 10) / 10).toString().replace('.', ',') + ' t' },
    { id: 'z', name: 'Zustand', kurz: 'Zustand', max: () => 1, fmt: b => Math.round(b.z * 100) + ' %' },
];

// ---------- Zustand anlegen, prüfen ----------
export const teil2Offen = st => !!(st && st.finished);
export function neuerBetrieb() {
    const k = kapazitaet({}); return { mod: {}, e: k.e, n: k.n, w: k.w, t: k.t, z: 1, filter: 1, an: {}, ab: [], bew: Object.fromEntries(BEWOHNER.map(x => [x.id, { z: 0.8, weg: false, t: 0 }])),
        warn: {}, abT: 0, zuT: 0, okT: 0, miete: 0, uhr: 0, lager: leeresLager(), flug: null, roboT: 0, reise: null, schaeden: [], metT: METEOR.erstNach, raff: { an: true, produkt: 'treibstoff', roh: 0, fort: 0 } };
}
// alten oder fremden Stand auf die richtige Form bringen
export function sauberBetrieb(o) {
    if (!o || typeof o !== 'object') return null; const b = Object.assign(neuerBetrieb(), o);
    for (const k of ['e', 'n', 'w', 't', 'z', 'filter']) b[k] = Number.isFinite(+b[k]) ? +b[k] : neuerBetrieb()[k];
    b.an = b.an && typeof b.an === 'object' ? b.an : {}; b.ab = Array.isArray(b.ab) ? b.ab.filter(id => ABSCHALTBAR.some(v => v.id === id)) : [];
    const bew = {}; BEWOHNER.forEach(x => { const q = (o.bew || {})[x.id] || {}; bew[x.id] = { z: Number.isFinite(+q.z) ? +q.z : 0.8, weg: !!q.weg, t: +q.t || 0 }; }); b.bew = bew;
    b.warn = b.warn && typeof b.warn === 'object' ? b.warn : {};
    const mod = {}; MODULE.forEach(m => { const v = ((o.mod || {})[m.id]) | 0; if (v > 0) mod[m.id] = Math.min(m.preise.length, v); }); b.mod = mod;
    const lg = leeresLager(); BESTELLUNG.forEach(x => { lg[x.id] = Math.max(0, Math.min(K(b).lager, (o.lager || {})[x.id] | 0)); }); b.lager = lg;
    const f = o.flug; b.flug = f && typeof f === 'object' && ['anflug', 'angedockt', 'abflug'].includes(f.phase) ? { teile: Object.fromEntries(BESTELLUNG.map(x => [x.id, Math.max(0, (f.teile || {})[x.id] | 0)])), phase: f.phase, t: Number.isFinite(+f.t) ? +f.t : 0, n: f.n | 0 } : null;
    b.schaeden = Array.isArray(o.schaeden) ? o.schaeden.filter(x => x && SCHAEDEN[x.teil]).slice(0, 6).map(x => ({ teil: x.teil, i: x.i | 0, s: x.s | 0, rep: Math.max(0, Math.min(1, +x.rep || 0)), id: String(x.id || Math.random().toString(36).slice(2)) })) : [];
    b.metT = Number.isFinite(+o.metT) ? +o.metT : METEOR.erstNach;
    const rf = o.raff || {}; b.raff = { an: rf.an !== false, produkt: RAFF_PRODUKTE.includes(rf.produkt) ? rf.produkt : 'treibstoff', roh: Math.max(0, +rf.roh || 0), fort: Math.max(0, Math.min(1, +rf.fort || 0)) };
    const r = o.reise; b.reise = r && GEBIET[r.ziel] ? { ziel: r.ziel, t: Math.max(0, +r.t || 0), von: GEBIET[r.von] ? r.von : 'orbit1' } : null;
    return b;
}

// läuft ein Verbraucher? (vor Teil 2 läuft alles)
export function laeuft(st, id) { const b = st && st.betrieb; if (!b) return true; return b.an[id] !== false && !b.ab.includes(id); }
export const bewohnerAktiv = b => BEWOHNER.slice(0, K(b).leute);                 // wer eine Kabine hat (Wohnmodul)
export const bewohnerDa = b => bewohnerAktiv(b).filter(x => !b.bew[x.id].weg);

// ---------- Strombilanz ----------
export const solarRoh = b => (BASIS.solarKw + 60 * stufe(b, 'solar')) * (0.5 + 0.5 * Math.max(0, Math.min(1, b.z)));
export const solarKw = (b, st) => solarRoh(b) * Math.max(0, 1 - 0.25 * schadenZahl(b, 'solar')) * (st ? sonne(st, b.uhr || 0) : 1);          // im Erdschatten (Polarbahn) liefern die Flügel nichts
export const reaktorKw = b => b.t > 0 ? REAKTOR_KW[stufe(b, 'reaktor')] * (schadenZahl(b, 'reaktor') ? 0.5 : 1) : 0;
export function erzeugung(st) { const b = st.betrieb; return solarKw(b, st) + reaktorKw(b); }
// Garten: kleiner Garten im Wohnring + Hydrokultur (nur mit Strom und Wasser)
export const hydroAn = (st) => { const b = st.betrieb; return stufe(b, 'hydro') > 0 && laeuft(st, 'hydro') && b.w > 0; };
export const garten = st => (BASIS.garten + (hydroAn(st) ? stufe(st.betrieb, 'hydro') * (schadenZahl(st.betrieb, 'hydro') ? 0.5 : 1) : 0)) * (1 - STRAHLUNG.garten * Math.min(1, stationsStrahlung(st)));
export const treibstoffVerbrauch = b => BASIS.lage + (b.t > 0 ? 0.02 * stufe(b, 'reaktor') : 0);
export function verbrauch(st, ohne = []) { return VERBRAUCHER.reduce((a, v) => a + (laeuft(st, v.id) && !ohne.includes(v.id) ? v.kw(st) : 0), 0); }
export function bilanz(st) { const e = erzeugung(st), v = verbrauch(st); return { erzeugt: e, verbraucht: v, saldo: e - v }; }

// wie lange reicht ein Vorrat noch (Minuten; Infinity = wird nicht weniger)
export function reichweite(st, id) {
    const b = st.betrieb, leute = bewohnerDa(b).length;
    if (id === 'n') { const r = leute * BASIS.portionen - garten(st); return r > 0 ? b.n / r : Infinity; }
    if (id === 'w') { const r = wasserVerbrauch(st); return r > 0 ? b.w / r : Infinity; }
    if (id === 't') return b.t / treibstoffVerbrauch(b);
    if (id === 'e') { const s = bilanz(st).saldo; return s < 0 ? b.e / -s : Infinity; }     // Strom: kWh / kW = Stationsstunden = echte Minuten
    if (id === 'z') return b.z / BASIS.alterung;
    return Infinity;
}
export const rueckgewinnung = b => Math.max(0.3, Math.min(0.99, 0.6 + 0.3 * Math.max(0, Math.min(1, b.filter)) + 0.03 * stufe(b, 'recycler')) - 0.1 * schadenZahl(b, 'recycler'));
export const wasserVerbrauch = st => { const b = st.betrieb; return bewohnerDa(b).length * BASIS.wasser * (1 - rueckgewinnung(b)) + (hydroAn(st) ? stufe(b, 'hydro') : 0); };

// ---------- Ein Zeitschritt ----------
// liefert Ereignisse [{art, text, funk?}] für Anzeige und Funk
export function schritt(st, dt) {
    const out = []; if (!teil2Offen(st)) return out;
    if (!st.betrieb) { st.betrieb = neuerBetrieb(); out.push({ art: 'start', text: 'Teil 2: Die Station wird jetzt betrieben', funk: 'Kowalski hier. Der Orbit ist sauber – jetzt kümmern wir uns um die Station selbst. Strom, Nahrung, Wasser, Treibstoff, Zustand: alles steht unten rechts. Bei mir in der Leitstelle unter „Stationsbetrieb“ siehst du alles genau.' }); }
    const b = st.betrieb, m = dt / 60; b.uhr += dt;
    // Strom (1 s = 1 min): Bilanz in kW
    const bil = bilanz(st); b.e = Math.max(0, Math.min(K(b).e, b.e + bil.saldo * dt / 60));
    // Abschalten, wenn der Speicher leer ist und mehr verbraucht als erzeugt wird
    b.abT -= dt; b.zuT -= dt;
    if (b.e <= 0 && bil.saldo < 0 && b.abT <= 0) {
        const v = ABSCHALTBAR.find(x => b.an[x.id] !== false && !b.ab.includes(x.id) && x.kw(st) > 0);
        if (v) { b.ab.push(v.id); b.abT = 4; out.push({ art: 'warn', text: `Stromausfall: ${v.name} abgeschaltet`, funk: b.ab.length === 1 ? 'Kowalski hier: Der Speicher ist leer, ich muss abschalten. Erst die Läden, dann Werkstatt, Hydrokultur, Drohnen und zuletzt den Recycler. Schalte in der Leitstelle selbst etwas ab, dann geht es schneller wieder an.' : null }); }
    }
    // Wieder zuschalten (zuletzt abgeschaltet zuerst), wenn genug Strom da ist und es danach reicht
    if (b.ab.length && b.zuT <= 0 && b.e > K(b).e * 0.25) {
        const id = b.ab[b.ab.length - 1], v = VERBRAUCHER.find(x => x.id === id), nach = bil.saldo - v.kw(st);
        if (nach >= 0 || b.e > K(b).e * 0.6) { b.ab.pop(); b.zuT = 8; out.push({ art: 'ok', text: `${v.name} wieder am Strom` }); }
    }
    // Nahrung, Wasser
    const leute = bewohnerDa(b).length;
    b.n = Math.max(0, Math.min(K(b).n, b.n + (garten(st) - leute * BASIS.portionen) * m));
    b.w = Math.max(0, Math.min(K(b).w, b.w - wasserVerbrauch(st) * m));
    b.filter = Math.max(0, b.filter - BASIS.filterVerschleiss * (1 - 0.25 * stufe(b, 'recycler')) * (1 + staub(st)) * m);   // Mondstaub: Filter verschleißen doppelt
    // Treibstoff und Zustand
    b.t = Math.max(0, b.t - treibstoffVerbrauch(b) * m);
    const sr = stationsStrahlung(st);
    b.z = Math.max(0, b.z - (BASIS.alterung * (schadenZahl(b, 'rumpf') ? 2 : 1) * (1 + STRAHLUNG.alterung * sr) + (b.t <= 0 ? BASIS.drift : 0)) * m);
    if (sr > 0 && !b.strahlGemeldet) { b.strahlGemeldet = true; out.push({ art: 'warn', text: 'Strahlung trifft die Station', funk: `Kowalski hier: Hier draußen ist die Strahlung hart. Die Station altert schneller, der Garten wächst schlechter und die Bewohner sind unruhig. Ein Strahlungsschild bei mir unter „Station ausbauen“ hilft.` }); }
    if (sr <= 0) b.strahlGemeldet = false;
    if (b.e > K(b).e) b.e = K(b).e;
    // Bewohner: Zufriedenheit folgt den Werten und dem eigenen Wunsch
    const ok = r => Math.max(0, Math.min(1, r / 0.3));
    const allg = Math.max(0, (ok(b.n / K(b).n) + ok(b.w / K(b).w) + (b.ab.length || b.e <= 0 ? 0.4 : 1) + Math.max(0, Math.min(1, (b.z - 0.2) / 0.4))) / 4 - 0.25 * schadenZahl(b, 'wohn') - STRAHLUNG.zufrieden * Math.min(1, sr));
    let zahler = 0;
    for (const x of bewohnerAktiv(b)) {
        const p = b.bew[x.id];
        if (p.weg) continue;
        let ziel = allg * 0.7 + (x.ok(b, st) ? 0.3 : 0); if (b.n <= 0 || b.w <= 0) ziel = 0;
        p.z += (ziel > p.z ? Math.min(0.05 * m, ziel - p.z) : -Math.min(0.1 * m, p.z - ziel));
        if (p.z >= 0.5) zahler++;
        p.t = p.z <= 0.05 ? p.t + dt : 0;
        if (p.t > 600) { p.weg = true; p.t = 0; out.push({ art: 'warn', text: `${x.name} ist ausgezogen`, funk: `Kowalski hier: ${x.name} hat die Koffer gepackt. Wenn die Station wieder läuft, kommt sie vielleicht zurück.` }); }
    }
    // Ausgezogene kommen zurück, wenn alles 10 Minuten gut läuft (einer nach dem anderen)
    b.okT = allg >= 0.9 && bewohnerDa(b).length < bewohnerAktiv(b).length ? b.okT + dt : 0;
    if (b.okT > 600) { const x = bewohnerAktiv(b).find(y => b.bew[y.id].weg); if (x) { const p = b.bew[x.id]; p.weg = false; p.z = 0.6; out.push({ art: 'ok', text: `${x.name} ist wieder eingezogen` }); } b.okT = 0; }
    // Reise: Countdown, Meldungen; bei 0 meldet „ankunft“ (main.js wechselt das Gebiet und lädt neu)
    if (b.reise && b.reise.t > 0) { const r = b.reise, vor = r.t; r.t = Math.max(0, r.t - dt); const g = GEBIET[r.ziel];
        const bei = s => vor > s && r.t <= s;
        const hin = (g.strahlung || 0) * (1 - SCHILD_SCHUTZ[stufe(b, 'schild')]); if (hin > 0) b.z = Math.max(0, b.z - STRAHLUNG.hinflug * hin * (vor - r.t) / REISEZEIT);   // Strahlung beim Hinflug
        if (bei(REISEZEIT - 0.01)) out.push({ art: 'ok', text: `Triebwerke gezündet – Reise nach ${g.kurz}`, funk: `Kowalski hier: Alle festhalten! Wir verlassen ${GEBIET[r.von].kurz}. Drei Minuten bis ${g.kurz}.${hin > 0 ? ' Unterwegs geht es durch den Strahlungsgürtel – ohne vollen Schild kostet das Zustand.' : ''}` });
        if (bei(REISEZEIT / 2)) out.push({ art: 'ok', text: `Halbe Strecke nach ${g.kurz}` });
        if (bei(30)) out.push({ art: 'ok', text: `Noch 30 Sekunden bis ${g.kurz}`, funk: 'Kowalski hier: Bremsmanöver beginnt. Gleich sind wir da.' });
        if (r.t <= 0) out.push({ art: 'ankunft', text: `Ankunft: ${g.name}`, ziel: r.ziel }); }
    // Mikrometeoriten (nicht während der ersten Minuten von Teil 2)
    b.metT = (b.metT ?? METEOR.erstNach) - dt;
    if (b.metT <= 0) { b.metT = METEOR.min + Math.random() * (METEOR.max - METEOR.min); const sc = neuerSchaden(b);
        if (sc) out.push({ art: 'warn', text: `Mikrometeorit: ${SCHAEDEN[sc.teil].name}`, funk: `Kowalski hier: Einschlag! ${SCHAEDEN[sc.teil].name} – ${SCHAEDEN[sc.teil].wirkung}. ${stufe(b, 'repdrohne') ? 'Die Reparaturdrohnen sind unterwegs.' : 'Nimm das Reparaturgerät und flick das draußen.'}`, schaden: sc.id }); }
    // Sonnenstürme (T2-7, L1): Ruhe → eine Minute Warnung → Sturm; trifft die Station je nach Strahlungsschild
    const sd = gebietVon(st).stuerme;
    if (sd && !b.reise) { const s = b.sturm || (b.sturm = { phase: 'ruhe', t: sd.erstNach }); s.t -= dt;
        if (s.t <= 0) {
            if (s.phase === 'ruhe') { s.phase = 'warnung'; s.t = sd.warnung; out.push({ art: 'warn', sturm: 'warnung', text: 'Sonnensturm in einer Minute – ab in Deckung!', funk: 'Kowalski hier: Die Sonne spuckt! In einer Minute trifft uns ein Sonnensturm. Rein in die Station oder ins Schiff, Astro. Der Schild-Generator am Anzug hält nur einen Teil ab.' }); }
            else if (s.phase === 'warnung') { s.phase = 'sturm'; s.t = sd.dauer; const schutz = SCHILD_SCHUTZ[stufe(b, 'schild')], neu = [];
                b.z = Math.max(0, b.z - STURM.zustand * (1 - schutz)); for (let k = 0; k < Math.round(STURM.schaeden * (1 - schutz)); k++) { const sc = neuerSchaden(b); if (sc) neu.push(sc); }
                out.push({ art: 'warn', sturm: 'sturm', schaden: neu[0] && neu[0].id, text: `Sonnensturm!${neu.length ? ` ${schadenListe(neu)}` : ' Der Strahlungsschild hält.'}`, funk: neu.length ? `Kowalski hier: Er ist da! ${schadenListe(neu)}. Ein stärkerer Strahlungsschild hätte das abgehalten.` : 'Kowalski hier: Er ist da – aber der Schild hält alles ab.' }); }
            else { s.phase = 'ruhe'; s.t = sd.abstand[0] + Math.random() * (sd.abstand[1] - sd.abstand[0]); out.push({ art: 'ok', sturm: 'ende', text: 'Sonnensturm vorbei' }); }
        } }
    else if (!sd && b.sturm) b.sturm = null;
    // Reparaturdrohnen: jede arbeitet an einem Schaden; ohne Schäden pflegen sie den Zustand
    const rd = stufe(b, 'repdrohne');
    if (rd && b.schaeden && b.schaeden.length) { b.schaeden.slice(0, rd).forEach(sc => { sc.drohne = true; if (repariere(b, sc.id, DROHNE_REP(rd) * dt)) out.push({ art: 'ok', text: `Reparaturdrohne: ${SCHAEDEN[sc.teil].name} behoben` }); }); }
    else if (rd) b.z = Math.min(1, b.z + rd * 0.01 / 600 * dt);
    // Raffinerie: aus Rohstoff werden Kisten im Frachtlager
    const rs = stufe(b, 'raffinerie');
    if (rs && b.raff && b.raff.an !== false && laeuft(st, 'raffinerie')) { const kosten = RAFF.kosten[b.raff.produkt] || 1200;
        if (b.raff.roh >= kosten && lagerSumme(b) < K(b).lager) { b.raff.fort += dt / RAFF.dauer[rs];
            if (b.raff.fort >= 1) { b.raff.fort = 0; b.raff.roh -= kosten; b.lager[b.raff.produkt]++; out.push({ art: 'ok', text: `Raffinerie: Kiste ${BESTELLUNG.find(x => x.id === b.raff.produkt).name} fertig` }); } } }
    // Versorgungsfrachter: Anflug → angedockt (Kisten ins Frachtlager) → Abflug
    const f = b.flug;
    if (f) { f.t -= dt;
        if (f.phase === 'anflug' && sturmAktiv(st)) { f.t += dt; if (!f.wartet) { f.wartet = true; out.push({ art: 'ok', text: `${FRACHT.name} wartet den Sonnensturm ab` }); } }
        if (f.phase === 'anflug' && f.t <= 0) { f.phase = 'angedockt'; f.t = FRACHT.entladen; out.push({ art: 'ok', text: `${FRACHT.name} ist auf Pad B1 gelandet`, funk: 'Kowalski hier: Der Pelikan ist da. Die Kisten landen im Frachtlager auf dem Betriebsdeck, der Fracht-Roboter füllt daraus nach.' }); }
        if (f.phase === 'angedockt') { const rest = BESTELLUNG.reduce((a, x) => a + f.teile[x.id], 0), soll = Math.ceil(f.n * Math.min(1, (1 - f.t / FRACHT.entladen) * 1.25));
            if (f.n - rest < soll) { const x = BESTELLUNG.find(y => f.teile[y.id] > 0); if (x) { f.teile[x.id]--; b.lager[x.id]++; } }
            if (f.t <= 0) { BESTELLUNG.forEach(x => { b.lager[x.id] += f.teile[x.id]; f.teile[x.id] = 0; }); f.phase = 'abflug'; f.t = FRACHT.abflug; out.push({ art: 'ok', text: `${f.n} ${f.n === 1 ? 'Kiste' : 'Kisten'} im Frachtlager – der Pelikan legt ab` }); } }
        if (f.phase === 'abflug' && f.t <= 0) b.flug = null;
    }
    // Fracht-Roboter: nimmt eine Kiste, wenn ihr Inhalt ganz hineinpasst
    b.roboT -= dt;
    if (b.roboT <= 0) { b.roboT = 3; const x = BESTELLUNG.find(y => b.lager[y.id] > 0 && y.nutzen(b)); if (x) { b.lager[x.id]--; x.auf(b); out.push({ art: 'ok', text: `Fracht-Roboter: ${x.name} nachgefüllt (${x.text})` }); } }
    // Miete
    b.miete += zahler * BASIS.miete * m; const ganz = Math.floor(b.miete); if (ganz > 0) { b.miete -= ganz; st.credits += ganz; if (st.stat) st.stat.earned += ganz; }
    // Warnungen bei 25 %, 10 % und leer (je Wert einmal, bis er wieder über 30 % ist)
    for (const w of WERTE) {
        const r = b[w.id] / w.max(b), stufe = r <= 0 ? 3 : r < 0.1 ? 2 : r < 0.25 ? 1 : 0, alt = b.warn[w.id] | 0;
        if (stufe > alt) out.push({ art: 'warn', text: stufe === 3 ? `${w.name} ist leer` : `${w.name} unter ${stufe === 2 ? 10 : 25} %`, funk: stufe >= 2 && w.id !== 'e' ? `Kowalski hier: ${w.name} wird knapp. In der Leitstelle kannst du nachbestellen.` : null });
        if (stufe > alt) b.warn[w.id] = stufe; else if (r > 0.3) b.warn[w.id] = 0;
    }
    return out;
}

// ---------- Wartung (T2-5): Mikrometeoriten beschädigen Teile der Station ----------
// Jeder Schaden hat eine Wirkung, bis er repariert ist (Reparaturgerät oder Reparaturdrohnen). Ort außen: teil + i (Kapsel) + s (Zufall)
export const SCHAEDEN = {
    rumpf: { name: 'Leck im Rumpf', wirkung: 'Lebenserhaltung +15 kW, Station altert doppelt so schnell' },
    solar: { name: 'Solarflügel getroffen', wirkung: '−25 % Solarstrom' },
    batterie: { name: 'Batteriekasten beschädigt', wirkung: '−25 % Speicher', modul: 'batterie' },
    hydro: { name: 'Gewächshaus undicht', wirkung: 'Hydrokultur liefert die Hälfte', modul: 'hydro' },
    recycler: { name: 'Wassertank leckt', wirkung: '−10 % Rückgewinnung', modul: 'recycler' },
    reaktor: { name: 'Reaktor-Kühlung gestört', wirkung: 'Reaktor liefert die Hälfte', modul: 'reaktor' },
    wohn: { name: 'Wohnkapsel ohne Druck', wirkung: 'Bewohner unzufrieden', modul: 'wohn' },
};
export const schadenZahl = (b, teil) => (b.schaeden || []).filter(x => x.teil === teil).length;
export const METEOR = { erstNach: 300, min: 420, max: 780, zustand: 0.03 };
export function neuerSchaden(b, zufall = Math.random) {
    const moeglich = Object.keys(SCHAEDEN).filter(k => !SCHAEDEN[k].modul || stufe(b, SCHAEDEN[k].modul) > 0), teil = moeglich[Math.floor(zufall() * moeglich.length)];
    const sc = { teil, i: Math.floor(zufall() * 4), s: Math.round(zufall() * 1e6), rep: 0, id: Math.round(zufall() * 1e9).toString(36) };
    b.schaeden = b.schaeden || []; if (b.schaeden.length >= 6) return null; b.schaeden.push(sc); b.z = Math.max(0, b.z - METEOR.zustand); return sc;
}
export function repariere(b, id, menge) { const sc = (b.schaeden || []).find(x => x.id === id); if (!sc) return false; sc.rep = Math.min(1, sc.rep + menge); if (sc.rep >= 1) { b.schaeden = b.schaeden.filter(x => x !== sc); return true; } return false; }
export const DROHNE_REP = s => [0, 1 / 70, 1 / 45, 1 / 30][s] || 0;      // Fortschritt je Sekunde und Drohne

// ---------- Raffinerie (T2-5): ein Teil des abgegebenen Schrotts wird Rohstoff, daraus werden Kisten ----------
export const RAFF = { anteil: [0, 0.15, 0.2, 0.25], dauer: [0, 90, 60, 40], kosten: { treibstoff: 1200, filter: 500, ersatzteile: 1600 } };
export const RAFF_PRODUKTE = ['treibstoff', 'filter', 'ersatzteile'];
// beim Abgeben: gibt zurück, was als Sternmünzen ausgezahlt wird (der Rest geht als Rohstoff in die Raffinerie)
export function raffinerieAbzweig(st, wert) {
    const b = st && st.betrieb, s = stufe(b, 'raffinerie'); if (!b || !s || !b.raff || b.raff.an === false || !laeuft(st, 'raffinerie')) return wert;
    const ab = Math.floor(wert * RAFF.anteil[s]); b.raff.roh += ab; return wert - ab;
}

// ---------- Reise (T2-4): 3 Minuten, nur aus der Station heraus ----------
export const REISEZEIT = 180;
export function reiseGrund(st, ziel, ctx = {}) {
    const b = st.betrieb, g = GEBIET[ziel]; if (!b) return 'Noch kein Stationsbetrieb'; if (!g) return 'Unbekanntes Ziel';
    if ((st.gebiet || 'orbit1') === ziel) return 'Die Station ist schon hier';
    if (!g.offen) return 'Dieses Gebiet kommt in einem späteren Schritt';
    if (b.reise) return 'Die Station ist schon unterwegs';
    const vorher = GEBIETE[GEBIETE.indexOf(g) - 1]; if (GEBIETE.indexOf(g) > 1 && !(st.gebiete && st.gebiete[ziel]) && !gebietGeschafft(st, vorher.id)) return `Erst ${vorher.kurz} ganz säubern`;
    if (stufe(b, 'antrieb') < Math.max(g.antrieb, gebietVon(st).antrieb)) return `Dafür braucht der Antrieb Stufe ${Math.max(g.antrieb, gebietVon(st).antrieb)}`;
    const braucht = ziel === 'orbit1' ? gebietVon(st).reise : g.reise; if (braucht > K(b).t) return `Der Tank fasst nur ${K(b).t} t, die Reise braucht ${braucht} t – Lagermodul ausbauen`;
    if (b.t < g.reise + 0.01 && ziel !== 'orbit1' || b.t < gebietVon(st).reise && ziel === 'orbit1') return `Zu wenig Treibstoff – die Reise braucht ${ziel === 'orbit1' ? gebietVon(st).reise : g.reise} t`;
    if (b.flug) return 'Erst die Lieferung des Frachters abwarten';
    if (ctx.schiffDraussen) return 'Erst das Schiff auf Pad C2 zurückbringen';
    if (ctx.draussen) return 'Reisen geht nur, wenn du in der Station bist';
    return null;
}
export function reiseStart(st, ziel, ctx) { const grund = reiseGrund(st, ziel, ctx); if (grund) return grund; const b = st.betrieb, t = ziel === 'orbit1' ? gebietVon(st).reise : GEBIET[ziel].reise; b.t -= t; b.reise = { ziel, t: REISEZEIT, von: st.gebiet || 'orbit1' }; return null; }

// ---------- Kaufen und Schalten ----------
export function kaufe(st, id) {
    const b = st.betrieb, L = LIEFERUNG.find(x => x.id === id); if (!b || !L || st.credits < L.preis) return false;
    if (id === 'nahrung') { if (b.n >= K(b).n) return false; b.n = Math.min(K(b).n, b.n + L.menge); }
    else if (id === 'wasser') { if (b.w >= K(b).w) return false; b.w = Math.min(K(b).w, b.w + L.menge); }
    else if (id === 'treibstoff') { if (b.t >= K(b).t) return false; b.t = Math.min(K(b).t, b.t + L.menge); }
    else if (id === 'filter') { if (b.filter >= 0.99) return false; b.filter = 1; }
    else if (id === 'wartung') { if (b.z >= 0.99) return false; b.z = Math.min(1, b.z + L.menge); }
    st.credits -= L.preis; return true;
}
export function schalte(st, id) {
    const b = st.betrieb, v = VERBRAUCHER.find(x => x.id === id); if (!b || !v || v.fest) return false;
    if (b.an[id] === false) { delete b.an[id]; } else { b.an[id] = false; b.ab = b.ab.filter(x => x !== id); }
    return true;
}
// Recycler zahlt bei schlechtem Zustand weniger aus
export const recyclerFaktor = st => { const b = st && st.betrieb; return !b || b.z >= 0.3 ? 1 : 0.7; };
